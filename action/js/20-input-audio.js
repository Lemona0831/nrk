/* 입력(키보드 · 터치 · 게임패드)과 소리 */
'use strict';
const Input = {
  held: {}, buf: {}, touch: false,
  press(k) { if (!this.held[k]) this.buf[k] = 0.16; this.held[k] = true; },
  release(k) { this.held[k] = false; },
  take(k) { if (this.buf[k] > 0) { this.buf[k] = 0; return true; } return false; }, // 조금 일찍 눌러도 이어지게 0.16초 기억
  tick(dt) { for (const k in this.buf) this.buf[k] -= dt; this.pad(); },
  clear() { this.held = {}; this.buf = {}; },
  padWas: {}, sysWas: { menu: true, bag: true },
  pad() {
    const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) return;
    const b = i => g.buttons[i] && g.buttons[i].pressed, now = { l: g.axes[0] < -0.35 || b(14), r: g.axes[0] > 0.35 || b(15), d: g.axes[1] > 0.6 || b(13), jump: b(0), atk: b(2), dash: b(1) || b(5), skill: b(3), heal: b(4) };
    for (const k in now) { if (now[k] && !this.padWas[k]) this.press(k); if (!now[k] && this.padWas[k]) this.release(k); }
    this.padWas = now; const sys = { menu: b(9), bag: b(8) }; if (sys.menu && !this.sysWas.menu) Game.back(); else if (sys.bag && !this.sysWas.bag) Menu.bag(); this.sysWas = sys;
  },
  menu() { // 유산 고르기와 멈춤 화면도 게임패드로: 방향으로 옮기고 아래 단추로 고른다
    const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) return; const b = i => g.buttons[i] && g.buttons[i].pressed, now = { prev: g.axes[0] < -0.5 || g.axes[1] < -0.5 || b(14) || b(12), next: g.axes[0] > 0.5 || g.axes[1] > 0.5 || b(15) || b(13), ok: b(0), back: b(1) || b(9) }; this.sysWas = { menu: b(9), bag: b(8) };
    if (now.prev && !this.menuWas.prev) this.move(-1); if (now.next && !this.menuWas.next) this.move(1); if (now.back && !this.menuWas.back) Game.back(); else if (now.ok && !this.menuWas.ok && Story.now) Story.next(); else if (now.ok && !this.menuWas.ok) { const e = document.activeElement; if (e && e.closest('.screen')) e.click(); else this.move(0); } this.menuWas = now;
  },
  menuWas: { prev: true, next: true, ok: true, back: true },
  move(d) { const l = [...document.querySelectorAll('.screen:not([hidden]) button')].filter(e => e.offsetParent), i = l.indexOf(document.activeElement); if (l.length) l[i < 0 ? 0 : (i + d + l.length) % l.length].focus(); Sound.play('ui', 0.35); },
};
addEventListener('keydown', e => { const k = Keys.find(e.code); if (!k || e.metaKey || Game.mode !== 'play') return; e.preventDefault(); if (!e.repeat && k !== 'bag') Input.press(k); });
addEventListener('keydown', e => { if (e.repeat && (e.code === 'Space' || e.code === 'Enter') && e.target.closest && e.target.closest('.screen')) e.preventDefault(); }); // 점프를 누른 채 화면이 바뀌어도 저절로 골라지지 않게
addEventListener('keyup', e => { const k = Keys.find(e.code); if (k) Input.release(k); });
addEventListener('blur', () => { Input.clear(); if (Game.mode === 'play') Game.pause(); });

function bindTouch() {
  const stick = document.getElementById('stick'), nub = document.getElementById('nub'); let id = null;
  const move = e => {
    const r = stick.getBoundingClientRect(), dx = clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1), dy = clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1);
    nub.style.transform = `translate(${dx * 34}px,${dy * 34}px)`;
    Input.held.l = dx < -0.22; Input.held.r = dx > 0.22; Input.held.d = dy > 0.6;
  };
  const end = e => { if (e.pointerId !== id) return; id = null; nub.style.transform = ''; Input.held.l = Input.held.r = Input.held.d = false; };
  stick.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; stick.setPointerCapture(id); move(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  for (const b of document.querySelectorAll('[data-k]')) {
    const up = () => { Input.release(b.dataset.k); b.classList.remove('on'); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); Input.press(b.dataset.k); if (navigator.vibrate) navigator.vibrate(8); });
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  }
  addEventListener('contextmenu', e => { if (e.target.closest('#pad')) e.preventDefault(); });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); }, true);
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
}

const SND = { slash: 'sfx_slash', slash2: 'sfx_slash2', big: 'sfx_big', hit: 'sfx_phit', hitbig: 'sfx_phit_big', blunt: 'sfx_blunt', brk: 'sfx_brk', kill: 'sfx_kill', miss: 'sfx_miss', parry: 'sfx_ppr', guard: 'sfx_pgd', fire: 'sfx_sp_fire', arcane: 'sfx_sp_arcane', shock: 'sfx_sp_shock', blood: 'sfx_sp_blood', heal: 'sfx_heal', gain: 'sfx_wgain', level: 'sfx_levelup', buff: 'sfx_buff' };
/* jsfxr로 만든 소리(tools/action-sfx.js): 액션판 폴더의 audio/에 있다 */
const SFXR = ['jump', 'land', 'dash', 'step', 'ui', 'pick', 'door', 'empty'];
const Sound = {
  dir: document.documentElement.dataset.audio || '../audio/', ctx: null, buf: {}, last: {}, music: null, now: '',
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    this.out = this.ctx.createGain(); this.level(); const lim = this.ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.12; this.out.connect(lim).connect(this.ctx.destination); // 소리가 겹쳐도 찌그러지지 않게
    for (const k of [...Object.keys(SND), ...SFXR]) fetch(SND[k] ? this.dir + SND[k] + '.mp3' : 'audio/' + k + '.wav').then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).then(b => { this.buf[k] = b; }).catch(() => {});
  },
  play(k, vol = 1, rate = 1) {
    if (!this.ctx || !this.buf[k]) return; const t = this.ctx.currentTime; if (t - (this.last[k] || -1) < 0.045) return; this.last[k] = t;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf[k]; s.playbackRate.value = rate * (0.94 + Math.random() * 0.12); g.gain.value = vol; s.connect(g).connect(this.out); s.start();
  },
  bgm(name, vol = 0.32) {
    if (this.now === name) return; this.now = name; if (this.music) { this.music.pause(); this.music = null; } if (!name) return;
    const a = new Audio(this.dir + name + '.mp3'); a.loop = true; this.vol = vol; a.volume = clamp(vol * this.curve(Opt.bgm), 0, 1); this.music = a; a.play().catch(() => {});
  },
  /* 음량 막대는 제곱으로 듣는다: 아래쪽에서도 고르게 줄어든다 */
  curve: v => (v / 70) ** 2, dip: 1,
  level() { if (this.out) this.out.gain.value = 0.55 * this.curve(Opt.sfx); if (this.music) this.music.volume = clamp(this.vol * this.curve(Opt.bgm) * this.dip, 0, 1); },
  duck(dt, on) { const w = on ? 0.35 : 1, d = this.dip + (w - this.dip) * Math.min(1, dt * (on ? 18 : 2.5)); if (Math.abs(d - this.dip) > 0.002) { this.dip = d; this.level(); } }, // 큰 한 방에는 음악이 물러난다
};
