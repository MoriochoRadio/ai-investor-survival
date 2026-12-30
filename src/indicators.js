// 지표 계산. 모든 값은 그날 종가까지의 자료만 쓰고, 대략 -1 ~ 1 로 맞춘다. 자료가 없으면 0(중립).
// 고가와 저가가 없는 자료가 있어서 모든 시장을 똑같이 종가(와 거래량)로만 계산한다.

const NaNs = n => new Float64Array(n).fill(NaN);
const squash = Math.tanh;

export function sma(x, n) {               // 값이 빠진 날이 끼면 그 구간은 비운다
  const out = NaNs(x.length); let s = 0, bad = 0;
  for (let i = 0; i < x.length; i++) {
    if (Number.isNaN(x[i])) bad++; else s += x[i];
    if (i >= n) { if (Number.isNaN(x[i - n])) bad--; else s -= x[i - n]; }
    if (i >= n - 1 && !bad) out[i] = s / n;
  }
  return out;
}
export function ema(x, n) {               // 첫 n개의 평균에서 시작하는 표준 방식
  const out = NaNs(x.length), k = 2 / (n + 1); let e = 0, m = 0, s = 0;
  for (let i = 0; i < x.length; i++) {
    if (Number.isNaN(x[i])) continue;
    if (m < n) { s += x[i]; m++; if (m === n) { e = s / n; out[i] = e; } }
    else { e += k * (x[i] - e); out[i] = e; }
  }
  return out;
}
export function rsi(x, n) {               // 와일더 방식
  const out = NaNs(x.length); let g = 0, l = 0;
  for (let i = 1; i < x.length; i++) {
    const d = x[i] - x[i - 1], u = d > 0 ? d : 0, w = d < 0 ? -d : 0;
    if (i <= n) { g += u / n; l += w / n; } else { g = (g * (n - 1) + u) / n; l = (l * (n - 1) + w) / n; }
    if (i >= n) out[i] = l === 0 ? (g === 0 ? 50 : 100) : 100 - 100 / (1 + g / l);
  }
  return out;
}
export function macd(x, f = 12, s = 26, sig = 9) {
  const a = ema(x, f), b = ema(x, s), line = NaNs(x.length);
  for (let i = 0; i < x.length; i++) line[i] = a[i] - b[i];
  const signal = ema(line, sig), hist = NaNs(x.length);
  for (let i = 0; i < x.length; i++) hist[i] = line[i] - signal[i];
  return { line, signal, hist };
}
export function extreme(x, n, max) {      // 최근 n일의 최고(또는 최저)와 그날의 위치
  const v = NaNs(x.length), at = new Int32Array(x.length), q = []; let h = 0;
  for (let i = 0; i < x.length; i++) {
    while (q.length > h && (max ? x[q[q.length - 1]] <= x[i] : x[q[q.length - 1]] >= x[i])) q.pop();
    q.push(i); if (q[h] <= i - n) h++;
    if (i >= n - 1) { v[i] = x[q[h]]; at[i] = q[h]; }
  }
  return { v, at };
}
export function stdev(x, n) {
  const out = NaNs(x.length); let s = 0, s2 = 0, bad = 0;
  for (let i = 0; i < x.length; i++) {
    const add = x[i]; if (Number.isNaN(add)) bad++; else { s += add; s2 += add * add; }
    if (i >= n) { const o = x[i - n]; if (Number.isNaN(o)) bad--; else { s -= o; s2 -= o * o; } }
    if (i >= n - 1 && !bad) out[i] = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2));
  }
  return out;
}
export function retracement(x, n) {       // 최근 n일 고점과 저점 사이에서 얼마나 되돌렸나
  const hi = extreme(x, n, true), lo = extreme(x, n, false), r = NaNs(x.length), up = new Int8Array(x.length);
  for (let i = n - 1; i < x.length; i++) {
    const span = hi.v[i] - lo.v[i]; if (!(span > 0)) continue;
    up[i] = hi.at[i] > lo.at[i] ? 1 : -1;                 // 1: 오른 뒤 눌림, -1: 내린 뒤 반등
    r[i] = up[i] > 0 ? (hi.v[i] - x[i]) / span : (x[i] - lo.v[i]) / span;
  }
  return { r, up };
}

