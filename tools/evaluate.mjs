// 출전 선수의 성적표. 배울 때도 뽑을 때도 쓰지 않은 구간으로만 잰다.  → data/report.json
import { readFile, writeFile } from 'node:fs/promises';
import { all, episodes, read } from './node-data.mjs'; import { grade, monkeysFor, champions } from '../src/grade.js';
import { PERIODS } from '../src/periods.js';
const { sets } = await all(), cast = await read('data/cast.json', 'json'), groups = {}, log = JSON.parse(await readFile(process.argv[2])), t0 = Date.now();
const spec = [{ id: 'train', name: '배운 구간', list: PERIODS.train }, { id: 'pick', name: '선발 구간', list: PERIODS.pick }, ...PERIODS.tests.filter(t => t.set !== 'kr').map(t => ({ id: t.id, name: t.name, list: [t] }))];
for (const g of spec) { const eps = episodes(sets, g.list); groups[g.id] = { name: g.name, ...grade(cast.list, eps) }; if (!['train', 'pick'].includes(g.id)) { groups[g.id].monkey = monkeysFor(cast.list, eps, groups[g.id], 300); groups[g.id].win = champions(cast.list, eps); } console.log(g.id, eps.length, ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
// 1등이 다음 구간에서도 1등인가
const T = spec.slice(2).map(g => groups[g.id]), ids = cast.list.map(c => c.id), rank = G => { const o = [...G.rows].filter(r => r.id !== 'hold').sort((a, b) => b.ret - a.ret).map(r => r.id); return ids.map(i => o.indexOf(i)); }, R = T.map(rank), n = ids.length; let rho = 0, pairs = 0, top = 0, tn = 0;
for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) { rho += 1 - 6 * R[a].reduce((s, x, i) => s + (x - R[b][i]) ** 2, 0) / (n * (n * n - 1)); pairs++; }
for (let a = 0; a + 1 < R.length; a++) R[a].forEach((x, i) => { if (x < 3) { tn++; if (R[a + 1][i] < 3) top++; } }); rho /= pairs;
const L = log.log, us = r => (r.us14 * groups.us14.n + r.us18 * groups.us18.n) / (groups.us14.n + groups.us18.n), bestAt = L.reduce((p, q) => us(q) > us(p) ? q : p), last = L.at(-1), f = x => x.toFixed(2);
const words = { stay: `${rho > .5 ? '꽤 그래요' : rho > .2 ? '조금은 그래요' : '그렇지 않아요'}. 한 구간에서 3등 안에 든 AI가 다음 구간에서도 3등 안에 든 것은 ${tn}번 가운데 ${top}번이고, 순서를 아무렇게나 섞어도 ${(tn * 3 / n).toFixed(1)}번은 나와요.`,
  growth: `배운 구간의 점수는 끝까지 올라 ${f(last.train)}이 됐지만, 못 본 미국 구간은 ${f(us(last))}에 그쳤어요. ${us(bestAt) - us(last) > .02 ? `못 본 구간이 가장 좋았던 때는 ${bestAt.tried.toLocaleString('ko-KR')}개쯤 만들었을 때였어요. ` : ''}점수는 수익에서 낙폭 벌점을 빼고 그 종목의 출렁임으로 나눈 값이에요.` };
const stay = { rho, top, of: tn }; console.log(stay, words);
await writeFile('data/report.json', JSON.stringify({ made: new Date().toISOString().slice(0, 10), tried: cast.tried, groups, stay, words, growth: log.log }, (k, v) => typeof v === 'number' ? +v.toFixed(4) : v));
for (const g of spec) { const G = groups[g.id]; console.log('\n' + g.name, G.n); for (const p of G.rows) console.log(p.id.padEnd(9), 'ret', (100 * p.ret).toFixed(1).padStart(6), 'dd', (100 * p.dd).toFixed(1).padStart(5), 'sharpe', p.sharpe.toFixed(2), 'beat', (100 * p.beat).toFixed(0).padStart(3), 'up', (100 * p.up).toFixed(0).padStart(3), 'exp', p.exp.toFixed(2), 'tr', p.trades.toFixed(1), G.monkey ? 'mk ' + G.monkey.own[p.id]?.toFixed(2) + '  win ' + G.win[p.id]?.toFixed(3) : ''); }
