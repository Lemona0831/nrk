'use strict';
/* ===== 한 화면 전투 배치 (창 크기에 맞춤) ===== */
const COACH = [ // 12월 17일 튜토리얼 개편: 네 문단 → 두 줄(나머지는 처음 만날 때 한 줄로)
  '적 카드를 누르면 그 적을 노립니다.',
  '버튼을 길게 누르면 설명이 뜹니다. PC는 마우스를 올립니다.',
];
/* ===== 0.6a.2 수련장 (data/tutorial.js) ===== */
function tutNew(b, id) { // 이 장면에서 처음 배우는 행동: 한 번 써 보기 전까지 빛난다
  const L = TUT[G.tut.i]; if (!L.allow) return false; const prev = G.tut.i ? (TUT[G.tut.i - 1].allow || []) : [];
  return !prev.includes(id) && !b.rec.some(x => x.k === 'act' && x.a === id);
}
const TUT_ACTN = { basic: '기본 공격', heavy: '강공격', guard: '방어', dodge: '흘리기', flaskL: '❤️ 생명력 플라스크', flaskM: '🧪 정화 플라스크', flaskS: '⚡ 스태미나 플라스크', n_cleave: '스킬 베어 가르기' };
/* 전장 맨 위 한 줄: 목표와 "설명" (안내는 장면 앞 창이 맡고, 싸우는 동안에는 화면을 가리지 않는다. 10월 3일 만든 사람 요청) */
function vTutGoal(b) {
  const T = G.tut, L = TUT[T.i], last = T.i === TUT.length - 1;
  return `<div class="tutgoal${T.met ? ' met' : ''}" role="status"><span class="tgi" aria-hidden="true">${T.met ? '✓' : '🎯'}</span><span class="tgt"><small>수련장 ${T.i + 1}/${TUT.length}</small> ${T.met ? '해냈습니다' : esc(L.goal)}${!T.met && L.tips && L.tips[0] ? `<span class="tgtip">${esc(L.tips[0])}</span>` : ''}</span>${T.met && !b.over ? `<button class="sm gold" data-a="tutnext">${last ? '수련 마치기' : '다음 장면 →'}</button>` : ''}<button class="sm" data-a="tutinfo">설명</button></div>`;
}
/* 전투가 끝났을 때 행동판 자리 */
function vTutOver(b) {
  const T = G.tut, L = TUT[T.i], last = T.i === TUT.length - 1;
  if (T.met) return `<section class="dock tutover"><p><b class="okc">✓ 해냈습니다.</b> ${esc(L.after)}</p><button class="gold wide" data-a="tutnext" data-focus>${last ? '수련 마치기' : '다음 장면 →'}</button></section>`;
  return `<section class="dock tutover"><p><b>${b.over === 'lose' ? '쓰러졌습니다.' : '전투는 끝났지만 목표를 이루지 못했습니다.'}</b> <span class="mini">목표: ${esc(L.goal)}</span></p><div class="row"><button class="gold" data-a="tutretry" data-focus>다시 하기</button>${last ? '' : '<button data-a="tutnext">건너뛰기</button>'}</div></section>`;
}
/* 장면 앞 설명 창 (설명 버튼으로 다시 연다) */
function tutSheet(S) {
  const T = G.tut, L = TUT[T.i], last = T.i === TUT.length - 1;
  if (S.kind === 'tutdone') return ['✓ 해냈습니다', `<p>${esc(L.after)}</p><div class="row"><button class="gold" data-a="tutnext" data-focus>${last ? '수련 마치기' : '다음 장면 →'}</button><button data-a="close">마저 싸우기</button></div>`];
  const prev = T.i ? (TUT[T.i - 1].allow || []) : []; const nw = (L.allow || []).filter(id => !prev.includes(id));
  let body = `<p class="tutg2"><span aria-hidden="true">🎯</span> <b>목표</b> ${esc(L.goal)}</p>`;
  if (nw.length) body += `<p class="mini">이번에 새로 쓰는 행동: <b>${nw.map(id => esc(TUT_ACTN[id] || id)).join(', ')}</b> (빛나는 버튼)</p>`;
  if (L.tips && L.tips.length) body += `<ul class="tutlist2">${L.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  body += `<p class="mini">${L.safe ? '이 장면에서는 쓰러지지 않습니다.' : '이번에는 쓰러질 수 있습니다.'}</p>`;
  body += `<button class="gold wide" data-a="close" data-focus>${S.data.again ? '계속' : '시작'}</button>`;
  return [`수련장 ${T.i + 1}/${TUT.length} · ${L.n}`, body];
}
function vTutOffer() {
  return `<section class="card tutoff"><h3>🕯️ 나락 입구의 수련장</h3><p class="lore">계단이 시작되는 자리에 먼저 내려간 이들이 남긴 수련장이 있다. 짚 인형과 녹슨 칼, 벽에 새긴 가르침.</p>
  <p>전투의 기본을 다섯 장면으로 익힙니다. 쓰러져도 잃는 것이 없습니다.</p>
  <ol class="tutlist">${TUT.map(L => `<li><b>${esc(L.n)}</b> <span class="mini">${esc(L.goal)}</span></li>`).join('')}</ol>
  <p class="mini">보상은 없고, 끝내면 수료 표시가 남습니다. 메뉴의 🎯 수련장에서 언제든 다시 할 수 있습니다.</p>
  <div class="row"><button class="gold" data-a="tutgo" data-focus>수련장에 들르기</button><button data-a="tutskip">건너뛰고 캐릭터 만들기</button></div></section>`;
}
function vTutHub() {
  const d = G.data, clr = d.tutClear || [], done = !!d.tutDone, hasCur = !!(d.cur && !runOver(d.cur) && BUILDS[d.cur.build]);
  const nx = TUT.findIndex(L => !clr.includes(L.id));
  let h = `<section class="card tuthub"><h3>${done ? '🎓 수련장 수료' : '🕯️ 나락 입구의 수련장'}</h3>`;
  if (G.tutFin) h += `<p><b>모든 장면을 마쳤습니다.</b> 수료 표시가 남았습니다.</p><ul class="tutend">${TUT_END.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  else h += `<p class="mini">직업 없는 견습생으로 전투의 기본을 익힙니다. 쓰러져도 잃는 것이 없습니다. ${done ? '마친 장면은 골라서 다시 합니다.' : ''}</p>`;
  h += `<ol class="tutlist">${TUT.map((L, i) => { const ok = clr.includes(L.id); const can = done || ok || i === (nx < 0 ? 0 : nx); return `<li><button class="tutsc${ok ? ' ok' : ''}" data-a="tutsc" data-k="${i}"${can ? '' : ' aria-disabled="true" disabled'}><b>${ok ? '✓' : (i + 1) + '.'} ${esc(L.n)}</b><small>${esc(L.goal)}</small></button></li>`; }).join('')}</ol>`;
  h += `<div class="row">`;
  if (G.tutFin && !hasCur) h += `<button class="gold" data-a="tutmake" data-focus>캐릭터 만들기</button>`;
  else if (!G.tutFin) h += `<button class="gold" data-a="tutsc" data-k="${nx < 0 ? 0 : nx}" data-focus>${nx > 0 ? (nx + 1) + '장면부터 이어서' : '처음부터'}</button>`;
  h += `<button data-a="title"${G.tutFin && hasCur ? ' class="gold" data-focus' : ''}>타이틀로</button></div></section>`;
  return h;
}
function startTut(i) { G.tut = { i, met: false }; G.tutFin = false; G.scr = 'tut'; G.menuOpen = false; G.b = tutBattle(TUT[i]); G.b.stepMode = true; fdetFresh(); G.sel = null; G.sheet = null; render(); } // 12월 17일: 장면 앞 설명 창을 띄우지 않는다. 목표와 한 줄 안내는 전장 맨 위에 있고, "설명"으로 연다
/* 행동이 끝날 때마다 목표를 본다. 이루면 수료 기록에 그 장면을 남긴다 */
function tutCheck(b) {
  const T = G.tut; if (!T || T.met || G.b !== b) return; const L = TUT[T.i];
  if (!TUT_CHECK[L.id](b)) return;
  T.met = true; const d = G.data; d.tutClear = d.tutClear || []; if (!d.tutClear.includes(L.id)) d.tutClear.push(L.id); saveLocal(); sfx('coin');
  if (!b.over) G.sheet = { kind: 'tutdone', data: {} }; // 해낸 순간 창으로 알린다(마저 싸울 수도 있다). 전투가 끝났으면 행동판 자리에 나온다
}
function tutNext() {
  const T = G.tut; if (!T) return;
  if (T.i + 1 < TUT.length) { startTut(T.i + 1); return; }
  const d = G.data; if (!d.tutDone) d.tutDone = Date.now(); d.seenGuide = true; saveLocal(); // 수련을 마치면 처음 안내는 건너뛴다(도움말에 그대로 있다)
  G.b = null; G.tutFin = true; G.scr = 'tut'; render(); window.scrollTo(0, 0);
}
function newcharGo() { beginCreate(); } // 12월 17일 튜토리얼 개편: 처음 안내 11쪽을 만들기 앞에 띄우지 않는다(도움말에서 연다)
function vCoach() {
  if (G.data.seenCoach || G.scr !== 'run') return '';
  const i = Math.min(G.coachI || 0, COACH.length - 1);
  return `<div class="coach" role="status"><span class="mini">처음 전투 안내 ${i + 1}/${COACH.length}</span><p>${esc(COACH[i])}</p><div class="row">${i > 0 ? `<button class="sm gold" data-a="coachnext">${i === COACH.length - 1 ? '알겠습니다' : '다음'}</button>` : '<span class="mini">적 카드를 누르면 다음으로 넘어갑니다</span>'}<button class="sm" data-a="coachoff">안내 끄기</button></div></div>`;
}
/* 12월 17일 튜토리얼 개편: 수련장 장면은 배우는 칸만 보인다(TUT[i].show, 없으면 모두). 본편에서는 늘 참 */
function tutShow(k) { if (typeof G === 'undefined' || G.scr !== 'tut' || !G.tut || typeof TUT === 'undefined') return true; const L = TUT[G.tut.i]; return !L || !L.show || L.show.includes(k); }
/* 처음 만났을 때 한 줄(계정마다 한 번): 수련장에서 뺀 앞줄 · 뒷줄과 해로운 상태를 본편에서 그 순간에 알린다. 강적 시계(fcTip)와 같은 틀 */
const FIRST_TIP = {
  row: '처음 만남 · 앞줄과 뒷줄. 근접 공격은 앞줄에만 닿습니다. 앞줄이 모두 쓰러지거나 무너지면 뒷줄에 닿습니다.',
  bad: '처음 만남 · 해로운 상태. 숫자는 남은 세기입니다. 🧪 정화 플라스크를 미리 마시면 다음 해로운 상태를 막습니다.',
};
const FIRST_BAD = ['poison', 'bleed', 'ignite', 'weak', 'vuln', 'chill'];
function firstTips(b) {
  if (typeof G === 'undefined' || !G.data || !G.data.seenCoach || !b || b !== G.b || b.over || G.hudEd || G.scr !== 'run') return 0; // 첫 전투 안내가 떠 있는 동안은 기다린다
  const seen = G.data.seenTip = G.data.seenTip || {}; let k = null;
  if (!seen.row && b.en.some(e => e.alive && e.row === 'back') && b.en.some(e => e.alive && e.row === 'front')) k = 'row';
  else if (!seen.bad && b.p && FIRST_BAD.some(s => st(b.p, s) > 0)) k = 'bad';
  if (!k) return 0;
  seen[k] = 1; logp(b, 'sys', FIRST_TIP[k]); if (typeof toast === 'function' && typeof document !== 'undefined') toast(FIRST_TIP[k]); if (typeof saveLocal === 'function') saveLocal(); return 1;
}
