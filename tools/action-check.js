'use strict';
/* 액션판 자동 플레이 점검. 조작 입력만 써서 모든 방을 끝까지 가고, 오류와 완주를 센다. Playwright 필요.
   실행: node tools/action-check.js [판 수] [피하는 비율 0~1] [spellblade | warden] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), N = +process.argv[2] || 8, DODGE = process.argv[3] === undefined ? 0.5 : +process.argv[3], WHO = process.argv[4] ? [process.argv[4]] : ['spellblade', 'warden'];
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
const play = ([games, dodge, who]) => {
  Game.headless = true; const real = window.setTimeout; window.setTimeout = (f, t) => (t > 1000 ? 0 : real(f, t)); // 끝 화면으로 넘기지 않고 직접 센다
  const out = []; Game.choose(who);
  for (let q = 0; q < games; q++) {
    Game.begin(); let n = 0, wait = 0, hold0 = 0; const h = Game.hero, I = Input, hold = (k, v) => { if (v) { if (!I.held[k]) I.press(k); } else I.release(k); };
    for (; n < 60 * 600 && h.s !== 'dead' && !(Game.clear && Game.room.def.boss); n++, wait--) {
      if (Game.mode === 'boon' || Game.mode === 'path') { const b = document.querySelectorAll(Game.mode === 'boon' ? '#cards button' : '#ways button'); b[Math.floor(Math.random() * b.length)].click(); continue; }
      for (const k of ['atk', 'jump', 'dash', 'skill', 'heal']) if (k !== 'dash' || --hold0 <= 0) I.release(k);
      const f = Game.foes.filter(e => !e.hid()).concat(Game.foes.some(e => !e.hid()) ? [] : Game.foes).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0], tx = f ? f.x : Game.room.def.camp && !Game.rested ? Game.room.w / 2 : Game.clear ? Game.room.w : h.x, dx = tx - h.x, ad = Math.abs(dx);
      hold('r', dx > (f ? 38 : 3)); hold('l', dx < (f ? -38 : -3));
      if (f) {
        const near = (z, r) => Math.abs(z.x - h.x) < r, danger = Game.foes.some(e => e.s === 'wind' && e.t > e.wind - 0.09 && near(e, e.big || e.reach > 60 ? 110 : 80)) || Game.shots.some(s => !s.mine && near(s, 34)) || Game.zones.some(z => !z.mine && z.k !== 'fire' && z.k !== 'mist' && near(z, 26)) || (h.kind.guard && Game.foes.some(e => e.s === 'hit' && e.fly && near(e, 50)));
        if (danger && wait <= 0 && Math.random() < dodge) { wait = 16; hold0 = h.kind.guard ? 14 : 0; I.press(Game.zones.some(z => z.k === 'wave') ? 'jump' : 'dash'); }
        if (hold0 > 0) hold('l', false), hold('r', false); else if (h.hp < 40 && h.flasks && ad > 90) I.press('heal'); else if (ad < 50 && n % 14 === 0) { if (Math.sign(dx) !== h.dir) hold(dx > 0 ? 'r' : 'l', true); I.press('atk'); } else if (h.leg > 1 && ad < 170 && n % 7 === 0) I.press('skill');
      }
      Game.step(1 / 60); if (n % 30 === 0) Game.draw(); if (![h.x, h.y, h.hp].every(Number.isFinite)) throw new Error('값이 깨짐');
    }
    out.push({ see: Game.stats.see, taken: Math.round(Game.stats.taken), boons: h.boons.size, bag: h.bag.length, room: Game.room.def.n, win: h.s !== 'dead' && !!Game.clear, t: Math.round(Game.stats.t) });
  }
  return out;
};
/* 뛰어서 닿지 않는 발판이 있는지: 실제로 한 번 뛴 높이로 잰다(발판은 땅이나 가까운 다른 발판에서 오른다) */
const reach = () => {
  Game.headless = true; Game.begin(); Game.foes = []; Game.wave = 99; const h = Game.hero; for (let i = 0; i < 30; i++) Game.step(1 / 60); Input.press('jump'); let top = GROUND; for (let i = 0; i < 70; i++) { Game.step(1 / 60); top = Math.min(top, h.y); } Input.clear(); const jump = GROUND - top, bad = [];
  for (const r of ROOMS) { const ok = new Set(); for (let n = 0; n < r.plats.length; n++) r.plats.forEach((p, i) => { if (p[1] >= GROUND - jump + 4 || r.plats.some((q, k) => ok.has(k) && p[1] >= q[1] - jump + 4 && Math.max(p[0] - q[0] - q[2], q[0] - p[0] - p[2]) <= 72)) ok.add(i); }); r.plats.forEach((p, i) => { if (!ok.has(i)) bad.push(`${r.n}의 ${i + 1}번째 발판에 뛰어서 닿지 않음`); }); for (const f of r.waves.flat()) if (!FOES[f.id]) bad.push(`${r.n}: 모르는 적 ${f.id}`); }
  return { jump: Math.round(jump), bad };
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURI(q.url.split('?')[0]))); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; r.end(); return; } r.setHeader('content-type', TYPE[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch(), p = await b.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon|\/cutscene\//.test(r.url())) err.push(r.status() + ' ' + r.url()); });
  await p.goto(`http://localhost:${srv.address().port}/action/index.html`); await p.evaluate(() => Sound.start()); await p.waitForTimeout(500);
  const map = await p.evaluate(reach); err.push(...map.bad); const runs = []; for (const who of WHO) runs.push([await p.evaluate(w => CLASSES[w].n, who), await p.evaluate(play, [N, DODGE, who])]); const snd = await p.evaluate(() => Object.keys(Sound.buf).length + '/' + (Object.keys(SND).length + SFXR.length)); await b.close(); srv.close();
  for (const [n, res] of runs) { for (const r of res) console.log(`${n} ${r.win ? '완주' : '멈춤'} ${r.room} ${r.t}초, 피한 공격 ${r.see}, 받은 피해 ${r.taken}, 유산 ${r.boons}, 장비 ${r.bag}`); console.log(`${n} 완주 ${res.filter(r => r.win).length}/${N}`); } console.log(`뛰는 높이 ${map.jump}`); console.log(`효과음 ${snd}, 오류 ${err.length}`); err.forEach(e => console.log(e)); process.exit(err.length ? 1 : 0);
})();
