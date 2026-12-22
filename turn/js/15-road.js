/* 한 판의 길: 여덟 자리, 갈림길 둘, 싸움 뒤에 고르는 유품. 화면을 모르고 자동 시험이 같은 코드를 쓴다 */
'use strict';
if (typeof require !== 'undefined' && typeof module !== 'undefined') Object.assign(globalThis, require('./10-rules.js'));
const NODES = {
  gate: { n: '회랑 어귀', zone: 'cloister', k: 'fight', d: '광신도 하나가 길을 막고 있습니다.', foes: ['zealot'], hp: 1, a: 0.9, music: 'ch1_dungeon' },
  arcade: { n: '달빛 회랑', zone: 'cloister', k: 'fight', d: '광신도 둘이 기다립니다.', foes: ['zealot', 'zealot'], hp: 1.1, a: 1.05, music: 'ch1_dungeon' },
  ossuary: { n: '해골 계단', zone: 'crypt', k: 'fight', d: '셋을 한꺼번에 상대합니다. 이기면 유품을 두 번 고릅니다.', foes: ['shield', 'zealot', 'zealot'], hp: 0.98, a: 0.85, gifts: 2, music: 'ch3_dungeon' },
  altar: { n: '버려진 제단', zone: 'crypt', k: 'rest', d: '싸우지 않고 상처를 돌보고 유품을 하나 고릅니다.', heal: 0.4, gift: 1 },
  vault: { n: '납골당', zone: 'crypt', k: 'fight', d: '방패 뒤에서 사제가 기도합니다.', foes: ['priest', 'shield'], hp: 1.35, a: 1.3, music: 'ch3_dungeon' },
  watch: { n: '파수의 문', zone: 'crypt', k: 'fight', d: '방패 수도사 둘이 지키는 문입니다. 이기면 유품을 두 번 고릅니다.', foes: ['shield', 'shield'], hp: 1.45, a: 1.25, gifts: 2, music: 'ch3_dungeon' },
  voice: { n: '목소리가 나는 방', zone: 'crypt', k: 'event', d: '무엇이 있는지 알 수 없습니다. 싸움은 없습니다.' },
  nave: { n: '검은 예배당', zone: 'chapel', k: 'fight', d: '남은 수도사들이 모여 있습니다.', foes: ['priest', 'shield', 'zealot'], hp: 1.22, a: 0.96, music: 'ch2_boss' },
  fire: { n: '마지막 촛불', zone: 'chapel', k: 'rest', d: '문 너머에서 종이 울립니다. 여기서 숨을 고릅니다.', heal: 0.4 },
  throne: { n: '검은 수도원장', zone: 'chapel', k: 'fight', d: '', foes: ['abbot'], hp: 1.1, a: 1.05, cut: 'abbot', music: 'ch1_boss', gifts: 0 },
};
const ROAD = [['gate'], ['arcade'], ['ossuary', 'altar'], ['vault'], ['watch', 'voice'], ['nave'], ['fire'], ['throne']];
/* 사건: 고르면 어떻게 되는지 미리 다 보인다. 모험은 값을 알고 하는 것이다 */
const EVENTS = {
  name: { n: '벽 너머의 목소리', t: '벽 안쪽에서 누군가 셋의 이름을 차례로 부릅니다. 부르는 순서가 쓰러질 순서 같습니다.', a: { n: '대답한다', d: '모두 생명력을 5 잃고 유품을 하나 고릅니다.', hurt: 5, gift: 1 }, b: { n: '귀를 막는다', d: '모두 생명력을 35% 되찾습니다.', heal: 0.35 } },
  cup: { n: '마르지 않는 잔', t: '제단 위의 잔이 비어 있는데 바닥이 젖어 있습니다. 누군가 매일 채웠고, 이제 아무도 오지 않습니다.', a: { n: '피를 붓는다', d: '가장 튼튼한 사람이 생명력을 10 잃고, 다음 두 싸움을 유산 3개 더 가지고 시작합니다.', tank: 10, leg: 2 }, b: { n: '잔을 엎는다', d: '모두 생명력을 35% 되찾습니다.', heal: 0.35 } },
  grave: { n: '이름이 셋 새겨진 무덤', t: '갓 판 무덤에 이름이 셋 새겨져 있습니다. 돌은 오래됐는데 이름은 우리 것입니다.', a: { n: '무덤을 연다', d: '유품을 하나 고릅니다. 다음 싸움의 적은 방패를 세우고 시작합니다.', gift: 1, ward: 1 }, b: { n: '흙을 덮어 준다', d: '모두 생명력을 35% 되찾습니다.', heal: 0.35 } },
};
/* 판이 끝날 때마다 하나씩 남는 기록. at: 어디까지 갔을 때 나오는 이야기인지 */
const STORIES = [
  { id: 's1', at: 'cloister', n: '첫 번째 종지기', t: '종지기는 밤마다 종을 세 번 쳤다. 네 번째 소리가 들리기 시작한 날부터는 치지 않았다. 종은 그 뒤로도 울렸다.' },
  { id: 's2', at: 'cloister', n: '회랑의 약속', t: '셋은 회랑 어귀에서 약속했다. 하나가 쓰러지면 남은 둘이 그 사람의 기술로 싸우기로. 유산이라는 말은 그날 생겼다.' },
  { id: 's3', at: 'cloister', n: '돌아온 발자국', t: '눈 위에 셋의 발자국이 있다. 들어간 것보다 나온 것이 하나 많다.' },
  { id: 's4', at: 'crypt', n: '뼈를 세는 사람', t: '납골당지기는 해골을 날마다 셌다. 수가 줄어든 날이 아니라 늘어난 날에 문을 잠갔다.' },
  { id: 's5', at: 'crypt', n: '방패에 새긴 글', t: '방패 안쪽에 작게 적혀 있다. 나를 막지 말고 내 뒤에 있는 것을 막아라.' },
  { id: 's6', at: 'crypt', n: '사제의 마지막 기도문', t: '불이 사람을 깨끗하게 한다고 배웠다. 불이 먼저 나를 알아보았다. 그것만은 배우지 못했다.' },
  { id: 's7', at: 'chapel', n: '세 개의 의자', t: '예배당 맨 앞줄에 의자가 셋 비어 있다. 먼지가 쌓이지 않은 자리도 그 셋뿐이다.' },
  { id: 's8', at: 'chapel', n: '원장의 편지', t: '이곳에 오는 이들에게. 나는 너희를 막으려는 것이 아니다. 너희가 세 번째라는 것을 알려 주려는 것이다.' },
  { id: 's9', at: 'win', n: '문이 열린 날', t: '원장이 쓰러지자 종이 멈췄다. 아래로 내려가는 계단이 드러났고, 계단 밑에서 네 번째 종소리가 올라왔다.' },
  { id: 's10', at: 'win', n: '세 번째 셋', t: '계단 첫 칸에 이름이 새겨져 있다. 앞서 온 셋의 이름이었고, 글씨는 우리 가운데 한 사람의 것이었다.' },
];
/* 저장할 수 있는 한 판. 자리마다 처음 상태를 적어 두어 닫았다 열어도 같은 싸움이 나온다 */
class Run {
  constructor(o = {}) { const n = Object.keys(HEROES); this.seed = o.seed >>> 0 || 1; this.step = o.step || 0; this.at = o.at || ''; this.hp = o.hp || n.map(id => HEROES[id].hp); this.rel = (o.rel || []).filter(k => RELICS[k]); this.leg = o.leg || 0; this.ward = o.ward || 0; this.gift = o.gift || 0; this.rounds = o.rounds || 0; this.kills = o.kills || 0; }
  save() { const { seed, step, at, hp, rel, leg, ward, gift, rounds, kills } = this; return { seed, step, at, hp: [...hp], rel: [...rel], leg, ward, gift, rounds, kills }; }
  /* 저장본이 깨졌으면 없던 것으로 친다 */
  static load(o) { return o && Number.isInteger(o.step) && o.step >= 0 && o.step < ROAD.length && Array.isArray(o.hp) && o.hp.length === 3 && o.hp.every((h, i) => Number.isFinite(h) && h > 0 && h <= HEROES[Object.keys(HEROES)[i]].hp) && Array.isArray(o.rel) && (!o.at || ROAD[o.step].includes(o.at)) ? new Run(o) : null; }
  rnd(k) { return mulberry(this.seed + this.step * 7919 + k * 104729); }
  heroes() { return Object.keys(HEROES).map((id, i) => ({ side: 'hero', id, ...HEROES[id], hpMax: HEROES[id].hp, hp: this.hp[i] })); }
  forks() { return ROAD[this.step]; }
  battle(id, seed) { const N = NODES[id]; return new Battle({ foes: N.foes, k: N.hp, a: N.a, ward: this.ward, leg: this.leg ? 3 : 0 }, seed || (this.rnd(1) * 1e9) | 0, this.heroes(), this.rel); }
  /* 이긴 뒤: 쓰러진 사람은 생명력 30%로 일어난다 */
  won(b) { this.hp = b.heroes.map(h => Math.max(Math.round(h.hpMax * 0.3), h.hp)); this.rounds += b.round; this.kills += b.foes.length; this.ward = 0; this.leg = Math.max(0, this.leg - 1); const N = NODES[this.at]; this.gift = N.gifts === undefined ? 1 : N.gifts; }
  rest(N) { this.mend(N.heal); this.gift = N.gift || 0; }
  mend(k) { this.hp = this.hp.map((h, i) => { const m = Object.values(HEROES)[i].hp; return Math.min(m, h + Math.round(m * k)); }); }
  offer() { const l = Object.keys(RELICS).filter(k => !this.rel.includes(k)), r = []; for (let i = 0; i < 3 && l.length; i++) r.push(l.splice(Math.floor(this.rnd(10 + this.gift * 5 + i) * l.length), 1)[0]); return r; }
  take(id) { this.gift--; if (id) this.rel.push(id); else this.mend(0.25); }
  event() { const k = Object.keys(EVENTS); return EVENTS[k[Math.floor(this.rnd(3) * k.length)]]; }
  choose(o) { if (o.hurt) this.hp = this.hp.map(h => Math.max(1, h - o.hurt)); if (o.tank) { const i = this.hp.indexOf(Math.max(...this.hp)); this.hp[i] = Math.max(1, this.hp[i] - o.tank); } if (o.heal) this.mend(o.heal); if (o.leg) this.leg = o.leg; if (o.ward) this.ward = 1; this.gift = o.gift || 0; }
  next() { this.step++; this.at = ''; this.gift = 0; }
}
function mulberry(a) { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
if (typeof module !== 'undefined') module.exports = { NODES, ROAD, EVENTS, STORIES, Run };
