# 개발

빌드가 없는 정적 사이트예요. 저장소 폴더를 아무 정적 서버로 열면 돼요. 예: `python3 -m http.server`. 모듈과 자료 파일을 `fetch`로 읽어서 `index.html`을 파일로 바로 열면 안 돼요.

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `src/indicators.js` | 지표 24가지(변형까지 57열). 그날 종가까지만 써요 |
| `src/sim.js` | 매매 시뮬레이터. 훈련, 채점, 게임이 모두 이것 하나를 써요 |
| `src/genome.js` | 규칙형 AI의 유전자와 변이 |
| `src/show.js` | 시즌, 라운드 탈락, 매매 이유 설명 |
| `src/bet.js` | 탈락과 우승 배당 |
| `src/grade.js` | 성적표, 원숭이 비교, 우승 비율 |
| `src/data.js`, `src/periods.js` | 자료 읽기, 한국 자료 불러오기, 기간 나누기 |
| `src/app.js`, `src/chart.js` | 화면과 그림 |
| `src/camp-worker.js` | 브라우저 안 훈련소 |

## 처음부터 다시 만들기

```sh
python3 -I tools/prepare_data.py <원본 저장소들을 받은 폴더> .   # numpy 필요
node tools/train.mjs 260 1 a1.json                                # 규칙형, 4코어에서 약 4분
node tools/train-net.mjs 90 1 0.1 n1.json                         # 신경망 둘
node tools/train-net.mjs 90 2 0.4 n2.json
node tools/select.mjs n1.json,n2.json a1.json                     # 출전 선수 뽑기
node tools/cast.mjs                                               # 이름과 소개
node tools/evaluate.mjs a1.json                                   # 성적표
node tools/results.mjs                                            # docs/results.md 쓰기
node tools/odds.mjs                                               # 걸기가 공정한지
```

씨앗이 같으면 결과도 같아요.

## 시험

```sh
npm test
```

계산 시험은 노드만 있으면 돌아요. 화면 시험은 `npm i --no-save jsdom @napi-rs/canvas`를 먼저 해야 하고, 없으면 건너뛰어요. 확인하는 것:

- RSI와 지수이동평균이 널리 쓰이는 교과서 예제와 같다
- 뒷날의 가격과 시장 자료를 모두 바꿔도 앞날의 지표가 그대로다
- 결정은 전날까지, 체결은 다음 날이다. 손으로 센 매매와 같다
- 배운 구간, 뽑은 구간, 시험 구간이 겹치지 않는다
- 시즌을 처음부터 끝까지 치러도 탈락과 배당이 맞고, 끝나기 전에는 날짜가 보이지 않는다
- 한국 자료가 막혀도 나머지는 그대로 된다
