// story.js - 앤젤라 대사 데이터
// 세계관: 플레이어(X)는 모니터 앞에서 실제로 퍼지는 감염병을 박멸하는 정책을 관리하는 관리자이고,
// AI 비서 앤젤라가 곁에서 돕는다. (시뮬레이션이나 "게임의 목표"라는 표현은 쓰지 않는다)

const ANGELA_NAME = '앤젤라';

// 게임을 처음 켰을 때의 대사. 앞의 세 줄은 고정이다. (이 대사에서만 좌측 상단 붉은 상자가 보인다)
const OPENING_BOX = 'Disaster Management';
const OPENING_LINES = [
  '안녕하세요 X.',
  '감염병 방역 코퍼레이션에 오신 걸 진심으로 환영합니다.',
  '저는 당신의 감염병 방역을 도와줄 조력자 역할과 비서 노릇을 할 AI 앤젤라에요.',
  // 이하 임무 설명 (임시 문구, 디테일은 이후에 다듬는다)
  '지금 이 도시에는 정체불명의 감염병이 퍼지고 있어요. 앞에 보이는 모니터들이 바로 그 상황을 보여 주고 있고요.',
  '당신의 임무는 이 감염병을 완전히 박멸하는 거예요. 감염된 사람이 단 한 명도 남지 않는 날까지요.',
  '거리두기, 마스크, 검사, 병상, 백신 연구까지. 모든 방역 정책은 당신의 결정으로 움직입니다. 예산은 한정되어 있으니 신중하게 골라 주세요.',
  '화면의 숫자 하나하나가 실제 사람들이에요. 무엇보다 사망자를 줄이는 일이 가장 중요하다는 걸 기억해 주세요.',
  '그럼, 이번 상황이 얼마나 위험한지부터 확인해 볼까요?'
];

// 문장 부호 뒤에서 문장을 나누고, 너무 짧은 문장은 한 줄로 합친다 (한 줄은 약 70자까지)
function splitSentences(text) {
  const parts = text.split(/(?<=[.!?])\s+/);
  const out = [];
  let cur = '';
  for (const p of parts) {
    const joined = cur ? cur + ' ' + p : p;
    if (joined.length <= 70) {
      cur = joined;
    } else {
      if (cur) out.push(cur);
      cur = p;
    }
  }
  if (cur) out.push(cur);
  return out;
}

// 개념 카드 설명 대사. 장면이 없는 카드는 임시로 카드 본문(lessons.js)을 대사 길이로 나눠서 쓴다.
function cardLines(id) {
  // 장면(그림)이 있는 카드는 그림과 맞춘 대사를 쓴다 (scenes.js)
  if (CARD_SCRIPTS[id]) return CARD_SCRIPTS[id].map(([step, text]) => ({ text, scene: id, step }));
  const c = CONCEPTS[id];
  const n = CONCEPT_ORDER.indexOf(id) + 1;
  const plain = c.body.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '');
  const lines = [`${n}번 개념 카드, '${c.title}'에 대해 설명드릴게요.`];
  for (const para of plain.split('\n')) {
    const t = para.trim();
    if (t) lines.push(...splitSentences(t));
  }
  return lines;
}

// 난이도를 처음 고른 뒤 앤젤라가 화면의 각 부분을 차례로 설명하는 안내 투어.
// focus: 강조할 요소의 선택자, side: 앤젤라가 서는 쪽 (설명하는 패널과 겹치지 않는 쪽)
// 정책의 구체적인 내용은 건너뛴다. (이후 개념 카드에서 설명한다)
// 임시 문구이며 디테일은 이후에 다듬는다.
function tourLines(diffKey) {
  const steps = [
    { focus: '#controls', side: 'right', lines: [
      '먼저 기본 조작부터 알려드릴게요. 이 버튼들로 시간을 움직여요.',
      '시작을 누르면 하루하루 시간이 흘러가고, 일시정지하면 멈춰요. 멈춰 있는 동안에도 정책은 얼마든지 바꿀 수 있어요.',
      '처음부터를 누르면 상황이 처음으로 돌아가고, 결과 보기를 누르면 지금까지의 방역 성적을 확인할 수 있어요.'
    ] },
    { focus: '#features', side: 'left', lines: [
      '이곳은 지금 마주한 상황의 위험 수준과 특징이에요.',
      '상황에 따라 외부에서 감염자가 들어오거나, 변이가 나타나거나, 의료진이 지치는 일이 이곳에 표시돼요.'
    ] },
    { focus: '#p_main', side: 'right', lines: [
      '맨 위의 막대는 박멸 진행도예요. 감염자가 줄어들수록 채워지고, 감염자가 0명이 되면 100%가 돼요.',
      '아래 그래프에서는 병상 상황과 인구의 변화, 지금 감염 중인 사람의 수를 볼 수 있어요.',
      '점선은 병상의 한계예요. 중증자가 이 선을 넘지 않도록 지켜봐 주세요.'
    ] },
    { focus: '#p_grid', side: 'right', lines: [
      '이 격자는 도시의 사람들이에요. 점 하나가 한 사람이고, 색으로 상태를 알 수 있어요.',
      DIFFICULTIES[diffKey].hidden
        ? '아래 범례에서 색의 뜻을 확인할 수 있어요. 아직 증상이 없는 감염자는 눈에 보이지 않을 수 있으니 조심하세요.'
        : '아래 범례에서 각 색이 무슨 뜻인지, 몇 명인지 확인할 수 있어요.'
    ] },
    { focus: '#policy', side: 'left', lines: [
      '여기가 방역을 지휘하는 곳이에요. 맨 위에는 예산과 경제 지표가 있어요.',
      '정책마다 매일 비용이 들고, 예산이 바닥나면 정책이 자동으로 완화돼요. 정책의 자세한 내용은 개념 카드를 읽으면서 하나씩 알려드릴게요.'
    ] },
    { focus: '#notes', side: 'left', lines: [
      '마지막으로 이곳은 학습 노트예요. 상황을 겪으며 알게 되는 개념 카드가 이곳에 쌓여요.',
      '카드는 재난관리 네 단계로 나뉘어 있고, 아직 열리지 않은 카드는 번호만 보여요. 새 카드가 열리면 제가 왼쪽 아래에서 알려드릴게요.',
      '카드 제목을 누르면 제가 다시 설명해 드릴게요.',
      '그럼 시작해 볼까요? 도시의 사람들이 기다리고 있어요.'
    ] }
  ];
  const out = [];
  for (const st of steps) for (const text of st.lines) out.push({ text, focus: st.focus, side: st.side });
  return out;
}
