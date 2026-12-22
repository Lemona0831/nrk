/* 방과 배경. 세 겹(먼 하늘 · 수도원 벽 · 앞쪽 그림자)을 한 번 그려 두고 카메라에 따라 다른 속도로 민다. */
'use strict';
const ROOM_H = 460, GROUND = 400;
const ROOMS = [
  { id: 'hall', n: '무너진 회랑' },
  { id: 'library', n: '재가 쌓인 서고' },
  { id: 'chapel', n: '꺼진 예배당' },
  { id: 'tower', n: '종탑', elite: 1, bgm: 'ch2_boss' },
  { id: 'camp', n: '모닥불', camp: 1 },
  { id: 'altar', n: '검은 제단', boss: 1, bgm: 'ch1_boss' },
  { id: 'garden', n: '버려진 묘원', open: 1 },
  { id: 'crypt', n: '납골당', low: 1 },
  { id: 'cistern', n: '검은 저수조', water: 1 },
  { id: 'foundry', n: '종 주조소', forge: 1, bgm: 'ch3_dungeon' },
  { id: 'rime', n: '얼어붙은 회랑', ice: 1, trap: 'ice', bgm: 'ch3_dungeon' },
  { id: 'thorns', n: '가시 정원', open: 1, trap: 'thorn', bgm: 'ch3_dungeon' },
  { id: 'blades', n: '칼의 들판', open: 1, elite: 1, bgm: 'ch2_boss' },
  { id: 'gate', n: '수도원 문 앞', open: 1 }, // 튜토리얼과 여는 이야기에서만 쓴다
];
/* 내려가는 순서. 이름이 둘인 칸은 갈림길이고, 둘 가운데 하나가 험한 길이 된다 */
const ROUTE = [['hall'], ['library', 'garden'], ['chapel', 'crypt'], ['tower'], ['camp'], ['cistern', 'foundry'], ['rime', 'thorns'], ['blades'], ['camp'], ['altar']];
const CHESTS = [0, 2, 3, 5, 7]; // 비우면 상자가 나오는 층
/* 방의 폭, 발판, 적의 자리는 maps/(방).js에서 읽는다. Tiled(https://www.mapeditor.org)로 그 파일을 열어 고치고 저장하면 된다(maps/README.md) */
for (const r of ROOMS) {
  const m = TileMaps[r.id], on = n => { const l = m.layers.find(v => v.name === n); return l ? l.objects : []; }; r.w = m.width * m.tilewidth; r.waves = [];
  r.plats = on('platforms').map(o => [Math.round(o.x), Math.round(o.y), Math.round(o.width)]);
  r.solids = on('solids').map(o => [Math.round(o.x), Math.round(o.y), Math.round(o.width)]);
  for (const o of on('foes')) { const p = (o.properties || []).find(v => v.name === 'wave'), k = (p ? p.value : 1) - 1; (r.waves[k] = r.waves[k] || []).push({ id: o.name, x: o.x }); } r.waves = r.waves.filter(Boolean);
}
const TH = { rime: ['#0c1a2c', '#2c5470', '#a8dcec'], thorns: ['#150716', '#48163f', '#b8447e'], cistern: ['#04100f', '#0c2c2c', '#2f7a6c'], foundry: ['#140806', '#3a160c', '#a8501c'], blades: ['#060a1c', '#123058', '#5aa6dc'], gate: ['#070b1a', '#182a52', '#4a6cab'], hall: ['#0b0c1c', '#1b2144', '#39508a'], library: ['#0c0a18', '#251c3a', '#584272'], chapel: ['#0a0b1a', '#1b2650', '#4a6fa8'], tower: ['#090a18', '#1c2450', '#5d78b8'], camp: ['#0b0a16', '#201c3a', '#4a4270'], altar: ['#0c0816', '#2b1738', '#6e3660'], garden: ['#07121a', '#16343f', '#4f8a92'], crypt: ['#0a0a12', '#1c1a26', '#3d3a4a'] };
const STONE = ['#0e0d1b', '#17162b', '#22213f', '#302f57', '#454577', '#6a6ca3'].map(c => hex(c));

