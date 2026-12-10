"""Install rendered media and update the matching catalogue entries together."""
import json
import re
import shutil
from pathlib import Path

site = Path('site')
channel = site / 'autism-tv/channel-3/index.html'
assets = channel.parent / 'studio-editions'
assets.mkdir(exist_ok=True)
html = channel.read_text()
for show in sorted(Path('shows').iterdir()):
    for ext in ['mp4', 'vtt']:
        shutil.copyfile(show / f'{show.name}.{ext}', assets / f'{show.name}.{ext}')
for name, source in [('special.mp4', 'exports/Autism_Family_Support_Special.mp4'),
                     ('promo.mp4', 'exports/Autism_Family_Support_Promo.mp4'),
                     ('special.vtt', 'special.vtt'), ('promo.vtt', 'promo.vtt')]:
    shutil.copyfile(source, assets / name)
catalog_s = html.index('const data=') + len('const data=')
catalog, size = json.JSONDecoder().raw_decode(html[catalog_s:])
for p in catalog['programs']:
    if p['id'].startswith('mdn-ping-voice-'):
        code = p['id'][-2:]
        p['media_url'] = f'studio-editions/Original_{code}.mp4'
        p['captions_url'] = f'studio-editions/Original_{code}.vtt'
        p['description'] += ' Includes Sarah’s animated studio introduction.'
catalog['programs'] = [p for p in catalog['programs'] if p['id'] != 'astv-family-special']
catalog['programs'].insert(0, dict(id='astv-family-special',channel='entertainment',title='A Place for Every Family',description='24-minute Autism Support Television family support special with Sarah’s animated opening, Season One excerpts and information about the proposed family sponsorship fund.',media_url='studio-editions/special.mp4',captions_url='studio-editions/special.vtt',silent=0))
html = html[:catalog_s] + json.dumps(catalog,ensure_ascii=False,separators=(',',':')) + html[catalog_s+size:]
html = html.replace("media_url:prefix+'_REVIEW.mp4',captions_url:prefix+'_en-US.vtt'", "media_url:'studio-editions/S01E'+n+'.mp4',captions_url:'studio-editions/S01E'+n+'.vtt'")
html = html.replace('Condensed review edition · ', 'Animated Sarah introduction and condensed review edition · ')
def bump(m):
    times=json.loads(m[1]); vals=[]
    for t in times:
        mm,ss=map(int,t.split(':'));v=mm*60+ss+8;vals.append(f'{v//60}:{v%60:02}')
    return 'const times='+json.dumps(vals)+';'
if 'data-family-special' not in html:
    html=re.sub(r'const times=(\[.*?\]);',bump,html,count=1)
    marker='<h2>Channel 03'
    pos=html.index('</h2>',html.lower().index('channel 03 · narrated shows'))+5
    html=html[:pos]+'<p data-family-special><strong>A Place for Every Family</strong> · 24-minute family support special. <a href="studio-editions/special.mp4">Watch special</a> · <a href="studio-editions/promo.mp4">30-second preview</a> · <a href="/autism-family-support/">Donate to Support Autism</a></p>'+html[pos:]
assert 'studio-editions/S01E' in html and html.count('data-family-special')==1
channel.write_text(html)
