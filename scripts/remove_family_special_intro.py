"""Remove the 11.8-second presenter opening from the family special only."""
from pathlib import Path
import json,re,subprocess as sp
root=Path('autism-tv/channel-3')
assets=root/'studio-editions'
source=assets/'special.mp4'
out=assets/'special_no_intro.mp4'
cut=11.8
def probe(p):
    return json.loads(sp.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(p)]))
def duration(p):
    return float(probe(p)['format']['duration'])
def ms(s):
    h,m,sec=s.split(':')
    return round((int(h)*3600+int(m)*60+float(sec))*1000)
def stamp(n):
    return f'{n//3600000:02d}:{n//60000%60:02d}:{n//1000%60:02d}.{n%1000:03d}'
vtt=(assets/'special.vtt').read_text()
pattern=r'(\d\d:\d\d:\d\d\.\d+) --> (\d\d:\d\d:\d\d\.\d+)[^\n]*\n(.+?)(?:\n\s*\n|\Z)'
cues=[]
for a,b,text in re.findall(pattern,vtt,re.S):
    a,b=ms(a)-11800,ms(b)-11800
    if b>0:
        cues.append((max(0,a),b,text.strip()))
assert len(cues)>20 and cues[-1][1] > 1300000
captions=assets/'special_no_intro.vtt'
captions.write_text('WEBVTT\n\n'+'\n\n'.join(f'{stamp(a)} --> {stamp(b)}\n{t}' for a,b,t in cues)+'\n')
assert 1438 < duration(source) < 1442
sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss',str(cut),'-i',str(source),'-i',str(captions),'-map','0:v:0','-map','0:a:0','-map','1:0','-c:v','libx264','-preset','veryfast','-crf','20','-threads','2','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-c:s','mov_text','-metadata:s:s:0','language=eng','-movflags','+faststart',str(out)],check=True)
assert abs(duration(out)-(duration(source)-cut))<0.35
assert {'audio','video','subtitle'} <= {s['codec_type'] for s in probe(out)['streams']}
assert out.stat().st_size < 90*1024*1024
# Compare the new beginning to the original after the cut; reject a wrong start.
def frame(p,t):
    return sp.check_output(['ffmpeg','-v','error','-ss',str(t),'-i',str(p),'-frames:v','1','-vf','scale=160:90','-pix_fmt','rgb24','-f','rawvideo','-'])
for t in [0.5,2,5,15]:
    a,b=frame(out,t),frame(source,t+cut)
    assert len(a)==len(b)==160*90*3
    assert sum(abs(x-y) for x,y in zip(a,b))/len(a)<10,t
page=root/'index.html'
html=page.read_text()
start=html.index('const data=')+len('const data=')
cat,n=json.JSONDecoder().raw_decode(html[start:])
p=next(p for p in cat['programs'] if p['id']=='astv-family-special')
p.update(media_url='studio-editions/special_no_intro.mp4',captions_url='studio-editions/special_no_intro.vtt',description='Approximately 24-minute Autism Support Television family support special with Season One excerpts and information about the proposed family sponsorship fund. Starts directly with the program.')
html=html[:start]+json.dumps(cat,ensure_ascii=False,separators=(',',':'))+html[start+n:]
html=html.replace('href="studio-editions/special.mp4"','href="studio-editions/special_no_intro.mp4"')
page.write_text(html)
print('PASS family special begins after 11.8 seconds; duration',duration(out),'captions',len(cues))
