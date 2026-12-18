/* 나락의 유산 새 판 시제품: 화면 (12월 18일). 규칙은 engine.js(E)만 부른다 */
'use strict';
const KEY = 'nrk_proto_v1';
const S = { run: null, tgt: null, desc: false };
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const save = () => { try { if (S.run && !['dead', 'won'].includes(S.run.phase)) localStorage.setItem(KEY, JSON.stringify(S.run)); else localStorage.removeItem(KEY); } catch (e) {} };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
const bar = (v, m, cls) => `<div class="bar ${cls || ''}" role="img" aria-label="${v} / ${m}"><i style="width:${Math.max(0, Math.min(100, v / m * 100))}%"></i>${cls ? '' : `<span>${v} / ${m}</span>`}</div>`;
const ysDots = (n, m) => `<span class="ys" aria-label="유산 ${n} / ${m}">${'●'.repeat(n)}${'○'.repeat(Math.max(0, m - n))}</span>`;
const stIcons = s => Object.entries(s || {}).filter(([k, v]) => v && STATUS[k]).map(([k, v]) => `<span title="${STATUS[k].n}">${STATUS[k].ico}${v}</span>`).join(' ');

function topBar(run) {
  const b = run.battle && run.phase === 'battle' ? run.battle : null;
  return `<div class="top"><span class="where">1챕터 · ${run.floor === P.floors ? '보스' : run.floor + '층 / ' + P.floors} · ${CLASSES[run.cls].ico} ${CLASSES[run.cls].n}</span>
  ${bar(run.hp, E.hpMax(run))}${b ? ysDots(b.ys, E.ysMax(run)) + (b.ward ? ` <span class="ward" aria-label="보호막 ${b.ward}">🛡${b.ward}</span>` : '') + (b.s && Object.keys(b.s).length ? `<span class="st">${stIcons(b.s)}</span>` : '') : ''}</div>`;
}
function vTitle() {
  const has = load();
  return `<h1>나락의 유산</h1><p class="dim">새 판 시제품 · 1챕터 · 직업 둘</p>
  <div class="card"><p>적의 예고를 보고 이번 차례에 막을지 칠지 고릅니다. 방을 넘을 때마다 셋 가운데 하나를 골라 빌드를 키우고, 10층의 보스를 넘습니다.</p></div>
  <div class="col">${has ? `<button class="main" data-a="cont">이어하기 (${CLASSES[has.cls].n} · ${has.floor}층)</button>` : ''}
  ${Object.entries(CLASSES).map(([k, C]) => `<button data-a="new" data-k="${k}"><b>${C.ico} ${C.n}</b> · 생명력 ${C.hp}<br><span class="dim">${esc(C.rule)}</span></button>`).join('')}</div>
  <details class="card"><summary>규칙 한눈에</summary><p>내 차례에 행동 하나를 합니다: 기본 공격, 방어, 스킬. 스킬은 유산 ●을 씁니다. 유산은 차례마다 하나씩 찹니다(최대 ${P.ysMax}).</p><p>방어하면 그 라운드 받는 피해가 절반입니다. 보호막 🛡은 생명력보다 먼저 깎입니다.</p><p>적을 치면 노란 붕괴 막대가 찹니다. 가득 차면 적이 무너져 다음 행동을 거르고, 영창이 끊기고, 피해를 1.5배 받습니다.</p><p>예고: 🗡 공격 · ⚠ 큰 공격 · 🔮 영창(숫자만큼 쌓이면 터짐) · ⬆ 강화(다음 공격 1.5배).</p><p>상태: ${Object.values(STATUS).map(x => x.ico + ' ' + x.n + ': ' + x.d).join(' ')}</p></details>`;
}
function vMap(run) {
  const note = run.note ? `<p class="dim">${esc(run.note)}</p>` : ''; run.note = null;
  return topBar(run) + note + `<h2>${run.floor === P.floors ? '보스의 방' : '문을 고릅니다'}</h2><div class="doors">${run.doors.map((d, i) => { const R = d === 'boss' ? { ico: '👁', n: '검은 수도원장', d: '1챕터의 끝입니다. 들어가기 전에 생명력 ' + Math.round(P.bossHeal * 100) + '%를 되찾습니다.' } : ROOMS[d]; return `<button data-a="door" data-k="${i}"><span class="ico" aria-hidden="true">${R.ico}</span><b>${R.n}</b><span class="dim">${esc(R.d)}</span></button>`; }).join('')}</div>` + vKit(run);
}
function vKit(run) {
  return `<details class="card kit"><summary>내 빌드</summary><p><b>규칙</b> ${esc(CLASSES[run.cls].rule)}</p>${run.skills.map(id => `<p><b>${esc(SKILLS[id].n)}${run.up[id] ? ' +' + run.up[id] : ''}</b> 유산 ${SKILLS[id].c} · ${esc(E.skillText(run, id))}</p>`).join('')}<p><b>장비</b> ${Object.entries(run.items).map(([s, id]) => SLOTN[s] + ': ' + (id ? esc(ITEMS[id].n + ' (' + ITEMS[id].d + ')') : '없음')).join(' · ')}</p><p><b>소모품</b> ${run.cons.map(c => CONS[c].ico + ' ' + CONS[c].n).join(', ') || '없음'}</p></details>`;
}
function intentHtml(f) {
  const I = E.intentOf(f);
  if (I.k === 'broken') return `<span class="intent broken">무너짐 · 차례 거름</span>`;
  const D = INTENT[I.k]; const n = I.k === 'chant' ? `${I.n} · ${I.left}라운드` : I.n != null ? I.n : '';
  return `<span class="intent ${I.k}" aria-label="${D.n} ${n}">${D.ico} ${n}</span>`;
}
function vBattle(run) {
  const b = run.battle; const al = E.alive(b); if (!al.find(f => f.id === S.tgt)) S.tgt = al[0] && al[0].id;
  const foes = `<div class="foes">${al.map(f => `<button class="card foe" data-a="tgt" data-k="${f.id}" aria-pressed="${f.id === S.tgt}"><span class="nm"><span>${f.ico} ${esc(f.n)}</span><span class="st">${stIcons(f.s)}</span></span>${bar(f.hp, f.hpMax)}${bar(f.brk, f.brkMax, 'brk')}${intentHtml(f)}</button>`).join('')}</div>`;
  const log = `<div class="log" aria-live="polite">${b.log.slice(-2).map(esc).join('<br>')}</div>`;
  const btn = (a, label, cost, desc, dis) => `<button data-a="act" data-k="${a}" ${dis ? 'disabled' : ''}><b>${label}</b><span class="cost">${cost}</span>${S.desc ? `<span class="desc">${esc(desc)}</span>` : ''}</button>`;
  const kindIco = k => k === 'cut' ? '⚔ ' : k === 'spell' ? '✦ ' : '';
  let acts = btn('basic', (run.cls === 'spellblade' ? '⚔ ' : '') + '기본 공격', '비용 없음', '적 하나에게 피해 ' + (P.basic.dmg + run.basicUp) + ', 붕괴 ' + P.basic.brk + '.')
    + btn('guard', '방어', '비용 없음', '이번 라운드 받는 피해 절반.' + (CLASSES[run.cls].guardWard ? ' 보호막 +' + CLASSES[run.cls].guardWard + '.' : ''));
  for (const id of run.skills) { const Sk = SKILLS[id]; acts += btn('s:' + id, kindIco(Sk.kind) + Sk.n + (run.up[id] ? ' +' + run.up[id] : ''), '유산 ' + '●'.repeat(Sk.c), E.skillText(run, id), Sk.c > b.ys); }
  const cons = run.cons.length ? `<div class="cons">${run.cons.map((c, i) => `<button data-a="cons" data-k="${i}" ${b.consUsed ? 'disabled' : ''} aria-label="${CONS[c].n}: ${CONS[c].d}">${CONS[c].ico} ${CONS[c].n}</button>`).join('')}</div>` : '';
  return topBar(run) + foes + log + `<div class="acts">${acts}</div>${cons}<div class="row" style="margin-top:8px"><button class="toggle" data-a="desc" aria-pressed="${S.desc}">${S.desc ? '설명 숨기기' : '설명 보기'}</button><span class="dim" style="align-self:center">라운드 ${b.round}</span></div>`;
}
function vReward(run) {
  const R = run.reward; const note = run.note ? `<p class="dim">${esc(run.note)}</p>` : ''; run.note = null;
  const card = (i, n, d) => `<button data-a="pick" data-k="${i}"><b>${esc(n)}</b><br><span class="dim">${esc(d)}</span></button>`;
  const body = R.kind === 'item' ? R.opts.map((id, i) => card(i, SLOTN[ITEMS[id].slot] + ': ' + ITEMS[id].n, ITEMS[id].d + (run.items[ITEMS[id].slot] ? ' (지금 ' + ITEMS[run.items[ITEMS[id].slot]].n + '와 바꿉니다)' : ''))).join('') : R.opts.map((o, i) => { const t = E.boonText(run, o); return card(i, t.n, t.d); }).join('');
  return topBar(run) + note + `<h2>${R.kind === 'item' ? '장비를 고릅니다' : '보상을 고릅니다'}</h2><div class="col">${body}<button data-a="skip">고르지 않고 넘어가기</button></div>` + vKit(run);
}
function vCamp(run) {
  const ups = run.skills.filter(id => (run.up[id] || 0) < 2);
  return topBar(run) + `<h2>야영지</h2><p>생명력 ${Math.round(P.rest * 100)}%를 되찾고, 스킬 하나를 강화합니다.</p><div class="col">${ups.map(id => `<button data-a="camp" data-k="${id}"><b>${esc(SKILLS[id].n)} 강화</b><br><span class="dim">${esc(E.skillText(run, id, 1))}</span></button>`).join('')}<button data-a="camp" data-k="">쉬기만 하기</button></div>` + vKit(run);
}
function vEnd(run) {
  const won = run.phase === 'won';
  return `<h1>${won ? '수도원장을 넘었습니다' : '쓰러졌습니다'}</h1><div class="card"><p>${CLASSES[run.cls].n} · ${won ? '1챕터 완주' : run.floor + '층에서 쓰러짐'} · 전투 ${run.stats.fights}번</p></div>${vKit(run)}<button class="main" data-a="title">처음으로</button>`;
}
function render() {
  const run = S.run; let h;
  if (!run) h = vTitle(); else if (run.phase === 'map') h = vMap(run); else if (run.phase === 'battle') h = vBattle(run); else if (run.phase === 'reward') h = vReward(run); else if (run.phase === 'camp') h = vCamp(run); else h = vEnd(run);
  $('#app').innerHTML = h; save();
}
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return; const a = el.dataset.a, k = el.dataset.k, run = S.run;
  if (a === 'new') S.run = E.newRun(k, (Date.now() ^ (Math.random() * 1e9)) >>> 0);
  else if (a === 'cont') S.run = load();
  else if (a === 'title') S.run = null;
  else if (a === 'door') { E.enter(run, +k); S.tgt = null; }
  else if (a === 'tgt') S.tgt = k;
  else if (a === 'desc') S.desc = !S.desc;
  else if (a === 'act') E.act(run, k.startsWith('s:') ? { k: 'skill', id: k.slice(2), t: S.tgt } : { k, t: S.tgt });
  else if (a === 'cons') E.act(run, { k: 'cons', i: +k });
  else if (a === 'pick') E.takeReward(run, +k);
  else if (a === 'skip') E.skipReward(run);
  else if (a === 'camp') E.campRest(run, k || null);
  render(); window.scrollTo && a !== 'tgt' && a !== 'act' && a !== 'desc' && a !== 'cons' && window.scrollTo(0, 0);
});
render();
