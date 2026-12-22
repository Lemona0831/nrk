/* 설정: 음량, 빠르게 보기, 화면 흔들림, 키. 이 기기에만 저장한다 */
'use strict';
const Opt = {
  KEY: 'nrk_turn_v1', DEF: { mus: 70, sfx: 70, fast: 0, still: 0, taught: 0, run: null, rec: { runs: 0, wins: 0, best: 0, fast: 0, seen: [] }, keys: { up: 'KeyW', down: 'KeyS', prev: 'KeyA', next: 'KeyD', ok: 'Space', back: 'Backspace', fast: 'KeyF' } },
  NAMES: { up: '위 기술', down: '아래 기술', prev: '앞 동료', next: '다음 동료', ok: '정하기', back: '뒤로', fast: '빠르게 보기' }, v: null, wait: '',
  load() { const n = (x, d) => (Number.isFinite(x) ? Math.min(100, Math.max(0, x)) : d); let o = {}; try { o = JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { /* 저장을 막은 브라우저 */ } const D = this.DEF, q = o.rec || {}, k = { ...D.keys }; for (const i in k) if (o.keys && typeof o.keys[i] === 'string') k[i] = o.keys[i]; this.v = { mus: n(o.mus, D.mus), sfx: n(o.sfx, D.sfx), fast: o.fast ? 1 : 0, still: o.still ? 1 : 0, taught: o.taught ? 1 : 0, run: Run.load(o.run) ? o.run : null, rec: { runs: q.runs | 0, wins: q.wins | 0, best: q.best | 0, fast: q.fast | 0, seen: (Array.isArray(q.seen) ? q.seen : []).filter(id => STORIES.some(s => s.id === id)) }, keys: k }; },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.v)); } catch (e) { /* 저장을 막은 브라우저 */ } },
  apply() { Sound.level(this.v.sfx / 100, this.v.mus / 100); Stage.still = !!this.v.still; document.getElementById('fastb').setAttribute('aria-pressed', !!this.v.fast); },
  set(k, x) { this.v[k] = x; this.save(); this.apply(); },
  toggle(k) { this.set(k, this.v[k] ? 0 : 1); if (k === 'fast') G.say(this.v.fast ? '빠르게 봅니다' : '보통 빠르기로 봅니다', '', 800); this.draw(); },
  label(c) { return ({ Space: 'Space', Backspace: 'Backspace', Enter: 'Enter', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' })[c] || c.replace(/^(Key|Digit)/, ''); },
  init() {
    const q = id => document.getElementById(id); for (const k of ['mus', 'sfx']) q('o' + k).oninput = e => { Sound.start(); this.set(k, +e.target.value); this.draw(); if (k === 'sfx') Sound.play('hit', 0.8); };
    for (const k of ['fast', 'still']) q('o' + k).onclick = () => { this.set(k, this.v[k] ? 0 : 1); this.draw(); }; q('fastb').onclick = () => this.toggle('fast'); q('oclose').onclick = () => this.close(); q('oquit').onclick = () => location.reload(); q('oreset').onclick = () => { this.v.keys = { ...this.DEF.keys }; this.save(); this.wait = ''; this.draw(); };
    const box = q('okeys'); for (const k in this.NAMES) { const l = document.createElement('span'), b = document.createElement('button'); l.textContent = this.NAMES[k]; b.type = 'button'; b.dataset.k = k; b.onclick = () => { this.wait = k; this.draw(); }; box.append(l, b); } this.apply(); this.draw();
  },
  draw() { const q = id => document.getElementById(id), v = this.v; for (const k of ['mus', 'sfx']) { q('o' + k).value = v[k]; q('n' + k).textContent = v[k]; } q('ofast').textContent = v.fast ? '켜짐' : '꺼짐'; q('ofast').setAttribute('aria-pressed', !!v.fast); q('ostill').textContent = v.still ? '꺼짐' : '켜짐'; q('ostill').setAttribute('aria-pressed', !v.still); for (const b of q('okeys').querySelectorAll('button')) { b.textContent = this.wait === b.dataset.k ? '누를 키' : this.label(v.keys[b.dataset.k]); b.setAttribute('aria-label', `${this.NAMES[b.dataset.k]}, 지금 ${this.label(v.keys[b.dataset.k])}`); } },
  shown() { return !document.getElementById('opt').hidden; },
  open() { document.getElementById('oquit').hidden = G.mode === 'title' || G.mode === 'over'; if (this.shown() || Book.shown() || (G.hold && G.mode === 'play')) return; this.was = G.hold; G.hold = 1; this.from = document.activeElement; document.getElementById('opt').hidden = false; this.draw(); document.getElementById('oclose').focus(); },
  close() { this.wait = ''; document.getElementById('opt').hidden = true; G.hold = this.was; if (G.mode === 'title' && this.from) this.from.focus(); else if (document.activeElement) document.activeElement.blur(); },
  /* 설정이 열려 있을 때의 키. 겹치는 키를 고르면 두 자리를 서로 바꾼다 */
  key(e) { if (!this.shown()) return false; if (this.wait) { e.preventDefault(); const k = this.wait, c = e.code; if (c !== 'Escape' && !/^(Digit[123]|Tab|Enter|Arrow|Meta|Control|Alt|Shift)/.test(c)) { const K = this.v.keys; for (const o in K) if (K[o] === c) K[o] = K[k]; K[k] = c; this.save(); } else if (c !== 'Escape') return true; this.wait = ''; this.draw(); } else if (e.code === 'Escape') { e.preventDefault(); this.close(); } return true; },
};
Opt.load();
