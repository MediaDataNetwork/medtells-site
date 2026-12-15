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
const labels={'Healthy Eating and Nutrition':'Healthy Eating & Nutrition','Senior Fitness and Wellness':'Senior Fitness & Wellness','Ocean and Marine Life':'Ocean & Marine Life','Autism 360':'Autism Television','Senior 360':'Senior 360 · GIGANZO','Classic Films and History':'Classic Films & History','Travel and Nature':'Travel & Nature','Science and Discovery':'Science & Discovery','Museums and Culture':'Museums & Culture','Autism Family Support':'Family Support & Education','Healthcare':'Healthcare & Wellness','Children':'Children & Youth','Spanish Language Programming':'En español','Product Training':'MEDTells Training','Commercials':'MEDTells Business & Promotions','Original network':'Original MEDTells Shows'};
let entries=[],loaded=false;
const savedKey='medtells-tv-streaming-list-v1';let favorites=new Set();try{const value=JSON.parse(localStorage.getItem(savedKey)||'[]');if(Array.isArray(value))favorites=new Set(value.filter(x=>typeof x==='string'));}catch{}
const key=e=>e.kind+':'+e.p.id;
function poster(e){
 const p=e.p;if(e.kind==='original')return '/tv/'+p.img;
 if(e.kind!=='cloud')return '';
 if(/^\/autism-tv\/channel-3\/media\/Ping_Voice_\d{2}_[a-z0-9_]+\.mp4$/.test(p.mediaPath||''))return '/autism-tv/channel-3/'+p.mediaPath.split('/').pop().replace('Ping_Voice_','').replace('.mp4','.jpg');
 if(/^\/marketing\/media\/[a-z0-9-]+\.mp4$/.test(p.mediaPath||''))return p.mediaPath.replace('/media/','/media/posters/').replace('.mp4','.jpg');
 if(p.id==='agn-2026-12-04')return '/autism-tv/news/briefing.jpg';
 if(p.id==='medtells-coming-soon')return '/autism-tv/channel-3/10_a_seat_at_the_table.jpg';
 if(p.channel==='Product Training')return '/training/master-controller-poster.svg';
 if(p.id==='astv-family-special')return '/tv/studio-1-medtells.svg';
 return '';
}
function programHref(e){return (e.kind==='free'?'/tv/free-programs/':'/tv/cloud-media/')+'?program='+encodeURIComponent(e.p.id);}
function openProgram(e){
 if(e.kind==='free'){location.href=programHref(e);return;}
 if(e.kind==='original'){playProgram(e.p.id,true);navigate('watch');return;}
 const dialog=$('stream-player-dialog'),p=e.p,media=$('stream-player-media'),info=$('stream-player-details');
 try{
  if(dialog.open)dialog.close();
  const legacyVideo=$('screen')?.querySelector('video');if(legacyVideo)legacyVideo.pause();
  const player=TVCloud.player(p);media.replaceChildren(player);$('stream-player-title').textContent=p.title;
  info.replaceChildren(node('p',p.description),node('p',p.channel+' · '+(p.language==='es'?'Spanish':'English')+(p.captions?' · Captions available':'')));
  if(p.rights){const r=p.rights;const credit=node('p','Creator: '+r.creator+' · '+r.credit+' · '+TVCloud.licenses[r.license]+' · '+(r.modified?'Changes: '+r.changes:'Unmodified'));const source=node('a',' Original source');source.href=r.source;source.target='_blank';source.rel='noopener noreferrer';credit.append(source);if(TVCloud.licenseUrls[r.license]){const license=node('a',' License terms');license.href=TVCloud.licenseUrls[r.license];license.target='_blank';license.rel='noopener noreferrer';credit.append(license);}info.append(credit);}
  const fallback=node('a','Open in Cloud Media Library');fallback.href=programHref(e);info.append(fallback);
  if(p.youtubeId)info.append(node('p','This video uses the original YouTube player. YouTube may display ads and process playback data.'));
  if(typeof dialog.showModal!=='function'){media.replaceChildren();location.href=programHref(e);return;}
  dialog.showModal();if(player.tagName==='VIDEO'){player.addEventListener('error',()=>info.append(node('p','Video unavailable. Use the library link to try again.')),{once:true});player.play().catch(()=>{});}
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
 const imgPath=poster(e);if(imgPath){const img=node('img');img.alt='';img.loading='lazy';img.src=imgPath;img.onload=()=>art.classList.add('has-image');img.onerror=()=>{img.remove();art.classList.remove('has-image');artwork().cover(art,e.channel)};art.append(img);}else{artwork().cover(art,e.channel)}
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
 const items=entries.filter(e=>[e.p.title,e.p.description,e.p.creator,e.channel].filter(Boolean).join(' ').toLowerCase().includes(q));
 $('stream-results-grid').replaceChildren(...items.map(card));$('stream-search-status').textContent=items.length+' matching selections'+(!loaded?' · Loading more…':'');
}
$('search').addEventListener('input',()=>{const wasHidden=$('stream-results').hidden;renderSearch();if(wasHidden&&!$('stream-results').hidden)$('stream-results').scrollIntoView({block:'start'});});
$('stream-clear-search').onclick=()=>{$('search').value='';$('search').dispatchEvent(new Event('input'));$('search').focus();};
function shelf(channel,list){
 const section=node('section',undefined,'stream-shelf');section.id='shelf-'+slug(channel);
 const head=node('div',undefined,'stream-heading');const title=node('div',undefined,'channel-heading-art');title.append(artwork().image(channel),node('h3',labels[channel]||channel));head.append(title);const controls=node('div',undefined,'stream-shelf-controls');controls.append(node('span',list.length+' selections','stream-muted'));
 const track=node('div',undefined,'stream-track');track.setAttribute('aria-label',labels[channel]||channel);track.append(...list.map(card));
 for(const [dir,symbol,label] of [[-1,'‹','Previous'],[1,'›','Next']]){const b=node('button',symbol,'stream-arrow');b.type='button';b.setAttribute('aria-label',label+' '+(labels[channel]||channel)+' programs');b.onclick=()=>track.scrollBy({left:dir*Math.max(180,track.clientWidth*.8),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});controls.append(b);}
 head.append(controls);section.append(head,track);return section;
}
async function load(){
 const original=typeof programs!=='undefined'?programs.map(p=>({kind:'original',channel:'Original network',p})):[];
 entries=original;renderList();renderSearch();
 const sources=[['cloud','/tv/cloud-media/catalog.json'],['free','/tv/free-programs/programs.json']];
 const result=await Promise.allSettled(sources.map(async([kind,path])=>{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);let r;try{r=await fetch(path,{cache:'no-store',signal:controller.signal});if(!r.ok)throw Error('Catalog unavailable');var c=await r.json();}finally{clearTimeout(timer);}let rows;if(kind==='cloud'){rows=TVCloud.available(c);}else{if(c.version!==1||c.delivery!=='external-links-only'||!Array.isArray(c.programs))throw Error('Invalid directory');rows=c.programs.filter(p=>typeof p.id==='string'&&/^[a-z0-9-]{1,80}$/.test(p.id)&&typeof p.title==='string'&&typeof p.channel==='string');}return rows.map(p=>({kind,channel:p.channel,p}));}));
 entries=[...result.flatMap(r=>r.status==='fulfilled'?r.value:[]),...original];loaded=true;
 const grouped=new Map();for(const e of entries){if(!grouped.has(e.channel))grouped.set(e.channel,[]);grouped.get(e.channel).push(e);}
 const channels=[...order.filter(ch=>grouped.has(ch)),...[...grouped.keys()].filter(ch=>!order.includes(ch))];$('stream-shelf-container').replaceChildren(...channels.map(ch=>shelf(ch,grouped.get(ch))));
 const failed=result.some(r=>r.status==='rejected');$('stream-library-count').textContent=entries.length+' viewing selections'+(failed?' · Some sections unavailable':' · On demand');const fallback=$('station-load-fallback');if(fallback)fallback.hidden=!failed;
 const feature=entries.find(e=>e.kind==='cloud'&&e.p.id==='mdn-ping-voice-01');if(feature){const a=document.querySelector('[data-stream-feature]');a.addEventListener('click',event=>{event.preventDefault();openProgram(feature);});}
 renderList();renderSearch();
}
load().catch(()=>{const status=$('stream-library-count');if(status)status.textContent='Lineup unavailable. Use the channel links above or reload.';const fallback=$('station-load-fallback');if(fallback)fallback.hidden=false;});
})();
