"""Produce reviewed dated public schedules; by default reads saved raw fixtures.
Optional --fetch downloads primary/Assolat data for Europe's Moscow current day.
No user location, production deployment, or GitHub workflow mutation.
"""
import argparse,calendar,datetime as dt,hashlib,html,json,re
from pathlib import Path
from urllib.request import urlopen,Request
from zoneinfo import ZoneInfo
KEYS=['fajr','sunrise','dhuhr','asr','maghrib','isha']
CITIES=['grozny','achkhoy','gudermes','naursky','shali','urus_martan']
MONTHS=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь']
GEN=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря']
SHORT={'янв':1,'фев':2,'мар':3,'апр':4,'май':5,'мая':5,'июн':6,'июл':7,'авг':8,'сен':9,'сент':9,'окт':10,'ноя':11,'дек':12}
def plain(s): return ' '.join(html.unescape(re.sub('<[^>]+>',' ',s)).split())
def checked(day,values):
    day=dt.date.fromisoformat(day)
    if len(values)!=6 or not all(re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',x) for x in values) or not all(a<b for a,b in zip(values,values[1:])): raise ValueError(f'Bad times for {day}')
    return {'date':day.isoformat(),'times':dict(zip(KEYS,values))}
def month_days(d): return [d.replace(day=n).isoformat() for n in range(1,calendar.monthrange(d.year,d.month)[1]+1)]
def assolat(raw,slug,day):
    d=json.loads(raw)
    if (d.get('city'),d.get('year'),d.get('month'))!=(slug,day.year,day.month): raise ValueError('Wrong Assolat identity')
    rows=[checked(r['date'],[r[k] for k in KEYS]) for r in d['data']]
    if [r['date'] for r in rows]!=month_days(day) or any(r['times']['dhuhr']!='12:30' for r in rows): raise ValueError('Wrong Assolat month')
    return rows
def parse_moscow(raw,day):
    dates=re.findall(r'class="n_data">\s*(\d{1,2})\s+([а-яё]+)\.?\s+(\d{4})\s*</span>',raw,re.I)
    if len(dates)!=1: raise ValueError('Moscow date missing or ambiguous')
    n,m,y=dates[0];month=SHORT.get(m.lower())
    if not month:
        month=GEN.index(m.lower())+1 if m.lower() in GEN else None
    if not month or dt.date(int(y),month,int(n))!=day: raise ValueError('Stale Moscow source')
    times=re.findall(r'class="pray">([^<]+)</span>\s*<span class="pray_time">(\d\d:\d\d)</span>',raw)
    if [n for n,_ in times]!=['фаджр','шурук','зухр','аср','магриб','иша']: raise ValueError('Moscow prayer labels mismatch')
    return [checked(day.isoformat(),[t for _,t in times])]
def parse_makhachkala(raw,day):
    if f'{MONTHS[day.month-1]} {day.day} {GEN[day.month-1]} {day.year}' not in plain(raw).lower(): raise ValueError('Makhachkala month/date not confirmed')
    rows=[]
    for tr in re.findall(r'<tr\b[^>]*>.*?</tr>',raw,re.S):
        nums=re.fullmatch(r'(\d{1,2})\s+((?:\d{1,2}:\d{2}\s*){6})',plain(tr))
        if nums: rows.append(checked(day.replace(day=int(nums[1])).isoformat(),[x.zfill(5) for x in nums[2].split()]))
    if [x['date'] for x in rows]!=month_days(day): raise ValueError('Incomplete/conflicting Makhachkala table')
    return rows
def build(raw,day):
    def source(src,label,url,scope,rows,verification):return {'id':src+'-'+day.strftime('%Y-%m-%d'),'source':src,'label':label,'url':url,'verification':verification,'verifiedOn':day.isoformat(),'scope':scope,'timezone':'Europe/Moscow','method':'local','school':'standard','rows':rows}
    ce=[assolat(raw[slug+'.json'],slug,day) for slug in CITIES]
    if any(v!=ce[0] for v in ce): raise ValueError('Assolat cities differ; review instead of assuming same region')
    t=raw['chechnya-now.html'];expected=day.strftime('%d.%m.%Y')
    if not re.search(re.escape(expected)+r'\s+\d\d:\d\d',t): raise ValueError('Official Chechnya current date missing')
    values=re.findall(r'<td[^>]*>\s*((?:[01]\d|2[0-3]):[0-5]\d)\s*(?:</b>)?</td>',t)
    if list(ce[0][day.day-1]['times'].values())!=values: raise ValueError('Assolat vs official day disagreement')
    return {'version':1,'generated':day.isoformat(),'datasets':[
      source('assolat-regional','ДУМ ЧР через Assolat · региональный календарь','https://namaz.islam95.ru/',CITIES,ce[0],'Одинаковый календарь шести API-городов; строка текущего дня сверена с namaz.islam95.ru.'),
      source('dagestan-mosque','Центральная Джума-мечеть Махачкалы','https://masdjid.ru/prayer-time/mahachkala/',['makhachkala'],parse_makhachkala(raw['makhachkala.html'],day),'Месячный календарь непосредственно с сайта мечети.'),
      source('moscow-council','Совет муфтиев России · Москва','https://www.muslim.ru/hayat/',['moscow'],parse_moscow(raw['moscow-muslim.html'],day),'Только дата, указанная в строке первичного источника.')
    ],'hashes':{k:hashlib.sha256(v.encode()).hexdigest() for k,v in raw.items()}}
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--date',type=dt.date.fromisoformat,default=dt.datetime.now(ZoneInfo('Europe/Moscow')).date());parser.add_argument('--raw',type=Path);parser.add_argument('--fetch',action='store_true');parser.add_argument('--out',required=True,type=Path);a=parser.parse_args()
    urls={slug+'.json':f'https://assolat.ru/api/namaz/{a.date.year}/{a.date.month}?city={slug}' for slug in CITIES};urls.update({'chechnya-now.html':'https://namaz.islam95.ru/','makhachkala.html':'https://masdjid.ru/prayer-time/mahachkala/','moscow-muslim.html':'https://www.muslim.ru/hayat/'})
    raw={}
    for name,url in urls.items():
        if a.fetch:
            with urlopen(Request(url,headers={'User-Agent':'KunMusliman-PublicScheduleVerifier/1.0','Cache-Control':'no-cache'}),timeout=15) as r: raw[name]=r.read(4000000).decode('utf-8')
        elif a.raw: raw[name]=(a.raw/name).read_text()
        else: raise ValueError('Provide --raw or --fetch')
    candidate=build(raw,a.date)
    tmp=a.out.with_suffix('.tmp');tmp.write_text(json.dumps(candidate,ensure_ascii=False,indent=2));tmp.replace(a.out)
if __name__=='__main__': main()
