/* 장비와 능력치. 칸은 셋이고, 상자에서 얻는다. 값은 m(더하는 비율)과 fx(따로 일하는 효과) */
'use strict';
const SLOTS = [['weapon', '무기'], ['armor', '갑옷'], ['charm', '장신구']];
const GEAR = [
  { id: 'whet', slot: 'weapon', n: '검은 숫돌', d: '공격력 +20%', m: { atk: 0.2 } },
  { id: 'iron', slot: 'weapon', n: '종지기의 쇳조각', d: '붕괴력 +40%, 공격 속도 -8%', m: { brk: 0.4, cut: -0.08 } },
  { id: 'rite', slot: 'weapon', n: '제례의 날', d: '공격 속도 +15%', m: { cut: 0.15 } },
  { id: 'grip', slot: 'weapon', n: '피 먹은 손잡이', d: '처형하면 생명력을 12 되찾습니다', fx: 'execHeal' },
  { id: 'mail', slot: 'armor', n: '기운 사슬옷', d: '받는 피해 -18%, 이동 속도 -5%', m: { def: 0.18, run: -0.05 } },
  { id: 'cloak', slot: 'armor', n: '순례자의 외투', d: '이동 속도 +15%', m: { run: 0.15 } },
  { id: 'shroud', slot: 'armor', n: '두꺼운 수의', d: '최대 생명력 +30', m: { hp: 30 } },
  { id: 'thorn', slot: 'armor', n: '가시 띠', d: '맞으면 때린 적에게 피해를 20 돌려줍니다', fx: 'thorn' },
  { id: 'bell', slot: 'charm', n: '금 간 종', d: '간파하면 둘레의 적이 흔들려 붕괴가 찹니다', w: '받아치면 둘레의 적이 흔들려 붕괴가 찹니다', fx: 'bell' },
  { id: 'holy', slot: 'charm', n: '성수병', d: '플라스크로 되찾는 생명력 +50%', m: { heal: 0.5 } },
  { id: 'lamp', slot: 'charm', n: '영혼 등불', d: '유산이 30% 빨리 찹니다', m: { gain: 0.3 } },
  { id: 'bead', slot: 'charm', n: '낡은 묵주', d: '쓰러질 공격을 한 번 버팁니다', fx: 'bead' },
];
const gearOf = id => GEAR.find(g => g.id === id), gearText = (g, h) => (h.kind.guard && g.w) || g.d;
/* 같은 계열의 유산을 둘 이으면 붙는 힘 */
const SETS = { 혈인: ['공격력 +15%', { atk: 0.15 }], 염검: ['유산이 25% 빨리 찹니다', { gain: 0.25 }], 마갑: ['받는 피해 -12%', { def: 0.12 }], 걸음: ['이동 속도 +10%', { run: 0.1 }] };
const lineCount = (h, b) => BOONS.filter(x => x.b === b && h.has(x.id)).length;
Object.assign(Hero.prototype, {
  mod(k) { let v = 0; for (const [s] of SLOTS) { const g = this.gear[s] && gearOf(this.gear[s]); if (g && g.m) v += g.m[k] || 0; } for (const b in SETS) if (SETS[b][1][k] && lineCount(this, b) > 1) v += SETS[b][1][k]; return v; },
  wears(fx) { return SLOTS.some(([s]) => this.gear[s] && gearOf(this.gear[s]).fx === fx); },
  wear(id) { const g = gearOf(id), was = this.maxhp; this.gear[g.slot] = this.gear[g.slot] === id ? null : id; this.maxhp = this.kind.hp + this.mod('hp'); this.hp = Math.max(1, this.hp * this.maxhp / was); }, // 비율을 지켜 갈아입기로 회복되지 않게
  /* 상자에서 얻기: 빈 칸이면 바로 끼운다 */
  loot() { const left = GEAR.filter(g => !this.bag.includes(g.id)); if (!left.length) return null; const g = left[Math.floor(Math.random() * left.length)], free = !this.gear[g.slot]; this.bag.push(g.id); if (free) this.wear(g.id); return { g, free }; },
});
/* 장비 그림: 24×24 */
const GEARART = {
  whet(R) { R.poly([5, 14, 14, 5, 19, 9, 10, 19], (x, y) => (x + y > 26 ? hex('#3a3d52') : hex('#5b6078'))); R.limb(8, 13, 0.7, 14, 7, 0.7, WHITE); R.px(17, 6, CY); R.px(19, 4, WHITE); },
  iron(R) { R.poly([6, 7, 12, 4, 18, 8, 19, 16, 13, 20, 5, 17], (x, y) => (x > 14 ? M.bell[2] : x < 8 ? M.bell[0] : M.bell[1])); R.limb(10, 5, 0.6, 13, 13, 0.6, OUT); R.limb(13, 13, 0.6, 9, 18, 0.6, OUT); },
  rite(R) { R.limb(7, 17, 1.5, 18, 5, 0.8, M.blade); R.limb(5, 14, 1, 10, 19, 1, M.stole); R.limb(4, 20, 1.3, 6, 18, 1.2, M.scarf); },
  grip(R) { R.limb(7, 18, 2.4, 15, 8, 2, M.scarf); for (let i = 0; i < 4; i++) R.limb(7 + i * 2, 15 - i * 2.4, 0.5, 10 + i * 2, 18 - i * 2.4, 0.5, M.boot[2]); R.limb(11, 5, 1.2, 19, 11, 1.2, M.gold); },
  mail(R) { R.poly([5, 6, 9, 4, 15, 4, 19, 6, 20, 11, 17, 11, 17, 20, 7, 20, 7, 11, 4, 11], (x, y) => ((x + y) % 3 === 0 ? M.steel[0] : (x * 2 + y) % 5 === 0 ? M.steel[2] : M.steel[1])); },
  cloak(R) { R.cloth(12, 5, 3, 11, 20, 7, M.robe, { folds: 6, torn: 1 }); R.ell(12, 6, 4, 3, M.hood); R.ell(12, 8, 1.4, 1.4, M.gold); },
  shroud(R) { R.cloth(12, 4, 4, 12, 20, 6.5, M.ivory, { folds: 7 }); R.limb(6, 10, 0.8, 18, 13, 0.8, M.rag); R.limb(6, 15, 0.8, 18, 13, 0.8, M.rag); },
  thorn(R) { R.ring(12, 12, 8, 2.4, M.wood); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; R.limb(12 + Math.cos(a) * 7, 12 + Math.sin(a) * 7, 0.9, 12 + Math.cos(a + 0.2) * 10.5, 12 + Math.sin(a + 0.2) * 10.5, 0.4, M.scarf); } },
  bell(R) { R.poly([9, 7, 15, 7, 17, 15, 20, 18, 4, 18, 7, 15], (x) => (x > 14 ? M.bell[2] : x < 9 ? M.bell[0] : M.bell[1])); R.ell(12, 5, 2, 2, M.bell); R.ell(12, 19, 1.8, 1.8, M.bell); R.limb(13, 8, 0.4, 11, 13, 0.4, OUT); R.limb(11, 13, 0.4, 13, 17, 0.4, OUT); },
  holy(R) { R.ell(12, 14, 6, 6, [hex('#28508f'), hex('#3b9fd8'), hex('#c9f7ff')]); R.rect(10, 4, 4, 6, M.steel[2]); R.rect(9, 3, 6, 2, M.wood[1]); R.rect(11, 11, 2, 7, WHITE); R.rect(9, 13, 6, 2, WHITE); },
  lamp(R) { R.ring(12, 5, 3, 1, M.steel); R.rect(7, 7, 10, 2, M.steel[1]); R.rect(7, 18, 10, 2, M.steel[1]); R.rect(8, 9, 8, 9, hex('#17324a')); R.ell(12, 14, 2.6, 3.6, [hex('#3b9fd8'), CY, WHITE]); R.rect(7, 9, 1, 9, M.steel[2]); R.rect(16, 9, 1, 9, M.steel[2]); },
  bead(R) { for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + 1.9; R.ell(12 + Math.cos(a) * 7, 9 + Math.sin(a) * 6, 1.6, 1.6, M.wood); } R.rect(11, 15, 2, 7, M.gold[1]); R.rect(9, 17, 6, 2, M.gold[1]); },
};
function gearIcon(id) { const R = new Raster(24, 24); GEARART[id](R); R.finish(OUT, RIM, 0.3); return R.put(); }
/* 상자: 방을 비우면 나가는 길에 놓인다 */
function drawChest(c, x, y, open, t) { const b = (col, a, d, w, h) => { c.fillStyle = col; c.fillRect(x + a, y + d, w, h); }; b('#08070d', -12, open ? -13 : -17, 24, open ? 13 : 17); b('#553526', -11, -10, 22, 9); b('#86583a', -11, -10, 22, 1); b('#2c1b17', -11, -3, 22, 2); if (open) { b('#17162b', -10, -12, 20, 3); } else { b('#6b4320', -11, -16, 22, 5); b('#86583a', -10, -16, 20, 1); if (Math.sin(t * 5) > 0) b('#ffffff', 7, -20, 1, 3), b('#ffffff', 6, -19, 3, 1); } for (const k of [-11, -1, 9]) b('#c08a3a', k, open ? -10 : -16, 2, open ? 9 : 15); b('#ffdf8a', -2, -11, 4, 4); }
