// ui.js - 시작/일시정지, 속도 조절, 정책 조작, 화면 갱신

const params = defaultParams();
let rng, state, history, policy, ds;
let diffKey = 'normal';  // 선택한 난이도
let vaccFlashed = false; // 접종 항목이 나타날 때 강조를 보여 줬는가
let gameSeed = 1;       // 이번 게임의 난수 시드 (결과 리포트의 무개입 비교에 쓴다)
let running = false;
const speed = 1;        // 게임 속도 고정: 1x (초당 2일)
const BASE_DAYS_PER_SEC = 2;
let acc = 0;            // 아직 처리하지 않은 시간(일)
let lastT = 0;

const $ = id => document.getElementById(id);

function resetGame() {
  Object.assign(params, defaultParams());
  applyDifficulty(params, diffKey);
  setHideLatent(DIFFICULTIES[diffKey].hidden);
  gameSeed = Date.now() % 2147483647;
  rng = makeRng(gameSeed);
  ds = createDifficultyState(diffKey, gameSeed);
  hideReport();
  initGrid(params.N, 12345);
  state = initialState(params);
  history = [state];
  policy = createPolicy(DIFFICULTIES[diffKey].devMult);
  vaccFlashed = false;
  running = false;
  acc = 0;
  $('play').textContent = '▶ 시작';
  $('status').textContent = '';
  resetNotify();
  render();
}

// 난이도 선택 창을 연다. 게임이 진행 중이면 멈추고, 고르면 새 게임이 시작 상태로 준비된다
function openDifficulty() {
  running = false;
  $('play').textContent = state.day > 0 ? '▶ 계속' : '▶ 시작';
  showDifficultyModal(diffKey);
}

// 그래프 캔버스를 열 너비에 맞춘다 (글자 크기가 달라지지 않도록 그리는 폭 자체를 바꾼다)
const CHART_HEIGHTS = { beds: 56, stacked: 220, active: 220 };
function fitCanvases() {
  for (const id of Object.keys(CHART_HEIGHTS)) {
    const c = $(id);
    c.style.width = '100%';
    c.width = Math.max(200, Math.floor(c.clientWidth));
    c.height = CHART_HEIGHTS[id];
    c.style.height = CHART_HEIGHTS[id] + 'px';
  }
}

function buildLegend() {
  $('legend').innerHTML = COMPARTMENTS.map(c =>
    `<li id="li_${c.key}"><span class="sw" style="background:${c.color}"></span><span id="l_${c.key}">${c.label}</span>` +
    `<span class="n" id="n_${c.key}">0</span></li>`).join('');
}

// 정책 패널: 거리두기와 마스크의 3단계 버튼과 단계별 효과 표를 만든다
function buildPolicyUI() {
  $('policy_levels').innerHTML = POLICY_KINDS.map(kind => {
    const cfg = POLICY_LEVELS[kind];
    const buttons = cfg.levels.map((l, i) =>
      `<button data-kind="${kind}" data-level="${i}" id="lv_${kind}_${i}">${l.name}</button>`).join('');
    const rows = cfg.levels.map((l, i) =>
      `<tr id="row_${kind}_${i}"><th>${l.name}</th><td>${l.text}</td>` +
      `<td>${l.cost}</td><td>${l.econ ? '-' + l.econ : '0'}</td></tr>`).join('');
    return `<div class="group" id="group_${kind}"><div class="title">${cfg.title}</div>` +
      `<div class="levels">${buttons}</div>` +
      `<table><tr><th>단계</th><th>${cfg.effect}</th><th>하루 비용</th><th>경제</th></tr>${rows}</table></div>`;
  }).join('');
  document.querySelectorAll('#policy_levels button').forEach(b => {
    b.addEventListener('click', () => {
      const kind = b.dataset.kind;
      const prev = policy[kind];
      setLevel(policy, params, kind, Number(b.dataset.level), state.day);
      if (policy[kind] !== prev) notifyAction(kind, prev, policy[kind], state.day);
      render();
    });
  });
}

function renderPolicy() {
  for (const kind of POLICY_KINDS) {
    const enabled = canSetLevel(policy, kind);
    POLICY_LEVELS[kind].levels.forEach((_, i) => {
      const on = policy[kind] === i;
      $(`lv_${kind}_${i}`).classList.toggle('on', on);
      $(`lv_${kind}_${i}`).disabled = !enabled;
      $(`row_${kind}_${i}`).classList.toggle('on', on);
    });
  }
  // 백신 항목 전환: 개발 중에는 연구 투자만, 개발이 끝나면 접종 항목으로 바뀐다
  $('group_test').hidden = !DIFFICULTIES[diffKey].hidden; // 검사·추적은 숨은 감염자가 있는 난이도에서만
  $('group_research').hidden = policy.vaccReady;
  $('group_vacc').hidden = !policy.vaccReady;
  if (policy.vaccReady && !vaccFlashed) {
    vaccFlashed = true;
    $('group_vacc').classList.add('flash');
    setTimeout(() => $('group_vacc').classList.remove('flash'), 4000);
  }
  const cost = policyDailyCost(policy);
  const waiting = policy.pending.length > 0
    ? ` (주문 ${policy.pending.length}건 도착 대기)` : '';
  const vaccinated = Math.round((state.V / params.N) * 100);
  $('vacc_text').textContent = policy.vaccReady
    ? `개발 완료 · 접종자 ${state.V}명 (${vaccinated}%)`
    : `개발 진행 ${policy.vaccProgress.toFixed(0)}%`;
  $('vacc_fill').style.width = policy.vaccProgress + '%';
  $('order_beds').disabled = policy.budget < POLICY_CFG.bedPrice;
  $('policy_stats').innerHTML =
    `예산 <b>${Math.floor(policy.budget)}</b> · 하루 수입 ${POLICY_CFG.income}, 정책 비용 ${cost}<br>` +
    `경제 지표 <b>${economyIndex(policy)}</b> (평균 ${economyAverage(policy).toFixed(0)})${waiting}`;
}

