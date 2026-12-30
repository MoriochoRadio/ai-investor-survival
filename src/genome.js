// 규칙형 AI 의 유전자: 지표를 1~4개 골라 저마다 다르게 쓴다. 훈련과 '내 AI 만들기'가 같이 쓴다.
import { COLUMNS, INDICATORS, NCOL } from './indicators.js';
import { geneSignal } from './sim.js';

export const MAXG = 4;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
const pick = (r, a) => a[Math.floor(r() * a.length)];
const anyCol = r => { const k = Math.floor(r() * INDICATORS.length); return pick(r, COLUMNS.map((c, i) => c.k === k ? i : -1).filter(i => i >= 0)); };   // 변형이 많은 지표가 더 자주 뽑히지 않게
const gene = r => ({ c: anyCol(r), w: r() < .5 ? -1 : 1, kind: Math.floor(r() * 3), b: r() * .7 });
export function random(r) {
  const n = 1 + Math.floor(r() * 3); return { genes: Array.from({ length: n }, () => gene(r)), bias: gauss(r) * .3, enter: r() * .5, exit: -r() * .5, stop: r() < .5 ? 0 : 1 + r() * 3, cool: Math.floor(r() * 20), volT: r() < .5 ? 0 : .1 + r() * .4, band: .15 + r() * .3 };
}
export const copy = a => ({ ...a, genes: a.genes.map(g => ({ ...g })) });
export function mutate(a, r) {
  const x = copy(a), g = () => pick(r, x.genes);
  for (let n = 1 + Math.floor(r() * 3); n--;) switch (Math.floor(r() * 12)) {
    case 0: if (x.genes.length < MAXG) x.genes.push(gene(r)); break;
    case 1: if (x.genes.length > 1) x.genes.splice(Math.floor(r() * x.genes.length), 1); break;
    case 2: g().c = anyCol(r); break;
    case 3: { const q = g(), k = COLUMNS[q.c].k; q.c = pick(r, COLUMNS.map((c, i) => c.k === k ? i : -1).filter(i => i >= 0)); break; }
    case 4: case 5: { const q = g(); q.w = clamp(q.w + gauss(r) * .4, -2, 2); break; }
    case 6: { const q = g(); q.b = clamp(q.b + gauss(r) * .15, -.5, .9); break; }
    case 7: g().kind = Math.floor(r() * 3); break;
    case 8: x.bias = clamp(x.bias + gauss(r) * .2, -1.5, 1.5); break;
    case 9: x.enter = clamp(x.enter + gauss(r) * .15, -.3, 1.2); x.exit = clamp(x.exit + gauss(r) * .15, -1.5, x.enter); break;
    case 10: if (r() < .3) x.stop = x.stop ? 0 : 1 + r() * 3; else if (x.stop) x.stop = clamp(x.stop + gauss(r) * .5, .5, 5); x.cool = clamp(Math.round(x.cool + gauss(r) * 5), 0, 40); break;
    case 11: if (r() < .3) x.volT = x.volT ? 0 : .1 + r() * .4; else if (x.volT) x.volT = clamp(x.volT * Math.exp(gauss(r) * .25), .05, 1); x.band = clamp(x.band + gauss(r) * .08, .08, .8); break;
  }
  if (x.exit > x.enter) x.exit = x.enter; return x;
}
export function cross(a, b, r) {
  const x = copy(r() < .5 ? a : b), all = [...a.genes, ...b.genes], n = clamp(Math.round((a.genes.length + b.genes.length) / 2 + r() - .5), 1, MAXG); x.genes = [];
  while (x.genes.length < n && all.length) x.genes.push({ ...all.splice(Math.floor(r() * all.length), 1)[0] });
  return mutate(x, r);
}
/** 지표별로 평소 신호에서 차지하는 몫. rows: 지표 표본(행 × NCOL) */
export function shares(ai, rows) {
  const out = new Float64Array(INDICATORS.length), T = rows.length / NCOL, mean = ai.genes.map(g => { let s = 0; for (let i = 0; i < T; i++) s += geneSignal(g, rows[i * NCOL + g.c]); return s / T; });
  ai.genes.forEach((g, j) => { let s = 0; for (let i = 0; i < T; i++) s += Math.abs(geneSignal(g, rows[i * NCOL + g.c]) - mean[j]); out[COLUMNS[g.c].k] += s / T; });
  const t = out.reduce((a, b) => a + b, 0) || 1; return out.map(x => x / t);
}
