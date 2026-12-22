'use strict';
/* 턴제판 자동 시험. 길 하나를 처음부터 끝까지 가고, 자리마다 이긴 비율 · 라운드와 유품마다 끝까지 간 비율을 낸다. 고정 씨앗이라 같은 코드면 결과가 같다.
   실행: node tools/turn-sim.js [판 수] [성향]
   한 가지만 바꿔 견주기(같은 씨앗): START=유품(처음부터 갖고 시작) · WAY=자리(갈림길에서 늘 그쪽) · PICK=a|b(사건에서 늘 그쪽) · EV=사건
   성향: 무작정(아무 기술이나 아무에게), 따로(표식을 모르고 가장 센 것만), 서툰(한 수만 보고 셋 가운데 하나꼴로 둘째 좋은 수를 둔다), 잇기(다음 한 수까지 보고 표식과 예고를 쓴다). 유품과 갈림길은 모두 아무렇게나 고른다 */
const { NODES, ROAD, EVENTS, Run } = require('../turn/js/15-road.js'), N = +process.argv[2] || 200, HOW = process.argv[3] ? [process.argv[3]] : ['무작정', '따로', '서툰', '잇기'];
if (process.env.CFG) eval(process.env.CFG); // 수치 시험: CFG='SKILLS.b_exec.pow = 40; NODES.throne.a = 1'
const { START, WAY, PICK, EV } = process.env;
function plays(b) { const r = []; b.heroes.forEach((u, i) => { if (u.dead || u.acted) return; for (const id of b.skills(u)) { if (!b.can(u, id)) continue; const S = SKILLS[id]; if (S.all || (S.ally && S.ally !== 'one')) r.push([i, id, -1]); else (S.ally ? b.heroes : b.foes).forEach((t, k) => { if (!t.dead) r.push([i, id, k]); }); } }); return r; }
const run = (b, [i, id, k]) => b.act(b.heroes[i], id, k < 0 ? null : (SKILLS[id].ally ? b.heroes : b.foes)[k]);
function value(b) { // 적에게 남은 생명력, 우리가 맞을 피해, 쓰러질 사람
  if (b.over === 'win') return 1e4 + b.heroes.reduce((s, h) => s + h.hp, 0); let v = b.leg * 5; for (const f of b.live('foe')) v -= f.hp * 0.8 + 14 + (f.mark ? -4 : 0) + (f.ward ? 8 : 0); const take = b.threat();
  b.heroes.forEach((h, i) => { if (h.dead) return; const hp = h.hp - take[i]; v += Math.min(h.hp, hp) * 0.7 + (hp <= 0 ? -90 : hp < 20 ? -12 : 0); }); return v;
}
function choose(b, how, rnd) {
  const L = plays(b); if (how === '무작정') return L[Math.floor(rnd() * L.length)];
  if (how === '따로') { let best = L[0], bv = -1; for (const p of L) { const S = SKILLS[p[1]], v = S.pow ? S.pow * S.hits * (S.all ? b.live('foe').length : 1) - p[2] * 0.1 : 0; if (v > bv) { bv = v; best = p; } } return best; }
  if (how === '서툰') { const o = L.map(p => { const c = b.copy(); run(c, p); return [value(c), p]; }).sort((x, y) => y[0] - x[0]); return o[rnd() < 0.33 && o[1] ? 1 : 0][1]; }
  let best = L[0], bv = -1e9; for (const p of L) { const c = b.copy(); run(c, p); let v = value(c); if (!c.over) for (const q of plays(c)) { const d = c.copy(); run(d, q); v = Math.max(v, value(d)); } if (v > bv) { bv = v; best = p; } } return best;
}
for (const how of HOW) {
  const at = {}, rel = {}, use = {}, dealt = {}, fell = {}, fork = {}; // 기술을 쓴 횟수, 인물이 준 피해, 쓰러진 횟수, 갈림길마다 끝까지 간 비율
  let done = 0, rounds = 0, acts = 0;
  for (let s = 1; s <= N; s++) {
    let q = s * 97; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, R = new Run({ seed: s * 7919, rel: START ? [START] : [] }); let lost = false; const way = [];
    while (R.step < ROAD.length && !lost) {
      const f = R.forks(); R.at = f[Math.floor(rnd() * f.length)]; if (f.includes(WAY)) R.at = WAY; if (f.length > 1) way.push(R.at); const N0 = NODES[R.at], A = at[R.at] = at[R.at] || { t: 0, w: 0, r: 0, hp: 0 }; A.t++; A.hp += R.hp.reduce((a, b) => a + b, 0) / 292; const back = Run.load(JSON.parse(JSON.stringify(R.save()))); if (!back) throw new Error('저장본이 읽히지 않음');
      if (N0.k === 'fight') {
        const b = R.battle(R.at); while (!b.over && b.round < 60) { b.start(); while (!b.over && b.waiting().length) { const e = run(b, choose(b, how, rnd)), u = e[0].u.id; acts++; use[e[0].id] = (use[e[0].id] || 0) + 1; for (const x of e) { if (x.k === 'hit') dealt[u] = (dealt[u] || 0) + x.n; for (const y of x.splash || []) dealt[u] = (dealt[u] || 0) + y.n; } } for (const e of b.live('foe')) if (!b.over && !e.dead) b.foeAct(e); for (const v of [...b.heroes, ...b.foes]) if (!Number.isFinite(v.hp)) throw new Error('값이 깨짐'); if (b.leg < 0 || b.leg > RULE.legMax) throw new Error('유산이 깨짐'); }
        for (const h of b.heroes) if (h.dead) fell[h.id] = (fell[h.id] || 0) + 1; A.r += b.round; rounds += b.round; if (b.over !== 'win') { lost = true; break; } R.won(b);
      } else if (N0.k === 'rest') R.rest(N0); else { const e = EV ? EVENTS[EV] : R.event(), c = rnd() < 0.5 ? 'a' : 'b'; R.choose(e[PICK || c]); }
      A.w++; while (R.gift > 0) { const o = R.offer(); R.take(rnd() < 0.15 ? '' : o[Math.floor(rnd() * o.length)]); } if (R.step === ROAD.length - 1) { done++; break; } R.next();
    }
    for (const k of way) { const o = fork[k] = fork[k] || [0, 0]; o[0]++; if (!lost) o[1]++; }
    for (const k of Object.keys(RELICS)) { const o = rel[k] = rel[k] || [0, 0, 0, 0]; if (at.throne && R.step === ROAD.length - 1) { const i = R.rel.includes(k) ? 0 : 2; o[i]++; if (!lost) o[i + 1]++; } }
  }
  console.log(`\n${how}: 끝까지 ${Math.round(done / N * 100)}% · 한 판 ${(rounds / N).toFixed(0)}라운드 ${(acts / N).toFixed(0)}번 움직임`);
  for (const l of ROAD) for (const k of l) if (at[k]) { const A = at[k]; console.log(`  ${NODES[k].n} ${Math.round(A.w / A.t * 100)}% (${A.t}판, 들어올 때 생명력 ${Math.round(A.hp / A.t * 100)}%${A.r ? `, ${(A.r / A.t).toFixed(1)}라운드` : ''})`); }
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0), pct = (o, name) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${name(k)} ${Math.round(v / sum(o) * 100)}%`).join(' · ');
  console.log('  쓴 기술:', pct(use, k => SKILLS[k].n)); console.log('  준 피해:', pct(dealt, k => HEROES[k].n), '/ 쓰러짐(판마다):', Object.keys(HEROES).map(k => `${HEROES[k].n} ${((fell[k] || 0) / N).toFixed(2)}`).join(' · ')); console.log('  갈림길을 골랐을 때 끝까지:', Object.entries(fork).map(([k, [a, b]]) => `${NODES[k].n} ${Math.round(b / a * 100)}%`).join(' · '));
  console.log('  유품을 가졌을 때와 없을 때의 보스 승률 차이:', Object.entries(rel).map(([k, [a, b, c, d]]) => `${RELICS[k].n} ${a && c ? Math.round((b / a - d / c) * 100) : '-'}`).join(' · '));
}
