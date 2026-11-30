// chart.js - 인구 격자, 시계열 그래프, 병상 게이지를 canvas로 그린다

// 구획 순서와 색 (배경이 어두운 화면 기준)
const COMPARTMENTS = [
  { key: 'S',  label: 'S 감염 안 됨',        color: '#4a6a8a' },
  { key: 'V',  label: 'V 백신 접종',         color: '#4db8ff' },
  { key: 'E1', label: 'E1 잠복(전파 불가)',  color: '#e6c84a' },
  { key: 'E2', label: 'E2 잠복(전파 가능)',  color: '#f08a24' },
  { key: 'Q',  label: 'Q 격리(발견됨)',      color: '#c792ea' },
  { key: 'I1', label: 'I1 경증',             color: '#e8556d' },
  { key: 'I2', label: 'I2 중증',             color: '#b01030' },
  { key: 'R',  label: 'R 회복',              color: '#3fb27f' },
  { key: 'D',  label: 'D 사망',              color: '#d8d8d8' }
];

// 숨은 감염자(E1, E2) 비공개 모드: E1, E2는 S와 같은 색으로 섞어 그린다
let hideLatent = false;
function setHideLatent(b) { hideLatent = b; }
function chartColor(c) {
  return hideLatent && (c.key === 'E1' || c.key === 'E2') ? COMPARTMENTS[0].color : c.color;
}

// ---------- 인구 격자 ----------
// 사람마다 고정된 무작위 순위(rank)를 주고, 구획별로 순위 구간을 나눠 색을 칠한다.
// 위치는 흩어져 있고 색만 바뀌므로 확산이 점점 번지는 것처럼 보인다.
let gridRank = null;

function initGrid(n, seed) {
  const rng = makeRng(seed);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  gridRank = new Uint32Array(n);
  order.forEach((cell, rank) => { gridRank[cell] = rank; });
}

function drawGrid(canvas, s, p) {
  const n = p.N;
  const side = Math.ceil(Math.sqrt(n));
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(side, side);
  // 순위 구간 경계: S, E1, E2, I1, I2, R, D 순으로 쌓는다
  const bounds = [];
  let acc = 0;
  for (const c of COMPARTMENTS) {
    acc += s[c.key];
    bounds.push(acc);
  }
  const rgb = COMPARTMENTS.map(c => [
    parseInt(chartColor(c).slice(1, 3), 16),
    parseInt(chartColor(c).slice(3, 5), 16),
    parseInt(chartColor(c).slice(5, 7), 16)
  ]);
  for (let cell = 0; cell < side * side; cell++) {
    const o = cell * 4;
    if (cell >= n) { img.data[o + 3] = 0; continue; }
    const r = gridRank[cell];
    let k = 0;
    while (k < bounds.length - 1 && r >= bounds[k]) k++;
    img.data[o] = rgb[k][0];
    img.data[o + 1] = rgb[k][1];
    img.data[o + 2] = rgb[k][2];
    img.data[o + 3] = 255;
  }
  // 작은 이미지를 만들어 확대해서 그린다 (점이 또렷하게 보이도록)
  const tmp = document.createElement('canvas');
  tmp.width = side; tmp.height = side;
  tmp.getContext('2d').putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(tmp, 0, 0, canvas.width, canvas.height);
}

// ---------- 시계열 그래프 ----------
function chartFrame(ctx, w, h, m, xMax, yMax, yTitle) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#9aa7b5';
  ctx.strokeStyle = '#2c3947';
  ctx.font = '11px sans-serif';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = m.t + ((h - m.t - m.b) * i) / 4;
    ctx.beginPath(); ctx.moveTo(m.l, y); ctx.lineTo(w - m.r, y); ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(yMax * (1 - i / 4)), m.l - 4, y + 4);
  }
  ctx.textAlign = 'center';
  for (let i = 0; i <= 4; i++) {
    const x = m.l + ((w - m.l - m.r) * i) / 4;
    ctx.fillText(Math.round((xMax * i) / 4), x, h - m.b + 14);
  }
  ctx.textAlign = 'left';
  ctx.fillText(yTitle, m.l, m.t - 6);
}

// 정책을 바꾼 날에 세로선을 긋는다
function drawEvents(ctx, events, px, m, h) {
  if (!events || events.length === 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 3]);
  for (const e of events) {
    const x = px(e.day);
    ctx.beginPath(); ctx.moveTo(x, m.t); ctx.lineTo(x, h - m.b); ctx.stroke();
  }
  ctx.restore();
}

