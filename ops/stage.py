"""Merge private daily Instagram reads, then stage only public aggregates in GitHub."""
from monthly import FIELDS, ROOT, CURRENT, validate, today
from pathlib import Path
from datetime import date, timedelta
import sys,json,subprocess
from decimal import Decimal, ROUND_HALF_UP

def aggregate(rows,first,limit):
    keys=['views','total_interactions','likes','saves','shares','comments']
    lookup={}
    for r in rows:
        day=date.fromisoformat(r['date'])
        if first<=day<=limit and all(type(r.get(k)) is int and r[k]>=0 for k in keys):
            lookup[day]=r
    end=first
    counts=dict.fromkeys(keys,0)
    while end in lookup:
        for k in keys: counts[k]+=lookup[end][k]
        end+=timedelta(days=1)
    if end==first or not counts['views']:return None
    counts['interactions']=counts.pop('total_interactions')
    counts['engagementBps']=int((Decimal(10000*counts['interactions'])/counts.pop('views')).quantize(1,rounding=ROUND_HALF_UP))
    return dict(counts,start=str(first),end=str(end-timedelta(days=1)))

if __name__=='__main__':
    now=today()
    month=now if now.day>=10 else now.replace(day=1)-timedelta(days=1)
    first=month.replace(day=1)
    folder=ROOT.parent/'monthly-private'
    files=sorted(folder.glob('ig-*.json'))
    data=json.loads(CURRENT.read_text(encoding='utf8'))
    for f in sorted(folder.glob('summary-*.json')):
        entry=json.loads(f.read_text(encoding='utf-8-sig'))
        for key,row in entry.items():
            if key not in FIELDS or key=='instagram': raise ValueError('Fuente desconocida')
            validate(key,row)
            if row['end']<=str(now) and row['end']>=data[key]['end']: data[key]=row
    dates=[d for f in files for d in json.loads(f.read_text(encoding='utf-8-sig'))]
    ig=aggregate(dates,first,now-timedelta(days=1))
    if ig and ig['end']>=data['instagram']['end']: data['instagram']=ig
    for k,row in data.items():
        validate(k,row)
        print(k,row['end'])
    if '--send' in sys.argv:
        subprocess.run(['gh','variable','set','TRIPLEX_NEXT','-R','triplexsolutio/triplexsolutio.github.io'],
                       input=json.dumps(data,separators=(',',':')),text=True,check=True)
