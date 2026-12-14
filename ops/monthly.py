"""Validate publication-only values and render the static portfolio in place."""
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo
from pathlib import Path
import json, os, re, sys

ROOT = Path(__file__).resolve().parents[1]
CURRENT = ROOT/'ops/current.json'
MONTHS = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
WEB = ('vercel','google','ads')
FIELDS = {
    'followers': 'ig tt av threads pin fb',
    'instagram': 'interactions engagementBps likes saves shares comments',
    'vercel': 'pageviews visitors',
    'google': 'searchViews searchClicks',
    'ads': 'adViews adClicks',
}
def today():
    try: return datetime.now(ZoneInfo('Europe/Madrid')).date()
    except KeyError: return date.today()

def full(d):
    return f'{MONTHS[d.month-1].capitalize()} de {d.year}'

def short(d):
    return f'{d.day} {MONTHS[d.month-1][:3]} {d.year}'

def period(d):
    tomorrow=d+timedelta(days=1)
    if tomorrow.day==1: return full(d)
    return '1–'+short(d)

def validate(key, row):
    required=set(FIELDS[key].split())
    dates={'end','start'} if key=='instagram' else {'end'}
    if not isinstance(row,dict) or set(row)!=required|dates: raise ValueError('campos inesperados')
    for field in required:
        if type(row[field]) is not int or not 0<=row[field]<=10**11: raise ValueError('valor no válido')
    for field in dates:
        if date.fromisoformat(row[field]).isoformat()!=row[field]: raise ValueError('fecha no válida')
    if key=='instagram' and (row['start']>row['end'] or row['engagementBps']>100000):
        raise ValueError('periodo o tasa no válidos')
    if key=='followers' and not all(row[f] for f in required): raise ValueError('perfil sin lectura')
    if key=='vercel' and row['visitors']>row['pageviews']: raise ValueError('visitantes sin páginas')
    if key=='google' and row['searchClicks']>row['searchViews']: raise ValueError('clics sin impresiones')
    if not any(row[f] for f in required): raise ValueError('sin datos')

def merge(current,candidate,now):
    result=current.copy()
    last=now.replace(day=1)-timedelta(days=1)
    for k in FIELDS:
        if k not in candidate: continue
        row=candidate[k]
        try:
            validate(k,row)
            end=date.fromisoformat(row['end'])
            if end < date.fromisoformat(current[k]['end']): continue
            if end>last and not (k=='followers' and end<=now): continue
            if k!='followers' and end.replace(day=1)!=last.replace(day=1): continue
            if k=='instagram' and row['start']!=last.replace(day=1).isoformat(): continue
            result[k]=row
        except (ValueError,TypeError,KeyError):
            print('::warning::Datos rechazados para '+k)
    return result

def render(source,state,now):
    m={}
    for k,row in state.items():
        validate(k,row)
        for f in FIELDS[k].split():
            if f!='engagementBps': m[f]=format(row[f],',').replace(',','.')
    followers=state['followers']
    m['followers']=format(sum(followers[x] for x in FIELDS['followers'].split()),',').replace(',','.')
    ig=state['instagram']
    m['engagement']=format(ig['engagementBps']/100,'.2f').replace('.',',')+' %'
    a,b,c=[date.fromisoformat(x) for x in (ig['start'],ig['end'],followers['end'])]
    first=short(a).rsplit(' ',1)[0] if a.year==b.year else short(a)
    m['period']=first+' al '+short(b)
    m['followersDate']=short(c)
    m['updated']=short(max(b,c))
    m['caption']=f'Instagram · {first} – {short(b)} / Seguidores · {short(c)}'
    ends=[date.fromisoformat(state[k]['end']) for k in WEB]
    same=len(set(ends))==1
    m['webPeriod']=period(ends[0]) if same else 'Periodo por fuente'
    for k,end in zip(WEB,ends):
        m[k+'Date']='' if same else '<time datetime="'+end.isoformat()+'">'+period(end)+'</time>'
    m['kit']=full(now)
    pattern=r'<!--m:(\w+)-->.*?<!--/m-->'
    if set(re.findall(pattern,source))!=set(m): raise ValueError('Revisar marcadores de la plantilla')
    return re.sub(pattern,lambda r:'<!--m:'+r[1]+'-->'+m[r[1]]+'<!--/m-->',source)

if __name__=='__main__':
    now=today()
    base=json.loads(CURRENT.read_text(encoding='utf8'))
    pending=json.loads(os.getenv('TRIPLEX_NEXT') or '{}')
    if not isinstance(pending,dict): raise ValueError('Formato incorrecto')
    state=merge(base,pending,now)
    changed=[k for k in FIELDS if base[k]!=state[k]]
    print('Actualizadas:',','.join(changed) or 'ninguna')
    for k in FIELDS: print(k, state[k]['end'])
    if not changed and '--preview' not in sys.argv:
        if now.day==1 and max(v['end'] for v in state.values())<str(now.replace(day=1)-timedelta(days=4)):
            sys.exit('Sin corte reciente. Se conserva la última edición.')
        sys.exit(0)
    page=ROOT/'index.html'
    html=render(page.read_text(encoding='utf8'),state,now)
    import hashlib
    version=hashlib.sha256(json.dumps(state,sort_keys=True).encode()).hexdigest()[:10]
    html=re.sub(r'Media-Kit.pdf\?v=[a-z0-9]+','Media-Kit.pdf?v='+version,html)
    page.write_text(html,encoding='utf8')
    CURRENT.write_text(json.dumps(state,indent=2)+'\n',encoding='utf8')
    if 'GITHUB_OUTPUT' in os.environ:
        with open(os.environ['GITHUB_OUTPUT'],'a') as f: print('render=true',file=f)
