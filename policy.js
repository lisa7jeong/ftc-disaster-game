// policy.js - 정책 수단(거리두기, 마스크, 백신 연구, 백신 접종, 병상 확충), 예산, 경제 지표
// 거리두기, 마스크, 검사·추적, 백신 연구, 백신 접종은 각각 3단계(0 없음, 1 보통, 2 강함/집중)이다.
// 단계에 따라 params, 비용, 경제 지표가 함께 바뀐다.

const POLICY_CFG = {
  startBudget: 350,   // 시작 예산
  income: 14,         // 하루 예산 수입
  bedPrice: 120,      // 병상 확충 1회 비용
  bedAdd: 100,        // 1회당 늘어나는 병상 수
  bedDelay: 5         // 확충이 끝나기까지 걸리는 날 수
};

// 단계별 효과: value(params에 넣는 값), cost(하루 비용), econ(경제 지표 감소량),
// text(표에 보여 줄 효과), gain(백신 연구: 하루 개발 진행도 %)
const POLICY_LEVELS = {
  dist: {
    title: '거리두기', param: 'contacts', effect: '접촉 수',
    levels: [
      { name: '없음', value: 10, cost: 0,  econ: 0,  text: '10명' },
      { name: '보통', value: 6,  cost: 8,  econ: 34, text: '6명' },
      { name: '강함', value: 3,  cost: 14, econ: 60, text: '3명' }
    ]
  },
  mask: {
    title: '마스크·환기', param: 'beta', effect: '전파 확률',
    levels: [
      { name: '없음', value: 0.04,   cost: 0, econ: 0,  text: '0.0400' },
      { name: '보통', value: 0.0325, cost: 3, econ: 5,  text: '0.0325' },
      { name: '강함', value: 0.025,  cost: 6, econ: 10, text: '0.0250' }
    ]
  },
  test: {
    title: '검사·추적', param: 'testRate', effect: '하루 발견율',
    levels: [
      { name: '없음', value: 0,    cost: 0,  econ: 0, text: '0%' },
      { name: '보통', value: 0.05, cost: 6,  econ: 3, text: '숨은 감염자의 5%' },
      { name: '집중', value: 0.15, cost: 12, econ: 6, text: '숨은 감염자의 15%' }
    ]
  },
  research: {
    title: '백신 연구 투자', param: null, effect: '개발 속도',
    levels: [
      { name: '없음', gain: 0,         cost: 0,  econ: 0, text: '중단' },
      { name: '보통', gain: 100 / 100, cost: 4,  econ: 0, text: '느림' },
      { name: '집중', gain: 100 / 45,  cost: 10, econ: 0, text: '빠름' }
    ]
  },
  vacc: {
    title: '백신 접종', param: 'vaccRate', effect: '하루 접종',
    levels: [
      { name: '없음', value: 0,    cost: 0,  econ: 0, text: '0%' },
      { name: '보통', value: 0.01, cost: 6,  econ: 0, text: '인구의 1%' },
      { name: '집중', value: 0.03, cost: 12, econ: 0, text: '인구의 3%' }
    ]
  }
};
const POLICY_KINDS = Object.keys(POLICY_LEVELS);

function createPolicy(devMult = 1) {
  return {
    devMult,       // 백신 개발 속도 배수의 역수 (난이도가 정한다, 화면에는 표시하지 않는다)
    dist: 0, mask: 0, test: 0, research: 0, vacc: 0, // 각 정책의 단계
    vaccProgress: 0,    // 백신 개발 진행도 (%)
    vaccReady: false,   // 백신 개발 완료 여부
    budget: POLICY_CFG.startBudget,
    pending: [],   // 아직 도착하지 않은 병상 주문 {day, n}
    events: [],    // 그래프에 표시할 정책 변경 기록 {day, text}
    econSum: 0,    // 경제 지표 누적(평균 계산용)
    econDays: 0,
    message: '',
    codes: [],     // 알림용 사건 코드 목록: 'vaccReady', 'budgetRelax'
    // 결과 리포트용 기록
    firstActionDay: null,   // 정책을 처음 강화한 날
    firstResearchDay: null, // 백신 연구를 처음 시작한 날
    maskLevelSum: 0,        // 날마다 마스크 단계를 더한 값 (평균 계산용)
    relaxCount: 0           // 예산 소진으로 자동 완화된 횟수
  };
}

