/* MEDTells Caregiver Hub 2.0.0 — Independent offline Mobile APP (PWA).
 * No WordPress, cookies, third-party scripts, tracking, or network backend.
 * Local data stays in this browser and is NOT an encrypted medical record.
 */
(() => {
'use strict';
const ROOT='/autism-hub/', V='2.0.0-beta.4', C=window.GB_CATALOG || {};
const SERVICES=['senior','child','teen-tween','organization','anyone'];
const SERVICE_LINKS=SERVICES.map(k=>({k,...C[k]})).filter(x=>x.title);
const el=document.getElementById('root');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=s=>encodeURIComponent(String(s));
const route=p=>p.startsWith(ROOT)?p.slice(ROOT.length).replace(/^\/+|\/+$/g,''):'';
const href=s=>ROOT+(s?s.replace(/^\/+|\/+$/g,'')+'/':'');
const niceDate=()=>new Date().toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const safePhone=n=>{const s=String(n??'').trim();return /^\+?[0-9 .()\-]{3,26}$/.test(s)?s.replace(/[^+\d]/g,''):'';};
const safeUrl=u=>{try{const x=new URL(u);return x.protocol==='https:'?x.href:'';}catch{return '';}};
const KEY='medtells_autism_hub_v1_';
// No remote identity, telemetry, device pairing or network storage.
const VAULT='medtells_autism_private_v2';
const phone=()=>/iPhone|iPod|Android.*Mobile|Windows Phone/i.test(navigator.userAgent);
const codec=new TextEncoder();
const bytes=n=>crypto.getRandomValues(new Uint8Array(n));
const encode=a=>Array.from(new Uint8Array(a));
let entries=Object.create(null), secret=null, salt=null, queue=Promise.resolve(), generation=0, revision=null, dirty=false;
function saved(){try{return localStorage.getItem(VAULT)}catch{return null}}
function legacy(){try{return Object.keys(localStorage).filter(k=>k.startsWith(KEY))}catch{return []}}
const read=k=>entries[k]===undefined?null:JSON.parse(entries[k]);
const ARCHIVE='legacy_archive_v1';
let migrating=false;
// Existing desktop users may protect their old records on the same trusted device.
const canStore=()=>!!crypto.subtle&&(phone()||!!saved()||legacy().length>0);
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function compatible(k,value){
 const list=Array.isArray(value);
 const fields=(x,names)=>record(x)&&names.every(n=>typeof x[n]==='string');
 if(k==='visual_routine')return list&&value.every(n=>Number.isInteger(n)&&n>=0&&n<8);
 if(k==='shortcuts')return list&&value.length<=30&&value.every(x=>fields(x,['name','url']));
 if(k.startsWith('projects_'))return ['daily',...SERVICES].includes(k.slice(9))&&list&&value.length<=40&&value.every(x=>fields(x,['title'])&&typeof x.done==='boolean');
 if(k.startsWith('setup_')){
  const area=k.slice(6);
  if(!SERVICES.includes(area)||!record(value))return false;
  const allowed=(C[area]?.fields||[]).map(f=>f[0]).filter(n=>!['safe_word','pickup_instructions'].includes(n));
  return Object.entries(value).every(([n,v])=>allowed.includes(n)&&typeof v==='string');
 }
 if(k.startsWith('list_')){
  const [,area,...rest]=k.split('_');
  return SERVICES.includes(area)&&C[area]?.tiles.some(t=>t.id===rest.join('_'))&&list&&value.length<=60&&value.every(x=>fields(x,['title','note','time']));
 }
 return false;
}
// Never remove a legacy record until its exact value is represented in a verified,
// persisted authenticated ciphertext. Unknown/conflicting records remain recoverable
// as read-only originals inside the vault rather than overwriting active entries.
async function migrateLegacy(){
 if(migrating||!secret)return false;
 migrating=true;
 try{
  await queue;
  if(!secret)return false;
  const key=secret,s=salt,ticket=generation,prior=revision,before=JSON.stringify(entries);
  const snapshot=Object.keys(localStorage).filter(k=>k.startsWith(KEY)).map(k=>[k,localStorage.getItem(k)]);
  if(!snapshot.length)return true;
  if(snapshot.some(([,v])=>v===null)||localStorage.getItem(VAULT)!==prior)throw Error('changed');
  const next=Object.assign(Object.create(null),entries);
  const archive=read(ARCHIVE)||[];
  for(const [full,raw] of snapshot){
   const name=full.slice(KEY.length);
   let valid=false;
   try{valid=compatible(name,JSON.parse(raw))}catch{}
   if(valid&&(!Object.hasOwn(next,name)||next[name]===raw)){next[name]=raw;continue;}
   if(!archive.some(x=>x.key===name&&x.raw===raw))archive.push({key:name,raw});
  }
  if(archive.length)next[ARCHIVE]=JSON.stringify(archive);
  const data=JSON.stringify(next),blob=await seal(key,s,data);
  const current=()=>secret===key&&generation===ticket;
  if(!current()||JSON.stringify(entries)!==before||localStorage.getItem(VAULT)!==prior||snapshot.some(([k,v])=>localStorage.getItem(k)!==v))throw Error('changed');
  // Persist first. A quota error leaves all originals in place.
  localStorage.setItem(VAULT,blob);
  revision=blob;entries=next;dirty=false;
  const stored=localStorage.getItem(VAULT);
  if(stored!==blob)throw Error('readback');
  const v=JSON.parse(stored);
  const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(v.iv)},key,new Uint8Array(v.body));
  if(new TextDecoder().decode(decoded)!==data||!current()||localStorage.getItem(VAULT)!==blob||snapshot.some(([k,raw])=>localStorage.getItem(k)!==raw))throw Error('verification');
  // Deletion is deliberately last. Check every value again immediately before removal.
  for(const [k,raw] of snapshot){
   if(localStorage.getItem(VAULT)!==blob||localStorage.getItem(k)!==raw)throw Error('changed');
   localStorage.removeItem(k);
   if(localStorage.getItem(k)!==null)throw Error('cleanup');
  }
  const remaining=Object.keys(localStorage).some(k=>k.startsWith(KEY));
  render();
  toast(remaining?'New older entries were found. Close other tabs and repeat protection.':'Older entries protected. Review any archived originals under Privacy.');
  return !remaining;
 }catch{
  // The original data is retained on any failure before cleanup. A partial cleanup
  // can be retried; already removed records have verified encrypted copies.
  render();toast('Protection could not finish. Remaining older entries were not erased. Close other tabs and retry on this device.');
  return false;
 }finally{migrating=false;}
}
function archivePanel(){
 if(!secret)return '';
 const archive=read(ARCHIVE)||[];
 return archive.length?'<section class="card"><h2>Encrypted older originals</h2><p>These records could not be restored automatically without overwriting newer information or using an unsupported format. Review only on your private unlocked device.</p><details><summary>Show archived originals ('+archive.length+')</summary>'+archive.map(x=>'<h3>'+esc(x.key)+'</h3><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(x.raw)+'</pre>').join('')+'</details></section>':'';
}
async function derive(pass,s){
 const seed=await crypto.subtle.importKey('raw',codec.encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:s,iterations:600000,hash:'SHA-256'},seed,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function seal(key,s,data){
 const iv=bytes(12);
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,codec.encode(data));
 return JSON.stringify({salt:encode(s),iv:encode(iv),body:encode(body)});
}
async function unseal(pass,raw){
 const v=JSON.parse(raw), s=new Uint8Array(v.salt), key=await derive(pass,s);
 const value=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(v.iv)},key,new Uint8Array(v.body));
 return {key,s,data:JSON.parse(new TextDecoder().decode(value))};
}
function write(k,x){
 if(migrating){toast('Protection in progress. Please try the change again.');return false;}
 entries[k]=JSON.stringify(x);dirty=true;
 if(secret){
  const key=secret,s=salt,data=JSON.stringify(entries),ticket=generation;
  queue=queue.then(async()=>{
   if(ticket!==generation)return;
   const blob=await seal(key,s,data);
   if(ticket!==generation)return;
   if(saved()!==revision)throw Error('changed');
   localStorage.setItem(VAULT,blob);revision=blob;dirty=false;
  }).catch(()=>{if(ticket===generation){secret=null;render();toast('Phone save failed. Changes are temporary. Check browser storage or other open tabs.')}});
 }
 return true;
}
function forget(){
 generation++;secret=null;salt=null;entries=Object.create(null);revision=null;dirty=false;
 window.AutismParents.lock();closeModal();window.speechSynthesis?.cancel();render();
}
function mode(){
 return secret?'Saving on this device · Encrypted':saved()?'Locked · New changes are temporary':'Temporary · Changes clear on reload';
}
function storagePanel(){
 const exists=!!saved(), old=legacy().length;
 return `<section class="card"><h2>${mode()}</h2>
 <p>Use a personal device with a screen lock. The app has no cloud account, remote controls, automatic alerts or syncing. Never enter a diagnosis, medical record, password, address or identifying details about a child.</p>
 ${old?'<div class="notice warn"><strong>Older unencrypted entries detected ('+old+').</strong> Close all other Hub tabs and older app windows. '+(secret?'<button type="button" class="btn" id="protectLegacy">Protect older entries</button>':'Create or unlock the private store below to protect them.')+' Compatible records will be restored; conflicting or unsupported originals will be kept in an encrypted archive. Nothing is removed without your approval and a verified encrypted copy.</div>':''}
 ${secret?'<button class="btn" id="lockPhone">Lock now</button>':canStore()?`<form autocomplete="off" spellcheck="false" id="vaultForm"><p>${exists?'Unlocking replaces this temporary session with the saved copy.':'Create a passphrase to save this session on this trusted device. Use at least 12 characters. There is no reset or recovery.'}</p>
 <label>Private passphrase <input name="pass" type="password" required minlength="12" maxlength="160" autocomplete="off"></label>
 ${exists?'':'<label>Repeat passphrase <input name="repeat" type="password" required autocomplete="off"></label><label><input type="checkbox" required> This is my personal device. I have reviewed browser and device backups.</label>'}
 <button class="btn">${exists?'Unlock saved information':'Save on this device'}</button><p role="status" id="vaultMsg"></p></form>`:'<p>Saving is available in supported phone browsers, or on a trusted device with existing older entries or an existing private store. This session stays in memory.</p>'}
 <p>Leaving the app locks an open phone store. Clearing browser data, losing your phone or forgetting your passphrase can cause permanent loss. Browser detection cannot verify device ownership. Close older versions of the Hub before protecting older records. Copies in device backups cannot be erased by this app. Your device may back up browser data. Check your device settings before saving.</p>
 <button class="btn warning" id="clearData">Erase entries on this device</button><p>Erases temporary and saved Hub entries, including older tasks, contacts, routines and support cards. Parental settings, game-time counters and accessibility preferences are separate. Clear site data to remove those too. That may affect other MEDTells tools.</p></section>`;
}
document.addEventListener('submit',async e=>{
 const form=e.target;if(form.id!=='vaultForm')return;e.preventDefault();
 if(!canStore()||secret||migrating)return;
 const msg=form.querySelector('#vaultMsg'),raw=saved(),pass=form.elements.pass.value,repeat=form.elements.repeat;
 if((!!repeat===!!raw)||pass.trim().length<12||(repeat&&pass!==repeat.value)){msg.textContent='Check your passphrase and reload if the phone store changed.';return}
 if(raw&&dirty&&!confirm('Replace temporary changes with your saved entries?'))return;
 const ticket=generation;form.querySelector('button').disabled=true;msg.textContent='Working on this device…';
 try{
  if(raw){
   const opened=await unseal(pass,raw);
   if(ticket!==generation||!form.isConnected||saved()!==raw)return;
   entries=Object.assign(Object.create(null),opened.data);secret=opened.key;salt=opened.s;revision=raw;
  }else{
   const s=bytes(16),key=await derive(pass,s),blob=await seal(key,s,JSON.stringify(entries));
   if(ticket!==generation||!form.isConnected||saved())return;
   localStorage.setItem(VAULT,blob);secret=key;salt=s;revision=blob;
  }
  dirty=false;form.reset();render();toast('Private storage unlocked.');
 }catch{msg.textContent='Could not open phone storage. Check your passphrase and storage settings.'}
 finally{form.querySelector('button').disabled=false}
});
function lockPhone(){
 window.speechSynthesis?.cancel();
 if(document.getElementById('parent-settings')||document.getElementById('parent-unlock')||document.getElementById('parent-create')){
  window.AutismParents.lock();render();
 }
 if(!secret&&!document.getElementById('vaultForm'))return;
 const pending=queue; const wasOpen=!!secret;
 if(wasOpen){
  secret=null;entries=Object.create(null);salt=null;dirty=false;
  closeModal();window.AutismParents.lock();render();
  pending.then(()=>{if(!secret)revision=null});
 }else{generation++;document.getElementById('vaultForm')?.reset()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)lockPhone()});
