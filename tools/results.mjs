// data/report.json → docs/results.md
import { writeFile } from 'node:fs/promises';
import { read } from './node-data.mjs';
const r = await read('data/report.json', 'json'), cast = (await read('data/cast.json', 'json')).list;
const name = Object.fromEntries(cast.map(c => [c.id, c.name])); name.hold = '존버';
const p = (x, s = 1) => (s && x > 0 ? '+' : '') + (100 * x).toFixed(1) + '%', P = x => (100 * x).toFixed(0) + '%';
const T = ['us14', 'us18', 'coin22', 'coin23'].map(k => ({ k, ...r.groups[k] }));
const table = G => { const rows = [...G.rows].sort((a, b) => b.ret - a.ret), t = !!G.monkey;
  return `### ${G.name} (${G.n}시즌)\n\n| 참가자 | 평균 수익 | 평균 최대 낙폭 | 존버를 이긴 시즌 | 주식을 든 비율 | 매매 수 |${t ? ' 원숭이 300마리를 이긴 비율 | 서바이벌 우승 |' : ''}\n| --- | --- | --- | --- | --- | --- |${t ? ' --- | --- |' : ''}\n` + rows.map(x => `| ${x.id === 'hold' ? '**존버**' : name[x.id]} | ${p(x.ret)} | ${P(x.dd)} | ${x.id === 'hold' ? '' : P(x.beat)} | ${P(x.exp)} | ${x.trades.toFixed(1)} |${t ? ` ${x.id === 'hold' ? '' : P(G.monkey.own[x.id])} | ${P(G.win[x.id])} |` : ''}`).join('\n') + '\n'; };
const hi = T.flatMap(G => cast.filter(c => G.monkey.own[c.id] >= .95).map(c => `${c.name}(${G.name})`)), tests = cast.length * T.length;
await writeFile('docs/results.md', `# 성적

${r.made}에 \`tools/evaluate.mjs\`로 잰 값이고, 이 문서는 \`tools/results.mjs\`가 만들어요. 게임의 성적표 화면도 같은 숫자를 써요.

## 재는 방법

- 한 시즌은 한 종목의 240거래일이에요. 종가까지 보고 정한 것을 다음 거래일에 사고팔아요.
- 수수료는 살 때와 팔 때 미국 0.1%, 코인 0.15%씩 떼요. 한국은 살 때 0.1%, 팔 때 세금까지 0.3%예요.
- 시험 구간은 배울 때도 선수를 뽑을 때도 쓰지 않았어요.
- **존버**는 첫날 전부 사서 끝까지 들고 있어요.
- **원숭이**는 그 AI와 비슷한 비율로 사고 비슷한 날수만큼 들고 있지만, 사는 날은 동전으로 정해요. 같은 날의 여러 종목이 함께 움직이므로 동전도 날마다 한 번만 던져 모든 종목에 똑같이 써요. 따로 던지면 운이 실제보다 작아 보여요.

## 읽는 법

- 원숭이를 이긴 비율이 95%를 넘은 것은 ${tests}번의 비교 가운데 ${hi.length}번이에요${hi.length ? `: ${hi.join(', ')}` : ''}. 솜씨가 전혀 없어도 ${tests}번 재면 ${(tests * .05).toFixed(1)}번쯤은 95%를 넘어요.
- **한 번 잘한 AI가 다음에도 잘하나?** ${r.words.stay}
- **오래 배우면 더 잘하나?** ${r.words.growth}
- 코인 2022는 10시즌뿐이고 모두 같은 하락장이라, 순위는 누가 덜 샀는지를 보여 줄 뿐이에요.

## 못 본 구간

${T.map(table).join('\n')}
## 배우고 뽑은 구간

여기 숫자가 좋은 것은 답을 보고 배웠기 때문이에요. 위의 표와 견주는 용도로만 두었어요.

${[r.groups.train, r.groups.pick].map(table).join('\n')}
## 한국 주식

한국 시세는 저장소에 둘 수 없어서 미리 재어 두지 않았어요. 게임의 성적표에서 **한국 시즌 채점하기**를 누르면 브라우저가 그 자리에서 재요. AI들은 한국 차트로 배운 적이 없어요.
`);
