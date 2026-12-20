'use strict';
(function(root){
const groups=(items,kind,now=Date.now())=>{const map=new Map();for(const p of items){if(!p||typeof p.channel!=='string'||typeof p.title!=='string'||typeof p.id!=='string'||!p.id.match(/^[a-z0-9-]{1,80}$/))throw Error('Invalid listing');if(kind==='cloud'&&(p.approved!==true||p.publishAt&&Date.parse(p.publishAt)>now))continue;if(!map.has(p.channel))map.set(p.channel,[]);map.get(p.channel).push(p);}return [...map].map(([channel,programs])=>({channel,programs,kind}));};
const programUrl=(kind,p)=> (kind==='cloud'?'/tv/cloud-media/':'/tv/free-programs/')+'?program='+encodeURIComponent(p.id);
const channelUrl=(kind,ch)=> (kind==='cloud'?'/tv/cloud-media/':'/tv/free-programs/')+'?category='+encodeURIComponent(ch);
if(typeof module!=='undefined'){module.exports={groups,programUrl,channelUrl};return;}
async function load(){
const out=document.getElementById('expandedGuideRows'),status=document.getElementById('expandedGuideStatus');if(!out||!status)return;
const tag=(name,txt,cls)=>{const n=document.createElement(name);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
const art=(channel)=>{if(root.TVChannelArt)return root.TVChannelArt.image(channel);const img=tag('img',undefined,'channel-cover');img.src='/tv/studio-1-medtells.svg';img.alt='';img.loading='lazy';return img;};
const link=(label,url)=>{const a=tag('a',label);a.href=url;return a;};
const sources=[['cloud','/tv/cloud-media/catalog.json'],['free','/tv/free-programs/programs.json']];
const results=await Promise.allSettled(sources.map(async([kind,path])=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);let data;try{const res=await fetch(path,{cache:'no-store',signal:controller.signal});if(!res.ok)throw Error('Unavailable');data=await res.json();}finally{clearTimeout(timer);}if(kind==='cloud')root.TVCloud.catalog(data);else if(data.version!==1||data.delivery!=='external-links-only'||!Array.isArray(data.programs))throw Error('Invalid directory');return groups(data.programs,kind);}));
let number=5,total=0;out.replaceChildren();const legacyThemes=['Original network','AI Platforms','Business Services','Commercials'];document.querySelectorAll('#guideRows .guideChannel').forEach((el,i)=>{if(!el.querySelector('.channel-cover'))el.prepend(art(legacyThemes[i]||'Original network'));});
for(const result of results){if(result.status!=='fulfilled')continue;for(const g of result.value){
const row=tag('div',undefined,'guideRow expandedGuideRow');const channel=tag('div',undefined,'guideChannel');channel.append(art(g.channel),tag('b','MEDTells '+String(number++).padStart(2,'0')),tag('strong',g.channel),tag('small',(g.kind==='free'?'Free external videos':'On-demand library')+' · '+g.programs.length+' programs'),(['Autism 360','Autism Family Support'].includes(g.channel)?link('Autism Channel →','#autism-channel'):link('Browse channel ↗',channelUrl(g.kind,g.channel))));
const first=tag('div',undefined,'guideShow');first.append(tag('b',g.programs[0].title),tag('p',g.programs[0].description||''),link(g.kind==='free'?'▶ View at original provider':'▶ Watch program',programUrl(g.kind,g.programs[0])));
const next=tag('div',undefined,'guideShow');if(g.programs.length>1)next.append(tag('b',g.programs[1].title),tag('p',g.programs[1].description||''),link('View next selection',programUrl(g.kind,g.programs[1])));else next.append(tag('small','More programs will appear here when added.'));
const details=tag('details',undefined,'guideAllPrograms');details.append(tag('summary','All '+g.programs.length+' programs'));const list=tag('ul');for(const p of g.programs){const li=tag('li');li.append(link(p.title,programUrl(g.kind,p)));list.append(li);}details.append(list);next.append(details);row.append(channel,first,next);out.append(row);total+=g.programs.length;}}
status.textContent=(number-5)+' additional channels · '+total+' viewing selections'+(results.some(x=>x.status==='rejected')?' · Some catalog sections are unavailable.':'');}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load);else load();
})(typeof window!=='undefined'?window:globalThis);