window.addEventListener('pagehide',()=>{if(secret)lockPhone();else forget()});
window.addEventListener('storage',e=>{if(e.key===VAULT||e.key===null||e.key?.startsWith(KEY))forget()});
document.addEventListener('click',e=>{
 if(e.target.id==='protectLegacy'&&secret&&!migrating&&confirm('Protect older Hub entries on this device? Compatible entries are restored; conflicts or unsupported originals are archived inside the encrypted store. Only verified encrypted copies will replace the older plaintext entries. Close other Hub tabs before continuing.')){void migrateLegacy();return;}
 if(e.target.id==='lockPhone')lockPhone();
 if(e.target.id==='clearData'&&!migrating&&confirm('Erase Hub entries, including locked and older entries? This cannot be undone.')){
  try{generation++;localStorage.removeItem(VAULT);legacy().forEach(k=>localStorage.removeItem(k));forget();toast('Hub entries erased.')}catch{forget();toast('Clear browser site data to finish erasing.')}
 }
});
function privacy(){return pageHead('Privacy & disclosures','How Autism 360 works on your device.')+storagePanel()+archivePanel()+`
<section class="card"><h2>What stays here</h2>
<p>Tasks, contact details, checklists, support choices and check-ins stay in this session unless you choose encrypted phone storage. MEDTells does not receive these entries. Someone using an unlocked session may see them. Avoid shared devices. Only enter contact details with permission.</p>
<p>Local parental controls store settings, a PIN verifier and game time in this browser. They do not verify guardianship or control the operating system. Adults should supervise children and review links together.</p>
<h2>What can leave this app</h2><p>Your browser requests public app files. Hosting providers may process technical details such as your IP address and requested pages. Device backups, keyboards and browser features follow your device settings. External websites, maps, phone calls and emails use separate services. Their own privacy policies apply. Do not share private information through these channels.</p>
<h2>Support and safety</h2><p>Activities are optional tools for everyday support and recreation. They do not diagnose or treat any condition. Skip any activity that feels uncomfortable. A check-in only appears on this screen. No one is notified. For an emergency, contact local emergency services directly.</p>
<h2>Games and copyright</h2><p>Third-party names and marks belong to their owners. Links do not imply endorsement. Follow each publisher’s terms before copying or distributing materials. For privacy, accessibility or copyright questions, email <a href="mailto:team@medtells.com">team@medtells.com</a> with the page and a general description only. Do not send client details.</p>
<a href="/privacy/">Website privacy</a> · <a href="/terms/">Terms</a></section>`;}
const plans={
 Morning:['Get ready','Have breakfast','Check today’s plan','Pack what you need'],
 School:['Check the timetable','Gather supplies','Choose a break spot','Review the next class'],
 Work:['Check the start time','Pick one task','Plan a break','Check what comes next'],
 Travel:['Check the route','Bring a ticket or pass','Find the stop','Check the return route'],
 Appointment:['Check the time','Prepare questions','Bring a comfort item','Ask about next steps'],
 Evening:['Put things away','Choose tomorrow’s clothes','Take quiet time','Get ready for sleep']
};
const phrases=['I can point to pictures','I prefer typing','Give me time to respond','Ask one question at a time','Please lower the lights','Please avoid touching me','I need a quiet place','Tell me before plans change'];
const icons=['✓','✋','🆘','⏸','⌛','⛔','🤫','💧','🍽','💬','🙋','↩','❓','♡'];
let transition;
function planPanel(){
 const title=Object.hasOwn(plans,read('plan'))?read('plan'):'Morning';
 const tasks=plans[title],done=read('steps_'+title)||[],left=tasks.filter((_,i)=>!done.includes(i));
 return `<section class="card" id="planPanel"><h2>My day, one step at a time</h2>
 <label>Choose a checklist <select id="dayPlan">${Object.keys(plans).map(t=>`<option ${t===title?'selected':''}>${t}</option>`).join('')}</select></label>
 <div class="firstThen" role="status"><div>First<strong>${left[0]||'All done'}</strong></div><div>Then<strong>${left[1]||'Choose a break'}</strong></div></div>
 ${tasks.map((t,i)=>`<label class="step"><input type="checkbox" data-step="${i}" ${done.includes(i)?'checked':''}> ${t}</label>`).join('')}
 <div class="actions"><button class="btn secondary" id="restartPlan">Start over</button><button class="btn secondary" id="transition">Remind me in 2 minutes</button></div>
 <p id="reminder" role="status">A silent reminder appears here while this page stays open.</p></section>`;
}
function cardPanel(){
 const picks=read('support')||[];
 return `<section class="card"><h2 id="supportTitle">How to support me</h2><p>Choose what fits. Show your card to someone beside you.</p>
 ${phrases.map((p,i)=>`<label class="step"><input type="checkbox" data-pref="${i}" ${picks.includes(i)?'checked':''}> ${p}</label>`).join('')}
 <button id="showSupport" class="btn">Show my card</button></section>`;
}
function checkPanel(){
 return `<section class="card"><h2>Check in together</h2><p>Show someone nearby how you feel. No message is sent. This is not an emergency alert.</p><div class="actions">${['I’m ready','I need a break','Please help me','Clear'].map(x=>`<button type="button" class="btn secondary" data-feel="${x}">${x}</button>`).join('')}</div><p class="autism-message" role="status" id="feeling"></p><a data-route href="/autism-hub/everyday/">Open routines and my support card</a></section>`;
}
function familyLink(){return pageHead('Family time','Use one phone together. No remote pairing or location sharing.')+checkPanel()+planPanel()+'<a class="btn" data-route href="/autism-hub/parents/">Parental controls</a>'}
function account(){return pageHead('Phone storage','No online account is needed.')+storagePanel()}
function status(){return pageHead('Check this device','See what is available on this phone or browser.')+`
<section class="card"><h2>Autism 360 · v${V}</h2>
<p><strong>Launch mode</strong> · ${standalone()?'Running as an installed app':'Browser tab. Open the app icon to verify an installed copy.'}</p>
<p><strong>Connection</strong> · <span id="onlineStatus">${navigator.onLine?'Online':'Offline'}</span></p>
<p><strong>Offline tools</strong> · <span id="cacheStatus" role="status">Checking the local copy…</span></p>
<p><strong>Personal entries</strong> · ${mode()}</p><p>Remote sign-in is not connected. No device pairing or cloud backup is provided by this app.</p>
<p>After the offline tools are ready, try the communication board or games with airplane mode on. Outside websites, donation pages and streamed videos need a connection.</p>
<div class="actions"><button class="btn" id="installHero">Install app or get help</button><button class="btn secondary" id="refreshCheck">Check again</button><a data-route class="btn secondary" href="/autism-hub/privacy/">Privacy &amp; disclosures</a></div></section>`}
async function checkCache(){
 const out=document.getElementById('cacheStatus');if(!out)return;
 out.textContent='Checking the local copy…';
 if(!('serviceWorker' in navigator)||!('caches' in window)){out.textContent='Offline storage is unavailable in this browser.';return}
 try{
  const worker=navigator.serviceWorker.controller;
  if(!worker){out.textContent='Preparing offline tools. Stay online, then check again.';return}
  const channel=new MessageChannel();
  const result=await new Promise(resolve=>{
   const timeout=setTimeout(()=>resolve(null),4000);
   channel.port1.onmessage=e=>{clearTimeout(timeout);resolve(e.data)};
   worker.postMessage('autism-hub-cache-status',[channel.port2]);
  });
  channel.port1.close();
  out.textContent=result?.ready?'Ready on this device. All '+result.count+' app files are cached.':'Offline copy incomplete. Reopen online and check again.';
 }catch{out.textContent='Could not verify the offline copy.'}
}
navigator.serviceWorker?.addEventListener('controllerchange',checkCache);
function gamePicker(){
 showModal('Choose a game room',`<p>Pick whichever room suits you. Pocket Garden and Shape Studio are untimed in every room.</p><div class="roomList">${['child','teen-tween','senior'].map(k=>`<a class="btn secondary" data-route href="${href(k+'/games')}">${esc(C[k].title)} · ${C[k].games.length} games</a>`).join('')}</div>`);
}
function homeExtras(){return `<section class="card give"><div><strong style="display:inline-block;background:#ffdfa1;color:#483419;border-radius:24px;padding:5px 14px">Coming Soon</strong><h2>A classroom at my pace</h2><p>Practice as a learner or educator. Try the screen version or optional VR. Vibration starts off. Opens in a separate tab.</p></div><a class="btn" href="/autism-hub/classroom/" target="_blank" rel="noopener noreferrer">Try the classroom demo</a></section><section class="card give"><div><h2>Support autism families</h2><p>For adults · Optional giving through a separate website. The app sends no saved entries. Review the recipient and terms before donating.</p></div><a class="btn" href="https://medtells.com/autism-family-support/" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Donate to Support Autism</a></section>`}
function standalone(){return window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
function installHelp(){
 if(standalone()){toast('Autism 360 is open as an installed app.');return}
 if(pendingInstall){const ev=pendingInstall;pendingInstall=null;ev.prompt().catch(installHelp);return}
 showModal('Install Autism 360',`<p><strong>iPhone or iPad</strong> · Open in Safari, tap Share, then Add to Home Screen and Add.</p><p><strong>Android</strong> · In Chrome, open the menu and choose Add to Home screen or Install app.</p><p><strong>Windows</strong> · In Chrome or Edge, choose the install icon in the address bar when available.</p><p>Open the new Autism 360 icon to verify installation. Open the app online once to prepare offline tools. Some browsers keep installed app data separate.</p>`);
}
function resetReminder(){clearTimeout(transition);transition=null}
document.addEventListener('change',e=>{
 const b=e.target;
 if(b.id==='dayPlan'||b.hasAttribute('data-step')){
  const title=document.getElementById('dayPlan').value;
  write('plan',title);
  if(b.id!=='dayPlan')write('steps_'+title,Array.from(document.querySelectorAll('[data-step]:checked'),n=>Number(n.dataset.step)));
  resetReminder();document.getElementById('planPanel').outerHTML=planPanel();
  document.querySelector(b.id===''?'[data-step="'+b.dataset.step+'"]':'#dayPlan')?.focus();
 }
 if(b.hasAttribute('data-pref'))write('support',Array.from(document.querySelectorAll('[data-pref]:checked'),n=>Number(n.dataset.pref)));
 if(b.id==='voiceLevel')write('volume',Number(b.value));
 if(b.id==='calmView'){write('calm',b.checked);document.documentElement.classList.toggle('calmView',b.checked)}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='refreshCheck')checkCache();
 if(b.dataset.quick==='games'){gamePicker();return}
 if(b.dataset.quick){
  const id=b.dataset.quick;navigate(href('everyday'));const node=document.getElementById(id);
  if(node){node.tabIndex=-1;node.focus({preventScroll:true});node.scrollIntoView({block:'start',behavior:'instant'})}
  return;
 }
 if(b.id==='helpNow'){
  closeModal();
  if(!document.getElementById('communication-heading'))navigate(href('everyday'));
  const title=document.getElementById('communication-heading');
  title.focus({preventScroll:true});title.scrollIntoView({block:'start',behavior:'instant'});
 }
 if(b.id==='showSupport'){
  const lines=phrases.filter((_,i)=>(read('support')||[]).includes(i));
  showModal('How to support me',lines.length?lines.map(p=>'<p class="supportLine">'+p+'</p>').join(''):'<p>Choose a preference to add it to this card.</p>');
 }
 if(b.dataset.feel)document.getElementById('feeling').textContent=b.dataset.feel==='Clear'?'':b.dataset.feel;
 if(b.id==='restartPlan'){resetReminder();write('steps_'+document.getElementById('dayPlan').value,[]);document.getElementById('planPanel').outerHTML=planPanel()}
 if(b.id==='transition'){
  const out=document.getElementById('reminder');
  if(transition){resetReminder();out.textContent='Reminder canceled.';b.textContent='Remind me in 2 minutes';return}
  b.textContent='Cancel reminder';out.textContent='Reminder set. Stay on this page.';
  transition=setTimeout(()=>{transition=null;out.textContent='Ready for your next step? Take more time if you need it.';b.textContent='Remind me in 2 minutes'},120000);
 }
});
function prepare(){
 checkCache();
 document.querySelectorAll?.('#root a[href^="/"]:not([href^="/autism-hub/"])').forEach(a=>{
  a.href='https://medtells.com'+a.getAttribute('href');a.rel='noopener noreferrer';a.target='_blank';
 });
 resetReminder();
 document.documentElement.classList.toggle('calmView',!!read('calm'));
 const btn=document.getElementById('installPwa');
 if(btn)btn.textContent=standalone()?'Installed ✓':'Install app';
}
window.addEventListener('appinstalled',()=>{document.getElementById('installPwa').textContent='Installed ✓';toast('Autism 360 installed.')});
let pendingInstall=null, menuOpen=false, activeGame=null, activeTimers=[];
const timer=(fn,ms)=>{const id=setTimeout(fn,ms);activeTimers.push(id);return id;};
function cleanGame(){window.AutismParents.stopGame();for(const id of activeTimers)clearTimeout(id);activeTimers=[];activeGame=null;}
function toast(msg){const old=document.querySelector('.toast');if(old)old.remove();const n=document.createElement('div');n.className='toast';n.setAttribute('role','status');n.textContent=msg;document.body.append(n);setTimeout(()=>n.remove(),4000);}
function navigate(path){window.speechSynthesis?.cancel();cleanGame();const u=new URL(path,location.origin);if(u.origin!==location.origin||!u.pathname.startsWith(ROOT))return;history.pushState(null,'',u.pathname);menuOpen=false;render();scrollTo({top:0,behavior:'instant'});}
function pageHead(title,info,back=''){return `<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/autism-hub/" data-route>Home</a> <span>›</span> ${back?`<a data-route href="${href(back)}">${esc(C[back]?.title||'Services')}</a> <span>›</span>`:''}<strong>${esc(title)}</strong></nav><div class="section-heading"><h1>${esc(title)}</h1><p>${esc(info)}</p></div>`;}
function header(active){return `<header class="app-header"><div class="header-wrap"><a href="/autism-hub/" data-route class="brand" aria-label="MEDTells Home"><img class="v2Logo" src="/autism-hub/assets/medtells-v2.webp" alt="MEDTells" width="84" height="84"><span><strong>Autism 360</strong><small>Family &amp; everyday support</small></span></a><div class="head-actions"><button class="btn small" type="button" id="helpNow">Help me communicate</button><button type="button" class="btn small secondary install-btn" id="installPwa">Install Mobile APP (PWA)</button><button type="button" class="btn small menu-toggle" id="toggleMenu" aria-controls="mainNav" aria-expanded="${menuOpen}">☰ Menu</button></div></div><nav class="nav-links ${menuOpen?'open':''}" id="mainNav" aria-label="Primary">${[['','Home'],['everyday','Everyday tools'],['resources','Resource library'],...SERVICE_LINKS.map(x=>[x.k,x.title]),['all-services','All services']].map(([k,n])=>`<a href="${href(k)}" data-route ${active===k?'aria-current="page"':''}>${esc(n)}</a>`).join('')}</nav></header><div class="phone-strip"><strong>Private beta · Use sample information only</strong> · <a data-route href="/autism-hub/privacy/">${mode()} · Privacy &amp; disclosures</a>${legacy().length?' · <a data-route href="/autism-hub/privacy/">Protect older unencrypted entries</a>':''}</div>`;}
function footer(active){return `<footer class="footer"><strong>MEDTells Autism 360 · Caregiver Hub v${V}</strong><p>Personal entries stay in this app on your device. No cloud sync.</p><a data-route href="/autism-hub/status/">Check this device</a> · <a data-route href="/autism-hub/parents/">Parental controls</a> · <a data-route href="/autism-hub/link/">Family time</a> · <a data-route href="/autism-hub/privacy/">Privacy &amp; disclosures</a> · <a href="/privacy/">Website privacy</a> · <a href="/terms/">Terms</a> · <a href="/support/">Support</a> · <a href="/">MEDTells home</a></footer>`;}
function mascotHead(k,title,description,tagline){
 return `<section class="workspace-hero space-${esc(k)}"><div class="workspace-intro"><span class="workspace-kicker">AUTISM 360 · ${esc(tagline)}</span><h1>${esc(title)}</h1><p>${esc(description)}</p><div class="workspace-pills"><span>✓ Works on this device</span><a data-route href="/autism-hub/status/">Check installation &amp; offline access</a></div></div><img class="workspace-mascot" width="480" height="420" src="/assets/family-care.webp" alt="Illustrative family care photograph" decoding="async"></section>`;
}
function projectPanel(k){
 const projects=(read('projects_'+k)||[]).slice(0,40);
 return `<section class="workspace-projects" aria-label="Your saved projects"><div class="workspace-project-head"><div><span class="workspace-eyebrow">MY PROJECT SPACE</span><h2>${k==='daily'?'Your Caregiver Hub projects':'Your '+esc(C[k]?.title||'personal')+' projects'}</h2><p>Plan a task and mark it done. Temporary tasks clear when you reload.</p></div><span class="workspace-count">${projects.filter(x=>x.done).length} / ${projects.length} done</span></div>
 <form autocomplete="off" spellcheck="false" id="workspaceForm" data-area="${esc(k)}" class="workspace-form"><label for="workspaceEntry">Add a project or task</label><div class="workspace-form-row"><input id="workspaceEntry" name="project" maxlength="100" placeholder="What would you like to work on?" required autocomplete="off"><button class="btn" type="submit">+ Add task</button></div><small>Use Phone storage to keep changes after reload. Do not enter medical, child-safety or other sensitive records.</small></form>
 <div class="workspace-project-list">${projects.length?projects.map((x,i)=>`<div class="workspace-project-row ${x.done?'completed':''}"><span aria-hidden="true">${x.done?'✅':'📝'}</span><span class="workspace-task-name">${esc(x.title)}</span><button type="button" class="btn small secondary" data-project-toggle="${i}" data-area="${esc(k)}">${x.done?'Reopen':'Done'}</button><button type="button" class="btn small ghost" data-project-delete="${i}" data-area="${esc(k)}">Remove</button></div>`).join(''):'<p class="workspace-empty">🌱 Your project space is ready. Add your first task above.</p>'}</div></section>`;
}

