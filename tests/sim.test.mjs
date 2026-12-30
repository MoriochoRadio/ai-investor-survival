import test from 'node:test'; import assert from 'node:assert/strict';
import { newTrader, step, run, HOLD, monkey, rng, MARKETS, decide } from '../src/sim.js'; import { NCOL } from '../src/indicators.js';
import { all, episodes } from '../tools/node-data.mjs'; import { PERIODS } from '../src/periods.js'; import { Show, cuts, ROUNDS } from '../src/show.js'; import { parseKrStock, dayNo } from '../src/data.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`), fee = { buy: .001, sell: .003 };
test('손으로 센 매매와 같다: 시가에 사고 다음 시가에 판다', () => {
  const s = newTrader(); s.want = 1; step(s, 100, 110, 121, fee); near(s.eq, .999 * 1.1); s.want = 0; step(s, 121, 133.1, 50, fee); near(s.eq, .999 * 1.1 * 1.1 * .997); assert.equal(s.wins, 1); near(s.h, 0);
});
test('시가 자료가 없으면 다음 날 종가에 체결한다(그날 오른 몫은 못 가진다)', () => { const s = newTrader(); s.want = 1; step(s, 100, NaN, 150, fee); near(s.eq, .999); step(s, 150, NaN, 165, fee); near(s.eq, .999 * 1.1); });
test('절반만 사면 절반만 오르고, 비중이 저절로 바뀐다', () => { const s = newTrader(); s.want = .5; step(s, 100, 100, 200, { buy: 0, sell: 0 }); near(s.eq, 1.5); near(s.h, 1 / 1.5); });
test('안 사면 돈이 그대로고, 최대 낙폭은 꼭대기에서 잰다', () => { const s = newTrader(); step(s, 100, 100, 50, fee); assert.equal(s.eq, 1); s.want = 1; step(s, 50, 50, 100, { buy: 0, sell: 0 }); step(s, 100, 100, 60, fee); near(s.dd, .4); });
test('그냥 보유는 수수료 한 번 뗀 주가 상승률과 같다', async () => { const { sets } = await all(); for (const e of episodes(sets, PERIODS.tests.filter(t => t.set !== 'kr')).slice(0, 60)) { const s = run(HOLD, e.A, e.at, e.days, e.fee), o = e.A.o[e.at + 1]; near(s.eq, (1 - e.fee.buy) * e.A.c[e.at + 240] / (o > 0 ? o : e.A.c[e.at + 1]), 1e-6); assert.equal(s.trades, 1); } });
test('결정은 전날까지만 본다: 마지막 날 지표를 바꿔도 결과가 같다', async () => { const { sets } = await all(), [e] = episodes(sets, PERIODS.pick), ai = { bias: 0, genes: [{ c: 0, w: 1, kind: 0, b: 0 }], enter: .1, exit: -.1, stop: 2, cool: 3, volT: .2, band: .2 }, a = run(ai, e.A, e.at, 100, e.fee), F = e.A.F.slice(); F.fill(1, (e.at + 100) * NCOL); assert.deepEqual(run(ai, { ...e.A, F }, e.at, 100, e.fee), a); });
test('기간이 서로 겹치지 않는다', async () => { const { sets } = await all(), of = l => episodes(sets, l).map(e => [e.A.id, e.set === 'coin' ? 'coin' : 'us', e.A.d[e.at], e.A.d[e.at + 240]]), tr = of([...PERIODS.train, ...PERIODS.pick]), te = of(PERIODS.tests.filter(t => t.set !== 'kr')); for (const a of tr) for (const b of te) if (a[1] === b[1]) assert.ok(a[3] <= b[2], `${a} ${b}`); });
test('시즌은 늘 3명이 마지막 라운드에 남는다', async () => {
  for (const n of [13, 14, 15, 16]) assert.equal(cuts(n).reduce((a, b) => a + b), n - 3);
  const { sets } = await all(), [e] = episodes(sets, [PERIODS.tests[0]]), cast = [...Array(12)].map((_, i) => ({ id: 'a' + i, name: '' + i, kind: 'ai', ai: { bias: 0, genes: [{ c: i * 4, w: 1, kind: 0, b: 0 }], enter: .1, exit: 0, stop: 0, cool: 0, volT: 0, band: .2 } })); cast.push({ id: 'hold', name: '보유', kind: 'hold' }, { id: 'monkey', name: '원숭이', kind: 'monkey' });
  const s = new Show(e.A, e.at, e.fee, cast, 5); let left; while (!s.over) { s.tick(); if (s.roundEnds) { if (s.day === 220) { s.cut(); left = s.alive.length; } else s.cut(); } } assert.equal(left, 3); assert.deepEqual(s.players.map(p => p.place).sort((a, b) => a - b), [...Array(14)].map((_, i) => i + 1)); near(s.players[12].s.eq, run(HOLD, e.A, e.at, 240, e.fee).eq, s.players[12].out ? 9 : 1e-12); for (const p of s.players) for (const x of p.log) assert.ok(x.why.length > 3);
});
test('한국 자료 읽기: 거래정지 날을 빼고 액면분할을 잇는다', () => {
  const rows = Array.from({ length: 500 }, (_, i) => { const d = new Date(Date.UTC(2020, 0, 2 + i)).toISOString().slice(0, 10).replaceAll('-', ''); return i < 300 ? [d, 500 + i, 10, 500 + i, 0, 0] : i < 303 ? [d, 799, 0, 0, 0, 0] : [d, 160 + i - 303, 50, 160, 0, 0]; });
  const a = parseKrStock({ columns: ['date', 'close', 'volume', 'open', 'high', 'low'], rows, breaks: [{ date: rows[303][0] }] }, 'x', 'x'); assert.equal(a.c.length, 497); near(a.c[299], 160); near(a.c[300], 160); assert.deepEqual(a.breaks, [300]); assert.equal(a.d[0], dayNo('2020-01-02')); assert.throws(() => parseKrStock({ columns: ['date', 'price'], rows: [] }));
});
test('원숭이는 평균 비중이 바라던 값에 가깝고 수수료만큼 진다', () => { const n = 24000, A = { o: Float64Array.from({ length: n + 2 }, () => 100), c: Float64Array.from({ length: n + 2 }, () => 100) }, s = monkey(rng(1), A, 0, n, MARKETS.us, .4, 20); near(s.exposure, .4, .05); assert.ok(s.eq < 1); });
