'use strict';
const $ = id => document.getElementById(id);
const canvas = $('tree'), ctx = canvas.getContext('2d'), codeBox = $('code'), soundBtn = $('sound');
let size = 12, width = 0, height = 0, time = 0;

/* helpers: the tree lives on a character grid, 41 columns by 40 rows */
function put(col, row, char, color) {
  ctx.fillStyle = color;
  ctx.fillText(char, width / 2 + col * size * .62, (height - 40 * size) / 2 + (row + .5) * size);
}
const noise = n => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };

/* ===== the functions below are shown in the editor AND run the preview ===== */

function initChristmas() {
  ctx.clearRect(0, 0, width, height);
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = 'center';
}

const tree = {
  top: 5,
  rows: 28,
  half: y => 2 + (y / 7 | 0) * 2 + y % 7,
  decor: ['🔴', '🟡', '🔵',
          '🔔', '🎀']
};

function drawTrunk(progress) {
  const height = 4 * progress;
  for (let y = 0; y < height; y++)
    for (let x = -2; x <= 2; x++)
      put(x, 36 - y, '|', '#9a7048');
}

function growBranches(progress) {
  // returns on top, attachments below
  const forms = {
    1: '1040', 3: '1041', 5: '1065',
    8: 'W-2 • K-1',
    9: 'Sch 1 Sch 2',
    10: 'Sch C • 8889',
    11: 'Sch 3 • 8812',
    12: '4562•8949•Sch D',
    15: '1098 • 8863',
    16: '1116 • 8582',
    17: 'Sch A • Sch E',
    18: '8959 • 8960 • 6251',
    19: '1099 • 8962 • Sch B',
    22: '4797•6252•2210',
    23: '2441•Sch F•Sch H',
    24: '8938 • 2555 • Sch SE',
    25: '1120-S • 1095-A',
    26: '4868 • 7004 • 8995 • 5695'
  };
  const grown = tree.rows * progress;
  for (let i = 0; i < grown; i++) {
    const y = tree.rows - 1 - i;
    const half = tree.half(y);
    put(-half, tree.top + y, '/', '#6ee787');
    put(half, tree.top + y, '\\', '#6ee787');
    if (y % 7 === 6) {
      const next = y === tree.rows - 1
        ? 0 : tree.half(y + 1);
      for (let x = 1 - half; x < half; x++)
        if (Math.abs(x) >= next)
          put(x, tree.top + y, '_', '#6ee787');
    }
    const text = forms[y] || '';
    [...text].forEach((c, n) =>
      put(n - (text.length - 1) / 2,
          tree.top + y, c,
          y < 7 ? '#f2cc60' : '#c9f2d0'));
  }
}

function addLights(progress) {
  // decorations sit on the empty rows
  const spots = [[-1, 2], [1, 4], [-2, 7],
    [2, 7], [-4, 14], [0, 14], [4, 14],
    [-5, 21], [0, 21], [5, 21]];
  spots.slice(0, Math.ceil(10 * progress))
    .forEach(([x, y], i) => put(x, tree.top + y,
      tree.decor[i % 5], '#fff'));
  // sparkles beside every branch tip
  for (let k = 0; k < 4 * progress; k++) {
    const y = k * 7 + 6;
    const x = tree.half(y) + 2;
    ctx.globalAlpha =
      .65 + .35 * Math.sin(time * 3 + k);
    put(-x, tree.top + y, '✨', '#fff');
    put(x, tree.top + y, '✨', '#fff');
  }
  ctx.globalAlpha = 1;
  if (progress === 1) {
    put(-6, 35, '🎁', '#fff');
    put(6, 35, '🎁', '#fff');
  }
}

function lightStar(progress) {
  ctx.globalAlpha = progress;
  ctx.font = `${size * 4}px serif`;
  put(0, 2.4, '⭐', '#f2cc60');
  ctx.font = `bold ${size}px monospace`;
  ctx.globalAlpha = 1;
}

function showGreeting(progress) {
  const text = 'HAPPY CHRISTMAS, TEAM!';
  const shown = text.length * progress | 0;
  [...text.slice(0, shown)].forEach(
    (c, i) => put((i - 10.5) * 1.5, 39,
                  c, '#f0e6c8'));
}

