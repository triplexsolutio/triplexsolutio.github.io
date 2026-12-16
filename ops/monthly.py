"""Validate publication-only values and render the static portfolio in place."""
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo
from pathlib import Path
import json, os, re, subprocess, sys

ROOT = Path(__file__).resolve().parents[1]
CURRENT = ROOT/'ops/current.json'
MONTHS = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
REF_NAMES = {
    'com.google.android.googlequicksearchbox': '{{ site.data.comunes.trafico.googleAndroid | escape }}',
    'com.pinterest': '{{ site.data.comunes.trafico.pinterestApp | escape }}',
    'search.brave.com': '{{ site.data.comunes.trafico.brave | escape }}',
    'l.instagram.com': '{{ site.data.comunes.audiencia.instagram | escape }}',
    'l.threads.com': '{{ site.data.comunes.audiencia.threads | escape }}',
}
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

def validate_traffic(row):
    daily, refs = row['daily'], row['refs']
    if not isinstance(daily,list) or len(daily)!=30:
        raise ValueError('serie incompleta')
    for pair in daily:
        if (not isinstance(pair,list) or len(pair)!=2 or
                any(type(n) is not int for n in pair) or not 0<=pair[0]<=pair[1]):
            raise ValueError('día no válido')
    if sum(p[1] for p in daily)!=row['pageviews'] or not 0<row['visitors']<=row['pageviews']:
        raise ValueError('totales incoherentes')
    if not isinstance(refs,dict) or not 1<=len(refs)<=6:
        raise ValueError('fuentes no válidas')
    for host,n in refs.items():
        if (not re.fullmatch(r'[a-z0-9-]+(?:\.[a-z0-9-]+)+',host) or len(host)>80 or
                type(n) is not int or not 0<n<=row['visitors']):
            raise ValueError('origen no válido')

