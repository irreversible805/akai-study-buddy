const fs = require('fs');
const path = require('path');
const { SCIENTISTS } = require('../src/scientists');
const { fetchOnlineBio } = require('../src/bios');

// Fetches Baidu Baike abstracts for the scientist roster and stores them as the
// bundled offline fallback for the runtime lookup.
const root = path.resolve(__dirname, '..');
const outFile = path.join(root, 'src', 'data', 'scientist-bios.json');

const onlyArg = process.env.BIOS_ONLY || '';
const only = onlyArg ? new Set(onlyArg.split(',').map((s) => s.trim()).filter(Boolean)) : null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(name) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = await fetchOnlineBio(name, { timeoutMs: 10000 });
    if (result && result.text && result.text.length >= 60) {
      if (result.title && !result.title.includes(name)) return null;
      return result;
    }
    await sleep(400 + attempt * 600);
  }
  return null;
}

async function runPool(items, worker, concurrency = 3) {
  const results = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

(async () => {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  let existing = {};
  try {
    existing = JSON.parse(fs.readFileSync(outFile, 'utf8')).bios || {};
  } catch {
    existing = {};
  }

  const targets = SCIENTISTS.filter((s) => !only || only.has(s.id));
  const outcomes = await runPool(targets, async (scientist) => {
    const result = await fetchWithRetry(scientist.name);
    if (!result) return { scientist, result: null };
    return { scientist, result };
  }, 3);

  const bios = {};
  const failures = [];
  for (const entry of outcomes) {
    if (!entry) continue;
    const { scientist, result } = entry;
    if (result) {
      bios[scientist.id] = { title: result.title, text: result.text };
    } else if (existing[scientist.id]) {
      bios[scientist.id] = existing[scientist.id];
      failures.push(`${scientist.id} ${scientist.name} (kept previous)`);
    } else {
      failures.push(`${scientist.id} ${scientist.name}`);
    }
  }
  // Keep cached entries for scientists not part of this run.
  for (const scientist of SCIENTISTS) {
    if (!bios[scientist.id] && existing[scientist.id]) bios[scientist.id] = existing[scientist.id];
  }

  const payload = {
    fetchedAt: new Date().toISOString(),
    count: Object.keys(bios).length,
    bios,
  };
  fs.writeFileSync(outFile, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

  console.log(`wrote ${outFile}: ${payload.count}/${SCIENTISTS.length} scientists`);
  for (const scientist of SCIENTISTS) {
    const bio = bios[scientist.id];
    if (!bio) continue;
    const len = Array.from(bio.text).length;
    console.log(`${scientist.id.padEnd(16)} ${String(len).padStart(3)}字 | ${bio.title.slice(0, 28)} | ${bio.text.slice(0, 34)}`);
  }
  if (failures.length) {
    console.log(`FAILED (${failures.length}): ${failures.join('; ')}`);
    process.exitCode = 1;
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
