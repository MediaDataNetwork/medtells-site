'use strict';
(function(root){
const LEGACY='https://mediadatanetwork.com/wp-content/plugins/mdn-autism-television/network/podcasts.mp4';
const safeLocal=(s,pattern)=>typeof s==='string'&&pattern.test(s);
function validate(c){
 if(!c||c.version!==1||c.publication!=='approved-public-episodes-only'||!Array.isArray(c.series)||!Array.isArray(c.episodes))throw Error('Invalid catalog');
 const ids=new Set(),episodeIds=new Set();for(const s of c.series){if(!/^[a-z0-9-]{1,40}$/.test(s.id)||ids.has(s.id)||!s.name||!s.theme||!s.description||typeof s.senior!=='boolean')throw Error('Invalid series');ids.add(s.id);}
 for(const e of c.episodes){if(!/^[a-z0-9-]{1,80}$/.test(e.id)||episodeIds.has(e.id)||!ids.has(e.series)||e.publication!=='approved'||!e.title||!e.description||!e.host||!e.transcript||!e.rights||!['human','synthetic','ai-assisted'].includes(e.narration)||!Number.isFinite(e.durationSeconds)||e.durationSeconds<1)throw Error('Invalid episode');episodeIds.add(e.id);
 const old=e.id==='autism-voices-welcome'&&e.review==='existing-public-editorial'&&e.mediaUrl===LEGACY&&e.format==='video'&&e.source==='/autism-tv/channel-3/#autism-shelf-podcasts';
 if(!old){if(e.review!=='human-reviewed')throw Error('Review required');if(e.format==='youtube'){if(!/^[A-Za-z0-9_-]{11}$/.test(e.youtubeId)||e.source!=='https://www.youtube.com/watch?v='+e.youtubeId)throw Error('Invalid YouTube source');}else if(!['audio','video'].includes(e.format)||!safeLocal(e.mediaUrl,/^\/tv\/podcasts\/media\/[a-z0-9][a-z0-9-]{0,90}\.(mp3|m4a|ogg|wav|mp4|webm)$/)||e.source!==e.mediaUrl)throw Error('Invalid media source');}
 if(e.captionUrl&&e.captionUrl!=='/autism-tv/channel-3/podcasts.vtt'&&!safeLocal(e.captionUrl,/^\/tv\/podcasts\/media\/[a-z0-9-]+\.vtt$/))throw Error('Invalid captions');
 }
 return c;
}
if(typeof module!=='undefined'&&module.exports){module.exports={validate};return;}
const $=id=>document.getElementById(id),make=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
let current=null;
function stop(){if(current&&['AUDIO','VIDEO'].includes(current.tagName))current.pause();$('player').replaceChildren();current=null;$('player-section').hidden=true;}
function duration(n){return n<60?n+' sec':Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
const toggle=$('interview-toggle'),screenBox=$('interview-screen');
function showInterview(open){
 screenBox.replaceChildren();
 screenBox.hidden=!open;
 toggle.setAttribute('aria-expanded',String(open));
 toggle.textContent=open?'Close interview':'▶ Watch full interview';
 if(!open)return;
 stop();
 const frame=make('iframe');
 frame.title='Full interview with MEDTells CEO Roxana Valeton';
 frame.src='https://www.youtube-nocookie.com/embed/5zC1I96CdOo?start=0';
 frame.allow='encrypted-media; picture-in-picture; fullscreen';
 frame.allowFullscreen=true;
 frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.style.cssText='display:block;width:100%;max-width:960px;aspect-ratio:16/9;height:auto;border:0;margin:20px auto 0';
 screenBox.append(frame);
 frame.scrollIntoView({block:'nearest'});
}
if(toggle){toggle.hidden=false;toggle.onclick=()=>showInterview(screenBox.hidden);}
function play(e){
 if(toggle)showInterview(false);
 stop();$('player-title').textContent=e.title;$('player-info').textContent=e.host+' · '+duration(e.durationSeconds)+' · '+(e.narration==='human'?'Human narration':e.narration==='synthetic'?'Synthetic narration':'AI-assisted narration');$('transcript').textContent=e.transcript;$('original-link').href=e.source;$('player-status').textContent='Press Play to begin. You control sound and playback.';$('player-section').hidden=false;
 if(e.format==='youtube'){const iframe=make('iframe');iframe.src='https://www.youtube-nocookie.com/embed/'+e.youtubeId;iframe.title=e.title;iframe.allow='encrypted-media; picture-in-picture; fullscreen';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';$('player').append(iframe);current=iframe;$('native-controls').hidden=true;}
 else {const media=make(e.format==='audio'?'audio':'video');media.controls=true;media.preload='metadata';media.playsInline=true;media.src=e.mediaUrl;if(e.captionUrl&&e.format==='video'){const track=make('track');track.kind='captions';track.label='English';track.srclang='en';track.src=e.captionUrl;media.append(track);}media.addEventListener('error',()=>{$('player-status').textContent='Media could not load. Open the original program or read its transcript.';});$('player').append(media);current=media;$('native-controls').hidden=false;$('speed').value='1';}
 $('player-section').scrollIntoView({block:'start'});$('player-title').setAttribute('tabindex','-1');$('player-title').focus({preventScroll:true});
}
$('close-player').onclick=stop;$('back').onclick=()=>{if(current&&Number.isFinite(current.duration))current.currentTime=Math.max(0,current.currentTime-15)};$('forward').onclick=()=>{if(current&&Number.isFinite(current.duration))current.currentTime=Math.min(current.duration,current.currentTime+15)};$('speed').onchange=()=>{if(current&&['VIDEO','AUDIO'].includes(current.tagName))current.playbackRate=Number($('speed').value)};
async function load(){
 try{const res=await fetch('/tv/podcasts/catalog.json',{cache:'no-store'});if(!res.ok)throw Error('Unavailable');const c=validate(await res.json()),senior=new URLSearchParams(location.search).get('network')==='senior';const series=c.series.filter(s=>!senior||s.senior),allowed=new Set(series.map(s=>s.id)),eps=c.episodes.filter(e=>allowed.has(e.series));if(senior)$('page-title').textContent='GIGANZO Senior 360 Podcasts';$('series-status').textContent=series.length+' channels';const cards=$('series-grid'),filter=$('series');for(const s of series){const opt=make('option',s.name);opt.value=s.id;filter.append(opt);const b=make('button',undefined,'series-card');b.type='button';b.dataset.series=s.id;b.setAttribute('aria-pressed','false');const art=make('div',undefined,'series-art');if(root.TVChannelArt)art.append(root.TVChannelArt.image(s.theme,'podcast-cover'));const mic=make('span','🎙','mic-mark');mic.setAttribute('aria-hidden','true');art.append(mic);const copy=make('span',undefined,'series-copy');const n=eps.filter(e=>e.series===s.id).length;copy.append(make('strong',s.name),make('small',s.description),make('span',n+(s.id==='business'?1:0)>0?(n+(s.id==='business'?1:0))+' published '+(n+(s.id==='business'?1:0)===1?'episode':'episodes'):'No published episodes yet','series-count'));b.append(art,copy);b.onclick=()=>{filter.value=filter.value===s.id?'':s.id;render();$('episodes').scrollIntoView({block:'start'});};cards.append(b);}
 function render(){const q=$('search').value.toLowerCase().trim(),s=filter.value;for(const b of cards.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.series===s));const entries=eps.filter(e=>(!s||e.series===s)&&[e.title,e.description,e.host,e.transcript].join(' ').toLowerCase().includes(q));if(!senior&&toggle&&(!s||s==='business')&&($('feature-title').textContent+' MEDTells Business Network Episode 01 interview').toLowerCase().includes(q))entries.unshift({id:'roxana-valeton',series:'business',title:$('feature-title').textContent,description:'Roxana Valeton explains how patient communication, chart access and care coordination fit together. · 12 min 12 sec'});$('status').textContent=entries.length+' published '+(entries.length===1?'episode':'episodes');const out=$('episode-grid');out.replaceChildren();if(!entries.length){const msg=make('div',undefined,'empty');msg.append(make('p',q?'No matching published episodes. Try another search.':'No published episodes in this selection yet. Only approved recordings appear here.'));if(senior){const a=make('a','Browse all MEDTells podcasts');a.href='/tv/podcasts/';msg.append(a);}out.append(msg);return;}
 for(const e of entries){const a=make('article',undefined,'episode');a.dataset.episode=e.id;const art=make('img');art.alt='';art.loading='lazy';art.className='episode-cover';art.src=e.id==='roxana-valeton'?'/tv/podcasts/roxana.jpg':e.id==='autism-voices-welcome'?'/tv/podcasts/voices.webp':TVChannelArt.src(series.find(s=>s.id===e.series).theme);a.append(art);const b=make('button','▶ Listen / watch');b.type='button';if(e.id==='roxana-valeton'){b.textContent='▶ Watch full interview';b.onclick=()=>{showInterview(true);screenBox.scrollIntoView({block:'center'});};a.append(make('small','MEDTells Business Network · Episode 01','meta'),make('h3',e.title),make('p',e.description),b);out.append(a);continue;}b.onclick=()=>play(e);a.append(make('small',series.find(s=>s.id===e.series).name,'meta'),make('h3',e.title),make('p',e.description),make('p',duration(e.durationSeconds)+' · '+(e.narration==='human'?'Human narration':'AI / synthetic narration')+' · Transcript available','meta'),b);out.append(a);}}
 filter.onchange=render;$('search').oninput=render;render();
 }catch(e){$('status').textContent='Podcast catalog unavailable. Existing television remains available.';}
}
load();
})(typeof window!=='undefined'?window:globalThis);
