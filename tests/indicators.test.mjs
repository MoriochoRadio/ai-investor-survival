import test from 'node:test'; import assert from 'node:assert/strict';
import { sma, ema, rsi, macd, extreme, stdev, retracement, features, NCOL, COLUMNS, columnOf, align } from '../src/indicators.js';
import { all } from '../tools/node-data.mjs'; import { rng } from '../src/sim.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('RSI 14일: 널리 쓰이는 교과서 예제와 같다', () => {   // StockCharts 의 RSI 계산 예제(QQQQ 종가)
  const p = [44.3389, 44.0902, 44.1497, 43.6124, 44.3278, 44.8264, 45.0955, 45.4245, 45.8433, 46.0826, 45.8931, 46.0328, 45.6140, 46.2820, 46.2820, 46.0028, 46.0328, 46.4116, 46.2222, 45.6439, 46.2122, 46.2521, 45.7137, 46.4515, 45.7835, 45.3548, 44.0288, 44.1783, 44.2181, 44.5672, 43.4205, 42.6628, 43.1314];
  const want = [70.53, 66.32, 66.55, 69.41, 66.36, 57.97, 62.93, 63.26, 56.06, 62.38, 54.71, 50.42, 39.99, 41.46, 41.87, 45.46, 37.30, 33.08, 37.77], r = rsi(p, 14);
  want.forEach((w, i) => near(r[14 + i], w, .02));
});
test('지수이동평균 10일: 교과서 예제와 같다', () => {        // StockCharts 의 EMA 계산 예제(INTC 종가)
  const p = [22.2734, 22.1940, 22.0847, 22.1741, 22.1840, 22.1344, 22.2337, 22.4323, 22.2436, 22.2933, 22.1542, 22.3926, 22.3816, 22.6109, 23.3558, 24.0519, 23.7530, 23.8324, 23.9516, 23.6338];
  const want = [22.22, 22.21, 22.24, 22.27, 22.33, 22.52, 22.80, 22.97, 23.13, 23.28, 23.34], e = ema(p, 10); want.forEach((w, i) => near(e[9 + i], w, .006));
});
test('단순이동평균, 표준편차, 최고·최저는 하나하나 센 값과 같다', () => {
  const r = rng(3), x = Array.from({ length: 200 }, () => 50 + r() * 10), n = 20, m = sma(x, n), s = stdev(x, n), h = extreme(x, n, true), l = extreme(x, n, false);
  for (let i = n - 1; i < x.length; i++) { const w = x.slice(i - n + 1, i + 1), a = w.reduce((p, q) => p + q) / n; near(m[i], a); near(s[i], Math.sqrt(w.reduce((p, q) => p + (q - a) ** 2, 0) / n)); assert.equal(h.v[i], Math.max(...w)); assert.equal(l.v[i], Math.min(...w)); }
});
test('MACD 는 두 지수이동평균의 차이고, 값이 일정하면 0 이다', () => {
  const flat = Array(120).fill(10), a = macd(flat); near(a.hist[119], 0); const x = Array.from({ length: 120 }, (_, i) => 100 + i), b = macd(x); near(b.line[119], ema(x, 12)[119] - ema(x, 26)[119]); near(b.line[119], 7, 1e-3);   // 하루 1씩 오르는 직선: (26-12)/2 = 7
});
test('황금비율: 100→200 뒤 138.2 까지 밀리면 61.8% 되돌림이다', () => {
  const x = [...Array.from({ length: 51 }, (_, i) => 100 + 2 * i), ...Array.from({ length: 10 }, (_, i) => 200 - 6.18 * (i + 1))], { r, up } = retracement(x, 61); near(r[60], .618, 1e-9); assert.equal(up[60], 1);
});
test('시장 자료를 맞출 때 하루 늦춤이 지켜진다', () => { const s = { d: [1, 2, 3], v: [10, 20, 30] }; assert.deepEqual([...align([2, 3], s, 0)], [20, 30]); assert.deepEqual([...align([2, 3], s, 1)], [10, 20]); });
test('미래를 보지 않는다: 뒷날을 모두 바꿔도 앞날의 지표는 그대로다', async () => {
  const { sets, macro } = await all(), A = sets.us[5], T = 900, cut = 700, part = k => Float64Array.from(A[k].subarray(0, T)), a = { d: part('d'), o: part('o'), c: part('c'), v: part('v') }, ctx = m => ({ index: m.spx, fut: m.es, spot: m.spx, vix: m.vix, fx: m.usd, oil: m.wti, lag: 0 });
  const f = features(a, ctx(macro)), day = a.d[cut], b = { ...a, c: a.c.map((x, i) => i > cut ? x * 3 + i : x), v: a.v.map((x, i) => i > cut ? 1 : x) }, m2 = Object.fromEntries(Object.entries(macro).map(([k, s]) => [k, { d: s.d, v: s.v.map((x, i) => s.d[i] > day ? x * 5 : x) }]));
  const g = features(b, ctx(m2)); for (let i = 0; i <= cut * NCOL + NCOL - 1; i++) assert.equal(f[i], g[i]);
  let changed = 0; for (let i = (cut + 1) * NCOL; i < T * NCOL; i++) changed += f[i] !== g[i]; assert.ok(changed > 1000);
});
test('모든 지표는 -1 ~ 1 사이이고 비어 있는 열이 없다', async () => {
  const { sets } = await all(); for (const A of [sets.us[0], sets.coin[0], sets.us2[0]]) for (const x of A.F) assert.ok(x >= -1 && x <= 1);
  for (let k = 0; k < NCOL; k++) { let n = 0; for (let i = 300; i < 2000; i++) n += sets.us[0].F[i * NCOL + k] !== 0; assert.ok(n > 100, COLUMNS[k].id); } assert.ok(columnOf('macd1') >= 0);
});
