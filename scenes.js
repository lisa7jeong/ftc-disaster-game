// scenes.js - 개념 카드 설명에 쓰는 장면(하얀 픽토그램)과, 그림과 맞춘 대사
// 장면은 부분(part)의 목록이다. part.from 단계부터 보이고, part.now 단계(기본: from)에서는 굵게 강조된다.
// 대사는 [단계, 문장]의 목록이다. 대사가 한 줄 넘어갈 때마다 단계가 올라가며 그림이 하나씩 쌓인다.
// 이 파일에는 1번(cycle), 6번(surveillance)이 있고, 나머지 카드는 scenes2.js, scenes3.js에 있다.

const CARD_SCENES = {};
const CARD_SCRIPTS = {};

// ---------- 1번 재난관리 4단계 ----------
(function () {
  const xs = [90, 247, 403, 560]; // 네 단계 아이콘의 x 위치
  const y = 105;
  const node = (i, icon, name) => PICTO.put(xs[i], y, 1, icon) + PICTO.label(xs[i], 178, name, 'middle', 14);
  CARD_SCENES.cycle = {
    parts: [
      // 항상 보이는 제목
      { from: 0, now: [0], svg: PICTO.label(320, 34, 'DISASTER MANAGEMENT CYCLE', 'middle', 16) },
      // 단계 사이의 흐름 (점선 화살표)
      { from: 1, now: [1],
        svg: PICTO.arrow(xs[0] + 56, y, xs[1] - 56, y, '6 6') + PICTO.arrow(xs[1] + 56, y, xs[2] - 56, y, '6 6') +
          PICTO.arrow(xs[2] + 56, y, xs[3] - 56, y, '6 6') },
      // 마지막 단계에서 처음으로 돌아가는 화살표
      { from: 1, now: [1, 5, 6],
        svg: `<path d="M${xs[3]},205 C${xs[3]},275 ${xs[0]},275 ${xs[0]},205" stroke-dasharray="6 6"/>` +
          `<path d="M${xs[0] - 8},217 L${xs[0]},205 L${xs[0] + 8},217"/>` },
      { from: 2, now: [2, 6], svg: node(0, PICTO.shield, 'MITIGATION') },
      { from: 3, now: [3, 6], svg: node(1, PICTO.kit, 'PREPAREDNESS') },
      { from: 4, now: [4, 6], svg: node(2, PICTO.siren, 'RESPONSE') },
      { from: 5, now: [5, 6], svg: node(3, PICTO.house, 'RECOVERY') }
    ]
  };
  CARD_SCRIPTS.cycle = [
    [0, "1번 개념 카드, '재난관리 4단계'를 설명드릴게요."],
    [1, '재난은 한 번의 대응으로 끝나지 않고, 네 단계가 순환해요.'],
    [2, '첫째는 예방·완화예요. 위험 자체를 줄이는 단계로, 마스크와 환기가 여기에 속해요.'],
    [3, '둘째는 대비예요. 닥치기 전에 역량을 쌓는 단계로, 병상 확충과 백신 연구가 있어요.'],
    [4, '셋째는 대응이에요. 닥친 뒤에 피해를 줄이는 단계로, 거리두기와 백신 접종이 있어요.'],
    [5, '마지막은 복구예요. 일상을 되찾고 다음 재난에 대비하는 단계예요.'],
    [6, '감염자를 모두 없애면서, 사망과 경제 피해를 줄이는 것이 당신의 임무예요.']
  ];
})();

// ---------- 6번 감시와 검사 (빙산) ----------
(function () {
  const P = PICTO;
  const people = (list, scale, dash) =>
    list.map(([x, yy]) => P.put(x, yy, scale, P.person.replace(/<(circle|path)/g, dash ? `<$1 stroke-dasharray="${dash}"` : '<$1'))).join('');
  const tip = '<path d="M255,135 L290,78 L318,100 L346,58 L392,135 Z"/>';
  const under = '<path d="M215,135 L430,135 L478,190 L420,262 L312,284 L222,252 L172,190 Z"/>';
  CARD_SCENES.surveillance = {
    parts: [
      { from: 0, now: [0], svg: P.label(24, 34, 'SURVEILLANCE · TESTING', 'start', 16) },
      // 물 위에 보이는 부분
      { from: 1, now: [1],
        svg: P.wave(135, 20, 620) + tip + people([[300, 119], [328, 119], [356, 119]], 0.42) +
          P.line(392, 100, 470, 100) + P.label(480, 105, 'VISIBLE', 'start') },
      // 물 아래 숨은 부분
      { from: 2, now: [2],
        svg: under + people([[265, 190], [305, 205], [350, 190], [390, 205], [290, 240], [350, 245]], 0.5, '4 4') +
          P.line(452, 215, 470, 215) + P.label(480, 220, 'HIDDEN', 'start') },
      // 돋보기: 물속을 비춘다
      { from: 3, now: [3, 4],
        svg: P.put(330, 205, 1, P.magnifier) + P.line(378, 253, 470, 253) + P.label(480, 258, 'SURVEILLANCE', 'start') },
      // 찾아낸 사람을 격리
      { from: 4, now: [4],
        svg: '<rect x="40" y="170" width="100" height="80" rx="6"/>' + people([[75, 226], [105, 226]], 0.5) +
          P.arrow(205, 215, 148, 215) + P.label(90, 272, 'FOUND → ISOLATED', 'middle', 13) },
      // 결론은 확인한 뒤에
      { from: 5, now: [5],
        svg: P.label(420, 78, '?', 'middle', 52) + P.label(452, 66, 'VERIFY FIRST', 'start') }
    ]
  };
  CARD_SCRIPTS.surveillance = [
    [0, "6번 개념 카드, '감시와 검사'를 설명드릴게요."],
    [1, '재난 초기에는 눈에 보이는 피해가 전체의 일부일 뿐이에요.'],
    [2, '물 아래에는 증상이 없어서 보이지 않는 감염자가 숨어 있어요.'],
    [3, '검사와 추적은 보이지 않는 위험을 찾아내는 감시 수단이에요.'],
    [4, '하루에 찾아낸 수가 많다는 건 숨은 감염자가 많다는 신호이기도 해요.'],
    [5, '그래서 확진자가 줄었다는 결론은, 확인한 뒤에 내려야 해요.']
  ];
})();

// 단계에 따라 각 부분이 보이는지(show), 강조되는지(now)를 계산한다
// part.to가 있으면 그 단계까지만 보인다 (그림이 다른 그림으로 바뀔 때 쓴다)
function sceneVisibility(scene, step) {
  return scene.parts.map(p => ({
    show: p.from <= step && (p.to === undefined || step <= p.to),
    now: (p.now || [p.from]).includes(step)
  }));
}
