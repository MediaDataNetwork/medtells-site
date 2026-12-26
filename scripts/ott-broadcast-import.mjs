import {createHash} from 'node:crypto';
import {createWriteStream} from 'node:fs';
import {readFile,writeFile,mkdir,stat,copyFile,readdir,rm} from 'node:fs/promises';
import {join,resolve,basename} from 'node:path';
import {spawnSync} from 'node:child_process';
import {once} from 'node:events';
import TVCloud from '../tv/cloud-media/catalog.js';
import {fingerprint,reconcile} from './ott-approved-playout.mjs';
import {eligiblePrograms} from '../tv/playout/approved-manifest.mjs';

export const LIMIT=80*1024*1024, BUDGET=200*1024*1024;
const ownPath=/^\/tv\/playout\/media\/broadcast-[a-f0-9]{32}\.mp4$/;
const ownId=/^broadcast-[a-f0-9]{32}$/;
const owned=p=>ownId.test(p.id)&&p.mediaPath==='/tv/playout/media/'+p.id+'.mp4';
const folderMime='application/vnd.google-apps.folder';
const officialChannels=new Set(TVCloud.channels);
const mapping={'autism-360':'Autism 360','autism-pwa':'Autism 360','phoenix':'Autism 360','clinic':'Healthcare','family-support':'Autism Family Support','senior-pwa':'Senior 360','youth-pwa':'Children','corporate':'Commercials','overview':'Commercials','investor':'Commercials'};
const auth=token=>({Authorization:'Bearer '+token});
export async function children(folderId,token,request=fetch){
 if(!/^[\w-]+$/.test(folderId)||!token)throw Error('Invalid approval folder authorization');
 const items=[];let pageToken;
 do{
  const p=new URLSearchParams({q:"'"+folderId+"' in parents and trashed = false",fields:'nextPageToken,files(id,name,mimeType,md5Checksum,size)',pageSize:'100'});
  if(pageToken)p.set('pageToken',pageToken);
  const r=await request('https://www.googleapis.com/drive/v3/files?'+p,{headers:auth(token),redirect:'error'});
  if(!r.ok)throw Error('Approval folder listing failed');const d=await r.json();
  if(!Array.isArray(d.files))throw Error('Incomplete approval listing');items.push(...d.files);pageToken=d.nextPageToken;
 }while(pageToken);
 return items;
}
export function keyFor(file){
 if(!/^[a-f0-9]{32}$/i.test(file.md5Checksum||'')||!/^\d+$/.test(String(file.size||'')))return null;
 const size=Number(file.size);if(!Number.isSafeInteger(size)||size<=0||size>LIMIT)return null;
 return 'broadcast-'+createHash('sha256').update(file.md5Checksum.toLowerCase()+':'+size).digest('hex').slice(0,32);
}
export async function listApproved(rootId,token,request=fetch){
 const top=await children(rootId,token,request);
 const folders=top.filter(x=>x.mimeType===folderMime&&x.name==='Approved for Broadcast');
 if(folders.length!==1)throw Error('Exactly one approval folder is required');
 const queue=[{id:folders[0].id,channel:null}],seen=new Set(),videos=new Map();let skipped=0;
 while(queue.length){
  const current=queue.shift();if(seen.has(current.id))continue;seen.add(current.id);
  for(const item of await children(current.id,token,request)){
   if(item.mimeType===folderMime){queue.push({id:item.id,channel:officialChannels.has(item.name)?item.name:current.channel});continue;}
   if(!item.mimeType?.startsWith('video/'))continue;
   if(item.mimeType!=='video/mp4'||!keyFor(item)||!(/^[\w-]+$/.test(item.id))){skipped++;continue;}
   const stem=String(item.name||'').replace(/\.mp4$/i,'').toLowerCase();
   const id=keyFor(item);
   if(!videos.has(id))videos.set(id,{...item,publicId:id,channel:current.channel||mapping[stem]||'MEDTells Originals'});
  }
 }
 return {videos:[...videos.values()].sort((a,b)=>a.publicId.localeCompare(b.publicId)),skipped};
}
function titleFor(file){
 const clean=String(file.name||'').replace(/\.mp4$/i,'').replace(/[_-]+/g,' ').replace(/[\x00-\x1f]/g,' ').replace(/\s+/g,' ').trim().slice(0,120);
 return !clean||/drive\.google\.com|docs\.google\.com|PRIVATE KEY|Bearer\s|https?:\/\//i.test(clean)?'MEDTells original program':clean;
}
export function publicProgram(file,now=Date.now()){
 const id=file.publicId,mediaPath='/tv/playout/media/'+id+'.mp4';
 if(!ownId.test(id)||!officialChannels.has(file.channel))throw Error('Invalid approved program');
 const p={id,title:titleFor(file),description:'Owner-authorized MEDTells programming.',channel:file.channel,language:'en',mediaPath,captions:false,publishAt:'',approved:true,rights:{creator:'MEDTells (owner-declared)',source:'https://medtells.com'+mediaPath,license:'owned',evidenceRef:'RIGHTS-BROADCAST-'+id.slice(10).toUpperCase(),credit:'MEDTells owner-authorized content',modified:true,changes:'Public playback copy stripped of container metadata; audio and video streams preserved.',commercial:true,thirdParty:true,termsReviewed:true,shareAlike:false,reviewedOn:new Date(now).toISOString().slice(0,10),scope:'Owner approval of current videos and future items explicitly placed in Approved for Broadcast for public MEDTells television.'}};
 TVCloud.validate(p);return p;
}
async function download(file,token,dest,request=fetch){
 const r=await request('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(file.id)+'?alt=media',{headers:auth(token),redirect:'error'});
 if(!r.ok||!r.body)throw Error('Approved MP4 download failed');
 const out=createWriteStream(dest,{flags:'wx',mode:0o600}),md5=createHash('md5');let count=0;
 try{
  for await(const chunk of r.body){count+=chunk.length;if(count>Number(file.size)||count>LIMIT)throw Error('Approved MP4 size changed');md5.update(chunk);if(!out.write(chunk))await once(out,'drain');}
  out.end();await once(out,'finish');
  if(count!==Number(file.size)||md5.digest('hex')!==file.md5Checksum.toLowerCase())throw Error('Approved MP4 content changed');
 }finally{out.destroy();}
}
function probe(path){
 const r=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_type,codec_name:format=duration','-of','json',path],{encoding:'utf8',timeout:30000,maxBuffer:1000000});
 if(r.status!==0)throw Error('MP4 inspection failed');
 const data=JSON.parse(r.stdout),streams=data.streams||[];
 if(!streams.some(s=>s.codec_type==='video'&&s.codec_name==='h264')||streams.some(s=>s.codec_type==='audio'&&s.codec_name!=='aac'))throw Error('H.264/AAC MP4 required');
 const secs=Math.ceil(Number(data.format?.duration));if(!Number.isSafeInteger(secs)||secs<=0||secs>86400)throw Error('Invalid MP4 duration');
 return secs;
}
function remux(src,dest){
 probe(src);const r=spawnSync('ffmpeg',['-v','error','-nostdin','-i',src,'-map','0:v:0','-map','0:a:0?','-c','copy','-map_metadata','-1','-map_chapters','-1','-movflags','+faststart',dest],{encoding:'utf8',timeout:120000,maxBuffer:1000000});
 if(r.status!==0)throw Error('Public MP4 preparation failed');return probe(dest);
}
const snapshot=s=>JSON.stringify(s.videos.map(v=>[v.id,v.md5Checksum,v.size,v.channel,v.name]));
export async function buildPublication({rootId,token,inventory,root=process.cwd(),temp=process.env.RUNNER_TEMP,now=Date.now(),request=fetch}){
 if(!temp)throw Error('Temporary directory required');
 const bundle=join(temp,'ott-public-broadcast'),media=join(bundle,'media');await mkdir(media,{recursive:true});
 const old=JSON.parse(await readFile(join(root,'tv/cloud-media/catalog.json'),'utf8'));
 const baseline=JSON.parse(await readFile(join(root,'scripts/tv-legacy-rights-baseline.json'),'utf8'));
 const previous=JSON.parse(await readFile(join(root,'tv/playout/manifest.json'),'utf8'));
 TVCloud.enforceRights(old,baseline);
 const oldById=new Map(old.programs.filter(owned).map(p=>[p.id,p]));
 const programs=old.programs.filter(p=>!owned(p)),approved=await listApproved(rootId,token,request);
 const timings=[];let total=0,skipped=approved.skipped;
 // Reuse only prior public assets whose content-derived approval is still present.
 for(const file of approved.videos){
  if(programs.length>=1000||total+Number(file.size)>BUDGET){skipped++;continue;}
  const p=oldById.get(file.publicId)||publicProgram(file,now);
  const existing=join(root,p.mediaPath.slice(1)),dest=join(media,basename(p.mediaPath));
  const src=join(temp,file.publicId+'.source.mp4');let duration,size,created=false;
  try{
   const info=await stat(existing).catch(e=>{if(e.code==='ENOENT')return null;throw e});
   if(info){if(!info.isFile()||info.size>LIMIT)throw Error('Existing asset invalid');duration=probe(existing);size=info.size;}
   else{await download(file,token,src,request);created=true;duration=remux(src,dest);size=(await stat(dest)).size;}
   if(size<=0||size>LIMIT||total+size>BUDGET)throw Error('Public size budget exceeded');
   total+=size;programs.push(p);timings.push({id:p.id,mediaPath:p.mediaPath,durationSeconds:duration});
  }catch(e){if(created)await rm(dest,{force:true});if(String(e.message).includes('download failed')||String(e.message).includes('content changed')||String(e.message).includes('size changed'))throw e;skipped++;}
  finally{await rm(src,{force:true});}
 }
 // Fail closed if an approval moved or changed while a copy was being prepared.
 if(snapshot(await listApproved(rootId,token,request))!==snapshot(approved))throw Error('Approval folder changed during scan; retry next run');
 const catalog={version:1,programs};TVCloud.enforceRights(catalog,baseline);TVCloud.enforceRights(catalog,old);
 const manifest=await reconcile({catalog,inventory,previous,now,identify:p=>fingerprint(root,p),importedTimings:timings});
 await writeFile(join(bundle,'catalog.json'),JSON.stringify(catalog,null,2)+'\n');
 await writeFile(join(bundle,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 console.log('Approved broadcast copies: '+timings.length+'; skipped size/format/inspection: '+skipped+'; scheduled: '+manifest.programs.length);
}
export async function applyPublication({bundle,root=process.cwd()}){
 const old=JSON.parse(await readFile(join(root,'tv/cloud-media/catalog.json'),'utf8'));
 const catalog=JSON.parse(await readFile(join(bundle,'catalog.json'),'utf8'));
 const baseline=JSON.parse(await readFile(join(root,'scripts/tv-legacy-rights-baseline.json'),'utf8'));
 TVCloud.enforceRights(catalog,baseline);TVCloud.enforceRights(catalog,old);
 if(JSON.stringify(old.programs.filter(p=>!owned(p)))!==JSON.stringify(catalog.programs.filter(p=>!owned(p))))throw Error('Unrelated catalog change rejected');
 const manifest=JSON.parse(await readFile(join(bundle,'manifest.json'),'utf8'));
 const eligible=eligiblePrograms(manifest,catalog);if(eligible.length!==manifest.programs.length)throw Error('Invalid public schedule');
 const active=new Map(catalog.programs.filter(owned).map(p=>[basename(p.mediaPath),p]));
 const mediaDir=join(root,'tv/playout/media'),input=join(bundle,'media');await mkdir(mediaDir,{recursive:true});
 let total=0;const names=await readdir(input).catch(e=>{if(e.code==='ENOENT')return [];throw e});
 for(const name of names){if(!active.has(name)||!ownPath.test('/tv/playout/media/'+name))throw Error('Unexpected public media artifact');}
 for(const [name,p] of active){
  const incoming=join(input,name),target=join(mediaDir,name),has=names.includes(name);
  const source=has?incoming:target,s=await stat(source);
  if(!s.isFile()||s.size<=0||s.size>LIMIT)throw Error('Invalid public copy');
  total+=s.size;if(total>BUDGET)throw Error('Public media budget exceeded');
  if(has)await copyFile(source,target);
 }
 for(const p of old.programs.filter(owned)){const name=basename(p.mediaPath);if(!active.has(name))await rm(join(mediaDir,name),{force:true});}
 await copyFile(join(bundle,'catalog.json'),join(root,'tv/cloud-media/catalog.json'));
 await copyFile(join(bundle,'manifest.json'),join(root,'tv/playout/manifest.json'));
}
