/* 마검사와 파수꾼: 조작, 연속 베기, 대시와 간파, 유산 기술, 처형 */
'use strict';
const HERO = { hp: 100, run: 138, jump: 384, grav: 1000, fall: 1.25, cut: 2.4, dash: 330, dashT: 0.2, dashCd: 0.42, see: 0.16, legacy: 3, start: 1, hitsPer: 5, flasks: 2, heal: 40, skill: 32, exec: 60 };
const COMBO = [
  { n: 'atk0', hit: 0.07, len: 0.27, dmg: 9, brk: 9, reach: 44, push: 70, step: 110, arc: 'a0' },
  { n: 'atk1', hit: 0.065, len: 0.27, dmg: 9, brk: 9, reach: 44, push: 70, step: 110, arc: 'a1' },
  { n: 'atk2', hit: 0.14, len: 0.46, dmg: 19, brk: 22, reach: 62, push: 230, step: 260, arc: 'a2' },
];
/* 직업: 값 · 연속 공격 · 그림 · 부르는 말. 파수꾼은 대시 대신 방패를 든다 */
const CLASSES = {
  spellblade: { ...HERO, n: '마검사', line: '빠르게 베고, 대시로 피합니다', combo: COMBO, air: { n: 'air', hit: 0.065, len: 0.27, dmg: 9, brk: 8, reach: 40, push: 50, step: 0, arc: 'air' }, poses: POSES, draw: drawHero, dashN: '대시', atkN: '베기', seeN: '간파', help: '베면 유산이 차고, 유산으로 기술을 씁니다. 공격이 닿기 직전에 대시하면 간파합니다.' },
  warden: {
    ...HERO, n: '파수꾼', line: '방패로 막고, 철퇴로 부숩니다', hp: 120, run: 116, hitsPer: 5, see: 0.18, guard: 1, chip: 0.25, slow: 0.45, quake: 34, poses: WPOSES, draw: drawWarden, dashN: '방패', atkN: '공격', seeN: '받아치기', help: '방패를 들면 앞에서 오는 공격을 막고, 닿기 직전에 들면 받아칩니다. 때리면 유산이 차고, 유산으로 땅을 내리쳐 양옆을 밀어냅니다.',
    combo: [
      { n: 'atk0', hit: 0.115, len: 0.38, dmg: 13, brk: 14, reach: 44, push: 90, step: 90, arc: 'a0' },
      { n: 'atk1', hit: 0.09, len: 0.34, dmg: 10, brk: 20, reach: 40, push: 200, step: 210, arc: '' },
      { n: 'atk2', hit: 0.225, len: 0.6, dmg: 30, brk: 32, reach: 60, push: 240, step: 120, arc: 'air' },
    ], air: { n: 'air', hit: 0.1, len: 0.36, dmg: 14, brk: 12, reach: 42, push: 80, step: 0, arc: 'air' },
  },
};
/* w: 파수꾼에게 다르게 작동하는 유산의 이름과 설명 */
const BOONS = [
  { id: 'crescent', b: '혈인', n: '혈흔', d: '세 번째 베기가 붉은 칼날을 멀리 날립니다.', w: { d: '세 번째 공격이 붉은 충격파를 멀리 보냅니다.' } },
  { id: 'thirst', b: '혈인', n: '핏빛 갈증', d: '적을 셋 쓰러뜨릴 때마다 생명력을 4 되찾습니다.' },
  { id: 'butcher', b: '혈인', n: '붉은 처형', d: '처형이 터지며 주변의 적도 함께 벱니다.', w: { d: '처형이 터지며 주변의 적도 함께 때립니다.' } },
  { id: 'wrath', b: '혈인', n: '궁지', d: '생명력이 절반 아래로 떨어지면 공격이 1.7배 세집니다.' },
  { id: 'ignite', b: '염검', n: '염화', d: '베인 적이 3초 동안 불탑니다.', w: { d: '맞은 적이 3초 동안 불탑니다.' } },
  { id: 'trail', b: '염검', n: '불티 걸음', d: '대시로 지나간 자리에 불길이 남습니다.', w: { n: '불의 성벽', d: '받아치면 양옆 바닥에 불길이 번집니다.' } },
  { id: 'pillar', b: '염검', n: '업화', d: '유산 기술이 앞쪽 땅에서 불기둥 셋을 솟구칩니다.' },
  { id: 'bloom', b: '염검', n: '잔불', d: '적이 쓰러지며 터져 가까운 적을 불태웁니다.' },
  { id: 'ward', b: '마갑', n: '마갑', d: '방에 들어설 때마다 첫 피해를 40% 덜 받는 갑옷을 두릅니다.' },
  { id: 'shard', b: '마갑', n: '마력 파편', d: '간파하면 적을 쫓는 파편 다섯 개가 튀어나갑니다.', w: { d: '받아치면 적을 쫓는 파편 다섯 개가 튀어나갑니다.' } },
  { id: 'surge', b: '마갑', n: '교차', d: '유산 기술을 쓴 뒤 4초 동안 베기가 1.7배 세집니다.', w: { d: '유산 기술을 쓴 뒤 4초 동안 공격이 1.7배 세집니다.' } },
  { id: 'crust', b: '마갑', n: '굳은 피', d: '8초 동안 맞지 않으면 다음 피해를 20% 덜 받습니다.' },
  { id: 'twice', b: '걸음', n: '그림자 걸음', d: '대시를 연달아 두 번 할 수 있고, 간파하기 쉬워집니다.', w: { n: '행군', d: '방패를 든 채로 빠르게 걷고, 받아치기 쉬워집니다.' } },
  { id: 'heavy', b: '걸음', n: '무거운 칼', d: '적을 20% 더 빨리 무너뜨립니다.', w: { n: '무거운 철퇴' } },
  { id: 'vessel', b: '걸음', n: '유산의 그릇', d: '유산을 한 칸 더 담고, 25% 빨리 찹니다.' },
  { id: 'slam', b: '걸음', n: '무거운 착지', d: '뛰었다 내려서면 땅이 울려 가까운 적이 흔들립니다.' },
];
const boonOf = (b, h) => (h.kind.guard && b.w ? { ...b, ...b.w } : b);
class Tail { // 목도리 · 옷자락 · 머리카락: 앞 마디를 따라오는 사슬
  constructor(n, len, g, drag) { this.n = n; this.len = len; this.g = g; this.drag = drag; this.p = null; }
  step(ax, ay, dir, dt, wind) {
    if (!this.p || Math.hypot(this.p[0].x - ax, this.p[0].y - ay) > 90) this.p = Array.from({ length: this.n }, (_, i) => ({ x: ax - dir * i * this.len, y: ay + i, px: ax - dir * i * this.len, py: ay + i }));
    const P = this.p; P[0].x = ax; P[0].y = ay;
    for (let i = 1; i < P.length; i++) { const q = P[i], vx = (q.x - q.px) * this.drag, vy = (q.y - q.py) * this.drag; q.px = q.x; q.py = q.y; q.x += vx + (-dir * wind + Math.sin(Game.time * 6 + i * 0.9) * 16) * dt * dt * 9; q.y += vy + (this.g + Math.sin(Game.time * 7.5 + i * 1.3) * 40) * dt * dt; }
    for (let k = 0; k < 3; k++) for (let i = 1; i < P.length; i++) { const a = P[i - 1], q = P[i]; const dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy) || 1; q.x = a.x + dx / d * this.len; q.y = a.y + dy / d * this.len; if (q.y > GROUND - 1) q.y = GROUND - 1; }
  }
  local(x, y, dir) { return this.p.map(q => [(q.x - x) * dir, q.y - y]); }
}
class Hero {
  constructor(id = 'spellblade') {
    const K = this.kind = CLASSES[id]; this.id = id; this.par = 0;
    this.x = 60; this.y = GROUND; this.vx = this.vy = 0; this.dir = 1; this.w = 7; this.h = 34; this.boons = new Set(); this.maxhp = this.hp = K.hp; this.maxLeg = HERO.legacy; this.leg = HERO.start; this.hits = 0; this.flasks = Game.flaskMax(); this.calm = 0; this.ward = 0;
    this.s = 'idle'; this.t = 0; this.combo = 0; this.comboT = 0; this.dashCd = 0; this.dashes = 1; this.inv = 0; this.hurtFx = 0; this.surge = 0; this.ground = true; this.coyote = 0; this.done = {}; this.walk = 0; this.airAtk = 0;
    this.gear = { weapon: null, armor: null, charm: null }; this.bag = []; this.saved = 0;
    this.R = new Raster(112, 88); this.tails = { scarf: new Tail(8, 3.6, 130, 0.93), scarf2: new Tail(7, 3.4, 170, 0.92), coat: K.guard ? new Tail(5, 3.7, 480, 0.88) : new Tail(4, 3.8, 420, 0.86), hair: new Tail(4, 2.4, 300, 0.86) }; this.o = { anchor: { neck: [0, -25], waist: [0, -15], hair: [-3, -30] } };
  }
  has(b) { return this.boons.has(b); }
  set(s) { this.s = s; this.t = 0; this.done = {}; }
  busy() { return ['atk', 'cast', 'hurt', 'dash', 'heal', 'dead', 'exec', 'guard'].includes(this.s); }
  gain(n = 1) { if (this.leg < this.maxLeg) { this.leg = Math.min(this.maxLeg, this.leg + n); Sound.play('gain', 0.5); Fx.embers(this.x, this.y - 22, 8, 'soul', 14); } }
  strike(box, dmg, brk, push, o = {}) { let any = 0; for (const f of Game.foes) if (!f.dead && !(o.once && o.once.has(f)) && f.touch(box)) { if (o.once) o.once.add(f); if (f.hurt(dmg * (this.surge > 0 && o.blade ? 1.7 : 1) * (this.has('wrath') && this.hp < this.maxhp * 0.5 ? 1.7 : 1), brk * (this.has('heavy') ? 1.2 : 1), this.dir * push, o)) { any++; if (o.blade && this.has('ignite')) f.burn = 3; } } return any; }
  update(dt) {
    const I = Input.held; this.t += dt * (this.s === 'atk' ? Tune.cut * (1 + this.mod('cut')) : 1); this.dashCd -= dt; this.inv -= dt; this.hurtFx -= dt; this.comboT -= dt; this.surge -= dt; this.par -= dt; this.calm += dt; this.slamCd = (this.slamCd || 0) - dt; if (this.calm > 8 && this.calm - dt <= 8 && this.has('crust')) { Fx.ring(this.x, this.y - 18, 26, 'blood', 0.35); Sound.play('buff', 0.35); } this.coyote = this.ground ? 0.09 : this.coyote - dt; if (this.comboT <= 0 && this.s !== 'atk') this.combo = 0;
    if (this.ground || this.dashCd <= -0.3) { if (this.dashCd <= 0) this.dashes = this.has('twice') ? 2 : 1; }
    const want = (I.r ? 1 : 0) - (I.l ? 1 : 0), alive = this.s !== 'dead';
    if (alive && this.s !== 'hurt' && this.s !== 'exec') { // 대시는 거의 모든 동작을 끊는다
      if (this.kind.guard) { if (this.s !== 'guard' && Input.take('dash')) this.raise(want); } else if (this.dashes > 0 && (this.s !== 'dash' || this.t > 0.1) && Input.take('dash')) { if (want) this.dir = want; this.set('dash'); this.dashes--; this.dashCd = HERO.dashCd; this.vy = 0; Fx.puff(this.x, this.y, 7, -this.dir); Sound.play('dash', 0.6); this.inv = Math.max(this.inv, HERO.dashT + 0.04); }
    }
    if (!this.busy()) {
      if (want) this.dir = want; const tgt = want * this.kind.run * Tune.run * (1 + this.mod('run')); this.vx += clamp(tgt - this.vx, -1500 * dt, 1500 * dt);
      if (this.coyote > 0 && Input.buf.jump > 0) { Input.take('jump'); if (I.d && this.y < GROUND - 2) { this.y += 3; this.drop = 0.18; this.ground = false; } else { this.vy = -HERO.jump * Math.sqrt(Tune.jump); Fx.puff(this.x, this.y, 5); Sound.play('jump', 0.35); } this.ground = false; this.coyote = 0; }
      if (Input.take('atk')) this.attack(want); else if (Input.take('skill')) this.cast(want); else if (this.ground && Input.buf.heal > 0) { Input.take('heal'); if (this.flasks > 0 && this.hp < this.maxhp) { this.flasks--; this.set('heal'); Sound.play('buff', 0.6); } }
      if (!this.busy()) { if (this.kind.guard && Input.held.dash && this.ground) { this.set('guard'); return this.settle(dt); } const s = !this.ground ? (this.vy < 0 ? 'jump' : 'fall') : Math.abs(this.vx) > 12 ? 'run' : 'idle'; if (s !== this.s) this.set(s); if (s === 'run') { const p = this.walk; this.walk += dt; if (Math.floor(p * 4.8) !== Math.floor(this.walk * 4.8)) { Fx.puff(this.x - this.dir * 5, this.y, 1, -this.dir, 0.6); Sound.play('step', 0.28); } } }
    } else if (this.s === 'guard') { // 막는 동안에는 몸을 돌리지 않고 천천히 걷는다
      const tgt = want * this.kind.run * Tune.run * (1 + this.mod('run')) * (this.has('twice') ? 1 : this.kind.slow); this.vx += clamp(tgt - this.vx, -1300 * dt, 1300 * dt); if (want) this.walk += dt;
      if (Input.take('atk')) { this.combo = 1; this.attack(0); } else if (Input.take('skill')) this.cast(0); else if (Input.buf.jump > 0 || (Input.buf.heal > 0 && this.flasks > 0 && this.hp < this.maxhp) || (!Input.held.dash && this.t > 0.2)) { this.set('idle'); this.vx *= 0.6; }
    } else if (this.s === 'dash') {
      this.vx = this.dir * HERO.dash * (this.t < 0.14 ? 1 : 0.6); this.vy = 0; if (Math.floor(this.t * 40) !== Math.floor((this.t - dt) * 40)) Fx.ghost(this.R.cv, this.x, this.y, this.dir, this.seen ? '#ffffff' : '#3b9fd8');
      if (this.has('trail') && this.ground && Math.floor(this.t * 22) !== Math.floor((this.t - dt) * 22)) Game.zones.push({ k: 'fire', x: this.x, y: this.y, t: 0, dur: 1.6, r: 9, next: 0 });
      if (this.t > HERO.dashT) { this.seen = 0; this.set('idle'); this.vx = this.dir * 110; }
      if (Input.buf.atk > 0 && this.t > 0.07) { Input.take('atk'); this.combo = 2; this.attack(0); }
    } else if (this.s === 'atk') this.tickAttack(dt, want);
    else if (this.s === 'cast') { this.vx *= Math.exp(-9 * dt); if (this.t > 0.16 && !this.done.go) { this.done.go = 1; this.release(); } if (this.t > 0.42) this.set('idle'); }
    else if (this.s === 'heal') { this.vx *= Math.exp(-12 * dt); if (Math.random() < 0.5) Fx.embers(this.x, this.y - 6, 1, 'gold', 20); if (this.t > 0.55 && !this.done.go) { this.done.go = 1; this.hp = Math.min(this.maxhp, this.hp + HERO.heal * (1 + this.mod('heal'))); Sound.play('heal', 0.8); Fx.ring(this.x, this.y - 18, 30, 'gold'); Fx.burst(this.x, this.y - 18, 16, 'gold', 0.5); } if (this.t > 0.75) this.set('idle'); }
    else if (this.s === 'hurt') { this.vx *= Math.exp(-5 * dt); if (this.t > 0.3) this.set('idle'); }
    else if (this.s === 'exec') this.tickExec(dt);
    else if (this.s === 'dead') this.vx *= Math.exp(-6 * dt);
    this.settle(dt);
  }
  settle(dt) { this.move(dt); this.tail(dt); }
  raise(want) { if (want) this.dir = want; else this.aim(0, 200); this.set('guard'); if (this.dashCd <= 0) { this.par = this.kind.see + (this.has('twice') ? 0.08 : 0); this.dashCd = 0.5; } Sound.play('guard', 0.25, 1.5); } // 연타로는 받아칠 수 없다
  /* 받아치기: 친 적은 크게 흔들리고, 날아온 것은 되돌아간다 */
  parry(d, src) {
    const m = this.x - d * 12; this.par = 0; this.dashCd = 0; this.inv = 0.45; this.dir = -d; this.vx = 0; Fx.hitstop(0.1); Fx.slow = 0.3; Fx.quake(5); Fx.white(0.35, '#7df3ff'); Fx.ring(m, this.y - 20, 50, 'soul', 0.35); Fx.sparks(m, this.y - 22, -d, 26, 'gold', 1.2); Fx.light(m, this.y - 20, 110, '#c9f7ff', 0.25); Sound.play('parry', 1, 0.8); Sound.play('guard', 0.8); this.gain(); this.reward();
    if (src instanceof Foe) { src.addBrk(46 * (this.has('heavy') ? 1.2 : 1)); if (!src.big && src.s !== 'broken') { src.set('hurt'); src.vx = -d * 220; src.cd = 0.9; } } else if (src instanceof Shot) Object.assign(src, { mine: 1, home: 1, t: 0, life: 1.6, pal: 'soul', dmg: 18, brk: 16, once: new Set(), vx: -src.vx * 2, vy: -src.vy * 2 });
    if (this.has('trail')) for (let i = -3; i <= 3; i++) if (i) Game.zones.push({ k: 'fire', x: this.x + i * 17, y: this.y, t: 0, dur: 2.2, r: 10, next: 0 });
    return false;
  }
  reward() { Game.stats.see++; Game.say(this.kind.seeN); if (this.wears('bell')) { Fx.ring(this.x, this.y - 18, 95, 'gold', 0.45); Sound.play('parry', 0.5, 0.45); for (const f of Game.foes) if (!f.dead && Math.abs(f.x - this.x) < 95) f.addBrk(25); } if (this.has('shard')) for (let i = 0; i < 5; i++) Game.shots.push(new Shot({ x: this.x, y: this.y - 20, vx: Math.cos(i * 1.256 - 1.57) * 150, vy: Math.sin(i * 1.256 - 1.57) * 150, r: 4, life: 1.6, mine: 1, kind: 'shard', pal: 'soul', dmg: 13, brk: 9, home: 1 })); }
  move(dt) {
    this.drop = (this.drop || 0) - dt; const py = this.y; if (this.s !== 'dash' && this.s !== 'exec') { let g = HERO.grav; if (this.vy >= 0) g *= HERO.fall; else if (!Input.held.jump) g *= HERO.cut; if (this.s === 'atk' && !this.ground) g *= 0.35; this.vy = Math.min(420, this.vy + g * dt); }
    const px = this.x; this.x = clamp(this.x + this.vx * dt, 14, Game.room.w - 14); for (const b of Game.room.solids) if (this.y > b.y + 1 && this.x > b.x - 6 && this.x < b.x + b.w + 6) { this.x = px < b.x + b.w / 2 ? b.x - 6 : b.x + b.w + 6; this.vx = 0; } this.y += this.vy * dt; const was = this.ground; this.ground = false;
    if (this.y >= GROUND) { this.y = GROUND; this.ground = true; } else if (this.vy >= 0 && this.drop <= 0) for (const p of Game.room.plats) if (this.x > p.x - 4 && this.x < p.x + p.w + 4 && py <= p.y + 0.5 && this.y >= p.y) { this.y = p.y; this.ground = true; }
    if (this.vy >= 0) for (const b of Game.room.solids) if (this.x > b.x - 5 && this.x < b.x + b.w + 5 && py <= b.y + 1 && this.y >= b.y) { this.y = b.y; this.ground = true; }
    if (this.ground) { if (!was && this.vy > 160) { Fx.puff(this.x, this.y, 6); Sound.play('land', 0.5); if (this.vy > 300 && this.has('slam') && this.slamCd <= 0) { this.slamCd = 0.7; this.inv = Math.max(this.inv, 0.25); Fx.ring(this.x, this.y - 3, 78, 'gold', 0.3, 0.35); Fx.quake(5); Fx.puff(this.x, this.y, 12, 0, 1.4); Sound.play('big', 0.6, 0.9); for (const f of Game.foes) if (!f.dead && Math.abs(f.x - this.x) < 78 && Math.abs(f.y - this.y) < 40) f.hurt(30, 55, Math.sign(f.x - this.x) * 120, { big: 1 }); } } this.vy = 0; this.airAtk = 0; }
  }
  tail(dt) {
    const a = this.o.anchor, d = this.dir, w = (this.ground ? 60 : 30) + Math.abs(this.vx) * 0.6;
    this.tails.scarf.step(this.x + a.neck[0] * d, this.y + a.neck[1], d, dt, w * 1.3); this.tails.scarf2.step(this.x + a.neck[0] * d, this.y + a.neck[1] + 1, d, dt, w); this.tails.coat.step(this.x + a.waist[0] * d, this.y + a.waist[1], d, dt, w * 0.7); this.tails.hair.step(this.x + a.hair[0] * d, this.y + a.hair[1], d, dt, w * 0.5);
  }
  /* 가까운 적 쪽으로 살짝 몸을 돌린다 */
  aim(want, range) { if (want) { this.dir = want; return; } let best = null, bd = range; for (const f of Game.foes) if (!f.dead) { const d = Math.abs(f.x - this.x); if (d < bd && Math.abs(f.y - this.y) < 70) { bd = d; best = f; } } if (best && (best.x - this.x) * this.dir < -6) this.dir = -this.dir; }
  attack(want) {
    this.aim(want, 60);
    const ex = Game.foes.find(f => !f.dead && f.s === 'broken' && Math.abs(f.x - this.x) < 74 && Math.abs(f.y - this.y) < 46); if (ex && this.ground) { this.exec = ex; this.dir = ex.x >= this.x ? 1 : -1; this.set('exec'); this.inv = 1.2; this.vx = 0; Fx.slow = Math.max(Fx.slow, 0.3); Game.focus = 0.7; Sound.play('parry', 0.7, 0.8); return; }
    if (!this.ground) { if (this.airAtk >= 3) return; this.airAtk++; this.vy = Math.min(this.vy, -40); this.cur = this.kind.air; } else { this.cur = this.kind.combo[this.combo % 3]; this.combo++; }
    this.once = new Set(); this.set('atk');
  }
  tickAttack(dt, want) {
    const c = this.cur, big = c.n === 'atk2'; if (this.ground) this.vx *= Math.exp(-11 * dt);
    if (this.t >= c.hit && !this.done.go) {
      this.done.go = 1; if (c.step && !(want && want !== this.dir)) this.vx = this.dir * c.step; const pal = this.surge > 0 ? 'gold' : 'soul';
      if (c.arc) Fx.arc(c.arc, this.x + this.dir * (big ? 16 : 10), this.y - 20, this.dir, pal, { dur: big ? 0.26 : 0.19, vx: this.dir * c.step * 0.4 }); Fx.light(this.x + this.dir * 26, this.y - 20, big ? 90 : 64, '#7df3ff', 0.16); if (this.kind.guard) { Sound.play('miss', 0.8, big ? 0.65 : 0.9); if (!c.arc) Fx.puff(this.x, this.y, 6, -this.dir, 1.2); if (big) { Sound.play('big', 0.5, 0.9); Fx.ring(this.x + this.dir * 34, this.y - 3, 38, 'soul', 0.3, 0.35); Fx.quake(5); } } else Sound.play(big ? 'slash2' : 'slash', 0.7, big ? 0.85 : 1.05); if (big) { Fx.puff(this.x, this.y, 8, this.dir, 1.3); Fx.quake(2); }
      if (big && this.has('crescent')) Game.shots.push(new Shot({ x: this.x + this.dir * 20, y: this.y - 20, vx: this.dir * 330, r: 15, life: 0.75, mine: 1, kind: 'wave', pal: 'blood', dmg: 22, brk: 14, pierce: 1, dir: this.dir }));
    }
    if (this.done.go && this.t < c.hit + 0.09) {
      const b = { x: this.x + (this.dir > 0 ? -8 : -c.reach), y: this.y - (c.n === 'air' ? 46 : 42), w: c.reach + 8, h: c.n === 'air' ? 58 : 44 }, n = this.strike(b, c.dmg, c.brk, c.push, { once: this.once, blade: 1, big });
      if (n) { this.hits += n * (1 + this.mod('gain') + (this.has('vessel') ? 0.25 : 0)); while (this.hits >= this.kind.hitsPer) { this.hits -= this.kind.hitsPer; this.gain(); } Fx.hitstop(big ? 0.1 : 0.05); Fx.quake(big ? 6 : 2.5); if (!this.ground) this.vy = -70; }
      for (const s of Game.shots) if (!s.mine && !s.dead && s.cut && boxHit(b, s)) { s.dead = 1; Fx.sparks(s.x, s.y, this.dir, 10, 'fire'); Sound.play('guard', 0.4, 1.4); }
    }
    if (this.t > c.hit + 0.1 && Input.buf.atk > 0 && this.t > c.len * 0.72) { Input.take('atk'); this.attack(want); return; }
    if (this.t > c.len) { this.comboT = 0.35; if (big) this.combo = 0; this.set('idle'); }
  }
  tickExec() { // 처형: 한 번에 적을 꿰뚫고 지나간다
    const f = this.exec; if (this.t < 0.24) return;
    if (!this.done.go) {
      this.done.go = 1; const from = this.x, to = this.kind.guard ? from : clamp(f.x + this.dir * 44, 16, Game.room.w - 16); if (this.kind.guard) { Fx.ring(f.x, f.y - 3, 90, 'soul', 0.4, 0.35); Sound.play('big', 1, 0.7); } else for (let i = 0; i < 7; i++) Fx.ghost(this.R.cv, lerp(from, to, i / 7), this.y, this.dir, i % 2 ? '#7df3ff' : '#cf1f48', 0.2 + i * 0.05); this.x = to;
      Fx.arc('exec', f.x, f.y - f.h * 0.5, this.dir, 'soul', { dur: 0.36 }); Fx.arc('exec', f.x, f.y - f.h * 0.5, -this.dir, 'blood', { dur: 0.44 }); Fx.white(0.75); Fx.hitstop(0.16); Fx.quake(11); Fx.burst(f.x, f.y - f.h * 0.5, 44, 'soul', 1.3); Fx.ring(f.x, f.y - f.h * 0.5, 70, 'soul', 0.4); Fx.light(f.x, f.y - 20, 160, '#c9f7ff', 0.4); Fx.bleed(f.x, f.y - f.h * 0.5, this.dir, 26); Sound.play('hitbig', 1); Sound.play('kill', 0.8);
      f.hurt(HERO.exec, 0, this.dir * 120, { exec: 1, big: 1 }); this.gain(); Game.stats.exec++; if (this.wears('execHeal')) { this.hp = Math.min(this.maxhp, this.hp + 12); Fx.embers(this.x, this.y - 20, 10, 'blood', 14); }
      if (this.has('butcher')) { Fx.ring(f.x, f.y - 20, 100, 'blood', 0.45); for (const g of Game.foes) if (g !== f && !g.dead && Math.abs(g.x - f.x) < 100) g.hurt(45, 35, Math.sign(g.x - f.x) * 160, { big: 1 }); }
    }
    if (this.t > 0.5) { this.inv = 0.3; this.set('idle'); }
  }
  cast(want) { if (this.leg < 1) { Sound.play('empty', 0.5); Game.hud.nudge(); return; } this.aim(want, 200); this.leg--; this.set('cast'); Fx.embers(this.x - this.dir * 12, this.y - 26, 12, 'soul', 12); }
  release() {
    if (this.kind.guard) return this.bulwark();
    const d = this.dir; this.vx = d * 150; Fx.quake(5); Fx.white(0.18, '#7df3ff'); Sound.play('arcane', 0.8); Sound.play('big', 0.5); Fx.arc('a2', this.x + d * 18, this.y - 20, d, 'soul', { dur: 0.3 }); Fx.puff(this.x, this.y, 10, -d, 1.4); if (this.has('surge')) this.surge = 4;
    if (this.has('pillar')) for (let i = 0; i < 3; i++) Game.zones.push({ k: 'pillar', mine: 1, x: this.x + d * (46 + i * 42), y: GROUND, t: -0.08 * i, warn: 0.02, dur: 0.55, r: 15, dmg: 22, brk: 18 });
    Game.shots.push(new Shot({ x: this.x + d * 22, y: this.y - 22, vx: d * 380, r: 20, life: 0.9, mine: 1, kind: 'wave', pal: 'soul', dmg: HERO.skill, brk: 30, pierce: 1, big: 1, dir: d }));
  }
  /* 파수꾼의 유산 기술: 방패로 땅을 찍어 양옆을 밀어낸다 */
  bulwark() {
    this.vx = 0; Fx.quake(8); Fx.white(0.2, '#7df3ff'); Sound.play('big', 1, 0.75); Sound.play('arcane', 0.6, 0.8); Fx.ring(this.x, this.y - 4, 110, 'soul', 0.4, 0.4); Fx.puff(this.x, this.y, 14, 0, 1.6); Fx.light(this.x, this.y - 10, 130, '#7df3ff', 0.3); this.inv = Math.max(this.inv, 0.25); if (this.has('surge')) this.surge = 4;
    for (const d of [-1, 1]) { Game.zones.push({ k: 'wave', mine: 1, once: new Set(), x: this.x, y: this.y, d, t: 0, dur: 0.42, v: 300, r: 12, dmg: this.kind.quake, brk: 34 }); if (this.has('pillar')) for (let i = 0; i < 3; i++) if (d === this.dir) Game.zones.push({ k: 'pillar', mine: 1, x: this.x + d * (46 + i * 42), y: GROUND, t: -0.08 * i, warn: 0.02, dur: 0.55, r: 15, dmg: 22, brk: 18 }); }
  }
  /* 연기처럼 밀치지 않는 피해. 이것만으로는 쓰러지지 않는다 */
  sting(dmg, by) { if (this.inv > 0.5) return; dmg = Math.min(this.hp - 1, dmg * (1 - this.mod('def'))); if (dmg <= 0) return; this.killer = by; this.hp -= dmg; Game.stats.taken += dmg; this.hurtFx = 0.08; Sound.play('hit', 0.3, 0.7); }
  /* 누구에게 맞았는지: 날아온 것과 땅의 것은 낸 적으로 되짚는다 */
  blame(src) { if (src instanceof Foe) return src.n; if (src && src.by) return src.by; const boss = Game.foes.find(f => f.big); return boss ? boss.n : FOES.priest.n; }
  box() { return { x: this.x - 6, y: this.y - 31, w: 12, h: 30 }; }
  hurt(dmg, from, src) {
    if (this.s === 'dead' || Game.mode !== 'play') return false;
    if (this.s === 'dash' && this.t < (this.has('twice') ? 0.22 : HERO.see) && !this.seen) { this.seen = 1; Fx.slow = 0.55; Fx.white(0.35, '#7df3ff'); Fx.ring(this.x, this.y - 18, 54, 'soul', 0.4); Fx.burst(this.x, this.y - 18, 18, 'soul', 0.8); Sound.play('parry', 0.9); this.inv = 0.5; this.gain(); this.reward(); return false; }
    if (this.inv > 0) return false; dmg *= 1 - this.mod('def');
    const d = Math.sign(this.x - from) || 1;
    if (this.s === 'guard') {
      if (this.par > 0) return this.parry(d, src);
      if (d === -this.dir || Math.abs(this.x - from) < 8 || (src && src.k === 'pillar')) { const chip = Math.min(this.hp - 1, dmg * this.kind.chip); this.hp -= chip; Game.stats.taken += chip; this.vx = d * 150; this.inv = 0.3; Fx.sparks(this.x + this.dir * 14, this.y - 22, this.dir, 14, 'gold', 0.8); Fx.hitstop(0.05); Fx.quake(3); Sound.play('guard', 0.9); return true; }
    }
    if (this.ward > 0) { this.ward--; Fx.ring(this.x, this.y - 18, 34, 'soul'); Fx.burst(this.x, this.y - 18, 20, 'soul', 0.7); Fx.hitstop(0.06); Sound.play('guard', 0.9); dmg *= 0.6; } else if (this.has('crust') && this.calm > 8) { dmg *= 0.8; Fx.burst(this.x, this.y - 18, 22, 'blood', 0.8); Sound.play('guard', 0.7); } this.calm = 0; this.killer = this.blame(src); this.hp -= dmg; Game.stats.taken += dmg; this.dir = -d; this.vx = d * 190; this.vy = -90; this.inv = 0.8; this.hurtFx = 0.14; Fx.hitstop(0.09); Fx.quake(7); Fx.bleed(this.x, this.y - 20, d, 12); Fx.white(0.28, '#ff3d58'); Sound.play('blunt', 0.9); this.set('hurt'); if (src instanceof Foe && this.wears('thorn')) src.hurt(20, 10, -d * 60);
    if (this.hp <= 0 && this.wears('bead') && !this.saved) { this.saved = 1; this.hp = 1; this.inv = 1.6; Fx.slow = 0.6; Fx.burst(this.x, this.y - 20, 40, 'gold', 1); Fx.ring(this.x, this.y - 18, 80, 'gold', 0.5); Sound.play('parry', 1, 0.6); Game.say('묵주가 끊어지며 버텼습니다', 1.8); }
    if (this.hp <= 0) { this.hp = 0; this.set('dead'); Fx.slow = 1.2; Fx.bleed(this.x, this.y - 20, d, 30); Game.lose(); }
    return true;
  }
  draw(c, cx, cy) {
    const q = Math.floor(this.t * 30) / 30, n = this.s === 'atk' ? this.cur.n : this.s === 'exec' ? 'atk2' : this.s, t = this.s === 'run' ? Math.floor(this.walk * 24) / 24 : this.s === 'exec' ? Math.max(0, q - 0.12) : q; const p = this.kind.poses[n](n === 'guard' ? this.walk : t, Math.abs(this.vx) > 12);
    this.o.lit = this.par > 0; this.kind.draw(this.R, p, null, this.o); // 뼈대 자리를 먼저 구한 뒤 천을 붙인다
    const T = this.tails; if (T.scarf.p) { const a = this.o.anchor, fix = (l, k) => { const L = l.local(this.x, this.y, this.dir), ox = a[k][0] - L[0][0], oy = a[k][1] - L[0][1]; return L.map((v, i) => [v[0] + ox * (1 - i / L.length), v[1] + oy * (1 - i / L.length)]); };
      this.o.edge = this.surge > 0 ? M.gold : null; this.o.eye = this.leg > 0 ? CY : hex('#5b6a8a'); this.kind.draw(this.R, p, { scarf: fix(T.scarf, 'neck'), scarf2: fix(T.scarf2, 'neck'), coat: fix(T.coat, 'waist'), hair: fix(T.hair, 'hair') }, this.o); }
    if (this.hurtFx > 0) this.R.tint(WHITE, 1); const cv = this.R.put(); if (this.inv > 0 && this.s !== 'dash' && this.s !== 'guard' && this.s !== 'exec' && !this.seen && Math.floor(this.inv * 20) % 2) c.globalAlpha = 0.45; blit(c, cv, this.x - cx, this.y - cy, this.dir, 56, 70); c.globalAlpha = 1;
    if (this.calm > 8 && this.has('crust')) { c.fillStyle = '#ff5c76'; for (const [ox, oy] of [[-11, -30], [10, -26], [-12, -12], [11, -8]]) c.fillRect(Math.round(this.x - cx + ox), Math.round(this.y - cy + oy + Math.sin(Game.time * 4 + ox) * 2), 2, 3); }
    if (this.ward > 0) { c.fillStyle = '#7df3ff'; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + Game.time * 2; if ((i + (this.ward > 1 ? 0 : i >> 1)) % (this.ward > 1 ? 2 : 4) === 0) c.fillRect(Math.round(this.x - cx + Math.cos(a) * 19), Math.round(this.y - 17 - cy + Math.sin(a) * 23), 1, 1); } }
  }
}
const boxHit = (b, s) => s.x + s.r > b.x && s.x - s.r < b.x + b.w && s.y + s.r > b.y && s.y - s.r < b.y + b.h;
const boxBox = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
class Shot {
  constructor(o) { Object.assign(this, { vx: 0, vy: 0, t: 0, dead: 0, once: new Set() }, o); }
  update(dt) {
    this.t += dt; if (this.t > this.life) { this.dead = 1; return; } if (this.t < (this.wait || 0)) return;
    if (this.home) { let b = null, bd = 260; const list = this.mine ? Game.foes.filter(f => !f.dead) : [Game.hero]; for (const f of list) { const d = Math.hypot(f.x - this.x, f.y - f.h * 0.5 - this.y); if (d < bd) { bd = d; b = f; } } if (b) { const a = Math.atan2(b.y - b.h * 0.5 - this.y, b.x - this.x), v = this.mine ? 330 : Math.hypot(this.vx, this.vy), k = this.mine ? 9 * dt : this.home * dt; this.vx = lerp(this.vx, Math.cos(a) * v, clamp(k, 0, 1)); this.vy = lerp(this.vy, Math.sin(a) * v, clamp(k, 0, 1)); } }
    this.x += this.vx * dt; this.y += this.vy * dt; if (this.x < 0 || this.x > Game.room.w || (this.y > GROUND && !this.mine)) { this.dead = 1; Fx.sparks(this.x, Math.min(this.y, GROUND), -Math.sign(this.vx), 6, this.pal, 0.5); return; }
    if (this.kind !== 'wave' && Math.random() < 0.6) Fx.add(this.x, this.y, -this.vx * 0.1, -this.vy * 0.1 - 8, 0.35, this.pal, { lit: 1 }); else if (this.kind === 'wave') Fx.embers(this.x, this.y, 1, this.pal, 26, 0.3);
    if (this.mine) { for (const f of Game.foes) if (!f.dead && !this.once.has(f) && boxHit(f.box(), this)) { this.once.add(f); f.hurt(this.dmg, this.brk, Math.sign(this.vx) * (this.big ? 200 : 60), { big: this.big }); Fx.hitstop(this.big ? 0.08 : 0.02); if (this.big) Fx.quake(6); if (!this.pierce) { this.dead = 1; break; } } } else if (boxHit(Game.hero.box(), this) && Game.hero.hurt(this.dmg, this.x - this.vx, this)) this.dead = 1;
  }
  draw(c, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy), P = PAL[this.pal]; if (this.t < (this.wait || 0)) { c.fillStyle = P[2]; c.fillRect(x - 1, y - 1, 3, 3); return; }
    if (this.kind === 'wave') { const f = arcFrames('wave' + this.pal + (this.big ? 'b' : ''), { ...ARC.wave, r: this.big ? 34 : 22, pal: this.pal })[this.t > this.life - 0.15 ? 4 : this.t > this.life - 0.3 ? 2 : 1]; blit(c, f, x - this.dir * (this.big ? 16 : 10), y, this.dir, f.width / 2, f.height / 2); }
    else { const r = this.r; c.fillStyle = P[3]; c.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2); c.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2); c.fillStyle = P[2]; c.fillRect(x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2); c.fillStyle = P[0]; c.fillRect(x - r + 2, y - r + 2, Math.max(1, r * 2 - 4), Math.max(1, r * 2 - 4)); }
  }
}
