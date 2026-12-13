(()=>{
const dialog=document.getElementById('mt-language-choice');
const api=window.speechSynthesis;
const voiceList=()=>api?.getVoices()||[];
voiceList();
let active=false,session=0;
const recording=new Audio('/assets/mt-invitation-soft.mp3');
recording.preload='none';
function stop(){session++;recording.pause();recording.currentTime=0;if(active)api?.cancel();active=false}
const mode=document.getElementById('mt-voice-mode');
function ask(){
 const audio=document.getElementById('mt-welcome-audio');
 document.getElementById('mt-chat-stop')?.click();audio?.pause();
 api?.cancel();
 stop();if(!dialog.open)dialog.showModal();
 const list=voiceList();
 const female=v=>/paulina|mónica|monica|sabina|dalia|helena|angelica|marisol|luciana|paloma|ximena|samantha|zira|ava|susan|allison|victoria|female|sofia|sofía|camila|valentina/i.test(v.name);
 const id=session;
 const status=document.getElementById('mt-language-status');
 active=true;status.textContent='';
 const preferred=(re)=>list.filter(v=>re.test(v.lang)&&!/(espeak|flite|compact)/i.test(v.name)&&(female(v)||/Google US English|Google español de Estados Unidos|Jenny|Aria|Serena|Ava|Emma|Michelle|Sonia|AvaMultilingual/i.test(v.name))).sort((a,b)=>score(b)-score(a))[0];
 function score(v){return 10*Number(/natural|neural|enhanced|premium|multilingual/i.test(v.name))+5*Number(/Google/i.test(v.name))+Number(/^en.US/i.test(v.lang))}
 const en=preferred(/^en/i),es=preferred(/^es[-_](MX|US|419|AR|CO|CL|PE|VE|CR|DO|PR)/i)||preferred(/^es/i)||list.find(v=>/^es/i.test(v.lang));
 function speak(voice,words,ok,fail){
 const u=new SpeechSynthesisUtterance(words);u.voice=voice;u.lang=voice.lang;u.rate=.94;u.volume=.8;u.pitch=.94;
 u.onend=()=>{if(session===id)ok()};u.onerror=()=>{if(session===id)fail()};api.speak(u)
 }
 function finish(){status.textContent='✓ Invitation played'}

 function fallback(){
 recording.onended=()=>{if(session===id)finish()};
 recording.play().catch(()=>{if(session===id)status.textContent='Audio unavailable. Elige una opción.'});
 }
 if(mode.value==='es'&&es)speak(es,dialog.querySelector('p').textContent,finish,fallback);
 else if(en&&mode.value!=='soft')speak(en,document.getElementById('mt-language-title').textContent,finish,fallback);
 else fallback();
}
if(!preferredSpanish())mode.querySelector('option[value="es"]').hidden=true;
function preferredSpanish(){return voiceList().some(v=>/^es/i.test(v.lang))}
api?.addEventListener?.('voiceschanged',()=>{mode.querySelector('option[value="es"]').hidden=!preferredSpanish()});
mode.onchange=ask;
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
 url.search=new URLSearchParams({sl:'en',tl:lang,u:'https://medtells.com/read'+path});
 google.href=url.href;
}
refresh();panel.addEventListener('change',refresh);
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