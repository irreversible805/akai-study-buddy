'use strict';

// 由 shots/ 实拍截图、animations/*.webp 成品帧、characters/ 坐姿静帧与水墨底图生成 docs/images/ 的 README 配图：
// 横幅（banner.png / social-preview.png）、气泡与题签（bubbles/、titles/）、动图（*.gif）、静态配图。
// 前置：npx electron . --shot shots（窗口实拍）、assets/raw/banner/ink-bg.png（ImageGen 水墨底图，不入库；缺失时跳过横幅并保留已有文件）。
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { FOOD_MENU } = require('../src/rhythm');

const ROOT = path.join(__dirname, '..');
const SHOTS = path.join(ROOT, 'shots');
const ANIM_DIR = path.join(ROOT, 'src', 'renderer', 'assets', 'animations');
const CHAR_DIR = path.join(ROOT, 'src', 'renderer', 'assets', 'characters');
const BANNER_BG = path.join(ROOT, 'assets', 'raw', 'banner', 'ink-bg.png');
const OUT = path.join(ROOT, 'docs', 'images');

const BG = '#F4EEE2';
const INK = '#3B2F23';
const MUTED = '#7A6A55';
const FONT = 'Microsoft YaHei';

const svg = (w, h, body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);

function must(name) {
  const p = path.join(SHOTS, name);
  if (!fs.existsSync(p)) throw new Error(`缺少 shots/${name}：先跑 npx electron . --shot shots`);
  return p;
}

async function copyShot(name, out) {
  await sharp(must(name)).png({ compressionLevel: 9 }).toFile(path.join(OUT, out));
}

