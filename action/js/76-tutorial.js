/* 튜토리얼: 수도원 입구를 걸어가며 몸으로 익힌다. 설명 대신 길이 막혀 있고, 한 가지를 해 보면 열린다 */
'use strict';
const TUT = [
  { x: 110, keys: ['l', 'r'], text: '걷기', pass: h => h.x > 210 },
  { x: 268, keys: ['jump'], text: '뛰어넘기', pass: h => h.x > 336 && h.ground },
  { x: 410, keys: ['jump'], text: '길게 눌러 높이 뛰기', pass: h => h.x > 484 && h.ground },
  { x: 590, gate: 640, keys: ['atk'], text: () => '막힌 문 부수기', foes: [['post', 630]], pass: () => !Game.foes.length },
  { x: 790, gate: 930, keys: ['dash'], text: k => (k.guard ? '노랗게 빛나는 공격이 닿기 직전에 막기' : '노랗게 빛나는 공격이 닿기 직전에 피하기'), foes: [['zealot', 850]], tough: 1, pass: () => Tut.dodged },
  { x: 1040, gate: 1190, keys: ['skill'], text: '푸른 유산을 써서 기술 쓰기', foes: [['zealot', 1100], ['zealot', 1140]], full: 1, pass: () => Tut.cast && !Game.foes.length },
  { x: 1290, gate: 1430, keys: ['atk'], text: '노란 막대를 채워 무너뜨리고, 다가가 처형하기', foes: [['zealot', 1350]], soft: 1, pass: () => Game.stats.exec > 0 },
  { x: 1500, keys: ['r'], text: '문으로 들어가기', pass: () => false },
];
const Tut = {
  on: false, i: 0,
  start() { Game.bell = 0; Game.hero = new Hero(Game.pick); Game.stats = Game.newStats(); Game.taught = { brk: 1 }; Game.enter(-1); this.on = true; this.i = -1; Game.room.gates = TUT.filter(s => s.gate).map(s => ({ x: s.gate, up: 0, open: 0, wood: s.foes[0][0] === 'post' })); this.step(); $('hint').textContent = ''; },
  stop() { this.on = false; $('sign').hidden = true; document.querySelectorAll('#keys .cue').forEach(e => e.classList.remove('cue')); },
  step() { this.i++; const s = TUT[this.i], K = Game.hero.kind; this.born = 0; this.dodged = this.cast = false; Game.stats.exec = 0; this.wait = 0; const touch = document.body.classList.contains('touch'), box = $('sign'); box.innerHTML = ''; const name = { atk: K.atkN, dash: K.dashN, skill: '유산', jump: '점프' }; for (const k of s.keys) if (!(touch && 'lrd'.includes(k))) { const e = document.createElement('kbd'); e.textContent = touch ? name[k] : Keys.label(k); box.append(e); } const p = document.createElement('span'); p.textContent = typeof s.text === 'function' ? s.text(K) : s.text; box.append(p); box.hidden = false; document.querySelectorAll('#keys [data-k]').forEach(e => e.classList.toggle('cue', s.keys.includes(e.dataset.k))); },
  tick(dt) {
    const s = TUT[this.i], h = Game.hero, gs = Game.room.gates; if (h.hp < 40) h.hp = h.maxhp; if (h.s === 'cast') this.cast = true;
    if (Game.stats.see || (['dash', 'guard'].includes(h.s) && Game.foes.some(f => f.s === 'hit' && Math.abs(f.x - h.x) < 70))) { this.dodged = true; Game.stats.see = 0; }
    if (s.foes && !Game.foes.length && h.x > s.x - 150) { if (!this.born) this.spawn(s); else if (!s.pass(h) && (this.wait += dt) > 0.7) this.spawn(s); }
    if (s.full && !this.cast) h.leg = Math.max(h.leg, 1); if (this.dodged && s.tough) for (const f of Game.foes) f.hp = Math.min(f.hp, 18);
    if (s.pass(h) && (!s.foes || this.born)) { if (s.gate) { const g = gs.find(v => v.x === s.gate); g.open = 1; Sound.play('door', 0.7); } Sound.play('gain', 0.6); Fx.embers(h.x, h.y - 24, 14, 'soul', 16); this.step(); }
    for (const g of gs) { if (g.open) g.up = Math.min(1, g.up + dt * 1.6); else if (h.x > g.x - 13) { h.x = g.x - 13; h.vx = Math.min(0, h.vx); } }
    if (h.x > Game.room.w - 66) { this.stop(); Store.set('_tut', 1); Game.arrive(); }
  },
  spawn(s) { this.born = 1; this.wait = 0; for (const [id, x] of s.foes) { const f = new Foe(id, x); f.dir = -1; if (id === 'post') f.s = 'walk'; else f.wind *= 1.35; if (s.tough) f.hp = f.maxhp = 400; if (s.soft) { f.brk = f.brkMax * 0.7; f.brkT = 99; f.hp = f.maxhp = 90; } if (s.full) f.hp = f.maxhp = 30; Game.foes.push(f); } },
  draw(c, cx, cy) {
    for (const g of Game.room.gates) { if (g.wood) continue; const x = Math.round(g.x - cx), y = GROUND - cy - Math.round(g.up * 74); if (x < -20 || x > Game.W + 20) continue; for (const [col, d] of [['#08070d', 1], ['#454577', 0]]) { c.fillStyle = col; for (let i = -8; i <= 8; i += 4) c.fillRect(x + i - d, y - 78 - d, 2 + d * 2, 78 + d * 2); for (let j = 10; j < 78; j += 16) c.fillRect(x - 9 - d, y - j - d, 20 + d * 2, 2 + d * 2); } c.fillStyle = '#17162b'; c.fillRect(x - 13, GROUND - cy - 90, 28, 14); c.fillStyle = '#6a6ca3'; c.fillRect(x - 13, GROUND - cy - 90, 28, 1); for (const k of [-13, 11]) { c.fillStyle = '#22213f'; c.fillRect(x + k, GROUND - cy - 88, 4, 88); c.fillStyle = '#454577'; c.fillRect(x + k + 3, GROUND - cy - 88, 1, 88); } }
    const s = TUT[this.i], e = $('sign'), k = Game.k, half = e.offsetWidth / 2 + 8, want = (s.x - Game.vx) * k; e.style.left = clamp(want, half, Math.max(half, Game.W * k - half)) + 'px'; e.style.top = (GROUND - Game.vy - 124) * k + 'px';
  },
};
