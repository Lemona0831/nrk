/* 설정: 소리, 화면, 키. 이 브라우저에 저장한다 */
'use strict';
const SAVE = 'nrk_action_v1';
const Store = { // 저장을 못 쓰는 브라우저에서도 놀 수 있게 모두 여기를 지난다
  get(k, d = null) { try { const v = JSON.parse(localStorage.getItem(SAVE + k)); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(SAVE + k, JSON.stringify(v)); } catch (e) { /* 없어도 놀 수 있다 */ } },
};
/* 행동마다 키 둘. 설정에서 바꾼다 */
const ACTIONS = [['l', '왼쪽', 'KeyA', 'ArrowLeft'], ['r', '오른쪽', 'KeyD', 'ArrowRight'], ['d', '아래', 'KeyS', 'ArrowDown'], ['jump', '점프', 'Space', 'ArrowUp'], ['atk', '공격', 'KeyJ', 'KeyZ'], ['dash', '대시, 방패', 'KeyK', 'KeyX'], ['skill', '유산 기술', 'KeyL', 'KeyC'], ['heal', '플라스크', 'KeyQ', 'KeyE'], ['bag', '소지품', 'Tab', 'KeyI']];
const SPARE = { KeyW: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash' }; // 다른 행동에 쓰지 않을 때만 듣는 키
const KEYNAME = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Shift', ShiftRight: '오른쪽 Shift', ControlLeft: 'Ctrl', ControlRight: '오른쪽 Ctrl', AltLeft: 'Alt', AltRight: '오른쪽 Alt', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`' };
const Keys = {
  map: {},
  reset() { for (const [a, , x, y] of ACTIONS) this.map[a] = [x, y]; },
  init() { this.reset(); const s = Store.get('_keys'); if (s) for (const [a] of ACTIONS) if (Array.isArray(s[a]) && s[a].length === 2) this.map[a] = s[a].map(c => (typeof c === 'string' ? c : '')); },
  find(code) { for (const a in this.map) if (this.map[a].includes(code)) return a; return SPARE[code]; },
  name: c => KEYNAME[c] || (c || '없음').replace(/^(Key|Digit)/, '').replace(/^Numpad/, '숫자판 '),
  label(a) { return this.name(this.map[a][0] || this.map[a][1]); },
  /* 다른 행동이 쓰던 키를 고르면 서로 맞바꾼다 */
  bind(a, i, code) { const old = this.map[a][i]; let from = ''; for (const b in this.map) { const k = this.map[b].indexOf(code); if (k >= 0 && !(b === a && k === i)) { this.map[b][k] = old; from = b; } } this.map[a][i] = code; Store.set('_keys', this.map); return from; },
};
Keys.init();
const Opt = Object.assign({ sfx: 70, bgm: 70, shake: 100, flash: 1, nums: 1 }, Store.get('_opt', {}));
const setOpt = (k, v) => { Opt[k] = v; Store.set('_opt', Opt); if (k === 'sfx' || k === 'bgm') Sound.level(); };