def validate(key, row):
    required=set(FIELDS[key].split())
    dates={'end','start'} if key=='instagram' else {'end'}
    extra={'daily','refs'} if key=='vercel' else set()
    if key=='ads' and isinstance(row,dict) and 'adRevenueUsdCents' in row:
        extra={'adRevenueUsdCents'}
        cents=row['adRevenueUsdCents']
        if type(cents) is not int or not 0<=cents<=10**11:
            raise ValueError('importe no válido')
    if not isinstance(row,dict) or set(row)!=required|dates|extra: raise ValueError('campos inesperados')
    for field in required:
        if type(row[field]) is not int or not 0<=row[field]<=10**11: raise ValueError('valor no válido')
    for field in dates:
        if date.fromisoformat(row[field]).isoformat()!=row[field]: raise ValueError('fecha no válida')
    if key=='instagram' and (row['start']>row['end'] or row['engagementBps']>100000):
        raise ValueError('periodo o tasa no válidos')
    if key=='followers' and not all(row[f] for f in required): raise ValueError('perfil sin lectura')
    if key=='vercel': validate_traffic(row)
    if key=='ads' and extra and (date.fromisoformat(row['end'])+timedelta(days=1)).day!=1:
        raise ValueError('ingresos sin cierre mensual')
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
            if k=='vercel':
                if end<now: result[k]=row
                continue
            if end>last and not (k=='followers' and end<=now): continue
            if k!='followers' and end.replace(day=1)!=last.replace(day=1): continue
            if k=='instagram' and row['start']!=last.replace(day=1).isoformat(): continue
            if k=='ads' and 'adRevenueUsdCents' in current[k] and end==last and row['end']==current[k]['end'] and 'adRevenueUsdCents' not in row:
                # Do not let a legacy retry erase a verified close for the same month.
                continue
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
    if '<!--m:avRounded-->' in source:
        thousands, remainder = divmod(followers['av'], 1000)
        m['avRounded'] = ('más de ' if remainder else '') + str(thousands) + ' mil'
    m['followers']=format(sum(followers[x] for x in FIELDS['followers'].split()),',').replace(',','.')
    ig=state['instagram']
    m['engagement']=format(ig['engagementBps']/100,'.2f').replace('.',',')+' %'
    a,b,c=[date.fromisoformat(x) for x in (ig['start'],ig['end'],followers['end'])]
    first=short(a).rsplit(' ',1)[0] if a.year==b.year else short(a)
    m['period']=first+' al '+short(b)
    m['followersDate']=short(c)
    m['igRange']=f'{first} – {short(b)}'
    m['caption']=('{{ site.data.comunes.audiencia.instagram | escape }} · '
                  +m['igRange']+' / {{ site.data.comunes.interfaz.seguidores | escape }} · '+short(c))
    for k in ('google','ads'):
        end=date.fromisoformat(state[k]['end'])
        m[k+'Date']=f'<time datetime="{end}">{period(end)}</time>'
    m['adRevenue']=''
    cents=state['ads'].get('adRevenueUsdCents')
    if cents is not None:
        dollars=format(cents//100,',').replace(',','.')
        m['adRevenue']=(f'<span class="ad-revenue"><b>+{dollars},{cents%100:02d} $</b>'
                        '<span>{{ site.data.comunes.trafico.ingresos | escape }}</span></span>')
    traffic=state['vercel']
    end=date.fromisoformat(traffic['end'])
    start=end-timedelta(days=29)
    left=short(start).rsplit(' ',1)[0] if start.year==end.year else short(start)
    m['vercelDate']=f'<time datetime="{start}">{left}</time> – <time datetime="{end}">{short(end)}</time>'
    m['series']=json.dumps(traffic['daily'],separators=(',',':'))
    refs=sorted(traffic['refs'].items(),key=lambda item:-item[1])
    m['referrers']=''.join(
        f'<li style="--share:{100*n/refs[0][1]:.2f}%"><span>{REF_NAMES.get(host,host)}</span>'
        f'<b>{n:,}</b></li>'.replace(',', '.') for host,n in refs)
    m['kit']=full(now)
    pattern=r'<!--m:(\w+)-->.*?<!--/m-->'
    if set(re.findall(pattern,source))!=set(m): raise ValueError('Revisar marcadores de la plantilla')
    return re.sub(pattern,lambda r:'<!--m:'+r[1]+'-->'+m[r[1]]+'<!--/m-->',source)

def sync_audience(collab,home):
    section=r'<section id="audiencia"[^>]*>.*?</section>'
    match=re.search(section,home,re.S)
    if not match or len(re.findall(section,collab,re.S))!=1:
        raise ValueError('Revisar el bloque de audiencia compartido')
    return re.sub(section,lambda _:match[0],collab,flags=re.S)

if __name__=='__main__':
    now=today()
    base=json.loads(CURRENT.read_text(encoding='utf8'))
    pending=json.loads(os.getenv('TRIPLEX_NEXT') or '{}')
    if not isinstance(pending,dict): raise ValueError('Formato incorrecto')
    weekly='--weekly' in sys.argv
    if weekly:
        if set(pending)!={'vercel'}: raise ValueError('Se esperaba el corte semanal de Vercel')
        validate('vercel',pending['vercel'])
    else:
        pending.pop('vercel',None)
    state=merge(base,pending,now)
    changed=[k for k in FIELDS if base[k]!=state[k]]
    print('Actualizadas:',','.join(changed) or 'ninguna')
    for k in FIELDS: print(k, state[k]['end'])
    if not changed and '--preview' not in sys.argv:
        if not weekly and now.day==1 and max(v['end'] for k,v in state.items() if k!='vercel')<str(now.replace(day=1)-timedelta(days=4)):
            sys.exit('Sin corte reciente. Se conserva la última edición.')
        sys.exit(0)
    page=ROOT/'index.html'
    html=render(page.read_text(encoding='utf8'),state,now)
    import hashlib
    version=hashlib.sha256(json.dumps(state,sort_keys=True).encode()).hexdigest()[:10]
    collab=ROOT/'colaboraciones.html'
    updated=sync_audience(collab.read_text(encoding='utf8'),html)
    updated=re.sub(r'Media-Kit.pdf\?v=[a-z0-9]+','Media-Kit.pdf?v='+version,updated)
    if 'GITHUB_OUTPUT' in os.environ:
        kit=render((ROOT/'ops/media-kit.html').read_text(encoding='utf8'),state,now)
        # The print job runs directly in Chromium, outside Jekyll and Pages.
        rendered=subprocess.run(['node',str(ROOT/'ops/render-kit.mjs')],input=kit,
                                capture_output=True,encoding='utf8',check=True)
        (ROOT/'kit-source.html').write_text(rendered.stdout,encoding='utf8')
    collab.write_text(updated,encoding='utf8')
    page.write_text(html,encoding='utf8')
    CURRENT.write_text(json.dumps(state,indent=2)+'\n',encoding='utf8')
    if 'GITHUB_OUTPUT' in os.environ:
        with open(os.environ['GITHUB_OUTPUT'],'a') as f: print('render=true',file=f)
