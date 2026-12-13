// Два города-острова одной формы: по краю дорожка из 30 дней, внутри город.
import { Kit, SNOW, rand, pine, birch, cottage, lamp, car } from './kit.js';
import { PLACES } from './places.js';

export const RING = 10.2;          // радиус дорожки
export const TILES = 30;
export const around = (angle, r) => [Math.sin(angle) * r, Math.cos(angle) * r];
export const placeAngle = i => (i / 12) * Math.PI * 2;
export const dayAngle = day => (day / TILES) * Math.PI * 2;
const STEP = Math.PI / 6;

function island(k) {
  k.cyl(SNOW, 0, -0.5, 0, 11.7, 11.5, 0.5, { seg: 64, ao: 0.1 }).cyl('#c3cfe6', 0, -1, 0, 11.5, 10.9, 0.55, { seg: 48 });
  k.cyl('#8b86a6', 0, -2.6, 0, 10.9, 8.4, 1.7, { seg: 26, ao: 0.4 }).cyl('#6d6a8e', 0, -4.6, 0, 8.4, 3.6, 2.1, { seg: 18, ao: 0.5 }).cyl('#565679', 0, -6.2, 0, 3.6, 0.6, 1.7, { seg: 11, ao: 0.5 });
  k.cyl('#dcd9e4', 0, 0, 0, 11.2, 11.2, 0.03, { seg: 64, ao: 0 }).cyl(SNOW, 0, 0, 0, 9.2, 9.25, 0.09, { seg: 64, ao: 0 });
  for (let i = 0; i < 34; i++) { const [x, z] = around(i * 0.185 + rand(i) * 0.1, 11.25 + rand(i + 9) * 0.3); if (i % 3) k.ball(SNOW, x, 0, z, 0.2 + rand(i + 50) * 0.22, { flat: 0.6, detail: 1 }); }
  for (let i = 0; i < 12; i++) { const [x, z] = around(i * STEP + STEP / 2, 9.05); lamp(k, x, z, 0.08); }
}

