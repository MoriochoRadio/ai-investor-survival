// 캔버스 그림: 시즌 차트(주가 + 자산), 성적표의 작은 그림들.
import { SEASON } from './sim.js'; import { ROUND } from './show.js';
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(); let C;
const colors = () => C ||= Object.fromEntries(['paper', 'paper2', 'ink', 'soft', 'line', 'up', 'down', 'me', 'desk', 'stamp', 'bold'].map(k => [k, css('--' + k)]));
const print = s => `${s}px NeoDunggeunmo, monospace`, text = (s, w = 400) => `${w} ${s}px "IBM Plex Sans KR", sans-serif`;
export function fit(cv) { const r = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1), w = Math.max(50, r.width), h = Math.max(50, r.height); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return { g, w, h }; }
export function ticks(lo, hi, n) { const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)), k = [1, 2, 2.5, 5, 10].find(x => x * p >= raw) * p, out = []; for (let v = Math.ceil(lo / k) * k; v <= hi + 1e-9; v += k) out.push(+v.toFixed(8)); return out; }
const line = (g, pts, col, w, dash = []) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.setLineDash([]); };
const PRE = 60;

/** 시즌 차트. 위: 주가(시작한 날 = 100), 아래: 참가자 자산. sel: 지금 고른 참가자 */
export function drawSeason(cv, show, sel, hover, reveal) {
  const c = colors(), { g, w, h } = fit(cv), L = 6, R = w < 520 ? 48 : 58, T = 8, B = 22, x0 = L, x1 = w - R, split = Math.round(T + (h - T - B) * .62), top2 = split + 30, day = show.day, small = w < 520;
  const X = i => x0 + (i + PRE) / (PRE + SEASON) * (x1 - x0), pre = Math.min(PRE, show.at);
  let lo = 1e9, hi = -1e9; for (let i = -pre; i <= day; i++) { const p = show.price(i); if (p < lo) lo = p; if (p > hi) hi = p; } const pad = Math.max(4, (hi - lo) * .12); lo = Math.max(0, lo - pad); hi += pad;
  const Y = v => split - (v - lo) / (hi - lo) * (split - T);
  g.textBaseline = 'middle'; g.textAlign = 'left';
  for (const v of ticks(lo, hi, 5)) { g.fillStyle = c.line; g.fillRect(x0, Math.round(Y(v)), x1 - x0, 1); g.fillStyle = c.soft; g.font = print(small ? 13 : 15); g.fillText(String(v), x1 + 7, Y(v)); }
  // 라운드 눈금
  g.textAlign = 'center'; for (let r = 0; r <= SEASON / ROUND; r++) { const x = Math.round(X(r * ROUND)); g.fillStyle = c.line; g.globalAlpha = .6; g.fillRect(x, T, 1, h - T - B); g.globalAlpha = 1; if (r < SEASON / ROUND && (!small || r % 2 === 0)) { g.fillStyle = r * ROUND <= day && day < (r + 1) * ROUND ? c.ink : c.soft; g.font = print(small ? 12 : 14); g.fillText(String(r + 1), X(r * ROUND + ROUND / 2), h - 9); } }
  g.fillStyle = c.paper2; g.fillRect(x0, T, X(0) - x0, split - T);
  g.fillStyle = c.soft; g.font = text(small ? 11 : 12); g.textAlign = 'left'; if (X(0) - x0 > 60) g.fillText('시작 전', x0 + 6, T + 10);
  // 고른 참가자가 들고 있던 날
  if (sel) { g.fillStyle = c.bold; g.globalAlpha = .38; let a = -1; for (let i = 1; i <= day + 1; i++) { const on = i <= day && sel.held[i] > .02; if (on && a < 0) a = i; if (!on && a >= 0) { g.fillRect(X(a - .5), T, X(i - .5) - X(a - .5), split - T); a = -1; } } g.globalAlpha = 1; }
  line(g, Array.from({ length: pre + 1 }, (_, i) => [X(i - pre), Y(show.price(i - pre))]), c.soft, 1.5);
  line(g, Array.from({ length: day + 1 }, (_, i) => [X(i), Y(show.price(i))]), c.ink, 2);
  if (sel) for (const e of sel.log) { if (Math.abs(e.d) < .1 && e.to > 0 && e.d < 0) continue; const x = X(e.day), up = e.d > 0, y = Y(show.price(e.day)) + (up ? 13 : -13), s = small ? 5 : 6; g.fillStyle = up ? c.up : c.down; g.strokeStyle = c.paper; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - (up ? s : -s)); g.lineTo(x - s, y + (up ? s : -s)); g.lineTo(x + s, y + (up ? s : -s)); g.closePath(); g.stroke(); g.fill(); }
  if (reveal) { g.font = text(small ? 11 : 12, 500); let last = -99, lane = 0; for (const e of reveal) { const x = X(e.i); lane = x - last < (small ? 90 : 120) ? (lane + 1) % 3 : 0; last = x; g.fillStyle = c.stamp; g.fillRect(x, T + 16 + lane * 17, 1.5, split - T - 16 - lane * 17); const m = g.measureText(e.name).width, left = x + m + 8 > x1; g.textAlign = left ? 'right' : 'left'; g.fillStyle = c.paper; g.fillRect(left ? x - m - 7 : x + 3, T + 8 + lane * 17, m + 4, 16); g.fillStyle = c.stamp; g.fillText(e.name, left ? x - 5 : x + 5, T + 16 + lane * 17); } }
  // 아래: 자산
  let a = .97, b = 1.03; for (const p of show.players) for (let i = 0; i <= day; i++) { const v = p.eq[i]; if (p.out && i > p.out * ROUND) break; if (v < a) a = v; if (v > b) b = v; } const y2 = h - B - 4, Z = v => y2 - (v - a) / (b - a) * (y2 - top2);
  g.textAlign = 'left'; g.fillStyle = c.soft; g.font = text(small ? 11 : 12); g.fillText('참가자 자산', x0 + 2, split + 15); g.font = print(small ? 13 : 15);
  for (const v of ticks((a - 1) * 100, (b - 1) * 100, 3)) { const y = Z(1 + v / 100); g.fillStyle = v === 0 ? c.soft : c.line; g.fillRect(x0, Math.round(y), x1 - x0, 1); g.fillStyle = c.soft; g.fillText((v > 0 ? '+' : '') + v + '%', x1 + 7, y); }
  const path = p => { const n = p.out ? Math.min(day, p.out * ROUND) : day; return Array.from({ length: n + 1 }, (_, i) => [X(i), Z(p.eq[i])]); };
  for (const p of show.players) if (p !== sel && p.kind !== 'me') { g.globalAlpha = p.kind === 'hold' ? 1 : p.out ? .28 : .5; line(g, path(p), p.kind === 'hold' ? c.ink : c.soft, 1.5, p.kind === 'hold' ? [2, 4] : []); } g.globalAlpha = 1;
  const me = show.players.find(p => p.kind === 'me'); if (me && me !== sel) line(g, path(me), c.me, 2.5);
  if (sel) { const q = path(sel); line(g, q, c.paper, 5); line(g, q, sel.kind === 'me' ? c.me : c.desk, 2.5); }
  if (hover != null) { const i = Math.max(-pre, Math.min(day, hover)), x = X(i); g.fillStyle = c.ink; g.fillRect(x, T, 1, h - T - B); g.beginPath(); g.arc(x, Y(show.price(i)), 4, 0, 7); g.fill(); }
  return { dayAt: px => Math.round((px - x0) / (x1 - x0) * (PRE + SEASON) - PRE), X };
}

