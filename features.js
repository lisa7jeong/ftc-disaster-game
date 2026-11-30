// features.js - 난이도 선택 창과 "난이도 특징" 패널
// 화면에는 외부 유입, 변이, 의료진 소진만 보여 준다. (방역 피로, 면역 약화, 개발 속도는 숨김)

// 난이도에서 화면에 보여 주는 특징 이름 목록
function visibleFeatures(d) {
  const f = [];
  if (d.import) f.push('외부 유입');
  if (d.variant) f.push('변이');
  if (d.burnout) f.push('의료진 소진');
  if (d.hidden) f.push('숨은 감염자 (검사 필요)');
  return f;
}

// 난이도 선택 창의 카드를 만든다. onSelect(key)는 난이도를 고르면 호출된다.
function buildFeaturesUI(onSelect) {
  const box = document.getElementById('diff_cards');
  box.innerHTML = DIFFICULTY_KEYS.map(k => {
    const d = DIFFICULTIES[k];
    const feats = visibleFeatures(d);
    const list = feats.length
      ? `<ul class="df">${feats.map(x => `<li>${x}</li>`).join('')}</ul>`
      : '<ul class="df"><li>추가 특징 없음</li></ul>';
    return `<button class="dcard" data-key="${k}"><span class="dn">${d.name}<span class="cur" id="cur_${k}" hidden>현재</span></span>` +
      `${d.desc}${list}</button>`;
  }).join('');
  box.querySelectorAll('.dcard').forEach(b => {
    b.addEventListener('click', () => {
      document.getElementById('diff_modal').classList.remove('show');
      onSelect(b.dataset.key);
    });
  });
}

// 선택 창을 연다. currentKey는 지금 난이도(없으면 표시 안 함)
function showDifficultyModal(currentKey) {
  DIFFICULTY_KEYS.forEach(k => { document.getElementById('cur_' + k).hidden = k !== currentKey; });
  document.getElementById('diff_modal').classList.add('show');
}

function featureRow(title, status, level) {
  return `<li class="${level || ''}"><b>${title}</b><span>${status}</span></li>`;
}

// state, params, ds(난이도 상태), key(선택한 난이도)
function renderFeatures(state, params, ds, key) {
  const d = DIFFICULTIES[key];
  document.getElementById('diff_name').textContent = '현재 난이도: ' + d.name;
  document.getElementById('diff_desc').textContent = d.desc;

  const rows = [];
  if (d.import) {
    const on = params.importRate > 0;
    rows.push(featureRow('외부 유입',
      !ds.importOn ? '아직 유입 없음'
        : on ? `유입 중 · 오늘 ${state.importedToday}명 · 누적 ${state.imported}명`
          : `유입 종료 · 누적 ${state.imported}명`,
      on ? 'warn' : ''));
  }
  if (d.variant) {
    const base = defaultParams();
    rows.push(featureRow('변이',
      ds.variantOn
        ? `⚠ ${ds.variantDayActual}일 출현 · 전파력 +${Math.round((params.betaMult - 1) * 100)}%, ` +
          `중증 비율 ${Math.round(base.severeFrac * 100)}→${Math.round(params.severeFrac * 100)}%, ` +
          `백신 효능 ${Math.round(base.vaccEff * 100)}→${Math.round(params.vaccEff * 100)}%`
        : '감시 중 (출현 시점은 알 수 없음)',
      ds.variantOn ? 'bad' : ''));
  }
  if (d.burnout) {
    const eff = effBeds(params);
    const lossPct = Math.round(params.bedLoss * 100);
    rows.push(featureRow('의료진 소진',
      `실질 병상 ${eff} / 명목 ${params.beds}` + (lossPct > 0 ? ` (-${lossPct}%)` : ' (정상)'),
      lossPct >= 10 ? 'bad' : lossPct > 0 ? 'warn' : ''));
  }
  if (d.hidden) {
    rows.push(featureRow('숨은 감염자',
      `잠복 감염자(E1, E2) 비공개 · 격리 중 ${state.Q}명 · 오늘 발견 ${state.foundToday}명 · 발견 누적 ${state.foundTotal}명`,
      ''));
  }
  document.getElementById('feature_rows').innerHTML =
    rows.length ? rows.join('') : '<li class="empty">이 난이도에는 표시할 추가 특징이 없습니다.</li>';
}
