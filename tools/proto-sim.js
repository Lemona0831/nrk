/* 새 판 시제품 자동 시험 (12월 18일): node tools/proto-sim.js [판 수] [직업]
   성향 둘: 기본(가장 센 행동) · 신중(큰 공격 · 영창 앞에서 방어). 판은 고정 씨앗이라 같은 코드면 결과가 같다 */
'use strict';
const D = require('../proto/data.js'); Object.assign(globalThis, D);
const E = require('../proto/engine.js');
const N = +process.argv[2] || 200, ONLY = process.argv[3];
if (process.env.CFG) new Function('P', 'CLASSES', 'SKILLS', 'FOES', process.env.CFG)(P, CLASSES, SKILLS, FOES);
function incoming(b) { let s = 0, big = 0; for (const f of E.alive(b)) { if (f.broken || f.s.stun) continue; const I = E.intentOf(f); if (I.k === 'atk') s += I.n; if (I.k === 'big') { s += I.n; big = 1; } if (I.k === 'chant' && I.left <= 1) { s += I.n; big = 1; } } return { s, big }; }
function choose(run, careful) {
  const b = run.battle; const al = E.alive(b);
  if (run.hp < E.hpMax(run) * 0.35) { const i = run.cons.indexOf('heal'); if (i >= 0 && !b.consUsed) return { k: 'cons', i }; }
  if (!b.consUsed && run.cons.includes('bomb') && al.length >= 2) return { k: 'cons', i: run.cons.indexOf('bomb') };
  const inc = incoming(b);
  // 큰 공격 · 영창을 하는 적을 무너뜨릴 수 있으면 먼저
  const threat = al.filter(f => { const I = E.intentOf(f); return I.k === 'big' || (I.k === 'chant'); }).sort((x, y) => (x.brkMax - x.brk) - (y.brkMax - y.brk))[0];
  const acts = [{ k: 'basic' }].concat(run.skills.filter(id => SKILLS[id].c <= b.ys).map(id => ({ k: 'skill', id })));
  const alt = a => run.cls === 'spellblade' && b.lastKind && (a.k === 'basic' ? 'cut' : SKILLS[a.id].kind) !== b.lastKind ? CLASSES.spellblade.alt * 0.8 : 0;
  const val = a => alt(a) + val0(a);
  const val0 = a => { if (a.k === 'basic') return P.basic.dmg + run.basicUp + 0.1 * P.basic.brk; const S = SKILLS[a.id]; let v = E.skillVal(run, a.id, 'dmg') * (S.t === 'all' ? al.length : 1) + (S.brk || 0) * 0.25 + E.skillVal(run, a.id, 'ward') * (inc.s > 0 ? 0.9 : 0.3); if (S.burn) v += b.ward * S.burn; if (S.st) v += 3 * Object.values(S.st).reduce((x, y) => x + y, 0); if (S.c === 3) v *= 0.9; return v / (1 + 0.15 * S.c); };
  if (threat) { const br = acts.filter(a => a.k === 'skill' && SKILLS[a.id].brk && SKILLS[a.id].t !== 'self').map(a => ({ a, need: threat.brkMax - threat.brk, got: SKILLS[a.id].brk })).filter(x => x.got >= x.need)[0]; if (br) return Object.assign({ t: threat.id }, br.a); }
  if (careful && inc.big && inc.s > b.ward && inc.s > run.hp * 0.25) { const self = acts.find(a => a.k === 'skill' && SKILLS[a.id].t === 'self' && E.skillVal(run, a.id, 'ward') >= 7); return self || { k: 'guard' }; }
  if (inc.big && inc.s >= run.hp) return { k: 'guard' };
  const best = acts.sort((x, y) => val(y) - val(x))[0];
  const low = al.slice().sort((x, y) => x.hp - y.hp)[0];
  return Object.assign({ t: (threat || low).id }, best);
}
function playRun(cls, seed, careful) {
  const run = E.newRun(cls, seed); let guard = 0;
  while (guard++ < 5000) {
    if (run.phase === 'map') { const pref = run.hp < E.hpMax(run) * 0.5 ? ['rest', 'treasure', 'fight', 'elite', 'boss'] : ['treasure', 'elite', 'fight', 'rest', 'boss']; const i = run.doors.map(d => pref.indexOf(d)); E.enter(run, i.indexOf(Math.min(...i))); }
    else if (run.phase === 'camp') E.campRest(run, run.skills.find(id => (run.up[id] || 0) < 2));
    else if (run.phase === 'reward') { const R = run.reward; if (R.kind === 'item') E.takeReward(run, 0); else { const o = R.opts; const pri = x => ({ skill: 4, up: 3, ys: 3.5, hp: run.hp < E.hpMax(run) * 0.5 ? 5 : 2, basic: 1 })[x.k]; let bi = 0; o.forEach((x, i) => { if (pri(x) > pri(o[bi])) bi = i; }); E.takeReward(run, bi); } }
    else if (run.phase === 'battle') { const r = E.act(run, choose(run, careful)); if (r) throw new Error('act refused: ' + r); }
    else break;
  }
  return { cls, seed, careful, res: run.phase, floor: run.floor, hp: run.hp, fights: run.stats.fights, rounds: run.battle ? run.battle.round : 0, bossHp: run.phase === 'dead' && run.battle && run.battle.type === 'boss' ? Math.round(run.battle.foes[0].hp / run.battle.foes[0].hpMax * 100) : null };
}
const out = [];
for (const cls of Object.keys(CLASSES).filter(c => !ONLY || c === ONLY)) for (const careful of [0, 1]) for (let i = 0; i < N; i++) out.push(playRun(cls, 1000 + i, careful));
const summ = (L) => { const w = L.filter(r => r.res === 'won').length; const boss = L.filter(r => r.floor === P.floors).length; const fl = {}; for (const r of L) if (r.res === 'dead') fl[r.floor] = (fl[r.floor] || 0) + 1; return '완주 ' + Math.round(w / L.length * 100) + '% · 보스 도달 ' + Math.round(boss / L.length * 100) + '% · 쓰러진 층 ' + JSON.stringify(fl); };
for (const cls of Object.keys(CLASSES).filter(c => !ONLY || c === ONLY)) for (const careful of [0, 1]) console.log(CLASSES[cls].n, careful ? '신중' : '기본', summ(out.filter(r => r.cls === cls && r.careful === careful)));
if (process.env.OUT) require('fs').writeFileSync(process.env.OUT, JSON.stringify(out));
