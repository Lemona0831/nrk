/* 턴제 전투 규칙. 화면을 모르고, 자동 시험(tools/turn-sim.js)이 같은 코드를 돌린다.
   한눈에: 약점으로 치면 방패가 깎이고, 0이 되면 붕괴한다. 유산은 라운드마다 하나씩 차고, 기술과 "더 싣기"에 함께 쓴다. */
'use strict';
const RULE = { legStart: 2, legMax: 5, boostMax: 3, weak: 1.35, broken: 2, guard: 0.5, wall: 0.5 };
const TYPES = { sword: '검', blunt: '둔기', fire: '불', ice: '서리', bolt: '번개' };
/* pow 한 번 피해, hits 횟수, all 모두, chip 약점일 때 깎는 방패, low 붕괴한 적에게 더하는 배수 */
const SKILLS = {
  b_cut: { n: '베기', type: 'sword', cost: 0, pow: 13, hits: 1, basic: 1, d: '적 하나를 벱니다. 유산을 실으면 한 번씩 더 벱니다.' },
  b_blood: { n: '혈흔 베기', type: 'sword', cost: 1, pow: 13, hits: 2, d: '적 하나를 두 번 벱니다.' },
  b_ember: { n: '염화 베기', type: 'fire', cost: 1, pow: 27, hits: 1, d: '불붙은 칼로 적 하나를 벱니다.' },
  b_exec: { n: '붉은 처형', type: 'sword', cost: 3, pow: 46, hits: 1, low: 1.5, d: '적 하나를 꿰뚫습니다. 붕괴한 적에게 1.5배 아픕니다.' },
  w_bash: { n: '내려치기', type: 'blunt', cost: 0, pow: 12, hits: 1, basic: 1, d: '적 하나를 칩니다. 유산을 실으면 한 번씩 더 칩니다.' },
  w_ram: { n: '방패 밀치기', type: 'blunt', cost: 1, pow: 15, hits: 1, chip: 2, d: '적 하나를 밀칩니다. 약점이면 방패를 둘 깎습니다.' },
  w_wall: { n: '성벽', cost: 1, ally: 'all', wall: 1, d: '내 다음 차례까지 모두가 받는 피해를 절반으로 줄입니다.' },
  e_bolt: { n: '마력 화살', type: 'bolt', cost: 0, pow: 10, hits: 1, basic: 1, d: '적 하나에게 번개를 쏩니다. 유산을 실으면 한 번씩 더 쏩니다.' },
  e_fire: { n: '화염 폭풍', type: 'fire', cost: 1, pow: 15, hits: 1, all: 1, d: '모든 적을 태웁니다.' },
  e_ice: { n: '서리 창', type: 'ice', cost: 1, pow: 9, hits: 3, d: '적 하나에게 얼음 창 셋을 꽂습니다.' },
  e_heal: { n: '온기', cost: 1, ally: 'one', heal: 38, d: '한 사람의 생명력을 되찾아 줍니다.' },
  guard: { n: '방어', cost: 0, ally: 'self', guard: 1, d: '내 다음 차례까지 받는 피해를 절반으로 줄입니다.' },
};
const HEROES = {
  blade: { n: '마검사', hp: 96, spd: 9, skills: ['b_cut', 'b_blood', 'b_ember', 'b_exec', 'guard'] },
  warden: { n: '파수꾼', hp: 132, spd: 5, skills: ['w_bash', 'w_ram', 'w_wall', 'guard'] },
  elem: { n: '원소술사', hp: 78, spd: 7, skills: ['e_bolt', 'e_fire', 'e_ice', 'e_heal', 'guard'] },
};
/* plan: 차례마다 돌아가는 행동. big 앞의 ready는 힘을 모으는 차례라 붕괴로 끊을 수 있다 */
const FOES = {
  zealot: { n: '광신도', hp: 92, spd: 8, atk: 22, sh: 3, weak: ['sword', 'ice'], plan: ['atk', 'atk', 'ready', 'big'] },
  shield: { n: '방패 수도사', hp: 128, spd: 4, atk: 26, sh: 4, weak: ['blunt', 'bolt'], plan: ['atk', 'ready', 'big'] },
  priest: { n: '화형 사제', hp: 84, spd: 6, atk: 16, sh: 3, weak: ['ice', 'sword'], plan: ['ready', 'flame', 'atk'] },
  abbot: { n: '검은 수도원장', hp: 860, spd: 7, atk: 29, sh: 6, weak: ['blunt', 'fire', 'bolt'], boss: 1, plan: ['atk', 'halo', 'atk', 'ready', 'doom'] },
};
const MOVE = { atk: { n: '공격', mul: 1 }, big: { n: '큰 공격', mul: 2 }, flame: { n: '화형', mul: 1.5, all: 1 }, halo: { n: '부서진 후광', mul: 0.75, all: 1 }, doom: { n: '심판', mul: 2, all: 1 }, ready: { n: '힘을 모읍니다' } };
const FIGHTS = [{ foes: ['priest', 'shield', 'zealot'], n: '검은 예배당' }, { foes: ['abbot'], n: '검은 수도원장' }];

