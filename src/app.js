import { loadMacro, loadSet, prepare, dayNo, dayText, KR_SOURCE, KR_STOCKS, parseKrStock, parseKrIndex } from './data.js';
import { PERIODS, windows, marketOf } from './periods.js';
import { MARKETS, SEASON, HOLD } from './sim.js';
import { Show, ROUND, ROUNDS } from './show.js';
import { INDICATORS, COLUMNS, columnOf } from './indicators.js';
import { dropChances, winChances, toOdds } from './bet.js';
import { drawSeason, drawLines, drawMonkeys, rosette } from './chart.js';
import { grade, monkeysFor } from './grade.js';
import { EVENTS } from './events.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), won = n => Math.round(n).toLocaleString('ko-KR');
const pct = (v, d = 1) => { const x = (v * 100).toFixed(d); return (Number(x) > 0 ? '+' : Number(x) === 0 ? '' : '−') + x.replace('-', '') + '%'; }, tone = v => v > 5e-4 ? 'up' : v < -5e-4 ? 'down' : '';
const batchim = w => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : /[013678lmnLMNR]$/.test(w) ? 1 : 0; }, josa = (w, a, b) => w + (batchim(w) ? a : b), say = t => { $('#live').textContent = t; };
const read = async (p, kind) => { const r = await fetch(p); if (!r.ok) throw new Error(p); return kind === 'json' ? r.json() : r.arrayBuffer(); };

// ── 저장 ──
const KEY = 'ai-investor-survival', save = Object.assign({ coins: 1000, seasons: 0, wins: {}, mine: null, join: false }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 저장을 막아 둔 브라우저에서도 놀 수는 있다 */ } $('#coins').textContent = won(save.coins); };

const TYPES = { bold: '대담한 편', even: '보통', careful: '조심스러운 편', net: '신경망', plain: '비교 상대', me: '나' };
const EXTRA = { hold: { id: 'hold', name: '존버', type: 'plain', kind: 'hold', line: '첫날 전부 사서 끝까지 들고 있어요. 이기기 가장 어려운 상대예요.' }, monkey: { id: 'monkey', name: '원숭이', type: 'plain', kind: 'monkey', line: '차트를 안 보고 동전을 던져 사고팔아요.' }, me: { id: 'me', name: '나', type: 'me', kind: 'me', line: '직접 사고파는 자리예요.' } };
let CAST, REPORT, macro; const sets = {};
const roster = () => [...CAST.list.map(c => ({ ...c, kind: 'ai' })), ...(save.mine?.play ? [{ ...save.mine, id: 'mine', type: 'me', kind: 'ai' }] : []), EXTRA.hold, EXTRA.monkey, ...(save.join ? [EXTRA.me] : [])];

const LEAGUES = [
  { id: 'us', name: '미국 주식', tests: ['us14', 'us18'], when: '2014~2022년', what: '다우 종목과 대형주 38개 회사' },
  { id: 'coin', name: '코인', tests: ['coin22', 'coin23'], when: '2022~2026년', what: '2018년 초에 가장 컸던 코인 10개' },
  { id: 'kr', name: '한국 주식', tests: ['kr'], when: '2021~2026년', what: 'AI가 한 번도 배운 적 없는 시장, 대형주 20개' },
];
async function getSet(name) { if (sets[name]) return sets[name]; const s = await loadSet(name, read), btc = s.find(a => a.id === 'BTC'); return sets[name] = s.map(a => prepare(a, marketOf(name), macro, btc && { d: btc.d, v: btc.c })); }
// 한국: 시즌 한 번에 지수 파일 하나와 종목 파일 하나만 부른다. 부른 것은 창을 닫을 때까지 다시 부르지 않는다.
let krIndex; const kr = new Map();
async function krFetch(path) { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(KR_SOURCE.base + path, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('응답 ' + r.status); return await r.json(); } finally { clearTimeout(t); } }
async function krStock(id, name) { if (kr.has(id)) return kr.get(id); krIndex ||= parseKrIndex(await krFetch('market_index_history.json')); const A = prepare(parseKrStock(await krFetch(`s/${id}_history.json`), id, name), 'kr', macro, krIndex); kr.set(id, A); return A; }
const rand = a => a[Math.floor(Math.random() * a.length)]; let recent = [];
async function pickSeason(lg) {
  if (lg.id === 'kr') { const left = KR_STOCKS.filter(s => !recent.includes(s[0])); let err; for (let k = 0; k < 2; k++) try { const [id, name] = rand(left), A = await krStock(id, name), t = save.mine?.play && save.mine.kr ? PERIODS.krLate : PERIODS.tests.find(x => x.id === 'kr'), w = windows(A, t.from, t.to, SEASON, dayNo); if (!w.length) continue; recent = [id, ...recent].slice(0, 12); return { A, at: rand(w) }; } catch (e) { err = e; } throw err || new Error('빈 자료'); }
  const all = []; for (const id of lg.tests) { const t = PERIODS.tests.find(x => x.id === id); for (const A of await getSet(t.set)) for (const at of windows(A, t.from, t.to, SEASON, dayNo)) all.push({ A, at, key: A.id + at + t.set }); }
  const pool = all.filter(x => !recent.includes(x.key)), s = rand(pool); recent = [s.key, ...recent].slice(0, 30); return s;
}

// ── 화면 전환 ──
let G = null, page = 'season', stopLoop = () => {};
function go(p) { page = p; stopLoop(); $$('.top [data-go]').forEach(b => b.classList.contains('brand') || (b.dataset.go === p ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))); ({ season: () => G ? season() : lobby(), report, mine, about })[p](); view.focus({ preventScroll: true }); scrollTo(0, 0); }
$$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
const cover = (c, sel) => `<button class="cover t-${c.type}" data-id="${c.id}" aria-pressed="${!!sel}">${rosette(JSON.stringify(c.ai || c.id))}<b>${esc(c.name)}</b><span>${esc(c.tag || (c.kind === 'hold' ? '사서 끝까지 보유' : c.kind === 'monkey' ? '동전 던지기' : '직접 매매'))}</span></button>`;
const uses = c => c.ai?.genes ? [...new Set(c.ai.genes.map(g => { const k = COLUMNS[g.c], good = g.w > 0; return `${k.label}: ${g.kind === 0 ? (good ? '높을수록 사고 낮을수록 팔아요' : '낮을수록 사고 높을수록 팔아요') : g.kind === 1 ? (good ? '높아지면 사려고 해요' : '높아지면 피해요') : (good ? '낮아지면 사려고 해요' : '낮아지면 피해요')}`; }))] : c.ai?.net ? ['지표 57개를 한꺼번에 봐요. 이유는 지표를 하나씩 빼 보고 가장 크게 흔들린 것을 말해요.'] : [];
function profile(c) {
  const R = REPORT.groups, rows = ['us14', 'us18', 'coin22', 'coin23'].map(g => [R[g].name, R[g].rows.find(r => r.id === c.id)]).filter(x => x[1]), extra = c.ai && !c.ai.net ? [c.ai.stop ? `산 뒤 꼭대기에서 크게 밀리면(평소 출렁임의 ${c.ai.stop.toFixed(1)}배) 손절해요` : '손절선은 없어요', c.ai.volT ? '출렁임이 크면 덜 사요' : '살 때는 늘 전부 사요'] : [];
  return `<section class="book t-${c.type}"><div class="in"><header><h2>${esc(c.name)}</h2><span class="soft">${TYPES[c.type]}</span></header><p>${esc(c.line || '')}</p><ul class="traits">${[...uses(c), ...extra].map(x => `<li>${esc(x)}</li>`).join('')}</ul>${rows.length ? `<table class="ledger"><thead><tr><th>못 본 구간</th><th>한 시즌 평균</th><th>평균 최대 낙폭</th></tr></thead><tbody>${rows.map(([n, r]) => `<tr><td>${n}</td><td class="n ${tone(r.ret)}">${pct(r.ret)}</td><td class="n">−${(r.dd * 100).toFixed(1)}%</td></tr>`).join('')}</tbody></table>` : ''}</div></section>`;
}

