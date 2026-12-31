이 저장소의 코드는 MIT([LICENSE](LICENSE))이고, 아래 것들은 각자의 조건을 따릅니다.
The code in this repository is MIT ([LICENSE](LICENSE)); the items below keep their own terms.

> [!IMPORTANT]
> **자료까지 통째로는 상업적으로 쓸 수 없습니다.** 코인 자료(Coin Metrics)가 CC BY-NC 4.0(출처 표시, 비영리)이기 때문입니다. 자료의 파일별 출처, 조건, 바꾼 점은 [data/LICENSES.md](data/LICENSES.md)에 있습니다.
> **The bundle with its data is for non-commercial use only**, because the coin data (Coin Metrics) is CC BY-NC 4.0. Sources, terms and changes for each data file are in [data/LICENSES.md](data/LICENSES.md).

## 저장소에 든 것 · Included in this repository

| 무엇 · What | 어디에 · Where | 라이선스 · License | 출처 · Source | 라이선스 전문 · Full text |
|---|---|---|---|---|
| IBM Plex Sans KR (Copyright © 2017 IBM Corp. with Reserved Font Name "Plex") | [`fonts/`](fonts)의 `ibm-plex-sans-kr-*.woff2` | SIL Open Font License 1.1 | <https://github.com/IBM/plex> (npm `@fontsource/ibm-plex-sans-kr`) | [`fonts/IBMPlexSansKR-LICENSE.txt`](fonts/IBMPlexSansKR-LICENSE.txt) |
| Neo둥근모 · NeoDunggeunmo (Copyright © 2017-2021 Eunbin Jeong (Dalgona.)) | [`fonts/neodgm.woff2`](fonts/neodgm.woff2) | SIL Open Font License 1.1 | <https://github.com/neodgm/neodgm> (npm `@kfonts/neodgm`) | [`fonts/NeoDunggeunmo-LICENSE.txt`](fonts/NeoDunggeunmo-LICENSE.txt) |
| 코인 가격과 거래대금 · coin prices and volume, Coin Metrics Community Data | `data/coin.bin`, `data/coin.json` | **CC BY-NC 4.0 (비영리 · non-commercial)** | <https://github.com/coinmetrics/data> | <https://creativecommons.org/licenses/by-nc/4.0/legalcode> |
| 미국 주식 2002~2017 · US stocks, "Huge Stock Market Dataset" (Boris Marjanovic) | `data/us.bin`, `data/us.json` | CC0 | [PacktPublishing 사본 · copy](https://github.com/PacktPublishing/Data-Science-and-Machine-Learning-Theory-and-Projects-A-to-Z) | <https://creativecommons.org/publicdomain/zero/1.0/legalcode> |
| 미국 주식 2016~2022, S&P 500 지수 · US stocks and the S&P 500 index, skfolio | `data/us2.bin`, `data/us2.json`, `data/macro.bin` (spx) | BSD-3-Clause | <https://github.com/skfolio/skfolio> | [아래 · below](#skfolio-bsd-3-clause) |
| S&P 500 지수 선물 · S&P 500 index futures, liam-murphy14/trading | `data/macro.bin` (es) | MIT | <https://github.com/liam-murphy14/trading> | [아래 · below](#liam-murphy14trading-mit) |
| 공포지수, 환율, 유가 · VIX, exchange rates, oil price, datasets | `data/macro.bin` (vix, krw, usd, wti) | PDDL | [finance-vix](https://github.com/datasets/finance-vix), [exchange-rates](https://github.com/datasets/exchange-rates), [oil-prices](https://github.com/datasets/oil-prices) | <https://opendatacommons.org/licenses/pddl/1-0/> |

## 파일은 들어 있지 않고 불러오기만 하는 것 · Loaded at play time, files not included

| 무엇 · What | 어디에서 · From | 조건 · Terms |
|---|---|---|
| 한국 주식 시세 · Korean stock prices | [aikstockdata.com](https://aikstockdata.com) (원천 금융위원회 · original source: Financial Services Commission) | [aiksd-public-1.1](https://aikstockdata.com/licenses/aiksd-public-1.1.txt), 비영리 이용과 출처 표시 · non-commercial use with attribution ([docs/data.md](docs/data.md)) |

`data/cast.json`, `data/picked.json`, `data/report.json`은 이 저장소의 `tools/`로 만든 결과입니다.
`data/cast.json`, `data/picked.json` and `data/report.json` were produced by the scripts in `tools/`.

## 자료의 라이선스 전문 · License texts for the data

### skfolio (BSD-3-Clause)

```text
BSD 3-Clause License

Copyright (c) 2023-2026 The skfolio developers.
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of the copyright holder nor the names of its
  contributors may be used to endorse or promote products derived from
  this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

### liam-murphy14/trading (MIT)

```text
MIT License

Copyright (c) 2022 Liam Murphy

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