class Battle {
  constructor(i, seed, heroes) {
    this.i = i; this.rs = seed >>> 0 || 1; this.round = 0; this.wall = 0; this.over = '';
    this.heroes = heroes || Object.keys(HEROES).map(id => ({ side: 'hero', id, ...HEROES[id], hpMax: HEROES[id].hp, leg: RULE.legStart - 1 }));
    for (const h of this.heroes) { h.guard = 0; h.dead = h.hp <= 0; }
    this.foes = FIGHTS[i].foes.map((id, k) => ({ side: 'foe', id, key: id + k, ...FOES[id], hpMax: FOES[id].hp, shMax: FOES[id].sh, seen: [], p: k === 2 ? 1 : 0, broken: 0 }));
    this.queue = []; this.next2 = [];
  }
  rnd() { let a = this.rs = (this.rs + 0x6D2B79F5) >>> 0, t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  live(side) { return (side === 'hero' ? this.heroes : this.foes).filter(u => !u.dead); }
  roll() { // 다음 라운드의 순서: 빠른 쪽부터, 조금씩 흔들린다
    const l = []; for (const u of [...this.heroes, ...this.foes]) { if (u.dead) continue; const s = u.spd + this.rnd() * 3; l.push([s, u]); if (u.rage) l.push([s - 5, u]); } return l.sort((a, b) => b[0] - a[0]).map(v => v[1]);
  }
  /* 다음에 움직일 이. 라운드가 바뀌면 유산이 차고 붕괴한 적이 일어선다 */
  advance(ev = []) {
    for (;;) {
      if (this.over) return null;
      if (!this.queue.length) {
        this.round++; this.queue = (this.next2.length ? this.next2 : this.roll()).filter(u => !u.dead); this.next2 = this.roll();
        for (const h of this.live('hero')) h.leg = Math.min(RULE.legMax, h.leg + 1);
        for (const f of this.live('foe')) if (f.broken && --f.broken === 0) { f.sh = f.shMax; ev.push({ k: 'rise', t: f }); }
        ev.push({ k: 'round', n: this.round });
      }
      const u = this.queue.shift(); if (u.dead || u.broken) continue;
      if (u.side === 'hero') { u.guard = 0; if (u.id === 'warden') this.wall = 0; } return u;
    }
  }
  upcoming() { const ok = u => !u.dead, r = this.next2.filter(u => ok(u) && !(u.broken > 1)); return [this.queue.filter(u => ok(u) && !u.broken), r]; }
  can(u, id, boost = 0) { return u.leg >= SKILLS[id].cost + boost; }
  boostMax(u, id) { return id === 'guard' || SKILLS[id].wall ? 0 : clampN(u.leg - SKILLS[id].cost, 0, RULE.boostMax); }
  act(u, id, t, boost = 0) {
    const S = SKILLS[id], ev = [{ k: 'act', u, id, t, boost }]; u.leg -= S.cost + boost;
    if (S.guard) { u.guard = 1; ev.push({ k: 'guard', t: u }); return ev; }
    if (S.wall) { this.wall = 1; for (const h of this.live('hero')) ev.push({ k: 'guard', t: h }); return ev; }
    if (S.heal) { const n = Math.min(t.hpMax - t.hp, Math.round(S.heal * (1 + 0.5 * boost))); t.hp += n; ev.push({ k: 'heal', t, n }); return ev; }
    const hits = S.basic ? S.hits + boost : S.hits, mul = S.basic ? 1 : 1 + 0.55 * boost;
    for (let i = 0; i < hits; i++) for (const f of S.all ? this.live('foe') : [t]) if (!f.dead) ev.push(this.strike(f, S, mul, i));
    this.check(ev); return ev;
  }
  strike(f, S, mul, i) {
    const weak = f.weak.includes(S.type), found = weak && !f.seen.includes(S.type), was = f.broken; if (!f.seen.includes(S.type)) f.seen.push(S.type);
    const n = Math.max(1, Math.round(S.pow * mul * (weak ? RULE.weak : 1) * (was ? RULE.broken * (S.low || 1) : 1) * (0.94 + this.rnd() * 0.12))), e = { k: 'hit', t: f, n, type: S.type, weak, found, i, was: !!was };
    f.hp -= n; if (weak && !was) { f.sh = Math.max(0, f.sh - (S.chip || 1)); if (!f.sh) { f.broken = 2; e.brk = 1; if (['big', 'flame', 'doom'].includes(this.move(f))) { f.p++; e.cut = 1; } } }
    if (f.hp <= 0) { f.hp = 0; f.dead = 1; e.dead = 1; } else if (f.boss && !f.rage && f.hp < f.hpMax * 0.5) { f.rage = 1; e.rage = 1; } return e;
  }
  move(f) { return f.plan[f.p % f.plan.length]; }
  foeAct(f) {
    const m = this.move(f), M = MOVE[m]; f.p++; const ev = [{ k: 'foe', u: f, m }]; if (m === 'ready') return ev;
    const l = this.live('hero'), W = l.map(h => (h.id === 'warden' ? 1.5 : 1)); let r = this.rnd() * W.reduce((a, b) => a + b, 0), one = l[l.length - 1]; for (let i = 0; i < l.length; i++) if ((r -= W[i]) < 0) { one = l[i]; break; }
    ev[0].t = M.all ? null : one;
    for (const h of M.all ? l : [one]) { const n = Math.max(1, Math.round(f.atk * M.mul * (h.guard ? RULE.guard : 1) * (this.wall ? RULE.wall : 1) * (0.92 + this.rnd() * 0.16))); h.hp -= n; const e = { k: 'hurt', t: h, n, soft: !!(h.guard || this.wall) }; if (h.hp <= 0) { h.hp = 0; h.dead = 1; e.dead = 1; } ev.push(e); }
    this.check(ev); return ev;
  }
  check(ev) { if (!this.live('foe').length) this.over = 'win'; else if (!this.live('hero').length) this.over = 'lose'; if (this.over) ev.push({ k: 'end', r: this.over }); }
}
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
if (typeof module !== 'undefined') module.exports = { RULE, SKILLS, HEROES, FOES, FIGHTS, Battle };