// ── 로비 ──
let look = null;
function lobby(msg = '') {
  const list = roster(); look = list.find(c => c.id === look?.id) || list[0];
  view.innerHTML = `<div class="lobby"><div><h1>이름을 가린 진짜 차트, 돈을 굴리는 AI 열두 명, 마지막에 남는 하나</h1><p class="lede">AI마다 MACD, 황금비율, 선물지수 같은 지표 24가지에서 스스로 골라 쓰는 법을 익혔어요. 시즌은 ${SEASON}거래일이고 ${ROUND}일마다 돈이 가장 적은 참가자가 떨어져요. 차트의 정체는 끝나면 밝혀요.</p></div>
  ${msg ? `<p class="sheet" role="alert">${msg}</p>` : ''}
  <div class="windows">${LEAGUES.map(l => `<button class="window" data-league="${l.id}">${rosette(l.id + 'w')}<strong>${l.name}</strong><em>${l.when}</em><small>${l.what}</small></button>`).join('')}</div>
  <section><h2>참가자 명단</h2><p class="key">${['bold', 'even', 'careful', 'net', 'plain', ...(list.some(c => c.type === 'me') ? ['me'] : [])].map(t => `<span class="t-${t}"><i></i>${TYPES[t]}</span>`).join('')}</p><div class="shelf">${list.map(c => cover(c, c === look)).join('')}</div></section><div id="prof">${profile(look)}</div></div>`;
  $$('[data-league]').forEach(b => b.onclick = () => open(LEAGUES.find(l => l.id === b.dataset.league), b));
  $$('.cover').forEach(b => b.onclick = () => { look = list.find(c => c.id === b.dataset.id); $$('.cover').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#prof').innerHTML = profile(look); if (innerWidth < 1000) $('#prof').scrollIntoView({ block: 'nearest' }); });
}
async function open(lg, btn) {
  if (btn) { $$('[data-league]').forEach(b => b.disabled = true); $('em', btn).textContent = '차트를 고르는 중'; }
  try { const s = await pickSeason(lg); start(lg, s); }
  catch (e) { console.warn(e); G = null; lobby(lg.id === 'kr' ? `한국 주식 자료를 못 불러왔어요. 이 자료는 저장소에 없고 ${esc(KR_SOURCE.name)}에서 그때그때 받아 오는데, 지금 그쪽이 답하지 않거나 모양이 바뀌었어요. 미국 주식과 코인은 그대로 할 수 있어요.` : '차트를 못 불러왔어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'); }
}
function start(lg, s) { const cast = roster(); G = { lg, s, cast, show: new Show(s.A, s.at, MARKETS[lg.id], cast, s.at + s.A.id.length), sel: null, phase: 'open', speed: 1, bet: null, drops: [], log: [], notes: [], won: 0, spent: 0 }; G.sel = G.show.players.find(p => p.kind === 'me') || G.show.players[0]; const T = {}; let n = 0; for (const t of lg.tests) { const w = REPORT.groups[t]?.win; if (!w) continue; const k = REPORT.groups[t].n; n += k; for (const id in w) T[id] = (T[id] || 0) + w[id] * k; } for (const id in T) T[id] /= n; G.win = winChances(cast, n ? T : null).map(toOdds); page = 'season'; $$('.top nav [data-go]').forEach(b => b.dataset.go === 'season' ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); season(); scrollTo(0, 0); }

// ── 시즌 ──
let raf = 0, geo = null, hover = null;
function season() {
  const { show, lg } = G;
  view.innerHTML = `<div class="arena"><div class="stack"><section class="sheet"><div class="head"><h2 id="who"></h2><span class="print" id="when"></span></div><div class="plot"><canvas class="chart" id="cv" role="img" aria-label="이름을 가린 가격 차트와 참가자 자산"></canvas><div class="tip" id="tip" hidden></div></div><button class="news" id="news"></button><div class="controls" id="ctl"></div></section><div id="book"></div></div>
  <div class="stack"><div id="brk"></div><section class="sheet"><div class="cols" aria-hidden="true"><span>위</span><span></span><span>참가자</span><span id="c4">보유</span><span id="c5">수익</span></div><div class="ladder" id="lad" style="height:${show.players.length * 40}px">${show.players.map((p, i) => `<button class="rung t-${p.type}" data-i="${i}"><span class="print"></span><i></i><b>${esc(p.name)}</b><span></span><span class="print"></span></button>`).join('')}</div></section></div></div>`;
  $$('.rung').forEach(b => b.onclick = () => { const p = show.players[b.dataset.i]; G.sel = p; if ($('#dropsel') && !p.out) { $('#dropsel').value = b.dataset.i; $('#dropsel').onchange?.(); } if ($('#winsel')) { $('#winsel').value = b.dataset.i; $('#winsel').onchange?.(); } paint(true); });
  const cv = $('#cv'); cv.onpointermove = e => { if (!geo) return; const r = cv.getBoundingClientRect(), i = geo.dayAt(e.clientX - r.left); hover = Math.max(-60, Math.min(show.day, i)); const t = $('#tip'), p = G.sel, x = geo.X(hover); t.hidden = false; t.innerHTML = `<span class="print">${hover < 0 ? `시작 ${-hover}일 전` : `${hover}일째`}</span> 가격 ${show.price(hover).toFixed(1)}${hover >= 0 && p ? `<br>${esc(p.name)} ${pct(p.eq[hover] - 1)}${p.held[hover] > .02 ? `, ${Math.round(p.held[hover] * 100)}% 보유` : ', 현금'}` : ''}`; t.style.left = x > r.width * .6 ? '' : x + 12 + 'px'; t.style.right = x > r.width * .6 ? r.width - x + 12 + 'px' : ''; paint(); };
  cv.onpointerleave = () => { hover = null; $('#tip').hidden = true; paint(); };
  G.newsWas = null; panel(); paint(true); if (G.phase === 'play') loop();
}
function paint(all) {
  if (!G || !$('#cv')) return; const { show } = G; geo = drawSeason($('#cv'), show, G.sel, hover, G.phase === 'end' ? G.marks : null);
  $('#who').innerHTML = G.phase === 'end' ? `${esc(G.s.A.name)} <span class="soft" style="font-weight:400">${dayText(G.s.A.d[G.s.at])} ~ ${dayText(G.s.A.d[G.s.at + SEASON])}</span>` : `정체를 가린 ${G.lg.name}`;
  const now = show.price(show.day); $('#when').innerHTML = `${Math.min(ROUNDS, Math.floor(Math.max(0, show.day - (show.roundEnds ? 1 : 0)) / ROUND) + 1)}라운드 ${show.day}일째, 가격 ${now.toFixed(1)} <span class="${tone(now / 100 - 1)}">${pct(now / 100 - 1)}</span>`;
  const alive = show.ranking(), order = [...alive, ...show.players.filter(p => p.out).sort((a, b) => a.place - b.place)]; const bet = G.phase === 'open' ? G.win : G.phase === 'break' ? G.odds : null; $('#c5').textContent = bet ? '배당' : '수익'; $('#c4').textContent = bet ? '수익' : '보유';
  order.forEach((p, k) => { const i = show.players.indexOf(p), b = $(`.rung[data-i="${i}"]`), [r, , , h, v] = b.children; b.style.transform = `translateY(${k * 40}px)`; b.setAttribute('aria-pressed', p === G.sel); b.classList.toggle('gone', !!p.out); r.textContent = k + 1; const q = p.eq.at(-1) - 1;
    if (p.out) { if (!h.classList.contains('void')) { h.className = 'void' + (p.out === show.day / ROUND && G.phase !== 'open' ? ' new' : ''); h.textContent = '해지'; h.style = ''; } } else if (bet) { h.className = 'print ' + tone(q); h.textContent = show.day ? pct(q, 0) : ''; } else { h.className = 'fill'; h.textContent = ''; h.style.setProperty('--w', p.s.h.toFixed(3)); }
    if (bet && !p.out) { v.className = 'odds'; const o = bet[G.phase === 'open' ? i : show.alive.indexOf(p)]; v.textContent = o ? `×${o.toFixed(o < 10 ? 2 : 1)}` : ''; } else { v.className = 'print ' + tone(q); v.textContent = pct(q); } });
  if (G.news && G.newsWas !== G.news) { G.newsWas = G.news; const e = G.news, n = $('#news'); n.innerHTML = `<b>${esc(e.p.name)}</b> <span class="${e.d > 0 ? 'up' : 'down'}">${e.d > 0 ? '샀어요' : e.to === 0 ? '팔았어요' : '줄였어요'}</span> ${esc(e.why)}`; n.onclick = () => { G.sel = e.p; paint(true); }; }
  if (all || G.bookOf !== G.sel || G.bookLen !== G.sel.log.length) book();
}
function book() {
  const p = G.sel, fresh = G.bookOf === p && p.log.length > G.bookLen; G.bookOf = p; G.bookLen = p.log.length; const rows = p.log.slice(-7).reverse();
  $('#book').innerHTML = `<section class="book t-${p.type}"><div class="in"><header><h2>${esc(p.name)}의 통장</h2><span class="print">${won(1e7 * p.eq.at(-1))}원</span></header><p class="soft">${esc(p.line || '')}</p>${p.log.length ? `<table class="ledger"><thead><tr><th>며칠째</th><th>한 일</th><th>이유</th><th>잔액</th></tr></thead><tbody>${rows.map((e, i) => `<tr class="${fresh && !i ? 'new' : ''}"><td class="n">${e.day}</td><td class="n ${e.d > 0 ? 'up' : 'down'}">${e.to === 0 ? '다 팔았음' : e.d > 0 ? (e.to > .97 ? '다 샀음' : `${Math.round(e.to * 100)}%까지 샀음`) : `${Math.round(e.to * 100)}%로 줄임`}</td><td>${esc(e.why)}</td><td class="n">${won(1e7 * p.eq[e.day])}</td></tr>`).join('')}</tbody></table>` : `<p style="margin-top:10px">${show0() ? '첫 줄이 찍히기를 기다리고 있어요. 모두 1,000만 원으로 시작해요.' : '아직 아무것도 안 샀어요.'}</p>`}</div></section>`;
}
const show0 = () => G.show.day === 0, options = (list, odds, key) => list.map((p, i) => key === 'drop' && p.kind === 'me' ? '' : `<option value="${G.show.players.indexOf(p)}">${esc(p.name)} ×${odds[i].toFixed(2)}</option>`).join(''), stakes = [10, 50, 100, 300];
function betBox(id, label, list, odds, key) {
  const cur = G[key], can = save.coins >= 10;
  return cur ? `<p>${esc(cur.p.name)}에게 ${cur.stake}코인을 걸었어요. 맞히면 ${won(cur.stake * cur.odds)}코인이에요.</p>` : can ? `<div class="row"><label class="sr" for="${id}">${label}</label><select id="${id}"><option value="">${label}</option>${options(list, odds, key)}</select>${stakes.filter(s => s <= save.coins).map(s => `<button class="btn" data-stake="${s}" disabled>${s}</button>`).join('')}</div>` : `<p class="soft">코인이 모자라요. 구경은 계속할 수 있고, 시즌이 끝나면 100코인을 받아요.</p>`;
}
function wireBet(id, key, list, odds) { const s = $('#' + id); if (!s) return; s.onchange = () => { $$('[data-stake]').forEach(b => b.disabled = !s.value); }; $$('[data-stake]').forEach(b => b.onclick = () => { const p = G.show.players[s.value], k = +b.dataset.stake; if (!p || p.out || save.coins < k) return; save.coins -= k; G.spent += k; keep(); G[key] = { p, stake: k, odds: odds[list.indexOf(p)] }; G.sel = p; panel(); paint(true); }); }
function panel() {
  const { show, phase } = G, brk = $('#brk'), ctl = $('#ctl'), me = show.players.find(p => p.kind === 'me'); if (!brk) return;
  if (phase === 'open') {
    brk.innerHTML = `<section class="break"><h2>누가 끝까지 살아남을까요?</h2><p class="soft">앞의 60일을 보고 우승할 참가자에게 걸 수 있어요. 안 걸어도 돼요.${me ? ' 직접 참가하니 차트 아래에서 첫날 살지 먼저 골라 두세요.' : ''}</p>${betBox('winsel', '우승할 참가자', show.players, G.win, 'bet')}<div class="row"><button class="btn main" id="begin">시즌 시작</button><button class="btn" id="join" aria-pressed="${save.join}">나도 참가</button></div></section>`;
    wireBet('winsel', 'bet', show.players, G.win); $('#begin').onclick = () => { G.phase = 'play'; panel(); paint(true); loop(); see('.arena', 'start'); }; $('#join').onclick = () => { if (G.bet) { save.coins += G.bet.stake; G.spent -= G.bet.stake; keep(); } save.join = !save.join; keep(); start(G.lg, G.s); };
    ctl.innerHTML = `<button class="btn" id="back">다른 시장 고르기</button>${me ? trade(me) : ''}`; wireTrade(me); $('#back').onclick = () => { if (G.bet) { save.coins += G.bet.stake; keep(); } G = null; lobby(); };
  } else if (phase === 'break') {
    const r = show.day / ROUND, next = show.cuts[r] || 0, gone = G.gone; const live = show.alive;
    brk.innerHTML = `<section class="break"><h2>${gone.length ? `${gone.map(p => esc(p.name)).join(', ')} 탈락` : `${r}라운드 끝`}</h2><p>${G.dropMsg || ''} ${gone.length ? `${live.length}명이 남았어요.` : ''}</p>${next ? `<p class="soft">${r + 1}라운드에서는 ${next}명이 떨어져요. 누구일까요?</p>${betBox('dropsel', '다음 탈락자', live, G.odds, 'drop')}` : '<p>마지막 라운드예요. 끝나는 날 돈이 가장 많은 참가자가 우승해요.</p>'}<div class="row"><button class="btn main" id="next">${r + 1}라운드 시작</button></div></section>`;
    if (next) wireBet('dropsel', 'drop', live, G.odds); $('#next').onclick = () => { if (G.sel.out) G.sel = show.ranking()[0]; G.phase = 'play'; panel(); paint(true); loop(); see('.arena', 'start'); }; controls();
  } else if (phase === 'play') { brk.innerHTML = ''; controls(); }
  else {
    const top = show.players.find(p => p.place === 1), hold = show.players.find(p => p.kind === 'hold'), px = show.price(SEASON) / 100 - 1;
    brk.innerHTML = `<section class="break"><h2>${josa(esc(top.name), '이', '가')} 우승했어요</h2><p>차트의 정체는 ${josa(esc(G.s.A.name), '이었어요', '였어요')}. 그동안 가격은 ${pct(px)}, ${esc(top.name)}의 돈은 ${pct(top.eq.at(-1) - 1)}예요. ${hold.place === 1 ? '이번에도 가만히 들고 있는 게 가장 나았어요.' : `그냥 들고 있던 존버는 ${hold.place}등이에요.`}${me ? ` 나는 ${me.place}등이에요.` : ''}</p><p>${G.endMsg}</p><div class="row"><button class="btn main" id="again">${G.lg.name} 새 시즌</button><button class="btn" id="back">다른 시장</button></div>${G.lg.id === 'kr' ? `<p class="soft">자료: ${esc(KR_SOURCE.name)}, 원천: ${esc(KR_SOURCE.origin)}</p>` : ''}</section>`;
    $('#again').onclick = e => { e.target.disabled = true; open(G.lg); }; $('#back').onclick = () => { G = null; lobby(); }; ctl.innerHTML = '<p class="soft">참가자를 누르면 언제 사고팔았는지 차트에 나와요. 노란 칸은 들고 있던 날이에요.</p>';
  }
}
const trade = me => `<div class="row" role="group" aria-label="내 매매">${[[1, '다 사기', 'buy'], [.5, '절반만', ''], [0, '다 팔기', 'sell']].map(([v, n, k]) => `<button class="btn ${k}" data-o="${v}" aria-pressed="${me.order == null ? Math.abs(v - me.s.h) < .15 : me.order === v}">${G.show.day || v ? n : '현금으로'}</button>`).join('')}</div>`;
const letGo = e => { if (e.detail) e.currentTarget.blur(); }; // 마우스로 누른 뒤에도 스페이스 키가 멈춤으로 듣게
const wireTrade = me => $$('[data-o]').forEach(b => b.onclick = e => { me.order = +b.dataset.o; $$('[data-o]').forEach(x => x.setAttribute('aria-pressed', x === b)); say('다음 날 체결돼요'); letGo(e); });
function controls() {
  const { show } = G, me = show.players.find(p => p.kind === 'me' && !p.out), ctl = $('#ctl'); 
  ctl.innerHTML = `<div class="row">${G.phase === 'play' ? `<button class="btn" id="pause">${G.paused ? '계속' : '멈춤'}</button>` : ''}<div class="seg" role="group" aria-label="빠르기">${[[1, '보통'], [3, '빠르게'], [12, '아주 빠르게']].map(([v, n]) => `<button data-v="${v}" aria-pressed="${G.speed === v}">${n}</button>`).join('')}</div></div>${me ? trade(me) : ''}`;
  if ($('#pause')) $('#pause').onclick = () => { G.paused = !G.paused; $('#pause').textContent = G.paused ? '계속' : '멈춤'; };
  $$('[data-v]').forEach(b => b.onclick = e => { G.speed = +b.dataset.v; $$('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); letGo(e); });
  wireTrade(me);
}
function loop() {
  let last = performance.now(), acc = 0; cancelAnimationFrame(raf); stopLoop = () => cancelAnimationFrame(raf);
  const f = now => { if (!G || G.phase !== 'play' || page !== 'season') return; acc += Math.min(.25, (now - last) / 1000) * (G.paused ? 0 : (G.show.players.some(p => p.kind === 'me' && !p.out) ? 1.6 : 4) * G.speed); last = now; let ran = false;
    while (acc >= 1 && G.phase === 'play') { acc--; ran = true; const ev = G.show.tick().filter(e => e.p.kind === 'ai' && (Math.abs(e.d) > .15 || e.to === 0)); if (ev.length) G.news = ev[Math.floor(Math.random() * ev.length)]; if (G.show.roundEnds) endRound(); }
    if (ran) { const me = G.show.players.find(p => p.kind === 'me' && !p.out); if (me && me.order == null) $$('[data-o]').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.o - me.s.h) < .15)); paint(); }
    raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
}
/** 좁은 화면에서는 지금 볼 것을 화면 안으로 가져온다 */
const see = (q, block) => { if (innerWidth < 1000) $(q)?.scrollIntoView?.({ block, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
function endRound() {
  const { show } = G; G.gone = show.cut(); G.dropMsg = '';
  if (G.drop) { const hit = G.gone.includes(G.drop.p); if (hit) { const w = Math.round(G.drop.stake * G.drop.odds); save.coins += w; G.won += w; } G.dropMsg = hit ? `맞혔어요. ${won(G.drop.stake * G.drop.odds)}코인을 받았어요.` : `${josa(G.drop.p.name, '은', '는')} 살아남아서 ${G.drop.stake}코인을 잃었어요.`; G.drop = null; keep(); }
  if (show.over) return finish();
  G.odds = dropChances(show).map(p => p ? toOdds(p) : 0); G.phase = 'break'; panel(); paint(true); see('#brk', 'nearest'); say(`${G.gone.map(p => p.name).join(', ')} 탈락`);
}
function finish() {
  const { show, s } = G, top = show.players.find(p => p.place === 1); G.phase = 'end'; G.sel = top; let msg = '';
  if (G.bet) { const hit = G.bet.p === top; if (hit) { const w = Math.round(G.bet.stake * G.bet.odds); save.coins += w; G.won += w; } msg = hit ? `우승자를 맞혀서 ${won(G.bet.stake * G.bet.odds)}코인을 받았어요. ` : `우승에 건 ${G.bet.stake}코인은 잃었어요. `; }
  save.coins += 100; const net = G.won - G.spent; G.endMsg = `${msg}끝까지 본 값으로 100코인을 받았어요.${G.spent ? ` 이번 시즌 내기는 모두 합쳐 ${net >= 0 ? '+' : '−'}${won(Math.abs(net))}코인이에요.` : ''}`; save.seasons++; save.wins[top.id] = (save.wins[top.id] || 0) + 1; keep();
  const mk = G.lg.id; G.marks = EVENTS.filter(e => e[2].split(' ').includes(mk)).map(([d, name]) => ({ i: s.A.d.findIndex(x => x >= dayNo(d)) - s.at, name })).filter(e => e.i > 0 && e.i <= SEASON); panel(); paint(true); say(`${top.name} 우승`); see('#brk', 'nearest');
}
addEventListener('keydown', e => { if (page !== 'season' || !G || e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button, select, input, a')) return; const b = $('#next') || $('#pause') || $('#begin'); if (b) { e.preventDefault(); b.click(); } });
addEventListener('resize', () => { if (page === 'season') paint(); else if (page === 'report') figures(); });

// ── 성적표 ──
let tab = 'us14', sortBy = 'ret', krReport = null;
const HEAD = [['name', '참가자'], ['ret', '한 시즌 평균'], ['dd', '평균 최대 낙폭'], ['sharpe', '위험 대비 수익'], ['beat', '존버를 이긴 시즌'], ['up', '돈을 번 시즌'], ['exp', '사 둔 날'], ['trades', '매매 횟수'], ['luck', '원숭이보다 나을 때']];
function group(id) { return id === 'kr' ? krReport : REPORT.groups[id]; }
function verdict() { const t = PERIODS.tests.map(x => x.id).filter(group), n = t.reduce((a, k) => a + group(k).n, 0), better = CAST.list.map(c => ({ c, ret: t.filter(k => { const g = group(k); return g.rows.find(r => r.id === c.id).ret > g.rows.find(r => r.id === 'hold').ret; }).length, dd: t.filter(k => { const g = group(k); return g.rows.find(r => r.id === c.id).dd < g.rows.find(r => r.id === 'hold').dd; }).length })); return { t, n, all: better.filter(b => b.ret === t.length), safe: better.filter(b => b.dd === t.length), better }; }
function report() {
  const v = verdict(), g = group(tab), hold = g?.rows.find(r => r.id === 'hold'), names = v.all.map(b => b.c.name), T = REPORT.stay;
  view.innerHTML = `<div class="report"><div><h1>${names.length ? `못 본 ${v.t.length}구간 모두에서 존버보다 더 번 AI는 ${names.length > 2 ? `열두 명 가운데 ${names.length}명` : esc(names.join(', '))}뿐이에요` : `못 본 ${v.t.length}구간 모두에서 존버보다 더 번 AI는 한 명도 없어요`}</h1><p class="lede">배울 때도 선수를 뽑을 때도 쓰지 않은 ${v.n}시즌으로 잰 성적이에요. ${names.length ? `동전만 던져도 열두 명 가운데 ${(12 / 2 ** v.t.length).toFixed(1)}명쯤은 모든 구간에서 이겨요. ` : ''}대신 ${v.safe.length === 12 ? '열두 명 모두' : `${v.safe.length}명은`} 어느 구간에서나 존버보다 덜 깨졌어요. ${krReport ? '' : '한국 성적은 아래 한국 탭에서 채점하면 더해져요.'}</p></div>
  <section class="sheet"><h2>누가 가장 잘했나</h2><div class="tabs">${PERIODS.tests.map(t => `<button class="btn" data-tab="${t.id}" aria-pressed="${t.id === tab}">${t.name}</button>`).join('')}</div>${g ? `<div class="scroll"><table class="grades"><thead><tr>${HEAD.map(([k, n]) => `<th ${k === sortBy ? 'aria-sort="descending"' : ''}>${k === 'name' ? n : `<button data-s="${k}">${n}</button>`}</th>`).join('')}</tr></thead><tbody>${g.rows.map(r => ({ ...r, luck: g.monkey?.own[r.id] })).sort((a, b) => sortBy === 'dd' || sortBy === 'trades' ? a[sortBy] - b[sortBy] : (b[sortBy] ?? -1) - (a[sortBy] ?? -1)).map(r => { const c = r.id === 'hold' ? EXTRA.hold : CAST.list.find(x => x.id === r.id); return `<tr class="${r.id === 'hold' ? 'base' : ''}"><td class="t-${c.type}"><i class="dot"></i>${esc(c.name)}</td><td class="${tone(r.ret)}">${pct(r.ret)}</td><td>−${(r.dd * 100).toFixed(1)}%</td><td>${r.sharpe.toFixed(2).replace('-', '−')}</td><td>${r.id === 'hold' ? '' : Math.round(r.beat * 100) + '%'}</td><td>${Math.round(r.up * 100)}%</td><td>${Math.round(r.exp * 100)}%</td><td>${r.trades.toFixed(1)}</td><td>${r.luck == null ? '' : Math.round(r.luck * 100) + '%'}</td></tr>`; }).join('')}</tbody></table></div><p class="note">${g.n}시즌, 한 시즌은 ${SEASON}거래일이에요. 수수료와 세금을 뗀 값이고, 놀리는 돈의 이자는 넣지 않았어요. 마지막 칸은 사 둔 날의 비율과 매매 빠르기가 비슷한 원숭이 300마리 가운데 몇 %를 이겼는지예요. 50%면 동전 던지기와 같고, 95%를 넘어야 운이 아닐 만해요. 같은 날의 종목들은 함께 움직여서 실제 표본은 시즌 수보다 적어요.</p>` : `<p>한국 주식은 저장소에 없어서 여기서 바로 채점해요. ${esc(KR_SOURCE.name)}에서 20종목을 받아 오고 1분 안에 끝나요.</p><div class="row" style="margin-top:12px"><button class="btn main" id="krgo">한국 시즌 채점하기</button><span id="krmsg" class="soft"></span></div>`}</section>
  <div class="two"><section class="sheet"><h2>실력일까, 운일까</h2><p>막대는 아무렇게나 사고판 원숭이 1,000마리의 한 시즌 평균 수익이에요. 점은 AI, 빨간 네모는 존버예요.</p><div class="plot"><canvas class="fig" id="f1" role="img" aria-label="원숭이 1000마리와 AI의 수익 분포"></canvas><div class="tip" id="t1" hidden></div></div></section>
  <section class="sheet"><h2>오래 배울수록 잘할까</h2><p>${esc(REPORT.words?.growth || '')}</p><canvas class="fig" id="f2" role="img" aria-label="훈련할수록 달라지는 점수"></canvas></section></div>
  <section class="sheet"><h2>1등은 다음에도 1등일까</h2><p>${esc(REPORT.words?.stay || '')}</p><div class="scroll"><table class="grades" style="min-width:560px"><thead><tr><th>참가자</th>${v.t.map(k => `<th>${group(k).name}</th>`).join('')}</tr></thead><tbody>${[...CAST.list, EXTRA.hold].map(c => ({ c, r: v.t.map(k => [...group(k).rows].sort((a, b) => b.ret - a.ret).findIndex(x => x.id === c.id) + 1) })).sort((a, b) => a.r.reduce((x, y) => x + y) - b.r.reduce((x, y) => x + y)).map(({ c, r }) => `<tr class="${c.id === 'hold' ? 'base' : ''}"><td class="t-${c.type}"><i class="dot"></i>${esc(c.name)}</td>${r.map(x => `<td>${x}등</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="note">한 시즌 평균 수익으로 매긴 13명 안의 순위예요.</p></section></div>`;
  $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; const y = scrollY; report(); scrollTo(0, y); }); $$('[data-s]').forEach(b => b.onclick = () => { sortBy = b.dataset.s; const y = scrollY; report(); scrollTo(0, y); }); if ($('#krgo')) $('#krgo').onclick = gradeKr; figures();
}
function figures() {
  if (!$('#f1')) return; const g = group(tab) || REPORT.groups.us14, cv = $('#f1');
  if (g.monkey) { const marks = drawMonkeys(cv, g.monkey.dist, g.rows.map(r => ({ id: r.id, v: r.ret, hold: r.id === 'hold', name: r.id === 'hold' ? '존버' : CAST.list.find(c => c.id === r.id).name }))); cv.onpointermove = cv.onpointerdown = e => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, m = marks.reduce((p, q) => (q.x - x) ** 2 + (q.y - y) ** 2 < (p.x - x) ** 2 + (p.y - y) ** 2 ? q : p), t = $('#t1'); t.hidden = (m.x - x) ** 2 + (m.y - y) ** 2 > 900; t.textContent = `${m.name} ${pct(m.v)}`; t.style.left = Math.min(b.width - 120, m.x + 10) + 'px'; t.style.top = m.y + 10 + 'px'; }; cv.onpointerleave = () => { $('#t1').hidden = true; }; }
  const L = REPORT.growth; drawLines($('#f2'), [{ name: '배운 구간', strong: true, pts: L.map(r => [r.tried, r.train]) }, { name: '못 본 미국', color: 'desk', pts: L.map(r => [r.tried, (r.us14 * REPORT.groups.us14.n + r.us18 * REPORT.groups.us18.n) / (REPORT.groups.us14.n + REPORT.groups.us18.n)]) }, { name: '못 본 코인', color: 'me', pts: L.map(r => [r.tried, r.coin23]) }], { xl: '지금까지 만들어 본 AI 수', zero: true });
}
async function krAll(m) { let bad = 0; const out = []; krIndex ||= parseKrIndex(await krFetch('market_index_history.json')); for (let i = 0; i < KR_STOCKS.length; i += 4) { m.textContent = `${i}/${KR_STOCKS.length}종목 받는 중`; await Promise.all(KR_STOCKS.slice(i, i + 4).map(async ([id, name]) => { try { out.push(await krStock(id, name)); } catch (e) { console.warn(id, e); bad++; } })); if (!out.length) throw new Error('빈 자료'); } out.sort((a, b) => a.id < b.id ? -1 : 1); return { list: out, bad }; }
const cutUp = (list, t, fee) => list.flatMap(A => windows(A, t.from, t.to, SEASON, dayNo).map(at => { let q = 0; for (let i = 1; i <= SEASON; i++) q += Math.log(A.c[at + i] / A.c[at + i - 1]) ** 2; return { A, at, days: SEASON, fee, sig: Math.sqrt(q) }; }));
async function gradeKr() {
  const b = $('#krgo'), m = $('#krmsg'); b.disabled = true; const t = PERIODS.tests.find(x => x.id === 'kr');
  try { const { list, bad } = await krAll(m), eps = cutUp(list, t, MARKETS.kr);
    m.textContent = '채점하는 중'; await new Promise(r => setTimeout(r, 40)); const g = { name: t.name, ...grade(CAST.list, eps) }; await new Promise(r => setTimeout(r, 0)); g.monkey = monkeysFor(CAST.list, eps, g, 300); krReport = g; window.__kr = g; if (page === 'report') { report(); if (bad) say(`${bad}종목은 못 받았어요`); }
  } catch (e) { console.warn(e); m.textContent = '자료를 못 불러왔어요. 잠시 뒤 다시 눌러 주세요.'; b.disabled = false; }
}

// ── 내 AI ──
const SIDES = [['2|1', '낮아지면 산다'], ['1|1', '높아지면 산다'], ['1|-1', '높아지면 판다'], ['2|-1', '낮아지면 판다'], ['0|1', '높을수록 산다'], ['0|-1', '낮을수록 산다']];
const START = { name: '내 AI', line: '내가 지표를 골라 만든 AI예요.', tag: '내가 만든 규칙', play: false, ai: { bias: 0, genes: [{ c: columnOf('rsi1'), w: 1, kind: 2, b: .2 }, { c: columnOf('sma2'), w: .6, kind: 0, b: 0 }], enter: .15, exit: -.1, stop: 0, cool: 5, volT: 0, band: .25 } };
function mine() {
  const M = save.mine ||= structuredClone(START), a = M.ai, opts = c => INDICATORS.map((ind, k) => `<optgroup label="${ind.name}">${COLUMNS.map((x, i) => x.k === k ? `<option value="${i}" ${i === c ? 'selected' : ''}>${x.label}</option>` : '').join('')}</optgroup>`).join('');
  view.innerHTML = `<div class="report"><div><h1>지표를 골라 내 AI를 내보내세요</h1><p class="lede">규칙을 바꿀 때마다 AI들도 못 본 구간에서 바로 시험해요. 마음에 들면 시즌에 출전시키세요.</p></div><div class="maker"><section class="sheet"><label class="f">이름<input type="text" id="mn" maxlength="10" value="${esc(M.name)}"></label>
  ${a.genes.map((g, i) => `<div class="gene"><div class="row"><select data-g="${i}" data-k="c" aria-label="지표 ${i + 1}">${opts(g.c)}</select><select data-g="${i}" data-k="s" aria-label="쓰는 법 ${i + 1}">${SIDES.map(([v, n]) => `<option value="${v}" ${v === `${g.kind}|${Math.sign(g.w)}` ? 'selected' : ''}>${n}</option>`).join('')}</select>${a.genes.length > 1 ? `<button class="btn" data-del="${i}">빼기</button>` : ''}</div><label class="f">이 지표를 믿는 정도<input type="range" min=".1" max="2" step=".1" value="${Math.abs(g.w)}" data-g="${i}" data-k="w"></label>${g.kind ? `<label class="f">얼마나 뚜렷해야 움직일지<input type="range" min="-.5" max=".9" step=".05" value="${g.b}" data-g="${i}" data-k="b"></label>` : ''}</div>`).join('')}
  <div class="row" style="margin:14px 0">${a.genes.length < 4 ? '<button class="btn" id="add">지표 더하기</button>' : ''}<button class="btn" id="reset">처음으로</button></div>
  <label class="f">평소 태도: 왼쪽은 현금, 오른쪽은 주식을 좋아해요<input type="range" min="-1" max="1" step=".05" value="${a.bias}" id="bias"></label><label class="f"><span>손절: <span id="sl"></span></span><input type="range" min="0" max="4" step=".5" value="${a.stop}" id="stop"></label><label class="f"><span>출렁임이 클 때 덜 사기: <span id="vl"></span></span><input type="range" min="0" max=".6" step=".05" value="${a.volT}" id="vol"></label></section>
  <section class="sheet"><h2>못 본 구간 시험 결과</h2><div id="exam"><p>시험을 보는 중이에요</p></div><div class="row" style="margin-top:14px"><button class="btn main" id="enter">${M.play ? '출전 취소하기' : '시즌에 출전시키기'}</button></div>
  <h2 style="margin-top:26px">훈련소</h2><p>지금 규칙에서 출발해 조금씩 바꿔 가며 20초 동안 스스로 배우게 해요. 계산은 이 브라우저 안에서 해요.</p><div class="row" style="margin-top:10px"><select id="where" aria-label="배울 시장"><option value="us">미국 2004~2010년</option><option value="coin">코인 2018~2020년</option><option value="kr" ${M.kr ? 'selected' : ''}>한국 2020~2022년</option></select><select id="fear" aria-label="성격"><option value=".1">대담하게</option><option value=".4" selected>보통으로</option><option value=".9">조심스럽게</option></select><button class="btn" id="camp">20초 훈련하기</button></div><p id="campmsg" class="note" role="status">${esc(M.note || '')}</p></section></div></div>`;
  const label = () => { $('#sl').textContent = a.stop ? `산 뒤 꼭대기에서 평소 출렁임의 ${a.stop}배 밀리면 팔아요` : '안 해요'; $('#vl').textContent = a.volT ? `한 해 출렁임을 ${Math.round(a.volT * 100)}%쯤에 맞춰요` : '안 해요'; }; label();
  let t; const changed = re => { M.note = ''; if ($('#campmsg') && !campW) $('#campmsg').textContent = ''; keep(); label(); clearTimeout(t); t = setTimeout(exam, 120); if (re) { const y = scrollY; mine(); scrollTo(0, y); } };
  $('#mn').oninput = e => { M.name = e.target.value.trim() || '내 AI'; keep(); };
  $$('[data-g]').forEach(el => el.oninput = () => { const g = a.genes[el.dataset.g], k = el.dataset.k; if (k === 'c') g.c = +el.value; else if (k === 's') { const [kind, w] = el.value.split('|').map(Number); g.kind = kind; g.w = Math.abs(g.w) * w; } else if (k === 'w') g.w = Math.sign(g.w) * el.value; else g.b = +el.value; changed(k === 's'); });
  $$('[data-del]').forEach(b => b.onclick = () => { a.genes.splice(b.dataset.del, 1); changed(true); }); if ($('#add')) $('#add').onclick = () => { a.genes.push({ c: columnOf('fib0'), w: .6, kind: 0, b: .1 }); changed(true); }; $('#reset').onclick = () => { save.mine = structuredClone(START); keep(); mine(); };
  $('#bias').oninput = e => { a.bias = +e.target.value; changed(); }; $('#stop').oninput = e => { a.stop = +e.target.value; changed(); }; $('#vol').oninput = e => { a.volT = +e.target.value; changed(); }; $('#camp').onclick = camp; $('#enter').onclick = () => { M.play = !M.play; keep(); G = null; if (M.play) go('season'); else mine(); }; exam();
}
let campW = null;
async function camp() {
  const b = $('#camp'), m = $('#campmsg'), M = save.mine, where = $('#where').value, fear = +$('#fear').value; b.disabled = true; const leave = stopLoop; stopLoop = () => { campW?.terminate(); campW = null; stopLoop = leave; };
  try {
    let eps; if (where === 'kr') { const { list } = await krAll(m); eps = cutUp(list, PERIODS.krCamp, MARKETS.kr); } else { const t = PERIODS.train.find(x => x.set === where); eps = cutUp(await getSet(where), t, MARKETS[where]); }
    if (!$('#campmsg')) return; const slim = new Map(), send = eps.map(e => { if (!slim.has(e.A)) slim.set(e.A, { o: e.A.o, c: e.A.c, F: e.A.F, vol: e.A.vol }); return { ...e, A: slim.get(e.A) }; });
    campW = new Worker(new URL('./camp-worker.js', import.meta.url), { type: 'module' }); campW.onerror = () => { m.textContent = '이 브라우저에서는 훈련소를 열 수 없어요.'; b.disabled = false; };
    campW.onmessage = ({ data: d }) => { if (!d.done) { m.textContent = `${Math.round(d.t * 100)}%, ${won(d.tried)}개 시험, 점수 ${d.first.toFixed(2).replace('-', '−')} → ${d.best.toFixed(2).replace('-', '−')}`; return; } campW.terminate(); campW = null; M.ai = d.ai; M.kr = where === 'kr'; M.note = `${where === 'kr' ? '한국' : where === 'us' ? '미국' : '코인'}에서 ${won(d.tried)}개를 시험해 배운 구간 점수가 올랐어요(${d.first.toFixed(2).replace('-', '−')} → ${d.best.toFixed(2).replace('-', '−')}). 진짜 실력은 위의 못 본 구간에서 드러나요.${where === 'kr' ? ' 한국 시즌에는 배우지 않은 2023년부터만 나와요.' : ''}`; M.tag = `${where === 'kr' ? '한국' : where === 'us' ? '미국' : '코인'}에서 배운 AI`; keep(); if (page === 'mine') { const y = scrollY; mine(); scrollTo(0, y); } };
    campW.postMessage({ eps: send, start: M.ai, fear, seconds: 20 }); m.textContent = '훈련을 시작했어요';
  } catch (e) { console.warn(e); if ($('#campmsg')) { m.textContent = where === 'kr' ? '한국 자료를 못 불러왔어요. 잠시 뒤 다시 하거나 다른 시장에서 배우게 해 주세요.' : '훈련을 시작하지 못했어요. 다시 눌러 주세요.'; b.disabled = false; } }
}
async function exam() {
  const a = save.mine.ai, out = []; for (const t of PERIODS.tests.filter(x => x.set !== 'kr')) { const eps = []; for (const A of await getSet(t.set)) for (const at of windows(A, t.from, t.to, SEASON, dayNo)) eps.push({ A, at, days: SEASON, fee: MARKETS[marketOf(t.set)] }); const g = grade([{ id: 'mine', ai: a }], eps), ai = REPORT.groups[t.id].rows.filter(r => r.id !== 'hold').map(r => r.ret); out.push([t.name, g.rows[0], g.rows[1], ai.filter(x => x > g.rows[0].ret).length + 1]); }
  if (kr.size >= 10) { const list = [...kr.values()], t = save.mine.kr ? PERIODS.krLate : PERIODS.tests.find(x => x.id === 'kr'), eps = cutUp(list, t, MARKETS.kr), g = grade([{ id: 'mine', ai: a }, ...CAST.list], eps); out.push([`한국 ${t.from.slice(0, 4)}~2026`, g.rows[0], g.rows.at(-1), g.rows.slice(1, -1).filter(r => r.ret > g.rows[0].ret).length + 1]); }
  if (!$('#exam')) return;
  $('#exam').innerHTML = `<div class="scroll"><table class="ledger"><thead><tr><th>구간</th><th>한 시즌 평균</th><th>존버</th><th>최대 낙폭</th><th>AI들 사이 순위</th></tr></thead><tbody>${out.map(([n, m, h, r]) => `<tr><td>${n}</td><td class="n ${tone(m.ret)}">${pct(m.ret)}</td><td class="n ${tone(h.ret)}">${pct(h.ret)}</td><td class="n">−${(m.dd * 100).toFixed(1)}%</td><td class="n">13명 중 ${r}등</td></tr>`).join('')}</tbody></table></div><p class="note">${out[0][1].exp < .02 ? '거의 사지 않는 규칙이에요. 태도를 오른쪽으로 옮기거나 지표를 바꿔 보세요.' : '여기서 좋은 값이 나올 때까지 고치면 이 구간을 외운 셈이 돼요. 한 번에 잘된 규칙일수록 믿을 만해요.'}</p>`;
}

// ── 자료와 규칙 ──
function about() {
  view.innerHTML = `<div class="prose"><h1>무엇으로 어떻게 겨루나</h1><h2>경기 규칙</h2><ul><li>모두 같은 차트에서 1,000만 원으로 시작해요. 살 수 있는 만큼만 사고, 빌리거나 하락에 거는 매매는 없어요.</li><li>그날 종가까지 보고 정하면 다음 날 시가에 체결돼요. 시가 자료가 없는 코인과 2018년부터의 미국은 다음 날 종가예요.</li><li>컴퓨터에서는 스페이스 키로 다음 라운드를 시작하거나 멈출 수 있어요.</li><li>살 때와 팔 때 떼는 돈은 미국 0.1%씩, 코인 0.15%씩, 한국 0.1%와 0.3%(세금 포함)예요.</li><li>${ROUND}일마다 돈이 가장 적은 참가자가 떨어지고, 마지막 라운드에 남은 3명이 우승을 다퉈요.</li><li>걸기 배당에서는 창구 몫 8%를 떼요. 그래서 오래 걸수록 조금씩 잃어요.</li></ul>
  <h2>AI는 이렇게 배웠어요</h2><ul><li>규칙형 AI는 지표 24가지(변형까지 57개)에서 1~4개를 스스로 골라요. 무작위로 태어난 AI를 조금씩 바꿔 가며 ${won(CAST.tried)}개를 만들어 봤고, 성격, 주력 지표, 매매 빠르기가 서로 다른 AI가 함께 자라게 했어요.</li><li>신경망 AI는 지표를 고르지 않고 전부 봐요.</li><li>배운 구간은 미국 2004~2010년과 코인 2018년 6월~2020년이에요. 선수는 미국 2011~2013년과 코인 2021년 성적으로 뽑았어요. 시즌에 나오는 차트는 모두 그 뒤의 것이에요.</li><li>한국 시장은 배운 적이 없어요. 코스피200 선물 자료도 구하지 못해서, 한국 시즌에서는 선물지수를 쓰는 AI가 그 감각을 잃어요. 미국 선물 자료도 2020년 말에서 끝나요.</li></ul>
  <h2>자료의 출처와 빈 곳</h2><ul><li>미국 2004~2017년: Huge Stock Market Dataset(CC0). 2004~2005년 다우지수 30종목에서 파산한 GM과 합병으로 끊긴 듀폰을 뺀 28개예요.</li><li>미국 2018~2022년: skfolio 예제 자료(BSD-3)의 대형주 20개. 종가만 있어요.</li><li>코인: Coin Metrics 커뮤니티 자료(CC BY-NC 4.0). 2018년 1월 1일 시가총액 상위 10개라서 그 뒤에 무너진 코인도 들어 있어요. 2026년 5월에서 끝나요.</li><li>지수 선물, 공포지수, 환율, 유가: liam-murphy14/trading(MIT), datasets/finance-vix, exchange-rates, oil-prices(PDDL). 원천은 야후 파이낸스, Cboe, 미국 연방준비제도, 미국 에너지정보청이에요.</li><li>한국: <a href="https://aikstockdata.com" rel="noreferrer">한국주식데이터</a>(원천 금융위원회 공공데이터포털)를 시즌마다 바로 불러와요. 비영리 이용을 허락한 자료이고, 거래소가 재배포를 금지해서 저장소에는 넣지 않았어요. 배당은 빠져 있고, 액면분할 비율이 없어 분할한 날의 하루 움직임은 지웠어요.</li><li>미국과 한국 종목은 지금까지 살아남은 회사들이에요. 사라진 회사가 빠져서 존버를 포함한 모두의 성적이 실제보다 좋게 나와요.</li></ul>
  <h2>저장</h2><p>코인, 내 AI, 시즌 기록은 이 브라우저에만 저장하고 어디로도 보내지 않아요. 한국 시즌을 할 때만 위 사이트에 시세를 요청해요.</p><p><button class="btn" id="wipe">내 기록 지우기</button></p><p>코드와 더 자세한 측정은 <a href="https://github.com/MoriochoRadio/ai-investor-survival">깃허브</a>에 있어요.</p></div>`;
  $('#wipe').onclick = e => { try { localStorage.removeItem(KEY); } catch { /* 없음 */ } Object.assign(save, { coins: 1000, seasons: 0, wins: {}, mine: null, join: false }); keep(); G = null; e.target.textContent = '지웠어요'; };
}

(async () => { try { [CAST, REPORT, macro] = await Promise.all([read('data/cast.json', 'json'), read('data/report.json', 'json'), loadMacro(read)]); keep(); go('season'); document.fonts?.ready.then(() => page === 'season' && paint()); getSet('us2').catch(() => {}); } catch (e) { console.error(e); view.innerHTML = '<p class="loading">게임 파일을 못 불러왔어요. 새로고침해 주세요.</p>'; } })();
