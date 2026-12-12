#!/usr/bin/env python3
"""Apply the approved MEDTells logo, favicon and first-party app icons."""
from pathlib import Path
from PIL import Image
import hashlib, html, json, re, subprocess
root=Path(__file__).resolve().parents[1]
src=root/'assets/medtells-approved-logo.webp'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='886d6c5706f2d425f3738bb26e2ea7113c5dcc5356c9d6b5d7ea51d4fb5ba1df'
im=Image.open(src).convert('RGB')
# Use the byte-verified original design as the master, without the speckled
# matte in the background-removed preview. Preserve colors in solid areas.
def transparent(image):
    out=Image.new('RGBA',image.size)
    pixels=[]
    for r,g,b in image.getdata():
        chroma=max(r,g,b)-min(r,g,b)
        a=max(0,min(255,round((chroma-12)*255/65)))
        if a==0:
            pixels.append((0,0,0,0))
        elif a==255:
            pixels.append((r,g,b,255))
        else:
            rgb=tuple(max(0,min(255,round((c-255*(1-a/255))/(a/255)))) for c in (r,g,b))
            pixels.append((*rgb,a))
    out.putdata(pixels)
    return out
im=transparent(im)
assert im.getpixel((0,0))[3]==0
im.save(root/'assets/medtells-logo-transparent-v3.png',optimize=True)
assert im.size==(1254,1254)
symbol=im.crop((313,128,953,799))
word=im.crop((139,842,1129,1119))
resample=Image.Resampling.LANCZOS
def icon(n, ratio=.82, opaque=False):
    canvas=Image.new('RGBA',(n,n),(255,255,255,255) if opaque else (0,0,0,0))
    s=symbol.copy()
    s.thumbnail((round(n*ratio),round(n*ratio)),resample)
    canvas.alpha_composite(s,((n-s.width)//2,(n-s.height)//2))
    return canvas
def save(image,path):
    p=root/path
    p.parent.mkdir(parents=True,exist_ok=True)
    image.save(p,format='PNG',optimize=True)
save(icon(48),'assets/medtells-favicon-v3.png')
icon(64).save(root/'favicon.ico',format='ICO',sizes=[(16,16),(32,32),(48,48),(64,64)])
save(icon(192,opaque=True),'assets/medtells-apple-v3.png')
save(icon(128),'assets/medtells-symbol-v3.png')
lock=Image.new('RGBA',(480,148),(0,0,0,0))
a=symbol.copy();a.thumbnail((124,124),resample)
b=word.copy();b.thumbnail((333,130),resample)
lock.alpha_composite(a,(9,(148-a.height)//2));lock.alpha_composite(b,(139,(148-b.height)//2))
save(lock,'assets/medtells-header-v3.png')
style='/assets/medtells-brand-v3.css'
logo='/assets/medtells-header-v3.png'
mark='/assets/medtells-symbol-v3.png'
(root/style.lstrip('/')).write_text('''/* Approved MEDTells visual identity */
a.brand:has(> .mt-brand-logo),a.brand:has(> .mt-brand-symbol){display:inline-flex;align-items:center;gap:8px;flex-shrink:0;text-decoration:none}
img.mt-brand-logo{display:block!important;width:148px!important;height:auto!important;max-width:100%;max-height:52px;object-fit:contain;background:transparent!important;border-radius:5px;flex:none}
img.mt-brand-symbol{display:inline-block!important;width:40px!important;height:40px!important;object-fit:contain;background:transparent!important;border-radius:7px;flex:none;vertical-align:middle}
@media(max-width:420px){img.mt-brand-logo{width:120px!important;max-height:44px}img.mt-brand-symbol{width:34px!important;height:34px!important}}
''')
brand=re.compile(r'(<a\b[^>]*\bclass\s*=\s*["\'][^"\']*\bbrand\b[^"\']*["\'][^>]*>)([\s\S]*?)(</a>)',re.I)
logo_img=f'<img class="mt-brand-logo" src="{logo}" alt="MEDTells" width="148" height="46">'
mark_img=f'<img class="mt-brand-symbol" src="{mark}" alt="" width="40" height="40">'
def replace_brand(m):
    op,body,close=m.groups()
    if 'mt-brand-logo' in body or 'mt-brand-symbol' in body:return m[0]
    cls=re.search(r'\bclass\s*=\s*(["\'])(.*?)\1',op)
    if not cls or 'brand' not in cls[2].split():return m[0]
    plain=html.unescape(re.sub(r'<[^>]+>','',body))
    plain=re.sub(r'\s+','',plain)
    if 'medtells' not in plain.lower():return m[0]
    if re.fullmatch(r'(?:[✚+✦◆●M])?MEDTells',plain,re.I):return op+logo_img+close
    body=re.sub(r'<span\b[^>]*class=["\'][^"\']*\b(?:brand-mark|logo)\b[^"\']*["\'][^>]*>[\s\S]*?</span>','',body,flags=re.I)
    body=re.sub(r'<img\b[^>]*(?:/app/icon-192\.png|/practice360/icon\.svg|/autism-hub/icon\.svg|/mobile-apps/icon\.svg)[^>]*>','',body,flags=re.I)
    body=re.sub(r'^\s*[✚+✦◆●]\s*','',body)
    return op+mark_img+body+close
icons=re.compile(r'<link\b[^>]*\brel\s*=\s*["\'](?:shortcut icon|icon|apple-touch-icon(?:-precomposed)?)["\'][^>]*>\s*',re.I)
apps=('app','autism-hub','mobile-apps','practice360')
files=subprocess.check_output(['git','ls-files','*.html'],cwd=root,text=True).splitlines()
count=brand_count=0
for name in files:
    if name.startswith(('docs/','autism-tv/news/')):continue
    p=root/name;s=p.read_text(encoding='utf-8')
    s=re.sub(r'(medtells-(?:header|symbol|brand|favicon|apple)|icon-brand)-v2',r'\1-v3',s)
    if not re.search(r'</head>',s,re.I):continue
    s=brand.sub(replace_brand,s)
    if name=='tv/index.html':
        s=s.replace('<header class="toolbar"><strong>MEDTells <em>TV</em></strong>','<header class="toolbar"><strong>'+mark_img+' MEDTells <em>TV</em></strong>')
    if name=='autism-tv/special/index.html':
        s=s.replace('<header><strong>MEDTells TV · Autism TV Originals</strong>','<header><strong>'+mark_img+' MEDTells TV · Autism TV Originals</strong>')
    brand_count+=s.count('class="mt-brand-logo"')+s.count('class="mt-brand-symbol"')
    s=icons.sub('',s)
    app=next((a for a in apps if name.startswith(a+'/')),None)
    touch=f'/{app}/icon-brand-v3-apple.png' if app else '/assets/medtells-apple-v3.png'
    additions=f'<link rel="icon" type="image/png" sizes="48x48" href="/assets/medtells-favicon-v3.png">\n<link rel="apple-touch-icon" href="{touch}">\n'
    if style not in s:additions+=f'<link rel="stylesheet" href="{style}">\n'
    s=re.sub(r'</head>',lambda m:additions+m[0],s,count=1,flags=re.I)
    p.write_text(s,encoding='utf-8');count+=1
for app in ('autism-hub','mobile-apps'):
    p=root/app/'assets/app.js';s=p.read_text().replace('medtells-symbol-v2','medtells-symbol-v3').replace('medtells-header-v2','medtells-header-v3')
    s=brand.sub(replace_brand,s)
    assert 'mt-brand-symbol' in s,app
    p.write_text(s)
for app in apps:
    d=root/app
    for n in (192,512):save(icon(n),f'{app}/icon-brand-v3-{n}.png')
    save(icon(512,.62,opaque=True),f'{app}/icon-brand-v3-maskable.png')
    save(icon(192,opaque=True),f'{app}/icon-brand-v3-apple.png')
    if app=='app':
        for n in (192,512):save(icon(n),f'app/icon-{n}.png')
    p=d/'manifest.webmanifest';m=json.loads(p.read_text())
    m['icons']=[{'src':f'/{app}/icon-brand-v3-{n}.png','sizes':f'{n}x{n}','type':'image/png','purpose':'any'} for n in (192,512)]
    m['icons'].append({'src':f'/{app}/icon-brand-v3-maskable.png','sizes':'512x512','type':'image/png','purpose':'maskable'})
    p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
    sw=d/'sw.js';s=sw.read_text()
    s=re.sub(r'(medtells-(?:header|symbol|brand|favicon|apple)|icon-brand)-v2',r'\1-v3',s).replace('-brand-v2','-brand-v3')
    s=re.sub(r'((?:const VERSION|const CACHE)\s*=\s*["\'])([^"\']+)(["\'])',lambda m:m[1]+(m[2] if m[2].endswith('-brand-v3') else m[2]+'-brand-v3')+m[3],s,count=1)
    extras=[style,logo,mark,'/assets/medtells-favicon-v3.png']+[x['src'] for x in m['icons']]
    match=re.search(r'(?:SHELL|FILES)\s*=\s*\[',s)
    assert match,app
    if style not in s:s=s[:match.end()]+','.join(json.dumps(x) for x in extras)+','+s[match.end():]
    if app=='app':s=s.replace('cache.addAll(SHELL)','cache.addAll(SHELL.map(url=>new Request(url,{cache:"reload"})))')
    if app in ('autism-hub','mobile-apps'):s=s.replace('!u.pathname.startsWith(ROOT)||','(!u.pathname.startsWith(ROOT)&&!SHELL.includes(u.pathname))||')
    sw.write_text(s)
assert 'mt-brand-logo' in (root/'index.html').read_text()
for p in ('assets/medtells-logo-transparent-v3.png','assets/medtells-header-v3.png','assets/medtells-symbol-v3.png','assets/medtells-favicon-v3.png','app/icon-brand-v3-192.png'):
    test=Image.open(root/p).convert('RGBA'); assert test.getpixel((0,0))[3]==0,p
print('PASS true transparent alpha for website header, symbol, favicon and standard app icon')
for app in apps:
    m=json.loads((root/app/'manifest.webmanifest').read_text())
    for item in m['icons']:
        p=root/item['src'].lstrip('/');assert p.is_file();assert Image.open(p).size==tuple(map(int,item['sizes'].split('x')))
    assert 'brand-v3' in (root/app/'sw.js').read_text()
print(f'PASS {count} HTML favicon updates, {brand_count} static brand elements, two dynamic app headers, four app icon manifests')