const AUTISM_RESOURCES=[["📺","Autism TV","Watch education, narrated shows and entertainment.","/autism-tv/channel-3/"],["📰","Autism Global News","News and self-advocacy stories.","/autism-tv/news/"],["🎬","Autism TV special","Explore the special program.","/autism-tv/special/"],["📚","Education","Explore the education channel.","/autism-tv/channel-3/#education"],["🎓","Training","Explore learning for families and professionals.","/autism-tv/channel-3/#training"],["🎧","Podcasts","Find audio and conversation resources.","/autism-tv/channel-3/#podcasts"],["🎮","Entertainment","Find media and activities.","/autism-tv/channel-3/#entertainment"],["💬","Family support","Explore MEDTells autism resources.","/autism/"],["🧩","Autism 360","Explore the program and connected support model.","/autism-360/"],["🥽","Immersive learning","Proposed VR, AR and Phoenix Haptics learning.","/autism/immersive-learning/"],["❤️","Family Support Fund","Learn about the proposed membership assistance program.","/autism-family-support/"],["🏥","Healthcare","Explore MEDTells healthcare navigation.","/healthcare/"],["🤝","GIGANZO","Explore the existing senior and community resources.","https://giganzo.com/"],["📱","Mobile APPS","Open the five everyday support apps.","/mobile-apps/"],["📶","GreenBridge Mobile","Optional wireless connectivity and separate GREEN wrAPP.","/greenbridge/"],["🏛️","Government support","Explore general disability benefits information.","https://www.usa.gov/disability-benefits"],["🗺️","Maps","Find places using external maps.","/autism-hub/maps/"],["🔗","Trusted contacts","Check in together on one screen.","/autism-hub/link/"],["🔒","Parental controls","Local supervision settings; not device-wide controls.","/autism-hub/parents/"],["☎️","Contact MEDTells","Get assistance finding the right service.","/support/"]];
const COMMUNICATION_CHOICES=['Yes','No','I need help','I need a break','Please give me time','I want to stop','I need a quieter place','I need water','I am hungry','I feel uncomfortable','I want to join','I would rather not','Please explain again','Thank you'];
const ROUTINE_CHOICES=['Get ready','Have breakfast','Prepare for the day','Learn or work','Take a break','Have a meal','Enjoy an activity','Get ready for bed'];
const EXTERNAL_AUTISM_RESOURCES=[["🎓","Vanderbilt TRIAD","Browse autism education and training materials.","https://vkc.vumc.org/vkc/resources/autism/","Education & training"],["🎓","Vanderbilt educator resources","Explore classroom strategies and teaching resources.","https://vkc.vumc.org/vkc/triad/ebp-resources","Education & training"],["🎓","Vanderbilt Families First","Find caregiver education videos and resources.","https://familiesfirst.vkcsites.org/online-education-portal/","Education & training"],["🎓","Autism Society education","Explore school supports and educational rights.","https://autismsociety.org/resources/education/","Education & training"],["🎓","CDC autism materials","Find public health information and educational resources.","https://www.cdc.gov/autism/communication-resources/index.html","Education & training"],["🎓","UNC AFIRM","Explore professional learning modules and educational practices.","https://afirm.fpg.unc.edu/afirm-modules/","Education & training"],["🎓","Organization for Autism Research — Educators","Find classroom guides and professional learning materials.","https://researchautism.org/educators/educator-resources/","Education & training"],["🤝","Autistic Self Advocacy Network (ASAN)","Explore autistic-led resources about rights, choices and participation.","https://autisticadvocacy.org/resources/","Self-advocacy & adult life"],["🤝","Association for Autism and Neurodiversity (AANE)","Find information about neurodiversity, adult life and support.","https://aane.org/autism-info-faqs/","Self-advocacy & adult life"],["🤝","Harvard Adult Autism Resources","Browse resources for adulthood, aging and life transitions.","https://www.adult-autism.health.harvard.edu/resources/","Self-advocacy & adult life"],["🤝","Charting the LifeCourse","Explore tools for life planning and community participation.","https://lifecoursenexus.org/","Self-advocacy & adult life"],["🤝","Autism Speaks — Adult resources","Find another perspective on adult services and transition planning.","https://www.autismspeaks.org/resources-autistic-adults","Self-advocacy & adult life"],["💬","Project Core — Communication systems","Explore core vocabulary and communication supports.","https://project-core.com/communication-systems/","Communication & AAC"],["💬","Project Core — Teaching supports","Find materials for supporting communication in learning settings.","https://project-core.com/implementation-resources/","Communication & AAC"],["💬","AssistiveWare — AAC resources","Explore accessible communication information and tools.","https://www.assistiveware.com/resources","Communication & AAC"],["💬","Autism Internet Modules","Explore online learning on autism and support practices.","https://autisminternetmodules.org/","Communication & AAC"],["👪","Sesame Workshop — Autism","Find age-appropriate family learning and inclusion resources.","https://sesameworkshop.org/topics/autism/","Children & family support"],["👪","Autism Society helpline","Find information and referral assistance from the provider.","https://autismsociety.org/helpline/","Children & family support"],["👪","Autism Society local support","Find local affiliates and community support.","https://autismsociety.org/local-support/","Children & family support"],["👪","Center for Parent Information and Resources","Find a parent center for disability and educational support.","https://www.parentcenterhub.org/find-your-center/","Children & family support"],["👪","CDC information for families","Find general autism information and developmental resources.","https://www.cdc.gov/autism/about/information-for-families.html","Children & family support"],["👪","Operation Autism","Explore resources for military-connected families.","https://operationautism.org/","Children & family support"],["💼","Hire Autism — Organization for Autism Research","Explore employment preparation and job-search resources.","https://researchautism.org/self-advocates/job-seekers-resources/","Employment & accommodations"],["💼","Autism Society employment","Explore employment inclusion and support.","https://autismsociety.org/employment/","Employment & accommodations"],["💼","Job Accommodation Network","Find workplace accommodation ideas and guidance.","https://askjan.org/disabilities/Autism-Spectrum.cfm","Employment & accommodations"],["🏥","Autism Society health and well-being","Find information about accessible healthcare and well-being.","https://autismsociety.org/resources/health-wellness/","Healthcare & well-being"],["🏥","AASPIRE Healthcare Toolkit — Organization for Autism Research","Explore tools for preparing for healthcare visits and discussing accommodations.","https://researchautism.org/product/aaspire-healthcare-toolkit/","Healthcare & well-being"],["🏛️","Nevada Autism Treatment Assistance Program","Review program details and eligibility with the Nevada provider.","https://navigator.nv.gov/resource/autism-treatment-assistance-program-atap/","Government & local assistance"],["🏛️","Nevada 211","Search Nevada community autism support services.","https://www.nevada211.org/disability-services/autism-support-services/","Government & local assistance"]];
const RESOURCE_CATEGORIES=['MEDTells & connected services',"Education & training","Self-advocacy & adult life","Communication & AAC","Children & family support","Employment & accommodations","Healthcare & well-being","Government & local assistance"];
function autismResources(){
 const entries=[...AUTISM_RESOURCES.map(r=>[...r,RESOURCE_CATEGORIES[0]]),...EXTERNAL_AUTISM_RESOURCES];
 return pageHead('Autism Education, Resource & Support Center','Find educational resources, communication tools and lifelong support. Search and category filtering run on this device.')+`<section class="card autism-directory" aria-labelledby="resource-directory-heading"><h2 id="resource-directory-heading">Explore the resource library</h2><p>Choose from MEDTells resources and independent organizations. External destinations may require registration or fees.</p><div class="autism-resource-filters"><div><label for="autism-resource-search">Search resources</label><input id="autism-resource-search" type="search" placeholder="Try AAC, education, employment or family" autocomplete="off"></div><div><label for="autism-resource-category">Choose a category</label><select id="autism-resource-category"><option value="">All categories</option>${RESOURCE_CATEGORIES.map(category=>`<option value="${esc(category)}">${esc(category)}</option>`).join('')}</select></div></div><p id="autism-resource-count" role="status">${entries.length} resources</p><p class="muted">External links open the provider's website. Children should explore external sites with a trusted adult. Provider privacy policies, access requirements and terms apply.</p><div class="service-grid autism-resource-grid">${entries.map(([icon,title,desc,url,category])=>{const external=url.startsWith('https://');const provider=external?new URL(url).hostname.replace(/^www\\./,''):'MEDTells';return `<a class="service-card" data-autism-resource="${esc(title+' '+desc+' '+category+' '+provider)}" data-resource-category="${esc(category)}" href="${esc(url)}" ${url.startsWith(ROOT)?'data-route':''} ${external?'rel="noopener noreferrer" referrerpolicy="no-referrer"':''}><span class="emoji" aria-hidden="true">${icon}</span><span class="resource-category">${esc(category)}</span><h3>${esc(title)}</h3><p>${esc(desc)}</p><small class="resource-provider">${external?'External source: ':''}${esc(provider)}</small><span class="pill">${external?'Visit source ↗':'Open resource →'}</span></a>`;}).join('')}</div><p id="autism-resource-empty" hidden>No matches. Try another search or category.</p></section><section class="card autism-resource-notice" aria-labelledby="resource-rights-heading"><h2 id="resource-rights-heading">About these resources</h2><p>MEDTells provides independently written descriptions and links for general information and education. External organizations are not represented as partners, sponsors or endorsers merely because they are listed. Third-party materials and trademarks belong to their respective owners; follow the provider's terms. This directory does not reproduce third-party videos, courses, images, logos or documents.</p><p>Resources are not medical, legal or individualized educational advice. MEDTells does not guarantee external content, availability, eligibility, accessibility or suitability. Search and category selection are not transmitted by this directory. External websites may collect information under their own policies. Do not enter personal or health information in the search box.</p><p><a href="/privacy/">MEDTells privacy policy</a> · <a href="/terms/">Terms</a> · <a href="mailto:team@medtells.com?subject=Autism%20resource%20directory%20correction">Report a link, rights or accessibility concern</a></p></section>`;
}
function everyday(){
 const checked=read('visual_routine')||[];
 return pageHead('My everyday space','Choose what helps you. You do not have to complete every activity.')+
 `<section class="card" aria-labelledby="communication-heading"><h2 id="communication-heading" tabindex="-1">My communication board</h2><p>Tap a phrase to display it. You can choose to speak it aloud using your device. This is a simple communication aid, not a replacement for your preferred AAC system.</p><div class="autism-choice-grid">${COMMUNICATION_CHOICES.map((p,i)=>`<button class="btn secondary" type="button" data-communication="${i}"><span aria-hidden="true">${icons[i]} </span>${esc(p)}</button>`).join('')}</div><p id="communication-output" class="autism-message" role="status" aria-live="polite">Choose a phrase.</p><div class="actions"><button class="btn" type="button" id="communication-speak" disabled>Speak phrase</button><button class="btn secondary" id="communication-clear" type="button">Clear phrase</button></div><p class="muted">Speech depends on your browser and installed voices. A phrase is not sent to a caregiver or emergency service.</p></section>
 ${planPanel()}${cardPanel()}<section class="card" aria-labelledby="routine-heading"><h2 id="routine-heading">My visual routine</h2><p>Use this optional checklist in any order. Check your storage mode above before leaving.</p><div class="autism-routine-grid">${ROUTINE_CHOICES.map((p,i)=>`<label class="autism-routine-item"><input type="checkbox" data-routine="${i}" ${checked.includes(i)?'checked':''}> <span>${esc(p)}</span></label>`).join('')}</div><button class="btn secondary" id="routine-reset" type="button">Reset routine</button></section>
 <section class="card autism-quiet" aria-labelledby="quiet-heading"><h2 id="quiet-heading">Quiet space</h2><label class="step"><input id="calmView" type="checkbox" ${read('calm')?'checked':''}> Hide decorative images and reduce motion</label><label>Speech volume <input type="range" id="voiceLevel" min="0" max="1" step="0.1" value="${Number(read('volume')??0.7)}"></label><p>Choose a comfortable place. You can pause, reduce noise or light if you prefer, use your own sensory tools or ask someone for help. No sound, flashing images or countdown are started automatically.</p><div class="actions"><button class="btn secondary" id="quiet-toggle" type="button" aria-pressed="false">Show quiet screen</button></div><div id="quiet-screen" hidden><p>Take the time you need.</p><p>There is no task to finish.</p></div></section>
 <section class="card"><h2>More everyday tools</h2><div class="actions"><a class="btn secondary" data-route href="/autism-hub/anyone/">My contacts and shortcuts</a><a class="btn secondary" data-route href="/autism-hub/senior/">Appointments and planning</a><a class="btn secondary" data-route href="/autism-hub/all-services/">Games and other workspaces</a><a class="btn secondary" data-route href="/autism-hub/resources/">Autism resource library</a></div></section>`;
}
function filterAutismResources(){const search=document.getElementById('autism-resource-search'),category=document.getElementById('autism-resource-category');if(!search||!category)return;const q=search.value.trim().toLowerCase(),cat=category.value;let n=0;document.querySelectorAll('[data-autism-resource]').forEach(a=>{const match=(!cat||a.dataset.resourceCategory===cat)&&q.split(/\s+/).every(word=>a.dataset.autismResource.toLowerCase().includes(word));a.hidden=!match;if(match)n++;});document.getElementById('autism-resource-count').textContent=n+' resources';document.getElementById('autism-resource-empty').hidden=n!==0;}
document.addEventListener('input',e=>{if(e.target.id==='autism-resource-search')filterAutismResources();});
document.addEventListener('change',e=>{if(e.target.id==='autism-resource-category')filterAutismResources();});
document.addEventListener('change',e=>{if(!e.target.matches('[data-routine]'))return;const n=Number(e.target.dataset.routine);if(!Number.isInteger(n)||n<0||n>=ROUTINE_CHOICES.length)return;const selected=new Set(read('visual_routine')||[]);if(e.target.checked)selected.add(n);else selected.delete(n);if(!write('visual_routine',[...selected]))e.target.checked=!e.target.checked;});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-communication],#communication-speak,#communication-clear,#routine-reset,#quiet-toggle');if(!b)return;
 const out=document.getElementById('communication-output'),speak=document.getElementById('communication-speak');
 if(b.hasAttribute('data-communication')){const p=COMMUNICATION_CHOICES[Number(b.dataset.communication)];if(!p)return;out.textContent=p;speak.disabled=false;}
 else if(b.id==='communication-clear'){if('speechSynthesis'in window)speechSynthesis.cancel();out.textContent='Choose a phrase.';speak.disabled=true;}
 else if(b.id==='communication-speak'){if('speechSynthesis'in window&&'SpeechSynthesisUtterance'in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(out.textContent);const voices=speechSynthesis.getVoices();const local=voices.find(v=>v.localService&&v.lang.toLowerCase().startsWith('en'));if(!local){toast('No local English voice available. You can show the phrase instead.');return;}u.volume=Number(read('volume')??0.7);u.voice=local;u.lang=local.lang;speechSynthesis.speak(u);}else toast('Speech is not available. You can show the phrase instead.');}
 else if(b.id==='routine-reset'){if(write('visual_routine',[])){document.querySelectorAll('[data-routine]').forEach(x=>x.checked=false);toast('Routine reset.');}}
 else if(b.id==='quiet-toggle'){const panel=document.getElementById('quiet-screen');panel.hidden=!panel.hidden;b.closest('.autism-quiet').classList.toggle('quietFull',!panel.hidden);window.speechSynthesis?.cancel();b.setAttribute('aria-pressed',String(!panel.hidden));b.textContent=panel.hidden?'Show quiet screen':'Close quiet screen';}
});

