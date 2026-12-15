#!/usr/bin/env python3
"""Read-only link audit. No third-party media downloads; no production writes."""
import concurrent.futures as cf, collections, html, json, re, threading, time, unicodedata
import urllib.parse as up, urllib.request as ur, urllib.error as ue
from pathlib import Path
from html.parser import HTMLParser
catalog=json.loads(Path('tv/free-programs/programs.json').read_text())
rows=catalog['programs']
hosts={'www.loc.gov','www.nps.gov','science.nasa.gov','svs.gsfc.nasa.gov','www.si.edu','naturalhistory.si.edu','www.cdc.gov','www.nia.nih.gov','consumer.ftc.gov','www.youtube.com','www.archives.gov','unwritten-record.blogs.archives.gov'}
limits={h:threading.Semaphore(3) for h in hosts}
class Meta(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.title=[]; self.h1=[]; self.part=None; self.og=''; self.player=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ('title','h1'): self.part=tag
        if tag=='meta' and a.get('property','').lower()=='og:title':self.og=a.get('content','')
        if tag=='video' or (tag=='iframe' and re.search(r'youtube|vimeo|player',a.get('src',''),re.I)):self.player=True
    def handle_endtag(self,tag):
        if tag==self.part:self.part=None
    def handle_data(self,data):
        if self.part=='title':self.title.append(data)
        if self.part=='h1':self.h1.append(data)
class SafeRedirect(ur.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        u=up.urlsplit(newurl)
        if u.scheme!='https' or u.username or u.password or u.hostname not in hosts: raise ValueError('redirect outside approved provider set: '+str(u.hostname))
        return super().redirect_request(req,fp,code,msg,headers,newurl)
opener=ur.build_opener(SafeRedirect())
def check(url):
    u=up.urlsplit(url)
    if u.scheme!='https' or u.hostname not in hosts or u.username or u.password:return {'status':'invalid','http':0,'title':'','detail':'URL not allowlisted'}
    with limits[u.hostname]:
        target=url
        if u.hostname=='www.youtube.com' and u.path=='/watch':
            target='https://www.youtube.com/oembed?'+up.urlencode({'url':url,'format':'json'})
        req=ur.Request(target,headers={'User-Agent':'Mozilla/5.0 (compatible; MEDTellsCatalogLinkAudit/1.0)','Accept':'text/html,application/json;q=0.9,*/*;q=0.1','Accept-Encoding':'identity'})
        try:
            with opener.open(req,timeout=12) as r:
                ct=r.headers.get('Content-Type','').lower();final=r.geturl();code=r.status
                if not any(x in ct for x in ('text/','json','xml')):return {'status':'non_html','http':code,'title':'','detail':ct,'final':final}
                raw=r.read(524288);s=raw.decode('utf-8','replace')
                if '/oembed?' in target:
                    try:
                        j=json.loads(s);title=j.get('title','')
                        return {'status':'reachable' if title else 'review','http':code,'title':title,'detail':'YouTube oEmbed metadata only; playback not tested','final':url}
                    except Exception:return {'status':'review','http':code,'title':'','detail':'oEmbed did not return metadata','final':url}
                meta=Meta()
                try:meta.feed(s)
                except Exception:pass
                title=' '.join((meta.og or ' '.join(meta.h1) or ' '.join(meta.title)).split())[:240]
                low=title.lower()
                blocked=re.search(r'just a moment|access denied|attention required|verify you are human|captcha|request blocked',low)
                missing=re.search(r'page not found|404 not found|file not found|resource not found|video not found',low)
                state='blocked' if blocked else 'missing' if missing else 'reachable' if title else 'review'
                return {'status':state,'http':code,'title':title,'detail':'HTML video/player marker detected' if meta.player else 'page response only; playback untested','final':final}
        except ue.HTTPError as e:
            status='missing' if e.code in (404,410) else 'blocked' if e.code in (401,403,429,451) else 'error'
            return {'status':status,'http':e.code,'title':'','detail':str(e.reason)[:120]}
        except Exception as e:return {'status':'error','http':0,'title':'','detail':str(e)[:150]}
stop={'a','an','the','of','in','and','for','to','from','by','at','on','with','is','how','watch','film','video','collection','series','park','national','library','congress','nasa','smithsonian','history','documentary','narrated','virtual','tour','episode','episodes','official'}
def tokens(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    return {w for w in re.findall(r'[a-z0-9]+',s) if w not in stop and (len(w)>2 or w.isdigit())}
def match(wanted,actual):
    a,b=tokens(wanted),tokens(actual)
    if not a or not b:return 'review'
    common=a&b
    return 'plausible' if len(common)>=min(2,len(a)) and len(common)/len(a)>=.3 else 'review'
urls=list(dict.fromkeys(u for p in rows for u in (p['url'],p['source'])))
print(f'Checking {len(rows)} listings; {len(urls)} unique viewing/evidence URLs',flush=True)
with cf.ThreadPoolExecutor(max_workers=12) as ex: results=dict(zip(urls,ex.map(check,urls)))
report=[]
for p in rows:
    v,s=results[p['url']],results[p['source']]
    title_match=match(p['title'],v['title']) if v['status']=='reachable' else 'unverified'
    report.append({'id':p['id'],'expected':p['title'],'url':p['url'],'view':v,'source_url':p['source'],'source':s,'title_match':title_match,'rights_status':p.get('historyStatus','link-only')})
    print('AUDIT '+json.dumps({'id':p['id'],'status':v['status'],'http':v['http'],'title_match':title_match,'title':v['title'],'source':s['status'],'detail':v['detail']},ensure_ascii=False),flush=True)
summary={'listings':len(rows),'unique_urls':len(urls),'view_status':dict(collections.Counter(r['view']['status'] for r in report)),'title_status':dict(collections.Counter(r['title_match'] for r in report)),'source_status':dict(collections.Counter(r['source']['status'] for r in report))}
Path('/tmp/medtells-external-audit.json').write_text(json.dumps({'summary':summary,'results':report},indent=2,ensure_ascii=False))
print('AUDIT_SUMMARY '+json.dumps(summary),flush=True)
print('HTTP/metadata checks do not prove full video playback or copyright clearance. Blocked/timeouts are not verified failures.',flush=True)
