// Only the two approved public Autism TV objects are exposed.
const paths = new Set([
  '/autism-tv/channel-3/studio-editions/special.mp4',
  '/autism-tv/channel-3/studio-editions/special_no_intro.mp4'
]);
function rangeFor(value,size){
  const m=/^bytes=(\d*)-(\d*)$/.exec(value);
  if(!m || (!m[1]&&!m[2])) return null;
  const a=m[1]?Number(m[1]):null,b=m[2]?Number(m[2]):null;
  if((a!==null&&!Number.isSafeInteger(a))||(b!==null&&!Number.isSafeInteger(b))) return null;
  if(a===null){if(!b||!size)return null;return {start:Math.max(0,size-b),end:size-1};}
  if(a>=size || (b!==null&&b<a))return null;
  return {start:a,end:b===null?size-1:Math.min(b,size-1)};
}
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(!paths.has(path))return env.ASSETS.fetch(request);
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  const key=path.slice(1);
  const meta=await env.AUTISM_MEDIA.head(key);
  if(!meta)return new Response('Media not available',{status:404});
  const headers=new Headers({'Content-Type':'video/mp4','Accept-Ranges':'bytes','ETag':meta.httpEtag,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'});
  const range=request.headers.get('Range');
  const ifRange=request.headers.get('If-Range');
  const requested=range&&request.method==='GET'&&(!ifRange||ifRange===meta.httpEtag);
  if(requested){
    const r=rangeFor(range,meta.size);
    if(!r){headers.set('Content-Range','bytes */'+meta.size);return new Response(null,{status:416,headers});}
    const length=r.end-r.start+1;
    const object=await env.AUTISM_MEDIA.get(key,{range:{offset:r.start,length},onlyIf:{etagMatches:meta.etag}});
    if(!object||!object.body)return new Response('Media changed; retry',{status:503});
    headers.set('Content-Range','bytes '+r.start+'-'+r.end+'/'+meta.size);
    headers.set('Content-Length',String(length));
    return new Response(object.body,{status:206,headers});
  }
  headers.set('Content-Length',String(meta.size));
  if(request.method==='HEAD')return new Response(null,{headers});
  const object=await env.AUTISM_MEDIA.get(key,{onlyIf:{etagMatches:meta.etag}});
  if(!object||!object.body)return new Response('Media changed; retry',{status:503});
  return new Response(object.body,{headers});
 }
};
