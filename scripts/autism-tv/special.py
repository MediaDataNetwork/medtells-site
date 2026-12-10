from make import *
from scipy.io import wavfile
from concurrent.futures import ThreadPoolExecutor
# Each excerpt ends after a complete caption; remove transitions to unrelated episodes.
clips=[(3,3.2,149.2),(7,3.2,146.0),(8,3.2,144.4),(5,3.2,158.6),(6,3.2,154.0),(9,3.2,157.0),(10,3.2,154.4),(11,3.2,152.2)]
cards=[
('The railway on the table','A family story','Jennifer and Ethan','Start with the railway on the table. Jennifer and Ethan have something they love doing together. When they plan tomorrow with Margaret, the first question is what Ethan would like. Keep that question in mind as we spend time with the people from our series. Whose idea is the plan? What would make the day easier for the person living it?'),
('A way to be heard','Communication','Maya chooses how','Imagine handing someone a camera and then deciding every picture for them. Maya enjoys photography. The point is what she chooses to show us. A communication device works on the same principle. A person may want to talk about an interesting picture, turn down an invitation, or simply ask for more time. Those are all good reasons to make space and listen.'),
('A plan for tomorrow','Proposed platform preview','One routine, together','Picture a family trying a visual schedule before a busy morning. Ethan could choose which activity comes first. Jennifer could move an appointment to a different place on the schedule. Margaret could check what changed. This is an illustration of the proposed Autism Three Sixty family tools. Families would decide which tools fit. A schedule should be easy to change when real life changes.'),
('Learning from families','At school and beyond','One question to ask','At school, at home, and later at work, a small question can open a much bigger conversation. What helps you do this your way? A student might want instructions in writing. Another might want to try the activity first, then talk about it. Listen for those preferences as we move from the classroom into adult life.'),
('The family support fund','Monthly giving','$14 per month','The Autism Family Support Fund is designed to help eligible families access the proposed platform. The suggested gift is fourteen dollars a month. Gifts go into a shared fund. Families like the characters in this show illustrate everyday situations. They are fictional. The donation program does not ask you to choose a character or sponsor a named child.'),
('How one gift is allocated','Proposed budget','90%  /  10%','Under the published allocation, twelve dollars and sixty cents of a fourteen dollar gift goes toward family assistance. One dollar and forty cents goes toward administration, including processing costs. The allocation depends on an approved operating budget. Giving monthly is one option. The donation page also describes how to give once.'),
('What sponsorship would cover','Proposed membership','$100 per month','An approved sponsorship would pay a one hundred dollar monthly platform membership on an eligible family’s behalf. Eight monthly gifts of fourteen dollars would allocate one hundred dollars and eighty cents toward assistance, assuming the gifts clear and the budget holds. Actual awards depend on independent approval and available funds. Equipment, phone plans, and clinical care are separate from the proposed platform membership.'),
('How to take part','Donate to Support Autism','Ladies Turn Global','Visit Med Tells dot com and choose Donate to Support Autism. The page explains the proposed membership and the giving options. Ladies Turn Global handles donations. On its donation page, choose your amount and frequency, and designate your gift for Med Tells Autism Family Support. Family applications have not opened. Please keep children’s names and medical details private.'),
('Back at the railway','Autism Support Television','Everyone belongs.','Back at the railway table, the best part of the afternoon is the time Jennifer and Ethan spend together. That is where this story began. Thank you for watching Autism Support Television, and for listening to the people at the center of each story. You can revisit their episodes on Channel Three, or read about the Family Support Fund at Med Tells dot com.')]
def panel(i):
 title,label,detail,_=cards[i];im=Image.new('RGB',(960,540),'#102a39');d=ImageDraw.Draw(im);d.rectangle((0,0,960,7),fill='#85d9cd')
 d.text((42,30),'AUTISM SUPPORT TELEVISION',font=font(20,1),fill='#91ded3');d.text((709,34),'FAMILY SUPPORT',font=font(17),fill='#c2dae1')
 d.line((42,78,918,78),fill='#486c7b');d.text((42,108),label.upper(),font=font(17,1),fill='#9ce0d4')
 for k,ln in enumerate(wr(d,title,font(40,1),485)):d.text((41,168+k*55),ln,font=font(40,1),fill='white')
 if i in [0,1,2,3,8]:
  im.paste(Image.open('pilot.jpg').crop((0,88,960,475)).resize((400,162)),(508,155))
  d.text((509,331),'Season one  /  The original cast',font=font(17),fill='#b3d0d8')
 else:
  d.rounded_rectangle((559,148,910,358),radius=16,fill='#193f4d',outline='#62968f')
  for j,ln in enumerate(wr(d,detail,font(36,1),310)):d.text((578,191+48*j),ln,font=font(36,1),fill='#b4f1dc')
 d.line((42,440,918,440),fill='#4b707d')
 d.text((42,469),('medtells.com/autism-family-support/' if i>=4 else 'A Journey of Support  /  Family Support Special'),font=font(23,1),fill='white')
 return im
