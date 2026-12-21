/* 턴제 전투 규칙. 화면을 모르고, 자동 시험(tools/turn-sim.js)이 같은 코드를 돌린다.
   한눈에: 라운드마다 우리 셋이 원하는 순서로 한 번씩 움직이고, 그다음 적이 예고한 대로 친다. 피해는 흔들리지 않는다.
   치면 그 사람의 표식이 적에게 남는다. 다른 동료가 그 적을 치면 표식이 터지고 유산이 하나 찬다. 무엇이 터지는지는 누가 남겼는지에 달렸다. */
'use strict';
const RULE = { leg: 2, legMax: 6, legRound: 1, legPop: 1, bleed: 14, ember: 12, weak: 0.5, guard: 0.5, wall: 0.5, rage: 1.3 };
const MARKS = {
  blood: { n: '피', d: `터뜨린 사람이 생명력을 ${RULE.bleed} 되찾습니다` },
  toll: { n: '울림', d: '그 적이 이번 라운드에 주는 피해가 절반이 됩니다' },
  ember: { n: '불씨', d: `모든 적이 ${RULE.ember} 피해를 입습니다` },
};
/* pow 한 번 피해, hits 횟수, all 모두, pop 표식을 터뜨릴 때 곱하는 값, spell 제자리에서 쓰는 주문 */
const SKILLS = {
  b_cut: { n: '베기', type: 'sword', cost: 0, pow: 14, hits: 1, d: '적 하나를 벱니다.' },
  b_blood: { n: '혈흔 베기', type: 'sword', cost: 1, pow: 13, hits: 2, d: '적 하나를 두 번 벱니다.' },
  b_exec: { n: '붉은 처형', type: 'sword', cost: 3, pow: 38, hits: 1, pop: 2, d: '적 하나를 꿰뚫습니다. 표식을 터뜨리면 피해가 두 배입니다.' },
  w_bash: { n: '내려치기', type: 'blunt', cost: 0, pow: 12, hits: 1, d: '적 하나를 칩니다.' },
  w_taunt: { n: '방패 밀치기', type: 'blunt', cost: 1, pow: 18, hits: 1, taunt: 1, d: '적 하나를 밀치고, 그 적이 나를 노리게 합니다.' },
  w_wall: { n: '성벽', type: 'blunt', cost: 2, ally: 'all', wall: 1, d: '이번 라운드에 모두가 받는 피해를 절반으로 줄입니다.' },
  e_spark: { n: '불씨 화살', type: 'fire', cost: 0, pow: 11, hits: 1, spell: 1, d: '적 하나에게 불씨를 쏩니다.' },
  e_storm: { n: '화염 폭풍', type: 'fire', cost: 2, pow: 15, hits: 1, all: 1, spell: 1, d: '모든 적을 태웁니다. 저마다 표식이 터집니다.' },
  e_heal: { n: '온기', cost: 1, ally: 'one', heal: 34, d: '한 사람의 생명력을 34 되찾아 줍니다.' },
  guard: { n: '방어', cost: 0, ally: 'self', guard: 1, d: '이번 라운드에 내가 받는 피해를 절반으로 줄입니다.' },
};
/* will: 쓰러지면 남은 동료에게 물려주는 기술 */
const HEROES = {
  blade: { n: '마검사', hp: 92, mark: 'blood', skills: ['b_cut', 'b_blood', 'b_exec', 'guard'], will: 'b_exec' },
  warden: { n: '파수꾼', hp: 126, mark: 'toll', skills: ['w_bash', 'w_taunt', 'w_wall', 'guard'], will: 'w_wall' },
  elem: { n: '원소술사', hp: 74, mark: 'ember', skills: ['e_spark', 'e_storm', 'e_heal', 'guard'], will: 'e_storm' },
};
const FOES = {
  zealot: { n: '광신도', hp: 140, atk: 24, plan: ['atk', 'atk', 'big'] },
  shield: { n: '방패 수도사', hp: 200, atk: 27, plan: ['atk', 'big', 'atk'] },
  priest: { n: '화형 사제', hp: 125, atk: 17, plan: ['atk', 'flame'] },
  abbot: { n: '검은 수도원장', hp: 800, atk: 33, boss: 1, plan: ['atk', 'halo', 'big', 'doom'] },
};
const MOVE = { atk: { n: '공격', mul: 1 }, big: { n: '큰 공격', mul: 2.4, big: 1 }, flame: { n: '화형', mul: 1.5, all: 1, big: 1 }, halo: { n: '부서진 후광', mul: 0.7, all: 1 }, doom: { n: '심판', mul: 1.9, all: 1, big: 1 } };
const FIGHTS = [{ foes: ['priest', 'shield', 'zealot'], n: '검은 예배당' }, { foes: ['abbot'], n: '검은 수도원장', cut: 'abbot' }];

