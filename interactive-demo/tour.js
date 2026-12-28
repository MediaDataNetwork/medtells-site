
const $=id=>document.getElementById(id),v=$('film'),topics=[
[0,'Introduction',''],[20,'Healthcare and family services','healthcare/'],[37,'Mobile and business services','services/directory/'],[56,'Practice360 clinic setup','practice360/'],[72,'Patient and clinic staff views','practice360/'],[93,'Request a proposal','commercial-packages/#combined-proposal'],
[107,'MergeWiFi','mobile-solutions/#merge-wifi'],[122,'MEDTells TV','tv/'],[129,'Impact TV','impact-tv/'],[136,'GIGANZO Senior 360','giganzo/'],[148,'GreenBridge Mobile','greenbridge/'],
[176.042,'GIGANZO Autism Care','autism-hub/'],[198.042,'Autism 360 classroom','autism-360/learn/'],[219.042,'Meta Quest pilot','autism-360/learn/'],[226.042,'Autism family support','autism-family-support/'],
[240.042,'Marketing Orchestrator','marketing-orchestrator/'],[256.042,'Master Orchestrator training','training/master-demo/'],[272.042,'Proposed API Vault','healthcare/'],[280.042,'Subscriptions and training','commercial-packages/'],[296.042,'Partnerships and contact','partners/']];
const cues=[[0.0, 4.92, "Introduction to MEDTells"], [5.0, 9.92, "A clinic can try a sample workspace before requesting a quote."], [10.0, 14.92, "Families can explore learning tools on their own."], [15.0, 19.92, "Our team helps customers plan a deployment."], [20.0, 23.92, "Imagine a clinic following up on a referral."], [24.0, 27.92, "Staff need to know who\u2019s responsible for the next step."], [28.0, 31.92, "The patient needs to know what to do next."], [32.0, 36.92, "Practice360 lets us see both perspectives."], [37.0, 42.92, "Mobile service and television also help us reach families."], [43.0, 48.92, "A nonprofit could explore a pilot channel on Impact TV."], [49.0, 55.92, "It could then ask us to help plan a campaign."], [56.0, 61.92, "In the Demonstration Center, a clinic director chooses Practice360."], [62.0, 66.92, "The setup form uses a fictional clinic."], [67.0, 71.92, "She confirms the demo terms and opens the preview."], [72.0, 76.92, "As Demo Patient A, she can check messages or open Appointments."], [77.0, 82.92, "She can try requesting a visit without booking a real appointment."], [83.0, 87.92, "She switches to the clinic staff view."], [88.0, 92.92, "Her team can review appointment requests, messages and refills."], [93.0, 96.92, "Now she can ask for a quote."], [97.0, 99.92, "She chooses Healthcare & Practice360."], [100.0, 102.92, "She adds training to the same request."], [103.0, 106.92, "We agree on scope and price before billing."], [107.0, 110.92, "MergeWiFi can give clinics a backup internet connection."], [111.0, 114.92, "Staff can keep scheduling appointments and checking patients in."], [115.0, 117.92, "Families can join video visits."], [118.0, 121.92, "Mobile teams can check schedules where cellular coverage is available."], [122.0, 128.92, "Viewers can browse channels on MEDTells TV."], [129.0, 135.92, "Impact TV offers a channel pilot for nonprofits."], [136.0, 141.92000000000002, "GIGANZO Senior 360 offers larger text and high contrast."], [142.0, 147.92000000000002, "Its menu includes reminders, games and family photos."], [148.0, 154.72, "Here\u2019s the GreenBridge Mobile commercial."], [176.15, 179.75, "GIGANZO introduces Autism Care."], [179.85, 183.95, "Explore daily routines and communication with MEDTells Autism 360."], [184.1, 190.92, "A family might start by planning tomorrow morning."], [191.0, 197.92000000000002, "The Autism Hub brings routines, communication tools and a calendar together."], [198.0, 204.92000000000002, "Ms. Claire helps learners choose a grade and subject."], [205.0, 211.92000000000002, "In this math lesson, a learner can tap each circle to count it."], [212.0, 218.92000000000002, "The last number counted tells us how many circles there are."], [219.0, 222.92000000000002, "Eligible older learners can explore the Meta Quest pilot."], [223.0, 225.92000000000002, "This is the web view."], [226.0, 229.92000000000002, "Our campaign suggests a gift of $14 a month."], [230.0, 234.92000000000002, "Ladies Turn Global handles donations and recurring gifts."], [235.0, 239.92000000000002, "Family sponsorship depends on funding and independent approval."], [240.0, 247.92, "Teams can link approved Google Drive media to a campaign draft."], [248.0, 255.92, "Staff review the draft, set a delivery date and track publication."], [256.0, 259.92, "This Master Orchestrator simulation uses a fictional clinic."], [260.0, 263.92, "The sample prices are for practice."], [264.0, 271.92, "The trainee assigns responsibility for delivery and sets a deadline."], [272.0, 276.92, "The proposed API Vault would check permissions and log partner access."], [277.0, 279.92, "Each connection needs testing."], [280.0, 283.92, "Choose the services your organization needs."], [284.0, 287.92, "A proposal explains subscription coverage and pricing."], [288.0, 291.92, "Clinics can request staff training and integration support."], [292.0, 295.92, "The team reviews each connection before activation."], [296.0, 303.92, "Nonprofits can explore a pilot channel with Impact TV."], [304.0, 309.92, "Try Practice360 or Autism 360 at MEDTells.com/demo/."], [310.0, 315.92, "Use fictional details when trying the demos."], [316.0, 322.62, "Contact team@medtells.com to discuss a proposal or partnership."]],fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'),end=i=>topics[i+1]?.[0]??323.042;
$('menuQR').append($('qr'));let idx=0,full=false,mark=null,start=0,stop=323.042,done=false,origin;
for(let [label,ids] of [['Overview and clinics',[0,1,2,3,4,5]],['Connectivity and media',[6,7,8,9,10]],['Autism and family support',[11,12,13,14]],['Business services',[15,16,17]],['Working with MEDTells',[18,19]]]){
let s=document.createElement('section');s.innerHTML='<h2>'+label+'</h2>';for(let i of ids){let b=document.createElement('button');b.className='topic';b.innerHTML='<i>▶︎</i>'+topics[i][1]+'<time>'+Math.round(end(i)-topics[i][0])+'s</time>';b.onclick=()=>{origin=b;begin(i,false)};s.append(b)}$('groups').append(s)}
function label(){let t=topics[idx];$('now').textContent=t[1];$('live').href='https://medtells.com/'+t[2];$('mode').textContent=full?'Full presentation':'Selected topic';$('prev').disabled=idx===0;$('next').textContent=idx===topics.length-1?'Return to Demo':'Next →';$('hint').textContent=idx===topics.length-1?'End of tour':'Up next · '+topics[idx+1][1]}
function begin(i,whole,t=topics[i][0]){document.querySelector('aside').prepend($('qr'));idx=i;full=whole;done=false;start=whole?0:topics[i][0];stop=whole?323.042:end(i);$('menu').hidden=true;$('player').hidden=$('return').hidden=false;$('seek').max=stop-start;$('status').textContent='';label();v.currentTime=t;$('app').scrollTop=0;window.scrollTo(0,0);go();$('return').focus({preventScroll:true})}
function go(){v.play().catch(e=>{if(e.name!=='AbortError')$('status').textContent='Select Play to continue. Open the downloaded file in Chrome or Edge for video playback.'})}
function back(){v.pause();$('menuQR').append($('qr'));mark=done?null:[idx,full,v.currentTime];$('resume').hidden=!mark;if(mark)$('resume').textContent='Resume at '+fmt(v.currentTime);$('player').hidden=$('return').hidden=true;$('menu').hidden=false;origin?.focus({preventScroll:true});origin?.scrollIntoView({block:'nearest'})}
$('return').onclick=back;$('resume').onclick=()=>begin(...mark);$('all').onclick=()=>{origin=$('all');begin(0,true)};
$('prev').onclick=()=>begin(Math.max(0,idx-1),full);$('next').onclick=()=>idx===topics.length-1?back():begin(idx+1,full);
$('seek').oninput=e=>{done=false;v.currentTime=Math.min(stop-.06,start+Number(e.target.value));$('play').textContent=v.paused?'Play':'Pause'};
$('play').onclick=()=>{if(done){begin(full?0:idx,full);return}if(v.paused)go();else v.pause()};
$('cc').onclick=()=>{$('caption').hidden=!$('caption').hidden;$('cc').setAttribute('aria-pressed',!$('caption').hidden)};
$('mute').onclick=()=>{v.muted=!v.muted;$('mute').textContent=v.muted?'Unmute':'Mute'};
v.onplay=()=>{$('play').textContent='Pause';$('status').textContent=''};v.onpause=()=>{$('play').textContent=done?'Replay':'Play'};
function finish(){done=true;v.pause();$('play').textContent='Replay';$('hint').textContent=full?'Presentation complete':'Topic complete';$('seek').value=stop-start}
v.onended=finish;
function update(){if(!$('player').hidden&&!done&&!v.seeking){let t=v.currentTime;if(full){let i=topics.findLastIndex(r=>t>=r[0]);if(i>=0&&i!==idx){idx=i;label()}}$('seek').value=t-start;$('clock').textContent=fmt(Math.max(0,t-start))+' / '+fmt(Math.round(stop-start));if(!$('caption').hidden)$('caption').textContent=cues.find(c=>c[0]<=t&&c[1]>t)?.[2]||'';if(!v.paused&&t>=stop-.035)finish()}}
v.ontimeupdate=update;setInterval(update,40);
$('screen').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await $('app').requestFullscreen()};if(!document.fullscreenEnabled)$('screen').hidden=true;document.onfullscreenchange=()=>$('screen').textContent=document.fullscreenElement?'Exit full screen':'Full screen';
document.onkeydown=e=>{if($('player').hidden)return;if(e.key==='Escape'&&!document.fullscreenElement)back();if(e.code==='Space'&&e.target===document.body){e.preventDefault();$('play').click()}};
document.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>v.pause()));
const demoButtons=[...document.querySelectorAll('#menu button')];
const message=document.createElement('p');
message.setAttribute('role','status');
$('banner').after(message);
async function loadTour(){
  demoButtons.forEach(b=>b.disabled=true);
  message.textContent='Loading presentation…';
  const parts=new Array(27);
  let position=0,received=0;
  async function worker(){
    while(position<parts.length){
      const i=position++;
      const response=await fetch('/interactive-demo/demo-'+String(i).padStart(2,'0')+'.bin');
      if(!response.ok)throw new Error('Presentation unavailable');
      parts[i]=await response.arrayBuffer();
      if(parts[i].byteLength!==(i===26?572846:750000))throw new Error('Incomplete media');
      message.textContent='Loading presentation… '+Math.round(++received*100/27)+'%';
    }
  }
  const results=await Promise.allSettled(Array.from({length:5},worker));
  if(results.some(r=>r.status==='rejected')){
    message.textContent='Could not load the presentation. ';
    const retry=document.createElement('button');retry.className='btn';retry.textContent='Try again';retry.onclick=loadTour;message.append(retry);return;
  }
  v.src=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));
  message.hidden=true;demoButtons.forEach(b=>b.disabled=false);
}
loadTour();