function home(){
const quick=[['🔒','Parental controls','/autism-hub/parents/'],['📍','Find Phone','/autism-hub/find-phone/'],['💬','My communication & routines','/autism-hub/everyday/'],['📚','Autism resource library','/autism-hub/resources/'],['💬','Help & resources','/autism-hub/help/'],['📺','Autism TV','/autism-tv/channel-3/'],['📰','Autism News','/autism-tv/news/'],['🏛️','Government support','https://www.usa.gov/disability-benefits'],['🗺️','Maps','/autism-hub/maps/'],['📅','Daily checklists','planPanel'],['🌿','Quiet space','quiet-heading'],['💚','My support card','supportTitle'],['✓','Check this device','/autism-hub/status/'],['🔗','Family time','/autism-hub/link/'],['🧩','Games','games'],['🔐','Phone storage','/autism-hub/account/']];
return mascotHead('daily','Welcome to MEDTells Autism 360','Your everyday hub for autistic people of all ages, families, caregivers, educators and support teams. Choose what matters to you, at your own pace.','MEDTELLS · YOUR FAMILY HOME')+`<div class="section-heading"><h2>What would you like to do today?</h2></div><div class="hub-quick-grid">${quick.map(([i,n,u])=>!u.startsWith('/')&&!u.startsWith('https:')?`<button class="hub-quick" type="button" data-quick="${u}"><span aria-hidden="true">${i}</span><strong>${n}</strong></button>`:`<a class="hub-quick" href="${u}" ${u.startsWith(ROOT)?'data-route':''}><span aria-hidden="true">${i}</span><strong>${n}</strong></a>`).join('')}</div>`+`<section class="card autism-start"><h2>Your space. Your choices.</h2><p>Use a communication board, visual routine and quiet space, or browse all of the autism resources in one place.</p><div class="actions"><a data-route class="btn" href="/autism-hub/everyday/">Open my everyday space</a><a data-route class="btn secondary" href="/autism-hub/resources/">Explore all autism resources</a></div></section>`+(!route(location.pathname)?homeExtras():'')+projectPanel('daily')+`<div class="notice warn">Adult supervision is recommended for children. Do not store identifying child information, medical records or confidential data. This is not an emergency or location monitoring service. In a US emergency call 911.</div><div class="actions"><a class="btn secondary" href="/autism/">Autism 360</a><a class="btn secondary" href="/healthcare/">Healthcare Orchestrator</a></div>`;
}
function help(){return pageHead('Help & resources','General information and family resources.')+`<div class="card"><a class="btn secondary" href="/autism/">Autism 360 resources</a> <a class="btn secondary" data-route href="/autism-hub/resources/">Find MEDTells autism resources</a><p>External services have separate privacy settings. Do not submit private information.</p></div>`;}
function finderLink(url,label,primary=false){
 return `<a class="btn ${primary?'':'secondary'}" href="${url}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${label} ↗</a>`;
}
function finderEntry(){
 return `<section class="card finder-entry"><div><h2>Find a family phone</h2><p>Use Apple or Google with family permissions or voluntary sharing.</p></div><a class="btn" data-route href="/autism-hub/find-phone/">Find Phone</a></section>`;
}
function finder(){
 const apple=finderLink('https://www.icloud.com/find/','Open Apple Find Devices',true);
 const google=finderLink('https://www.android.com/find/','Open Google Find Hub',true);
 const maps=finderLink('https://www.google.com/maps/','Open Google Maps',true);
 return pageHead('Find Phone','Start on the parent’s phone. Choose the situation that fits.')+`
 <div class="finder-intro"><strong>Looking for a phone that is already missing?</strong>
 Use an existing family connection or sharing permission. A phone number or Autism 360 PIN cannot locate another device. Check the time on the map. A device location may be old or approximate and may not be where the person is now.</div>
 <div class="finder-options">
 <section class="card"><h2>My child’s managed phone</h2><p>For a parent or guardian managing the child’s device. Explain location sharing to your child and set it up together.</p>
 <details><summary>Child’s iPhone</summary>
 <p><strong>On the parent’s iPhone</strong> · Open <b>Find My → Devices</b> and choose the child’s iPhone. On another phone, try the Apple website with your own family account.</p>
 <div class="actions">${apple}</div>
 <h3>First-time setup</h3>
 <ol><li>Set up Apple Family Sharing and add the child’s account.</li><li>On the child’s iPhone, open Settings, tap the account name, then Find My. Turn on Find My iPhone.</li><li>In Settings → Family → Location Sharing, share with the parent. Check that the device appears on the parent’s phone.</li></ol>
 ${finderLink('https://support.apple.com/en-us/105107','Apple family setup')}</details>
 <details><summary>Child’s Android phone</summary>
 <p><strong>On the parent’s phone</strong> · In Google Family Link, tap <b>Location</b> and choose your child. For a missing device, open Find Hub with the supervising account and look under <b>Family devices</b>.</p>
 <div class="actions">${google}</div>
 <h3>First-time setup</h3>
 <ol><li>Use Family Link to supervise the child’s Google account on the Android phone.</li><li>On the parent’s phone, open Family Link → Location → Set up location. Select the child and follow the prompts.</li><li>Check that location is enabled on the child’s phone. Confirm the device appears on the parent’s map.</li></ol>
 ${finderLink('https://support.google.com/families/answer/7103413?hl=en','Google family setup')}</details>
 </section>
 <section class="card"><h2>An adult sharing by choice</h2><p>The adult chooses the recipient and duration on their own phone. They can decline or stop at any time. Use your own account to view a location they have shared.</p>
 <details><summary>Both phones are iPhones</summary>
 <p><strong>On the parent’s phone</strong> · Open <b>Find My → People</b> and tap the adult’s name after they share.</p>
 <h3>On the adult’s iPhone</h3>
 <ol><li>Open Find My → People, tap + and choose Share My Location.</li><li>Select the parent, tap Send and choose a duration. Try one hour for a short check-in.</li><li>To stop early, select the parent in People and choose <b>Stop Sharing My Location</b>.</li></ol>
 ${finderLink('https://support.apple.com/en-us/105104','Apple sharing guide')}</details>
 <details><summary>Android or a mix of phones</summary>
 <p><strong>On the parent’s phone</strong> · In the Google Maps app, tap your profile picture → <b>Location sharing</b> and select the adult’s profile. If the website opens, switch to the Maps app.</p>
 <div class="actions">${maps}</div>
 <h3>On the adult’s phone</h3>
 <ol><li>Open Google Maps, tap the profile picture and choose Location sharing → New share.</li><li>Choose a duration, select the parent’s Google account directly and tap Share. Avoid public links.</li><li>To stop, open Location sharing, choose the parent and tap <b>Stop</b>.</li></ol>
 ${finderLink('https://support.google.com/maps/answer/15437054?hl=en','Google sharing guide')}</details>
 </section></div>
 <section class="card"><h2>Before you ring a phone</h2><p>Check the map first. A loud sound can be distressing. Use Play Sound only if appropriate. Autism 360 never rings a phone automatically.</p>
 <p><strong>Privacy</strong> · MEDTells does not request coordinates or keep a location history. The buttons open outside services in a separate tab. Apple or Google may process and store location data under their own settings and policies. Skip location sharing if you need all data to stay on the phone.</p>
 <p>Instructions are available offline after the app is cached. Maps require a connection. If someone may be in immediate danger, call local emergency services directly.</p>
 <a data-route href="/autism-hub/parents/">Back to parental controls</a></section>`;
}

