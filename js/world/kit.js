// Конструктор: складывает сотни простых форм в одну большую, чтобы телефон рисовал город за один-два вызова.
import * as T from '../../vendor/three.min.js';

const m = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), col = new T.Color();
const flat = g => (g.index ? g.toNonIndexed() : g);
const cache = new Map();
const once = (key, make) => cache.get(key) ?? cache.set(key, make()).get(key);

// Коробка со скруглёнными краями: мягкие формы вместо «кубиков».
function roundBox(w, h, d, r) {
  const g = flat(new T.BoxGeometry(3, 3, 3, 3, 3, 3)), p = g.attributes.position, n = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2], rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)], out = [], dir = [];
    for (let k = 0; k < 3; k++) {
      const inner = Math.sign(a[k]) * (half[k] - rr);
      out[k] = inner; dir[k] = Math.abs(a[k]) > 1 ? Math.sign(a[k]) : 0;
    }
    const len = Math.hypot(...dir);
    p.setXYZ(i, ...out.map((x, k) => x + dir[k] / len * rr)); n.setXYZ(i, ...dir.map(x => x / len));
  }
  g.translate(0, h / 2, 0);
  return g;
}
function prism(w, h, d) {
  const a = [-w / 2, 0, d / 2], b = [w / 2, 0, d / 2], c = [0, h, d / 2], A = [-w / 2, 0, -d / 2], B = [w / 2, 0, -d / 2], C = [0, h, -d / 2];
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([a, b, c, B, A, C, b, B, C, b, C, c, A, a, c, A, c, C, A, B, b, A, b, a].flat(), 3));
  g.computeVertexNormals();
  return g;
}

export class Kit {
  constructor() { this.solid = { p: [], n: [], c: [] }; this.glow = { p: [], n: [], c: [] }; this.base = new T.Matrix4(); }

