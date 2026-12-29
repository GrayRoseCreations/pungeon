/* All pixel art, drawn in code. Scenes use a 256-wide stage with the ground at y 118. Wider or taller screens show more around it. */
const G = 118;
let c, L, R, TOP, BOTTOM;

const box = (g, x, y) => (a, b, w, h, k) => { g.fillStyle = k; g.fillRect(Math.round(x + a), Math.round(y + b), w, h); };
const HERO_ART = {
  bear(p, f) {
    const s = f ? 1 : 0, B = '#8a5430', D = '#6b3d22', T = '#c98f5c', K = '#24140c';
    p(5, 22 + s, 5, 6 - s, D); p(14, 23 - s, 5, 5 + s, D); p(3, 10 + s, 18, 14, B); p(7, 13 + s, 10, 9, T); p(3, 19 + s, 18, 4, '#b8392f'); p(10, 19 + s, 4, 4, '#f5b83d');
    p(4, s, 5, 5, B); p(15, s, 5, 5, B); p(5, 1 + s, 3, 3, T); p(16, 1 + s, 3, 3, T); p(4, 2 + s, 16, 11, B); p(8, 7 + s, 9, 6, T); p(11, 7 + s, 4, 3, K); p(7, 5 + s, 2, 2, K); p(16, 5 + s, 2, 2, K); p(4, 3 + s, 16, 1, '#b8392f');
    p(20, 12 + s, 4, 5, D); p(23, 3 + s, 2, 20, '#5b3a1c'); p(21, 2 + s, 3, 8, '#d9dee6'); p(25, 2 + s, 4, 8, '#aab3c2'); p(0, 12 + s, 4, 7, D);
  },
  lizard(p, f) {
    const s = f ? 1 : 0, g = '#5fae4c', r = '#5a3f9e';
    p(-6, 22, 9, 3, g); p(-9, 19 + s, 4, 4, g); p(5, 11 + s, 14, 15, r); p(4, 24, 16, 4, '#432d7c'); p(5, 16 + s, 14, 2, '#f5b83d'); p(5, 4 + s, 14, 8, g); p(16, 7 + s, 6, 4, g); p(13, 5 + s, 3, 3, '#fff'); p(15, 6 + s, 1, 2, '#000');
    p(9, -8 + s, 6, 4, r); p(7, -4 + s, 11, 4, r); p(3, s, 19, 3, r); p(8, 1 + s, 9, 1, '#f5b83d'); p(19, 14 + s, 4, 3, g); p(23, 2 + s, 2, 26, '#7b4d25'); p(21, -1 + s, 6, 5, '#7fd0e8');
  },
  squirrel(p, f) { const s = f ? 1 : 0, o = '#b8652c'; p(-6, 4 + s, 8, 18, o); p(-3, s, 9, 8, o); p(6, 14 + s, 12, 11, o); p(7, 24, 4, 4, o); p(13, 24, 4, 4, o); p(6, 5 + s, 13, 9, o); p(6, 1 + s, 3, 5, o); p(15, 1 + s, 3, 5, o); p(18, 16 + s, 5, 7, o); },
  moose(p, f) { const s = f ? 1 : 0, b = '#6e4a2c'; p(5, 12 + s, 14, 13, b); p(6, 24, 4, 4, b); p(14, 24, 4, 4, b); p(8, 3 + s, 10, 10, b); p(12, 8 + s, 10, 6, b); p(0, -6 + s, 3, 8, b); p(4, -4 + s, 3, 6, b); p(0, s, 9, 3, b); p(16, s, 10, 3, b); p(23, -6 + s, 3, 8, b); p(19, -4 + s, 3, 6, b); p(19, 17 + s, 6, 6, b); },
  fox(p, f) { const s = f ? 1 : 0, o = '#d9742f'; p(4, 10 + s, 16, 15, '#3f6a5c'); p(5, 2 + s, 14, 10, o); p(5, -2 + s, 4, 5, o); p(15, -2 + s, 4, 5, o); p(8, 7 + s, 8, 5, '#fff'); p(11, 8 + s, 3, 2, '#222'); p(8, 4 + s, 2, 2, '#222'); p(15, 4 + s, 2, 2, '#222'); }
};
const GOLD = '#f5b83d', STEEL = '#b9c2cf', WOOD = '#7b4d25';
/* Each badger: fur, dark fur, face, and what it wears. They face the player once flipped. */
const FOE_ART = {
  skeleton: ['#d8d2c0', '#3a3446', '#fbf6e6', (p) => { for (const y of [15, 18, 21]) p(6, y, 12, 1, '#fbf6e6'); p(11, 14, 2, 9, '#fbf6e6'); }],
  zombie: ['#7c9468', '#33402c', '#c9d6a8', (p) => { p(5, 4, 3, 2, '#a13d3d'); p(15, 17, 4, 3, '#a13d3d'); p(4, 12, 5, 3, '#6a5b3c'); }],
  goblin: ['#6f9a4c', '#2c3d22', '#cfe39a', (p) => { p(-3, 4, 6, 3, '#6f9a4c'); p(21, 4, 6, 3, '#6f9a4c'); p(4, 19, 16, 3, WOOD); p(24, 10, 2, 9, STEEL); }],
  orc: ['#5f7d4a', '#28331f', '#dbe3bb', (p) => { p(7, 12, 2, 4, '#fff'); p(15, 12, 2, 4, '#fff'); p(3, 11, 18, 3, '#6b4425'); p(23, 4, 5, 9, WOOD); p(24, 12, 3, 9, WOOD); }],
  skirmisher: ['#6d6a78', '#26232e', '#f1ede2', (p) => { p(3, 2, 18, 3, '#c0533f'); p(-1, 3, 4, 2, '#c0533f'); p(25, -6, 2, 32, WOOD); p(24, -10, 4, 5, STEEL); }],
  rogue: ['#4b5563', '#1c2028', '#e5e0d2', (p) => { p(2, -1, 20, 5, '#2f4a3f'); p(1, 3, 3, 12, '#2f4a3f'); p(20, 3, 3, 12, '#2f4a3f'); p(24, 12, 2, 8, STEEL); }],
  mage: ['#6d6a78', '#26232e', '#f1ede2', (p) => { p(3, 12, 18, 13, '#2f62a8'); p(3, 0, 18, 3, '#2f62a8'); p(6, -4, 12, 4, '#2f62a8'); p(9, -8, 6, 4, '#2f62a8'); p(24, 2, 2, 22, WOOD); p(23, -1, 4, 4, '#7fd0e8'); }],
  badgerian: ['#7a6a5a', '#2c231b', '#f1ede2', (p) => { p(4, -1, 16, 4, STEEL); p(0, -5, 4, 7, '#efe6cf'); p(20, -5, 4, 7, '#efe6cf'); p(5, 13, 14, 3, '#a9713d'); p(24, 2, 2, 22, WOOD); p(21, 1, 8, 7, STEEL); }],
  troll: ['#4f8a78', '#1f3b34', '#cfe8d8', (p) => { p(6, -5, 3, 7, '#d9742f'); p(10, -8, 4, 10, '#d9742f'); p(15, -5, 3, 7, '#d9742f'); p(11, 9, 5, 5, '#4f8a78'); }],
  fighter: ['#6d6a78', '#26232e', '#f1ede2', (p) => { p(4, -1, 16, 4, STEEL); p(11, -5, 3, 5, '#c0533f'); p(4, 13, 16, 9, STEEL); p(-5, 11, 7, 11, '#c0533f'); p(24, 2, 2, 16, '#e8ecf2'); p(22, 16, 6, 2, GOLD); }],
  sorcerer: ['#6d6a78', '#26232e', '#f1ede2', (p, f) => { p(3, 12, 18, 13, '#a8323a'); p(9, 12, 6, 13, GOLD); p(24, 8 + f, 3, 3, '#ffe28a'); p(-3, 10 - f, 3, 3, '#ffe28a'); p(26, 3 - f, 2, 2, '#f0722e'); }],
  wizard: ['#8d8a96', '#3a3644', '#fbf7ec', (p) => { p(3, 12, 18, 14, '#6a3f9e'); p(2, 0, 20, 3, '#6a3f9e'); p(6, -5, 12, 5, '#6a3f9e'); p(9, -10, 6, 5, '#6a3f9e'); p(11, -4, 2, 2, GOLD); p(8, 12, 8, 9, '#f1ede2'); p(24, 0, 2, 25, WOOD); p(22, -4, 6, 5, '#c58bff'); }],
  knight: ['#8793a3', '#4a5260', '#f1ede2', (p) => { p(3, -1, 18, 6, STEEL); p(3, 11, 18, 13, STEEL); p(3, 16, 18, 2, '#8793a3'); p(11, -6, 3, 6, '#3f6aa8'); p(-6, 9, 8, 13, '#3f6aa8'); p(-4, 13, 4, 4, GOLD); p(24, -2, 3, 20, '#e8ecf2'); p(22, 17, 7, 2, GOLD); }],
  honey: ['#3a3338', '#1a161c', '#f4ead0', (p) => { p(3, 0, 18, 3, '#f4ead0'); p(-6, 14, 9, 9, '#c98a3a'); p(-7, 12, 11, 3, GOLD); p(-4, 20, 3, 5, GOLD); }],
  necromancer: ['#4f4a5c', '#17131f', '#d9d3e6', (p, f) => { p(2, -2, 20, 5, '#1d1528'); p(1, 2, 3, 22, '#1d1528'); p(20, 2, 3, 22, '#1d1528'); p(4, 12, 16, 13, '#2b1f3d'); p(25, 1, 2, 24, '#efe6cf'); p(23, -5, 6, 6, '#efe6cf'); p(24, -3, 1, 2, '#6fe06a'); p(27, -3, 1, 2, '#6fe06a'); p(-4, 6 + f * 2, 3, 3, '#6fe06a'); }],
  crusader: ['#6d6a78', '#26232e', '#f1ede2', (p) => { p(4, -1, 16, 5, STEEL); p(4, 12, 16, 13, '#f6f1e2'); p(10, 14, 4, 8, GOLD); p(7, 16, 10, 3, GOLD); p(-6, 9, 8, 13, '#f6f1e2'); p(-4, 13, 4, 4, GOLD); p(24, 0, 3, 18, '#e8ecf2'); p(22, 17, 7, 2, GOLD); }],
  king: ['#6d6a78', '#26232e', '#f1ede2', (p) => { p(1, 11, 4, 14, '#a62b3c'); p(19, 11, 4, 14, '#a62b3c'); p(4, -4, 16, 6, GOLD); p(4, -7, 3, 4, GOLD); p(10, -8, 4, 5, GOLD); p(17, -7, 3, 4, GOLD); p(11, -3, 2, 3, '#e4574c'); }]
};
function badger(p, f, id) {
  const [g, k, w, extra] = FOE_ART[id], s = f ? 1 : 0;
  p(5, 23 - s, 5, 5 + s, k); p(14, 22 + s, 5, 6 - s, k); p(3, 11 + s, 18, 13, g); p(7, 14 + s, 10, 9, k);
  p(3, 1 + s, 4, 4, k); p(17, 1 + s, 4, 4, k); p(3, 3 + s, 18, 10, w); p(6, 3 + s, 4, 9, k); p(14, 3 + s, 4, 9, k); p(7, 6 + s, 2, 2, '#ff6a5c'); p(15, 6 + s, 2, 2, '#ff6a5c'); p(10, 10 + s, 4, 3, '#24140c'); p(9, 13 + s, 2, 2, '#fff'); p(13, 13 + s, 2, 2, '#fff');
  p(0, 13 + s, 4, 7, k); p(20, 13 + s, 4, 7, k); p(-2, 18 + s, 4, 2, w); p(22, 18 + s, 4, 2, w);
  extra((a, b, x, y, col) => p(a, b + s, x, y, col), s);
}
const pads = new Map();
/** Draws a character with its feet at x, y. tint fills the whole shape with one color. */
function who(g, name, x, y, f, { z = 1, tint, flip, turn = 0 } = {}) {
  const key = `${name}${f}${tint ?? ''}`;
  if (!pads.has(key)) {
    const pad = document.createElement('canvas'); pad.width = 56; pad.height = 52;
    const q = pad.getContext('2d'), p = box(q, 16, 16);
    HERO_ART[name] ? HERO_ART[name](p, f) : badger(p, f, name);
    if (tint) { q.globalCompositeOperation = 'source-in'; q.fillStyle = tint; q.fillRect(0, 0, 56, 52); }
    pads.set(key, pad);
  }
  g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(x), Math.round(y));
  if (turn) { g.translate(0, -14 * z); g.rotate(turn); g.translate(0, 14 * z); }
  if (flip) g.scale(-1, 1);
  g.drawImage(pads.get(key), -28 * z, -44 * z, 56 * z, 52 * z); g.restore();
}
export function portrait(canvas, name, isShadow) { const g = canvas.getContext('2d'); g.clearRect(0, 0, 56, 52); who(g, name, 28, 45, 0, { tint: isShadow ? '#0b0912' : undefined }); }

