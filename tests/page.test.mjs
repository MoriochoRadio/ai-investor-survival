import test from 'node:test';
import assert from 'node:assert/strict';
import { boot } from './browserish.mjs';

const probe = await boot(), skip = probe ? false : 'jsdom 이 없음';
probe?.close();
const pick = (g, sel, v) => { const s = g.$(sel); s.value = v; s.onchange?.(); };
async function play(g) {
  for (let k = 0; k < 40 && !g.$('#again'); k++) { if (g.$('#next')) g.$('#next').click(); g.run(6000); }
  assert.ok(g.$('#again'), '시즌이 끝나야 한다');
}
const clean = g => assert.ok(!/NaN|undefined|Infinity/.test(g.text()), '이상한 값이 보인다');

test('로비: 참가자 열넷과 시장 셋', { skip }, async () => {
  const g = await boot();
  assert.equal(g.$$('.cover').length, 14); assert.equal(g.$$('.window').length, 3);
  g.$$('.cover')[3].click(); assert.ok(g.$('#prof li')); clean(g); g.close();
});

for (const lg of ['us', 'coin']) test(`${lg} 시즌을 끝까지: 걸고, 떨어지고, 정체가 나온다`, { skip }, async () => {
  const g = await boot(); g.$(`[data-league=${lg}]`).click(); await g.wait(() => g.$('#begin'));
  assert.match(g.$('#who').textContent, /정체를 가린/); assert.ok(!/\d{4}-\d\d/.test(g.text()), '시작 전에 날짜가 보이면 안 된다');
  pick(g, '#winsel', '12'); g.$('[data-stake="50"]').click(); assert.equal(g.$('#coins').textContent, '950');
  g.$('#begin').click(); g.run(1000); assert.ok(g.$('#pause')); g.run(5000); assert.ok(g.$('#next')); assert.equal(g.$$('.rung.gone').length, 1);
  const o = [...g.$('#dropsel').options].at(-1).value; pick(g, '#dropsel', o); g.$('[data-stake="10"]').click(); assert.match(g.text(), /10코인을 걸었어요/);
  await play(g); assert.match(g.$('#who').textContent, /\d{4}-\d\d-\d\d ~ \d{4}/); assert.match(g.text(), /우승했어요/); clean(g); assert.equal(g.$$('.rung.gone').length, 11); g.close();
});

test('나도 참가해서 사고판다', { skip }, async () => {
  const g = await boot(); g.$('[data-league=us]').click(); await g.wait(() => g.$('#join')); g.$('#join').click(); assert.equal(g.$$('.rung').length, 15);
  g.$('[data-o="1"]').click(); g.$('#begin').click(); assert.equal(g.$('[data-o="1"]').getAttribute('aria-pressed'), 'true'); g.run(1500); g.$$('.rung').find(b => b.classList.contains('t-me')).click();
  assert.match(g.$('#book').textContent, /내 손으로/); for (let k = 0; k < 60 && !g.$('#dropsel'); k++) g.run(500); assert.ok(g.$('#dropsel') && ![...g.$('#dropsel').options].some(o => o.textContent.startsWith('나 ')), '내 탈락에는 걸 수 없다'); await play(g); assert.match(g.text(), /나는 \d+등/); g.close();
});

test('한국 자료가 막히면 알려 주고 나머지는 그대로 된다', { skip }, async () => {
  const g = await boot(); g.$('[data-league=kr]').click(); await g.wait(() => g.$('[role=alert]')); assert.match(g.text(), /못 불러왔어요/);
  g.$('[data-league=us]').click(); await g.wait(() => g.$('#begin')); g.close();
});

test('한국 시즌: 지수 하나와 종목 하나만 부르고, 출처가 나온다', { skip }, async () => {
  const rows = []; let p = 1000, i = 0;
  for (let t = Date.UTC(2020, 0, 2); t < Date.UTC(2026, 11, 29); t += 864e5) { const d = new Date(t); if (d.getUTCDay() % 6 === 0) continue; const o = p; p *= Math.exp(.02 * Math.sin(i * 7.3) + .0005); rows.push([d.toISOString().slice(0, 10).replaceAll('-', ''), p, 1e5 + i % 90 * 1e3, o, p, p]); i++; }
  const kr = u => u.includes('index_history') ? { series: { 코스피: { rows: rows.map(r => [r[0], r[1]]) } } } : { columns: ['date', 'close', 'volume', 'open', 'high', 'low'], rows, breaks: [] };
  const g = await boot({ kr }); g.$('[data-league=kr]').click(); await g.wait(() => g.$('#begin')); assert.equal(g.calls.filter(c => c.startsWith('https:')).length, 2);
  g.$('#begin').click(); await play(g); assert.match(g.text(), /aikstockdata/); g.close();
});

test('성적표, 내 AI, 안내 화면', { skip }, async () => {
  const g = await boot(); g.$('nav [data-go=report]').click(); assert.ok(g.$$('.grades tbody tr').length >= 24);
  g.$('[data-tab=coin23]').click(); g.$('[data-s=dd]').click(); clean(g); g.$('[data-tab=kr]').click(); assert.ok(g.$('#krgo')); clean(g);
  g.$('nav [data-go=mine]').click(); await g.wait(() => g.$('#exam table')); g.$('#add').click(); await g.wait(() => g.$('#exam table')); clean(g);
  g.$('#enter').click(); assert.equal(g.$$('.cover').length, 15); g.$('nav [data-go=about]').click(); assert.match(g.text(), /CC BY-NC/); g.close();
});
