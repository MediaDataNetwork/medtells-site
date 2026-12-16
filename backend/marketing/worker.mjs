// This entry point must run before every static asset and API request.
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'};
const reply=(status,data={})=>Response.json(data,{status,headers});
async function authorized(request,env){
  const issuer=env.ACCESS_ISSUER;
  if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||!env.ACCESS_AUD||!env.EXECUTIVE_EMAILS||!env.DB)return false;
  const token=request.headers.get('Cf-Access-Jwt-Assertion');
  if(!token||token.length>16384)return false;
  const parts=token.split('.');
  if(parts.length!==3)return false;
  const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0));
  const decode=s=>JSON.parse(new TextDecoder().decode(bytes(s)));
  const h=decode(parts[0]),p=decode(parts[1]),now=Date.now()/1000;
  if(h.alg!=='RS256'||typeof h.kid!=='string'||!h.kid||p.iss!==issuer||!Array.isArray(p.aud)||!p.aud.includes(env.ACCESS_AUD)||
     !Number.isFinite(p.exp)||p.exp<=now||(p.nbf!==undefined&&(!Number.isFinite(p.nbf)||p.nbf>now))||
     !p.sub||typeof p.email!=='string'||!p.email.trim()||!env.EXECUTIVE_EMAILS.toLowerCase().split(',').map(x=>x.trim()).includes(p.email.toLowerCase()))return false;
  const certs=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'error',cf:{cacheEverything:true,cacheTtl:300}});
  if(!certs.ok)return false;
  const jwk=(await certs.json()).keys.find(k=>k.kid===h.kid&&k.kty==='RSA');
  if(!jwk)return false;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
}
export default {async fetch(request,env){
  if(!await authorized(request,env).catch(()=>false))return reply(403);
  const url=new URL(request.url);
  if(url.pathname==='/api/planner'){
    if(request.method==='GET'){
      const row=await env.DB.prepare('SELECT revision,body FROM planner WHERE id=1').first();
      return row?reply(200,{revision:row.revision,data:JSON.parse(row.body)}):reply(503);
    }
    if(request.method!=='PUT')return reply(405);
    if(request.headers.get('Origin')!==url.origin||request.headers.get('Content-Type')!=='application/json')return reply(403);
    const version=request.headers.get('If-Match');
    if(!version||!/^\d+$/.test(version))return reply(428);
    const size=Number(request.headers.get('Content-Length'));
    if(!size||size>1000000)return reply(413);
    let body;
    try{body=await request.json()}catch{return reply(400)}
    if(!body||!Array.isArray(body.campaigns)||!body.performance||Array.isArray(body.performance)||typeof body.performance!=='object')return reply(400);
    const ids=new Set();
    for(const c of body.campaigns){
      if(!c||!Number.isInteger(c.brand)||c.brand<0||c.brand>4||!['Approved','Draft'].includes(c.status)||
        !['id','channel','content','title','date'].every(k=>typeof c[k]==='string'&&c[k].trim())||ids.has(c.id)||
        !['Facebook','Instagram','TikTok','LinkedIn','YouTube','Email','X'].includes(c.channel)||
        !/^\d{4}-\d\d-\d\d$/.test(c.date)||!Number.isFinite(Date.parse(c.date))||new Date(c.date).toISOString().slice(0,10)!==c.date)return reply(400);
      ids.add(c.id);
    }
    for(const [k,p] of Object.entries(body.performance)){
      if(!/^[0-4]$/.test(k)||!p||!['visits','leads','sales','revenue'].every(f=>Number.isFinite(p[f])&&p[f]>=0&&(f==='revenue'||Number.isInteger(p[f]))))return reply(400);
    }
    const result=await env.DB.prepare('UPDATE planner SET body=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=1 AND revision=?').bind(JSON.stringify(body),Number(version)).run();
    return result.meta.changes===1?reply(200,{revision:Number(version)+1}):reply(409);
  }
  if(request.method!=='GET'||!['/','/planner.css','/planner.js'].includes(url.pathname))return reply(404);
  const asset=await env.ASSETS.fetch(request);
  if(!asset.ok)return reply(404);
  const out=new Headers(asset.headers);
  for(const [k,v] of Object.entries(headers))out.set(k,v);
  if(url.pathname!=='/')return new Response(asset.body,{headers:out});
  out.delete('Content-Length');out.delete('ETag');out.delete('Content-Encoding');
  const html=await asset.text();
  if(!html.includes('<body>'))return reply(503);
  return new Response(html.replace('<body>','<body data-storage="d1">'),{headers:out});
}};
