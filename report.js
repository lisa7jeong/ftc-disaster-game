// report.js - 결과 리포트: 재난관리 4단계 점수, 무개입 비교, 결정적 시점 타임라인
// 점수는 계산 근거(parts)와 함께 보여 주어 기준이 임의로 보이지 않게 한다.

const clamp01 = v => Math.max(0, Math.min(1, v));
// x가 a 이하이면 1, b 이상이면 0, 그 사이는 직선으로 줄어든다
const lin = (x, a, b) => clamp01((b - x) / (b - a));

// 같은 난수 시드로 정책 없이 돌린 결과 (사망, 최대 중증자, 병상 초과 일수, 누적 감염자)
// 난이도 사건(외부 유입, 변이, 의료진 소진)은 같은 설정과 시드로 똑같이 적용한다.
function simulateNoPolicy(seed, maxDays, diffKey) {
  const p = defaultParams();
  applyDifficulty(p, diffKey);
  const ds = createDifficultyState(diffKey, seed);
  const rng = makeRng(seed);
  let s = initialState(p);
  let peakI2 = s.I2;
  for (let i = 0; i < maxDays && activeCases(s) > 0; i++) {
    difficultyTick(ds, p, s, { dist: 0 }, s.day + 1);
    s = stepDay(s, p, rng);
    peakI2 = Math.max(peakI2, s.I2);
  }
  return { D: s.D, peakI2, bedsOver: s.bedsOver, attack: s.R + s.D + activeCases(s) };
}

const TIPS = {
  prevent: [
    '마스크·환기는 비용이 낮은 예방·완화 수단입니다. 유행 초기부터 켜 두면 이후 대응 부담이 줄어듭니다.',
    '누적 감염자를 줄이려면 확산 초기에 접촉과 전파 확률을 함께 낮추는 것이 효과적입니다.'
  ],
  prepare: [
    '병상은 주문 후 도착까지 시간이 걸립니다. 중증자가 병상의 80%에 닿기 전에 주문하세요.',
    '백신 연구는 일찍 시작할수록 판세를 바꿉니다. 늦으면 유행이 지나간 뒤에 완성됩니다.'
  ],
  respond: [
    '사망을 줄이려면 병상 포화를 막고 새 중증자를 줄여야 합니다. 접종과 거리두기를 함께 쓰세요.',
    '조기경보 뒤 개입이 늦을수록 잠복기 때문에 피해가 커집니다. 경보를 받으면 바로 행동하세요.'
  ],
  recover: [
    '강한 정책을 오래 유지하면 경제 지표가 크게 낮아집니다. 필요한 만큼만, 필요한 기간에만 쓰세요.',
    '예산이 바닥나 자동 완화되기 전에 스스로 단계를 낮춰 계획적으로 푸는 것이 좋습니다.',
    '위기가 지나도 병상 확충과 백신 같은 역량을 남겨 두면 다음 재난에 대비할 수 있습니다. (더 나은 재건)'
  ]
};

const PHASE_ORDER = ['prevent', 'prepare', 'respond', 'recover'];

