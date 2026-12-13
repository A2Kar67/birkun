// Рисует город на холсте. Высота сцены всегда 100 условных единиц, ширина W зависит от экрана.
// light от 0 (ночь, работаешь на аренду) до 1 (солнце встало, работаешь на себя).
const HORIZON = 66, SHORE = 82;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// Цвет по уровню света: каждая строка это ночь, перед рассветом, рассвет, день.
const STOPS = [0, 0.4, 0.68, 1];
const PALETTE = {
  top: ['#060b1a', '#1b2a50', '#31588f', '#3577b4'],
  mid: ['#0f1b38', '#4d4b78', '#b0718a', '#7fb5d8'],
  low: ['#1f3157', '#b0737f', '#ffae62', '#ffe2a6'],
  far: ['#182747', '#54507a', '#a06d84', '#86a9c4'],
  hill: ['#101d38', '#37406a', '#6b5a7c', '#55809f'],
  near: ['#0a1428', '#232e52', '#463f62', '#33566f'],
  wall: ['#131f3b', '#3c446b', '#a5786f', '#e2cdb4'],
  side: ['#0d172e', '#2c3458', '#74566a', '#a99d9c'],
  snow: ['#2b3d66', '#78799f', '#e9b7a0', '#f6f3ee'],
  shade: ['#1c2b4e', '#5a5f89', '#b58a92', '#c9d8e2'],
  pine: ['#08121f', '#17283c', '#2c3846', '#244a4a'],
};
const COLORS = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, v.map(rgb)]));
function tone(name, light, alpha = 1) {
  let i = 0;
  while (i < 2 && light > STOPS[i + 1]) i++;
  const k = clamp((light - STOPS[i]) / (STOPS[i + 1] - STOPS[i])), c = COLORS[name];
  return `rgba(${c[i].map((x, j) => Math.round(lerp(x, c[i + 1][j], k))).join()},${alpha})`;
}
// Одинаковая «случайность» при каждом кадре, чтобы окна и звёзды не прыгали.
const rand = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

