(()=>{"use strict";
const video=document.getElementById("family-hero-video"),toggle=document.getElementById("family-hero-toggle");
if(!video||!toggle)return;
const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
let userPaused=false, retried=false;
function sync(){
  video.classList.toggle("is-playing",!video.paused&&!video.ended&&video.readyState>=2);
  toggle.textContent=video.paused?"Play background video":"Pause background video";
}
function play(){
  if(!video.getAttribute("src"))video.src=video.dataset.src;
  video.muted=true;
  video.play().then(sync).catch(sync);
}
video.addEventListener("playing",sync);
video.addEventListener("pause",sync);
video.addEventListener("loadeddata",sync);
video.addEventListener("error",()=>{
  if(!retried&&video.dataset.src){
    retried=true;
    video.src=video.dataset.src.split("?")[0];
    if(!reduced.matches&&!userPaused)play();
  }
  sync();
});
toggle.addEventListener("click",()=>{
  if(video.paused){userPaused=false;if(video.error)video.load();play();}
  else{userPaused=true;video.pause();sync();}
});
function preference(){
  if(reduced.matches){video.autoplay=false;video.pause();}
  else if(!userPaused)play();
  sync();
}
toggle.hidden=false;
if(reduced.addEventListener)reduced.addEventListener("change",preference);
else if(reduced.addListener)reduced.addListener(preference);
preference();
})();
