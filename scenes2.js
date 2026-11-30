// scenes2.js - 개념 카드 2~5번의 장면과 대사
// (scenes.js의 CARD_SCENES, CARD_SCRIPTS에 추가한다. 형식은 scenes.js의 설명을 따른다.)

// ---------- 2번 위험은 무엇으로 이루어지나 ----------
(function () {
  const P = PICTO;
  const title = t => ({ from: 0, now: [0], svg: P.label(24, 34, t, 'start', 16) });
  const op = (x, ch) => P.label(x, 162, ch, 'middle', 44);
  CARD_SCENES.risk = {
    parts: [
      title('RISK FORMULA'),
      { from: 1, now: [1], svg: op(142, '×') + op(288, '×') + op(444, '÷') },
      { from: 2, now: [2, 6], svg: P.put(70, 130, 1, P.virus) + P.label(70, 205, 'HAZARD', 'middle', 14) },
      { from: 3, now: [3, 6], svg: P.put(215, 130, 1, P.crowd) + P.label(215, 205, 'EXPOSURE', 'middle', 14) },
      { from: 4, now: [4, 6], svg: P.put(360, 130, 1, P.cracked) + P.label(360, 205, 'VULNERABILITY', 'middle', 14) },
      { from: 5, now: [5, 6],
        svg: P.put(498, 138, 0.6, P.bed) + P.put(560, 132, 0.6, P.shield) + P.label(528, 205, 'CAPACITY', 'middle', 14) },
      { from: 6, now: [6],
        svg: P.label(70, 236, '↑ MASK', 'middle', 12) + P.label(215, 236, '↑ DISTANCING', 'middle', 12) +
          P.label(528, 236, '↑ BEDS · BUDGET', 'middle', 12) }
    ]
  };
  CARD_SCRIPTS.risk = [
    [0, "2번 개념 카드, '위험은 무엇으로 이루어지나'에 대해 설명드릴게요."],
    [1, '위험은 위해, 노출, 취약성이 곱해지고 대응 역량으로 나뉜 값이에요.'],
    [2, '위해는 병원체의 전파력과 중증도예요. 바이러스가 얼마나 위험한지를 말해요.'],
    [3, '노출은 사람들의 접촉 수예요. 많이 만날수록 노출이 커져요.'],
    [4, '취약성은 중증으로 갈 가능성이에요. 같은 감염이라도 취약한 사람은 더 위험해요.'],
    [5, '대응 역량은 병상과 예산이에요. 역량이 클수록 위험은 줄어요.'],
    [6, '마스크는 위해를, 거리두기는 노출을, 병상은 역량을 바꿔요. 어느 항목을 줄이는 행동인지 구분해 보세요.']
  ];
})();

// ---------- 3번 경계 밖의 위험 ----------
(function () {
  const P = PICTO;
  const title = t => ({ from: 0, now: [0], svg: P.label(24, 34, t, 'start', 16) });
  const boundary = '<ellipse cx="350" cy="170" rx="150" ry="95" stroke-dasharray="8 6"/>';
  CARD_SCENES.external = {
    parts: [
      title('EXTERNAL RISK'),
      // 관리하는 범위(점선 경계)와 그 안의 도시
      { from: 1, now: [1],
        svg: boundary + P.put(318, 205, 0.5, P.house) + P.put(382, 205, 0.5, P.house) +
          P.label(350, 292, 'INSIDE', 'middle', 14) + P.label(24, 70, 'OUTSIDE', 'start', 14) },
      // 안쪽을 지켜도 바깥에서 계속 들어온다
      { from: 2, now: [2],
        svg: P.put(350, 130, 0.7, P.shield) + P.put(60, 135, 0.6, P.virus) + P.put(60, 215, 0.6, P.virus) +
          P.arrow(100, 135, 265, 150) + P.arrow(100, 215, 265, 195) + P.label(60, 262, 'IMPORTED', 'middle', 13) },
      // 경계에서 살핀다
      { from: 3, now: [3],
        svg: P.put(250, 243, 0.8, P.magnifier) + P.label(235, 286, 'BORDER WATCH', 'end', 13) },
      // 유입이 끝날 때까지 버틴다
      { from: 4, now: [4],
        svg: P.put(575, 160, 1, P.hourglass) + P.label(575, 225, 'SUSTAINABLE', 'middle', 14) }
    ]
  };
  CARD_SCRIPTS.external = [
    [0, "3번 개념 카드, '경계 밖의 위험'에 대해 설명드릴게요."],
    [1, '재난은 우리가 관리하는 범위 밖에서 들어오기도 해요.'],
    [2, '안에서 아무리 잘 막아도, 밖에서 감염자가 계속 들어오면 위험은 사라지지 않아요.'],
    [3, '그래서 경계 관리와 감시가 필요해요.'],
    [4, '유입이 끝날 때까지 버틸 수 있는, 지속 가능한 대응을 정하는 것이 중요해요.']
  ];
})();