function textSvg(width, height, items) {
  const body = items
    .map((t) => `<text x="${t.x}" y="${t.y}" text-anchor="${t.anchor || 'middle'}" font-family="${FONT}" font-size="${t.size || 17}" font-weight="${t.weight || 400}" fill="${t.fill || MUTED}">${t.text}</text>`)
    .join('');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`);
}

async function compose(outName, width, height, layers) {
  await sharp({ create: { width, height, channels: 3, background: BG } })
    .composite(layers)
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, outName));
  console.log('wrote docs/images/' + outName, `${width}x${height}`);
}

// 十六样吃喝：坐姿书桌场景静帧（characters/<clip>.png，560x530），4x4 网格 + 菜名
async function foodsGrid(outName) {
  const cols = 4;
  const cellW = 200;
  const imgH = Math.round((530 / 560) * cellW);
  const labelH = 30;
  const pad = 26;
  const gapX = 14;
  const gapY = 8;
  const rows = Math.ceil(FOOD_MENU.length / cols);
  const width = pad * 2 + cols * cellW + (cols - 1) * gapX;
  const height = pad * 2 + rows * (imgH + labelH) + (rows - 1) * gapY;
  const layers = [];
  const labels = [];
  for (let i = 0; i < FOOD_MENU.length; i += 1) {
    const item = FOOD_MENU[i];
    const buf = await sharp(path.join(CHAR_DIR, `${item.clip}.png`))
      .resize({ width: cellW })
      .png()
      .toBuffer({ resolveWithObject: true });
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = pad + col * (cellW + gapX);
    const top = pad + row * (imgH + labelH + gapY);
    layers.push({ input: buf.data, left, top });
    labels.push({ x: left + cellW / 2, y: top + imgH + 22, text: item.name, size: 17, fill: INK });
  }
  layers.push({ input: textSvg(width, height, labels), left: 0, top: 0 });
  await compose(outName, width, height, layers);
}

// ---------- 氛围横幅（1280x640，同时作为社交预览图 social-preview.png） ----------
async function banner() {
  if (!fs.existsSync(BANNER_BG)) {
    console.warn('跳过横幅：缺少 assets/raw/banner/ink-bg.png（ImageGen 生成的水墨底图，不入库），保留已有 banner.png / social-preview.png');
    return;
  }
  const W = 1280;
  const H = 640;
  // 底图：等比缩到 1280 宽，再取 1280x640 窗口（裁掉右下角 AI 生成水印）
  const bgBuf = await sharp(BANNER_BG)
    .resize({ width: W })
    .extract({ left: 0, top: 42, width: W, height: H })
    .png()
    .toBuffer();
  const layers = [];

  // 左侧纸色薄罩：给文字让出干净的底
  layers.push({
    input: svg(
      W,
      H,
      `<defs><linearGradient id="veil" x1="0" y1="0" x2="1" y2="0">` +
        `<stop offset="0" stop-color="#F6EFDF" stop-opacity="0.86"/>` +
        `<stop offset="0.34" stop-color="#F6EFDF" stop-opacity="0.72"/>` +
        `<stop offset="0.60" stop-color="#F6EFDF" stop-opacity="0"/>` +
        `</linearGradient></defs><rect width="${W}" height="${H}" fill="url(#veil)"/>`
    ),
    left: 0,
    top: 0,
  });

  // 主人物：手捧书卷的站姿立绘（idle.png，331x760），右侧放大，脚部略出画
  const figH = 616;
  const fig = await sharp(path.join(CHAR_DIR, 'idle.png'))
    .resize({ height: figH })
    .png()
    .toBuffer({ resolveWithObject: true });
  layers.push({ input: fig.data, left: 986, top: 34 });

  // 人物脚下的云雾团（径向渐变），再叠底部入雾：纸色自下而上渐显，裤脚隐进雾里
  layers.push({
    input: svg(
      W,
      H,
      `<defs><radialGradient id="cloud" cx="0.5" cy="0.5" r="0.5">` +
        `<stop offset="0" stop-color="#F5EEDD" stop-opacity="0.78"/>` +
        `<stop offset="0.55" stop-color="#F5EEDD" stop-opacity="0.42"/>` +
        `<stop offset="1" stop-color="#F5EEDD" stop-opacity="0"/>` +
        `</radialGradient></defs><ellipse cx="1120" cy="612" rx="330" ry="105" fill="url(#cloud)"/>`
    ),
    left: 0,
    top: 0,
  });
  layers.push({
    input: svg(
      W,
      H,
      `<defs><linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">` +
        `<stop offset="0" stop-color="#F4EDDC" stop-opacity="0"/>` +
        `<stop offset="0.55" stop-color="#F4EDDC" stop-opacity="0.42"/>` +
        `<stop offset="1" stop-color="#F4EDDC" stop-opacity="0.97"/>` +
        `</linearGradient></defs><rect x="0" y="370" width="${W}" height="${H - 370}" fill="url(#mist)"/>`
    ),
    left: 0,
    top: 0,
  });

  // 题字区：眉题 / 楷体标题 + 朱印 / 副标 / 两行卖点 / 页脚（标题 7 字，略缩字号，朱印右移到标题末尾）
  layers.push({
    input: svg(
      W,
      H,
      `<text x="86" y="196" font-family="Microsoft YaHei Light" font-size="19" letter-spacing="7" fill="#8E7654">开 源 桌 宠 · 学 者 陪 读</text>
<text x="80" y="330" font-family="STKaiti" font-size="96" letter-spacing="6" fill="#33261A">阿楷·学习搭子</text>
<rect x="806" y="266" width="44" height="44" rx="8" fill="#B2442C" opacity="0.92"/>
<text x="828" y="299" text-anchor="middle" font-family="STKaiti" font-size="30" fill="#FBF3E2">楷</text>
<line x1="86" y1="378" x2="270" y2="378" stroke="#9B875F" stroke-width="2" opacity="0.6"/><circle cx="282" cy="378" r="3" fill="#9B875F" opacity="0.6"/>
<text x="84" y="440" font-family="STKaiti" font-size="40" fill="#4A3A28">陪你专注读书的学者桌宠</text>
<text x="86" y="500" font-family="Microsoft YaHei Light" font-size="23" fill="#67553F">31 段视频动画 · 专注书桌读书 · 捏睛明穴 · 十六种吃喝</text>
<text x="86" y="538" font-family="Microsoft YaHei Light" font-size="23" fill="#67553F">分心护盾 · 手机专注监督 · 139 位人物故事 · 免安装</text>
<text x="86" y="600" font-family="Microsoft YaHei Light" font-size="17" letter-spacing="1" fill="#8B7A62">Electron · Windows 10/11 x64 · MIT License</text>`
    ),
    left: 0,
    top: 0,
  });

  const buf = await sharp(bgBuf).composite(layers).png({ compressionLevel: 9 }).toBuffer();
  fs.writeFileSync(path.join(OUT, 'banner.png'), buf);
  fs.writeFileSync(path.join(OUT, 'social-preview.png'), buf);
  console.log('wrote docs/images/banner.png + social-preview.png', `${W}x${H}`);
}

// ---------- 圆滑气泡框与楷体题签（透明底 PNG，亮/暗色主题下都清晰） ----------
function estW(str, size, ls = 0) {
  let w = 0;
  let n = 0;
  for (const ch of str) {
    if (/[\u2E80-\u9FFF\uFF00-\uFFEF\u3000-\u303F\u2014\u2026]/.test(ch)) w += size;
    else if (ch === ' ') w += size * 0.3;
    else if (/[A-Z]/.test(ch)) w += size * 0.7;
    else w += size * 0.56;
    n += 1;
  }
  return w + Math.max(0, n - 1) * ls;
}