function renderProgress() {
  const prog = DIFFICULTIES[diffKey].hidden ? visibleProgress(state, history) : eradicationProgress(state);
  const pct = Math.round(prog * 100);
  $('progress_text').textContent = pct + '%';
  $('progress_fill').style.width = pct + '%';
}

function render() {
  drawGrid($('grid'), state, params);
  drawBeds($('beds'), state, params);
  drawStacked($('stacked'), history, params, policy.events);
  drawActive($('active'), history, params, policy.events);
  const hid = DIFFICULTIES[diffKey].hidden;
  for (const c of COMPARTMENTS) {
    let v = state[c.key];
    if (hid && c.key === 'S') v = state.S + state.E1 + state.E2; // 숨은 감염자는 미확진으로 보인다
    if (hid && (c.key === 'E1' || c.key === 'E2')) v = '?';
    $('n_' + c.key).textContent = v;
  }
  $('l_S').textContent = hid ? 'S 미확진 (숨은 감염자 포함)' : COMPARTMENTS[0].label;
  $('li_Q').hidden = !hid;
  let spreadText;
  if (hid) {
    const g = confirmedGrowth(history);
    spreadText = `확진·격리자 7일 증가 <b>${g === null ? '-' : '×' + g.toFixed(2)}</b>`;
  } else {
    spreadText = `실효 재생산수 R_eff <b>${reff(state, params).toFixed(2)}</b>`;
  }
  $('stats').innerHTML =
    `경과 <b>${state.day}</b>일 · ${spreadText}` +
    ` · 병상 초과 <b>${state.bedsOver}</b>일 · 사망 <b>${state.D}</b>명`;
  renderProgress();
  renderPolicy();
  renderFeatures(state, params, ds, diffKey);
}

function checkEnd() {
  if (activeCases(state) === 0) {
    running = false;
    $('play').textContent = '▶ 시작';
    $('status').textContent = state.day === 0 ? '' :
      `감염자가 0명이 되었습니다. 박멸! (${state.day}일, 사망 ${state.D}명, ` +
      `경제 평균 ${economyAverage(policy).toFixed(0)})`;
    showReport(state, params, policy, history, gameSeed, diffKey);
    return true;
  }
  return false;
}

function frame(t) {
  const dt = Math.min(0.25, (t - lastT) / 1000);
  lastT = t;
  if (running) {
    acc += dt * BASE_DAYS_PER_SEC * speed;
    let stepped = false;
    while (acc >= 1 && running) {
      acc -= 1;
      difficultyTick(ds, params, state, policy, state.day + 1);
      policyTick(policy, params, state.day + 1);
      state = stepDay(state, params, rng);
      history.push(state);
      stepped = true;
      if (policy.message) $('status').textContent = policy.message;
      const ctx = { state, params, policy, days: null, hidden: DIFFICULTIES[diffKey].hidden };
      for (const code of [...ds.codes, ...policy.codes]) notifyPolicyCode(code, ctx, state.day);
      checkWarnings(state, params, policy, history, DIFFICULTIES[diffKey].hidden);
      if (checkEnd()) break;
    }
    if (stepped) render();
  }
  requestAnimationFrame(frame);
}

$('play').addEventListener('click', () => {
  if (activeCases(state) === 0) return;
  running = !running;
  $('play').textContent = running ? '⏸ 일시정지' : '▶ 계속';
});
$('reset').addEventListener('click', openDifficulty);
$('show_report').addEventListener('click', () => {
  if (state.day === 0) return;
  showReport(state, params, policy, history, gameSeed, diffKey);
});
$('report_close').addEventListener('click', hideReport);
$('report_again').addEventListener('click', () => { hideReport(); openDifficulty(); });

// 병상 확충 (거리두기·마스크 단계 버튼은 buildPolicyUI에서 연결한다)
$('order_beds').addEventListener('click', () => {
  if (orderBeds(policy, params, state.day)) notifyAction('beds', 0, 0, state.day);
  render();
});

// 알림 모달이 뜨면 게임을 멈추고, 닫으면 이전 상태로 되돌린다
notifyHooks.isRunning = () => running;
notifyHooks.pause = () => {
  running = false;
  $('play').textContent = '▶ 계속';
};
notifyHooks.resume = () => {
  if (activeCases(state) === 0) return; // 이미 끝난 게임은 다시 시작하지 않는다
  running = true;
  $('play').textContent = '⏸ 일시정지';
};

fitCanvases();
window.addEventListener('resize', () => { fitCanvases(); render(); });
buildLegend();
buildPolicyUI();
// 난이도를 고르면 새 게임이 준비된다. 처음 한 번은 앤젤라가 화면을 안내하고 '재난관리 4단계' 카드를 설명한다.
let introDone = false;
buildFeaturesUI(key => {
  diffKey = key;
  resetGame();
  if (!introDone) {
    introDone = true;
    // 앤젤라가 화면의 각 부분을 차례로 설명한 뒤, '재난관리 4단계' 카드를 설명한다
    playDialogue(tourLines(diffKey), { tour: true }).then(() => {
      unlockCardSilently('cycle');
      return playDialogue(cardLines('cycle'));
    });
  }
});
resetGame();
// 처음 열면 앤젤라의 인사와 임무 설명이 먼저 나오고, 이어서 난이도를 고른다
playDialogue(OPENING_LINES, { box: OPENING_BOX }).then(() => openDifficulty());
requestAnimationFrame(t => { lastT = t; frame(t); });
