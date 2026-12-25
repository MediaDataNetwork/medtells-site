// Server-side private inventory only. Never publish this output to the website.
export async function discoverMedia({folderId,accessToken,request=fetch}){
 if(!/^[\w-]+$/.test(folderId)||!accessToken)throw new Error('Drive authorization required');
 const queue=[folderId],seen=new Set(),videos=new Map();
 while(queue.length){
 const folder=queue.shift();if(seen.has(folder))continue;seen.add(folder);
 let pageToken;
 do{
 const params=new URLSearchParams({q:"'"+folder+"' in parents and trashed = false",fields:'nextPageToken,files(id,name,mimeType,modifiedTime,md5Checksum,size,videoMediaMetadata(durationMillis))',pageSize:'100'});
 if(pageToken)params.set('pageToken',pageToken);
 const response=await request('https://www.googleapis.com/drive/v3/files?'+params,{headers:{Authorization:'Bearer '+accessToken}});
 if(!response.ok)throw new Error('Drive inventory failed: '+response.status);
 const data=await response.json();
 for(const file of data.files||[]){
 if(file.mimeType==='application/vnd.google-apps.folder'&&/^[\w-]+$/.test(file.id))queue.push(file.id);
 else if(file.mimeType?.startsWith('video/')){
 const ms=Number(file.videoMediaMetadata?.durationMillis);
 videos.set(file.id,{id:file.id,name:file.name,modifiedTime:file.modifiedTime,checksum:file.md5Checksum||null,size:typeof file.size==='string'?file.size:null,durationSeconds:Number.isFinite(ms)&&ms>0?Math.ceil(ms/1000):null,approved:false});
 }}
 pageToken=data.nextPageToken;
 }while(pageToken);
 }
 return [...videos.values()];
}
