'use strict';
const cv = document.getElementById('sky'), ctx = cv.getContext('2d'), btn = document.getElementById('sound');
const RAMP = '.:-=+*01&%$#@';            // dark to bright
const BOX = { x: 255, y: 108, w: 342, h: 140 };  // sleigh + reindeer in the source
const MOON = { x: 298, y: 167, r: 138 };
let W, H, cell, src, moonCells = [], santaCells = [], textCells = [];
let moonLayer, santaLayer, start = null, lastFlicker = 0;

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;
const pick = s => s[Math.random() * s.length | 0];

/* ---------- image analysis ---------- */
function analyse(img) {
  const c = canvas(597, 335), g = c.getContext('2d');
  g.drawImage(img, 0, 0, 597, 335);
  const d = g.getImageData(0, 0, 597, 335).data;
  const lum = new Uint8Array(597 * 335), bins = [];
  const rad = (x, y) => Math.hypot(x - MOON.x, y - MOON.y) | 0;
  for (let i = 0; i < lum.length; i++) {
    lum[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2];
    (bins[rad(i % 597, i / 597 | 0)] ||= []).push(lum[i]);
  }
  // median brightness per ring = sky / moon glow without the reindeer
  const med = bins.map(b => b.sort((a, z) => a - z)[b.length >> 1]);
  const mask = new Uint8Array(lum.length);
  for (let y = BOX.y; y < BOX.y + BOX.h; y++) for (let x = BOX.x; x < 597; x++) {
    const i = y * 597 + x, r = rad(x, y);
    mask[i] = r < 134 ? lum[i] < 105
      : x > 385 && y > .33 * x - 28 && y < .45 * x - 22 && (lum[i] < med[r] - 12 || lum[i] > med[r] + 30);
  }
  return { lum, mask };
}

/* ---------- character layers ---------- */
function buildCells() {
  const { lum, mask } = src;
  const size = Math.min(W * .92, H * .55);            // moon diameter on screen
  const cols = Math.min(84, Math.floor(size / 5));
  moonCells = [];
  for (let j = 0; j < cols; j++) for (let i = 0; i < cols; i++) {
    const nx = (i + .5) / cols * 2 - 1, ny = (j + .5) / cols * 2 - 1;
    if (nx * nx + ny * ny > 1) continue;
    const x = MOON.x + nx * MOON.r | 0, y = MOON.y + ny * MOON.r | 0, p = y * 597 + x;
    const v = clamp((lum[mask[p] ? (2 * MOON.y - y) * 597 + x : p] - 90) / 160);  // Santa removed from moon
    moonCells.push({ x: i, y: j, v, seed: Math.random() });
  }
  moonLayer = canvas(size, size); moonLayer.step = size / cols;

  const sw = Math.min(W * .95, H * 1.1), sc = Math.min(120, Math.floor(sw / 4.5));
  const step = sw / sc, rows = Math.floor(sc * BOX.h / BOX.w);
  santaCells = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < sc; i++) {
    let hit = 0, sum = 0;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const x = BOX.x + (i + a / 3) / sc * BOX.w | 0, y = BOX.y + (j + b / 3) / rows * BOX.h | 0;
      if (mask[y * 597 + x]) { hit++; sum += lum[y * 597 + x]; }
    }
    // dark silhouette is drawn in light characters so it shows on black
    if (hit > 1) santaCells.push({ x: i, y: j, v: clamp(.6 + hit / 30), seed: Math.random() });
  }
  // reins
  for (let x = 352; x < 396; x += 4) {
    santaCells.push({ x: (x - BOX.x) / BOX.w * sc | 0, y: (172 - (x - 352) * .12 - BOX.y) / BOX.h * rows | 0, v: .25, seed: 1 });
  }
  santaLayer = canvas(sw, rows * step); santaLayer.step = step;
  buildText();
  paint(moonLayer, moonCells); paint(santaLayer, santaCells);
}

function buildText() {
  const lines = W < 700 ? ['HAPPY', 'CHRISTMAS'] : ['HAPPY CHRISTMAS'];
  const g0 = canvas(1, 1).getContext('2d'); g0.font = 'bold 100px monospace';
  const fs = Math.min(W * .9 / Math.max(...lines.map(l => g0.measureText(l).width)) * 100, H * .16);
  const tw = W, th = Math.ceil(fs * 1.15 * lines.length);
  const c = canvas(tw, th), g = c.getContext('2d');
  g.font = `bold ${fs}px monospace`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, tw / 2, fs * 1.15 * (i + .5)));
  const d = g.getImageData(0, 0, tw, th).data;
  const s = Math.max(4, fs / 14), top = H * .66 - th / 2;
  textCells = [];
  for (let y = s / 2; y < th; y += s) for (let x = s / 2; x < tw; x += s) {
    if (d[((y | 0) * c.width + (x | 0)) * 4 + 3] > 120)
      textCells.push({ x, y: y + top, s, ch: pick('01#@&%$'), seed: Math.random(), born: null });
  }
}

function paint(layer, cells) {
  const g = layer.getContext('2d'), s = layer.step;
  g.clearRect(0, 0, layer.width, layer.height);
  g.font = `bold ${s * 1.35}px monospace`; g.textBaseline = 'top';
  if (layer === santaLayer) {
    g.fillStyle = '#000';
    for (const c of cells) g.fillRect((c.x - 1) * s, (c.y - 1) * s, s * 3, s * 3);
  }
  for (const c of cells) {
    let ch = RAMP[Math.round(c.v * (RAMP.length - 1))];
    if (Math.random() < .04) ch = pick('01');
    const l = 45 + c.v * 205 | 0;
    g.fillStyle = `rgb(${l},${l},${l})`;
    g.fillText(ch, c.x * s, c.y * s);
  }
}