/* ===== one timeline drives typing and drawing ===== */
const steps = [
  { note: 'initialise project', code: initChristmas, secs: .9 },
  { note: 'tree properties', code: `const tree = {\n  top: ${tree.top},\n  rows: ${tree.rows},\n  half: ${tree.half},\n  decor: ['🔴', '🟡', '🔵',\n          '🔔', '🎀']\n};`, secs: 1.2 },
  { note: 'trunk', code: drawTrunk, secs: 1.5 },
  { note: 'branches, bottom to top', code: growBranches, secs: 3.6 },
  { note: 'decorations', code: addLights, secs: 2.7 },
  { note: 'star', code: lightStar, secs: 2.2 },
  { note: 'greeting', code: showGreeting, secs: 1.9 }
];
let at = 0;
for (const s of steps) {
  s.start = at; at += s.secs;
  s.text = `// ${s.note}\n${s.code}\n\n`;
}
const BUILT = at, FADE = BUILT + 1.6, END = FADE + .8;
const clamp = v => Math.max(0, Math.min(1, v));

/* ---------- editor ---------- */
const TOKEN = /(\/\/.*$)|('[^']*'|`[^`]*`?)|\b(const|let|function|for|if)\b|\b(\d*\.?\d+)\b|(\w+)(?=\()/g;
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function colour(line) {
  let out = '', last = 0;
  for (const m of line.matchAll(TOKEN)) {
    const kind = 'cskn f'.replace(' ', '')[m.slice(1).findIndex(g => g !== undefined)];
    out += esc(line.slice(last, m.index)) + `<span class="${kind}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(line.slice(last));
}
let shownCode = '';
function type() {
  let typed = '';
  for (const s of steps) typed += s.text.slice(0, Math.ceil(s.text.length * clamp((time - s.start) / (s.secs * .85))));
  if (time >= BUILT) typed += '> BUILD SUCCESSFUL';
  if (typed === shownCode) return;
  shownCode = typed;
  const lines = typed.split('\n');
  codeBox.innerHTML = lines.map((l, i) =>
    `<div class="ln"><i>${i + 1}</i><span>${colour(l)}${i === lines.length - 1 ? '<b class="cur"></b>' : ''}</span></div>`).join('');
  codeBox.scrollTop = codeBox.scrollHeight;
}

/* ---------- preview ---------- */
function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  width = w; height = h;
  size = Math.min(h / 42, w / 25);
}
function render() {
  const p = i => clamp((time - steps[i].start) / (steps[i].secs * .95));
  document.body.classList.toggle('fading', time >= FADE);
  document.body.classList.toggle('done', time >= END);
  fit();
  initChristmas();
  drawTrunk(p(2));
  growBranches(p(3));
  addLights(p(4));
  lightStar(p(5));
  if (time < END) showGreeting(p(6));   // the final screen has its own heading
}

const still = matchMedia('(prefers-reduced-motion: reduce)');
let last = null;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = last === null ? 0 : Math.min(.1, (now - last) / 1000);
  last = now;
  time = still.matches ? END : time + dt;
  if (time < END) type();
  render();
}
$('replay').addEventListener('click', () => { time = 0; shownCode = ''; });
requestAnimationFrame(loop);

/* ---------- Jingle Bells, generated with Web Audio ---------- */
const AC = window.AudioContext || window.webkitAudioContext;
const NOTE = { C: 261.6, D: 293.7, E: 329.6, F: 349.2, G: 392 };
const TUNE = 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2'.split(' ');
let audio, master, playing = false, timer;
function melody() {
  let t = audio.currentTime + .05;
  for (const n of TUNE) {
    const len = parseFloat(n.slice(1)) * .32, osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = NOTE[n[0]] * 2;
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(1, t + .03);
    gain.gain.exponentialRampToValueAtTime(.001, t + len);
    osc.connect(gain).connect(master); osc.start(t); osc.stop(t + len);
    t += len;
  }
  timer = setTimeout(melody, (t - audio.currentTime) * 1000);
}
soundBtn.addEventListener('click', () => {
  if (!AC) { soundBtn.textContent = 'sound unavailable'; return; }
  playing = !playing;
  soundBtn.textContent = playing ? 'sound: on' : 'sound: off';
  clearTimeout(timer);
  if (master) master.disconnect();
  if (!playing) return;
  audio ||= new AC(); audio.resume();
  master = audio.createGain(); master.gain.value = .07; master.connect(audio.destination);
  melody();
});
document.addEventListener('visibilitychange', () => { if (audio) audio[document.hidden ? 'suspend' : 'resume'](); });
