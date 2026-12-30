import { readFile } from 'node:fs/promises';
import { loadMacro, loadSet, prepare, dayNo } from '../src/data.js';
import { windows, marketOf } from '../src/periods.js';
import { MARKETS, SEASON } from '../src/sim.js';
export const read = async (p, kind) => { const b = await readFile(new URL('../' + p, import.meta.url)); return kind === 'json' ? JSON.parse(b) : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
let cache;
export async function all() {
  if (cache) return cache;
  const macro = await loadMacro(read), sets = {};
  for (const name of ['us', 'us2', 'coin']) { const s = await loadSet(name, read), btc = s.find(a => a.id === 'BTC'); sets[name] = s.map(a => prepare(a, marketOf(name), macro, btc && { d: btc.d, v: btc.c })); }
  return cache = { macro, sets };
}
export function episodes(sets, list, days = SEASON) {
  const out = [];
  for (const p of list) for (const A of sets[p.set]) for (const at of windows(A, p.from, p.to, days, dayNo)) {
    let s2 = 0; for (let i = 1; i <= days; i++) s2 += Math.log(A.c[at + i] / A.c[at + i - 1]) ** 2;
    out.push({ A, at, days, fee: MARKETS[marketOf(p.set)], set: p.set, sig: Math.sqrt(s2) });
  }
  return out;
}
