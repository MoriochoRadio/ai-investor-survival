// 훈련소: 브라우저 안에서 내 AI 를 키운다. 내가 만든 규칙에서 출발해 조금씩 바꾼 것들을 시험하고, 잘한 것 24개를 남기며 되풀이한다.
import { run, rng } from './sim.js'; import { mutate, cross, copy } from './genome.js';
globalThis.onmessage = ({ data: { eps, start, fear, seconds } }) => {
  const r = rng(Date.now() & 0xffffff), fit = ai => {
    let f = 0, exp = 0, ent = 0; for (const e of eps) { const s = run(ai, e.A, e.at, e.days, e.fee); f += (Math.log(Math.max(1e-6, s.eq)) - fear * s.dd) / e.sig; exp += s.exposure; ent += s.entries; }
    const n = eps.length; return f / n - 1.5 * Math.max(0, .15 - exp / n) - .05 * Math.max(0, 1 - ent / n);
  };
  let pop = [{ ai: copy(start), f: fit(start) }]; const first = pop[0].f, t0 = performance.now(); let tried = 1, last = t0;
  while (performance.now() - t0 < seconds * 1000) {
    for (let k = 0; k < 24; k++) { const a = pop[Math.floor(r() * pop.length)].ai, ai = r() < .25 && pop.length > 1 ? cross(a, pop[Math.floor(r() * pop.length)].ai, r) : mutate(a, r); pop.push({ ai, f: fit(ai) }); tried++; }
    const seen = new Set(); pop = pop.sort((a, b) => b.f - a.f).filter(p => { const k = p.f.toFixed(6); return !seen.has(k) && seen.add(k); }).slice(0, 24);
    if (performance.now() - last > 250) { last = performance.now(); postMessage({ t: (last - t0) / 1000 / seconds, tried, first, best: pop[0].f }); }
  }
  postMessage({ done: true, tried, first, best: pop[0].f, ai: pop[0].ai });
};
