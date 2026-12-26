import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {readFile,writeFile,stat,realpath} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import TVCloud from '../tv/cloud-media/catalog.js';

export async function fingerprint(root, mediaPath){
 const base=await realpath(root), file=await realpath(resolve(base,'.'+mediaPath));
 if(!file.startsWith(base+sep)) throw Error('Invalid media location');
 const s=await stat(file);if(!s.isFile())throw Error('Invalid media asset');
 const hash=createHash('md5');
 for await (const chunk of createReadStream(file))hash.update(chunk);
 return {checksum:hash.digest('hex'),size:String(s.size)};
}
export async function reconcile({catalog,inventory,previous,now=Date.now(),identify,importedTimings=[]}){
 TVCloud.catalog(catalog);
 if(!Array.isArray(inventory))throw Error('Invalid private inventory');
 const byFingerprint=new Map();
 for(const video of inventory){
  if(!/^[a-f0-9]{32}$/i.test(video.checksum||'') || !/^\d+$/.test(String(video.size||'')) ||
     !Number.isSafeInteger(video.durationSeconds)||video.durationSeconds<=0||video.durationSeconds>86400)continue;
  const key=video.checksum.toLowerCase()+':'+video.size;
  if(!byFingerprint.has(key))byFingerprint.set(key,video.durationSeconds);
  else if(byFingerprint.get(key)!==video.durationSeconds)byFingerprint.set(key,null);
 }
 const programs=[]; const timings=new Map(importedTimings.map(p=>[p.id,p]));
 for(const p of TVCloud.available(catalog,now)){
  if(!p.mediaPath)continue;
  if(p.mediaPath.startsWith('/tv/playout/media/')){const t=timings.get(p.id);if(t?.mediaPath===p.mediaPath&&Number.isSafeInteger(t.durationSeconds)&&t.durationSeconds>0&&t.durationSeconds<=86400)programs.push({id:p.id,mediaPath:p.mediaPath,durationSeconds:t.durationSeconds});continue;}
  let f;try{f=await identify(p.mediaPath)}catch(e){if(e?.code==='ENOENT')continue;throw e}
  const durationSeconds=byFingerprint.get(f.checksum.toLowerCase()+':'+f.size);
  if(durationSeconds)programs.push({id:p.id,mediaPath:p.mediaPath,durationSeconds});
 }
 const unchanged=previous?.version===1&&Number.isSafeInteger(previous.epochMs)&&previous.epochMs>=0&&previous.epochMs<=now&&JSON.stringify(previous.programs)===JSON.stringify(programs);
 return {version:1,epochMs:unchanged?previous.epochMs:now,programs};
}
async function main(){
 const temp=process.env.RUNNER_TEMP;if(!temp)throw Error('RUNNER_TEMP required');
 const root=process.cwd(),catalog=JSON.parse(await readFile('tv/cloud-media/catalog.json','utf8'));
 const scan=JSON.parse(await readFile(resolve(temp,'ott-private-inventory.json'),'utf8'));
 const previous=JSON.parse(await readFile('tv/playout/manifest.json','utf8'));
 const result=await reconcile({catalog,inventory:scan.inventory,previous,identify:p=>fingerprint(root,p)});
 await writeFile(resolve(temp,'ott-public-playout.json'),JSON.stringify(result,null,2)+'\n');
 console.log('Approved public videos reconciled: '+result.programs.length);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)main().catch(()=>{console.error('Approved media reconciliation failed');process.exitCode=1});
