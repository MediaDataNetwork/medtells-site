/* Shared validation for public approved programming and editor. */
(function(root){
const channels=['Autism 360','Autism Family Support','Senior 360','Healthcare','Children','Product Training','Vendor Training','Medical Education','Spanish','Commercials'];
function validate(p){
 if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Invalid program');
 const keys=['id','title','description','channel','language','youtubeId','captions','publishAt','approved'];
 if(Object.keys(p).some(k=>!keys.includes(k)))throw Error('Unexpected field');
 if(typeof p.id!=='string'||!/^[a-z0-9-]{1,80}$/.test(p.id)||typeof p.title!=='string'||!p.title.trim()||p.title.length>120||typeof p.description!=='string'||p.description.length>1000||!channels.includes(p.channel)||!['en','es'].includes(p.language)||typeof p.youtubeId!=='string'||!/^[A-Za-z0-9_-]{11}$/.test(p.youtubeId)||typeof p.captions!=='boolean'||p.approved!==true)throw Error('Invalid or unapproved program');
 if(p.publishAt!==''&&(typeof p.publishAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(p.publishAt)||!Number.isFinite(Date.parse(p.publishAt))))throw Error('Invalid release time');
 return p;
}
function catalog(c){if(!c||c.version!==1||!Array.isArray(c.programs)||c.programs.length>1000||Object.keys(c).some(k=>!['version','programs'].includes(k)))throw Error('Invalid catalog');const seen=new Set();c.programs.forEach(p=>{validate(p);if(seen.has(p.id))throw Error('Duplicate program ID');seen.add(p.id)});return c;}
function embed(id){if(!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Invalid video ID');return 'https://www.youtube-nocookie.com/embed/'+id;}
function available(c,now=Date.now()){return catalog(c).programs.filter(p=>!p.publishAt||Date.parse(p.publishAt)<=now);}
function networkChannels(network){if(network==='autism')return ['Autism 360','Autism Family Support','Children'];if(network==='senior')return ['Senior 360'];return channels.slice();}
const api={channels,validate,catalog,embed,available,networkChannels};if(typeof module!=='undefined')module.exports=api;else root.TVCloud=api;
})(typeof window!=='undefined'?window:globalThis);
