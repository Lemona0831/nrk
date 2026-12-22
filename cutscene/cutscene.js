/* 컷신: 그림 한 장을 세 겹(배경 · 마검사 · 수도원장)으로 나눠 카메라, 불빛, 안개, 재를 입힌다.
   쓰는 법: 이 파일을 불러온 뒤 `await Cutscene.play('abbot')`. 자세한 것은 README.md */
'use strict';
const Cutscene = (() => {
  const BASE = new URL('.', document.currentScript.src).href;
  const SCENES = {
    abbot: {
      dir: 'abbot/', w: 1216, h: 832, name: '검은 수도원장', place: '저주받은 수도원',
      hero: [137, 358, 365, 447], boss: [647, 47, 271, 544], // 겹 그림이 놓이는 자리 [x, y, w, h]
      // 장면: d 길이(초), a → b 카메라 [가운데 x, 가운데 y, 보이는 높이], line 대사 [나오는 때, 글], bell 종이 울리는 때, dim 촛불이 잦아드는 정도
      shots: [
        { d: 3.6, a: [420, 700, 230], b: [330, 455, 290], dim: 0 },
        { d: 3.6, a: [780, 500, 270], b: [762, 163, 268], dim: 0.35, line: [0.9, '또 한 명이 내려왔구나.'] },
        { d: 2.8, a: [752, 150, 215], b: [748, 128, 180], dim: 0.92, line: [0.6, '무릎 꿇어라.'], bell: 0.05 },
        { d: 4.6, a: [640, 430, 560], b: [600, 392, 684], tallX: 560, ease: 'out', dim: 0, bell: 0, hit: 1, title: 0.5 },
      ],
    },
  };
  const CSS = `
@font-face{font-family:"Cutscene Song";src:url("${BASE}SongMyung.woff2") format("woff2");font-display:swap}
.cutsc{position:fixed;inset:0;z-index:9999;background:#000;overflow:hidden;color:#f3eee6;font-family:"Cutscene Song",serif;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;outline:0}
.cutsc canvas{position:absolute;inset:0;margin:auto;display:block}
.cutsc p{position:absolute;left:0;right:0;margin:0;padding:0 24px;text-align:center;opacity:0;word-break:keep-all;text-shadow:0 0 14px #000,0 1px 3px #000,0 0 40px #000}
.cutsc .cs-line{bottom:max(9%,calc(28px + env(safe-area-inset-bottom)));font-size:clamp(23px,3.1vmin + 8px,44px);line-height:1.4}
.cutsc .cs-name{bottom:max(9%,calc(28px + env(safe-area-inset-bottom)));font-size:clamp(36px,9vmin,104px);line-height:1.1}
.cutsc .cs-name small{display:block;font-size:max(.3em,17px);letter-spacing:.06em;margin-bottom:.4em;color:#e2dcea}
.cutsc button{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));min-width:44px;min-height:44px;padding:0 16px;border:0;background:none;color:#f3eee6;opacity:.75;font:18px "Cutscene Song",serif;text-shadow:0 0 6px #000,0 0 2px #000;cursor:pointer}
.cutsc button:hover,.cutsc button:focus-visible{opacity:1;text-decoration:underline;text-underline-offset:5px;outline:0}`;

  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;
uniform sampler2D bg,hero,boss,light,mask,noise;uniform vec2 span,cam,img;uniform vec4 heroR,bossR;uniform float t,dim,fade,flash;
vec4 lay(sampler2D s,vec4 r,vec2 p){vec2 u=(p-r.xy)/r.zw;vec2 q=step(vec2(0.),u)*step(u,vec2(1.));return texture2D(s,u)*q.x*q.y;}
float n(vec2 p){return texture2D(noise,p).r;}
float fog(vec2 p,float s){vec2 q=p/900.;float a=n(q+vec2(t*.010*s,t*.003)),b=n(q*2.3+vec2(-t*.013*s,t*.006)+a*.12);return smoothstep(.36,.78,a*.6+b*.4);}
float dust(vec2 p,float c,float sp,float r,float id){ // 떨어지는 재
  p+=vec2(sin(t*.5+p.y*.012+id)*14.-t*sp*.5,-t*sp);vec2 g=floor(p/c),f=fract(p/c)-.5;float h=fract(sin(dot(g,vec2(127.1,311.7))+id)*43758.5453);
  vec2 o=(vec2(h,fract(h*57.31))-.5)*.7;float d=length((f-o)*c*vec2(1.,1.+h*.8));return step(.45,h)*smoothstep(r,r*.25,d)*(.35+.65*fract(h*91.7))*(.6+.4*sin(t*(1.+h*3.)+h*40.));}
void main(){
  vec2 p=cam+(v-.5)*span,off=(cam-img*.5),e=v-.5;
  float fl=smoothstep(540.,840.,p.y)*.13;             // 바닥은 앞으로 올수록 크게 움직인다
  float side=(1.-smoothstep(0.,330.,p.x)+smoothstep(1000.,1216.,p.x))*.03;
  vec2 b=p+off*vec2(fl+side,fl*.35);
  float fm=texture2D(mask,b/img).r;
  b.x+=fm*(sin(t*9.+b.x*.05)+.6*sin(t*17.+b.x*.09))*1.5;b.y+=fm*sin(t*12.+b.x*.07)*1.2; // 불꽃
  vec3 c=texture2D(bg,b/img).rgb;
  vec3 g=vec3(.5+.5*n(vec2(t*.23,.13)),.5+.5*n(vec2(t*.29,.47)),.5+.5*n(vec2(t*.19,.81)));g=.35+1.1*(g-.5)*2.;
  float lm=dot(texture2D(light,b/img).rgb,g),la=dot(texture2D(light,b/img).rgb,vec3(1.));
  vec3 warm=vec3(1.,.56,.24);
  c*=1.-dim*.45*(1.-la*.3);c=mix(c,c*vec3(.35,.4,.62),dim*min(la*1.5,1.));
  c+=warm*lm*.42*(1.-dim*.96);
  float moon=exp(-dot(b-vec2(893.,398.),b-vec2(893.,398.))/9000.);c+=vec3(.35,.5,.75)*moon*(.13+.07*sin(t*.8));
  float f1=fog(p+off*.05,1.);float low=smoothstep(330.,620.,p.y);
  c=mix(c,vec3(.50,.53,.70)*(1.-dim*.5),f1*low*.30);
  vec2 bp=p+off*.035;bp.x+=sin(t*.9+bp.y*.012)*smoothstep(280.,560.,bp.y)*1.8; // 수도원장: 옷자락만 아주 조금
  vec4 o=lay(boss,bossR,bp);o.rgb*=1.-dim*.30;c=c*(1.-o.a)+o.rgb;
  c=mix(c,vec3(.52,.55,.72)*(1.-dim*.5),fog(p*1.2+off*.09+300.,-1.6)*smoothstep(400.,600.,p.y)*(1.-smoothstep(690.,800.,p.y))*.50);
  vec2 hp=p+off*vec2(.115,.045);vec2 hm=texture2D(mask,hp/img).gb;                 // 마검사: 목도리와 코트 자락
  hp.y+=hm.x*(sin(t*3.1+hp.x*.035)*5.+sin(t*5.3+hp.x*.06)*2.)+hm.y*sin(t*2.1+hp.x*.028)*4.5;hp.x+=hm.x*sin(t*2.3+hp.y*.03)*2.+hm.y*sin(t*1.7+hp.y*.02)*2.5;
  vec4 h=lay(hero,heroR,hp);h.rgb*=1.-dim*.45;h.rgb+=warm*h.a*texture2D(light,hp/img).r*g.x*.10*(1.-dim);c=c*(1.-h.a)+h.rgb;
  c=mix(c,vec3(.44,.45,.60)*(1.-dim*.6),fog(p*.8+off*.3+700.,2.4)*smoothstep(600.,860.,p.y)*.34);
  float ash=dust(p+off*.10,64.,11.,1.7,1.)*.55+dust(p+off*.22,120.,19.,2.6,5.)*.6+dust(p+off*.45,230.,34.,4.6,9.)*.35;
  float ember=dust(vec2(p.x,-p.y)+vec2(off.x*.2,0.),150.,26.,1.9,17.)*smoothstep(420.,700.,p.y);
  c+=vec3(.72,.74,.84)*ash*(1.-dim*.4)+vec3(1.,.45,.15)*ember*(1.-dim);
  c*=1.-smoothstep(.25,.95,length(e*vec2(1.05,1.1)))*.75;
  c*=1.-smoothstep(.24,.5,e.y)*.55;
  c+=vec3(.62,.68,.9)*flash;
  gl_FragColor=vec4(c*fade,1.);}`;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cache = {};
  let live = null;

  // 그림을 한 번만 받는다. Cutscene.files에 넣어 둔 주소(data: 등)가 있으면 그것을 쓴다
  function preload(id) {
    const S = SCENES[id]; if (!S) return Promise.reject(new Error('없는 컷신: ' + id));
    if (!document.getElementById('cutsc-css')) { const s = document.createElement('style'); s.id = 'cutsc-css'; s.textContent = CSS; document.head.append(s); }
    if (!cache[id]) {
      const img = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('그림을 받지 못함: ' + f)); i.src = api.files[S.dir + f] || BASE + S.dir + f; });
      cache[id] = Promise.all(['bg.webp', 'hero.webp', 'abbot.webp', 'light.png', 'mask.png'].map(img));
      cache[id].catch(() => { delete cache[id]; });
      if (document.fonts) document.fonts.load('40px "Cutscene Song"', '검').catch(() => {});
    }
    return cache[id];
  }

  function noiseTile() { // 이어 붙는 잡음 한 장: 안개와 불빛 흔들림에 쓴다
    const N = 256, px = new Uint8Array(N * N * 4), sum = new Float32Array(N * N); let amp = 0.5, seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let c = 4; c <= 64; c *= 2, amp *= 0.55) { const g = Array.from({ length: c * c }, rnd); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * c, v = y / N * c, i = u | 0, j = v | 0, a = smooth(0, 1, u - i), b = smooth(0, 1, v - j), G = (p, q) => g[(q % c) * c + p % c]; sum[y * N + x] += amp * mix(mix(G(i, j), G(i + 1, j), a), mix(G(i, j + 1), G(i + 1, j + 1), a), b); } }
    let lo = 9, hi = 0; for (const s of sum) { lo = Math.min(lo, s); hi = Math.max(hi, s); }
    for (let i = 0; i < N * N; i++) { px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = (sum[i] - lo) / (hi - lo) * 255; px[i * 4 + 3] = 255; }
    return px;
  }

  function glPainter(cv, S, im) {
    const at = { alpha: false, antialias: false }, gl = cv.getContext('webgl2', at) || cv.getContext('webgl', at); if (!gl) return null;
    const two = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    const P = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(P, s); }
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P) || 'shader');
    gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const la = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(P, n), u = {}; for (const n of ['span', 'cam', 't', 'dim', 'fade', 'flash']) u[n] = U(n);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    ['bg', 'hero', 'boss', 'light', 'mask', 'noise'].forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      const rep = n === 'noise', mip = two && i < 3;
      if (rep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTile()); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im[i]);
      for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(U(n), i);
    });
    gl.uniform2f(U('img'), S.w, S.h); gl.uniform4fv(U('heroR'), S.hero); gl.uniform4fv(U('bossR'), S.boss);
    return {
      draw(q) { gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u.span, q.w, q.h); gl.uniform2f(u.cam, q.x, q.y); gl.uniform1f(u.t, q.t); gl.uniform1f(u.dim, q.dim); gl.uniform1f(u.fade, q.fade); gl.uniform1f(u.flash, q.flash); gl.drawArrays(gl.TRIANGLES, 0, 3); },
      free() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
  }
  function flatPainter(cv, S, im) { // WebGL이 없으면 카메라만 움직인다
    const c = cv.getContext('2d');
    return { free() {}, draw(q) { const k = cv.width / q.w, at = (i, r, m) => c.drawImage(i, (r[0] - (q.x - S.w / 2) * m - q.x + q.w / 2) * k, (r[1] - q.y + q.h / 2) * k, r[2] * k, r[3] * k); c.globalAlpha = 1; at(im[0], [0, 0, S.w, S.h], 0); at(im[2], S.boss, 0.035); at(im[1], S.hero, 0.115); c.fillStyle = '#000'; c.globalAlpha = clamp(1 - q.fade * (1 - q.dim * 0.4), 0, 1); c.fillRect(0, 0, cv.width, cv.height); } };
  }

  function sound(vol) { // 종소리와 바람. 소리 파일 없이 만든다
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC || !(vol > 0)) return null;
    let a; try { a = new AC(); } catch (e) { return null; }
    if (a.state === 'suspended') a.resume().catch(() => {});
    const out = a.createGain(); out.gain.value = vol; out.connect(a.destination);
    const len = a.sampleRate * 4, nb = a.createBuffer(1, len, a.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const wind = a.createBufferSource(), lp = a.createBiquadFilter(), wg = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
    wind.buffer = nb; wind.loop = true; lp.type = 'bandpass'; lp.frequency.value = 260; lp.Q.value = 1.2; wg.gain.value = 0; wg.gain.linearRampToValueAtTime(0.22, a.currentTime + 1.5); lfo.frequency.value = 0.17; lg.gain.value = 110; lfo.connect(lg).connect(lp.frequency); wind.connect(lp).connect(wg).connect(out); wind.start(); lfo.start();
    return {
      bell(big) {
        const t = a.currentTime, f = big ? 82 : 110;
        for (const [m, g, s] of [[0.5, 0.5, 6], [1, 0.42, 5], [1.19, 0.26, 3.6], [1.5, 0.18, 3], [2, 0.24, 2.4], [2.52, 0.12, 1.6], [3.01, 0.09, 1.1], [4.17, 0.06, 0.7]]) { const o = a.createOscillator(), e = a.createGain(); o.frequency.value = f * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * 0.5, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0004, t + s); o.connect(e).connect(out); o.start(t); o.stop(t + s); }
        if (big) { const o = a.createOscillator(), e = a.createGain(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.7); e.gain.setValueAtTime(0.8, t); e.gain.exponentialRampToValueAtTime(0.001, t + 1.1); o.connect(e).connect(out); o.start(t); o.stop(t + 1.2); }
      },
      end() { out.gain.setTargetAtTime(0, a.currentTime, 0.25); setTimeout(() => a.close().catch(() => {}), 1400); },
    };
  }

  async function play(id, o = {}) {
    if (live) live.finish(true);
    let im; const S = SCENES[id];
    try { im = await Promise.race([preload(id), new Promise((_, no) => setTimeout(() => no(new Error('컷신을 받는 데 오래 걸려 건너뜀')), o.wait || 6000))]); } catch (e) { console.warn(e.message); return { skipped: true, error: e.message }; } // 못 받아도 게임은 이어진다
    const shots = o.short ? S.shots.slice(-1) : S.shots, start = []; let total = 0; for (const s of shots) { start.push(total); total += s.d; }
    const box = document.createElement('div'); box.className = 'cutsc'; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', S.name + ' 등장');
    const line = document.createElement('p'), name = document.createElement('p'), place = document.createElement('small'), skip = document.createElement('button');
    line.className = 'cs-line'; line.setAttribute('aria-live', 'polite'); name.className = 'cs-name'; place.textContent = S.place; name.append(place, o.name || S.name); skip.type = 'button'; skip.textContent = '건너뛰기';
    let cv = document.createElement('canvas'), pt = null;
    try { pt = glPainter(cv, S, im); } catch (e) { console.warn('컷신을 단순하게 보여 줌:', e.message); }
    if (!pt) { cv = document.createElement('canvas'); pt = flatPainter(cv, S, im); }
    box.append(cv, line, name, skip); (o.parent || document.body).append(box); const before = document.activeElement; box.focus({ preventScroll: true });

    const slow = calm(), au = o.volume === 0 ? null : sound(o.volume == null ? 0.6 : o.volume);
    let t = 0, idx = -1, rang = -1, q = 1, last = 0, raf = 0, slowN = 0, pad = true, done = false, resolve; const ended = new Promise(r => { resolve = r; });
    const lineOf = i => (o.lines && o.lines[S.shots.indexOf(shots[i])]) || (shots[i].line && shots[i].line[1]) || '';
    function draw() {
      const i = Math.max(0, start.findLastIndex ? start.findLastIndex(s => t >= s) : start.filter(s => t >= s).length - 1), s = shots[i], u = t - start[i], k = clamp(u / s.d, 0, 1), end = i === shots.length - 1;
      if (i !== idx) { idx = i; line.textContent = ''; }
      if (s.bell != null && u >= s.bell && rang < i) { rang = i; if (au) au.bell(s.hit); }
      // 화면: 세로 휴대폰에서는 4:5 그림 위아래를 검게 둔다
      const W = box.clientWidth || 1, H = box.clientHeight || 1, w = Math.min(W, H * 2.2), h = Math.min(H, w / 0.8), dpr = Math.min(window.devicePixelRatio || 1, 2) * q, r = Math.min(1, 1920 / (w * dpr)) * dpr, cw = Math.round(w * r), ch = Math.round(h * r);
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } cv.style.width = w + 'px'; cv.style.height = h + 'px';
      const asp = w / h, bx = asp < 1.2 && s.tallX || s.b[0], e = s.ease === 'out' ? 1 - Math.pow(1 - k, 4) : slow ? 1 : k * k * (3 - 2 * k) * 0.8 + k * 0.2, tall = asp < 1.2 ? 1.35 : 1;
      let vh = Math.min(mix(s.a[2], s.b[2], e) * tall, S.h - 8, (S.w - 8) / asp), vw = vh * asp, hit = s.hit && !slow ? Math.exp(-u * 5) : 0;
      let x = clamp(mix(s.a[0], bx, e) + Math.sin(t * 0.7) * 2, vw / 2 + 2, S.w - vw / 2 - 2) + Math.sin(u * 61) * 7 * hit, y = clamp(mix(s.a[1], s.b[1], e) + Math.sin(t * 0.9) * 1.5, vh / 2 + 2, S.h - vh / 2 - 2) + Math.cos(u * 53) * 6 * hit;
      const prev = i ? shots[i - 1].dim : 0, dim = mix(prev, s.dim, smooth(0, s.dim > prev ? 0.7 : 0.15, u));
      const fade = Math.min(i && !s.hit ? smooth(0, 0.3, u) : i ? 1 : smooth(0, o.short ? 0.25 : 1.3, u), end ? 1 - smooth(s.d - 0.8, s.d - 0.05, u) : s.hit ? 1 : 1 - smooth(s.d - (shots[i + 1].hit ? 0.06 : 0.25), s.d, u));
      pt.draw({ x, y, w: vw, h: vh, t: t + 20, dim, fade, flash: s.hit ? Math.exp(-u * 7) * (slow ? 0 : 0.42) : 0 });
      if (s.line && u >= s.line[0] && !line.textContent) line.textContent = lineOf(i);
      line.style.opacity = s.line ? smooth(s.line[0], s.line[0] + 0.45, u) * (1 - smooth(s.d - 0.35, s.d - 0.05, u)) : 0;
      const n = s.title != null ? smooth(s.title, s.title + 0.6, u) : 0; name.style.opacity = n * (end ? 1 - smooth(s.d - 0.8, s.d - 0.1, u) : 1); name.style.letterSpacing = slow ? '0' : mix(0.22, 0.04, s.title != null ? 1 - Math.pow(1 - clamp((u - s.title) / 2, 0, 1), 3) : 0) + 'em';
    }
    function next() { if (idx + 1 < shots.length) { t = start[idx + 1]; draw(); } else finish(true); }
    function finish(skipped) {
      if (done) return; done = true; live = null; cancelAnimationFrame(raf); removeEventListener('keydown', key, true); if (au) au.end(); pt.free();
      box.remove(); if (before && before.isConnected && before.focus) before.focus({ preventScroll: true }); resolve({ skipped: !!skipped });
    }
    function key(e) { // 게임이 같은 키를 받지 않게 막는다
      if (e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.code === 'Tab') return; e.preventDefault(); if (e.repeat) return;
      if (e.code === 'Escape' || (document.activeElement === skip && (e.code === 'Enter' || e.code === 'Space'))) finish(true); else if (/^(Enter|Space|Key[JKLZX])$/.test(e.code)) next();
    }
    function gamepad() { const g = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null, b = g ? g.buttons : [], on = b[0] && b[0].pressed, st = b[9] && b[9].pressed; if ((on || st) && !pad) { if (st) finish(true); else next(); } pad = !!(on || st); }
    addEventListener('keydown', key, true); skip.onclick = e => { e.stopPropagation(); finish(true); }; box.onclick = next;
    for (const n of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup']) box.addEventListener(n, e => e.stopPropagation(), { passive: true });
    live = { finish, seek(v) { cancelAnimationFrame(raf); t = v; draw(); }, total, canvas: cv };
    const loop = now => {
      if (done) return; const dt = last ? (now - last) / 1000 : 0; last = now; t += Math.min(dt, 0.1);
      if (dt > 0.03 && dt < 0.5) { if (++slowN > 20 && q > 0.45) { q *= 0.75; slowN = 0; } } else if (slowN > 0) slowN -= 0.5; // 느린 기기에서는 해상도를 낮춘다
      if (t >= total) return finish(false); gamepad(); if (done) return; draw(); raf = requestAnimationFrame(loop);
    };
    draw(); raf = requestAnimationFrame(loop);
    return ended;
  }
  const api = { play, preload, scenes: SCENES, files: {}, get live() { return live; }, stop() { if (live) live.finish(true); } };
  return api;
})();
