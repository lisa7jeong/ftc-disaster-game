// pictos.js - 하얀 선 픽토그램 부품 (SVG 조각)
// 좌표는 장면 좌표(viewBox 640x300) 기준이다. 선 색과 굵기는 CSS(.scene .part)가 정하므로
// 여기서는 모양만 그린다. 부품은 원점(0,0)이 중심이고 크기는 대략 80~90px이다.

const PICTO = {
  // 부품을 (x, y)에 s배 크기로 놓는다
  put: (x, y, s, inner) => `<g transform="translate(${x},${y}) scale(${s})">${inner}</g>`,

  shield: '<path d="M0,-40 L34,-27 L34,3 Q34,28 0,44 Q-34,28 -34,3 L-34,-27 Z"/><path d="M-14,2 L-4,13 L16,-12"/>',
  kit: '<rect x="-38" y="-24" width="76" height="56" rx="7"/><path d="M-14,-24 v-10 h28 v10"/><path d="M0,-10 v28 M-14,4 h28"/>',
  siren: '<path d="M-26,18 v-20 a26,26 0 0 1 52,0 v20"/><rect x="-36" y="18" width="72" height="14" rx="3"/>' +
    '<path d="M0,-40 v-12 M-31,-30 l-9,-9 M31,-30 l9,-9"/><path d="M-12,-4 a12,12 0 0 1 12,-12"/>',
  house: '<path d="M-44,6 L0,-36 L44,6"/><path d="M-32,0 v36 h64 v-36"/><path d="M-9,36 v-22 h18 v22"/>',
  person: '<circle cx="0" cy="-18" r="10"/><path d="M-16,30 v-18 a16,16 0 0 1 32,0 v18"/>',
  magnifier: '<circle cx="0" cy="0" r="30"/><path d="M22,22 L48,48"/>',

  // 영문 라벨. anchor: 'middle' | 'start' | 'end'
  label: (x, y, text, anchor = 'middle', size = 15) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}">${text}</text>`,

  line: (x1, y1, x2, y2, dash) =>
    `<path d="M${x1},${y1} L${x2},${y2}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`,

  // (x1,y1)에서 (x2,y2)로 향하는 화살표
  arrow(x1, y1, x2, y2, dash) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const len = 11;
    const p = k => `${(x2 - len * Math.cos(a + k)).toFixed(1)},${(y2 - len * Math.sin(a + k)).toFixed(1)}`;
    return PICTO.line(x1, y1, x2, y2, dash) + `<path d="M${p(0.5)} L${x2},${y2} L${p(-0.5)}"/>`;
  },

  // 물결선 (y 높이, x0~x1 구간)
  wave(y, x0, x1) {
    let d = `M${x0},${y}`;
    for (let x = x0; x + 40 <= x1; x += 40) d += ' q10,-10 20,0 t20,0';
    return `<path d="${d}"/>`;
  }
};

// ---------- 나머지 카드용 부품 ----------
(function () {
  const P = PICTO;
  const f = n => n.toFixed(1);

  // 바이러스: 원 + 8개의 돌기
  P.virus = (() => {
    let s = '<circle cx="0" cy="0" r="18"/>';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      s += `<path d="M${f(18 * Math.cos(a))},${f(18 * Math.sin(a))} L${f(30 * Math.cos(a))},${f(30 * Math.sin(a))}"/>` +
        `<circle cx="${f(33 * Math.cos(a))}" cy="${f(33 * Math.sin(a))}" r="3"/>`;
    }
    return s;
  })();

  P.crowd = P.put(-30, 8, 0.8, P.person) + P.put(30, 8, 0.8, P.person) + P.put(0, -2, 0.9, P.person);
  P.cracked = P.person + '<path d="M-3,10 L5,18 L-5,26 L3,34"/>';                // 금 간 사람 (취약성)
  P.bed = '<path d="M-40,-22 V32 M-40,10 H40 M40,10 V32"/><rect x="-34" y="-6" width="26" height="14" rx="6"/><path d="M-8,-2 H40 V10"/>';
  P.coin = '<circle cx="0" cy="0" r="24"/><circle cx="0" cy="0" r="17"/><path d="M0,-9 V9 M-6,-4 H3 a4,4 0 0 1 0,8 H-6"/>';
  P.bag = '<path d="M-26,36 q-12,-30 8,-52 h36 q20,22 8,52 z"/><path d="M-12,-16 h24 M-8,-26 l8,10 l8,-10"/>';
  P.bell = '<path d="M-22,14 v-12 a22,22 0 0 1 44,0 v12 l8,10 h-60 z"/><path d="M-8,30 a8,8 0 0 0 16,0"/>';
  P.flask = '<path d="M-10,-36 H10"/><path d="M-6,-36 V-12 L-28,26 q-4,10 6,10 H22 q10,0 6,-10 L6,-12 V-36"/><path d="M-18,14 H18"/>';
  P.hourglass = '<path d="M-20,-34 H20 M-20,34 H20"/><path d="M-16,-34 H16 L0,0 Z"/><path d="M-16,34 H16 L0,0 Z"/>';
  P.flag = '<path d="M0,40 V-40"/><path d="M0,-40 H34 L26,-28 L34,-16 H0"/>';
  P.cross = '<path d="M-14,-14 L14,14 M14,-14 L-14,14"/>';
  P.dial = '<circle cx="0" cy="0" r="30"/><path d="M0,0 L18,-18"/><path d="M-24,12 L-28,15 M0,-30 V-25 M24,12 L28,15"/>';

  // 배터리: n칸이 차 있다 (최대 4칸)
  P.battery = n => {
    let s = '<rect x="-36" y="-18" width="64" height="36" rx="5"/><path d="M28,-8 h8 v16 h-8"/>';
    for (let i = 0; i < n; i++) s += `<rect x="${-31 + i * 14}" y="-12" width="10" height="24" rx="2"/>`;
    return s;
  };

  // 나무: bend도만큼 휘어진다 (바닥선 y=40을 기준으로 회전)
  P.tree = bend =>
    `<path d="M-28,40 H28"/><g transform="rotate(${bend},0,40)"><path d="M0,40 V-4"/><circle cx="0" cy="-28" r="26"/></g>`;

  // 선을 점선으로 바꾼다
  P.dash = (inner, d = '5 5') => inner.replace(/<(path|circle|rect)/g, `<$1 stroke-dasharray="${d}"`);
})();
