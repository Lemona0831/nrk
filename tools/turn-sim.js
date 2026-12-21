'use strict';
/* 턴제 전투 자동 시험. 두 싸움을 이어서 하고 이긴 비율과 라운드 수를 낸다. 고정 씨앗이라 같은 코드면 결과가 같다.
   실행: node tools/turn-sim.js [판 수]
   성향: 기본(기본 공격만), 약점(약점을 찾아 치고 위험하면 회복), 숙련(약점 + 붕괴한 적에게 유산을 몰아 쓰고 큰 공격 앞에서 막는다) */
const { SKILLS, FIGHTS, Battle } = require('../turn/js/10-rules.js'), N = +process.argv[2] || 1000;
const BIG = ['big', 'flame', 'doom'];
function choose(b, u, how) {
  const foes = b.live('foe'), basic = u.skills[0]; if (how === '기본') return [basic, foes[0], 0];
  const low = b.live('hero').sort((x, y) => x.hp / x.hpMax - y.hp / y.hpMax)[0]; if (u.id === 'elem' && u.leg && low.hp < low.hpMax * 0.5) return ['e_heal', low, 0];
  const danger = foes.some(f => !f.broken && BIG.includes(b.move(f))); if (how === '숙련' && danger && u.id === 'warden' && u.leg) return ['w_wall', null, 0];
  let best = null; for (const id of u.skills) { const S = SKILLS[id]; if (!S.pow || !b.can(u, id)) continue; for (const f of foes) {
    const know = f.seen.includes(S.type), weak = know && f.weak.includes(S.type), down = f.broken, boost = how === '숙련' && down ? b.boostMax(u, id) : 0;
    const mul = S.basic ? 1 : 1 + 0.55 * boost, hits = S.basic ? S.hits + boost : S.hits; let v = S.pow * mul * hits * (weak ? 1.35 : 1) * (down ? 2 * (S.low || 1) : 1) * (S.all ? foes.length * 0.8 : 1);
    if (!down) { if (!know) v += 9; if (weak) v += 9 * Math.min(f.sh, hits * (S.chip || 1)) + (f.sh <= hits * (S.chip || 1) ? 14 + (BIG.includes(b.move(f)) ? 25 : 0) : 0); if (how === '숙련' && S.cost > 1) v -= 30; } if (f.hp <= v) v += 12;
    if (!best || v > best[3]) best = [id, f, boost, v]; } }
  return best;
}
for (const how of ['기본', '약점', '숙련']) {
  const win = [0, 0], tried = [0, 0], rounds = [0, 0]; let left = 0;
  for (let s = 1; s <= N; s++) { let hs = null; for (let i = 0; i < FIGHTS.length; i++) {
    const b = new Battle(i, s * 7919 + i, hs); tried[i]++; let n = 0; while (!b.over && n++ < 600) { const u = b.advance(); if (!u) break; if (u.side === 'foe') b.foeAct(u); else { const c = choose(b, u, how); b.act(u, c[0], c[1], c[2]); } for (const v of [...b.heroes, ...b.foes]) if (!Number.isFinite(v.hp) || v.leg < 0) throw new Error('값이 깨짐'); }
    if (n >= 600) throw new Error('끝나지 않음'); rounds[i] += b.round; if (b.over !== 'win') break; win[i]++; hs = b.heroes; for (const h of hs) { h.hp = h.hpMax; h.leg = 1; } if (i) left += hs.filter(h => !h.dead).length; } }
  console.log(how, win.map((w, i) => `${FIGHTS[i].n} ${Math.round(w / tried[i] * 100)}% (${(rounds[i] / tried[i]).toFixed(1)}라운드)`).join(' · '));
}
