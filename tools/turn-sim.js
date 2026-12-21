'use strict';
/* 턴제 전투 자동 시험. 두 싸움을 이어서 하고 이긴 비율과 라운드 수를 낸다. 고정 씨앗이라 같은 코드면 결과가 같다.
   실행: node tools/turn-sim.js [판 수]
   성향: 무작정(아무 기술이나 아무에게), 따로(표식을 모르고 가장 센 것만), 잇기(다음 한 수까지 보고 표식과 예고를 쓴다) */
const { RULE, SKILLS, FIGHTS, Battle } = require('../turn/js/10-rules.js'), N = +process.argv[2] || 200;
function copy(b) { const c = Object.create(Battle.prototype); Object.assign(c, b); const m = new Map(); c.heroes = b.heroes.map(h => { const x = { ...h }; m.set(h, x); return x; }); c.foes = b.foes.map(f => ({ ...f, aim: m.get(f.aim) })); return c; }
function plays(b) { const r = []; b.heroes.forEach((u, i) => { if (u.dead || u.acted) return; for (const id of b.skills(u)) { if (!b.can(u, id)) continue; const S = SKILLS[id]; if (S.all || (S.ally && S.ally !== 'one')) r.push([i, id, -1]); else (S.ally ? b.heroes : b.foes).forEach((t, k) => { if (!t.dead) r.push([i, id, k]); }); } }); return r; }
const run = (b, [i, id, k]) => b.act(b.heroes[i], id, k < 0 ? null : (SKILLS[id].ally ? b.heroes : b.foes)[k]);
function value(b) { // 적에게 남은 생명력, 우리가 맞을 피해, 쓰러질 사람
  if (b.over === 'win') return 1e4; let v = b.leg * 5; for (const f of b.live('foe')) v -= f.hp * 0.8 + 14 + (f.mark ? -4 : 0); const take = new Map(); for (const f of b.live('foe')) for (const h of b.aims(f)) take.set(h, (take.get(h) || 0) + b.dmg(f, h));
  for (const h of b.live('hero')) { const hp = h.hp - (take.get(h) || 0); v += Math.min(h.hp, hp) * 0.7 + (hp <= 0 ? -90 : hp < 20 ? -12 : 0); } return v;
}
function choose(b, how, rnd) {
  const L = plays(b); if (how === '무작정') return L[Math.floor(rnd() * L.length)];
  if (how === '따로') { let best = L[0], bv = -1; for (const p of L) { const S = SKILLS[p[1]], v = S.pow ? S.pow * S.hits * (S.all ? b.live('foe').length : 1) - p[2] * 0.1 : 0; if (v > bv) { bv = v; best = p; } } return best; }
  let best = L[0], bv = -1e9; for (const p of L) { const c = copy(b); run(c, p); let v = value(c); if (!c.over) for (const q of plays(c)) { const d = copy(c); run(d, q); v = Math.max(v, value(d)); } if (v > bv) { bv = v; best = p; } } return best;
}
for (const how of ['무작정', '따로', '잇기']) {
  const win = [0, 0], tried = [0, 0], rounds = [0, 0]; let pops = 0, acts = 0, left = 0;
  for (let s = 1; s <= N; s++) { let hs = null, q = s * 97; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < FIGHTS.length; i++) {
    const b = new Battle(i, s * 7919 + i, hs); tried[i]++;
    while (!b.over && b.round < 60) { b.start(); while (!b.over && b.waiting().length) { const e = run(b, choose(b, how, rnd)); acts++; pops += e.filter(x => x.pop).length; } for (const f of b.live('foe')) if (!b.over) b.foeAct(f); for (const v of [...b.heroes, ...b.foes]) if (!Number.isFinite(v.hp)) throw new Error('값이 깨짐'); if (b.leg < 0 || b.leg > RULE.legMax) throw new Error('유산이 깨짐'); }
    rounds[i] += b.round; if (b.over !== 'win') break; win[i]++; if (i) left += b.live('hero').length; hs = b.heroes; for (const h of hs) h.hp = h.hpMax; } }
  console.log(how, win.map((w, i) => `${FIGHTS[i].n} ${Math.round(w / tried[i] * 100)}% (${(rounds[i] / tried[i]).toFixed(1)}라운드)`).join(' · '), `터뜨린 비율 ${(pops / acts).toFixed(2)}`, win[1] ? `남은 사람 ${(left / win[1]).toFixed(1)}` : '');
}
