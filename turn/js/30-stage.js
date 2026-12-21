/* 입체 무대: 픽셀 텍스처를 입힌 예배당, 납작한 픽셀 인물, 달빛과 촛불, 앞뒤 흐림과 빛번짐 */
'use strict';
const V3 = THREE.Vector3, UNIT = 1 / 30; // 인물 도트 한 칸의 크기
const M = { stole: mat('#5a3f16', '#b98a34', '#ffe08c'), ivory: mat('#8d7f78', '#d8cdb8', '#fffaf0') }, FL = [hex('#ff6a1f'), hex('#ffb52e'), hex('#fff2b0')], OUT = hex('#0b0914'), RIM = hex('#9fb6ff'); // 촛대와 촛불
const Q = new URLSearchParams(location.search), LOW = Q.has('low');
function tex(R, rx = 1, ry = 1) { const t = new THREE.CanvasTexture(R instanceof Raster ? R.put() : R); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; }
const C4 = (...a) => a.map(v => hex(v));
function stoneTex(w, h, bw, bh, pal, seed, crack = 0.25) { // 줄눈 · 얼룩 · 금이 있는 돌
  const R = new Raster(w, h), r = mkRng(seed), rows = Math.round(h / bh);
  for (let j = 0; j < rows; j++) { const off = (j % 2) * Math.floor(bw / 2); for (let i = 0; i < w / bw; i++) {
    const x0 = (i * bw + off) % w, k = r(), base = k < 0.18 ? 1 : k < 0.8 ? 2 : 3;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const X = (x0 + x) % w, Y = j * bh + y, n = Math.sin(X * 0.21 + seed) * Math.cos(Y * 0.17 + i) * 0.5 + r() * 0.55; let c = pal[base]; if (x === 0 || y === bh - 1) c = pal[0]; else if (y === 0 || x === bw - 1) c = pal[Math.min(4, base + 1)]; else if (n > 0.62) c = pal[base + 1]; else if (n < -0.28 + dith(X, Y) * 0.2) c = pal[base - 1]; R.px(X, Y, c); }
    if (r() < crack) { let x = x0 + r() * bw, y = j * bh + 2; for (let n = 0; n < bh * 0.8; n++) { R.px(x % w, y++, pal[0]); x += Math.floor(r() * 3) - 1; } }
  } } return R;
}
const Stage = {
  time: 0, slow: 0, q: 1, shake: 0, zoom: null, actors: [], lights: [], flick: [], parts: [], sprites: [], red: 0, wide: 1,
  init(cv) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color('#0a0d20'); s.fog = new THREE.FogExp2('#141a3a', 0.022); this.cam = new THREE.PerspectiveCamera(26, 1, 1, 80); this.look = new V3(0, 1.9, 0); this.pos = new V3(0, 5, 20);
    this.build(); this.post(); this.fxInit();
  },
  add(geo, mat, x, y, z, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; (o.to || this.s).add(m); return m; },
  build() {
    const P = THREE.PlaneGeometry, B = THREE.BoxGeometry, S = o => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o }), floorP = C4('#141226', '#2a2847', '#3d3b62', '#55547f', '#787aa8'), wallP = C4('#0f0f22', '#1f2140', '#2d3056', '#3d416e', '#5a6095');
    const floor = stoneTex(192, 192, 32, 24, floorP, 7); for (let i = 0; i < 260; i++) { const a = mkRng(i), x = a() * 192, y = a() * 192; if (Math.sin(x * 0.05) + Math.cos(y * 0.06) > 0.7) floor.px(x, y, hex(a() < 0.5 ? '#2f5b57' : '#3f7a68')); }
    this.add(new P(44, 26), S({ map: tex(floor, 3.6, 2.2), roughness: 0.72 }), 0, 0, 1, { rx: -Math.PI / 2, cast: false });
    // 붉은 융단
    const rug = new Raster(48, 96), rr = mkRng(3); for (let y = 0; y < 96; y++) for (let x = 0; x < 48; x++) { const e = Math.min(x, 47 - x); rug.px(x, y, hex(e < 2 ? '#8a6a2c' : e < 4 ? '#3b0d1e' : (Math.abs(((x + y) % 16) - 8) + Math.abs(((x - y + 96) % 16) - 8)) < 5 ? '#a3324a' : rr() < 0.12 ? '#5a1428' : '#771b34')); } for (let i = 0; i < 26; i++) rug.erase(rr() * 48, rr() * 96, 1 + rr() * 5, 1 + rr() * 3);
    this.add(new P(4.4, 13), S({ map: tex(rug, 1, 1.4), alphaTest: 0.5, roughness: 1 }), 0, 0.02, 1.4, { rx: -Math.PI / 2, cast: false });
    const wall = tex(stoneTex(128, 128, 26, 16, wallP, 21, 0.12), 5, 2.1), wm = S({ map: wall }), brick = (w, h, d, x, y, z, o = {}) => { const t = tex(stoneTex(64, 64, 32, 16, o.pal || wallP, 5 + x * 3 | 0, 0.2), Math.max(0.5, w / 4.3), Math.max(0.25, h / 4.3)); return this.add(new B(w, h, d), S({ map: t }), x, y, z, o); };
    this.add(new P(34, 14), wm, 0, 7, -7.6, { cast: false }); for (const d of [-1, 1]) this.add(new P(18, 14), wm, d * 15.5, 7, 0, { ry: -d * Math.PI / 2, cast: false });
    // 단: 계단 셋과 제단
    for (let i = 0; i < 3; i++) brick(13 - i * 1.3, 0.34, 4.4 - i * 0.9, 0, 0.17 + i * 0.34, -5.4 - i * 0.45, { pal: floorP }); brick(3.4, 1.25, 1.1, 0, 1.64, -6.4, { pal: floorP });
    // 기둥
    for (const x of [-10.8, -6.3, 6.3, 10.8]) { brick(1.2, 14, 1.2, x, 7, -6.9); brick(1.7, 0.9, 1.7, x, 0.45, -6.7, { pal: floorP }); brick(1.6, 0.4, 1.6, x, 8.4, -6.7, { pal: floorP }); }
    for (const x of [-10.5, 10.5]) { brick(1.6, 14, 1.6, x, 7, -1.5); brick(2.1, 1, 2.1, x, 0.5, -1.5, { pal: floorP }); }
    for (const x of [-9.6, 9.9]) brick(1.7, 14, 1.4, x, 7, 8.2, { cast: false }); // 앞쪽 흐린 기둥
    // 무너진 돌
    const q = mkRng(44); for (let i = 0; i < 26; i++) { const x = (q() < 0.5 ? -1 : 1) * (6.4 + q() * 3.6), z = -4.5 + q() * 9.5, k = 0.18 + q() * 0.5; brick(k * 1.5, k, k, x, k * 0.4, z, { ry: q() * 3, rz: q() * 0.5, pal: floorP }); }
    // 색유리 창: 스스로 빛나 번진다
    const GL = ['#2a58b8', '#4aa6d8', '#d89a3a', '#b82a50', '#5a4aa8'].map(v => hex(v)), win = (w, h) => { const R = new Raster(w, h), hw = w / 2 - 1; for (let y = 0; y < h; y++) { const up = h - y, top = h - hw * 1.8, k = up > top ? hw * Math.sqrt(Math.max(0, 1 - Math.pow((up - top) / (hw * 1.8), 1.8))) : hw; for (let x = Math.ceil(w / 2 - k); x < w / 2 + k; x++) { const e = k - Math.abs(x + 0.5 - w / 2), gx = Math.abs(x + 0.5 - w / 2), a = Math.floor((gx + y) / 9), b = Math.floor((y - gx + 200) / 9); R.px(x, y, e < 3 ? hex('#4a5288') : e < 4 || (gx + y) % 9 < 1 || (y - gx + 200) % 9 < 1 || Math.abs(x + 0.5 - w / 2) < 1 ? hex('#0b0c1c') : GL[Math.abs(Math.floor(Math.sin(a * 7.3 + b * 3.1) * 43)) % 5]); } } return R; };
    this.glass = []; const glow = (R, w, h, x, y) => { const m = new THREE.MeshBasicMaterial({ map: tex(R), alphaTest: 0.5, fog: false }); m.color.setScalar(0.82); this.glass.push(m); this.add(new P(w, h), m, x, y, -7.5, { cast: false, recv: false }); };
    for (const x of [-8.55, -4.3, 4.3, 8.55]) glow(win(38, 96), 2.6, 6.6, x, 4.9);
    const rose = new Raster(92, 92); for (let y = 0; y < 92; y++) for (let x = 0; x < 92; x++) { const dx = x - 45.5, dy = y - 45.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (d > 45) continue; const spoke = Math.abs(Math.sin(a * 6)) * d, petal = 30 + 9 * Math.abs(Math.cos(a * 6)); rose.px(x, y, d > 41 ? hex('#5a639c') : d > 39 || spoke < 1.6 || Math.abs(d - petal) < 1.2 || Math.abs(d - 13) < 1.2 ? hex('#0b0c1c') : d < 13 ? GL[2] : d > petal ? GL[4] : GL[Math.floor((a + 3.2) * 1.91) % 2 ? 0 : 3]); }
    glow(rose, 5.4, 5.4, 0, 6.5);
    // 깃발
    this.flags = []; const fl = new Raster(30, 80); for (let y = 0; y < 80; y++) for (let x = 0; x < 30; x++) { if (y > 66 + Math.abs(x - 15) * 0.8 || (y > 58 && Math.sin(x * 1.7) > 0.9)) continue; const e = Math.min(x, 29 - x), k = Math.abs(x - 14.5) + Math.abs(y - 30) * 0.6; fl.px(x, y, hex(e < 2 ? '#a8803a' : k < 9 && k > 6.4 ? '#d8b05a' : Math.abs(x - 14.5) < 1 && y > 18 && y < 48 ? '#d8b05a' : Math.sin(x * 0.7) > 0.5 ? '#7c1a36' : '#5c1129')); }
    for (const x of [-6.3, 6.3]) { const g = new P(1.7, 4.6, 6, 10); g.translate(0, -2.3, 0); const m = this.add(g, S({ map: tex(fl), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 }), x, 8.2, -6.15); this.flags.push([g, g.attributes.position.array.slice()]); m.receiveShadow = true; }
    // 촛대와 촛불
    const cd = new Raster(40, 64); cd.limb(20, 62, 1.2, 20, 18, 1.2, M.stole); cd.limb(12, 62, 1.3, 28, 62, 1.3, M.stole); cd.limb(7, 24, 1, 33, 24, 1, M.stole); for (const x of [7, 14, 20, 26, 33]) { cd.limb(x, 24, 0.8, x, 18, 0.8, M.stole); cd.rect(x - 1, 11, 3, 8, M.ivory[1]); cd.rect(x + 1, 11, 1, 8, M.ivory[2]); } cd.finish(OUT, RIM, 0.3); const ct = tex(cd);
    this.flames = []; const stand = (x, z, k = 1) => { const h = 4.2 * k, w = h * 40 / 64; this.add(new P(w, h), S({ map: ct, alphaTest: 0.5 }), x, h / 2, z); for (const px of [7, 14, 20, 26, 33]) this.flames.push([x + (px + 0.5 - 20) * w / 40, h * (64 - 8.5) / 64, z + 0.03]); };
    stand(-3, -4.1); stand(3, -4.1); stand(-9.7, -2.6, 0.85); stand(9.9, -3, 0.85);
    const ft = new Raster(7, 12); ft.ell(3.5, 7.5, 3, 4, FL[0]); ft.ell(3.5, 8, 2.2, 3, FL[1]); ft.poly([1, 7, 3.5, 0, 6, 7], FL[0]); ft.poly([2, 7, 3.5, 3, 5, 7], FL[1]); ft.ell(3.5, 9, 1.3, 1.8, FL[2]); const fm = new THREE.MeshBasicMaterial({ map: tex(ft), alphaTest: 0.5, fog: false }); fm.color.setScalar(2.6); this.fl = this.flames.map(p => this.add(new P(0.24, 0.42), fm, ...p, { cast: false, recv: false }));
    // 빛
    this.hemi = new THREE.HemisphereLight('#7f92e0', '#2a2440', 1.5); this.s.add(this.hemi);
    const moon = this.moon = new THREE.DirectionalLight('#a9c4ff', 3.6); moon.position.set(-7, 12, -8); moon.target.position.set(1.5, 0, 2); moon.castShadow = true; moon.shadow.mapSize.set(LOW ? 512 : 1536, LOW ? 512 : 1536); Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 34 }); moon.shadow.bias = -0.002; moon.shadow.normalBias = 0.03; this.s.add(moon, moon.target);
    const key = this.key = new THREE.DirectionalLight('#ffd9b0', 1.5); key.position.set(4, 7, 12); this.s.add(key);
    for (const [x, y, z, i] of [[-3, 4.1, -3.2, 26], [3, 4.1, -3.2, 26], [-8, 3.4, -1.6, 20], [8.2, 3.4, -2, 20]]) { const l = new THREE.PointLight('#ff9a48', i, 11, 1.8); l.position.set(x, y, z); this.s.add(l); this.flick.push([l, i]); }
    for (let i = 0; i < 2; i++) { const l = new THREE.PointLight('#ffffff', 0, 12, 1.5); this.s.add(l); this.lights.push({ l, t: 1, d: 1, p: 0 }); }
    // 창에서 내려오는 빛줄기
    const sc = mkCanvas(32, 64), g = sc.getContext('2d'); for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { const a = Math.sin(x / 31 * Math.PI) * (1 - y / 64) * 0.5; g.fillStyle = `rgba(150,180,255,${a.toFixed(3)})`; g.fillRect(x, y, 1, 1); } const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
    this.shafts = [-8.2, -4, 0.4, 4.7].map((x, i) => { const m = new THREE.MeshBasicMaterial({ map: st, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.32 }); const e = this.add(new P(i === 2 ? 4.4 : 2.3, 11), m, x + 1.6, 3.4, -4.6 + (i % 2), { cast: false, recv: false, rz: 0.4 }); return [m, i]; });
    // 떠도는 먼지
    const n = 170, pos = new Float32Array(n * 3), rd = mkRng(9); for (let i = 0; i < n; i++) pos.set([(rd() - 0.5) * 22, rd() * 8, -6 + rd() * 13], i * 3); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: '#bcd0ff', size: 0.05, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); this.s.add(this.dust);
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
    const dt = this.slow > 0 ? dt0 * 0.25 : dt0; this.slow -= dt0; this.time += dt; const T = this.time; this.shake = Math.max(0, this.shake - dt0 * 1.6);
    for (const a of this.actors) a.update(dt);
    this.flick.forEach(([l, i], k) => { l.intensity = i * (0.86 + Math.sin(T * 11 + k * 2) * 0.07 + Math.sin(T * 23 + k * 5) * 0.07) * (1 - this.red * 0.4); }); this.fl.forEach((f, i) => { f.scale.y = 1 + Math.sin(T * 13 + i * 1.9) * 0.16; f.scale.x = Math.sin(T * 9 + i) > 0 ? 1 : -1; });
    for (const s of this.lights) { s.t += dt; s.l.intensity = s.t < s.d ? s.p * (1 - s.t / s.d) : 0; } this.shafts.forEach(([m, i]) => { m.opacity = 0.3 + Math.sin(T * 0.6 + i) * 0.07; });
    for (const [g, o] of this.flags) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 2] = Math.sin(T * 1.6 + o[i + 1] * 1.3 + o[i]) * 0.09 * -o[i + 1] * 0.5; g.attributes.position.needsUpdate = true; }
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
    const d = this.goal - this.x; if (Math.abs(d) > 0.03) this.x += Math.sign(d) * Math.min(Math.abs(d), dt * (this.spd || 13)); this.sx *= Math.exp(-dt * 12); this.acc += dt;
    if (this.acc > 1 / 30) { this.p.draw(Math.min(this.acc, 0.1), (this.x - this.hx) * this.dir / UNIT); this.acc = 0; this.tx.needsUpdate = true; } if (this.gone) { this.fade = Math.max(0, this.fade - dt * 1.3); this.m.opacity = this.fade; this.m.alphaTest = 0.5 * this.fade; if (!this.fade) this.e.visible = false; }
    this.m.emissiveIntensity = this.aim ? 0.75 + Math.sin(Stage.time * 9) * 0.3 : 0.42; this.e.position.set(this.x + this.sx * Math.sin(Stage.time * 70), this.y, this.z);
  }
  mid() { return [this.x, this.tall * 0.5, this.z + 0.3]; }
  remove() { Stage.s.remove(this.e); this.e.geometry.dispose(); this.m.dispose(); this.tx.dispose(); Stage.actors = Stage.actors.filter(a => a !== this); }
}
