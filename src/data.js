// 자료 불러오기. 브라우저와 노드에서 같이 쓴다(읽는 함수만 다르다).
import { features, dailyVol } from './indicators.js';

export const dayNo = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
export const dayText = n => new Date(n * 864e5).toISOString().slice(0, 10);

const split = (head, buf) => head.assets.map(a => {
  const f = new Float32Array(buf, a.at * 4, a.n * 4), cut = k => Float64Array.from(f.subarray(k * a.n, (k + 1) * a.n));
  return { id: a.id, name: a.name, d: cut(0), o: cut(1), c: cut(2), v: cut(3) };
});
export async function loadMacro(read) {
  const [head, buf] = await Promise.all([read('data/macro.json', 'json'), read('data/macro.bin', 'buffer')]), out = {};
  for (const k in head) { const f = new Float32Array(buf, head[k].at * 4, head[k].n * 2), n = head[k].n; out[k] = { d: Float64Array.from(f.subarray(0, n)), v: Float64Array.from(f.subarray(n)) }; }
  return out;
}
export async function loadSet(name, read) {
  const [head, buf] = await Promise.all([read(`data/${name}.json`, 'json'), read(`data/${name}.bin`, 'buffer')]);
  return split(head, buf);
}
/** 지표를 붙인다. market: us, coin, kr */
export function prepare(asset, market, macro, index) {
  const ctx = market === 'kr'
    ? { index, fut: macro.es, spot: macro.spx, vix: macro.vix, fx: macro.krw, oil: macro.wti, lag: 1 }      // 미국 자료는 한국 장이 끝난 뒤에 나오므로 하루 전 것만 본다
    : { index: index || macro.spx, fut: macro.es, spot: macro.spx, vix: macro.vix, fx: macro.usd, oil: macro.wti, lag: 0 };
  asset.F = features(asset, ctx); asset.vol = dailyVol(asset.c); asset.market = market; return asset;
}

// 한국 주식은 거래소가 재배포를 금지해서 저장소에 없다. 비영리 이용을 허락한 공개 자료를 그때그때 불러온다.
export const KR_SOURCE = { name: '한국주식데이터(aikstockdata.com)', origin: '금융위원회 공공데이터포털', base: 'https://aikstockdata.com/data/public/', license: 'https://aikstockdata.com/licenses/aiksd-public-1.1.txt' };
export const KR_STOCKS = [['005930', '삼성전자'], ['000660', 'SK하이닉스'], ['035420', '네이버'], ['207940', '삼성바이오로직스'], ['005380', '현대차'], ['012330', '현대모비스'], ['068270', '셀트리온'], ['051910', 'LG화학'], ['005490', '포스코홀딩스'], ['028260', '삼성물산'], ['051900', 'LG생활건강'], ['105560', 'KB금융'], ['017670', 'SK텔레콤'], ['055550', '신한지주'], ['034730', 'SK'], ['000270', '기아'], ['015760', '한국전력'], ['006400', '삼성SDI'], ['096770', 'SK이노베이션'], ['033780', 'KT&G']];
const ymd = s => dayNo(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`);
export function parseKrStock(j, id, name) {
  const at = Object.fromEntries(j.columns.map((k, i) => [k, i])); for (const k of ['date', 'close', 'open', 'volume']) if (!(k in at)) throw new Error('자료 모양이 바뀌었어요');
  const r = j.rows.filter(x => x[at.close] > 0 && x[at.volume] > 0), n = r.length;            // 거래정지 날은 뺀다
  if (n < 400) throw new Error('자료가 너무 짧아요');
  const d = Float64Array.from(r, x => ymd(String(x[at.date]))), c = Float64Array.from(r, x => x[at.close]), o = Float64Array.from(r, x => x[at.open] > 0 ? x[at.open] : NaN), v = Float64Array.from(r, x => x[at.volume]);
  // 액면분할처럼 값의 단위가 바뀐 날: 정확한 비율이 없어서 그날 시가를 전날 종가와 잇는다. 시즌은 이 날을 넘지 않게 고른다.
  const breaks = [];
  for (const b of j.breaks || []) { const i = d.indexOf(ymd(String(b.date))); if (i > 0 && o[i] > 0) { const k = o[i] / c[i - 1]; for (let q = 0; q < i; q++) { c[q] *= k; o[q] *= k; v[q] /= k; } breaks.push(i); } }
  return { id, name, d, o, c, v, breaks };
}
export const parseKrIndex = j => { const r = j.series['코스피'].rows; return { d: Float64Array.from(r, x => ymd(String(x[0]))), v: Float64Array.from(r, x => x[1]) }; };
