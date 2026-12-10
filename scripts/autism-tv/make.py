from pathlib import Path
import subprocess as sp,json,re,math,struct,io,zipfile,xml.etree.ElementTree as ET
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import map_coordinates
def run(*args): sp.run(list(map(str,args)),check=True)
def ff(*args):run('ffmpeg','-hide_banner','-loglevel','error','-y',*args)
def font(n,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/open-sans/OpenSans-'+('Bold' if b else 'Regular')+'.ttf',n)
def wr(d,s,n,w):
 a=['']
 for word in s.split():
  if d.textlength((a[-1]+' '+word).strip(),font=n)>w and a[-1]:a.append(word)
  else:a[-1]=(a[-1]+' '+word).strip()
 return a
src=Image.open('host.jpg').convert('RGB')
portrait=src.crop((583,89,885,406)).resize((604,634),Image.Resampling.LANCZOS)
# Reposition upper and lower lips around the original smile line.
def shape(op,width=1,teeth=True):
 im=np.array(portrait);y,x=np.indices(im.shape[:2]);cx=292;cy=200
 # Smile slopes upward toward the right of the reference portrait.
 xx=(x-cx)/(22*width); center=cy-.13*(x-cx)
 arch=np.maximum(0,1-xx**2);gap=op*arch
 dy=y-center;dist=abs(dy)
 delta=np.where(dy>0,gap,-gap*.33)*np.exp(-dist/13)
 yy=y-delta
 arr=np.stack([map_coordinates(im[:,:,j],[yy,x],order=1,mode='nearest') for j in range(3)],axis=-1)
 inside=(dy>-.33*gap)&(dy<gap)&(arch>0)
 arr[inside]=[79,37,36]
 if teeth: arr[inside&(dy<-.33*gap+gap*.34)]=[201,168,148]
 return Image.fromarray(arr)
poses=[portrait,shape(2),shape(5),shape(8),shape(11,.73),shape(6,.63)]
def board(label,title,body='',pose=0,footer='MEDTells  /  Autism Support Television'):
 im=Image.new('RGB',(960,540),'#102b3d');d=ImageDraw.Draw(im);d.rectangle((0,0,960,7),fill='#87dcd1')
 d.text((40,32),'AUTISM SUPPORT TELEVISION',font=font(19,1),fill='#9ce9df')
 d.line((40,72,919,72),fill='#436373',width=1)
 d.text((41,102),label.upper(),font=font(16,1),fill='#9ce9df')
 lines=wr(d,title,font(36,1),515)
 yy=153
 for ln in lines:d.text((40,yy),ln,font=font(36,1),fill='white');yy+=47
 yy+=20
 for ln in wr(d,body,font(22),500):d.text((42,yy),ln,font=font(22),fill='#d4e4ea');yy+=31
 im.paste(poses[pose].resize((303,318),Image.Resampling.LANCZOS),(617,94))
 d.text((617,427),'Sarah  /  Series presenter',font=font(17),fill='#c6dde2')
 d.line((40,475,919,475),fill='#436373')
 d.text((40,496),footer,font=font(17),fill='#b4d1d9');return im
def dur(p):return float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)]))
def stamping(t):
 t=int(round(t*1000));return '%02d:%02d:%02d.%03d'%(t//3600000,(t//60000)%60,(t//1000)%60,t%1000)
def seconds(t):
 h,m,s=t.split(':');return int(h)*3600+int(m)*60+float(s)
def cues(n):
 s=Path('ASTV_S01E%02d_en-US.vtt'%n).read_text()
 return [(seconds(a),seconds(b),' '.join(v.strip().splitlines())) for a,b,v in re.findall(r'(\d\d:\d\d:\d\d\.\d+) --> (\d\d:\d\d:\d\d\.\d+)[^\n]*\n(.+?)(?:\n\s*\n|\Z)',s,re.S)]
def vtt(C,p):Path(p).write_text('WEBVTT\n\n'+'\n\n'.join(stamping(a)+' --> '+stamping(b)+'\n'+c for a,b,c in C)+'\n')
def speech(name,text):
 Path(name+'.txt').write_text(text);ff('-f','lavfi','-i','flite=textfile='+name+'.txt:voice=slt','-ar','48000','-ac','1',name+'.wav')
def drawclip(name,info,audio,duration,fps=15):
 label,title,body=info; frames=[np.array(board(label,title,body,i)).tobytes() for i in range(6)]
 sr,x=wavfile.read(audio);x=x.astype(float);x=x/(np.max(abs(x)) or 1)
 p=sp.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','960x540','-r',str(fps),'-i','-','-i',audio,'-af','apad','-t',str(duration),'-c:v','libx264','-threads','2','-preset','ultrafast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-ac','1',name],stdin=sp.PIPE)
 for j in range(round(duration*fps)):
  block=x[int(j*sr/fps):int((j+1)*sr/fps)];v=(np.mean(block**2)**.5 if len(block) else 0)
  idx=np.digitize(v,[.013,.048,.105,.185,.29])
  p.stdin.write(frames[idx])
 p.stdin.close();assert p.wait()==0
def bundle():
 root=ET.Element('image',{'version':'0.0.3','w':'604','h':'634'});stack=ET.SubElement(root,'stack');host=ET.SubElement(stack,'stack',name='Sarah');head=ET.SubElement(host,'stack',name='Head');mouth=ET.SubElement(head,'stack',name='Mouth')
 with zipfile.ZipFile('Sarah.ora','w') as z:
  z.writestr('mimetype','image/openraster')
  def layer(parent,name,im,x,y,vis=True):
   loc='data/'+name+'.png';f=io.BytesIO();im.save(f,'PNG');z.writestr(loc,f.getvalue());ET.SubElement(parent,'layer',name=name,src=loc,x=str(x),y=str(y),visibility='visible' if vis else 'hidden')
  for name,op,w in [('Neutral',0,1),('Ah',10,1),('D',4,.9),('Ee',3,1.12),('F',2,.94),('L',6,.9),('M',0,1),('Oh',10,.72),('R',4,.8),('S',2,1.05),('Uh',7,.82),('W-Oo',5,.58)]:
   layer(mouth,name,(shape(op,w) if op else portrait).crop((254,178,330,225)),254,178,name=='Neutral')
  layer(head,'Studio portrait',portrait,0,0)
  z.writestr('stack.xml',ET.tostring(root));f=io.BytesIO();portrait.save(f,'PNG');z.writestr('mergedimage.png',f.getvalue());z.writestr('Thumbnails/thumbnail.png',f.getvalue())
 ff('-i','ASTV_S01E01_REVIEW.mp4','-ss','0','-t','11.8','-vn','-ac','1','-ar','48000','kit/Sarah_Pilot_Greeting.wav')
if __name__=='__main__':bundle()
