/* 화면: 직업 고르기, 소지품, 설정 */
'use strict';
const mk = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const pct = v => `${Math.round(v * 100)}%`;
const Menu = {
  init() {
    for (const b of document.querySelectorAll('[data-class]')) b.onclick = () => { Game.choose(b.dataset.class); Sound.play('pick', 0.6); Game.depart(); };
    $('bell-').onclick = () => this.bells(-1); $('bell+').onclick = () => this.bells(1); $('classback').onclick = () => Game.home(); $('bagb').onclick = () => (Game.mode === 'bag' ? this.closeBag() : this.bag()); $('bagx').onclick = () => this.closeBag(); $('mbag').onclick = () => this.bag('pause'); $('optx').onclick = () => this.closeOptions(); $('mopt').onclick = () => this.options('pause'); $('topt').onclick = () => this.options('title');
    for (const b of document.querySelectorAll('#tabs button')) b.onclick = () => this.tab(b.dataset.t); this.sliders(); this.keys(); this.tab('sound');
  },
  /* 직업 고르기 */
  classes() { Game.mode = 'class'; Game.show('class'); this.pics = [...document.querySelectorAll('[data-class]')].map(b => { const h = new Hero(b.dataset.class); h.x = 62; h.leg = 1; b.setAttribute('aria-current', b.dataset.class === Game.pick); return { h, cv: b.querySelector('canvas') }; }); document.querySelector(`[data-class=${Game.pick}]`).focus(); this.bells(); },
  /* 종소리 단계: 한 번 이긴 뒤부터 보인다 */
  bells(d = 0) { const b = Store.get('_bell') || { max: 0, at: 0 }; b.at = clamp(b.at + d, 0, b.max); if (d) { Store.set('_bell', b); Sound.play('ui', 0.4); } $('bells').hidden = !b.max; $('belln').textContent = b.at > 1 ? `종소리 1~${b.at}단계` : b.at ? '종소리 1단계' : '종소리 없음'; $('bellt').textContent = b.at ? BELLS[b.at] : '처음 그대로 내려갑니다.'; $('bell-').disabled = !b.at; $('bell+').disabled = b.at >= b.max; },
  portrait(h, cv, dt, bg) { const c = cv.getContext('2d'), W = cv.width, H = cv.height, r = SCN.room('hall'), cy = GROUND + 18 - H; h.t += dt; h.ground = true; h.tail(dt); r.back(c, 300, cy, W, H, Game.time); c.fillStyle = 'rgba(8,7,13,.35)'; c.fillRect(0, 0, W, H); r.flames(c, 300, cy, Game.time); h.draw(c, h.x - Math.round(W / 2), cy); },
  tick(dt) { Game.time += Game.mode === 'title' ? 0 : dt; if (Game.mode === 'class') for (const p of this.pics) this.portrait(p.h, p.cv, dt); if (Game.mode === 'bag') this.portrait(this.doll, $('doll'), dt); },
  /* 소지품: 능력치, 장비, 유산을 한 화면에 */
  bag(from = 'play') { if (Game.mode !== 'play' && Game.mode !== 'pause') return; this.from = from; Game.mode = 'bag'; Game.show('bag'); const h = Game.hero; this.doll = new Hero(h.id); this.doll.x = 0; this.doll.leg = 1; this.fill(); Sound.play('ui', 0.4); ($('gear').querySelector('button') || $('bagx')).focus(); },
  closeBag() { if (this.from === 'pause') Game.pause(); else Game.resume(); },
  fill() {
    const h = Game.hero, rows = [['생명력', `${Math.ceil(h.hp)} / ${Math.round(h.maxhp)}`, h.mod('hp')], ['공격력', pct(1 + h.mod('atk')), h.mod('atk')], ['공격 속도', pct(1 + h.mod('cut')), h.mod('cut')], ['붕괴력', pct((1 + h.mod('brk')) * (h.has('heavy') ? 1.2 : 1)), h.mod('brk') + (h.has('heavy') ? 0.2 : 0)], ['이동 속도', pct(1 + h.mod('run')), h.mod('run')], ['받는 피해', pct(1 - h.mod('def')), h.mod('def')]];
    $('bagn').textContent = h.kind.n + (Game.bell ? `, 종소리 ${Game.bell}단계` : ''); $('attrs').replaceChildren(...rows.map(([n, v, m]) => mk('div', {}, mk('dt', { textContent: n }), mk('dd', { textContent: v, className: m > 0 ? 'up' : m < 0 ? 'down' : '' }))));
    $('gear').replaceChildren(...SLOTS.map(([s, n]) => { const own = h.bag.map(gearOf).filter(g => g.slot === s), box = mk('div', {}, mk('h4', { textContent: n })); if (!own.length) box.append(mk('p', { className: 'none', textContent: '비어 있습니다' })); for (const g of own) { const on = h.gear[s] === g.id, b = mk('button', { type: 'button' }, gearIcon(g.id), mk('b', { textContent: g.n }), mk('span', { textContent: gearText(g, h) }), mk('i', { textContent: on ? '착용 중' : '' })); b.setAttribute('aria-pressed', on); b.dataset.g = g.id; b.onclick = () => { h.wear(g.id); Sound.play('ui', 0.5); this.fill(); $('gear').querySelector(`[data-g=${g.id}]`).focus(); }; box.append(b); } return box; }));
    const mine = [...h.boons].map(id => boonOf(BOONS.find(b => b.id === id), h)), sets = Object.keys(SETS).filter(b => lineCount(h, b) > 1);
    $('mine').replaceChildren(...(mine.length ? mine.map(b => { const cv = mkCanvas(16, 16); sigil(cv.getContext('2d'), b.id); return mk('li', {}, cv, mk('b', { textContent: b.n }), mk('span', { textContent: b.d })); }) : [mk('li', { className: 'none', textContent: '아직 이은 유산이 없습니다' })])); $('sets').textContent = sets.map(b => `${b} 둘: ${SETS[b][0]}`).join(' · ');
  },
  /* 설정 */
  options(from) { this.ofrom = from; Game.mode = 'options'; Game.show('options'); document.querySelector('#tabs [aria-selected=true]').focus(); },
  closeOptions() { if (this.wait) return; if (this.ofrom === 'pause') Game.pause(); else Game.home(); },
  tab(t) { for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-selected', b.dataset.t === t); for (const p of document.querySelectorAll('#options .pane')) p.hidden = p.dataset.p !== t; },
  sliders() {
    const row = (box, k, n) => { const i = mk('input', { type: 'range', min: 0, max: 100, step: 5 }), o = mk('output'), see = () => { i.value = Opt[k]; o.textContent = Opt[k]; }; i.oninput = () => { setOpt(k, +i.value); see(); }; if (k === 'sfx') i.onchange = () => Sound.play('hit', 0.8); see(); $(box).append(mk('label', { className: 'slide' }, mk('span', { textContent: n }), i, o)); };
    row('psound', 'bgm', '음악'); row('psound', 'sfx', '효과음'); row('pview', 'shake', '화면 흔들림');
    for (const [k, n] of [['flash', '번쩍임'], ['nums', '피해 숫자']]) { const i = mk('input', { type: 'checkbox', checked: !!Opt[k] }); i.onchange = () => setOpt(k, i.checked ? 1 : 0); $('pview').append(mk('label', { className: 'check' }, mk('span', { textContent: n }), i)); }
  },
  keys() {
    $('binds').replaceChildren(...ACTIONS.map(([a, n]) => mk('div', {}, mk('span', { textContent: n }), ...[0, 1].map(i => { const b = mk('button', { type: 'button', textContent: Keys.name(Keys.map[a][i]) }); b.setAttribute('aria-label', `${n} ${i ? '둘째' : '첫째'} 키: ${b.textContent}`); b.dataset.b = a + i; b.onclick = () => this.listen(b, a, i); return b; }))));
    $('keyreset').onclick = () => { Keys.reset(); Store.set('_keys', Keys.map); this.keys(); $('keynote').textContent = '처음 키로 되돌렸습니다.'; Game.words(); };
  },
  listen(b, a, i) {
    if (this.wait) this.wait(); b.textContent = '누르세요'; b.classList.add('wait'); $('keynote').textContent = '바꿀 키를 누르세요. Esc를 누르면 그대로 둡니다.';
    const end = () => { removeEventListener('keydown', on, true); removeEventListener('pointerdown', away, true); this.wait = null; this.keys(); $('binds').querySelector(`[data-b=${a + i}]`).focus(); }, away = e => { if (e.target !== b) { end(); $('keynote').textContent = ''; } };
    const on = e => { e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Escape') { end(); $('keynote').textContent = ''; return; } if (!e.code || /^(Enter|Meta|F\d|CapsLock|ContextMenu)/.test(e.code)) { $('keynote').textContent = '이 키는 쓸 수 없습니다. 다른 키를 누르세요.'; return; } const from = Keys.bind(a, i, e.code); end(); $('keynote').textContent = from && from !== a ? `${ACTIONS.find(v => v[0] === from)[1]}의 키와 맞바꿨습니다.` : ''; Game.words(); };
    this.wait = end; addEventListener('keydown', on, true); addEventListener('pointerdown', away, true);
  },
};