function levelInfo(kind, level) {
  return POLICY_LEVELS[kind].levels[level];
}

// 현재 단계를 모형 매개변수에 반영한다
function applyLevels(pol, params) {
  for (const kind of POLICY_KINDS) {
    const cfg = POLICY_LEVELS[kind];
    if (cfg.param) params[cfg.param] = levelInfo(kind, pol[kind]).value;
  }
}

// 정책 유지에 드는 하루 비용
function policyDailyCost(pol) {
  return POLICY_KINDS.reduce((sum, k) => sum + levelInfo(k, pol[k]).cost, 0);
}

// 경제 지표(0~100): 단계가 높을수록 낮아진다
function economyIndex(pol) {
  return 100 - POLICY_KINDS.reduce((sum, k) => sum + levelInfo(k, pol[k]).econ, 0);
}

function economyAverage(pol) {
  return pol.econDays > 0 ? pol.econSum / pol.econDays : economyIndex(pol);
}

// 이 정책을 지금 바꿀 수 있는가 (연구는 완료 전에만, 접종은 완료 후에만)
function canSetLevel(pol, kind) {
  if (kind === 'research') return !pol.vaccReady;
  if (kind === 'vacc') return pol.vaccReady;
  return true;
}

// 단계 변경
function setLevel(pol, params, kind, level, day) {
  if (pol[kind] === level || !canSetLevel(pol, kind)) return;
  if (level > pol[kind]) {
    if (pol.firstActionDay === null) pol.firstActionDay = day;
    if (kind === 'research' && pol.firstResearchDay === null) pol.firstResearchDay = day;
  }
  pol[kind] = level;
  applyLevels(pol, params);
  pol.events.push({
    day,
    text: POLICY_LEVELS[kind].title + ': ' + levelInfo(kind, level).name
  });
}

// 병상 확충 주문. 예산이 모자라면 false
function orderBeds(pol, params, day) {
  const c = POLICY_CFG;
  if (pol.budget < c.bedPrice) return false;
  pol.budget -= c.bedPrice;
  if (pol.firstActionDay === null) pol.firstActionDay = day;
  pol.pending.push({ day: day + c.bedDelay, n: c.bedAdd });
  pol.events.push({ day, text: '병상 확충 주문' });
  return true;
}

// 예산이 바닥났을 때 비용이 수입 이하가 될 때까지 한 단계씩 푼다.
// 거리두기 → 마스크 순으로 풀고, 그래도 모자랄 때만 접종, 연구를 줄인다.
function relaxPolicies(pol) {
  let guard = 20;
  while (policyDailyCost(pol) > POLICY_CFG.income && guard-- > 0) {
    const kind = ['dist', 'mask', 'test', 'vacc', 'research'].find(k => pol[k] > 0);
    if (!kind) break;
    pol[kind] -= 1;
  }
}

// 하루가 시작될 때 호출: 병상 도착, 백신 개발, 예산 정산
function policyTick(pol, params, day) {
  const c = POLICY_CFG;
  pol.message = '';
  pol.codes = [];
  for (const o of pol.pending) {
    if (o.day <= day && !o.done) {
      params.beds += o.n;
      o.done = true;
      pol.events.push({ day, text: '병상 도착' });
    }
  }
  pol.pending = pol.pending.filter(o => !o.done);

  pol.budget += c.income - policyDailyCost(pol);
  pol.econSum += economyIndex(pol);
  pol.econDays += 1;
  pol.maskLevelSum += pol.mask;

  // 백신 개발 진행
  if (!pol.vaccReady && pol.research > 0) {
    pol.vaccProgress = Math.min(100, pol.vaccProgress + levelInfo('research', pol.research).gain / pol.devMult);
    if (pol.vaccProgress >= 100) {
      pol.vaccReady = true;
      pol.research = 0; // 연구 비용은 더 들지 않는다
      pol.message = '백신 개발 완료! 접종 속도를 정하세요.';
      pol.codes.push('vaccReady');
      pol.events.push({ day, text: '백신 개발 완료' });
    }
  }

  if (pol.budget < 0) {
    pol.budget = 0;
    relaxPolicies(pol);
    pol.relaxCount += 1;
    applyLevels(pol, params);
    pol.message = '예산이 바닥나서 정책이 자동으로 완화되었습니다.';
    pol.codes.push('budgetRelax');
    pol.events.push({ day, text: '예산 소진: 정책 완화' });
  }
}
