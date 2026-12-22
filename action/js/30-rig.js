/* 캐릭터 그림: 뼈대 자세를 픽셀로 찍는다. 모두 오른쪽을 보고 그리고, 왼쪽은 뒤집어 놓는다. */
'use strict';
const OUT = hex('#08070d'), RIM = hex('#9fb4e8'), WARN = hex('#ffb52e'), WHITE = hex('#ffffff');
const M = {
  coat: mat('#17152b', '#2b2850', '#4d4a86'), pants: mat('#0f0e1c', '#1f1d38', '#35325c'), boot: mat('#0b0a14', '#191727', '#3b3752'),
  skin: mat('#a57f86', '#e3bfb8', '#fff0e4'), hair: mat('#7f88b5', '#c9d2ee', '#ffffff'), scarf: mat('#78102f', '#cf1f48', '#ff5c76'), gold: mat('#6b4320', '#c08a3a', '#ffdf8a'),
  blade: mat('#4fb7d6', '#c9f7ff', '#ffffff'), steel: mat('#3a3d52', '#7c839c', '#d5dcef'),
  robe: mat('#2a1a22', '#4b2d35', '#77494a'), hood: mat('#1c1118', '#3a222b', '#633b40'), rag: mat('#4a3a34', '#7d6655', '#b39a7a'), flesh: mat('#5b4a55', '#8d7680', '#c2a9a8'), wood: mat('#2c1b17', '#553526', '#86583a'),
  stone: mat('#2b3040', '#525c74', '#9aa8c4'), bone: mat('#7a6a5e', '#c4b396', '#f3e8c8'), fur: mat('#1d1720', '#3a2c37', '#5f4a54'), shield: mat('#2c2e3d', '#565b74', '#98a0ba'),
  priest: mat('#5a1d22', '#9b3530', '#d9694a'), ivory: mat('#8c7a66', '#d6c5a2', '#fff6da'), bell: mat('#4d2f17', '#a06c2a', '#f3c765'),
  abbot: mat('#0c0a14', '#1b1729', '#3a3152'), stole: mat('#5a3f16', '#b98a34', '#ffe08c'),
};
const EYE = hex('#ffc23d'), CY = hex('#7df3ff'), FL = [hex('#ff6a1f'), hex('#ffb52e'), hex('#fff2b0')];

