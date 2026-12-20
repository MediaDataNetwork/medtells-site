export const origin='https://medtells-marketing-protected.scoryell.workers.dev';
export const channels=[
 ['autism','Autism Channel','Autism 360','Stories, resources and family support'],
 ['health','Healthcare','Healthcare','Care, nutrition and wellness'],
 ['senior','GIGANZO Senior','Senior 360','Active living and everyday connection'],
 ['kids',"Children’s Channel",'Children','Youth programs and family tools'],
 ['business','Business','Commercials','Companies, services and entrepreneurship'],
 ['tech','Technology','Science and Discovery','AI, science and immersive technology'],
 ['news','News','Autism Family Support','Dated reports and news archives'],
 ['entertainment','Entertainment','Travel and Nature','Films, culture and the natural world'],
 ['podcasts','Podcasts','Podcasts','Interviews and original conversations'],
 ['training','Training','Product Training','Step-by-step product guides'],
 ['wireless','Wireless','Senior Fitness and Wellness','GreenBridge Mobile and connectivity'],
 ['history','History','American History','Archives, documentaries and American life']
].map(([id,name,art,summary])=>({id,name,art,summary}));
export function mapEntry(e){
 const {channel:c,p,kind}=e;
 if(kind==='network')return p.station;
 if(kind==='original')return p.id==='ai'?'tech':'business';
 if(p.id==='marketing-phoenix')return 'tech';
 if(p.id.startsWith('agn-')||p.series==='news')return 'news';
 if(p.series==='voices')return 'podcasts';
 if(c.startsWith('Autism'))return 'autism';
 if(c.includes('Senior'))return 'senior';
 if(['Healthcare','Healthy Eating and Nutrition'].includes(c))return 'health';
 if(c==='Product Training')return 'training';
 if(c==='Commercials')return 'business';
 if(c==='Children')return 'kids';
 if(c==='Science and Discovery')return 'tech';
 if(c==='Historic Newsreels')return 'news';
 if(/History|Historical|Life in America/.test(c)&&!c.startsWith('Classic'))return 'history';
 return 'entertainment';
}
export const empty=()=>({channels:[],shows:[],episodes:[]});
export function youtube(url){
 try{let u=new URL(url);if(!['www.youtube.com','youtube.com','youtu.be','m.youtube.com'].includes(u.hostname))return '';
 let id=u.hostname==='youtu.be'?u.pathname.slice(1):u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:live|embed|shorts)\/([^/]+)/)?.[1];
 return /^[\w-]{11}$/.test(id||'')?id:''}catch{return ''}
}
export function clean(data){
 const err=m=>{throw Error(m)};
 const str=(x,len=100,optional=false)=>typeof x==='string'&&x.length<=len&&(optional||x.trim())?x.trim():err('Check the text fields and their lengths.');
 const id=x=>/^[a-z0-9-]{1,64}$/.test(str(x))?x:err('Invalid identifier');
 const url=(v,ext)=>{if(!v)return '';const u=new URL(str(v,1000));if(u.protocol!=='https:'||u.username||u.password||u.search&&ext||ext&&(!ext.test(u.pathname)||!['medtells.com','www.medtells.com','mediadatanetwork.com',new URL(origin).hostname].includes(u.hostname)))err('Use public HTTPS media on MEDTells or Media Data Network, or a YouTube video.');return u.href};
 const check=(a,n)=>Array.isArray(a)&&a.length<=n?a:err('Invalid catalog size.');
 const ids=new Set(channels.map(x=>x.id)),shows=new Set(),eps=new Set(),slots=new Set();
 const add=(set,x)=>{if(set.has(x))err('Duplicate ID or episode number.');set.add(x);return x};
 const result=empty();
 for(const c of check(data.channels,250))result.channels.push({id:add(ids,id(c.id)),name:str(c.name,60),summary:str(c.summary,170),art:'Product Training'});
 for(const s of check(data.shows,1500)){
  if(!ids.has(s.station))err('Select a valid channel.');
  result.shows.push({id:add(shows,id(s.id)),station:s.station,name:str(s.name,100)});
 }
 for(const p of check(data.episodes,3000)){
  if(!shows.has(p.show)||![p.season,p.episode].every(n=>Number.isInteger(n)&&n>0&&n<=9999))err('Select a show, season and episode number.');
  add(slots,[p.show,p.season,p.episode].join('/'));
  const yt=youtube(p.url);
  const source=yt?'https://www.youtube.com/watch?v='+yt:url(p.url,/\.mp4$/i);
  if(!source||p.live&&(!yt||!p.start||!p.end))err('A live broadcast needs a YouTube event and start and end times.');
  for(const d of [p.start,p.end])if(d&&(!Number.isFinite(Date.parse(d))||new Date(d).toISOString()!==d))err('Invalid schedule.');
  if(p.end&&p.start&&p.end<=p.start)err('The end must follow the start.');
  if(p.approved!==true)err('Confirm editorial review and media rights.');
  result.episodes.push({id:add(eps,id(p.id)),show:p.show,title:str(p.title,150),description:str(p.description,1600),url:source,season:p.season,episode:p.episode,start:p.start||'',end:p.end||'',live:!!p.live,sponsor:str(p.sponsor||'',90,true),spot:url(p.spot,/\.mp4$/i),poster:url(p.poster,/\.(webp|jpg|jpeg|png)$/i),vtt:url(p.vtt,/\.vtt$/i),approved:true});
 }
 return result;
}
export function available(data,now=Date.now()){
 const episodes=data.episodes.filter(p=>(!p.start||Date.parse(p.start)<=now)&&(!p.end||Date.parse(p.end)>now));
 const upcoming=data.episodes.filter(p=>Date.parse(p.start)>now).map(({id,show,title,start,live})=>({id,show,title,start,live})).sort((a,b)=>a.start.localeCompare(b.start));
 return {channels:data.channels,shows:data.shows,episodes,upcoming};
}
