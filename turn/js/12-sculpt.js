/* 도트 조각 도구: 모양을 찍을 때 색이 아니라 면의 방향과 재질을 적어 두고, 마지막에 한꺼번에 빛을 비춰 6단계 색으로 줄인다.
   겹친 부위의 그늘, 부위 사이의 골, 등 뒤의 달빛 테두리, 색이 있는 외곽선도 그때 들어간다. */
'use strict';
const RAMPS = [null];
/* 어두운 색에서 밝은 색까지 몇 개를 주면 6단계로 고르게 나눈다 */
function ramp(cols, o = {}) { const c = cols.map(v => hex(v)), r = []; for (let i = 0; i < 6; i++) { const t = i / 5 * (c.length - 1), k = Math.min(c.length - 2, Math.floor(t)); r.push(mixc(c[k], c[k + 1], t - k)); } RAMPS.push({ c: r, k: o.metal ? 1.55 : o.soft ? 0.75 : 1, metal: o.metal, ao: o.soft ? 0.45 : 1, out: mixc(r[0], hex('#07060f'), 0.55) }); return RAMPS.length - 1; }
class Sculpt {
  constructor(w, h, ox, oy) {
    this.w = w; this.h = h; this.ox = ox; this.oy = oy; const n = w * h; this.mat = new Uint8Array(n); this.pid = new Uint8Array(n); this.nx = new Float32Array(n); this.ny = new Float32Array(n); this.bias = new Float32Array(n); this.ink = new Uint32Array(n);
    this.cv = mkCanvas(w, h); this.ctx = this.cv.getContext('2d'); this.img = this.ctx.createImageData(w, h); this.buf = new Uint32Array(this.img.data.buffer); this.id = 0;
  }
  clear() { this.mat.fill(0); this.pid.fill(0); this.ink.fill(0); this.bias.fill(0); this.id = 0; return this; }
  part() { this.id++; return this; } // 다음 모양부터 새 부위: 앞 부위 위에 그늘을 떨군다
  put(x, y, m, nx, ny, b = 0) { x = Math.floor(x + this.ox); y = Math.floor(y + this.oy); if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1) return; const i = y * this.w + x; this.mat[i] = m; this.pid[i] = this.id; this.nx[i] = nx; this.ny[i] = ny; this.bias[i] = b; this.ink[i] = 0; }
  dot(x, y, c, w = 1, h = 1) { for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) { const X = Math.floor(x + this.ox) + k, Y = Math.floor(y + this.oy) + j; if (X > 0 && Y > 0 && X < this.w - 1 && Y < this.h - 1) { const i = Y * this.w + X; this.ink[i] = c; if (!this.mat[i]) { this.mat[i] = 1; this.pid[i] = this.id; } } } }
  limb(x0, y0, r0, x1, y1, r1, m, b = 0, smooth = 0) {
    const R = Math.max(r0, r1) + 1, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-6;
    for (let y = Math.floor(Math.min(y0, y1) - R); y <= Math.max(y0, y1) + R; y++) for (let x = Math.floor(Math.min(x0, x1) - R); x <= Math.max(x0, x1) + R; x++) { const px = x + 0.5 - x0, py = y + 0.5 - y0, t = clamp((px * dx + py * dy) / L, 0, 1), ex = px - dx * t, ey = py - dy * t, r = lerp(r0, r1, t); if (ex * ex + ey * ey <= r * r) { const k = smooth ? (ex * dx + ey * dy) / L : 0; this.put(x, y, m, (ex - dx * k) / r, (ey - dy * k) / r, b); } }
  }
  ell(cx, cy, rx, ry, m, o = {}) { const a = o.a || 0, c = Math.cos(a), s = Math.sin(a), R = Math.max(rx, ry) + 1; for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * c + dy * s) / rx, v = (dy * c - dx * s) / ry; if (u * u + v * v <= 1 && !(o.top !== undefined && v > o.top)) this.put(x, y, m, u * c - v * s, v * c + u * s, o.b || 0); } }
  /* 매끈한 곡선을 따라 굵기가 변하는 끈: 머리 다발, 목도리 */
  strand(p, r0, r1, m, b = 0) { for (let i = 0; i < p.length - 1; i++) { const n = p.length - 1, f = t => (r1 >= r0 ? lerp(r0, r1, t) : lerp(r0, r1, t * t)); this.limb(p[i][0], p[i][1], f(i / n), p[i + 1][0], p[i + 1][1], f((i + 1) / n), m, b, 1); } }
  /* 끝이 뾰족한 다발 하나: 뿌리 → 휜 점 → 끝 */
  lock(x0, y0, x1, y1, x2, y2, r, m, b = 0) { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; p.push([u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2]); } for (let i = 0; i < 8; i++) this.limb(p[i][0], p[i][1], Math.max(0.5, r * (1 - Math.pow(i / 8, 1.7))), p[i + 1][0], p[i + 1][1], Math.max(0.45, r * (1 - Math.pow((i + 1) / 8, 1.7))), m, b, 1); }
  /* 다각형. n: 점마다 면의 방향을 돌려주는 함수(없으면 가운데가 볼록) */
  poly(p, m, n, b = 0) {
    let y0 = 1e9, y1 = -1e9; for (const q of p) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    for (let y = Math.floor(y0); y <= y1; y++) { const xs = [], yc = y + 0.5; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length]; if ((a[1] <= yc) !== (c[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (c[1] - a[1]) * (c[0] - a[0])); } xs.sort((a, c) => a - c);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) { const u = (x + 0.5 - (xs[k] + xs[k + 1]) / 2) / ((xs[k + 1] - xs[k]) / 2 || 1), v = (y - y0) / (y1 - y0 || 1) * 2 - 1, q = n ? n(u, v, x, y) : [u * 0.75, v * 0.45]; if (q) this.put(x, y, q[3] || m, q[0], q[1], (q[2] || 0) + b); } }
  }
  /* 드리운 천: 위 가운데와 폭에서 아래 가운데와 폭으로. 주름은 아래로 갈수록 깊다 */
  drape(x0, y0, w0, x1, y1, w1, m, o = {}) {
    const n = Math.max(1, Math.ceil(y1 - y0 + (o.hem || 0))), H = y1 - y0, F = o.folds || 5, ph = o.ph || 0;
    for (let i = 0; i <= n; i++) { const t = Math.min(1.15, i / H), c = lerp(x0, x1, Math.pow(t, o.curve || 1.4)), w = lerp(w0, w1, Math.pow(t, o.flare || 0.8)), a = o.from === undefined ? -1 : o.from, z = o.to === undefined ? 1 : o.to;
      for (let x = Math.floor(c - w); x < c + w; x++) { const u = (x + 0.5 - c) / (w || 1); if (u < a || u > z) continue; const f = u * F + ph + Math.sin(t * 2 + ph) * 0.4, edge = 1 + (o.hem ? (Math.abs(((f * 0.8 + 50) % 2) - 1) - 0.6) * o.hem / H : 0) - (o.torn ? (Math.sin(x * 1.9 + 3) * 0.5 + Math.sin(x * 0.7) * 0.5) * o.torn / H : 0); if (t > edge) continue;
        const k = Math.min(1, t * 1.6 + 0.15) * (o.deep || 0.75), tr = o.trim && t > edge - o.tw / H; this.put(x, y0 + i, tr ? o.trim : m, clamp(u * 0.6 + Math.cos(f * Math.PI) * k * 0.7, -0.96, 0.96), 0.12 - t * 0.2, (o.b || 0) - (Math.sin(f * Math.PI) < -0.72 && t > 0.2 ? 0.9 : 0)); } }
  }
  /* 날: 자루 끝에서 각도 a로 뻗는다. 위아래 두 면과 가운데 홈 */
  blade(x, y, a, len, w, m, o = {}) { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i <= len * 1.6; i++) { const t = i / (len * 1.6), W = (t > 0.84 ? (1 - t) / 0.16 : 1) * w * (o.taper ? 1 - t * o.taper : 1); for (let j = -W; j <= W; j += 0.5) { const e = W - Math.abs(j); this.put(x + c * t * len - s * j, y + s * t * len + c * j, e < 0.8 && o.edge ? o.edge : m, 0, 0, j < -0.3 ? 1.5 : Math.abs(j) <= 0.3 && t < 0.7 ? -1.6 : -0.3); } } }
  finish(o = {}) {
    const { w, h, mat, pid, nx, ny, bias, ink, buf } = this, lx = 0.42, ly = -0.68, lz = 0.6, rim = o.rim || hex('#a9c6ff'), rk = o.rimK === undefined ? 0.55 : o.rimK; buf.fill(0);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, m = mat[i];
      if (!m) { let q = mat[i - w] || mat[i + 1] || mat[i - 1] || mat[i + w]; if (q) { if (o.out) buf[i] = o.out; else buf[i] = RAMPS[q].out; } continue; }
      if (ink[i]) { buf[i] = ink[i]; continue; }
      const R = RAMPS[m], p = pid[i], X = nx[i], Y = ny[i], nz = Math.sqrt(Math.max(0, 1 - X * X - Y * Y)); let d = X * lx + Y * ly + nz * lz, t = 2.35 + (d - 0.38) * 3.7 * R.k + bias[i];
      if (R.metal) { if (d > 0.93) t += 1; else if (d < 0.1 && d > -0.22) t += 0.9; } // 쇠에 되비친 빛
      if (pid[i + 1 - w] > p || pid[i + 2 - 2 * w] > p) t -= 1.3 * R.ao; else if (pid[i - w] > p || pid[i + 1] > p) t -= 0.8 * R.ao; // 위에 겹친 부위의 그늘
      if ((pid[i + w] > p && mat[i + w]) || (pid[i - 1] > p && mat[i - 1])) t -= 1.1; // 부위 사이의 골
      let c = R.c[clamp(Math.round(t), 0, 5)]; if (rk && (!mat[i - 1] || !mat[i - w]) && !(mat[i - 1] && ny[i] > 0.2)) c = mixc(c, rim, !mat[i - 1] && !mat[i - w] ? rk : rk * 0.62); buf[i] = c;
    }
    return this;
  }
  tint(c, k) { const b = this.buf; for (let i = 0; i < b.length; i++) if (b[i]) b[i] = k >= 1 ? c : mixc(b[i], c, k); return this; }
  show() { this.ctx.putImageData(this.img, 0, 0); return this.cv; }
}
