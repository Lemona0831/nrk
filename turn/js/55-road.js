/* 한 판의 진행: 갈림길, 쉬는 곳, 사건, 유품 고르기, 첫 싸움의 안내, 끝난 뒤의 기록 */
'use strict';
const KIND = { fight: 'fight', rest: 'rest', event: 'event' };
const pic28 = k => { const i = el('img', 'rp'); i.src = relicPic(k); i.alt = ''; return i; };
const Road = {
  r: null, pickR: null, on: 0,
  init() {
    $('start').onclick = () => this.go(new Run({ seed: G.seed || (Math.random() * 1e9) | 0 })); $('again').onclick = $('start').onclick; $('more').onclick = () => this.go(Run.load(Opt.v.run) || new Run()); $('home').onclick = () => location.reload();
    $('book').onclick = () => Book.tales(); $('bagb').onclick = () => Book.bag(); $('pagec').onclick = () => Book.close(); const v = Opt.v.run; if (v) { const k = v.at || ROAD[v.step][0]; $('more').hidden = false; $('more').textContent = `이어 하기: ${NODES[k].n}`; $('start').className = 'quiet'; $('start').textContent = '처음부터 내려가기'; }
  },
  async go(run) {
    Sound.start(); this.r = run; G.film(); $('veil').classList.add('on'); await G.wait(0.3);
    while (run.step < ROAD.length) {
      if (!run.at) { const f = run.forks(); if (f.length > 1) { $('veil').classList.remove('on'); const i = await this.ask('길이 갈라집니다', '어느 쪽으로 갈까요?', f.map(id => ({ n: NODES[id].n, d: NODES[id].d, p: KIND[NODES[id].k], tag: { fight: '싸움', rest: '쉬는 곳', event: '사건' }[NODES[id].k] }))); run.at = f[i]; await G.leave(); } else run.at = f[0]; }
      const N = NODES[run.at]; Opt.set('run', run.save()); if (run.step > Opt.v.rec.best) { Opt.v.rec.best = run.step; Opt.save(); }
      if (N.k === 'fight') { const b = run.battle(run.at); if (!await G.fight(N, b)) return this.end(false, b); run.won(b); if (run.step === 0) Opt.set('taught', 1); if (run.step === ROAD.length - 1) return this.end(true, b); }
      else await (N.k === 'rest' ? this.rest(N) : this.event(N));
      while (run.gift > 0) { const o = run.offer(); const i = await this.ask('유품을 하나 고릅니다', run.gift > 1 ? `아직 ${run.gift}번 고를 수 있습니다.` : '이 판이 끝날 때까지 셋이 함께 씁니다.', [...o.map(k => ({ n: RELICS[k].n, d: RELICS[k].d, p: k })), { n: '숨 고르기', d: '유품 대신 모두 생명력을 25% 되찾습니다.', p: 'heal', low: 1 }]); run.take(o[i] || ''); Sound.play('gain', 0.8); this.sync(); await G.wait(0.35); }
      run.next(); G.show(''); await G.leave();
    }
  },
  /* 걸어 들어와 멈춘 뒤 묻는다. 적은 없다 */
  async stop(N) { G.scene(N.zone, new Battle({ foes: [] }, 1, this.r.heroes(), this.r.rel)); G.show('ask'); $('ask').hidden = true; Sound.bgm('shop'); await G.enter(N.n); },
  sync() { const b = G.b; b.heroes.forEach((h, i) => { h.acted = 0; const d = this.r.hp[i] - h.hp; h.hp = this.r.hp[i]; const a = G.acts.get(h); if (!a || !d) return; if (h.dead) { h.dead = 0; a.rest(); } G.num(a, Math.abs(d), d > 0 ? 'heal' : 'red'); if (d > 0) Stage.burst(a.x, 0.4, a.z, 26, COL.heal, { v: 1.6, dy: 4, g: -2, d: 1.1, r: 1 }); }); G.party(); },
  async rest(N) { await this.stop(N); await this.ask(N.n, '촛불 하나가 아직 타고 있습니다. 셋이 둘러앉습니다.', [{ n: '숨을 고른다', d: `모두 생명력을 ${Math.round(N.heal * 100)}% 되찾습니다.`, p: 'rest' }]); this.r.rest(N); Sound.play('heal', 0.9); this.sync(); $('ask').hidden = true; await G.wait(0.9); },
  async event(N) { const e = this.r.event(); await this.stop(N); const i = await this.ask(e.n, e.t, [{ ...e.a, p: 'event' }, { ...e.b, p: 'heal' }]); this.r.choose(i ? e.b : e.a); Sound.play(i ? 'heal' : 'brk', 0.7); this.sync(); $('ask').hidden = true; await G.wait(0.8); },
  /* 고르기 창: 고른 차례를 돌려준다 */
  ask(n, t, L) {
    this.sync(); $('askn').textContent = n; $('askt').textContent = t; const r = $('road'); r.innerHTML = ''; ROAD.forEach((f, i) => { const li = el('li', i < this.r.step ? 'past' : i === this.r.step ? 'now' : ''), id = i === this.r.step && this.r.at ? this.r.at : f[0]; li.append(pic28(i === ROAD.length - 1 ? 'boss' : f.length > 1 && !(i === this.r.step && this.r.at) ? 'event' : KIND[NODES[id].k])); li.setAttribute('aria-label', `${i + 1}번째 자리${i === this.r.step ? ', 지금 여기' : ''}`); r.append(li); });
    const box = $('askl'); box.innerHTML = ''; box.dataset.n = L.filter(o => !o.low).length; L.forEach((o, i) => { const b = el('button', o.low ? 'card low' : 'card'); b.type = 'button'; b.append(pic28(o.p)); const w = el('span', 'cw'); if (o.tag) w.append(el('small', '', o.tag)); w.append(el('b', '', o.n), el('span', '', o.d)); b.append(w); b.onclick = () => this.pick(i); b.onmouseenter = () => { this.on = i; this.draw(); }; box.append(b); });
    this.on = 0; this.at = performance.now(); G.show('ask'); this.draw(); return new Promise(res => { this.pickR = res; });
  },
  draw() { [...$('askl').children].forEach((b, i) => b.classList.toggle('on', i === this.on)); },
  pick(i) { const r = this.pickR; if (!r || (performance.now() - this.at < 250 && !G.fast)) return; this.pickR = null; Sound.play('pick', 0.4, 1.2); r(i); }, // 막 뜬 창을 잘못 누르지 않게
  key(e) {
    if (G.mode !== 'ask' || !this.pickR || e.ctrlKey || e.metaKey || e.altKey) return false; const k = e.code, K = Opt.v.keys, is = (n, ...o) => K[n] === k || o.includes(k), n = $('askl').children.length, d = is('next', 'ArrowRight', 'ArrowDown') || is('down') ? 1 : is('prev', 'ArrowLeft', 'ArrowUp') || is('up') ? -1 : 0, nth = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(k);
    if (d) { e.preventDefault(); this.on = (this.on + d + n) % n; Sound.play('ui', 0.3); this.draw(); } else if (is('ok', 'Enter')) { e.preventDefault(); if (!e.repeat) this.pick(this.on); } else if (nth >= 0 && nth < n) this.pick(nth); else if (is('back', 'Escape')) Opt.open(); return true;
  },
  /* 첫 싸움의 안내: 하고 나면 다음 한 줄이 나온다 */
  coach() {
    const c = $('coach'), b = G.b; if (Opt.v.taught || !this.r || this.r.step) { c.hidden = true; return; } const f = b.live('foe')[0], left = b.waiting(), by = f && f.mark && b.heroes.find(h => h.mark === f.mark);
    c.textContent = b.round > 1 ? '위쪽 푸른 칸은 셋이 함께 쓰는 유산입니다. 표식을 터뜨리면 차고, 센 기술에 듭니다.' : G.pops ? '표식이 터졌습니다. 적 아래의 얼굴과 숫자는 이번 라운드에 맞을 사람과 피해입니다.' : by && left.length < 3 ? `${f.n}에게 ${MARKS[f.mark].n} 표식이 남았습니다. 다른 동료로 같은 적을 치면 터집니다.` : left.length < 3 ? '적을 치면 표식이 남습니다. 적을 골라 쳐 보세요.' : '기술을 고르고 광신도를 눌러 보세요. 누가 먼저 칠지는 마음대로입니다.'; c.hidden = false;
  },
  end(win, b) {
    const R = this.r, rec = Opt.v.rec, zone = NODES[R.at].zone; if (!win) { R.rounds += b.round; R.kills += b.foes.filter(f => f.dead).length; } rec.runs++; if (win) { rec.wins++; if (!rec.fast || R.rounds < rec.fast) rec.fast = R.rounds; }
    const left = STORIES.filter(s => !rec.seen.includes(s.id)), s = left.find(s => s.at === (win ? 'win' : zone)) || left.find(s => win || s.at !== 'win'); if (s) rec.seen.push(s.id); Opt.set('run', null); Sound.bgm(win ? 'finished' : 'failed'); $('veil').classList.remove('on');
    $('overt').textContent = win ? '수도원장이 쓰러졌습니다' : G.fell || '쓰러졌습니다'; $('overs').textContent = `${NODES[R.at].n}까지 ${R.rounds}라운드, 적 ${R.kills}명을 쓰러뜨렸습니다.`; const t = $('tale'); t.innerHTML = ''; t.hidden = !s; if (s) t.append(el('small', '', `새로 남은 기록 ${rec.seen.length}/${STORIES.length}`), el('b', '', s.n), el('p', '', s.t));
    G.show('over');
  },
};
/* 읽는 창: 모은 기록과, 지금 가진 유품 */
const Book = {
  shown() { return !$('page').hidden; },
  open(t, L) { this.was = G.hold; G.hold = 1; $('paget').textContent = t; const b = $('pageb'); b.innerHTML = ''; b.append(...L); $('page').hidden = false; $('pagec').focus(); b.parentElement.scrollTop = 0; },
  close() { $('page').hidden = true; G.hold = this.was; if (G.mode === 'title') $('book').focus(); else if (document.activeElement) document.activeElement.blur(); },
  key(e) { if (!this.shown()) return false; if (e.code === 'Escape' || e.code === Opt.v.keys.back) { e.preventDefault(); this.close(); } return true; },
  row(p, n, d, c = '') { const r = el('div', 'row2 ' + c), w = el('span'); w.append(el('b', '', n), el('span', '', d)); if (p) r.append(p); r.append(w); return r; },
  tales() { const v = Opt.v.rec, W = { cloister: '달빛 회랑', crypt: '납골당', chapel: '검은 예배당', win: '수도원장 너머' }; this.open(`기록 ${v.seen.length}/${STORIES.length}`, [el('p', 'note', v.runs ? `${v.runs}번 내려가 ${v.wins}번 이겼습니다.${v.fast ? ` 가장 빠른 승리는 ${v.fast}라운드입니다.` : ` 가장 깊이 간 곳은 ${NODES[ROAD[v.best][0]].n}입니다.`}` : '한 판이 끝날 때마다 기록이 하나씩 남습니다.'), ...STORIES.map(s => (v.seen.includes(s.id) ? this.row(null, s.n, s.t) : this.row(null, '아직 없는 기록', W[s.at], 'none')))]); },
  bag() { if (G.hold || G.mode === 'title') return; const R = Road.r; this.open('유품과 표식', [...(R.rel.length ? R.rel.map(k => this.row(pic28(k), RELICS[k].n, RELICS[k].d)) : [el('p', 'note', '아직 모은 유품이 없습니다. 싸움에서 이기면 하나를 고릅니다.')]), el('h3', '', '표식'), ...Object.entries(MARKS).map(([k, m]) => { const p = pic(k, ''); p.classList.add('rp'); return this.row(p, `${m.n}, ${Object.values(HEROES).find(h => h.mark === k).n}`, m.d + '.'); })]); },
};
G.init();
