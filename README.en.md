<img src="docs/readme/banner_en.jpg" width="100%" alt="ai-investor-survival, AI Investor Survival. AIs compete on real, unnamed past charts. Solo personal project, December 2026, built with an AI coding tool (Claude), not investment advice. 272 unseen seasons not used to train or select, 12 AIs and 24 indicators, 1 AI beat holding in all four periods and none did in Korea. The picture shows a finished season whose chart turned out to be Best Buy in 2020">

<div align="center">

![JavaScript](https://img.shields.io/badge/JavaScript-no_external_libraries-F7DF1E?logo=javascript&logoColor=black) ![Canvas](https://img.shields.io/badge/Canvas-charts-E34F26?logo=html5&logoColor=white) ![Web Worker](https://img.shields.io/badge/Web_Worker-training_in_browser-4A6FA5) ![Python](https://img.shields.io/badge/Python-data_preparation-3776AB?logo=python&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-26_automated_tests-339933?logo=nodedotjs&logoColor=white) ![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-deployed-222222?logo=github&logoColor=white)

**Play now → [moriochoradio.github.io/ai-investor-survival](https://moriochoradio.github.io/ai-investor-survival/)** (UI in Korean)

[한국어](README.md) | **English**

</div>

> [!IMPORTANT]
> A solo personal project built with an AI coding tool (Claude). The code and docs were written by AI; what I decided and what AI did are listed [below](#work-split-with-ai). It is a game played on past charts with pretend money and is **not investment advice.** It connects to no broker or exchange, and there is no real money and no prize.

## At a glance

<table>
<tr><th width="130" align="left">Intent</th><td>Hand indicators such as MACD, the golden ratio and index futures freely to several AIs and compare who does well on real past charts</td></tr>
<tr><th align="left">Period · Team</th><td>Dec 30 – 31, 2026 · solo (9 commits before this cleanup)</td></tr>
<tr><th align="left">Stack</th><td>JavaScript (no external libraries) · Canvas · Web Worker · evolutionary algorithm and evolution strategies · Python (data preparation) · Node.js built-in test runner · GitHub Pages</td></tr>
<tr><th align="left">My role</th><td><b>Set the core requirements: give many indicators freely to the AIs and compare results, simulate on past charts of Korean stocks, foreign stocks and coins, add game elements. Created the public repository and deployed it with GitHub Pages</b></td></tr>
<tr><th align="left">Key results</th><td>Graded on <b>272 seasons</b> used neither for training nor for selection: <b>1 of 12</b> AIs earned more than simply holding in all four US and coin periods (coin flips alone would give 0.8)<br>Over 118 Korean seasons in 2021 – 2026, <b>all 12</b> lost to holding<br>In short, no AI was found that does well in every market</td></tr>
</table>

<p align="center"><a href="#1-why-i-built-it">Why I built it</a> · <a href="#2-what-it-does">What it does</a> · <a href="#3-how-i-built-it">How I built it</a> · <a href="#4-results-and-limits">Results and limits</a> · <a href="#5-review">Review</a> · <a href="#code-and-running-it">Code and running it</a></p>

## 1. Why I built it

Instead of arguing about which indicator is good, I wanted to give the indicators to AIs and let them compete on the same charts.

| Problem | Today | This project |
|---|---|---|
| **Comparing&nbsp;indicators** | Hard when each is praised on its own dates and stocks | All 24 indicators are open to everyone, on the same charts with the same fees. Nobody tells the AIs when to buy or sell |
| **Learning&nbsp;the&nbsp;answers** | Grading on the training period makes results look good | Training, selection and grading periods are separate, and a test checks that they do not overlap |
| **Skill&nbsp;or&nbsp;luck** | Returns alone do not tell | Each AI is set beside 300 runs of coin flips that trade about as often, and beside buying on day one and holding |

## 2. What it does

Twelve AIs and two reference players (Holder, who buys on day one and keeps it, and Monkey, who flips coins) compete on the same chart with pretend money. Every 20 trading days the players with the least money drop out, and the chart's identity is revealed after 240 trading days.

<img src="docs/readme/screens_en.jpg" width="100%" alt="One end-of-season screen split in two. 1 The chart is revealed: Best Buy from 2019-12-13 to 2020-11-25, price up 38.0%, with buy and sell days and marks for the spread of COVID-19 and vaccine news. 2 Ranking: the winner at 90.5%, second at 90.3%, third at 36.2%, and Holder in 12th place">

<p align="center"><sub>One season screen that was already in the repository. It is the result of a single season; overall results are <a href="#4-results-and-limits">below</a>.</sub></p>

| If you want to | What you can do |
|---|---|
| **Watch** | Choose US stocks, coins or Korean stocks, follow a season, and read one line on why each AI bought or sold |
| **Bet** | Put pretend coins on the winner and on the next player to drop out |
| **Join in** | Trade by hand on the same chart against the AIs |
| **Raise your own AI** | Pick indicators to make a rule, test it on unseen periods, train it 20 seconds at a time in the browser and enter it |
| **Read the report card** | See in numbers who is really good and whether it was luck |

## 3. How I built it

The ten rule-based AIs were raised by making random rules of 1 – 4 indicators, changing them little by little and keeping the ones that did well. The two neural-network AIs see all 24 indicators at once, spread into 57 variants, and learned by evolution strategies. In total 145,152 candidates were tried.

```mermaid
flowchart LR
    R[Set the core requirements<br/>compare indicators · three markets · game] --> A[Prepare past data<br/>US · coins]
    A --> B[Train<br/>US 2004–2010 · coins 2018.6–2020]
    B --> C[Select players<br/>US 2011–2013 · coins 2021]
    C --> T[Grade<br/>272 unseen seasons]
    C --> G[Game<br/>only later charts appear]
    K[Korean prices<br/>read from outside at play time] --> G
    G --> P[Deploy<br/>GitHub Pages]
    classDef mine fill:#FFFFFF,stroke:#C8322B,stroke-width:3px,color:#C8322B
    classDef plain fill:#FFFFFF,stroke:#9AA0A8,stroke-width:1px,color:#2B3038
    class R,P mine
    class A,B,C,G,K,T plain
```

<p align="center"><sub>Thick red border = steps I decided and did · gray = parts made with the AI coding tool (Claude)</sub></p>

- **Keeping the AIs different:** 3 temperaments, 24 main indicators and 3 trading speeds make 216 cells, and only the best one in each cell was kept.
- **Help given in selection:** AIs that hardly ever buy or always hold were not accepted, one place each was reserved for AIs led by MACD, the golden ratio and index futures, and AIs that behave too much alike were left out.
- **No looking ahead:** a decision made on data up to the previous close is traded on the next trading day. A test checks that changing every later price leaves earlier indicators unchanged.

### Work split with AI

| | Work |
|---|---|
| **AI&nbsp;coding&nbsp;tool** | Rule design, finding and preparing data, code for the simulator, training and screens, grading, pictures and docs, and this README cleanup. All 9 commits carry a Claude co-author line |
| **Me** | Set the core requirements (give indicators freely to several AIs and compare, past charts of Korean stocks, foreign stocks and coins, game elements), created the public repository and deployed it with GitHub Pages |

<table>
<tr><th width="90" align="left">Situation</th><td>Korean stocks were required too, but the Korea Exchange terms and the conditions of the public data did not allow the prices to be redistributed.</td></tr>
<tr><th align="left">Action</th><td>Korean prices were kept out of the repository. The browser reads them at play time from <a href="https://aikstockdata.com">aikstockdata.com</a>, and if that fails only the Korean seasons close.</td></tr>
<tr><th align="left">Result</th><td>118 Korean seasons were graded in the deployed game on 2026-12-31, and the repository holds not one line of Korean prices. The conditions found are in the <a href="docs/data.md#한국-주식은-왜-저장소에-없나">data notes</a> (Korean).</td></tr>
</table>

## 4. Results and limits

Measured on 2026-12-30. A season is 240 trading days of one asset, after fees. Values are the average return per season, with the average maximum drawdown in parentheses. The full table of twelve is in the [results](docs/results.md) (Korean).

| Player | US 2014 – 2017 (112 seasons) | US 2018 – 2022 (100) | Coins, 2022 bear market (10) | Coins 2023 – 2026 (50) |
|---|---|---|---|---|
| **Simply&nbsp;holding** | +10.7% (16%) | +12.2% (25%) | -50.8% (68%) | -5.3% (47%) |
| Led&nbsp;by&nbsp;index&nbsp;futures | +11.7% (10%) | +13.7% (19%) | -48.0% (67%) | +2.5% (34%) |
| Led&nbsp;by&nbsp;MACD | +0.5% (5%) | +2.6% (9%) | -21.6% (23%) | +13.2% (19%) |
| Led&nbsp;by&nbsp;golden&nbsp;ratio | +0.1% (4%) | +6.9% (9%) | -50.0% (56%) | +12.6% (19%) |
| Best&nbsp;AI&nbsp;of&nbsp;the&nbsp;period | Moving average +13.5% | Market index +14.9% | Up/down streaks -19.2% | MACD +13.2% |

- **No steady winner.** An AI in the top three of one period was in the top three of the next 3 times out of 9; shuffling the order at random gives 2.3.
- **Not far from luck.** Beating 95% of 300 coin-flip runs that trade alike happened 7 times out of 48. With no skill at all it would happen about 2.4 times.
- **118 Korean seasons, 2021 – 2026:** holding made +1.7% and the AIs between -1.3% and -4.2%. They never trained on Korean charts.
- **Checked again:** for this cleanup the 272 seasons were graded again from the data in the repository with the same values (Korea was not measured again). Of 26 automated tests **19 pass**, and the 7 screen tests that need an install were skipped (`node --test`, Node 22, 2026-12-31).

> [!WARNING]
> **Limits:** This is a game on past charts and says nothing about future returns. The lists contain many companies that have survived until now, so everyone's results look better than they would have been. The 2022 coin period has only 10 seasons, and no data was found for KOSPI 200 futures or for US index futures after 2021, so the futures indicator is empty there. Korean seasons stop if the outside site stops. It has not been checked on a real phone.

## 5. Review

The score on the training period kept rising to 0.20, but on the unseen US periods it stopped at 0.11. The neural networks, which see all 57 variants, also earned less than holding on the unseen US periods. Keeping training and grading periods apart is what made this gap visible.

**If I did it again**, I would first look for the missing data (KOSPI 200 futures, Korean prices before 2020) and try players trained on Korean charts beforehand. For now only the player's own AI can train on Korean charts.

## Code and running it

| Location | Contents |
|---|---|
| [`src/`](src) | Indicators (`indicators.js`), trading simulator (`sim.js`), seasons and betting, report card, screens |
| [`tools/`](tools) | Data preparation, training, selection, grading |
| [`data/`](data) | US, coin and market data, players, results (terms in [LICENSES.md](data/LICENSES.md)) |
| [`tests/`](tests) | 19 calculation tests, 7 screen tests |

```bash
git clone https://github.com/MoriochoRadio/ai-investor-survival.git
cd ai-investor-survival
python3 -m http.server 8080     # open http://localhost:8080 in a browser (opening the file directly does not work)
npm test                        # 19 run without an install, the 7 screen tests are skipped
```

Playing needs no install, no build and no key. How to run the screen tests and the commands for training from scratch are in the [development notes](docs/development.md) (Korean).

## More

| Document | Contents |
|---|---|
| [Results](docs/results.md) | How it was measured, full tables of twelve by period, Korean seasons (in Korean) |
| [Data](docs/data.md) | Sources, comparison with a second source, gaps, conditions on Korean prices (in Korean) |
| [Previous&nbsp;README](docs/프로젝트_기록.md) | The entire README up to 2026-12-31 (introduces the twelve players; in Korean) |

<sub>Past data follows the terms in [data/LICENSES.md](data/LICENSES.md). **It includes coin data (Coin Metrics, CC BY-NC 4.0), so the bundle with its data cannot be used commercially** · fonts IBM Plex Sans KR and NeoDunggeunmo (OFL) · code [MIT License](LICENSE) · third-party material [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)</sub>
