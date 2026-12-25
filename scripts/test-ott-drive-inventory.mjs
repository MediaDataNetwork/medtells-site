import assert from 'node:assert/strict';
import {discoverMedia} from './ott-drive-inventory.mjs';
const calls=[];
const request=async(url,opts)=>{const u=new URL(url);assert.equal(opts.headers.Authorization,'Bearer synthetic');calls.push(u);const q=u.searchParams.get('q');const child=q.startsWith("'child'");const page=u.searchParams.get('pageToken');return {ok:true,json:async()=>child?{files:[{id:'b',name:'B',mimeType:'video/mp4'}]}:page?{files:[{id:'a',name:'A',mimeType:'video/mp4',videoMediaMetadata:{durationMillis:'1501'}}]}:{nextPageToken:'next',files:[{id:'child',mimeType:'application/vnd.google-apps.folder'},{id:'doc',mimeType:'text/plain'}]}}};
const result=await discoverMedia({folderId:'root',accessToken:'synthetic',request});
assert.equal(calls.length,3);assert.equal(result.length,2);assert.equal(result[0].durationSeconds,2);assert.equal(result[1].durationSeconds,null);assert.ok(result.every(x=>x.approved===false));
await assert.rejects(discoverMedia({folderId:'root',accessToken:'synthetic',request:async()=>({ok:false,status:403})}),/403/);
await assert.rejects(discoverMedia({folderId:'root'}),/authorization/);
console.log('Drive inventory tests passed');
