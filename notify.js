// notify.js - 알림 시스템: 토스트, 일시정지 모달, 개념 카드 목록(학습 노트), 조기경보
// 게임 진행 제어는 ui.js가 notifyHooks로 연결한다.

const notifyHooks = {
  isRunning: () => false,
  pause: () => {},
  resume: () => {}
};

const shownConcepts = new Set(); // 해금된 개념 카드 (새 게임에서도 유지, 페이지를 새로 열면 초기화)
const newCards = new Set();      // 해금되었지만 아직 열어 보지 않은 카드
let modalQueue = [];
let modalOpen = false;
let resumeAfterModal = false;
let warnState = {};              // 경고별 {armed, last}
let alertLog = [];               // 울린 경고 기록 {day, id} (결과 리포트용)

const el = id => document.getElementById(id);

function phaseBadge(phase) {
  const p = PHASES[phase];
  return `<span class="badge" style="background:${p.color}">${p.label}</span>`;
}

// ---------- 학습 노트: 개념 카드 목록 ----------
// 재난관리 4단계별로 카드 제목을 묶어 보여 준다. 번호는 전체 순서이고, 잠긴 카드는 "번호. ???"로 가린다.
function renderCards() {
  let n = 0;
  const groups = Object.keys(PHASES).map(phase => {
    const items = CONCEPT_ORDER.filter(id => CONCEPTS[id].phase === phase).map(id => {
      n += 1;
      if (!shownConcepts.has(id)) {
        return `<button class="card-item" disabled>${n}. ???</button>`;
      }
      return `<button class="card-item${newCards.has(id) ? ' new' : ''}" data-card="${id}">${n}. ${CONCEPTS[id].title}</button>`;
    }).join('');
    return `<div class="cgroup"><div class="ch">${phaseBadge(phase)}</div>${items}</div>`;
  }).join('');
  el('card_count').textContent = `해금 ${shownConcepts.size} / ${CONCEPT_ORDER.length}`;
  el('notes_list').innerHTML = groups;
}

// 해금된 카드를 누르면 앤젤라가 등장해 자막으로 설명한다 (설명하는 동안 게임은 일시정지된다)
function openCard(id) {
  if (!shownConcepts.has(id)) return;
  newCards.delete(id);
  renderCards();
  playDialogue(cardLines(id));
}

// 앤젤라가 직접 설명하는 카드는 알림 없이 해금만 한다 (처음 시작할 때의 재난관리 4단계)
function unlockCardSilently(id) {
  shownConcepts.add(id);
  renderCards();
}

// ---------- 토스트 (행동 피드백) ----------
function showToast(phase, text) {
  const box = el('toasts');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = phaseBadge(phase) + ' ' + text;
  box.appendChild(t);
  while (box.children.length > 3) box.removeChild(box.firstChild);
  setTimeout(() => t.remove(), 7000);
}

// ---------- 모달 (일시정지) ----------
function openModal(item) {
  modalQueue.push(item);
  if (!modalOpen) nextModal();
}

function nextModal() {
  const item = modalQueue.shift();
  if (!item) {
    modalOpen = false;
    el('modal').classList.remove('show');
    if (resumeAfterModal) {
      resumeAfterModal = false;
      notifyHooks.resume();
    }
    return;
  }
  if (!modalOpen) {
    resumeAfterModal = notifyHooks.isRunning();
    if (resumeAfterModal) notifyHooks.pause();
  }
  modalOpen = true;
  el('modal_tag').innerHTML = (item.tag ? `<span class="tag">${item.tag}</span> ` : '') +
    (item.phase ? phaseBadge(item.phase) : '');
  el('modal_title').textContent = item.title;
  el('modal_body').innerHTML = item.body;
  el('modal').classList.add('show');
  el('modal_ok').focus();
}

// ---------- 알림 보내기 ----------
// 개념 카드 해금: 게임을 멈추지 않고 좌측 하단에 앤젤라 알림창으로 알린다.
// 내용은 학습 노트의 목록에서 제목을 눌러 읽는다.
function notifyConcept(id, day) {
  if (shownConcepts.has(id)) return false;
  shownConcepts.add(id);
  newCards.add(id);
  showAngelaNotice(`${CONCEPT_ORDER.indexOf(id) + 1}번 개념 카드가 해금되었습니다.`);
  renderCards();
  return true;
}

