// 신경망 AI 훈련(진화 전략, 대칭 표본 + Adam). 지표를 고르지 않고 57개를 한꺼번에 본다.
// 쓰는 법: node tools/train-net.mjs <걸음 수> <씨앗> <겁> <결과 파일>
import { writeFile } from 'node:fs/promises';
import { pool } from './pool.mjs'; import { rng } from '../src/sim.js'; import { gauss } from '../src/genome.js'; import { NCOL } from '../src/indicators.js';
const [steps = 200, seed = 1, fear = .6, file = '/tmp/net.json'] = process.argv.slice(2), r = rng(+seed + 77), P = await pool(), H = 6, N = H * (NCOL + 2) + 1, PAIRS = 32;
const w = Float64Array.from({ length: N }, () => gauss(r) * .08), m = new Float64Array(N), v = new Float64Array(N), log = [];
const ai = W => ({ net: { H, W }, enter: .1, exit: -.1, stop: 0, cool: 0, volT: 0, band: .3 }); w[N - 1] = .15; let best = null;
for (let t = 1; t <= +steps; t++) {
  const sig = .06, eps = Array.from({ length: PAIRS }, () => Float64Array.from({ length: N }, () => gauss(r)));
  const res = await P.run(eps.flatMap(e => [1, -1].map(s => ({ ai: ai(w.map((x, i) => x + s * sig * e[i])), fear: +fear }))), 'train');
  const f = res.map(x => x.fit - 1.5 * Math.max(0, .3 - x.minExp) - 1.5 * Math.max(0, x.maxExp - .9) - .04 * Math.max(0, 3 - x.minEntries))   /* 구경만 하거나 늘 들고만 있으면 감점 */, order = f.map((_, i) => i).sort((a, b) => f[a] - f[b]), rank = []; order.forEach((i, k) => rank[i] = k / (f.length - 1) - .5);
  const lr = .02 * Math.min(1, 2 * (1 - t / (+steps + 1)));
  for (let i = 0; i < N; i++) { let g = 0; for (let k = 0; k < PAIRS; k++) g += (rank[2 * k] - rank[2 * k + 1]) * eps[k][i]; g = g / PAIRS / sig - .01 * w[i] * 5; m[i] = .9 * m[i] + .1 * g; v[i] = .999 * v[i] + .001 * g * g; w[i] += lr * m[i] / (1 - .9 ** t) / (Math.sqrt(v[i] / (1 - .999 ** t)) + 1e-8); }
  if (t % 10 === 0 || t === 1) { const row = { step: t }; for (const g of ['train', 'pick', 'us14', 'us18', 'coin22', 'coin23']) { const [x] = await P.run([{ ai: ai(w), fear: +fear }], g); row[g] = x.fit; if (g === 'train') { row.entries = x.minEntries; row.exp = x.minExp; } } log.push(row); console.log(Object.entries(row).map(([k, x]) => k + ' ' + (+x).toFixed(3)).join('  ')); if (row.exp > .15 && row.entries > 1.5 && (!best || row.pick + row.train > best.score)) best = { score: row.pick + row.train, W: Array.from(w, x => +x.toFixed(4)), step: t }; }
}
await writeFile(file, JSON.stringify({ seed: +seed, fear: +fear, tried: steps * PAIRS * 2, log, ai: ai(best.W), step: best.step })); P.close();