// 위 그래프: 전체 인구 누적 영역 (구획 비율이 한눈에 보인다)
function drawStacked(canvas, history, p, events) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const m = { l: 40, r: 10, t: 18, b: 22 };
  const xMax = Math.max(60, history.length - 1);
  chartFrame(ctx, w, h, m, xMax, p.N, '전체 인구(명)');
  const px = d => m.l + ((w - m.l - m.r) * d) / xMax;
  const py = v => m.t + (h - m.t - m.b) * (1 - v / p.N);
  const base = new Array(history.length).fill(0);
  // 아래부터 D, R, I2, I1, E2, E1, S 순으로 쌓는다
  for (const c of [...COMPARTMENTS].reverse()) {
    ctx.beginPath();
    history.forEach((s, d) => {
      const y = py(base[d] + s[c.key]);
      d === 0 ? ctx.moveTo(px(d), y) : ctx.lineTo(px(d), y);
    });
    for (let d = history.length - 1; d >= 0; d--) ctx.lineTo(px(d), py(base[d]));
    ctx.closePath();
    ctx.fillStyle = chartColor(c);
    ctx.fill();
    history.forEach((s, d) => { base[d] += s[c.key]; });
  }
  drawEvents(ctx, events, px, m, h);
}

// 아래 그래프: 감염 중인 구획(E1, E2, I1, I2)의 선 그래프와 병상 용량선
function drawActive(canvas, history, p, events) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const m = { l: 40, r: 10, t: 18, b: 22 };
  const xMax = Math.max(60, history.length - 1);
  const beds = effBeds(p);
  // 숨은 감염자 모드에서는 E1, E2 선을 그리지 않고, 눈금에도 반영하지 않는다
  const lineKeys = hideLatent ? ['Q', 'I1', 'I2'] : ['E1', 'E2', 'Q', 'I1', 'I2'];
  let peak = beds * 1.2;
  for (const s of history) {
    for (const key of lineKeys) peak = Math.max(peak, s[key]);
  }
  const yMax = Math.ceil(peak / 100) * 100;
  chartFrame(ctx, w, h, m, xMax, yMax, hideLatent ? '확진·격리 중인 사람(명)  점선=병상 용량' : '감염 중인 사람(명)  점선=병상 용량');
  const px = d => m.l + ((w - m.l - m.r) * d) / xMax;
  const py = v => m.t + (h - m.t - m.b) * (1 - v / yMax);
  ctx.lineWidth = 2;
  for (const key of lineKeys) {
    const c = COMPARTMENTS.find(x => x.key === key);
    ctx.strokeStyle = c.color;
    ctx.beginPath();
    history.forEach((s, d) => {
      d === 0 ? ctx.moveTo(px(d), py(s[key])) : ctx.lineTo(px(d), py(s[key]));
    });
    ctx.stroke();
  }
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(m.l, py(beds));
  ctx.lineTo(w - m.r, py(beds));
  ctx.stroke();
  ctx.setLineDash([]);
  drawEvents(ctx, events, px, m, h);
}

// ---------- 병상 게이지 ----------
function drawBeds(canvas, s, p) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const barH = 22;
  const y = 22;
  const beds = effBeds(p);
  const scaleMax = Math.max(p.beds * 2, s.I2);
  const ratio = v => (v / scaleMax) * (w - 2);
  ctx.fillStyle = '#243140';
  ctx.fillRect(0, y, w, barH);
  const used = Math.min(s.I2, beds);
  ctx.fillStyle = '#3fb27f';
  ctx.fillRect(1, y + 1, ratio(used), barH - 2);
  if (s.I2 > beds) {
    ctx.fillStyle = '#e03050';
    ctx.fillRect(1 + ratio(beds), y + 1, ratio(s.I2 - beds), barH - 2);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  const cx = 1 + ratio(beds);
  ctx.beginPath(); ctx.moveTo(cx, y - 5); ctx.lineTo(cx, y + barH + 5); ctx.stroke();
  ctx.fillStyle = '#c8d2dc';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('중증자 ' + s.I2 + '명 / 병상 ' + beds + (beds < p.beds ? ' (명목 ' + p.beds + ')' : ''), 0, 14);
  if (s.I2 > beds) {
    ctx.fillStyle = '#ff7088';
    ctx.textAlign = 'right';
    ctx.fillText('병상 부족! 사망 확률 상승', w, 14);
  }
}