function ridge(c, W, color, f) {
  c.fillStyle = color; c.beginPath(); c.moveTo(0, HORIZON + 1);
  for (let x = 0; x <= W + 2; x += 2) c.lineTo(x, f(x / W, x));
  c.lineTo(W + 2, HORIZON + 1); c.fill();
}
function house(c, light, x, w, h, seed, y = HORIZON) {
  c.fillStyle = tone('wall', light); c.fillRect(x, y - h, w, h);
  c.fillStyle = tone('side', light); c.fillRect(x + w * 0.8, y - h, w * 0.2, h);
  c.fillStyle = tone('snow', light); c.fillRect(x - 0.3, y - h - 0.7, w + 0.6, 0.9);
  for (let j = 0, wy = y - h + 1.5; wy < y - 1.4; wy += 2.5, j++) for (let i = 0, wx = x + 1; wx < x + w * 0.8 - 1; wx += 2.1, i++) {
    const on = rand(seed * 91 + j * 13 + i) > 0.35 + light * 0.75;
    c.fillStyle = on ? `rgba(255,${190 + 30 * rand(i + j)},110,.95)` : tone('near', light, 0.55);
    c.fillRect(wx, wy, 1.15, 1.35);
  }
}
function pine(c, light, x, y, h) {
  c.fillStyle = tone('near', light); c.fillRect(x - h * 0.025, y - h * 0.15, h * 0.05, h * 0.15);
  for (let i = 0; i < 4; i++) {
    const ty = y - h + i * h * 0.2, half = h * (0.1 + i * 0.052), b = ty + h * 0.29;
    c.fillStyle = tone('pine', light); c.beginPath(); c.moveTo(x, ty); c.lineTo(x + half, b); c.quadraticCurveTo(x, b - h * 0.05, x - half, b); c.fill();
    c.fillStyle = tone('snow', light, 0.85); c.beginPath(); c.moveTo(x, ty); c.lineTo(x - half, b); c.quadraticCurveTo(x - half * 0.45, b - h * 0.08, x - half * 0.1, ty + h * 0.13); c.fill();
  }
}
function glow(c, x, y, r, color, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${alpha})`); g.addColorStop(1, `rgba(${color},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

function kokshetau(c, W, light, time) {
  ridge(c, W, tone('far', light), (u, x) => 48 - 9 * Math.sin(u * 5 + 0.6) - 4 * Math.sin(x * 0.11) - 1.2 * Math.sin(x * 0.43));
  ridge(c, W, tone('hill', light), (u, x) => 57 - 15 * Math.exp(-(((u - 0.24) / 0.17) ** 2)) - 7 * Math.exp(-(((u - 0.86) / 0.2) ** 2)) - 0.8 * Math.sin(x * 0.5));
  // Сопка Букпа с мачтой
  const mx = W * 0.24;
  c.strokeStyle = tone('near', light); c.lineWidth = 0.5; c.beginPath();
  c.moveTo(mx - 1.6, 43); c.lineTo(mx, 24); c.lineTo(mx + 1.6, 43); c.moveTo(mx - 1.1, 37); c.lineTo(mx + 0.8, 33); c.moveTo(mx + 1.1, 37); c.lineTo(mx - 0.8, 33); c.stroke();
  const blink = 0.45 + 0.45 * Math.sin(time * 2);
  glow(c, mx, 24, 4, '255,80,60', blink * (1 - light * 0.8)); c.fillStyle = '#ff5a45'; c.fillRect(mx - 0.4, 23.6, 0.8, 0.8);
  ridge(c, W, tone('near', light, 0.9), (u, x) => 63.5 - 1.6 * Math.abs(Math.sin(x * 0.9)) - 1.5 * Math.sin(u * 9));
  let x = W * 0.3, i = 0;
  while (x < W * 0.97) { const w = 9 + 9 * rand(i + 3), h = 6 + 8 * rand(i + 20); house(c, light, x, w, h, i + 1); x += w + 1.5 + 3 * rand(i + 40); i++; }
  for (let k = 0; k < 7; k++) pine(c, light, W * 0.02 + k * W * 0.04, HORIZON + 0.5, 7 + 5 * rand(k + 70));
}

function astana(c, W, light) {
  for (let i = 0, x = -2; x < W; i++) { const w = 5 + 6 * rand(i + 5), h = 8 + 17 * rand(i + 33); c.fillStyle = tone('far', light, 0.85); c.fillRect(x, HORIZON - h, w, h); x += w + 1; }
  ridge(c, W, tone('hill', light, 0.8), (u, x) => 63 - Math.sin(x * 0.3));
  house(c, light, W * 0.03, 10, 31, 4); house(c, light, W * 0.03 + 12, 8, 22, 5);
  house(c, light, W * 0.9, 11, 36, 8); house(c, light, W * 0.9 - 10.5, 8.5, 25, 9);
  // Две золотые башни
  for (const tx of [W * 0.3, W * 0.3 + 8.5]) {
    c.fillStyle = tone('side', light); c.beginPath(); c.moveTo(tx - 3, HORIZON); c.lineTo(tx - 2.2, 43); c.lineTo(tx, 38); c.lineTo(tx + 2.2, 43); c.lineTo(tx + 3, HORIZON); c.fill();
    c.fillStyle = `rgba(236,178,74,${0.35 + light * 0.5})`; c.beginPath(); c.moveTo(tx - 3, HORIZON); c.lineTo(tx - 2.2, 43); c.lineTo(tx, 38); c.lineTo(tx, HORIZON); c.fill();
  }
  // Хан Шатыр
  const kx = W * 0.72;
  c.fillStyle = tone('wall', light); c.beginPath(); c.moveTo(kx - 13, HORIZON); c.quadraticCurveTo(kx - 1, 57, kx + 3, 33); c.quadraticCurveTo(kx + 4, 57, kx + 12, HORIZON); c.fill();
  c.fillStyle = `rgba(255,190,110,${0.3 * (1 - light)})`; c.fill();
  c.strokeStyle = tone('side', light); c.lineWidth = 0.35;
  for (const e of [-8, -3, 2, 7]) { c.beginPath(); c.moveTo(kx + 3, 33); c.quadraticCurveTo(kx + 2 + e * 0.2, 56, kx + e, HORIZON); c.stroke(); }
  // Байтерек
  const bx = W * 0.53;
  c.strokeStyle = tone('snow', light); c.lineWidth = 0.7;
  for (const k of [-1, -0.45, 0.45, 1]) { c.beginPath(); c.moveTo(bx + k * 4.2, HORIZON); c.quadraticCurveTo(bx + k * 0.6, 48, bx + k * 1.5, 36); c.quadraticCurveTo(bx + k * 3, 31, bx + k * 6.4, 25); c.stroke(); }
  c.lineWidth = 0.35; for (let y = 38; y < 64; y += 4) { const r = 1 + Math.abs(y - 46) * 0.12; c.beginPath(); c.moveTo(bx - r, y); c.lineTo(bx + r, y); c.stroke(); }
  glow(c, bx, 26.5, 13, '255,190,80', 0.55);
  const g = c.createRadialGradient(bx - 1.6, 24.6, 0.4, bx, 26.5, 5); g.addColorStop(0, '#fff1c4'); g.addColorStop(0.45, '#ffc044'); g.addColorStop(1, '#b86f1c');
  c.fillStyle = g; c.beginPath(); c.arc(bx, 26.5, 4.8, 0, 7); c.fill();
}

function person(c, light, x, y, walk, happy) {
  const swing = Math.sin(walk) * 1.5;
  c.save(); c.translate(x, y); c.scale(1.2, 1.2); c.lineCap = 'round';
  c.fillStyle = 'rgba(8,14,30,.25)'; c.beginPath(); c.ellipse(0, 0.2, 3.4, 0.7, 0, 0, 7); c.fill();
  c.strokeStyle = '#1a2440'; c.lineWidth = 1.35; c.beginPath(); c.moveTo(0, -4.4); c.lineTo(swing, -0.3); c.moveTo(0, -4.4); c.lineTo(-swing, -0.3); c.stroke();
  c.fillStyle = '#8d3b33'; c.beginPath(); c.roundRect(-3, -8.9, 2.2, 4, 0.8); c.fill();
  c.fillStyle = '#2c5f8c'; c.beginPath(); c.roundRect(-1.8, -9.4, 3.8, 5.6, 1.4); c.fill();
  c.strokeStyle = '#2c5f8c'; c.lineWidth = 1.15; c.beginPath(); c.moveTo(0.4, -8.4); c.lineTo(happy ? 2.9 : 0.6 - swing * 0.7, happy ? -11.2 : -5.2); c.stroke();
  c.fillStyle = '#e9b48f'; c.beginPath(); c.arc(0.4, -11, 1.65, 0, 7); c.fill();
  c.fillStyle = '#ffb319'; c.beginPath(); c.arc(0.3, -11.6, 1.75, Math.PI, 0); c.fill(); c.beginPath(); c.arc(0.2, -13.5, 0.6, 0, 7); c.fill();
  c.strokeStyle = '#ffb319'; c.lineWidth = 1; c.beginPath(); c.moveTo(1, -9.2); c.lineTo(-1.4, -9.2); c.quadraticCurveTo(-3.4, -9.6 + swing * 0.3, -5, -8.4 - swing * 0.3); c.stroke();
  c.restore();
}

// day от 0 до 30, days = { rent, living, left } из calc.js
export function drawCity(c, w, h, city, { day, light, happy, time }) {
  const s = h / 100, W = w / s;
  c.setTransform(1, 0, 0, 1, 0, 0); c.scale(s, s);
  const sky = c.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, tone('top', light)); sky.addColorStop(0.55, tone('mid', light)); sky.addColorStop(1, tone('low', light));
  c.fillStyle = sky; c.fillRect(0, 0, W, 100);

  const stars = clamp(1 - light * 2.2);
  if (stars > 0) for (let i = 0; i < 60; i++) {
    c.fillStyle = `rgba(255,255,255,${stars * (0.35 + 0.5 * rand(i + 9)) * (0.75 + 0.25 * Math.sin(time * 1.5 + i))})`;
    const r = 0.25 + 0.35 * rand(i + 2); c.fillRect(rand(i) * W, rand(i + 500) * 46, r, r);
  }
  // Солнце показывается только тогда, когда начинаются дни «на себя».
  const up = clamp((light - 0.4) / 0.6), sx = W * (city === 'koks' ? 0.56 : 0.43), sy = HORIZON + 3 - up * 31;
  if (up > 0) {
    glow(c, sx, sy, 62, '255,196,110', 0.65 * clamp(up * 3)); glow(c, sx, sy, 17, '255,240,200', 0.9 * clamp(up * 4));
    c.fillStyle = `rgba(255,247,222,${clamp(up * 5)})`; c.beginPath(); c.arc(sx, sy, 5.4, 0, 7); c.fill();
  }
  (city === 'koks' ? kokshetau : astana)(c, W, light, time);

  // Вода: перевёрнутое отражение города, затем ледяной блеск
  c.save(); c.beginPath(); c.rect(0, HORIZON, W, SHORE - HORIZON); c.clip();
  c.fillStyle = tone('mid', light); c.fillRect(0, HORIZON, W, 20);
  c.globalAlpha = 0.5; c.translate(0, HORIZON * 2 - 8); c.scale(1, -1);
  c.drawImage(c.canvas, 0, (HORIZON - 34) * s, w, 34 * s, 0, HORIZON - 25, W, 17); c.restore();
  for (let i = 0; i < 16; i++) {
    const y = HORIZON + 1.5 + rand(i + 60) * 13, len = 4 + 14 * rand(i + 80), x = ((rand(i + 30) * W + time * (0.4 + rand(i))) % (W + 20)) - 10;
    c.fillStyle = tone('low', light, 0.22); c.fillRect(x, y, len, 0.35);
  }
  if (up > 0) for (let i = 0; i < 9; i++) { const r = 7 - i * 0.4 + Math.sin(time * 2 + i) * 1.2; c.fillStyle = `rgba(255,232,170,${0.5 * clamp(up * 3)})`; c.fillRect(sx - r / 2, HORIZON + 1 + i * 1.7, r, 0.6); }

  // Берег
  c.fillStyle = tone('shade', light); c.beginPath(); c.moveTo(0, SHORE + 1); c.quadraticCurveTo(W * 0.3, SHORE - 3, W * 0.6, SHORE); c.quadraticCurveTo(W * 0.85, SHORE + 2, W, SHORE - 1); c.lineTo(W, 101); c.lineTo(0, 101); c.fill();
  c.fillStyle = tone('snow', light); c.beginPath(); c.moveTo(0, SHORE + 5); c.quadraticCurveTo(W * 0.35, SHORE, W * 0.7, SHORE + 4); c.quadraticCurveTo(W * 0.9, SHORE + 6, W, SHORE + 3); c.lineTo(W, 101); c.lineTo(0, 101); c.fill();
  if (city === 'koks') { pine(c, light, W * 0.95, 97, 36); pine(c, light, W * 0.86, 93, 23); pine(c, light, W * 0.03, 95, 27); }
  else for (const k of [0.12, 0.5, 0.88]) {
    const x = W * k; c.strokeStyle = tone('near', light); c.lineWidth = 0.7; c.beginPath(); c.moveTo(x, 88); c.lineTo(x, 70); c.quadraticCurveTo(x, 67.5, x + 3, 67.5); c.stroke();
    glow(c, x + 3, 68.4, 9, '255,205,130', 0.75 * clamp(1 - light * 1.3)); c.fillStyle = '#ffdf9e'; c.fillRect(x + 2, 67.6, 2, 0.8);
  }
  person(c, light, 9 + (W - 22) * day / 30, 95.5, day * 5.2, happy);

  for (let i = 0; i < 46; i++) {
    const v = 4 + 5 * rand(i + 7), r = 0.25 + 0.4 * rand(i + 3), y = (rand(i + 200) * 100 + time * v) % 100;
    const x = (rand(i + 100) * W + Math.sin(time * 0.6 + i) * 2 + time * 1.5) % W;
    c.fillStyle = `rgba(255,255,255,${0.35 + 0.45 * rand(i + 4)})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
}
