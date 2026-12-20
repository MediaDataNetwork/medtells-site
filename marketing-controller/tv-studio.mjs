import {channels,clean,empty,origin,available} from './tv-model.mjs';
const $=id=>document.getElementById(id),local=location.origin!==origin,uid=()=>crypto.randomUUID();
let draftVersion=null,draft=null,confirmDiscard=false;
let data=empty(),version=null,editing='',stats=[],saved=empty(),file;
function note(t,err=false){$('status').textContent=t;$('status').className=err?'error':''}
function download(name,value,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([value],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
const all=()=>[...channels,...data.channels];
function choices(el,rows,id){
 el.replaceChildren(...rows.map(x=>new Option(x.name,x.id)));if(rows.some(x=>x.id===id))el.value=id;
}
function draw(station=$('station').value,show=$('show').value){
 choices($('station'),all(),station);choices($('show'),data.shows.filter(x=>x.station===$('station').value),show);
 $('list').replaceChildren();$('stats').replaceChildren();
 confirmDiscard=false;$('discard').textContent='Discard private draft';
 $('draft').hidden=draftVersion===null;
 $('discard').hidden=!draft;
 $('draft').disabled=JSON.stringify(data)===JSON.stringify(draft||saved);
 $('release').disabled=version===null||JSON.stringify(data)===JSON.stringify(saved);
 const action=(el,label,fn)=>{let b=document.createElement('button');b.textContent=label;b.onclick=fn;el.append(b)};
 const line=(target,t)=>{let p=document.createElement('article');p.textContent=t;$(target).append(p);return p};
 if(!data.episodes.length)line('list','No studio episodes in this working copy.');
 const active=available(data).episodes;
 for(const p of data.episodes){
  const s=data.shows.find(x=>x.id===p.show),c=all().find(x=>x.id===s.station);
  const state=active.includes(p)?'In window':Date.parse(p.start)>Date.now()?'Upcoming':'Ended';
  const published=saved.episodes.some(x=>JSON.stringify(x)===JSON.stringify(p));
  const row=line('list',[c.name,s.name,'S'+p.season+' E'+p.episode,p.title,published?'Published revision':'Working copy',state,p.start?new Date(p.start).toLocaleString():'On demand'].join(' · '));row.append(document.createElement('br'));
  action(row,'Edit',()=>{
   editing=p.id;choices($('station'),all(),c.id);choices($('show'),data.shows.filter(x=>x.station===c.id),s.id);
   for(const k of fields)$(k).value=p[k];$('number').value=p.episode;$('live').checked=p.live;$('review').checked=false;
   for(const k of ['start','end']){const d=new Date(p[k]);$(k).value=p[k]?new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16):''}
   $('save').textContent='Update working copy';$('title').focus()
  });
  action(row,'Remove',()=>{if(confirm('Remove this episode from the working copy?')){data.episodes=data.episodes.filter(x=>x!==p);reset();draw()}});
  action(row,'Preview video',()=>window.open(p.url,'_blank','noopener,noreferrer'));
  if(published)action(row,'Marketing draft',()=>{
   const url='https://medtells.com/tv/'+(c.id==='autism'?'#autism-channel':'#channel/'+c.id);
   const content=($('promo').value.trim()||p.description)+'\n'+url;
   if(confirm('Open this unsent MEDTells draft in Marketing?\n\n'+p.title+'\n'+content))window.open(origin+'/#tv='+encodeURIComponent(JSON.stringify([p.title,content])),'_blank','noopener,noreferrer')
  });
 }
 if(!stats.length)line('stats',local?'Available in the executive studio.':'No measured activity yet.');
 for(const p of saved.episodes){const rows=stats.filter(x=>x.episode===p.id);if(rows.length)line('stats',p.title+' · '+rows.map(x=>x.action+' '+x.n).join(' · '))}
}
const fields=['title','description','url','poster','vtt','season','sponsor','spot'];
function reset(){editing='';$('episodeForm').reset();$('save').textContent='Add to working copy'}
$('clearEpisode').onclick=reset;$('station').onchange=()=>draw();
$('channelForm').onsubmit=e=>{e.preventDefault();const id=uid();data=clean({...data,channels:[...data.channels,{id,name:$('name').value,summary:$('summary').value}]});e.target.reset();draw(id);note('Channel added to working copy. Add a show.')};
$('showForm').onsubmit=e=>{e.preventDefault();const id=uid();data=clean({...data,shows:[...data.shows,{id,station:$('station').value,name:$('newShow').value}]});e.target.reset();draw($('station').value,id);note('Show selected. Add its first episode.')};
$('episodeForm').onsubmit=e=>{
 e.preventDefault();
 try{
  const p={id:editing||uid(),show:$('show').value,episode:+$('number').value,live:$('live').checked,approved:$('review').checked};
  for(const k of fields)p[k]=$(k).value.trim();p.season=+p.season;
  for(const k of ['start','end'])p[k]=$(k).value?new Date($(k).value).toISOString():'';
  data=clean({...data,episodes:[...data.episodes.filter(x=>x.id!==editing),p]});
  reset();$('season').value=p.season;$('number').value=p.episode+1;draw();note('Updated working copy. Export or publish to retain changes.');
 }catch(ex){note(ex.message,true)}
};
$('export').onclick=()=>download('MEDTells-TV.json',JSON.stringify({version,data},null,2),'application/json');
$('import').onchange=async e=>{
 try{const f=e.target.files[0];if(!f)return;const parsed=JSON.parse(await f.text()),incoming=clean(parsed.data);
 if(!local&&parsed.version!==version&&parsed.version!==null)throw Error('Different studio revision. Reload and reconcile your changes.');
 const merge=(a,b)=>[...new Map([...a,...b].map(x=>[x.id,x])).values()];
 if(!confirm('Merge the selected file into your working copy? Matching IDs will be updated.'))return;
 data=clean(Object.fromEntries(Object.keys(empty()).map(k=>[k,merge(data[k],incoming[k])])));reset();draw();note('Merged for review. No changes published.')
 }catch(ex){note(ex.message,true)}finally{e.target.value=''}
};
async function savePrivate(action){
 if(draftVersion===null)return;
 const snapshot=clean(data);
 $('draft').disabled=true;$('discard').disabled=true;$('release').disabled=true;
 try{
  const r=await fetch('/api/tv-studio',{method:'PUT',headers:{'Content-Type':'application/json','If-Match':version,'X-TV-Version':draftVersion,'X-TV-Action':action},body:JSON.stringify(action==='discard'?{}:snapshot)});
  if(!r.ok)throw Error(r.status===409?'Another edit was saved. Export your work and reload.':'Private save not confirmed. Check access and reload.');
  draftVersion=(await r.json()).draftVersion;
  draft=action==='discard'?null:snapshot;
  if(!draft){data=structuredClone(saved);reset()}
  note(draft?'Private draft saved • Nothing published':'Private draft discarded • TV revision '+version);
 }catch(e){note(e.message,true)}finally{$('discard').disabled=false;draw()}
}
$('draft').onclick=()=>savePrivate('draft');
$('discard').onclick=()=>{
 if(confirmDiscard)return savePrivate('discard');
 confirmDiscard=true;$('discard').textContent='Confirm discard and restore published version';
};
$('release').onclick=async()=>{
 if(version===null||!confirm('Publish the entire reviewed TV working copy? Removed episodes will leave the network. Upcoming titles and times will be public.'))return;
 $('release').disabled=true;
 try{const snapshot=clean(data);
 const r=await fetch('/api/tv-studio',{method:'PUT',headers:{'Content-Type':'application/json','If-Match':version,'X-TV-Version':draftVersion},body:JSON.stringify(snapshot)});
 if(!r.ok)throw Error(r.status===409?'Another editor published first. Export changes and reload.':'Release not confirmed. Check access and catalog size.');
 version=(await r.json()).revision;saved=snapshot;draft=null;note('Published TV revision '+version+'. Check the public schedule.');draw()
 }catch(e){note(e.message,true)}
};
$('file').onchange=()=>{if(file)URL.revokeObjectURL(file);if(!$('file').files[0])return;file=URL.createObjectURL($('file').files[0]);$('preview').src=file;$('preview').hidden=false};
$('frame').onclick=()=>{const v=$('preview');if(!v.videoWidth)return note('Load a video and seek to a frame.',true);
 const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;const g=canvas.getContext('2d'),k=Math.min(1280/v.videoWidth,720/v.videoHeight);g.fillRect(0,0,1280,720);g.drawImage(v,(1280-v.videoWidth*k)/2,(720-v.videoHeight*k)/2,v.videoWidth*k,v.videoHeight*k);canvas.toBlob(b=>download('cover.jpg',b,'image/jpeg'),'image/jpeg',.91)};
$('captions').onclick=()=>{
 const d=$('preview').duration,t=$('transcript').value.trim();if(!t||!Number.isFinite(d)||d<=0)return note('Load a local video and paste its transcript first.',true);
 const lines=t.replace(/\s+/g,' ').match(/.{1,72}(?:\s|$)|\S+/g),stamp=n=>new Date(n*1000).toISOString().slice(11,23);
 download('draft.vtt','WEBVTT\n\n'+lines.map((s,i)=>stamp(i*d/lines.length)+' --> '+stamp((i+1)*d/lines.length)+'\n'+s.trim().replace(/[<>]/g,'')+'\n\n').join(''),'text/vtt')
};
$('suggest').onclick=async()=>{
 const t=$('transcript').value.trim();if(!t)return note('Paste a transcript first.',true);
 if(!window.LanguageModel)return note('Device AI is unavailable here. Write the copy manually or use a browser with a local language model.',true);
 let session;try{note('Preparing on-device drafts…');session=await window.LanguageModel.create();const a=await session.prompt('Summarize this transcript in two accurate sentences without new claims. Return just the summary.\n'+t);
 const b=await session.prompt('Write one short neutral social caption for this program, no links or unsupported claims.\n'+a);
 $('description').value=a.slice(0,1600);$('promo').value=b.slice(0,600);$('review').checked=false;note('Review both AI drafts before using them.')}catch{note('Device model unavailable or transcript too long.',true)}finally{session?.destroy()}
};
$('zone').textContent='Times use '+Intl.DateTimeFormat().resolvedOptions().timeZone;
$('mode').textContent=local?'Local preparation only. Export your file, then import it in the executive TV Studio after Master sign-in.':'Executive workspace · TV releases are separate from marketing campaigns.';
if(local){const a=document.createElement('a');a.href=origin+'/sso/start';a.textContent=' Open Master sign-in → Marketing → TV Studio';$('mode').append(a);note('Local working copy • Nothing published')}
else try{
 const r=await fetch('/api/tv-studio',{cache:'no-store'});if(!r.ok)throw Error();const state=await r.json();saved=clean(state.data);draft=state.draft?clean(state.draft):null;draftVersion=state.draftVersion??null;data=structuredClone(draft||saved);version=state.revision;stats=state.stats;note((draft?'Private draft restored':'Connected')+' • TV revision '+version)
}catch{note('Executive studio unavailable. Sign in through Master. Publishing is disabled.',true)}
draw();
