// model.js - 감염병 구획 모형 (S, E1, E2, I1, I2, R, D), 하루 단위 확률적 계산
// 사람 수는 정수이고, 전이는 이항분포로 뽑는다. 그래서 감염자가 0이 되면 진짜 박멸이다.

// 재현 가능한 난수 (mulberry32)
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 표준정규분포 난수 (Box-Muller)
function randNormal(rng) {
  let u = 0;
  while (u === 0) u = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

// 이항분포 B(n, p). 작은 n은 정확히, 큰 n은 정규 근사
function binom(n, p, rng) {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  if (n < 40) {
    let k = 0;
    for (let i = 0; i < n; i++) if (rng() < p) k++;
    return k;
  }
  const mean = n * p;
  const sd = Math.sqrt(n * p * (1 - p));
  if (mean < 10) {
    // 푸아송 근사 (Knuth)
    const L = Math.exp(-mean);
    let k = 0;
    let prod = 1;
    do {
      k++;
      prod *= rng();
    } while (prod > L);
    return Math.min(n, k - 1);
  }
  const k = Math.round(mean + sd * randNormal(rng));
  return Math.max(0, Math.min(n, k));
}

// 기본 매개변수 (이후 정책과 난이도가 이 값을 바꾼다)
function defaultParams() {
  return {
    N: 10000,          // 총 인구
    beta: 0.04,        // 전파 확률 (접촉 1회당)
    contacts: 10,      // 하루 접촉 수
    durE1: 3,          // E1 평균 기간(일): 잠복, 전파 불가
    durE2: 2,          // E2 평균 기간(일): 증상 전, 전파 가능
    durI1: 7,          // 경증 평균 기간(일)
    durI2: 10,         // 중증 평균 기간(일)
    severeFrac: 0.15,  // 증상이 나타난 사람 중 중증 비율
    beds: 300,         // 병상 용량
    deathWithBed: 0.15,    // 병상을 쓸 수 있는 중증자의 사망 확률
    deathWithoutBed: 0.60, // 병상이 없는 중증자의 사망 확률
    isoI2: 0.3,        // 중증자는 치료 중이라 접촉이 줄어드는 정도(전파력 배수)
    vaccEff: 0.9,      // 백신 효능: 접종자의 감염 위험이 (1 - 효능)배가 된다
    vaccRate: 0,       // 하루 접종 속도 (전체 인구 대비 비율, 정책이 바꾼다)
    testRate: 0,       // 검사: 숨은 감염자(E1, E2)를 하루에 발견할 확률 (정책이 바꾼다)
    durQ: 8,           // 격리(Q) 평균 기간(일): 남은 잠복기 + 격리
    // 난이도가 바꾸는 값 (difficulty.js)
    contactsBase: 10,  // 정책이 없을 때의 접촉 수 (방역 피로 계산용)
    fatigue: 0,        // 방역 피로: 거리두기의 접촉 감소 효과가 줄어드는 비율 (0~1)
    betaMult: 1,       // 변이로 인한 전파 확률 배수
    importRate: 0,     // 외부 유입: 하루 평균 유입 감염자 수
    waning: 0,         // 면역 약화: 회복자가 하루에 다시 S로 돌아올 확률
    vaccWaning: 0,     // 면역 약화: 접종자가 하루에 다시 S로 돌아올 확률
    bedLoss: 0         // 의료진 소진: 줄어든 병상 비율 (0~1)
  };
}

// 실질 병상 수 (의료진 소진이 반영된다)
function effBeds(p) {
  return Math.round(p.beds * (1 - p.bedLoss));
}

// 방역 피로가 반영된 실제 하루 접촉 수
function contactsEff(p) {
  return p.contacts + (p.contactsBase - p.contacts) * p.fatigue;
}

// 초기 상태
function initialState(params) {
  const seedE1 = 5;
  const seedI1 = 5;
  return {
    day: 0,
    S: params.N - seedE1 - seedI1,
    V: 0, // 백신 접종자
    E1: seedE1, E2: 0, I1: seedI1, I2: 0, R: 0, D: 0,
    Q: 0, // 검사로 발견되어 격리 중인 잠복 감염자 (전파하지 않는다)
    foundTotal: 0, foundToday: 0, // 검사로 찾은 숨은 감염자 누적, 오늘 발견
    newInfections: 0,
    imported: 0, importedToday: 0, // 외부 유입 누적, 오늘 유입
    bedsOver: 0, // 병상이 모자랐던 날 수
    peak: seedE1 + seedI1 // 지금까지의 최대 감염자 수
  };
}

// 기간(평균 d일)을 하루 이탈 확률로 바꾼다
function leaveProb(d) {
  return 1 - Math.exp(-1 / d);
}

// 실효 재생산수 R_eff: 감염자 1명이 평균 몇 명을 감염시키는가
function reff(s, p) {
  const alive = p.N - s.D;
  if (alive <= 0) return 0;
  const sev = p.severeFrac;
  // 검사로 발견되어 격리되면 전파하지 않으므로, E1/E2에서 발견되지 않고 지나가는 비율만 전파에 기여한다
  const a = p.testRate;
  const fE1 = (1 / p.durE1) / (1 / p.durE1 + a);
  const fE2 = (1 / p.durE2) / (1 / p.durE2 + a);
  const tE2 = 1 / (1 / p.durE2 + a);
  const f = fE1 * fE2;
  const infectiousDays =
    fE1 * tE2 + f * (1 - sev) * p.durI1 + sev * p.isoI2 * p.durI2;
  const susceptible = s.S + s.V * (1 - p.vaccEff);
  return p.beta * p.betaMult * contactsEff(p) * infectiousDays * (susceptible / alive);
}

// 하루 진행. 새 상태를 돌려준다.
function stepDay(s, p, rng) {
  const alive = p.N - s.D;
  const infectious = s.E2 + s.I1 + s.I2 * p.isoI2;
  const lambda = alive > 0 ? (p.beta * p.betaMult * contactsEff(p) * infectious) / alive : 0;
  const pInf = 1 - Math.exp(-lambda);

  const pInfV = 1 - Math.exp(-lambda * (1 - p.vaccEff)); // 접종자는 위험이 낮다
  const newE1 = binom(s.S, pInf, rng);              // S -> E1
  const newE1V = binom(s.V, pInfV, rng);            // V -> E1 (백신이 뚫린 경우)
  // 접종은 감염 이력이 없는 S에게만 한다
  const doses = Math.min(s.S - newE1, Math.round(p.N * p.vaccRate)); // S -> V
  const e1ToE2 = binom(s.E1, leaveProb(p.durE1), rng); // E1 -> E2
  const e2Out = binom(s.E2, leaveProb(p.durE2), rng);  // E2 -> I1 또는 I2
  const toI2 = binom(e2Out, p.severeFrac, rng);
  const toI1 = e2Out - toI2;
  const i1ToR = binom(s.I1, leaveProb(p.durI1), rng);  // I1 -> R
  const i2Out = binom(s.I2, leaveProb(p.durI2), rng);  // I2 -> R 또는 D
  const qOut = binom(s.Q, leaveProb(p.durQ), rng);     // Q -> I2(중증) 또는 R(경증은 격리 중 회복)
  const qToI2 = binom(qOut, p.severeFrac, rng);

  // 외부 유입 (S -> E1), 면역 약화 (R -> S, V -> S)
  const susLeft = s.S - newE1 - doses;
  const imported = p.importRate > 0 && susLeft > 0
    ? binom(susLeft, Math.min(1, p.importRate / susLeft), rng) : 0;
  const waneR = binom(s.R, p.waning, rng);
  const waneV = binom(s.V - newE1V, p.vaccWaning, rng);

  // 검사: 하루가 끝났을 때의 E1, E2 중 일부를 발견해 격리(Q)한다
  const e1End = s.E1 + newE1 + newE1V + imported - e1ToE2;
  const e2End = s.E2 + e1ToE2 - e2Out;
  const found1 = binom(e1End, p.testRate, rng);
  const found2 = binom(e2End, p.testRate, rng);

  // 병상이 있는 중증자 비율에 따라 사망 확률이 달라진다
  const beds = effBeds(p);
  const bedShare = s.I2 > 0 ? Math.min(1, beds / s.I2) : 1;
  const pDeath =
    bedShare * p.deathWithBed + (1 - bedShare) * p.deathWithoutBed;
  const i2ToD = binom(i2Out, pDeath, rng);
  const i2ToR = i2Out - i2ToD;

  const next = {
    day: s.day + 1,
    S: s.S - newE1 - doses - imported + waneR + waneV,
    V: s.V + doses - newE1V - waneV,
    E1: e1End - found1,
    E2: e2End - found2,
    Q: s.Q + found1 + found2 - qOut,
    I1: s.I1 + toI1 - i1ToR,
    I2: s.I2 + toI2 + qToI2 - i2Out,
    R: s.R + i1ToR + i2ToR + (qOut - qToI2) - waneR,
    D: s.D + i2ToD,
    newInfections: newE1 + newE1V + imported,
    imported: s.imported + imported, importedToday: imported,
    foundTotal: s.foundTotal + found1 + found2, foundToday: found1 + found2,
    bedsOver: s.bedsOver + (s.I2 > beds ? 1 : 0)
  };
  next.peak = Math.max(s.peak, activeCases(next));
  return next;
}

// 박멸 진행도 0~1: 최대 감염자 수 대비 현재 감염자 수를 로그 눈금으로 비교한다.
// 감염자가 0명이면 1(박멸), 감염이 다시 늘면 내려간다.
function eradicationProgress(s) {
  const active = activeCases(s);
  if (active === 0) return 1;
  if (s.peak <= 1) return 0;
  const v = 1 - Math.log(1 + active) / Math.log(1 + s.peak);
  return Math.max(0, Math.min(1, v));
}

// 현재 감염 중인 사람 수 (박멸 판정에 쓴다)
function activeCases(s) {
  return s.E1 + s.E2 + s.Q + s.I1 + s.I2;
}

// 화면에 보이는(확진·격리된) 감염자 수: 숨은 감염자(E1, E2)는 포함하지 않는다
function visibleCases(s) {
  return s.Q + s.I1 + s.I2;
}

// 확진·격리자의 7일 증가 배율 (숨은 감염자 모드에서 R_eff 대신 보여 준다). 비교할 수 없으면 null
function confirmedGrowth(history) {
  const n = history.length;
  if (n < 8) return null;
  const then = visibleCases(history[n - 8]);
  if (then < 5) return null;
  return visibleCases(history[n - 1]) / then;
}

// 숨은 감염자 모드의 박멸 진행도 0~1: 확진·격리자 기준. 실제 감염자가 남아 있으면 0.99에서 멈춘다.
function visibleProgress(s, history) {
  if (activeCases(s) === 0) return 1;
  let peak = 0;
  for (const h of history) peak = Math.max(peak, visibleCases(h));
  if (peak <= 1) return 0;
  const v = 1 - Math.log(1 + visibleCases(s)) / Math.log(1 + peak);
  return Math.min(0.99, Math.max(0, v));
}
