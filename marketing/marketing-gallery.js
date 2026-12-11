'use strict';
(()=>{const shells=[...document.querySelectorAll('.preview-shell')];for(const shell of shells){const v=shell.querySelector('video'),b=shell.querySelector('button'),s=shell.querySelector('.preview-status');if(!v||!b||!s)continue;
function sync(){s.dataset.seconds=String(v.currentTime);s.dataset.duration=String(Number.isFinite(v.duration)?v.duration:0);s.dataset.playing=String(!v.paused&&!v.ended&&!v.error&&v.readyState>=2);}
function fail(){shell.classList.add('has-error');s.textContent='Video could not start. Try the play button again.';b.hidden=false;v.controls=true;sync();}
b.hidden=false;v.controls=false;
b.addEventListener('click',()=>{shell.classList.remove('has-error');if(v.error)v.load();if(v.ended)v.currentTime=0;v.muted=true;v.controls=true;v.play().catch(fail);});
v.addEventListener('play',()=>{for(const other of shells){const ov=other.querySelector('video');if(ov&&ov!==v&&!ov.paused)ov.pause();}b.hidden=true;v.controls=true;sync();});
v.addEventListener('playing',()=>{b.hidden=true;s.textContent='Playing';sync();});
v.addEventListener('pause',()=>{s.textContent='Paused';sync();});
v.addEventListener('ended',()=>{b.hidden=false;s.textContent='Completed';sync();});
v.addEventListener('error',fail);
for(const event of ['timeupdate','loadedmetadata','durationchange','waiting'])v.addEventListener(event,sync);
sync();}})();