// 이름, 무리, 변형. say(값)은 해설에 쓰는 말이다.
export const INDICATORS = [
  { id: 'sma', name: '이동평균선', group: '추세', v: [20, 60, 200], unit: n => `${n}일`, hi: '이동평균선 위에 있어서', lo: '이동평균선 아래로 처져서' },
  { id: 'cross', name: '골든크로스', group: '추세', v: [[5, 20], [20, 60], [50, 200]], unit: n => `${n[0]}·${n[1]}일`, hi: '짧은 평균선이 긴 평균선 위라서', lo: '짧은 평균선이 긴 평균선 밑이라서' },
  { id: 'macd', name: 'MACD', group: '추세', v: [[6, 13, 5], [12, 26, 9], [24, 52, 18]], unit: n => n.join('·'), hi: 'MACD가 위로 꺾여서', lo: 'MACD가 아래로 꺾여서' },
  { id: 'dc', name: '돌파 채널', group: '추세', v: [20, 55, 120], unit: n => `${n}일`, hi: '최근 고점 근처까지 올라와서', lo: '최근 저점 근처까지 밀려서' },
  { id: 'er', name: '추세 효율', group: '추세', v: [10, 20, 60], unit: n => `${n}일`, hi: '곧게 오르고 있어서', lo: '곧게 내리고 있어서' },
  { id: 'slope', name: '회귀 기울기', group: '추세', v: [20, 60, 120], unit: n => `${n}일`, hi: '추세선이 위를 향해서', lo: '추세선이 아래를 향해서' },
  { id: 'ichi', name: '일목균형표', group: '추세', v: [[9, 26, 52]], unit: n => n.join('·'), hi: '구름대 위로 올라서', lo: '구름대 밑으로 떨어져서' },
  { id: 'rsi', name: 'RSI', group: '과열', v: [7, 14, 28], unit: n => `${n}일`, hi: 'RSI가 과열 쪽이라서', lo: 'RSI가 바닥 쪽이라서' },
  { id: 'stoch', name: '스토캐스틱', group: '과열', v: [14, 40], unit: n => `${n}일`, hi: '스토캐스틱이 꼭대기라서', lo: '스토캐스틱이 바닥이라서' },
  { id: 'bb', name: '볼린저 밴드', group: '과열', v: [20, 60], unit: n => `${n}일`, hi: '볼린저 밴드 위쪽까지 와서', lo: '볼린저 밴드 아래쪽까지 와서' },
  { id: 'streak', name: '연속 상승·하락', group: '과열', v: [0], unit: () => '연속', hi: '며칠째 연달아 올라서', lo: '며칠째 연달아 내려서' },
  { id: 'roc', name: '모멘텀', group: '추세', v: [10, 60, 250], unit: n => `${n}일`, hi: '그동안 많이 올라서', lo: '그동안 많이 내려서' },
  { id: 'fib', name: '황금비율', group: '황금비율', v: [[60, .618], [120, .618], [60, .382], [120, .382]], unit: n => `${n[0]}일 ${n[1]}`, hi: n => `오른 폭의 ${Math.round((n?.[1] ?? .618) * 1000) / 10}%를 되돌린 자리라서`, lo: n => `내린 폭의 ${Math.round((n?.[1] ?? .618) * 1000) / 10}%를 반등한 자리라서` },
  { id: 'dd', name: '고점 대비 낙폭', group: '위험', v: [60, 250], unit: n => `${n}일`, hi: '고점 가까이 붙어 있어서', lo: '고점에서 많이 빠져서' },
  { id: 'vol', name: '변동성', group: '위험', v: [[10, 60], [20, 250]], unit: n => `${n[0]}·${n[1]}일`, hi: '출렁임이 커져서', lo: '출렁임이 잦아들어서' },
  { id: 'obv', name: 'OBV', group: '거래량', v: [20, 60], unit: n => `${n}일`, hi: '거래량이 오르는 날에 몰려서', lo: '거래량이 내리는 날에 몰려서' },
  { id: 'surge', name: '거래량 급증', group: '거래량', v: [20], unit: n => `${n}일`, hi: '거래량이 확 늘어서', lo: '거래량이 말라서' },
  { id: 'mfi', name: '자금 흐름', group: '거래량', v: [14, 40], unit: n => `${n}일`, hi: '돈이 들어오고 있어서', lo: '돈이 빠져나가고 있어서' },
  { id: 'idx', name: '시장 지수', group: '시장', v: [20, 60, 200], unit: n => `${n}일`, hi: '시장 전체가 오름세라서', lo: '시장 전체가 내림세라서' },
  { id: 'rs', name: '상대 강도', group: '시장', v: [20, 60], unit: n => `${n}일`, hi: '시장보다 세서', lo: '시장보다 약해서' },
  { id: 'fut', name: '선물지수', group: '시장', v: ['1', '5', 'b'], unit: n => ({ 1: '하루', 5: '5일', b: '베이시스' })[n], hi: '지수 선물이 강해서', lo: '지수 선물이 약해서' },
  { id: 'vix', name: '공포지수', group: '시장', v: ['l', 'd'], unit: n => ({ l: '수준', d: '5일 변화' })[n], hi: '공포지수가 높아서', lo: '공포지수가 낮아서' },
  { id: 'fx', name: '환율', group: '시장', v: [5, 60], unit: n => `${n}일`, hi: '달러가 강해져서', lo: '달러가 약해져서' },
  { id: 'oil', name: '유가', group: '시장', v: [20, 60], unit: n => `${n}일`, hi: '기름값이 올라서', lo: '기름값이 내려서' },
];
export const COLUMNS = [];                // 지표 × 변형을 한 줄로 편 것
INDICATORS.forEach((ind, k) => ind.v.forEach((p, j) => COLUMNS.push({ ind, k, j, p, id: `${ind.id}${j}`, label: ind.v.length > 1 ? `${ind.name} ${ind.unit(p)}` : ind.name })));
export const NCOL = COLUMNS.length;
export const columnOf = id => COLUMNS.findIndex(c => c.id === id);

