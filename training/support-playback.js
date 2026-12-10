'use strict';
(() => {
 const players=[1,2].map(n=>({n,video:document.getElementById('support-video-'+n),status:document.getElementById('support-status-'+n)}));
 const full=document.getElementById('film');
 function play(n,auto=false){
  const p=players.find(x=>x.n===n);if(!p)return;
  players.filter(x=>x!==p).forEach(x=>x.video.pause());if(full)full.pause();
  if(p.video.ended)p.video.currentTime=0;
  p.video.muted=true;p.video.playsInline=true;
  p.status.textContent='Opening silent video…';
  if(p.video.error)p.video.load();
  p.video.play().catch(()=>{p.status.textContent=auto?'Press Play Show '+n+' to start.':'Playback could not start. Use Open video directly to try the MP4.'});
 }
 for(const p of players){
  document.querySelector('[data-play-show="'+p.n+'"]').addEventListener('click',()=>play(p.n));
  p.video.addEventListener('playing',()=>{players.filter(x=>x!==p).forEach(x=>x.video.pause());if(full)full.pause();p.status.textContent='Playing · silent training video';});
  p.video.addEventListener('error',()=>{p.status.textContent='Video could not load. Try Open video directly.';});
  p.video.addEventListener('ended',()=>{p.status.textContent='Show complete. Press Play to watch again.';});
 }
 if(full)full.addEventListener('play',()=>players.forEach(p=>p.video.pause()));
 function fromHash(){const match=location.hash.match(/^#show-([12])$/);if(match)play(Number(match[1]),true);}
 window.addEventListener('hashchange',fromHash);fromHash();
})();