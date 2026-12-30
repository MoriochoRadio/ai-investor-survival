// 매매 시뮬레이터. 훈련, 시험, 게임이 모두 이 파일 하나를 쓴다.
// 규칙: 그날 종가까지 보고 정하고, 체결은 다음 날 시가(시가 자료가 없으면 다음 날 종가)에 한다.
import { NCOL } from './indicators.js';

export const SEASON = 240;                  // 한 시즌의 거래일 수
export const MARKETS = {                    // 살 때와 팔 때 떼는 비율: 수수료 + 미끄러짐(슬리피지) + 세금
  us:   { name: '미국 주식', buy: .001, sell: .001 },
  coin: { name: '코인', buy: .0015, sell: .0015 },
  kr:   { name: '한국 주식', buy: .001, sell: .003 },
};

/** 유전자 하나가 지표 값 f 에서 만드는 신호. kind 0: 그대로, 1: 높을 때만, 2: 낮을 때만 */
export function geneSignal(g, f) {
  if (g.kind === 0) return g.w * f;
  const x = g.kind === 1 ? f - g.b : -f - g.b;
  return x > 0 ? g.w * x / (1 - g.b) : 0;
}

/** 신경망: 지표 57개 → 숨은 칸 H개 → 점수 하나 */
export function netScore(net, F, at) {
  const { H, W } = net; let s = W[W.length - 1], p = 0;
  for (let h = 0; h < H; h++) { let a = W[p++]; for (let k = 0; k < NCOL; k++) a += W[p++] * F[at + k]; s += W[p++] * Math.tanh(a); }
  return s;
}
export function score(ai, F, at) {
  if (ai.net) return netScore(ai.net, F, at);
  let s = ai.bias; for (const g of ai.genes) s += geneSignal(g, F[at + g.c]); return s;
}

export const newTrader = () => ({ eq: 1, h: 0, want: 0, peak: 1, dd: 0, px: 0, entry: 0, cool: 0, inside: false, trades: 0, entries: 0, wins: 0, closed: 0, eqIn: 1, why: '' });

/** 종가까지 보고 내일 가질 비중(0~1)을 정한다. s.want 에 적는다. */
export function decide(ai, s, F, at, close, vol) {
  s.why = '';
  if (s.cool > 0) { s.cool--; s.want = 0; s.inside = false; return 0; }
  const x = score(ai, F, at);
  if (s.inside) {
    if (close > s.px) s.px = close;
    if (ai.stop > 0 && vol > 0 && close < s.px * Math.exp(-ai.stop * vol * Math.sqrt(20))) { s.inside = false; s.cool = ai.cool; s.want = 0; s.why = 'stop'; return x; }
    if (x < ai.exit) { s.inside = false; s.want = 0; s.why = 'sell'; return x; }
  } else if (x > ai.enter) { s.inside = true; s.px = close; s.why = 'buy'; }
  if (!s.inside) { s.want = 0; return x; }
  let w = 1;
  if (ai.volT > 0 && vol > 0) w = Math.min(1, ai.volT / (vol * 15.87));   // 변동성이 크면 덜 산다(연율)
  if (s.why === 'buy' || Math.abs(w - s.h) > ai.band) { if (!s.why && s.h > 0) s.why = 'size'; s.want = w; } else s.want = s.h;
  return x;
}

/** 전날 정한 비중으로 바꾸며 하루를 보낸다. prev: 어제 종가, open: 오늘 시가(없으면 NaN), close: 오늘 종가 */
export function step(s, prev, open, close, fee) {
  const go = (a, b) => { const r = b / a - 1, m = 1 + s.h * r; s.eq *= m; s.h = m > 0 ? s.h * (1 + r) / m : 0; };
  const trade = () => {
    const d = s.want - s.h; if (Math.abs(d) < 1e-6 || (s.want > 0 && s.want < 1 && Math.abs(d) < .02) || (s.want === 1 && d < .02 && s.h > .98)) return 0;
    if (s.h < .01 && s.want > 0) { s.eqIn = s.eq; s.entries++; }
    s.eq *= 1 - Math.abs(d) * (d > 0 ? fee.buy : fee.sell); s.trades++;
    if (s.want === 0) { s.closed++; if (s.eq > s.eqIn) s.wins++; }
    s.h = s.want; return d;
  };
  let d = 0;
  if (open > 0) { go(prev, open); d = trade(); go(open, close); } else { go(prev, close); d = trade(); }
  if (s.eq > s.peak) s.peak = s.eq; const x = 1 - s.eq / s.peak; if (x > s.dd) s.dd = x;
  return d;
}

/** 한 구간을 통째로 돌린다. from 날의 종가에서 첫 결정을 하고 days 일 뒤에 끝난다. path 를 주면 날마다 자산을 적는다. */
export function run(ai, A, from, days, fee, path, hold) {
  const s = newTrader(), { o, c, F, vol } = A; let exp = 0;
  for (let i = 1; i <= days; i++) {
    const t = from + i; decide(ai, s, F, (t - 1) * NCOL, c[t - 1], vol[t - 1]); step(s, c[t - 1], o[t], c[t], fee); exp += s.h;
    if (path) path[i] = s.eq; if (hold) hold[i] = s.h;
  }
  s.exposure = exp / days; return s;
}
/** 비교 상대: 그냥 들고 있기 */
export const HOLD = { bias: 1, genes: [], enter: 0, exit: -9, stop: 0, cool: 0, volT: 0, band: 9 };
/** 비교 상대: 원숭이. 지표를 안 보고 평균 stay 일마다 살지 말지를 동전으로 정한다(산 날의 비율 p). */
export function monkey(rnd, A, from, days, fee, p, stay, path) {
  const s = newTrader(), { o, c } = A; let on = rnd() < p, exp = 0;
  const out = Math.min(1, 1 / stay), back = Math.min(1, out * p / Math.max(.02, 1 - p));
  for (let i = 1; i <= days; i++) { const t = from + i; if (i > 1) { if (on ? rnd() < out : rnd() < back) on = !on; } s.want = on ? 1 : 0; if (on && s.h > .5) s.want = s.h; step(s, c[t - 1], o[t], c[t], fee); exp += s.h; if (path) path[i] = s.eq; }
  s.exposure = exp / days; return s;
}
/** 비교 상대: 미리 던져 둔 동전(날짜별 0/1)대로만 사고파는 원숭이의 마지막 자산 */
export function puppet(flips, day0, e) {
  const s = newTrader(), { o, c, d } = e.A;
  for (let i = 1; i <= e.days; i++) { const t = e.at + i, on = flips[d[t - 1] - day0]; s.want = on ? (s.h > .01 ? s.h : 1) : 0; step(s, c[t - 1], o[t], c[t], e.fee); }
  return s.eq;
}
/** 씨앗이 같으면 늘 같은 난수 */
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