const PAPER_SHADOW = `<filter id="sh" x="-20%" y="-30%" width="140%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="8" result="blur"/><feOffset in="blur" dx="0" dy="6" result="off"/><feFlood flood-color="#3B2A1A" flood-opacity="0.20" result="col"/><feComposite in="col" in2="off" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const PAPER_FILL = `<linearGradient id="pf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF8"/><stop offset="1" stop-color="#FAF3E6"/></linearGradient>`;
const PAPER_STROKE = '#D8C5A5';

function bubblePath(x, y, w, h, r, tail) {
  if (!tail) {
    return `M ${x + r},${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w},${y + r} V ${y + h - r} A ${r} ${r} 0 0 1 ${x + w - r},${y + h} H ${x + r} A ${r} ${r} 0 0 1 ${x},${y + h - r} V ${y + r} A ${r} ${r} 0 0 1 ${x + r},${y} Z`;
  }
  const { side, cx, bw = 40, th = 16 } = tail;
  const xa = cx - bw / 2;
  const xb = cx + bw / 2;
  const yb = y + h;
  if (side === 'left') {
    const xt = cx - 16;
    return `M ${x + r},${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w},${y + r} V ${y + h - r} A ${r} ${r} 0 0 1 ${x + w - r},${yb} H ${xb} C ${xb - 5},${yb + th * 0.42} ${xt + 7},${yb + th * 0.8} ${xt},${yb + th} C ${xt + 11},${yb + th * 0.78} ${xa + 2},${yb + th * 0.4} ${xa},${yb} H ${x + r} A ${r} ${r} 0 0 1 ${x},${y + h - r} V ${y + r} A ${r} ${r} 0 0 1 ${x + r},${y} Z`;
  }
  const xt = cx + 16;
  return `M ${x + r},${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w},${y + r} V ${y + h - r} A ${r} ${r} 0 0 1 ${x + w - r},${yb} H ${xb} C ${xb + 5},${yb + th * 0.42} ${xt - 7},${yb + th * 0.8} ${xt},${yb + th} C ${xt - 11},${yb + th * 0.78} ${xa - 2},${yb + th * 0.4} ${xa},${yb} H ${x + r} A ${r} ${r} 0 0 1 ${x},${y + h - r} V ${y + r} A ${r} ${r} 0 0 1 ${x + r},${y} Z`;
}

// 气泡：与桌宠气泡同款（纸色渐变 + 细边 + 软阴影 + 弯尾），说话人小标 + 楷体台词
function bubbleSvg({ label, lines, tail = 'left', size = 34, labelSize = 17, padX = 56, padTop = 26, lineH = 50, labelGap = 15, r = 34, tailH = 16 }) {
  const ls = 1.2;
  const textW = Math.max(...lines.map((l) => estW(l, size, ls)));
  const bw = Math.ceil(textW) + padX * 2;
  const M = 26;
  const topM = 22;
  const labelBase = topM + padTop + labelSize * 0.92;
  const firstBase = label ? labelBase + labelGap + size * 0.85 : topM + padTop + size * 0.85;
  const lastBase = firstBase + (lines.length - 1) * lineH;
  const bottom = lastBase + size * 0.3 + padTop;
  const bh = Math.ceil(bottom - topM);
  const W = bw + M * 2;
  const H = topM + bh + (tail ? tailH : 0) + 40;
  const x0 = M;
  const y0 = topM;
  const tx = x0 + padX - 2;
  let tailDef = null;
  if (tail === 'left') tailDef = { side: 'left', cx: x0 + 82, th: tailH };
  if (tail === 'right') tailDef = { side: 'right', cx: x0 + bw - 82, th: tailH };
  const d = bubblePath(x0, y0, bw, bh, r, tailDef);
  let txt = '';
  if (label) {
    txt += `<text x="${tx + 2}" y="${labelBase.toFixed(1)}" font-family="Microsoft YaHei" font-weight="700" font-size="${labelSize}" letter-spacing="3" fill="#A37B4B">${label}</text>`;
  }
  lines.forEach((l, i) => {
    txt += `<text x="${tx}" y="${(firstBase + i * lineH).toFixed(1)}" font-family="STKaiti" font-size="${size}" letter-spacing="${ls}" fill="#33291F">${l}</text>`;
  });
  const body = `<defs>${PAPER_FILL}${PAPER_SHADOW}</defs><g filter="url(#sh)"><path d="${d}" fill="url(#pf)" stroke="${PAPER_STROKE}" stroke-width="1.6"/></g>${txt}`;
  return { buf: svg(W, H, body), w: W, h: H };
}

// 题签：纸色圆角胶囊 + 两侧朱点 + 楷体标题（可带拉丁小字眉题）
function titleSvg({ text, eyebrow, size = 40, h = 90, ls = 10, padX = 56, dots = true, sub = false }) {
  const textW = estW(text, size, ls);
  const dotR = sub ? 3 : 4.2;
  const gapDot = sub ? 16 : 24;
  const orn = dots ? gapDot + dotR * 2 : 0;
  const bw = Math.ceil(textW + orn * 2 + padX * 2);
  const M = 28;
  const topM = 20;
  const W = bw + M * 2;
  const ebH = eyebrow ? 34 : 0;
  const H = topM + h + 16 + ebH;
  const x0 = M;
  const y0 = topM;
  const r = h / 2;
  const cy = y0 + h / 2;
  const base = cy + size * 0.355;
  let body = `<defs>${PAPER_FILL}${PAPER_SHADOW}</defs><g filter="url(#sh)"><rect x="${x0}" y="${y0}" width="${bw}" height="${h}" rx="${r}" fill="url(#pf)" stroke="${PAPER_STROKE}" stroke-width="1.6"/></g>`;
  if (dots) {
    body += `<circle cx="${x0 + padX + dotR}" cy="${cy}" r="${dotR}" fill="#B2442C" opacity="0.9"/>`;
    body += `<circle cx="${x0 + bw - padX - dotR}" cy="${cy}" r="${dotR}" fill="#B2442C" opacity="0.9"/>`;
  }
  body += `<text x="${x0 + bw / 2}" y="${base.toFixed(1)}" text-anchor="middle" font-family="STKaiti" font-size="${size}" letter-spacing="${ls}" fill="#33261A">${text}</text>`;
  if (eyebrow) {
    body += `<text x="${x0 + bw / 2}" y="${y0 + h + 30}" text-anchor="middle" font-family="Microsoft YaHei Light" font-size="15" letter-spacing="7" fill="#AB8D63">${eyebrow}</text>`;
  }
  return { buf: svg(W, H, body), w: W, h: H };
}

const BUBBLES = {
  'hello.png': { label: '阿楷', lines: ['我在。你读你的，我也读我的，', '各自安静一会儿。'], tail: 'left' },
  'desk.png': { label: '阿楷', lines: ['灯下这一方书桌，就是眼下最安稳的地方。'], tail: 'right' },
  'tip.png': { label: '小贴士', lines: ['双击阿楷唤出操作栏，', '开始专注、投喂都在里面。'], tail: 'left' },
  'download.png': { label: '下载小贴士', lines: ['解压就能用，不必安装 Node.js。'], tail: 'left' },
  'phone.png': { label: '小贴士', lines: ['电脑开始专注后，', '手机解锁亮屏超过 4 秒就自动息屏。'], tail: 'left' },
  'bye.png': { label: '阿楷', lines: ['书读进去的时候，时间是安静的。'], tail: 'right' },
};

const TITLES = {
  'preview.png': { text: '预览', eyebrow: 'PREVIEW' },
  'features.png': { text: '功能', eyebrow: 'FEATURES' },
  'interact.png': { text: '互动', eyebrow: 'INTERACTION' },
  'phone-guard.png': { text: '手机专注监督', eyebrow: 'PHONE GUARD' },
  'download.png': { text: '下载与运行', eyebrow: 'DOWNLOAD' },
  'tree.png': { text: '目录', eyebrow: 'STRUCTURE' },
  'privacy.png': { text: '隐私与联网', eyebrow: 'PRIVACY' },
  'license.png': { text: '声明与许可', eyebrow: 'LICENSE' },
  'sub-direct.png': { text: '直接下载（推荐）', size: 29, h: 64, ls: 5, padX: 38, sub: true, dots: false },
  'sub-source.png': { text: '从源码跑起来', size: 29, h: 64, ls: 5, padX: 38, sub: true, dots: false },
  'sub-phone.png': { text: '构建手机端（可选）', size: 29, h: 64, ls: 5, padX: 38, sub: true, dots: false },
  'sub-assets.png': { text: '重新生成素材（可选）', size: 29, h: 64, ls: 5, padX: 38, sub: true, dots: false },
};

async function parts() {
  for (const dir of ['bubbles', 'titles']) fs.mkdirSync(path.join(OUT, dir), { recursive: true });
  const sizes = {};
  for (const [name, spec] of Object.entries(BUBBLES)) {
    const r = bubbleSvg(spec);
    await sharp(r.buf).png({ compressionLevel: 9 }).toFile(path.join(OUT, 'bubbles', name));
    sizes['bubbles/' + name] = `${r.w}x${r.h}`;
  }
  for (const [name, spec] of Object.entries(TITLES)) {
    const r = titleSvg(spec);
    await sharp(r.buf).png({ compressionLevel: 9 }).toFile(path.join(OUT, 'titles', name));
    sizes['titles/' + name] = `${r.w}x${r.h}`;
  }
  console.log('wrote bubbles + titles:', JSON.stringify(sizes));
}

// ---------- 演示动图（GIF） ----------
async function encodeGif(file, frames, delay, opts = {}) {
  const delays = Array.isArray(delay) ? delay : new Array(frames.length).fill(delay);
  await sharp(frames, { join: { animated: true } })
    .gif({ delay: delays, loop: 0, effort: 7, ...opts })
    .toFile(file);
  const m = await sharp(file, { animated: true }).metadata();
  const ds = Array.isArray(m.delay) ? m.delay : [m.delay];
  const total = ds.reduce((a, b) => a + b, 0);
  const kb = Math.round(fs.statSync(file).size / 1024);
  console.log('wrote docs/images/' + path.basename(file), `${m.width}x${m.pageHeight}`, `${m.pages} frames`, `${total} ms`, `${kb} KB`);
}

// 视频动画成品（animations/<clip>.webp，15fps 乒乓循环）→ 纸色底 GIF：
// 乒乓序列隔帧取样（step 2）仍是同周期的乒乓；flatten 到纸色底后 interFrameMaxError 把体积压到十分之一。
// canvas：可选竖版纸色画布（如睡觉 560x306 横图垫高 300x440 居中，与站姿动图等高）。
async function clipGif(outName, clip, width, { step = 2, delay = 133, ife = 16, canvas = null } = {}) {
  const { data, info } = await sharp(path.join(ANIM_DIR, `${clip}.webp`), { animated: true }).raw().toBuffer({ resolveWithObject: true });
  const pages = info.pages || 1;
  const ph = info.pageHeight || info.height;
  const frameBytes = info.width * ph * info.channels;
  const frames = [];
  for (let i = 0; i < pages; i += step) {
    const buf = Buffer.from(data.buffer, data.byteOffset + i * frameBytes, frameBytes);
    const resized = await sharp(buf, { raw: { width: info.width, height: ph, channels: info.channels } })
      .resize({ width })
      .flatten({ background: BG })
      .png({ compressionLevel: 1 })
      .toBuffer({ resolveWithObject: true });
    if (!canvas) {
      frames.push(resized.data);
      continue;
    }
    frames.push(
      await sharp({ create: { width: canvas.width, height: canvas.height, channels: 3, background: BG } })
        .composite([{ input: resized.data, left: Math.round((canvas.width - resized.info.width) / 2), top: canvas.height - resized.info.height }])
        .png({ compressionLevel: 1 })
        .toBuffer()
    );
  }
  await encodeGif(path.join(OUT, outName), frames, delay, { interFrameMaxError: ife });
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });

  for (const [src, out] of [
    ['pet-dock.png', 'dock.png'],
    ['pet-focus.png', 'focus.png'],
    ['pet-warn.png', 'warn.png'],
    ['pet-bio.png', 'bio.png'],
    ['pet-far.png', 'far.png'],
    ['sheet-setup.png', 'setup.png'],
    ['sheet-stats.png', 'stats.png'],
    ['sheet-feed.png', 'feed.png'],
    ['sheet-settings.png', 'settings.png'],
    ['sheet-settings-rhythm.png', 'rhythm.png'],
    ['sheet-settings-phone.png', 'phone.png'],
  ]) {
    await copyShot(src, out);
  }
  await sharp(must('shield.png')).resize({ width: 1440 }).jpeg({ quality: 90, mozjpeg: true }).toFile(path.join(OUT, 'shield.jpg'));
  console.log('copied 12 shots');

  await foodsGrid('foods.png');
  await banner();
  await parts();

  await clipGif('desk-read.gif', 'deskRead', 400);
  await clipGif('eye-massage.gif', 'eyeMassage', 400);
  await clipGif('eat-noodles.gif', 'eatBowl', 400);
  await clipGif('sleep.gif', 'sleep', 300, { canvas: { width: 300, height: 440 } });
  await clipGif('idle.gif', 'idle', 240);
  await clipGif('stretch.gif', 'stretch', 240);
  console.log('done -> docs/images');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
