/* 이야기 장면: 게임의 그림 도구로 그린 배경 위에서 인물이 움직이고 글 한 줄이 나온다. 누르면 다음, Esc는 건너뛰기 */
'use strict';
const Sil = '#07070f';
const SCN = {
  cache: {},
  layer(k, w, h, f) { const id = k + w + 'x' + h; if (!this.cache[id]) { for (const o in this.cache) if (o.startsWith(k)) delete this.cache[o]; const R = new Raster(w, h); f(R, w, h); R.finish(null, null); this.cache[id] = R.put(); } return this.cache[id]; },
  room(id) { if (!this.rooms) this.rooms = {}; return this.rooms[id] || (this.rooms[id] = new Room(ROOMS.findIndex(r => r.id === id))); },
  /* 절벽 위의 수도원과 종탑 */
  abbey(c, W, H, t, S) {
    const y = Math.round(lerp(34, 0, Math.min(1, t / 5))), sky = S.sky || (S.sky = skyLayer(['#070b1a', '#1a2a56', '#4a6cab'], W + 60, 48)); c.drawImage(sky, -20 - Math.round(t * 1.5), -70 - y);
    const cv = this.layer('abbey', W, H + 60, (R, w, h) => {
      const base = h - 60 - Math.round(H * 0.2), tall = H > W ? 1.5 : 1, col = hex('#0b0d1c'), lit = hex('#1f2a4d'), win = hex('#ffb52e'), cx = Math.round(w * 0.56), k = Math.min(1, w / 330), rnd = mkRng(5);
      const tower = (x, bw, th, roof) => { x = Math.round(cx + x * k); bw = Math.round(bw * k); th *= k * tall; R.rect(x, base - th, bw, th + 80, col); R.rect(x + bw - 2, base - th, 2, th, lit); R.poly([x - 3, base - th, x + bw / 2, base - th - roof * k, x + bw + 3, base - th], (a) => (a > x + bw * 0.6 ? lit : col)); for (let q = 0; q < th / 26; q++) if (rnd() < 0.62) R.rect(x + bw / 2 - 1, base - th + 12 + q * 24, 2, 6, win); };
      R.poly([0, base + 26, w * 0.2, base + 6, w * 0.36, base - 4, w * 0.8, base - 6, w, base + 14, w, h, 0, h], (a, b) => (b < base + 22 && dith(a, b) < 0.18 ? lit : col));
      tower(-110, 34, 62, 26); tower(-72, 70, 48, 38); tower(6, 84, 66, 34); tower(94, 30, 92, 40); tower(130, 40, 44, 24); tower(-16, 32, 142, 58);
      const tx = Math.round(cx), ty = Math.round(base - 142 * k * tall); R.rect(tx - 6 * k, ty + 10 * k, 12 * k, 18 * k, hex('#5a3a18'));
    }); c.drawImage(cv, 0, -y);
    const by = H - Math.round(H * 0.2) - 142 * Math.min(1, W / 330) * (H > W ? 1.5 : 1) + 18 - y, bx = Math.round(W * 0.56), toll = t % 2.6; c.fillStyle = '#f3c765'; const sw = Math.round(Math.sin(t * 2.4) * 2); c.fillRect(bx - 2 + sw, by - 4, 5, 6); c.fillRect(bx - 3 + sw, by + 1, 7, 2);
    if (toll < 1.1) { c.strokeStyle = '#ffe08c'; c.globalAlpha = 1 - toll / 1.1; c.lineWidth = 1; for (const q of [0, 14]) { c.beginPath(); c.arc(bx, by, 8 + toll * 70 + q, 0, 6.3); c.stroke(); } c.globalAlpha = 1; }
  },
  /* 끝없이 내려가는 계단. who가 없으면 횃불을 든 이들이 하나씩 꺼지고, 있으면 주인공이 홀로 내려간다 */
  stairs(c, W, H, t, S, who) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#231f42'); g.addColorStop(0.55, '#100e20'); g.addColorStop(1, '#04040a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const x0 = -20, y0 = H * 0.3, sx = 22, sy = 11, off = who ? 0 : 0;
    for (let i = 0; i < 7; i++) { const x = W * (i / 6), h = H * (0.3 + i * 0.1); c.fillStyle = '#17152c'; c.fillRect(Math.round(x) - 7, 0, 14, h); c.fillStyle = '#2b2850'; c.fillRect(Math.round(x) + 5, 0, 2, h); }
    for (let i = 0; i * sx < W + 60; i++) { const x = Math.round(x0 + i * sx - off), y = Math.round(y0 + i * sy), d = clamp(1 - y / H, 0, 1); c.fillStyle = ['#0c0b18', '#141226', '#1d1a34', '#262244'][Math.min(3, Math.floor(d * 5))]; c.fillRect(x, y, sx + 1, H); c.fillStyle = d > 0.25 ? '#4d4a86' : '#1f1d38'; c.fillRect(x, y, sx, 1); }
    const at = x => y0 + Math.floor((x - x0) / sx) * sy;
    if (who) { const x = W * 0.12 + t * 24; c.globalCompositeOperation = 'lighter'; c.drawImage(glow(80, '#24507a'), Math.round(x - 80), Math.round(at(x) - 100)); c.globalCompositeOperation = 'source-over'; this.hero(c, who, x, at(x), t); return; }
    for (let i = 0; i < 9; i++) { const x = W * 0.86 - i * 34 + t * 13, y = at(x), life = clamp((W * 0.94 - x) / 46, 0, 1); if (x < -10) continue; const b = Math.round(Math.sin(t * 7 + i) * 1); const px = Math.round(x), part = (dx, dy, w, h, lit) => { c.fillStyle = life > 0 ? (lit ? '#e08a3c' : '#54303a') : '#1a1730'; c.fillRect(px + dx, y + dy + b, w, h); }; part(-5, -13, 9, 13); part(-4, -20, 8, 8); part(-3, -27, 6, 7); part(-2, -28, 4, 1); part(3, -13, 1, 13, 1); part(3, -20, 1, 7, 1); part(2, -26, 1, 5, 1); part(4, -18, 5, 2); part(8, -22, 1, 6, 1); c.globalAlpha = 1; if (life > 0) { c.fillStyle = '#ffb52e'; c.fillRect(Math.round(x) + 8, y - 25 + b, 3, 4); c.fillStyle = '#fff2b0'; c.fillRect(Math.round(x) + 9, y - 24 + b, 1, 2); c.globalAlpha = life * (0.55 + Math.sin(t * 12 + i * 2) * 0.08); c.globalCompositeOperation = 'lighter'; c.drawImage(glow(34, '#c8772e'), Math.round(x - 25), Math.round(y - 57)); c.globalCompositeOperation = 'source-over'; } c.globalAlpha = 1; }
  },
  /* 주인 잃은 무기들과 거기 남은 힘 */
  blades(c, W, H, t) {
    c.fillStyle = '#070813'; c.fillRect(0, 0, W, H); const gy = Math.round(H * 0.72);
    for (let i = 0; i < 5; i++) { c.globalAlpha = 0.9; c.drawImage(glow(120, '#234a86'), Math.round(W * (i + 0.5) / 5 - 120), gy - 130); } c.globalAlpha = 1;
    for (let k = 0; k < 3; k++) { const col = ['#2a3a66', '#18213f', Sil][k], y = gy + k * 16 - 14, n = 7 - k; c.fillStyle = col; for (let x = 0; x < W; x += 2) c.fillRect(x, Math.round(y + Math.sin(x * 0.03 + k * 2) * 4), 2, H); for (let i = 0; i < n; i++) { const x = Math.round(W * (i + 0.4 + (k % 2) * 0.35) / n - t * (k + 1) * 1.6), h = 34 + ((i * 37 + k * 13) % 22) + k * 12, ln = ((i * 53 + k * 7) % 9 - 4) / 14, type = (i + k) % 3; for (let j = 0; j < h; j++) c.fillRect(Math.round(x + j * ln), Math.round(y + 3 - j), 3 + k, 1); const tx = x + h * ln, ty = y + 3 - h; if (type < 2) { c.fillRect(Math.round(tx) - 6 - k, Math.round(ty) + 9, 15 + k * 2, 3); c.fillRect(Math.round(tx) - 1, Math.round(ty) - 2, 5 + k, 4); } else { c.fillRect(Math.round(tx) - 6, Math.round(ty) - 4, 14 + k, 11); c.fillRect(Math.round(tx) - 4, Math.round(ty) - 7, 10 + k, 17); }
      const on = clamp(t * 0.8 - 0.5 - (i + k) * 0.22, 0, 1); if (on > 0) { const wy = ty - 10 - Math.sin(t * 1.6 + i) * 3; c.globalCompositeOperation = 'lighter'; c.globalAlpha = on * 0.4; c.drawImage(glow(26, '#3b9fd8'), Math.round(tx - 25), Math.round(wy - 26)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = on; c.fillStyle = '#7df3ff'; c.fillRect(Math.round(tx), Math.round(wy) - 1, 3, 4); c.fillStyle = '#ffffff'; c.fillRect(Math.round(tx) + 1, Math.round(wy), 1, 2); for (let q = 1; q < 5; q++) { c.globalAlpha = on * (1 - q / 5); c.fillStyle = '#3b9fd8'; c.fillRect(Math.round(tx + 1 + Math.sin(t * 3 + q + i) * 2), Math.round(wy - q * 4), 1, 2); } c.globalAlpha = 1; c.fillStyle = col; } } }
  },
  hero(c, S, x, y, t, st = 'run') { const h = S.h || (S.h = new Hero(Game.pick)); const dt = Math.min(0.05, Math.max(0, t - (S.ht === undefined ? t : S.ht))); S.ht = t; h.leg = 1; h.x = x; h.y = GROUND; h.vx = st === 'run' ? 100 : 0; h.ground = true; h.s = st; h.t = t; h.walk += st === 'run' ? dt * 0.8 : 0; h.tail(dt); h.draw(c, 0, GROUND - Math.round(y)); return h; },
  back(c, r, cx, W, H, t, k = 0.34) { const cy = GROUND + Math.round(H * 0.24) - H; r.back(c, Math.round(cx), cy, W, H, t); c.fillStyle = `rgba(8,7,13,${k})`; c.fillRect(0, 0, W, H); r.flames(c, Math.round(cx), cy, t); return cy; },
  /* 수도원 문 앞에 선 주인공 */
  gate(c, W, H, t, S) {
    const r = this.room('gate'), cx = r.w - W, cy = this.back(c, r, cx, W, H, t, 0.25), end = W - 118, x = Math.min(end, -20 + t * 105), dx = W - 52, open = clamp((t - (end + 20) / 105 - 0.4) * 1.1, 0, 1);
    if (open > 0) { c.fillStyle = '#ffb060'; const w = Math.round(22 * open); c.fillRect(dx - w, GROUND - cy - 74, w * 2, 74); c.fillStyle = '#fff0c0'; c.fillRect(dx - Math.round(w * 0.6), GROUND - cy - 74, Math.round(w * 1.2), 74); c.globalCompositeOperation = 'lighter'; c.globalAlpha = open * 0.8; c.drawImage(glow(150, '#a05a24'), dx - 150, GROUND - cy - 190); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    this.hero(c, S, x, GROUND - cy, t, x < end ? 'run' : 'idle');
  },
  foe(c, id, x, y, dir, o, out = OUT) { const b = RIGBOX[id], R = this['R' + id] || (this['R' + id] = new Raster(b[0], b[1])); R.clear(); DRAW[id](R, o); R.finish(out, RIM, 0.35); blit(c, R.put(), x, y, dir, b[2], b[3]); },
  /* 제단 앞에서 수도원장과 마주한다 */
  altar(c, W, H, t, S, near) {
    const r = this.room('altar'), cx = r.w / 2 - W * (near ? 0.5 : 0.62), cy = this.back(c, r, cx, W, H, t, near ? 0.6 : 0.4), gy = GROUND - cy, bx = Math.round(W * (near ? 0.5 : 0.68)); c.globalCompositeOperation = 'lighter'; c.drawImage(glow(110, near ? '#a03040' : '#8a5a24'), bx - 110, gy - 170); c.globalCompositeOperation = 'source-over';
    if (near) { c.save(); c.translate(Math.round(W / 2), Math.round(H * 0.52)); c.scale(2, 2); this.foe(c, 'abbot', 0, 52, -1, { s: 'walk', t, k: 0, w: Math.floor(t * 20) / 20, m: 'halo', rage: t > 1.3 }); c.restore(); } else { this.foe(c, 'abbot', bx, gy, -1, { s: 'walk', t, k: 0, w: Math.floor(t * 20) / 20, m: 'sweep' }); const end = W * 0.24; this.hero(c, S, Math.min(end, -20 + t * 70), gy, t, -20 + t * 70 < end ? 'run' : 'idle'); }
  },
  /* 빈 옷만 남은 제단 */
  robe(c, W, H, t, S) {
    const r = this.room('altar'), cy = this.back(c, r, r.w / 2 - W * 0.62, W, H, t, 0.5), gy = GROUND - cy, bx = Math.round(W * 0.64), R = this.Rrobe || (this.Rrobe = new Raster(80, 40)); R.clear(); R.cloth(36, 22, 7, 42, 35, 26, M.abbot, { folds: 9, curve: 1 }); R.ell(28, 27, 9, 7, M.abbot); R.ell(26, 28, 5, 4.4, OUT); R.limb(44, 34, 1.2, 74, 34, 1.2, M.stole); R.finish(OUT, RIM, 0.3); blit(c, R.put(), bx, gy, 1, 40, 36);
    for (let i = 0; i < 16; i++) { const u = (t * 0.22 + i / 16) % 1; c.fillStyle = PAL.gold[1 + (i % 3)]; c.globalAlpha = 1 - u; c.fillRect(Math.round(bx - 14 + Math.sin(i * 7 + t) * 16), Math.round(gy - 10 - u * 90), 1 + (i % 2), 1 + (i % 2)); } c.globalAlpha = 1; const end = W * 0.42; this.hero(c, S, Math.min(end, W * 0.18 + t * 60), gy, t, W * 0.18 + t * 60 < end ? 'run' : 'idle');
  },
};
/* 장면: [그림, 길이(초), 글]. 글이 함수면 고른 직업을 받아 정한다 */
const STORIES = {
  opening: { bgm: 'title', shots: [
    ['abbey', 6, '아무도 줄을 당기지 않았는데, 수도원의 종이 울리기 시작했다.', 'bell'],
    ['stairs', 6, '종소리를 멈추려 많은 이가 내려갔고, 누구도 돌아오지 않았다.'],
    ['blades', 6, '쓰러진 자리마다 그들의 힘이 남았다. 사람들은 그것을 유산이라 불렀다.'],
    ['gate', 6.5, k => (k.guard ? '오늘 밤, 끝까지 물러서지 않던 파수꾼이 문 앞에 섰다.' : '오늘 밤, 붉은 목도리를 두른 마검사가 문 앞에 섰다.')],
  ] },
  abbot: { bgm: '', shots: [['altar', 5, '또 한 명이 내려왔구나.'], ['face', 3.6, '무릎 꿇어라.', 'bell']] },
  ending: { bgm: 'finished', shots: [['robe', 5.5, '옷자락을 걷어 냈지만, 그 안에는 아무도 없었다.'], ['abbey', 5, '그런데도 종은 멎지 않았다.', 'bell'], ['down', 7, '소리는 더 아래에서 들려왔다.']] },
};
/* 한 판이 끝날 때마다 하나씩 이어지는 이야기. 이기든 지든 다음 조각이 남는다 */
const TALES = [
  '종을 처음 들은 사람은 수도원의 막내였다. 종 아래에는 아무도 없었다고 했다.', '막내는 줄이 흔들리지 않았다는 말을 세 번 되풀이했다. 네 번째에는 종소리와 같은 박자로 말했다.', '수도원장은 문을 안에서 잠갔다. 밖을 막으려는 것이 아니었다.', '첫째 밤에 열둘이 내려갔다. 아침에는 열둘의 신발만 계단에 나란히 놓여 있었다.', '서고의 책은 불에 타지 않았다. 글자만 먼저 재가 되었다.', '마검사의 붉은 목도리는 본래 흰색이었다. 앞서 내려간 형제의 것이다.', '파수꾼은 이 문을 스무 해 지켰다. 안에서 두드리는 소리를 들은 것은 그날이 처음이었다.', '종지기는 귀가 멀어 있었다. 그런데도 종이 울리면 고개를 들었다.', '묘원의 비석에는 아직 살아 있는 이들의 이름도 있었다.', '모닥불을 피운 사람은 끝내 만나지 못했다. 장작은 늘 새것이었다.', '제단 아래의 계단은 세어 볼 때마다 한 칸씩 늘었다.', '종은 우리를 부른 것이 아니다. 아래에 있는 것에게 우리가 왔다고 알린 것이다.',
];
const Story = {
  now: null,
  play(id, from = 0) {
    return new Promise(done => { const s = STORIES[id]; this.now = { s, i: from - 1, t: 0, done }; Game.mode = 'scene'; Game.show('story'); if (s.bgm !== undefined) Sound.bgm(s.bgm); this.next(); });
  },
  next() { const n = this.now; if (!n) return; n.i++; n.t = 0; n.S = {}; n.toll = 0; if (n.i >= n.s.shots.length) { this.end(); return; } const line = n.s.shots[n.i][2]; $('line').textContent = typeof line === 'function' ? line(CLASSES[Game.pick]) : line; $('line').style.opacity = 0; },
  end() { const n = this.now; if (!n) return; this.now = null; $('line').textContent = ''; n.done(); },
  frame(dt, c, W, H) {
    const n = this.now; if (!n) return; n.t += dt; Game.time += dt; const [k, dur, , bell] = n.s.shots[n.i], t = n.t; if (t > dur) { this.next(); if (!this.now) return; return this.frame(0, c, W, H); }
    if (bell && Math.floor((t + 2.3) / 2.6) > n.toll) { n.toll++; Sound.play('parry', 0.7, 0.36); Sound.play('big', 0.35, 0.5); }
    c.globalAlpha = 1; c.fillStyle = '#08070d'; c.fillRect(0, 0, W, H); if (k === 'down') SCN.stairs(c, W, H, t, n.S, n.S); else if (k === 'face') SCN.altar(c, W, H, t, n.S, true); else SCN[k](c, W, H, t, n.S);
    const f = Math.max(0, 1 - t / 0.7, 1 - (dur - t) / 0.6); if (f > 0) { c.globalAlpha = Math.min(1, f); c.fillStyle = '#08070d'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } const b = Math.round(H * 0.11); c.fillStyle = '#08070d'; c.fillRect(0, 0, W, b); c.fillRect(0, H - Math.round(H * 0.2), W, H); $('line').style.opacity = clamp(Math.min((t - 0.5) / 0.5, (dur - t) / 0.4), 0, 1);
  },
};
