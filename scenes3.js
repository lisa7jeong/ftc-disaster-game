// scenes3.js - 개념 카드 7~11번의 장면과 대사
// (scenes.js의 CARD_SCENES, CARD_SCRIPTS에 추가한다. 형식은 scenes.js의 설명을 따른다.)

// ---------- 7번 시간 지연과 조기경보 ----------
(function () {
  const P = PICTO;
  const title = t => ({ from: 0, now: [0], svg: P.label(24, 34, t, 'start', 16) });
  const xs = [60, 190, 320, 450, 580]; // 감염, E1, E2, 증상, 확인
  const y = 150;
  const node = (i, name) => `<circle cx="${xs[i]}" cy="${y}" r="18"/>` + P.label(xs[i], 196, name, 'middle', 13);
  const link = i => P.arrow(xs[i] + 22, y, xs[i + 1] - 22, y);
  CARD_SCENES.delay = {
    parts: [
      title('TIME DELAY · EARLY WARNING'),
      { from: 1, now: [1], svg: node(0, 'INFECTION') + link(0) + node(1, 'E1') + P.label(xs[1], 216, 'NO SPREAD', 'middle', 11) },
      { from: 2, now: [2],
        svg: link(1) + node(2, 'E2') + P.label(xs[2], 216, 'SPREADS', 'middle', 11) +
          `<path d="M${xs[0]},122 v-12 H${xs[2]} v12"/>` + P.label((xs[0] + xs[2]) / 2, 100, 'INVISIBLE', 'middle', 12) },
      { from: 3, now: [3],
        svg: link(2) + node(3, 'SYMPTOMS') + link(3) + node(4, 'CONFIRMED') +
          `<path d="M${xs[3]},122 v-12 H${xs[4]} v12"/>` + P.label((xs[3] + xs[4]) / 2, 100, 'VISIBLE = PAST', 'middle', 12) },
      // 정책을 쓴 시점과 효과가 나타나는 시점 사이의 간격
      { from: 4, now: [4],
        svg: P.arrow(60, 262, 580, 262) + P.label(320, 250, 'DELAY', 'middle', 13) +
          P.label(60, 286, 'POLICY', 'start', 12) + P.label(580, 286, 'EFFECT', 'end', 12) },
      // 앞서 울리는 조기경보
      { from: 5, now: [5], svg: P.put(330, 50, 0.55, P.bell) + P.label(366, 56, 'EARLY WARNING', 'start', 14) }
    ]
  };
  CARD_SCRIPTS.delay = [
    [0, "7번 개념 카드, '시간 지연과 조기경보'에 대해 설명드릴게요."],
    [1, '감염된 사람은 곧바로 증상이 나타나지 않아요. 먼저 E1, 전파하지 못하는 잠복기를 지나요.'],
    [2, '다음은 E2예요. 증상은 없지만 다른 사람에게 옮길 수 있어요.'],
    [3, '증상이 나타나고 확인될 때쯤이면, 화면의 숫자는 며칠 전의 감염이에요.'],
    [4, '그래서 정책의 효과도 늦게 나타나요. 증상이 눈에 띌 때 시작하면 이미 늦어요.'],
    [5, '징후를 일찍 읽는 조기경보가 중요해요. 증가 추세를 지켜봐 주세요.']
  ];
})();

