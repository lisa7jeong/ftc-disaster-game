// lessons.js - 재난관리 개념 카드, 행동별 알림 문구, 경고 문구
// 내용은 일반적인 재난관리 개념 설명이다. 실제 사례의 구체 수치는 넣지 않는다.

// 재난관리 4단계
const PHASES = {
  prevent: { label: '예방·완화', color: '#2fa7a0' },
  prepare: { label: '대비',     color: '#8e7cf0' },
  respond: { label: '대응',     color: '#e8556d' },
  recover: { label: '복구',     color: '#3fb27f' }
};

// 개념 카드: 처음 나올 때 한 번만 모달로 보여 주고, 이후에는 학습 노트에 남긴다
const CONCEPTS = {
  cycle: {
    phase: 'prevent',
    title: '재난관리 4단계',
    body: '재난은 한 번의 대응으로 끝나지 않고 순환합니다.<br>' +
      '① <b>예방·완화</b>: 위험 자체를 줄입니다. (마스크·환기)<br>' +
      '② <b>대비</b>: 닥치기 전에 역량을 쌓습니다. (병상 확충, 백신 연구)<br>' +
      '③ <b>대응</b>: 닥친 뒤 피해를 줄입니다. (거리두기, 접종)<br>' +
      '④ <b>복구</b>: 일상을 되찾고 다음에 대비합니다. (정책 완화, 재정비)<br><br>' +
      '이 게임에서는 행동마다 어느 단계인지 표시됩니다. 목표는 감염자를 0명으로 만들고, 사망과 경제 피해를 줄이는 것입니다.'
  },
  delay: {
    phase: 'respond',
    title: '시간 지연과 조기경보',
    body: '감염된 사람은 E1(전파 불가), E2(전파 가능, 증상 전)를 거친 뒤 증상이 나타납니다. ' +
      '지금 보이는 환자 수는 며칠 전의 감염을 반영합니다.<br>' +
      '그래서 정책 효과도 늦게 나타나고, 증상이 눈에 띌 때 시작하면 이미 늦습니다. ' +
      '재난관리에서는 징후를 일찍 읽는 <b>조기경보</b>(예: R_eff, 증가 추세)가 핵심입니다.'
  },
  risk: {
    phase: 'prevent',
    title: '위험은 무엇으로 이루어지나',
    body: '위험 ∝ 위해 × 노출 × 취약성 ÷ 대응 역량<br>' +
      '· 위해: 병원체의 전파력과 중증도<br>· 노출: 사람들의 접촉 수<br>' +
      '· 취약성: 중증으로 갈 가능성<br>· 대응 역량: 병상과 예산<br>' +
      '마스크는 위해(전파 확률), 거리두기는 노출, 병상은 역량을 바꿉니다. 어느 항목을 줄이는 행동인지 구분해 보세요.'
  },
  capacity: {
    phase: 'prepare',
    title: '한계 용량과 연쇄 실패',
    body: '시스템에는 감당할 수 있는 한계가 있습니다. 병상이 가득 차면 치료를 못 받는 중증자가 생기고 ' +
      '사망 확률이 급격히 올라갑니다.<br>피해는 한계를 넘는 순간 천천히 늘지 않고 <b>급증</b>합니다. ' +
      '한계에 닿은 뒤가 아니라 닿기 전에 대비해야 합니다.'
  },
  prevention: {
    phase: 'prepare',
    title: '예방 투자의 가치',
    body: '재난이 닥친 뒤의 대응보다 닥치기 전의 투자가 더 적은 비용으로 더 많은 생명을 지키는 경우가 많습니다.<br>' +
      '백신 연구는 당장 눈에 보이는 성과가 없고 비용만 듭니다. 하지만 개발이 끝나는 순간 판세를 바꿉니다.'
  },
  tradeoff: {
    phase: 'respond',
    title: '자원 배분과 상충 관계',
    body: '예산은 한정되어 있어서 모든 것을 동시에 할 수 없습니다. 거리두기는 감염을 줄이지만 경제 비용이 큽니다.<br>' +
      '사망, 경제, 시간 사이에서 선택하고 그 근거를 설명할 수 있어야 합니다. 정답이 하나만 있는 것은 아닙니다.'
  },
  uncertainty: {
    phase: 'respond',
    title: '예측하지 못한 사건과 유연한 대응',
    body: '재난은 계획대로만 전개되지 않습니다. 변이처럼 예고 없이 상황이 바뀌면 세워 둔 계획의 전제가 무너집니다.<br>' +
      '그래서 한 가지 대응에 모든 자원을 걸지 않고 여유와 대안을 남겨 두며, 상황을 계속 점검해 계획을 고쳐야 합니다.'
  },
  resilience: {
    phase: 'recover',
    title: '회복탄력성',
    body: '회복탄력성은 충격을 견디고 빠르게 회복하는 능력입니다. 의료진은 한계 상태가 길어질수록 지치고, 그만큼 실질 역량이 줄어듭니다.<br>' +
      '용량 한계 근처에서 오래 운영하지 않도록 여유를 확보하고, 인력의 소진을 관리하는 것이 중요합니다.'
  },
  external: {
    phase: 'prevent',
    title: '경계 밖의 위험',
    body: '재난은 관리하는 범위 밖에서 들어오기도 합니다. 내부 대응이 아무리 잘 되어도 외부 유입이 이어지면 위험은 사라지지 않습니다.<br>' +
      '경계 관리와 감시, 그리고 유입이 끝날 때까지 버틸 수 있는 지속 가능한 대응이 필요합니다.'
  },
  surveillance: {
    phase: 'prepare',
    title: '감시와 검사: 보이는 것만 믿지 마세요',
    body: '재난 초기에는 눈에 보이는 피해가 전체의 일부일 뿐입니다. 이 게임에서도 잠복 중인 감염자(E1, E2)는 보이지 않습니다.<br>' +
      '검사와 추적은 보이지 않는 위험을 찾아내는 감시 수단입니다. 하루에 찾아낸 수가 많다는 것은 숨은 감염자가 많다는 신호이기도 합니다.<br>' +
      '정보가 불완전할수록 "확진자가 줄었다"는 결론을 내리기 전에 확인이 필요합니다.'
  },
  recovery: {
    phase: 'recover',
    title: '복구와 더 나은 재건',
    body: '위기가 줄면 정책을 푸는 <b>복구</b>가 필요합니다. 하지만 너무 이르면 다시 퍼집니다.<br>' +
      '좋은 복구는 원래대로 돌아가는 것이 아니라 병상, 연구 같은 역량을 남겨 다음 재난에 대비하는 ' +
      '<b>더 나은 재건</b>(Build Back Better)입니다.'
  }
};

