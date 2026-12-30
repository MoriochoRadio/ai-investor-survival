// 채점: 노드의 성적표와 브라우저의 한국 채점이 같이 쓴다.
import { run, puppet, HOLD, rng } from './sim.js'; import { Show, ROUND } from './show.js';
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
export const HOLD_ID = 'hold', MONKEY_ID = 'monkey';

/** 한 참가자의 여러 시즌 성적 묶음 */
function sum(list, hold) {
  const lr = list.map(s => Math.log(Math.max(1e-6, s.eq)));
  return { ret: Math.exp(mean(lr)) - 1, dd: mean(list.map(s => s.dd)), worst: Math.max(...list.map(s => s.dd)), beat: hold ? mean(list.map((s, i) => s.eq > hold[i].eq ? 1 : 0)) : 0, up: mean(list.map(s => s.eq > 1 ? 1 : 0)), exp: mean(list.map(s => s.exposure)), trades: mean(list.map(s => s.trades)), entries: mean(list.map(s => s.entries)), hit: list.reduce((a, s) => a + s.wins, 0) / Math.max(1, list.reduce((a, s) => a + s.closed, 0)), sharpe: mean(list.map(s => s.sharpe)) };
}
/** 하루 수익률의 평균 ÷ 표준편차(연율)를 붙여서 돌린다 */
export function play(ai, e) {
  const path = new Float64Array(e.days + 1); path[0] = 1; const s = run(ai, e.A, e.at, e.days, e.fee, path); let a = 0, b = 0;
  for (let i = 1; i <= e.days; i++) { const r = path[i] / path[i - 1] - 1; a += r; b += r * r; } a /= e.days; const sd = Math.sqrt(Math.max(0, b / e.days - a * a)); s.sharpe = sd > 1e-6 ? a / sd * Math.sqrt(252) : 0; return s;
}
export function grade(cast, eps) {
  const hold = eps.map(e => play(HOLD, e)), rows = cast.map(c => ({ id: c.id, ...sum(eps.map(e => play(c.ai, e)), hold) })); rows.push({ id: HOLD_ID, ...sum(hold, null) }); return { n: eps.length, rows };
}
/** 실력인가 운인가: AI 마다 '사 두는 날의 비율'과 '들고 있는 날수'가 같은 원숭이 n마리를 같은 시즌에 풀어 본다. own = 원숭이보다 잘한 비율.
 *  같은 날의 종목들은 함께 움직이므로, 원숭이 한 마리는 같은 날 모든 종목에서 똑같이 사거나 판다(종목마다 따로 던지면 원숭이의 운이 너무 고르게 나와 AI 가 실제보다 대단해 보인다). */
function flips(r, p, stay, lo, hi) { const out = new Uint8Array(hi - lo + 1), off = 1 / stay, back = Math.min(1, off * p / Math.max(.02, 1 - p)); let on = r() < p; for (let i = 0; i < out.length; i++) { if (on ? r() < off : r() < back) on = !on; out[i] = on ? 1 : 0; } return out; }
function troop(r, eps, p, stay, lo, hi) { const f = flips(r, p, stay, lo, hi); let s = 0; for (const e of eps) s += Math.log(puppet(f, lo, e)); return s / eps.length; }
export function monkeysFor(cast, eps, G, n = 300, seed = 9) {
  const own = {}, r = rng(seed); let lo = 1e9, hi = 0; for (const e of eps) { lo = Math.min(lo, e.A.d[e.at]); hi = Math.max(hi, e.A.d[e.at + e.days]); } const week = eps[0].A.market === 'coin' ? 1 : 1.45;   // 날짜는 달력 날수라 주말만큼 늘려 잡는다
  for (const c of cast) {
    const g = G.rows.find(x => x.id === c.id), p = Math.min(.97, Math.max(.03, g.exp)), stay = Math.max(2, p * eps[0].days / Math.max(.5, g.entries)) * week, mine = Math.log(1 + g.ret); let below = 0;
    for (let k = 0; k < n; k++) if (troop(r, eps, p, stay, lo, hi) < mine) below++; own[c.id] = below / n;
  }
  const dist = []; for (let k = 0; k < 1000; k++) dist.push(Math.exp(troop(r, eps, .2 + r() * .7, (5 + r() * 40) * week, lo, hi)) - 1);
  dist.sort((a, b) => a - b); return { own, dist: dist.filter((_, i) => i % 10 === 5) };
}
/** 진짜 규칙으로 시즌을 모두 치러 보고 우승 비율을 센다 */
export function champions(cast, eps, seed = 5) {
  const win = {}, full = [...cast.map(c => ({ ...c, kind: 'ai' })), { id: HOLD_ID, name: '', kind: 'hold' }, { id: MONKEY_ID, name: '', kind: 'monkey' }]; for (const c of full) win[c.id] = 0;
  eps.forEach((e, i) => { const s = new Show(e.A, e.at, e.fee, full, seed + i); while (!s.over) { s.tick(); if (s.day % ROUND === 0) s.cut(); } win[s.players.find(p => p.place === 1).id]++; });
  const k = 6; for (const id in win) win[id] = (win[id] + k / full.length) / (eps.length + k); return win;      // 시즌 수가 적을 때 0% 가 나오지 않게 조금 고르게 한다
}
