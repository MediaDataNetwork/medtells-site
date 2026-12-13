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
const panel=document.getElementById('mt-translate');
const page=document.getElementById('mt-public-page');
const target=document.getElementById('mt-target');
const google=document.getElementById('mt-go-google');
function refresh(){
 const path=["/","/autism/","/healthcare/","/services/directory/","/mobile-solutions/","/workflow/","/partners/"].includes(page.value)?page.value:'/';
 const lang=["es","ar","zh-CN","zh-TW","fr","de","ht","hi","it","ja","ko","fa","pl","pt","ru","so","tl","uk","ur","vi"].includes(target.value)?target.value:'es';
 const url=new URL('https://translate.google.com/translate');
 url.search=new URLSearchParams({sl:'en',tl:lang,u:'https://medtells.com'+path});
 google.href=url.href;
}
panel.addEventListener('change',refresh);
panel.addEventListener('toggle',()=>{if(panel.open){stop();panel.scrollIntoView({block:'nearest'})}});
dialog.addEventListener('close',()=>{stop();panel.open=false;if(location.hash==='#languages')history.replaceState(null,'',location.pathname+location.search)});
function openLanguages(){
 if(location.hash!=='#languages')return;
 const cookie=document.getElementById('mt-cookie');
 if(cookie?.open){cookie.addEventListener('close',openLanguages,{once:true});return}
 if(!dialog.open)dialog.showModal();
 panel.open=true;target.focus();
}
window.addEventListener('hashchange',openLanguages);openLanguages();
window.addEventListener('pagehide',stop);
})();