export function buildKokshetau(order) {
  const k = new Kit(), parts = [];
  island(k);
  order.forEach((id, i) => {
    const a = placeAngle(i), [x, z] = around(a, 7.55);
    k.at(x, 0.09, z, a, 0.98, t => { for (const p of PLACES[id](t) ?? []) parts.push({ ...p, at: [x, 0.09, z, a] }); });
    // Между зданиями: деревья и сугробы
    for (const [da, r, s] of [[0.36, 8.5, 0.75], [0.5, 8.15, 1], [0.63, 8.6, 0.7], [0.5, 6.7, 1.15], [0.36, 6.1, 0.9]]) {
      const [tx, tz] = around(a + da * STEP / 0.5 * 0.5, r); ((i * 3 + Math.round(r * 10)) % 4 ? pine : birch)(k, tx, tz, s * (0.85 + rand(i + r) * 0.4), 0.09);
    }
  });
  // Сопка Букпа с телевышкой
  k.ball('#8d93b5', -0.6, 0, -2.2, 3.1, { flat: 0.72, detail: 2, ao: 0.4 }).ball('#9aa0c0', 1.7, 0, -2.6, 2, { flat: 0.7, ao: 0.4 }).ball('#848bb0', -2.8, 0, -1.8, 1.8, { flat: 0.62, ao: 0.4 });
  k.ball(SNOW, -0.6, 0.62, -2.2, 2.75, { flat: 0.63 }).ball(SNOW, 1.75, 0.4, -2.6, 1.75, { flat: 0.65 }).ball(SNOW, -2.8, 0.3, -1.8, 1.55, { flat: 0.6 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; k.cyl('#d05a50', -0.6 + Math.cos(a) * 0.16, 2.2, -2.2 + Math.sin(a) * 0.16, 0.02, 0.035, 2.4, { seg: 5, rx: -Math.sin(a) * 0.06, rz: Math.cos(a) * 0.06 }); }
  for (let i = 0; i < 5; i++) k.box(i % 2 ? '#fff' : '#d05a50', -0.6, 2.4 + i * 0.45, -2.2, 0.34 - i * 0.05, 0.05, 0.34 - i * 0.05, { r: 0.01 });
  k.cyl('#fff', -0.6, 4.5, -2.2, 0.015, 0.03, 0.9, { seg: 5 });
  for (let i = 0; i < 26; i++) { const a = rand(i) * 6.3, r = 2.2 + rand(i + 30) * 1.3; pine(k, -0.5 + Math.sin(a) * r * 1.15, -2.1 + Math.cos(a) * r * 0.8, 0.6 + rand(i + 60) * 0.45, Math.max(0.05, 1.25 - Math.abs(r - 2) * 0.95)); }
  // Озеро Копа, мостки, юрта, домики
  k.cyl('#e8edf7', 0.5, 0.06, 2.55, 3.05, 3.15, 0.07, { seg: 36, sz: 0.62 });
  for (let i = 0; i < 5; i++) k.box('#a5714f', -1.7 + i * 0.26, 0.16, 2.1 + i * 0.05, 0.23, 0.05, 0.75, { r: 0.02 });
  k.at(3.7, 0.09, 0.9, 0.4, 1, t => { t.cyl('#f6efe3', 0, 0, 0, 0.72, 0.76, 0.6, { seg: 22 }).cyl('#c9504a', 0, 0.42, 0, 0.745, 0.75, 0.12, { seg: 22, ao: 0 }).cyl('#fffaf0', 0, 0.6, 0, 0.2, 0.76, 0.5, { seg: 22 }).cyl('#c9504a', 0, 1.08, 0, 0.13, 0.2, 0.08, { seg: 14 }).box('#a5552f', 0, 0, 0.73, 0.34, 0.5, 0.06).window(0, 0.28, 0.77, 0.2, 0.32); });
  [['#e7a977', -4.3, 1.3, 0.7], ['#8fb3c9', -4.7, -0.6, 1.2], ['#e3c27f', 4.6, -0.8, -0.8], ['#c98f9c', 4.1, -2.6, -0.5], ['#9fc0a5', -3.9, 3.1, 0.5], ['#e7a977', 2.1, 4.9, 0.1], ['#9aa5cf', 0.2, 5.1, 0], ['#e3c27f', -1.9, 4.75, -0.1], ['#8fb3c9', 4.2, 3.3, -0.5], ['#c98f9c', -2.2, -5.1, 3.3], ['#e7a977', 0.4, -5.3, 3.1], ['#9fc0a5', 2.8, -4.7, 2.7]].forEach(([c, x, z, r], i) => cottage(k, x, z, r, c, 0.95 + rand(i) * 0.2, 0.09));
  for (let i = 0; i < 18; i++) { const a = i * 0.35 + 0.1, r = 5.6 + rand(i + 3) * 0.4, [x, z] = around(a, r); birch(k, x, z, 0.55 + rand(i) * 0.25, 0.09); }
  snowman(k, 8.75, 2.6);
  return { kit: k, parts, lake: { x: 0.5, y: 0.14, z: 2.55, r: 2.85, flat: 0.62 } };
}

function snowman(k, r, a) {
  const [x, z] = around(a, r);
  k.at(x, 0.09, z, a, 1, t => t.ball('#fff', 0, 0.2, 0, 0.26).ball('#fff', 0, 0.55, 0, 0.19).ball('#fff', 0, 0.82, 0, 0.14).cyl('#e8833a', 0, 0.82, 0.13, 0.005, 0.03, 0.16, { seg: 6, rx: Math.PI / 2, ao: 0 }).cyl('#39405c', 0, 0.92, 0, 0.1, 0.11, 0.14, { seg: 10 }).cyl('#d6473f', 0, 0.67, 0, 0.16, 0.17, 0.07, { seg: 12 }));
}

export function buildAstana() {
  const k = new Kit(), parts = [];
  island(k);
  const glass = ['#5b7fb0', '#7c93bd', '#c9a36b', '#6f9aa8', '#8b86b3', '#4f6d9e'];
  for (let i = 0; i < 24; i++) {
    const a = i * STEP / 2 + 0.13, far = i % 2, r = far ? 5.75 : 7.6, [x, z] = around(a, r), w = 1.05 + rand(i) * 0.5, h = (far ? 2.4 : 1.5) + rand(i + 12) * 2.1, c = glass[i % 6];
    k.at(x, 0.09, z, a, 1, t => {
      t.box(c, 0, 0, 0, w, h, w * 0.9, { r: 0.09 }).windows(0, 0.1, 0, w, h - 0.1, w * 0.9, { cols: 4, rows: Math.round(h * 2.1), size: 0.17 });
      if (i % 3 === 1) t.box(c, 0, h - 0.05, 0, w * 0.6, 0.6, w * 0.55).box(SNOW, 0, h + 0.5, 0, w * 0.62, 0.1, w * 0.57); else t.box(SNOW, 0, h - 0.03, 0, w * 0.95, 0.12, w * 0.85);
      if (i % 4 === 0) t.cyl('#e9ecf5', 0, h, 0, 0.015, 0.03, 0.9, { seg: 5 });
    });
    const [bx, bz] = around(a + STEP / 4, 8.55); (i % 3 ? birch : pine)(k, bx, bz, 0.6 + rand(i + 4) * 0.3, 0.09);
  }
  // Байтерек
  k.cyl('#e9e4da', 0, 0.08, 0, 1.5, 1.7, 0.28, { seg: 28 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; k.at(0, 0.3, 0, a, 1, t => t.cyl('#fbfbff', 0.5, 0, 0, 0.045, 0.07, 2.9, { seg: 6, rz: 0.11, ao: 0.1 }).cyl('#fbfbff', 0.2, 2.8, 0, 0.04, 0.05, 2.1, { seg: 6, rz: -0.42, ao: 0.1 })); }
  k.cyl('#d9e2f2', 0, 0.3, 0, 0.17, 0.28, 4.2, { seg: 12 }); for (const [y, r] of [[1.2, 0.5], [2.2, 0.38], [3.1, 0.28]]) k.ring('#fbfbff', 0, y, 0, r, 0.035, { rx: Math.PI / 2 });
  k.ball('#ffd264', 0, 5.2, 0, 0.86, { ao: 0.5, glow: true, shade: true });
  // Хан Шатыр, две золотые башни, река и мост
  k.at(3.4, 0.09, -1.4, 0, 1, t => { t.cyl('#e7dcd0', 0, 0, 0, 0.75, 1.75, 1.2, { seg: 24 }).cyl('#f1e8dd', 0.12, 1.18, 0, 0.24, 0.75, 1.1, { seg: 24 }).cyl('#f8f2ea', 0.2, 2.26, 0, 0.02, 0.24, 1.4, { seg: 14 }); for (let i = 0; i < 9; i++) t.window(Math.sin(i * 0.7) * 1.72, 0.2, Math.cos(i * 0.7) * 1.72, 0.3, 0.24, i * 0.7); });
  for (const x of [-3.7, -2.3]) k.at(x, 0.09, -1.8, 0, 1, t => t.cyl('#d69a3a', 0, 0, 0, 0.42, 0.5, 2.7, { seg: 10 }).cyl('#efb54d', 0, 2.7, 0, 0.12, 0.42, 1, { seg: 10 }).windows(0, 0.3, 0, 0.72, 2.2, 0.72, { cols: 2, rows: 5, size: 0.13 }));
  for (let i = 0; i < 10; i++) k.box('#f3eee6', -0.45, 0.1 + Math.sin(i / 9 * Math.PI) * 0.45, 1.9 + i * 0.22, 0.75, 0.1, 0.24, { r: 0.03 });
  for (const [x, z, c] of [[2.2, 1.3, '#d6473f'], [-2.4, 1.2, '#4f7fc4'], [3.3, 4.6, '#f2a33c']]) car(k, x, z, rand(x) * 3, c, 0.1);
  return { kit: k, parts, glowAt: [0, 5.2, 0], lake: { x: 0, y: 0.13, z: 2.95, r: 4.6, flat: 0.17 } };
}
