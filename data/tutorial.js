/* 0.6a.2 수련장 (튜토리얼): 직업도 스킬도 없는 견습생이 공통 행동으로 전투의 기본을 익힌다 (10월 3일 만든 사람 결정)
   본편과 분리: 쓰러져도 잃는 것 없이 그 장면을 다시 한다. 처음 접속할 때 권하고 건너뛸 수 있으며, 메뉴에서 언제든 다시 한다. 보상 없이 수료 표시만.
   원칙(다른 게임 조사): 한 번에 하나, 안전한 곳에서 해 보기 → 연습 → 아는 것과 섞기 → 시험. 글은 목표 한 줄과 짧은 귀띔, 해낸 뒤 "왜" 한 줄.
   index.html보다 먼저 읽힌다. 값만 둔다(목표 판정은 index.html의 TUT_CHECK).
   장면: allow = 쓸 수 있는 행동(이전 장면에 없던 것은 빛난다), en = [역할, 정예, { name, brk(붕괴 게이지 미리 찬 비율) }], p = 시작 상태, safe = 쓰러지지 않음 */
BUILDS.novice = { n: '견습생', ico: '🕯️', hp: 90, mp: 0, v2: 1, tut: 1, rule: '직업도 스킬도 없습니다. 공통 행동으로 싸웁니다', lore: '나락 입구의 수련장에서 처음 칼을 쥔 사람.', skills: [] };
DEFAULT_SKILLS.novice = [];
LV_GAIN.novice = { hp: 0, mp: 0 };
/* 견습생이 7번째 장면부터 끼는 스킬 하나(수련장 전용: SKILLS2에 넣지 않는다. skillMap과 SK2가 따로 읽는다). 쿨타임을 가르치려고 둔다 */
const TUT_SKILLS = [
  { id: 'n_cleave', b: '시작', tier: '시작', start: 1, n: '베어 가르기', tgt: 'melee', time: 'normal', cd: 4, fx: [{ k: 'dmg', n: 16 }, { k: 'brk', n: 20 }] },
];

const TUT = [ // 12월 17일 튜토리얼 개편: 일곱 장면 → 다섯 장면, 장면마다 한 줄 안내, show = 이 장면에서 보이는 칸(없으면 모두)
  { id: 't1', n: '첫 일격', allow: ['basic'], safe: 1, show: [],
    en: [['minion', 0, { name: '훈련 인형' }], ['minion', 0, { name: '훈련 인형' }]],
    goal: '훈련 인형 둘을 쓰러뜨리세요.',
    tips: ['빛나는 기본 공격 버튼을 누르세요.'],
    after: '적 카드를 누르면 노릴 적을 고를 수 있습니다.' },
  { id: 't2', n: '예고를 읽다', allow: ['basic', 'dodge', 'guard'], safe: 1, show: ['st'],
    en: [['bruiser', 0, { name: '수련 돌격병', hpx: 4 }]],
    goal: '돌격병의 강타를 흘리기로 받아 내세요.',
    tips: ['적 카드 아래 예고가 강타로 바뀌면 흘리기를 누르세요.'],
    after: '강타는 아픕니다. 예고를 보고 흘리거나 방어하세요.' },
  { id: 't3', n: '무너뜨리다', allow: ['basic', 'heavy', 'dodge', 'guard', 'flaskS'], safe: 1, show: ['st'],
    en: [['bruiser', 1, { name: '수련 돌격병', brk: 0.4, hpx: 3 }]],
    goal: '붕괴 게이지를 채워 강타를 끊으세요.',
    tips: ['강공격으로 적 생명력 아래의 얇은 줄을 채우세요.'],
    after: '게이지가 가득 차면 적이 무너지고 모으던 강타가 끊깁니다.' },
  { id: 'tsk', n: '스킬과 유산', allow: ['basic', 'n_cleave'], safe: 1, sk: ['n_cleave'], show: ['ys'],
    en: [['minion', 0, { name: '훈련 인형', hpx: 12 }]],
    goal: '베어 가르기를 두 번 쓰세요.',
    tips: ['스킬은 ◆ 유산을 씁니다. 유산은 내 차례마다 다시 찹니다.'],
    after: '유산이 차면 스킬을 아끼지 말고 쓰세요.' },
  { id: 't6', n: '시험', allow: null, safe: 0, sk: ['n_cleave'],
    en: [['bruiser', 0, { name: '수련 돌격병' }], ['shield', 0, { name: '수련 방패병' }], ['archer', 0, { name: '수련 사수' }]], p: { fl: { life: 2, mana: 2, stam: 2 } },
    goal: '배운 것으로 이겨 보세요. 지면 이 장면만 다시 합니다.',
    tips: ['근접 공격은 앞줄에만 닿습니다. 앞줄이 쓰러지거나 무너지면 뒷줄에 닿습니다.'],
    after: '수련을 마쳤습니다.' },
];
const TUT_END = [
  '직업을 고르고 던전으로 내려갑니다. 처음 보는 것은 그때 한 줄로 알려 드립니다.',
  '모르는 것은 위쪽 메뉴의 도움말에서 찾으세요.',
];