/** 선 그림: series [{name, pts:[[x,y]], strong}] */
export function drawLines(cv, series, { xl, yl, fy = v => v, zero = false } = {}) {
  const c = colors(), { g, w, h } = fit(cv), L = 8, R = 96, T = 12, B = 44; let x0 = 1e9, x1 = -1e9, a = 1e9, b = -1e9; for (const s of series) for (const [x, y] of s.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); a = Math.min(a, y); b = Math.max(b, y); } if (zero) { a = Math.min(a, 0); b = Math.max(b, 0); } const p = (b - a) * .08; a -= p; b += p;
  const X = v => L + (v - x0) / (x1 - x0) * (w - L - R), Y = v => T + (b - v) / (b - a) * (h - T - B); g.textBaseline = 'middle';
  for (const v of ticks(a, b, 4)) { g.fillStyle = v === 0 ? c.soft : c.line; g.fillRect(L, Math.round(Y(v)), w - L - R, 1); }
  g.font = text(12); g.fillStyle = c.soft; g.textAlign = 'center'; for (const v of ticks(x0, x1, 4)) g.fillText(v.toLocaleString(), Math.max(L + 14, X(v)), h - B + 12); if (xl) g.fillText(xl, L + (w - L - R) / 2, h - 10);
  const ends = series.map((s, i) => ({ s, i, y: Y(s.pts.at(-1)[1]) })).sort((p, q) => p.y - q.y); for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
  for (const s of series) line(g, s.pts.map(([x, y]) => [X(x), Y(y)]), s.strong ? c.ink : s.color ? c[s.color] : c.soft, s.strong ? 3 : 2, s.dash || []); g.textAlign = 'left'; for (const e of ends) { g.font = text(12, e.s.strong ? 700 : 400); g.fillStyle = c.ink; g.fillText(e.s.name, w - R + 8, e.y); }
}
/** 원숭이 막대그림 위에 AI 를 점으로 찍는다 */
export function drawMonkeys(cv, dist, marks) {
  const c = colors(), { g, w, h } = fit(cv), L = 10, R = 10, B = 32, all = [...dist, ...marks.map(m => m.v)], a = Math.min(...all), b = Math.max(...all), pad = (b - a) * .06, x0 = a - pad, x1 = b + pad, X = v => L + (v - x0) / (x1 - x0) * (w - L - R), N = Math.max(12, Math.floor((w - L - R) / 22)), bin = Array(N).fill(0); for (const v of dist) bin[Math.min(N - 1, Math.floor((v - x0) / (x1 - x0) * N))]++;
  const T = 74, m = Math.max(...bin), bw = (w - L - R) / N; g.fillStyle = c.line; bin.forEach((k, i) => { const t = k / m * (h - T - B); if (k) { g.beginPath(); g.roundRect(L + i * bw + 1, h - B - t, bw - 2, t, [4, 4, 0, 0]); g.fill(); } });
  g.fillStyle = c.soft; g.fillRect(L, h - B, w - L - R, 1); g.font = text(12); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const v of ticks(x0 * 100, x1 * 100, 5)) g.fillText((v > 0 ? '+' : '') + v + '%', X(v / 100), h - B + 13);
  const lanes = []; for (const k of [...marks].sort((p, q) => p.v - q.v)) { const x = X(k.v); let l = 0; while (lanes[l] != null && x - lanes[l] < 13) l++; lanes[l] = x; const y = T - 12 - l * 13; g.fillStyle = k.hold ? c.up : c.ink; g.strokeStyle = c.paper; g.lineWidth = 2; g.beginPath(); if (k.hold) g.rect(x - 5, y - 5, 10, 10); else g.arc(x, y, 5, 0, 7); g.fill(); g.stroke(); k.x = x; k.y = y; } return marks;
}
/** 통장 무늬: 유전자에서 만든 고유한 꽃무늬 */
export function rosette(seed) { let s = 7; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; const a = 5 + s % 7, b = 2 + (s >>> 4) % 5, k = .18 + (s >>> 8) % 20 / 100, m = (s >>> 13) % 3 + 1; let out = ''; for (let j = 0; j < 3; j++) { let d = ''; const R = 44 - j * 11; for (let i = 0; i <= 240; i++) { const t = i / 240 * Math.PI * 2 * m, r = R * (1 - k + k * Math.cos(a * t / m + j) * Math.cos(b * t / m)); d += (i ? 'L' : 'M') + (50 + r * Math.cos(t)).toFixed(1) + ' ' + (50 + r * Math.sin(t)).toFixed(1); } out += `<path d="${d}Z"/>`; } return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".8">${out}</g></svg>`; }
