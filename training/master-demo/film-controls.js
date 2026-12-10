'use strict';
(()=>{const v=document.getElementById('practical-film'),b=document.getElementById('film-play'),s=document.getElementById('film-status');if(!v||!b||!s)return;
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
function sync(){s.dataset.seconds=String(v.currentTime);s.dataset.duration=String(Number.isFinite(v.duration)?v.duration:0);s.dataset.playing=String(!v.paused&&!v.ended&&!v.error&&v.readyState>=2);if(s.dataset.playing==='true')s.textContent='Playing · '+clock(v.currentTime)+' / '+clock(v.duration||0)+' · silent training';}
b.addEventListener('click',()=>{if(!v.paused){v.pause();return;}if(v.ended)v.currentTime=0;if(v.error)v.load();v.muted=true;v.play().catch(()=>{s.textContent='Could not start playback. Try Open video directly.';sync();});});
v.addEventListener('playing',()=>{b.textContent='Pause training film';sync();});
v.addEventListener('pause',()=>{b.textContent='▶ Play training film';sync();s.textContent='Paused at '+clock(v.currentTime)+'. Press Play to continue.';});
v.addEventListener('ended',()=>{b.textContent='▶ Replay training film';sync();s.textContent='Training film completed.';});
v.addEventListener('error',()=>{sync();s.textContent='Video could not load. Try Open video directly.';});
for(const name of ['loadedmetadata','durationchange','timeupdate','waiting'])v.addEventListener(name,sync);
sync();})();