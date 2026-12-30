import { parentPort, workerData } from 'node:worker_threads';
import { all, episodes } from './node-data.mjs';
import { PERIODS } from '../src/periods.js';
import { run } from '../src/sim.js';
const { sets } = await all(), groups = { train: episodes(sets, PERIODS.train), pick: episodes(sets, PERIODS.pick) };
for (const t of PERIODS.tests) if (t.set !== 'kr') groups[t.id] = episodes(sets, [t]);
// 점수: 한 시즌의 로그 수익에서 (겁 × 최대 낙폭)을 빼고, 그 종목이 원래 출렁이는 정도로 나눈다. 미국과 코인을 6:4로 섞는다.
const W = { us: .6, us2: 1, coin: .4 };
export function measure(ai, group, fear) {
  const acc = {}; let n = 0;
  for (const e of groups[group]) { const s = run(ai, e.A, e.at, e.days, e.fee), a = acc[e.set] ||= { f: 0, n: 0, trades: 0, exp: 0, entries: 0 }; a.f += (Math.log(Math.max(1e-6, s.eq)) - fear * s.dd) / e.sig; a.n++; a.trades += s.trades; a.entries += s.entries; a.exp += s.exposure; n++; }
  let f = 0, w = 0; const v = Object.values(acc), sum = k => v.reduce((a, x) => a + x[k], 0) / n, low = k => Math.min(...v.map(x => x[k] / x.n)); for (const k in acc) { f += W[k] * acc[k].f / acc[k].n; w += W[k]; }
  return { fit: f / w, trades: sum('trades'), entries: sum('entries'), exp: sum('exp'), minExp: low('exp'), maxExp: Math.max(...v.map(x => x.exp / x.n)), minEntries: low('entries') };
}
if (parentPort) { parentPort.on('message', ({ id, jobs, group }) => parentPort.postMessage({ id, out: jobs.map(j => measure(j.ai, group, j.fear)) })); parentPort.postMessage('ready'); }
