'use strict';
(function(){
const $=id=>document.getElementById(id);
const node=(tag,txt,cls)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el;};
const fallbackArt={image(channel,cls='channel-cover'){const img=node('img');img.className=cls;img.alt='';img.src='/tv/studio-1-medtells.svg';img.loading='lazy';img.dataset.channelArt=channel;return img;},cover(art,channel){const img=this.image(channel,'channel-program-art');art.classList.add('has-channel-art');img.onerror=()=>{img.remove();art.classList.remove('has-channel-art')};art.prepend(img);return img;}};
const artwork=()=>window.TVChannelArt||fallbackArt;
function stationArt(){for(const a of document.querySelectorAll('[data-station-theme]')){const slot=a.querySelector('.station-channel-image');if(slot&&!slot.querySelector('img'))slot.append(artwork().image(a.dataset.stationTheme,'station-picture'));}}
stationArt();
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const styles={'Healthy Eating and Nutrition':['#617b36','#244333','✿'],'Senior Fitness and Wellness':['#217a6c','#24354d','✚'],'Ocean and Marine Life':['#126e88','#102b48','≈'],'Autism 360':['#305c72','#162c42','✦'],'Autism Family Support':['#655176','#28263b','♥'],'Senior 360':['#366b66','#1a313f','✦'],'Healthcare':['#1e686d','#172d40','+'],'Children':['#795b45','#403054','★'],'Product Training':['#394e83','#1e243e','▶'],'Commercials':['#4b416b','#19283b','▶'],'Science and Discovery':['#3b4c88','#151e39','◉'],'Travel and Nature':['#3e6e53','#203944','▲'],'Classic Films and History':['#78603f','#302c36','▣'],'Museums and Culture':['#735a88','#2f2944','◇'],'Spanish Language Programming':['#795148','#37273d','ES'],'Original network':['#244e65','#182638','▶']};
const order=['Autism 360','Senior 360','Senior Fitness and Wellness','Healthy Eating and Nutrition','Classic Films and History','Travel and Nature','Ocean and Marine Life','Science and Discovery','Museums and Culture','Autism Family Support','Healthcare','Children','Spanish Language Programming','Product Training','Commercials','Original network'];
const labels={'Healthy Eating and Nutrition':'Healthy Eating & Nutrition','Senior Fitness and Wellness':'Senior Fitness & Wellness','Ocean and Marine Life':'Ocean & Marine Life','Autism 360':'Autism Channel','Senior 360':'Senior 360 · GIGANZO','Classic Films and History':'Classic Films & History','Travel and Nature':'Travel & Nature','Science and Discovery':'Science & Discovery','Museums and Culture':'Museums & Culture','Autism Family Support':'Family Support & Education','Healthcare':'Healthcare & Wellness','Children':'Children & Youth','Spanish Language Programming':'En español','Product Training':'MEDTells Training','Commercials':'MEDTells Business & Promotions','Original network':'Original MEDTells Shows'};
let entries=[],loaded=false;
const ac=window.AutismChannel;
let network;
function networkPlayer(p){
 if(!p.youtubeId){const v=ac.player(p);if(p.vtt)v.crossOrigin='anonymous';return v}
 const f=node('iframe');f.title=p.title;f.allowFullscreen=true;f.allow='encrypted-media; picture-in-picture';f.src='https://www.youtube-nocookie.com/embed/'+p.youtubeId;return f;
}
function track(p,action){
 if(p.builtin||navigator.doNotTrack==='1'||navigator.globalPrivacyControl||['kids','health','autism'].includes(p.station))return;
 fetch('https://medtells-marketing-protected.scoryell.workers.dev/tv-count',{method:'POST',body:action+':'+p.id,credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
}

let additionsFailed=false;
function drawChannel(){
 if(ac)ac.channelView({entries,card,artwork,node,offline:additionsFailed});
}
function routeChannel(){
 if(location.hash.startsWith('#autism-channel')){location.replace('/autism-tv/');return;}
 if(!ac)return;
 if(!loaded&&location.hash.startsWith('#autism-channel')){
   document.body.classList.add('view-autism');$('autism-channel').hidden=false;return;
 }
 drawChannel();
 if(location.hash.startsWith('#autism-channel')){
  $('stream-list').hidden=true;
  $('search').value='';renderSearch();
  $('ac-title')?.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
 }
}
window.addEventListener('hashchange',routeChannel);
if(location.hash.startsWith('#autism-channel'))routeChannel();
const savedKey='medtells-tv-streaming-list-v1';let favorites=new Set();try{const value=JSON.parse(localStorage.getItem(savedKey)||'[]');if(Array.isArray(value))favorites=new Set(value.filter(x=>typeof x==='string'));}catch{}
const key=e=>e.kind+':'+e.p.id;
function poster(e){
 const p=e.p;if(e.kind==='original')return '/tv/'+p.img;
 if(e.kind==='network'||e.kind==='autism')return p.poster||'';
 if(e.kind!=='cloud')return '';
 if(/^\/autism-tv\/channel-3\/media\/Ping_Voice_\d{2}_[a-z0-9_]+\.mp4$/.test(p.mediaPath||''))return '/autism-tv/channel-3/'+p.mediaPath.split('/').pop().replace('Ping_Voice_','').replace('.mp4','.jpg');
 if(/^\/marketing\/media\/[a-z0-9-]+\.mp4$/.test(p.mediaPath||''))return p.mediaPath.replace('/media/','/media/posters/').replace('.mp4','.jpg');
 if(p.id==='agn-2026-12-04')return '/autism-tv/news/briefing.jpg';
 if(p.id==='medtells-coming-soon')return '/tv/covers/art1.webp';
 if(p.channel==='Product Training')return '/training/master-controller-poster.svg';
 if(p.id==='astv-family-special')return '/tv/covers/art0.webp';
 return '';
}
function programHref(e){if(e.kind==='network')return e.p.url;if(e.kind==='autism')return e.p.mediaPath;return (e.kind==='free'?'/tv/free-programs/':'/tv/cloud-media/')+'?program='+encodeURIComponent(e.p.id);}
function openProgram(e){
 if(e.kind==='free'){location.href=programHref(e);return;}
 if(e.kind==='original'){playProgram(e.p.id,true);navigate('watch');return;}
 const dialog=$('stream-player-dialog'),p=e.p,media=$('stream-player-media'),info=$('stream-player-details');
 try{
  if(dialog.open)dialog.close();
  const legacyVideo=$('screen')?.querySelector('video');if(legacyVideo)legacyVideo.pause();
  const player=e.kind==='network'?networkPlayer(p):e.kind==='autism'?ac.player(p):TVCloud.player(p);media.replaceChildren(player);$('stream-player-title').textContent=p.title;
  info.replaceChildren(node('p',p.description),node('p',p.channel+' · '+(p.language==='es'?'Spanish':'English')+(p.captions?' · Captions available':'')));
  if(p.rights){const r=p.rights;const credit=node('p','Creator: '+r.creator+' · '+r.credit+' · '+TVCloud.licenses[r.license]+' · '+(r.modified?'Changes: '+r.changes:'Unmodified'));const source=node('a',' Original source');source.href=r.source;source.target='_blank';source.rel='noopener noreferrer';credit.append(source);if(TVCloud.licenseUrls[r.license]){const license=node('a',' License terms');license.href=TVCloud.licenseUrls[r.license];license.target='_blank';license.rel='noopener noreferrer';credit.append(license);}info.append(credit);}
  if(e.kind==='network'){
   track(p,'open');
   player.addEventListener('playing',()=>track(p,'play'),{once:true});
   player.addEventListener('ended',()=>track(p,'complete'),{once:true});
   if(p.sponsor)info.append(node('p','Sponsored by '+p.sponsor));
   if(p.spot){const a=node('a','Advertisement · Watch sponsor video');a.href=p.spot;a.target='_blank';a.rel='noopener noreferrer';a.onclick=()=>track(p,'spot');info.append(a,node('br'))}
  }
  const group=e.kind==='network'?'':ac?.group(e);
  if(group){
   const links=node('div',undefined,'ac-episode-links'),edition=ac.edition(p);
   const addLink=(text,url)=>{const a=node('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a)};
   if(p.transcript||edition?.transcript)addLink('Read transcript',p.transcript||edition.transcript);
   if(edition)addLink('Original edition',edition.url);
   if(p.silent)info.append(node('p','This program is intentionally silent.'));
   const siblings=entries.filter(x=>ac.group(x)===group);
   const index=siblings.indexOf(e);
   for(const [offset,label] of [[-1,'Previous'],[1,'Next']]){
    const other=siblings[index+offset];if(!other||other.kind==='free')continue;
    const b=node('button',label+' · '+other.p.title);b.type='button';b.onclick=()=>openProgram(other);links.append(b);
   }
   const back=node('a','View show');back.href='#autism-channel/'+group;back.onclick=closePlayer;links.append(back);
   info.append(links);
  }
  const fallback=node('a',e.kind==='network'?'Open original video':e.kind==='autism'?'Open video directly':'Open in Cloud Media Library');fallback.href=programHref(e);info.append(fallback);
  if(p.youtubeId)info.append(node('p','This video uses the original YouTube player. YouTube may display ads and process playback data.'));
  if(typeof dialog.showModal!=='function'){media.replaceChildren();location.href=programHref(e);return;}
  dialog.showModal();if(player.tagName==='VIDEO'){player.addEventListener('error',()=>info.append(node('p','Video unavailable. Try the link below.')),{once:true});player.play().catch(()=>{});}
 }catch(err){media.replaceChildren();location.href=programHref(e);}
}
function closePlayer(){const player=$('stream-player-media').querySelector('video');if(player)player.pause();$('stream-player-media').replaceChildren();if($('stream-player-dialog').open)$('stream-player-dialog').close();}
$('stream-player-close').addEventListener('click',closePlayer);
$('stream-player-dialog').addEventListener('close',()=>{if(!$('stream-player-dialog').open)closePlayer();});
$('stream-player-dialog').addEventListener('cancel',event=>{event.preventDefault();closePlayer();});
$('stream-player-dialog').addEventListener('click',event=>{if(event.target===$('stream-player-dialog'))closePlayer();});
function updateSave(button,e){const isSaved=favorites.has(key(e));button.textContent=isSaved?'✓':'+';button.setAttribute('aria-pressed',String(isSaved));button.setAttribute('aria-label',(isSaved?'Remove from':'Add to')+' My List: '+e.p.title);button.title=isSaved?'Remove from My List':'Add to My List';}
function card(e){
 const p=e.p,a=node('article',undefined,'stream-card');a.dataset.programKey=key(e);
 const b=node('button',undefined,'stream-card-open');b.type='button';b.setAttribute('aria-label',(e.kind==='free'?'View at original provider: ':'Watch ')+p.title);b.onclick=()=>openProgram(e);
 const art=node('div',undefined,'stream-art');const colors=p.historyStatus?['#69523c','#242333','▣']:(styles[e.channel]||['#3f5271','#1e2538','▶']);art.style.background='linear-gradient(130deg,'+colors[0]+','+colors[1]+')';
 art.append(node('span',colors[2],'stream-art-symbol'),node('span',p.title,'stream-art-title'));
 const imgPath=poster(e);if(imgPath){const img=node('img');img.alt='';img.loading='lazy';img.src=imgPath;img.onload=()=>art.classList.add('has-image');img.onerror=()=>{img.remove();art.classList.remove('has-image');artwork().cover(art,e.channel,e.p.id)};art.append(img);}else{artwork().cover(art,e.channel,e.p.id)}
 art.append(node('span',e.kind==='free'?(p.fitness?'EXERCISE · SAFETY NOTICE':p.historyStatus==='pd'?'PUBLIC DOMAIN · LINK':p.historyStatus==='review'?'ARCHIVE · RIGHTS REVIEW':'FREE · EXTERNAL'):e.kind==='original'?'ORIGINAL':'ON DEMAND','stream-tag'));
 b.append(art,node('h4',p.title),node('small',e.kind==='free'?p.creator:e.kind==='original'?p.duration+' · MEDTells TV':p.channel+(p.captions?' · CC':'')));
 
 const summary=node('span',p.description||p.summary||('Explore '+p.title+' on '+(p.channel||'MEDTells TV')+'.'),'show-summary');
 const action=node('span',e.kind==='free'?'View at provider ↗':'▶  Watch now','show-action');
 action.setAttribute('aria-hidden','true');
 b.append(summary,action);
 const save=node('button',undefined,'stream-save');save.type='button';updateSave(save,e);save.onclick=()=>{const k=key(e);favorites.has(k)?favorites.delete(k):favorites.add(k);try{localStorage.setItem(savedKey,JSON.stringify([...favorites]));}catch{}for(const el of document.querySelectorAll('.stream-card'))if(el.dataset.programKey===k)updateSave(el.querySelector('.stream-save'),e);renderList();};
 a.append(b,save);return a;
}
function renderList(){const target=$('stream-list-grid');const list=entries.filter(e=>favorites.has(key(e)));target.replaceChildren(...list.map(card));$('stream-list-status').textContent=list.length?'':loaded?'No saved programs yet. Select + on any program to save it.':'Loading saved programs…';}
function renderSearch(){
 const q=$('search').value.trim().toLowerCase(),section=$('stream-results');section.hidden=!q;if(!q)return;
 const items=entries.filter(e=>[e.p.title,e.p.description,e.p.creator,e.p.showName,e.channel,ac?.shows.find(x=>x[0]===ac.group(e))?.[1]].filter(Boolean).join(' ').toLowerCase().includes(q));
 $('stream-results-grid').replaceChildren(...items.map(card));$('stream-search-status').textContent=items.length+' matching selections'+(!loaded?' · Loading more…':'');
}
$('search').addEventListener('input',()=>{const wasHidden=$('stream-results').hidden;renderSearch();if(wasHidden&&!$('stream-results').hidden)$('stream-results').scrollIntoView({block:'start'});});
$('stream-clear-search').onclick=()=>{$('search').value='';$('search').dispatchEvent(new Event('input'));$('search').focus();};
function shelf(channel,list){
 const section=node('section',undefined,'stream-shelf');section.id='shelf-'+slug(channel);
 const head=node('div',undefined,'stream-heading');const title=node('div',undefined,'channel-heading-art');title.append(artwork().image(channel),node('h3',labels[channel]||channel));head.append(title);const controls=node('div',undefined,'stream-shelf-controls');controls.append(node('span',list.length+' selections','stream-muted'));
 const track=node('div',undefined,'stream-track');track.setAttribute('aria-label',labels[channel]||channel);track.append(...list.map(card));
 for(const [dir,symbol,label] of [[-1,'‹','Previous'],[1,'›','Next']]){const b=node('button',symbol,'stream-arrow');b.type='button';b.setAttribute('aria-label',label+' '+(labels[channel]||channel)+' programs');b.onclick=()=>track.scrollBy({left:dir*Math.max(180,track.clientWidth*.8),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});controls.append(b);}
 if(channel==='Autism 360'){const link=node('a','Training lessons →','stream-text-button');link.href='/autism-tv/';title.append(link);}
 head.append(controls);section.append(head,track);return section;
}
async function load(){
 const original=typeof programs!=='undefined'?programs.map(p=>({kind:'original',channel:'Original network',p})):[];
 entries=original;renderList();renderSearch();
 const extra=ac?ac.additions().catch(()=>{additionsFailed=true;return []}):Promise.resolve([]);
 const sources=[['cloud','/tv/cloud-media/catalog.json'],['free','/tv/free-programs/programs.json']];
 const result=await Promise.allSettled(sources.map(async([kind,path])=>{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);let r;try{r=await fetch(path,{cache:'no-store',signal:controller.signal});if(!r.ok)throw Error('Catalog unavailable');var c=await r.json();}finally{clearTimeout(timer);}let rows;if(kind==='cloud'){rows=TVCloud.available(c);}else{if(c.version!==1||c.delivery!=='external-links-only'||!Array.isArray(c.programs))throw Error('Invalid directory');rows=c.programs.filter(p=>typeof p.id==='string'&&/^[a-z0-9-]{1,80}$/.test(p.id)&&typeof p.title==='string'&&typeof p.channel==='string');}return rows.map(p=>({kind,channel:p.channel,p}));}));
 const mainEntries=[...result.flatMap(r=>r.status==='fulfilled'?r.value:[]),...original];
 entries=[...mainEntries,...(ac?ac.builtins():[]),{kind:'network',channel:'Wireless',p:{id:'greenbridge-promo',station:'wireless',channel:'Wireless',showName:'GreenBridge Mobile',title:'GreenBridge Mobile',description:'60-second GreenBridge Mobile promotion.',season:1,episode:1,mediaPath:'/greenbridge/greenbridge-promo%20%281%29.mp4',url:'/greenbridge/greenbridge-promo%20%281%29.mp4',builtin:true}}];loaded=true;
 try{
  const old=JSON.parse(localStorage.getItem('medtells-autism-tv-list-v1')||'[]');
  if(Array.isArray(old)&&!localStorage.getItem('medtells-autism-list-imported'))for(const e of entries)if(old.includes('local:'+e.p.id)||old.includes(key(e)))favorites.add(key(e));
  if(old?.length&&!localStorage.getItem('medtells-autism-list-imported')){
    localStorage.setItem(savedKey,JSON.stringify([...favorites]));localStorage.setItem('medtells-autism-list-imported','1');
  }
 }catch{}
 const grouped=new Map();for(const e of mainEntries){if(!grouped.has(e.channel))grouped.set(e.channel,[]);grouped.get(e.channel).push(e);}
 const channels=[...order.filter(ch=>grouped.has(ch)),...[...grouped.keys()].filter(ch=>!order.includes(ch))];$('stream-shelf-container').replaceChildren(...channels.map(ch=>shelf(ch,grouped.get(ch))));
 const failed=result.some(r=>r.status==='rejected');$('stream-library-count').textContent=entries.length+' viewing selections'+(failed?' · Some sections unavailable':' · On demand');const fallback=$('station-load-fallback');if(fallback)fallback.hidden=!failed;
 const feature=entries.find(e=>e.kind==='cloud'&&e.p.id==='mdn-ping-voice-01');if(feature){const a=document.querySelector('[data-stream-feature]');a.addEventListener('click',event=>{event.preventDefault();openProgram(feature);});}
 renderList();renderSearch();routeChannel();
 import('/tv/network.mjs?v=1').then(({init})=>{
  network=init({node,card,entries:()=>entries,artwork,replace:items=>{
   entries=[...entries.filter(e=>e.kind!=='network'||e.p.builtin),...items];renderSearch();renderList();if(location.hash.startsWith('#autism-channel'))drawChannel();
   $('stream-library-count').textContent=entries.length+' viewing selections'+(failed?' · Some sections unavailable':' · On demand');
  }});
 }).catch(()=>{$('station-load-fallback').hidden=false});
 const added=await extra;
 if(added.length){
  entries.push(...added);network?.draw();renderList();renderSearch();
  $('stream-library-count').textContent=entries.length+' viewing selections'+(failed?' · Some sections unavailable':' · On demand');
 }
 if((added.length||additionsFailed)&&location.hash.startsWith('#autism-channel'))drawChannel();
}
load().catch(()=>{const status=$('stream-library-count');if(status)status.textContent='Lineup unavailable. Use the channel links above or reload.';const fallback=$('station-load-fallback');if(fallback)fallback.hidden=false;});
})();
