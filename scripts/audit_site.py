#!/usr/bin/env python3
"""Static public-site route and media audit. Does not make network requests."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import re, json, sys
root=Path(__file__).resolve().parents[1]
class Links(HTMLParser):
    def __init__(self):
        super().__init__();self.urls=[]
    def handle_starttag(self,tag,attrs):
        self.urls.extend(v for k,v in attrs if k in ('href','src','poster','data-src','data-fallback') and v)
errors=[]; external=set(); checked=0
def check(source, url):
    global checked
    url=url.replace('{{ site.baseurl }}','').strip()
    if not url or url.startswith('#') or any(x in url for x in ('${','{{','{%')): return
    p=urlsplit(url)
    if p.scheme or p.netloc:
        if p.scheme in ('http','https'): external.add(url)
        return
    if not p.path: return
    # Customer shell paths resolve inside the protected Worker, not GitHub Pages.
    if source == root/'marketing-controller/customer.html' and p.path.startswith('/'):
        checked+=1
        backend=root/'backend/marketing'
        worker=(backend/'worker.mjs').read_text(encoding='utf-8')
        customer=(backend/'customer.mjs').read_text(encoding='utf-8')
        routes={'/':'index.html','/customer/':'customer.html','/customer/client.js':'customer.js','/customer/style.css':'customer.css'}
        target=routes.get(p.path)
        dispatch="if(url.pathname.startsWith('/customer/'))return customerRoute(request,env)" in worker
        if p.path=='/':
            mapped="env.ASSETS.fetch(url.pathname==='/'?new Request(origin+'/index.html'):request)" in worker
        elif p.path=='/customer/':
            # The customer HTML route now checks commercial readiness before
            # serving the page. Confirm the GET dispatch, fail-closed guard,
            # and asset mapping together rather than requiring a one-line return.
            route=re.search(r"if\(req\.method==='GET'&&\(path==='/customer/'\|\|path==='/customer-admin/'\)\)\{(.*?)\n\s*\}",customer,re.S)
            mapped=bool(route and "if(!await commercialReady(env.DB))return reply(503," in route.group(1) and "return await asset(env,'/customer.html',admin);" in route.group(1))
        else:
            mapped="['/customer/client.js','/customer/style.css'].includes(path))return await asset(env,path.endsWith('.js')?'/customer.js':'/customer.css')" in customer
        if not (target and dispatch and mapped and (source.parent/target).is_file()):
            errors.append((str(source.relative_to(root)),url))
        return
    # This sign-in document is served from the protected Worker's own origin.
    if source == root/'marketing-controller/signin.html' and p.path.startswith('/'):
        checked+=1
        backend=root/'backend/marketing'
        worker=(backend/'worker.mjs').read_text(encoding='utf-8')
        if p.path=='/sso/start':
            handler=(backend/'owner-sso.mjs').read_text(encoding='utf-8')
            if not (re.search(r"\[[^\]]*'/sso/start'[^\]]*\]\.includes\(url\.pathname\)\)return ownerSSO\(",worker)
                    and "if(u.pathname==='/sso/start')" in handler):
                errors.append((str(source.relative_to(root)),url))
        else:
            asset=source.parent/unquote(p.path.lstrip('/'))
            if not (asset.is_file() and any(repr(p.path) in line for line in worker.splitlines() if 'const publicAsset=' in line)):
                errors.append((str(source.relative_to(root)),url))
        return
    dest=(root/unquote(p.path.lstrip('/'))) if p.path.startswith('/') else (source.parent/unquote(p.path))
    checked+=1
    if not dest.is_file() and not (dest/'index.html').is_file(): errors.append((str(source.relative_to(root)),url))
for source in root.rglob('*.html'):
    if any(part.startswith('.') or part=='node_modules' for part in source.relative_to(root).parts): continue
    parser=Links();parser.feed(source.read_text(encoding='utf-8')); 
    for url in parser.urls: check(source,url)
    if source.as_posix().endswith('/autism-tv/channel-3/index.html'):
        for url in re.findall(r'"(?:media_url|captions_url|transcript_url|poster)"\s*:\s*"([^"]+)"', source.read_text()): check(source,url)
manifest=root/'autism-hub/manifest.webmanifest'
data=json.loads(manifest.read_text())
for url in [data['start_url'],*(x['src'] for x in data['icons'])]: check(manifest,url)
for source,url in errors: print('MISSING',source,url)
print(f'{checked} local destinations; {len(errors)} missing; {len(external)} external URLs need live verification.')
sys.exit(bool(errors))
