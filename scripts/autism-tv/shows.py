from make import *
from concurrent.futures import ThreadPoolExecutor
titles=json.loads(re.search(r'const titles=(\[.*?\]);',Path('channel.html').read_text()).group(1))
flist=sorted(Path('.').glob('ASTV*REVIEW.mp4'))+sorted(Path('.').glob('Ping*.mp4'))
def build(arg):
 i,src=arg;series=i<12;n=i+1 if series else i-11;title=titles[i] if series else ' '.join(src.stem.split('_')[3:]).title()
 key=('S01E' if series else 'Original_')+f'{n:02}';path=Path('shows')/key;path.mkdir(exist_ok=True);o=str(path/'opening.mp4')
 drawclip(o,('Season one   /   Episode %02d'%n if series else 'Autism TV Originals   /   Film %02d'%n,title,'Understanding Autism' if series else 'Different minds, different stories.'),'tag.wav',8.4,15)
 w,h,fps,tb,rate,profile=(960,540,5,10240,48000,'baseline') if series else (1920,1080,24,12288,24000,'high')
 # Keep the short opening speech smooth; the source and the tag share a video timescale.
 ff('-i',o,'-vf',f'scale={w}:{h},fps=25' if series else f'scale={w}:{h},fps=24','-threads','2','-c:v','libx264','-profile:v',profile,'-preset','veryfast','-pix_fmt','yuv420p','-video_track_timescale',str(tb),'-c:a','aac','-ar',str(rate),'-ac','1',path/'tag.mp4')
 ls=path/'join.txt';ls.write_text("file 'tag.mp4'\nfile '"+str(src.absolute())+"'\n")
 out=path/(key+'.mp4')
 ff('-f','concat','-safe','0','-i',ls,'-c:v','copy','-c:a','aac','-ar',str(rate),'-movflags','+faststart',out)
 offset=dur(path/'tag.mp4'); cc=[(0,6,'Understanding autism, supporting families, and building a better future together.'),(6,8.25,'Everyone belongs.')]
 if series:cc.extend([(a+offset,b+offset,c) for a,b,c in cues(n)])
 vtt(cc,path/(key+'.vtt'))
 if series:
  ff('-i',out,'-i',path/(key+'.vtt'),'-c','copy','-c:s','mov_text','-metadata:s:s:0','language=eng','-movflags','+faststart',path/'cc.mp4');(path/'cc.mp4').replace(out)
 else:
  # Original captions are burned into the picture. Add the optional opening track.
  ff('-i',out,'-i',path/(key+'.vtt'),'-c','copy','-c:s','mov_text','-metadata:s:s:0','language=eng','-movflags','+faststart',path/'cc.mp4');(path/'cc.mp4').replace(out)
 assert abs(dur(out)-dur(src)-offset)<.2,(key,dur(out),dur(src),offset)
 ff('-v','error','-ss',str(offset-.4),'-i',out,'-t','1.6','-f','null','-')
 print(key,title,flush=True)
ff('-ss','3.4','-i','kit/Sarah_Pilot_Greeting.wav','-t','8.4','tag.wav')
with ThreadPoolExecutor(2) as ex:list(ex.map(build,enumerate(flist)))
