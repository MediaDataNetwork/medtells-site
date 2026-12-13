(()=>{
const dialog=document.getElementById('mt-language-choice');
const api=window.speechSynthesis;
const voiceList=()=>api?.getVoices().filter(v=>v.localService)||[];
voiceList();
let active=false;
function stop(){if(active)api?.cancel();active=false}
function ask(){
 const audio=document.getElementById('mt-welcome-audio');
 document.getElementById('mt-chat-stop')?.click();audio?.pause();
 api?.cancel();
 dialog.showModal();
 const list=voiceList();
 const female=v=>/paulina|mónica|monica|sabina|dalia|helena|angelica|marisol|luciana|paloma|ximena|samantha|zira|ava|susan|allison|victoria|female|sofia|sofía|camila|valentina/i.test(v.name);
 const pick=re=>list.find(v=>re.test(v.lang)&&female(v))||list.find(v=>re.test(v.lang));
 const es=pick(/^es[-_](MX|US|419|AR|CO|CL|PE|VE|CR|DO|PR)/i)||pick(/^es/i);
 const en=pick(/^en/i);
 const status=document.getElementById('mt-language-status');
 status.textContent='';
 if(!es&&!en){status.textContent='No local voice available. Elige una opción.';return}
 active=true;
 for(const [voice,words] of [[en,document.getElementById('mt-language-title').textContent],[es,dialog.querySelector('p').textContent]]){
 if(!voice)continue;
 const u=new SpeechSynthesisUtterance(words);u.voice=voice;u.lang=voice.lang;u.rate=.96;
 u.onerror=()=>{if(active)status.textContent='Audio unavailable. Elige una opción.'};
 api.speak(u);
 }
}
document.getElementById('mt-language-open').addEventListener('click',ask);
document.getElementById('mt-language-no').onclick=()=>dialog.close();
dialog.addEventListener('close',stop);
window.addEventListener('pagehide',stop);
})();