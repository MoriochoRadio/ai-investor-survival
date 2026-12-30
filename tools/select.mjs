// 훈련이 끝난 AI 가운데 출전 선수를 뽑는다. 훈련 구간과 선발 구간 성적만 본다.
// 쓰는 법: node tools/select.mjs <신경망 json들,쉼표> <archive json들...>   → data/picked.json
import { readFile, writeFile } from 'node:fs/promises';
import { all, episodes } from './node-data.mjs'; import { measure } from './worker.mjs';
import { PERIODS } from '../src/periods.js'; import { run } from '../src/sim.js'; import { COLUMNS, INDICATORS } from '../src/indicators.js';
const [nets, ...files] = process.argv.slice(2), { sets } = await all(), eps = episodes(sets, PERIODS.pick); let tried = 0; const pool = [];
for (const f of files) { const j = JSON.parse(await readFile(f)); tried += j.tried; pool.push(...j.elites); }
for (const f of nets.split(',').filter(Boolean)) { const j = JSON.parse(await readFile(f)); tried += j.tried; const m = measure(j.ai, 'train', j.fear); pool.push({ ai: j.ai, fear: j.fear, ...m, main: 'net' + j.seed, share: 1, key: 'net' + j.seed }); }
for (const e of pool) { e.pickM = measure(e.ai, 'pick', e.fear); }
const z = (k) => { const g = {}; for (const e of pool) (g[e.fear] ||= []).push(k(e)); for (const f in g) { const a = g[f], m = a.reduce((x, y) => x + y) / a.length; g[f] = [m, Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length)]; } return e => (k(e) - g[e.fear][0]) / g[e.fear][1]; };
const z1 = z(e => e.fit), z2 = z(e => e.pickM.fit); for (const e of pool) e.score = z1(e) * .5 + z2(e) * .5;
const path = e => { const out = new Float32Array(eps.length * 240), h = []; eps.forEach((x, i) => { run(e.ai, x.A, x.at, x.days, x.fee, null, h); for (let d = 1; d <= 240; d++) out[i * 240 + d - 1] = h[d]; }); return out; };
const corr = (a, b) => { let x = 0, y = 0, n = a.length; for (let i = 0; i < n; i++) { x += a[i]; y += b[i]; } x /= n; y /= n; let p = 0, q = 0, r = 0; for (let i = 0; i < n; i++) { const u = a[i] - x, v = b[i] - y; p += u * v; q += u * u; r += v * v; } return p / Math.sqrt(q * r + 1e-9); };
const chosen = [], byFear = {}, groups = {}; pool.sort((a, b) => b.score - a.score);
const take = (e, max) => { const h = path(e); let worst = 0; for (const c of chosen) worst = Math.max(worst, corr(h, c.h)); if (worst > max) return false; e.h = h; e.near = worst; chosen.push(e); byFear[e.fear] = (byFear[e.fear] || 0) + 1; const g = INDICATORS.find(i => i.id === e.main)?.group; groups[g] = (groups[g] || 0) + 1; return true; };
for (const e of pool.filter(e => e.ai.net)) take(e, .99);
// 처음에 꼭 보고 싶다고 한 세 지표(MACD, 황금비율, 선물지수)는 그것을 주력으로 쓰는 칸에서 제일 잘한 AI 에게 한 자리씩 준다.
const alive = e => e.pickM.minExp >= .12 && e.pickM.minEntries >= 1, ok = e => !e.ai.net && e.share >= .4 && alive(e) && !chosen.some(c => c.main === e.main);
for (const id of ['macd', 'fib', 'fut']) for (const e of pool) if (e.main === id && e.share >= .3 && alive(e) && take(e, .9)) break;
// 나머지는 점수 차례로, 하는 짓이 이미 뽑힌 AI 와 비슷하지 않고 같은 지표가 네 명을 넘지 않게.
const used = k => chosen.filter(c => c.ai.genes?.some(g => COLUMNS[g.c].k === k)).length;
// 자리가 남으면 조금씩 느슨하게 되풀이한다: [비슷함 한도, 같은 지표를 쓰는 AI 수, 같은 성격 수, 같은 무리 수]
for (const [lim, share, fears, fam] of [[.75, 4, 4, 3], [.82, 5, 5, 4], [.88, 7, 6, 5], [.92, 9, 7, 6], [.95, 12, 9, 9]]) for (const e of pool) { if (chosen.length >= 12) break; const g = INDICATORS.find(i => i.id === e.main)?.group; if (!ok(e) || (byFear[e.fear] || 0) >= fears || (groups[g] || 0) >= fam || e.ai.genes.some(x => used(COLUMNS[x.c].k) >= share)) continue; take(e, lim); }
await writeFile('data/picked.json', JSON.stringify({ tried, cells: pool.length, list: chosen.map(({ h, ...e }) => e) }));
for (const e of chosen) console.log(e.key.padEnd(16), 'fear', e.fear, 'score', e.score.toFixed(2), 'fit', e.fit.toFixed(3), e.pickM.fit.toFixed(3), 'in', e.pickM.entries.toFixed(1), 'min', e.pickM.minExp.toFixed(2), 'exp', e.pickM.exp.toFixed(2), 'near', e.near.toFixed(2), e.ai.genes ? e.ai.genes.map(g => `${COLUMNS[g.c].label}${['~', '↑', '↓'][g.kind]}${g.w.toFixed(1)}${g.kind ? '@' + g.b.toFixed(2) : ''}`).join(' ') + ` b${e.ai.bias.toFixed(2)} in${e.ai.enter.toFixed(2)} out${e.ai.exit.toFixed(2)} stop${e.ai.stop.toFixed(1)} vt${e.ai.volT.toFixed(2)}` : 'net');