// 학습 노트에 보이는 개념 카드 순서: 재난관리 4단계별로 묶고, 번호는 이 순서대로 1부터 붙는다
const CONCEPT_ORDER = [
  'cycle', 'risk', 'external',            // 예방·완화
  'prevention', 'capacity', 'surveillance', // 대비
  'delay', 'tradeoff', 'uncertainty',     // 대응
  'recovery', 'resilience'                // 복구
];

// 행동의 재난관리 단계와 처음 나올 때 보여 줄 개념
const ACTION_INFO = {
  dist:     { phase: 'respond', concept: 'delay' },
  mask:     { phase: 'prevent', concept: 'risk' },
  research: { phase: 'prepare', concept: 'prevention' },
  vacc:     { phase: 'respond', concept: 'tradeoff' },
  test:     { phase: 'prepare', concept: 'surveillance' },
  beds:     { phase: 'prepare', concept: 'capacity' }
};

// 행동 직후 알림 문구. kind는 정책 종류 또는 'beds'
function actionNotice(kind, prev, next) {
  const info = ACTION_INFO[kind];
  if (kind === 'beds') {
    return { phase: info.phase, concept: info.concept,
      text: `병상 +${POLICY_CFG.bedAdd} 주문 (비용 ${POLICY_CFG.bedPrice}). ` +
        `${POLICY_CFG.bedDelay}일 뒤에 도착합니다. 한계에 닿은 뒤에 주문하면 늦습니다.` };
  }
  const cfg = POLICY_LEVELS[kind];
  const a = cfg.levels[prev];
  const b = cfg.levels[next];
  const lowering = next < prev;
  const econ = b.econ ? `, 경제 지표 -${b.econ}` : '';
  const costText = `하루 비용 ${a.cost} → ${b.cost}${econ}`;
  if ((kind === 'dist' || kind === 'mask') && lowering) {
    return { phase: 'recover', concept: 'recovery',
      text: `완화: ${cfg.title} ${a.name} → ${b.name} (${cfg.effect} ${a.text} → ${b.text}, ${costText}). ` +
        '유행이 충분히 줄기 전에 풀면 다시 퍼질 수 있습니다. R_eff를 확인하세요.' };
  }
  const detail = {
    dist: '효과는 잠복기 때문에 1~2주 뒤부터 감염자 수에 나타납니다.',
    mask: '모든 접촉에서 감염 확률을 낮추는 예방 수단이고, 비용이 낮습니다.',
    research: lowering
      ? '연구를 줄이면 백신 개발이 늦어집니다.'
      : '당장 보이는 효과는 없지만 완성되면 판세를 바꾸는 사전 투자입니다.',
    test: '검사로 찾은 숨은 감염자는 격리되어 전파하지 않습니다. 발견율이 높을수록 비용과 경제 부담이 커지고, 하루 발견 수는 숨은 감염자 규모를 짐작하는 단서가 됩니다.',
    vacc: '접종자의 감염 위험은 효능만큼 줄지만 0은 아닙니다. 접종은 감염 이력이 없는 사람에게만 합니다.'
  }[kind];
  return { phase: info.phase, concept: info.concept,
    text: `${cfg.title}: ${a.name} → ${b.name} (${cfg.effect} ${a.text} → ${b.text}, ${costText}). ${detail}` };
}

