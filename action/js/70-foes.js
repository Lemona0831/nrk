/* 적: 다가오기 → 준비(노란 테두리) → 공격 → 빈틈. 붕괴 막대가 차면 무너진다. */
'use strict';
const FOE_DMG = 1.5; // 적 피해 배율: 피하지 않으면 끝까지 가기 어렵게 맞춘 값
const FOES = {
  zealot: { n: '광신도', hp: 58, spd: 64, range: 34, wind: 0.52, hit: 0.14, rest: 0.75, dmg: 13, brk: 58, w: 8, h: 32, reach: 40, lunge: 150, arc: 'foe' },
  hound: { n: '수도원 개', hp: 34, spd: 132, range: 92, wind: 0.42, hit: 0.34, rest: 0.8, dmg: 9, brk: 34, w: 12, h: 18, reach: 20, leap: 1 },
  shield: { n: '방패 수도사', hp: 78, spd: 46, range: 38, wind: 0.6, hit: 0.18, rest: 0.95, dmg: 16, brk: 66, w: 10, h: 36, reach: 34, lunge: 260, block: 1 },
  priest: { n: '화형 사제', hp: 46, spd: 50, range: 230, keep: 120, wind: 0.75, hit: 0.3, rest: 1.5, dmg: 12, brk: 44, w: 8, h: 40, float: 1 },
  gargoyle: { n: '가고일', hp: 44, spd: 105, range: 120, wind: 0.6, hit: 0.6, rest: 1.15, dmg: 13, brk: 42, w: 10, h: 26, reach: 18, fly: 74 },
  lancer: { n: '창 수도사', hp: 62, spd: 58, range: 88, wind: 0.62, hit: 0.18, rest: 0.95, dmg: 15, brk: 56, w: 8, h: 38, reach: 72, lunge: 120, low: 30, thrust: 1 },
  censer: { n: '향로 수도사', hp: 60, spd: 46, range: 190, keep: 90, wind: 0.75, hit: 0.3, rest: 1.4, dmg: 7, brk: 46, w: 9, h: 30, lob: 1 },
  hands: { n: '굶주린 손', hp: 48, spd: 96, range: 22, wind: 0.55, hit: 0.24, rest: 1.5, dmg: 15, brk: 40, w: 11, h: 38, under: 1 },
  fallen: { n: '먼저 내려간 자', hp: 780, spd: 112, range: 66, wind: 0.46, hit: 0.16, rest: 0.62, dmg: 15, brk: 230, w: 9, h: 38, big: 1, elite: 1 },
  post: { n: '막힌 문', hp: 34, spd: 0, range: 0, wind: 1, hit: 1, rest: 1, dmg: 0, brk: 1e9, w: 9, h: 46, inert: 1 },
  ringer: { n: '종지기', hp: 820, spd: 56, range: 72, wind: 0.74, hit: 0.2, rest: 0.8, dmg: 20, brk: 240, w: 20, h: 54, big: 1, elite: 1 },
  abbot: { n: '검은 수도원장', hp: 1700, spd: 80, range: 74, wind: 0.56, hit: 0.18, rest: 0.6, dmg: 18, brk: 340, w: 15, h: 74, big: 1, boss: 1, float: 1 },
};
class Foe {
  constructor(id, x, o = {}) {
    Object.assign(this, FOES[id]); this.id = id; this.dmg = Math.round(this.dmg * FOE_DMG * Tune.dmg); this.hp = Math.round(this.hp * Tune.hp * (1 + 0.05 * Math.max(0, Game.depth || 0))); this.wind *= Tune.wind; if (Game.bell > 0 && !this.inert) { this.hp = Math.round(this.hp * 1.15); if (Game.bell > 1) this.dmg = Math.round(this.dmg * 1.2); if (Game.bell > 4 && this.big) { this.rest *= 0.7; this.spd *= 1.2; } } this.maxhp = this.hp; this.brkMax = this.brk; this.brk = 0; this.x = x; this.y = GROUND - (this.fly || 0); this.vx = this.vy = 0; this.dir = x > Game.hero.x ? -1 : 1; this.s = 'spawn'; this.t = 0; this.w0 = Math.random() * 9; this.walk = this.w0; this.cd = 0.3 + Math.random() * 0.9; this.flash = 0; this.burn = 0; this.burnT = 0; this.m = 'slam'; this.dead = 0; this.done = {}; this.seq = 0; this.brkT = 0; this.stag = 0; this.stagT = 0;
    if (id === 'fallen') { this.kind = CLASSES[Game.hero.kind.guard ? 'spellblade' : 'warden']; this.o = { eye: hex('#ff4d5e'), edge: M.scarf[1], core: hex('#ffb0a0') }; this.n = `먼저 내려간 ${this.kind.n}`; this.tails = { scarf: new Tail(8, 3.6, 130, 0.93), scarf2: new Tail(7, 3.4, 170, 0.92), coat: new Tail(4, 3.8, 420, 0.86), hair: new Tail(4, 2.4, 300, 0.86) }; }
    const b = RIGBOX[id]; this.ox = b[2]; this.oy = b[3]; this.R = new Raster(b[0], b[1]); this.lastQ = -1; Fx.burst(x, GROUND - this.h * 0.5, 16, 'gold', 0.5); Fx.ring(x, GROUND - 2, 24, 'gold', 0.4, 0.3);
  }
  set(s) { this.s = s; this.t = 0; this.done = {}; }
  hid() { return this.under && ['spawn', 'walk', 'wind'].includes(this.s); } // 땅속에 있는 동안은 맞지 않는다
  box() { return { x: this.x - this.w, y: this.y - this.h, w: this.w * 2, h: this.h }; }
  touch(b) { return !this.hid() && this.s !== 'spawn' && this.s !== 'gone' && boxBox(this.box(), b); }
  hurt(dmg, brk, push, o = {}) {
    if (this.dead || this.hid() || this.s === 'spawn' || this.s === 'gone') return false; const H = Game.hero, from = Math.sign(push) || 1; dmg *= 1 + H.mod('atk'); brk *= 1 + H.mod('brk'); const mid = this.y - this.h * 0.55, hx = this.x - from * this.w * 0.5;
    if (this.block && this.s !== 'broken' && this.s !== 'rest' && this.s !== 'hurt' && !o.exec && from === -this.dir) { // 방패는 앞에서 막고 붕괴만 쌓인다
      this.addBrk(brk * 1.5); this.vx = from * 60; Fx.sparks(this.x + this.dir * 14, mid, this.dir, 12, 'gold', 0.8); Sound.play('guard', 0.7); if (this.s !== 'broken') return true; dmg *= 0.3;
    }
    if (this.s === 'broken') dmg *= 1.4; this.hp -= dmg; this.flash = 0.07; Game.stats.dealt += dmg; Fx.num(this.x, this.y - this.h - 6, dmg, o.exec || this.s === 'broken' ? 'gold' : 'soul');
    Fx.sparks(hx, mid, from, o.big ? 18 : 9, 'soul', o.big ? 1.2 : 0.9); if (this.inert) Fx.puff(this.x, mid, 5, from, 1.2); else Fx.bleed(this.x, mid, from, o.big ? 12 : 5); Sound.play(o.big ? 'hitbig' : 'hit', 0.8); Fx.light(this.x, mid, o.big ? 80 : 50, '#c9f7ff', 0.12);
    if (this.hp <= 0) { this.die(from); return true; }
    if (this.inert) return true; if (this.s !== 'broken') this.addBrk(brk);
    if (!this.big) { this.vx = push; if (this.s !== 'broken' && !(this.s === 'hit')) { if (o.big || (this.s !== 'wind' && this.stag < 2)) { if (this.s !== 'wind' || this.t < this.wind * 0.6) this.set('hurt'); this.stag++; this.stagT = 1.6; this.cd = Math.min(this.cd, 0.25); } } } else this.vx += push * 0.08;
    return true;
  }
  addBrk(n) { if (this.s === 'broken' || this.dead) return; this.brk += n; this.brkT = 2.5; if (this.brk >= this.brkMax) { this.brk = this.brkMax; this.set('broken'); this.vy = 0; Fx.slow = Math.max(Fx.slow, 0.22); Fx.quake(7); Fx.ring(this.x, this.y - this.h * 0.5, 46, 'gold', 0.4); Fx.burst(this.x, this.y - this.h * 0.6, 26, 'gold', 0.9); Fx.white(0.25, '#ffc23d'); Sound.play('brk', 1); if (!Game.taught.brk) { Game.taught.brk = 1; Game.say('붕괴. 가까이서 베면 처형합니다', 2.4); } } }
  die(from) {
    this.dead = 1; Game.stats.kills++; Sound.play(this.inert ? 'brk' : 'kill', 0.9); if (this.inert) Fx.puff(this.x, this.y - 20, 22, from, 1.8); else Fx.bleed(this.x, this.y - this.h * 0.5, from, this.big ? 60 : 24); Fx.embers(this.x, this.y - this.h * 0.4, this.big ? 60 : 20, 'gold', this.w * 3); Fx.burst(this.x, this.y - this.h * 0.5, this.big ? 60 : 18, 'gold', this.big ? 1.4 : 0.8); Fx.ring(this.x, this.y - this.h * 0.5, this.big ? 110 : 34, 'gold', 0.4); Fx.hitstop(this.big ? 0.22 : 0.07); Fx.quake(this.big ? 12 : 4);
    if (this.kind) Game.say('고맙다', 2.6); if (this.big) { Fx.slow = 1.3; Fx.white(0.9); for (const f of Game.foes) if (f !== this && !f.dead) f.die(1); Game.shots.length = 0; Game.zones.length = 0; } if (Game.hero.has('bloom') && !this.inert && !this.big) { Fx.ring(this.x, this.y - 14, 86, 'fire', 0.35); Fx.embers(this.x, this.y - 14, 26, 'fire', 40, 1.6); Sound.play('fire', 0.6); for (const f of Game.foes) if (f !== this && !f.dead && Math.abs(f.x - this.x) < 90) { f.burn = 3; f.hurt(24, 16, Math.sign(f.x - this.x) * 80); } } if (Game.hero.has('thirst') && !this.inert && Game.stats.kills % 3 === 0) { Game.hero.hp = Math.min(Game.hero.maxhp, Game.hero.hp + 4); Fx.embers(Game.hero.x, Game.hero.y - 20, 6, 'blood', 12); }
    for (let i = 0; i < 4; i++) Fx.ghost(this.draw0(OUT), this.x, this.y, this.dir, i % 2 ? '#ffb52e' : '#fff0b8', 0.2 + i * 0.12), (Fx.ghosts[Fx.ghosts.length - 1].o = [this.ox, this.oy]);
  }
  swing(reach, dmg, h = 44, back = 6) { const H = Game.hero, b = { x: this.x + (this.dir > 0 ? -back : -reach), y: this.y - h, w: reach + back, h }; if (!this.done.hit && boxBox(b, H.box())) { this.done.hit = 1; H.hurt(dmg, this.x, this); } }
  update(dt) {
    if (this.inert) { this.flash -= dt; this.walk += dt; return; }
    const H = Game.hero; this.t += dt; this.walk += dt; this.flash -= dt; this.cd -= dt; this.brkT -= dt; this.stagT -= dt; if (this.stagT < 0) this.stag = 0; if (this.brkT < 0 && this.s !== 'broken') this.brk = Math.max(0, this.brk - 14 * dt);
    if (this.burn > 0) { this.burn -= dt; this.burnT -= dt; if (Math.random() < 0.3) Fx.embers(this.x, this.y - Math.random() * this.h, 1, 'fire', this.w * 2); if (this.burnT <= 0) { this.burnT = 0.5; this.hp -= 5; Fx.num(this.x, this.y - this.h - 6, 5, 'fire'); if (this.hp <= 0) { this.die(1); return; } } }
    const dx = H.x - this.x, ad = Math.abs(dx), face = () => { this.dir = dx >= 0 ? 1 : -1; };
    if (this.s === 'spawn') { if (this.t > (this.big ? 1.1 : 0.45)) this.set('walk'); }
    else if (this.s === 'broken') { this.vx *= Math.exp(-7 * dt); if (this.t > (this.big ? 3.4 : 2.6)) { this.brk = 0; this.set('walk'); this.cd = 0.5; } }
    else if (this.s === 'hurt') { this.vx *= Math.exp(-8 * dt); if (this.t > 0.26) this.set('walk'); }
    else if (H.s === 'dead') { this.vx *= Math.exp(-6 * dt); if (this.s !== 'walk') this.set('walk'); }
    else if (this.boss) this.abbot(dt, H, dx, ad, face); else if (this.id === 'ringer') this.ringer(dt, H, dx, ad, face);
    else if (this.id === 'fallen') this.duel(dt, H, dx, ad, face); else if (this.under && ['walk', 'wind', 'hit'].includes(this.s)) this.burrow(dt, H, dx, ad);
    else if (this.fly && ['walk', 'wind', 'hit'].includes(this.s)) this.glide(dt, H, dx, ad, face);
    else if (this.s === 'walk') {
      face(); const near = Math.abs(H.y - this.y) < 60; let v = 0;
      if (this.keep) { v = ad < this.keep ? -this.dir : ad > this.range ? this.dir : 0; if (this.x < 40 || this.x > Game.room.w - 40) v = this.dir * 0.4; } else if (ad > this.range * 0.8) v = this.dir; else if (this.cd > 0.2) v = -this.dir * 0.5;
      for (const f of Game.foes) if (f !== this && !f.dead && Math.abs(f.x - this.x) < 20) v += Math.sign(this.x - f.x || 1) * 0.4;
      this.vx += (v * this.spd - this.vx) * Math.min(1, 8 * dt);
      const busy = Game.foes.filter(f => f !== this && !f.dead && (f.s === 'wind' || f.s === 'hit')).length; if (this.cd <= 0 && ad < this.range + 6 && (near || this.keep) && busy < 2 && Game.onScreen(this.x)) { this.set('wind'); Sound.play('shock', 0.25, 1.5); }
    } else if (this.s === 'wind') {
      this.vx *= Math.exp(-9 * dt); if (this.t < this.wind * 0.6) face();
      if (this.id === 'priest' && !this.done.mark) { this.done.mark = 1; this.seq++; if (this.seq % 2 === 0) Game.zones.push({ k: 'pillar', x: H.x, y: GROUND, t: 0, warn: this.wind, dur: this.wind + 0.45, r: 17, dmg: this.dmg + 3 }); }
      if (this.t > this.wind) { this.set('hit'); if (this.leap) { this.vx = this.dir * clamp(ad * 2.9, 150, 330); this.vy = -165; } else this.vx = this.dir * (this.lunge || 0); if (this.thrust) { Fx.sparks(this.x + this.dir * 52, this.y - 21, this.dir, 10, 'gold', 0.8); Fx.light(this.x + this.dir * 50, this.y - 20, 60, '#ffe08c', 0.15); } if (this.lob) this.toss(H); if (this.arc) Fx.arc(this.arc, this.x + this.dir * 14, this.y - 22, this.dir, 'fire', { dur: 0.2, vx: this.dir * 60 }); Sound.play('miss', 0.6, 0.85); if (this.id === 'priest' && this.seq % 2) { for (let i = -1; i <= 1; i++) { const a = Math.atan2(H.y - 18 - (this.y - 40), dx) + i * 0.26; Game.shots.push(new Shot({ x: this.x + this.dir * 12, y: this.y - 46, vx: Math.cos(a) * 135, vy: Math.sin(a) * 135, r: 5, life: 3, kind: 'orb', pal: 'fire', dmg: this.dmg, cut: 1 })); } Sound.play('fire', 0.6); } }
    } else if (this.s === 'hit') { if (!this.keep) this.swing(this.reach, this.dmg, this.low || (this.leap ? 26 : 40)); if (!this.leap) this.vx *= Math.exp(-6 * dt); if (this.t > this.hit && (!this.leap || this.y >= GROUND)) this.set('rest'); }
    else if (this.s === 'rest') { this.vx *= Math.exp(-9 * dt); if (this.t > this.rest) { this.set('walk'); this.cd = 0.5 + Math.random() * 0.9; } }
    if (!(this.fly && ['spawn', 'walk', 'wind', 'hit'].includes(this.s))) this.vy += 620 * dt; this.y = Math.min(GROUND, this.y + this.vy * dt); if (this.y >= GROUND) this.vy = 0; this.x = clamp(this.x + this.vx * dt, 18, Game.room.w - 18); if (this.kind) this.trail(dt);
  }
  /* 가고일: 옆 하늘을 맴돌다 내리꽂히고, 땅에 박힌 동안이 빈틈이다 */
  glide(dt, H, dx, ad, face) {
    const up = GROUND - this.fly + Math.sin(this.walk * 3) * 5;
    if (this.s === 'walk') {
      face(); const tx = clamp(H.x - this.dir * 78, 24, Game.room.w - 24); this.vx += (clamp((tx - this.x) * 3, -this.spd, this.spd) - this.vx) * Math.min(1, 5 * dt); this.vy = clamp((up - this.y) * 4, -150, 90);
      const busy = Game.foes.filter(f => f !== this && !f.dead && (f.s === 'wind' || f.s === 'hit')).length; if (this.cd <= 0 && ad < this.range && this.y < GROUND - this.fly + 16 && busy < 2 && Game.onScreen(this.x)) { this.set('wind'); Sound.play('shock', 0.25, 1.7); }
    } else if (this.s === 'wind') { this.vx *= Math.exp(-7 * dt); this.vy = -14; if (this.t < this.wind * 0.7) face(); if (this.t > this.wind) { this.set('hit'); const a = Math.atan2(GROUND - this.y, clamp(ad, 20, 120)); this.vx = Math.cos(a) * 330 * this.dir; this.vy = Math.sin(a) * 330; Sound.play('miss', 0.7, 1.2); } }
    else if (this.s === 'hit') { this.swing(this.reach, this.dmg, 28, 12); if (this.y >= GROUND || this.t > this.hit) { this.set('rest'); this.vx *= 0.25; this.vy = 0; Fx.puff(this.x, GROUND, 12, 0, 1.3); Fx.quake(3); Sound.play('land', 0.8, 0.7); } }
  }
  /* 향로 수도사: 서 있는 자리에 독한 연기를 피운다. 오래 머물지 못하게 한다 */
  toss(H) { const x = clamp(H.x + H.vx * 0.25, 24, Game.room.w - 24); Sound.play('fire', 0.5, 0.6); Fx.embers(this.x + this.dir * 14, this.y - 26, 8, 'mist', 10); Game.zones.push({ k: 'mist', x, y: GROUND, from: this.x + this.dir * 12, t: 0, warn: 0.55, dur: 4.2, r: 34, dmg: this.dmg, by: this.n, next: 0 }); }
  /* 굶주린 손: 땅속으로 따라와 발밑에서 솟는다. 솟은 뒤가 빈틈이다 */
  burrow(dt, H, dx, ad) {
    if (this.s === 'walk') { this.dir = Math.sign(dx) || 1; this.vx += ((ad > 8 ? this.dir : 0) * this.spd - this.vx) * Math.min(1, 6 * dt); if (Math.random() < 0.3) Fx.puff(this.x, GROUND, 1, 0, 0.7); const busy = Game.foes.filter(f => f !== this && !f.dead && (f.s === 'wind' || f.s === 'hit')).length; if (this.cd <= 0 && ad < this.range && busy < 2) { this.set('wind'); Sound.play('step', 0.8, 0.6); } }
    else if (this.s === 'wind') { this.vx = 0; if (Math.random() < 0.6) Fx.puff(this.x, GROUND, 1, 0, 1.2); if (this.t > this.wind) { this.set('hit'); Fx.puff(this.x, GROUND, 16, 0, 1.6); Fx.quake(4); Sound.play('brk', 0.6, 0.8); } }
    else if (this.s === 'hit') { if (this.t < 0.16) this.swing(16, this.dmg, 44, 16); if (this.t > this.hit) this.set('rest'); }
  }
  /* 먼저 내려간 자: 고르지 않은 직업의 몸으로 싸운다. 마검사는 파고들고, 파수꾼은 땅을 울린다 */
  duel(dt, H, dx, ad, face) {
    const g = this.kind.guard, half = this.hp < this.maxhp * 0.5, W = Game.room.w;
    if (half && !this.done2) { this.done2 = 1; Game.say(g ? '비켜라' : '돌아가라', 1.6); Fx.ring(this.x, this.y - 20, 90, 'blood', 0.5); Fx.burst(this.x, this.y - 20, 30, 'blood', 1); }
    if (this.s === 'walk') {
      face(); this.vx += ((ad > 48 ? this.dir : ad < 26 ? -this.dir : 0) * this.spd * (g ? 0.75 : 1) - this.vx) * Math.min(1, 8 * dt);
      if (this.cd <= 0 && Game.onScreen(this.x)) { const far = ad > 90, list = far ? ['rush', 'wave'] : ['combo', 'combo', 'rush', 'wave']; let m = list[Math.floor(Math.random() * list.length)]; if (m === this.m && Math.random() < 0.6) m = m === 'combo' ? 'wave' : far ? (m === 'rush' ? 'wave' : 'rush') : 'combo'; this.m = m; this.n0 = 0; this.set('wind'); Sound.play('shock', 0.4, 1.1); }
    } else if (this.s === 'wind') {
      this.vx *= Math.exp(-9 * dt); if (this.t < this.wind * 0.6) face(); const w = this.wind * (this.m === 'combo' ? (this.n0 ? 0.9 : 1) : 1.3);
      if (this.t > w) {
        this.set('hit'); const big = this.n0 === 2 || this.m !== 'combo';
        if (this.m === 'wave') { if (g) { Fx.quake(8); Fx.ring(this.x, GROUND - 4, 70, 'blood', 0.35, 0.4); Sound.play('big', 0.9, 0.75); for (const d of [-1, 1]) Game.zones.push({ k: 'wave', x: this.x + d * 14, y: GROUND, d, t: 0, dur: 1.4, v: 200, r: 9, dmg: 17 }); } else { Sound.play('arcane', 0.8, 0.8); Game.shots.push(new Shot({ x: this.x + this.dir * 20, y: this.y - 18, vx: this.dir * 235, r: 13, life: 1.8, kind: 'wave', pal: 'blood', dmg: 17, dir: this.dir })); } }
        else { this.vx = this.dir * (this.m === 'rush' ? (g ? 330 : 430) : 130); Fx.arc(big ? 'a2' : 'a' + (this.n0 % 2), this.x + this.dir * 14, this.y - 20, this.dir, 'blood', { dur: 0.22, vx: this.dir * 60 }); Sound.play(big ? 'slash2' : 'slash', 0.8, 0.8); }
      }
    } else if (this.s === 'hit') {
      const rush = this.m === 'rush'; if (this.m !== 'wave') this.swing(rush ? 26 : 52, this.dmg, 42, rush ? 18 : 6); if (rush && Math.floor(this.t * 40) !== Math.floor((this.t - dt) * 40)) { Fx.ghost(this.R.cv, this.x, this.y, this.dir, '#cf1f48'); } if (!rush) this.vx *= Math.exp(-7 * dt);
      if (this.t > (rush ? 0.3 : this.hit)) { if (this.m === 'combo' && this.n0 < 2) { this.n0++; this.set('wind'); } else if (rush && half && !this.n0) { this.n0 = 1; face(); this.set('wind'); } else this.set('rest'); }
    } else if (this.s === 'rest') { this.vx *= Math.exp(-9 * dt); if (this.t > this.rest * (half ? 0.85 : 1.15)) { this.set('walk'); this.cd = half ? 0.2 : 0.5; } }
    if (this.x < 20 || this.x > W - 20) this.vx = 0;
  }
  drawFallen(out) {
    const P = this.kind.poses, s = this.s, t = Math.floor(this.t * 30) / 30, a = this.n0 === 2 || this.m === 'rush' ? 'atk2' : this.m === 'wave' ? 'cast' : 'atk' + (this.n0 % 2 || 0), K = a === 'cast' ? 0.16 : this.kind.combo[+a[3] || 0].hit, w = this.wind * (this.m === 'combo' ? (this.n0 ? 0.9 : 1) : 1.3);
    const p = s === 'broken' ? P.dead(1) : s === 'hurt' ? P.hurt(t) : s === 'wind' ? P[a](Math.min(1, this.t / w) * K * 0.92) : s === 'hit' ? P[a](K + 0.02 + this.t * 0.4) : s === 'rest' ? P[a](K + 0.1 + this.t * 0.5) : Math.abs(this.vx) > 14 ? P.run(this.walk) : P.idle(this.walk, false);
    this.o.out = out; this.kind.draw(this.R, p, null, this.o); const A = this.o.anchor, T = this.tails, fix = (l, k) => { const L = l.local(this.x, this.y, this.dir), ox = A[k][0] - L[0][0], oy = A[k][1] - L[0][1]; return L.map((v, i) => [v[0] + ox * (1 - i / L.length), v[1] + oy * (1 - i / L.length)]); };
    if (T.scarf.p) this.kind.draw(this.R, p, { scarf: fix(T.scarf, 'neck'), scarf2: fix(T.scarf2, 'neck'), coat: fix(T.coat, 'waist'), hair: fix(T.hair, 'hair') }, this.o);
    const B = this.R.buf, dk = hex('#2a0c1c'); for (let i = 0; i < B.length; i++) if (B[i] && B[i] !== out && B[i] !== this.o.eye) { const c = B[i], y = ((c & 255) * 3 + ((c >> 8) & 255) * 6 + ((c >> 16) & 255)) / 2550; B[i] = mixc(dk, y > 0.62 ? hex('#ffd9d0') : hex('#c4405a'), clamp(y * 1.25, 0, 1)); } return this.R.put();
  }
  trail(dt) { const a = this.o.anchor, d = this.dir, w = 60 + Math.abs(this.vx) * 0.6; if (a) for (const [k, n, g] of [['scarf', 'neck', 1.3], ['scarf2', 'neck', 1], ['coat', 'waist', 0.7], ['hair', 'hair', 0.5]]) this.tails[k].step(this.x + a[n][0] * d, this.y + a[n][1], d, dt, w * g); }
  ringer(dt, H, dx, ad, face) {
    if (this.s === 'walk') { face(); this.vx += ((ad > 52 ? this.dir : 0) * this.spd - this.vx) * Math.min(1, 6 * dt); if (Math.floor(this.walk * 1.6) !== Math.floor((this.walk - dt) * 1.6) && ad > 52) { Fx.puff(this.x, this.y, 4); Fx.quake(1.6); } if (this.cd <= 0 && Game.onScreen(this.x) && (ad < this.range || (ad < 260 && this.seq % 3 === 2))) { this.m = this.seq % 3 === 1 ? 'swing' : 'slam'; this.far = ad > this.range; this.seq++; this.set('wind'); Sound.play('shock', 0.5, 0.7); } }
    else if (this.s === 'wind') { this.vx *= Math.exp(-8 * dt); if (this.t < this.wind * 0.5) face(); if (this.t > this.wind) { this.set('hit'); this.vx = this.dir * (this.far ? 300 : 90); Fx.arc('bell', this.x + this.dir * 22, this.y - 34, this.dir, 'gold', { dur: 0.24 }); if (this.m === 'slam') { const sx = this.x + this.dir * (this.far ? 60 : 44); Fx.quake(10); Fx.puff(sx, GROUND, 18, 0, 1.6); Fx.ring(sx, GROUND - 4, 60, 'gold', 0.35, 0.4); Sound.play('big', 1, 0.7); Sound.play('brk', 0.6, 0.6); for (const d of [-1, 1]) Game.zones.push({ k: 'wave', x: sx, y: GROUND, d, t: 0, dur: 1.5, v: 190, r: 9, dmg: 18 }); } else Sound.play('miss', 0.9, 0.6); } }
    else if (this.s === 'hit') { this.swing(this.m === 'slam' ? 66 : 74, this.dmg, 56, 16); this.vx *= Math.exp(-5 * dt); if (this.t > this.hit) this.set('rest'); }
    else if (this.s === 'rest') { this.vx *= Math.exp(-8 * dt); const quick = this.hp < this.maxhp * 0.5; if (this.t > this.rest * (quick ? 0.6 : 1)) { this.set('walk'); this.cd = quick ? 0.25 : 0.6; } }
  }
  abbot(dt, H, dx, ad, face) {
    const W = Game.room.w, fast = this.rage ? 0.8 : 1;
    if (!this.rage && this.hp < this.maxhp * 0.5 && this.s !== 'hit') { this.rage = 1; this.set('roar'); this.vx = 0; this.brk = 0; Game.room.dark = 1; Fx.white(0.8, '#ff3d58'); Fx.slow = 0.7; Fx.quake(12); Fx.ring(this.x, this.y - 40, 160, 'blood', 0.7); Fx.burst(this.x, this.y - 50, 60, 'blood', 1.5); Sound.play('blood', 1, 0.7); Sound.play('brk', 0.9, 0.6); for (let i = 0; i < 40; i++) Fx.add(W / 2 + (Math.random() - 0.5) * 130, 160 + (Math.random() - 0.5) * 110, (Math.random() - 0.5) * 160, Math.random() * 60, 1.6, i % 2 ? 'soul' : 'blood', { g: 420, r: 2, lit: 1 }); }
    if (this.s === 'roar') { if (this.t > 1.2) { this.set('walk'); this.cd = 0.1; } }
    else if (this.s === 'walk') {
      face(); this.vx += ((ad > 60 ? this.dir : ad < 34 ? -this.dir : 0) * this.spd - this.vx) * Math.min(1, 5 * dt);
      if (this.cd <= 0 && Game.onScreen(this.x)) { const order = this.rage ? ['blink', 'sweep', 'halo', 'pillars', 'sweep', 'call'] : ['sweep', 'halo', 'sweep', 'pillars', 'blink']; let m = order[this.seq++ % order.length]; if ((this.seq - 1) % order.length === 0) { this.order = order.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.order[i], this.order[j]] = [this.order[j], this.order[i]]; } if (this.order[0] === this.m) this.order.push(this.order.shift()); } m = this.order[(this.seq - 1) % order.length] || m; if (m === 'sweep' && ad > 120) m = 'blink'; if (m === 'call' && Game.foes.filter(f => !f.dead).length > 1) m = 'halo'; this.m = m; this.hits = 0; if (m === 'blink') { this.set('gone'); Fx.burst(this.x, this.y - 40, 26, 'gold', 0.6); Sound.play('arcane', 0.6, 0.7); } else { this.set('wind'); Sound.play('shock', 0.45, 0.8); } }
    } else if (this.s === 'gone') { this.vx = 0; if (this.t > 0.42 * fast) { const side = H.x < 90 ? 1 : H.x > W - 90 ? -1 : -H.dir; this.x = clamp(H.x + side * 50, 30, W - 30); this.dir = H.x >= this.x ? 1 : -1; this.set('wind'); Fx.burst(this.x, this.y - 40, 26, 'gold', 0.6); Fx.ring(this.x, this.y - 36, 44, 'gold', 0.3); } }
    else if (this.s === 'wind') {
      this.vx *= Math.exp(-8 * dt); if (this.t < this.wind * 0.5) face(); const long = this.m === 'halo' || this.m === 'pillars' || this.m === 'call';
      if (this.m === 'pillars' && !this.done.mark) { this.done.mark = 1; const n = this.rage ? 7 : 5; for (let i = 0; i < n; i++) { const x = H.x + (i - (n - 1) / 2) * 62; if (x > 10 && x < W - 10) Game.zones.push({ k: 'pillar', x, y: GROUND, t: -Math.abs(i - (n - 1) / 2) * 0.13, warn: 0.85, dur: 1.3, r: 15, dmg: 19 }); } }
      if (this.t > this.wind * fast * (long ? 1.25 : 1)) {
        this.set('hit'); if (this.m === 'sweep' || this.m === 'blink') { this.vx = this.dir * 210; Fx.arc('foebig', this.x + this.dir * 20, this.y - 34, this.dir, this.rage ? 'blood' : 'fire', { dur: 0.26, vx: this.dir * 90 }); Fx.quake(4); Sound.play('slash2', 0.9, 0.65); }
        if (this.m === 'halo') { const n = this.rage ? 11 : 8; for (let i = 0; i < n; i++) { const a = i / n * 6.283; Game.shots.push(new Shot({ x: this.x + Math.cos(a) * 30, y: this.y - 64 + Math.sin(a) * 30, vx: Math.cos(a) * 118, vy: Math.sin(a) * 118, r: 5, life: 3.2, wait: 0.12 * i * 0.5, kind: 'orb', pal: this.rage ? 'blood' : 'fire', dmg: 15, home: i % 3 === 0 ? 1.5 : 0, cut: 1 })); } Sound.play('fire', 0.9, 0.8); }
        if (this.m === 'call') { for (const d of [-1, 1]) Game.foes.push(new Foe('zealot', clamp(this.x + d * 90, 30, W - 30))); Sound.play('blood', 0.8); }
      }
    } else if (this.s === 'hit') { const cut = this.m === 'sweep' || this.m === 'blink'; if (cut) this.swing(72, this.dmg, 60, 8); this.vx *= Math.exp(-5 * dt); if (this.t > (cut ? this.hit : 0.5)) { if (cut && this.rage && this.hits < 1) { this.hits++; face(); this.set('wind'); this.t = this.wind * 0.35; } else this.set('rest'); } }
    else if (this.s === 'rest') { this.vx *= Math.exp(-8 * dt); if (this.t > this.rest * fast) { this.set('walk'); this.cd = this.rage ? 0.12 : 0.35; } }
  }
  draw0(out) { if (this.kind) return this.drawFallen(out); const s = this.s === 'spawn' || this.s === 'roar' ? (this.s === 'roar' ? 'wind' : 'walk') : this.s, dur = { wind: this.wind, hit: this.hit, rest: this.rest }[s] || 1; this.R.clear(); DRAW[this.id](this.R, { s, t: this.t, k: s === 'hurt' ? 0 : clamp(this.t / dur, 0, 1), w: Math.floor(this.walk * 20) / 20, m: this.m, rage: this.rage }); this.R.finish(out, RIM, 0.35); return this.R.put(); }
  draw(c, cx, cy) {
    if (this.s === 'gone') return; const q = Math.floor(this.walk * 24); const warn = this.s === 'wind' && (this.t < 0.08 || Math.floor(this.t * 14) % 2 === 0 || this.t > this.wind * 0.7);
    if (q !== this.lastQ || this.flash > 0 || this.was !== this.s) { this.draw0(warn ? WARN : OUT); if (this.flash > 0) this.R.tint(WHITE, 1); else if (this.s === 'broken' && Math.floor(this.t * 9) % 2) this.R.tint(hex('#ffc23d'), 0.3); this.R.put(); this.lastQ = this.flash > 0 ? -1 : q; this.was = this.s; }
    if (this.s === 'spawn') c.globalAlpha = clamp(Math.floor(this.t * 12) / (this.big ? 12 : 5), 0, 1); blit(c, this.R.cv, this.x - cx, this.y - cy, this.dir, this.ox, this.oy); c.globalAlpha = 1;
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    if (!this.big && this.s !== 'spawn' && (this.hp < this.maxhp || this.brk > 0)) { const w = 24, yy = y - this.h - 13; c.fillStyle = '#08070d'; c.fillRect(x - 13, yy, w + 2, 5); c.fillStyle = '#cf1f48'; c.fillRect(x - 12, yy + 1, Math.ceil(w * Math.max(0, this.hp) / this.maxhp), 2); c.fillStyle = '#ffc23d'; c.fillRect(x - 12, yy + 3, Math.round(w * this.brk / this.brkMax), 1); }
    if (this.s === 'broken') for (let i = 0; i < 3; i++) { const a = Game.time * 5 + i * 2.09; c.fillStyle = i % 2 ? '#fff0b8' : '#ffc23d'; const sx = Math.round(x + Math.cos(a) * (this.w + 4)), sy = Math.round(y - this.h - 4 + (this.big ? 12 : 6) + Math.sin(a) * 3); c.fillRect(sx - 1, sy, 3, 1); c.fillRect(sx, sy - 1, 1, 3); }
    if (this.s === 'wind' && this.t < 0.16) { const r = Math.round((0.16 - this.t) * 60), yy = y - this.h - 4; c.fillStyle = '#ffffff'; c.fillRect(x - r, yy, r * 2 + 1, 1); c.fillRect(x, yy - r, 1, r * 2 + 1); }
  }
}
/* 땅에 남는 것: 불길, 불기둥, 충격파 */
function zoneTick(z, dt) {
  const H = Game.hero; z.t += dt; if (z.t < 0) return;
  if (z.k === 'fire') { if (Math.random() < 0.35) Fx.embers(z.x, z.y - 2, 1, 'fire', 12, 0.7); z.next -= dt; if (z.next <= 0) for (const f of Game.foes) if (!f.dead && Math.abs(f.x - z.x) < z.r + f.w && Math.abs(f.y - z.y) < 24) { z.next = 0.4; f.hurt(6, 3, 0); f.burn = Math.max(f.burn, 1); } }
  if (z.k === 'mist' && z.t > z.warn) { if (Math.random() < 0.5) Fx.add(z.x + (Math.random() - 0.5) * z.r * 2, z.y - Math.random() * 18, (Math.random() - 0.5) * 12, -10 - Math.random() * 12, 0.9, 'mist', { k: 'puff', r: 3 + Math.random() * 4 }); z.next -= dt; if (z.next <= 0 && Math.abs(H.x - z.x) < z.r && H.y > z.y - 30 && H.s !== 'dash' && H.s !== 'dead') { z.next = 0.5; H.sting(z.dmg, z.by); } }
  if ((z.k === 'ice' || z.k === 'thorn') && z.t > z.warn) { // 방의 함정: 적도 함께 다친다
    const ice = z.k === 'ice', up = ice ? 110 : 24; if (!z.go) { z.go = 1; Fx.quake(ice ? 2.5 : 1.5); Sound.play(ice ? 'brk' : 'miss', ice ? 0.5 : 0.4, ice ? 1.5 : 0.7); if (ice) { Fx.puff(z.x, GROUND, 8, 0, 1); Fx.burst(z.x, GROUND - 6, 14, 'soul', 0.6); } for (const f of Game.foes) if (!f.dead && !f.fly && Math.abs(f.x - z.x) < z.r + f.w * 0.6) f.hurt(20, 26, 0, { big: 1 }); }
    if (!z.hit && z.t < (ice ? z.warn + 0.12 : z.dur - 0.2) && Math.abs(H.x - z.x) < z.r + 3 && H.y > GROUND - up) z.hit = H.hurt(z.dmg, z.x, z);
  }
  if (z.k === 'pillar' && z.t > z.warn) { if (!z.go) { z.go = 1; Fx.quake(3); Fx.light(z.x, z.y - 40, 90, '#ff8a2e', 0.4); Fx.embers(z.x, z.y - 10, 16, 'fire', 24, 2); Sound.play('fire', 0.6); if (z.mine) for (const f of Game.foes) if (!f.dead && Math.abs(f.x - z.x) < z.r + f.w) f.hurt(z.dmg, z.brk, 0, { big: 1 }); } if (!z.mine && !z.hit && z.t < z.warn + 0.28 && Math.abs(H.x - z.x) < z.r + 3 && H.y > GROUND - 110) z.hit = H.hurt(z.dmg, z.x, z); }
  if (z.k === 'wave') { z.x += z.d * z.v * dt; if (Math.random() < 0.7) Fx.puff(z.x, z.y, 1, z.d); if (z.mine) for (const f of Game.foes) if (!f.dead && !z.once.has(f) && Math.abs(f.x - z.x) < z.r + f.w && Math.abs(f.y - z.y) < 30) { z.once.add(f); f.hurt(z.dmg, z.brk * (H.has('heavy') ? 1.2 : 1), z.d * 230, { big: 1 }); } if (!z.mine && !z.hit && Math.abs(H.x - z.x) < z.r + 4 && H.y > GROUND - 12) z.hit = H.hurt(z.dmg, z.x - z.d * 10, z); if (z.x < 0 || z.x > Game.room.w) z.t = 99; }
}
function zoneDraw(z, c, cx, cy) {
  const x = Math.round(z.x - cx), y = Math.round(z.y - cy), T = Game.time; if (z.t < 0) return;
  if (z.k === 'fire') for (let i = -7; i <= 7; i += 2) { const h = (4 + Math.sin(T * 14 + i + z.x) * 3) * clamp((z.dur - z.t) * 3, 0, 1); c.fillStyle = '#ff6a1f'; c.fillRect(x + i, Math.round(y - h), 2, Math.ceil(h)); c.fillStyle = '#ffe27a'; c.fillRect(x + i, Math.round(y - h * 0.45), 1, Math.ceil(h * 0.45)); }
  if (z.k === 'pillar') {
    if (z.t < z.warn) { const k = z.t / z.warn, w = Math.round(z.r * 2 * k); c.fillStyle = Math.floor(z.t * 12) % 2 ? '#ffb52e' : '#ff6a1f'; c.fillRect(x - z.r, y, z.r * 2, 1); c.fillRect(x - (w >> 1), y + 1, w, 2); for (let i = 0; i < 6; i++) if ((i + Math.floor(z.t * 10)) % 3 === 0) c.fillRect(x - z.r + i * 6, y - 4 - i % 3 * 3, 1, 3); }
    else { const u = (z.t - z.warn) / (z.dur - z.warn), w = z.r * (u < 0.15 ? 1.15 : 1 - u), H = 128 * Math.min(1, u * 8 + 0.3); for (let j = 0; j < H; j += 2) { const s = Math.round(Math.sin(j * 0.16 - T * 34) * 3), k = 1 - j / H * 0.55; for (const [m, col] of [[1, z.mine ? '#3b9fd8' : '#ff6a1f'], [0.68, z.mine ? '#7df3ff' : '#ffb52e'], [0.34, '#fffbe0']]) { c.fillStyle = col; const q = Math.round(w * k * m); if (q > 0) c.fillRect(x - q + s, y - j - 2, q * 2, 2); } } }
  }
  if (z.k === 'ice') {
    const s = z.t < z.warn ? 0 : 1, fall = s ? Math.min(1, (z.t - z.warn) / 0.05) : 0, shake = s ? 0 : Math.round(Math.sin(z.t * 60) * (z.t / z.warn) * 1.6); c.fillStyle = Math.floor(z.t * 12) % 2 ? '#e6fbff' : '#8cc9de'; if (!s) { c.fillRect(x - z.r, y, z.r * 2, 1); const w = Math.round(z.r * 2 * z.t / z.warn); c.fillRect(x - (w >> 1), y + 1, w, 2); }
    if (z.t < z.warn + 0.05) { const top = Math.round(lerp(y - 178, y - 34, fall)), g = Math.min(1, z.t / 0.35); for (let j = 0; j < 34 * g; j++) { const w = Math.max(1, Math.round((1 - j / 34) * 6)); c.fillStyle = '#08070d'; c.fillRect(x - w - 1 + shake, top + j, w * 2 + 2, 1); c.fillStyle = '#8cc9de'; c.fillRect(x - w + shake, top + j, w * 2, 1); c.fillStyle = '#ffffff'; c.fillRect(x + shake, top + j, Math.max(1, w >> 1), 1); } }
    else { const h = Math.round(12 * clamp((z.dur - z.t) * 4, 0, 1)); for (let i = -10; i <= 8; i += 4) { const k = Math.round(h * (1 - Math.abs(i) / 13)); c.fillStyle = '#8cc9de'; c.fillRect(x + i, y - k, 3, k); c.fillStyle = '#ffffff'; c.fillRect(x + i + 1, y - k, 1, k); } }
  }
  if (z.k === 'thorn') {
    const on = z.t > z.warn, h = on ? 26 * clamp(Math.min((z.t - z.warn) * 14, (z.dur - z.t) * 6), 0, 1) : 2 + (Math.floor(z.t * 14) % 2) * 2; if (!on) { c.fillStyle = Math.floor(z.t * 12) % 2 ? '#ffb3cf' : '#d0528c'; c.fillRect(x - z.r, y, z.r * 2, 2); }
    for (let i = -z.r + 3; i < z.r; i += 6) { const k = Math.round(h * (0.7 + 0.3 * Math.sin(i * 1.7 + z.x))); for (let j = 0; j < k; j++) { const w = Math.max(1, Math.round((1 - j / k) * 3)), o = Math.round(Math.sin(j * 0.2 + i) * 1.4); c.fillStyle = '#1a0716'; c.fillRect(x + i - w - 1 + o, y - j, w * 2 + 2, 1); c.fillStyle = j > k * 0.7 ? '#ffd9e8' : '#d0528c'; c.fillRect(x + i - w + o, y - j, w * 2, 1); } }
  }
  if (z.k === 'mist') {
    if (z.t < z.warn) { const u = z.t / z.warn, bx = Math.round(lerp(z.from, z.x, u) - cx), by = Math.round(y - 26 - Math.sin(u * 3.14) * 46 + u * 22); c.fillStyle = '#08070d'; c.fillRect(bx - 4, by - 4, 8, 8); c.fillStyle = '#c08a3a'; c.fillRect(bx - 3, by - 3, 6, 6); c.fillStyle = '#d9b8ff'; c.fillRect(bx - 1, by - 1, 3, 1); c.fillStyle = Math.floor(z.t * 12) % 2 ? '#b58cff' : '#7a5fc0'; c.fillRect(x - z.r, y, z.r * 2, 1); }
    else { const f = clamp((z.dur - z.t) * 2, 0, 1); for (let i = -z.r; i < z.r; i++) { const h = (8 + Math.sin(i * 0.21 + T * 2.1) * 5 + Math.sin(i * 0.09 - T * 1.3) * 5) * f * Math.min(1, (z.r - Math.abs(i)) / 9); for (let j = 0; j < h; j++) if (dith(x + i + 512, j) < 0.62 - j / 40) { c.fillStyle = j < h * 0.4 ? '#7a5fc0' : '#b58cff'; c.fillRect(x + i, y - j - 1, 1, 1); } } }
  }
  if (z.k === 'wave') { for (let i = 0; i < 9; i++) { const h = [3, 6, 10, 14, 16, 12, 8, 5, 2][i]; c.fillStyle = z.mine ? (i % 2 ? '#7df3ff' : '#ffffff') : i % 2 ? '#ffc23d' : '#fff0b8'; c.fillRect(x + (i - 4) * 2 * z.d, y - h + (Math.floor(T * 20) + i) % 2, 2, h); c.fillStyle = z.mine ? '#3b9fd8' : '#c08a3a'; c.fillRect(x + (i - 4) * 2 * z.d, y - 2, 2, 2); } }
}
