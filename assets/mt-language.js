(()=>{
const dialog=document.getElementById('mt-language-choice');
const api=window.speechSynthesis;
const voiceList=()=>api?.getVoices().filter(v=>v.localService)||[];
voiceList();
let active=false;
const recording=new Audio('/assets/mt-invitation.mp3');
recording.preload='none';
function stop(){recording.pause();recording.currentTime=0;if(active)api?.cancel();active=false}
function ask(){
 const audio=document.getElementById('mt-welcome-audio');
 document.getElementById('mt-chat-stop')?.click();audio?.pause();
 api?.cancel();
 stop();if(!dialog.open)dialog.showModal();
 const list=voiceList();
 const female=v=>/paulina|mónica|monica|sabina|dalia|helena|angelica|marisol|luciana|paloma|ximena|samantha|zira|ava|susan|allison|victoria|female|sofia|sofía|camila|valentina/i.test(v.name);
 const pick=re=>list.find(v=>re.test(v.lang)&&female(v))||list.find(v=>re.test(v.lang));
 const es=pick(/^es[-_](MX|US|419|AR|CO|CL|PE|VE|CR|DO|PR)/i)||pick(/^es/i);
 const status=document.getElementById('mt-language-status');
 active=true;
 status.textContent='';
 recording.onended=()=>{
 if(!active)return;
 status.textContent='✓ Invitation played';
 if(es&&female(es)){const u=new SpeechSynthesisUtterance(dialog.querySelector('p').textContent);u.voice=es;u.lang=es.lang;u.rate=.96;api.speak(u)}
 };
 recording.play().catch(()=>{if(active)status.textContent='Audio unavailable. Elige una opción.'});
}
document.getElementById('mt-language-replay').onclick=ask;
document.getElementById('mt-language-open').addEventListener('click',ask);
document.getElementById('mt-language-no').onclick=()=>dialog.close();
dialog.addEventListener('close',stop);
window.addEventListener('pagehide',stop);
})();