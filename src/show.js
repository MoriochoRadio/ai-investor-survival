// 시즌 진행: 같은 차트 위에서 모두가 매매하고, 라운드마다 자산이 가장 적은 참가자가 떨어진다. 화면과 채점이 같이 쓴다.
import { NCOL } from './indicators.js';
import { SEASON, newTrader, decide, step, HOLD, rng, score, geneSignal } from './sim.js';
import { COLUMNS } from './indicators.js';

export const ROUND = 20, ROUNDS = SEASON / ROUND;
/** 마지막 라운드에 3명이 남도록 라운드마다 몇 명을 떨어뜨릴지 정한다. */
export function cuts(n) { const k = ROUNDS - 1, out = Array(k).fill(0); for (let i = 0; i < n - 3; i++) out[i % k]++; return out; }

export class Show {
  /** cast: [{id, name, ai?, kind: 'ai'|'hold'|'monkey'|'me'}] */
  constructor(A, at, fee, cast, seed = 1) {
    this.A = A; this.at = at; this.fee = fee; this.day = 0; this.cuts = cuts(cast.length); this.rnd = rng(seed);
    this.players = cast.map(c => ({ ...c, s: newTrader(), eq: [1], held: [0], log: [], out: 0, on: false }));
  }
  get alive() { return this.players.filter(p => !p.out); }
  get round() { return Math.min(ROUNDS, Math.floor(this.day / ROUND) + 1); }
  price(i) { return 100 * this.A.c[this.at + i] / this.A.c[this.at]; }
  /** 하루를 보낸다. 그날 일어난 매매 목록을 돌려준다. */
  tick() {
    const { A } = this, t = this.at + ++this.day, f = (t - 1) * NCOL, prev = A.c[t - 1], events = [];
    for (const p of this.players) {
      if (p.out) { p.eq.push(p.eq[p.eq.length - 1]); p.held.push(0); continue; }
      const s = p.s; let why = '';
      if (p.kind === 'monkey') { if (this.rnd() < (p.on ? 1 / 12 : 1 / 8)) p.on = !p.on; s.want = p.on ? (s.h > .5 ? s.h : 1) : 0; why = p.on ? '동전이 앞면이라서' : '동전이 뒷면이라서'; }
      else if (p.kind === 'me') { if (p.order != null) { s.want = p.order; p.order = null; why = '내 손으로'; } else s.want = s.h; }
      else { decide(p.ai || HOLD, s, A.F, f, prev, A.vol[t - 1]); }
      const d = step(s, prev, A.o[t], A.c[t], this.fee);
      if (d) { const e = { day: this.day, p, d, to: s.want, why: why || (p.kind === 'hold' ? '사서 끝까지 들고 가려고' : explain(p.ai, A.F, f, s.why, d)), px: A.o[t] > 0 ? A.o[t] : A.c[t] }; p.log.push(e); events.push(e); }
      p.eq.push(s.eq); p.held.push(s.h);
    }
    return events;
  }
  get roundEnds() { return this.day > 0 && this.day % ROUND === 0; }
  ranking(list = this.alive) { return [...list].sort((a, b) => b.s.eq - a.s.eq || (b.kind === 'me') - (a.kind === 'me') || a.s.dd - b.s.dd || a.s.trades - b.s.trades); }
  /** 라운드가 끝났을 때 부른다. 떨어진 참가자들을 돌려준다. */
  cut() {
    const r = this.day / ROUND, k = this.cuts[r - 1] || 0, rank = this.ranking(), gone = k ? rank.slice(-k).reverse() : [], n = rank.length;
    gone.forEach((p, i) => { p.out = r; p.place = n - i; }); if (this.day >= SEASON) this.ranking().forEach((p, i) => { p.place = i + 1; }); return gone;
  }
  get over() { return this.day >= SEASON; }
}

/** 이 매매를 가장 크게 이끈 지표를 찾아 한 줄로 말한다. */
export function reasons(ai, F, at) {
  if (ai.net) {                                      // 신경망: 지표를 하나씩 0으로 바꿔 보고 점수가 얼마나 달라지는지 잰다
    const base = score(ai, F, at), row = F.slice(at, at + NCOL), out = [];
    for (let k = 0; k < NCOL; k++) { const old = row[k]; if (!old) continue; row[k] = 0; out.push({ c: k, f: old, s: base - score(ai, row, 0) }); row[k] = old; }
    return out.sort((a, b) => Math.abs(b.s) - Math.abs(a.s));
  }
  return ai.genes.map(g => ({ c: g.c, f: F[at + g.c], s: geneSignal(g, F[at + g.c]) })).sort((a, b) => Math.abs(b.s) - Math.abs(a.s));
}
const talk = (x) => { const { ind, p } = COLUMNS[x.c], w = x.f >= 0 ? ind.hi : ind.lo; return typeof w === 'function' ? w(p) : w; };
export function explain(ai, F, at, why, d) {
  if (why === 'stop') return '정해 둔 손절선까지 밀려서';
  if (why === 'size') return d > 0 ? '출렁임이 줄어 비중을 늘리려고' : '출렁임이 커져 비중을 줄이려고';
  const all = reasons(ai, F, at), r = all.filter(x => Math.sign(x.s) === Math.sign(d) && Math.abs(x.s) > .02);
  if (!r.length) return d > 0 ? '말리던 신호가 사라져서' : '사게 했던 신호가 사라져서';
  if (r.length > 1 && COLUMNS[r[0].c].k !== COLUMNS[r[1].c].k && Math.abs(r[1].s) > .5 * Math.abs(r[0].s)) return talk(r[0]) + ', ' + talk(r[1]);
  return talk(r[0]);
}
