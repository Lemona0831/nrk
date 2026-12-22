/* 나락의 심연 턴제판: 마검사. 그려 둔 도트 낱장(21-blade-sheet.js)을 상태에 맞춰 넘긴다. 그림은 왼쪽을 보고, 다른 인물처럼 오른쪽을 보게 뒤집어 담는다. */
'use strict';
const Blade = {
  crouch: 0.14, // 돌진 앞에 몸을 낮추는 시간(초)
  hit: { slash: 0.27, rise: 0.23, thrust: 0.28 }, // 칼이 닿는 때(초)
  kind: (id, i) => (id === 'b_exec' ? 'thrust' : i % 2 ? 'rise' : 'slash'),
  load() {
    const S = BLADE_SHEET, raw = atob(S.data), pal = [0, ...S.pal.map(c => hex(c))]; let p = 0; const at = () => raw.charCodeAt(p++);
    this.frames = Array.from({ length: S.n }, () => { const f = new Uint32Array(S.w * S.h), x0 = at(), y0 = at(), w = at(), n = w * at(); for (let i = 0; i < n;) { const c = pal[at()]; for (let k = at(); k--; i++) if (c) f[(y0 + (i / w | 0)) * S.w + S.w - 1 - x0 - i % w] = c; } return f; });
    BOX.blade = [S.w, S.h, S.w - S.ox, S.oy];
  },
  /* 이름 붙은 동작의 t초째 낱장 */
  frame(name, t) { const c = BLADE_SHEET.clips[name], sum = c.ms.reduce((a, b) => a + b, 0); let ms = t * 1000; if (c.loop) ms %= sum; let i = 0; while (i < c.ms.length - 1 && ms >= c.ms[i]) ms -= c.ms[i++]; return c.at + i; },
  len: name => BLADE_SHEET.clips[name].ms.reduce((a, b) => a + b, 0) / 1000,
  /* p: Puppet, v: 이번 장에 나아간 거리(픽셀, 뒤로 가면 음수) */
  pick(p, v, dt) {
    const s = p.s, t = p.t, go = Math.abs(v) > 1.5;
    if (s === 'run' && p.lunge) return t < this.crouch ? this.frame('crouch', t) : this.frame('dash', t);
    if (s === 'atk') return this.frame(p.kind || 'slash', t);
    p.fell = s === 'down' ? (p.fell || 0) + dt : 0; if (p.fell) return this.frame('down', p.fell); // 쓰러진 채로 라운드가 바뀌어도 다시 넘어지지 않는다
    if (s === 'hurt' || s === 'guard' || s === 'cast' || s === 'win') { p.step = ''; return this.frame(s, t); }
    // 걸음: 달리다 멈추면 미끄러지고, 뒤로 뛰면 내려앉는다
    p.far = v < 0 && s !== 'run' ? (p.far || 0) - v : 0; const step = go && s === 'run' ? 'run' : p.far > 26 ? 'hop' : p.step === 'run' ? 'skid' : p.step === 'hop' ? 'land' : p.step; if (step !== p.step) { p.step = step; p.stepT = 0; } else p.stepT += dt;
    if ((step === 'skid' || step === 'land') && p.stepT >= this.len(step)) p.step = ''; return p.step ? this.frame(p.step, p.stepT) : this.frame('idle', p.w * 3);
  },
  draw(p, dt, px) { const v = px - (p.px === undefined ? px : p.px), S = p.S; p.px = px; S.buf.set(this.frames[this.pick(p, v, dt)]); if (p.flash > 0) S.tint(p.flashC || WHITE, 0.85); return S.show(); },
};
Blade.load();