/* ---------- 마검사 ---------- */
const P0 = { hx: 0, hy: 0, lean: 6, hd: 0, f1: [5, 0], f2: [-5, 0], h1: [-5, 8], h2: [5, 6], sw: 158 };
const pose = o => Object.assign({}, P0, o);
const A_DOWN0 = pose({ hx: -2, hy: 1, lean: -12, f1: [5, 0], f2: [-7, 0], h1: [-5, -7], h2: [7, 2], sw: -140 });
const A_DOWN1 = pose({ hx: 5, hy: 4, lean: 30, hd: 4, f1: [14, 0], f2: [-9, 0], h1: [9, 5], h2: [-7, 3], sw: 48 });
const A_UP0 = pose({ hx: 2, hy: 5, lean: 26, f1: [9, 0], f2: [-8, 0], h1: [-4, 9], h2: [3, 5], sw: 150 });
const A_UP1 = pose({ hx: 6, hy: -1, lean: -2, hd: -8, f1: [11, 0], f2: [-5, -1], h1: [8, -7], h2: [-7, 5], sw: -62 });
const A_BIG0 = pose({ hx: -4, hy: 5, lean: 4, f1: [6, 0], f2: [-10, 0], h1: [-9, 1], h2: [8, 0], sw: 186 });
const A_BIG1 = pose({ hx: 9, hy: 6, lean: 38, hd: 8, f1: [19, 0], f2: [-13, 0], h1: [10, 2], h2: [-9, -2], sw: 6 });
const POSES = {
  idle: t => { const b = Math.sin(t * 2.6); return pose({ hy: 0.8 + b * 0.7, lean: 6 + b, h1: [-5, 8 + b * 0.5], sw: 156 + b * 2 }); },
  run: t => {
    const p = t * 15, s = Math.sin(p), c = Math.cos(p);
    return pose({ hy: 1.5 - Math.abs(c) * 2.4, lean: 25, hd: 6, f1: [c * 11 - 1, -Math.max(0, s) * 8], f2: [-c * 11 - 1, -Math.max(0, -s) * 8], h1: [-8, 4 + s * 1.2], h2: [3 - c * 5, 5 - Math.abs(c) * 2], sw: 176 + s * 4 });
  },
  jump: () => pose({ hy: -1, lean: 10, hd: -8, f1: [6, -8], f2: [-4, -1], h1: [-8, 2], h2: [6, -5], sw: 150 }),
  fall: () => pose({ hy: 0, lean: 14, hd: 6, f1: [6, -5], f2: [-6, -9], h1: [-8, -3], h2: [7, -4], sw: 200 }),
  dash: () => pose({ hx: 4, hy: 6, lean: 62, hd: 20, f1: [-6, -3], f2: [-15, -2], h1: [-9, 0], h2: [-7, 2], sw: 184 }),
  atk0: t => keyPose([[0, A_DOWN0], [0.055, A_DOWN0], [0.085, A_DOWN1], [0.2, A_DOWN1], [0.34, pose({ hx: 2, hy: 2, f1: [8, 0] })]], t),
  atk1: t => keyPose([[0, A_UP0], [0.045, A_UP0], [0.08, A_UP1], [0.2, A_UP1], [0.34, pose({ hx: 2, hy: 1, f1: [7, 0] })]], t),
  atk2: t => keyPose([[0, A_BIG0], [0.12, A_BIG0], [0.15, A_BIG1], [0.32, A_BIG1], [0.5, pose({ hx: 3, hy: 3, f1: [8, 0] })]], t),
  air: t => keyPose([[0, pose({ ...A_DOWN0, f1: [6, -8], f2: [-5, -4] })], [0.05, pose({ ...A_DOWN0, f1: [6, -8], f2: [-5, -4] })], [0.08, pose({ ...A_DOWN1, hy: 0, f1: [8, -6], f2: [-8, -7] })], [0.28, pose({ ...A_DOWN1, hy: 0, f1: [6, -5], f2: [-7, -8] })]], t),
  cast: t => keyPose([[0, pose({ hx: -3, hy: 4, lean: -10, h1: [-9, -4], h2: [-3, 4], sw: -165, f2: [-9, 0] })], [0.13, pose({ hx: -4, hy: 5, lean: -14, h1: [-9, -5], h2: [-3, 4], sw: -165, f2: [-9, 0] })], [0.17, pose({ ...A_BIG1, sw: 12 })], [0.42, pose({ ...A_BIG1, sw: 14 })], [0.55, P0]], t),
  hurt: () => pose({ hx: -4, hy: 3, lean: -26, hd: -14, f1: [7, -2], f2: [-5, 0], h1: [7, -3], h2: [8, 0], sw: 110 }),
  heal: t => pose({ hy: 7, lean: 14, hd: 14, f1: [7, 0], f2: [-8, 0], h1: [-4, 8], h2: [6, -3 + Math.sin(t * 9)], sw: 172 }),
  dead: t => keyPose([[0, pose({ hx: -4, hy: 3, lean: -26, h1: [7, -3], sw: 110 })], [0.35, pose({ hy: 9, lean: 34, hd: 26, f1: [6, 0], f2: [-9, 0], h1: [6, 5], h2: [5, 8], sw: 88 })]], t),
};
/* tails: 목도리 · 옷자락 사슬(발 기준, 오른쪽 보기 좌표) */
function drawHero(R, p, tails, o = {}) {
  R.clear(); const ox = 56, oy = 70;
  const hx = ox + p.hx, hy = oy - 15 + p.hy, a = rad(p.lean), nx = hx + Math.sin(a) * 11, ny = hy - Math.cos(a) * 11;
  const sx = nx - Math.sin(a) * 1.5, sy = ny + Math.cos(a) * 1.5 + 0.5;
  const leg = (f, back) => {
    const fx = ox + f[0], fy = oy + f[1] - 1, j = ik(hx + (back ? -1.2 : 1.2), hy, fx, fy - 1.5, 7.6, 7.6, -1), m = back ? [M.pants[0], M.pants[0], M.pants[1]] : M.pants;
    R.limb(hx + (back ? -1.2 : 1.2), hy, 2.7, j[0], j[1], 2.1, m); R.limb(j[0], j[1], 2.2, j[2], j[3], 1.8, back ? [M.boot[0], M.boot[0], M.boot[1]] : M.boot); R.limb(j[2] - 0.6, j[3] + 0.8, 1.6, j[2] + 3, j[3] + 1.1, 1.2, back ? M.boot[0] : M.boot);
  };
  const arm = (h, back) => {
    const j = ik(sx, sy, sx + h[0], sy + h[1], 5.6, 5.6, 1), m = back ? [M.coat[0], M.coat[0], M.coat[1]] : M.coat;
    R.limb(sx, sy, 2.3, j[0], j[1], 1.9, m); R.limb(j[0], j[1], 1.9, j[2], j[3], 1.5, m); R.ell(j[2], j[3], 1.6, 1.6, back ? M.skin[0] : M.boot); return j;
  };
  const chain = (c, r0, r1, m) => { for (let i = 0; i < c.length - 1; i++) { const t = i / (c.length - 1), u = (i + 1) / (c.length - 1); R.limb(ox + c[i][0], oy + c[i][1], lerp(r0, r1, t), ox + c[i + 1][0], oy + c[i + 1][1], lerp(r0, r1, u), m); } };
  if (tails) chain(tails.scarf2, 1.5, 0.8, [M.scarf[0], M.scarf[0], M.scarf[1]]);
  arm(p.h2, true); leg(p.f2, true);
  if (tails) { chain(tails.coat, 3.4, 2.4, [M.coat[0], M.coat[0], M.coat[1]]); }
  leg(p.f1, false);
  // 몸통
  R.limb(hx, hy, 3.1, nx, ny + 2, 3.7, M.coat); R.limb(hx - 2.4, hy - 1, 0.9, hx + 2.6, hy - 1, 0.9, M.gold);
  R.px(hx + 1.5 + Math.sin(a) * 4, hy - Math.cos(a) * 5, M.gold[2]); R.px(hx + 1.8 + Math.sin(a) * 7, hy - Math.cos(a) * 8, M.gold[1]);
  // 머리
  const hh = rad(p.lean * 0.45 + p.hd), qx = nx + Math.sin(hh) * 4.6 + 0.6, qy = ny - Math.cos(hh) * 4.6;
  if (tails) chain(tails.hair, 2.4, 0.9, M.hair);
  R.ell(qx + 0.6, qy + 0.6, 3.6, 3.9, M.skin);
  R.rect(qx + 1, qy + 1.6, 3, 2.4, M.boot[1]); R.rect(qx, qy + 2, 4, 1, M.boot[2]); // 가면
  R.poly([qx - 5, qy + 1.5, qx - 4.6, qy - 3, qx - 1, qy - 5.6, qx + 3.4, qy - 4.6, qx + 5.4, qy - 1.6, qx + 3, qy - 2, qx + 2, qy - 0.4, qx + 0.6, qy - 1.6, qx - 0.6, qy + 1.6, qx - 1.6, qy + 4, qx - 4, qy + 4], (x, y) => (y < qy - 3.2 ? M.hair[2] : x < qx - 3 ? M.hair[0] : M.hair[1]));
  R.px(qx + 3, qy + 0.2, o.eye || CY); R.px(qx + 2, qy + 0.2, o.eye || hex('#2a6f9a'));
  // 목도리
  R.limb(nx - 2.6, ny + 0.6, 1.9, nx + 2.8, ny + 0.2, 1.9, M.scarf);
  if (tails) chain(tails.scarf, 2.2, 1, M.scarf);
  // 칼과 칼 든 팔
  const j = ik(sx, sy, sx + p.h1[0], sy + p.h1[1], 5.6, 5.6, 1), s = rad(p.sw), cx = Math.cos(s), cy = Math.sin(s), L = o.blade || 24;
  R.limb(j[2] + cx * 3, j[3] + cy * 3, 1.7, j[2] + cx * L, j[3] + cy * L, 0.7, o.edge || M.blade[0]); R.limb(j[2] + cx * 3, j[3] + cy * 3, 0.7, j[2] + cx * (L - 1), j[3] + cy * (L - 1), 0.6, o.core || WHITE);
  R.limb(j[2] - cx * 3, j[3] - cy * 3, 0.9, j[2] + cx * 2, j[3] + cy * 2, 0.9, M.boot[2]); R.limb(j[2] + cx * 2.4 - cy * 2.6, j[3] + cy * 2.4 + cx * 2.6, 0.9, j[2] + cx * 2.4 + cy * 2.6, j[3] + cy * 2.4 - cx * 2.6, 0.9, M.gold);
  arm(p.h1, false);
  o.anchor = { neck: [nx - ox - 1, ny - oy + 0.5], waist: [hx - ox - 1.5, hy - oy], hair: [qx - ox - 3.6, qy - oy - 0.5], tip: [j[2] + cx * L - ox, j[3] + cy * L - oy], hand: [j[2] - ox, j[3] - oy] };
  R.finish(o.out || OUT, RIM, 0.35);
}