// ---------- 8번 자원 배분과 상충 관계 ----------
(function () {
  const P = PICTO;
  const title = t => ({ from: 0, now: [0], svg: P.label(24, 34, t, 'start', 16) });
  // 저울: theta도만큼 오른쪽(경제)으로 기울어진다. 접시는 수평을 유지한다.
  function balance(theta) {
    const t = (theta * Math.PI) / 180;
    const cx = 350, cy = 110, L = 100;
    const lx = cx - L * Math.cos(t), ly = cy - L * Math.sin(t);
    const rx = cx + L * Math.cos(t), ry = cy + L * Math.sin(t);
    const pan = (ex, ey) =>
      `<path d="M${ex.toFixed(1)},${ey.toFixed(1)} L${(ex - 22).toFixed(1)},${(ey + 48).toFixed(1)} M${ex.toFixed(1)},${ey.toFixed(1)} ` +
      `L${(ex + 22).toFixed(1)},${(ey + 48).toFixed(1)} M${(ex - 30).toFixed(1)},${(ey + 48).toFixed(1)} H${(ex + 30).toFixed(1)}"/>`;
    return `<path d="M${cx},${cy} V230 M318,232 H382"/>` +
      `<path d="M${lx.toFixed(1)},${ly.toFixed(1)} L${rx.toFixed(1)},${ry.toFixed(1)}"/><circle cx="${cx}" cy="${cy}" r="4"/>` +
      pan(lx, ly) + pan(rx, ry) +
      P.put(lx, ly + 33, 0.5, P.person) + P.put(rx, ry + 36, 0.5, P.coin) +
      P.label(lx, ly + 78, 'DEATHS', 'middle', 13) + P.label(rx, ry + 78, 'ECONOMY', 'middle', 13);
  }
  CARD_SCENES.tradeoff = {
    parts: [
      title('TRADE-OFF'),
      // 한정된 예산이 여러 곳으로 갈라진다
      { from: 1, now: [1],
        svg: P.put(80, 140, 1, P.bag) + P.label(80, 205, 'LIMITED BUDGET', 'middle', 13) +
          P.arrow(125, 135, 215, 110) + P.arrow(125, 160, 215, 190) },
      { from: 2, to: 2, now: [2], svg: balance(0) },
      { from: 3, now: [3, 4], svg: balance(11) },
      { from: 4, now: [4],
        svg: P.label(250, 70, '?', 'middle', 40) + P.label(450, 70, '?', 'middle', 40) +
          P.label(350, 288, 'NO SINGLE ANSWER', 'middle', 14) }
    ]
  };
  CARD_SCRIPTS.tradeoff = [
    [0, "8번 개념 카드, '자원 배분과 상충 관계'에 대해 설명드릴게요."],
    [1, '예산은 한정되어 있어서 모든 걸 동시에 할 수는 없어요.'],
    [2, '거리두기는 감염을 줄이지만 경제 비용이 커요.'],
    [3, '사망과 경제 사이에서 무엇을 우선할지 선택해야 해요.'],
    [4, '중요한 건 왜 그렇게 선택했는지 설명할 수 있는 거예요. 정답은 하나만 있는 게 아니에요.']
  ];
})();

// ---------- 9번 예측하지 못한 사건과 유연한 대응 ----------
(function () {
  const P = PICTO;
  const title = t => ({ from: 0, now: [0], svg: P.label(24, 34, t, 'start', 16) });
  CARD_SCENES.uncertainty = {
    parts: [
      title('UNCERTAINTY'),
      // 계획 A: 목표까지 이어지는 길
      { from: 1, now: [1],
        svg: P.arrow(60, 210, 520, 210) + P.put(570, 185, 0.8, P.flag) + P.label(160, 236, 'PLAN A', 'middle', 14) +
          P.label(570, 246, 'GOAL', 'middle', 13) },
      // 예고 없는 변이가 길을 막는다
      { from: 2, now: [2],
        svg: P.put(300, 178, 0.8, P.virus) + P.put(300, 210, 1, P.cross) + P.label(300, 244, 'VARIANT', 'middle', 13) },
      // 예비 자원과 우회로
      { from: 3, now: [3],
        svg: '<rect x="70" y="95" width="90" height="56" rx="6"/>' + P.put(115, 123, 0.45, P.coin) +
          P.label(115, 172, 'RESERVE', 'middle', 13) +
          '<path d="M240,210 C250,110 350,110 360,210" stroke-dasharray="8 6"/>' + P.label(300, 116, 'PLAN B', 'middle', 14) },
      // 계속 점검하고 고친다
      { from: 4, now: [4],
        svg: '<path d="M470,86 A34,34 0 1 1 436,120"/><path d="M429,129 L436,119 L443,129"/>' +
          P.label(470, 176, 'MONITOR &amp; ADJUST', 'middle', 13) }
    ]
  };
  CARD_SCRIPTS.uncertainty = [
    [0, "9번 개념 카드, '예측하지 못한 사건과 유연한 대응'에 대해 설명드릴게요."],
    [1, '재난은 계획대로만 흘러가지 않아요.'],
    [2, '변이처럼 예고 없이 상황이 바뀌면, 세워 둔 계획의 전제가 무너져요.'],
    [3, '그래서 한 가지 대응에 모든 자원을 걸지 않고, 여유와 대안을 남겨 두어야 해요.'],
    [4, '그리고 상황을 계속 점검하면서 계획을 고쳐 나가야 해요.']
  ];
})();

