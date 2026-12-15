'use strict';
const el=id=>document.getElementById(id);
const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
el('zone').textContent='Local time ('+zone+'). Leave blank to meet now.';
let uid='';
function token(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')}
function render(){
 const url=el('url').value.trim();
 const link=(/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/.test(url)?url:'');
 const date=el('when').value?new Date(el('when').value):null;
 const bad=date&&(!Number.isFinite(+date)||+date<Date.now()-60000);
 el('notice').textContent=bad?'Choose a future time or clear it to meet now.':url&&!link?'Paste the full Google Meet link without extra parameters.':'';
 el('empty').hidden=!!link&&!bad;el('ready').hidden=!el('empty').hidden;
 el('invite').value='';el('join').removeAttribute('href');el('email').removeAttribute('href');
 if(!link||bad)return;
 const title=el('station').value+' interview'+(el('topic').value.trim()?' — '+el('topic').value.trim():'');
 const time=date?date.toLocaleString('en-US',{dateStyle:'full',timeStyle:'long'})+' ('+zone+')':'Join now';
 const message=[title,time,link,'Join Google Meet on your phone or computer. Allow microphone and camera access. Please use headphones and wait for the host. Keep this invitation private.'].join('\n\n');
 el('invite').value=message;el('join').href=link;
 el('email').href='mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(message);
 el('share').hidden=!navigator.share;el('save').hidden=!date;
}
for(const id of ['when','station','topic','url'])el(id).oninput=()=>{if(id==='url')uid=token();render()};
el('clear').onclick=()=>{uid='';for(const id of ['when','topic','url'])el(id).value='';render()};
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('invite').value);el('notice').textContent='Invitation copied.'}catch{el('invite').select();el('notice').textContent='Copy the selected text.'}};
el('share').onclick=async()=>{try{await navigator.share({text:el('invite').value})}catch(e){if(e.name!=='AbortError')el('notice').textContent='Use Copy invitation instead.'}};
el('save').onclick=()=>{
 const stamp=d=>d.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 const start=new Date(el('when').value);
 if(!Number.isFinite(+start))return;
 const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MEDTells//Interviews//EN','BEGIN:VEVENT','UID:'+uid+'@medtells.com','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'DURATION:PT30M','SUMMARY:'+el('station').value+' interview','URL:'+el('join').href,'LOCATION:'+el('join').href,'END:VEVENT','END:VCALENDAR',''].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/calendar'}));a.download='MEDTells-interview.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
render();

if(el('finish')){
 const key='medtells.interview.pending';
 let pending=false,away=false;
 function show(value){
   pending=value;
   el('finish').classList.toggle('pending',value);
   el('reminder').hidden=el('dismiss').hidden=!value;
 }
 function remember(value){
   show(value);
   try{if(value)localStorage.setItem(key,'1');else localStorage.removeItem(key)}catch{}
 }
 function read(){try{show(localStorage.getItem(key)==='1')}catch{}}
 function returned(){
   if(!away||document.hidden)return;
   away=false;
   if(pending)el('finish-title').focus();
 }
 el('join').addEventListener('click',()=>{remember(true);away=true});
 el('finish').querySelector('a.btn').addEventListener('click',()=>remember(true));
 el('dismiss').onclick=()=>{remember(false);away=false;el('finish-title').focus()};
 window.addEventListener('focus',returned);
 document.addEventListener('visibilitychange',returned);
 window.addEventListener('storage',e=>{if(e.key===key)read()});
 read();
}
