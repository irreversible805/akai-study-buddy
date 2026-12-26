const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const sharp = require('sharp');
const ffmpeg = require('ffmpeg-static');

const root = path.resolve(__dirname, '..');
const videoDir = path.join(root, 'assets', 'raw', 'videos');
const workRoot = path.join(videoDir, 'frames');
const outDir = path.join(root, 'src', 'renderer', 'assets', 'animations');
const spriteDir = path.join(root, 'src', 'renderer', 'assets', 'characters');
const previewDir = path.join(root, 'test', 'previews', 'anim');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(spriteDir, { recursive: true });
fs.mkdirSync(previewDir, { recursive: true });

const FPS = 15;
const FRAME_W = 360;
const FRAME_H = 700;
const MIN_OUT_W = 360;
const QUALITY = 80;

// Fixed crop windows (in 1280x720 source coordinates) keep the legacy landscape
// clips identical; portrait clips added later get their crop auto-detected.
const CROPS = {
  idle: { left: 423, top: 8, width: FRAME_W, height: FRAME_H },
  cheer: { left: 425, top: 0, width: FRAME_W, height: FRAME_H },
  rest: { left: 441, top: 8, width: FRAME_W, height: FRAME_H },
};
const AUTO_MOODS = [
  'read', 'think', 'meditate', 'wipe', 'walk', 'walkAway', 'tell',
  'deskRead', 'eyeMassage', 'stretch', 'wash', 'drink', 'eatBowl', 'sleep',
  'drinkWater', 'drinkTea', 'drinkCocoa',
  'eatWonton', 'eatPorridge', 'eatRice', 'eatBaozi',
  'eatSandwich', 'eatOnigiri', 'eatRoujiamo',
  'eatOsmanthus', 'eatTanghulu', 'eatWalnut', 'eatOrange',
];
// 同一张书桌场景的姿势共用首帧裁切，保证切换时桌子和台灯不跳动。
const SHARED_LAYOUT = {
  eyeMassage: 'deskRead',
  drink: 'deskRead',
  eatBowl: 'deskRead',
  drinkWater: 'deskRead',
  drinkTea: 'deskRead',
  drinkCocoa: 'deskRead',
  eatWonton: 'deskRead',
  eatPorridge: 'deskRead',
  eatRice: 'deskRead',
  eatBaozi: 'deskRead',
  eatSandwich: 'deskRead',
  eatOnigiri: 'deskRead',
  eatRoujiamo: 'deskRead',
  eatOsmanthus: 'deskRead',
  eatTanghulu: 'deskRead',
  eatWalnut: 'deskRead',
  eatOrange: 'deskRead',
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// 书桌场景里台灯的暖光叠在绿幕上会偏成黄绿/柠檬黄。只在台灯附近（归一化坐标）
// 把这类像素还原成半透明暖黄光，避免误伤人物肤色、灯罩高光和木质桌面。
const GLOW_BOX = { x0: 0, y0: 0.2, x1: 0.41, y1: 0.62 };
const GLOW_MOODS = ['deskRead', 'eyeMassage', ...Object.keys(SHARED_LAYOUT)];
// 这几个姿势没有绿色道具，手指缝里残留的暗绿阴影可以按更宽的阈值抠掉。
const LOOSE_KEY_MOODS = ['stretch', 'wash', 'sleep'];

function isGlow(r, g, b) {
  return g > 112 && r > 60 && b < 0.55 * g && g - b > 95 && r <= 1.16 * g;
}

function keyFrame(rgb, w, h, glow, loose) {
  const n = w * h;
  const gnMin = loose ? 30 : 40;
  const gMin = loose ? 78 : 95;
  const greenness = new Int16Array(n);
  const isGreen = new Uint8Array(n);
  const bx0 = glow ? glow.x0 * w : 0;
  const bx1 = glow ? glow.x1 * w : 0;
  const by0 = glow ? glow.y0 * h : 0;
  const by1 = glow ? glow.y1 * h : 0;
  const inGlowBox = (i) => {
    if (!glow) return false;
    const x = i % w;
    const y = (i - x) / w;
    return x >= bx0 && x < bx1 && y >= by0 && y < by1;
  };
  for (let i = 0; i < n; i += 1) {
    const r = rgb[i * 3];
    const g = rgb[i * 3 + 1];
    const b = rgb[i * 3 + 2];
    const gn = g - Math.max(r, b);
    greenness[i] = gn;
    if (gn > gnMin && g > gMin && !(inGlowBox(i) && isGlow(r, g, b))) isGreen[i] = 1;
  }

  const dist = new Uint8Array(n).fill(255);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  for (let i = 0; i < n; i += 1) {
    if (isGreen[i]) {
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
    if (isGreen[i]) continue;
    let r = rgb[i * 3];
    let g = rgb[i * 3 + 1];
    let b = rgb[i * 3 + 2];
    let alpha = 255;
    if (inGlowBox(i) && isGlow(r, g, b)) {
      // 把黄绿光晕还原成半透明暖黄光，叠在纸色背景上像灯在亮
      const t = clamp((r - 90) / 140, 0, 1);
      rgba[o] = 255;
      rgba[o + 1] = Math.round(204 + 20 * t);
      rgba[o + 2] = Math.round(126 - 34 * t);
      rgba[o + 3] = Math.round(255 * Math.pow(t, 0.85));
      continue;
    }
    const d = dist[i];
    if (d <= 3) {
      const gn = greenness[i];
      alpha = Math.round(255 * clamp(1 - (gn - 16) / 30, 0, 1));
      if (d <= 2) alpha = Math.round(alpha * (d === 1 ? 0.78 : 0.92));
      if (gn > 12) {
        const cap = Math.max(r, b) + 2;
        if (g > cap) g = cap;
        r = Math.min(255, Math.round(r * 1.02));
        b = Math.min(255, Math.round(b * 1.03));
      }
    }
    rgba[o] = r;
    rgba[o + 1] = g;
    rgba[o + 2] = b;
    rgba[o + 3] = clamp(alpha, 0, 255);
  }

  const seen = new Uint8Array(n);
  const keep = new Uint8Array(n);
  for (let start = 0; start < n; start += 1) {
    if (seen[start] || rgba[start * 4 + 3] < 14) continue;
    head = 0;
    tail = 0;
    queue[tail++] = start;
    seen[start] = 1;
    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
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
    if (tail >= 20) {
      for (let q = 0; q < tail; q += 1) keep[queue[q]] = 1;
    }
  }
  for (let i = 0; i < n; i += 1) {
    if (!keep[i]) rgba[i * 4 + 3] = 0;
  }
  return rgba;
}

async function detectCrop(videoFile, mood) {
  const sampleDir = path.join(workRoot, `${mood}-sample`);
  fs.rmSync(sampleDir, { recursive: true, force: true });
  fs.mkdirSync(sampleDir, { recursive: true });
  execFileSync(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-i', videoFile,
    '-vf', 'fps=2',
    '-start_number', '0',
    path.join(sampleDir, 's-%03d.png'),
  ]);
  const files = fs.readdirSync(sampleDir).filter((f) => f.endsWith('.png')).sort();
  if (!files.length) throw new Error(`No sample frames for "${mood}"`);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -1;
  let maxY = -1;
  let vw = 0;
  let vh = 0;
  for (const file of files) {
    const { data, info } = await sharp(path.join(sampleDir, file))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    vw = info.width;
    vh = info.height;
    for (let y = 0; y < vh; y += 2) {
      const row = y * vw * 3;
      for (let x = 0; x < vw; x += 2) {
        const i = row + x * 3;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const gn = g - Math.max(r, b);
        if (!(gn > 44 && g > 100)) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }
  fs.rmSync(sampleDir, { recursive: true, force: true });
  if (maxX < 0 || vw === 0) throw new Error(`Could not find character bounds for "${mood}"`);
  const pad = 16;
  const contentW = maxX - minX + 1;
  const contentH = maxY - minY + 1;
  const cropH = Math.min(vh, contentH + pad * 2);
  const minW = Math.round((cropH * MIN_OUT_W) / FRAME_H);
  const cropW = Math.min(vw, Math.max(contentW + pad * 2, minW));
  const cx = (minX + maxX) / 2;
  const left = clamp(Math.round(cx - cropW / 2), 0, vw - cropW);
  const top = clamp(Math.round(minY - pad), 0, vh - cropH);
  let outW = Math.max(2, Math.round((cropW * FRAME_H) / cropH / 2) * 2);
  let outH = FRAME_H;
  const maxOutW = 560;
  if (outW > maxOutW) {
    outW = maxOutW;
    outH = Math.max(2, Math.round((cropH * maxOutW) / cropW / 2) * 2);
  }
  console.log(`${mood}: source ${vw}x${vh}, bbox ${minX},${minY}..${maxX},${maxY}, crop ${cropW}x${cropH}+${left}+${top} -> ${outW}x${outH}`);
  return { crop: { left, top, width: cropW, height: cropH }, outW, outH };
}

async function resolveLayout(mood, videoFile) {
  if (CROPS[mood]) {
    const crop = CROPS[mood];
    if (crop.width !== FRAME_W || crop.height !== FRAME_H) {
      throw new Error(`Crop for "${mood}" must be ${FRAME_W}x${FRAME_H}`);
    }
    return { crop, outW: FRAME_W, outH: FRAME_H };
  }
  if (!AUTO_MOODS.includes(mood)) throw new Error(`No crop window configured for "${mood}"`);
  const shared = SHARED_LAYOUT[mood];
  if (shared) {
    const baseVideo = path.join(videoDir, `${shared}.mp4`);
    if (fs.existsSync(baseVideo)) {
      const layout = await detectCrop(baseVideo, shared);
      console.log(`${mood}: reusing ${shared} layout -> ${layout.outW}x${layout.outH}`);
      return layout;
    }
  }
  return detectCrop(videoFile, mood);
}

async function processVideo(mood) {
  const videoFile = path.join(videoDir, `${mood}.mp4`);
  const { crop, outW, outH } = await resolveLayout(mood, videoFile);

  const frameDir = path.join(workRoot, mood);
  const keyedDir = path.join(workRoot, `${mood}-keyed`);
  for (const dir of [frameDir, keyedDir]) {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
  }

  const filters = [`fps=${FPS}`, `crop=${crop.width}:${crop.height}:${crop.left}:${crop.top}`];
  if (outW !== crop.width || outH !== crop.height) {
    filters.push(`scale=${outW}:${outH}:flags=lanczos`);
  }
  execFileSync(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-i', videoFile,
    '-vf', filters.join(','),
    '-start_number', '0',
    path.join(frameDir, 'f-%03d.png'),
  ]);

  const frameFiles = fs.readdirSync(frameDir).filter((f) => f.endsWith('.png')).sort();
  const total = frameFiles.length;
  if (total < 12) throw new Error(`Too few frames extracted for "${mood}": ${total}`);

  const keyed = [];
  const glow = GLOW_MOODS.includes(mood) ? GLOW_BOX : null;
  const loose = LOOSE_KEY_MOODS.includes(mood);
  for (let i = 0; i < total; i += 1) {
    const { data, info } = await sharp(path.join(frameDir, frameFiles[i]))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    if (info.width !== outW || info.height !== outH) {
      throw new Error(`Unexpected frame size ${info.width}x${info.height} for "${mood}"`);
    }
    keyed.push(keyFrame(data, outW, outH, glow, loose));
  }

  // The generated clip starts and ends in different poses, so a plain loop jumps.
  // Playing forward then backward yields a seamless, ghost-free cycle.
  const frames = keyed.concat(keyed.slice(1, -1).reverse());
  const loopCount = frames.length;

  for (let i = 0; i < frames.length; i += 1) {
    await sharp(frames[i], { raw: { width: outW, height: outH, channels: 4 } })
      .png({ compressionLevel: 6 })
      .toFile(path.join(keyedDir, `k-${String(i).padStart(3, '0')}.png`));
  }

  const outFile = path.join(outDir, `${mood}.webp`);
  execFileSync(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-framerate', String(FPS),
    '-i', path.join(keyedDir, 'k-%03d.png'),
    '-c:v', 'libwebp_anim',
    '-lossless', '0',
    '-quality', String(QUALITY),
    '-preset', 'drawing',
    '-loop', '0',
    '-an',
    outFile,
  ]);

  const size = fs.statSync(outFile).size;
  console.log(`${mood}: ${total} frames @ ${FPS}fps -> ping-pong loop ${frames.length} frames (${(frames.length / FPS).toFixed(2)}s), ${outW}x${outH}, ${(size / 1024).toFixed(0)} KB`);

  // Static fallback sprite shares the clip's first keyed frame so sizes line up.
  const firstPng = await sharp(frames[0], { raw: { width: outW, height: outH, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
  await sharp(firstPng).toFile(path.join(spriteDir, `${mood}.png`));

  // Preview frame over the pet's warm paper backdrop for quick inspection.
  const bg = Buffer.from(`<svg width="${outW}" height="${outH}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#f6efe2"/></svg>`);
  const mid = frames[Math.floor(frames.length / 2)];
  const midPng = await sharp(mid, { raw: { width: outW, height: outH, channels: 4 } }).png().toBuffer();
  await sharp(bg)
    .composite([{ input: midPng }])
    .png()
    .toFile(path.join(previewDir, `${mood}-preview.png`));
  await sharp(bg)
    .composite([{ input: firstPng }])
    .png()
    .toFile(path.join(previewDir, `${mood}-first.png`));

  fs.rmSync(frameDir, { recursive: true, force: true });
  fs.rmSync(keyedDir, { recursive: true, force: true });
  return { mood, frames: frames.length, width: outW, height: outH };
}

(async () => {
  const only = process.argv.slice(2).filter((arg) => !arg.startsWith('-'));
  const allMoods = [...Object.keys(CROPS), ...AUTO_MOODS];
  for (const mood of allMoods) {
    if (only.length && !only.includes(mood)) continue;
    if (fs.existsSync(path.join(videoDir, `${mood}.mp4`))) {
      await processVideo(mood);
    }
  }
  const clips = [];
  const dims = {};
  for (const mood of allMoods) {
    const file = path.join(outDir, `${mood}.webp`);
    if (!fs.existsSync(file)) continue;
    const meta = await sharp(file).metadata();
    clips.push(mood);
    dims[mood] = { width: meta.width, height: meta.height };
  }
  fs.writeFileSync(
    path.join(outDir, 'manifest.json'),
    JSON.stringify({ clips, fps: FPS, width: FRAME_W, height: FRAME_H, dims }, null, 2) + '\n',
  );
  console.log('animations manifest:', clips.join(', ') || '(none)');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
