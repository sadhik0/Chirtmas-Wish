'use strict';
const cv = document.getElementById('sky'), ctx = cv.getContext('2d'), btn = document.getElementById('sound');
const RAMP = '.:-=+*o0&%$#@';
const COLS = 110, ROWS = 50;                       // Santa character grid (220 x 100 drawing units)
const art = Object.assign(document.createElement('canvas'), { width: COLS, height: ROWS });
const pen = art.getContext('2d', { willReadFrequently: true });
let W, H, moon = [], stars = [], text = [], cells = [], start = null, lastDraw = 0;

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const pick = s => s[Math.random() * s.length | 0];
const grey = l => `rgb(${l},${l},${l})`;

/* ---------- original Santa drawing, animated, facing right ---------- */
function shape(d, l, width) {
  const p = new Path2D(d);
  if (width) { pen.strokeStyle = grey(l); pen.lineWidth = width; pen.stroke(p); }
  else { pen.fillStyle = grey(l); pen.fill(p); }
}
function deer(x, y, phase) {
  pen.save(); pen.translate(x, y + Math.sin(phase) * 3);
  const a = Math.sin(phase) * 9, b = Math.cos(phase) * 7;
  shape(`M8 9 L${2 - a} 19 L${-7 - a} ${22 - b / 2} M12 10 L${9 - b} 21 L${3 - b} 27`, 120, 2.6);      // back legs
  shape(`M27 9 L${34 + a} 17 L${42 + a} ${19 + b / 2} M24 10 L${29 + b} 21 L${36 + b} 23`, 150, 2.6);  // front legs
  shape('M4 4 C8 -4 24 -2 30 0 L36 -12 L43 -13 L49 -8 L47 -5 L41 -6 L35 8 C28 15 10 14 6 11 Z', 185);
  shape('M5 5 L-1 0 L6 2 Z', 255);
  shape('M38 -12 L33 -22 L26 -25 M34 -20 L36 -28 M41 -13 L43 -22 L51 -27 M43 -21 L50 -20', 255, 2);
  shape('M47 -9 a2.5 2.5 0 1 0 .1 0', 255);
  pen.restore();
}
function drawSanta(t) {
  pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, COLS, ROWS);
  pen.scale(COLS / 220, ROWS / 100); pen.lineCap = pen.lineJoin = 'round';
  shape('M62 63 Q100 50 113 58 Q135 48 168 53', 110, 1.4);                  // reins
  deer(112, 56, t * 9 + 2); deer(163, 49, t * 9);
  pen.save(); pen.translate(0, Math.sin(t * 4) * 2);
  shape('M10 55 C2 40 14 27 27 34 C38 36 40 52 34 60 Z', 140);             // sack
  shape('M20 35 L17 27 L25 30 L30 26 L29 36 Z', 210);
  shape('M40 62 C36 44 44 36 54 38 C62 40 66 50 64 62 Z', 190);            // coat
  shape('M52 45 L66 55 L72 53', 190, 5);
  shape('M57 30 a7 7 0 1 0 .1 0', 150);                                    // face
  shape('M51 37 C54 50 66 50 67 38 C62 41 56 41 51 37 Z', 255);             // beard
  shape('M49 31 C50 17 64 17 66 29 Z M50 26 Q38 22 36 34 L44 27 Z', 215);  // hat
  shape('M49 31 L66 29', 255, 3.5); shape('M36 32 a3.8 3.8 0 1 0 .1 0', 255);
  shape('M8 50 C16 52 18 62 30 60 L66 60 C70 48 78 46 84 50 C76 54 80 68 68 72 L24 72 C12 70 8 60 8 50 Z', 120);
  shape('M9 50 C17 53 18 62 30 60 L66 60 C70 48 78 46 84 50', 255, 3);      // sleigh rim
  shape('M28 72 L26 82 M62 72 L65 82', 170, 2.5);
  shape('M10 76 C12 84 20 83 28 83 L76 83 C90 83 92 68 82 70', 255, 3);     // runner
  pen.restore();
  const d = pen.getImageData(0, 0, COLS, ROWS).data;
  cells = [];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const k = (j * COLS + i) * 4;
    if (d[k + 3] > 90) cells.push([i, j, clamp(d[k] / 255)]);
  }
}

/* ---------- moon, stars, greeting ---------- */
function build() {
  const R = Math.min(W * .34, H * .22), s = Math.max(5, R / 30);
  const craters = [[-.35,-.3,.32],[.2,-.45,.22],[.05,.05,.26],[.45,.1,.18],[-.15,.5,.2],[-.6,.2,.13]];
  moon = [];
  for (let y = -R; y < R; y += s) for (let x = -R; x < R; x += s) {
    const r = Math.hypot(x, y) / R;
    if (r > 1) continue;
    let v = .8 - r * r * .2 + Math.random() * .2;
    for (const [a, b, c] of craters) if (Math.hypot(x / R - a, y / R - b) < c * (.8 + Math.random() * .4)) v -= .3;
    moon.push({ x, y, v: clamp(v), s, seed: Math.random() });
  }
  stars = Array.from({ length: 70 }, () => [Math.random() * W, Math.random() * H, Math.random() * 6]);

  const lines = W < 700 ? ['HAPPY', 'CHRISTMAS'] : ['HAPPY CHRISTMAS'];
  const g0 = canvas(1, 1).getContext('2d'); g0.font = 'bold 100px monospace';
  const fs = Math.min(W * .9 / Math.max(...lines.map(l => g0.measureText(l).width)) * 100, H * .16);
  const tw = W, th = Math.ceil(fs * 1.15 * lines.length);
  const c = canvas(tw, th), g = c.getContext('2d');
  g.font = `bold ${fs}px monospace`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, tw / 2, fs * 1.15 * (i + .5)));
  const d = g.getImageData(0, 0, tw, th).data;
  const gap = Math.max(4, fs / 14), top = H * .66 - th / 2;
  text = [];
  for (let y = gap / 2; y < th; y += gap) for (let x = gap / 2; x < tw; x += gap) {
    if (d[((y | 0) * c.width + (x | 0)) * 4 + 3] > 120)
      text.push({ x, y: y + top, s: gap, ch: pick('01#@&%$'), seed: Math.random(), born: null });
  }
}