function maps(){return pageHead('Find a place','External maps do not share your location with Caregiver Hub.')+`<div class="card"><a href="https://www.google.com/maps/" class="btn">Open Google Maps</a></div>`;}


function serviceCards(){return `<div class="service-grid">${SERVICE_LINKS.map(x=>`<a href="${href(x.k)}" data-route class="service-card"><span class="emoji" aria-hidden="true">${x.icon}</span><h3>${esc(x.title)}</h3><p>${esc(x.intro)}</p><span class="pill">Open tools</span></a>`).join('')}</div>`;}
function allServices(){return pageHead('All services','Select an area to open its interactive tools.')+serviceCards()+`<div class="notice">There are no wireless-plan shopping links inside this Hub. Visit the main MEDTells website separately for company information.</div>`;}
function service(k){
 const x=C[k];
 return mascotHead(k,x.title,x.intro,'YOUR OWN PROJECT SPACE')+
 `<div class="workspace-quick-actions"><a data-route class="btn" href="${href(k+'/setup')}">⚙️ Set up my ${esc(x.title)} space</a>${x.games.length?`<a data-route class="btn gold" href="${href(k+'/games')}">🎮 Play ${x.games.length} games</a>`:''}<a data-route class="btn secondary" href="/autism-hub/">🏠 Back to Caregiver Hub</a></div>`+
 projectPanel(k)+`<div class="section-heading"><h2>${esc(x.title)} tools</h2><p>Choose a card to open a working local tool or an honest status guide.</p></div><div class="tool-grid">${x.tiles.map(t=>`<button class="tool-card" type="button" data-tool="${esc(t.id)}" data-area="${esc(k)}"><span class="emoji">${t.icon}</span><strong>${esc(t.name)}</strong><p>${esc(toolDescription(t.id))}</p></button>`).join('')}</div>`;
}
function toolDescription(id){if(/setup/.test(id))return 'Configure on-screen contacts';if(/games/.test(id))return 'Playable offline';if(/sync|family-link/.test(id))return 'Check in together on this phone';if(/emergency/.test(id))return 'Call emergency services directly';if(/doctor|pharmacy|contacts|guardian|backup|ride|school/.test(id))return 'View contacts on this screen';if(/notes|calendar|appointments|shifts|roster|tasks|announcements|checklists|incident|documents/.test(id))return 'Save and review local information';return 'Open useful controls and resources';}
function config(k){return read('setup_'+k)||{};}
function setup(k){const x=C[k], cfg=config(k);return pageHead(x.title+' · Start Here','Set up this device. Information is not sent to a server.',k)+`<div class="notice warn">Only use this feature on a device you trust. Browser storage is not encrypted medical-record storage. Do not enter diagnoses, passwords, medical histories or other sensitive information.</div><form autocomplete="off" spellcheck="false" id="setupForm" data-area="${esc(k)}" class="card"><div class="form-grid">${x.fields.filter(f=>!['safe_word','pickup_instructions'].includes(f[0])).map(([name,label,required])=>`<div class="field"><label for="fld_${esc(name)}">${esc(label)}${required?' *':''}</label><input id="fld_${esc(name)}" name="${esc(name)}" type="${name.includes('phone')?'tel':name==='email'?'email':'text'}" maxlength="120" value="${esc(cfg[name]||'')}" ${required?'required':''} autocomplete="off"></div>`).join('')}</div><div class="actions"><button class="btn" type="submit">Apply settings</button><a data-route href="${href(k)}" class="btn secondary">Back to tools</a></div><div id="setupMsg" class="saved" aria-live="polite"></div></form>${['child','teen-tween'].includes(k)?'<div class="notice">For children and teens, family safe words and pickup instructions are intentionally <strong>not stored</strong> in this version. Keep those in a secure, parent-controlled system.</div>':''}`;}
function games(k){const a=C[k];return pageHead(a.title+' · Games',`${a.games.length} games, playable in this app without outside websites.`,k)+`<p>Play at your own pace. The garden and tile activities have no timer or sounds. Take a break whenever you want. <a data-route href="/autism-hub/privacy/">Game and privacy disclosures</a></p><div class="game-grid">${a.games.map((g,i)=>`<button class="game-card" type="button" data-play="${esc(g.type)}" data-area="${esc(k)}"><span class="emoji">${g.icon}</span><strong>${esc(g.title)}</strong><p>${esc(g.desc)}</p></button>`).join('')}</div>`;}