// ---------- 10번 복구와 더 나은 재건 ----------
(function () {
  const P = PICTO;
  const title = t => ({ from: 0, now: [0], svg: P.label(24, 34, t, 'start', 16) });
  CARD_SCENES.recovery = {
    parts: [
      title('RECOVERY'),
      // 정책을 푼다
      { from: 1, now: [1], svg: P.put(90, 130, 1, P.dial) + P.label(90, 90, 'EASE POLICIES', 'middle', 13) },
      // 너무 일찍 풀면 다시 퍼진다
      { from: 2, now: [2],
        svg: P.arrow(140, 130, 215, 130) + P.put(258, 130, 0.8, P.virus) +
          '<path d="M250,170 C220,235 130,235 100,172"/><path d="M92,182 L100,172 L110,180"/>' +
          P.label(190, 262, 'TOO EARLY → RESURGE', 'middle', 13) },
      // 무너진 집에서 새 집으로
      { from: 3, now: [3],
        svg: P.put(400, 130, 1, P.dash(P.house)) + P.arrow(452, 130, 494, 130) + P.put(548, 130, 1, P.house) },
      // 병상과 방패가 더해진 튼튼한 기초
      { from: 4, now: [4],
        svg: '<rect x="494" y="170" width="108" height="38" rx="3"/>' + P.put(522, 192, 0.32, P.bed) +
          P.put(574, 189, 0.32, P.shield) + P.label(604, 236, 'BUILD BACK BETTER', 'end', 13) }
    ]
  };
  CARD_SCRIPTS.recovery = [
    [0, "10번 개념 카드, '복구와 더 나은 재건'에 대해 설명드릴게요."],
    [1, '위기가 줄면 정책을 푸는 복구가 필요해요.'],
    [2, '하지만 너무 이르게 풀면 다시 퍼져요.'],
    [3, '좋은 복구는 원래대로 돌아가는 게 아니에요.'],
    [4, '병상과 연구 같은 역량을 남겨서, 다음 재난에 대비하는 더 나은 재건이에요.']
  ];
})();

// ---------- 11번 회복탄력성 ----------
(function () {
  const P = PICTO;
  const title = t => ({ from: 0, now: [0], svg: P.label(24, 34, t, 'start', 16) });
  const beds = [0, 1, 2, 3].map(i => {
    const bed = P.put(215 + i * 64, 215, 0.5, P.bed);
    return i < 2 ? bed : P.dash(bed);
  }).join('');
  CARD_SCENES.resilience = {
    parts: [
      title('RESILIENCE'),
      // 충격에 휘어진 나무 (4단계까지)
      { from: 1, to: 4, now: [1],
        svg: P.arrow(8, 118, 62, 118) + P.label(14, 102, 'SHOCK', 'start', 12) + P.put(95, 150, 1, P.tree(22)) },
      // 의료진의 소진
      { from: 2, now: [2], svg: P.put(280, 95, 1.2, P.battery(2)) + P.label(280, 150, 'STAFF BURNOUT', 'middle', 13) },
      // 쓸 수 있는 병상(실질 역량)이 줄어든다
      { from: 3, now: [3], svg: beds + P.label(311, 192, 'REAL CAPACITY ↓', 'middle', 13) },
      // 여유 확보
      { from: 4, now: [4],
        svg: '<path d="M205,244 v10 H417 v-10"/>' + P.label(311, 270, 'KEEP A BUFFER', 'middle', 13) },
      // 충전하고 다시 곧게 선 나무
      { from: 5, now: [5],
        svg: P.put(95, 150, 1, P.tree(0)) + P.label(95, 214, 'RESILIENCE', 'middle', 13) +
          P.put(540, 110, 1.1, P.battery(4)) + '<path d="M478,92 L466,112 H478 L468,132"/>' + P.label(540, 165, 'RECHARGE', 'middle', 13) }
    ]
  };
  CARD_SCRIPTS.resilience = [
    [0, "11번 개념 카드, '회복탄력성'에 대해 설명드릴게요."],
    [1, '회복탄력성은 충격을 견디고 빠르게 회복하는 능력이에요.'],
    [2, '의료진은 한계 상태가 길어질수록 지쳐요.'],
    [3, '지치면 쓸 수 있는 병상, 즉 실질 역량이 줄어들어요.'],
    [4, '한계 근처에서 오래 운영하지 않도록 여유를 확보해 주세요.'],
    [5, '의료진이 쉬고 회복할 수 있어야, 다음 충격도 견딜 수 있어요.']
  ];
})();
