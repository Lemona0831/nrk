/* 등장인물 그림. 마검사와 적은 액션판의 뼈대(12-rig.js, 액션판에서 옮겨 옴)를 쓰고, 파수꾼과 원소술사는 여기서 그린다. 모두 오른쪽을 보고 그린다 */
'use strict';
Object.assign(M, {
  plate: mat('#3b425e', '#7482a8', '#dbe6ff'), cape: mat('#1b3340', '#2f6170', '#5fa3a6'), tab: mat('#7d6a4a', '#cdb98c', '#fff3cf'),
  silk: mat('#2b1f52', '#574199', '#9b84e0'), silk2: mat('#123a4e', '#2489a0', '#7fe3e0'), red: mat('#6a2418', '#b8502c', '#f2935a'),
});
const swing = (st, a0, a1, a2) => st.s === 'atk' ? (st.t < 0.2 ? lerp(a0, a1, Math.min(1, st.t / 0.16)) : st.t < 0.3 ? lerp(a1, a2, (st.t - 0.2) / 0.06 > 1 ? 1 : (st.t - 0.2) / 0.06) : st.t < 0.5 ? a2 : lerp(a2, a0, Math.min(1, (st.t - 0.5) / 0.2))) : a0;
function legs(R, ox, oy, hy, st, m, b, r = 2.6) {
  const s = Math.sin(st.t * 14), c = Math.cos(st.t * 14), run = st.s === 'run', f = run ? [[c * 9, -Math.max(0, s) * 6], [-c * 9, -Math.max(0, -s) * 6]] : st.s === 'atk' && st.t > 0.18 ? [[10, 0], [-8, 0]] : st.s === 'down' ? [[9, 0], [-10, 0]] : [[5, 0], [-5, 0]];
  f.forEach(([x, y], i) => { const mm = i ? [m[0], m[0], m[1]] : m, bb = i ? [b[0], b[0], b[1]] : b, j = ik(ox + (i ? -1.6 : 1.6), hy, ox + x, oy + y - 2.5, 7.6, 7.6, -1); R.limb(ox + (i ? -1.6 : 1.6), hy, r, j[0], j[1], r * 0.8, mm); R.limb(j[0], j[1], r * 0.9, j[2], j[3], r * 0.75, bb); R.limb(j[2] - 0.6, j[3] + 1, 1.7, j[2] + 3, j[3] + 1.2, 1.3, bb); });
}
DRAW.warden = (R, st) => {
  const ox = 56, oy = 70, br = Math.sin(st.t * 2.2), dn = st.s === 'down', hit = st.s === 'hurt', gd = st.s === 'guard' || st.s === 'cast', go = st.s === 'atk' && st.t > 0.2 && st.t < 0.55;
  const ln = dn ? 9 : hit ? -6 : go ? 7 : st.s === 'run' ? 6 : gd ? 1 : 2, dy = dn ? 11 : gd ? 3 : br * 0.7, hy = oy - 15 + dy * 0.6, nx = ox + ln, ny = oy - 29 + dy, sw = st.s === 'run' ? Math.sin(st.t * 14) * 3 : br;
  R.cloth(nx - 4, ny + 1, 4, ox - 11 - sw - (st.s === 'run' ? 6 : 0), oy - 3, 8, M.cape, { ph: st.t * 3, torn: 1, folds: 6, curve: 1.1 });
  legs(R, ox, oy, hy, st, M.plate, M.plate, 3);
  // 철퇴를 든 뒤쪽 팔
  const a = rad(dn ? 70 : swing(st, 118, -120, 40)), hx = nx + 1 + Math.cos(a) * 9, hz = ny + 5 + Math.sin(a) * 9, c = Math.cos(a - 0.3), s = Math.sin(a - 0.3);
  const mace = () => { R.limb(hx - c * 3, hz - s * 3, 1.1, hx + c * 13, hz + s * 13, 1.1, M.wood); R.ell(hx + c * 16, hz + s * 16, 4.6, 4.6, M.steel); for (let i = 0; i < 6; i++) { const q = i * 1.047 + a; R.limb(hx + c * 16, hz + s * 16, 1, hx + c * 16 + Math.cos(q) * 6.4, hz + s * 16 + Math.sin(q) * 6.4, 0.6, M.plate); } R.limb(nx + 1, ny + 5, 2.8, hx, hz, 2.3, M.plate); R.ell(hx, hz, 2.2, 2.2, M.boot); };
  if (st.s !== 'atk') mace();
  R.limb(ox + 0.5, hy - 1, 5, nx, ny + 6, 6, M.plate); R.cloth(nx + 1, ny + 5, 3, ox + 2, hy + 7, 4, M.tab, { folds: 3, ph: st.t }); R.limb(ox - 4.5, hy - 1.5, 1.1, ox + 5.5, hy - 1.5, 1.1, M.gold);
  R.ell(nx - 6, ny + 4, 4, 3.6, M.plate); R.ell(nx + 6, ny + 4, 4, 3.6, M.plate);
  // 투구: 눈틈 하나와 깃
  R.limb(nx - 2, ny - 8, 1.8, nx - 9 - sw * 0.6, ny - 6 + br, 0.9, M.cape); R.ell(nx + 1, ny - 3.5, 5, 6, M.plate); R.rect(nx + 1, ny - 5, 6, 2, OUT); if (!dn) { R.px(nx + 3, ny - 4, CY); R.px(nx + 5, ny - 4, CY); } R.rect(nx + 3, ny - 9, 1, 12, M.plate[2]); R.rect(nx - 3, ny - 10, 6, 1, M.gold[1]);
  if (st.s === 'atk') mace();
  // 큰 방패
  const gx = ox + (gd ? 14 : go ? 4 : 12) + ln * 0.3, gy = oy - (gd ? 19 : 16) + (dn ? 8 : dy * 0.5), H = 15;
  R.poly([gx - 6, gy - H, gx + 5, gy - H, gx + 8, gy - H + 4, gx + 8, gy + 8, gx + 2, gy + H, gx - 6, gy + 8], (x, y) => (x >= gx + 6 || y <= gy - H + 1 ? M.plate[2] : x < gx - 4 ? M.plate[0] : (x + y * 2) % 13 === 0 ? M.plate[0] : M.plate[1]));
  R.rect(gx, gy - H + 3, 2, H * 2 - 8, M.gold[1]); R.rect(gx - 4, gy - 5, 10, 2, M.gold[1]); R.rect(gx, gy - 5, 2, 2, gd ? CY : M.gold[2]); if (gd) R.ring(gx + 1, gy - 4, 6, 1.2, CY);
  R.finish(st.out || OUT, RIM, 0.35);
};
DRAW.elem = (R, st) => {
  const ox = 56, oy = 70, br = Math.sin(st.t * 2.4), dn = st.s === 'down', hit = st.s === 'hurt', up = st.s === 'cast' || (st.s === 'atk' && st.t > 0.1), run = st.s === 'run', sw = run ? Math.sin(st.t * 14) * 3 : br;
  const ln = dn ? 8 : hit ? -6 : up ? 3 : run ? 6 : 1, dy = dn ? 12 : br * 0.8, nx = ox + ln, ny = oy - 27 + dy;
  for (let i = 0; i < 3; i++) R.limb(nx - 2, ny - 6 + i, 2.6, nx - 8 - i - sw, ny + 8 + i * 4 + br, 1.4, i === 1 ? M.red : [M.red[0], M.red[0], M.red[1]]); // 긴 머리
  legs(R, ox, oy, oy - 14 + dy * 0.5, st, M.boot, M.boot, 1.9);
  R.cloth(nx, ny + 6, 3.4, ox - 1 - sw * 0.6, oy - 4, run ? 8 : 7.5, M.silk, { ph: st.t * 3, folds: 7, flare: 0.75 }); R.cloth(nx + 2, ny + 7, 1.4, ox + 3, oy - 8, 2.6, M.silk2, { folds: 2 });
  R.limb(nx, ny + 2, 2.9, ox + ln * 0.5, oy - 15 + dy * 0.5, 2.5, M.silk); R.limb(nx - 3, oy - 16 + dy * 0.6, 0.9, nx + 2.6, oy - 16 + dy * 0.6, 0.9, M.gold);
  R.limb(nx - 4, ny + 2, 1.6, nx + 4, ny + 1.6, 1.6, M.silk2);
  const hx = nx + (up ? 11 : 8), hz = ny + (dn ? 9 : up ? -3 : 7), tl = dn ? 6 : 17; // 지팡이
  R.limb(hx, hz + (up ? 13 : 14), 0.9, hx + (dn ? 8 : 0), hz - tl, 0.9, M.wood); const tx = hx + (dn ? 8 : 0), ty = hz - tl - 4; R.ring(tx + 0.5, ty, 5, 1.4, M.gold); const orb = st.type === 'fire' ? FL[1] : st.type === 'bolt' ? hex('#ffe27a') : st.type === 'heal' ? hex('#9dffb0') : CY; R.ell(tx + 0.5, ty, up ? 3.2 : 2.2, up ? 3.2 : 2.2, [orb, orb, WHITE]);
  R.limb(nx + 1, ny + 3, 1.8, hx, hz, 1.9, M.silk); R.ell(hx, hz, 1.5, 1.5, M.skin);
  // 얼굴과 앞머리
  const qx = nx + 1, qy = ny - 4 + (dn ? 2 : 0); R.ell(qx + 0.6, qy + 0.6, 3.8, 4.1, M.skin); R.poly([qx - 5, qy + 3, qx - 5, qy - 2, qx - 2, qy - 6, qx + 3, qy - 5.4, qx + 5.6, qy - 2, qx + 4.6, qy - 0.4, qx + 1, qy - 2, qx - 1, qy + 2, qx - 2, qy + 5], (x, y) => (y < qy - 3 ? M.red[2] : x < qx - 3 ? M.red[0] : M.red[1]));
  if (!dn) { R.rect(qx + 3, qy, 1, 2, hex('#2a1f4a')); R.px(qx + 1, qy, hex('#2a1f4a')); } R.limb(qx - 4, qy - 3.4, 0.8, qx + 4, qy - 3.8, 0.8, M.gold); R.px(qx + 1, qy - 4, CY);
  R.finish(st.out || OUT, RIM, 0.35);
};
/* 마검사의 목도리와 옷자락 */
class Chain {
  constructor(n, len, g, drag, wind) { Object.assign(this, { n, len, g, drag, wind, p: null }); }
  step(ax, ay, t, dt) {
    if (!this.p) this.p = Array.from({ length: this.n }, (_, i) => ({ x: ax - i * this.len, y: ay + i, px: ax - i * this.len, py: ay + i })); const P = this.p; P[0].x = ax; P[0].y = ay;
    for (let i = 1; i < P.length; i++) { const q = P[i], vx = (q.x - q.px) * this.drag, vy = (q.y - q.py) * this.drag; q.px = q.x; q.py = q.y; q.x += vx + (-this.wind + Math.sin(t * 5 + i) * 16) * dt * dt * 9; q.y += vy + (this.g + Math.sin(t * 6 + i * 1.3) * 40) * dt * dt; }
    for (let k = 0; k < 3; k++) for (let i = 1; i < P.length; i++) { const a = P[i - 1], q = P[i], dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy) || 1; q.x = a.x + dx / d * this.len; q.y = Math.min(-1, a.y + dy / d * this.len); }
  }
  at(x) { return this.p.map(q => [q.x - x, q.y]); }
}
const BLADE = { idle: 'idle', run: 'run', cast: 'cast', hurt: 'hurt', down: 'dead', guard: 'idle' };
const FOE_S = { idle: 'walk', run: 'walk', ready: 'wind', hurt: 'hurt', broken: 'broken' };
/* 한 사람: 자세 · 시간 → 픽셀 그림 */
class Puppet {
  constructor(id) { this.id = id; this.foe = !!RIGBOX[id]; const b = RIGBOX[id] || [112, 88, 56, 70]; this.box = b; this.R = new Raster(b[0], b[1]); this.s = 'idle'; this.t = Math.random() * 2; this.w = Math.random() * 3; this.flash = 0; this.o = { anchor: { neck: [0, -25], waist: [0, -15], hair: [-3, -30] } }; if (id === 'blade') this.tails = { scarf: new Chain(8, 3.6, 130, 0.93, 80), scarf2: new Chain(7, 3.4, 170, 0.92, 60), coat: new Chain(4, 3.8, 420, 0.86, 42), hair: new Chain(4, 2.4, 300, 0.86, 48) }; }
  set(s, o) { this.s = s; this.t = 0; Object.assign(this, o); }
  /* px: 앞으로 나아간 거리(픽셀). 천이 그만큼 뒤로 끌린다 */
  draw(dt, px = 0) {
    this.t += dt; this.w += dt * (this.s === 'run' ? 1.6 : this.s === 'idle' ? 0.35 : 0.7); this.flash -= dt; const R = this.R, t = Math.floor(this.t * 24) / 24;
    if (this.id === 'blade') {
      const p = POSES[this.s === 'atk' ? this.n || 'atk0' : BLADE[this.s] || 'idle'](this.s === 'atk' ? Math.max(0, t - 0.12) : t); if (this.s === 'guard') Object.assign(p, { h1: [6, -4], h2: [4, 2], sw: -70, hy: 4 }); drawHero(R, p, null, this.o); const a = this.o.anchor, T = this.tails, tt = {};
      for (const [k, v] of [['scarf', 'neck'], ['scarf2', 'neck'], ['coat', 'waist'], ['hair', 'hair']]) { T[k].step(px + a[v][0], a[v][1], this.w * 2, Math.min(dt, 1 / 30)); tt[k] = T[k].at(px); }
      this.o.edge = this.type === 'fire' && this.s === 'atk' ? M.priest : null; this.o.core = this.type === 'fire' && this.s === 'atk' ? FL[2] : null; drawHero(R, p, tt, this.o);
    } else if (this.foe) {
      let s = FOE_S[this.s] || 'walk', k = 1, m = this.m; if (this.s === 'atk') { s = this.t < 0.3 ? 'wind' : this.t < 0.55 ? 'hit' : 'rest'; k = s === 'wind' ? this.t / 0.3 : s === 'hit' ? (this.t - 0.3) / 0.25 : Math.min(1, (this.t - 0.55) / 0.4); }
      R.clear(); DRAW[this.id](R, { s, t: this.t, k, w: this.w, m, rage: this.rage }); R.finish(this.s === 'ready' && Math.floor(this.t * 5) % 2 === 0 ? WARN : OUT, RIM, 0.35); if (this.s === 'broken' && Math.floor(this.w * 9) % 4 === 0) R.tint(hex('#ffc23d'), 0.25);
    } else { R.clear(); DRAW[this.id](R, { s: this.s, t: this.t, type: this.type }); }
    if (this.flash > 0) R.tint(this.flashC || WHITE, 0.85); return R.put();
  }
}
/* 차례 표시에 쓰는 얼굴 */
const FACE = { blade: [50, 31, 17], warden: [49, 28, 18], elem: [48, 29, 18], zealot: [36, 27, 26], shield: [36, 27, 26], priest: [35, 14, 28], abbot: [62, 22, 38] };
function face(id) { const P = new Puppet(id); P.t = 0; P.w = 0; if (P.tails) for (let i = 0; i < 40; i++) P.draw(1 / 30); const cv = P.draw(0), [x, y, s] = FACE[id], c = mkCanvas(96, 96); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; if (!P.foe) { g.translate(96, 0); g.scale(-1, 1); } g.drawImage(cv, x, y, s, s, 0, 0, 96, 96); return c.toDataURL(); }
/* 속성 표시: 9×9 */
const ICON = {
  sword: ['.......ww', '......wW.', '.....wW..', '....wW...', 'g..wW....', '.gwW.....', '..gg.....', '.b.g.....', 'b........'], blunt: ['..sssss..', '.sSSSSSs.', '.sSSSSSs.', '.sSSSSSs.', '..sssss..', '....b....', '....b....', '....b....', '....b....'],
  fire: ['....f....', '...ff....', '...fF.f..', '.f.fFff..', '.ffFFFf..', 'ffFYYFff.', 'fFFYYYFf.', '.fFYYFf..', '..ffff...'], ice: ['....i....', '.i..I..i.', '..i.I.i..', '...iIi...', 'iIIIWIIIi', '...iIi...', '..i.I.i..', '.i..I..i.', '....i....'], bolt: ['.....yy..', '....yY...', '...yY....', '..yYYYy..', '....Yy...', '...yY....', '..yY.....', '.yY......', '.y.......'],
};
const IPAL = { w: '#c9f7ff', W: '#ffffff', g: '#ffdf8a', b: '#86583a', s: '#7c839c', S: '#d5dcef', f: '#ff5a1f', F: '#ffb52e', Y: '#fff2b0', i: '#4fb7ff', I: '#b8ecff', y: '#ffc23d' };
function icon(k) { const c = mkCanvas(9, 9), g = c.getContext('2d'); ICON[k].forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = k === 'bolt' && ch === 'Y' ? '#fff6c0' : IPAL[ch]; g.fillRect(x, y, 1, 1); } })); return c.toDataURL(); }
