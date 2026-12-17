'use strict';
/* ===== 전투 화면 배치 (0.9.0 덜어내기 1단계) =====
   전투 화면의 모듈(HUD_MODS)을 구역(top1 · top2 · mid · bot)에 정해진 순서로 놓는다.
   예전의 목록 편집기 · 화면에서 편집 · 자유 캔버스 · 배열 칸 · HUD 리모콘은 뺐다(docs/제안/시스템-덜어내기 1단계).
   표시 묶음(간단 · 보통 · 자세히)만 고르고, 휴대폰(폭 719px 이하)과 PC는 같은 묶음을 각자의 처음 배치로 그린다.
   옛 저장본의 G.data.hud.lay · fr · md · slots는 읽지 않고 남겨 둔다(지우지 않는다). */
const HUD_ZONES = ['top1', 'top2', 'mid', 'bot'];
const HUD_PHONE_MAX = 719;
const HUD_DEV_N = { ph: '휴대폰', pc: 'PC' };
const hudModDef = id => HUD_MODS.find(m => m.id === id);
function hudDev() { return typeof window !== 'undefined' && window.innerWidth <= HUD_PHONE_MAX ? 'ph' : 'pc'; }
function hudLayFor() {
  const z = {}; HUD_ZONES.forEach(k => { z[k] = []; });
  HUD_MODS.forEach(m => z[m.z].push(m.id));
  return { z, s: {}, off: [] };
}
function hudLayJson(dev) { return JSON.stringify(hudLayFor(dev || hudDev())); }
/* 전투 화면: 구역마다 모듈을 놓는다. 읽는 글(.sr)만 있는 모듈은 구역 끝에 모아 읽히게 둔다 */
function hudZonesHtml(html) {
  const L = hudLayFor(); const Z = {};
  for (const zn of HUD_ZONES) {
    let out = '', quiet = '';
    for (const id of L.z[zn]) {
      const h = html[id]; if (!h || !String(h).trim()) continue;
      if (/^\s*<div class="sr"/.test(h)) { quiet += h; continue; }
      const m = hudModDef(id);
      out += `<div class="hmod${m.hm ? ' hm' : ''}${m.mine ? ' mine' : ''}" data-hmod="${id}">${h}</div>`;
    }
    Z[zn] = `<div class="hz hz-${zn}" data-zone="${zn}">${out}${quiet}</div>`;
  }
  return Z;
}
/* 전투 중 설정 창은 뒤 화면이 보이도록 작게 연다 */
function hudLiveSheet() { return !!(G.sheet && G.sheet.kind === 'settings' && G.b && (G.scr === 'run' || G.scr === 'scen' || G.scr === 'tut')); }