// ---------- 4번 예방 투자의 가치 ----------
(function () {
  const P = PICTO;
  const title = t => ({ from: 0, now: [0], svg: P.label(24, 34, t, 'start', 16) });
  CARD_SCENES.prevention = {
    parts: [
      title('PREVENTION VALUE'),
      // 비용을 비교하는 축
      { from: 1, now: [1], svg: P.line(60, 250, 480, 250) + P.line(60, 250, 60, 70) + P.label(70, 82, 'COST', 'start', 13) },
      // 미리 하는 작은 투자
      { from: 2, now: [2],
        svg: '<rect x="130" y="205" width="60" height="45"/>' + P.put(160, 178, 0.6, P.coin) +
          P.label(160, 274, 'INVEST NOW', 'middle', 13) },
      // 재난이 닥친 뒤의 큰 비용
      { from: 3, now: [3],
        svg: '<rect x="300" y="100" width="60" height="150"/>' + P.put(330, 72, 0.6, P.virus) +
          P.label(330, 274, 'COST LATER', 'middle', 13) },
      // 백신 연구: 사후 비용이 줄어든다
      { from: 4, now: [4],
        svg: P.put(460, 150, 1, P.flask) + P.label(460, 222, 'RESEARCH', 'middle', 13) +
          P.arrow(425, 150, 372, 175) + P.dash('<rect x="300" y="190" width="60" height="60"/>') }
    ]
  };
  CARD_SCRIPTS.prevention = [
    [0, "4번 개념 카드, '예방 투자의 가치'에 대해 설명드릴게요."],
    [1, '재난이 닥친 뒤의 대응보다, 닥치기 전의 투자가 더 적은 비용으로 더 많은 생명을 지키는 경우가 많아요.'],
    [2, '사전 투자는 눈에 띄지 않고 비용만 드는 것처럼 보여요.'],
    [3, '하지만 재난이 닥치면 사후 대응의 비용은 훨씬 커져요.'],
    [4, '백신 연구가 그래요. 당장은 성과가 없지만, 완성되는 순간 판세를 바꿔요.']
  ];
})();

// ---------- 5번 한계 용량과 연쇄 실패 ----------
(function () {
  const P = PICTO;
  const title = t => ({ from: 0, now: [0], svg: P.label(24, 34, t, 'start', 16) });
  const six = [0, 1, 2, 3, 4, 5];
  CARD_SCENES.capacity = {
    parts: [
      title('CAPACITY LIMIT'),
      // 병상과 한계선
      { from: 1, now: [1],
        svg: six.map(i => P.put(70 + i * 58, 125, 0.55, P.bed)).join('') + P.line(392, 72, 392, 162, '6 5') +
          P.label(392, 62, 'BEDS LIMIT', 'middle', 13) },
      // 환자가 병상을 채운다
      { from: 2, now: [2], svg: six.map(i => P.put(70 + i * 58, 92, 0.32, P.person)).join('') },
      // 병상 밖의 환자
      { from: 3, now: [3],
        svg: [430, 470, 510].map(x => P.put(x, 122, 0.42, P.person) + P.put(x, 76, 0.5, P.cross)).join('') +
          P.label(470, 172, 'NO BED', 'middle', 13) },
      // 사망 위험이 한계를 넘으면 급격히 오른다
      { from: 4, now: [4, 5],
        svg: P.line(60, 196, 60, 285) + P.line(60, 285, 400, 285) +
          '<path d="M60,276 C150,274 215,270 270,262 C300,250 312,222 330,200"/>' + P.line(270, 196, 270, 285, '6 5') +
          P.label(276, 190, 'CAPACITY LIMIT', 'start', 13) + P.label(338, 226, 'DEATH RISK', 'start', 13) },
      // 한계 전에 대비
      { from: 5, now: [5], svg: P.label(60, 230, 'BEFORE THE LIMIT', 'start', 13) + P.arrow(60, 244, 262, 244) }
    ]
  };
  CARD_SCRIPTS.capacity = [
    [0, "5번 개념 카드, '한계 용량과 연쇄 실패'에 대해 설명드릴게요."],
    [1, '시스템에는 감당할 수 있는 한계가 있어요. 병상이 그 예예요.'],
    [2, '환자가 늘면 병상이 차올라요.'],
    [3, '병상이 가득 차면, 치료를 받지 못하는 중증자가 생겨요.'],
    [4, '사망 확률은 한계를 넘는 순간 천천히 늘지 않고 급격히 올라가요.'],
    [5, '그래서 한계에 닿은 뒤가 아니라 닿기 전에 대비해야 해요.']
  ];
})();
