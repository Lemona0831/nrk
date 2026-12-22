/* 소리와 타격 연출 */
'use strict';
const SND = { slash: 'sfx_slash', slash2: 'sfx_slash2', big: 'sfx_big', hit: 'sfx_phit', hitbig: 'sfx_phit_big', blunt: 'sfx_blunt', brk: 'sfx_brk', kill: 'sfx_kill', guard: 'sfx_pgd', fire: 'sfx_sp_fire', ice: 'sfx_sp_frost', arcane: 'sfx_sp_arcane', shock: 'sfx_sp_shock', heal: 'sfx_heal', gain: 'sfx_wgain', buff: 'sfx_buff', ui: '', pick: '', door: '', empty: '', step: '', dash: '' };
const Sound = {
  dir: document.documentElement.dataset.audio || '../audio/', buf: {}, last: {}, ctx: null, music: null, now: '', muted: false,
  start() { if (this.ctx) { this.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { this.ctx = new AC(); } catch (e) { return; } this.out = this.ctx.createGain(); this.out.gain.value = 0.7 * this.sfx; this.out.connect(this.ctx.destination); for (const k in SND) fetch(SND[k] ? this.dir + SND[k] + '.mp3' : 'audio/' + k + '.wav').then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).then(b => { this.buf[k] = b; }).catch(() => {}); },
  play(k, vol = 1, rate = 1) { if (this.muted || !this.ctx || !this.buf[k]) return; const t = this.ctx.currentTime; if (t - (this.last[k] || -1) < 0.04) return; this.last[k] = t; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf[k]; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); g.gain.value = vol; s.connect(g).connect(this.out); s.start(); },
  bgm(name) { if (this.now === name) return; this.now = name; if (this.music) this.music.pause(); this.music = null; if (!name) return; const a = new Audio(this.dir + name + '.mp3'); a.loop = true; a.volume = 0.42 * this.mus; a.muted = this.muted; this.music = a; a.play().catch(() => {}); },
  sfx: 0.7, mus: 0.7,
  level(sfx, mus) { this.sfx = sfx; this.mus = mus; if (this.out) this.out.gain.value = 0.7 * sfx; if (this.music) this.music.volume = 0.42 * mus; },
  mute(v) { this.muted = v; if (this.music) this.music.muted = v; },
};
const HUE = { sword: ['#c9f7ff', '#7df3ff', '#3b9fd8'], blunt: ['#fff0b8', '#ffc23d', '#c08a3a'], fire: ['#fff2b0', '#ffb52e', '#ff5a1f'], ice: ['#ffffff', '#b8ecff', '#4fb7ff'], bolt: ['#ffffff', '#ffe27a', '#ffc23d'], heal: ['#eaffd8', '#9dffb0', '#3fbf7a'], dark: ['#ffb0c0', '#ff3d58', '#8a1634'], dust: ['#d8cfe8', '#9a90b8', '#6a6288'] };
const COL = {}; for (const k in HUE) COL[k] = HUE[k].map(c => new THREE.Color(c));
const FxCv = {
  arc(type, big) { const s = 64, R = new Raster(s, s), c = HUE[type].map(v => hex(v)); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const dx = x - 26, dy = y - 32, d = Math.hypot(dx * 0.92, dy), a = Math.atan2(dy, dx); if (Math.abs(a) > 1.75) continue; const w = (1 - Math.abs(a) / 1.75) * (big ? 15 : 10), o = 30; if (d < o && d > o - w) { const k = (o - d) / w; R.px(x, y, k < 0.3 ? c[0] : k < 0.62 ? c[1] : dith(x, y) < 1.25 - k ? c[2] : 0); } } return R.put(); },
  star(type) { const R = new Raster(48, 48), c = HUE[type].map(v => hex(v)); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2, l = i % 2 ? 13 : 22; R.limb(24, 24, 3, 24 + Math.cos(a) * l, 24 + Math.sin(a) * l, 0.4, i % 2 ? c[1] : c[0]); } R.ell(24, 24, 6, 6, hex('#ffffff')); return R.put(); },
  bolt() { const R = new Raster(40, 128); let x = 20; const c = HUE.bolt.map(v => hex(v)); for (let y = 0; y < 126;) { const h = 6 + Math.random() * 12, nx = clamp(x + (Math.random() - 0.5) * 24, 6, 34); R.limb(x, y, 2.4, nx, Math.min(127, y + h), 2.4, c[1]); R.limb(x, y, 1, nx, Math.min(127, y + h), 1, c[0]); if (Math.random() < 0.4) R.limb(nx, y + h, 1, nx + (Math.random() < 0.5 ? -9 : 9), y + h + 10, 0.5, c[2]); x = nx; y += h; } return R.put(); },
  spear() { const R = new Raster(20, 56), c = HUE.ice.map(v => hex(v)); R.poly([10, 55, 4, 34, 7, 4, 10, 0, 13, 4, 16, 34], (x, y) => (x < 8 ? c[2] : x < 11 ? c[1] : c[0])); return R.put(); },
  ring(type) { const R = new Raster(96, 96), c = HUE[type].map(v => hex(v)); R.ring(48, 48, 46, 4, c[1]); R.ring(48, 48, 44, 1.5, c[0]); return R.put(); },
};
const Fx = {
  arc(a, type, o = {}) { const [x, y, z] = a.mid(), s = o.big ? 5.2 : 3.6; Stage.sprite(FxCv.arc(type, o.big), x + 0.2, y + 0.1, z + 0.4, s, s, 0.2, { flip: o.dir < 0, rz: o.rz || 0, f: (q, k) => { q.m.opacity = 1 - k * k; q.e.scale.x = Math.sign(q.e.scale.x) * (0.75 + k * 0.4); q.e.scale.y = 0.75 + k * 0.4; } }); },
  spark(a, type, n = 22, big) { const [x, y, z] = a.mid(); Stage.burst(x, y, z + 0.3, n, COL[type], { v: big ? 8 : 5 }); Stage.sprite(FxCv.star(type), x, y, z + 0.5, big ? 4 : 2.4, big ? 4 : 2.4, 0.14, { hot: 1.2, rz: Math.random() * 3, f: (q, k) => { q.e.scale.setScalar(0.5 + k * 0.7); q.m.opacity = 1 - k; } }); Stage.flash(x, y, z, HUE[type][1], big ? 80 : 50); },
  ring(a, type, s = 6, d = 0.4) { const [x, y, z] = a.mid(); Stage.sprite(FxCv.ring(type), x, y, z + 0.2, s, s, d, { f: (q, k) => { q.e.scale.setScalar(0.2 + k * 0.9); q.m.opacity = 1 - k; } }); },
  elem(a, type, i = 0) { // 속성마다 다른 한 방
    const [x, y, z] = a.mid();
    if (type === 'fire') { for (let k = 0; k < 3; k++) Stage.burst(x + (k - 1) * 0.5, 0.3, z + 0.3, 16, COL.fire, { v: 2, dy: 7 + k * 2, g: -2, d: 0.7, r: 0.8 }); Stage.flash(x, y, z, '#ff7a2a', 130, 0.6); Sound.play('fire', 0.7); }
    else if (type === 'ice') { const s = Stage.sprite(FxCv.spear(), x + (i - 1) * 0.5, 7, z + 0.4, 0.95, 2.7, 0.32, { solid: 1, hot: 1.6, f: (q, k) => { q.e.position.y = lerp(6.5, y + 0.4, Math.min(1, k * 2.4)); q.m.opacity = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; } }); s.rotation.z = (i - 1) * 0.12; Stage.burst(x + (i - 1) * 0.4, y, z + 0.4, 14, COL.ice, { v: 5 }); Stage.flash(x, y, z, '#7fd0ff', 80); Sound.play('ice', 0.6); }
    else if (type === 'bolt') { Stage.sprite(FxCv.bolt(), x, 4.6, z + 0.4, 2.7, 9.2, 0.2, { hot: 2.8, f: (q, k) => { q.m.opacity = k < 0.35 || k > 0.5 ? 1 - k * 0.6 : 0.2; } }); Stage.burst(x, y, z + 0.4, 16, COL.bolt, { v: 6 }); Stage.flash(x, y + 1, z, '#ffe9a0', 140, 0.25); Sound.play('shock', 0.7); }
  },
};
