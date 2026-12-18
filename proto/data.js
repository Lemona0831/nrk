/* 나락의 유산 새 판 시제품: 값 (12월 18일). 규칙은 engine.js, 화면은 ui.js */
'use strict';
const P = {
  ysMax: 3, ysStart: 2, ysTurn: 1, // 유산: 전투 시작 2, 내 차례마다 +1, 최대 3
  guardCut: 0.5, // 방어: 이번 라운드 받는 피해 절반
  brokenMul: 1.5, // 무너진 적은 받는 피해 ×1.5, 다음 행동을 거른다
  basic: { dmg: 4, brk: 8 },
  floors: 10, camp: 5, // 1~9층 + 10층 보스, 5층 야영지
  scaleHp: 0.08, scaleDmg: 0.05, // 층마다 적 생명력 +8% · 피해 +5%
  foeHp: 0.85, foeDmg: 0.7, // 적 전체 배율(12월 18일 자동 시험 300판으로 맞춤: 두 직업 완주 35~50%)
  consMax: 3, consDrop: 0.35,
  rest: 0.3, // 쉼터 · 야영지 회복 (최대 생명력 비율)
  bossHeal: 0.4, // 보스 방 앞에서 되찾는 생명력 비율
};
const STATUS = {
  bleed: { n: '출혈', ico: '🩸', d: '라운드가 끝날 때 숫자만큼 피해를 받고 1 줄어듭니다.' },
  weak: { n: '약화', ico: '🥀', d: '주는 피해가 30% 줄어듭니다. 라운드마다 1 줄어듭니다.' },
  vuln: { n: '취약', ico: '💢', d: '받는 피해가 30% 늘어납니다. 라운드마다 1 줄어듭니다.' },
  stun: { n: '기절', ico: '💫', d: '다음 행동을 거릅니다.' },
};
const INTENT = {
  atk: { ico: '🗡', n: '공격' },
  big: { ico: '⚠', n: '큰 공격' },
  chant: { ico: '🔮', n: '영창' },
  buff: { ico: '⬆', n: '강화' },
};
const CLASSES = {
  spellblade: {
    n: '마검사', ico: '⚔️', hp: 85, rule: '베기 ⚔와 주문 ✦를 번갈아 쓰면 보호막 +6을 얻습니다.',
    lore: '칼과 주문을 한 손에 쥔 자.', start: ['sb_cut', 'sb_bolt'], wardCap: 20, alt: 6,
  },
  warden: {
    n: '파수꾼', ico: '🛡️', hp: 72, rule: '방어하면 보호막 +4를 얻고, 몇몇 스킬은 보호막을 태워 칩니다.',
    lore: '무너진 성벽 앞을 지키는 자.', start: ['wd_bash', 'wd_wall'], wardCap: 24, guardWard: 4,
  },
};
/* 스킬: c 유산, t 대상(one 하나 · all 모두 · self 나), kind ⚔ cut · ✦ spell(마검사), fx 효과 */
const SKILLS = {
  sb_cut: { cls: 'spellblade', n: '칼날 베기', kind: 'cut', c: 1, t: 'one', dmg: 7, brk: 12 },
  sb_bolt: { cls: 'spellblade', n: '마력 화살', kind: 'spell', c: 1, t: 'one', dmg: 6, brk: 6 },
  sb_bleed: { cls: 'spellblade', n: '혈흔 베기', kind: 'cut', c: 2, t: 'one', dmg: 6, brk: 10, st: { bleed: 4 } },
  sb_ember: { cls: 'spellblade', n: '불씨 투척', kind: 'spell', c: 2, t: 'all', dmg: 5, brk: 6 },
  sb_mailcut: { cls: 'spellblade', n: '마갑참', kind: 'cut', c: 2, t: 'one', dmg: 8, brk: 12, ward: 5 },
  sb_cross: { cls: 'spellblade', n: '교차 주문', kind: 'spell', c: 2, t: 'one', dmg: 6, brk: 30 },
  sb_aegis: { cls: 'spellblade', n: '주문 방패', kind: 'spell', c: 1, t: 'self', ward: 7 },
  sb_exec: { cls: 'spellblade', n: '붉은 처형', kind: 'cut', c: 3, t: 'one', dmg: 12, brk: 15, low: 2 },
  sb_hell: { cls: 'spellblade', n: '업화', kind: 'spell', c: 3, t: 'all', dmg: 9, brk: 10, st: { vuln: 2 } },
  wd_bash: { cls: 'warden', n: '방패 밀치기', c: 1, t: 'one', dmg: 5, brk: 16, ward: 3 },
  wd_wall: { cls: 'warden', n: '성벽 부수기', c: 2, t: 'one', burn: 1, dmg: 2, brk: 12 },
  wd_stance: { cls: 'warden', n: '굳건한 자세', c: 1, t: 'self', ward: 9 },
  wd_shout: { cls: 'warden', n: '도발의 함성', c: 1, t: 'all', st: { weak: 2 } },
  wd_quake: { cls: 'warden', n: '대지 분쇄', c: 3, t: 'all', burn: 0.5, dmg: 6, brk: 20 },
  wd_thorn: { cls: 'warden', n: '가시 방패', c: 2, t: 'self', ward: 7, thorn: 4 },
  wd_ram: { cls: 'warden', n: '파성추', c: 2, t: 'one', dmg: 9, brk: 34 },
  wd_bulwark: { cls: 'warden', n: '철벽', c: 3, t: 'self', ward: 14, guard: 1 },
  wd_crush: { cls: 'warden', n: '내려찍기', c: 2, t: 'one', dmg: 8, brk: 14, st: { stun: 1 }, brokenOnly: 1 },
};
/* 장비: 세 칸, 효과 한 줄 */
const ITEMS = {
  w_saw: { slot: 'w', n: '톱니 검', d: '기본 공격이 출혈 2를 겁니다.', fx: { basicBleed: 2 } },
  w_maul: { slot: 'w', n: '무거운 망치', d: '주는 붕괴가 50% 늘어납니다.', fx: { brkMul: 1.5 } },
  w_staff: { slot: 'w', n: '성직자의 지팡이', d: '스킬 피해 +2.', fx: { skillDmg: 2 } },
  a_chain: { slot: 'a', n: '사슬 갑옷', d: '맞을 때마다 받는 피해 −2.', fx: { flat: 2 } },
  a_cloak: { slot: 'a', n: '순례자 외투', d: '최대 생명력 +15.', fx: { hp: 15 } },
  a_thorn: { slot: 'a', n: '가시 갑옷', d: '나를 친 적에게 피해 3.', fx: { thorn: 3 } },
  t_ring: { slot: 't', n: '유산의 고리', d: '전투를 시작할 때 유산 +1.', fx: { ysStart: 1 } },
  t_blood: { slot: 't', n: '피의 부적', d: '적을 쓰러뜨리면 생명력 4를 되찾습니다.', fx: { killHeal: 4 } },
  t_bell: { slot: 't', n: '종 조각', d: '적을 무너뜨리면 유산 +1.', fx: { breakYs: 1 } },
};
const SLOTN = { w: '무기', a: '방어구', t: '장신구' };
const CONS = {
  heal: { n: '회복약', ico: '🧪', d: '생명력 30%를 되찾습니다.' },
  clean: { n: '정화약', ico: '✨', d: '내 해로운 상태를 모두 지웁니다.' },
  bomb: { n: '화염병', ico: '💣', d: '모든 적에게 피해 10.' },
};
/* 적: hp, dmg(공격 기준), brk 붕괴 상한, plan 차례마다 돌아가는 예고 */
const FOES = {
  zealot: { n: '광신도', ico: '🪓', hp: 20, dmg: 6, brk: 30, plan: ['atk', 'atk', 'big'] },
  hound: { n: '수도원 개', ico: '🐕', hp: 12, dmg: 4, brk: 20, plan: ['atk'], bleed: 1 },
  monk: { n: '방패 수도사', ico: '🛡', hp: 28, dmg: 5, brk: 40, plan: ['atk', 'buff', 'atk'] },
  priest: { n: '화형 사제', ico: '🕯', hp: 16, dmg: 4, brk: 25, plan: ['chant', 'chant', 'atk'], chantDmg: 14 },
  ringer: { n: '종지기', ico: '🔔', hp: 55, dmg: 7, brk: 60, plan: ['atk', 'buff', 'big', 'atk'], elite: 1 },
  pilgrim: { n: '피 흘리는 순례자', ico: '🩸', hp: 48, dmg: 6, brk: 50, plan: ['atk', 'atk', 'big'], elite: 1, bleed: 2 },
  abbot: { n: '검은 수도원장', ico: '👁', hp: 125, dmg: 8, brk: 80, plan: ['atk', 'chant', 'chant', 'big', 'atk', 'buff'], chantDmg: 22, boss: 1, summon: 'zealot' },
};
const SQUADS = [['zealot', 'hound'], ['monk', 'priest'], ['zealot', 'zealot'], ['hound', 'hound', 'priest'], ['monk', 'zealot'], ['priest', 'zealot']];
const ELITES = [['ringer'], ['pilgrim', 'hound']];
const ROOMS = {
  fight: { n: '전투', ico: '⚔', d: '적 무리와 싸웁니다. 이기면 보상을 하나 고릅니다.' },
  elite: { n: '강적', ico: '☠', d: '강한 적과 싸웁니다. 이기면 장비를 얻습니다.' },
  rest: { n: '쉼터', ico: '🔥', d: '생명력 30%를 되찾습니다.' },
  treasure: { n: '보물', ico: '🎁', d: '장비 하나를 고릅니다.' },
};
if (typeof module !== 'undefined') module.exports = { P, STATUS, INTENT, CLASSES, SKILLS, ITEMS, SLOTN, CONS, FOES, SQUADS, ELITES, ROOMS };
