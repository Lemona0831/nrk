/* 입체 무대: 장소(29-zones.js), 납작한 픽셀 인물, 달빛과 촛불, 앞뒤 흐림과 빛번짐 */
'use strict';
const V3 = THREE.Vector3, UNIT = 1 / 30; // 인물 도트 한 칸의 크기
const Q = new URLSearchParams(location.search), LOW = Q.has('low');
function tex(R, rx = 1, ry = 1) { const t = new THREE.CanvasTexture(R instanceof Raster ? R.put() : R); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; }
function stoneTex(w, h, bw, bh, pal, seed, crack = 0.25) { // 줄눈 · 얼룩 · 금이 있는 돌
  const R = new Raster(w, h), r = mkRng(seed), rows = Math.round(h / bh);
  for (let j = 0; j < rows; j++) { const off = (j % 2) * Math.floor(bw / 2); for (let i = 0; i < w / bw; i++) {
    const x0 = (i * bw + off) % w, k = r(), base = k < 0.18 ? 1 : k < 0.8 ? 2 : 3;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const X = (x0 + x) % w, Y = j * bh + y, n = Math.sin(X * 0.21 + seed) * Math.cos(Y * 0.17 + i) * 0.5 + r() * 0.55; let c = pal[base]; if (x === 0 || y === bh - 1) c = pal[0]; else if (y === 0 || x === bw - 1) c = pal[Math.min(4, base + 1)]; else if (n > 0.62) c = pal[base + 1]; else if (n < -0.28 + dith(X, Y) * 0.2) c = pal[base - 1]; R.px(X, Y, c); }
    if (r() < crack) { let x = x0 + r() * bw, y = j * bh + 2; for (let n = 0; n < bh * 0.8; n++) { R.px(x % w, y++, pal[0]); x += Math.floor(r() * 3) - 1; } }
  } } return R;
}
const Stage = {
  time: 0, slow: 0, stop: 0, q: 1, shake: 0, zoom: null, actors: [], lights: [], flick: [], parts: [], sprites: [], red: 0, wide: 1,
  init(cv) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color('#0a0d20'); s.fog = new THREE.FogExp2('#141a3a', 0.022); this.cam = new THREE.PerspectiveCamera(26, 1, 1, 80); this.look = new V3(0, 1.9, 0); this.pos = new V3(0, 5, 20);
    this.build(); this.post(); this.fxInit();
  },
  add(geo, mat, x, y, z, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; (o.to || this.s).add(m); return m; },
  build() {
    // 빛
    this.hemi = new THREE.HemisphereLight('#7f92e0', '#2a2440', 1.5); this.s.add(this.hemi);
    const moon = this.moon = new THREE.DirectionalLight('#a9c4ff', 3.6); moon.position.set(-7, 12, -8); moon.target.position.set(1.5, 0, 2); moon.castShadow = true; moon.shadow.mapSize.set(LOW ? 512 : 1536, LOW ? 512 : 1536); Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 34 }); moon.shadow.bias = -0.002; moon.shadow.normalBias = 0.03; this.s.add(moon, moon.target);
    const key = this.key = new THREE.DirectionalLight('#ffd9b0', 1.5); key.position.set(4, 7, 12); this.s.add(key);
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#ff9a48', 0, 11, 1.8); this.s.add(l); this.flick.push([l, 0]); }
    for (let i = 0; i < 2; i++) { const l = new THREE.PointLight('#ffffff', 0, 12, 1.5); this.s.add(l); this.lights.push({ l, t: 1, d: 1, p: 0 }); }
    // 떠도는 먼지
    const n = 170, pos = new Float32Array(n * 3), rd = mkRng(9); for (let i = 0; i < n; i++) pos.set([(rd() - 0.5) * 22, rd() * 8, -6 + rd() * 13], i * 3); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: '#bcd0ff', size: 0.05, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); this.s.add(this.dust); Zones.go('cloister');
  },
  /* 앞뒤 흐림: 깊이를 읽어 싸움터에서 먼 곳일수록 흐리게 */
  post() {
    const rt = this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.dof = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { c: { value: rt.texture }, d: { value: rt.depthTexture }, px: { value: new THREE.Vector2() }, near: { value: 1 }, far: { value: 80 }, focus: { value: 20 }, amt: { value: 1 }, white: { value: 0 }, red: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D c, d; uniform vec2 px; uniform float near, far, focus, amt, white, red;
        float z(vec2 u){ float k = texture2D(d, u).x * 2. - 1.; return 2. * near * far / (far + near - k * (far - near)); }
        float coc(float q){ return clamp((abs(q - focus) - 2.8) / 7., 0., 1.); }
        void main(){ float z0 = z(v), r0 = coc(z0); vec3 s = texture2D(c, v).rgb; float w = 1.; float R = 11. * amt;
          for (int i = 1; i <= TAPS; i++) { float f = float(i), a = f * 2.39996, r = sqrt(f / float(TAPS)); vec2 u = v + vec2(cos(a), sin(a)) * r * R * px; float zi = z(u), k = coc(zi); k = zi > z0 + .6 ? min(k, r0) : k; float g = smoothstep(r - .15, r + .1, k); s += min(texture2D(c, u).rgb, vec3(6.)) * g; w += g; }
          s /= w; vec2 e = v - .5; s *= 1. - dot(e, e) * 1.15; s = mix(s, s * vec3(1.25, .72, .8), red); s = mix(s, vec3(1.25), white * .6); gl_FragColor = vec4(s, 1.); }`, defines: { TAPS: LOW ? 10 : 26 } });
    const fs = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.dof); quad.frustumCulled = false; fs.add(quad); const cam = this.cam, self = this, sp = new THREE.ShaderPass({ uniforms: {}, vertexShader: 'void main(){}', fragmentShader: 'void main(){}' });
    sp.needsSwap = false; sp.render = (r, w, rd) => { r.setRenderTarget(rt); r.clear(); r.render(self.s, cam); r.setRenderTarget(rd); r.render(fs, cam); };
    this.comp = new THREE.EffectComposer(this.r); this.comp.addPass(sp); this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.6, 0.82); this.comp.addPass(this.bloom); this.comp.addPass(new THREE.OutputPass());
  },
  resize(w, h) {
    if (w < 2 || h < 2) return; const tall = w < h * 1.05, pr = LOW ? 0.75 : this.q * Math.min(window.devicePixelRatio || 1, Math.max(0.6, 1500 / Math.max(w, h))); this.w = w; this.h = h; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.comp.setPixelRatio(pr); this.comp.setSize(w, h); const W = Math.round(w * pr), H = Math.round(h * pr); this.rt.setSize(W, H); this.dof.uniforms.px.value.set(1 / W, 1 / H); this.dof.uniforms.amt.value = H / 900;
    this.slot = tall ? 'low' : h < 560 ? 'top' : ''; this.wide = tall ? 0.6 : 1; const half = tall ? 4.9 : 9.7; this.cam.aspect = w / h; this.dist = Math.max(tall ? 17 : 21, half / Math.tan(this.cam.fov * Math.PI / 360) / this.cam.aspect); this.dist = Math.min(this.dist, 27); if (tall) this.cam.clearViewOffset(); else this.cam.setViewOffset(w, h, 0, h * 0.13, w, h); this.cam.updateProjectionMatrix(); for (const a of this.actors) a.home();
  },
  fxInit() {
    const n = 700, g = new THREE.BufferGeometry(); this.pp = new Float32Array(n * 3); this.pc = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.pc, 3).setUsage(THREE.DynamicDrawUsage)); this.pg = g;
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.frustumCulled = false; this.s.add(m); this.pmax = n;
  },
  burst(x, y, z, n, pal, o = {}) { for (let i = 0; i < n && this.parts.length < this.pmax; i++) { const a = Math.random() * 6.283, v = (o.v || 5) * (0.25 + Math.random()); this.parts.push({ x: x + (Math.random() - 0.5) * (o.r || 0.3), y: y + (Math.random() - 0.5) * (o.r || 0.3), z: z + (Math.random() - 0.5) * 0.4, vx: Math.cos(a) * v + (o.dx || 0), vy: Math.sin(a) * v * (o.flat || 1) + (o.dy || 0), vz: (Math.random() - 0.5) * 2, t: 0, d: (o.d || 0.55) * (0.5 + Math.random()), g: o.g === undefined ? 9 : o.g, c: pal[i % pal.length] }); } },
  flash(x, y, z, col, p = 60, d = 0.35) { const s = this.lights.reduce((a, b) => (a.t / a.d > b.t / b.d ? a : b)); s.l.position.set(x, y + 1.2, z + 1.4); s.l.color.set(col); s.t = 0; s.d = d; s.p = p * 0.55; },
  /* 잠깐 나타나는 그림: frames(k)가 0~1에 따라 그린다 */
  sprite(cv, x, y, z, w, h, d, o = {}) { const t = tex(cv); const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: !o.top, fog: false, blending: o.solid ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide }); m.color.setScalar(o.hot || 2.2); const e = this.add(new THREE.PlaneGeometry(w, h), m, x, y, z, { cast: false, recv: false, rz: o.rz }); if (o.flip) e.scale.x = -1; this.sprites.push({ e, m, t: -(o.wait || 0), d, f: o.f, tx: t }); return e; },
  project(x, y, z) { const v = new V3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; },
  update(dt0) {
    this.real = dt0; const dt = this.stop > 0 ? dt0 * 0.05 : this.slow > 0 ? dt0 * 0.25 : dt0; this.stop -= dt0; this.slow -= dt0; /* stop: 칼이 닿는 순간의 멈춤 */ this.time += dt; const T = this.time; this.shake = Math.max(0, this.shake - dt0 * 1.6);
    for (const a of this.actors) a.update(dt);
    this.flick.forEach(([l, i], k) => { l.intensity = i * (0.86 + Math.sin(T * 11 + k * 2) * 0.07 + Math.sin(T * 23 + k * 5) * 0.07) * (1 - this.red * 0.4); }); for (const f of this.zone.tick) f(T);
    for (const s of this.lights) { s.t += dt; s.l.intensity = s.t < s.d ? s.p * (1 - s.t / s.d) : 0; }
    const D = this.dust.geometry.attributes.position.array; for (let i = 0; i < D.length; i += 3) { D[i] += Math.sin(T * 0.4 + i) * dt * 0.12; D[i + 1] += dt * (0.05 + (i % 7) * 0.012); if (D[i + 1] > 8) D[i + 1] = 0; } this.dust.geometry.attributes.position.needsUpdate = true;
    this.parts = this.parts.filter(p => (p.t += dt) < p.d); this.parts.forEach((p, i) => { p.vy -= p.g * dt; p.vx *= 1 - dt * 1.5; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.3; } const k = 2.4 * (1 - p.t / p.d); this.pp.set([p.x, p.y, p.z], i * 3); this.pc.set([p.c.r * k, p.c.g * k, p.c.b * k], i * 3); }); this.pg.setDrawRange(0, this.parts.length); this.pg.attributes.position.needsUpdate = this.pg.attributes.color.needsUpdate = true;
    this.sprites = this.sprites.filter(s => { s.t += dt; s.e.visible = s.t >= 0; const k = s.t / s.d; if (k >= 1) { this.s.remove(s.e); s.e.geometry.dispose(); s.tx.dispose(); s.m.dispose(); return false; } if (s.t >= 0 && s.f) s.f(s, k); return true; });
    // 카메라: 평소엔 천천히 흔들리고, 싸우는 순간 다가간다
    const z = this.zoom, tx = z ? z.x * 0.55 : 0, ty = z ? 1.9 + (z.y || 0) : 2.15, k = z ? z.k || 0.82 : 1, e = 1 - Math.exp(-dt0 * (z ? 6 : 3.2)); this.look.x += (tx - this.look.x) * e; this.look.y += (ty - this.look.y) * e; const dist = this.dist * k; this.pos.x += (tx * 1.1 + Math.sin(T * 0.25) * 0.5 - this.pos.x) * e; this.pos.y += (2.15 + dist * 0.165 - this.pos.y) * e; this.pos.z += (dist - this.pos.z) * e;
    const q = this.shake * this.shake * 0.5, calm = this.still || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1; this.cam.position.set(this.pos.x + (Math.random() - 0.5) * q * calm, this.pos.y + (Math.random() - 0.5) * q * calm, this.pos.z); this.cam.lookAt(this.look); const u = this.dof.uniforms; u.focus.value = this.cam.position.distanceTo(this.look); u.white.value = Math.max(0, u.white.value - dt0 * 3); u.red.value += ((this.red ? 0.75 : 0) - u.red.value) * Math.min(1, dt0 * 2);
  },
  draw() { this.comp.render(); },
};
/* 무대 위의 한 사람 */
class Actor {
  constructor(u, x, z) {
    this.u = u; this.p = new Puppet(u.id); this.dir = u.side === 'hero' ? -1 : 1; this.bx = x; this.x = 0; this.z = z; this.y = 0; const [w, h, ox, oy] = this.p.box; this.tx = new THREE.CanvasTexture(this.p.draw(0)); Object.assign(this.tx, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false, colorSpace: THREE.SRGBColorSpace });
    const k = this.k = u.id === 'abbot' ? 0.92 : 1, g = new THREE.PlaneGeometry(w * UNIT * k, h * UNIT * k); g.translate((w / 2 - ox) * UNIT * k, (oy - h / 2) * UNIT * k, 0); this.m = new THREE.MeshStandardMaterial({ map: this.tx, emissiveMap: this.tx, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.42, alphaTest: 0.5, transparent: true, roughness: 1, side: THREE.DoubleSide }); this.e = Stage.add(g, this.m, 0, 0, z, { recv: false }); this.e.scale.x = this.dir; this.tall = { warden: 76, abbot: 160, priest: 98 }[u.id] * UNIT * k || 72 * UNIT; this.fade = 1; this.home(); this.x = this.hx; this.acc = 0; this.sx = 0; this.last = this.x; Stage.actors.push(this);
  }
  home() { this.hx = this.bx * Stage.wide; if (!this.goal) this.goal = this.x = this.hx; if (!this.out) this.goal = this.hx; }
  set(s, o) { this.p.set(s, o); }
  rest() { this.set(this.u.dead ? 'down' : this.u.weak ? 'broken' : this.u.guard ? 'guard' : this.ready ? 'ready' : 'idle', { type: '' }); }
  update(dt) {
    const d = this.goal - this.x, x0 = this.x, rush = this.p.s === 'run' && this.p.lunge; if (Math.abs(d) > 0.03) this.x += Math.sign(d) * Math.min(Math.abs(d), dt * (rush ? (this.p.t < Blade.crouch ? 0 : 62) : this.spd || 13)); if (rush && Math.abs(this.x - x0) > 0.25) this.ghost(); this.sx *= Math.exp(-dt * 12); this.acc += dt;
    if (Stage.stop > 0 && this.p.flash > 0 && (this.p.flash -= Stage.real) <= 0) this.acc = 0.034; // 멈춘 동안에도 하얗게 번쩍인 것은 걷힌다
    if (this.acc > 1 / 30) { this.p.draw(Math.min(this.acc, 0.1), (this.x - this.hx) * this.dir / UNIT); this.acc = 0; this.tx.needsUpdate = true; } if (this.gone) { this.fade = Math.max(0, this.fade - dt * 1.3); this.m.opacity = this.fade; this.m.alphaTest = 0.5 * this.fade; if (!this.fade) this.e.visible = false; }
    this.m.emissiveIntensity = this.aim ? 0.75 + Math.sin(Stage.time * 9) * 0.3 : 0.42; this.e.position.set(this.x + this.sx * Math.sin(Stage.time * 70), this.y, this.z);
  }
  /* 돌진이 남기는 잔상 */
  ghost() {
    const S = this.p.S, c = mkCanvas(S.w, S.h), g = c.getContext('2d'); g.drawImage(S.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(120,150,255,.62)'; g.fillRect(0, 0, S.w, S.h);
    const t = tex(c), m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }), e = Stage.add(this.e.geometry.clone(), m, this.x, this.y, this.z - 0.05, { cast: false, recv: false }); e.scale.x = this.dir; Stage.sprites.push({ e, tx: t, m, t: 0, d: 0.24, f: (s, k) => { m.opacity = 0.5 * (1 - k); } });
  }
  dust(n) { Stage.burst(this.x, 0.15, this.z + 0.2, n, COL.dust, { v: 3, dy: 1.5, g: 4, d: 0.45, flat: 0.3, dx: 3 }); }
  mid() { return [this.x, this.tall * 0.5, this.z + 0.3]; }
  remove() { Stage.s.remove(this.e); this.e.geometry.dispose(); this.m.dispose(); this.tx.dispose(); Stage.actors = Stage.actors.filter(a => a !== this); }
}
