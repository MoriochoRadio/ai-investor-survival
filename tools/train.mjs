// 규칙형 AI 훈련(MAP-Elites). 칸 = 성격(겁의 크기 3) × 주력 지표(24) × 매매 속도(3). 칸마다 가장 잘한 AI 하나만 남겨서 서로 다른 AI 가 함께 자란다.
// 쓰는 법: node tools/train.mjs <세대 수> <씨앗> <결과 파일>
import { writeFile } from 'node:fs/promises';
import { all, episodes } from './node-data.mjs'; import { pool } from './pool.mjs';
import { PERIODS } from '../src/periods.js'; import { rng } from '../src/sim.js';
import { NCOL, INDICATORS } from '../src/indicators.js'; import { random, mutate, cross, shares } from '../src/genome.js';
const [gens = 300, seed = 1, file = '/tmp/archive.json'] = process.argv.slice(2), r = rng(+seed), P = await pool(), { sets } = await all(), eps = episodes(sets, PERIODS.train);
const rows = new Float32Array(1500 * NCOL); for (let i = 0; i < 1500; i++) { const e = eps[Math.floor(r() * eps.length)], t = e.at + Math.floor(r() * e.days); rows.set(e.A.F.subarray(t * NCOL, (t + 1) * NCOL), i * NCOL); }
export const FEARS = [.1, .4, .9]; const grid = new Map(), log = []; let tried = 0;
const pace = t => t < 4 ? 0 : t < 8 ? 1 : 2, BATCH = 512, ages = [];
const t0 = Date.now();
for (let g = 0; g <= +gens; g++) {
  const keys = [...grid.keys()], one = () => grid.get(keys[Math.floor(r() * keys.length)]);
  const jobs = Array.from({ length: BATCH }, () => { if (g < 4 || r() < .05) return { ai: random(r), fear: FEARS[Math.floor(r() * 3)] }; const a = one(); return { ai: r() < .3 ? cross(a.ai, one().ai, r) : mutate(a.ai, r), fear: r() < .85 ? a.fear : FEARS[Math.floor(r() * 3)] }; });
  const res = await P.run(jobs, 'train'); tried += BATCH;
  jobs.forEach((j, i) => { const m = res[i]; if (m.minExp < .15 || m.maxExp > .92 || m.minEntries < 1.5) return;        // 구경만 하거나 늘 들고만 있는 AI 는 받지 않는다(미국과 코인 각각)
  const sh = shares(j.ai, rows), k = sh.indexOf(Math.max(...sh)), key = `${j.fear}|${INDICATORS[k].id}|${pace(m.entries)}`, old = grid.get(key); if (!old || m.fit > old.fit) grid.set(key, { ...j, ...m, key, main: INDICATORS[k].id, share: sh[k], gen: g }); });
  if (g % Math.max(1, Math.round(gens / 24)) === 0) {          // 성장 기록: 배운 구간과 못 본 구간을 나란히 잰다(고르는 데는 쓰지 않는다)
    const el = [...grid.values()], row = { gen: g, tried, cells: el.length }, mean = a => a.reduce((x, y) => x + y, 0) / a.length; row.train = mean(el.map(e => e.fit));
    for (const t of ['pick', 'us14', 'us18', 'coin22', 'coin23']) row[t] = mean((await P.run(el, t)).map(m => m.fit)); log.push(row); ages.push(1);
    console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', Object.entries(row).map(([k, v]) => k + ' ' + (Number.isInteger(v) ? v : v.toFixed(3))).join('  '));
  }
}
await writeFile(file, JSON.stringify({ seed: +seed, tried, log, elites: [...grid.values()] })); P.close();
