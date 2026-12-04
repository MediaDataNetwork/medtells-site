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
