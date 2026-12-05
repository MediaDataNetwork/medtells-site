import pathlib,re,subprocess,tempfile,textwrap,json,math
import numpy as np
import soundfile as sf
from PIL import Image,ImageDraw,ImageFont
from kokoro import KPipeline

root=pathlib.Path('.')
pipe=KPipeline(lang_code='a',device='cpu')
sr=24000
def run(*args):
    subprocess.run(list(map(str,args)),check=True)
def secs(t):
    return sum(float(x)*60**i for i,x in enumerate(reversed(t.split(':'))))
def stamp(t):
    m=round(t*1000)
    return f'{m//3600000:02d}:{m//60000%60:02d}:{m//1000%60:02d}.{m%1000:03d}'
def astamp(t):
    m=round(t*100)
    return f'{m//360000}:{m//6000%60:02d}:{m//100%60:02d}.{m%100:02d}'
def chunks(s):
    # Speak complete sentences where possible; cap very long passages at clause boundaries.
    return [x.strip() for x in re.split(r'(?<=[.!?])\s+(?=[A-Z])',s) if x.strip()]
def duration(p):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(p)]))
def ass_escape(s):
    return s.replace('\\','／').replace('{','(').replace('}',')')
durations=[]
for n in range(2,13):
    prefix=f'ASTV_S01E{n:02d}'
    original=root/(prefix+'_REVIEW.mp4')
    vtt=root/(prefix+'_en-US.vtt')
    transcript=root/(prefix+'_transcript.txt')
    old=[(secs(a),secs(b)) for a,b in re.findall(r'(\d\d:\d\d:\d\d\.\d+) --> (\d\d:\d\d:\d\d\.\d+)',vtt.read_text())]
    starts=[0.0]+[old[i][0] for i in range(1,len(old)) if old[i][0]-old[i-1][1]>.4]
    sections=re.split(r'\n\s*\n',transcript.read_text().strip())[1:]
    assert len(sections)==len(starts)==5,(n,len(sections),starts)
    print('Rendering neural narration:',prefix,flush=True)
    with tempfile.TemporaryDirectory() as td:
        temp=pathlib.Path(td); parts=[]; all_vtt=['WEBVTT','']; offset=0
        for i,section in enumerate(sections):
            heading,body=section.split('\n',1)
            png=temp/f'frame{i}.png'
            run('ffmpeg','-y','-loglevel','error','-ss',str(starts[i]+0.2),'-i',original,'-frames:v','1',png)
            im=Image.open(png).convert('RGB')
            assert im.size==(960,540),im.size
            d=ImageDraw.Draw(im)
            d.rectangle((0,420,960,539),fill='#0b1821')
            d.text((24,525),'REVIEW EDITION  •  FICTIONAL ILLUSTRATIONS  •  EDUCATIONAL CONTENT',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',11),fill='#acc2c8',anchor='ls')
            im.save(png)
            arrays=[]; cues=[]; pos=0
            for sentence in chunks(body.replace('\n',' ')):
                # Use a consistent warm US female neural narrator.
                result=[np.asarray(a,dtype=np.float32) for _,_,a in pipe(sentence,voice='af_heart',speed=0.96) if a is not None]
                assert result,(n,i,sentence)
                a=np.concatenate(result)
                assert np.isfinite(a).all() and np.max(np.abs(a))>1e-5
                # Keep playback at natural speed and derive caption times from generated audio.
                start=pos/sr
                words=sentence.split()
                count=max(1,math.ceil(len(words)/15))
                for k in range(count):
                    lo=round(k*len(words)/count);hi=round((k+1)*len(words)/count)
                    cue=' '.join(words[lo:hi])
                    cues.append((start+len(a)*lo/len(words)/sr,start+len(a)*hi/len(words)/sr,cue))
                arrays.extend([a,np.zeros(round(sr*.25),dtype=np.float32)])
                pos+=len(a)+round(sr*.25)
            arrays.append(np.zeros(round(sr*.5),dtype=np.float32))
            audio=np.concatenate(arrays)
            # Pad to frame boundary, keeping cue/segment offsets exact.
            samples_per_frame=sr//5
            audio=np.pad(audio,(0,(-len(audio))%samples_per_frame))
            length=len(audio)/sr
            wav=temp/f'chapter{i}.wav';sf.write(wav,audio,sr)
            ass=temp/f'chapter{i}.ass'
            lines=['[Script Info]','ScriptType: v4.00+','PlayResX: 960','PlayResY: 540','[V4+ Styles]','Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding','Style: Caption,DejaVu Sans,23,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,3,1,0,2,28,28,35,1','[Events]','Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text']
            for a,b,t in cues:
                wrapped=r'\N'.join(textwrap.wrap(ass_escape(t),width=65))
                lines.append(f'Dialogue: 0,{astamp(a)},{astamp(b)},Caption,,0,0,0,,{wrapped}')
                all_vtt.extend([f'{stamp(offset+a)} --> {stamp(offset+b)}',t,''])
            ass.write_text('\n'.join(lines),encoding='utf-8')
            part=temp/f'chapter{i}.mp4'
            run('ffmpeg','-y','-loglevel','error','-loop','1','-framerate','5','-i',png,'-i',wav,'-vf',f'ass={ass}','-t',f'{length:.3f}','-c:v','libx264','-preset','veryfast','-crf','23','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-ar','48000','-ac','1','-movflags','+faststart',part)
            parts.append(part);offset+=duration(part)
        manifest=temp/'concat.txt';manifest.write_text('\n'.join("file '"+str(p)+"'" for p in parts))
        output=temp/'replacement.mp4'
        run('ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',manifest,'-c','copy','-movflags','+faststart',output)
        info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type:format=duration','-of','json',str(output)]))
        assert {'video','audio'}<={s['codec_type'] for s in info['streams']}
        assert output.stat().st_size<95*1024*1024
        t=round(float(info['format']['duration']))
        durations.append(f'{t//60}:{t%60:02d}')
        original.write_bytes(output.read_bytes())
        vtt.write_text('\n'.join(all_vtt),encoding='utf-8')
        print('Verified',prefix,t,original.stat().st_size,flush=True)
page=root/'autism-tv/channel-3/index.html'
html=page.read_text()
html,count=re.subn(r'const times=\["5:40",[^\]]+\];','const times='+json.dumps(['5:40']+durations)+';',html,count=1)
assert count==1
html=html.replace('temporary synthetic narration and draft captions','neural synthetic narration (original pilot voice retained in Episode 1) and English captions').replace('Review edition: draft English captions are available using the player controls.','Review edition: English captions are included on screen in episodes 2–12. Optional caption track is available in the player controls.').replace('· Draft English captions.','· English captions.')
page.write_text(html,encoding='utf-8')
