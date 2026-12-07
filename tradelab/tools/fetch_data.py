#!/usr/bin/env python3
"""Trade Lab：株・先物・為替の日足を取ってきて JSON にする（GitHub Actions の trade-data.yml から毎日実行）。
使い方: python3 tradelab/tools/fetch_data.py <出力フォルダ>
- 銘柄は tradelab/symbols.json（src=yahoo の市場と、円換算用の fx）。暗号資産（src=binance）はブラウザが直接読むのでここでは扱わない。
- 1銘柄＝1ファイル <出力>/<銘柄名の記号を _ にしたもの>.json：{"s","upd","t":[YYYYMMDD…],"o","h","l","c"}。
- 取得に失敗した銘柄は前回のファイルを残す（全部失敗したら終了コード1）。"""
import json, os, re, sys, time, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data')
os.makedirs(OUT, exist_ok=True)
cfg = json.load(open(os.path.join(ROOT, 'symbols.json'), encoding='utf-8'))
syms = [cfg['fx']] + [s['s'] for m in cfg['markets'] if m['src'] == 'yahoo' for s in m['sym']]
syms = list(dict.fromkeys(syms))

import yfinance as yf

def fname(s): return re.sub(r'[^A-Za-z0-9.]', '_', s) + '.json'

def sig(x):
    # 有効数字6桁程度に丸めてファイルを小さくする
    if x == 0: return 0
    from math import log10, floor
    d = max(0, 5 - int(floor(log10(abs(x)))))
    return round(float(x), d)

ok = 0
for s in syms:
    df = None
    for attempt in range(3):
        try:
            df = yf.Ticker(s).history(period='max', interval='1d', auto_adjust=True, actions=False)
            if df is not None and len(df): break
        except Exception as e:
            print('retry', s, e, file=sys.stderr)
        time.sleep(3 + attempt * 5)
    if df is None or not len(df):
        print('FAILED', s, file=sys.stderr); continue
    df = df[df.index >= '2000-01-01'].dropna(subset=['Open', 'High', 'Low', 'Close'])
    df = df[(df['Close'] > 0) & (df['Open'] > 0)]
    t = [int(d.strftime('%Y%m%d')) for d in df.index]
    rec = {'s': s, 'upd': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%MZ'), 't': t,
           'o': [sig(v) for v in df['Open']], 'h': [sig(v) for v in df['High']],
           'l': [sig(v) for v in df['Low']], 'c': [sig(v) for v in df['Close']]}
    # 同じ日付の重複（取引所の時差で起きることがある）は後ろを残す
    seen = {}
    for i, d in enumerate(rec['t']): seen[d] = i
    keep = sorted(seen.values())
    for k in ('t', 'o', 'h', 'l', 'c'): rec[k] = [rec[k][i] for i in keep]
    with open(os.path.join(OUT, fname(s)), 'w') as f: json.dump(rec, f, separators=(',', ':'))
    ok += 1
    print(s, len(rec['t']), rec['t'][0], rec['t'][-1])
    time.sleep(1)

with open(os.path.join(OUT, 'index.json'), 'w') as f:
    json.dump({'upd': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%MZ'), 'n': ok}, f)
print('done', ok, '/', len(syms))
sys.exit(0 if ok else 1)
