/* 등장인물 도트. 모두 오른쪽을 보고 그리며, 발밑이 (0, 0)이고 위가 음수다. 키는 사람이 75픽셀쯤이다 */
'use strict';
const Z = {
  skin: ramp(['#9a5a5c', '#dc9c88', '#f8d2b4', '#fff2e0'], { soft: 1 }), pale: ramp(['#5a5468', '#968a9a', '#cbbfc2', '#f4ebe2'], { soft: 1 }),
  silver: ramp(['#4d5488', '#8b96c8', '#cdd6f2', '#ffffff']), red: ramp(['#3f0a24', '#8a1534', '#d42c48', '#ff7f78']), ember: ramp(['#4a1420', '#96301f', '#dd6430', '#ffc06a']),
  navy: ramp(['#0f0f26', '#1e2147', '#363d74', '#6673b4']), ink: ramp(['#0a0a18', '#15152c', '#272a4d', '#4a5088']), leather: ramp(['#1d1018', '#44262a', '#7a4a3a', '#b98558']),
  gold: ramp(['#4a2414', '#9a5a22', '#e0a53c', '#fff0a8'], { metal: 1 }), steel: ramp(['#20243c', '#4a5578', '#93a4c4', '#f2f8ff'], { metal: 1 }), dark: ramp(['#14141f', '#2c2f42', '#565d78', '#aab4cc'], { metal: 1 }),
  edge: ramp(['#3f9ec8', '#8fe3f6', '#ffffff']), hot: ramp(['#d8431c', '#ff9d38', '#fff6c8']), teal: ramp(['#0d2430', '#17495a', '#2b8088', '#7ccfc0']), tab: ramp(['#6a5648', '#a99678', '#e2d6b4', '#fffbe6']),
  violet: ramp(['#1c1240', '#3d2a78', '#6f52b8', '#b79cf0']), aqua: ramp(['#0e3350', '#1a6c8c', '#3db8c4', '#b0fff0']), wood: ramp(['#22120f', '#4d2c1e', '#86542f', '#c58d52']),
  rag: ramp(['#1c1016', '#3e252a', '#6b4540', '#a37a60']), hood: ramp(['#120a12', '#291720', '#4a2c34', '#7c5250']), rope: ramp(['#4a382c', '#8a7050', '#c8b080', '#f0e0b0']), flesh: ramp(['#3c2c3c', '#6f5762', '#a58888', '#d8c0b0'], { soft: 1 }),
  vest: ramp(['#3a0a16', '#7e1c20', '#c23c2a', '#f58a50']), bone: ramp(['#5a4a48', '#a08c78', '#dccfae', '#fffbe8']), habit: ramp(['#241c26', '#4c3a40', '#806560', '#b89c88']),
  shroud: ramp(['#07060f', '#12101f', '#241f3c', '#4a4270']), blood: ramp(['#3a0814', '#a0182c', '#ff4a50', '#ffd0b0']),
};
const Hx = hex, DARK = Hx('#0a0814'), LASH = Hx('#241628');
const BASE = { hx: 0, hy: 0, lean: 4, head: 0, n: [-7, 0], f: [7, 0], hn: [-3, 18], hf: [6, 17], w: 60 };
const ps = (o, b = BASE) => ({ ...b, ...o });
function keys(t, k) { let i = 0; while (i < k.length - 1 && k[i + 1][0] <= t) i++; if (i >= k.length - 1) return k[k.length - 1][1]; const u = clamp((t - k[i][0]) / (k[i + 1][0] - k[i][0]), 0, 1); return mixPose(k[i][1], k[i + 1][1], 1 - (1 - u) * (1 - u)); }
/* 뼈대: 골반 · 목 · 머리 · 어깨 · 손 · 발의 자리 */
function bones(p, o = {}) {
  const L = o.leg || 13.5, A = o.arm || 10.5, T = o.torso || 19, sw = o.sw || 5, hx = p.hx, hy = -(L * 2 - 1.5) + p.hy, a = rad(p.lean), nx = hx + Math.sin(a) * T, ny = hy - Math.cos(a) * T, h = rad(p.lean * 0.4 + p.head), J = { hx, hy, nx, ny, a, h, qx: nx + Math.sin(h) * 11 + 1, qy: ny - Math.cos(h) * 11 };
  J.sn = [nx - sw, ny + 4]; J.sf = [nx + sw - 0.5, ny + 3.5]; J.an = ik(...J.sn, J.sn[0] + p.hn[0], J.sn[1] + p.hn[1], A, A, 1); J.af = ik(...J.sf, J.sf[0] + p.hf[0], J.sf[1] + p.hf[1], A, A, 1);
  J.ln = ik(hx - 3, hy, p.n[0], p.n[1] - 4, L, L, -1); J.lf = ik(hx + 3, hy, p.f[0], p.f[1] - 4, L, L, -1); J.at = (u, v) => [J.qx + u * Math.cos(h) - v * Math.sin(h), J.qy + u * Math.sin(h) + v * Math.cos(h)]; return J;
}
const leg = (S, J, near, m, boot, o = {}) => { const j = near ? J.ln : J.lf, x = J.hx + (near ? -3 : 3), b = near ? 0 : -1, r = o.r || 4.6; S.part(); S.limb(x, J.hy, r, j[0], j[1], r * 0.78, m, b); S.limb(j[0], j[1], r * 0.78, j[2], j[3] - 1, r * 0.6, o.shin || boot, b); S.part(); S.limb(j[2] - 1, j[3] + 1.4, 2.7, j[2] + 5, j[3] + 2, 2, boot, b); if (o.cuff) S.limb((j[0] + j[2]) / 2 - 3, (j[1] + j[3]) / 2, 1.4, (j[0] + j[2]) / 2 + 3, (j[1] + j[3]) / 2 - 0.5, 1.4, o.cuff, b); if (o.knee) S.ell(j[0] + 1, j[1], 3.4, 3.8, o.knee, { b }); };
const arm = (S, J, near, m, hand, o = {}) => { const j = near ? J.an : J.af, s = near ? J.sn : J.sf, b = near ? 0 : -1, r = o.r || 3.6; S.part(); S.limb(...s, r, j[0], j[1], r * 0.82, m, b); S.limb(j[0], j[1], r * 0.82, j[2], j[3], r * (o.wide || 0.72), o.fore || m, b); if (o.cuff) { const t = 0.72; S.limb(lerp(j[0], j[2], t), lerp(j[1], j[3], t), r * 0.86, lerp(j[0], j[2], t + 0.08), lerp(j[1], j[3], t + 0.08), r * 0.86, o.cuff, b); } S.part(); S.ell(j[2], j[3], 2.7, 2.6, hand, { b }); };
/* 얼굴: 눈은 두 개, 속눈썹 · 눈동자 · 빛점 */
function eyes(S, J, c, o = {}) { const E = (u, w) => { const [x, y] = J.at(u, 1.2); if (o.shut) { S.dot(x, y + 2, LASH, w, 1); return; } S.dot(x, y - 1, LASH, w, 1); S.dot(x, y, LASH, w, 1); S.dot(x, y + 1, c[0], w, 2); S.dot(x + (w > 1 ? 1 : 0), y + 1, c[1], 1, 2); S.dot(x, y + 1, Hx('#ffffff')); }; E(1.2, 2); E(6.4, 2); const [bx, by] = J.at(1, -2.4); if (o.brow) { S.dot(bx, by, o.brow, 3); const [cx, cy] = J.at(6, -2.4); S.dot(cx, cy + (o.angry ? 0 : 0), o.brow, 2); } }
/* ---------- 마검사 ---------- */
const B0 = { ...BASE, hy: 0.4, lean: 7, n: [-9, 0], f: [7, 0], hn: [-9, 15], hf: [8, 13], w: 152 };
const BP = {
  idle: t => { const b = Math.sin(t * 2.4); return ps({ hy: 0.4 + b * 0.6, lean: 7 + b * 0.8, hn: [-9, 15 + b * 0.6], w: 152 + b * 2 }, B0); },
  run: t => { const q = t * 13, s = Math.sin(q), c = Math.cos(q); return ps({ hy: 3 - Math.abs(c) * 4, lean: 27, head: 4, n: [c * 17 - 3, -Math.max(0, s) * 12], f: [-c * 17 - 3, -Math.max(0, -s) * 12], hn: [-15, 9 + s * 2], hf: [6 - c * 7, 11], w: 172 }, B0); },
  atk0: t => keys(t, [[0, ps({ hx: -4, hy: 3, lean: -10, n: [-13, 0], f: [9, 0], hn: [-10, -14], hf: [13, 4], w: 232 }, B0)], [0.13, ps({ hx: -5, hy: 4, lean: -14, n: [-13, 0], f: [9, 0], hn: [-9, -17], hf: [14, 3], w: 226 }, B0)], [0.18, ps({ hx: 11, hy: 7, lean: 26, head: 4, n: [-15, 0], f: [24, 0], hn: [18, 9], hf: [-8, 12], w: 402 }, B0)], [0.36, ps({ hx: 12, hy: 7.5, lean: 28, head: 4, n: [-15, 0], f: [24, 0], hn: [17, 11], hf: [-9, 12], w: 410 }, B0)], [0.6, B0]]),
  atk1: t => keys(t, [[0, ps({ hx: 4, hy: 8, lean: 28, n: [-12, 0], f: [16, 0], hn: [-4, 19], hf: [10, 10], w: 150 }, B0)], [0.13, ps({ hx: 3, hy: 9, lean: 30, n: [-12, 0], f: [16, 0], hn: [-7, 18], hf: [11, 9], w: 158 }, B0)], [0.18, ps({ hx: 11, hy: 0, lean: 2, head: -8, n: [-9, 0], f: [20, 0], hn: [16, -13], hf: [-10, 13], w: -48 }, B0)], [0.36, ps({ hx: 11, hy: 0, lean: 0, head: -8, n: [-9, 0], f: [20, 0], hn: [13, -16], hf: [-10, 13], w: -62 }, B0)], [0.6, B0]]),
  atk2: t => keys(t, [[0, ps({ hx: -7, hy: 8, lean: 6, n: [-19, 0], f: [10, 0], hn: [-16, 5], hf: [15, 2], w: 186 }, B0)], [0.19, ps({ hx: -9, hy: 9, lean: 8, n: [-19, 0], f: [10, 0], hn: [-17, 4], hf: [16, 1], w: 188 }, B0)], [0.24, ps({ hx: 18, hy: 11, lean: 38, head: 10, n: [-20, 0], f: [35, 0], hn: [20, 3], hf: [-15, -3], w: 364 }, B0)], [0.46, ps({ hx: 19, hy: 11, lean: 39, head: 10, n: [-20, 0], f: [35, 0], hn: [20, 4], hf: [-15, -4], w: 366 }, B0)], [0.72, B0]]),
  cast: t => ps({ hy: 0, lean: -4, head: -8, hn: [-7, -18 + Math.sin(t * 3)], hf: [8, 14], w: 262 }, B0), hurt: () => ps({ hx: -7, hy: 4, lean: -20, head: -12, n: [-12, 0], f: [10, -2], hn: [-15, 8], hf: [14, -2], w: 120 }, B0), guard: () => ps({ hy: 5, lean: 10, n: [-13, 0], f: [11, 0], hn: [12, 5], hf: [11, 9], w: -76 }, B0),
  down: t => keys(t, [[0, ps({ hx: -7, hy: 4, lean: -20, w: 120 }, B0)], [0.35, ps({ hx: -2, hy: 13, lean: 34, head: 26, n: [-17, 0], f: [9, 0], hn: [12, 14], hf: [12, 17], w: 86 }, B0)]]),
};
function drawBlade(S, p, T, o) {
  const J = bones(p); S.clear(); o.neck = [J.nx - 4, J.ny + 1]; o.waist = [J.hx - 5, J.hy - 1]; o.hair = [J.qx - 8, J.qy - 1]; if (!T) return;
  const dn = o.s === 'down';
  S.part(); S.strand(T.scarf2, 3, 1.6, Z.red, -1.3); arm(S, J, false, Z.navy, Z.leather, { cuff: Z.gold });
  S.part(); { const c = T.coat, e = c[c.length - 1], k = c[2]; S.poly([[J.hx - 6, J.hy - 5], [J.hx + 3, J.hy - 4], [J.hx + 2, J.hy + 6], [k[0] + 9, k[1] + 5], [e[0] + 10, e[1] + 1], [e[0] + 4, e[1] - 3], [e[0] - 1, e[1] + 3], [e[0] - 7, e[1] - 2], [k[0] - 5, k[1] - 2]], Z.navy, (u, v) => [Math.cos(u * 6) * 0.65 + u * 0.3, -0.05, -0.9]); }
  leg(S, J, false, Z.ink, Z.leather, { cuff: Z.gold }); leg(S, J, true, Z.ink, Z.leather, { cuff: Z.gold });
  // 앞자락: 다리 사이로 갈라진다
  S.part(); S.poly([[J.hx - 6.5, J.hy - 4], [J.hx + 1.5, J.hy - 3], [J.hx - 1 + p.n[0] * 0.25, J.hy + 13], [J.hx - 6 + p.n[0] * 0.5, J.hy + 17], [J.hx - 11 + p.n[0] * 0.35, J.hy + 12]], Z.navy, (u, v) => [Math.cos(u * 4 + 1) * 0.7, 0, 0, u > 0.78 || v > 0.86 ? Z.gold : 0]);
  S.part(); S.poly([[J.hx + 2, J.hy - 3], [J.hx + 6.5, J.hy - 4], [J.hx + 9 + p.f[0] * 0.2, J.hy + 11], [J.hx + 5 + p.f[0] * 0.3, J.hy + 13]], Z.navy, (u, v) => [u * 0.6 + 0.2, 0, 0, u < -0.7 || v > 0.86 ? Z.gold : 0]);
  // 몸통과 여밈
  S.part(); S.limb(J.hx, J.hy - 2, 5.6, J.nx, J.ny + 6, 7, Z.navy); const mid = t => [lerp(J.hx, J.nx, t) + 2.5, lerp(J.hy, J.ny, t)]; S.part(); S.limb(...mid(0.05), 1, ...mid(0.85), 1, Z.gold); for (const t of [0.35, 0.55, 0.75]) { const [x, y] = mid(t); S.limb(x - 3, y - 1, 0.7, x + 2.5, y - 0.5, 0.7, Z.gold); }
  S.part(); S.limb(J.hx - 6, J.hy - 3.5, 1.7, J.hx + 6, J.hy - 3, 1.7, Z.leather); S.ell(J.hx + 3, J.hy - 3, 2, 2, Z.gold);
  // 뒷머리, 얼굴, 앞머리
  const A = J.at, H = (a, b, c, r) => S.lock(...A(...a), ...A(...b), ...A(...c), r, Z.silver); S.part(); S.strand(T.hair, 4, 1, Z.silver, -0.8);
  S.part(); S.ell(...A(2, 1.4), 8.2, 8.8, Z.skin, { b: 0.7 }); eyes(S, J, [Hx('#2a9fd0'), Hx('#a8f4ff')], { shut: dn, brow: Hx('#8b96c8') }); { const [x, y] = A(4.5, 6.4); S.dot(x, y, Hx('#a05a5c'), 2); }
  S.part(); S.ell(...A(-1.5, -2.6), 10, 8.6, Z.silver, { top: 0.35, a: J.h }); H([-7, 0], [-10, 4], [-9, 11], 3.6); H([-4, 0], [-7, 5], [-4, 10], 3);
  H([-8, -4], [-13, -4], [-16, -8], 3); H([-6, -8], [-10, -12], [-13, -15], 3); H([-1, -9], [-2, -15], [-6, -18], 3); H([4, -8], [6, -13], [3, -16], 2.6);
  S.part(); H([2, -8], [-1, -2], [0, 3], 3.2); H([4, -8], [4, -3], [5, 0.5], 2.8); H([6, -7], [10, -3], [9.5, 3], 2.7);
  // 목도리: 목을 두 번 감고 뒤로 날린다
  S.part(); S.strand(T.scarf, 3.6, 1.8, Z.red); S.part(); S.limb(J.nx - 6.5, J.ny + 2, 3, J.nx + 6, J.ny + 2.5, 2.8, Z.red); S.part(); S.limb(J.nx - 5, J.ny - 0.6, 2.4, J.nx + 6.5, J.ny - 0.4, 2.4, Z.red, 0.4);
  // 칼과 칼 든 팔
  const j = J.an, a = rad(p.w), c = Math.cos(a), s = Math.sin(a); S.part(); S.blade(j[2] + c * 5, j[3] + s * 5, a, 42, 2.4, o.hot ? Z.hot : Z.edge, { taper: 0.25 }); S.part(); S.limb(j[2] - c * 6, j[3] - s * 6, 1.3, j[2] + c * 4, j[3] + s * 4, 1.3, Z.leather); S.ell(j[2] - c * 7, j[3] - s * 7, 1.9, 1.9, Z.gold); S.limb(j[2] + c * 4.5 - s * 5.5, j[3] + s * 4.5 + c * 5.5, 1.2, j[2] + c * 4.5 + s * 5.5, j[3] + s * 4.5 - c * 5.5, 1.2, Z.gold); S.ell(j[2] + c * 4.6, j[3] + s * 4.6, 1.7, 1.7, o.hot ? Z.hot : Z.edge);
  arm(S, J, true, Z.navy, Z.leather, { cuff: Z.gold, r: 3.9 }); S.part(); S.ell(J.sn[0] - 0.5, J.sn[1] - 0.5, 4.6, 4, Z.steel); S.limb(J.sn[0] - 4, J.sn[1] + 2.4, 0.8, J.sn[0] + 3.4, J.sn[1] + 2.8, 0.8, Z.gold);
}
/* ---------- 파수꾼 ---------- */
const W0 = { ...BASE, hy: 1, lean: 3, n: [-8, 0], f: [9, 0], hn: [2, 9], hf: [10, 11], w: -128 };
const WP = {
  idle: t => { const b = Math.sin(t * 2); return ps({ hy: 1 + b * 0.6, hn: [2, 9 + b * 0.5], w: -128 + b }, W0); }, run: t => { const s = Math.sin(t * 12), c = Math.cos(t * 12); return ps({ hy: 2 - Math.abs(c) * 3, lean: 16, n: [c * 14 - 1, -Math.max(0, s) * 9], f: [-c * 14, -Math.max(0, -s) * 9], hn: [0, 9], w: -140 }, W0); },
  atk: t => keys(t, [[0, ps({ hx: -4, hy: 2, lean: -8, n: [-13, 0], hn: [-7, -15], w: -122 }, W0)], [0.17, ps({ hx: -6, hy: 2, lean: -12, n: [-13, 0], hn: [-6, -18], hf: [11, 8], w: -134 }, W0)], [0.23, ps({ hx: 9, hy: 8, lean: 24, n: [-14, 0], f: [20, 0], hn: [18, 9], hf: [2, 16], w: 34 }, W0)], [0.45, ps({ hx: 9, hy: 8.5, lean: 25, n: [-14, 0], f: [20, 0], hn: [17, 11], hf: [2, 16], w: 40 }, W0)], [0.7, W0]]),
  guard: () => ps({ hy: 6, lean: 8, n: [-13, 0], f: [11, 0], hn: [-4, 8], hf: [13, 7], w: -140 }, W0), hurt: () => ps({ hx: -6, hy: 3, lean: -14, head: -8, n: [-12, 0], hn: [-9, 8], w: -150 }, W0), down: () => ps({ hy: 13, lean: 26, head: 20, n: [-15, 0], f: [10, 0], hn: [6, 17], hf: [12, 12], w: 60 }, W0),
};
function drawWarden(S, p, t, o) {
  const J = bones(p, { sw: 7, arm: 11 }), sway = Math.sin(t * 2) * 1.5, run = o.s === 'run'; S.clear(); S.part(); S.drape(J.nx - 5, J.ny + 3, 7, J.hx - 14 - sway - (run ? 13 : 0), -2, 13, Z.teal, { folds: 5, ph: t * 0.9, hem: 3, trim: Z.gold, tw: 2, curve: 1.1 });
  leg(S, J, false, Z.dark, Z.steel, { r: 5.2, knee: Z.steel }); leg(S, J, true, Z.dark, Z.steel, { r: 5.2, knee: Z.steel });
  S.part(); S.drape(J.hx + 1, J.hy - 5, 6, J.hx + 2, J.hy + 15, 6.5, Z.tab, { folds: 2, ph: 0.4 + sway * 0.1, trim: Z.gold, tw: 2 }); S.part(); S.ell(J.hx - 6.5, J.hy + 1, 4.6, 6, Z.steel, { a: 0.2 }); S.ell(J.hx + 7, J.hy + 1, 4, 5.6, Z.steel, { a: -0.2 });
  S.part(); S.limb(J.hx, J.hy - 3, 7.4, J.nx, J.ny + 7, 9.6, Z.steel); S.part(); S.poly([[J.nx - 5, J.ny + 1], [J.nx + 8, J.ny + 1], [J.hx + 6, J.hy - 5], [J.hx - 4, J.hy - 5]], Z.tab, u => [u * 0.7, -0.1]); { const x = (J.nx + J.hx) / 2 + 2, y = (J.ny + J.hy) / 2; S.part(); S.limb(x, y - 6, 1.1, x, y + 6, 1.1, Z.gold); S.limb(x - 4, y - 2, 1.1, x + 4, y - 2, 1.1, Z.gold); }
  S.part(); S.limb(J.hx - 7.5, J.hy - 4, 1.9, J.hx + 7.5, J.hy - 3.6, 1.9, Z.leather); S.ell(J.hx + 2, J.hy - 3.8, 2.4, 2.4, Z.gold);
  // 투구: 십자 눈틈과 깃
  const A = J.at; S.part(); S.lock(...A(-2, -10), ...A(-9, -21), ...A(-19 - sway, -8 + sway), 4, Z.teal); S.lock(...A(-3, -9), ...A(-12, -15), ...A(-17 - sway, -1), 3, Z.teal, -0.6); S.part(); S.ell(...A(1, -1), 9.6, 10.6, Z.steel, { a: J.h }); S.poly([A(-3, 3), A(10.5, 2), A(8, 11), A(0, 11)], Z.steel, (u, v) => [u * 0.8, 0.3]);
  S.part(); S.limb(...A(-6, -4), 1.1, ...A(10, -4.6), 1.1, Z.gold); S.limb(...A(4.6, -11), 1.1, ...A(5.4, 9), 1, Z.gold); { for (const [u, w] of [[0, 4], [6.6, 3]]) { const [x, y] = A(u, -0.8); S.dot(x, y - 1, DARK, w, 3); if (o.s !== 'down') S.dot(x + 1, y, Hx('#8ff0ff'), 2); } for (let i = 0; i < 3; i++) { const [x, y] = A(1.6, 4 + i * 2); S.dot(x, y, DARK, 2); } }
  // 철퇴와 가까운 팔
  const j = J.an, a = rad(p.w), c = Math.cos(a), s = Math.sin(a), mx = j[2] + c * 25, my = j[3] + s * 25; S.part(); S.limb(j[2] - c * 7, j[3] - s * 7, 1.5, mx, my, 1.5, Z.wood); for (let i = 0; i < 8; i++) { const q = i * 0.785 + a; S.lock(mx, my, mx + Math.cos(q) * 6, my + Math.sin(q) * 6, mx + Math.cos(q) * 10.5, my + Math.sin(q) * 10.5, 2, Z.dark); } S.part(); S.ell(mx, my, 6.4, 6.4, Z.steel); S.limb(j[2] + c * 17, j[3] + s * 17, 2.2, j[2] + c * 19, j[3] + s * 19, 2.2, Z.gold);
  arm(S, J, true, Z.dark, Z.leather, { fore: Z.steel, r: 4.6, wide: 0.9 }); S.part(); S.ell(J.sn[0] - 2, J.sn[1] + 2, 7.4, 5.6, Z.steel, { a: -0.35 }); S.part(); S.ell(J.sn[0] - 1.5, J.sn[1] - 1, 7.2, 6, Z.steel, { a: -0.25 }); S.limb(J.sn[0] - 7, J.sn[1] + 2.6, 0.9, J.sn[0] + 5, J.sn[1] + 3, 0.9, Z.gold);
  // 큰 방패는 먼 쪽 팔에: 몸 앞을 가린다
  const gx = J.af[2] + 5, gy = Math.min(-25, J.af[3] + (o.s === 'guard' ? 0 : 4)), q = [[-10, -24], [0, -27], [11, -24], [12, 4], [8, 16], [1, 25], [-7, 15], [-10, 4]].map(([x, y]) => [gx + x, gy + y]); S.part(); S.poly(q, Z.gold, (u, v) => [u * 0.7, v * 0.5]); S.part(); S.poly(q.map(([x, y]) => [gx + 0.7 + (x - gx) * 0.8, gy - 0.5 + (y - gy) * 0.88]), Z.steel, (u, v) => [u * 0.8 + 0.05, v * 0.35, Math.abs(u) > 0.93 ? -1 : 0]);
  S.part(); S.poly([[gx - 1.5, gy - 20], [gx + 3, gy - 20], [gx + 3, gy + 17], [gx + 0.7, gy + 20], [gx - 1.5, gy + 17]], Z.teal, u => [u * 0.7, 0]); S.poly([[gx - 7, gy - 8], [gx + 9, gy - 8], [gx + 9, gy - 3.5], [gx - 7, gy - 3.5]], Z.teal, (u, v) => [u * 0.4, v * 0.6]); S.part(); S.ell(gx + 0.8, gy - 5.6, 4.4, 4.4, Z.gold); S.ell(gx + 0.8, gy - 5.6, 2.2, 2.2, Z.edge); if (o.s === 'guard') { S.dot(gx, gy - 7, Hx('#ffffff'), 2, 3); }
}
/* ---------- 원소술사 ---------- */
const E0 = { ...BASE, hy: 0, lean: 2, n: [-4, 0], f: [6, 0], hn: [-5, 15], hf: [10, 8], w: -90 };
const EP = {
  idle: t => { const b = Math.sin(t * 2.2); return ps({ hy: b * 0.6, hn: [-5, 15 + b * 0.5], hf: [10, 8 + b * 0.6] }, E0); }, run: t => { const s = Math.sin(t * 12), c = Math.cos(t * 12); return ps({ hy: 1 - Math.abs(c) * 3, lean: 16, n: [c * 12, -Math.max(0, s) * 8], f: [-c * 12, -Math.max(0, -s) * 8], hn: [-9, 12] }, E0); },
  cast: t => ps({ hy: -1 + Math.sin(t * 6) * 0.6, lean: -5, head: -6, n: [-7, 0], f: [8, 0], hn: [18, 4], hf: [13, -9], w: -84 }, E0), hurt: () => ps({ hx: -6, hy: 3, lean: -18, head: -10, n: [-11, 0], hn: [-13, 4], hf: [12, 2], w: -70 }, E0), guard: () => ps({ hy: 4, lean: 6, n: [-9, 0], f: [9, 0], hn: [12, 6], hf: [12, 7], w: -72 }, E0), down: () => ps({ hy: 14, lean: 28, head: 20, n: [-14, 0], f: [8, 0], hn: [8, 16], hf: [13, 12], w: -20 }, E0),
};
function drawElem(S, p, t, o) {
  const J = bones(p, { sw: 4, torso: 17 }), sway = Math.sin(t * 2.1) * 1.6, run = o.s === 'run' ? 9 : 0, A = J.at; S.clear();
  S.part(); for (const [x, y, k] of [[-6, 26, 5], [-12, 30, 5.5], [-17, 24, 4.4]]) S.lock(...A(-5, -3), ...A(x - 5, 10), J.qx + x - sway - run, J.qy + y + 8, k + 1.4, Z.ember, -0.9);
  leg(S, J, false, Z.ink, Z.leather, { r: 3.6 }); leg(S, J, true, Z.ink, Z.leather, { r: 3.6 });
  S.part(); S.drape(J.hx, J.hy - 7, 5.4, J.hx - 3 - sway - run * 0.5, -5, 15, Z.violet, { folds: 6, ph: t * 0.8, hem: 2.5, trim: Z.gold, tw: 2, flare: 0.72 }); S.part(); S.drape(J.hx + 3, J.hy - 6, 2.6, J.hx + 7 - sway * 0.6, -9, 5, Z.aqua, { folds: 2, ph: t * 0.8 + 0.6, trim: Z.gold, tw: 1.4 });
  arm(S, J, false, Z.violet, Z.skin, { r: 3.2 }); S.part(); S.limb(J.hx, J.hy - 6, 4.6, J.nx, J.ny + 6, 6, Z.violet); S.part(); S.poly([[J.nx - 1, J.ny + 1], [J.nx + 6, J.ny + 1], [J.nx + 3.5, J.ny + 9]], Z.tab, u => [u * 0.5, 0]); S.part(); S.limb(J.hx - 5, J.hy - 7, 1.7, J.hx + 5, J.hy - 6.6, 1.7, Z.gold); S.ell(J.hx + 2.6, J.hy - 6.6, 2, 2, Z.aqua);
  S.part(); S.drape(J.nx, J.ny + 0.5, 5, J.nx - 1, J.ny + 9, 10, Z.aqua, { folds: 5, ph: 0.3, trim: Z.gold, tw: 1.5, deep: 0.5 }); S.part(); S.ell(J.nx + 3.4, J.ny + 2, 2.1, 2.1, Z.gold);
  // 지팡이
  const j = J.af, a = rad(p.w), c = Math.cos(a), s = Math.sin(a), tx = j[2] + c * 33, ty = j[3] + s * 33, orb = o.type === 'fire' ? Z.hot : o.type === 'bolt' ? Z.gold : o.type === 'heal' ? Z.teal : Z.edge, up = o.s === 'cast'; S.part(); S.limb(j[2] - c * (o.s === 'down' ? 8 : 27), Math.min(0, j[3] - s * 27), 1.3, j[2] + c * 27, j[3] + s * 27, 1.5, Z.wood);
  S.part(); const R = (q, r) => [tx + Math.cos(a + q) * r, ty + Math.sin(a + q) * r]; for (const d of [-1, 1]) { S.strand([R(Math.PI, 8), R(Math.PI - d * 0.9, 8), R(-d * -1.3 * -1, 8.4), R(-d * 0.55, 9.5)], 1.7, 0.8, Z.gold); } S.part(); S.ell(tx, ty, up ? 5 : 4.2, up ? 5 : 4.2, orb); S.dot(tx + 1, ty - 2, Hx('#ffffff'), 2, 1);
  S.part(); S.ell(j[2], j[3], 2.5, 2.5, Z.skin);
  // 얼굴과 긴 머리
  S.part(); S.ell(...A(2, 1.6), 8, 8.8, Z.skin, { b: 0.7 }); eyes(S, J, [Hx('#3a8f6a'), Hx('#b8ffcf')], { shut: o.s === 'down', brow: Hx('#96301f') }); { const [x, y] = A(4.6, 6.6); S.dot(x, y, Hx('#c0504c'), 2); const [cx, cy] = A(-0.6, 5); S.dot(cx, cy, Hx('#eda08c'), 2); }
  S.part(); S.ell(...A(-1.4, -2.4), 9.8, 9, Z.ember, { top: 0.25, a: J.h }); S.lock(...A(-7, -2), ...A(-11, 8), ...A(-8 - sway * 0.4, 21), 4.2, Z.ember); S.lock(...A(-4, 0), ...A(-6, 8), ...A(-3, 17), 2.6, Z.ember, 0.5); S.part(); S.lock(...A(3, -10), ...A(-2, -4), ...A(-1.5, 4), 3.4, Z.ember); S.lock(...A(3, -10), ...A(7, -5), ...A(5.4, 0), 2.6, Z.ember); S.lock(...A(5, -9), ...A(12, -4), ...A(10, 8), 2.6, Z.ember);
  S.part(); S.strand([A(-9, -4), A(-2, -5.4), A(5, -5.6), A(9.6, -4)], 1, 1, Z.gold); S.ell(...A(4.6, -6), 1.8, 2.3, Z.aqua);
  arm(S, J, true, Z.violet, Z.skin, { r: 3.4, wide: 1.35 }); { const k = J.an; S.part(); S.limb(lerp(k[0], k[2], 0.86), lerp(k[1], k[3], 0.86), 4.4, lerp(k[0], k[2], 0.9), lerp(k[1], k[3], 0.9), 4.4, Z.gold); S.part(); S.ell(k[2], k[3], 2.5, 2.5, Z.skin); }
}
/* ---------- 적 ---------- */
const strikeP = (st, a, b, c) => st.s === 'wind' ? mixPose(a, b, Math.min(1, st.k * 1.6)) : st.s === 'hit' ? c : st.s === 'rest' ? mixPose(c, a, clamp(st.k * 1.3 - 0.3, 0, 1)) : a;
const FOE = {
  zealot(S, st) {
    const br = st.s === 'broken', b = Math.sin(st.w * 7), I = ps({ hy: 3 + b * 0.6, lean: 14, head: 8, n: [-7, 0], f: [7, 0], hn: [2, 13], hf: [10, 10], w: -14 + b * 2 }); let p = strikeP(st, I, ps({ hx: -4, hy: 2, lean: -6, n: [-10, 0], f: [6, 0], hn: [-4, -17], hf: [0, -15], w: -118 }), ps({ hx: 7, hy: 8, lean: 30, n: [-10, 0], f: [17, 0], hn: [16, 11], hf: [14, 13], w: 14 })); if (br) p = ps({ hy: 14, lean: 36, head: 24, n: [-14, 0], f: [8, 0], hn: [7, 18], hf: [11, 15], w: -4 }); if (st.s === 'hurt') p = ps({ hx: -6, hy: 4, lean: -14, n: [-11, 0], hn: [-10, 8], w: -30 });
    const J = bones(p), A = J.at; leg(S, J, false, Z.flesh, Z.flesh, { r: 3.4 }); leg(S, J, true, Z.flesh, Z.flesh, { r: 3.4 }); arm(S, J, false, Z.rag, Z.flesh, { r: 3.5 });
    S.part(); S.drape(J.hx, J.hy - 7, 6.5, J.hx - 3 - b, -9, 12.5, Z.rag, { folds: 6, ph: st.w * 1.5, torn: 6 }); S.part(); S.limb(J.hx, J.hy - 5, 6.2, J.nx, J.ny + 5, 7.6, Z.rag); S.part(); S.limb(J.hx - 6.5, J.hy - 5, 1.5, J.hx + 6.5, J.hy - 4.4, 1.5, Z.rope); S.strand([[J.hx + 3, J.hy - 4], [J.hx + 4, J.hy + 4], [J.hx + 3 - b, J.hy + 12]], 1.2, 0.9, Z.rope); S.ell(J.hx + 3 - b, J.hy + 13, 1.7, 2, Z.rope);
    // 깊은 두건: 어둠 속에 눈만
    S.part(); S.drape(J.nx, J.ny - 1, 6, J.nx - 1, J.ny + 9, 11, Z.hood, { folds: 5, torn: 3, deep: 0.5 }); S.part(); S.lock(...A(-3, -6), ...A(-9, -14), ...A(-15, -7), 6, Z.hood); S.ell(...A(0, -1), 10.4, 11.4, Z.hood, { a: J.h }); S.part(); S.ell(...A(4, 1.2), 6.4, 8, Z.shroud, { a: J.h, b: -4 }); { for (const [u, w] of [[2, 3], [7, 2]]) { const [x, y] = A(u, 0); S.dot(x, y, br ? Hx('#5a3a30') : Hx('#ffb52e'), w); if (!br) S.dot(x, y + 1, Hx('#ff6a1f'), w - 1); } }
    // 넓은 도끼
    const j = J.an, a = rad(p.w), c = Math.cos(a), s = Math.sin(a), Q = (u, v) => [j[2] + c * u - s * v, j[3] + s * u + c * v]; S.part(); S.limb(...Q(-12, 0), 1.5, ...Q(27, 0), 1.6, Z.wood); S.part(); S.poly([Q(16, 1), Q(28, 1), Q(33, 9), Q(33, 17), Q(23, 19), Q(12, 15), Q(14, 7)], Z.dark, (u, v, x, y) => { const e = (y - j[3]) * c - (x - j[2]) * s; return [0, 0, e > 14 ? 2.6 : e > 12.6 ? -1.4 : (x * 3 + y * 5) % 17 === 0 ? -1.5 : 0.2]; }); S.limb(...Q(18, 0), 2, ...Q(26, 0), 2, Z.steel);
    arm(S, J, true, Z.rag, Z.flesh, { r: 3.9 });
  },
  shield(S, st) {
    const br = st.s === 'broken', b = Math.sin(st.w * 6), I = ps({ hy: 1 + b * 0.5, lean: 5, n: [-9, 0], f: [9, 0], hn: [-5, 16], hf: [12, 9], w: 124 }); let p = strikeP(st, I, ps({ hx: -6, hy: 4, lean: -4, n: [-13, 0], f: [6, 0], hn: [-10, 10], hf: [5, 8], w: 150 }), ps({ hx: 10, hy: 5, lean: 20, n: [-12, 0], f: [20, 0], hn: [-9, 12], hf: [19, 5], w: 160 })); if (br) p = ps({ hy: 14, lean: 28, head: 20, n: [-15, 0], f: [9, 0], hn: [5, 18], hf: [16, 16], w: 24 }); if (st.s === 'hurt') p = ps({ hx: -6, hy: 3, lean: -12, n: [-12, 0], hn: [-11, 10], hf: [10, 6], w: 130 });
    const J = bones(p, { sw: 6.5, arm: 11 }), A = J.at; leg(S, J, false, Z.dark, Z.dark, { r: 5, knee: Z.dark }); leg(S, J, true, Z.dark, Z.dark, { r: 5, knee: Z.dark });
    S.part(); S.drape(J.hx, J.hy - 6, 8, J.hx - 1, -9, 13.5, Z.habit, { folds: 6, ph: st.w, torn: 3 }); S.part(); S.limb(J.hx, J.hy - 4, 7.4, J.nx, J.ny + 6, 9.4, Z.habit); S.part(); S.drape(J.nx + 1.5, J.ny + 2, 5, J.hx + 3, -12, 6, Z.tab, { folds: 2, ph: 0.4, torn: 3, deep: 0.5 }); { const x = J.hx + 3, y = J.hy - 5; S.part(); S.limb(x, y - 7, 1.2, x, y + 7, 1.2, Z.vest); S.limb(x - 3.6, y - 3, 1.2, x + 3.6, y - 3, 1.2, Z.vest); }
    S.part(); S.limb(J.hx - 8, J.hy - 5, 1.7, J.hx + 8, J.hy - 4.6, 1.7, Z.leather); S.part(); S.ell(...A(0.5, -1), 9.4, 11, Z.dark, { a: J.h }); S.part(); S.lock(...A(0, -12), ...A(4, -13), ...A(9, -9), 2, Z.steel); S.limb(...A(4.5, -10), 1, ...A(5.4, 10), 1, Z.steel); { const [x, y] = A(-1.5, -1.6); S.dot(x, y, DARK, 10, 2); if (!br) { S.dot(x + 2, y, Hx('#ffb52e'), 2); S.dot(x + 8, y, Hx('#ffb52e'), 2); } for (let i = 0; i < 4; i++) { const [u, v] = A(0 + (i % 2) * 2.4, 4 + (i >> 1) * 2.4); S.dot(u, v, DARK, 1, 1); } }
    const j = J.an, a = rad(p.w), c = Math.cos(a), s = Math.sin(a); S.part(); S.blade(j[2] + c * 4, j[3] + s * 4, a, 24, 2.6, Z.steel, { taper: 0.3 }); S.limb(j[2] + c * 3 - s * 4, j[3] + s * 3 + c * 4, 1.1, j[2] + c * 3 + s * 4, j[3] + s * 3 - c * 4, 1.1, Z.dark); arm(S, J, true, Z.dark, Z.leather, { r: 4.6, wide: 0.9 }); S.part(); S.ell(J.sn[0] - 1.5, J.sn[1], 7, 6.2, Z.dark, { a: -0.3 }); S.lock(J.sn[0] - 4, J.sn[1] - 3, J.sn[0] - 6, J.sn[1] - 7, J.sn[0] - 9, J.sn[1] - 8, 1.8, Z.steel);
    const gx = J.af[2] + 4, gy = br ? -12 : J.af[3] + 2, q = [[-9, -23], [9, -23], [11, -18], [11, 6], [1, 25], [-9, 6]].map(([x, y]) => br ? [gx + 12 + x * 0.5 - y * 0.8, gy + 2 + x * 0.55 - y * 0.12] : [gx + x, gy + y]); S.part(); S.poly(q, Z.dark, (u, v) => [u * 0.7, v * 0.4, 0.4]); if (!br) { S.part(); S.poly(q.map(([x, y]) => [gx + 0.8 + (x - gx) * 0.8, gy - 1 + (y - gy) * 0.86]), Z.leather, (u, v, x, y) => [u * 0.7, v * 0.35, (x * 7 + y * 3) % 23 === 0 ? -1.4 : 0]); S.part(); for (let i = 0; i < 12; i++) { const k = i * 0.5236; S.lock(gx + 1, gy - 5, gx + 1 + Math.cos(k) * 5, gy - 5 + Math.sin(k) * 5, gx + 1 + Math.cos(k) * (i % 2 ? 7 : 10), gy - 5 + Math.sin(k) * (i % 2 ? 7 : 10), 1.5, Z.gold); } S.part(); S.ell(gx + 1, gy - 5, 4, 4, Z.gold); S.ell(gx + 1, gy - 5, 1.8, 1.8, Z.dark); }
  },
  priest(S, st) {
    const br = st.s === 'broken', c0 = st.s === 'wind' || st.s === 'hit', f = br ? 8 : -9 + Math.sin(st.w * 3) * 2.5, sway = Math.sin(st.w * 3) * 2.5; const p = br ? ps({ hy: 6, lean: 24, head: 20, hn: [-4, 15], hf: [9, 13] }) : st.s === 'hurt' ? ps({ hx: -6, lean: -14, hn: [-12, 6], hf: [10, 4] }) : ps({ lean: c0 ? -4 : 6, hn: c0 ? [-13, -7] : [-3, 14], hf: c0 ? [17, -8] : [17, 6] }), J = bones(p, { sw: 5 }), A = J.at; S.oy += f;
    S.part(); S.drape(J.hx, J.hy - 6, 6, J.hx - 7 - sway, 0, 13, Z.vest, { folds: 6, ph: st.w * 1.3, torn: 9, curve: 1.7, b: -0.4 }); arm(S, J, false, Z.vest, Z.bone, { r: 3.4, wide: 1.2, cuff: Z.gold }); S.part(); S.limb(J.hx, J.hy - 5, 6, J.nx, J.ny + 6, 7.4, Z.vest);
    S.part(); S.drape(J.nx, J.ny + 1, 6, J.nx - 1, J.ny + 17, 12, Z.vest, { folds: 5, ph: 0.3, trim: Z.gold, tw: 2.4, deep: 0.55, b: 0.3 }); S.part(); S.drape(J.nx + 2, J.ny + 2, 2.8, J.hx + 1 - sway * 0.6, -7, 3.6, Z.tab, { folds: 1, trim: Z.gold, tw: 2, curve: 1.7, deep: 0.4 }); for (const k of [0.3, 0.55]) { const x = lerp(J.nx + 2, J.hx + 1, k), y = lerp(J.ny + 2, -7, k); S.part(); S.limb(x, y - 3, 0.8, x, y + 3, 0.8, Z.gold); S.limb(x - 2, y - 1, 0.8, x + 2, y - 1, 0.8, Z.gold); }
    // 해골 얼굴과 높은 관
    S.part(); S.ell(...A(1.5, 0), 8, 8.6, Z.bone); S.part(); S.poly([A(0, 5), A(8, 5), A(7, 11), A(1.5, 11)], Z.bone, u => [u * 0.6, 0.2]); for (const [u, w] of [[0, 4], [6, 3]]) { const [x, y] = A(u, -0.6); S.dot(x, y, DARK, w, 4); if (!br) S.dot(x + 1, y + 1, Hx('#ff8a2e'), 2, 2); } { const [x, y] = A(4.6, 4.4); S.dot(x, y, DARK, 1, 2); for (let i = 0; i < 4; i++) { const [u, v] = A(1.6 + i * 1.7, 7.6); S.dot(u, v, Hx('#6a5450'), 1, 3); } }
    S.part(); S.poly([A(-8, -4), A(-9, -14), A(0, -31), A(9, -15), A(9.4, -4.6)], Z.vest, (u, v) => [u * 0.8, -0.1]); S.part(); S.limb(...A(-8, -5), 1.7, ...A(9, -5.4), 1.7, Z.gold); S.limb(...A(0.5, -28), 1.1, ...A(1.2, -6), 1.3, Z.gold); S.limb(...A(-3.6, -15), 1.1, ...A(5.4, -15.4), 1.1, Z.gold); S.part(); S.ell(...A(0, -31), 1.8, 1.8, Z.gold);
    // 세 갈래 촛대
    if (!br) { const j = J.af, x = j[2], y = j[3], top = y - 27; S.part(); S.limb(x, y + 34, 1.4, x, top, 1.5, Z.gold); S.strand([[x - 11, top - 5], [x - 10, top + 2], [x, top + 5], [x + 10, top + 2], [x + 11, top - 5]], 1.3, 1.3, Z.gold); for (const k of [-11, 0, 11]) { const h = k ? 6 : 10; S.part(); S.limb(x + k, top - 5, 1.7, x + k, top - 4 - h, 1.7, Z.bone); const fl = Math.sin(st.w * 19 + k) * 1.2, y1 = top - 8 - h, g = c0 ? 1.6 : 1; S.part(); S.lock(x + k, y1 + 1, x + k + fl, y1 - 4 * g, x + k + fl * 1.6, y1 - 9 * g, 3 * g, Z.hot, 0.6); S.dot(x + k - 1, y1 - 1, Hx('#fff6c8'), 2, 3); } S.part(); S.ell(x, y, 2.6, 2.6, Z.bone); }
    arm(S, J, true, Z.vest, Z.bone, { r: 3.6, wide: 1.4 }); { const k = J.an; S.part(); S.limb(lerp(k[0], k[2], 0.86), lerp(k[1], k[3], 0.86), 4.6, lerp(k[0], k[2], 0.9), lerp(k[1], k[3], 0.9), 4.6, Z.gold); S.part(); S.ell(k[2], k[3], 2.5, 2.5, Z.bone); } S.oy -= f;
  },
  abbot(S, st) {
    const br = st.s === 'broken', hit = st.s === 'hit', wind = st.s === 'wind', f = br ? 20 : -5 + Math.sin(st.w * 2.2) * 4, sway = Math.sin(st.w * 2) * 4, nx = hit ? 17 : wind ? -8 : 0, ny = -112 + f, G = st.rage ? Z.blood : Z.gold, qx = nx + 3 + (br ? 8 : 0), qy = ny - 19 + (br ? 8 : 0);
    // 부서진 후광
    S.part(); for (let i = 0; i < 16; i++) { if (i === 5 || i === 11 || i === 12) continue; const q = i / 16 * 6.283 + st.w * (st.rage ? 0.7 : 0.25), r = i % 4 ? 38 : 48, X = qx - 4, Y = qy; S.lock(X + Math.cos(q) * 29, Y + Math.sin(q) * 29, X + Math.cos(q) * 34, Y + Math.sin(q) * 34, X + Math.cos(q) * r, Y + Math.sin(q) * r, 2.6, G); } for (let i = 0; i < 46; i++) { if (i > 15 && i < 19) continue; const q = i / 46 * 6.283 + st.w * 0.1, e = q + 0.15; S.limb(qx - 4 + Math.cos(q) * 28, qy + Math.sin(q) * 28, 1.9, qx - 4 + Math.cos(e) * 28, qy + Math.sin(e) * 28, 1.9, G); }
    // 먼 쪽 소매, 끌리는 옷
    S.part(); S.drape(nx - 6, ny + 9, 14, -22 - sway * 1.4, -2, 36, Z.shroud, { folds: 7, ph: st.w * 0.9 + 1, torn: 9, curve: 1.6, flare: 0.75, b: -0.7 }); S.part(); S.drape(nx, ny + 4, 15, -8 - sway, -1, 34, Z.shroud, { folds: 9, ph: st.w * 0.9, torn: 7, curve: 1.6, flare: 0.7, b: 0.35 });
    S.part(); S.drape(nx + 5, ny + 6, 6, 6 - sway * 0.7, -13, 10, G, { folds: 3, ph: st.w * 0.6, curve: 1.6, torn: 5, deep: 0.6 }); for (let i = 0; i < 5; i++) { const t = 0.14 + i * 0.17, x = lerp(nx + 5, 6 - sway * 0.7, Math.pow(t, 1.6)), y = lerp(ny + 6, -13, t); S.part(); S.limb(x, y - 5, 1.2, x, y + 5, 1.2, Z.shroud); S.limb(x - 3.4, y - 2, 1.2, x + 3.4, y - 2, 1.2, Z.shroud); }
    // 어깨 망토와 사슬
    S.part(); S.drape(nx, ny - 1, 11, nx - 4, ny + 30, 35, Z.shroud, { folds: 7, ph: 0.4, trim: G, tw: 3, deep: 0.6, b: 0.6, hem: 1.5, flare: 0.6 }); S.part(); S.strand([[nx - 19, ny + 13], [nx - 8, ny + 22], [nx + 4, ny + 25], [nx + 15, ny + 21], [nx + 22, ny + 12]], 1.3, 1.3, G); S.ell(nx + 4, ny + 28, 3.6, 3.6, G); S.ell(nx + 4, ny + 28, 1.7, 1.7, Z.blood);
    // 얼굴 없는 두건: 어둠 속에 눈 여럿
    S.part(); S.lock(qx - 4, qy - 12, qx - 14, qy - 26, qx - 22, qy - 13, 10, Z.shroud, 0.4); S.ell(qx, qy, 17, 20, Z.shroud, { b: 0.6 }); S.drape(qx, qy + 6, 16, nx, ny + 7, 17, Z.shroud, { folds: 4, deep: 0.4, b: 0.5 }); S.part(); S.strand([[qx - 5, qy + 15], [qx - 7, qy], [qx - 1, qy - 14], [qx + 8, qy - 15], [qx + 15, qy - 3], [qx + 14, qy + 14]], 1.5, 1.5, G); S.part(); S.ell(qx + 4.5, qy + 2, 10.5, 14, Z.shroud, { b: -5 });
    if (!br) { const e = st.rage ? [Hx('#ff4a50'), Hx('#ffd0b0')] : [Hx('#ffb52e'), Hx('#fff6c8')]; for (const [u, v, w] of [[-2, -2, 4], [7, -2, 4], [3, -8, 3], [0, 5, 2], [9, 5, 2]]) { S.dot(qx + u, qy + v, e[0], w, w > 3 ? 2 : 1); if (w > 2) S.dot(qx + u + 1, qy + v, e[1], 2); } }
    // 지팡이 칼과 소매
    let a = 78; if (st.m === 'sweep') a = wind ? lerp(78, -150, Math.min(1, st.k * 1.7)) : hit ? 26 : st.s === 'rest' ? lerp(26, 78, st.k) : 78; else if (wind || hit) a = -82; if (br) a = 92;
    const q = rad(a), hx = nx + 16 + Math.cos(q) * 24, hy = ny + 18 + Math.sin(q) * 21, c = Math.cos(q - 0.08), s = Math.sin(q - 0.08), K = st.rage ? Z.blood : Z.hot; S.part(); S.limb(hx - c * 32, hy - s * 32, 1.9, hx + c * 40, hy + s * 40, 1.9, Z.dark); S.part(); S.blade(hx + c * 40, hy + s * 40, q - 0.08, 46, 5, K, { taper: 0.5 }); S.part(); for (const d of [-1, 1]) S.lock(hx + c * 38, hy + s * 38, hx + c * 38 - s * 9 * d, hy + s * 38 + c * 9 * d, hx + c * 50 - s * 12 * d, hy + s * 50 + c * 12 * d, 2.8, G); S.ell(hx + c * 39, hy + s * 39, 4, 4, G);
    const ex = nx + 16 + Math.cos(q) * 10 - Math.sin(q) * 6, ey = ny + 16 + Math.sin(q) * 10 + 5; S.part(); S.limb(nx + 13, ny + 9, 8, ex, ey, 7.6, Z.shroud, 0.6); S.limb(ex, ey, 7.6, hx - Math.cos(q) * 4, hy - Math.sin(q) * 4, 8.6, Z.shroud, 0.6); S.part(); S.limb(hx - Math.cos(q) * 4, hy - Math.sin(q) * 4, 7, hx - Math.cos(q) * 2.6, hy - Math.sin(q) * 2.6, 7, G); S.part(); S.ell(hx, hy, 4.6, 4.4, Z.pale); for (let i = -1; i < 3; i++) S.lock(hx + c * i * 2.4, hy + s * i * 2.4, hx + c * i * 2.4 + 3, hy + s * i * 2.4 + 1, hx + c * i * 2.4 + 2, hy + s * i * 2.4 + 5, 1.5, Z.pale);
  },
};
/* 목도리 · 옷자락 · 머리카락 사슬 */
class Chain {
  constructor(n, len, g, drag, wind) { Object.assign(this, { n, len, g, drag, wind, p: null }); }
  step(ax, ay, t, dt) {
    if (!this.p) this.p = Array.from({ length: this.n }, (_, i) => ({ x: ax - i * this.len, y: ay + i, px: ax - i * this.len, py: ay + i })); const P = this.p; P[0].x = ax; P[0].y = ay;
    for (let i = 1; i < P.length; i++) { const q = P[i], vx = (q.x - q.px) * this.drag, vy = (q.y - q.py) * this.drag; q.px = q.x; q.py = q.y; q.x += vx + (-this.wind + Math.sin(t * 5 + i) * 30) * dt * dt * 9; q.y += vy + (this.g + Math.sin(t * 6 + i * 1.3) * 80) * dt * dt; }
    for (let k = 0; k < 3; k++) for (let i = 1; i < P.length; i++) { const a = P[i - 1], q = P[i], dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy) || 1; q.x = a.x + dx / d * this.len; q.y = Math.min(-2, a.y + dy / d * this.len); }
  }
  at(x) { return this.p.map(q => [q.x - x, q.y]); }
}
const BOX = { abbot: [340, 260, 150, 236] }, FOE_S = { idle: 'walk', run: 'walk', ready: 'wind', hurt: 'hurt', broken: 'broken' }, WARN = hex('#ffb52e'), WHITE = hex('#ffffff');
/* 한 사람: 자세 · 시간 → 픽셀 그림 */
class Puppet {
  constructor(id) { this.id = id; this.foe = !!FOE[id]; const b = this.box = BOX[id] || [200, 150, 96, 128]; this.S = new Sculpt(...b); this.s = 'idle'; this.t = Math.random() * 2; this.w = Math.random() * 3; this.flash = 0; this.o = {}; if (id === 'blade') this.tails = { scarf: new Chain(9, 6.6, 240, 0.93, 170), scarf2: new Chain(8, 6, 330, 0.92, 130), coat: new Chain(4, 7.6, 900, 0.86, 70), hair: new Chain(4, 4.4, 620, 0.86, 90) }; }
  set(s, o) { this.s = s; this.t = 0; Object.assign(this, o); }
  /* px: 앞으로 나아간 거리(픽셀). 천이 그만큼 뒤로 끌린다 */
  draw(dt, px = 0) {
    this.t += dt; this.w += dt * (this.s === 'run' ? 1.6 : this.s === 'idle' ? 0.35 : 0.7); this.flash -= dt; const S = this.S, fps = this.s === 'idle' ? 14 : 24, t = Math.floor(this.t * fps) / fps, o = this.o; o.s = this.s; o.type = this.type; let rim, rimK;
    if (this.id === 'blade') {
      const p = (BP[this.s === 'atk' ? this.n || 'atk0' : this.s] || BP.idle)(t), T = this.tails, tt = {}; o.hot = this.type === 'fire' && this.s === 'atk'; drawBlade(S, p, null, o);
      for (const [k, v] of [['scarf', 'neck'], ['scarf2', 'neck'], ['coat', 'waist'], ['hair', 'hair']]) { const a = o[v]; T[k].step(px + a[0], a[1], this.w * 2, Math.min(dt, 1 / 30)); tt[k] = T[k].at(px); tt[k][0] = a; } drawBlade(S, p, tt, o);
    } else if (this.id === 'warden') drawWarden(S, (WP[this.s] || WP[this.s === 'cast' ? 'guard' : 'idle'])(t), this.w * 3, o); else if (this.id === 'elem') drawElem(S, (EP[this.s] || EP.cast)(t), this.w * 3, o);
    else { let s = FOE_S[this.s] || 'walk', k = 1; if (this.s === 'atk') { s = this.t < 0.3 ? 'wind' : this.t < 0.55 ? 'hit' : 'rest'; k = s === 'wind' ? this.t / 0.3 : s === 'hit' ? (this.t - 0.3) / 0.25 : Math.min(1, (this.t - 0.55) / 0.4); } S.clear(); FOE[this.id](S, { s, t: this.t, k, w: this.w, m: this.m, rage: this.rage }); if (this.rage) { rim = hex('#ff5a5a'); } }
    S.finish({ out: this.s === 'ready' && Math.floor(this.t * 5) % 2 === 0 ? WARN : 0, rim, rimK }); if (this.s === 'broken' && Math.floor(this.w * 9) % 4 === 0) S.tint(hex('#ffc23d'), 0.25); if (this.flash > 0) S.tint(this.flashC || WHITE, 0.85); return S.show();
  }
}
/* 차례 표시에 쓰는 얼굴: 발밑 기준 가운데와 크기 */
const FACE = { blade: [3, -56, 34], warden: [2, -53, 32], elem: [2, -52, 30], zealot: [9, -52, 32], shield: [3, -54, 32], priest: [5, -72, 44], abbot: [3, -134, 64] };
function face(id) { const P = new Puppet(id); P.t = 0; P.w = 0; let cv; for (let i = 0; i < 40; i++) cv = P.draw(1 / 30); const [x, y, s] = FACE[id], c = mkCanvas(96, 96), g = c.getContext('2d'), X = P.box[2] + x - s / 2, Y = P.box[3] + y - s / 2; g.imageSmoothingEnabled = false; if (!P.foe) { g.translate(96, 0); g.scale(-1, 1); } g.drawImage(cv, X, Y, s, s, 0, 0, 96, 96); return c.toDataURL(); }
/* 속성 표시: 9×9 */
const ICON = {
  blood: ['....r....', '...rr....', '...rRr...', '..rRRr...', '..rRRRr..', '.rRPRRRr.', '.rRPRRRr.', '.rRRRRRr.', '..rrrrr..'], toll: ['....g....', '...ggg...', '..gYgGg..', '..gYgGg..', '..gYgGg..', '.gYggGGg.', '.gggggggg', '....G....', '.........'], ember: ['....f....', '...ff....', '...fF.f..', '.f.fFff..', '.ffFFFf..', 'ffFYYFff.', 'fFFYYYFf.', '.fFYYFf..', '..ffff...'],
  ward: ['sssssssss', 'sSSSSSSWs', 'sSSSSSWSs', 'sSSSSSSSs', 'sSSSSSSSs', '.sSSSSSs.', '..sSSSs..', '...sSs...', '....s....'], mend: ['..hhhh...', '..hHHh...', '..hHHh...', 'hhhHHhhh.', 'hHHHHHHh.', 'hHHHHHHh.', 'hhhHHhhh.', '..hHHh...', '..hhhh...'],
  sword: ['.......ww', '......wW.', '.....wW..', '....wW...', 'g..wW....', '.gwW.....', '..gg.....', '.b.g.....', 'b........'], blunt: ['..sssss..', '.sSSSSSs.', '.sSSSSSs.', '.sSSSSSs.', '..sssss..', '....b....', '....b....', '....b....', '....b....'],
  fire: ['....f....', '...ff....', '...fF.f..', '.f.fFff..', '.ffFFFf..', 'ffFYYFff.', 'fFFYYYFf.', '.fFYYFf..', '..ffff...'], ice: ['....i....', '.i..I..i.', '..i.I.i..', '...iIi...', 'iIIIWIIIi', '...iIi...', '..i.I.i..', '.i..I..i.', '....i....'], bolt: ['.....yy..', '....yY...', '...yY....', '..yYYYy..', '....Yy...', '...yY....', '..yY.....', '.yY......', '.y.......'],
};
const IPAL = { r: '#8a1230', R: '#e8304e', P: '#ffb0b8', G: '#b07a2c', w: '#c9f7ff', W: '#ffffff', g: '#ffdf8a', b: '#86583a', s: '#7c839c', S: '#d5dcef', f: '#ff5a1f', F: '#ffb52e', Y: '#fff2b0', i: '#4fb7ff', I: '#b8ecff', y: '#ffc23d', h: '#1f7a4a', H: '#b8ffc8' };
function icon(k) { const c = mkCanvas(9, 9), g = c.getContext('2d'); ICON[k].forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = k === 'bolt' && ch === 'Y' ? '#fff6c0' : IPAL[ch]; g.fillRect(x, y, 1, 1); } })); return c.toDataURL(); }
