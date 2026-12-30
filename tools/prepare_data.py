"""원본 자료를 게임이 읽는 작은 파일로 바꾼다.

쓰는 법: python3 -I tools/prepare_data.py <원본 폴더> <저장소 폴더>
원본 폴더에는 docs/data.md 에 적은 저장소들을 받아 둔다.
"""
import csv, gzip, io, json, os, subprocess, sys
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]

def show(repo, path):
    return subprocess.run(['git', '-C', os.path.join(SRC, repo), 'show', 'HEAD:' + path],
                          check=True, capture_output=True).stdout

# 2004-04-08 ~ 2005-11-21 다우존스 30. GM 은 파산해 옛 주식 자료가 없고 듀폰은 합병으로 끊겨 뺐다.
DOW = {'aa':'알코아','mo':'알트리아','axp':'아메리칸 익스프레스','aig':'AIG','ba':'보잉','cat':'캐터필러','c':'씨티그룹',
 'ko':'코카콜라','dis':'디즈니','xom':'엑슨모빌','ge':'GE','hpq':'HP','hd':'홈디포','hon':'하니웰','ibm':'IBM','intc':'인텔',
 'jpm':'JP모건','jnj':'존슨앤드존슨','mcd':'맥도날드','mrk':'머크','mmm':'3M','msft':'마이크로소프트','pfe':'화이자','pg':'P&G',
 't':'AT&T(옛 SBC)','utx':'유나이티드 테크놀로지스','vz':'버라이즌','wmt':'월마트'}
BIG20 = {'AAPL':'애플','AMD':'AMD','BAC':'뱅크오브아메리카','BBY':'베스트바이','CVX':'셰브론','GE':'GE','HD':'홈디포','JNJ':'존슨앤드존슨',
 'JPM':'JP모건','KO':'코카콜라','LLY':'일라이릴리','MRK':'머크','MSFT':'마이크로소프트','PEP':'펩시코','PFE':'화이자','PG':'P&G',
 'RRC':'레인지 리소시스','UNH':'유나이티드헬스','WMT':'월마트','XOM':'엑슨모빌'}
# 2018-01-01 시가총액 상위 10개(그날 시총 자료가 있는 코인 가운데)
COINS = {'btc':'비트코인','xrp':'리플','eth':'이더리움','xlm':'스텔라루멘','bch':'비트코인캐시','ada':'에이다','ltc':'라이트코인',
 'xem':'넴','dash':'대시','neo':'네오'}
HUGE = 'Section 9/Data/Stock_price_prediction/Data/Stocks/%s.us.txt'
nan = float('nan')
num = lambda s: float(s) if s not in ('', None, '.', 'null') else nan
day = lambda s: int((np.datetime64(s[:10]) - np.datetime64('1970-01-01')).astype(int))

def write(name, assets, meta):
    """assets: [(id, 이름, 날짜들, 시가, 종가, 거래량)] -> .bin (float32) + .json (머리말)"""
    blob, head, pos = b'', [], 0
    for aid, label, d, o, c, v in assets:
        d = np.asarray(d, 'f4'); arr = np.concatenate([d, np.asarray(o,'f4'), np.asarray(c,'f4'), np.asarray(v,'f4')])
        head.append({'id': aid, 'name': label, 'at': pos, 'n': len(d)}); pos += len(arr); blob += arr.tobytes()
    open(f'{OUT}/data/{name}.bin', 'wb').write(blob)
    json.dump({**meta, 'assets': head}, open(f'{OUT}/data/{name}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(name, len(assets), 'assets', len(blob)//1024, 'KB')

us = []
for t, label in DOW.items():
    r = [x for x in csv.DictReader(io.StringIO(show('PacktPublishing_Data-Science-and-Machine-Learning-Theory-and-Projects-A-to-Z', HUGE % t).decode())) if x['Date'] >= '2002-10-01']
    us.append((t.upper(), label, [day(x['Date']) for x in r], [num(x['Open']) for x in r], [num(x['Close']) for x in r], [num(x['Volume']) for x in r]))
write('us', us, {'from': '2002-10-01', 'to': '2017-11-10'})

r = list(csv.DictReader(io.StringIO(gzip.decompress(show('skfolio_skfolio', 'src/skfolio/datasets/data/sp500_dataset.csv.gz')).decode())))
r = [x for x in r if x['Date'] >= '2016-09-01']
d = [day(x['Date']) for x in r]
write('us2', [(t, label, d, [nan]*len(d), [num(x[t]) for x in r], [nan]*len(d)) for t, label in BIG20.items()], {'from': r[0]['Date'], 'to': r[-1]['Date']})

coin = []
for t, label in COINS.items():
    r = [x for x in csv.DictReader(io.StringIO(show('cm', f'csv/{t}.csv').decode())) if x['time'] >= '2017-01-01']
    r = [(x['time'], num(x['PriceUSD']) if x['PriceUSD'] else num(x['ReferenceRateUSD']), num(x.get('volume_reported_spot_usd_1d',''))) for x in r]
    r = [x for x in r if x[1] == x[1]]
    coin.append((t.upper(), label, [day(x[0]) for x in r], [nan]*len(r), [x[1] for x in r], [x[2] for x in r]))
write('coin', coin, {'from': '2017-01-01', 'to': r[-1][0]})

# 시장 지표: 날마다 (날짜, 값)
def ser(rows): rows = [(day(a), b) for a, b in rows if b == b and a >= '2001-10-01']; return [x[0] for x in rows], [x[1] for x in rows]
rd = lambda repo, path: csv.DictReader(io.StringIO(show(repo, path).decode()))
spx = ser([(x['Date'], num(x['SP500'])) for x in csv.DictReader(io.StringIO(gzip.decompress(show('skfolio_skfolio', 'src/skfolio/datasets/data/sp500_index.csv.gz')).decode()))])
es = ser([(x['Date'], num(x['Close'])) for x in rd('liam-murphy14_trading', 'data/futures/ES=F.csv')])
vix = ser([(x['DATE'], num(x['CLOSE'])) for x in rd('datasets_finance-vix', 'data/vix-daily.csv')])
wti = ser([(x['Date'], num(x['Price'])) for x in rd('datasets_oil-prices', 'data/wti-daily.csv') if num(x['Price']) > 0])
fx = {}
for x in rd('datasets_exchange-rates', 'data/daily.csv'):
    v = num(x['Exchange rate'])
    if v == v: fx.setdefault(x['Country'], {})[x['Date']] = v
krw = ser(sorted(fx['South Korea'].items()))
basket = [k for k in ('Euro', 'Japan', 'United Kingdom', 'Canada', 'Switzerland', 'Sweden') if k in fx]
print('basket', basket, sorted(fx)[:30])
common = sorted(set.intersection(*[set(fx[k]) for k in basket]))
import math
usd = ser([(t, math.exp(sum(math.log(fx[k][t]) for k in basket) / len(basket))) for t in common])
blob, head, pos = b'', {}, 0
for k, (d, v) in dict(spx=spx, es=es, vix=vix, wti=wti, krw=krw, usd=usd).items():
    head[k] = {'at': pos, 'n': len(d)}; a = np.concatenate([np.asarray(d,'f4'), np.asarray(v,'f4')]); pos += len(a); blob += a.tobytes(); print(k, len(d), v[-1], np.datetime64('1970-01-01')+d[-1])
open(f'{OUT}/data/macro.bin','wb').write(blob); json.dump(head, open(f'{OUT}/data/macro.json','w'))
