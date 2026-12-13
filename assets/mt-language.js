(()=>{
const dialog=document.getElementById('mt-language-choice');
document.getElementById('mt-language-open').addEventListener('click',()=>dialog.showModal());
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
panel.addEventListener('toggle',()=>{if(panel.open){panel.scrollIntoView({block:'nearest'})}});
dialog.addEventListener('close',()=>{panel.open=false;if(location.hash==='#languages')history.replaceState(null,'',location.pathname+location.search)});
function openLanguages(){
 if(location.hash!=='#languages')return;
 const cookie=document.getElementById('mt-cookie');
 if(cookie?.open){cookie.addEventListener('close',openLanguages,{once:true});return}
 if(!dialog.open)dialog.showModal();
 panel.open=true;target.focus();
}
window.addEventListener('hashchange',openLanguages);openLanguages();

})();