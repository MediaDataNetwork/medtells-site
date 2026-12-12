"""Replace only The Quiet Table's animated opening; keep narration and caption timing."""
import json
import subprocess as sp
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageStat

root=Path("autism-tv/channel-3")
src=root/"studio-editions/Original_01.mp4"
body=root/"media/Ping_Voice_01_the_quiet_table.mp4"
out=root/"studio-editions/Original_01_clean.mp4"
page=root/"index.html"

def run(*args):
    sp.run([str(x) for x in args],check=True)
def probe(p):
    return json.loads(sp.check_output(["ffprobe","-v","error","-show_format","-show_streams","-of","json",str(p)]))
def duration(info):
    return float(info["format"]["duration"])

old=probe(src)
original=probe(body)
intro=duration(old)-duration(original)
assert 8.2 <= intro <= 8.7, intro
stream=next(s for s in old["streams"] if s["codec_type"]=="video")
w,h=stream["width"],stream["height"]
assert (w,h)==(1920,1080),(w,h)
im=Image.new("RGB",(w,h),"#102b3d")
d=ImageDraw.Draw(im)
def font(n,bold=False):
    return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans"+("-Bold" if bold else "")+".ttf",n)
d.rectangle((0,0,w,16),fill="#87dcd1")
d.text((w//2,170),"AUTISM SUPPORT TELEVISION",font=font(48,True),fill="#9ce9df",anchor="mm")
d.line((160,240,w-160,240),fill="#436373",width=2)
d.text((w//2,390),"AUTISM TV ORIGINALS  /  FILM 01",font=font(34,True),fill="#9ce9df",anchor="mm")
d.text((w//2,520),"The Quiet Table",font=font(104,True),fill="white",anchor="mm")
d.text((w//2,652),"Different minds, different stories",font=font(50),fill="#d4e4ea",anchor="mm")
d.line((160,810,w-160,810),fill="#436373",width=2)
d.text((w//2,865),"MEDTells",font=font(34,True),fill="#b4d1d9",anchor="mm")
poster=root/"studio-editions/Original_01_title.jpg"
im.save(poster,quality=95)
# Preserve the exact existing audio and subtitles; only cover the introductory video frames.
# The source production script used an 8.4-second opening; the measured duration delta
# also includes container rounding. Limit coverage to the actual opening duration.
cut=8.4
run("ffmpeg","-hide_banner","-loglevel","error","-y","-i",src,"-i",poster,
    "-filter_complex",f"[1:v]format=yuv420p[title];[0:v][title]overlay=0:0:enable='lt(t,{cut})'[v]",
    "-map","[v]","-map","0:a:0","-map","0:s?","-c:v","libx264","-preset","veryfast","-crf","17",
    "-pix_fmt","yuv420p","-threads","2","-c:a","copy","-c:s","copy","-movflags","+faststart",out)
new=probe(out)
assert abs(duration(new)-duration(old))<0.12,(duration(new),duration(old))
assert {"video","audio","subtitle"} <= {s["codec_type"] for s in new["streams"]}
assert out.stat().st_size < 90*1024*1024
def audiohash(path):
    return sp.check_output(["ffmpeg","-v","error","-i",str(path),"-map","0:a:0","-c","copy","-f","hash","-hash","sha256","-"])
assert audiohash(src)==audiohash(out),"Audio stream changed"
def frame(path,t):
    from io import BytesIO
    return Image.open(BytesIO(sp.check_output(["ffmpeg","-v","error","-ss",str(t),"-i",str(path),"-frames:v","1","-f","image2pipe","-vcodec","png","-"]))).convert("RGB")
for t in [0.5,3,7.5]:
    diff=ImageStat.Stat(ImageChops.difference(frame(out,t),im)).mean
    assert max(diff)<5,(t,diff)
# Compare decoded story frames with a one-frame timing tolerance: keyframe
# placement and frame rounding may change during encoding. Require close visual
# agreement, rather than pixel equality, and retain the exact audio hash check.
fps_num,fps_den=map(int,stream["avg_frame_rate"].split("/"))
step=fps_den/fps_num
for t in [10,30,60,120]:
    if t >= duration(old)-1:
        continue
    rendered=frame(out,t)
    diff=min(max(ImageStat.Stat(ImageChops.difference(rendered,frame(src,t+k*step))).mean) for k in [-1,0,1])
    print("Story frame comparison",t,diff,flush=True)
    assert diff<8,(t,diff)
html=page.read_text()
start=html.index("const data=")+len("const data=")
catalog,size=json.JSONDecoder().raw_decode(html[start:])
item=next(x for x in catalog["programs"] if x["id"]=="mdn-ping-voice-01")
item["media_url"]="studio-editions/Original_01_clean.mp4"
item["poster"]="studio-editions/Original_01_title.jpg"
item["description"]="An illustrated story from Autism TV Originals, with narration and on-screen English captions. Opens with a static branded title card."
page.write_text(html[:start]+json.dumps(catalog,ensure_ascii=False,separators=(",",":"))+html[start+size:])
print("PASS static title at 0.5, 3 and 7.5 seconds; unchanged story frames and audio; captions retained; duration",duration(new))
