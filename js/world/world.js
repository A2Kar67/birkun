// 3D-мир: свет, камера, герой и два режима: прогулка по Кокшетау и пять лет сразу в двух городах.
import * as T from '../../vendor/three.min.js';
import { Kit, rand } from './kit.js';
import { buildKokshetau, buildAstana, RING, TILES, around, placeAngle, dayAngle } from './cities.js';

// Цвета по уровню света: от ночи (накоплено мало) до утра (хватает на взнос).
const STOPS = [0, 0.4, 0.68, 1];
const GRADE = {
  top: ['#0b1440', '#2a3373', '#4c6fb5', '#5aa9e6'], low: ['#33407f', '#c27a92', '#ffb779', '#ffe3bd'], fog: ['#27336b', '#8a6790', '#f0a887', '#f3dcc8'],
  key: ['#8ea4ff', '#c79be0', '#ffb56e', '#ffe9c4'], hemi: ['#5a6bc4', '#8c84c9', '#c6b4e0', '#dcebff'], ground: ['#3a3a78', '#6a5580', '#c79a94', '#e8d3c8'],
};
const LEVEL = { key: [1.5, 1.4, 2.8, 3.2], hemi: [1.6, 1.8, 2, 2.2], glow: [1.25, 1.2, 0.95, 0.72], halo: [0.95, 0.85, 0.4, 0.12], star: [1, 0.35, 0, 0] };
const COLORS = Object.fromEntries(Object.entries(GRADE).map(([k, v]) => [k, v.map(c => new T.Color(c))]));
const find = L => { let i = 0; while (i < 2 && L > STOPS[i + 1]) i++; return [i, Math.min(1, Math.max(0, (L - STOPS[i]) / (STOPS[i + 1] - STOPS[i])))]; };
const tint = (name, L, out) => { const [i, k] = find(L); return out.copy(COLORS[name][i]).lerp(COLORS[name][i + 1], k); };
const level = (name, L) => { const [i, k] = find(L); return LEVEL[name][i] + (LEVEL[name][i + 1] - LEVEL[name][i]) * k; };
const TILE = { off: '#e9e1e6', on: '#ffb81f' };

function haloTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(0.3, 'rgba(255,190,110,.4)'); g.addColorStop(1, 'rgba(255,180,90,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}

class Hero {
  constructor(solid, glow) {
    const body = new Kit(), leg = new Kit(), arm = new Kit();
    body.box('#2f78c4', 0, 0.3, 0, 0.46, 0.46, 0.36, { r: 0.16 }).box('#245fa0', 0, 0.28, 0, 0.5, 0.1, 0.4, { r: 0.05 });
    body.box('#c9473f', 0, 0.36, -0.25, 0.36, 0.38, 0.2, { r: 0.08 }).box('#f2b23a', 0, 0.4, -0.355, 0.22, 0.14, 0.04, { r: 0.015 });
    body.ball('#f6c9a5', 0, 0.98, 0, 0.29, { ao: 0.12 }).ball('#f0a994', -0.17, 0.92, 0.215, 0.05, { ao: 0, flat: 0.7 }).ball('#f0a994', 0.17, 0.92, 0.215, 0.05, { ao: 0, flat: 0.7 });
    body.ball('#2b2a3d', -0.1, 0.99, 0.265, 0.036, { ao: 0, flat: 1.4 }).ball('#2b2a3d', 0.1, 0.99, 0.265, 0.036, { ao: 0, flat: 1.4 }).ball('#5a3b36', 0, 0.9, 0.275, 0.022, { ao: 0, flat: 0.5 });
    body.cyl('#ffb81f', 0, 1.05, -0.01, 0.2, 0.315, 0.27, { seg: 18, ao: 0.1 }).ring('#ffcf5c', 0, 1.07, -0.01, 0.3, 0.055, { rx: Math.PI / 2 }).ball('#fff', 0, 1.39, 0, 0.11);
    body.ring('#ffb81f', 0, 0.75, 0, 0.2, 0.075, { rx: Math.PI / 2 }).box('#ffb81f', 0.13, 0.46, 0.2, 0.12, 0.3, 0.06, { r: 0.03, rz: 0.12 });
    leg.box('#39405f', 0, -0.3, 0, 0.17, 0.3, 0.18, { r: 0.06 }).box('#7b4a35', 0, -0.36, 0.03, 0.19, 0.13, 0.27, { r: 0.05 });
    arm.box('#2f78c4', 0, -0.32, 0, 0.14, 0.34, 0.15, { r: 0.065 }).ball('#ffb81f', 0, -0.34, 0, 0.085);
    this.group = new T.Group(); this.group.add(body.mesh(solid, glow)); this.group.scale.setScalar(1.12);
    this.limbs = [[leg, -0.12, 0.33], [leg, 0.12, 0.33], [arm, -0.29, 0.68], [arm, 0.29, 0.68]].map(([kit, x, y]) => { const m = kit.mesh(solid, glow); m.position.set(x, y, 0); this.group.add(m); return m; });
  }
  // step: фаза шага, joy: поднять руки
  pose(angle, hop, step, facing, joy) {
    const [x, z] = around(angle, RING), s = Math.sin(step) * 0.65;
    this.group.position.set(x, 0.14 + hop, z); this.group.rotation.y = facing;
    const [a, b, c, d] = this.limbs;
    a.rotation.x = s; b.rotation.x = -s; c.rotation.x = joy ? -2.6 : -s; d.rotation.x = joy ? -2.6 : s; c.rotation.z = joy ? -0.35 : -0.1; d.rotation.z = joy ? 0.35 : 0.1;
  }
}

class City {
  constructor(built, halo) {
    this.scene = new T.Scene(); this.light = -1; this.phase = '';
    this.solid = new T.MeshLambertMaterial({ vertexColors: true }); this.glow = new T.MeshBasicMaterial({ vertexColors: true });
    this.scene.fog = new T.Fog(0xffffff, 24, 62);
    this.scene.add(built.kit.mesh(this.solid, this.glow));
    this.hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1); this.key = new T.DirectionalLight(0xffffff, 1);
    const cam = this.key.shadow.camera; cam.left = cam.bottom = -13; cam.right = cam.top = 13; cam.near = 5; cam.far = 60;
    this.key.castShadow = true; this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.bias = -0.0012; this.key.shadow.normalBias = 0.05;
    this.scene.add(this.hemi, this.key, this.key.target);

    // Небо: большой купол с солнцем, вокруг которого светится воздух
    this.sky = { top: { value: new T.Color() }, low: { value: new T.Color() }, sun: { value: new T.Vector3(0, -1, 0) }, power: { value: 0 } };
    this.dome = new T.Mesh(new T.SphereGeometry(90, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: this.sky,
      vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 top,low,sun; uniform float power; varying vec3 d;
        void main(){ float h=smoothstep(-.12,.62,d.y); vec3 c=mix(low,top,h); float a=max(dot(normalize(d),normalize(sun)),0.);
        c+=power*(vec3(1.,.62,.28)*pow(a,9.)*.38+vec3(1.,.8,.5)*pow(a,70.)*.5); c=mix(c,vec3(1.,.95,.8),power*smoothstep(.9972,.9979,a)); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` }));
    this.dome.renderOrder = -2; this.scene.add(this.dome);
    const star = []; for (let i = 0; i < 260; i++) { const a = rand(i) * 6.28, y = 0.08 + rand(i + 300) * 0.9, r = Math.sqrt(1 - Math.min(0.98, y * y)); star.push(Math.sin(a) * r * 80, y * 80, Math.cos(a) * r * 80); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(star, 3));
    this.stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); this.scene.add(this.stars);

    this.cloudMat = new T.MeshLambertMaterial({ vertexColors: true });
    const ck = new Kit(); for (let i = 0; i < 15; i++) { const [x, z] = around(i * 0.42 + rand(i) * 0.3, 15 + rand(i + 5) * 13), y = -5.5 - rand(i + 8) * 3.5; for (let j = 0; j < 5; j++) ck.ball('#ffffff', x + (j - 2) * 1.5, y, z + rand(i * 5 + j) * 1.6, 1.1 + rand(i + j * 3) * 1.1, { flat: 0.6, detail: 1, ao: 0.15 }); }
    this.clouds = ck.mesh(this.cloudMat, this.glow); this.clouds.traverse(o => { o.castShadow = o.receiveShadow = false; }); this.scene.add(this.clouds);

    const { x, y, z, r, flat } = built.lake;
    this.ice = new T.MeshPhongMaterial({ color: 0x9fd0ee, shininess: 90, specular: 0xffe2b0 });
    const ice = new T.Mesh(new T.CircleGeometry(r, 40), this.ice); ice.rotation.x = -Math.PI / 2; ice.scale.y = flat; ice.position.set(x, y, z); ice.receiveShadow = true; this.scene.add(ice);

    // Плитки дней
    this.tiles = new T.InstancedMesh(new T.CylinderGeometry(0.82, 0.88, 0.14, 20), new T.MeshLambertMaterial(), TILES); this.tiles.receiveShadow = true;
    this.dummy = new T.Object3D(); this.tileColor = {}; for (const k in TILE) this.tileColor[k] = new T.Color(TILE[k]);
    this.scene.add(this.tiles);

    // Свой дом: появляется рядом с героем, когда круг пройден
    const hk = new Kit(); hk.box('#f3ebe0', 0, 0, 0, 1.5, 1, 1.2).gable('#c9473f', 0, 0.98, 0, 1.8, 0.75, 1.4).box('#8a5a4c', 0.42, 1.2, -0.2, 0.2, 0.62, 0.2).box('#2f6158', 0, 0, 0.6, 0.32, 0.6, 0.06).window(-0.46, 0.52, 0.62, 0.3, 0.32).window(0.46, 0.52, 0.62, 0.3, 0.32);
    const [ox, oz] = around(dayAngle(TILES) - 0.2, RING); this.home = hk.mesh(this.solid, this.glow); this.home.position.set(ox, 0.14, oz); this.home.rotation.y = dayAngle(TILES) + 0.1; this.home.scale.setScalar(0.001); this.scene.add(this.home);

    // Ореолы у фонарей
    this.halo = new T.SpriteMaterial({ map: halo, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 12; i++) { const [hx, hz] = around(placeAngle(i) + Math.PI / 12, 9.05), s = new T.Sprite(this.halo); s.position.set(hx, 1.14, hz); s.scale.setScalar(2.1); this.scene.add(s); }

    if (built.glowAt) { const s = new T.Sprite(this.halo); s.position.set(...built.glowAt); s.scale.setScalar(6); this.scene.add(s); }

    // Движущиеся части и дым
    this.moving = []; this.puffMat = new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false });
    const puffGeo = new T.IcosahedronGeometry(0.3, 2);
    for (const p of built.parts) {
      const [px, py, pz, a] = p.at, holder = new T.Group(); holder.position.set(px, py, pz); holder.rotation.y = a; this.scene.add(holder);
      if (p.puff) for (let i = 0; i < 4; i++) { const m = new T.Mesh(puffGeo, this.puffMat); holder.add(m); this.moving.push(t => { const u = (t * 0.22 + i / 4) % 1; m.position.set(p.x + u * u * 0.9, p.y + u * 1.7 * Math.min(1.2, p.puff + 0.3), p.z); m.scale.setScalar(p.puff * (0.35 + u) * (1 - u ** 4)); }); }
      else { const kit = new Kit(); p.make(kit); const m = kit.mesh(this.solid, this.glow); m.position.set(p.x, p.y, p.z); holder.add(m); this.moving.push(t => { if (p.swing) m.rotation.y = Math.sin(t * 0.25) * p.swing; else m.rotation[p.axis] = t * p.spin; }); }
    }
    this.hero = new Hero(this.solid, this.glow); this.scene.add(this.hero.group);

    const sp = []; for (let i = 0; i < 420; i++) sp.push((rand(i) - 0.5) * 34, rand(i + 700) * 16, (rand(i + 1400) - 0.5) * 34);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    this.snow = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 0.11, map: halo, transparent: true, opacity: 0.95, depthWrite: false })); this.scene.add(this.snow);
    this.paintTiles(0); this.setLight(0.8);
  }

  setLight(L) {
    if (Math.abs(L - this.light) < 0.0005) return;
    this.light = L;
    tint('top', L, this.sky.top.value); tint('low', L, this.sky.low.value); tint('fog', L, this.scene.fog.color);
    tint('key', L, this.key.color); tint('hemi', L, this.hemi.color); tint('ground', L, this.hemi.groundColor);
    this.key.intensity = level('key', L); this.hemi.intensity = level('hemi', L); this.glow.color.setScalar(level('glow', L));
    this.halo.opacity = level('halo', L); this.stars.material.opacity = level('star', L);
    this.sky.power.value = Math.min(1, Math.max(0, (L - 0.36) / 0.2));
  }
  // Свет идёт сбоку от камеры, а солнце видно за городом: так и фасады светлые, и рассвет в кадре.
  aim(camAngle, L) {
    const up = Math.max(-0.2, (L - 0.4) / 0.6), a = camAngle + 0.95, h = 9 + up * 7;
    this.key.position.set(Math.sin(a) * 18, h, Math.cos(a) * 18);
    const s = camAngle + Math.PI + 0.1; this.sky.sun.value.set(Math.sin(s), -0.12 + up * 0.3, Math.cos(s));
  }
  // Плитки: полный круг это первый взнос. part: какая часть накоплена. Накопил всё, вырастает свой дом.
  paintTiles(part) {
    const n = part * TILES;
    for (let i = 0; i < TILES; i++) {
      const [x, z] = around(dayAngle(i + 1), RING), on = i < n, lift = on ? Math.sin(Math.min(1, n - i) * Math.PI) * 0.12 + 0.06 : 0;
      this.dummy.position.set(x, 0.05 + lift, z); this.dummy.updateMatrix(); this.tiles.setMatrixAt(i, this.dummy.matrix);
      this.tiles.setColorAt(i, this.tileColor[on ? 'on' : 'off']);
    }
    this.tiles.instanceMatrix.needsUpdate = true; this.tiles.instanceColor.needsUpdate = true;
    this.home.scale.setScalar(part >= 1 ? this.home.scale.x + (1 - this.home.scale.x) * 0.12 : 0.001); this.home.visible = part >= 1;
  }
  tick(t) {
    for (const f of this.moving) f(t);
    this.clouds.rotation.y = t * 0.008;
    const p = this.snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - 0.012 - rand(i) * 0.014; if (y < 0) y = 16; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * 0.003); } p.needsUpdate = true;
  }
}

const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export class World {
  constructor(canvas, { order, calm, onSelect, onFrame, onSlow, onLost }) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = T.PCFSoftShadowMap; this.renderer.autoClear = false; this.renderer.setClearColor('#2b3570');
    // Телефону не хватило памяти, и он выключил 3D: показываем лёгкую версию вместо пустого фона.
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (this.alive) onLost?.(); });
    this.canvas = canvas; this.order = order; this.calm = calm; this.onSelect = onSelect; this.onFrame = onFrame; this.onSlow = onSlow;
    const halo = haloTexture();
    this.cities = { koks: new City(buildKokshetau(order), halo), ast: new City(buildAstana(), halo) };
    this.cam = new T.PerspectiveCamera(38, 1, 0.5, 200);
    this.mode = 'map'; this.angle = placeAngle(0); this.goal = this.angle; this.look = this.angle; this.drag = 0; this.intro = calm ? 1 : 0; this.zoom = 1; this.walk = 0;
    this.pad = { right: 0, bottom: 0 }; this.padNow = { right: 0, bottom: 0 }; this.ratio = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.5 : 1.75); this.slow = []; this.flags = [];
    this.flagHolder = new T.Group(); this.cities.koks.scene.add(this.flagHolder);
    this.bind(); this.resize(); this.last = performance.now(); this.alive = true;
    this.loop = now => { if (!this.alive) return; requestAnimationFrame(this.loop); this.frame(now); };
    requestAnimationFrame(this.loop);
  }
  stop() { this.alive = false; this.abort.abort(); this.renderer.dispose(); }

  // Перетаскивание крутит город, короткое нажатие выбирает здание.
  bind() {
    this.abort = new AbortController(); const o = { signal: this.abort.signal }; let from = null;
    this.canvas.addEventListener('pointerdown', e => { from = { x: e.clientX, y: e.clientY, drag: this.drag, far: 0 }; this.canvas.setPointerCapture(e.pointerId); }, o);
    this.canvas.addEventListener('pointermove', e => { if (!from) return; from.far = Math.max(from.far, Math.hypot(e.clientX - from.x, e.clientY - from.y)); if (from.far > 6) this.drag = from.drag - (e.clientX - from.x) * 0.006; }, o);
    this.canvas.addEventListener('pointerup', e => { if (from && from.far < 8 && this.mode === 'map') this.pick(e); from = null; }, o);
    this.canvas.addEventListener('pointercancel', () => { from = null; }, o);
    addEventListener('resize', () => this.resize(), o);
  }
  pick(e) {
    const b = this.canvas.getBoundingClientRect(); let best = -1, near = Math.min(b.width, b.height) * 0.16;
    this.order.forEach((_, i) => { const s = this.project(i); if (!s) return; const d = Math.hypot(s.x - (e.clientX - b.left), s.y + 30 - (e.clientY - b.top)); if (d < near) { near = d; best = i; } });
    if (best >= 0) this.onSelect(best);
  }
  // Где на экране находится здание; null, если оно с обратной стороны города.
  project(i) {
    if (this.steps) { const s = this.steps[i], [x, z] = around(s.angle, RING), v = new T.Vector3(x, s.h + (i === this.step ? 2.15 : 0.75), z).project(this.cam); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h }; }
    const a = placeAngle(i), [x, z] = around(a, 7.9); if (Math.abs(turn(this.look + this.drag, a)) > 1.25) return null;
    const v = new T.Vector3(x, 3.15, z).project(this.cam); if (v.z > 1) return null;
    return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h };
  }
  resize() { this.w = this.canvas.clientWidth; this.h = this.canvas.clientHeight; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(this.w, this.h, false); }

  goTo(i, jump = false) { this.center = this.goal = placeAngle(i); this.drag = 0; if (jump) this.angle = this.look = this.goal; }
  setMode(mode, pad = {}) { this.mode = mode; this.pad = { right: 0, bottom: 0, ...pad }; this.drag = 0; if (mode !== 'grow') { this.goal = this.center; this.steps?.forEach(s => s.mesh.removeFromParent()); this.steps = null; }
    if (mode !== 'years') for (const c of Object.values(this.cities)) c.paintTiles(0); }
  setYears(state) { this.years = state; }

  // Ступеньки роста: высота каждой равна зарплате. Герой запрыгивает на ту, которую показывает панель.
  setSteps(heights) {
    this.steps?.forEach(s => s.mesh.removeFromParent()); const { solid, glow, scene } = this.cities.koks;
    this.steps = heights.map((part, i) => {
      const angle = this.center + (i - (heights.length - 1) / 2) * 0.225, [x, z] = around(angle, RING), h = part * 1.9, k = new Kit();
      k.cyl(['#5b7bd6', '#b9a6e0', '#ffb81f'][i + 3 - heights.length], 0, 0, 0, 0.92, 1, h, { seg: 28, ao: 0.35 }).cyl('#fffdf9', 0, h, 0, 0.8, 0.9, 0.06, { seg: 28, ao: 0 });
      const mesh = k.mesh(solid, glow); mesh.position.set(x, 0.1, z); scene.add(mesh);
      return { mesh, angle, h: h + 0.02 };
    });
    this.setStep(0);
  }
  setStep(i) { if (this.steps) { this.step = i; this.goal = this.steps[i].angle; } }

  // Флажок над зданием, куда школьник уже написал. Цвет показывает, что было дальше.
  setFlags(list) {
    this.flagHolder.clear(); const { solid, glow } = this.cities.koks;
    for (const { index, status } of list) {
      const a = placeAngle(index), [x, z] = around(a, 8.95), k = new Kit(), c = { sent: '#ffb81f', replied: '#35b3e6', done: '#3fbf74' }[status];
      k.cyl('#f4f4fa', 0, 0, 0, 0.035, 0.05, 2.7, { seg: 8 }).ball('#ffd676', 0, 2.75, 0, 0.1).box(c, 0.5, 1.95, 0, 0.95, 0.62, 0.06, { r: 0.03, ao: 0.05 });
      const m = k.mesh(solid, glow); m.position.set(x + Math.cos(a) * 1.35, 0.1, z - Math.sin(a) * 1.35); m.rotation.y = a; this.flagHolder.add(m);
    }
  }

  frame(now) {
    const dt = Math.min(0.25, (now - this.last) / 1000), t = now / 1000; this.last = now;
    if (document.hidden) return;
    this.measure(dt); this.onFrame(dt);
    for (const k of ['right', 'bottom']) this.padNow[k] = ease(this.padNow[k], this.pad[k], 5, dt);
    this.renderer.setScissorTest(false); this.renderer.clear();
    if (this.mode === 'years') this.drawYears(t); else this.drawMap(dt, t);
  }
  drawMap(dt, t) {
    const c = this.cities.koks, left = turn(this.angle, this.goal), v = Math.sign(left) * Math.min(Math.abs(left) / Math.max(dt, 0.001), this.steps ? 0.42 : 0.95), move = this.calm ? left : v * dt;
    this.angle += move; this.walk += Math.abs(move) * RING * 4.2; const going = Math.abs(left) > 0.01;
    this.look += turn(this.look, this.steps ? this.center : this.angle) * (1 - Math.exp(-4 * dt)); this.intro = Math.min(1, this.intro + dt / 2.6);
    const i = 1 - (1 - this.intro) ** 3, cam = this.look + this.drag, close = this.mode === 'letter' ? 0.9 : this.steps ? (this.w < this.h ? 1.32 : 0.95) : 1, tall = this.w / this.h < 0.8 ? 1.22 : 1;
    this.zoom = ease(this.zoom, close, 3, dt);
    this.lift = ease(this.lift ?? 0, this.steps ? this.steps[this.step].h : 0, this.steps ? 9 : 6, dt);
    const jump = this.steps && going ? Math.sin(Math.min(1, Math.abs(left) / 0.225) * Math.PI) * 0.55 : 0, top = this.steps && !going && this.step === this.steps.length - 1;
    c.hero.pose(this.angle, this.lift + jump + (going ? Math.abs(Math.sin(this.walk / 2)) * 0.09 : Math.abs(Math.sin(t * (top ? 5 : 1.6))) * (top ? 0.16 : 0.015)), going ? this.walk : 0, going ? this.angle + Math.sign(left) * Math.PI / 2 : cam + 0.25, top);
    c.setLight(this.mode === 'letter' ? 0.72 : 0.82); c.aim(cam, 0.8); c.tick(t);
    const r = (44 + (19.4 * tall - 44) * i) * this.zoom, y = 27 + (6.1 * tall * this.zoom - 27) * i, [x, z] = around(cam + (1 - i) * 1.5, r), [lx, lz] = around(cam, 5.6 * i);
    this.cam.position.set(x, y, z); this.cam.aspect = this.w / this.h; this.cam.lookAt(lx, 1.35 * i, lz);
    this.cam.setViewOffset(this.w, this.h, this.padNow.right / 2, this.padNow.bottom * 0.56 + (this.mode === 'letter' && !this.padNow.bottom ? 30 : this.steps ? -20 : 0), this.w, this.h); this.cam.updateProjectionMatrix();
    this.renderer.setViewport(0, 0, this.w, this.h); this.renderer.render(c.scene, this.cam);
  }
  // Гонка двух городов: в каждом герой идёт со своей скоростью, она зависит от того, сколько остаётся денег.
  drawYears(t) {
    const { cities, playing } = this.years, side = this.w > this.h, h = this.h - this.padNow.bottom, gap = 3; this.renderer.setScissorTest(true);
    ['koks', 'ast'].forEach((name, i) => {
      const c = this.cities[name], part = cities[name], done = part >= 1, walk = playing && part > 0 && !done, day = part * TILES, a = dayAngle(Math.max(0.5, day));
      const vw = side ? (this.w - gap) / 2 : this.w, vh = side ? h : (h - gap) / 2, vx = side ? i * (vw + gap) : 0, vy = side ? this.padNow.bottom : this.padNow.bottom + (1 - i) * (vh + gap), light = 0.16 + 0.84 * part;
      c.hero.pose(a, walk ? Math.abs(Math.sin(day * Math.PI)) * 0.42 : done ? Math.abs(Math.sin(t * 5)) * 0.2 : 0, walk ? day * 6 : 0, walk ? a + Math.PI / 2 - 0.45 : a + 0.35, done);
      c.setLight(light); c.aim(a, light); c.paintTiles(part); c.tick(t);
      const wide = vw / vh, r = wide > 1.25 ? 17.2 : 19.5, [x, z] = around(a + (!side || i === 0 ? 0.16 : -0.12), r), [lx, lz] = around(a, 4.2);
      this.cam.clearViewOffset(); this.cam.aspect = wide; this.cam.position.set(x, 5.9, z); this.cam.lookAt(lx, 2.2, lz); this.cam.updateProjectionMatrix();
      this.renderer.setViewport(vx, vy, vw, vh); this.renderer.setScissor(vx, vy, vw, vh); this.renderer.render(c.scene, this.cam);
    });
  }
  // Если телефон не успевает, сначала снижаем чёткость, потом выключаем тени.
  measure(dt) {
    this.slow.push(dt); if (this.slow.length < 45) return;
    const avg = this.slow.reduce((a, b) => a + b) / this.slow.length; this.slow = [];
    if (avg < 0.036) return;
    if (this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.4); this.resize(); }
    else if (this.renderer.shadowMap.enabled) { this.renderer.shadowMap.enabled = false; for (const c of Object.values(this.cities)) { c.key.castShadow = false; c.solid.needsUpdate = c.tiles.material.needsUpdate = c.ice.needsUpdate = true; } }
    else if (avg > 0.06) { this.onSlow?.(); this.onSlow = null; }
  }
}
