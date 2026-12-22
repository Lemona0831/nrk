/* 전투 화면: 규칙이 돌려준 일을 차례로 보여 주고, 내 차례의 선택을 받는다 */
'use strict';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const FACES = {}, ICONS = {}, HX = [[3.6, 1.9], [5.8, 0.2], [7.7, -1.5]], HERO_AT = { blade: 0, warden: 1, elem: 2 };
const FX3 = { 0: [], 1: [[-4.6, 0.6]], 2: [[-6.7, -0.9], [-4.2, 1.6]], 3: [[-7.9, -1.5], [-6, 0.2], [-3.9, 1.9]] };
const pic = (k, alt) => { const i = el('img', 'ti'); i.src = ICONS[k]; i.alt = alt; return i; };
const G = {
  b: null, acts: new Map(), fast: 0, pickR: null, seed: 0, mode: 'title', pops: 0,
  async init() {
    for (const k of ['blade', 'warden', 'elem', 'zealot', 'shield', 'priest', 'abbot']) FACES[k] = face(k); for (const k of [...Object.keys(MARKS), 'ward', 'mend']) ICONS[k] = icon(k);
    try { Stage.init($('cv')); } catch (e) { $('nogl').hidden = false; $('title').hidden = true; throw e; }
    const fit = () => { const r = $('stage').getBoundingClientRect(); Stage.resize(r.width, r.height); }; new ResizeObserver(fit).observe($('stage')); fit();
    this.scene('cloister', new Run().battle('gate')); this.show('title'); let last = performance.now(), slow = 16, next = last + 4000; const loop = n => { const raw = n - last, dt = clamp(raw / 1000, 0, 0.05); last = n; slow = !this.hold && raw < 400 ? slow * 0.97 + raw * 0.03 : slow; if (slow > 27 && Stage.q > 0.5 && n > next) { Stage.q -= 0.17; next = n + 2500; slow = 16; fit(); } /* 버거운 기기는 해상도를 낮춘다 */ if (!this.hold) { Stage.update(dt * (Opt.v.fast && this.mode !== 'title' ? 2 : 1)); this.tags(); Stage.draw(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    Road.init(); $('setup').onclick = $('gear').onclick = () => Opt.open(); Opt.init(); addEventListener('keydown', e => this.key(e)); if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
  },
  wait(s) { if (this.fast) return Promise.resolve(); return new Promise(r => { const t = Stage.time + s, f = () => (Stage.time >= t ? r() : setTimeout(f, 8)); f(); }); },
  scene(zone, b) {
    for (const a of [...Stage.actors]) a.remove(); this.acts.clear(); $('tags').innerHTML = ''; this.b = b; this.turn = ''; this.sel = this.look = null; Zones.go(zone); Stage.red = 0; Stage.zoom = null; const n = b.foes.length;
    this.b.heroes.forEach(u => { const [x, z] = HX[HERO_AT[u.id]]; this.acts.set(u, new Actor(u, x, z)); }); this.b.foes.forEach((u, k) => { const [x, z] = FX3[n][k]; const a = new Actor(u, x, z); this.acts.set(u, a); a.tag = this.mkTag(u); }); this.party();
  },
  /* 보스 등장 컷신(cutscene/ 폴더). 폴더가 없으면 그냥 넘어간다. 두 번째부터는 짧게 */
  film() { return this.cut = this.cut || new Promise(r => { const s = el('script'); s.src = (document.documentElement.dataset.cut || '../cutscene/') + 'cutscene.js'; s.onload = () => { const C = typeof Cutscene === 'undefined' ? null : Cutscene; if (C) C.preload('abbot').catch(() => {}); r(C); }; s.onerror = () => r(null); document.head.append(s); }); },
  async intro(cut) { if (!cut || this.fast) return; const C = await this.film(); if (!C) return; Sound.bgm(''); this.hold = 1; try { await C.play(cut, { short: !!this.seen, volume: Sound.muted ? 0 : 0.6 }); this.seen = 1; } finally { this.hold = 0; } },
  /* 셋이 걸어 들어온다 */
  async enter(name) { if (this.fast) return; for (const [u, a] of this.acts) { a.x += u.side === 'hero' ? 7 : -7; a.spd = 9; if (u.side === 'hero') a.set('run'); } $('veil').classList.remove('on'); this.say(name, 'big', 1600); await this.wait(1.3); for (const a of this.acts.values()) { a.spd = 13; a.rest(); } },
  async leave() { if (this.fast) return; for (const [u, a] of this.acts) if (u.side === 'hero' && !u.dead) { a.spd = 8; a.goal = a.out = -14; a.set('run'); } await this.wait(0.45); $('veil').classList.add('on'); await this.wait(0.35); },
  /* 싸움 하나를 끝까지. 이겼는지 돌려준다 */
  async fight(N, b) {
    if (N.cut) await this.intro(N.cut); this.scene(N.zone, b); this.show(''); this.pops = 0; this.fell = ''; Sound.bgm(N.music); Sound.play('door', 0.6); await this.enter(N.n);
    while (!b.over) {
      b.start(); this.turn = 'us'; for (const a of this.acts.values()) a.rest(); this.state();
      while (!b.over && b.waiting().length) { const c = await this.choose(b.waiting().includes(this.cur) ? this.cur : b.waiting()[0]); $('coach').hidden = true; await this.hero(b.act(c.u, c.id, c.t)); this.state(); await this.wait(0.12); }
      if (b.over) break; this.turn = 'foe'; this.cur = null; this.state(); this.say('적이 움직입니다', 'foe', 800); await this.wait(0.55);
      for (const f of b.live('foe')) { if (b.over) break; if (f.dead) continue; await this.foe(b.foeAct(f)); this.state(); await this.wait(0.12); }
    }
    const win = b.over === 'win'; this.menu(null); this.turn = ''; await this.wait(0.7); if (win) { for (const h of b.live('hero')) this.acts.get(h).set(h.id === 'blade' ? 'win' : 'cast', { type: 'heal' }); Sound.play('gain', 0.8); this.say('승리', 'big', 1300); await this.wait(1.2); } return win;
  },
  state() { this.foeState(); this.party(); this.order(); },
  show(id) { for (const e of document.querySelectorAll('.screen')) e.hidden = e.id !== id; $('ask').hidden = id !== 'ask'; if (id) $('coach').hidden = true; this.mode = document.body.dataset.mode = id || 'play'; if (id && id !== 'ask') setTimeout(() => { const b = $(id).querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 50); },
  say(t, c = '', ms = 900) { const e = $('say'); e.textContent = t; e.className = c; void e.offsetWidth; e.classList.add('on'); clearTimeout(this.sayT); this.sayT = setTimeout(() => e.classList.remove('on'), ms); },
  num(a, n, c) { if (this.fast) return; const [x, y] = Stage.project(a.x + (Math.random() - 0.5) * 0.5, a.tall * 0.8, a.z), e = el('b', 'num ' + c, n); e.style.left = x + 'px'; e.style.top = Math.max(84, y) + 'px'; $('nums').append(e); setTimeout(() => e.remove(), 1000); },
  /* ---- 위쪽: 라운드와 함께 쓰는 유산 ---- */
  order() { const box = $('order'), b = this.b, use = this.sel ? b.cost(this.sel.u, this.sel.id) : 0; box.innerHTML = ''; box.append(el('b', '', `${b.round}라운드`), el('span', 'lt', '유산')); const p = el('span', 'leg'); p.setAttribute('aria-label', `유산 ${b.leg}`); for (let i = 0; i < RULE.legMax; i++) p.append(el('i', i < b.leg - use ? 'f' : i < b.leg ? 'u' : '')); box.append(p); },
  /* ---- 동료 ---- */
  party() {
    const box = $('party'), b = this.b; if (box.children.length !== 3) { box.innerHTML = ''; b.heroes.forEach((h, i) => { const d = el('button', 'hero'); d.type = 'button'; const f = el('img', 'pf'); f.src = FACES[h.id]; f.alt = ''; d.append(f, el('b', 'hn', h.n), el('span', 'hv'), el('span', 'bar'), el('span', 'hs')); d.children[3].append(el('i')); d.onclick = () => this.hop(this.b.heroes[i]); box.append(d); }); }
    const L = this.look, take = this.turn !== 'us' || b.over ? [0, 0, 0] : L ? L.take : b.threat();
    const aid = this.sel && this.sel.pick && SKILLS[this.sel.id].ally === 'one'; b.heroes.forEach((h, i) => { const d = box.children[i], n = take[i]; d.className = `hero${this.sel && this.sel.u === h ? ' on' : ''}${aid && this.sel.t === h ? ' aim' : ''}${h.dead ? ' dead' : h.acted ? ' done' : ''}${!h.dead && h.hp < h.hpMax * 0.35 ? ' low' : ''}`; d.children[2].textContent = `${h.hp}/${h.hpMax}`; d.children[3].firstChild.style.width = h.hp / h.hpMax * 100 + '%'; const s = d.children[4]; s.className = `hs${n >= h.hp ? ' kill' : ''}`; const gain = L ? L.gain[i] : 0; s.textContent = h.dead ? `${SKILLS[h.will].n}, 동료에게 물려줌` : [gain > 0 ? `회복 ${gain}` : '', n ? `맞을 피해 ${n}` : ''].filter(Boolean).join(', '); });
  },
  /* ---- 적 위의 표시: 이름, 생명력, 표식, 누구에게 얼마 ---- */
  mkTag(u) { const d = el('button', 'tag'); d.type = 'button'; const h = el('span', 'bar'); h.append(el('i'), el('u')); d.append(el('b', 'tn', u.n), h, el('span', 'tr')); d.onclick = () => this.target(u); d.onmouseenter = () => { if (this.sel && this.sel.pick && !u.dead) { this.sel.t = u; this.mark(); } }; $('tags').append(d); return d; },
  foeState() {
    const b = this.b; for (const f of b.foes) {
      const a = this.acts.get(f), d = a.tag; if (!d) continue; d.hidden = !!f.dead; if (f.dead) continue; const M = MOVE[b.move(f)], hot = !!M.big && this.turn === 'us'; if (a.ready !== hot || a.weak !== f.weak) { a.ready = hot; a.weak = f.weak; a.rest(); }
      d.querySelector('.bar i').style.width = f.hp / f.hpMax * 100 + '%'; const L = b.aims(f), r = d.querySelector('.tr'), key = [f.mark, f.weak, f.ward, b.move(f), this.turn, ...L.map(h => h.id + b.dmg(f, h))].join(); if (r.dataset.k === key) continue; r.dataset.k = key; r.innerHTML = '';
      if (f.mark) r.append(pic(f.mark, `표식: ${MARKS[f.mark].n}`)); if (f.ward) r.append(pic('ward', '방패를 세워 피해가 절반입니다. 표식을 터뜨리면 치워집니다')); if (this.turn !== 'us') continue; if (M.calm) { const x = el('span', 'aimed calm'); x.append(pic(b.move(f) === 'mend' ? 'mend' : 'ward', ''), el('b', '', M.n)); x.setAttribute('aria-label', `${M.n}. ${M.heal ? `가장 다친 적이 생명력을 ${M.heal} 되찾습니다` : M.d}`); r.append(x); continue; } const v = L.map(h => b.dmg(f, h)), x = el('span', `aimed${M.big ? ' big' : ''}`); if (M.all) x.append(el('b', '', '모두')); else { const i = el('img', 'fc'); i.src = FACES[L[0].id]; i.alt = L[0].n; x.append(i); } x.append(el('b', '', Math.max(...v))); x.setAttribute('aria-label', `${M.n}, ${M.all ? '모두' : L[0].n}에게 ${Math.max(...v)}`); r.append(x);
    }
  },
  tags() { for (const [u, a] of this.acts) if (a.tag && !u.dead) { const w = a.tag.offsetWidth, n = this.b.foes.length, i = this.b.foes.indexOf(u); let [x, y] = Stage.project(a.x, -0.12, a.z); x = clamp(x - w / 2, 4, Stage.w - w - 4); if (Stage.slot === 'low') { x = Stage.w / n * (i + 0.5) - w / 2; y = Stage.h - 78; } else if (Stage.slot) { x = 10 + i * (w + 4); y = 46; } a.tag.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; } },
  /* ---- 내 차례 ---- */
  choose(u) { return new Promise(r => { this.pickR = r; this.take(u); }); },
  take(u) { this.look = null; if (this.sel) this.home(this.sel.u); this.cur = u; this.sel = { u, id: u.skills[0], pick: false, t: null }; const a = this.acts.get(u); a.out = 1; a.goal = a.hx - 0.7; Sound.play('ui', 0.3); this.menu(u); Road.coach(); },
  home(u) { const a = this.acts.get(u); a.out = 0; a.goal = a.hx; },
  menu(u) {
    const m = $('menu'); m.innerHTML = ''; if (!u) { this.sel = null; $('desc').textContent = ''; $('cmd').hidden = true; this.party(); this.order(); return; } $('cmd').hidden = false; $('who').textContent = u.n; const k = $('own'); k.innerHTML = ''; k.append(pic(u.mark, ''), el('span', '', `${MARKS[u.mark].n} 표식을 남깁니다`));
    for (const id of this.b.skills(u)) { const S = SKILLS[id], e = el('button', 'sk'); e.type = 'button'; e.dataset.id = id; if (!u.skills.includes(id)) e.classList.add('will'); e.append(el('b', '', S.n)); const c = el('span', 'cost'), need = this.b.cost(u, id); for (let i = 0; i < need; i++) c.append(el('i', 'f')); if (need) c.setAttribute('aria-label', `유산 ${need}`); e.append(c); e.disabled = !this.b.can(u, id); e.onclick = () => { if (this.sel && this.sel.pick && this.sel.id === id && !SKILLS[id].all) return; this.pick(id, this.sel && this.sel.pick && this.sel.id === id); this.go(); }; e.onmouseenter = () => { if (this.sel && !this.sel.pick && !document.body.classList.contains('touch')) this.pick(id); }; m.append(e); }
    this.pick(u.skills[0]);
  },
  pick(id, keep) { const s = this.sel; if (!s || !this.b.can(s.u, id)) return; s.id = id; if (!keep) s.pick = false; this.mark(); },
  /* 이 적을 치면 무엇이 터지는지 */
  hint(s, S) { const L = S.all ? this.b.live('foe') : [s.t], p = [...new Set(L.map(f => this.b.pops(s.u, f)).filter(Boolean))]; return p.length ? p.map(m => `${MARKS[m].n}: ${MARKS[m].d}.`).join(' ') : `터질 표식이 없습니다. ${MARKS[s.u.mark].n} 표식만 남깁니다.`; },
  mark() { // 고른 기술 · 겨눈 이를 화면에 맞춘다
    const s = this.sel; if (!s) return; const S = SKILLS[s.id]; for (const e of $('menu').children) e.classList.toggle('on', e.dataset.id === s.id); $('desc').textContent = !s.pick ? S.d : S.ally ? '누구를 도울지 고릅니다.' : this.hint(s, S); $('back').hidden = !s.pick;
    this.look = s.pick || (S.ally && S.ally !== 'one') ? this.b.look(s.u, s.id, S.all || (S.ally && S.ally !== 'one') ? null : s.t) : null;
    for (const [i, f] of this.b.foes.entries()) { const a = this.acts.get(f), d = a.tag, n = this.look ? this.look.lose[i] : 0, cut = d.querySelector('.bar u'); cut.style.left = (f.hp - n) / f.hpMax * 100 + '%'; cut.style.width = n / f.hpMax * 100 + '%'; d.dataset.n = n ? `−${n}${n >= f.hp ? ' 쓰러짐' : ''}` : ''; a.aim = !!(s.pick && !S.ally && (S.all || s.t === f)); d.classList.toggle('aim', a.aim); d.classList.toggle('can', s.pick && !S.ally); d.classList.toggle('pop', !!this.b.pops(s.u, f)); }
    for (const h of this.b.heroes) this.acts.get(h).aim = !!(s.pick && S.ally === 'one' && s.t === h); this.party(); this.order();
  },
  go() { const s = this.sel; if (!s) return; const S = SKILLS[s.id]; if (!this.b.can(s.u, s.id)) return; if (S.ally && S.ally !== 'one') return this.done(null); if (s.pick) return this.target(s.t); s.pick = true; const L = this.cands(); s.t = S.ally ? L.slice().sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax)[0] : L.includes(this.lastT) ? this.lastT : L[0]; Sound.play('ui', 0.4, 1.2); this.mark(); },
  cands() { return this.b.live(SKILLS[this.sel.id].ally ? 'hero' : 'foe'); },
  target(u) { const s = this.sel; if (!s || !u) return; if (!s.pick) { if (u.side !== 'foe' || SKILLS[s.id].ally) return; s.pick = true; } if (!this.cands().includes(u)) return; if (u.side === 'foe') this.lastT = u; this.done(u); },
  done(t) { const s = this.sel, r = this.pickR; if (!r) return; this.pickR = null; this.home(s.u); $('back').hidden = true; for (const v of this.acts.values()) v.aim = false; for (const d of $('tags').children) { d.classList.remove('aim', 'can', 'pop'); d.dataset.n = ''; d.querySelector('.bar u').style.width = 0; } this.look = null; this.menu(null); Sound.play('pick', 0.25, 1.4); r({ u: s.u, id: s.id, t: SKILLS[s.id].all ? null : t }); },
  back() { if (this.sel && this.sel.pick) { this.sel.pick = false; Sound.play('ui', 0.3, 0.8); this.mark(); } },
  /* 동료를 누르면: 도울 이를 고르는 중이면 그 사람, 아니면 그 사람이 움직인다 */
  hop(v) {
    const s = this.sel; if (!s || v.dead) return; if (s.pick && SKILLS[s.id].ally === 'one') return this.target(v); if (v === s.u) return this.back();
    if (v.acted) { Sound.play('empty', 0.4); this.say(`${v.n}, 이번 라운드에는 이미 움직였습니다`, '', 1300); return; } this.take(v);
  },
  /* 무대에서 인물을 바로 누른다 */
  touch(x, y) { let best = null, bd = 1e9; for (const [u, a] of this.acts) { if (u.dead) continue; const [ax, ay] = Stage.project(a.x, a.tall * 0.5, a.z), [, ty] = Stage.project(a.x, a.tall, a.z), h = Math.max(24, ay - ty), d = Math.hypot((x - ax) / (h * 0.75), (y - ay) / (h * 1.15)); if (d < 1 && d < bd) { bd = d; best = u; } } if (best) best.side === 'hero' ? this.hop(best) : this.target(best); },
  key(e) {
    if (Opt.key(e) || Book.key(e) || Road.key(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code, K = Opt.v.keys, is = (n, ...o) => K[n] === k || o.includes(k); if (this.mode !== 'play' || this.hold) return; if (is('fast')) { e.preventDefault(); if (!e.repeat) Opt.toggle('fast'); return; } if (!this.sel) return;
    const s = this.sel, up = is('up', 'ArrowUp'), dn = is('down', 'ArrowDown'), lf = is('prev', 'ArrowLeft'), rt = is('next', 'ArrowRight', 'Tab'), ok = is('ok', 'Enter'), no = is('back', 'Escape'), nth = ['Digit1', 'Digit2', 'Digit3'].indexOf(k);
    if (!(up || dn || lf || rt || ok || no || nth >= 0)) return; e.preventDefault(); if (e.repeat && (ok || nth >= 0)) return; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); if (nth >= 0) return this.hop(this.b.heroes[nth]); if (ok) return this.go(); if (no) return s.pick ? this.back() : Opt.open();
    if (s.pick && k !== 'Tab') { const L = this.cands(); if (SKILLS[s.id].all) return; const o = L.slice().sort((a, b) => this.acts.get(a).x - this.acts.get(b).x || this.acts.get(a).z - this.acts.get(b).z); s.t = o[(o.indexOf(s.t) + (rt || dn ? 1 : -1) + o.length) % o.length]; Sound.play('ui', 0.3); this.mark(); return; }
    if (lf || rt) { const L = this.b.waiting(), i = L.indexOf(s.u); if (L.length > 1) this.take(L[(i + (lf || e.shiftKey ? L.length - 1 : 1)) % L.length]); return; }
    const l = this.b.skills(s.u).filter(id => this.b.can(s.u, id)); this.pick(l[(l.indexOf(s.id) + (dn ? 1 : -1) + l.length) % l.length]); Sound.play('ui', 0.25);
  },
  /* ---- 보여 주기 ---- */
  fall(e, a) { if (e.rage) { Stage.red = 1; a.p.rage = 1; Stage.dof.uniforms.white.value = 0.5; this.say('수도원장의 후광이 붉게 물듭니다', '', 1700); } if (e.dead) { a.gone = 1; const [x, y, z] = a.mid(); Stage.burst(x, y, z, 50, COL.blunt, { v: 4, dy: 3, g: -2, d: 1.3, r: a.tall * 0.4 }); Sound.play('kill', 0.9); if (e.t.boss) { Stage.slow = 1.2; Stage.dof.uniforms.white.value = 1; Stage.red = 0; } } },
  hitFx(e, by) {
    const a = this.acts.get(e.t), big = e.pop || e.n > 40; a.p.flash = 0.08; if (e.t.boss) a.p.flashC = hex('#75689c'); /* 큰 몸이 새하얘지면 화면을 덮는다 */ a.sx = e.dead ? 0.3 : 0.16; a.set('hurt'); Fx.spark(a, e.type, big ? 36 : 20, big); Sound.play(big ? 'hitbig' : e.type === 'blunt' ? 'blunt' : 'hit', 0.8); Stage.shake = Math.max(Stage.shake, big ? 0.75 : 0.4); this.num(a, e.n, e.n > 60 ? 'gold' : e.pop ? 'weak' : '');
    if (e.pop) this.popFx(e, a, by); this.fall(e, a); this.foeState();
  },
  /* 표식이 터진다: 피는 터뜨린 사람에게 모이고, 울림은 적을 무릎 꿇리고, 불씨는 모두에게 번진다 */
  popFx(e, a, by) {
    this.pops++; const h = this.acts.get(by), [x, y, z] = a.mid(); Stage.slow = Math.max(Stage.slow || 0, 0.18); Sound.play('brk', 0.6, 1.15); this.say(`${MARKS[e.pop].n}, 터집니다`, 'pop', 1000); this.order();
    if (e.pop === 'blood') { Fx.ring(a, 'dark', 6, 0.45); Stage.burst(x, y, z, 40, COL.dark, { v: 7 }); Stage.burst(h.x, 0.5, h.z, 26, COL.dark, { v: 1.4, dy: 4, g: -2, d: 0.9, r: 0.8 }); if (e.mend) this.num(h, e.mend, 'heal'); if (e.also) this.num(this.acts.get(e.also.t), e.also.n, 'heal'); }
    if (e.pop === 'toll') { Fx.ring(a, 'blunt', 8, 0.6); Stage.burst(x, y, z, 40, COL.blunt, { v: 8 }); }
    if (e.pop === 'ember') { Fx.ring(a, 'fire', 13, 0.6); for (const q of e.splash) { const v = this.acts.get(q.t); Fx.elem(v, 'fire'); v.p.flash = 0.08; if (!q.dead) v.set('hurt'); setTimeout(() => this.num(v, q.n, ''), 130); this.fall(q, v); } }
  },
  async hero(ev) { await this.heroAct(ev); if (ev.some(e => e.k === 'again')) { this.say('사냥의 끝, 한 번 더', 'pop', 1000); Sound.play('gain', 0.7); await this.wait(0.3); } },
  async heroAct(ev) {
    const { u, id, t } = ev[0], S = SKILLS[id], a = this.acts.get(u), hits = ev.filter(e => e.k === 'hit'), end = () => { a.goal = a.hx; };
    if (S.cost > 1) { Fx.ring(a, 'sword', 6, 0.45); Stage.burst(a.x, 0.3, a.z, 44, COL.sword, { v: 2, dy: 6, g: -3, d: 0.8 }); Sound.play('gain', 0.7); Stage.flash(a.x, 1.5, a.z, '#7df3ff', 110, 0.5); await this.wait(0.3); } if (id !== u.skills[0]) this.say(S.n, 'name', 900);
    if (S.guard || S.wall) { a.set('guard'); Sound.play('guard', 0.7); for (const e of ev) if (e.k === 'guard') { const h = this.acts.get(e.t); Fx.ring(h, 'sword', 4, 0.5); } if (S.wall) Stage.flash(a.x, 2, a.z, '#7df3ff', 100, 0.7); await this.wait(0.55); end(); await this.wait(0.1); a.rest(); return; }
    if (S.heal) { a.set('cast', { type: 'heal' }); Sound.play('heal', 0.9); await this.wait(0.35); const e = ev.find(v => v.k === 'heal'), h = this.acts.get(t); Stage.burst(h.x, 0.4, h.z, 40, COL.heal, { v: 1.6, dy: 4, g: -2, d: 1.1, r: 1 }); Stage.flash(h.x, 1.5, h.z, '#9dffb0', 90, 0.7); this.num(h, e.n, 'heal'); this.party(); await this.wait(0.6); end(); a.rest(); return; }
    if (S.spell) { // 제자리에서 주문
      a.set('cast', { type: S.type }); Sound.play('arcane', 0.6); Stage.burst(a.x - 0.8, 3, a.z, 24, COL[S.type], { v: 2.5, g: 0 }); const c = this.acts.get(t || this.b.live('foe')[0] || this.b.foes[0]); Stage.zoom = { x: S.all ? -3 : c.x, k: S.all ? 0.92 : 0.84, y: 0.2 }; await this.wait(0.4);
      if (S.all) { hits.forEach(e => Fx.elem(this.acts.get(e.t), S.type)); await this.wait(0.22); hits.forEach(e => this.hitFx(e, u)); await this.wait(0.5); } else for (const e of hits) { Fx.elem(this.acts.get(e.t), S.type, e.i % 3); await this.wait(S.type === 'ice' ? 0.13 : 0.06); this.hitFx(e, u); await this.wait(0.17); }
      await this.wait(0.35); Stage.zoom = null; end(); a.rest(); return;
    }
    const f = this.acts.get(t), own = u.id === 'blade', reach = (t.boss ? 3.1 : 2) + (own ? 0.75 : 0); // 마검사는 그려 둔 낱장(21-blade.js)으로 벤다
    a.spd = 24; a.out = 1; a.goal = f.x + reach * (Stage.wide < 1 ? 0.8 : 1); const z0 = a.z; a.set('run', { lunge: own }); if (own) a.dust(14); Stage.zoom = { x: f.x + 0.8, k: S.cost > 1 ? 0.68 : 0.78, y: 0 }; Sound.play('dash', 0.5); const D = Math.abs(a.goal - a.x) / 24; for (let i = 1; i <= 5; i++) { a.z = lerp(z0, 2.3, i / 5); await this.wait(D / 5 + 0.01); } if (own) a.dust(10);
    for (const [i, e] of hits.entries()) { const last = i === hits.length - 1 && (S.cost > 1 || hits.length > 1); if (id === 'b_exec') { Stage.slow = 0.35; } const kind = Blade.kind(id, i); a.set('atk', { n: last || S.cost > 1 ? 'atk2' : `atk${i % 2}`, type: S.type, kind }); await this.wait(own ? Blade.hit[kind] : 0.24); if (S.type !== 'blunt') { if (!own) Fx.arc(f, S.type, { dir: -1, big: last || S.cost > 1, rz: [0.5, -0.5, 0][i % 3] }); Sound.play(last ? 'slash2' : 'slash', 0.7); } if (S.type === 'fire') Fx.elem(f, 'fire'); if (id === 'b_exec') { if (own) Fx.ring(f, 'dark', 7, 0.5); else Fx.arc(f, 'dark', { dir: 1, big: 1, rz: 0.7 }); Stage.dof.uniforms.white.value = own ? 0.18 : 0.4; Sound.play('big', 0.8); } this.hitFx(e, u); if (own) { Stage.stop = last ? 0.17 : 0.12; Stage.shake = Math.max(Stage.shake, 0.6); } await this.wait(own ? (i < hits.length - 1 ? 0.26 : 0.4) : hits.length > 1 ? 0.2 : 0.26); }
    await this.wait(0.15); Stage.zoom = null; a.set('idle'); a.spd = 20; a.out = 0; a.goal = a.hx; const z1 = a.z; (async () => { for (let i = 1; i <= 5; i++) { a.z = lerp(z1, z0, i / 5); await this.wait(0.06); } a.z = z0; a.spd = 13; a.rest(); })(); // 돌아가는 동안 다음 사람을 고를 수 있다
  },
  async foe(ev) {
    const { u, m, t } = ev[0], a = this.acts.get(u), M = MOVE[m], hurt = ev.filter(e => e.k === 'hurt'); a.ready = a.weak = false;
    const back = ev.filter(e => e.k === 'splash'), sting = async () => { for (const e of back) { a.p.flash = 0.08; a.set('hurt'); Fx.spark(a, 'blunt', 16); Sound.play('blunt', 0.8); this.num(a, e.n, ''); this.fall(e, a); await this.wait(0.25); } };
    if (M.calm) { const e = ev.find(v => v.k === 'mend'), h = e && this.acts.get(e.t); this.say(`${u.n}: ${M.n}`, 'foe', 1000); a.set(e ? 'atk' : 'ready', { m: 'halo' }); Sound.play(e ? 'heal' : 'guard', 0.8); await this.wait(0.3); if (e) { Stage.burst(h.x, 0.4, h.z, 30, COL.heal, { v: 1.6, dy: 4, g: -2, d: 1, r: 1 }); Stage.flash(h.x, 1.5, h.z, '#9dffb0', 80, 0.6); if (e.n) this.num(h, e.n, 'heal'); } else { Fx.ring(a, 'blunt', 5, 0.5); Stage.flash(a.x, 1.6, a.z, '#dfe6f8', 70, 0.5); } this.foeState(); await this.wait(0.55); await sting(); if (!u.dead) a.rest(); return; }
    if (m !== 'atk') this.say(`${u.n}: ${M.n}`, 'foe', 1000); const big = !!M.big;
    const land = e => { const h = this.acts.get(e.t); h.p.flash = 0.08; h.p.flashC = hex('#ff8a9a'); h.sx = 0.18; if (e.soft) { Sound.play('guard', 0.8); Fx.ring(h, 'sword', 3.4, 0.3); } h.set(e.dead ? 'down' : e.soft && e.t.guard ? 'guard' : 'hurt'); const [x, y, z] = h.mid(); Stage.burst(x, y, z, big ? 30 : 16, COL.dark, { v: 6 }); Sound.play('blunt', 0.9); this.num(h, e.n, 'red'); Stage.shake = Math.max(Stage.shake, big ? 0.9 : 0.5); if (e.dead) this.fell = `${u.n}의 ${M.n}에 쓰러졌습니다`; if (e.dead) this.say(`${e.t.n}, 쓰러집니다`, 'foe', 1200); if (e.save) { this.say('비어 있는 관이 대신 닫힙니다', 'pop', 1500); Fx.ring(h, 'dark', 7, 0.6); Sound.play('brk', 0.7, 0.7); } };
    if (M.all) { a.set('atk', { m: 'halo' }); Stage.zoom = { x: 1.5, k: 0.94, y: 0.2 }; Sound.play('arcane', 0.7, 0.7); await this.wait(0.32); if (m === 'doom') { Stage.dof.uniforms.white.value = 0.8; Fx.ring(a, 'dark', 16, 0.8); } else Fx.ring(a, 'fire', 9, 0.6); for (const e of hurt) { Fx.elem(this.acts.get(e.t), 'fire'); await this.wait(0.08); land(e); } this.party(); await this.wait(0.65); }
    else { const h = this.acts.get(t); a.spd = 22; a.goal = h.x - (u.boss ? 3 : 1.9); const z0 = a.z; Stage.zoom = { x: h.x - 0.8, k: big ? 0.74 : 0.84, y: 0 }; const D = Math.abs(a.goal - a.x) / 22; for (let i = 1; i <= 5; i++) { a.z = lerp(z0, h.z + 0.3, i / 5); await this.wait(D / 5 + 0.01); } a.set('atk', { m: 'sweep' }); await this.wait(0.32); Fx.arc(h, big ? 'dark' : 'fire', { dir: 1, big }); Sound.play(big ? 'big' : 'slash2', 0.7); land(hurt[0]); this.party(); await this.wait(0.45); a.goal = a.hx; Stage.zoom = null; for (let i = 1; i <= 5; i++) { a.z = lerp(a.z, z0, i / 5); await this.wait(0.06); } a.spd = 13; }
    Stage.zoom = null; await sting();
    await this.wait(0.1); if (!u.dead) a.rest(); for (const e of hurt) this.acts.get(e.t).rest();
  },
};
$('cv').onclick = e => { const r = $('cv').getBoundingClientRect(); if (G.mode === 'play') G.touch(e.clientX - r.left, e.clientY - r.top); }; $('back').onclick = () => G.back();
