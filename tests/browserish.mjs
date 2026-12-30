// 진짜 브라우저 없이 화면 코드를 돌려 보는 틀. jsdom 이 있을 때만 쓴다(npm i --no-save jsdom @napi-rs/canvas).
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

export async function boot({ kr, store, width = 1360 } = {}) {
  const req = createRequire(process.env.JSDOM_FROM || import.meta.url);
  let JSDOM, canvas;
  try { ({ JSDOM } = req('jsdom')); canvas = req('@napi-rs/canvas'); } catch { return null; }
  const root = new URL('../', import.meta.url), css = await readFile(new URL('style.css', root), 'utf8');
  const vars = css.slice(css.indexOf(':root'), css.indexOf('}') + 1);
  const html = (await readFile(new URL('index.html', root), 'utf8')).split('\n').filter(l => !l.startsWith('<link rel="stylesheet"') && !l.startsWith('<script type="module"')).join('\n').replace('</head>', '<style>' + vars + '</style></head>');
  const dom = new JSDOM(html, { url: 'https://example.test/game/', pretendToBeVisual: true }), w = dom.window, frames = [];
  let now = 0;
  if (store) w.localStorage.setItem('ai-investor-survival', JSON.stringify(store));
  const size = el => el.id === 'cv' ? [width < 700 ? width - 48 : width - 470, width < 700 ? 360 : 430] : [Math.min(600, width - 60), 300];
  const proto = w.HTMLCanvasElement.prototype;
  proto.getBoundingClientRect = function () { const [a, b] = size(this); return { left: 0, top: 0, width: a, height: b }; };
  proto.getContext = function () {
    const k = this.width + 'x' + this.height;
    if (this._k !== k) { this._c = canvas.createCanvas(this.width, this.height); this._k = k; }
    return this._c.getContext('2d');
  };
  const calls = [], raw = globalThis.fetch, perf = performance.now.bind(performance);
  Object.assign(globalThis, {
    window: w, document: w.document, localStorage: w.localStorage, getComputedStyle: w.getComputedStyle.bind(w), devicePixelRatio: 2, innerWidth: width, scrollY: 0,
    scrollTo() {}, addEventListener: w.addEventListener.bind(w), requestAnimationFrame: f => frames.push(f), cancelAnimationFrame() {},
  });
  w.Element.prototype.scrollIntoView = () => {};
  globalThis.fetch = async u => {
    const s = String(u); calls.push(s);
    if (s.startsWith('https:')) { if (!kr) throw new Error('막힘'); const r = kr(s); return { ok: !!r, status: r ? 200 : 404, json: async () => r }; }
    const b = await readFile(new URL(s, root));
    return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
  };
  performance.now = () => now;
  await import('../src/app.js?' + Math.random());
  const $ = s => w.document.querySelector(s);
  const wait = async (f, ms = 15000) => { const t = perf(); while (!f()) { if (perf() - t > ms) throw new Error('기다리다 멈춤: ' + f); await new Promise(r => setTimeout(r, 10)); } };
  await wait(() => $('.window') || $('.loading')?.textContent.includes('못'));
  const run = ms => { for (let t = 0; t < ms; t += 50) { now += 50; frames.splice(0).forEach(f => f(now)); } };
  return { w, $, $$: s => [...w.document.querySelectorAll(s)], run, wait, calls, png: s => $(s)._c.toBuffer('image/png'), text: () => $('#view').textContent, close() { globalThis.fetch = raw; performance.now = perf; w.close(); } };
}