/* ---------- timeline ---------- */
// time, x, y (screen fractions), scale, facing (1 right, -1 left)
const PATH = [[2, .52, .32, .06, 1], [4.5, .5, .34, .7, 1], [6.5, .52, .4, .95, 1], [7.8, 1.6, .42, 1, 1],
  [7.9, -.55, .5, .75, 1], [11.5, .65, .5, .7, 1], [13, 1.05, .4, .45, 1], [15, .8, .18, .03, 1]];

function pose(t) {
  let i = 0; while (i < PATH.length - 2 && t > PATH[i + 1][0]) i++;
  const a = PATH[i], b = PATH[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]));
  return { x: mix(a[1], b[1], k) * W, y: mix(a[2], b[2], k) * H + Math.sin(t * 3) * 4, s: mix(a[3], b[3], k), f: a[4] };
}

function frame(now) {
  requestAnimationFrame(frame);
  start ??= now;
  const t = (now - start) / 1000;
  if (now - lastFlicker > 140) { paint(moonLayer, moonCells); paint(santaLayer, santaCells); lastFlicker = now; }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);

  // moon: forms cell by cell, then fades away before the greeting
  const fade = 1 - ease((t - 7) / 3);
  if (fade > 0) {
    const n = moonLayer.width, s = moonLayer.step, form = t / 2.2;
    const x = W / 2 - n / 2, y = H * .32 - n / 2;
    ctx.globalAlpha = fade * .75;
    if (form >= 1) ctx.drawImage(moonLayer, x, y);
    else for (const c of moonCells) if (c.seed < form) ctx.drawImage(moonLayer, c.x * s, c.y * s, s, s, x + c.x * s, y + c.y * s, s, s);
  }

  const p = pose(t), flying = t > 2 && t < 15;
  const rear = p.x - santaLayer.width * p.s / 2;

  // greeting: written where the sleigh has passed
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (t > 7.9) for (const c of textCells) {
    if (c.born === null && (c.x < rear + c.seed * 20 || t > 12.3)) c.born = t, c.from = Math.min(p.y, H * .55);
    if (c.born === null) continue;
    const k = ease((t - c.born) / 1.4), loose = 1 - k;
    if (Math.random() < .004) c.ch = pick('01#@&%$');
    ctx.globalAlpha = .45 + .55 * k - .2 * Math.random() * (c.seed < .15);
    ctx.fillStyle = '#e8e8ec';
    ctx.font = `bold ${c.s * 1.35}px monospace`;
    ctx.fillText(c.ch, c.x + Math.sin(c.seed * 90) * 14 * loose, mix(c.from, c.y, k));
  }

  if (!flying) return;
  // loose characters streaming behind the sleigh
  ctx.font = '11px monospace'; ctx.fillStyle = '#aaa';
  for (let i = 1; i < 45; i++) {
    const q = pose(t - i * .025);
    if (q.f !== p.f) break;
    ctx.globalAlpha = (1 - i / 45) * ease((t - 3) / 1);
    ctx.fillText(pick('01+*.:'), q.x - p.f * santaLayer.width * q.s * .45 + Math.sin(i * 7) * i * .5, q.y + Math.cos(i * 5) * i * .7);
  }
  ctx.save();
  ctx.globalAlpha = ease((t - 2) / 1.2) * (1 - ease((t - 14) / 1));
  ctx.translate(p.x, p.y); ctx.scale(p.s * p.f, p.s);
  ctx.drawImage(santaLayer, -santaLayer.width / 2, -santaLayer.height / 2);
  ctx.restore();
}

/* ---------- Jingle Bells via Web Audio ---------- */
const AC = window.AudioContext || window.webkitAudioContext;
const N = { C: 261.6, D: 293.7, E: 329.6, F: 349.2, G: 392 };
const TUNE = 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2'.split(' ');
let audio, master, on = false, timer;

function play() {
  let at = audio.currentTime + .05;
  for (const n of TUNE) {
    const len = parseFloat(n.slice(1)) * .28, o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle'; o.frequency.value = N[n[0]] * 2;
    g.gain.setValueAtTime(.0001, at);
    g.gain.exponentialRampToValueAtTime(1, at + .02);
    g.gain.exponentialRampToValueAtTime(.001, at + len);
    o.connect(g).connect(master); o.start(at); o.stop(at + len);
    at += len;
  }
  timer = setTimeout(play, (at - audio.currentTime) * 1000);
}

function setSound(want) {
  if (!AC) { btn.textContent = '[ no audio ]'; return; }
  clearTimeout(timer);
  if (master) master.disconnect();
  on = want;
  btn.textContent = on ? '[ sound on ]' : '[ sound off ]';
  if (!on) return;
  audio ||= new AC(); audio.resume();
  master = audio.createGain(); master.gain.value = .08; master.connect(audio.destination);
  play();
}
btn.addEventListener('click', () => setSound(!on));
addEventListener('pointerup', e => { if (!audio && e.target !== btn) setSound(true); });
document.addEventListener('visibilitychange', () => { if (audio) audio[document.hidden ? 'suspend' : 'resume'](); });

/* ---------- setup ---------- */
function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  ctx.setTransform(d, 0, 0, d, 0, 0);
  if (src) buildCells();
}
let wait;
addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(resize, 200); });

const img = new Image();
img.onload = () => {
  try { src = analyse(img); } catch (e) { return fail('Could not read the image.'); }
  resize(); requestAnimationFrame(frame);
};
img.onerror = () => fail('Image data failed to load.');
function fail(msg) { resize(); ctx.fillStyle = '#fff'; ctx.font = '14px monospace'; ctx.fillText(msg, 16, 40); }
img.src = SANTA_IMAGE;   // embedded in santa-image.js
