/* Shared validation for public approved programming and editor. */
(function(root){
const publicMedia=/^(?:\/autism-tv\/channel-3\/(?:media\/Ping_Voice_\d{2}_[a-z0-9_]+|studio-editions\/special_no_intro)\.mp4|\/autism-tv\/(?:news\/briefing-voice|coming-soon\/coming-soon)\.mp4|\/marketing\/media\/(?:overview|corporate|clinic|autism-360|senior-pwa|youth-pwa|autism-pwa|phoenix|family-support|investor)\.mp4|\/training\/(?:medtells-support-0[12]|medtells-training|financial\/financial-solutions-training)\.mp4|\/tv\/playout\/media\/broadcast-[a-f0-9]{32}\.mp4)$/;
const publicCaptions=new Set(['/autism-tv/channel-3/studio-editions/special_no_intro.vtt','/autism-tv/news/briefing-voice.vtt','/autism-tv/coming-soon/coming-soon.vtt','/training/training.vtt']);
const channels=['MEDTells Originals','Autism 360','Autism Family Support','Senior 360','Healthcare','Children','Product Training','Vendor Training','Medical Education','Spanish','Commercials'];
const licenses=Object.freeze({owned:'MEDTells original',embed:'Authorized YouTube embed only',written:'Separate written commercial permission',publicDomain:'Verified public domain',cc0:'CC0 1.0',ccBy:'CC BY 4.0',ccBySa:'CC BY-SA 4.0',ccByNd:'CC BY-ND 4.0'});
const licenseUrls=Object.freeze({cc0:'https://creativecommons.org/publicdomain/zero/1.0/',ccBy:'https://creativecommons.org/licenses/by/4.0/',ccBySa:'https://creativecommons.org/licenses/by-sa/4.0/',ccByNd:'https://creativecommons.org/licenses/by-nd/4.0/'});
const safeText=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max&&!/[\u0000-\u001f]/.test(s)&&!/drive\.google\.com|docs\.google\.com|Bearer\s+[A-Za-z0-9._-]+|PRIVATE KEY/i.test(s);
function publicUrl(s){if(!safeText(s,500))throw Error('Public source URL required');let u;try{u=new URL(s)}catch{throw Error('Invalid public source URL')}if(u.protocol!=='https:'||u.username||u.password||u.hash||/(^|\.)(localhost|local|internal)$/.test(u.hostname)||!u.hostname.includes('.')||/^(?:\d+\.|\[)/.test(u.hostname)||[...u.searchParams.keys()].some(k=>/token|secret|password|signature|credential|api.?key|auth|access.?key/i.test(k)))throw Error('Use a public HTTPS URL without credentials or private links');return u;}
function verifyRights(p){
 const r=p.rights;if(!r||typeof r!=='object'||Array.isArray(r))throw Error('Copyright review is mandatory');
 const keys=['creator','source','license','evidenceRef','credit','modified','changes','commercial','thirdParty','termsReviewed','shareAlike','reviewedOn','scope'];
 if(Object.keys(r).length!==keys.length||Object.keys(r).some(k=>!keys.includes(k)))throw Error('Complete rights registration');
 if(!Object.prototype.hasOwnProperty.call(licenses,r.license))throw Error('Unknown or noncommercial license: separate written commercial permission is required');
 if(!safeText(r.creator,160)||!safeText(r.credit,400)||!safeText(r.scope,500)||typeof r.evidenceRef!=='string'||!/^RIGHTS-[A-Z0-9-]{4,64}$/.test(r.evidenceRef))throw Error('Creator, credit, permitted scope and private rights record reference are required');
 const source=publicUrl(r.source);
 if(r.commercial!==true||r.thirdParty!==true||r.termsReviewed!==true)throw Error('Commercial use, third-party rights and platform terms must be reviewed');
 if(typeof r.modified!=='boolean'||typeof r.shareAlike!=='boolean'||typeof r.changes!=='string'||r.changes.length>400||r.modified&&!safeText(r.changes,400)||!r.modified&&r.changes!=='')throw Error('Declare modifications accurately');
 if(r.license==='ccByNd'&&r.modified)throw Error('NoDerivatives: adapted content cannot be distributed');
 if(r.license==='ccBySa'&&r.modified&&!r.shareAlike)throw Error('ShareAlike compliance required for adaptations');
 if(r.license==='embed'&&(!p.youtubeId||p.mediaPath||r.modified||source.hostname!=='www.youtube.com'||source.pathname!=='/watch'||source.searchParams.get('v')!==p.youtubeId))throw Error('Embed-only: use the original authorized YouTube player, without modification or rehosting');
 if(typeof r.reviewedOn!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.reviewedOn)||!Number.isFinite(Date.parse(r.reviewedOn))||new Date(r.reviewedOn).toISOString().slice(0,10)!==r.reviewedOn||r.reviewedOn>new Date().toISOString().slice(0,10))throw Error('Valid rights review date required');
 return r;
}
function canonical(p){return JSON.stringify(Object.keys(p).sort().map(k=>[k,p[k]]));}
function enforceRights(next,legacy){catalog(next);catalog(legacy);const old=new Map(legacy.programs.filter(p=>!p.rights).map(p=>[p.id,canonical(p)]));for(const p of next.programs){if(p.rights)verifyRights(p);else if(old.get(p.id)!==canonical(p))throw Error('Rights review required for new or changed program: '+p.id);}return next;}
function validate(p){
 if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Invalid program');
 const keys=['id','title','description','channel','language','youtubeId','mediaPath','captionPath','captions','publishAt','approved','rights'];
 if(Object.keys(p).some(k=>!keys.includes(k)))throw Error('Unexpected field');
 if(typeof p.id!=='string'||!/^[a-z0-9-]{1,80}$/.test(p.id)||typeof p.title!=='string'||!p.title.trim()||p.title.length>120||typeof p.description!=='string'||p.description.length>1000||!channels.includes(p.channel)||!['en','es'].includes(p.language)||typeof p.captions!=='boolean'||p.approved!==true)throw Error('Invalid or unapproved program');
 const yt=typeof p.youtubeId==='string'&&/^[A-Za-z0-9_-]{11}$/.test(p.youtubeId);const local=typeof p.mediaPath==='string'&&publicMedia.test(p.mediaPath);
 if(yt===local||(!yt&&p.youtubeId!==undefined&&p.youtubeId!=='')||(!local&&p.mediaPath!==undefined&&p.mediaPath!=='')||(p.captionPath!==undefined&&p.captionPath!==''&&(!local||!publicCaptions.has(p.captionPath))))throw Error('Choose one approved public source');
 if(p.publishAt!==''&&(typeof p.publishAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(p.publishAt)||!Number.isFinite(Date.parse(p.publishAt))))throw Error('Invalid release time');
 if(p.mediaPath?.startsWith('/tv/playout/media/')&&(!p.rights||p.id!==p.mediaPath.split('/').pop().replace('.mp4','')))throw Error('Broadcast copies require owner approval and bound program identifiers');
 if(p.rights!==undefined)verifyRights(p);
 return p;
}
function catalog(c){if(!c||c.version!==1||!Array.isArray(c.programs)||c.programs.length>1000||Object.keys(c).some(k=>!['version','programs'].includes(k)))throw Error('Invalid catalog');const seen=new Set();c.programs.forEach(p=>{validate(p);if(seen.has(p.id))throw Error('Duplicate program ID');seen.add(p.id)});return c;}
function embed(id){if(!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Invalid video ID');return 'https://www.youtube-nocookie.com/embed/'+id;}
function available(c,now=Date.now()){return catalog(c).programs.filter(p=>!p.publishAt||Date.parse(p.publishAt)<=now);}
function networkChannels(network){if(network==='autism')return ['Autism 360','Autism Family Support','Children'];if(network==='senior')return ['Senior 360'];return channels.slice();}
function player(p){validate(p);if(p.mediaPath){const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='none';v.style.width='100%';v.style.aspectRatio='16 / 9';v.src=p.mediaPath;v.setAttribute('aria-label',p.title);if(p.captionPath){const t=document.createElement('track');t.kind='captions';t.src=p.captionPath;t.srclang=p.language;t.label=p.language==='es'?'Spanish':'English';t.default=true;v.append(t);}return v;}const f=document.createElement('iframe');f.src=embed(p.youtubeId);f.title=p.title;f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.allow='encrypted-media; picture-in-picture';return f;}
const api={channels,validate,catalog,embed,available,networkChannels,player,licenses,licenseUrls,verifyRights,enforceRights};if(typeof module!=='undefined')module.exports=api;else root.TVCloud=api;
})(typeof window!=='undefined'?window:globalThis);
