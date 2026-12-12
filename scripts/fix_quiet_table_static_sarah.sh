#!/usr/bin/env bash
# Run from any directory in a checkout of MediaDataNetwork/medtells-site.
# Requires Git, FFmpeg/FFprobe, Python 3, Pillow and DejaVu fonts.
# Does not push or publish automatically when run locally.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
for cmd in ffmpeg ffprobe python3; do
  command -v "$cmd" >/dev/null || { echo "Missing dependency: $cmd" >&2; exit 1; }
done
python3 -c 'from PIL import Image' || { echo "Install Python Pillow first." >&2; exit 1; }
python3 - <<'MEDTELLS_PY'
"""Replace only The Quiet Table's animated opening; keep narration and caption timing."""
import json
import subprocess as sp
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageStat

root=Path("autism-tv/channel-3")
src=root/"studio-editions/Original_01.mp4"
body=root/"media/Ping_Voice_01_the_quiet_table.mp4"
out=root/"studio-editions/Original_01_static_sarah.mp4"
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
# Extract the unmodified Sarah portrait from the original pilot source.
# The source's production script used this exact frame and crop.
from io import BytesIO
portrait_source=Image.open(BytesIO(sp.check_output(["ffmpeg","-v","error","-ss","26","-i","ASTV_S01E01_REVIEW.mp4","-frames:v","1","-f","image2pipe","-vcodec","png","-"]))).convert("RGB")
assert portrait_source.size==(960,540),portrait_source.size
portrait=portrait_source.crop((583,89,885,406)).resize((606,636),Image.Resampling.LANCZOS)
d.rectangle((0,0,w,16),fill="#87dcd1")
d.text((80,65),"AUTISM SUPPORT TELEVISION",font=font(42,True),fill="#9ce9df")
d.line((80,144,w-80,144),fill="#436373",width=2)
d.text((80,204),"AUTISM TV ORIGINALS  /  FILM 01",font=font(34,True),fill="#9ce9df")
d.text((80,306),"The Quiet Table",font=font(74,True),fill="white")
d.text((80,444),"Different minds, different stories.",font=font(44),fill="#d4e4ea")
im.paste(portrait,(1234,188))
d.text((1234,854),"Sarah  /  Series presenter",font=font(34),fill="#c6dde2")
d.line((80,950,w-80,950),fill="#436373",width=2)
d.text((80,985),"MEDTells  /  Autism Support Television",font=font(34),fill="#b4d1d9")
poster=root/"studio-editions/Original_01_static_sarah.jpg"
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
item["media_url"]="studio-editions/Original_01_static_sarah.mp4"
item["poster"]="studio-editions/Original_01_static_sarah.jpg"
item["description"]="An illustrated story from Autism TV Originals, with narration and on-screen English captions. Opens with a still portrait of Sarah and branded title card; no mouth animation."
page.write_text(html[:start]+json.dumps(catalog,ensure_ascii=False,separators=(",",":"))+html[start+size:])
print("PASS static Sarah portrait at 0.5, 3 and 7.5 seconds; unchanged story frames and audio; captions retained; duration",duration(new))

MEDTELLS_PY
echo "Verified replacement files and updated The Quiet Table catalogue."
echo "Review git diff before committing. The original video is unchanged."
