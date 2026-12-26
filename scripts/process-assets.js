const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const pngToIcoModule = require('png-to-ico');
const pngToIco = pngToIcoModule.default || pngToIcoModule;

const root = path.resolve(__dirname, '..');
const rawDir = path.join(root, 'assets', 'raw');
const outDir = path.join(root, 'src', 'renderer', 'assets', 'characters');
const iconDir = path.join(root, 'src', 'renderer', 'assets');
const buildDir = path.join(root, 'build');
const previewDir = path.join(root, 'test', 'previews');
for (const dir of [outDir, iconDir, buildDir, previewDir]) fs.mkdirSync(dir, { recursive: true });

const MOODS = ['idle', 'cheer', 'stern', 'celebrate', 'rest', 'plead'];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

async function keyOut(rawFile, mood) {
  const { data, info } = await sharp(rawFile).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;

  // Erase the generator watermark in the bottom-right corner before keying.
  for (let y = Math.max(0, h - 72); y < h; y += 1) {
    for (let x = Math.max(0, w - 190); x < w; x += 1) {
      const i = (y * w + x) * 3;
      data[i] = 10;
      data[i + 1] = 232;
      data[i + 2] = 8;
    }
  }

  const greenness = new Int16Array(n);
  const isGreen = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    const gn = g - Math.max(r, b);
    greenness[i] = gn;
    if (gn > 52 && g > 105) isGreen[i] = 1;
  }

  // The character palette has no saturated green, so every chroma-green pixel is
  // background - including enclosed holes such as between coat and leg or behind glasses.
  const isBg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  for (let i = 0; i < n; i += 1) {
    if (isGreen[i]) isBg[i] = 1;
  }

  // Distance (in pixels) from the keyed background, capped at 4.
  const dist = new Uint8Array(n).fill(255);
  for (let i = 0; i < n; i += 1) {
    if (isBg[i]) {
      dist[i] = 0;
      queue[tail++] = i;
    }
  }
  while (head < tail) {
    const idx = queue[head++];
    const d = dist[idx];
    if (d >= 4) continue;
    const x = idx % w;
    const y = (idx - x) / w;
    const next = d + 1;
    const visit = (j) => {
      if (dist[j] > next) {
        dist[j] = next;
        queue[tail++] = j;
      }
    };
    if (x > 0) visit(idx - 1);
    if (x < w - 1) visit(idx + 1);
    if (y > 0) visit(idx - w);
    if (y < h - 1) visit(idx + w);
  }

  const rgba = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i += 1) {
    const o = i * 4;
    if (isBg[i]) {
      rgba[o] = 0;
      rgba[o + 1] = 0;
      rgba[o + 2] = 0;
      rgba[o + 3] = 0;
      continue;
    }
    let r = data[i * 3];
    let g = data[i * 3 + 1];
    let b = data[i * 3 + 2];
    const d = dist[i];
    let alpha = 255;
    if (d <= 3) {
      const gn = greenness[i];
      const edgeAlpha = clamp(1 - (gn - 20) / 82, 0, 1);
      alpha = Math.round(255 * edgeAlpha);
      if (d <= 2) {
        // Feather the outermost hard boundary slightly.
        alpha = Math.round(alpha * (d === 1 ? 0.82 : 0.94));
      }
      if (gn > 16) {
        const cap = Math.max(r, b) + 3;
        if (g > cap) g = cap;
        // Brighten the contaminated fringe slightly so it blends into the fill.
        r = Math.min(255, Math.round(r * 1.02));
        b = Math.min(255, Math.round(b * 1.03));
      }
    }
    rgba[o] = r;
    rgba[o + 1] = g;
    rgba[o + 2] = b;
    rgba[o + 3] = clamp(alpha, 0, 255);
  }

  // Drop tiny specks (compression noise) but keep detached petals.
  const seen = new Uint8Array(n);
  const comp = new Int32Array(n);
  const keep = new Uint8Array(n);
  let label = 0;
  for (let start = 0; start < n; start += 1) {
    if (seen[start] || rgba[start * 4 + 3] < 14) continue;
    label += 1;
    head = 0;
    tail = 0;
    queue[tail++] = start;
    seen[start] = 1;
    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;
    while (head < tail) {
      const idx = queue[head++];
      comp[idx] = label;
      const x = idx % w;
      const y = (idx - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      const push = (j) => {
        if (!seen[j] && rgba[j * 4 + 3] >= 14) {
          seen[j] = 1;
          queue[tail++] = j;
        }
      };
      if (x > 0) push(idx - 1);
      if (x < w - 1) push(idx + 1);
      if (y > 0) push(idx - w);
      if (y < h - 1) push(idx + w);
    }
    const area = tail;
    const inWatermarkZone = minX > w - 195 && minY > h - 80;
    if (area >= 26 && !inWatermarkZone) {
      for (let q = 0; q < tail; q += 1) keep[queue[q]] = 1;
    }
  }
  for (let i = 0; i < n; i += 1) {
    if (!keep[i]) rgba[i * 4 + 3] = 0;
  }

  // Crop to the visible content with a small padding.
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (rgba[(y * w + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const pad = 18;
  minX = Math.max(0, minX - pad - 30);
  maxX = Math.min(w - 1, maxX + pad + 30);
  minY = Math.max(0, minY - pad);
  maxY = Math.min(h - 1, maxY + pad);
  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  const cropped = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: minX, top: minY, width: cropW, height: cropH })
    .png()
    .toBuffer();

  const meta = await sharp(cropped).metadata();
  const targetHeight = 760;
  const targetWidth = Math.round((meta.width / meta.height) * targetHeight);
  const finalBuf = await sharp(cropped)
    .resize({ width: targetWidth, height: targetHeight, fit: 'fill', kernel: 'lanczos3' })
    .png({ compressionLevel: 9 })
    .toBuffer();

  const outFile = path.join(outDir, `${mood}.png`);
  fs.writeFileSync(outFile, finalBuf);
  console.log(`${mood}: ${meta.width}x${meta.height} -> ${targetWidth}x${targetHeight} (${(finalBuf.length / 1024).toFixed(0)} KB)`);
  return sharp(finalBuf).png().toBuffer();
}

async function makeContactSheet(images) {
  const tileW = 310;
  const tileH = 800;
  const sheetW = tileW * MOODS.length;
  const layers = [];
  const order = ['idle', 'cheer', 'stern', 'celebrate', 'rest', 'plead'];
  const labels = ['idle', 'cheer', 'stern', 'celebrate', 'rest', 'plead'];
  for (let i = 0; i < order.length; i += 1) {
    const buf = images[order[i]];
    const meta = await sharp(buf).metadata();
    const scale = Math.min(tileW / meta.width, tileH / meta.height) * 0.94;
    const rw = Math.round(meta.width * scale);
    const rh = Math.round(meta.height * scale);
    const resized = await sharp(buf).resize(rw, rh).png().toBuffer();
    layers.push({ input: resized, left: i * tileW + Math.round((tileW - rw) / 2), top: Math.round((tileH - rh) / 2) });
    const svg = `<svg width="80" height="28"><text x="8" y="20" font-family="Segoe UI, sans-serif" font-size="16" fill="#ffffff">${labels[i]}</text></svg>`;
    layers.push({ input: Buffer.from(svg), left: i * tileW + 10, top: 8 });
  }
  const bg = Buffer.from(
    `<svg width="${sheetW}" height="${tileH}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="a" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#12162b"/><stop offset="0.5" stop-color="#343b68"/><stop offset="1" stop-color="#dfe3f2"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#a)"/>
    </svg>`,
  );
  await sharp(bg).composite(layers).png().toFile(path.join(previewDir, 'contact-sheet.png'));
}

async function makeIcons(idlePng) {
  const meta = await sharp(idlePng).metadata();
  // Head-and-shoulders crop from the top of the processed cutout.
  const faceH = Math.round(meta.height * 0.34);
  const faceW = Math.min(meta.width, Math.round(faceH * 1.02));
  const left = Math.max(0, Math.round((meta.width - faceW) / 2));
  const face = await sharp(idlePng)
    .extract({ left, top: 0, width: faceW, height: faceH })
    .resize(300, 300, { fit: 'cover', position: 'top' })
    .png()
    .toBuffer();

  const bg = Buffer.from(
    `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#0e1330"/>
          <stop offset="0.55" stop-color="#2f3b7c"/>
          <stop offset="1" stop-color="#296a9e"/>
        </linearGradient>
        <radialGradient id="h" cx="0.7" cy="0.22" r="0.65">
          <stop offset="0" stop-color="#8fe6ff" stop-opacity="0.55"/>
          <stop offset="1" stop-color="#8fe6ff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill="url(#g)"/>
      <rect width="512" height="512" rx="112" fill="url(#h)"/>
      <circle cx="420" cy="118" r="7" fill="#d9f4ff" opacity="0.85"/>
      <circle cx="96" cy="150" r="4" fill="#d9f4ff" opacity="0.7"/>
      <circle cx="448" cy="352" r="5" fill="#d9f4ff" opacity="0.6"/>
      <path d="M60 420 Q 256 360 452 420" stroke="#9adfff" stroke-width="3" fill="none" opacity="0.35"/>
    </svg>`,
  );
  const faceSmall = await sharp(face).resize(372, 372).png().toBuffer();
  const icon = await sharp(bg)
    .composite([{ input: faceSmall, left: 70, top: 92 }])
    .png()
    .toBuffer();
  await sharp(icon).png().toFile(path.join(iconDir, 'icon.png'));
  await sharp(icon).resize(64, 64).png().toFile(path.join(outDir, '..', 'tray.png'));
  const ico = await pngToIco([await sharp(icon).resize(256, 256).png().toBuffer()]);
  fs.writeFileSync(path.join(buildDir, 'icon.ico'), ico);
  console.log('icons built: icon.png, tray.png, build/icon.ico');
}

(async () => {
  const images = {};
  for (const mood of MOODS) {
    const rawFile = path.join(rawDir, `${mood}.png`);
    images[mood] = await keyOut(rawFile, mood);
  }
  await makeContactSheet(images);
  await makeIcons(images.idle);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
