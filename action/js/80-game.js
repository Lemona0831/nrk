/* 진행: 화면 크기, 카메라, 빛, 방 넘어가기, 유산 고르기, 표시 */
'use strict';
const $ = id => document.getElementById(id);
/* 손맛 조절: 설정에서 바로 바꿔 본다. 게임의 기본값은 모두 1배 */
const KNOBS = [['cut', '공격 속도'], ['run', '달리기'], ['jump', '점프 높이'], ['hp', '적 생명력'], ['dmg', '적 피해'], ['wind', '적의 예고 시간']];
const Tune = {
  cut: 1, run: 1, jump: 1, hp: 1, dmg: 1, wind: 1,
  text() { return KNOBS.filter(([k]) => this[k] !== 1).map(([k, n]) => `${n} ${this[k]}배`).join(', '); },
  keep() { Store.set('_tune', KNOBS.map(([k]) => this[k])); },
  init() {
    Store.get('_tune', []).forEach((v, i) => { if (KNOBS[i] && v >= 0.5 && v <= 2) this[KNOBS[i][0]] = v; });
    const box = $('knobs'), all = [], note = () => { const t = this.text(); $('tuned').textContent = t ? `${t}. 바꾼 채로 완주한 시간은 기록에 남지 않습니다.` : '적의 값은 다음에 나오는 적부터 바뀝니다.'; };
    for (const [k, n] of KNOBS) { const l = document.createElement('label'), s = document.createElement('span'), i = document.createElement('input'), o = document.createElement('output'); s.textContent = n; Object.assign(i, { type: 'range', min: 0.5, max: 2, step: 0.1 }); const see = () => { i.value = this[k]; o.textContent = `${this[k]}배`; note(); }; i.oninput = () => { this[k] = +i.value; Game.tuned = 1; see(); this.keep(); }; l.append(s, i, o); box.append(l); all.push(see); see(); }
    $('tunez').onclick = () => { for (const [k] of KNOBS) this[k] = 1; all.forEach(f => f()); this.keep(); };
  },
};
/* 종소리: 이기면 한 단계씩 열리고, 고른 단계까지의 규칙이 모두 겹친다 */
const BELLS = ['', '적의 생명력이 15% 늘어납니다.', '적의 공격이 20% 아파집니다.', '플라스크가 하나뿐입니다.', '모닥불이 생명력을 절반만 채웁니다.', '강적과 보스가 쉬지 않고 덤빕니다.'];
const Game = {
  bell: 0, flaskMax() { return HERO.flasks - (this.bell > 2 ? 1 : 0); },
  mode: 'title', time: 0, foes: [], shots: [], zones: [], room: null, hero: null, cam: { x: 0, y: 0 }, W: 480, H: 270, focus: 0, taught: {}, fade: 0, stats: {}, wave: 0, waveT: 0, clear: 0, headless: false,
  init() {
    this.cv = $('game'); this.c = this.cv.getContext('2d'); this.lit = mkCanvas(8, 8); this.lc = this.lit.getContext('2d'); this.resize(); new ResizeObserver(() => { this.resize(); this.snap = 1; }).observe($('stage')); bindTouch();
    this.stats = this.newStats(); this.room = new Room(0); this.cam.x = 90; this.choose(this.oldClass());
    Tune.init(); Menu.init(); $('start').onclick = () => { Sound.start(); Menu.classes(); }; $('cont').onclick = () => { Sound.start(); this.again(); }; $('ttut').onclick = () => { Sound.start(); Tut.start(); }; $('resume').onclick = () => this.resume(); $('again').onclick = () => { Sound.start(); this.begin(); }; $('change').onclick = () => { this.away(); Menu.classes(); }; $('home').onclick = $('quit').onclick = () => this.home(); $('pauseb').onclick = () => this.pause(); $('skiptut').onclick = () => { Tut.stop(); Store.set('_tut', 2); this.arrive(); };
    $('story').onclick = e => { if (e.target.id === 'skip') Story.end(); else Story.next(); };
    addEventListener('keydown', e => {
      if (e.repeat) return; const act = Keys.find(e.code), m = this.mode, el = document.activeElement, arrow = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.code];
      if (Story.now) { if (e.code === 'Escape') Story.end(); else if (e.code === 'Space' || e.code === 'Enter' || act) Story.next(); e.preventDefault(); return; }
      if (e.code === 'Escape') { this.back(); return; } if (act === 'bag' && (m === 'play' || m === 'bag')) { e.preventDefault(); if (m === 'play') Menu.bag(); else Menu.closeBag(); return; }
      if ((m === 'boon' || m === 'path') && /^Digit[123]$/.test(e.code)) { const b = document.querySelectorAll(m === 'boon' ? '#cards button' : '#ways button')[+e.code[5] - 1]; if (b) b.click(); return; }
      if (m !== 'play' && m !== 'scene') { if (arrow && el.type !== 'range') { e.preventDefault(); Input.move(arrow); } else if (e.code === 'Enter' && el === document.body) Input.move(0); }
    });
    this.best(); this.front(); let last = performance.now(), acc = 0; const loop = now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!this.headless) { acc = Math.min(0.1, acc + dt); while (acc >= 1 / 60) { this.step(1 / 60); acc -= 1 / 60; } if (Story.now) Story.frame(dt, this.c, this.W, this.H); else if (this.mode !== 'scene') { this.draw(); if (this.mode !== 'play') Menu.tick(dt); } if (this.mode !== 'play') Input.menu(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  },
  /* 뒤로: 멈춤이면 계속, 열린 창이면 닫기 */
  back() { if (Story.now) return Story.end(); const f = { play: () => this.pause(), pause: () => this.resume(), bag: () => Menu.closeBag(), options: () => Menu.closeOptions(), class: () => this.home() }[this.mode]; if (f) f(); },
  away() { Tut.stop(); this.live = 0; if (this.room.def.id !== 'hall') this.room = new Room(0); Fx.reset(); this.foes = []; this.shots = []; this.zones = []; this.chest = null; this.fade = 0; Sound.bgm(''); this.choose(this.pick); },
  home() { this.away(); this.mode = 'title'; this.show('title'); this.front().focus({ preventScroll: true }); },
  front() { const o = this.kept(); $('cont').hidden = !o; if (o) $('cont').textContent = `이어 하기: ${ROOMS.find(r => r.id === o.room).n}`; return o ? $('cont') : $('start'); },
  /* 직업을 고른 뒤: 처음이면 곧바로 튜토리얼에서 움직여 보고, 문에 닿으면 여는 이야기가 나온다 */
  depart() { Sound.start(); if (Store.get('_tut')) this.arrive(); else Tut.start(); },
  async arrive() { if (!Store.get('_story') && !this.headless) { this.live = 0; await Story.play('opening'); Store.set('_story', 1); } this.begin(); },
  newStats: () => ({ kills: 0, see: 0, exec: 0, dealt: 0, taken: 0, t: 0 }),
  best() { const b = Store.get(''); $('best').textContent = b && b[this.winKey()] ? `${CLASSES[this.pick].n}의 가장 빠른 완주 ${this.clock(b[this.winKey()])}` : b && b.room ? `가장 깊이 내려간 곳 ${(ROOMS.find(r => r.id === b.at) || ROOMS[b.room]).n}` : ''; return b || {}; },
  winKey() { return this.pick === 'warden' ? 'winW' : 'win'; },
  oldClass() { try { return localStorage.getItem(SAVE + '_class'); } catch (e) { return ''; } }, // 처음이면 마검사
  choose(id) { this.pick = CLASSES[id] ? id : 'spellblade'; this.hero = new Hero(this.pick); this.hero.x = 300; try { localStorage.setItem(SAVE + '_class', this.pick); } catch (e) { /* 없어도 놀 수 있다 */ } this.words(); this.best(); },
  /* 직업과 키에 따라 달라지는 말 */
  words() { const K = CLASSES[this.pick], k = a => Keys.label(a); document.querySelector('[data-k=dash]').textContent = K.dashN; document.querySelector('[data-k=atk]').textContent = K.atkN; this.keysText = `이동 ${k('l')} ${k('r')} · 점프 ${k('jump')} · ${K.atkN} ${k('atk')} · ${K.dashN} ${k('dash')} · 유산 기술 ${k('skill')} · 플라스크 ${k('heal')}`; },
  /* 고른 종소리 단계. 연 만큼만 고를 수 있다 */
  level() { const b = Store.get('_bell') || {}; return this.headless ? this.bell : clamp(+b.at || 0, 0, +b.max || 0); },
  /* 이어 하기: 방에 들어설 때의 모습을 남긴다. 쓰러지거나 이기면 지운다 */
  keep(rough) { if (this.headless) return; const h = this.hero, o = { v: 1, bell: this.bell, c: h.id, i: this.depth, room: this.room.def.id, rough, hp: h.hp, leg: h.leg, maxLeg: h.maxLeg, hits: h.hits, flasks: h.flasks, saved: h.saved, boons: [...h.boons], gear: h.gear, bag: h.bag, stats: this.stats, tuned: this.tuned, taught: this.taught }; Store.set('_run', o); },
  kept() { const o = Store.get('_run'), ok = o && o.v === 1 && CLASSES[o.c] && ROUTE[o.i] && ROUTE[o.i].includes(o.room) && Array.isArray(o.boons) && Array.isArray(o.bag) && o.gear && o.stats; return ok ? o : null; },
  again() {
    const o = this.kept(); if (!o) return; this.bell = clamp(+o.bell || 0, 0, 5); this.choose(o.c); const h = this.hero = new Hero(o.c); h.boons = new Set(o.boons.filter(id => BOONS.some(b => b.id === id))); h.bag = o.bag.filter(gearOf); for (const [s] of SLOTS) h.gear[s] = h.bag.includes(o.gear[s]) ? o.gear[s] : null; h.maxhp = h.kind.hp + h.mod('hp'); h.hp = clamp(+o.hp || 1, 1, h.maxhp); for (const k of ['leg', 'maxLeg', 'hits', 'flasks', 'saved']) h[k] = +o[k] || 0;
    this.stats = { ...this.newStats(), ...o.stats }; this.tuned = o.tuned || (Tune.text() ? 1 : 0); this.taught = o.taught || {}; Tut.stop(); this.enter(o.i, new Room(ROOMS.findIndex(r => r.id === o.room)), o.rough);
  },
  save(o) { const b = this.best(); const w = this.winKey(); if (o.win) b[w] = Math.min(b[w] || 1e9, o.win); if (o.room && o.room > (b.room || 0)) { b.room = o.room; b.at = o.at; } Store.set('', b); this.best(); },
  clock: t => `${Math.floor(t / 60)}분 ${Math.floor(t % 60)}초`,
  resize() {
    const st = $('stage'), r = st.getBoundingClientRect(), d = window.devicePixelRatio || 1, port = r.width < r.height * 1.05, w = r.width * d, h = r.height * d; let k = port ? Math.round(w / 280) : Math.round(h / 270); k = Math.max(1, k); while (w / k > 680) k++; while (h / k > ROOM_H) k++;
    this.W = Math.ceil(w / k); this.H = Math.ceil(h / k); this.k = k / d; this.cv.width = this.lit.width = this.W; this.cv.height = this.lit.height = this.H; this.cv.style.width = this.W * this.k + 'px'; this.cv.style.height = this.H * this.k + 'px'; document.documentElement.style.setProperty('--s', this.k + 'px'); this.c.imageSmoothingEnabled = false;
    this.foot = document.body.classList.contains('touch') && w > h && r.height < 520 ? Math.round(this.H * 0.37) : this.H > 300 ? 58 : 44; // 바닥 아래 여백: 가로 휴대폰은 단추 위로 싸움터를 올린다
  },
  show(id) { for (const e of document.querySelectorAll('.screen')) e.hidden = e.id !== id; document.body.dataset.mode = id || 'play'; if (id) { Input.clear(); Input.menuWas = { prev: true, next: true, ok: true }; } },
  begin() { this.bell = this.level(); this.hero = new Hero(this.pick); this.stats = this.newStats(); this.taught = {}; this.tuned = Tune.text() ? 1 : 0; Tut.stop(); this.enter(0); },
  /* 다음 층으로. 갈림길이면 고르게 하고, 아니면 바로 들어선다 */
  next() { const i = this.depth + 1; if (ROUTE[i].length < 2) this.enter(i); else this.path(i); },
  path(i) {
    this.mode = 'path'; this.show('path'); const box = $('ways'), hard = Math.floor(Math.random() * 2); box.innerHTML = '';
    ROUTE[i].forEach((id, k) => {
      const room = new Room(ROOMS.findIndex(r => r.id === id)), rough = k === hard, e = document.createElement('button'), n = document.createElement('b'), d = document.createElement('span'), cv = this.postcard(room, rough); e.type = 'button'; if (rough) e.dataset.rough = 1; n.textContent = room.def.n; d.textContent = rough ? '적이 더 나옵니다. 유산을 둘 고릅니다.' : '생명력 30과 플라스크 하나를 되찾습니다.'; e.append(cv, n, d);
      e.onclick = () => { Sound.play('pick', 0.5); if (!rough) { const h = this.hero; h.hp = Math.min(h.maxhp, h.hp + 30); h.flasks = Math.min(this.flaskMax(), h.flasks + 1); } this.enter(i, room, rough); }; box.append(e);
    });
  },
  /* 갈림길 그림: 그 방의 실제 배경에 기다리는 적을 세운다 */
  postcard(room, rough) {
    const W = 220, H = 124, cv = mkCanvas(W, H), c = cv.getContext('2d'), cx = Math.round(room.w * 0.45), cy = GROUND + 16 - H; room.back(c, cx, cy, W, H, 0); c.fillStyle = 'rgba(8,7,13,.3)'; c.fillRect(0, 0, W, H); room.flames(c, cx, cy, 0);
    const ids = [...new Set(room.def.waves.flat().map(f => f.id))], list = rough ? [...ids, ...ids.slice(0, 2)] : ids; list.forEach((id, i) => { const b = RIGBOX[id], R = new Raster(b[0], b[1]); DRAW[id](R, { s: 'walk', t: 0, k: 0, w: 1 + i * 0.7 }); R.finish(OUT, RIM, 0.35); blit(c, R.put(), W * (i + 0.6) / (list.length + 0.2), GROUND - cy - (FOES[id].fly || 0) * 0.7, -1, b[2], b[3]); }); return cv;
  },
  enter(i, room, rough) {
    this.live = 1; this.chest = null; $('loot').hidden = true; this.depth = i; this.room = room || new Room(ROOMS.findIndex(r => r.id === (i < 0 ? 'gate' : ROUTE[i][0]))); const d = this.room.def; this.waves = rough ? [...d.waves, d.waves[0].map(f => ({ id: f.id, x: d.w - f.x }))] : d.waves; this.picks = rough ? 2 : 1; this.foes = []; this.shots = []; this.zones = []; Fx.reset(); const h = this.hero; h.x = 46; h.y = GROUND; h.vx = 0; h.dir = 1; h.set('idle'); for (const k in h.tails) h.tails[k].p = null; if (h.has('ward')) h.ward = 1; this.wave = 0; this.waveT = 1; this.trapT = 4; this.clear = d.waves.length ? 0 : 1; this.rested = 0; this.cam.x = 0; this.fade = 1; this.focus = 0; this.mode = 'play'; this.show(''); if (i >= 0) this.keep(!!rough); this.save({ room: i, at: d.id }); Sound.bgm(d.bgm || (d.camp ? 'title' : 'ch1_dungeon'));
    if (i) Sound.play('door', 0.6); if (i >= 0) this.say(d.n, 2.2, 'big'); $('hint').textContent = i === 0 && Store.get('_tut') === 2 && !document.body.classList.contains('touch') ? this.keysText : d.camp ? `불가에 서면 생명력과 플라스크가 찹니다.${i === ROUTE.length - 2 ? ' 다음은 보스입니다' : ''}` : '';
    if (d.camp && i === ROUTE.length - 2 && this.scene()) Cutscene.preload('abbot').catch(() => {}); if (d.boss) this.intro(d);
  },
  /* 보스 등장 컷신(../cutscene/). 그림 속 주인공이 마검사라 파수꾼은 바로 싸운다. 한 번 본 뒤로는 짧은 판 */
  scene() { return typeof Cutscene !== 'undefined' && !this.headless && this.hero.id === 'spellblade' ? Cutscene : null; },
  async intro(d) {
    if (this.headless) return; const cut = this.scene(), key = cut ? '_scene' : '_scene2', seen = Store.get(key); this.mode = 'scene'; Sound.bgm(''); this.draw(); let ok = false;
    if (cut) try { ok = !(await cut.play('abbot', { short: !!seen, wait: 3000, volume: 0.6 * Opt.sfx / 70 })).error; } catch (e) { console.warn('컷신 없이 이어 감', e); }
    if (!ok && this.mode === 'scene') { await Story.play('abbot', seen ? 1 : 0); ok = true; } Store.set(key, 1);
    if (this.mode !== 'scene') return; Input.clear(); this.mode = 'play'; this.show(''); this.fade = 1; Sound.bgm(d.bgm); this.say(d.n, 2.2, 'big');
  },
  say(t, dur = 1.1, cls = '') { const e = $('say'); e.textContent = t; e.className = cls; void e.offsetWidth; e.classList.add('on'); clearTimeout(this.sayT); this.sayT = setTimeout(() => e.classList.remove('on'), dur * 1000); },
  pause() { this.mode = 'pause'; this.show('pause'); $('skiptut').hidden = !Tut.on; $('mbag').hidden = Tut.on; if (Sound.music) Sound.music.pause(); $('resume').focus(); },
  resume() { this.mode = 'play'; this.show(''); if (Sound.music) Sound.music.play().catch(() => {}); },
  onScreen(x) { return x > this.cam.x - 10 && x < this.cam.x + this.W + 10; },
  boon() {
    this.mode = 'boon'; this.show('boon'); $('boonh').textContent = this.second ? '하나를 더 잇습니다' : '누구의 유산을 잇겠습니까'; const pool = BOONS.filter(b => !this.hero.has(b.id)).map(b => boonOf(b, this.hero)), pick = []; while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); const box = $('cards'); box.innerHTML = '';
    for (const b of pick) { const e = document.createElement('button'); e.type = 'button'; e.dataset.b = b.b; const cv = mkCanvas(16, 16); sigil(cv.getContext('2d'), b.id); const n = document.createElement('b'), d = document.createElement('span'), g = document.createElement('i'); n.textContent = b.n; d.textContent = b.d; g.textContent = b.b; e.append(cv, n, g, d); e.onclick = () => { this.hero.boons.add(b.id); if (b.id === 'vessel') { this.hero.maxLeg++; this.hero.leg = this.hero.maxLeg; } Sound.play('pick', 0.6); this.second = --this.picks > 0; if (this.second) this.boon(); else this.next(); }; box.append(e); }
  },
  lose() { setTimeout(() => { if (this.hero.s !== 'dead') return; this.mode = 'over'; this.end('쓰러졌습니다', `${this.room.def.n}, ${this.hero.killer}에게 당했습니다.`); Sound.bgm(''); }, 1700); },
  win() { this.mode = 'win'; if (!this.tuned) this.save({ win: this.stats.t }); const b = Store.get('_bell') || { max: 0, at: 0 }, up = !this.headless && !this.tuned && this.bell >= b.max && b.max < 5; if (up) Store.set('_bell', { max: b.max + 1, at: b.max + 1 }); (this.headless ? Promise.resolve() : Story.play('ending')).then(() => { this.mode = 'win'; this.end('수도원장이 쓰러졌습니다', up ? `종소리 ${b.max + 1}단계가 열렸습니다. ${BELLS[b.max + 1]}` : '종소리를 따라 더 깊은 계단이 열렸습니다.'); }); },
  end(t, s) { this.show('over'); Store.set('_run', null); const n = Store.get('_tale', 0); $('tale').hidden = n >= TALES.length; if (n < TALES.length) { $('tale').textContent = TALES[n]; Store.set('_tale', n + 1); } $('overt').textContent = t; $('overs').textContent = s; const S = this.stats, rows = [['걸린 시간', this.clock(S.t)], ['쓰러뜨린 적', S.kills], [this.hero.kind.seeN, S.see], ['처형', S.exec], ['받은 피해', Math.round(S.taken)]]; $('stats').innerHTML = rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join(''); $('again').focus(); },
  step(dt0) {
    if (!this.live && this.mode !== 'scene') { this.time += this.mode === 'class' ? 0 : dt0; this.hero.ground = true; this.hero.t += dt0; this.hero.tail(dt0); if (Math.random() < 0.1) Fx.embers(this.cam.x + Math.random() * this.W, GROUND, 1, 'fire', 60, 1); Fx.tick(dt0); return; }
    if (this.mode !== 'play') return; Input.tick(dt0); Sound.duck(dt0, Fx.stop > 0.08 || Fx.slow > 0.25); if (Fx.stop > 0) { Fx.stop -= dt0; Fx.shake = Math.max(0, Fx.shake - dt0 * 10); return; }
    let dt = dt0; if (Fx.slow > 0) { Fx.slow -= dt0; dt *= 0.28; } this.time += dt; this.stats.t += dt0; this.fade = Math.max(0, this.fade - dt0 * 2.2); this.focus = Math.max(0, this.focus - dt0);
    const h = this.hero; h.update(Fx.slow > 0 && h.s !== 'dead' && h.s !== 'exec' ? dt * 1.7 : dt); for (const f of this.foes) if (!f.dead) f.update(dt); for (const s of this.shots) if (!s.dead) s.update(dt); for (const z of this.zones) zoneTick(z, dt); Fx.tick(dt);
    this.foes = this.foes.filter(f => !f.dead); this.shots = this.shots.filter(s => !s.dead); this.zones = this.zones.filter(z => z.t < z.dur); if (Math.random() < 0.16) Fx.add(this.cam.x + Math.random() * this.W, this.cam.y + Math.random() * this.H, 6, this.room.dark ? -26 : 9, 2.4, this.room.dark ? 'blood' : 'dust', { g: this.room.dark ? -10 : 0 });
    if (this.room.def.trap && !this.clear && this.wave && this.foes.length && (this.trapT -= dt) <= 0) this.trap(h);
    if (Tut.on) Tut.tick(dt); if (this.mode !== 'play') return; this.loot();
    const D = this.room.def; if (!this.clear && !this.foes.length && h.s !== 'dead') { this.waveT -= dt; if (this.waveT <= 0) { if (this.wave < this.waves.length) { this.spawn(this.waves[this.wave++]); this.waveT = 0.9; } else { this.clear = 1; if (D.boss) { setTimeout(() => this.win(), 1500); } else { this.say('길이 열렸습니다', 1.6); $('hint').textContent = this.depth ? '' : '오른쪽 끝으로 가면 앞서 내려간 이의 유산을 고릅니다'; if (CHESTS.includes(this.depth)) { const x = clamp(this.room.w - 210, 40, this.room.w); this.chest = { x, open: 0 }; Fx.embers(x, GROUND - 8, 24, 'gold', 20); } Sound.play('level', 0.5); } } } }
    if (D.camp && Math.abs(h.x - this.room.w / 2) < 46 && !this.rested) { this.rested = 1; h.hp = this.bell > 3 ? Math.min(h.maxhp, h.hp + h.maxhp / 2) : h.maxhp; h.flasks = this.flaskMax(); h.leg = h.maxLeg; Sound.play('heal', 1); Fx.ring(h.x, h.y - 18, 60, 'gold', 0.6); Fx.embers(h.x, h.y - 10, 30, 'gold', 40); this.say('숨을 골랐습니다', 1.6); }
    if (this.clear && !Tut.on && !D.boss && h.x > this.room.w - 26 && h.s !== 'dead') { if (D.camp) this.next(); else this.boon(); }
    const look = this.focus > 0 && h.exec ? (h.x + h.exec.x) / 2 : h.x + h.dir * 26, tx = clamp(look - this.W / 2, 0, Math.max(0, this.room.w - this.W)), base = GROUND + this.foot - this.H, ty = Math.max(0, Math.min(base, h.y - this.H * 0.55)); this.cam.x += (tx - this.cam.x) * Math.min(1, 6 * dt0); this.cam.y += (ty - this.cam.y) * Math.min(1, 7 * dt0); if (this.fade > 0.95 || this.snap) { this.snap = 0; this.cam.x = tx; this.cam.y = ty; }
  },
  /* 방의 함정: 주인공 자리 하나와 아무 데나 둘. 적을 꾀어 맞힐 수도 있다 */
  trap(h) {
    const ice = this.room.def.trap === 'ice', W = this.room.w, at = [h.x + h.vx * 0.2]; for (let i = 0; i < 2; i++) { const x = this.cam.x + 20 + Math.random() * (Math.min(this.W, W) - 40); if (at.every(a => Math.abs(a - x) > 70)) at.push(x); } this.trapT = 3 + Math.random() * 1.4; Sound.play('step', 0.6, ice ? 1.8 : 0.6);
    for (const x of at) this.zones.push({ k: ice ? 'ice' : 'thorn', x: clamp(x, 20, W - 20), y: GROUND, t: 0, warn: ice ? 0.85 : 0.9, dur: ice ? 1.4 : 2, r: ice ? 10 : 20, dmg: 16, by: ice ? '고드름' : '가시덩굴' });
  },
  /* 상자: 닿으면 열리고, 얻은 장비를 잠깐 보여 준다 */
  loot() {
    const b = this.chest, h = this.hero; if (!b || b.open || Math.abs(h.x - b.x) > 18 || h.y < GROUND - 50) return; b.open = 1; const got = h.loot(); if (!got) return; const e = $('loot'), touch = document.body.classList.contains('touch');
    Sound.play('level', 0.6); Fx.burst(b.x, GROUND - 14, 30, 'gold', 0.8); Fx.ring(b.x, GROUND - 12, 44, 'gold', 0.4); e.replaceChildren(gearIcon(got.g.id), mk('b', { textContent: got.g.n }), mk('span', { textContent: gearText(got.g, h) }), mk('i', { textContent: got.free ? '끼웠습니다' : `소지품에서 바꿔 끼울 수 있습니다${touch ? '' : ` (${Keys.label('bag')})`}` })); e.hidden = false; clearTimeout(this.lootT); this.lootT = setTimeout(() => { e.hidden = true; }, 5000);
  },
  spawn(list) { const h = this.hero; list.forEach(({ id, x }) => { const d = x - h.x; if (Math.abs(d) < 90) { const s = Math.sign(d) || 1; x = h.x + s * 90; if (x < 30 || x > this.room.w - 30) x = h.x - s * 90; } this.foes.push(new Foe(id, clamp(x, 30, this.room.w - 30))); }); if (FOES[list[0].id].big) this.say(FOES[list[0].id].n, 2, 'big'); },
  light(x, y, r, col, a = 1) { this.lc.globalAlpha = a; this.lc.drawImage(glow(r, col), Math.round(x - this.vx - r), Math.round(y - this.vy - r)); },
  draw() {
    const c = this.c, W = this.W, H = this.H, h = this.hero, q = Math.round(Fx.shake); if (!this.live) { this.cam.y = Math.max(0, GROUND + this.foot - H); this.cam.x = clamp(h.x - W * (W > 360 ? 0.72 : 0.6), 0, Math.max(0, this.room.w - W)); }
    const sh = performance.now() / 1000, jx = q ? Math.round((Math.sin(sh * 71) + Math.sin(sh * 113 + 1)) * q * 0.3) : 0, jy = q ? Math.round((Math.sin(sh * 89 + 2) + Math.sin(sh * 131)) * q * 0.3) : 0, cx = (this.vx = Math.round(this.cam.x) + jx), cy = (this.vy = Math.round(this.cam.y) + jy);
    c.fillStyle = '#08070d'; c.fillRect(0, 0, W, H); this.room.back(c, cx, cy, W, H, this.time);
    for (const e of [h, ...this.foes]) { if (e.s === 'gone') continue; const w = e.w + 5; c.fillStyle = 'rgba(4,3,10,.55)'; c.fillRect(Math.round(e.x - cx - w), GROUND - cy, w * 2, 2); c.fillRect(Math.round(e.x - cx - w + 3), GROUND + 2 - cy, w * 2 - 6, 1); }
    // 빛: 배경에 어두운 색을 곱하고 불빛만 밝힌다
    const L = this.lc, dk = this.room.dark; L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; L.fillStyle = dk ? '#6e3f52' : this.room.def.camp ? '#5c5c8c' : this.room.def.water ? '#6a9a94' : this.room.def.ice ? '#8aa4b8' : this.room.def.id === 'thorns' ? '#a07a98' : this.room.def.forge ? '#a8806e' : this.room.def.low ? '#62608a' : this.room.def.open ? '#86a0b0' : '#8f90bc'; L.fillRect(0, 0, W, H); L.globalCompositeOperation = 'lighter';
    this.light(h.x, h.y - 20, 96, dk ? '#a89aa8' : '#8a8aa0', 0.75); for (const w of this.room.win) { const x = w[0] - Math.round(this.cam.x * 0.62) - 60 + cx; if (x > cx - 110 && x < cx + W + 110) this.light(x, w[1], 100, dk ? '#803048' : '#5a74b8', 0.55); }
    if (!dk) for (const [x, y] of this.room.cand) if (x > cx - 60 && x < cx + W + 60) this.light(x, y, this.room.def.low ? 64 : 44, '#c8772e', 0.42 + Math.sin(this.time * 11 + x) * 0.06); if (this.room.def.camp) this.light(this.room.w / 2, GROUND - 16, 170, '#ff9a3e', 0.9 + Math.sin(this.time * 13) * 0.08);
    for (const l of Fx.lights) this.light(l.x, l.y, l.r, l.c, 1 - l.t / l.dur); for (const s of this.shots) this.light(s.x, s.y, 40, PAL[s.pal][3], 0.8); for (const z of this.zones) if (z.k !== 'wave' && z.t > (z.warn || 0)) this.light(z.x, z.y - (z.k === 'pillar' ? 40 : 6), z.k === 'pillar' ? 80 : 34, { mist: '#7a5fc0', ice: '#a9dcff', thorn: '#c04a8a' }[z.k] || '#ff8a2e', 0.6); for (const f of this.foes) if (f.id === 'priest' && f.s !== 'broken') this.light(f.x + f.dir * 9, f.y - 46, 46, '#ff9a3e', 0.7); else if (f.boss && f.s !== 'gone') this.light(f.x, f.y - 62, 90, f.rage ? '#d8344c' : '#c08a3a', 0.6);
    c.globalCompositeOperation = 'multiply'; c.drawImage(this.lit, 0, 0); c.globalCompositeOperation = 'source-over';
    this.room.flames(c, cx, cy, this.time); if (Tut.on) Tut.draw(c, cx, cy); if (this.chest) drawChest(c, Math.round(this.chest.x - cx), GROUND - cy, this.chest.open, this.time);
    // 싸우는 이들은 어둠에 묻히지 않게 빛을 곱한 뒤에 그린다
    Fx.ghosts.forEach(g => { c.globalAlpha = (1 - g.t / g.dur) * 0.6; blit(c, g.cv, g.x - cx, g.y - cy, g.dir, g.o ? g.o[0] : 56, g.o ? g.o[1] : 70); }); c.globalAlpha = 1;
    for (const f of this.foes) if (f.s !== 'wind') f.draw(c, cx, cy); for (const f of this.foes) if (f.s === 'wind') f.draw(c, cx, cy); h.draw(c, cx, cy);
    for (const z of this.zones) zoneDraw(z, c, cx, cy); for (const s of this.shots) s.draw(c, cx, cy); Fx.draw(c, cx, cy);
    c.globalCompositeOperation = 'lighter'; for (const a of Fx.arcs) { c.globalAlpha = (1 - a.t / a.dur) * 0.28; c.drawImage(glow(56, '#7df3ff'), Math.round(a.x - cx - 56), Math.round(a.y - cy - 56)); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (!Tut.on) c.drawImage(this.room.fore, -Math.round(cx * 1.35), -cy);
    if (this.clear && !this.room.def.boss && this.mode === 'play' && !(Tut.on && Tut.i < TUT.length - 1)) { const x = Math.min(W - 16, this.room.w - 20 - cx) + Math.round(Math.sin(this.time * 6) * 2), y = GROUND - cy - 26; c.fillStyle = '#ffc23d'; for (let i = 0; i < 6; i++) c.fillRect(x + i, y - 5 + i, 1, 11 - i * 2); }
    if (Fx.flash > 0) { c.globalAlpha = Math.min(0.85, Fx.flash); c.fillStyle = Fx.flashC; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (this.focus > 0) { const b = Math.round(Math.min(1, this.focus * 5) * H * 0.09); c.fillStyle = '#08070d'; c.fillRect(0, 0, W, b); c.fillRect(0, H - b, W, b); }
    if (this.fade > 0) { c.fillStyle = '#08070d'; const n = 16; for (let y = 0; y < H; y += n) for (let x = 0; x < W; x += n) { const s = Math.round(clamp(this.fade * 2.2 - x / W, 0, 1) * n); if (s) c.fillRect(x + ((n - s) >> 1), y + ((n - s) >> 1), s, s); } }
    if (this.live) this.hud.draw(c, W, H); else $('bossn').textContent = '';
  },
  hud: {
    n: 0, lag: 100, blag: 0, nudge() { this.n = 1; },
    draw(c, W, H) {
      const h = Game.hero, x = 10, y = 10, w = Math.min(120, Math.round(W * 0.36)); this.lag += (h.hp - this.lag) * 0.06; this.n = Math.max(0, this.n - 0.06); const bar = (x, y, w, hh, v, lag, a, b) => { c.fillStyle = '#08070d'; c.fillRect(x - 2, y - 2, w + 4, hh + 4); c.fillStyle = '#6a6ca3'; c.fillRect(x - 1, y - 1, w + 2, hh + 2); c.fillStyle = '#17162b'; c.fillRect(x, y, w, hh); c.fillStyle = '#fff0b8'; c.fillRect(x, y, Math.max(0, Math.round(w * lag)), hh); c.fillStyle = a; c.fillRect(x, y, Math.max(0, Math.round(w * v)), hh); c.fillStyle = b; c.fillRect(x, y, Math.max(0, Math.round(w * v)), 1); };
      bar(x, y, w, 6, h.hp / h.maxhp, Math.max(h.hp, this.lag) / h.maxhp, '#cf1f48', '#ff5c76');
      for (let i = 0; i < h.maxLeg; i++) { const ox = x + 5 + i * 15 + (this.n ? Math.round(Math.sin(this.n * 40) * 2) : 0), oy = y + 17, on = i < h.leg; const dia = (r, col) => { c.fillStyle = col; for (let j = -r; j <= r; j++) c.fillRect(ox - (r - Math.abs(j)), oy + j, (r - Math.abs(j)) * 2 + 1, 1); }; dia(6, '#08070d'); dia(5, this.n ? '#ff5c76' : '#6a6ca3'); dia(4, on ? '#3b9fd8' : '#17162b'); if (on) { dia(3, '#7df3ff'); dia(1, '#ffffff'); } else if (i === h.leg) { c.fillStyle = '#3b9fd8'; const f = Math.round(h.hits / h.kind.hitsPer * 7); for (let j = 0; j < f; j++) { const yy = 3 - j; c.fillRect(ox - (3 - Math.abs(yy)), oy + yy, (3 - Math.abs(yy)) * 2 + 1, 1); } } }
      for (let i = 0; i < Game.flaskMax(); i++) { const fx = x + w - 6 - i * 11, fy = y + 12; c.fillStyle = '#08070d'; c.fillRect(fx - 1, fy - 1, 8, 12); c.fillStyle = '#d6c5a2'; c.fillRect(fx + 2, fy, 2, 3); c.fillStyle = '#6a6ca3'; c.fillRect(fx, fy + 3, 6, 7); c.fillStyle = i < h.flasks ? '#ffb52e' : '#17162b'; c.fillRect(fx + 1, fy + 4, 4, 5); }
      const b = Game.foes.find(f => f.big); if (b) { const bw = Math.min(260, W - 40), bx = Math.round((W - bw) / 2), by = H - 16; if (this.bf !== b) { this.bf = b; this.blag = 1; } this.blag += (b.hp / b.maxhp - this.blag) * 0.05; bar(bx, by, bw, 5, b.hp / b.maxhp, Math.max(this.blag, b.hp / b.maxhp), '#cf1f48', '#ff5c76'); c.fillStyle = '#08070d'; c.fillRect(bx, by + 7, bw, 3); c.fillStyle = b.s === 'broken' ? '#ffffff' : '#ffc23d'; c.fillRect(bx, by + 8, Math.round(bw * (b.s === 'broken' ? 1 : b.brk / b.brkMax)), 2); } $('bossn').textContent = b ? b.n : '';
    },
  },
};
/* 유산 문장: 16×16 */
const SIG = { wrath: ['r.r.', 'RrR.', '.RRr', '..r.'], bloom: ['f..f', '.FF.', '.FF.', 'f..f'], crust: ['.rr.', 'rSSr', 'rSSr', '.rr.'], slam: ['.ww.', 'wWWw', '.ww.', 'WwwW'], crescent: ['..rr', '.rR.', 'rR..', 'rRr.'], thirst: ['.r..', '.rr.', 'rRRr', '.rr.'], butcher: ['r..r', '.RR.', '.RR.', 'r..r'], ignite: ['.f..', '.Ff.', 'fFFf', '.ff.'], trail: ['...f', 'f.fF', 'FfFf', 'ffff'], pillar: ['f.f.', 'F.Ff', 'F.FF', 'ffff'], ward: ['ssss', 'sSSs', 'sSSs', '.ss.'], shard: ['s..s', '.S..', '..Ss', 's...'], surge: ['s..S', '.sS.', '.Ss.', 'S..s'], twice: ['w.w.', '.w.w', '.w.w', 'w.w.'], heavy: ['wwww', 'wWWw', '.ww.', '.ww.'], vessel: ['s..s', 'sSSs', 'sSSs', '.ss.'] };
function sigil(c, id) { const P = { r: '#cf1f48', R: '#ff8c96', f: '#ff6a1f', F: '#ffe27a', s: '#3b9fd8', S: '#c9f7ff', w: '#8583a6', W: '#ffffff' }; SIG[id].forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { c.fillStyle = P[ch]; c.fillRect(x * 4, y * 4, 4, 4); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x * 4, y * 4, 4, 1); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x * 4, y * 4 + 3, 4, 1); } })); }
Game.init();
