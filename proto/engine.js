/* 나락의 유산 새 판 시제품: 규칙 (12월 18일). 화면을 모르고, 같은 코드를 자동 시험(tools/proto-sim.js)이 돌린다 */
'use strict';
if (typeof module !== 'undefined' && typeof P === 'undefined') Object.assign(globalThis, require('./data.js'));
const E = {};
E.rng = run => { let a = run.rs = (run.rs + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
E.pick = (run, arr) => arr[Math.floor(E.rng(run) * arr.length)];
E.shuffle = (run, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(E.rng(run) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
E.fx = (run, k, base) => Object.values(run.items).filter(Boolean).reduce((v, id) => { const f = ITEMS[id].fx[k]; return f == null ? v : k.endsWith('Mul') ? v * f : v + f; }, base);
E.hpMax = run => run.hpBase + E.fx(run, 'hp', 0);

/* ---- 판 ---- */
E.newRun = (cls, seed) => {
  const C = CLASSES[cls];
  const run = { v: 1, cls, rs: (seed >>> 0) || 1, seed, hpBase: C.hp, hp: C.hp, skills: C.start.slice(), up: {}, basicUp: 0, ysMaxUp: 0, items: { w: null, a: null, t: null }, cons: ['heal'], floor: 0, phase: 'map', doors: null, log: [], stats: { fights: 0, rooms: [] } };
  E.nextFloor(run); return run;
};
E.nextFloor = run => {
  run.floor++; run.battle = null; run.reward = null;
  if (run.floor === P.camp) { run.phase = 'camp'; return; }
  if (run.floor === P.floors) { run.doors = ['boss']; run.phase = 'map'; return; }
  const W = [['fight', 6], ['elite', run.floor >= 3 ? 2 : 0], ['rest', run.floor >= 2 ? 1.5 : 0], ['treasure', run.floor >= 2 ? 1 : 0]];
  const roll = () => { let x = E.rng(run) * W.reduce((a, w) => a + w[1], 0); for (const [k, w] of W) { if ((x -= w) < 0) return k; } return 'fight'; };
  let a = roll(), b = roll(); if (a === b && a !== 'fight') b = 'fight';
  run.doors = [a, b]; run.phase = 'map';
};
E.enter = (run, i) => {
  const k = run.doors[i]; run.stats.rooms.push(k);
  if (k === 'fight') return E.startBattle(run, E.pick(run, SQUADS), 'fight');
  if (k === 'elite') return E.startBattle(run, E.pick(run, ELITES), 'elite');
  if (k === 'boss') { if (P.bossHeal) run.hp = Math.min(E.hpMax(run), run.hp + Math.round(E.hpMax(run) * P.bossHeal)); return E.startBattle(run, ['abbot'], 'boss'); }
  if (k === 'rest') { const h = Math.round(E.hpMax(run) * P.rest); run.hp = Math.min(E.hpMax(run), run.hp + h); run.note = '쉼터에서 생명력 ' + h + '를 되찾았습니다.'; return E.nextFloor(run); }
  if (k === 'treasure') { run.reward = { kind: 'item', opts: E.itemOpts(run, 3) }; run.phase = 'reward'; }
};

/* ---- 전투 ---- */
const sc = (run, x, k) => Math.round(x * (k === 'hp' ? P.foeHp : P.foeDmg) * (1 + (k === 'hp' ? P.scaleHp : P.scaleDmg) * (run.floor - 1)));
E.mkFoe = (run, key, i) => { const F = FOES[key]; const hp = sc(run, F.hp, 'hp'); return { id: 'f' + i, key, n: F.n, ico: F.ico, hp, hpMax: hp, dmg: sc(run, F.dmg, 'dmg'), brk: 0, brkMax: F.brk, pi: 0, s: {}, buff: 0, broken: 0, alive: true }; };
E.startBattle = (run, keys, type) => {
  const b = run.battle = { type, round: 1, foes: keys.map((k, i) => E.mkFoe(run, k, i)), ward: 0, ys: Math.min(P.ysMax + run.ysMaxUp, P.ysStart + E.fx(run, 'ysStart', 0)), s: {}, guard: 0, thorn: 0, lastKind: null, consUsed: 0, log: [], summoned: 0, nid: keys.length };
  run.phase = 'battle'; E.log(b, '전투가 시작됩니다.'); return b;
};
E.ysMax = run => P.ysMax + run.ysMaxUp;
E.log = (b, t) => { b.log.push(t); if (b.log.length > 30) b.log.shift(); };
E.alive = b => b.foes.filter(f => f.alive);
E.intentOf = f => { const F = FOES[f.key]; if (f.broken) return { k: 'broken' }; const k = F.plan[f.pi % F.plan.length]; const mul = f.buff ? 1.5 : 1;
  if (k === 'atk') return { k, n: Math.round(f.dmg * mul) };
  if (k === 'big') return { k, n: Math.round(f.dmg * 2.2 * mul) };
  if (k === 'chant') { let left = 0; for (let j = f.pi; FOES[f.key].plan[j % F.plan.length] === 'chant' && left < 9; j++) left++; return { k, n: Math.round(sc0(f, F.chantDmg)), left }; }
  return { k: 'buff' }; };
const sc0 = (f, base) => base * f.dmg / FOES[f.key].dmg;
E.skillVal = (run, id, k) => { const S = SKILLS[id]; const lv = run.up[id] || 0; if (k === 'dmg') return S.dmg ? S.dmg + 3 * lv : 0; if (k === 'ward') return S.ward ? S.ward + 3 * lv : 0; return S[k]; };
E.canAct = (run, a) => { const b = run.battle; if (!b || b.over) return '전투가 끝났습니다'; if (a.k === 'skill') { const S = SKILLS[a.id]; if (S.c > b.ys) return '유산이 모자랍니다'; } if (a.k === 'cons') { if (b.consUsed) return '이번 차례에 이미 썼습니다'; if (!run.cons[a.i]) return '없습니다'; } return null; };
E.addWard = (run, n) => { const b = run.battle; const cap = CLASSES[run.cls].wardCap; const was = b.ward; b.ward = Math.min(cap, b.ward + n); return b.ward - was; };
E.addSt = (o, k, n) => { o.s[k] = (o.s[k] || 0) + n; };
E.hitFoe = (run, f, base, brk, o) => {
  const b = run.battle; if (!f.alive) return 0; o = o || {};
  let d = base * (b.s.weak ? 0.7 : 1) * (f.s.vuln ? 1.3 : 1) * (f.broken ? P.brokenMul : 1);
  d = Math.max(0, Math.round(d)); f.hp -= d;
  if (brk && !f.broken) { f.brk += Math.round(brk * E.fx(run, 'brkMul', 1)); if (f.brk >= f.brkMax) { f.brk = 0; f.broken = 1; const F = FOES[f.key]; if (F.plan[f.pi % F.plan.length] === 'chant') { while (F.plan[f.pi % F.plan.length] === 'chant') f.pi++; E.log(b, f.n + '의 영창이 끊깁니다.'); } E.log(b, f.n + '이 무너집니다.'); const y = E.fx(run, 'breakYs', 0); if (y) b.ys = Math.min(E.ysMax(run), b.ys + y); } }
  if (f.hp <= 0) { f.hp = 0; f.alive = false; E.log(b, f.n + '을 쓰러뜨립니다.'); const h = E.fx(run, 'killHeal', 0); if (h) run.hp = Math.min(E.hpMax(run), run.hp + h); }
  return d;
};
E.act = (run, a) => {
  const why = E.canAct(run, a); if (why) return why;
  const b = run.battle, C = CLASSES[run.cls];
  const tgt = () => { const al = E.alive(b); return al.find(f => f.id === a.t) || al[0]; };
  if (a.k === 'cons') { const k = run.cons.splice(a.i, 1)[0]; b.consUsed = 1;
    if (k === 'heal') { const h = Math.round(E.hpMax(run) * 0.3); run.hp = Math.min(E.hpMax(run), run.hp + h); E.log(b, '회복약으로 생명력 ' + h + '를 되찾습니다.'); }
    if (k === 'clean') { b.s = {}; E.log(b, '정화약으로 해로운 상태를 지웁니다.'); }
    if (k === 'bomb') { for (const f of E.alive(b)) E.hitFoe(run, f, 10, 10); E.log(b, '화염병이 모든 적을 태웁니다.'); }
    E.checkEnd(run); return null; }
  let kind = null;
  if (a.k === 'basic') { kind = 'cut'; const f = tgt(); const d = E.hitFoe(run, f, P.basic.dmg + run.basicUp, P.basic.brk); const bl = E.fx(run, 'basicBleed', 0); if (bl && f.alive) E.addSt(f, 'bleed', bl); E.log(b, '기본 공격: ' + f.n + '에게 ' + d + '.'); }
  else if (a.k === 'guard') { b.guard = 1; let w = 0; if (C.guardWard) w = E.addWard(run, C.guardWard); E.log(b, '방어합니다' + (w ? '. 보호막 +' + w : '') + '.'); }
  else if (a.k === 'skill') {
    const S = SKILLS[a.id]; b.ys -= S.c; kind = S.kind || null;
    let dmg = E.skillVal(run, a.id, 'dmg'); if (dmg) dmg += E.fx(run, 'skillDmg', 0);
    if (S.burn) { const burnt = Math.floor(b.ward * S.burn); b.ward -= burnt; dmg += burnt; }
    const targets = S.t === 'all' ? E.alive(b) : S.t === 'one' ? [tgt()] : [];
    const parts = [];
    for (const f of targets) { let d0 = dmg; if (S.low && f.hp < f.hpMax * 0.4) d0 *= S.low; const wasBroken = f.broken; const d = d0 ? E.hitFoe(run, f, d0, S.brk || 0) : 0; if (S.brk && !d0) E.hitFoe(run, f, 0, S.brk);
      if (S.st && f.alive) for (const k in S.st) if (!(S.brokenOnly && k === 'stun' && !wasBroken)) E.addSt(f, k, S.st[k]);
      if (d) parts.push(f.n + ' ' + d); }
    const w = E.skillVal(run, a.id, 'ward'); let got = 0; if (w) got = E.addWard(run, w);
    if (S.thorn) b.thorn = S.thorn; if (S.guard) b.guard = 1;
    E.log(b, S.n + (parts.length ? ': ' + parts.join(', ') : '') + (got ? ' · 보호막 +' + got : '') + '.');
  }
  if (run.cls === 'spellblade' && kind) { if (b.lastKind && b.lastKind !== kind) { const g = E.addWard(run, C.alt); if (g) E.log(b, '교대: 보호막 +' + g + '.'); } b.lastKind = kind; }
  if (E.checkEnd(run)) return null;
  E.enemyPhase(run); return null;
};
E.hurtMe = (run, f, base, label) => {
  const b = run.battle; let d = base * (f && f.s.weak ? 0.7 : 1) * (b.s.vuln ? 1.3 : 1) * (b.guard ? P.guardCut : 1);
  d = Math.max(0, Math.round(d) - E.fx(run, 'flat', 0)); const ab = Math.min(b.ward, d); b.ward -= ab; d -= ab; run.hp -= d;
  E.log(b, label + ': ' + (ab ? '보호막이 ' + ab + ' 막고 ' : '') + '피해 ' + d + '.');
  if (f && f.alive) { const th = b.thorn + E.fx(run, 'thorn', 0); if (th) E.hitFoe(run, f, th, 0); }
};
E.enemyPhase = run => {
  const b = run.battle;
  for (const f of b.foes.slice()) {
    if (!f.alive || run.hp <= 0) continue; const F = FOES[f.key];
    if (f.broken) { f.broken = 0; E.log(b, f.n + '은 무너져 움직이지 못합니다.'); continue; }
    if (f.s.stun) { f.s.stun = 0; f.pi++; E.log(b, f.n + '은 기절해 차례를 거릅니다.'); continue; }
    const I = E.intentOf(f);
    if (I.k === 'atk' || I.k === 'big') { E.hurtMe(run, f, I.n, f.n + (I.k === 'big' ? '의 큰 공격' : '의 공격')); f.buff = 0; if (F.bleed) E.addSt(b, 'bleed', F.bleed); }
    else if (I.k === 'chant') { if (I.left <= 1) E.hurtMe(run, f, I.n, f.n + '의 영창'); else E.log(b, f.n + '이 영창을 이어 갑니다.'); }
    else if (I.k === 'buff') { f.buff = 1; E.log(b, f.n + '이 힘을 끌어올립니다.'); }
    f.pi++;
  }
  if (FOES.abbot && b.type === 'boss' && !b.summoned) { const boss = b.foes.find(f => f.key === 'abbot'); if (boss && boss.alive && boss.hp < boss.hpMax * 0.5) { b.summoned = 1; b.foes.push(E.mkFoe(run, FOES.abbot.summon, b.nid++)); E.log(b, '수도원장이 광신도를 부릅니다.'); } }
  E.roundEnd(run);
};
E.tick = (o, b, hurt) => { if (o.s.bleed) { hurt(o.s.bleed); o.s.bleed--; } for (const k of ['weak', 'vuln']) if (o.s[k]) o.s[k]--; for (const k in o.s) if (!o.s[k]) delete o.s[k]; };
E.roundEnd = run => {
  const b = run.battle;
  E.tick(b, b, n => { run.hp -= n; E.log(b, '출혈로 피해 ' + n + '.'); });
  for (const f of E.alive(b)) E.tick(f, b, n => { f.hp -= n; if (f.hp <= 0) { f.hp = 0; f.alive = false; E.log(b, f.n + '이 출혈로 쓰러집니다.'); } });
  if (E.checkEnd(run)) return;
  b.round++; b.guard = 0; b.thorn = 0; b.consUsed = 0; b.ys = Math.min(E.ysMax(run), b.ys + P.ysTurn);
};
E.checkEnd = run => {
  const b = run.battle;
  if (run.hp <= 0) { run.hp = 0; b.over = 'lose'; run.phase = 'dead'; return true; }
  if (!E.alive(b).length) { b.over = 'win'; run.stats.fights++;
    if (b.type === 'boss') { run.phase = 'won'; return true; }
    if (E.rng(run) < P.consDrop && run.cons.length < P.consMax) { const c = E.pick(run, Object.keys(CONS)); run.cons.push(c); run.note = CONS[c].n + '을 얻었습니다.'; }
    run.reward = b.type === 'elite' ? { kind: 'item', opts: E.itemOpts(run, 3) } : { kind: 'boon', opts: E.boonOpts(run) };
    run.phase = 'reward'; return true; }
  return false;
};

/* ---- 보상 ---- */
E.itemOpts = (run, n) => E.shuffle(run, Object.keys(ITEMS).filter(id => !Object.values(run.items).includes(id))).slice(0, n);
E.boonOpts = run => {
  const pool = [];
  const fresh = Object.keys(SKILLS).filter(id => SKILLS[id].cls === run.cls && !run.skills.includes(id));
  if (run.skills.length < 4) for (const id of E.shuffle(run, fresh).slice(0, 2)) pool.push({ k: 'skill', id });
  for (const id of E.shuffle(run, run.skills).slice(0, 2)) if ((run.up[id] || 0) < 2) pool.push({ k: 'up', id });
  pool.push({ k: 'hp' }, { k: 'basic' }); if (!run.ysMaxUp) pool.push({ k: 'ys' });
  return E.shuffle(run, pool).slice(0, 3);
};
E.boonText = (run, o) => {
  if (o.k === 'skill') return { n: '새 스킬: ' + SKILLS[o.id].n, d: E.skillText(run, o.id, 0) };
  if (o.k === 'up') return { n: SKILLS[o.id].n + ' 강화', d: E.skillText(run, o.id, 1) };
  if (o.k === 'hp') return { n: '단련', d: '최대 생명력 +10, 생명력 10을 되찾습니다.' };
  if (o.k === 'basic') return { n: '날 세우기', d: '기본 공격 피해 +2.' };
  return { n: '유산의 그릇', d: '유산 최대 +1.' };
};
E.takeReward = (run, i) => {
  const R = run.reward; if (!R) return; const o = R.opts[i]; if (o == null) return;
  if (R.kind === 'item') { run.items[ITEMS[o].slot] = o; run.hp = Math.min(E.hpMax(run), run.hp); }
  else if (o.k === 'skill') run.skills.push(o.id);
  else if (o.k === 'up') run.up[o.id] = (run.up[o.id] || 0) + 1;
  else if (o.k === 'hp') { run.hpBase += 10; run.hp = Math.min(E.hpMax(run), run.hp + 10); }
  else if (o.k === 'basic') run.basicUp += 2;
  else if (o.k === 'ys') run.ysMaxUp = 1;
  E.nextFloor(run);
};
E.skipReward = run => E.nextFloor(run);
E.campRest = (run, upId) => { const h = Math.round(E.hpMax(run) * P.rest); run.hp = Math.min(E.hpMax(run), run.hp + h); if (upId && run.skills.includes(upId) && (run.up[upId] || 0) < 2) run.up[upId] = (run.up[upId] || 0) + 1; E.nextFloor(run); };
E.skillText = (run, id, plus) => {
  const S = SKILLS[id], lv = (run.up[id] || 0) + (plus || 0); const t = [];
  const dmg = S.dmg ? S.dmg + 3 * lv : 0, ward = S.ward ? S.ward + 3 * lv : 0;
  const who = S.t === 'all' ? '모든 적에게' : '적 하나에게';
  if (S.burn) t.push('보호막을 ' + (S.burn === 1 ? '모두' : '절반') + ' 태워 그만큼 더해 ' + who + ' 피해 ' + dmg + '.');
  else if (dmg) t.push(who + ' 피해 ' + dmg + (S.low ? '(생명력 40% 아래면 ' + S.low + '배)' : '') + '.');
  if (S.brk) t.push('붕괴 ' + S.brk + '.');
  if (S.st) for (const k in S.st) t.push((S.t === 'all' ? '모든 적에게 ' : '') + STATUS[k].n + ' ' + S.st[k] + (S.brokenOnly ? '(무너진 적만)' : '') + '.');
  if (ward) t.push('보호막 +' + ward + '.');
  if (S.thorn) t.push('이번 라운드에 나를 친 적에게 피해 ' + S.thorn + '.');
  if (S.guard) t.push('이번 라운드 받는 피해 절반.');
  return t.join(' ');
};
if (typeof module !== 'undefined') module.exports = E;