// 리포트 계산. alerts는 notify.js의 alertLog
function buildReport(state, params, policy, history, alerts, seed, diffKey) {
  const ended = activeCases(state) === 0;
  const cf = simulateNoPolicy(seed, ended ? 400 : state.day, diffKey);
  let peakDay = 0, peakActive = -1;
  history.forEach(h => {
    const a = activeCases(h);
    if (a > peakActive) { peakActive = a; peakDay = h.day; }
  });
  const hiddenMode = DIFFICULTIES[diffKey].hidden;
  const atPeak = history.find(h => h.day === peakDay) || state;
  const me = {
    D: state.D,
    peakI2: Math.max(...history.map(h => h.I2)),
    bedsOver: state.bedsOver,
    attack: state.R + state.D + activeCases(state),
    econ: economyAverage(policy)
  };

  // 첫 조기경보와 첫 개입 사이의 지연
  const warns = alerts.filter(a => ['spread', 'bed80', 'bedOver'].includes(a.id));
  const warn = warns.length ? warns.reduce((a, b) => (b.day < a.day ? b : a)) : null;
  const fa = policy.firstActionDay;
  const delay = warn && fa !== null ? fa - warn.day : null;

  const days = Math.max(1, policy.econDays);
  const maskAvg = policy.maskLevelSum / days; // 0~2

  const phases = {
    prevent: [
      { label: '마스크·환기 활용', max: 60, got: Math.round(60 * maskAvg / 2),
        detail: `평균 단계 ${maskAvg.toFixed(2)} / 2` },
      { label: '누적 감염자 감소', max: 40,
        got: Math.round(40 * clamp01(1 - me.attack / Math.max(1, cf.attack))),
        detail: `${me.attack}명 (정책 없음 ${cf.attack}명)` }
    ],
    prepare: [
      { label: '병상 포화 방지', max: 50, got: Math.round(50 * (1 - clamp01(me.bedsOver / 20))),
        detail: `병상 초과 ${me.bedsOver}일 (20일 이상이면 0점)` },
      { label: '백신 연구 시작', max: 50,
        got: policy.firstResearchDay === null ? 0 : Math.round(50 * lin(policy.firstResearchDay, 5, 60)),
        detail: policy.firstResearchDay === null ? '연구하지 않음'
          : `${policy.firstResearchDay}일 (5일 이내 만점, 60일 이후 0점)` }
    ],
    respond: [
      { label: '경보 후 대응 속도', max: 100,
        got: warn === null ? 100 : (fa === null ? 0 : Math.round(100 * lin(delay, 0, 20))),
        detail: warn === null ? '조기경보가 울리지 않음'
          : (fa === null ? '개입하지 않음'
            : delay <= 0 ? '경보 전에 선제 대응' : `경보 후 ${delay}일 뒤 개입 (20일 이상이면 0점)`) }
    ],
    recover: [
      { label: '경제 유지', max: 40, got: Math.round(40 * me.econ / 100),
        detail: `경제 지표 평균 ${me.econ.toFixed(0)}` },
      { label: '계획적 완화', max: 20,
        got: fa === null ? 0 : Math.max(0, 20 - 10 * policy.relaxCount),
        detail: fa === null ? '완화할 정책을 쓰지 않음'
          : `예산 소진으로 자동 완화 ${policy.relaxCount}회 (회당 -10)` },
      { label: '다음 재난을 위한 역량', max: 40,
        got: (params.beds > defaultParams().beds ? 20 : 0) + (policy.vaccReady ? 20 : 0),
        detail: `병상 확충 ${params.beds > defaultParams().beds ? '○' : '×'} (20) · 백신 개발 ${policy.vaccReady ? '○' : '×'} (20)` }
    ]
  };

  const out = PHASE_ORDER.map(key => {
    const parts = phases[key];
    const score = parts.reduce((s, p) => s + p.got, 0);
    // 가장 달성률이 낮은 항목에 맞춰 개선 제안을 고른다
    let weakest = 0;
    parts.forEach((x, i) => { if (x.got / x.max < parts[weakest].got / parts[weakest].max) weakest = i; });
    return { key, score, parts, tip: TIPS[key][weakest] };
  });
  // 종합 점수: 사망 감소 40% + 4단계 평균 45% + 개념 카드 해금 15%
  // 사망 감소: 정책 없음 사망 대비 줄인 비율 (사망 0명이면 100점, 정책 없음과 같으면 0점)
  const deathScore = Math.round(100 * clamp01(1 - me.D / Math.max(1, cf.D)));
  const phaseAvg = out.reduce((s, p) => s + p.score, 0) / out.length;
  const cardCount = shownConcepts.size;
  const cardScore = Math.round(100 * cardCount / CONCEPT_ORDER.length);
  const total = Math.round(0.40 * deathScore + 0.45 * phaseAvg + 0.15 * cardScore);
  return { ended, hiddenMode, peakHidden: { hidden: atPeak.E1 + atPeak.E2, visible: visibleCases(atPeak) },
    diffName: DIFFICULTIES[diffKey].name, day: state.day, cf, me, phases: out, total, warn, fa, delay, peakDay,
    deathScore, phaseAvg: Math.round(phaseAvg), cardScore, cardCount };
}

// ---------- 화면 ----------
function gradeLabel(v) {
  return v >= 80 ? '훌륭함' : v >= 60 ? '양호' : v >= 40 ? '보완 필요' : '다시 점검';
}

function timelineItems(r, policy, alerts) {
  const items = policy.events.map(e => ({ day: e.day, kind: 'act', text: e.text }));
  for (const a of alerts) {
    if (a.id === 'vaccReady' || a.id === 'budgetRelax') continue; // 정책 기록에 이미 있음
    items.push({ day: a.day, kind: 'alert', text: ALERTS[a.id].title });
  }
  items.push({ day: r.peakDay, kind: 'peak', text: '감염자 정점' });
  return items.sort((a, b) => a.day - b.day);
}

