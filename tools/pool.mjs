import { Worker } from 'node:worker_threads'; import { cpus } from 'node:os';
export async function pool(n = Math.min(4, cpus().length)) {
  const ws = await Promise.all(Array.from({ length: n }, () => new Promise(ok => { const w = new Worker(new URL('./worker.mjs', import.meta.url)); w.once('message', () => ok(w)); }))); let id = 0;
  const call = (w, m) => new Promise(ok => { const k = ++id, f = x => { if (x.id === k) { w.off('message', f); ok(x.out); } }; w.on('message', f); w.postMessage({ ...m, id: k }); });
  return { async run(jobs, group) { const parts = ws.map(() => []); jobs.forEach((j, i) => parts[i % n].push(j)); const r = await Promise.all(ws.map((w, i) => call(w, { jobs: parts[i], group }))); return jobs.map((_, i) => r[i % n][Math.floor(i / n)]); }, close: () => ws.forEach(w => w.terminate()) };
}
