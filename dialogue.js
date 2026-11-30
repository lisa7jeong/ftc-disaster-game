// dialogue.js - 앤젤라 대사 시스템
// 우측(또는 좌측)에 앤젤라가 등장하고, 하단 자막이 타자 치듯 한 글자씩 나온다.
// 클릭이나 Space/Enter로 다음 줄로 넘어가고, SKIP을 누르면 남은 대사를 건너뛴다.
// 대사가 나오는 동안 게임은 일시정지되고, 끝나면 원래 상태로 돌아간다.
//
// 대사 한 줄은 문자열이거나 { text, focus, side } 객체이다.
//   focus: 강조할 요소의 선택자 (설명하는 동안 파란 테두리가 깜빡인다)
//   side:  앤젤라가 서는 쪽 'right'(기본) 또는 'left'(좌우 반전)
//   scene, step: 화면 중앙에 띄울 장면(CARD_SCENES의 키)과 그 단계. 단계가 올라가면 그림이 하나씩 쌓인다.
// 옵션: { tour: true } 어두운 배경을 걷어 원래 화면 밝기로 보여 준다 (자막은 그대로)
//       { box: '문구' } 좌측 상단 붉은 상자에 문구를 넣는다 (없으면 상자를 숨긴다)

const TYPE_MS = 35;               // 글자 하나가 나오는 간격(ms)
let dlgChain = Promise.resolve(); // 대사를 순서대로 재생하기 위한 연결
let dlgCur = null;                // 지금 재생 중인 대사

// 대사를 재생한다. 모두 끝나거나 SKIP하면 완료되는 Promise를 돌려준다.
function playDialogue(lines, opts) {
  dlgChain = dlgChain.then(() => runDialogue(lines, opts || {}));
  return dlgChain;
}

// 앤젤라가 서는 쪽을 바꾼다. 쪽이 바뀌면 등장 효과를 다시 보여 준다.
function setDialogueSide(root, side) {
  const wantLeft = side === 'left';
  if (root.classList.contains('left') === wantLeft) return;
  root.classList.toggle('left', wantLeft);
  const sprite = document.getElementById('dlg_sprite');
  sprite.style.animation = 'none';
  void sprite.offsetWidth; // 효과를 처음부터 다시 시작하기 위해 레이아웃을 한 번 계산시킨다
  sprite.style.animation = '';
}

// ---------- 화면 중앙의 장면 (하얀 픽토그램) ----------
let sceneId = null;   // 지금 그려 둔 장면
let sceneEls = [];    // 그 장면의 부분(g 요소)들

function showScene(id, step) {
  const svg = document.getElementById('dlg_svg');
  const scene = CARD_SCENES[id];
  if (sceneId !== id) {
    // 장면이 바뀌면 부분을 새로 만든다
    sceneId = id;
    svg.innerHTML = '';
    sceneEls = scene.parts.map(p => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'part');
      g.innerHTML = p.svg;
      svg.appendChild(g);
      return g;
    });
  }
  sceneVisibility(scene, step).forEach((v, i) => {
    sceneEls[i].classList.toggle('show', v.show);
    sceneEls[i].classList.toggle('now', v.now);
  });
  document.getElementById('dlg_scene').classList.add('on');
}

function hideScene() {
  sceneId = null;
  sceneEls = [];
  document.getElementById('dlg_scene').classList.remove('on');
}

function runDialogue(rawLines, opts) {
  return new Promise(resolve => {
    const lines = rawLines.map(l => (typeof l === 'string' ? { text: l } : l));
    const root = document.getElementById('dlg');
    const textEl = document.getElementById('dlg_text');
    const nextEl = document.getElementById('dlg_next');
    const boxEl = document.getElementById('dlg_day'); // 좌측 상단 붉은 상자
    const wasRunning = notifyHooks.isRunning();
    if (wasRunning) notifyHooks.pause();

    root.classList.toggle('tour', !!opts.tour);
    boxEl.textContent = opts.box || '';
    boxEl.style.display = opts.box ? '' : 'none';
    const cur = { i: 0, typing: false, timer: null, full: '', focusEl: null };
    dlgCur = cur;

    // 설명하는 부분을 강조한다
    function setFocus(selector) {
      if (cur.focusEl) cur.focusEl.classList.remove('tour-focus');
      cur.focusEl = selector ? document.querySelector(selector) : null;
      if (cur.focusEl) {
        cur.focusEl.classList.add('tour-focus');
        cur.focusEl.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
    }

    function showLine(i) {
      const item = lines[i];
      cur.i = i;
      cur.full = item.text;
      cur.typing = true;
      setDialogueSide(root, item.side || 'right');
      setFocus(item.focus || null);
      if (item.scene) showScene(item.scene, item.step || 0);
      else if (sceneId) hideScene();
      nextEl.classList.remove('on');
      textEl.textContent = '';
      let n = 0;
      clearInterval(cur.timer);
      cur.timer = setInterval(() => {
        n += 1;
        textEl.textContent = cur.full.slice(0, n);
        if (n >= cur.full.length) finishTyping();
      }, TYPE_MS);
    }

    // 타자 효과를 끝내고 한 줄을 전부 보여 준다
    function finishTyping() {
      clearInterval(cur.timer);
      cur.typing = false;
      textEl.textContent = cur.full;
      nextEl.classList.add('on');
    }

    function end() {
      clearInterval(cur.timer);
      setFocus(null);
      hideScene();
      root.classList.remove('show', 'tour', 'left');
      dlgCur = null;
      if (wasRunning) notifyHooks.resume();
      resolve();
    }

    // 타자 중이면 한 줄을 한 번에 보여 주고, 다 나온 상태면 다음 줄로 넘어간다
    cur.advance = () => {
      if (cur.typing) finishTyping();
      else if (cur.i < lines.length - 1) showLine(cur.i + 1);
      else end();
    };
    cur.skip = end;

    root.classList.remove('left');
    root.classList.add('show');
    showLine(0);
  });
}

// ---------- 입력 ----------
document.getElementById('dlg').addEventListener('click', e => {
  if (!dlgCur) return;
  if (e.target.id === 'dlg_skip') dlgCur.skip();
  else dlgCur.advance();
});

document.addEventListener('keydown', e => {
  if (!dlgCur) return;
  if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
    e.preventDefault(); // 포커스된 버튼이 눌리지 않게 한다
    if (!e.repeat) dlgCur.advance(); // 키를 누르고 있어도 한 번만 넘어간다
  }
}, true);

// ---------- 좌측 하단 앤젤라 알림창 ----------
// 왼쪽에서 슬라이드로 나타났다가 잠시 뒤 사라진다. 게임은 멈추지 않는다.
function showAngelaNotice(text) {
  const box = document.getElementById('aq');
  const n = document.createElement('div');
  n.className = 'aq-item';
  n.innerHTML = '<div class="aq-face"></div><div class="aq-body"><b>앤젤라</b><span></span></div>';
  n.querySelector('span').textContent = text;
  box.appendChild(n);
  while (box.children.length > 3) box.removeChild(box.firstChild);
  setTimeout(() => {
    n.classList.add('out');
    setTimeout(() => n.remove(), 400);
  }, 6000);
}
