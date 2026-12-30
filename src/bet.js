// 가짜 코인 걸기. 배당 = (1 - 자릿세) ÷ 확률.
import { rng } from './sim.js'; import { ROUND } from './show.js';
export const EDGE = .08;
export const toOdds = p => Math.round(Math.max(1.05, Math.min(30, (1 - EDGE) / Math.max(1e-4, p))) * 100) / 100;

/** 다음 탈락자 확률. 이 차트가 지금까지 움직인 방식에서 앞으로 20일을 1,500번 뽑아 보고, 저마다 지금 비중을 이어 가거나 바꾸는 것으로 셈한다. */
export function dropChances(show, tries = 1500) {
  const al = show.alive, k = show.cuts[show.day / ROUND] || 0, now = show.at + show.day, c = show.A.c, r = rng(show.at * 31 + show.day), n = new Float64Array(al.length); if (!k) return al.map(() => 0);
  const lo = Math.max(1, now - 500), span = now - lo - ROUND; const eq = al.map(p => p.s.eq), h = al.map(p => p.s.h);
  for (let t = 0; t < tries; t++) {
    const a = lo + Math.floor(r() * span), m = Math.floor(r() * ROUND), up = r() < .5 ? 1 : -1, R1 = up * Math.log(c[a + m] / c[a]), R2 = up * Math.log(c[a + ROUND] / c[a + m]);   // 절반은 오르내림을 뒤집어 한쪽으로 쏠리지 않게 한다
    const e = al.map((p, i) => { const later = p.kind === 'hold' ? h[i] : r() < .55 ? h[i] : r() < .5 ? 0 : 1; return [eq[i] * Math.exp(h[i] * R1 + later * R2) * (1 + (r() - .5) * 1e-4), i]; }).sort((x, y) => x[0] - y[0]);
    for (let j = 0; j < k; j++) n[e[j][1]]++;
  }
  return Array.from(n, x => (x + 8 * k) / (tries + 8 * al.length));
}
/** 우승 확률: 리그마다 미리 치러 본 시즌에서 우승한 비율. 새 참가자(나, 내 AI)는 평균으로 본다. */
export function winChances(cast, table) {
  const mean = 1 / cast.length, p = cast.map(c => table?.[c.id] ?? mean), s = p.reduce((a, b) => a + b, 0); return p.map(x => x / s);
}