// 날짜가 다른 시장 자료를 이 종목의 날짜에 맞춘다. lag=1 이면 그날 것은 아직 모르는 것으로 본다.
export function align(days, series, lag, maxAge = 10) {
  const out = NaNs(days.length); if (!series) return out;
  let j = -1; const { d, v } = series;
  for (let i = 0; i < days.length; i++) { while (j + 1 < d.length && d[j + 1] <= days[i] - lag) j++; if (j >= 0 && days[i] - d[j] <= maxAge) out[i] = v[j]; }
  return out;
}
const logret = (x, n) => { const o = NaNs(x.length); for (let i = n; i < x.length; i++) o[i] = Math.log(x[i] / x[i - n]); return o; };

/** asset: {d, o, c, v}, ctx: {index, fut, spot, vix, fx, oil, lag} -> Float32Array(날수 × NCOL) */
export function features(asset, ctx) {
  const { d, c, v } = asset, T = c.length, F = new Float32Array(T * NCOL);
  const lr = logret(c, 1), s20 = stdev(lr, 20), s60 = stdev(lr, 60), sig = NaNs(T);
  for (let i = 0; i < T; i++) sig[i] = Math.max(.003, Number.isNaN(s60[i]) ? s20[i] : s60[i]);
  const put = (id, j, f) => { const k = columnOf(id + j); for (let i = 0; i < T; i++) { const x = f(i); F[i * NCOL + k] = Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0; } };
  const lag = ctx.lag || 0, of = id => INDICATORS.find(x => x.id === id).v;

  of('sma').forEach((n, j) => { const m = sma(c, n); put('sma', j, i => squash((c[i] / m[i] - 1) / (sig[i] * Math.sqrt(n / 3)))); });
  of('cross').forEach(([a, b], j) => { const x = ema(c, a), y = ema(c, b); put('cross', j, i => squash((x[i] / y[i] - 1) / (sig[i] * Math.sqrt(b / 5)))); });
  of('macd').forEach(([a, b, s], j) => { const { hist } = macd(c, a, b, s); put('macd', j, i => squash(hist[i] / c[i] / (sig[i] * Math.sqrt(s / 9) * .6))); });
  of('dc').forEach((n, j) => { const h = extreme(c, n, true).v, l = extreme(c, n, false).v; put('dc', j, i => 2 * (c[i] - l[i]) / (h[i] - l[i]) - 1); });
  of('er').forEach((n, j) => { const cum = new Float64Array(T); for (let i = 1; i < T; i++) cum[i] = cum[i - 1] + Math.abs(c[i] - c[i - 1]); put('er', j, i => i < n ? NaN : (c[i] - c[i - n]) / (cum[i] - cum[i - n])); });
  of('slope').forEach((n, j) => {          // 로그 종가의 직선 기울기를 표준오차로 나눈 값
    const y = Float64Array.from(c, Math.log), xm = (n - 1) / 2, sxx = n * (n * n - 1) / 12; let s = 0, sxy = 0, s2 = 0;
    put('slope', j, i => {
      if (i < n) { s += y[i]; sxy += i * y[i]; s2 += y[i] * y[i]; if (i < n - 1) return NaN; }
      else { const o = y[i - n]; sxy += (n - 1) * y[i] - (s - o); s += y[i] - o; s2 += y[i] * y[i] - o * o; }
      const b = (sxy - xm * s) / sxx, sse = Math.max(1e-12, s2 - s * s / n - b * b * sxx);
      return squash(b / Math.sqrt(sse / (n - 2) / sxx) / Math.sqrt(n) * 1.2);
    });
  });
  of('ichi').forEach(([a, b, s], j) => {
    const mid = n => { const h = extreme(c, n, true).v, l = extreme(c, n, false).v; return i => (h[i] + l[i]) / 2; }, A = mid(a), B = mid(b), S = mid(s);
    put('ichi', j, i => { if (i < b + s) return NaN; const x = (A(i - b) + B(i - b)) / 2, y = S(i - b), top = Math.max(x, y), bot = Math.min(x, y); return c[i] > top ? squash(.4 + (c[i] / top - 1) / sig[i] / 6) : c[i] < bot ? squash(-.4 + (c[i] / bot - 1) / sig[i] / 6) : 0; });
  });
  of('rsi').forEach((n, j) => { const r = rsi(c, n); put('rsi', j, i => (r[i] - 50) / 50 * Math.sqrt(n / 7)); });
  of('stoch').forEach((n, j) => { const h = extreme(c, n, true).v, l = extreme(c, n, false).v, k = NaNs(T); for (let i = 0; i < T; i++) k[i] = h[i] > l[i] ? (c[i] - l[i]) / (h[i] - l[i]) : NaN; put('stoch', j, i => 2 * (k[i] + k[i - 1] + k[i - 2]) / 3 - 1); });
  of('bb').forEach((n, j) => { const m = sma(c, n), s = stdev(c, n); put('bb', j, i => (c[i] - m[i]) / (2 * s[i]) * .8); });
  { let r = 0; put('streak', 0, i => { if (!i) return 0; const u = Math.sign(c[i] - c[i - 1]); r = u === 0 ? 0 : u === Math.sign(r) ? r + u : u; return squash(r / 4); }); }
  of('roc').forEach((n, j) => put('roc', j, i => i < n ? NaN : squash(Math.log(c[i] / c[i - n]) / (sig[i] * Math.sqrt(n)))));
  of('fib').forEach(([n, level], j) => { const { r, up } = retracement(c, n); put('fib', j, i => up[i] * Math.max(0, 1 - Math.abs(r[i] - level) / .118)); });
  of('dd').forEach((n, j) => { const h = extreme(c, n, true).v; put('dd', j, i => 1 - 2 * squash(Math.log(h[i] / c[i]) / (sig[i] * Math.sqrt(n) * .8))); });
  of('vol').forEach(([a, b], j) => { const x = stdev(lr, a), y = stdev(lr, b); put('vol', j, i => squash(1.5 * Math.log(x[i] / y[i]))); });
  // 거래량: 없으면 전부 0
  const has = v && v.some(x => x > 0), V = has ? v : NaNs(T);
  of('obv').forEach((n, j) => { const f = new Float64Array(T), g = new Float64Array(T); for (let i = 1; i < T; i++) { const q = V[i] > 0 ? V[i] : 0; f[i] = f[i - 1] + Math.sign(c[i] - c[i - 1]) * q; g[i] = g[i - 1] + q; } put('obv', j, i => has && i >= n ? 2 * (f[i] - f[i - n]) / (g[i] - g[i - n]) : NaN); });
  of('surge').forEach((n, j) => { const m = sma(Float64Array.from(V, x => x > 0 ? x : 0), n); put('surge', j, i => has && V[i] > 0 && m[i] > 0 ? squash(1.2 * Math.log(V[i] / m[i])) : NaN); });
  of('mfi').forEach((n, j) => { const p = new Float64Array(T), q = new Float64Array(T); for (let i = 1; i < T; i++) { const m = V[i] > 0 ? V[i] * c[i] : 0; p[i] = p[i - 1] + (c[i] > c[i - 1] ? m : 0); q[i] = q[i - 1] + (c[i] !== c[i - 1] ? m : 0); } put('mfi', j, i => has && i >= n ? 2 * (p[i] - p[i - n]) / (q[i] - q[i - n]) - 1 : NaN); });
  // 시장
  const mom = (s, n, scale) => { const r = logret(s, 1), sd = stdev(r, 60); return i => i < n ? NaN : squash(Math.log(s[i] / s[i - n]) / (Math.max(1e-4, sd[i]) * Math.sqrt(n)) * scale); };
  const idx = align(d, ctx.index, 0), fut = align(d, ctx.fut, lag), spot = align(d, ctx.spot, lag), vix = align(d, ctx.vix, lag), fx = align(d, ctx.fx, lag), oil = align(d, ctx.oil, Math.max(1, lag));
  of('idx').forEach((n, j) => { const m = sma(idx, n), sd = stdev(logret(idx, 1), 60); put('idx', j, i => squash((idx[i] / m[i] - 1) / (sd[i] * Math.sqrt(n / 3)))); });
  of('rs').forEach((n, j) => put('rs', j, i => i < n ? NaN : squash(Math.log(c[i] / c[i - n] * idx[i - n] / idx[i]) / (sig[i] * Math.sqrt(n)))));
  put('fut', 0, mom(fut, 1, 1)); put('fut', 1, mom(fut, 5, 1));
  put('fut', 2, i => squash((fut[i] / spot[i] - 1) * 150));
  { const m = sma(vix, 120); put('vix', 0, i => squash(1.8 * Math.log(vix[i] / m[i]))); put('vix', 1, i => i < 5 ? NaN : squash(2.5 * Math.log(vix[i] / vix[i - 5]))); }
  of('fx').forEach((n, j) => put('fx', j, mom(fx, n, 1)));
  of('oil').forEach((n, j) => put('oil', j, mom(oil, n, 1)));
  return F;
}
/** 하루 변동성(최근 20일, 없으면 60일) */
export function dailyVol(c) { const lr = logret(c, 1), a = stdev(lr, 20); return Float32Array.from(a, x => Number.isNaN(x) ? 0 : x); }