function skyLayer(th, w, seed) {
  const R = new Raster(w, ROOM_H), rnd = mkRng(seed), c = th.map(v => hex(v)), hz = 330;
  for (let y = 0; y < ROOM_H; y++) for (let x = 0; x < w; x++) { const t = clamp(y / hz, 0, 1) * 6, i = Math.floor(t + dith(x, y)); R.buf[y * w + x] = i <= 3 ? mixc(c[0], c[1], i / 3) : mixc(c[1], c[2], clamp((i - 3) / 3, 0, 1)); }
  for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * 220; R.px(x, y, rnd() < 0.3 ? hex('#cfe0ff') : hex('#5f78b0')); }
  const mx = seed === 11 + 3 * 37 ? 330 : w * 0.42, my = 232, L = hex('#dfe9ff'), D = hex('#a9bce6'); // 달
  for (let y = -46; y <= 46; y++) for (let x = -46; x <= 46; x++) { const d = Math.hypot(x, y); if (d <= 30) R.px(mx + x, my + y, (Math.sin(x * 0.33 + 1) + Math.cos(y * 0.41) + (x + y) / 40 > 1.15 - dith(x + 64, y + 64) * 0.4) ? D : L); else if (d < 45 && (45 - d) / 15 * 0.55 > dith(x + 64, y + 64)) R.px(mx + x, my + y, mixc(c[2], L, 0.35)); }
  for (let k = 0; k < 3; k++) { const y0 = 180 + k * 40; for (let x = 0; x < w; x++) { const h = Math.max(0, Math.sin(x * 0.021 + k * 2 + seed) + Math.sin(x * 0.053 + k * 5) * 0.6) * 9; for (let j = 0; j < h; j++) if (dith(x, y0 + j) < 0.65 - j / 30) R.px(x, y0 + j - h / 2, mixc(c[2], L, 0.16)); } }
  for (let k = 0; k < 2; k++) { const col = mixc(c[1], c[k ? 0 : 2], k ? 0.35 : 0.35); let x = -20; while (x < w) { const bw = 14 + rnd() * 34, h = 40 + rnd() * 90 - k * 26, y = hz + 40 - h; R.rect(x, y, bw, ROOM_H, col); if (rnd() < 0.7) R.poly([x - 2, y, x + bw / 2, y - 24 - rnd() * 44, x + bw + 2, y], col); if (rnd() < 0.5) R.rect(x + bw / 2 - 1, y + 12, 2, 5, hex(rnd() < 0.5 ? '#ffc56a' : '#7f97cc')); x += bw * (0.7 + rnd()); } }
  return R.put();
}
/* 벽: 창문은 뚫려 있어 뒤의 달빛이 보인다 */
function wallLayer(def, w, seed) {
  const R = new Raster(w, ROOM_H), rnd = mkRng(seed), th = TH[def.id].map(v => hex(v)), base = mixc(hex('#1a1a33'), th[1], 0.45), dk = mixc(base, OUT, 0.42), lt = mixc(base, th[2], 0.42), hi = mixc(base, hex('#a9bce6'), 0.45), open = def.id === 'tower' || def.open;
  const vault = def.water || def.forge;
  if (!open) {
    for (let y = 0; y < ROOM_H; y++) for (let x = 0; x < w; x++) { const row = Math.floor(y / 11), off = (row & 1) * 13, bx = Math.floor((x + off) / 26), e = y % 11 === 0 || (x + off) % 26 === 0, v = Math.sin(bx * 12.9 + row * 78.2) * 43758.5, q = v - Math.floor(v), fade = clamp((y - 120) / 260, 0, 1); let c = q > 0.86 ? lt : q < 0.12 ? dk : base; if (e) c = dk; if ((1 - fade) * 0.9 > dith(x, y)) c = mixc(c, OUT, 0.55); R.buf[y * w + x] = c; }
  }
  const STEP = def.id === 'library' ? 190 : 150;
  const gothic = (cx, by, hw, h, fill) => { for (let y = 0; y < h; y++) { const top = h - hw * 1.75, k = y > top ? hw * Math.sqrt(Math.max(0, 1 - Math.pow((y - top) / (hw * 1.75), 1.7))) : hw; for (let x = -Math.round(k); x <= Math.round(k); x++) fill(cx + x, by - y, x / hw, y / h, Math.round(k) - Math.abs(x)); } };
  const glass = ['#28508f', '#3b9fd8', '#c08a3a', '#cf1f48', '#4d4a86'].map(c => hex(c));
  const lights = [], cand = [];
  for (let cx = 75; cx < w && !open && !def.low && !vault; cx += STEP) {
    const stained = def.id === 'chapel' || def.id === 'altar', hw = def.id === 'library' ? 15 : 25, by = def.id === 'library' ? 262 : 322, h = def.id === 'library' ? 86 : 158;
    if (stained && Math.abs(cx - w / 2) < 95) continue;
    gothic(cx, by + 5, hw + 6, h + 14, (x, y, u, v, e) => R.px(x, y, e < 2 ? hi : e < 5 ? lt : dk));
    gothic(cx, by, hw, h, (x, y, u, v, e) => { const mull = x === cx || (y - by) % 30 === 0 || e < 1; if (stained ? e < 1 : mull) R.px(x, y, OUT); else if (stained) { const gx = Math.abs(x - cx), gy = by - y, a = Math.floor((gx + gy) / 13), b = Math.floor((gy - gx + 130) / 13), lead = (gx + gy) % 13 === 0 || (gy - gx + 130) % 13 === 0, fig = gy > 14 && gy < 104 && gx < (gy > 78 ? 7 : 4 + (78 - gy) * 0.12), halo = Math.hypot(gx, gy - 92) < 14; if (fig || halo) { const c = fig ? (gy > 78 ? hex('#f0d9b8') : gx < 2 ? M.gold[1] : glass[3]) : hex('#ffd46a'); R.px(x, y, (gy === 78 || (fig && gx > (gy > 78 ? 5 : 3 + (78 - gy) * 0.12))) ? OUT : dith(x, y) < 0.8 ? c : mixc(c, OUT, 0.3)); } else { const g = [0, 4, 1, 0, 4][(a * 2 + b) % 5]; R.px(x, y, lead ? OUT : dith(x, y) < 0.72 ? mixc(glass[g], WHITE, 0.08) : mixc(glass[g], OUT, 0.35)); } } else R.px(x, y, 0); });
    lights.push([cx, by - h * 0.55, hw]);
  }
  if (def.id === 'altar' || def.id === 'chapel') { // 장미창
    const cx = Math.round(w / 2), cy = 236, r = 62; for (let y = -r - 8; y <= r + 8; y++) for (let x = -r - 8; x <= r + 8; x++) { const d = Math.hypot(x, y), a = Math.atan2(y, x); if (d > r + 8) continue; if (d > r) { R.px(cx + x, cy + y, d > r + 5 ? hi : d > r + 3 ? lt : dk); continue; } const seg = Math.floor((a + Math.PI) / 6.2832 * 12), sp = Math.abs(((a + Math.PI) / 6.2832 * 12) % 1 - 0.5) > 0.5 - 1.1 / (d * 0.52 + 1), rg = d > 40 ? 2 : d > 18 ? 1 : 0; if (sp || Math.abs(d - 40) < 1.2 || Math.abs(d - 18) < 1.2) { R.px(cx + x, cy + y, OUT); continue; } const g = [2, 3, 0, 3, 1][(seg * (rg + 1) + rg) % 5]; R.px(cx + x, cy + y, d < 10 ? hex('#ffe08c') : dith(cx + x, cy + y) < 0.75 ? glass[g] : mixc(glass[g], WHITE, 0.3)); } lights.push([cx, cy, 70]);
  }
  // 기둥
  if (!def.open) for (let cx = open ? 60 : 0; cx <= w; cx += open ? 210 : STEP) { if (!open && (def.id === 'altar' || def.id === 'chapel') && Math.abs(cx - w / 2) < 72) continue; const cw = open ? 13 : 11; for (let y = open ? 40 : 0; y < ROOM_H; y++) for (let x = -cw; x <= cw; x++) { const u = x / cw, fl = Math.abs(x) % 5 === 2; R.px(cx + x, y, u > 0.72 ? hi : u > 0.2 ? (fl ? base : lt) : u < -0.6 ? dk : fl ? dk : base); } for (const [y, e] of [[150, 6], [156, 3], [366, 5], [372, 8]]) { R.rect(cx - cw - e, y, (cw + e) * 2, 5, lt); R.rect(cx - cw - e, y, (cw + e) * 2, 1, hi); R.rect(cx - cw - e, y + 4, (cw + e) * 2, 1, dk); } }
  if (vault) { // 저수조와 주조소: 둥근 천장이 이어지는 큰 지하
    for (let cx = 75; cx < w; cx += STEP) { gothic(cx, 372, 56, 176, (x, y, u, v, e) => R.px(x, y, e < 2 ? hi : e < 6 ? lt : dk)); gothic(cx, 372, 49, 166, (x, y, u, v) => R.px(x, y, dith(x, y) < 0.25 + v * 0.3 ? mixc(th[0], th[1], 0.5) : th[0]));
      if (def.water) { for (let k = 0; k < 2; k++) gothic(cx - 16 + k * 32, 366, 10, 92, (x, y, u, v, e) => { if (e < 1) R.px(x, y, mixc(th[1], th[2], 0.35)); }); for (let i = 0; i < 3; i++) { const x = cx - 30 + rnd() * 60, h = 40 + rnd() * 70; for (let j = 0; j < h; j++) if (dith(x, j) < 0.6) R.rect(x, 214 + j, 1, 1, mixc(th[2], th[1], j / h)); } }
      else { const n = Math.floor(cx / STEP) % 2, by = n ? 252 : 268; if (n) { R.rect(cx - 1, 200, 3, by - 200, M.steel[0]); R.poly([cx - 14, by + 4, cx - 8, by - 6, cx + 8, by - 6, cx + 14, by + 4, cx + 19, by + 38, cx + 27, by + 50, cx - 27, by + 50, cx - 19, by + 38], (x, y) => { const u = (x - cx) / 24; return y > by + 40 ? (dith(x, y) < 0.6 ? FL[0] : FL[1]) : u > 0.3 ? M.bell[1] : u < -0.35 ? mixc(M.bell[0], OUT, 0.4) : M.bell[0]; }); } else { R.poly([cx - 26, 330, cx + 26, 330, cx + 20, 372, cx - 20, 372], (x, y) => (x > cx + 12 ? M.steel[1] : mixc(M.steel[0], OUT, 0.3))); R.rect(cx - 25, 328, 50, 4, FL[1]); R.rect(cx - 20, 328, 40, 2, FL[2]); for (let i = 0; i < 40; i++) R.px(cx - 24 + rnd() * 48, 326 - rnd() * 60, FL[Math.floor(rnd() * 3)]); } lights.push([cx, 330, 30]); }
    }
    for (let y = 372; y < 402; y++) for (let x = 0; x < w; x++) { const d = (y - 372) / 28, s = Math.sin(x * 0.09 + y * 1.7) + Math.sin(x * 0.031 - y * 0.9); R.px(x, y, def.water ? (s > 1.15 ? mixc(th[2], WHITE, 0.35) : s > 0.5 ? th[2] : dith(x, y) < 0.5 + d * 0.3 ? th[1] : th[0]) : s > 1.6 ? FL[1] : s > 1.05 ? FL[0] : s > 0.2 ? hex('#b03a18') : dith(x, y) < 0.5 + d * 0.3 ? hex('#7a2214') : hex('#4a140f')); }
  }
  if (def.ice) { // 얼어붙은 회랑: 창과 기둥에 고드름이 매달리고 성에가 번진다
    const I = ['#3f7f9c', '#8cc9de', '#e6fbff'].map(c => hex(c)); for (const [y, n, len] of [[0, 9, 150], [155, 13, 34], [377, 17, 18]]) for (let x = 3; x < w; x += 4 + rnd() * n) { const h = 8 + rnd() * rnd() * len, r = 1.5 + h / 26; R.poly([x - r, y, x + r, y, x + 0.4, y + h], (a) => I[a > x + r * 0.2 ? 2 : a > x - r * 0.4 ? 1 : 0]); }
    for (let y = 300; y < 400; y++) for (let x = 0; x < w; x++) { const k = (y - 300) / 100 + Math.sin(x * 0.05) * 0.18 + Math.sin(x * 0.13 + 1) * 0.1; if (k * 0.62 > dith(x, y) + 0.12) R.px(x, y, k > 0.95 ? I[1] : I[0]); }
  }
  if (def.id === 'thorns') { // 가시 정원: 사람 키를 넘는 덩굴이 서로 감겨 있고 군데군데 꽃이 핀다
    const V = [mixc(th[0], th[1], 0.35), mixc(th[1], OUT, 0.35), mixc(th[1], th[2], 0.16)], P = ['#6e1f4e', '#d0528c', '#ffb3cf'].map(c => hex(c));
    for (let k = 0; k < 3; k++) for (let x = -40 + k * 30; x < w + 40; x += 74 + rnd() * 60) { let px = x, py = 404, a = -1.57 + (rnd() - 0.5) * 0.7, r = 3 + k * 1.6; const turn = (rnd() - 0.5) * 0.28, n = 16 + rnd() * 10 + k * 2; for (let i = 0; i < n; i++) { const nx = px + Math.cos(a) * 12, ny = py + Math.sin(a) * 12; R.limb(px, py, r, nx, ny, r * 0.95, [mixc(V[k], OUT, 0.45), V[k], mixc(V[k], th[2], 0.28)]); if (i % 2) { const s = i % 4 < 2 ? 1 : -1, tx = nx + Math.cos(a + 1.57 * s) * (r + 6), ty = ny + Math.sin(a + 1.57 * s) * (r + 6); R.poly([nx - Math.cos(a) * 3, ny - Math.sin(a) * 3, tx, ty, nx + Math.cos(a) * 3, ny + Math.sin(a) * 3], mixc(V[k], th[2], 0.35)); } if (k && rnd() < 0.09) { R.ell(nx, ny, 5, 4.6, P.map(c => mixc(c, th[0], k > 1 ? 0.12 : 0.4))); R.ring(nx, ny, 2.2, 1, mixc(P[0], OUT, 0.3)); } px = nx; py = ny; a += turn + (rnd() - 0.5) * 0.3; r *= 0.955; } }
  } else if (def.id === 'blades') { // 칼의 들판: 앞서 내려간 이들의 무기가 끝없이 꽂혀 있다
    for (let k = 0; k < 3; k++) { const c = mixc(th[1], k ? OUT : th[2], [0.18, 0.2, 0.5][k]), e = mixc(c, th[2], 0.55), y0 = 348 + k * 20; for (let x = 0; x < w; x++) R.rect(x, y0 + Math.sin(x * 0.017 + k * 2) * 8, 1, ROOM_H, c);
      for (let x = 8 + k * 9; x < w; x += 22 + rnd() * 26) { const y = y0 + 6 + Math.sin(x * 0.017 + k * 2) * 8, h = 26 + rnd() * 26 + k * 10, ln = (rnd() - 0.5) * 0.7, tx = x + h * ln, ty = y - h, t = 1 + k * 0.5; R.limb(x, y, t, tx, ty, t, c); R.limb(x + 1, y, 0.5, tx + 1, ty, 0.5, e); if (rnd() < 0.7) { R.limb(tx - 6 - k, ty + 8, t, tx + 6 + k, ty + 8 - ln * 4, t, c); R.ell(tx, ty - 1, t + 1, t + 1, e); } else R.ell(tx, ty, 5 + k, 5 + k, [c, c, e]); if (rnd() < 0.3) { R.rect(tx, ty - 12, 2, 3, CY); R.px(tx, ty - 11, WHITE); R.px(tx + 1, ty - 15, hex('#3b9fd8')); R.px(tx, ty - 18, hex('#28508f')); } } }
  } else if (def.open) { // 묘원: 철책, 마른 나무, 기운 비석
    const far = mixc(th[1], OUT, 0.35), iron = mixc(th[0], OUT, 0.3); for (let x = 0; x < w; x++) { const h = 24 + Math.sin(x * 0.012 + 1) * 13 + Math.sin(x * 0.043) * 4; R.rect(x, 372 - h, 1, ROOM_H, dith(x, 1) < 0.5 ? far : mixc(far, th[2], 0.12)); }
    const tree = (x, y, a, l, r) => { if (l < 6) return; const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; R.limb(x, y, r, x1, y1, r * 0.7, [iron, mixc(iron, th[1], 0.4), mixc(iron, th[2], 0.45)]); const n = l > 30 ? 3 : 2; for (let i = 0; i < n; i++) tree(x1, y1, a + (i - (n - 1) / 2) * (0.75 + rnd() * 0.35) + (rnd() - 0.5) * 0.4, l * (0.62 + rnd() * 0.16), r * 0.62); }; for (let x = 130; x < w; x += 250 + rnd() * 90) tree(x, 372, -1.57 + (rnd() - 0.5) * 0.3, 58 + rnd() * 16, 8);
    for (let x = 3; x < w; x += 13) { const h = 62; R.rect(x, 392 - h, 2, h, iron); R.poly([x - 2, 392 - h, x + 1, 384 - h, x + 4, 392 - h], iron); } R.rect(0, 342, w, 2, iron); R.rect(0, 378, w, 3, iron);
    if (def.id !== 'gate') for (let x = 40; x < w; x += 46 + rnd() * 58) { const h = 26 + rnd() * 22, bw = 9 + rnd() * 4, k = (rnd() - 0.5) * 6, c = mixc(hex('#39465a'), th[2], 0.2); if (rnd() < 0.35) { R.rect(x - 3, 400 - h - 12, 6, h + 12, c); R.rect(x - 11, 400 - h - 3, 22, 6, c); R.rect(x + 2, 400 - h - 12, 1, h + 12, hi); R.rect(x - 11, 400 - h - 3, 22, 1, hi); } else { R.poly([x - bw, 402, x - bw + k, 400 - h, x - bw * 0.5 + k, 394 - h, x + bw * 0.5 + k, 394 - h, x + bw + k, 400 - h, x + bw, 402], (a, b) => (a > x + bw + k * (402 - b) / h - 3 ? hi : dith(a, b) < 0.75 ? c : mixc(c, OUT, 0.3))); R.rect(x - 4 + k, 406 - h, 8, 1, dk); R.rect(x - 4 + k, 410 - h, 6, 1, dk); } }
  }
  if (def.low) { // 납골당: 뼈가 쌓인 벽감
    for (let cx = 75; cx < w; cx += STEP) for (const by of [250, 318, 386]) { const hw = 50; gothic(cx, by + 4, hw + 5, 56, (x, y, u, v, e) => R.px(x, y, e < 2 ? hi : e < 4 ? lt : dk)); gothic(cx, by, hw, 48, (x, y) => R.px(x, y, OUT)); for (let row = 0; row < 3; row++) for (let x = cx - hw + 7 + row * 5; x < cx + hw - 6 - row * 5; x += 10) { if (rnd() < 0.16) continue; const y = by - 5 - row * 9, m = [mixc(M.bone[0], OUT, 0.55), mixc(M.bone[1], OUT, 0.5), mixc(M.bone[2], OUT, 0.45)]; R.ell(x, y, 4.4, 4.2, m); R.rect(x - 2, y + 3, 5, 2, m[1]); R.rect(x - 2, y - 1, 2, 2, OUT); R.rect(x + 1, y - 1, 2, 2, OUT); } }
  } else if (open && !def.open) { // 종탑: 하늘이 트이고 큰 종이 걸려 있다
    R.rect(0, 60, w, 16, dk); R.rect(0, 60, w, 2, hi); R.rect(0, 74, w, 3, OUT); R.rect(0, 330, w, 10, lt); R.rect(0, 330, w, 1, hi); for (let x = 6; x < w; x += 18) { R.rect(x, 340, 7, 60, base); R.rect(x + 5, 340, 2, 60, lt); }
    const bx = Math.round(w / 2), by = 110; R.rect(bx - 2, 76, 5, 34, M.wood[1]); R.poly([bx - 20, by + 8, bx - 12, by - 4, bx + 12, by - 4, bx + 20, by + 8, bx + 28, by + 62, bx + 40, by + 80, bx - 40, by + 80, bx - 28, by + 62], (x, y) => { const u = (x - bx) / 34; return y > by + 62 && y < by + 66 ? M.bell[0] : u > 0.35 ? M.bell[2] : u < -0.35 ? M.bell[0] : dith(x, y) < 0.8 ? M.bell[1] : M.bell[0]; }); R.ell(bx, by + 84, 7, 7, M.bell);
  }
  if (def.id === 'library') for (let cx = 0; cx < w; cx += STEP) { const x0 = cx + 20, x1 = cx + STEP - 20 + 0; R.rect(x0, 278, x1 - x0, 122, M.wood[0]); for (let s = 0; s < 4; s++) { const y = 306 + s * 28; R.rect(x0, y, x1 - x0, 3, M.wood[1]); R.rect(x0, y, x1 - x0, 1, M.wood[2]); let x = x0 + 3; while (x < x1 - 5) { const bw = 2 + Math.floor(rnd() * 4), bh = 13 + rnd() * 9; if (rnd() < 0.84) { const c = ['#5a2434', '#2f3560', '#5b4630', '#28404a', '#6b5a7a'][Math.floor(rnd() * 5)]; R.rect(x, y - bh, bw, bh, hex(c)); R.rect(x + bw - 1, y - bh, 1, bh, mixc(hex(c), WHITE, 0.25)); R.rect(x, y - bh + 3, bw, 1, M.gold[1]); } x += bw + 1; } } R.rect(x0 - 3, 274, x1 - x0 + 6, 5, M.wood[2]); }
  if (def.id === 'hall' || def.id === 'chapel') for (let cx = STEP; cx < w; cx += STEP * 2) if (def.id === 'hall' || Math.abs(cx - w / 2) > 80) R.poly([cx - 9, 176, cx + 9, 176, cx + 9, 262, cx + 4, 254, cx, 268, cx - 4, 256, cx - 9, 264], (x, y) => (Math.abs(x - cx) < 1 && y > 190 && y < 236) || (Math.abs(y - 204) < 1 && Math.abs(x - cx) < 5) ? M.gold[1] : x > cx + 5 ? M.scarf[1] : M.scarf[0]);
  R.put(); return { cv: R.cv, lights };
}
function floorLayer(def, w, seed) {
  const R = new Raster(w, ROOM_H), rnd = mkRng(seed + 9), S = STONE, cand = [];
  for (let y = GROUND; y < ROOM_H; y++) for (let x = 0; x < w; x++) { const d = y - GROUND, row = d < 14 ? 0 : 1 + Math.floor((d - 14) / 15), bw = row ? 30 : 38, off = row * 17, bx = Math.floor((x + off) / bw), v = Math.sin(bx * 91.7 + row * 47.3 + seed) * 43758.5, q = v - Math.floor(v), e = (x + off) % bw === 0 || (row && (d - 14) % 15 === 0) || d === 13; let c = q > 0.6 ? S[3] : S[2]; if (d < 2) c = q > 0.5 ? S[5] : S[4]; else if (d < 3) c = S[4]; if (e && d > 1) c = S[0]; if (d > 16 && (d - 16) / 34 > dith(x, y)) c = S[0]; R.buf[y * w + x] = c; }
  for (let i = 0; i < w / 14; i++) { const x = rnd() * w, r = 1 + rnd() * 2.6; R.ell(x, GROUND - r * 0.4, r * 1.4, r, [S[1], S[2], S[4]]); }
  for (const [x, y, pw] of def.plats) { R.rect(x, y, pw, 9, S[3]); R.rect(x, y, pw, 2, S[5]); R.rect(x, y + 8, pw, 1, S[0]); for (let i = 0; i < pw; i += 18) R.rect(x + i, y + 2, 1, 6, S[1]); for (const bx of [x + 6, x + pw - 12]) R.poly([bx, y + 9, bx + 7, y + 9, bx + 5, y + 22, bx + 2, y + 27], S[2]); }
  if (def.open && !def.elite && !def.trap) for (let x = 0; x < w; x += 2) { const h = 1 + rnd() * 5; R.rect(x, GROUND - h, 1, h + 1, hex(rnd() < 0.5 ? '#1f4a48' : '#35706a')); }
  if (def.ice) for (let x = 0; x < w; x++) { const h = 2 + Math.max(0, Math.sin(x * 0.06) + Math.sin(x * 0.023 + 2)) * 2.4; R.rect(x, GROUND - h + 1, 1, h + 1, hex('#9fc9da')); R.px(x, GROUND - h + 1, hex('#e6fbff')); if (dith(x, 2) < 0.3) R.px(x, GROUND + 3, hex('#6fa3ba')); }
  /* 넘어가는 돌무더기: 네모난 돌을 어긋나게 쌓는다 */
  for (const [x, y, pw] of def.solids) for (let j = y; j < GROUND; j += 14) { const h = Math.min(14, GROUND - j); let i = x - ((j - y) / 14 % 2) * 7; while (i < x + pw) { const bw = 15 + Math.floor(rnd() * 9), a = Math.max(x, i), b = Math.min(x + pw, i + bw), c = S[3 + Math.floor(rnd() * 2)]; if (b - a > 2) { R.rect(a, j, b - a, h, c); R.rect(a, j, b - a, 2, j === y ? S[5] : S[4]); R.rect(b - 1, j, 1, h, S[0]); R.rect(a, j + h - 1, b - a, 1, S[0]); } i += bw; } }
  if (def.id === 'gate') { // 수도원 정면: 버팀벽과 아치문
    const dx = w - 52, x0 = w - 156; for (let y = 150; y < GROUND; y++) for (let x = x0; x < w; x++) { const row = Math.floor(y / 13), off = (row & 1) * 14, v = Math.sin(Math.floor((x + off) / 28) * 12.9 + row * 78.2) * 43758.5, q = v - Math.floor(v), e = y % 13 === 0 || (x + off) % 28 === 0; R.px(x, y, e ? S[0] : q > 0.8 ? S[3] : q < 0.15 ? S[1] : S[2]); }
    R.poly([x0 - 6, 150, w - 78, 96, w, 60, w, 152, x0 - 6, 152], (x, y) => ((x + y * 2) % 9 === 0 ? S[0] : S[1])); R.rect(x0 - 6, 150, w, 5, S[4]); R.rect(x0 - 6, 150, w, 1, S[5]);
    for (const x of [x0 - 5, dx - 46]) { R.rect(x, 170, 14, 230, S[2]); R.rect(x, 170, 2, 230, S[5]); R.rect(x + 12, 170, 2, 230, S[0]); R.poly([x - 3, 172, x + 7, 154, x + 17, 172], S[4]); R.rect(x - 3, 300, 20, 4, S[4]); }
    const arch = (hw, h, f) => { for (let y = 0; y < h; y++) { const top = h - hw * 1.5, k = Math.round(y > top ? hw * Math.sqrt(Math.max(0, 1 - Math.pow((y - top) / (hw * 1.5), 1.8))) : hw); for (let x = -k; x <= k; x++) R.px(dx + x, GROUND - 1 - y, f(x, y, k - Math.abs(x))); } };
    arch(34, 118, (x, y, e) => (e < 2 ? S[5] : e < 6 ? S[4] : S[1])); arch(25, 98, (x, y, e) => (e < 2 || x === 0 ? OUT : y % 26 < 4 ? (x % 7 === 0 ? M.steel[2] : M.steel[0]) : Math.abs(x) % 8 === 0 ? M.wood[0] : x > 0 && x % 8 === 3 ? M.wood[2] : M.wood[1])); for (const x of [-6, 6]) R.ring(dx + x, GROUND - 40, 4, 1.4, M.gold);
    R.ring(dx, 236, 22, 4, [S[4], S[5], S[5]]); for (let y = -17; y <= 17; y++) for (let x = -17; x <= 17; x++) if (Math.hypot(x, y) < 17.5) R.px(dx + x, 236 + y, Math.abs(x) < 1 || Math.abs(y) < 1 || Math.abs(Math.abs(x) - Math.abs(y)) < 1 ? OUT : dith(x + 32, y + 32) < 0.7 ? hex('#a05a24') : hex('#ffb52e'));
    for (const x of [dx - 62, dx + 42]) { R.rect(x, 322, 3, 18, M.steel[1]); R.rect(x - 4, 318, 11, 5, M.steel[2]); cand.push([x + 1, 316]); }
  }
  const candles = (x, y, n) => { for (let i = 0; i < n; i++) { const h = 3 + Math.floor(rnd() * 8), cx = Math.round(x + i * 4 - n * 2 + rnd() * 2); R.rect(cx, y - h, 2, h, M.ivory[1]); R.rect(cx + 1, y - h, 1, h, M.ivory[2]); cand.push([cx + 1, y - h - 1]); } };
  if (def.id !== 'camp') { if (def.id !== 'gate') for (let x = 60; x < w - 40; x += 120 + rnd() * 70) if (!def.boss || Math.abs(x - w / 2) > 80) candles(x, GROUND, 2 + Math.floor(rnd() * 3)); for (const p of def.plats) candles(p[0] + p[2] - 12, p[1], 2); }
  if (def.camp) { const x = w / 2; for (let i = 0; i < 9; i++) R.ell(x - 16 + i * 4, GROUND - 1, 3, 2.4, [S[1], S[3], S[5]]); R.limb(x - 11, GROUND - 2, 1.8, x + 6, GROUND - 8, 1.6, M.wood); R.limb(x + 11, GROUND - 2, 1.8, x - 6, GROUND - 8, 1.6, M.wood); R.limb(x + 60, GROUND, 0.9, x + 64, GROUND - 34, 0.7, M.steel); R.rect(x + 57, GROUND - 26, 14, 2, M.gold[1]); R.poly([x - 80, GROUND, x - 76, GROUND - 34, x - 66, GROUND - 40, x - 56, GROUND - 34, x - 52, GROUND], (a, b) => (a > x - 58 ? S[4] : S[2])); }
  if (def.boss) { const x = w / 2; R.rect(x - 56, GROUND - 6, 112, 6, S[3]); R.rect(x - 56, GROUND - 6, 112, 1, S[5]); R.rect(x - 34, GROUND - 26, 68, 20, S[2]); R.rect(x - 38, GROUND - 30, 76, 5, S[4]); R.rect(x - 38, GROUND - 30, 76, 1, S[5]); R.poly([x - 14, GROUND - 30, x + 14, GROUND - 30, x + 14, GROUND - 12, x, GROUND - 7, x - 14, GROUND - 12], M.scarf[0]); candles(x - 28, GROUND - 30, 4); candles(x + 28, GROUND - 30, 4); }
  R.put(); return { cv: R.cv, ctx: R.ctx, cand };
}
function foreLayer(w, seed) {
  const R = new Raster(w, ROOM_H), rnd = mkRng(seed + 4), c = hex('#06050b');
  for (let x = 40; x < w; x += 190 + rnd() * 170) { if (rnd() < 0.5) { const n = 70 + rnd() * 110; for (let y = 100; y < 130 + n; y += 6) R.ring(x, y, (y / 6 | 0) % 2 ? 2.4 : 3.4, 1.4, c); R.ell(x, 136 + n, 7, 9, c); R.rect(x - 9, 142 + n, 18, 3, c); } else { const h = 26 + rnd() * 30; R.rect(x - 1, ROOM_H - 40 - h, 3, h + 40, c); R.rect(x - 9, ROOM_H - 42 - h, 19, 2, c); for (const k of [-8, 0, 8]) R.rect(x + k, ROOM_H - 50 - h, 2, 9, c); } }
  for (let x = 0; x < w; x++) { const h = 6 + Math.sin(x * 0.05 + seed) * 4 + Math.sin(x * 0.17) * 3; R.rect(x, ROOM_H - h, 1, h, c); }
  return R.put();
}
class Room {
  constructor(i) {
    const d = ROOMS[i]; this.i = i; this.def = d; this.w = d.w; this.seed = 11 + i * 37; [this.plats, this.solids] = [d.plats, d.solids].map(l => l.map(p => ({ x: p[0], y: p[1], w: p[2] })));
    this.sky = skyLayer(TH[d.id], Math.round(d.w * 0.35 + 640), this.seed); const wl = wallLayer(d, Math.round(d.w * 0.7 + 260), this.seed); this.wall = wl.cv; this.win = wl.lights;
    const fl = floorLayer(d, d.w, this.seed); this.floor = fl.cv; this.fctx = fl.ctx; this.cand = fl.cand; this.fore = foreLayer(Math.round(d.w * 1.4), this.seed); this.stains = 0; this.dark = 0;
    this.shaft = this.mkShaft(d.ice ? '#d8f6ff' : d.id === 'thorns' ? '#e07ab0' : d.forge ? '#ff8a3a' : d.id === 'altar' ? '#c25a8a' : d.id === 'library' ? '#9d86d8' : d.open ? '#9ae0d8' : '#8fb0ff');
  }
  mkShaft(col) { const w = 150, h = 250, cv = mkCanvas(w, h), c = cv.getContext('2d'); c.fillStyle = col; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const u = (x - y * 0.36 - 8) / 46; if (u > 0 && u < 1 && (1 - y / h) * 0.3 * Math.sin(u * 3.14) > dith(x, y) * 0.55) c.fillRect(x, y, 1, 1); } return cv; }
  stain(x, y, r) { if (this.stains++ > 900) return; this.fctx.fillStyle = Math.random() < 0.5 ? '#78102f' : '#4a0c22'; this.fctx.fillRect(Math.round(x), Math.round(y), r + 1, 1); }
  back(c, cx, cy, W, H, t) {
    c.drawImage(this.sky, -Math.round(cx * 0.2) - 20, -cy);
    const wx = -Math.round(cx * 0.62) - 60; c.drawImage(this.wall, wx, -cy);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = this.dark ? 0.25 : 0.55 + Math.sin(t * 0.7) * 0.08; if (this.def.id !== 'camp') for (const l of this.win) c.drawImage(this.shaft, wx + l[0] - 14, l[1] - cy); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.drawImage(this.floor, -cx, -cy);
  }
  flames(c, cx, cy, t) {
    if (!this.dark) for (const [x, y] of this.cand) { const f = Math.sin(t * 13 + x * 1.7) > 0; c.fillStyle = '#ff6a1f'; c.fillRect(x - 1 - cx, y - 2 - cy, 3, 3); c.fillStyle = '#ffb52e'; c.fillRect(x - cx, y - (f ? 5 : 4) - cy, 1, 4); c.fillRect(x - 1 - cx, y - 1 - cy, 3, 1); c.fillStyle = '#fff2b0'; c.fillRect(x - cx, y - 1 - cy, 1, 2); }
    if (this.def.camp) { const x = this.w / 2 - cx, y = GROUND - 6 - cy; for (let i = -7; i <= 7; i++) { const h = (1 - Math.abs(i) / 8) * (20 + Math.sin(t * 11 + i) * 5 + Math.sin(t * 17 + i * 2.3) * 4); for (const [k, col] of [[1, '#ff6a1f'], [0.68, '#ffb52e'], [0.36, '#fff2b0']]) { c.fillStyle = col; if (Math.abs(i) < 8 * k) c.fillRect(Math.round(x + i), Math.round(y - h * k), 1, Math.ceil(h * k)); } } }
  }
}