// 숨은 감염자 모드의 유행 경고: 정확한 감염자 수와 R_eff를 알려 주지 않고 확진자 추세만 보여 준다
function hiddenSpreadBody(c) {
  const g = c.growth ? c.growth.toFixed(2) : '-';
  return `확진·격리자가 ${visibleCases(c.state)}명이고, 최근 7일 동안 <b>×${g}</b>로 늘었습니다.<br>` +
    '확진자는 전체의 일부일 뿐이고 증상이 없는 숨은 감염자가 더 있을 수 있습니다. ' +
    '지금 보이는 증가는 며칠 전 감염을 반영하므로, 실제 확산은 더 앞서 있습니다.<br>' +
    '검사·추적으로 숨은 감염자를 찾고 접촉을 줄일 시점입니다.';
}

// 조기경보와 사건 알림. body(ctx)는 모달에 보일 설명을 만든다.
// ctx: { state, params, policy, days(병상 한계까지 예상 일수 또는 null) }
const ALERTS = {
  bed80: {
    tag: '조기경보', phase: 'prepare', title: '병상이 거의 찼습니다', concept: 'capacity',
    body: c => `중증자 ${c.state.I2}명이 병상 ${effBeds(c.params)}개의 ${Math.round(c.state.I2 / effBeds(c.params) * 100)}%를 쓰고 있습니다.` +
      (c.days ? `<br>지금 증가 속도라면 약 <b>${c.days}일 뒤</b> 병상이 한계를 넘습니다.` : '') +
      `<br>병상 확충은 주문 후 ${POLICY_CFG.bedDelay}일이 걸리고, 거리두기도 효과가 늦게 나타납니다. 지금 결정해야 합니다.`
  },
  bedOver: {
    tag: '경고', phase: 'respond', title: '병상 포화: 사망 확률 상승', concept: 'capacity',
    body: c => `중증자 ${c.state.I2}명이 병상 ${effBeds(c.params)}개를 넘었습니다. 병상이 없는 중증자는 사망 확률이 크게 높습니다.` +
      '<br>당장은 접촉 수를 줄여 새 중증자를 막고 병상 확충을 서두르는 수밖에 없습니다. 사전에 대비했어야 하는 이유입니다.'
  },
  spread: {
    tag: '조기경보', phase: 'respond', title: '유행이 커지고 있습니다', concept: 'delay',
    body: c => c.hidden ? hiddenSpreadBody(c) : `감염자가 ${activeCases(c.state)}명이고 실효 재생산수 R_eff가 ${reff(c.state, c.params).toFixed(2)}입니다. ` +
      '1보다 크면 한 사람이 한 명 이상을 감염시켜서 계속 늘어납니다.<br>' +
      '눈에 보이는 환자는 일부일 뿐이고, 잠복 중인 감염자가 더 있습니다. 증상이 크게 늘기 전에 R_eff를 1 아래로 낮추는 것이 목표입니다.'
  },
  budgetLow: {
    tag: '경고', phase: 'prepare', title: '예산이 곧 바닥납니다', concept: 'tradeoff',
    body: c => {
      const net = policyDailyCost(c.policy) - POLICY_CFG.income;
      return `하루 정책 비용이 수입보다 ${net} 많습니다. 예산 ${Math.floor(c.policy.budget)}은 약 ${Math.ceil(c.policy.budget / net)}일 뒤 바닥납니다.` +
        '<br>바닥나면 정책이 자동으로 완화됩니다. 어떤 정책을 유지하고 어떤 정책을 줄일지 지금 정하세요.';
    }
  },
  budgetRelax: {
    tag: '사건', phase: 'respond', title: '예산 소진: 정책이 자동 완화되었습니다', concept: 'tradeoff',
    body: () => '예산이 바닥나서 비용이 큰 정책부터 한 단계씩 풀렸습니다. 자원이 없으면 계획한 대응도 유지할 수 없습니다.' +
      '<br>예산을 한 곳에 몰아 쓰지 않고, 오래 유지할 수 있는 수준으로 배분하는 것이 중요합니다.'
  },
  importStart: {
    tag: '사건', phase: 'prevent', title: '외부에서 감염자가 유입되고 있습니다', concept: 'external',
    body: () => '경계 밖에서 감염자가 계속 들어옵니다. 안에서 아무리 줄여도 새 감염이 이어지므로 유입이 계속되는 동안은 완전한 박멸이 어렵습니다.' +
      '<br>유입이 끝날 때까지 버틸 수 있는, 지속 가능한 대응을 정하세요.'
  },
  variant: {
    tag: '사건', phase: 'respond', title: '변이 출현!', concept: 'uncertainty',
    body: c => {
      const d = defaultParams();
      return '예고 없이 새 변이가 나타났습니다.<br>' +
        `· 전파력 <b>+${Math.round((c.params.betaMult - 1) * 100)}%</b><br>` +
        `· 중증 비율 ${Math.round(d.severeFrac * 100)}% → <b>${Math.round(c.params.severeFrac * 100)}%</b><br>` +
        `· 백신 효능 ${Math.round(d.vaccEff * 100)}% → <b>${Math.round(c.params.vaccEff * 100)}%</b><br>` +
        '지금까지의 대응 계획이 그대로 통하는지 점검하세요. R_eff와 병상 여유를 다시 확인해야 합니다.';
    }
  },
  burnout: {
    tag: '경고', phase: 'prepare', title: '의료진 소진: 실질 병상이 줄고 있습니다', concept: 'resilience',
    body: c => `병상 포화가 이어져 의료진이 지치고 있습니다. 명목 병상 ${c.params.beds}개 중 실제로 쓸 수 있는 병상은 ${effBeds(c.params)}개입니다.` +
      '<br>중증자 수를 병상의 여유 안에 두면 천천히 회복되지만, 계속 한계 근처에 있으면 더 줄어듭니다.'
  },
  hiddenStart: {
    tag: '사건', phase: 'prepare', title: '이 난이도에는 숨은 감염자가 있습니다', concept: 'surveillance',
    body: () => '잠복 중인 감염자(E1, E2)는 화면에 보이지 않습니다. 보이는 것은 확진자(I1, I2)와 검사로 찾은 격리자(Q)뿐입니다.<br>' +
      '격자와 그래프에서 감염되지 않은 사람처럼 보이는 사람 중에도 감염자가 있습니다. R_eff도 정확히 알 수 없습니다.<br>' +
      '<b>검사·추적</b> 정책으로 숨은 감염자를 찾아 격리하면 전파를 끊을 수 있고, 하루 발견 수는 숨은 감염자 규모를 짐작하는 단서가 됩니다.'
  },
  hiddenRemain: {
    tag: '경고', phase: 'respond', title: '확진자는 0명이지만, 정말 끝났는지 알 수 없습니다', concept: 'surveillance',
    body: () => '잠복 중인 감염자는 보이지 않습니다. 확진자가 0명이어도 숨은 감염자가 남아 있을 수 있고, 정책을 너무 일찍 풀면 다시 퍼집니다.<br>' +
      '검사로 확인하거나, 감염자가 없다는 확신이 생길 때까지 정책을 유지하세요.'
  },
  vaccReady: {
    tag: '사건', phase: 'prepare', title: '백신 개발 완료!', concept: 'prevention',
    body: c => `사전에 투자한 연구가 결실을 맺었습니다. 이제 접종 속도를 정할 수 있습니다.<br>` +
      `접종은 감염 이력이 없는 사람에게만 하고, 백신 효능은 ${Math.round(c.params.vaccEff * 100)}%입니다. ` +
      '접종 비용과 남은 예산을 보고 속도를 정하세요.'
  }
};
