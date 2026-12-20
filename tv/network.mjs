import {channels,origin,mapEntry,empty,available,youtube} from '../marketing-controller/tv-model.mjs';
export function init({node,card,entries,replace,artwork}){
 const $=id=>document.getElementById(id),panel=$('network-panel'),lineup=$('station-channel-grid');
 let feed=available(empty()),updated='';
 const link=(name,href,cls)=>{const a=node('a',name,cls);a.href=href;return a};
 const format=d=>new Date(d).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
 function draw(move=false){
  const all=[...channels,...feed.channels],list=entries(),hash=location.hash.split('/'),active=hash[0]==='#channel';
  const by=c=>list.filter(e=>mapEntry(e)===c.id);
  lineup.replaceChildren();
  for(const c of all){
   const tile=link('',c.id==='autism'?'#autism-channel':'#channel/'+c.id,'station-channel');
   const art=node('span',undefined,'station-channel-image'),copy=node('span',undefined,'station-channel-text');
   art.append(artwork().image(c.art));const live=by(c).some(e=>e.p.live);
   if(live)art.append(node('span','LIVE','nt-live'));
   copy.append(node('strong',c.name),node('small',c.summary));tile.append(art,copy);lineup.append(tile);
  }
  document.body.classList.toggle('view-network',active);panel.hidden=!active;
  if(!active){panel.replaceChildren();return}
  const c=all.find(x=>x.id===hash[1]);
  panel.replaceChildren(link('← All channels','#station-lineup','nt-back'));
  const title=node('h1',c?.name||'Broadcast schedule');title.tabIndex=-1;
  document.title=title.textContent+' · MEDTells TV';panel.append(title);
  if(c)panel.append(node('p',c.summary));
  const related={autism:['All eight Autism collections','#autism-channel'],wireless:['GreenBridge Mobile plans','/greenbridge/'],history:['History Network','/tv/history/'],senior:['Senior TV library','/tv/free-programs/?network=senior'],podcasts:['Podcast library','/tv/podcasts/'],training:['Training Center','/training/']};
  if(c&&related[c.id])panel.append(link(...related[c.id],'nt-back'));
  const coming=feed.upcoming.filter(p=>!c||feed.shows.find(s=>s.id===p.show)?.station===c.id);
  if(coming.length){panel.append(node('h2','Coming up'));for(const p of coming)panel.append(node('p',format(p.start)+' · '+(p.live?'Live · ':'')+p.title+' · '+feed.shows.find(s=>s.id===p.show)?.name))}
  const items=c?by(c):list.filter(e=>e.p.live||e.kind==='network'&&e.p.start);
  if(!items.length&&!coming.length)panel.append(node('p',c?'New programs are coming to this channel.':'No broadcasts scheduled. Browse the on-demand channels anytime.'));
  const groups=new Map();
  for(const e of items){
   const k=e.p.live?'Live now':e.kind==='network'?e.p.showName+' · Season '+e.p.season:e.kind==='original'?'MDN Originals':e.p.series==='voices'?'Autism Voices':e.channel;
   if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e);
  }
  for(const [name,rows] of groups){
   const grid=node('div',undefined,'nt-grid');panel.append(node('h2',name),grid);
   for(const e of rows.sort((a,b)=>(a.p.episode||0)-(b.p.episode||0))){
    const tile=card(e);
    if(e.kind==='network'){
     tile.querySelector('.stream-tag').textContent=e.p.live?'LIVE':'S'+e.p.season+' · E'+e.p.episode;
     if(e.p.sponsor)tile.querySelector('small').textContent='Sponsored by '+e.p.sponsor;
    }
    grid.append(tile);
   }
  }
  if(move){$('search').value='';$('stream-results').hidden=true;$('stream-list').hidden=true;title.focus({preventScroll:true});scrollTo(0,0)}
 }
 function route(){draw(true);if(location.hash==='#station-lineup')$('station-lineup').scrollIntoView()}
 window.addEventListener('hashchange',route);
 async function refresh(){
  if(document.hidden)return;
  try{
   const r=await fetch(origin+'/tv-feed',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw Error();
   const next=await r.json();
   const digest=JSON.stringify(next);if(digest===updated)return;
   const extra=next.episodes.map(p=>{
    const show=next.shows.find(s=>s.id===p.show),c=[...channels,...next.channels].find(x=>x.id===show.station);
    return {kind:'network',channel:c.name,p:{...p,channel:c.name,station:c.id,showName:show.name,youtubeId:youtube(p.url),mediaPath:p.url,captionPath:p.vtt,captions:!!p.vtt}};
   });
   updated=digest;feed=next;replace(extra);draw();
  }catch{if(location.hash==='#channel/schedule'&&!updated)panel.append(node('p','Broadcast schedule unavailable. On-demand programs are still available.'))}
 }
 draw(location.hash.startsWith('#channel/'));refresh();setInterval(refresh,60000);
 document.addEventListener('visibilitychange',refresh);
 document.addEventListener('keydown',ev=>{
  if(!ev.key.startsWith('Arrow')||document.querySelector('dialog[open]'))return;
  const active=document.activeElement,grid=active.closest('.nt-grid,.station-channel-grid,.ac-grid');
  if(!grid)return;
  const targets=[...grid.children].map(el=>el.matches('a')?el:el.querySelector('.stream-card-open')).filter(Boolean);
  const i=targets.indexOf(active);if(i<0)return;
  const n=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const to=targets[i+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n}[ev.key])];if(to){ev.preventDefault();to.focus()}
 });
 return {draw};
}