class Battle {
  constructor(i, seed, heroes) {
    this.i = i; this.rs = seed >>> 0 || 1; this.round = 0; this.leg = RULE.leg - RULE.legRound; this.wall = 0; this.over = '';
    this.heroes = heroes || Object.keys(HEROES).map(id => ({ side: 'hero', id, ...HEROES[id], hpMax: HEROES[id].hp }));
    for (const h of this.heroes) Object.assign(h, { guard: 0, acted: 0, dead: h.hp <= 0 });
    this.foes = FIGHTS[i].foes.map((id, k) => ({ side: 'foe', id, key: id + k, ...FOES[id], hpMax: FOES[id].hp, mark: '', weak: 0, p: k === 2 ? 1 : 0, aim: null })); for (const f of this.foes) if (f.boss) f.p = Math.floor(this.rnd() * f.plan.length); // 보스는 판마다 다른 순서로 시작한다
  }
  rnd() { let a = this.rs = (this.rs + 0x6D2B79F5) >>> 0, t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  live(side) { return (side === 'hero' ? this.heroes : this.foes).filter(u => !u.dead); }
  /* 라운드 시작: 유산이 차고, 적이 무엇을 누구에게 할지 정해 보여 준다 */
  start() {
    this.round++; this.leg = Math.min(RULE.legMax, this.leg + RULE.legRound); this.wall = 0; for (const h of this.heroes) h.guard = h.acted = 0;
    const l = this.live('hero'); for (const f of this.live('foe')) { f.weak = 0; f.aim = l[Math.floor(this.rnd() * l.length)]; }
  }
  waiting() { return this.live('hero').filter(h => !h.acted); }
  move(f) { return f.plan[f.p % f.plan.length]; }
  /* 지금 상태에서 이 적이 h에게 줄 피해. 화면의 예고와 실제 값이 같은 함수를 쓴다 */
  dmg(f, h) { return Math.max(1, Math.round(f.atk * MOVE[this.move(f)].mul * (f.rage ? RULE.rage : 1) * (f.weak ? RULE.weak : 1) * (h.guard ? RULE.guard : 1) * (this.wall ? RULE.wall : 1))); }
  aims(f) { const l = this.live('hero'); return MOVE[this.move(f)].all ? l : [f.aim && !f.aim.dead ? f.aim : l[0]].filter(Boolean); }
  /* 쓰러진 동료가 물려준 기술까지 */
  skills(u) { return [...u.skills, ...this.heroes.filter(h => h.dead).map(h => h.will)]; }
  can(u, id) { return this.leg >= SKILLS[id].cost; }
  /* u가 t를 치면 터질 표식 */
  pops(u, t) { return t && t.side === 'foe' && t.mark && t.mark !== u.mark ? t.mark : ''; }
  act(u, id, t) {
    const S = SKILLS[id], ev = [{ k: 'act', u, id, t }]; this.leg -= S.cost; u.acted = 1;
    if (S.guard) { u.guard = 1; ev.push({ k: 'guard', t: u }); return ev; }
    if (S.wall) { this.wall = 1; for (const h of this.live('hero')) ev.push({ k: 'guard', t: h }); return ev; }
    if (S.heal) { ev.push({ k: 'heal', t, n: this.mend(t, S.heal) }); return ev; }
    const L = S.all ? this.live('foe') : [t], pop = new Map(L.map(f => [f, this.pops(u, f)]));
    for (let i = 0; i < S.hits; i++) for (const f of L) { if (f.dead) continue; const m = i ? '' : pop.get(f), e = this.hurt(f, S.pow * (pop.get(f) && S.pop ? S.pop : 1), { k: 'hit', i, type: S.type, pop: m }); ev.push(e); if (m) this.burst(u, f, m, e); }
    for (const f of L) if (!f.dead) { f.mark = u.mark; if (S.taunt) f.aim = u; }
    this.check(ev); return ev;
  }
  /* 미리 보기: 사본에서 그대로 해 본다. 적마다 잃을 생명력, 우리가 되찾을 생명력, 그 뒤 우리가 맞을 피해 */
  copy() { const c = Object.assign(Object.create(Battle.prototype), this), m = new Map(); c.heroes = this.heroes.map(h => { const x = { ...h }; m.set(h, x); return x; }); c.foes = this.foes.map(f => { const x = { ...f, aim: m.get(f.aim) }; m.set(f, x); return x; }); c.of = m; return c; }
  look(u, id, t) { const c = this.copy(), of = c.of; c.act(of.get(u), id, t ? of.get(t) : null); return { lose: this.foes.map((f, i) => f.hp - c.foes[i].hp), gain: this.heroes.map((h, i) => c.heroes[i].hp - h.hp), take: c.threat() }; }
  threat() { const n = this.heroes.map(() => 0); for (const f of this.live('foe')) for (const h of this.aims(f)) n[this.heroes.indexOf(h)] += this.dmg(f, h); return n; }
  burst(u, f, m, e) { f.mark = ''; this.leg = Math.min(RULE.legMax, this.leg + RULE.legPop); if (m === 'blood') e.mend = this.mend(u, RULE.bleed); if (m === 'toll') f.weak = 1; if (m === 'ember') e.splash = this.live('foe').map(x => this.hurt(x, RULE.ember, { k: 'splash', type: 'fire' })); }
  mend(h, n) { const v = Math.min(h.hpMax - h.hp, n); h.hp += v; return v; }
  hurt(f, n, e) { n = Math.round(n); f.hp -= n; Object.assign(e, { t: f, n }); if (f.hp <= 0) { f.hp = 0; f.dead = 1; f.mark = ''; e.dead = 1; } else if (f.boss && !f.rage && f.hp < f.hpMax * 0.5) { f.rage = 1; e.rage = 1; } return e; }
  foeAct(f) {
    const m = this.move(f), M = MOVE[m], L = this.aims(f), ev = [{ k: 'foe', u: f, m, t: M.all ? null : L[0] }];
    for (const h of L) { const n = this.dmg(f, h), e = { k: 'hurt', t: h, n, soft: !!(h.guard || this.wall || f.weak) }; h.hp -= n; if (h.hp <= 0) { h.hp = 0; h.dead = 1; e.dead = 1; } ev.push(e); }
    f.p++; this.check(ev); return ev;
  }
  check(ev) { if (!this.live('foe').length) this.over = 'win'; else if (!this.live('hero').length) this.over = 'lose'; if (this.over) ev.push({ k: 'end', r: this.over }); }
}
if (typeof module !== 'undefined') module.exports = { RULE, MARKS, SKILLS, HEROES, FOES, FIGHTS, MOVE, Battle };
