/* 이펙트: 칼자국, 불꽃, 먼지, 피, 충격파, 잔상, 빛 */
'use strict';
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches; // 움직임 줄이기를 켠 사람에게는 번쩍임과 흔들림을 끈다
const PAL = {
  soul: ['#ffffff', '#c9f7ff', '#7df3ff', '#3b9fd8', '#28508f'], blood: ['#ff8c96', '#ff3d58', '#cf1f48', '#78102f', '#3a0a1c'],
  fire: ['#fffbe0', '#ffe27a', '#ffb52e', '#ff6a1f', '#a02a18'], mist: ['#d9b8ff', '#b58cff', '#7a5fc0', '#4b3a75', '#241a3a'], gold: ['#ffffff', '#fff0b8', '#ffc23d', '#c08a3a', '#6b4320'], dust: ['#a7a5c4', '#8583a6', '#625f85', '#46436a', '#2f2c4c'],
};
/* 초승달 칼자국: 종류마다 다섯 장을 미리 그려 둔다 */
const ARCS = {};
function arcFrames(key, o) {
  if (ARCS[key]) return ARCS[key];
  const S = o.r * 2 + 10, C = S / 2, out = [];
  for (let f = 0; f < 6; f++) {
    const R = new Raster(S, S), pal = PAL[o.pal].map(c => hex(c)), head = f === 0 ? 0.62 : 1, tail = [0, 0.05, 0.3, 0.52, 0.7, 0.84][f], thick = [1, 1, 0.8, 0.55, 0.34, 0.16][f];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - C, dy = (y + 0.5 - C) / o.sq, d = Math.hypot(dx, dy); if (d > o.r || d < o.r * 0.3) continue;
      let u = (Math.atan2(dy, dx) * 180 / Math.PI - o.a0); const span = o.a1 - o.a0; if (span > 0) while (u < 0) u += 360; else while (u > 0) u -= 360; u /= span;
      if (u > head || u < tail) continue;
      const v = (u - tail) / (head - tail), w = o.r * o.w * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(v, 1.7) * 0.98 + 0.02)), 0.8) * thick; if (d < o.r - w) continue;
      const q = (o.r - d) / (w || 1), n = q + (dith(x, y) - 0.5) * 0.3 + (1 - v) * 0.35; R.px(x, y, pal[n < 0.22 ? 0 : n < 0.45 ? 1 : n < 0.72 ? 2 : n < 0.98 ? 3 : 4]);
    }
    R.put(); out.push(R.cv);
  }
  return (ARCS[key] = out);
}
const ARC = {
  a0: { r: 36, a0: -135, a1: 62, sq: 0.85, w: 0.5 }, a1: { r: 36, a0: 128, a1: -72, sq: 0.9, w: 0.48 }, a2: { r: 50, a0: -170, a1: 28, sq: 0.42, w: 0.62 },
  air: { r: 37, a0: -120, a1: 100, sq: 1, w: 0.46 }, wave: { r: 40, a0: -82, a1: 82, sq: 1, w: 0.5 }, exec: { r: 78, a0: -160, a1: 40, sq: 0.7, w: 0.5 }, foe: { r: 34, a0: -120, a1: 60, sq: 0.9, w: 0.42 }, foebig: { r: 60, a0: -150, a1: 40, sq: 0.75, w: 0.45 }, bell: { r: 52, a0: 170, a1: 0, sq: 0.8, w: 0.5 },
};
/* 단계가 보이는 둥근 빛 */
const GLOW = {};
function glow(r, color, steps = 5) {
  const k = r + color + steps; if (GLOW[k]) return GLOW[k];
  const cv = mkCanvas(r * 2, r * 2), c = cv.getContext('2d'), im = c.createImageData(r * 2, r * 2), h = parseInt(color.slice(1), 16);
  for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) {
    const d = 1 - Math.hypot(x + 0.5 - r, y + 0.5 - r) / r; if (d <= 0) continue;
    const v = clamp(Math.floor(d * d * steps * 1.15 + dith(x, y) * 0.9) / steps, 0, 1), i = (y * r * 2 + x) * 4;
    im.data[i] = h >> 16; im.data[i + 1] = (h >> 8) & 255; im.data[i + 2] = h & 255; im.data[i + 3] = v * 255;
  }
  c.putImageData(im, 0, 0); return (GLOW[k] = cv);
}
const Fx = {
  p: [], arcs: [], rings: [], ghosts: [], texts: [], lights: [], bolts: [], shake: 0, stop: 0, slow: 0, flash: 0, flashC: '#fff', zoomed: 0,
  reset() { for (const k of ['p', 'arcs', 'rings', 'ghosts', 'texts', 'lights', 'bolts']) this[k].length = 0; this.shake = this.stop = this.slow = this.flash = 0; },
  hitstop(t) { this.stop = Math.max(this.stop, t); }, quake(n) { if (!CALM) this.shake = Math.max(this.shake, n * Opt.shake / 100); }, white(k, c = '#ffffff') { this.flash = CALM || !Opt.flash ? 0 : Math.min(0.5, k * 0.6); this.flashC = c; },
  add(x, y, vx, vy, life, pal, o = {}) { if (this.p.length < 700) this.p.push({ x, y, vx, vy, t: 0, life, pal: PAL[pal], g: o.g || 0, r: o.r || 1, k: o.k || 'dot', drag: o.drag || 0, lit: o.lit }); },
  sparks(x, y, dir, n, pal = 'soul', pow = 1) { for (let i = 0; i < n; i++) { const a = (Math.random() - 0.5) * 1.7 + (dir < 0 ? Math.PI : 0), v = (70 + Math.random() * 260) * pow; this.add(x, y, Math.cos(a) * v, Math.sin(a) * v - 30, 0.14 + Math.random() * 0.24, pal, { k: 'line', drag: 4, g: 200, lit: 1 }); } },
  bleed(x, y, dir, n) { for (let i = 0; i < n; i++) this.add(x, y, dir * (20 + Math.random() * 150), -40 - Math.random() * 150, 1.4, 'blood', { g: 560, r: Math.random() < 0.3 ? 2 : 1, k: 'blood' }); },
  puff(x, y, n, dir = 0, pow = 1) { for (let i = 0; i < n; i++) this.add(x + (Math.random() - 0.5) * 8, y - Math.random() * 3, (dir * 40 + (Math.random() - 0.5) * 70) * pow, -8 - Math.random() * 30, 0.3 + Math.random() * 0.35, 'dust', { k: 'puff', r: 2 + Math.random() * 3 * pow, drag: 3 }); },
  embers(x, y, n, pal = 'fire', spread = 10, up = 1) { for (let i = 0; i < n; i++) this.add(x + (Math.random() - 0.5) * spread, y + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 50, (-20 - Math.random() * 90) * up, 0.35 + Math.random() * 0.7, pal, { g: -30, r: Math.random() < 0.35 ? 2 : 1, lit: 1 }); },
  burst(x, y, n, pal, pow = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (40 + Math.random() * 230) * pow; this.add(x, y, Math.cos(a) * v, Math.sin(a) * v, 0.25 + Math.random() * 0.45, pal, { k: Math.random() < 0.6 ? 'line' : 'dot', drag: 3.5, r: Math.random() < 0.3 ? 2 : 1, lit: 1 }); } },
  arc(kind, x, y, dir, pal = 'soul', o = {}) { const d = ARC[kind]; this.arcs.push({ f: arcFrames(kind + pal, { ...d, pal }), x, y, dir, t: 0, dur: o.dur || 0.2, vx: o.vx || 0, own: o.own }); },
  ring(x, y, r, pal = 'soul', dur = 0.3, sq = 1) { this.rings.push({ x, y, r, pal: PAL[pal], t: 0, dur, sq }); },
  ghost(cv, x, y, dir, col, dur = 0.24) { const g = mkCanvas(cv.width, cv.height), c = g.getContext('2d'); c.drawImage(cv, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, g.width, g.height); this.ghosts.push({ cv: g, x, y, dir, t: 0, dur }); },
  light(x, y, r, c, dur) { this.lights.push({ x, y, r, c, t: 0, dur }); },
  num(x, y, v, pal = 'soul') { if (Opt.nums) this.texts.push({ x: x + (Math.random() - 0.5) * 12, y, v: String(Math.round(v)), pal: PAL[pal], t: 0 }); },
  tick(dt) {
    for (const p of this.p) {
      p.t += dt; p.vy += p.g * dt; if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; } p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'blood' && p.y >= GROUND) { p.t = p.life; if (Game.room) Game.room.stain(p.x, GROUND + Math.random() * 5, p.r); }
    }
    for (const a of this.arcs) { a.t += dt; a.x += a.vx * dt; }
    for (const l of [this.rings, this.ghosts, this.lights, this.texts]) for (const e of l) e.t += dt;
    this.p = this.p.filter(p => p.t < p.life); this.arcs = this.arcs.filter(a => a.t < a.dur); this.rings = this.rings.filter(a => a.t < a.dur); this.ghosts = this.ghosts.filter(a => a.t < a.dur); this.lights = this.lights.filter(a => a.t < a.dur); this.texts = this.texts.filter(a => a.t < 0.6);
    this.shake = Math.max(0, this.shake - dt * 26); this.flash = Math.max(0, this.flash - dt * 6);
  },
  draw(c, cx, cy) {
    for (const p of this.p) {
      const u = p.t / p.life, col = p.pal[Math.min(4, Math.floor(u * 5))], x = Math.round(p.x - cx), y = Math.round(p.y - cy); c.fillStyle = col;
      if (p.k === 'line') { const n = 4, l = 0.022; for (let i = 0; i < n; i++) { c.fillStyle = p.pal[Math.min(4, Math.floor(u * 3) + (i >> 1))]; c.fillRect(Math.round(x - p.vx * l * i / n * 2), Math.round(y - p.vy * l * i / n * 2), 1, 1); } }
      else if (p.k === 'puff') { const r = Math.max(1, Math.round(p.r * (1 - u) + 0.5)); for (let j = -r; j <= r; j++) { const q = Math.round(Math.sqrt(r * r - j * j) * 0.95); if (q) c.fillRect(x - q, y + j, q * 2, 1); } }
      else if (p.k === 'blood') { c.fillStyle = p.pal[2]; c.fillRect(x, y, p.r, p.r); }
      else c.fillRect(x, y, p.r, p.r);
    }
    for (const r of this.rings) { const u = r.t / r.dur, R = r.r * (1 - Math.pow(1 - u, 3)), n = Math.ceil(R * 5); c.fillStyle = r.pal[Math.min(4, Math.floor(u * 5))]; const w = u < 0.4 ? 2 : 1; for (let i = 0; i < n; i++) { const a = i / n * 6.283; c.fillRect(Math.round(r.x - cx + Math.cos(a) * R), Math.round(r.y - cy + Math.sin(a) * R * r.sq), w, w); } }
    for (const a of this.arcs) { const f = a.f[Math.min(5, Math.floor(a.t / a.dur * 6))]; blit(c, f, a.x - cx, a.y - cy, a.dir, f.width / 2, f.height / 2); }
    for (const t of this.texts) { const y = t.y - cy - Math.min(10, t.t * 60); drawNum(c, t.v, Math.round(t.x - cx), Math.round(y), t.t > 0.45 ? t.pal[3] : t.t < 0.06 ? '#ffffff' : t.pal[1]); }
  },
};
function blit(c, cv, x, y, dir, ox, oy) { x = Math.round(x); y = Math.round(y); if (dir < 0) { c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(cv, -ox, -oy); c.restore(); } else c.drawImage(cv, x - ox, y - oy); }
const DIGITS = [[7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1], [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 1, 2, 2], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7]];
function drawNum(c, s, x, y, col) { x -= s.length * 2; for (const pass of [['#08070d', 1], [col, 0]]) { c.fillStyle = pass[0]; [...s].forEach((ch, i) => { const g = DIGITS[+ch]; if (g) for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) if (g[r] & (4 >> b)) { if (pass[1]) c.fillRect(x + i * 4 + b - 1, y + r - 1, 3, 3); else c.fillRect(x + i * 4 + b, y + r, 1, 1); } }); } }