function showModal(title,body){document.querySelector('.modal-backdrop')?.remove();const wrap=document.createElement('div');wrap.className='modal-backdrop';wrap.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-header"><h2>${esc(title)}</h2><button type="button" class="modal-close" aria-label="Close" id="closeModal">×</button></div>${body}</div>`;document.body.append(wrap);wrap.querySelector('.modal-close').focus();}
function closeModal(){document.querySelector('.modal-backdrop')?.remove();cleanGame();}


function phoneCard(k,label,fieldName,fieldPhone){const c=config(k);return `<div class="card"><h3>${esc(label)}</h3><p>${esc(c[fieldName]||'Contact')} · ${esc(safePhone(c[fieldPhone])||'No number added')}</p><a class="btn secondary" data-route href="${href(k+'/setup')}">Edit contact</a></div>`;}
const CONTACT_MAP={doctor:['Doctor / clinic','doctor_name','doctor_phone'],pharmacy:['Pharmacy','pharmacy_name','pharmacy_phone'],'child-doctor':['Doctor / clinic','doctor_name','doctor_phone'],'child-guardian':['Guardian','guardian_name','guardian_phone'],'teen-guardian':['Guardian','guardian_name','guardian_phone'],'child-backup':['Backup guardian','backup_name','backup_phone'],'teen-backup':['Trusted backup','backup_name','backup_phone'],'child-school':['School','school_name','school_phone'],'teen-school':['School / activity','school_name','school_phone'],'teen-ride':['Safe ride','ride_name','ride_phone'],'teen-ride-plan':['Safe ride','ride_name','ride_phone'],'org-safety':['Safety contact','safety_name','safety_phone'],'child-help':['Guardian','guardian_name','guardian_phone'],'teen-help':['Guardian','guardian_name','guardian_phone'],'caregiver':['Caregiver / helper','helper_name','helper_phone'],transport:['Caregiver / helper','helper_name','helper_phone'],contacts:['Trusted contact','trusted_name','trusted_phone']};
function people(k){const cfg=config(k);const pairs=Object.entries(cfg).filter(([x,v])=>x.endsWith('_phone')&&safePhone(v));return `<div class="card"><h3>Saved contacts</h3>${pairs.length?pairs.map(([field,n])=>`<div class="shortcut-row"><div><strong>${esc(field.replace(/_phone$/,'').replaceAll('_',' '))}</strong><small>${esc(n)}</small></div><div class="record-controls"></div></div>`).join(''):'<p>There are no contacts saved on this device.</p>'}<a href="${href(k+'/setup')}" data-route class="btn secondary">Edit setup contacts</a></div>`;}

function noteList(k,id,label){const key='list_'+k+'_'+id;const records=read(key)||[];return `<div class="card"><h3>${esc(label)}</h3><p class="muted">Check your storage mode before leaving. Do not enter confidential medical, incident or identifying child information.</p><form autocomplete="off" spellcheck="false" id="recordForm" data-key="${esc(key)}"><div class="field"><label for="recordTitle">New item</label><input id="recordTitle" name="title" required maxlength="120" placeholder="Short title"></div><div class="field" style="margin-top:12px"><label for="recordNote">Notes (optional)</label><textarea id="recordNote" name="note" maxlength="500" placeholder="General notes only"></textarea></div><div class="actions"><button class="btn" type="submit">Save item</button></div></form><div id="records">${records.length?records.map((r,i)=>`<div class="record-row"><div><strong>${esc(r.title)}</strong><small>${esc(r.note)}</small><small>${esc(r.time)}</small></div><button class="btn small secondary" data-delete="${i}" data-key="${esc(key)}">Delete</button></div>`).join(''):'<p class="empty">No saved items yet.</p>'}</div></div>`;}
function shortcuts(){const records=read('shortcuts')||[];return `<div class="card"><h3>Website notes · display only</h3><form autocomplete="off" spellcheck="false" id="shortcutForm"><div class="form-grid"><div class="field"><label for="shortcutName">Name</label><input id="shortcutName" required maxlength="70"></div><div class="field"><label for="shortcutUrl">Secure website URL</label><input id="shortcutUrl" type="url" required placeholder="https://example.org"></div></div><div class="actions"><button class="btn" type="submit">Keep as a note</button></div></form>${records.length?records.map((x,i)=>`<div class="shortcut-row"><div><strong>${esc(x.name)}</strong><small>${esc(x.url)}</small></div><div class="record-controls"><button class="btn small secondary" data-shortcut-delete="${i}">Remove</button></div></div>`).join(''):'<p class="empty">No shortcuts saved.</p>'}</div>`;}
function tool(k,id){const x=C[k];if(!x)return; if(/setup$/.test(id)){navigate(href(k+'/setup'));return;}if(/games$/.test(id)){navigate(href(k+'/games'));return;}
const name=x.tiles.find(t=>t.id===id)?.name||id;
if(/emergency/.test(id)){showModal(name,`<div class="notice danger"><strong>If someone is in immediate danger, call your local emergency number using the phone.</strong> The Hub does not dispatch emergency responders, track location, or notify caregivers.</div><div class="actions"><a href="tel:911" class="btn warning">Call 911 (US)</a></div>${people(k)}`);return;}
if((k==='child'||k==='senior')&&(/sync|family-link/.test(id)||id==='caregiver')){navigate(href('link'));return;}
if(/parent-controls|child-controls|teen-controls|screen-time/.test(id)){navigate(href('parents'));return;}if(/sync|family-link/.test(id)){navigate(href('link'));return;}
if(['checkin-senior','child-safe','teen-safe','child-pickup','child-help','teen-help','teen-ride'].includes(id)){
 navigate(href('link'));return;
}
if(id==='org-people'){showModal(name,noteList(k,id,name));return;}
if(id==='contacts'||id==='child-guardian-list'){showModal(name,people(k));return;}
if(CONTACT_MAP[id]){const [l,n,p]=CONTACT_MAP[id];showModal(name,phoneCard(k,l,n,p));return;}
if(['contacts','org-people','child-guardian','teen-guardian','child-backup','teen-backup','child-school','teen-school'].includes(id)){showModal(name,people(k));return;}
if(id==='shortcuts'){showModal(name,shortcuts());return;}
if(id==='senior-resources'){navigate(href('help'));return;}if(id==='support'){showModal(name,`<p>Use the official MEDTells contact page to request support.</p><a href="https://medtells.com/#contact" target="_blank" rel="noopener noreferrer" class="btn">Open support</a>`);return;}
if(id==='activation'){showModal(name,`<div class="notice">This Hub is independent of wireless-plan shopping. Activation and account billing are managed outside the app. Your local tools remain available without a purchase screen.</div>`);return;}
if(id==='scams'||id==='teen-online'){showModal(name,`<div class="card"><h3>Stay safer online</h3><ul><li>Never give passwords, one-time codes or payment information to an unexpected caller.</li><li>Verify urgent requests using a phone number you already know.</li><li>Do not open suspicious links or attachments.</li><li>For children and teens, contact a trusted adult when something feels unsafe.</li></ul><a class="btn secondary" href="https://consumer.ftc.gov/scams" target="_blank" rel="noopener noreferrer">FTC scam guidance</a></div>`);return;}
if(['child-youtube','child-movies','child-learning','child-websites','teen-websites','teen-media'].includes(id)){const links=[['PBS KIDS','https://pbskids.org/'],['YouTube Kids','https://www.youtubekids.com/'],['Khan Academy','https://www.khanacademy.org/']];showModal(name,`<div class="notice warn">External sites require internet access. A parent or guardian should review content and account settings first.</div>${links.map(([n,u])=>`<a class="btn secondary" target="_blank" rel="noopener noreferrer" style="margin:6px" href="${u}">${n}</a>`).join('')}`);return;}
if(['child-safe-word','teen-safe-word','child-pickup-notes','child-medical','medications'].includes(id)){showModal(name,`<div class="notice warn">For privacy, this release does not store sensitive health information, family safe words, or pickup secrets. Keep those in a secure system controlled by the responsible adult. For medication questions, contact a qualified healthcare professional.</div>`);return;}
if(id==='senior-mode'){document.body.classList.toggle('extra-large-mode');showModal(name,`<p>Extra-large controls are ${document.body.classList.contains('extra-large-mode')?'enabled':'disabled'} for this session.</p><p>Use your device's accessibility text-size controls for additional scaling.</p>`);return;}
if(['child-screen-time','teen-screen-time'].includes(id)){showModal(name,`<p>App installation does not grant parental-control authority over the operating system. Configure screen time in your phone's built-in parental controls or a guardian-managed account.</p>`);return;}
if(['child-maps','teen-map','org-locations'].includes(id)){showModal(name,`<p>Use your device's map application for directions; this app does not track or share location.</p><a class="btn secondary" href="https://www.openstreetmap.org/" target="_blank" rel="noopener noreferrer">Open maps</a>`);return;}
const storageLabel=name;showModal(name,noteList(k,id,storageLabel));
}
function render(){const seg=route(location.pathname).split('/').filter(Boolean);const first=seg[0]||'',second=seg[1]||'';if(first!=='parents')window.AutismParents.lock();let content='';const active=SERVICES.includes(first)||['all-services','everyday','resources'].includes(first)?first:'';if(!first)content=home();else if(first==='all-services')content=allServices();else if(SERVICES.includes(first)){if(!second)content=service(first);else if(second==='setup')content=setup(first);else if(second==='games')content=games(first);else content=notFound();}else if(first==='everyday')content=everyday();else if(first==='resources')content=autismResources();else if(first==='help')content=help();else if(first==='find-phone')content=finder();else if(first==='maps')content=maps();else if(first==='account')content=account();else if(first==='link')content=familyLink();else if(first==='parents')content=pageHead('Parental controls','Supervision on this device only. Review privacy and game settings together.')+finderEntry()+window.AutismParents.view();else if(first==='privacy')content=privacy();else if(first==='status')content=status();else if(first==='activation')content=home();else content=notFound();el.innerHTML=header(active)+`<main class="page" id="main">${content}${footer(active)}</main>`;document.title=`${active?(C[active]?.title||'All Services')+' | ':''}Autism 360 · MEDTells`;prepare();}
function notFound(){return pageHead('Page not found','This tool is no longer available at this address.')+`<a class="btn" href="/autism-hub/" data-route>Return to Hub home</a>`;}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function play(k,type){cleanGame();if(!window.AutismParents.allowGame()){toast('Games are unavailable under the current parent settings.');return;}cleanGame();const game=C[k]?.games?.find(g=>g.type===type);if(!game)return;activeGame={k,type,moves:0};showModal(game.title,`<div class="game-stage" id="gameStage" role="group" aria-label="${esc(game.title)}"></div><div class="actions"><button class="btn secondary" id="resetGame" data-area="${esc(k)}" data-play="${esc(type)}">Play again</button><button class="btn ghost" id="exitGame">Back to games</button></div>`);startGame();window.AutismParents.startGame(()=>{closeModal();toast('Daily game time is complete.');});}
function stage(html){const s=document.getElementById('gameStage');if(s)s.innerHTML=html;}
function feedback(t){const f=document.getElementById('gameFeedback');if(f)f.textContent=t;}
function gameStatus(label){return `<div class="score" id="gameFeedback" role="status" aria-live="polite">${esc(label)}</div>`;}
function drawQuietGame(g){
 const garden=g.type==='garden';
 const symbols=garden?['·','🌱','🌷','🌻']:['○','▲','■','◆'];
 const words=garden?['soil','sprout','tulip','sunflower']:['circle','triangle','square','diamond'];
 stage(gameStatus(garden?'Tap a patch to grow or change a flower.':'Tap a tile to change its shape. Make any pattern you like.')+'<div class="quiet-grid">'+g.cells.map((v,i)=>`<button type="button" class="tile tone${v}" data-patch="${i}" aria-label="Tile ${i+1}, ${words[v]}">${symbols[v]}</button>`).join('')+'</div>');
}
function startGame(){if(!activeGame)return;const g=activeGame,typ=g.type;g.moves=0;
if(['garden','mosaic'].includes(typ)){g.cells=Array(12).fill(0);drawQuietGame(g);return;}
if(typ==='memory'){const icons=g.k==='child'?['🐶','🐱','🐸','🦋']:['🌻','🍀','🌟','🎲','🍎','🎈'];g.items=shuffle([...icons,...icons].map((icon,i)=>({icon,id:i,found:false})));g.open=[];g.matched=0;memoryDraw('Find matching symbols.');}
else if(typ==='math'){const a=Math.floor(Math.random()*(g.k==='child'?8:25))+1,b=Math.floor(Math.random()*(g.k==='child'?6:24))+1;g.answer=a+b;const choices=shuffle([...new Set([g.answer,g.answer+1,g.answer+2,Math.max(0,g.answer-2)])]);stage(gameStatus('Choose the correct answer.')+`<h3 style="text-align:center;font-size:36px">${a} + ${b} = ?</h3><div class="game-options">${choices.map(x=>`<button class="game-option" data-math="${x}">${x}</button>`).join('')}</div>`);}
else if(typ==='word'){const words=['GARDEN','BRIDGE','MOBILE','PUZZLE','FOREST','FRIEND'];g.word=words[Math.floor(Math.random()*words.length)];const scrambled=shuffle(g.word.split('')).join('');stage(gameStatus('Unscramble the letters.')+`<h3 style="text-align:center;font-size:30px;letter-spacing:4px">${esc(scrambled)}</h3><form autocomplete="off" spellcheck="false" id="wordGameForm"><div class="field"><label for="wordGuess">Your word</label><input id="wordGuess" autocapitalize="characters" autocomplete="off" required maxlength="16"></div><div class="actions"><button class="btn" type="submit">Check word</button></div></form>`);}
else if(typ==='reaction'){g.phase='ready';stage(gameStatus('Press Start. When the box turns green, tap it quickly.')+`<div style="text-align:center;margin:20px"><button id="reactionButton" class="btn gold" style="min-width:190px;min-height:90px">Start</button></div>`);}
else if(typ==='order'){g.next=1;const nums=shuffle([1,2,3,4,5,6]);stage(gameStatus('Tap 1, then 2, up through 6.')+`<div class="game-options">${nums.map(x=>`<button class="game-option" data-order="${x}">${x}</button>`).join('')}</div>`);}
else if(typ==='trivia'){const q=[['Which planet is known as the Red Planet?',['Earth','Mars','Venus','Neptune'],1],['How many sides does a triangle have?',['3','4','5','6'],0],['Which is a mammal?',['Shark','Whale','Trout','Salmon'],1],['What comes after Tuesday?',['Monday','Friday','Wednesday','Sunday'],2]];const [question,opts,ans]=q[Math.floor(Math.random()*q.length)];g.answer=ans;stage(gameStatus('Choose an answer.')+`<h3>${esc(question)}</h3><div class="game-options">${opts.map((o,i)=>`<button class="game-option" data-trivia="${i}">${esc(o)}</button>`).join('')}</div>`);}
else if(typ==='ttt'){g.board=Array(9).fill('');g.turn='X';tttDraw('You play X. Get three in a row.');}
else if(typ==='odd'){g.odd=Math.floor(Math.random()*12);const s=['🍎','🍎','🍎','🍏'];const common=s[0],out=s[3];stage(gameStatus('Find the different symbol.')+`<div class="game-options">${Array.from({length:12},(_,i)=>`<button class="game-option" data-odd="${i}">${i===g.odd?out:common}</button>`).join('')}</div>`);}
else if(typ==='guess'){g.answer=Math.floor(Math.random()*20)+1;g.moves=0;stage(gameStatus('Guess a number from 1 to 20.')+`<form autocomplete="off" spellcheck="false" id="guessForm"><div class="field"><label for="guessInput">Your guess</label><input id="guessInput" type="number" required min="1" max="20" step="1"></div><div class="actions"><button class="btn" type="submit">Guess</button></div></form>`);}
else if(typ==='pattern'){g.sequence=Array.from({length:g.k==='child'?3:4},()=>Math.floor(Math.random()*4));g.position=0;g.revealing=true;stage(gameStatus('Watch the sequence, then repeat it.')+`<div class="game-options" id="patternButtons">${['🔴','🟢','🔵','🟡'].map((x,i)=>`<button class="game-option" data-pattern="${i}" disabled>${x}</button>`).join('')}</div>`);g.sequence.forEach((idx,i)=>{timer(()=>{const b=document.querySelector(`[data-pattern="${idx}"]`);if(b)b.style.border='6px solid #125c35';feedback('Watch carefully…');},500+i*750);timer(()=>{const b=document.querySelector(`[data-pattern="${idx}"]`);if(b)b.style.border='';},1000+i*750);});timer(()=>{g.revealing=false;document.querySelectorAll('[data-pattern]').forEach(x=>x.disabled=false);feedback('Your turn! Repeat the pattern.');},750*g.sequence.length+650);}
}
function memoryDraw(message){const g=activeGame;stage(gameStatus(message)+`<div class="game-options">${g.items.map((x,i)=>`<button class="game-option ${x.found?'matched':''}" data-memory="${i}" ${x.found?'disabled':''} aria-label="Card ${i+1}">${x.found||g.open.includes(i)?x.icon:'❓'}</button>`).join('')}</div>`);}
function winLines(b){const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];return wins.find(line=>line.every(i=>b[i]&&b[i]===b[line[0]]));}
function tttDraw(message){const g=activeGame;stage(gameStatus(message)+`<div class="game-options" style="display:grid;grid-template-columns:repeat(3,70px);justify-content:center">${g.board.map((x,i)=>`<button class="game-option" data-ttt="${i}" ${x||g.turn==='done'?'disabled':''}>${x||'·'}</button>`).join('')}</div>`);}
function handleGameClick(button){const g=activeGame;if(!g||!button||typeof button.hasAttribute!=='function')return;const type=g.type;if(button.hasAttribute('data-patch')&&g.cells){const i=Number(button.dataset.patch);g.cells[i]=(g.cells[i]+1)%4;drawQuietGame(g);document.querySelector('[data-patch="'+i+'"]')?.focus();return}const v=n=>button.hasAttribute('data-'+n)?Number(button.dataset[n]):null;
if(type==='memory'&&v('memory')!==null){const i=v('memory');if(g.open.length>=2||g.items[i].found||g.open.includes(i))return;g.open.push(i);memoryDraw('Keep looking…');if(g.open.length===2){const [a,b]=g.open;if(g.items[a].icon===g.items[b].icon){g.items[a].found=g.items[b].found=true;g.matched++;g.open=[];memoryDraw(g.matched===g.items.length/2?'Excellent! You matched every pair.':'Matched! Keep going.');}else timer(()=>{if(activeGame!==g)return;g.open=[];memoryDraw('Try another pair.');},700);}return;}
if(type==='math'&&v('math')!==null){const correct=v('math')===g.answer;feedback(correct?'Correct! Great job.':`Try again. Hint: the answer is between ${g.answer-1} and ${g.answer+1}.`);if(correct)document.querySelectorAll('[data-math]').forEach(x=>x.disabled=true);return;}
if(type==='reaction'&&button.id==='reactionButton'){if(g.phase==='ready'){g.phase='waiting';button.textContent='Wait for green…';button.className='btn warning';timer(()=>{if(activeGame!==g)return;g.phase='go';g.start=performance.now();button.className='btn';button.style.background='#1fa453';button.textContent='TAP NOW!';},1000+Math.random()*1300);}else if(g.phase==='waiting'){g.phase='ready';button.textContent='Too soon — start again';button.className='btn gold';feedback('Too early. Try again.');activeTimers.forEach(clearTimeout);activeTimers=[];}else if(g.phase==='go'){g.phase='done';button.disabled=true;feedback(`Your reaction time: ${Math.round(performance.now()-g.start)} ms`);}return;}
if(type==='order'&&v('order')!==null){if(v('order')===g.next){button.disabled=true;button.classList.add('matched');feedback(g.next===6?'Perfect! All numbers in order.':`Good! Next: ${g.next+1}`);g.next++;}else feedback(`Find number ${g.next}.`);return;}
if(type==='trivia'&&v('trivia')!==null){const correct=v('trivia')===g.answer;feedback(correct?'Correct!':'Not quite. Try another answer.');if(correct)document.querySelectorAll('[data-trivia]').forEach(x=>x.disabled=true);return;}
if(type==='ttt'&&v('ttt')!==null){const i=v('ttt');if(g.board[i]||g.turn==='done')return;g.board[i]='X';if(winLines(g.board)){g.turn='done';tttDraw('You win!');return;}if(g.board.every(Boolean)){g.turn='done';tttDraw('Draw!');return;}const empties=g.board.map((x,i)=>x?-1:i).filter(i=>i>=0);let move=empties.find(i=>{const next=g.board.slice();next[i]='O';return !!winLines(next);});if(move==null)move=empties.find(i=>{const next=g.board.slice();next[i]='X';return !!winLines(next);});if(move==null)move=empties.includes(4)?4:empties[Math.floor(Math.random()*empties.length)];g.board[move]='O';if(winLines(g.board)){g.turn='done';tttDraw('Computer wins. Play again!');}else if(g.board.every(Boolean)){g.turn='done';tttDraw('Draw!');}else tttDraw('Your turn.');return;}
if(type==='odd'&&v('odd')!==null){const correct=v('odd')===g.odd;feedback(correct?'You found it!':'Look again.');if(correct)document.querySelectorAll('[data-odd]').forEach(x=>x.disabled=true);return;}
if(type==='pattern'&&v('pattern')!==null){if(g.revealing)return;const c=v('pattern');if(c===g.sequence[g.position]){g.position++;feedback(g.position===g.sequence.length?'Great memory! Complete.':`Good! ${g.position} of ${g.sequence.length}.`);if(g.position===g.sequence.length)document.querySelectorAll('[data-pattern]').forEach(x=>x.disabled=true);}else{feedback('Not quite. Start over with Play again.');document.querySelectorAll('[data-pattern]').forEach(x=>x.disabled=true);}return;}
}
function handleGameForm(form){const g=activeGame;if(!g)return;if(form.id==='wordGameForm'){const val=form.querySelector('input').value.trim().toUpperCase();feedback(val===g.word?'Correct! Great work.':'Try again — rearrange the letters.');if(val===g.word)form.querySelector('button').disabled=true;}if(form.id==='guessForm'){const n=Number(form.querySelector('input').value);if(!Number.isInteger(n)||n<1||n>20){feedback('Choose 1–20.');return;}g.moves++;feedback(n===g.answer?`Correct in ${g.moves} guesses!`:n<g.answer?'Higher!':'Lower!');if(n===g.answer)form.querySelector('button').disabled=true;}}
// Main event delegation.
document.addEventListener('click',e=>{const link=e.target.closest('a[data-route]');if(link){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();closeModal();navigate(link.getAttribute('href'));return;}if(e.target.closest('#toggleMenu')){menuOpen=!menuOpen;render();return;}if(e.target.closest('#installPwa,#installHero')){installHelp();return;}if(e.target.closest('#closeModal,#exitGame')){closeModal();return;}if(e.target.classList.contains('modal-backdrop')){closeModal();return;}
const changeProject=e.target.closest('[data-project-toggle],[data-project-delete]');
if(changeProject){
 const area=changeProject.dataset.area;
 if(!['daily',...SERVICES].includes(area))return;
 const items=read('projects_'+area)||[];
 const idx=Number(changeProject.dataset.projectToggle??changeProject.dataset.projectDelete);
 if(!Number.isInteger(idx)||idx<0||idx>=items.length)return;
 if(changeProject.hasAttribute('data-project-delete'))items.splice(idx,1);
 else items[idx].done=!items[idx].done;
 if(write('projects_'+area,items))render();
 return;
}
const toolBtn=e.target.closest('[data-tool]');if(toolBtn){tool(toolBtn.dataset.area,toolBtn.dataset.tool);return;}const playBtn=e.target.closest('[data-play]');if(playBtn){play(playBtn.dataset.area,playBtn.dataset.play);return;}const del=e.target.closest('[data-delete]');if(del){const key=del.dataset.key,items=read(key)||[];items.splice(Number(del.dataset.delete),1);write(key,items);const area=key.split('_')[1]||'anyone';const id=key.split('_').slice(2).join('_');showModal(id.replaceAll('-',' '),noteList(area,id,id.replaceAll('-',' ')));return;}const sd=e.target.closest('[data-shortcut-delete]');if(sd){const items=read('shortcuts')||[];items.splice(Number(sd.dataset.shortcutDelete),1);write('shortcuts',items);showModal('Website notes · display only',shortcuts());return;}
handleGameClick(e.target.closest('[data-patch],[data-memory],[data-math],[data-order],[data-trivia],[data-ttt],[data-odd],[data-pattern],#reactionButton')||{});});
document.addEventListener('submit',e=>{const f=e.target;if(!['workspaceForm','setupForm','recordForm','shortcutForm','wordGameForm','guessForm'].includes(f.id))return;e.preventDefault();if(f.id==='workspaceForm'){
 const area=f.dataset.area;
 if(!['daily',...SERVICES].includes(area))return;
 const title=String(f.elements.namedItem('project')?.value||'').trim().slice(0,100);
 if(!title)return;
 const items=read('projects_'+area)||[];
 if(items.length>=40){toast('You can keep up to 40 projects per service.');return;}
 items.unshift({title,done:false});
 if(write('projects_'+area,items)){render();toast('Task added. '+mode()+'');}
 return;
}
if(f.id==='setupForm'){const k=f.dataset.area,info={};for(const [field] of C[k].fields){if(['safe_word','pickup_instructions'].includes(field))continue;const x=f.elements.namedItem(field);if(x)info[field]=String(x.value).trim().slice(0,120);}if(write('setup_'+k,info)){f.querySelector('#setupMsg').textContent=mode()+' · '+niceDate();toast(mode());}return;}
if(f.id==='recordForm'){const key=f.dataset.key, title=f.querySelector('[name="title"]').value.trim().slice(0,120), note=f.querySelector('[name="note"]').value.trim().slice(0,500);if(!title)return;const items=read(key)||[];if(items.length>=60){toast('Maximum 60 local items. Remove one before adding more.');return;}items.unshift({title,note,time:niceDate()});if(write(key,items)){const parts=key.slice('list_'.length).split('_'),k=parts.shift(),id=parts.join('_');showModal('Saved items',noteList(k,id,id.replaceAll('-',' ')));}return;}
if(f.id==='shortcutForm'){const name=f.querySelector('#shortcutName').value.trim().slice(0,70), url=safeUrl(f.querySelector('#shortcutUrl').value);if(!url){toast('Enter a complete http:// or https:// URL.');return;}const items=read('shortcuts')||[];if(items.length>30){toast('Shortcut limit reached.');return;}items.push({name,url});if(write('shortcuts',items))showModal('Website notes · display only',shortcuts());return;}handleGameForm(f);});
window.addEventListener('autism-parent-refresh',()=>{cleanGame();render();});window.addEventListener('popstate',()=>{menuOpen=false;cleanGame();render();});window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e;});window.addEventListener('online',()=>{const s=document.querySelector('#onlineStatus');if(s)s.textContent='Online';});window.addEventListener('offline',()=>{const s=document.querySelector('#onlineStatus');if(s)s.textContent='Offline';});document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.querySelector('.quietFull'))document.getElementById('quiet-toggle').click();else closeModal();}});
if('serviceWorker'in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('/autism-hub/sw.js',{scope:'/autism-hub/'}).catch(err=>console.warn('Hub offline cache unavailable',err)));
render();
if(location.hash==='#installPwa')installHelp();
})();