/* ---------- flight: time, x, y (screen fractions), size (share of width). Stays on screen. ---------- */
const PATH = [[1.5, .12, .07, .04], [3, .38, .13, .2], [4.6, .62, .26, .45], [6, .5, .4, .85],
  [7.2, .28, .47, .5], [8.1, .2, .52, .4], [11, .78, .5, .4], [12.2, .78, .3, .34], [13.5, .5, .2, .2], [15, .4, .24, .03]];
function curve(t, n) {                              // smooth spline through the points
  const last = PATH.length - 1;
  t = Math.max(PATH[0][0], Math.min(PATH[last][0], t));
  let i = 0; while (i < last - 1 && t > PATH[i + 1][0]) i++;
  const a = PATH[i], b = PATH[i + 1], dt = b[0] - a[0], k = (t - a[0]) / dt;
  const slope = j => { const p = PATH[Math.max(0, j - 1)], q = PATH[Math.min(last, j + 1)]; return (q[n] - p[n]) / (q[0] - p[0]); };
  const k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * a[n] + (k3 - 2 * k2 + k) * dt * slope(i) + (3 * k2 - 2 * k3) * b[n] + (k3 - k2) * dt * slope(i + 1);
}
function pose(t) {
  const v = curve(t + .3, 1) - curve(t - .3, 1);
  let f = Math.max(-1, Math.min(1, v / .06));       // always face the way it is flying
  if (Math.abs(f) < .2) f = f < 0 ? -.2 : .2;
  return { x: curve(t, 1) * W, y: curve(t, 2) * H, w: Math.max(.02, curve(t, 3)) * Math.min(W, H * 1.2), f };
}

function frame(now) {
  requestAnimationFrame(frame);
  start ??= now;
  const t = (now - start) / 1000;
  if (now - lastDraw < 30) return;
  lastDraw = now;
  ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '10px monospace'; ctx.fillStyle = '#999';
  for (const [x, y, q] of stars) { ctx.globalAlpha = .25 + .25 * Math.sin(t + q); ctx.fillText('.', x, y); }

  const fade = 1 - ease((t - 6.5) / 2);
  if (fade > 0) {
    ctx.font = `bold ${moon[0].s * 1.3}px monospace`;
    for (const c of moon) {
      if (c.seed > t / 2) continue;
      ctx.globalAlpha = fade * .55; ctx.fillStyle = grey(50 + c.v * 180 | 0);
      ctx.fillText(RAMP[c.v * (RAMP.length - 1) | 0], W / 2 + c.x, H * .28 + c.y);
    }
  }

  const p = pose(t), cw = p.w / COLS, ch = p.w * 100 / 220 / ROWS;
  if (t > 8.1) for (const c of text) {
    if (c.born === null && (c.x < p.x - p.w * .2 + c.seed * 20 || t > 11.2)) c.born = t, c.from = Math.min(p.y, H * .55);
    if (c.born === null) continue;
    const k = ease((t - c.born) / 1.4);
    if (Math.random() < .004) c.ch = pick('01#@&%$');
    ctx.globalAlpha = .5 + .5 * k; ctx.fillStyle = '#eee'; ctx.font = `bold ${c.s * 1.35}px monospace`;
    ctx.fillText(c.ch, c.x + Math.sin(c.seed * 90) * 14 * (1 - k), c.from + (c.y - c.from) * k);
  }
  if (t < 1.5 || t > 15) return;

  ctx.font = '11px monospace'; ctx.fillStyle = '#bbb';          // character trail
  for (let i = 3; i < 50; i++) {
    const q = pose(t - i * .02);
    ctx.globalAlpha = 1 - i / 50;
    ctx.fillText(pick('01+*.'), q.x - q.f * q.w * .46 + Math.sin(i * 7) * 5, q.y + q.w * .1 + Math.cos(i * 5) * i * .4);
  }

  drawSanta(t);
  const x0 = -p.w / 2, y0 = -ch * ROWS / 2;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.f, 1);
  ctx.globalAlpha = 1 - ease((t - 14.2) / .8); ctx.fillStyle = '#000';
  for (const [i, j] of cells) ctx.fillRect(x0 + i * cw - cw, y0 + j * ch - ch, cw * 3, ch * 3);
  ctx.font = `bold ${Math.max(2, cw * 1.6)}px monospace`;
  for (const [i, j, v] of cells) {
    ctx.fillStyle = grey(70 + v * 185 | 0);
    ctx.fillText(RAMP[v * (RAMP.length - 1) | 0], x0 + (i + .5) * cw, y0 + (j + .5) * ch);
  }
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
  build();
}
let wait;
addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(resize, 200); });
resize(); requestAnimationFrame(frame);
