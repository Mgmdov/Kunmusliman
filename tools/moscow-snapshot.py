"""Read-only official current-day HTML observation. Default stdout, optional local output.
No users, IPs, GPS, API keys, accounts, or publication. Fail closed on stale/missing headers or invalid rows.
The official page does not display a calendar date: date is observation date, verified by fresh
HTTP Date and Last-Modified, not an explicit date printed on the timetable. It remains a dated
snapshot, not a calendar API. No future day is inferred. """
import argparse,datetime as dt,email.utils,html.parser,json,re,urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo
URL='https://www.mihrab.ru/'
TZ=ZoneInfo('Europe/Moscow')
LABELS={'Фаджр':'fajr','Шурук':'sunrise','Зухр':'dhuhr','Аср':'asr','Магриб':'maghrib','Иша':'isha'}
KEYS=list(LABELS.values())
class ScheduleParser(html.parser.HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.list_count=0;self.in_list=False;self.in_li=False;self.in_span=False;self.label=[];self.time=[];self.rows=[]
 def handle_starttag(self,tag,attrs):
  if tag=='ul' and 'modiptultimer' in dict(attrs).get('class','').split():
   if self.in_list:raise ValueError('nested timetable')
   self.in_list=True;self.list_count+=1
  if self.in_list and tag=='li':
   if self.in_li:raise ValueError('nested row')
   self.in_li=True;self.label=[];self.time=[]
  if self.in_li and tag=='span':self.in_span=True
 def handle_data(self,data):
  if self.in_li:(self.time if self.in_span else self.label).append(data)
 def handle_endtag(self,tag):
  if tag=='span':self.in_span=False
  if self.in_li and tag=='li':
   self.rows.append((''.join(self.label).strip(),''.join(self.time).strip()));self.in_li=False
  if self.in_list and tag=='ul':self.in_list=False
def parse(body,headers,now,expected_day):
 if now.tzinfo is None:raise ValueError('timezone required')
 day=dt.date.fromisoformat(expected_day)
 if now.astimezone(TZ).date()!=day:raise ValueError('requested day is not current Moscow date')
 h={k.lower():str(v) for k,v in headers.items()}
 if 'no-store' not in h.get('cache-control','').lower() and 'no-cache' not in h.get('cache-control','').lower():raise ValueError('response not confirmed non-cacheable')
 if int(h.get('age','0'))>60:raise ValueError('cached response')
 stamps={}
 for key in ['date','last-modified']:
  if not h.get(key):raise ValueError('missing '+key)
  x=email.utils.parsedate_to_datetime(h[key])
  if x.tzinfo is None or x.astimezone(TZ).date()!=day or abs((now-x).total_seconds())>300:raise ValueError('stale or wrong-date '+key)
  stamps[key]=x.astimezone(dt.timezone.utc).isoformat()
 p=ScheduleParser();p.feed(body);p.close()
 if p.list_count!=1 or p.in_list or len(p.rows)!=6:raise ValueError('missing or duplicate timetable')
 row={'source':'moscow-cathedral','city':'moscow','date':expected_day}
 prev=''
 for i,(label,value) in enumerate(p.rows):
  if LABELS.get(label)!=KEYS[i] or not re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',value) or value<=prev:raise ValueError('invalid label/time/order')
  row[KEYS[i]]=value;prev=value
 return {'source':URL,'dateVerified':expected_day,'observedAt':now.astimezone(dt.timezone.utc).isoformat(),'dateEvidence':'Fresh HTTP Date and Last-Modified on non-cacheable primary current-day page. No explicit date is printed beside the six times. Observed-day snapshot only.','responseStamps':stamps,'coverage':'Only observed day; not a complete calendar.','rows':[row]}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--expected-date');ap.add_argument('--out',type=Path);args=ap.parse_args()
 now=dt.datetime.now(dt.timezone.utc);day=args.expected_date or now.astimezone(TZ).date().isoformat()
 req=urllib.request.Request(URL,headers={'User-Agent':'Kunmusliman public daily schedule verification','Cache-Control':'no-cache','Pragma':'no-cache'})
 with urllib.request.urlopen(req,timeout=12) as res:
  if res.status!=200 or res.geturl()!=URL:raise ValueError('unexpected source URL/status')
  body=res.read(1000001)
  if len(body)>1000000:raise ValueError('unexpected response length')
  observed=dt.datetime.now(dt.timezone.utc)
  result=parse(body.decode('utf-8'),res.headers,observed,day)
 output=json.dumps(result,ensure_ascii=False,indent=2)+'\n'
 if args.out:
  tmp=args.out.with_suffix('.tmp');tmp.write_text(output);tmp.replace(args.out)
 else:print(output,end='')
if __name__=='__main__':main()
