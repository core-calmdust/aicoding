#!/usr/bin/env python3
"""Trade Lab：株・先物・為替の日足を取ってきて JSON にする（GitHub Actions の trade-data.yml から毎日実行）。
使い方: python3 tradelab/tools/fetch_data.py <出力フォルダ>
- 銘柄は tradelab/symbols.json（src=yahoo の市場と、円換算用の fx）。暗号資産（src=binance）はブラウザが直接読むのでここでは扱わない。
- 1銘柄＝1ファイル <出力>/<銘柄名の記号を _ にしたもの>.json：{"s","upd","t":[YYYYMMDD…],"o","h","l","c"}。
- symbols.json の ctx（^VIX・^TNX・^GSPC・^N225・DX-Y.NYB）は市況の物差し。日足だけ取る（1時間足は取らない）。
- 取得に失敗した銘柄は前回のファイルを残す（全部失敗したら終了コード1）。
- 取引中でまだ終値が決まっていない今日の日足は保存しない（unfinished）。
- 1時間足：<出力>/h1/<同じ名前>.json：{"s","upd","ts":[unix秒…],"d":[取引日 YYYYMMDD…],"o","h","l","c"}。
  Yahoo は1時間足を約2年分しか出さないので、前回のファイルに新しい分を足して貯めていく（古い分は消さない）。
  取引日：株・為替はその市場の現地日付。先物（=F）は CME の立会いに合わせ、ニューヨーク時間18時以降は翌日の分。"""
import json, os, re, sys, time, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data')
os.makedirs(OUT, exist_ok=True)
cfg = json.load(open(os.path.join(ROOT, 'symbols.json'), encoding='utf-8'))
syms = [cfg['fx']] + [s['s'] for m in cfg['markets'] if m['src'] == 'yahoo' for s in m['sym']]
syms = list(dict.fromkeys(syms))
# 市況の物差し（VIX・米10年金利・指数・ドル指数）。売買はしない。日足だけ取る
ctx = [s for s in cfg.get('ctx', []) if s not in syms]

import yfinance as yf

def fname(s): return re.sub(r'[^A-Za-z0-9.]', '_', s) + '.json'

def sig(x):
    # 有効数字6桁程度に丸めてファイルを小さくする
    if x == 0: return 0
    from math import log10, floor
    d = max(0, 5 - int(floor(log10(abs(x)))))
    return round(float(x), d)

def unfinished(df, tk):
    """最後の日足が「まだ取引中の今日」のものなら True（終値が確定していないので保存しない。次の回に入る）。
    取引時間中に手動実行したときや、24時間動く為替・先物で起きる。判断できないときは True（安全側）。"""
    try:
        last = df.index[-1]
        now = last.tz_localize(None).__class__.now(tz=last.tz) if last.tz is not None else None
        if now is None or last.date() != now.date(): return False
        meta = getattr(tk, 'history_metadata', None) or {}
        reg = (meta.get('currentTradingPeriod') or {}).get('regular') or {}
        end, start = reg.get('end'), reg.get('start')
        if end is None: return True
        sec = lambda x: x.timestamp() if hasattr(x, 'timestamp') else float(x)
        end_s = sec(end)
        if start is not None and now.timestamp() < sec(start): return False   # 次の立会いの時間帯が出ている＝今日の分は確定済み
        return now.timestamp() < end_s + 25 * 60   # Yahoo の遅延（最大20分）ぶん待つ
    except Exception as e:
        print('unfinished? ', e, file=sys.stderr); return True

ok = 0
for s in syms + ctx:
    df = None; tk = None
    for attempt in range(3):
        try:
            tk = yf.Ticker(s)
            df = tk.history(period='max', interval='1d', auto_adjust=True, actions=False)
            if df is not None and len(df): break
        except Exception as e:
            print('retry', s, e, file=sys.stderr)
        time.sleep(3 + attempt * 5)
    if df is None or not len(df):
        print('FAILED', s, file=sys.stderr); continue
    if unfinished(df, tk):
        print('drop unfinished bar', s, df.index[-1]); df = df.iloc[:-1]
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

# ---------- 1時間足（日中の値動き。損切り・利確・ロスカットの判定に使う） ----------
H1 = os.path.join(OUT, 'h1'); os.makedirs(H1, exist_ok=True)
hok = 0
for s in syms:
    df = None
    for attempt in range(3):
        try:
            df = yf.Ticker(s).history(period='730d', interval='1h', auto_adjust=True, actions=False, prepost=False)
            if df is not None and len(df): break
        except Exception as e:
            print('retry h1', s, e, file=sys.stderr)
        time.sleep(3 + attempt * 5)
    if df is None or not len(df):
        print('FAILED h1', s, file=sys.stderr); continue
    df = df.dropna(subset=['Open', 'High', 'Low', 'Close'])
    df = df[(df['Close'] > 0) & (df['Open'] > 0)]
    idx = df.index
    if s.endswith('=F'):
        loc = idx.tz_convert('America/New_York')
        day = [(x + datetime.timedelta(days=1) if x.hour >= 18 else x).strftime('%Y%m%d') for x in loc]
    else:
        day = [x.strftime('%Y%m%d') for x in idx]   # the index is in the exchange's own time zone
    bars = {}
    path = os.path.join(H1, fname(s))
    if os.path.exists(path):   # keep what earlier runs saved (Yahoo forgets bars older than ~2 years)
        try:
            old = json.load(open(path))
            for i, ts in enumerate(old['ts']): bars[ts] = (old['d'][i], old['o'][i], old['h'][i], old['l'][i], old['c'][i])
        except Exception as e:
            print('bad old h1', s, e, file=sys.stderr)
    for i, x in enumerate(idx):
        bars[int(x.timestamp())] = (int(day[i]), sig(df['Open'].iloc[i]), sig(df['High'].iloc[i]), sig(df['Low'].iloc[i]), sig(df['Close'].iloc[i]))
    ts = sorted(bars)
    rec = {'s': s, 'upd': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%MZ'), 'ts': ts,
           'd': [bars[k][0] for k in ts], 'o': [bars[k][1] for k in ts], 'h': [bars[k][2] for k in ts],
           'l': [bars[k][3] for k in ts], 'c': [bars[k][4] for k in ts]}
    with open(path, 'w') as f: json.dump(rec, f, separators=(',', ':'))
    hok += 1
    print('h1', s, len(ts), rec['d'][0], rec['d'][-1])
    time.sleep(1)
print('h1 done', hok, '/', len(syms))

with open(os.path.join(OUT, 'index.json'), 'w') as f:
    json.dump({'upd': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%MZ'), 'n': ok}, f)
print('done', ok, '/', len(syms))
sys.exit(0 if ok else 1)
