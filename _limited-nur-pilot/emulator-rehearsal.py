"""Loopback-only test for NR rules; uses synthetic identities and private emulator, never production."""
import urllib.request,urllib.error,urllib.parse,base64,json,time,sys
P='demo-nr-v101';BASE='http://127.0.0.1:8185/v1/projects/'+P+'/databases/(default)/documents'
ART='kun_limited_nr_art_v1';CLAIMS='kun_limited_nr_claims_v1';CONFIG='kun_limited_nr_config_v1';COUNTER='kun_limited_nr_counter_v1';ELIG='kun_limited_nr_eligibility_v1'
def enc(v):return base64.urlsafe_b64encode(json.dumps(v).encode()).decode().rstrip('=')
def fake(uid,provider='password'):
 t=int(time.time())
 return enc({'alg':'none','typ':'JWT'})+'.'+enc({'iss':'https://securetoken.google.com/'+P,'aud':P,'sub':uid,'user_id':uid,'iat':t,'exp':t+3600,'auth_time':t,'firebase':{'sign_in_provider':provider,'identities':{}}})+'.'
def fv(value):
 if isinstance(value,bool):return {'booleanValue':value}
 if isinstance(value,int):return {'integerValue':str(value)}
 if isinstance(value,str):return {'stringValue':value}
 if isinstance(value,dict):return {'mapValue':{'fields':{k:fv(v) for k,v in value.items()}}}
 raise TypeError(value)
def fields(data):return {k:fv(v) for k,v in data.items()}
def req(method,path,body=None,token=None):
 h={'Content-Type':'application/json'}
 if token:h['Authorization']='Bearer '+token
 r=urllib.request.Request(BASE+path,method=method,headers=h,data=json.dumps(body).encode() if body is not None else None)
 try:
  with urllib.request.urlopen(r,timeout=100) as x:return x.status,json.loads(x.read() or '{}')
 except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or '{}')
def create(col,key,data,token,typed=False):return req('POST','/'+col+'?documentId='+urllib.parse.quote(key),{'fields':data if typed else fields(data)},token)
def doc(col,key,t):return req('GET','/'+col+'/'+key,token=t)
def update(col,key,data,t):return req('PATCH','/'+col+'/'+key+'?'+urllib.parse.urlencode([('updateMask.fieldPaths',k) for k in data]),{'fields':fields(data)},t)
checks=[]
def ck(label,result,statuses):
 s,r=result
 if s not in statuses:print('FAIL',label,s,str(r)[:400]);raise SystemExit(1)
 checks.append(label);print('PASS',label,s,flush=True);return r
if __name__=='__main__':
 owner='owner' # emulator-only privileged sentinel, prohibited outside loopback
 alice=fake('alice');bob=fake('bob');guest=fake('guest','anonymous')
 rec=fields({'series':'second','serial':1,'unpacked':False,'engraving':''});rec['claimedAt']={'timestampValue':'2026-01-01T00:00:00Z'}
 ck('missing claim readable by owner only',doc(CLAIMS,'alice',alice),[404])
 ck('server seeds disabled config',create(CONFIG,'second',{'enabled':False,'artReady':False,'revision':1},owner),[200])
 ck('server seeds counter',create(COUNTER,'second',{'issued':0},owner),[200])
 ck('server seeds verified eligibility',create(ELIG,'alice',{'qualified':True,'revision':1,'uid':'alice'},owner),[200])
 ck('server seeds private art',create(ART,'manifest',{'series':'second','uid':'bob'},owner),[200])
 ck('unowned cannot read artwork',doc(ART,'manifest',alice),[403])
 ck('unrelated fallback uid cannot read artwork',doc(ART,'manifest',bob),[403])
 ck('anonymous cannot read artwork',doc(ART,'manifest',guest),[403])
 ck('no authenticated client receipt creation',create(CLAIMS,'alice',rec,alice,True),[403])
 ck('no guest receipt creation',create(CLAIMS,'guest',rec,guest,True),[403])
 ck('no client config read',doc(CONFIG,'second',alice),[403])
 ck('no client config enable',update(CONFIG,'second',{'enabled':True},alice),[403])
 ck('no client counter read',doc(COUNTER,'second',alice),[403])
 ck('no client counter advance',update(COUNTER,'second',{'issued':1},alice),[403])
 ck('no client self-qualification read',doc(ELIG,'alice',alice),[403])
 ck('no client self-qualification write',update(ELIG,'alice',{'qualified':True},alice),[403])
 ck('trusted server obviously reserved fixture receipt',create(CLAIMS,'alice',rec,owner,True),[200])
 ck('owner reads own receipt',doc(CLAIMS,'alice',alice),[200])
 ck('other account cannot read receipt',doc(CLAIMS,'alice',bob),[403])
 ck('guest cannot read receipt',doc(CLAIMS,'alice',guest),[403])
 ck('no receipt listing',req('GET','/'+CLAIMS,token=alice),[403])
 ck('owner reads private artwork',doc(ART,'manifest',alice),[200])
 ck('no owner art listing',req('GET','/'+ART,token=alice),[403])
 ck('other still cannot read artwork',doc(ART,'manifest',bob),[403])
 ck('no art update',update(ART,'manifest',{'series':'fake'},alice),[403])
 ck('no serial reassignment',update(CLAIMS,'alice',{'serial':2},alice),[403])
 ck('no engraving before unpacking',update(CLAIMS,'alice',{'engraving':'Ислам'},alice),[403])
 ck('owner can unpack',update(CLAIMS,'alice',{'unpacked':True},alice),[200])
 ck('no email engraving',update(CLAIMS,'alice',{'engraving':'mail@example.test'},alice),[403])
 ck('valid engraving once',update(CLAIMS,'alice',{'engraving':'Ислам'},alice),[200])
 ck('no second engraving',update(CLAIMS,'alice',{'engraving':'Другое'},alice),[403])
 ck('cannot reset unpacked',update(CLAIMS,'alice',{'unpacked':False},alice),[403])
 ck('cannot delete receipt and recycle serial',req('DELETE','/'+CLAIMS+'/alice',token=alice),[403])
 ck('server synthetic guest receipt for negative auth test',create(CLAIMS,'guest',rec,owner,True),[200])
 ck('guest denied art even if server fixture receipt exists',doc(ART,'manifest',guest),[403])
 ck('unauthenticated denied art',doc(ART,'manifest',None),[403])
 print('NR EMULATOR VERIFIED:',len(checks),'checks')
