/* 파수꾼 그림: 큰 방패와 철퇴, 상아빛 망토. 마검사와 같은 뼈대 규칙(발 기준, 오른쪽 보기)을 쓴다. sa는 방패 기울기 */
'use strict';
const WM = { plate: mat('#343a52', '#6f7a9c', '#cdd8f0'), dark: mat('#161a2c', '#2b3350', '#4d5a80'), cape: mat('#8f8790', '#d9d2cc', '#fffaf0'), face: mat('#24446e', '#2f6a9c', '#5fb4dc'), trim: mat('#8a90ac', '#dfe6f6', '#ffffff') };
const W0 = { hx: 0, hy: 0, lean: 4, hd: 0, f1: [7, 0], f2: [-6, 0], h1: [-7, 7], h2: [9, 8], sw: 128, sa: 0 };
const wpose = o => Object.assign({}, W0, o);
const W_SWING0 = wpose({ hx: -2, hy: 2, lean: -10, f1: [6, 0], f2: [-8, 0], h1: [-7, -8], h2: [7, 7], sw: -128 }), W_SWING1 = wpose({ hx: 5, hy: 4, lean: 24, hd: 4, f1: [13, 0], f2: [-9, 0], h1: [10, 4], h2: [-4, 7], sw: 40, sa: -20 });
const W_BASH0 = wpose({ hx: -3, hy: 4, lean: -4, f1: [6, 0], f2: [-9, 0], h1: [-8, 5], h2: [3, 7], sw: 150 }), W_BASH1 = wpose({ hx: 8, hy: 4, lean: 26, f1: [16, 0], f2: [-11, 0], h1: [-9, 3], h2: [12, 3], sw: 170, sa: 10 });
const W_SLAM0 = wpose({ hx: -2, hy: -1, lean: -16, hd: -6, f1: [7, 0], f2: [-8, 0], h1: [-3, -11], h2: [7, 4], sw: -112 }), W_SLAM1 = wpose({ hx: 7, hy: 7, lean: 40, hd: 8, f1: [15, 0], f2: [-12, 0], h1: [9, 7], h2: [-5, 5], sw: 38, sa: -30 });
const WPOSES = {
  idle: t => { const b = Math.sin(t * 2.2); return wpose({ hy: 0.8 + b * 0.6, h1: [-7, 7 + b * 0.5] }); },
  run: t => { const p = t * 12.5, s = Math.sin(p), c = Math.cos(p); return wpose({ hy: 1.5 - Math.abs(c) * 2, lean: 17, hd: 4, f1: [c * 10, -Math.max(0, s) * 7], f2: [-c * 10 - 1, -Math.max(0, -s) * 7], h1: [-8, 5 + s], h2: [9, 7 - Math.abs(c)], sw: 142 + s * 5, sa: 6 }); },
  jump: () => wpose({ hy: -1, lean: 8, hd: -6, f1: [7, -7], f2: [-4, -1], h1: [-8, 2], h2: [8, 3], sw: 120 }),
  fall: () => wpose({ lean: 12, hd: 6, f1: [7, -5], f2: [-6, -8], h1: [-9, -3], h2: [9, 5], sw: 200 }),
  guard: (t, go) => { const s = go ? Math.sin(t * 11) : 0; return wpose({ hx: -1, hy: 5, lean: 13, hd: 6, f1: [9 + s * 4, -Math.max(0, s) * 3], f2: [-8 - s * 4, -Math.max(0, -s) * 3], h1: [-8, 5], h2: [11, 6], sw: 160 }); },
  atk0: t => keyPose([[0, W_SWING0], [0.1, W_SWING0], [0.13, W_SWING1], [0.28, W_SWING1], [0.42, W0]], t),
  atk1: t => keyPose([[0, W_BASH0], [0.07, W_BASH0], [0.1, W_BASH1], [0.24, W_BASH1], [0.4, W0]], t),
  atk2: t => keyPose([[0, W_SLAM0], [0.2, W_SLAM0], [0.24, W_SLAM1], [0.48, W_SLAM1], [0.66, W0]], t),
  air: t => keyPose([[0, wpose({ ...W_SLAM0, f1: [7, -7], f2: [-5, -4] })], [0.07, wpose({ ...W_SLAM0, f1: [7, -7], f2: [-5, -4] })], [0.11, wpose({ ...W_SWING1, hy: 0, f1: [8, -6], f2: [-8, -7] })], [0.34, wpose({ ...W_SWING1, hy: 0, f1: [7, -5], f2: [-7, -8] })]], t),
  cast: t => keyPose([[0, W_SLAM0], [0.13, wpose({ ...W_SLAM0, h2: [6, -8], hy: -2 })], [0.17, wpose({ hx: 2, hy: 9, lean: 18, hd: 12, f1: [10, 0], f2: [-10, 0], h1: [-8, 4], h2: [10, 9], sw: 170 })], [0.42, wpose({ hx: 2, hy: 9, lean: 18, hd: 10, f1: [10, 0], f2: [-10, 0], h1: [-8, 4], h2: [10, 9], sw: 170 })], [0.55, W0]], t),
  hurt: () => wpose({ hx: -4, hy: 3, lean: -20, hd: -12, f1: [8, -2], f2: [-6, 0], h1: [-9, 1], h2: [6, 9], sw: 120, sa: 24 }),
  heal: t => wpose({ hy: 7, lean: 10, hd: -8, f1: [8, 0], f2: [-8, 0], h1: [5, -5 + Math.sin(t * 9)], h2: [10, 7], sw: 300 }),
  dead: t => keyPose([[0, wpose({ hx: -4, hy: 3, lean: -20, sw: 110 })], [0.4, wpose({ hy: 9, lean: 32, hd: 26, f1: [7, 0], f2: [-9, 0], h1: [6, 7], h2: [11, 6], sw: 80, sa: 20 })]], t),
};
function drawWarden(R, p, tails, o = {}) {
  R.clear(); const ox = 56, oy = 70, hx = ox + p.hx, hy = oy - 15 + p.hy, a = rad(p.lean), nx = hx + Math.sin(a) * 12, ny = hy - Math.cos(a) * 12, sx = nx - Math.sin(a) * 1.5, sy = ny + 2;
  const dim = m => [m[0], m[0], m[1]];
  const leg = (f, back) => { const x = hx + (back ? -1.8 : 1.8), fy = oy + f[1] - 1, j = ik(x, hy, ox + f[0], fy - 1.5, 7.8, 7.8, -1), m = back ? dim(WM.dark) : WM.dark, g = back ? dim(WM.plate) : WM.plate; R.limb(x, hy, 3.3, j[0], j[1], 2.8, m); R.limb(j[0], j[1], 2.8, j[2], j[3], 2.3, g); R.limb(j[2] - 0.8, j[3] + 0.6, 1.9, j[2] + 3.4, j[3] + 1, 1.5, g); };
  const chain = (c, r0, r1, m) => { for (let i = 0; i < c.length - 1; i++) { const t = i / (c.length - 1), u = (i + 1) / (c.length - 1); R.limb(ox + c[i][0], oy + c[i][1], lerp(r0, r1, t), ox + c[i + 1][0], oy + c[i + 1][1], lerp(r0, r1, u), m); } };
  if (tails) chain(tails.coat, 3.2, 4.8, WM.cape);
  leg(p.f2, true); leg(p.f1, false);
  // 몸통: 흉갑과 허리띠
  R.limb(hx, hy - 0.5, 4, nx, ny + 3, 5.2, WM.plate); R.limb(hx - 3, hy, 1.3, hx + 3.2, hy, 1.3, WM.dark); R.limb(hx + 1, hy + 1, 1.8, hx + 1.5, hy + 6, 1.4, WM.cape);
  // 투구: 눈구멍만 빛난다
  const hh = rad(p.lean * 0.4 + p.hd), qx = nx + Math.sin(hh) * 5 + 0.6, qy = ny - Math.cos(hh) * 4.6;
  if (tails) chain(tails.hair, 2.1, 1.1, WM.face);
  R.ell(qx, qy - 0.4, 4.6, 5.4, WM.plate); R.rect(qx - 4, qy + 1, 9, 4, WM.plate[1]); R.rect(qx - 4, qy + 1, 2, 4, WM.plate[0]); R.rect(qx, qy - 1, 5, 2, OUT); R.rect(qx + 1.4, qy - 5, 1, 10, WM.trim[1]); R.rect(qx + 2, qy - 1, 2, 1, o.eye || CY);
  R.ell(sx - 1, sy, 4, 3.6, WM.plate);
  // 방패: 푸른 바탕에 흰 테와 십자
  const k = ik(sx + 1, sy, sx + p.h2[0], sy + p.h2[1], 6.4, 6.4, 1), t = rad(p.sa || 0), c = Math.cos(t), s = Math.sin(t), bx = k[2], by = k[3], pt = (u, v) => [bx + c * u - s * v, by + s * u + c * v];
  const board = (m, e) => R.poly([...pt(-6 + e, -13 + e), ...pt(6 - e, -13 + e), ...pt(6.5 - e, 3), ...pt(3, 10 - e), ...pt(0, 14 - e * 1.4), ...pt(-3, 10 - e), ...pt(-6.5 + e, 3)], m);
  board((x, y) => (c * (x - bx) + s * (y - by) > 3 ? WM.trim[2] : WM.trim[1]), 0); board((x, y) => { const u = c * (x - bx) + s * (y - by), v = -s * (x - bx) + c * (y - by); return Math.abs(u) < 1 || Math.abs(v + 4) < 1 ? (o.lit ? WHITE : WM.trim[1]) : u > 2 ? WM.face[2] : u < -2 ? WM.face[0] : WM.face[1]; }, 1.8);
  // 철퇴 든 팔
  const j = ik(sx, sy, sx + p.h1[0], sy + p.h1[1], 6.2, 6.2, 1), w = rad(p.sw), cx = Math.cos(w), cy = Math.sin(w), L = 17, tx = j[2] + cx * L, ty = j[3] + cy * L;
  R.limb(j[2] - cx * 3, j[3] - cy * 3, 1, tx, ty, 1.1, M.wood); R.ell(tx, ty, 4.4, 4.4, o.edge || WM.plate); for (let i = 0; i < 6; i++) { const q = i / 6 * 6.283 + w; R.limb(tx + Math.cos(q) * 3, ty + Math.sin(q) * 3, 1.1, tx + Math.cos(q) * 6, ty + Math.sin(q) * 6, 0.6, o.edge || WM.trim); }
  R.limb(sx, sy, 2.9, j[0], j[1], 2.4, WM.dark); R.limb(j[0], j[1], 2.5, j[2], j[3], 2, WM.plate); R.ell(j[2], j[3], 2, 2, WM.dark);
  o.anchor = { neck: [nx - ox - 1, ny - oy + 0.5], waist: [nx - ox - 4, ny - oy + 2.5], hair: [qx - ox - 1.5, qy - oy - 5.4], tip: [tx - ox, ty - oy], hand: [j[2] - ox, j[3] - oy] };
  R.finish(o.out || OUT, RIM, 0.35);
}
