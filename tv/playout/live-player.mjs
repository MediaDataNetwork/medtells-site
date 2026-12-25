import {eligiblePrograms} from './approved-manifest.mjs';
import {schedule} from './schedule.mjs';
const root=document.getElementById('live-schedule');
if(root) init().catch(()=>{root.querySelector('[role=status]').textContent='Scheduled programming is not available yet. On-demand programs below are unchanged.';});
async function init(){
 const status=root.querySelector('[role=status]'),channel=root.querySelector('select'),watch=root.querySelector('[data-watch]'),stop=root.querySelector('[data-stop]'),screen=root.querySelector('[data-screen]'),guide=root.querySelector('[data-guide]');
 const [cr,mr]=await Promise.all(['/tv/cloud-media/catalog.json','/tv/playout/manifest.json'].map(url=>fetch(url,{cache:'no-store'})));
 if(!cr.ok||!mr.ok)throw Error('Schedule unavailable');
 const catalog=TVCloud.catalog(await cr.json()),manifest=await mr.json();
 const allowed=TVCloud.networkChannels(new URLSearchParams(location.search).get('network'));
 const entries=eligiblePrograms(manifest,catalog).filter(p=>allowed.includes(p.channel));
 const channels=[...new Set(entries.map(p=>p.channel))];
 if(!channels.length){status.textContent='No approved Drive-matched programs are scheduled yet. Browse the on-demand library below.';return;}
 channels.forEach(name=>{const option=document.createElement('option');option.value=option.textContent=name;channel.append(option)});
 channel.disabled=watch.disabled=false;
 let active=false,video=null,currentStart=null,previousSlot=null;
 const find=id=>entries.find(x=>x.id===id);
 const format=ms=>new Date(ms).toLocaleTimeString([], {hour:'numeric',minute:'2-digit',second:'2-digit'});
 function halt(){active=false;currentStart=null;previousSlot=null;stop.disabled=true;if(video){video.pause();video.remove();video=null;}}
 function tick(){
  let slot;try{slot=schedule(entries,channel.value,manifest.epochMs,Date.now())}catch{halt();status.textContent='Schedule unavailable. Use the on-demand library.';return}
  if(!slot)return;
  const current=find(slot.programId),next=find(slot.nextProgramId);
  guide.textContent='Now: '+current.title+' ('+format(slot.startMs)+'–'+format(slot.endMs)+') · Next: '+next.title+' at '+format(slot.endMs);
  if(!active || (currentStart===slot.startMs&&previousSlot===slot.programId))return;
  if(video){video.pause();video.remove();}
  video=TVCloud.player(current);video.preload='metadata';const requested=video;
  screen.replaceChildren(video);currentStart=slot.startMs;previousSlot=slot.programId;
  requested.addEventListener('loadedmetadata',()=>{
   if(!active||video!==requested)return;
   const fresh=schedule(entries,channel.value,manifest.epochMs,Date.now());
   if(fresh.startMs!==slot.startMs){currentStart=null;tick();return;}
   const time=fresh.offsetSeconds;
   if(!Number.isFinite(requested.duration)||Math.abs(requested.duration-current.durationSeconds)>2){halt();status.textContent='Published video timing has changed. Please use on-demand playback.';return;}
   requested.currentTime=Math.min(time,Math.max(0,requested.duration-0.1));
   requested.play().then(()=>{if(video===requested)status.textContent='Playing scheduled programming.'}).catch(()=>{if(video===requested)status.textContent='Press play on the video to continue.'});
  },{once:true});
  requested.addEventListener('error',()=>{if(video===requested){halt();status.textContent='Scheduled video unavailable. On-demand programs remain available.'}},{once:true});
 }
 watch.onclick=()=>{halt();active=true;stop.disabled=false;status.textContent='Starting scheduled program…';tick();};
 stop.onclick=()=>{halt();status.textContent='Scheduled viewing stopped.';};
 channel.onchange=()=>{const wasActive=active;halt();if(wasActive){active=true;stop.disabled=false;}tick();};
 setInterval(tick,1000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active){currentStart=null;tick();}});
 status.textContent='Select a channel and watch its scheduled programming.';tick();
}
