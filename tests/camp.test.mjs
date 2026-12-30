import test from 'node:test'; import assert from 'node:assert/strict';
import { all, episodes } from '../tools/node-data.mjs'; import { PERIODS } from '../src/periods.js'; import { random } from '../src/genome.js'; import { rng } from '../src/sim.js';
test('훈련소: 배운 구간 점수가 떨어지지 않고 규칙은 1~4개를 지킨다', async () => {
  const { sets } = await all(), eps = episodes(sets, [PERIODS.train[1]]), out = []; globalThis.postMessage = m => out.push(m); await import('../src/camp-worker.js');
  globalThis.onmessage({ data: { eps, start: random(rng(2)), fear: .4, seconds: 1.5 } }); const d = out.at(-1); assert.ok(d.done && d.tried > 100 && d.best > d.first, JSON.stringify([d.tried, d.first, d.best])); assert.ok(d.ai.genes.length >= 1 && d.ai.genes.length <= 4);
});
