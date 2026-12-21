/* 나락의 심연 액션판: 픽셀 그리기 도구. 그림 파일 없이 낮은 해상도 버퍼에 점을 직접 찍는다. */
'use strict';
const hex = (h, a = 255) => ((a << 24) | (parseInt(h.slice(5, 7), 16) << 16) | (parseInt(h.slice(3, 5), 16) << 8) | parseInt(h.slice(1, 3), 16)) >>> 0;
const mat = (...c) => c.map(h => hex(h)); // 재질: [어두움, 기본, 밝음]
const mixc = (a, b, t) => {
  const m = s => Math.round(((a >>> s) & 255) * (1 - t) + ((b >>> s) & 255) * t);
  return ((255 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0;
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rad = d => d * Math.PI / 180;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const mkRng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

class Raster {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.cv = mkCanvas(w, h); this.ctx = this.cv.getContext('2d');
    this.img = this.ctx.createImageData(w, h);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.tmp = new Uint32Array(w * h);
    this.lx = 0.45; this.ly = -0.9; // 빛이 오는 방향
  }
  clear() { this.buf.fill(0); return this; }
  px(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.buf[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.buf[y * this.w + x] : 0; }
  rect(x, y, w, h, c) { for (let j = Math.max(0, y | 0); j < Math.min(this.h, (y + h) | 0); j++) for (let i = Math.max(0, x | 0); i < Math.min(this.w, (x + w) | 0); i++) this.buf[j * this.w + i] = c; }
  erase(x, y, w, h) { this.rect(x, y, w, h, 0); }
  tone(m, nx, ny) { if (typeof m === 'number') return m; const d = nx * this.lx + ny * this.ly; return d > 0.42 ? m[2] : d < -0.3 ? m[0] : m[1]; }
  /* 끝마다 굵기가 다른 팔다리 */
  limb(x0, y0, r0, x1, y1, r1, m) {
    const R = Math.max(r0, r1) + 1, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-6;
    for (let y = Math.floor(Math.min(y0, y1) - R); y <= Math.max(y0, y1) + R; y++) for (let x = Math.floor(Math.min(x0, x1) - R); x <= Math.max(x0, x1) + R; x++) {
      const px = x + 0.5 - x0, py = y + 0.5 - y0, t = clamp((px * dx + py * dy) / L, 0, 1), ex = px - dx * t, ey = py - dy * t, r = lerp(r0, r1, t), d = Math.hypot(ex, ey);
      if (d <= r) this.px(x, y, this.tone(m, ex / r, ey / r));
    }
  }
  ell(cx, cy, rx, ry, m) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny <= 1) this.px(x, y, this.tone(m, nx, ny));
    }
  }
  ring(cx, cy, r, w, m) {
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= r && d > r - w) this.px(x, y, this.tone(m, (x - cx) / r, (y - cy) / r));
    }
  }
  poly(p, c) { // [x, y, x, y, ...]
    let y0 = 1e9, y1 = -1e9; for (let i = 1; i < p.length; i += 2) { y0 = Math.min(y0, p[i]); y1 = Math.max(y1, p[i]); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, y1); y++) {
      const xs = [], yc = y + 0.5;
      for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, a = p[i + 1], b = p[j + 1]; if ((a <= yc) !== (b <= yc)) xs.push(p[i] + (yc - a) / (b - a) * (p[j] - p[i])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.px(x, y, typeof c === 'function' ? c(x, y) : c);
    }
  }
  /* 옷자락: 위에서 아래로 넓어지는 천, 주름과 빛 */
  cloth(x0, y0, w0, x1, y1, w1, m, o = {}) {
    const n = Math.max(1, Math.round(y1 - y0)), ph = o.ph || 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, c = lerp(x0, x1, Math.pow(t, o.curve || 1.3)), w = lerp(w0, w1, Math.pow(t, o.flare || 0.8));
      for (let x = Math.round(c - w); x <= Math.round(c + w); x++) {
        const u = (x - c) / (w || 1), f = Math.sin(u * (o.folds || 5) + ph + t * 1.5);
        if (o.torn && t > 0.86 && Math.sin(x * 2.1 + ph * 0.6) > 1.5 - (t - 0.86) * 9) continue;
        this.px(x, y0 + i, u > 0.62 ? m[2] : u < -0.45 || (f < -0.72 && t > 0.25) ? m[0] : m[1]);
      }
    }
  }
  /* 바깥 테두리와 위쪽 빛 */
  finish(out, rim, k = 0.5) {
    const { w, h, buf, tmp } = this; tmp.set(buf);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (tmp[i]) { if (rim && y > 0 && !tmp[i - w]) buf[i] = mixc(tmp[i], rim, k); }
      else if (out && ((x > 0 && tmp[i - 1]) || (x < w - 1 && tmp[i + 1]) || (y > 0 && tmp[i - w]) || (y < h - 1 && tmp[i + w]))) buf[i] = out;
    }
    return this;
  }
  tint(c, k) { const b = this.buf; for (let i = 0; i < b.length; i++) if (b[i]) b[i] = k >= 1 ? c : mixc(b[i], c, k); return this; }
  put() { this.ctx.putImageData(this.img, 0, 0); return this.cv; }
}

/* 두 마디 팔다리의 관절 자리 */
function ik(x0, y0, x1, y1, a, b, side) {
  let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 0.001; const m = a + b - 0.05;
  if (d > m) { x1 = x0 + dx / d * m; y1 = y0 + dy / d * m; dx = x1 - x0; dy = y1 - y0; d = m; }
  const q = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - q * q));
  return [x0 + dx * q / d - dy * h / d * side, y0 + dy * q / d + dx * h / d * side, x1, y1];
}
/* 자세 사이 섞기 */
function mixPose(a, b, t) { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], t)) : lerp(a[k], b[k], t); return o; }
function keyPose(keys, t) {
  let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
  if (i >= keys.length - 1) return keys[keys.length - 1][1];
  const u = clamp((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]), 0, 1);
  return mixPose(keys[i][1], keys[i + 1][1], 1 - (1 - u) * (1 - u));
}
