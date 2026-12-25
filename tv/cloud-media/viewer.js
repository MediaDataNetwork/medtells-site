'use strict';
(async()=>{const el=id=>document.getElementById(id);try{
 const r=await fetch('catalog.json',{cache:'no-store'});if(!r.ok)throw Error('Catalog unavailable');const catalog=TVCloud.catalog(await r.json());
 const params=new URLSearchParams(location.search);let selected=params.get('program');const network=params.get('network');const allowed=TVCloud.networkChannels(network);if(network==='senior'||network==='autism')el('free-programs-link').href='/tv/free-programs/?network='+network;if(network==='senior')el('network-title').textContent='GIGANZO Senior 360 · Cloud TV';if(network==='autism')el('network-title').textContent='MEDTells Autism TV · Cloud Programs';
 allowed.forEach(c=>{const o=document.createElement('option');o.value=o.textContent=c;el('channel').append(o)});
 const initial=TVCloud.available(catalog).find(p=>p.id===selected&&allowed.includes(p.channel));if(initial){el('channel').value=initial.channel;}else{selected=null;const category=params.get('category');if(allowed.includes(category))el('channel').value=category;}
 const continuous=document.createElement('input');continuous.type='checkbox';continuous.id='continuous-playback';
 const label=document.createElement('label');label.append(continuous,document.createTextNode(' Continuous channel playback (local videos)'));el('player').before(label);
 function playProgram(p,rights,scroll){
 const player=TVCloud.player(p);
 player.addEventListener('error',()=>el('status').textContent='Video unavailable. Try the original channel or another program.');
 if(player.tagName==='VIDEO')player.addEventListener('ended',()=>{
 if(!continuous.checked||!player.isConnected)return;
 const queue=TVCloud.available(catalog).filter(x=>x.channel===p.channel&&allowed.includes(x.channel)&&x.mediaPath);
 const i=queue.findIndex(x=>x.id===p.id);if(i<0||queue.length<2)return;
 const next=queue[(i+1)%queue.length];
 const nextCard=[...el('cards').querySelectorAll('article')].find(a=>a.dataset.programId===next.id);
 if(!nextCard){selected=null;el('search').value='';el('channel').value=p.channel;render();}
 const card=[...el('cards').querySelectorAll('article')].find(a=>a.dataset.programId===next.id);
 if(card)playProgram(next,card.querySelector('.rights-credit'),false);
 });
 el('player').replaceChildren(player,rights.cloneNode(true));
 if(scroll)el('player').scrollIntoView({behavior:'smooth'});
 if(player.tagName==='VIDEO'&&!scroll)player.play().catch(()=>{el('status').textContent='Next program ready. Press play to continue.';});
 }
 function render(){const q=el('search').value.toLowerCase(),ch=el('channel').value;const entries=TVCloud.available(catalog).filter(p=>(!selected||p.id===selected)&&allowed.includes(p.channel)&&(!ch||ch===p.channel)&&(p.title+' '+p.description+' '+p.channel).toLowerCase().includes(q));el('cards').replaceChildren();el('status').textContent=entries.length?entries.length+' approved programs':'No additional approved cloud programs in this library yet. Existing television channels remain available.';
 entries.forEach(p=>{const a=document.createElement('article');a.className='card';a.dataset.programId=p.id;const title=document.createElement('h2');title.textContent=p.title;const info=document.createElement('small');info.textContent=p.channel+' · '+(p.language==='es'?'Spanish':'English')+(p.captions?' · Captions listed':'');const desc=document.createElement('p');desc.textContent=p.description;const rights=document.createElement('p');rights.className='rights-credit';if(p.rights){const r=p.rights;rights.textContent='Creator: '+r.creator+' · '+r.credit+' · '+TVCloud.licenses[r.license]+' · '+(r.modified?'Changes: '+r.changes:'Unmodified');const link=document.createElement('a');link.href=r.source;link.rel='noopener noreferrer';link.target='_blank';link.textContent=' Original source';rights.append(link);if(TVCloud.licenseUrls[r.license]){const l=document.createElement('a');l.href=TVCloud.licenseUrls[r.license];l.rel='noopener noreferrer';l.target='_blank';l.textContent=' License terms';rights.append(l);}}const b=document.createElement('button');b.textContent='▶ Watch now';b.onclick=()=>playProgram(p,rights,true);const cover=TVChannelArt.image(p.channel,'channel-card-art');const source=cover.src;
cover.onerror=()=>{cover.onerror=null;cover.src=source};
if(p.id==='agn-2026-12-04')cover.src='/autism-tv/news/briefing.jpg';
else if(p.id==='astv-family-special'||p.id==='medtells-coming-soon')cover.src=p.id==='astv-family-special'?'/tv/covers/art0.webp':'/tv/covers/art1.webp';
else if(/^\/marketing\/media\/[a-z0-9-]+\.mp4$/.test(p.mediaPath||''))cover.src=p.mediaPath.replace('/media/','/media/posters/').replace('.mp4','.jpg');
else if(/^\/autism-tv\/channel-3\/media\/Ping_Voice_\d{2}_[a-z0-9_]+\.mp4$/.test(p.mediaPath||'')){
cover.src=p.mediaPath.replace('media/Ping_Voice_','').replace('.mp4','.jpg')
}
a.append(cover,title,info,desc,rights,b);el('cards').append(a)});}
 const clearSelection=()=>{selected=null;render();};el('search').addEventListener('input',clearSelection);el('channel').addEventListener('change',clearSelection);if(initial){const all=document.createElement('button');all.type='button';all.textContent='Show all programs in this channel';all.onclick=()=>{selected=null;all.remove();render();};el('status').before(all);}render();
}catch(e){el('status').textContent='The additional catalog is unavailable. Existing MEDTells TV channels are unchanged.'}})();