  at(x, y, z, ry, s, draw) {
    const old = this.base;
    this.base = old.clone().multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s)));
    draw(this); this.base = old;
    return this;
  }
  put(g, color, x, y, z, { sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, ao = 0.24, glow = false, shade = false } = {}) {
    m.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new T.Vector3(sx, sy, sz)).premultiply(this.base);
    nm.getNormalMatrix(m); col.set(color);
    g.boundingBox ?? g.computeBoundingBox();
    const { min, max } = g.boundingBox, P = g.attributes.position, N = g.attributes.normal, out = glow ? this.glow : this.solid;
    for (let i = 0; i < P.count; i++) {
      // Низ формы чуть темнее верха: дешёвая замена мягким теням в углах.
      const k = glow && !shade ? 1 : 1 - ao * (1 - (P.getY(i) - min.y) / (max.y - min.y || 1));
      v.fromBufferAttribute(P, i).applyMatrix4(m); out.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); out.n.push(v.x, v.y, v.z);
      out.c.push(col.r * k, col.g * k, col.b * k);
    }
    return this;
  }
  box(c, x, y, z, w, h, d, o = {}) { const r = o.r ?? 0.06; return this.put(once(`b${w},${h},${d},${r}`, () => roundBox(w, h, d, r)), c, x, y, z, o); }
  cyl(c, x, y, z, top, bottom, h, o = {}) { const s = o.seg ?? 14; return this.put(once(`c${top},${bottom},${h},${s}`, () => flat(new T.CylinderGeometry(top, bottom, h, s)).translate(0, h / 2, 0)), c, x, y, z, o); }
  ball(c, x, y, z, r, o = {}) { return this.put(once(`s${o.detail ?? 2}`, () => flat(new T.IcosahedronGeometry(1, o.detail ?? 2))), c, x, y, z, { sx: r, sy: r * (o.flat ?? 1), sz: r * (o.deep ?? 1), ...o }); }
  ring(c, x, y, z, r, tube, o = {}) { return this.put(once(`t${r},${tube}`, () => flat(new T.TorusGeometry(r, tube, 6, 24))), c, x, y, z, o); }
  gable(c, x, y, z, w, h, d, o = {}) { return this.put(once(`g${w},${h},${d}`, () => prism(w, h, d)), c, x, y, z, o); }
  window(x, y, z, w, h, ry = 0, c = '#ffc46b') { return this.put(once('w', () => flat(new T.PlaneGeometry(1, 1))), c, x, y, z, { sx: w, sy: h, ry, glow: true }); }

  // Окна на всех четырёх стенах коробки.
  windows(x, y, z, w, h, d, { cols = 4, rows = 2, sides = 'fblr', size = 0.2, c } = {}) {
    for (let j = 0; j < rows; j++) {
      const wy = y + h * (j + 0.62) / (rows + 0.2);
      for (const s of sides) {
        const along = s === 'f' || s === 'b' ? w : d, n = s === 'f' || s === 'b' ? cols : Math.max(1, Math.round(cols * d / w));
        for (let i = 0; i < n; i++) {
          const t = ((i + 0.5) / n - 0.5) * along * 0.92, o = 0.012;
          const tint = c ?? ['#ffc46b', '#ffd58a', '#ffb257', '#8b94b8'][(i * 7 + j * 5 + s.charCodeAt(0)) % 4];
          if (s === 'f') this.window(x + t, wy, z + d / 2 + o, size, size * 1.25, 0, tint);
          if (s === 'b') this.window(x + t, wy, z - d / 2 - o, size, size * 1.25, Math.PI, tint);
          if (s === 'r') this.window(x + w / 2 + o, wy, z + t, size, size * 1.25, Math.PI / 2, tint);
          if (s === 'l') this.window(x - w / 2 - o, wy, z + t, size, size * 1.25, -Math.PI / 2, tint);
        }
      }
    }
    return this;
  }

  mesh(solidMat, glowMat) {
    const group = new T.Group();
    for (const [part, mat] of [[this.solid, solidMat], [this.glow, glowMat]]) {
      if (!part.p.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(part.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(part.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(part.c, 3));
      const mesh = new T.Mesh(g, mat);
      mesh.castShadow = mesh.receiveShadow = mat === solidMat;
      group.add(mesh);
    }
    return group;
  }
}

// --- Мелочи, из которых собраны оба города ---
export const SNOW = '#f4f6fb';
export const rand = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export function pine(k, x, z, s, y = 0) {
  k.at(x, y, z, rand(x * 9 + z) * 6, s, t => {
    t.cyl('#6b4a3a', 0, 0, 0, 0.07, 0.1, 0.35, { seg: 6 });
    for (let i = 0; i < 3; i++) {
      const r = 0.62 - i * 0.16, y0 = 0.25 + i * 0.42;
      t.cyl(['#2f6158', '#35705f', '#3d7d68'][i], 0, y0, 0, 0.03, r, 0.72, { seg: 9, ao: 0.45 });
      t.cyl(SNOW, 0, y0 + 0.33, 0, 0.03, r * 0.5 + 0.035, 0.41, { seg: 9, ao: 0.1 });
    }
  });
}
export function birch(k, x, z, s, y = 0) {
  const c = ['#f3c9a8', '#f0d9cf', '#e9b48c', '#dfe3f2'][Math.floor(rand(x * 5 + z * 3) * 4)];
  k.at(x, y, z, rand(x + z * 7) * 6, s, t => {
    t.cyl('#ece7e2', 0, 0, 0, 0.05, 0.07, 0.9, { seg: 6 }).cyl('#4b4552', 0, 0.35, 0, 0.067, 0.067, 0.05, { seg: 6 }).cyl('#4b4552', 0, 0.6, 0, 0.062, 0.062, 0.04, { seg: 6 });
    t.ball(c, 0, 1.15, 0, 0.42, { detail: 1, ao: 0.4 }).ball(c, 0.27, 1.0, 0.1, 0.29, { detail: 1, ao: 0.4 }).ball(c, -0.24, 1.05, -0.08, 0.3, { detail: 1, ao: 0.4 });
    t.ball(SNOW, 0, 1.36, 0, 0.3, { detail: 1, flat: 0.6 });
  });
}
export function cottage(k, x, z, ry, color, s = 1, y = 0) {
  k.at(x, y, z, ry, s, t => {
    t.box(color, 0, 0, 0, 1.1, 0.7, 0.9).gable('#7b4a48', 0, 0.68, 0, 1.3, 0.55, 1.06).gable(SNOW, 0, 0.78, 0, 1.28, 0.54, 1.1);
    t.box('#8a5a4c', 0.3, 0.9, -0.15, 0.17, 0.5, 0.17).box(SNOW, 0.3, 1.38, -0.15, 0.22, 0.07, 0.22);
    t.box('#5d3b36', 0, 0, 0.45, 0.22, 0.42, 0.05).window(-0.33, 0.38, 0.465, 0.22, 0.24).window(0.33, 0.38, 0.465, 0.22, 0.24).window(0.565, 0.38, 0, 0.24, 0.24, Math.PI / 2).window(-0.565, 0.38, 0, 0.24, 0.24, -Math.PI / 2);
  });
}
export function lamp(k, x, z, y = 0) {
  k.cyl('#39405c', x, y, z, 0.035, 0.05, 1.15, { seg: 6 }).cyl('#39405c', x, y + 1.14, z, 0.02, 0.14, 0.1, { seg: 8 }).cyl(SNOW, x, y + 1.22, z, 0.02, 0.12, 0.06, { seg: 8 });
  k.put(once('lampball', () => flat(new T.IcosahedronGeometry(0.1, 1))), '#ffd28a', x, y + 1.06, z, { glow: true });
}
export const car = (k, x, z, ry, c, y = 0) => k.at(x, y, z, ry, 1, t => {
  t.box(c, 0, 0.1, 0, 0.95, 0.26, 0.46, { r: 0.1 }).box(c, -0.04, 0.32, 0, 0.52, 0.22, 0.4, { r: 0.09 }).box(SNOW, -0.04, 0.52, 0, 0.46, 0.06, 0.36);
  for (const a of [-0.29, 0.29]) for (const b of [-0.2, 0.2]) t.cyl('#2b2f42', a, 0.1, b - 0.04, 0.1, 0.1, 0.08, { seg: 8, rx: Math.PI / 2, ao: 0 });
  t.window(0.482, 0.23, 0.13, 0.09, 0.08, Math.PI / 2, '#ffe9b5').window(0.482, 0.23, -0.13, 0.09, 0.08, Math.PI / 2, '#ffe9b5');
});
