'use strict';
// Existing Autism TV assets stay at their original URLs. No duplicate video uploads.
(function(root){
const programs={
  "season": [
    "Autism: Yesterday, Today and Tomorrow",
    "Recognizing Autism: Seeing the Signs",
    "You Are Not Alone: Support for the Entire Family",
    "Autism and the Government",
    "Learning to Support Autism",
    "Every Child Deserves an Education",
    "Communication Beyond Words",
    "Understanding the Autistic World",
    "The Autism We Don't Always See",
    "Growing Up With Autism",
    "Building Autism-Friendly Communities",
    "The Future of Autism"
  ],
  "times": [
    "5:48",
    "2:58",
    "2:43",
    "18:03",
    "2:53",
    "2:47",
    "2:42",
    "2:39",
    "2:49",
    "2:48",
    "2:47",
    "2:56"
  ],
  "shorts": [
    {
      "id": "mdn-original-education",
      "channel": "education",
      "title": "Autism: Start With the Person",
      "description": "Original MDN introductory program · approximately 38 seconds. Synthetic narration with on-screen text and English captions.",
      "media_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/education.mp4",
      "captions_url": "education.vtt",
      "transcript_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/education.txt",
      "silent": 0,
      "sort_order": 0,
      "poster": "/tv/covers/art2.webp"
    },
    {
      "id": "mdn-original-training",
      "channel": "training",
      "title": "Everyday Communication: A Starting Point",
      "description": "Original MDN introductory program · approximately 40 seconds. Synthetic narration with on-screen text and English captions.",
      "media_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/training.mp4",
      "captions_url": "training.vtt",
      "transcript_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/training.txt",
      "silent": 0,
      "sort_order": 10,
      "poster": "/tv/covers/art3.webp"
    },
    {
      "id": "mdn-original-entertainment",
      "channel": "entertainment",
      "title": "Quiet Shapes: A Gentle Visual Break",
      "description": "Original MDN introductory program · approximately 45 seconds. Intentionally silent visual break.",
      "media_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/entertainment.mp4",
      "captions_url": "entertainment.vtt",
      "transcript_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/entertainment.txt",
      "silent": 1,
      "sort_order": 20,
      "poster": "/tv/covers/art4.webp"
    },
    {
      "id": "mdn-original-products",
      "channel": "products",
      "title": "Before You Choose an Assistive Tool",
      "description": "Original MDN introductory program · approximately 37 seconds. Synthetic narration with on-screen text and English captions.",
      "media_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/products.mp4",
      "captions_url": "products.vtt",
      "transcript_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/products.txt",
      "silent": 0,
      "sort_order": 30,
      "poster": "/tv/covers/art5.webp"
    },
    {
      "id": "mdn-original-news",
      "channel": "news",
      "title": "Understanding an Autism Research Headline",
      "description": "Original MDN introductory program · approximately 36 seconds. Synthetic narration with on-screen text and English captions.",
      "media_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/news.mp4",
      "captions_url": "news.vtt",
      "transcript_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/news.txt",
      "silent": 0,
      "sort_order": 40,
      "poster": "/tv/covers/art6.webp"
    },
    {
      "id": "mdn-original-podcasts",
      "channel": "podcasts",
      "title": "Welcome to MDN Autism Voices",
      "description": "Original MDN introductory program · approximately 41 seconds. Synthetic narration with on-screen text and English captions.",
      "media_url": "/tv/podcasts/media/autism-voices-intro.mp4",
      "captions_url": "podcasts.vtt",
      "transcript_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/podcasts.txt",
      "silent": 0,
      "sort_order": 50,
      "poster": "/tv/podcasts/voices.webp"
    },
    {
      "id": "mdn-original-support",
      "channel": "support",
      "title": "Preparing for a Support Conversation",
      "description": "Original MDN introductory program · approximately 39 seconds. Synthetic narration with on-screen text and English captions.",
      "media_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/support.mp4",
      "captions_url": "support.vtt",
      "transcript_url": "https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/support.txt",
      "silent": 0,
      "sort_order": 60,
      "poster": "/tv/covers/art7.webp"
    }
  ],
  "editions": [
    [
      "https://mediadatanetwork.com/wp-content/uploads/2026/12/01_the_quiet_table.mp4",
      "01_the_quiet_table.txt"
    ],
    [
      "https://mediadatanetwork.com/wp-content/uploads/2026/12/02_more_than_words.mp4",
      "02_more_than_words.txt"
    ],
    [
      "https://mediadatanetwork.com/wp-content/uploads/2026/12/03_the_interview.mp4",
      "03_the_interview.txt"
    ],
    [
      "https://mediadatanetwork.com/wp-content/uploads/2026/12/04_the_day_plans_changed.mp4",
      "04_the_day_plans_changed.txt"
    ],
    [
      "https://mediadatanetwork.com/wp-content/uploads/2026/12/05_the_friendship_club.mp4",
      "05_the_friendship_club.txt"
    ],
    [
      "https://mediadatanetwork.com/wp-content/uploads/2026/12/06_behind_the_smile.mp4",
      "06_behind_the_smile.txt"
    ],
    [
      "https://mediadatanetwork.com/wp-content/uploads/2026/12/07_when_the_world_gets_too_loud.mp4",
      "07_when_the_world_gets_too_loud.txt"
    ],
    [
      "https://mediadatanetwork.com/wp-content/uploads/2026/12/08_my_diagnosis_my_story.mp4",
      "08_my_diagnosis_my_story.txt"
    ],
    [
      "https://mediadatanetwork.com/wp-content/uploads/2026/12/09_room_for_two.mp4",
      "09_room_for_two.txt"
    ],
    [
      "https://mediadatanetwork.com/wp-content/uploads/2026/12/10_a_seat_at_the_table.mp4",
      "10_a_seat_at_the_table.txt"
    ]
  ]
};
const base='/autism-tv/channel-3/';
const shows=[
 ['originals','Autism TV Originals','Illustrated stories about friendship, communication and everyday life.','/autism-tv/channel-3/01_the_quiet_table.jpg'],
 ['understanding','Understanding Autism','A Journey of Support · Season 1, from recognizing the signs to building welcoming communities.','Autism Family Support'],
 ['family','Family Support','A Place for Every Family, support conversations and family resources.','/tv/covers/art0.webp'],
 ['voices','Autism Voices','Listen to the Autism Voices podcast.','Podcasts'],
 ['news','Autism Global News','Dated briefings and a guide to reading research headlines.','/autism-tv/news/briefing.jpg'],
 ['learning','Everyday Skills','Short programs about individuality, communication and sensory breaks.','Autism 360'],
 ['tools','Tools & Technology','Explore assistive tools, mobile applications and learning technology.','Product Training'],
 ['resources','Family Learning Library','Watch educational videos at the original provider.','Children']
];
const section={education:'learning',training:'learning',entertainment:'originals',support:'family',news:'news',products:'tools',podcasts:'voices'};
function group(e){
 const p=e.p;
 if(p.series)return p.series;
 if(e.kind==='original'||!['Autism 360','Autism Family Support'].includes(e.channel))return '';
 if(e.kind==='free')return 'resources';
 if(p.id.startsWith('mdn-ping-voice-'))return 'originals';
 if(p.id.startsWith('agn-'))return 'news';
 if(p.id==='medtells-coming-soon')return 'learning';
 if(e.channel==='Autism Family Support')return 'family';
 return 'tools';
}
function wrap(p){return {kind:'autism',channel:p.channel,p};}
function builtins(){
 const season=programs.season.map((title,i)=>{
  const n=String(i+1).padStart(2,'0');
  return wrap({id:'astv-s01e'+n,title,series:'understanding',channel:'Autism Family Support',
   description:'Understanding Autism · Season 1 · Episode '+(i+1)+' · '+programs.times[i],
   mediaPath:base+'studio-editions/S01E'+n+'.mp4',captionPath:base+'studio-editions/S01E'+n+'.vtt',
   transcript:'/ASTV_S01E'+n+'_transcript.txt',captions:true,burned:i>0,episode:i+1,runtime:programs.times[i]});
 });
 return season.concat(programs.shorts.map(p=>wrap({id:p.id,title:p.title,description:p.description,
  channel:'Autism 360',series:p.channel==='entertainment'?'learning':section[p.channel],
  mediaPath:p.media_url.startsWith('/')||p.media_url.startsWith('https:')?p.media_url:base+p.media_url,
  captionPath:base+p.captions_url,captions:true,transcript:p.transcript_url,silent:!!p.silent})));
}
function edition(p){
 const m=/^mdn-ping-voice-(\d\d)$/.exec(p.id);
 if(!m)return;
 const pair=programs.editions[Number(m[1])-1];
 if(pair)return {url:pair[0],transcript:base+pair[1],episode:Number(m[1])};
}
function https(value){
 try{if(typeof value!=='string'||value.length>2000)return '';const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}
}
function published(feed){
 if(feed?.version!==1||!Array.isArray(feed.programs))throw Error('Invalid listing');
 const seen=new Set(),result=[];
 for(const p of feed.programs.slice(0,500)){
  if(!p||typeof p.id!=='string'||!/^controller-[a-zA-Z0-9_-]{1,128}$/.test(p.id)||seen.has(p.id)||
    !Object.hasOwn(section,p.channel)||typeof p.title!=='string'||!p.title.trim()||p.title.length>200||
    typeof p.description!=='string'||p.description.length>8000||!https(p.media_url))continue;
  seen.add(p.id);
  result.push(wrap({id:p.id,title:p.title,description:p.description,channel:'Autism 360',series:section[p.channel],
   mediaPath:https(p.media_url),poster:https(p.poster),captionPath:https(p.captions_url),captions:!!https(p.captions_url)}));
 }
 return result;
}
async function additions(){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
 try{
  const response=await fetch('https://medtells-api-preview8c73.scoryell.workers.dev/api/tv/programs',{credentials:'omit',cache:'no-store',signal:controller.signal});
  if(!response.ok)throw Error('Catalog unavailable');
  return published(await response.json());
 }finally{clearTimeout(timeout)}
}
function player(p){
 const v=document.createElement('video');
 v.controls=true;v.playsInline=true;v.preload='metadata';v.setAttribute('aria-label',p.title);
 if(p.id.startsWith('controller-')&&p.captionPath)v.crossOrigin='anonymous';
 v.src=p.mediaPath;
 if(p.captionPath){
  const t=document.createElement('track');t.kind='captions';t.src=p.captionPath;t.srclang='en';t.label='English';t.default=!p.burned;v.append(t);
 }
 return v;
}
function channelView({entries,card,artwork,node,offline}){
 const panel=document.getElementById('autism-channel');
 const path=location.hash.slice(1).split('/');
 const active=path[0]==='autism-channel';
 document.body.classList.toggle('view-autism',active);
 panel.hidden=!active;
 const nav=document.querySelector('.stream-autism-link');
 if(active)nav.setAttribute('aria-current','page');else nav.removeAttribute('aria-current');
 if(!active){panel.replaceChildren();document.title='MEDTells TV';return}
 const extra=entries.filter(e=>e.kind==='network'&&e.p.station==='autism');
 const all=entries.filter(e=>e.kind!=='network'&&group(e));
 const current=shows.find(s=>s[0]===path[1]);
 const link=(text,href,cls)=>{const a=node('a',text,cls);a.href=href;return a};
 const header=node('div',undefined,'ac-heading');
 const crumbs=node('nav',undefined,'ac-crumbs');crumbs.setAttribute('aria-label','Channel navigation');
 crumbs.append(link('← MEDTells TV','#home'));
 if(current)crumbs.append(link('All shows','#autism-channel'));
 const title=node('h1',current?current[1]:'Autism Channel');
 title.tabIndex=-1;title.id='ac-title';
 const blurb=node('p',current?current[2]:'Choose a show to see its episodes, films and resources.');
 header.append(crumbs,node('span',current?'AUTISM CHANNEL':'MEDTELLS TV','ac-label'),title,blurb);
 document.title=title.textContent+' · '+(current?'Autism Channel · ':'')+'MEDTells TV';
 const grid=node('div',undefined,current?'ac-grid ac-programs':'ac-grid ac-shows');
 panel.replaceChildren(header,grid);
 if(current){
  const picker=node('nav',undefined,'ac-picker');picker.setAttribute('aria-label','Other shows');
  for(const [id,name] of shows){
   if(!all.some(e=>group(e)===id))continue;
   const a=link(name,'#autism-channel/'+id);if(id===current[0])a.setAttribute('aria-current','page');picker.append(a);
  }
  header.append(picker);
  const items=all.filter(e=>group(e)===current[0]);
  for(const e of items){
   const tile=card(e),episode=e.p.episode||edition(e.p)?.episode;
   if(episode)tile.querySelector('.stream-tag').textContent='S1 · E'+String(episode).padStart(2,'0')+(e.p.runtime?'  /  '+e.p.runtime:'');
   const sub=tile.querySelector('small');
   if(e.kind!=='free')sub.textContent=e.p.description;
   grid.append(tile);
  }
  if(!items.length)grid.append(node('p','No programs available in this show right now.'));
 }else{
  for(const [id,name,desc,art] of shows){
   const items=all.filter(e=>group(e)===id);if(!items.length)continue;
   const a=link('','#autism-channel/'+id,'ac-show');
   const image=art.startsWith('/')?node('img'):artwork().image(art,'ac-cover');
   if(art.startsWith('/'))image.src=art;
   image.alt='';image.className='ac-cover';
   const frame=node('div',undefined,'ac-frame');frame.append(image);
   const count=items.length;
   frame.append(node('span',count+(count===1?' program':id==='understanding'||id==='originals'?' episodes':' programs'),'ac-count'));
   const body=node('div',undefined,'ac-copy');
   body.append(node('h2',name),node('p',desc),node('span',count===1?'View program →':'Browse shows & episodes →','ac-more'));
   a.append(frame,body);grid.append(a);
  }
 }
 if(!current&&extra.length){
  for(const name of new Set(extra.map(e=>e.p.showName))){
   panel.append(node('h2',name));const row=node('div',undefined,'ac-grid ac-programs');
   for(const e of extra.filter(e=>e.p.showName===name).sort((a,b)=>a.p.season-b.p.season||a.p.episode-b.p.episode)){
    const tile=card(e);tile.querySelector('.stream-tag').textContent=e.p.live?'LIVE':'S'+e.p.season+' · E'+e.p.episode;row.append(tile);
   }
   panel.append(row);
  }
 }
 if(offline)panel.append(node('p','Some listings could not load. Reload to try again.','stream-muted'));
}
const api={shows,group,builtins,edition,published,additions,player,channelView};
if(typeof module!=='undefined')module.exports=api;else root.AutismChannel=api;
})(globalThis);
