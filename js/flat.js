// Лёгкая версия без 3D: для слабых телефонов, медленного интернета и пока 3D загружается.
import { drawCity } from './flat-scene.js';

export class Flat {
  constructor(canvas, { onFrame }) {
    this.canvas = canvas; this.mode = 'map'; this.pad = 0; this.onFrame = onFrame; this.last = 0; this.alive = true;
    this.parts = { koks: document.createElement('canvas'), ast: document.createElement('canvas') };
    this.loop = now => { if (!this.alive) return; requestAnimationFrame(this.loop); if (document.hidden || now - this.last < 33) return; this.frame(now); };
    requestAnimationFrame(this.loop);
  }
  stop() { this.alive = false; }
  goTo(i) { this.index = i; }
  setMode(mode, { bottom = 0 } = {}) { this.mode = mode; this.pad = bottom; if (mode !== 'grow') this.steps = null; }
  setYears(years) { this.years = years; }
  setFlags() {}
  setSteps(heights) { this.steps = heights; this.step = 0; }
  setStep(i) { this.step = i; }
  // Столбики роста: та же высота по зарплате, что и в 3D.
  bar(i) {
    const w = this.canvas.clientWidth, floor = this.canvas.clientHeight - this.pad, wide = Math.min(130, w / 3 - 18), tall = this.steps[i] * Math.max(40, Math.min(240, floor - 190));
    return { x: w / 2 + (i - (this.steps.length - 1) / 2) * (wide + 12), y: floor - tall, wide, tall };
  }
  project(i) { if (!this.steps) return null; const { x, y } = this.bar(i); return { x, y }; }
  drawSteps(c, ratio) {
    c.save(); c.scale(ratio, ratio); c.lineWidth = 3; c.strokeStyle = '#1d2a5c';
    this.steps.forEach((_, i) => {
      const { x, y, wide, tall } = this.bar(i);
      c.fillStyle = i === this.step ? '#ffb81f' : '#b9c2e6'; c.beginPath(); c.rect(x - wide / 2, y, wide, tall + 40); c.fill(); c.stroke();
    });
    c.restore();
  }
  frame(now) {
    this.onFrame(Math.min(0.25, (now - this.last) / 1000)); this.last = now;
    const ratio = Math.min(devicePixelRatio || 1, 1.5), w = this.canvas.clientWidth, h = this.canvas.clientHeight, c = this.canvas.getContext('2d');
    const fit = (el, cw, ch) => { const a = Math.round(cw * ratio), b = Math.round(ch * ratio); if (el.width !== a || el.height !== b) { el.width = a; el.height = b; } };
    fit(this.canvas, w, h);
    const draw = (city, x, y, cw, ch, state) => {
      const p = this.parts[city]; fit(p, cw, ch);
      drawCity(p.getContext('2d'), p.width, p.height, city, { ...state, time: now / 1000 }); c.drawImage(p, Math.round(x * ratio), Math.round(y * ratio));
    };
    if (this.mode !== 'years') { draw('koks', 0, 0, w, h - this.pad * 0.8, { day: 2 + (this.index ?? 0) * 2.2, light: 0.85, happy: false }); if (this.steps) this.drawSteps(c, ratio); return; }
    const side = w > h, H = h - this.pad, { cities } = this.years;
    ['koks', 'ast'].forEach((name, i) => draw(name, side ? i * w / 2 : 0, side ? 0 : i * H / 2, side ? w / 2 - 2 : w, side ? H : H / 2 - 2, { day: cities[name] * 30, light: 0.16 + 0.84 * cities[name], happy: cities[name] >= 1 }));
  }
}
