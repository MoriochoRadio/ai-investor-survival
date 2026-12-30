// 뽑힌 AI 에게 이름과 소개를 붙인다. 소개는 선발 구간에서 잰 행동으로 쓴다. → data/cast.json
import { readFile, writeFile } from 'node:fs/promises';
import { all, episodes } from './node-data.mjs'; import { PERIODS } from '../src/periods.js'; import { newTrader, decide, step } from '../src/sim.js'; import { INDICATORS, NCOL } from '../src/indicators.js';
const NAME = { sma: '평균댁', cross: '골든보이', macd: '맥디', dc: '채널지기', er: '직진이', slope: '기울기박사', ichi: '구름도사', rsi: '온도계', stoch: '널뛰기', bb: '밴드맨', streak: '연속극', roc: '관성씨', fib: '금비율', dd: '바닥꾼', vol: '출렁이', obv: '거래댁', surge: '북적이', mfi: '돈냄새', idx: '시장님', rs: '비교왕', fut: '선물이', vix: '겁쟁이', fx: '환율댁', oil: '기름집', net1: '직감이', net2: '촉이' };
const { sets } = await all(), eps = episodes(sets, PERIODS.pick), P = JSON.parse(await readFile('data/picked.json')), list = [];
const jong = w => (w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0;
for (const e of P.list) {
  let n = 0, z = 0, zs = 0, all = 0, m = 0, stay = 0, closed = 0;      // 살 때 직전 20일이 올랐나 내렸나(그 종목 평소와 견줘)
  for (const x of eps) { const s = newTrader(), c = x.A.c; let since = 0; const r20 = t => Math.log(c[t] / c[t - 20]) / (x.A.vol[t] * Math.sqrt(20) + 1e-9); for (let i = 1; i <= x.days; i++) { const t = x.at + i; all += r20(t - 1); m++; const was = s.h; decide(e.ai, s, x.A.F, (t - 1) * NCOL, c[t - 1], x.A.vol[t - 1]); step(s, c[t - 1], x.A.o[t], c[t], x.fee); if (was < .01 && s.h > .01) { z += r20(t - 1); n++; since = i; } if (was > .01 && s.h < .01) { stay += i - since; closed++; } } }
  const lean = z / Math.max(1, n) - all / m, ind = INDICATORS.find(i => i.id === e.main), type = e.ai.net ? 'net' : e.fear < .2 ? 'bold' : e.fear < .6 ? 'even' : 'careful', hold = Math.round(stay / Math.max(1, closed)), what = ind?.name || '전부 다';
  const style = lean < -.25 ? '떨어질 때 사는 편' : lean > .25 ? '오를 때 사는 편' : '방향을 안 가리는 편';
  const J = jong(what) ? '을' : '를';
  list.push({ id: e.main, name: NAME[e.main], type, tag: ind ? `${what}, ${style}` : `지표 57개, ${style}`, line: `${ind ? `${what}${J} 가장 크게 봐요. ` : '지표를 고르지 않고 한꺼번에 느껴요. '}${style.replace('편', '편이고')} 한 번 사면 ${hold}일쯤 들고 있어요.`, lean: +lean.toFixed(2), fear: e.fear, trades: +e.pickM.trades.toFixed(1), exp: +e.pickM.exp.toFixed(2), ai: e.ai.net ? e.ai : JSON.parse(JSON.stringify(e.ai, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v)) });
}
list.sort((a, b) => (a.type === 'net') - (b.type === 'net'));
await writeFile('data/cast.json', JSON.stringify({ tried: P.tried, list })); for (const c of list) console.log(c.name, c.type, '|', c.tag, '|', c.line, c.lean);
