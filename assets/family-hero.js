(()=>{"use strict";
const video=document.getElementById("family-hero-video"),toggle=document.getElementById("family-hero-toggle");
if(!video||!toggle)return;
const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
let loaded=false,userPaused=false;
function sync(){toggle.textContent=video.paused?"Play background video":"Pause background video";}
function play(){if(!loaded){video.src=video.dataset.src;loaded=true;}video.muted=true;video.play().catch(()=>{video.classList.remove("is-playing");sync();});}
video.addEventListener("playing",()=>{video.classList.add("is-playing");sync();});
video.addEventListener("pause",sync);
video.addEventListener("error",()=>{if(video.dataset.fallback&&!video.dataset.fallbackUsed){video.dataset.fallbackUsed="true";video.src=video.dataset.fallback;if(!reduced.matches&&!userPaused)play();else sync();return;}video.classList.remove("is-playing");toggle.hidden=true;});
toggle.addEventListener("click",()=>{if(video.paused){userPaused=false;play();}else{userPaused=true;video.pause();}});
function preference(){if(reduced.matches){video.pause();video.classList.remove("is-playing");}else if(!userPaused){play();}sync();}
toggle.hidden=false;
reduced.addEventListener("change",preference);
preference();
})();