/* ---------- 적 ---------- */
/* st: { s 상태, t 상태 시간, k 진행 0~1, w 걷기 위상, out 테두리 } */
const strikeK = (st, back, fwd) => st.s === 'wind' ? lerp(0, back, Math.min(1, st.k * 1.6)) : st.s === 'hit' ? fwd : st.s === 'rest' ? lerp(fwd, 0, clamp(st.k * 1.3 - 0.3, 0, 1)) : 0;
const DRAW = {
  zealot(R, st) {
    const ox = 48, oy = 68, w = Math.sin(st.w * 9), hurt = st.s === 'hurt' || st.s === 'broken', arm = st.s === 'wind' ? lerp(20, -150, Math.min(1, st.k * 1.7)) : st.s === 'hit' ? 62 : st.s === 'rest' ? lerp(62, 20, st.k) : 20 + w * 6;
    const lean = hurt ? -7 : st.s === 'wind' ? -4 : st.s === 'hit' || st.s === 'rest' ? 9 : 3, dy = st.s === 'broken' ? 9 : Math.abs(w) * 1.2, nx = ox + lean, ny = oy - 26 + dy;
    R.limb(ox - 3 + w * 4, oy - 8, 2, ox - 3 + w * 5, oy - 1.5, 1.7, M.flesh); R.limb(ox + 3 - w * 4, oy - 8, 2, ox + 4 - w * 5, oy - 1.5, 1.7, M.flesh);
    R.cloth(nx, ny, 4, ox - 1, oy - 4, 8.5, M.robe, { ph: st.w * 5, torn: 1 });
    R.limb(ox + lean * 0.4 - 5, oy - 15 + dy * 0.6, 1, ox + lean * 0.4 + 5, oy - 14 + dy * 0.6, 1, M.rag); R.limb(ox + 2 + lean * 0.4, oy - 14 + dy, 1, ox + 2, oy - 7, 0.7, M.rag);
    R.ell(nx + 1, ny - 4, 5.4, 6, M.hood); R.poly([nx - 4, ny - 6, nx - 5, ny - 13, nx + 2, ny - 9], M.hood[1]); R.ell(nx + 2.6, ny - 3.4, 3, 3.6, OUT);
    if (st.s !== 'broken') { R.px(nx + 2, ny - 4, EYE); R.px(nx + 4, ny - 4, EYE); }
    const a = rad(arm), hx = nx + 1 + Math.cos(a) * 8, hy = ny + 3 + Math.sin(a) * 8, b = a - 0.35, c = Math.cos(b), s = Math.sin(b);
    R.limb(hx - c * 6, hy - s * 6, 1, hx + c * 14, hy + s * 14, 1, M.wood);
    const ax = hx + c * 12, ay = hy + s * 12; R.poly([ax - s * -1, ay + c * -1, ax + c * 5 - s * -3, ay + s * 5 + c * -3, ax + c * 5 - s * 8, ay + s * 5 + c * 8, ax - c * 5 - s * 8, ay - s * 5 + c * 8, ax - c * 3, ay - s * 3], (x, y) => ((x + y) % 5 === 0 ? M.steel[2] : M.steel[1]));
    R.limb(nx, ny + 3, 2.6, hx, hy, 2, M.robe); R.ell(hx, hy, 1.9, 1.9, M.flesh);
  },
  hound(R, st) {
    const ox = 48, oy = 68, r = st.s === 'walk' ? st.w * 11 : 0, air = st.s === 'hit', cr = st.s === 'wind' ? Math.min(1, st.k * 2) * 5 : st.s === 'broken' ? 7 : 0, by = oy - 12 + cr + Math.sin(r) * 1.3, sw = st.s === 'wind' ? -3 : air ? 5 : 0;
    const leg = (x, ph, back) => { const s = Math.sin(r + ph), fx = x + (air ? (x > ox ? 9 : -9) : s * 6), fy = oy - 1.5 - (air ? 5 : Math.max(0, Math.cos(r + ph)) * 4 * (r ? 1 : 0)), j = ik(x, by + 1, fx, fy, 6, 6, x > ox ? 1 : -1); const m = back ? [M.fur[0], M.fur[0], M.fur[1]] : M.fur; R.limb(x, by + 1, 2.4, j[0], j[1], 1.5, m); R.limb(j[0], j[1], 1.4, j[2], j[3], 1, back ? M.bone[0] : M.bone); };
    leg(ox + 8 + sw, 2.2, 1); leg(ox - 7, 0.6, 1);
    R.limb(ox - 9, by - 1, 1.4, ox - 17, by - 5 + Math.sin(st.w * 14) * 2, 0.7, M.fur);
    R.limb(ox - 7, by, 3.6, ox + 2 + sw, by - 1, 3.6, M.fur); R.limb(ox + 2 + sw, by - 1, 4.2, ox + 8 + sw, by - 2, 4.6, M.fur);
    for (let i = 0; i < 4; i++) R.limb(ox - 3 + i * 3 + sw * 0.6, by - 2, 0.5, ox - 4 + i * 3 + sw * 0.6, by + 2.4, 0.5, M.bone[1]);
    leg(ox + 7 + sw, 0, 0); leg(ox - 8, 3.2, 0);
    const hx = ox + 14 + sw * 1.4, hy = by - 5 + (air ? 1 : 0) + (st.s === 'broken' ? 5 : 0), op = st.s === 'wind' || air ? 3 : 0.8;
    R.limb(ox + 8 + sw, by - 3, 3.2, hx, hy, 3, M.fur); R.limb(hx, hy, 3.2, hx + 7, hy + 0.6, 1.7, M.bone); R.limb(hx + 1, hy + 2 + op * 0.4, 1.3, hx + 6, hy + 2 + op, 0.9, M.bone);
    R.poly([hx - 3, hy - 2, hx - 5, hy - 8, hx + 1, hy - 3], M.fur[1]); if (st.s !== 'broken') { R.px(hx + 2, hy - 1, EYE); R.px(hx + 3, hy - 1, FL[0]); }
  },
  gargoyle(R, st) {
    const ox = 48, oy = 68, br = st.s === 'broken', dive = st.s === 'hit', down = br || st.s === 'rest', wind = st.s === 'wind', ln = dive ? 9 : wind ? -4 : down ? 5 : 3, by = oy - 11 + (down ? 2 : 0), nx = ox + ln, ny = by - 9, f = down ? 0.5 : dive ? -0.9 : wind ? -1 : Math.sin(st.w * 11);
    const wing = (bx, m, k) => { const wx = bx - 11 - (dive ? 4 : 0), wy = ny - 2 + f * 12 * k, tx = bx - 24, ty = ny + 4 + f * 17 * k; R.poly([bx, ny, wx, wy, tx, ty, tx + 4, ty + 9, tx + 9, ty + 5 - f * 2, wx + 2, wy + 13, bx - 4, ny + 11, bx, ny + 8], (x, y) => ((x + y * 2) % 11 === 0 ? m[0] : m[1])); R.limb(bx, ny, 1.3, wx, wy, 1.1, m); R.limb(wx, wy, 1.1, tx, ty, 0.7, m); };
    const G = M.stone, D = [G[0], G[0], G[1]]; wing(nx + 5, D, 0.9); R.limb(ox - 6, by, 1.6, ox - 14, by + 5 + Math.sin(st.w * 6) * 2, 0.8, G); R.poly([ox - 14, by + 2, ox - 19, by + 6, ox - 13, by + 8], G[1]);
    for (const [x, m] of [[ox + 1, D], [ox - 4, G]]) { const fx = x + (dive ? 9 : down ? 1 : 3), fy = dive ? by + 6 : oy - 2; R.limb(x, by, 3, x - 2, (by + fy) / 2 + 1, 2.2, m); R.limb(x - 2, (by + fy) / 2 + 1, 2, fx, fy, 1.5, m); R.limb(fx, fy, 1.3, fx + 4, fy + 0.6, 0.7, M.bone); }
    R.limb(ox - 2, by, 4.6, nx, ny + 2, 5.6, G); R.limb(nx - 2, ny + 1, 1, nx - 1, ny + 7, 0.7, G[0]);
    const a = down ? 7 : dive ? 11 : 6, hy = ny + (down ? 11 : dive ? 7 : wind ? -3 : 7); R.limb(nx + 1, ny + 2, 2.4, nx + a, hy, 1.9, G); for (const k of [-1, 1]) R.limb(nx + a, hy, 1, nx + a + 4, hy + k * 1.6 + 1, 0.6, M.bone);
    const qx = nx + 4, qy = ny - 5 + (br ? 4 : 0); R.poly([qx - 3, qy - 2, qx - 7, qy - 9, qx - 1, qy - 4], M.bone[1]); R.ell(qx, qy, 4.4, 4.2, G); R.limb(qx + 2, qy + 1.6, 2.2, qx + 6, qy + 2.2, 1.4, G); R.poly([qx + 1, qy - 3, qx + 1, qy - 10, qx + 4, qy - 3], M.bone[2]); R.rect(qx + 4, qy + 3, 3, 1, M.bone[2]); if (!br) R.rect(qx + 2, qy - 1, 2, 1, EYE);
    wing(nx - 2, G, 1);
  },
  shield(R, st) {
    const ox = 48, oy = 68, w = Math.sin(st.w * 7), br = st.s === 'broken', dy = br ? 7 : Math.abs(w), sh = st.s === 'wind' ? -5 : st.s === 'hit' ? 13 : st.s === 'rest' ? lerp(13, 0, st.k) : 0, nx = ox + (br ? -5 : sh * 0.35), ny = oy - 29 + dy;
    R.limb(ox - 4 + w * 3, oy - 8, 2.8, ox - 4 + w * 4, oy - 2, 2.4, M.steel); R.limb(ox + 4 - w * 3, oy - 8, 2.8, ox + 5 - w * 4, oy - 2, 2.4, M.steel);
    R.cloth(nx, ny + 2, 6.5, ox, oy - 5, 9.5, M.robe, { ph: 1, folds: 6 }); R.cloth(nx + 1, ny + 7, 2.6, ox + 1, oy - 7, 3.4, M.ivory, { folds: 2 }); R.rect(ox + 1, oy - 18 + dy, 1, 7, M.priest[1]); R.rect(ox - 1, oy - 16 + dy, 5, 1, M.priest[1]);
    R.ell(nx - 5, ny + 4, 4.4, 4, M.steel); R.ell(nx + 5, ny + 4, 4, 3.8, M.steel);
    R.ell(nx + 0.5, ny - 4, 5, 6.2, M.steel); R.rect(nx + 0.5, ny - 6, 6, 2, OUT); R.rect(nx + 3, ny - 9, 1, 11, M.steel[2]); if (!br) R.rect(nx + 3, ny - 6, 2, 1, EYE);
    const gx = ox + 11 + sh, gy = oy - 17 + (br ? 12 : dy * 0.5) - (st.s === 'wind' ? 3 : 0);
    if (br) { R.limb(gx - 8, oy - 3, 2, gx + 14, oy - 3, 2, M.shield); } else {
      R.poly([gx - 4, gy - 14, gx + 5, gy - 14, gx + 7, gy - 10, gx + 7, gy + 8, gx + 2, gy + 16, gx - 4, gy + 9], (x, y) => (x > gx + 4 ? M.shield[2] : x < gx - 2 ? M.shield[0] : M.shield[1]));
      R.ring(gx + 1.5, gy - 1, 4.5, 1.5, M.stole); R.rect(gx + 1, gy - 9, 1, 18, M.stole[1]); R.px(gx + 1, gy - 1, M.stole[2]);
    }
  },
  priest(R, st) {
    const ox = 48, oy = 68, br = st.s === 'broken', b = br ? 6 : -5 + Math.sin(st.w * 3) * 2, cast = st.s === 'wind' || st.s === 'hit', nx = ox + (cast ? -1 : 1), ny = oy - 30 + b;
    R.cloth(nx, ny, 3.6, ox - 4 + Math.sin(st.w * 3) * 2, oy - 2 + b, 7.5, M.priest, { ph: st.w * 4, torn: 1, curve: 2, folds: 6 });
    R.limb(nx - 2, ny + 2, 1, nx - 3, ny + 20, 1, M.stole); R.limb(nx + 3, ny + 2, 1, nx + 2, ny + 19, 1, M.stole);
    R.ell(nx + 1, ny - 4, 3.8, 4.4, M.ivory); R.rect(nx + 1, ny - 5, 2, 2, OUT); R.rect(nx + 4, ny - 5, 1, 2, OUT); R.rect(nx + 1, ny - 2, 4, 1, M.ivory[0]);
    if (!br) { R.px(nx + 2, ny - 4, FL[1]); R.px(nx + 4, ny - 4, FL[1]); }
    R.poly([nx - 4, ny - 7, nx - 2, ny - 15, nx + 1, ny - 20, nx + 5, ny - 14, nx + 5, ny - 7], (x, y) => (x > nx + 3 ? M.priest[2] : x === Math.round(nx + 1) || y > ny - 9 ? M.stole[1] : M.priest[1]));
    const hy = cast ? ny - 7 : ny + 6, hx = nx + (cast ? 9 : 8); R.limb(nx + 2, ny + 3, 2.2, hx, hy, 1.8, M.priest); R.ell(hx, hy, 1.6, 1.6, M.ivory);
    if (!br) { const top = hy - 13; R.limb(hx, hy + 14, 0.8, hx, top, 0.8, M.stole); R.limb(hx - 5, top + 1, 0.8, hx + 5, top + 1, 0.8, M.stole); for (const k of [-5, 0, 5]) { R.rect(hx + k, top - 3 - (k ? 0 : 2), 1, 4, M.ivory[2]); const f = (Math.sin(st.w * 20 + k) > 0 ? 1 : 0); R.ell(hx + k + 0.5, top - 5 - (k ? 0 : 2) - f * 0.5, 1.3 + (cast ? 1 : 0), 2 + (cast ? 1.6 : 0), FL[1]); R.px(hx + k, top - 5 - (k ? 0 : 2), FL[2]); } }
  },
  ringer(R, st) {
    const ox = 80, oy = 104, w = Math.sin(st.w * 5), br = st.s === 'broken', dy = br ? 10 : Math.abs(w) * 1.5, ln = st.s === 'hit' ? 12 : st.s === 'wind' ? -6 : 4, nx = ox + ln, ny = oy - 42 + dy;
    const leg = (x, d) => { R.limb(x, oy - 17, 5.5, x + d * 0.6, oy - 9, 5, M.flesh); R.limb(x + d * 0.6, oy - 9, 4.6, x + d, oy - 3, 4, M.rag); R.limb(x + d, oy - 2, 2.6, x + d + 6, oy - 2, 2.2, M.flesh); };
    leg(ox - 8, w * 5); leg(ox + 7, -w * 5);
    // 종을 든 뒤쪽 팔 뒤의 몸
    R.ell(ox + ln * 0.5, oy - 28 + dy, 15, 15, M.flesh); R.ell(nx - 3, ny + 5, 15.5, 11, M.flesh);
    R.cloth(ox + ln * 0.4, oy - 24 + dy, 14, ox, oy - 8, 14, M.robe, { folds: 7, torn: 1, ph: st.w * 3 });
    R.limb(ox - 13 + ln * 0.4, oy - 23 + dy, 1.8, ox + 14 + ln * 0.4, oy - 22 + dy, 1.8, M.rag);
    for (let i = 0; i < 6; i++) R.ell(nx - 14 + i * 5, ny + 2 + i * 3.4, 1.8, 1.4, M.steel);
    R.ell(nx + 11, ny - 1, 7, 7.5, M.hood); R.ell(nx + 13.5, ny + 1, 4.4, 5, M.rag); R.rect(nx + 11, ny - 1, 8, 2, OUT); if (!br) { R.rect(nx + 13, ny - 1, 1, 1, EYE); R.rect(nx + 16, ny - 1, 1, 1, EYE); }
    for (let i = 0; i < 4; i++) R.rect(nx + 11 + i * 2, ny + 4, 1, 2, M.bone[1]);
    let a; if (st.m === 'slam') a = st.s === 'wind' ? lerp(40, -118, Math.min(1, st.k * 1.5)) : st.s === 'hit' ? 58 : st.s === 'rest' ? lerp(58, 40, st.k) : 40; else a = st.s === 'wind' ? lerp(40, 172, Math.min(1, st.k * 1.5)) : st.s === 'hit' ? 8 : st.s === 'rest' ? lerp(8, 40, st.k) : 40 + w * 5; if (br) a = 70;
    const q = rad(a), hx = nx + 5 + Math.cos(q) * 17, hy = ny + 6 + Math.sin(q) * 17, bx = hx + Math.cos(q) * 13, by = hy + Math.sin(q) * 13;
    R.limb(nx + 5, ny + 6, 6, (nx + 5 + hx) / 2 + 1, (ny + 6 + hy) / 2 + 2, 5, M.flesh); R.limb((nx + 5 + hx) / 2 + 1, (ny + 6 + hy) / 2 + 2, 4.6, hx, hy, 4, M.flesh);
    R.limb(hx, hy, 1.4, bx, by, 1.4, M.wood);
    const c = Math.cos(q), s = Math.sin(q), pt = (u, v) => [bx + c * u - s * v, by + s * u + c * v]; // 종 모양 망치
    R.poly([...pt(-4, -4), ...pt(-2, -8), ...pt(8, -10), ...pt(14, -14), ...pt(15, 14), ...pt(8, 10), ...pt(-2, 8), ...pt(-4, 4)], (x, y) => { const v = -(x - bx) * s + (y - by) * c, u = (x - bx) * c + (y - by) * s; return Math.abs(u - 10) < 1 ? M.bell[0] : v * (c > 0 ? 1 : -1) < -5 ? M.bell[2] : v * (c > 0 ? 1 : -1) > 4 ? M.bell[0] : M.bell[1]; });
    R.ell(hx, hy, 3.6, 3.6, M.flesh);
  },
  lancer(R, st) { // 창 수도사: 몸은 뒤에 두고 창만 길게 나온다
    const ox = 60, oy = 68, w = Math.sin(st.w * 7), br = st.s === 'broken', dy = br ? 8 : Math.abs(w), k = strikeK(st, -11, 15), nx = ox + (br ? -5 : 2 + k * 0.45), ny = oy - 30 + dy;
    R.limb(ox - 4 + w * 3 - k * 0.3, oy - 9, 2.4, ox - 5 + w * 4 - k * 0.5, oy - 2, 2, M.boot); R.limb(ox + 4 - w * 3 + k * 0.3, oy - 9, 2.4, ox + 6 - w * 4 + k * 0.5, oy - 2, 2, M.boot);
    R.cloth(nx, ny + 1, 4.6, ox, oy - 6, 7.6, M.priest.map((c, i) => mixc(c, M.abbot[i], 0.45)), { ph: st.w * 3, torn: 1, folds: 6 }); R.limb(ox - 5 + k * 0.2, oy - 16 + dy, 1.2, ox + 5 + k * 0.2, oy - 15 + dy, 1.2, M.stole);
    R.ell(nx - 3, ny + 4, 4, 3.6, M.steel); R.ell(nx + 1, ny - 4, 4.6, 5.6, M.steel); R.poly([nx - 3, ny - 8, nx + 2, ny - 18, nx + 5, ny - 7], (x) => (x > nx + 2 ? M.steel[2] : M.steel[1])); R.rect(nx + 2, ny - 6, 4, 1, OUT); R.rect(nx + 3, ny - 5, 1, 5, OUT); if (!br) R.px(nx + 4, ny - 6, EYE);
    const a = br ? 0.5 : st.s === 'wind' ? -0.06 : st.s === 'walk' ? -0.5 : 0, c = Math.cos(a), s = Math.sin(a), hx = nx + 5 + k, hy = ny + 9; R.limb(hx - c * 24, hy - s * 24, 0.9, hx + c * 26, hy + s * 26, 0.9, M.wood); const tx = hx + c * 25, ty = hy + s * 25; R.poly([tx, ty - 3, tx + c * 13, ty + s * 13, tx, ty + 3, tx - 3, ty], (x, y) => (y < ty ? M.steel[2] : M.steel[1])); R.limb(tx - 1, ty, 1.4, tx + 1, ty, 1.4, M.gold);
    R.limb(nx - 2, ny + 5, 2.3, hx - c * 7, hy - s * 7, 1.8, M.steel); R.limb(nx + 2, ny + 5, 2.3, hx + c * 3, hy + s * 3, 1.8, M.steel);
  },
  censer(R, st) { // 향로 수도사: 등이 굽었고 사슬 끝의 향로를 돌린다
    const V = mat('#241a3a', '#4b3a75', '#8a72c0'), ox = 48, oy = 68, br = st.s === 'broken', w = Math.sin(st.w * 6), nx = ox + (br ? -3 : 5), ny = oy - 22 + (br ? 7 : Math.abs(w)), wind = st.s === 'wind', hit = st.s === 'hit';
    R.limb(ox - 3 + w * 3, oy - 7, 2, ox - 3 + w * 4, oy - 1.5, 1.7, M.flesh); R.limb(ox + 4 - w * 3, oy - 7, 2, ox + 4 - w * 4, oy - 1.5, 1.7, M.flesh);
    R.cloth(nx - 2, ny - 2, 6, ox - 1, oy - 4, 10, V, { ph: st.w * 4, torn: 1, folds: 7 }); R.ell(nx - 4, ny - 1, 7, 6, V); R.limb(nx - 6, ny + 4, 1, nx + 5, ny + 6, 1, M.stole);
    R.ell(nx + 4, ny - 4, 5, 5.4, V); R.ell(nx + 6, ny - 3, 3, 3.6, OUT); R.poly([nx + 5, ny - 3, nx + 14, ny + 1, nx + 6, ny + 1], M.bone[1]); if (!br) R.rect(nx + 6, ny - 5, 2, 1, hex('#b58cff'));
    const q = wind ? st.t * 15 : hit ? 0.2 : 1.35 + Math.sin(st.w * 4) * 0.25, L = wind || hit ? 15 : 13, hx = nx + (wind ? 5 : 8), hy = wind ? ny - 11 : ny + 5, bx = br ? nx + 16 : hx + Math.cos(q) * L, by = br ? oy - 4 : hy + Math.sin(q) * L * (wind ? 0.45 : 1); R.limb(nx + 2, ny + 2, 2.3, hx, hy, 1.8, V); for (let i = 1; i < 6; i++) R.px(lerp(hx, bx, i / 6), lerp(hy, by, i / 6), i % 2 ? M.steel[2] : M.steel[0]);
    R.ell(bx, by, 4, 3.8, M.gold); R.rect(bx - 2, by, 5, 1, OUT); R.rect(bx - 1, by - 5, 2, 2, M.gold[2]); if (!br) { R.px(bx - 1, by, hex('#d9b8ff')); R.px(bx + 1, by, hex('#d9b8ff')); for (let i = 1; i < 5; i++) R.ell(bx + Math.sin(st.w * 5 + i) * 2, by - 5 - i * 3, 1.8 - i * 0.2, 1.4, [V[1], V[2], hex('#c9b6ff')]); }
  },
  hands(R, st) { // 굶주린 손: 걷는 동안은 땅이 들썩일 뿐이고, 솟을 때 손 다섯이 나온다
    const ox = 48, oy = 68, S = [hex('#22213f'), hex('#454577'), hex('#6a6ca3')], up = st.s === 'hit' ? Math.min(1, st.t / 0.07) : st.s === 'rest' || st.s === 'broken' || st.s === 'hurt' ? 1 : 0, sag = st.s === 'broken' ? 0.62 : 1;
    for (let i = -2; i <= 2; i++) R.ell(ox + i * 5 + Math.sin(st.w * 9 + i) * 1.2, oy - 1, 4, up ? 2.4 : st.s === 'wind' ? 3 + Math.abs(Math.sin(st.t * 22 + i)) * 3 : 2 + Math.sin(st.w * 8 + i * 1.7), S);
    if (up) for (const [dx, h, a] of [[-11, 21, -0.35], [10, 24, 0.3], [-5, 31, -0.12], [5, 34, 0.14], [0, 40, 0.02]]) { const H = h * up * sag, sw = Math.sin(st.w * 5 + dx) * 2.4 + (st.s === 'broken' ? dx * 0.9 : 0), x1 = ox + dx + Math.sin(a) * H + sw, y1 = oy - H, mx = (ox + dx + x1) / 2 + (dx < 0 ? -2.4 : 2.4), my = oy - H * 0.52; R.limb(ox + dx, oy, 2.8, mx, my, 1.9, M.flesh); R.limb(mx, my, 2, x1, y1, 1.6, M.flesh); R.ell(x1, y1 - 1, 2.6, 2.8, M.flesh); for (let f = -2; f <= 2; f++) R.limb(x1 + f, y1 - 2, 0.8, x1 + f * 2.1, y1 - 7 + Math.abs(f), 0.6, M.bone); }
  },
  post(R) { // 판자로 막은 문
    for (const x of [40, 54]) { R.rect(x, 18, 4, 50, M.wood[1]); R.rect(x + 3, 18, 1, 50, M.wood[2]); R.rect(x, 18, 1, 50, M.wood[0]); }
    for (const [y, k] of [[24, 3], [35, -4], [46, 3], [57, -2]]) { R.poly([35, y + k, 63, y - k, 63, y - k + 6, 35, y + k + 6], (x, yy) => ((x * 3 + yy) % 11 === 0 ? M.wood[0] : (x + yy * 5) % 13 === 0 ? M.wood[2] : M.wood[1])); for (const x of [41, 56]) R.rect(x, y + 1, 2, 2, M.steel[1]); }
  },
  abbot(R, st) {
    const ox = 80, oy = 104, br = st.s === 'broken', b = br ? 12 : -3 + Math.sin(st.w * 2.2) * 2.5, hit = st.s === 'hit', wind = st.s === 'wind', nx = ox + (hit ? 9 : wind ? -4 : 0), ny = oy - 56 + b, red = st.rage;
    // 부서진 후광
    const gl = red ? mat('#7a1430', '#ff3d4d', '#ffc0a0') : M.stole;
    for (let i = 0; i < 12; i++) { if (i === 4 || i === 9) continue; const q = i / 12 * Math.PI * 2 + st.w * (red ? 0.9 : 0.35), hx = nx - 2, hy = ny - 9; R.limb(hx + Math.cos(q) * 15, hy + Math.sin(q) * 15, 1.2, hx + Math.cos(q) * (i % 3 ? 18 : 23), hy + Math.sin(q) * (i % 3 ? 18 : 23), 0.7, gl); }
    R.ring(nx - 2, ny - 9, 14, 1.6, gl);
    R.cloth(nx - 1, ny, 7, ox - 8 + Math.sin(st.w * 2) * 2, oy - 1 + (br ? 0 : b * 0.4), 20, M.abbot, { ph: st.w * 2.4, torn: 1, folds: 9, curve: 1.7, flare: 0.7 });
    R.cloth(nx + 2, ny + 3, 2.6, ox + 2, oy - 8 + b * 0.4, 5, gl, { folds: 3, ph: st.w }); for (let i = 0; i < 5; i++) { R.rect(nx + 1 - i * 0.2, ny + 10 + i * 8, 3, 1, M.abbot[0]); R.rect(nx + 2 - i * 0.2, ny + 8 + i * 8, 1, 5, M.abbot[0]); }
    R.ell(nx - 7, ny + 4, 7, 5, M.abbot); R.ell(nx + 8, ny + 4, 6.5, 5, M.abbot); R.limb(nx - 12, ny + 2, 1, nx + 12, ny + 2, 1, gl);
    // 얼굴 없는 두건
    R.poly([nx - 8, ny + 1, nx - 8, ny - 12, nx - 1, ny - 23, nx + 7, ny - 13, nx + 8, ny + 1], (x, y) => (x > nx + 5 ? M.abbot[2] : x < nx - 5 ? M.abbot[0] : M.abbot[1])); R.ell(nx + 1.5, ny - 7, 5, 7, OUT);
    if (!br) { const e = red ? hex('#ff4d4d') : EYE; R.rect(nx, ny - 9, 2, 1, e); R.rect(nx + 4, ny - 9, 2, 1, e); R.px(nx + 2, ny - 13, e); R.px(nx + 3, ny - 5, e); }
    // 지팡이 칼
    let a = 80; if (st.m === 'sweep' || st.m === 'blink') a = wind ? lerp(80, -160, Math.min(1, st.k * 1.7)) : hit ? 30 : st.s === 'rest' ? lerp(30, 80, st.k) : 80; else if (wind || hit) a = -80; if (br) a = 95;
    const q = rad(a), hx = nx + 7 + Math.cos(q) * 13, hy = ny + 8 + Math.sin(q) * 11, c = Math.cos(q - 0.1), s = Math.sin(q - 0.1);
    R.limb(hx - c * 14, hy - s * 14, 1.1, hx + c * 20, hy + s * 20, 1.1, gl); R.limb(hx + c * 20, hy + s * 20, 2.6, hx + c * 43, hy + s * 43, 0.7, red ? mat('#ff3d4d', '#ffb0a0', '#ffffff') : mat('#ff8a2e', '#ffe08c', '#ffffff')); R.limb(hx + c * 20 - s * 5, hy + s * 20 + c * 5, 1.1, hx + c * 20 + s * 5, hy + s * 20 - c * 5, 1.1, gl);
    R.limb(nx + 7, ny + 5, 4.4, hx, hy, 3.4, M.abbot); R.ell(hx, hy, 2.4, 2.4, M.bone);
  },
};
const RIGBOX = { zealot: [96, 80, 48, 68], hound: [96, 80, 48, 68], shield: [96, 80, 48, 68], gargoyle: [96, 80, 48, 68], priest: [96, 80, 48, 68], post: [96, 80, 48, 68], lancer: [128, 80, 60, 68], censer: [96, 80, 48, 68], hands: [96, 80, 48, 68], fallen: [112, 88, 56, 70], ringer: [168, 120, 80, 104], abbot: [176, 124, 80, 104] };
