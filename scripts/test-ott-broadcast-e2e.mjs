import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {buildPublication,applyPublication} from './ott-broadcast-import.mjs';
const root=await mkdtemp(join(tmpdir(),'ott-e2e-')),temp=join(root,'private'),fixture=join(root,'synthetic.mp4');
try{
 for(const p of ['tv/cloud-media','tv/playout','scripts','private'])await mkdir(join(root,p),{recursive:true});
 for(const [p,value] of [['tv/cloud-media/catalog.json',{version:1,programs:[]}],['scripts/tv-legacy-rights-baseline.json',{version:1,programs:[]}],['tv/playout/manifest.json',{version:1,epochMs:0,programs:[]} ]])await writeFile(join(root,p),JSON.stringify(value));
 const make=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=blue:s=160x90:r=24','-t','2','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',fixture]);assert.equal(make.status,0);
 const data=await readFile(fixture),file={id:'approved-drive-private-id',name:'A synthetic program.mp4',mimeType:'video/mp4',size:String(data.length),md5Checksum:createHash('md5').update(data).digest('hex')};
 let approved=true,downloads=0;
 const request=async(url,opts)=>{assert.equal(opts.headers.Authorization,'Bearer synthetic');const u=new URL(url);
  if(u.searchParams.get('alt')==='media'){assert(u.pathname.endsWith('/'+file.id));downloads++;return new Response(data);}
  const q=u.searchParams.get('q');
  return {ok:true,json:async()=>({files:q.startsWith("'root'")?[{id:'approved',name:'Approved for Broadcast',mimeType:'application/vnd.google-apps.folder'},{...file,id:'private-not-approved'}]:approved?[file]:[]})};
 };
 await buildPublication({rootId:'root',token:'synthetic',inventory:[],root,temp,request});
 const bundle=join(temp,'ott-public-broadcast');const manifest=JSON.parse(await readFile(join(bundle,'manifest.json'),'utf8'));assert.equal(manifest.programs.length,1);assert.equal(manifest.programs[0].durationSeconds,2);
 const catalog=JSON.parse(await readFile(join(bundle,'catalog.json'),'utf8'));assert.equal(catalog.programs.length,1);assert(!JSON.stringify(catalog).includes(file.id));assert.equal(downloads,1);
 await applyPublication({bundle,root});assert.equal((await readdir(join(root,'tv/playout/media'))).length,1);
 await rm(bundle,{recursive:true,force:true});await buildPublication({rootId:'root',token:'synthetic',inventory:[],root,temp,request});assert.equal(downloads,1);
 await applyPublication({bundle,root});assert.deepEqual(JSON.parse(await readFile(join(root,'tv/playout/manifest.json'),'utf8')),manifest);
 approved=false;await rm(bundle,{recursive:true,force:true});await buildPublication({rootId:'root',token:'synthetic',inventory:[],root,temp,request});await applyPublication({bundle,root});
 assert.equal((await readdir(join(root,'tv/playout/media'))).length,0);assert.equal(JSON.parse(await readFile(join(root,'tv/cloud-media/catalog.json'),'utf8')).programs.length,0);
 console.log('Synthetic MP4 approval, publication, repeat and revocation passed');
}finally{await rm(root,{recursive:true,force:true});}