// 행동 피드백: 토스트. 처음 나오는 개념이면 카드를 해금한다
function notifyAction(kind, prev, next, day) {
  const n = actionNotice(kind, prev, next);
  showToast(n.phase, n.text);
  notifyConcept(n.concept, day);
}

// 경고와 사건: 일시정지 모달 (리포트용으로 울린 날만 기록한다)
function notifyAlert(id, ctx, day) {
  const a = ALERTS[id];
  const body = a.body(ctx);
  alertLog.push({ day, id });
  openModal({ tag: a.tag, phase: a.phase, title: a.title, body });
  notifyConcept(a.concept, day);
}

// 정책과 난이도 시스템이 알려 준 사건 코드 처리 (코드 이름 = ALERTS의 id)
function notifyPolicyCode(code, ctx, day) {
  if (ALERTS[code]) notifyAlert(code, ctx, day);
}

// ---------- 조기경보 ----------
// I2가 늘고 있을 때 병상 한계까지 며칠 남았는지 최근 5일 증가율로 예측한다
function daysToBedLimit(history, beds) {
  const n = history.length;
  if (n < 6) return null;
  const now = history[n - 1].I2;
  const before = history[n - 6].I2;
  if (before < 3 || now <= before || now >= beds) return null;
  const growth = Math.pow(now / before, 1 / 5);
  const days = Math.ceil(Math.log(beds / now) / Math.log(growth));
  return days >= 1 && days <= 30 ? days : null;
}

// 조건이 참이고 아직 울리지 않았으면 경고한다. rearm 조건이 되면 다시 울릴 수 있다.
function fireWarning(id, cond, rearm, day, cooldown, ctx) {
  const w = warnState[id] || (warnState[id] = { armed: true, last: -9999 });
  if (rearm) w.armed = true;
  if (cond && w.armed && day - w.last >= cooldown) {
    w.armed = false;
    w.last = day;
    notifyAlert(id, ctx, day);
  }
}

// 매일 호출: 경고 조건을 확인한다
function checkWarnings(state, params, policy, history, hidden) {
  const day = state.day;
  const beds = effBeds(params); // 의료진 소진이 반영된 실질 병상
  const days = daysToBedLimit(history, beds);
  const growth = confirmedGrowth(history);
  const ctx = { state, params, policy, days, hidden, growth };
  const net = policyDailyCost(policy) - POLICY_CFG.income;
  const daysLeft = net > 0 ? policy.budget / net : Infinity;
  // 병상 포화는 가장 심각하므로 먼저, 같은 날 80% 경고와 겹치지 않게 한다
  fireWarning('bedOver', state.I2 > beds, state.I2 < beds * 0.9, day, 0, ctx);
  fireWarning('bed80', state.I2 >= beds * 0.8 && state.I2 <= beds,
    state.I2 < beds * 0.6, day, 0, ctx);
  if (hidden) {
    // 숨은 감염자가 있으면 R_eff를 알 수 없으므로 확진·격리자의 증가 추세로 경고한다
    fireWarning('spread', visibleCases(state) >= 30 && growth !== null && growth > 1.3,
      growth !== null && growth < 1, day, 15, ctx);
    fireWarning('hiddenRemain', visibleCases(state) === 0 && day >= 10 && activeCases(state) > 0,
      visibleCases(state) > 0, day, 0, ctx);
  } else {
    fireWarning('spread', activeCases(state) >= 100 && reff(state, params) > 1,
      reff(state, params) < 1, day, 15, ctx);
  }
  fireWarning('budgetLow', net > 0 && daysLeft <= 7, net <= 0, day, 0, ctx);
}

// 새 게임을 시작할 때 초기화 (개념 카드 기록은 유지)
function resetNotify() {
  modalQueue = [];
  modalOpen = false;
  resumeAfterModal = false;
  warnState = {};
  alertLog = [];
  el('modal').classList.remove('show');
  el('toasts').innerHTML = '';
  renderCards();
}

el('modal_ok').addEventListener('click', nextModal);
el('notes_list').addEventListener('click', e => {
  const b = e.target.closest ? e.target.closest('[data-card]') : null;
  if (b) openCard(b.dataset.card);
});