def cut(v):
 i,start,end=v;ff('-ss',str(start),'-i','ASTV_S01E%02d_REVIEW.mp4'%i,'-t',str(end-start),'-vf','fps=10','-c:v','libx264','-preset','ultrafast','-threads','2','-crf','18','-c:a','aac','-ar','48000','-ac','1','cut%d.mp4'%i)
with ThreadPoolExecutor(2) as ex:list(ex.map(cut,clips))
def sentences(text):return re.split(r'(?<=[.!?]) +',text)
def voice(i):
 segs=[];data=[]
 for j,t in enumerate(sentences(cards[i][3])):
  fn='line%d_%d'%(i,j);speech(fn,t.replace('’',"'"));sr,x=wavfile.read(fn+'.wav');start=sum(map(len,data))/sr;data.extend([x,np.zeros(9600,dtype=x.dtype)]);segs.append((start,start+len(x)/sr,t))
 wavfile.write('card%d.wav'%i,sr,np.concatenate(data));return segs
cc=list(map(voice,range(len(cards))))
used=118 # tenths for opening
budget=14400-used-round(sum(b-a for n,a,b in clips)*10)
weights=[dur('card%d.wav'%i)+1.2 for i in range(len(cards))]
lengths=[round(budget*w/sum(weights)) for w in weights];lengths[-1]+=budget-sum(lengths)
print('Card seconds',sum(lengths)/10,'raw seconds',sum(weights),flush=True)
for i,(w,l) in enumerate(zip(weights,lengths)):
 target=l/10; factor=(w-1.2)/(target-1.2)
 panel(i).save('card%d.png'%i)
 ff('-loop','1','-framerate','10','-i','card%d.png'%i,'-i','card%d.wav'%i,'-t',str(target),'-af',f'atempo={factor},adelay=400,apad','-c:v','libx264','-threads','2','-tune','stillimage','-preset','ultrafast','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-ac','1','card%d.mp4'%i)
 cc[i]=[(a/factor+.4,b/factor+.4,t) for a,b,t in cc[i]]
drawclip('specialtag.mp4',('Family support special','A place for every family','With Sarah and the Autism Support Television cast.'),'kit/Sarah_Pilot_Greeting.wav',11.8,10)
order=['tag','c0',3,'c1',7,8,'c2',5,'c3',6,9,10,11,'c4','c5','c6','c7','c8']
def assemble(order):
 allc=[];pos=0;files=[]
 for k in order:
  if k=='tag':p='specialtag.mp4';C=[(a,b,c) for a,b,c in cues(1) if b<12];length=11.8
  elif isinstance(k,int):
   p='cut%d.mp4'%k;_,a,b=next(item for item in clips if item[0]==k);C=[(max(a,x)-a,min(b,y)-a,t) for x,y,t in cues(k) if y>a and x<b];length=b-a
  else:i=int(k[1:]);p='card%d.mp4'%i;C=cc[i];length=lengths[i]/10
  allc.extend([(a+pos,b+pos,t) for a,b,t in C]);files.append(f"file '{p}'\nduration {length:.3f}");pos+=length
 assert abs(pos-1440)<.001
 Path('special.list').write_text('\n'.join(files));vtt(allc,'special.vtt')
 ff('-f','concat','-safe','0','-i','special.list','-i','special.vtt','-map','0:v','-map','0:a','-map','1','-t','1440','-c:v','copy','-c:a','aac','-c:s','mov_text','-metadata:s:s:0','language=eng','-movflags','+faststart','exports/Autism_Family_Support_Special.mp4')
assemble(order)