function reportHtml(r, policy, alerts) {
  const head = `<h2>방역 결과 리포트 <small>${r.ended ? `박멸 완료 · ${r.day}일` : `진행 중 · ${r.day}일 시점`} · 난이도 ${r.diffName}</small></h2>` +
    `<div class="rtotal">종합 <b>${r.total}</b>점 · ${gradeLabel(r.total)}</div>` +
    `<div class="rweights">` +
    `<div>사망 감소 (40%)<b>${r.deathScore}</b><small>${r.me.D}명 · 정책 없음 ${r.cf.D}명</small></div>` +
    `<div>4단계 평균 (45%)<b>${r.phaseAvg}</b><small>예방·대비·대응·복구</small></div>` +
    `<div>개념 카드 (15%)<b>${r.cardScore}</b><small>${r.cardCount} / ${CONCEPT_ORDER.length}장 해금</small></div>` +
    `</div>`;

  const cards = r.phases.map(p => {
    const rows = p.parts.map(x =>
      `<tr><td>${x.label}</td><td class="num">${x.got}/${x.max}</td><td class="det">${x.detail}</td></tr>`).join('');
    return `<div class="rcard">${phaseBadge(p.key)}<b class="rscore">${p.score}</b>` +
      `<div class="rbar"><div style="width:${p.score}%;background:${PHASES[p.key].color}"></div></div>` +
      `<table>${rows}</table><div class="rtip">💡 ${p.tip}</div></div>`;
  }).join('');

  const row = (label, a, b) => `<tr><td>${label}</td><td class="num">${a}</td><td class="num">${b}</td></tr>`;
  const compare = `<h3>정책을 쓰지 않았다면</h3><table class="rcmp"><tr><th></th><th>내 결과</th><th>정책 없음</th></tr>` +
    row('사망자', r.me.D + '명', r.cf.D + '명') +
    row('최대 중증자', r.me.peakI2 + '명', r.cf.peakI2 + '명') +
    row('병상 초과 일수', r.me.bedsOver + '일', r.cf.bedsOver + '일') +
    row('누적 감염자', r.me.attack + '명', r.cf.attack + '명') +
    row('경제 지표 평균', r.me.econ.toFixed(0), '100') +
    (r.hiddenMode ? row('정점일 숨은 감염자 / 확진·격리자', `${r.peakHidden.hidden}명 / ${r.peakHidden.visible}명`, '-') : '') + '</table>' +
    '<div class="rnote">정책 없음은 같은 난수 시드로 계산한 결과입니다.</div>';

  const items = timelineItems(r, policy, alerts);
  const T = Math.max(1, r.day);
  const dots = items.map(it =>
    `<span class="dot ${it.kind}" style="left:${(it.day / T * 100).toFixed(1)}%" title="${it.day}일 ${it.text}"></span>`).join('');
  const kindLabel = { act: '행동', alert: '경보', peak: '정점' };
  const list = items.map(it =>
    `<li><span class="d">${it.day}일</span><span class="k ${it.kind}">${kindLabel[it.kind]}</span>${it.text}</li>`).join('');
  let insight;
  if (r.warn && r.fa !== null) {
    const w = ALERTS[r.warn.id].title;
    insight = r.delay <= 0 ? `경보(${w}) 전에 먼저 대응했습니다.`
      : `「${w}」 경보 ${r.warn.day}일 → 첫 개입 ${r.fa}일: <b>${r.delay}일 지연</b>. 잠복기 때문에 이 지연이 피해로 이어집니다.`;
  } else if (r.fa === null) {
    insight = '정책을 한 번도 쓰지 않았습니다.';
  } else {
    insight = `첫 개입은 ${r.fa}일입니다.`;
  }
  const timeline = `<h3>결정적 시점</h3><div class="raxis">${dots}</div>` +
    `<div class="rlegend"><span class="k act">행동</span><span class="k alert">경보</span><span class="k peak">정점</span></div>` +
    `<div class="rinsight">${insight}</div><ul class="rlist">${list}</ul>`;

  return head + `<div class="rcards">${cards}</div>` + compare + timeline;
}

function showReport(state, params, policy, history, seed, diffKey) {
  const r = buildReport(state, params, policy, history, alertLog, seed, diffKey);
  document.getElementById('report_body').innerHTML = reportHtml(r, policy, alertLog);
  document.getElementById('report').classList.add('show');
}

function hideReport() {
  document.getElementById('report').classList.remove('show');
}
