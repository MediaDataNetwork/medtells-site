/* Shared validation for public approved programming and editor. */
(function(root){
const publicMedia=/^(?:\/autism-tv\/channel-3\/(?:media\/Ping_Voice_\d{2}_[a-z0-9_]+|studio-editions\/special_no_intro)\.mp4|\/autism-tv\/(?:news\/briefing-voice|coming-soon\/coming-soon)\.mp4|\/marketing\/media\/(?:overview|corporate|clinic|autism-360|senior-pwa|youth-pwa|autism-pwa|phoenix|family-support|investor)\.mp4|\/training\/(?:medtells-support-0[12]|medtells-training|financial\/financial-solutions-training)\.mp4)$/;
const publicCaptions=new Set(['/autism-tv/channel-3/studio-editions/special_no_intro.vtt','/autism-tv/news/briefing-voice.vtt','/autism-tv/coming-soon/coming-soon.vtt','/training/training.vtt']);
const channels=['Autism 360','Autism Family Support','Senior 360','Healthcare','Children','Product Training','Vendor Training','Medical Education','Spanish','Commercials'];
function validate(p){
 if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Invalid program');
 const keys=['id','title','description','channel','language','youtubeId','mediaPath','captionPath','captions','publishAt','approved'];
 if(Object.keys(p).some(k=>!keys.includes(k)))throw Error('Unexpected field');
 if(typeof p.id!=='string'||!/^[a-z0-9-]{1,80}$/.test(p.id)||typeof p.title!=='string'||!p.title.trim()||p.title.length>120||typeof p.description!=='string'||p.description.length>1000||!channels.includes(p.channel)||!['en','es'].includes(p.language)||typeof p.captions!=='boolean'||p.approved!==true)throw Error('Invalid or unapproved program');
 const yt=typeof p.youtubeId==='string'&&/^[A-Za-z0-9_-]{11}$/.test(p.youtubeId);const local=typeof p.mediaPath==='string'&&publicMedia.test(p.mediaPath);
 if(yt===local||(!yt&&p.youtubeId!==undefined&&p.youtubeId!=='')||(!local&&p.mediaPath!==undefined&&p.mediaPath!=='')||(p.captionPath!==undefined&&p.captionPath!==''&&(!local||!publicCaptions.has(p.captionPath))))throw Error('Choose one approved public source');
 if(p.publishAt!==''&&(typeof p.publishAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(p.publishAt)||!Number.isFinite(Date.parse(p.publishAt))))throw Error('Invalid release time');
 return p;
}
function catalog(c){if(!c||c.version!==1||!Array.isArray(c.programs)||c.programs.length>1000||Object.keys(c).some(k=>!['version','programs'].includes(k)))throw Error('Invalid catalog');const seen=new Set();c.programs.forEach(p=>{validate(p);if(seen.has(p.id))throw Error('Duplicate program ID');seen.add(p.id)});return c;}
function embed(id){if(!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Invalid video ID');return 'https://www.youtube-nocookie.com/embed/'+id;}
function available(c,now=Date.now()){return catalog(c).programs.filter(p=>!p.publishAt||Date.parse(p.publishAt)<=now);}
function networkChannels(network){if(network==='autism')return ['Autism 360','Autism Family Support','Children'];if(network==='senior')return ['Senior 360'];return channels.slice();}
function player(p){validate(p);if(p.mediaPath){const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='none';v.style.width='100%';v.style.aspectRatio='16 / 9';v.src=p.mediaPath;v.setAttribute('aria-label',p.title);if(p.captionPath){const t=document.createElement('track');t.kind='captions';t.src=p.captionPath;t.srclang=p.language;t.label=p.language==='es'?'Spanish':'English';t.default=true;v.append(t);}return v;}const f=document.createElement('iframe');f.src=embed(p.youtubeId);f.title=p.title;f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.allow='encrypted-media; picture-in-picture';return f;}
const api={channels,validate,catalog,embed,available,networkChannels,player};if(typeof module!=='undefined')module.exports=api;else root.TVCloud=api;
})(typeof window!=='undefined'?window:globalThis);
