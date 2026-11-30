// difficulty.js - 난이도 프리셋과 난이도별 사건(외부 유입, 변이, 의료진 소진, 방역 피로)
// 화면에 보여 주는 특징: 외부 유입, 변이, 의료진 소진, 숨은 감염자(hidden)
// 화면에 보여 주지 않는 요소: 방역 피로, 면역 약화, 백신 개발 속도 (모형에만 반영)

const DIFFICULTIES = {
  easy: {
    name: '쉬움',
    desc: '추가 특징이 없는 기본 상황입니다.',
    import: null, variant: null, burnout: null, hidden: false,
    fatigue: null, waning: 0, vaccWaning: 0, devMult: 0.8
  },
  normal: {
    name: '보통',
    desc: '병상이 오래 차면 의료진이 지칩니다. 정책 효과와 면역도 시간이 지나며 달라질 수 있습니다.',
    import: null, variant: null, burnout: { max: 0.25 }, hidden: true,  // 실질 병상 최대 25% 감소, 숨은 감염자(E1, E2 비공개)
    fatigue: { rate: 0.004, max: 0.3 }, waning: 0.002, vaccWaning: 0.002, devMult: 1
  },
  hard: {
    name: '어려움',
    desc: '외부에서 감염자가 들어오고, 예고 없이 변이가 나타나며, 병상이 오래 차면 의료진이 지칩니다.',
    import: { rate: 0.8, until: 90 },                                   // 하루 평균 0.8명, 90일까지
    variant: { from: 45, to: 90, betaMult: 1.4, severeAdd: 0.10, effLoss: 0.2 }, // 출현일은 비공개
    burnout: { max: 0.4 }, hidden: true,                                // 실질 병상 최대 40% 감소, 숨은 감염자
    fatigue: { rate: 0.008, max: 0.5 }, waning: 0.005, vaccWaning: 0.005, devMult: 1.3
  }
};
const DIFFICULTY_KEYS = Object.keys(DIFFICULTIES);

// 게임 시작 시 난이도를 모형 매개변수에 반영한다
function applyDifficulty(params, key) {
  const d = DIFFICULTIES[key];
  params.waning = d.waning;
  params.vaccWaning = d.vaccWaning;
  params.importRate = 0;
  params.betaMult = 1;
  params.fatigue = 0;
  params.bedLoss = 0;
}

// 난이도 상태. 변이 출현일은 시드로 정해서 같은 시드의 무개입 비교와 일치한다.
function createDifficultyState(key, seed) {
  const d = DIFFICULTIES[key];
  const rng = makeRng((seed ^ 0x5bd1e995) >>> 0);
  const variantDay = d.variant
    ? Math.round(d.variant.from + rng() * (d.variant.to - d.variant.from)) : null;
  return {
    key, variantDay,
    variantOn: false,   // 변이가 출현했는가
    variantDayActual: null,
    importOn: false,    // 외부 유입이 시작되었는가
    fatigue: 0,
    burnoutAlerted: false,
    codes: []           // 이번 날 알릴 사건: 'importStart', 'variant', 'burnout', 'hiddenStart'
  };
}

// 하루가 시작될 때 호출한다 (stepDay 직전). policy는 dist 단계만 읽는다.
function difficultyTick(ds, params, state, policy, day) {
  const d = DIFFICULTIES[ds.key];
  ds.codes = [];

  // 숨은 감염자가 있는 난이도는 첫날 안내한다
  if (d.hidden && day === 1) ds.codes.push('hiddenStart');

  // 외부 유입: 기간 안에서만 들어온다
  if (d.import) {
    params.importRate = day <= d.import.until ? d.import.rate : 0;
    if (!ds.importOn && params.importRate > 0) {
      ds.importOn = true;
      ds.codes.push('importStart');
    }
  }

  // 변이: 출현일에 전파력, 중증 비율이 오르고 백신 효능이 떨어진다
  if (d.variant && !ds.variantOn && day >= ds.variantDay) {
    ds.variantOn = true;
    ds.variantDayActual = day;
    params.betaMult = d.variant.betaMult;
    params.severeFrac += d.variant.severeAdd;
    params.vaccEff -= d.variant.effLoss;
    ds.codes.push('variant');
  }

  // 방역 피로: 거리두기를 오래 유지할수록 실제 접촉 감소 효과가 줄고, 풀면 천천히 회복된다
  if (d.fatigue) {
    ds.fatigue = policy.dist > 0
      ? Math.min(d.fatigue.max, ds.fatigue + d.fatigue.rate)
      : Math.max(0, ds.fatigue - d.fatigue.rate * 2);
    params.fatigue = ds.fatigue;
  }

  // 의료진 소진: 병상이 거의 찬 날이 이어지면 실질 병상이 줄고, 여유가 생기면 천천히 회복된다
  if (d.burnout) {
    if (state.I2 > effBeds(params) * 0.8) {
      params.bedLoss = Math.min(d.burnout.max, params.bedLoss + 0.012);
    } else {
      params.bedLoss = Math.max(0, params.bedLoss - 0.004);
    }
    if (!ds.burnoutAlerted && params.bedLoss >= 0.1) {
      ds.burnoutAlerted = true;
      ds.codes.push('burnout');
    }
  }
}