const hash = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
const each = (step, offset, draw) => { for (let i = Math.floor((offset + L) / step) - 2; i * step - offset < R + step; i++) draw(i, i * step - offset); };
const rect = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(Math.round(x), Math.round(y), w, h); };
function forest(o, night) {
  const sky = c.createLinearGradient(0, TOP, 0, G); sky.addColorStop(0, night ? '#2b2352' : '#ec9558'); sky.addColorStop(1, night ? '#7d4a78' : '#f9dc9a');
  c.fillStyle = sky; c.fillRect(L, TOP, R - L, G - TOP);
  c.fillStyle = night ? '#f8ecc4' : '#fff3c9'; c.beginPath(); c.arc(200, Math.max(TOP + 24, 26), 13, 0, 7); c.fill();
  if (night) for (let i = 0; i < 26; i++) rect(L + hash(i) * (R - L), TOP + hash(i + 40) * (70 - TOP), 1, 1, '#fff2d0');
  for (const [speed, w, color, y, tall] of [[0.15, 70, night ? '#4a3a70' : '#c98a6a', 84, 44], [0.35, 46, night ? '#33405f' : '#7d8f5e', 96, 30]])
    each(w, o * speed, (i, x) => { c.fillStyle = color; c.beginPath(); c.moveTo(x - w * 0.7, G); c.lineTo(x, y - tall * hash(i + w)); c.lineTo(x + w * 0.8, G); c.fill(); });
  each(34, o * 0.7, (i, at) => { const x = Math.round(at + hash(i) * 14), h = 30 + Math.round(hash(i + 9) * 26); rect(x - 2, G - 14, 5, 14, '#4a2f22'); for (let j = 0; j < 4; j++) rect(x - 13 + j * 3, G - 14 - (j * h) / 4, 26 - j * 6, Math.ceil(h / 4) + 3, j % 2 ? '#2c5a42' : '#24493a'); });
  rect(L, G - 2, R - L, BOTTOM - G + 2, '#4f7a3c'); rect(L, G + 3, R - L, 14, '#b98a55'); rect(L, G + 15, R - L, 3, '#9c6f41');
  each(19, o, (i, x) => { const r = hash(i + 3); rect(x, G + 6 + Math.round(r * 7), 4, 2, r > 0.5 ? '#d9b27c' : '#8b613a'); rect(x + 7, G + 21 + Math.round(r * 8), 2, 4, r > 0.8 ? '#f3d35b' : '#6f9a4c'); });
}
/* The rock changes color as you go deeper. */
const ROCK = [['#4a4160', '#5b5174', '#52486a', '#443b59'], ['#3d4f52', '#4d6265', '#455a5c', '#374749'], ['#5a4038', '#6d5046', '#63483f', '#523a33'], ['#33456a', '#42577f', '#3b4e75', '#2e3f61'], ['#4f3350', '#634266', '#593a5b', '#472d48'], ['#5a2f35', '#743d42', '#67363b', '#502a30']];
let rock = ROCK[0];
function cave(o, t) {
  rect(L, TOP, R - L, BOTTOM - TOP, rock[0]);
  for (let y = G - 12, row = 0; y > TOP - 12; y -= 12, row++) each(26, o, (i, at) => { const r = hash(i * 7 + row * 12); rect(at + (row % 2) * 13 + 1, y + 1, 24, 10, r > 0.66 ? rock[1] : r > 0.33 ? rock[2] : rock[3]); });
  each(92, o - 40, (i, x) => { const f = Math.floor(t / 140 + i) % 2; for (const [r, k] of [[34 + f * 2, '#ffcb6a22'], [19, '#ffcb6a33']]) { c.fillStyle = k; c.beginPath(); c.arc(x, 42, r, 0, 7); c.fill(); } rect(x - 2, 46, 4, 14, '#6b4425'); rect(x - 4, 36 + f, 8, 10, '#f0722e'); rect(x - 2, 39 + f, 4, 7, '#ffe28a'); });
  rect(L, G, R - L, BOTTOM - G, '#2e2742');
  each(32, o, (i, x) => { const k = hash(i) > 0.5 ? '#3d3455' : '#372f4e'; rect(x + 1, G + 1, 30, 14, k); rect(x + 17, G + 17, 30, 14, k); if (hash(i + 5) > 0.78) { rect(x + 8, G + 8, 9, 2, '#e8e0cc'); rect(x + 6, G + 7, 3, 4, '#e8e0cc'); rect(x + 16, G + 7, 3, 4, '#e8e0cc'); } });
}
const shape = (k, points) => { c.fillStyle = k; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); };
function mouth(x) {
  const far = Math.max(x + 90, R) + 10;
  shape('#6a6172', [[x - 20, G + 4], [x - 6, 42], [x + 30, 18], [x + 90, 8], [far, 0], [far, G + 4]]);
  shape('#837a8a', [[x - 6, 42], [x + 30, 18], [x + 90, 8], [x + 70, 26], [x + 20, 38]]);
  c.fillStyle = '#120d1c'; c.beginPath(); c.moveTo(x + 18, G + 18); c.lineTo(x + 18, 72); c.arc(x + 48, 72, 30, Math.PI, 0); c.lineTo(x + 78, G + 18); c.fill();
  rect(x - 16, G - 26, 4, 30, '#6b4425'); rect(x - 37, G - 40, 46, 16, '#a9713d'); rect(x - 37, G - 40, 46, 3, '#c98f55');
  c.fillStyle = '#2b1d14'; c.font = '700 10px "Pixelify Sans",monospace'; c.textAlign = 'center'; c.fillText('BEWARE', x - 14, G - 28);
}
function fire(x, y, t) { const f = Math.floor(t / 150) % 2; c.fillStyle = '#ffcb6a30'; c.beginPath(); c.arc(x, y - 6, 28, 0, 7); c.fill(); rect(x - 10, y - 3, 20, 4, '#5b3a1c'); rect(x - 6, y - 13 - f * 2, 12, 10 + f * 2, '#f0722e'); rect(x - 3, y - 8 - f, 6, 5, '#ffe28a'); }
function tent(x) { shape('#c0533f', [[x - 34, G + 8], [x, 62], [x + 34, G + 8]]); shape('#8f392c', [[x, 62], [x + 34, G + 8], [x + 12, G + 8]]); shape('#2b1622', [[x - 13, G + 8], [x - 2, 80], [x + 10, G + 8]]); }
function chest(x, y) { rect(x - 17, y - 16, 34, 16, '#8a5a2b'); rect(x - 17, y - 28, 34, 8, '#5e3a18'); rect(x - 14, y - 21, 28, 5, GOLD); rect(x - 3, y - 13, 6, 6, GOLD); rect(x - 9, y - 23, 4, 3, '#ffe9a8'); rect(x + 4, y - 24, 4, 3, '#ffe9a8'); }
function cart(x) {
  rect(x - 40, 56, 4, 60, '#4a2f22'); rect(x + 54, 56, 4, 60, '#4a2f22');
  for (let i = 0; i < 7; i++) rect(x - 46 + i * 15, 46, 15, 20, i % 2 ? '#f4e4bd' : '#c0533f');
  rect(x - 42, 96, 102, 22, '#8a5a2b'); rect(x - 42, 96, 102, 4, '#a9713d');
  for (const i of [-24, 42]) for (const [r, k] of [[10, '#3a2418'], [4, '#c98f55']]) { c.fillStyle = k; c.beginPath(); c.arc(x + i, 122, r, 0, 7); c.fill(); }
}
function stairs(o, t) {
  cave(o * 0.4, t); const m = o % 24;
  for (let i = -10; i < 24; i++) { const x = i * 24 - m, y = 54 + x * 0.5; rect(x, y + 17, 25, 4, '#8478a6'); rect(x, y + 21, 25, 260, '#463c60'); }
}
const dim = (a) => { if (a > 0) rect(L, TOP, R - L, BOTTOM - TOP, `rgba(10,6,18,${Math.min(1, a)})`); };
function doorway(x, eyes, w = 24) { rect(x - w, 50, w * 2, G - 50, '#6b6284'); rect(x - w, 50, w * 2, 3, '#8a80a6'); c.fillStyle = '#100b1a'; c.beginPath(); c.arc(x, 76, w - 6, Math.PI, 0); c.lineTo(x + w - 6, G); c.lineTo(x - w + 6, G); c.fill(); if (eyes) { rect(x - 7, 86, 4, 3, '#ff6a5c'); rect(x + 4, 86, 4, 3, '#ff6a5c'); } }

