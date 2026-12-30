// 기간 나누기. AI는 train 만 보고 배우고, 출전 선수는 pick 성적으로 뽑고, 나머지 구간은 배울 때도 뽑을 때도 쓰지 않는다.
export const PERIODS = {
  train: [{ set: 'us', from: '2004-01-02', to: '2010-12-31' }, { set: 'coin', from: '2018-06-01', to: '2020-12-31' }],
  pick:  [{ set: 'us', from: '2011-01-03', to: '2013-12-31' }, { set: 'coin', from: '2021-01-01', to: '2021-12-31' }],
  krCamp: { set: 'kr', from: '2020-06-01', to: '2022-12-31' }, krLate: { set: 'kr', from: '2023-01-02', to: '2026-12-31' },   // 훈련소에서 한국을 배운 내 AI 는 2023년부터만 시험한다
  tests: [
    { id: 'us14', name: '미국 2014~2017', set: 'us', from: '2014-01-02', to: '2017-11-10' },
    { id: 'us18', name: '미국 2018~2022', set: 'us2', from: '2017-11-13', to: '2022-12-28' },
    { id: 'coin22', name: '코인 2022 하락장', set: 'coin', from: '2022-01-01', to: '2022-12-31' },
    { id: 'coin23', name: '코인 2023~2026', set: 'coin', from: '2023-01-01', to: '2026-05-24' },
    { id: 'kr', name: '한국 2021~2026', set: 'kr', from: '2021-01-04', to: '2026-12-31' },
  ],
};
export const marketOf = set => set === 'us2' ? 'us' : set;
/** 한 종목의 [from,to] 안에 days 길이 구간을 겹치지 않게 놓는다. 남는 날은 앞뒤로 나눈다. */
export function windows(asset, from, to, days, dayNo, warm = 150) {
  let a = asset.d.findIndex(x => x >= dayNo(from)), b = asset.d.findLastIndex(x => x <= dayNo(to)); if (a < 0) return [];
  a = Math.max(a, warm); const out = [], cuts = [a, ...(asset.breaks || []).filter(i => i > a && i <= b), b + 1];
  for (let k = 0; k + 1 < cuts.length; k++) { const p = cuts[k], q = cuts[k + 1] - 1, n = Math.floor((q - p) / days); if (n < 1) continue; const off = Math.floor((q - p - n * days) / 2); for (let i = 0; i < n; i++) out.push(p + off + i * days); }
  return out;
}
