# 자료 파일의 이용 조건

코드는 MIT 라이선스지만, 이 폴더의 자료는 아래 원래 조건을 따라요.

| 파일 | 내용 | 출처 | 조건 |
| --- | --- | --- | --- |
| us.bin, us.json | 미국 28종목, 2002-10-01 ~ 2017-11-10 | Boris Marjanovic, "Huge Stock Market Dataset" (Kaggle). [PacktPublishing 저장소](https://github.com/PacktPublishing/Data-Science-and-Machine-Learning-Theory-and-Projects-A-to-Z)에 든 사본 | 게시자가 CC0로 공개, 저장소는 MIT |
| us2.bin, us2.json | 미국 20종목 종가, 2016-09-01 ~ 2022-12-28 | [skfolio](https://github.com/skfolio/skfolio) `sp500_dataset` | BSD-3-Clause |
| coin.bin, coin.json | 코인 10개 기준 가격과 현물 거래대금, 2017-01-01 ~ 2026-05-24 | [Coin Metrics](https://github.com/coinmetrics/data) Community Data | CC BY-NC 4.0 (비영리, 출처 표시) |
| macro.bin 의 spx | S&P 500 지수 | skfolio `sp500_index` | BSD-3-Clause |
| macro.bin 의 es | S&P 500 지수 선물, ~ 2020-12-29 | [liam-murphy14/trading](https://github.com/liam-murphy14/trading) | MIT |
| macro.bin 의 vix | 공포지수(VIX) | [datasets/finance-vix](https://github.com/datasets/finance-vix) (Cboe) | PDDL |
| macro.bin 의 krw, usd | 환율 | [datasets/exchange-rates](https://github.com/datasets/exchange-rates) (미국 연방준비제도 H.10) | PDDL |
| macro.bin 의 wti | 유가 | [datasets/oil-prices](https://github.com/datasets/oil-prices) (미국 에너지정보청) | 공공 자료, PDDL |

바꾼 것: 필요한 종목과 날짜만 남기고, 날짜·시가·종가·거래량을 32비트 실수로 묶었어요. usd 는 유로, 엔, 파운드, 캐나다 달러, 스위스 프랑, 스웨덴 크로나에 견준 달러 값의 기하평균이에요.

Coin Metrics 자료 때문에 이 게임을 자료까지 통째로 상업적으로 쓸 수는 없어요.

한국 주식 시세는 이 저장소에 없어요. 까닭과 불러오는 방법은 [docs/data.md](../docs/data.md)에 있어요.