/* A fighter's pose. mood is { kind, at }, set when something happens in the fight. */
function fighter(name, x, side, t, mood, size) {
  const age = mood ? (t - mood.at) / 1000 : 9, away = side * -1; let f = Math.floor(t / 320) % 2, dx = 0, dy = 0, turn = 0, tint;
  if (mood?.kind === 'attack' && age < 0.4) dx = Math.sin((age / 0.4) * Math.PI) * 34 * side;
  if (mood?.kind === 'hurt' && age < 0.45) { dx = Math.sin((age / 0.45) * Math.PI) * 12 * away; if (age < 0.12) tint = '#ffffff'; }
  if (mood?.kind === 'roll' && age < 0.35) dy = -Math.sin((age / 0.35) * Math.PI) * 8;
  if (mood?.kind === 'bust') { turn = 0.18 * away; f = 0; for (let i = 0; i < 3; i++) rect(x + Math.sin(t / 300 + i * 2) * 16, 34 + Math.cos(t / 300 + i * 2) * 4, 3, 3, '#ffe28a'); }
  if (mood?.kind === 'down') { turn = Math.min(1.5, age * 4) * away; f = 0; }
  if (mood?.kind === 'cheer') dy = f * -7;
  who(c, name, x + dx, G + 20 + dy, f, { z: size, tint, flip: side < 0, turn });
  return dx;
}
/** Draws one frame. s says where we are: see app.js. */
export function paint(canvas, s, t) {
  c = canvas.getContext('2d'); const W = canvas.width, H = canvas.height, ox = Math.round((W - 256) / 2), oy = H - 150;
  L = -ox - 1; R = W - ox + 1; TOP = -oy - 1; BOTTOM = 151; rock = ROCK[Math.min(5, Math.max(0, (s.floor ?? 1) - 1))];
  c.setTransform(1, 0, 0, 1, ox, oy); const f = Math.floor(t / 320) % 2, step = Math.floor(t / 150) % 2, me = s.hero;
  if (s.walk) {
    const q = Math.min(1, (t - s.walk.at) / s.walk.time), o = q * 230;
    ({
      trail() { forest(o, false); who(c, me, 96, G + 12, step); },
      night() { forest(230 + o, true); who(c, me, 96, G + 12, step); },
      enter() { forest(230 + q * 180, true); mouth(300 - q * 210); if (q < 0.93) who(c, me, 80 + q * 62, G + 12, step); dim((q - 0.72) / 0.28); },
      hall() { cave(o, t); who(c, me, 96, G + 16, step); dim(0.6 - q * 3); dim((q - 0.85) * 5); },
      stairs() { stairs(q * 200, t); who(c, me, 104, 108 + step, step); dim((q - 0.75) * 3.4); },
      throne() { stairs(q * 200, t); who(c, me, 104, 108 + step, step); dim((q - 0.75) * 3.4); },
      out() { forest(230 - o, true); who(c, me, 230 - q * 150, G + 6 - Math.abs(Math.sin(q * 12)) * 30, 0, { turn: -q * 16 }); },
      home() { forest(230 - o, false); who(c, me, 130, G + 12, step, { flip: true }); }
    })[s.walk.kind]();
    return;
  }
  ({
    main() { forest(0, false); mouth(178); who(c, me, 62, G + 12, f, { z: 1.5 }); },
    camp() { forest(230, true); tent(205); fire(128, G + 14, t); who(c, me, 84, G + 14, f, { z: 1.5 }); },
    shop() { forest(330, true); cart(168); who(c, 'fox', 176, G - 9, f); who(c, me, 78, G + 14, f, { z: 1.5 }); },
    doors() { cave(20, t); const blink = (i) => Math.floor(t / 900 + i * 1.7) % 4 > 0; if (s.boss) { doorway(128, blink(0), 34); rect(112, 40, 32, 8, GOLD); rect(112, 34, 6, 8, GOLD); rect(125, 32, 6, 10, GOLD); rect(138, 34, 6, 8, GOLD); } else [62, 128, 194].forEach((x, i) => doorway(x, blink(i))); who(c, me, 128, G + 30, f); },
    fight() { cave(60, t); const big = s.foe === 'king' ? 2.3 : 1.9; fighter(s.foe, 186, -1, t, s.moods?.foe, big); fighter(me, 70, 1, t, s.moods?.you, 1.9); },
    loot() { cave(130, t); chest(168, G + 16); who(c, me, 92, G + 16, f, { z: 1.5 }); },
    bag() { cave(200, t); fire(150, G + 18, t); who(c, me, 100, G + 16, f, { z: 1.5 }); },
    cards() { cave(300, t); for (let y = G - 34; y > Math.max(TOP, -40); y -= 28) { rect(24, y, 208, 4, '#6b4425'); for (let i = 0; i < 17; i++) { const h = 11 + Math.round(hash(i + y) * 9); rect(28 + i * 12, y - h, 9, h, ['#b8392f', GOLD, '#3f7d6c', '#7a5bb5', '#d9a066'][Math.floor(hash(i * 3 + y) * 5)]); } } who(c, me, 128, G + 18, f); },
    lose() { forest(0, true); fire(176, G + 14, t); who(c, me, 90, G + 4, 0, { z: 1.5, turn: 1.57 }); for (let i = 0; i < 3; i++) rect(112 + Math.sin(t / 300 + i * 2) * 14, G - 22 + Math.cos(t / 300 + i * 2) * 4, 3, 3, '#ffe28a'); },
    win() { forest(0, false); chest(170, G + 14); who(c, me, 96, G + 12 - (f ? 5 : 0), f, { z: 1.5 }); for (let i = 0; i < 34; i++) rect(L + hash(i) * (R - L), TOP + ((t / 22 + hash(i + 50) * H) % H), 3, 3, [GOLD, '#e4574c', '#7fd0e8', '#fff'][i % 4]); }
  })[s.at]();
}
