import {growth} from './growth.mjs';
import {training} from './training.mjs';
import {pilot} from './report-pilot.mjs';
import {geminiAction} from './gemini.mjs';
import {executiveReport} from './executive.mjs';
import {television} from './television.mjs';
import {ownerSSO,ownerActive} from './owner-sso.mjs';
import {manage,dispatch} from './dispatch.mjs';
import {origin,auth,executive} from './auth.mjs';
import {customerRoute} from './customer.mjs';
// This entry point must run before every static asset and API request.
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'};
const reply=(status,data={})=>Response.json(data,{status,headers});

// Only approved campaign links redirect. Store daily totals, never visitor identifiers.
const destinations=['https://medtells.com/app/','https://senior.giganzo.com/','https://greenbridgemobile.com/','https://stevencoryell.com/','https://mediadatanetwork.com/mdn-advantage/'];
async function campaignLink(request,env,url){
  const id=url.pathname.slice(3);
  if(!['GET','HEAD'].includes(request.method)||!/^[A-Za-z0-9_-]{8,100}$/.test(id))return reply(404);
  if(env.LIMIT&&!(await env.LIMIT.limit({key:'links:'+request.headers.get('CF-Connecting-IP')})).success)return reply(429);
  const c=await env.DB.prepare(`SELECT json_extract(c.value,'$.brand') brand,json_extract(c.value,'$.channel') channel,json_extract(c.value,'$.landing') landing
    FROM planner,json_each(planner.body,'$.campaigns') c WHERE planner.id=1 AND json_extract(c.value,'$.id')=?
    AND json_extract(c.value,'$.status')='Approved' LIMIT 1`).bind(id).first();
  if(!c||!Number.isInteger(c.brand)||!destinations[c.brand])return reply(404);
  const target=new URL(c.brand===0&&c.landing==='family'?'https://medtells.com/autism-family-support/':c.brand===0&&c.landing==='clinic'?'https://medtells.com/healthcare/':destinations[c.brand]);
  target.searchParams.set('utm_campaign',id);
  target.searchParams.set('utm_source',c.channel.toLowerCase());
  target.searchParams.set('utm_medium',c.channel==='Email'?'email':'social');
  if(request.method==='GET'&&!/bot|crawler|spider|preview|facebookexternalhit|slurp/i.test(request.headers.get('User-Agent')||'')&&!/prefetch/i.test(request.headers.get('Sec-Purpose')||request.headers.get('Purpose')||'')){
    try{
      await env.DB.prepare("INSERT INTO campaign_link_daily(campaign,day,hits) VALUES(?,date('now'),1) ON CONFLICT(campaign,day) DO UPDATE SET hits=hits+1").bind(id).run();
    }catch{console.warn('Campaign counter unavailable')}
  }
  return new Response(null,{status:302,headers:{...headers,Location:target.href}});
}
export default {async scheduled(event,env){await dispatch(env)},async fetch(request,env){
  const url=new URL(request.url);
  if(url.origin!==origin||!env.DB)return reply(403);
  if(url.pathname.startsWith('/customer/'))return customerRoute(request,env);
  if(url.pathname.startsWith('/r/'))return campaignLink(request,env,url);
  if(['/tv-feed','/tv-count'].includes(url.pathname)){
    try{return await television(request,env,null)}catch{return reply(503)}
  }
  if(['/sso/start','/sso/finish'].includes(url.pathname))return ownerSSO(request,env);
  if(url.pathname.startsWith('/auth/'))return auth(request,env,url.pathname);
  const publicAsset=['/signin.js','/planner.css'].includes(url.pathname);
  const identity=!publicAsset&&await executive(request,env.DB);
  const user=await ownerActive(request,env,identity)?identity:null;
  if(url.pathname==='/customer-admin/'||url.pathname.startsWith('/customer-admin/api/'))return customerRoute(request,env,user);
  if(!user&&!publicAsset){
    if(request.method!=='GET'||url.pathname!=='/')return reply(403);
    const res=await env.ASSETS.fetch(new Request(origin+'/signin.html'));
    if(!res.ok||!res.headers.get('content-type')?.includes('text/html'))return reply(503);
    let login=await res.text();
    if(!/^[a-f0-9]{64}$/.test(env.MARKETING_OWNER_SUBJECT||'')){
      login=login.replace('<p><a href="/sso/start">Continue with an approved Master Controller session</a></p>','');
    }
    if(url.searchParams.get('access')==='separate'){
      login=login.replace('<main>', '<main><p role="status">Master Controller access could not be verified. Use an approved marketing sign-in below or <a href="https://medtells-api-preview8c73.scoryell.workers.dev/master-admin/sign-in/">sign in to the Master Controller</a> and try again.</p>');
    }
    return new Response(login,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'"}});
  }
  if(url.pathname==='/api/growth')return growth(request,env,user,origin);
  if(url.pathname==='/api/gemini/public-task')return geminiAction(request,env,user,origin);
  if(url.pathname==='/report-review')return pilot(request,env,user,origin);
  if(url.pathname==='/executive/training'){
    try{return await training(request,env,user)}catch{return reply(503)}
  }
  if(url.pathname==='/executive'){
    try{return await executiveReport(request,env,user)}catch{return reply(503)}
  }
  if(url.pathname==='/api/tv-studio'){
    if(user?.kind!=='master-owner-v1')return reply(403);
    try{return await television(request,env,user)}catch{return reply(503)}
  }
  if(['/tv-studio.html','/tv-model.mjs','/tv-studio.mjs','/tv-studio.css'].includes(url.pathname)&&request.method==='GET'){
    if(user?.kind!=='master-owner-v1')return reply(403);
    const asset=await env.ASSETS.fetch(request);
    if(!asset.ok)return reply(404);
    const h=new Headers(asset.headers);
    for(const [k,v] of Object.entries(headers))h.set(k,v);
    if(url.pathname.endsWith('.mjs'))h.set('Content-Type','text/javascript');
    h.set('Content-Security-Policy',"default-src 'self'; media-src 'self' blob:; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'");
    return new Response(asset.body,{headers:h});
  }
  if(url.pathname==='/api/campaign-hits'&&user&&request.method==='GET'){
    try{
      const data=await env.DB.prepare('SELECT campaign,SUM(hits) hits FROM campaign_link_daily GROUP BY campaign').all();
      return reply(200,data.results);
    }catch{return reply(503)}
  }
  if(url.pathname==='/api/deliveries')return manage(request,env,user);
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
    if(body.audience!==undefined){
      if(!Array.isArray(body.audience)||body.audience.length>5000)return reply(400);
      const seen=new Set();
      for(const a of body.audience){
        if(!a||!Number.isInteger(a.brand)||a.brand<0||a.brand>4||!['id','name','platform','profile','industry','productId','status','consent','evidence','last','notes'].every(k=>typeof a[k]==='string'&&a[k].length<=500)||!a.id||!a.name.trim()||seen.has(a.id)||!['Facebook','Instagram','TikTok','LinkedIn','YouTube','X','Email','Website'].includes(a.platform)||!['Identified','Approved to follow','Following','Connected','Follower','Archived'].includes(a.status)||!['Unknown','Opted in','Opted out'].includes(a.consent)||(a.consent==='Opted in'&&!a.evidence.trim())||(a.profile&&!/^https:\/\//i.test(a.profile)))return reply(400);
        seen.add(a.id);
      }
    }
    const ids=new Set();
    for(const c of body.campaigns){
      if(!c||!Number.isInteger(c.brand)||c.brand<0||c.brand>4||!['Approved','Draft'].includes(c.status)||
        !['id','channel','content','title','date'].every(k=>typeof c[k]==='string'&&c[k].trim())||ids.has(c.id)||
        !['Facebook','Instagram','TikTok','LinkedIn','YouTube','Email','X'].includes(c.channel)||
        !/^\d{4}-\d\d-\d\d$/.test(c.date)||!Number.isFinite(Date.parse(c.date))||new Date(c.date).toISOString().slice(0,10)!==c.date)return reply(400);
      ids.add(c.id);
    }
    if(body.outcomes!==undefined){
    const reported=new Set();
    if(!Array.isArray(body.outcomes)||body.outcomes.length>ids.size)return reply(400);
    for(const r of body.outcomes){
      if(!r||!ids.has(r.id)||reported.has(r.id)||Object.keys(r).length!==6||
         !['recurring donors','appointments','leads','sales'].includes(r.kind)||
         !['visits','count','value','spend'].every(k=>Number.isFinite(r[k])&&r[k]>=0&&r[k]<=1e9)||
         !Number.isInteger(r.count)||!Number.isInteger(r.visits)||r.count>r.visits)return reply(400);
      reported.add(r.id);
    }
  }
    for(const [k,p] of Object.entries(body.performance)){
      if(!/^[0-4]$/.test(k)||!p||!['visits','leads','sales','revenue'].every(f=>Number.isFinite(p[f])&&p[f]>=0&&(f==='revenue'||Number.isInteger(p[f]))))return reply(400);
    }
    const [result]=await env.DB.batch([env.DB.prepare('UPDATE planner SET body=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=1 AND revision=?').bind(JSON.stringify(body),Number(version)),
      env.DB.prepare("INSERT INTO marketing_events(fingerprint,action) SELECT ?,'save' WHERE changes()=1").bind(user.fingerprint)]);
    return result.meta.changes===1?reply(200,{revision:Number(version)+1}):reply(409);
  }
  if(request.method!=='GET'||!['/','/planner.css','/planner.js','/signin.js','/publishing.js','/growth.js','/growth.css'].includes(url.pathname))return reply(404);
  const asset=await env.ASSETS.fetch(url.pathname==='/'?new Request(origin+'/index.html'):request);
  if(!asset.ok)return reply(404);
  const out=new Headers(asset.headers);
  for(const [k,v] of Object.entries(headers))out.set(k,v);
  if(url.pathname!=='/')return new Response(asset.body,{headers:out});
  out.delete('Content-Length');out.delete('ETag');out.delete('Content-Encoding');
  const html=await asset.text();
  if(!html.includes('<body>'))return reply(503);
  out.set('Content-Security-Policy',"default-src 'self'; media-src 'self' blob:; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'");
  return new Response(html.replace("default-src 'self'; object-src", "default-src 'self'; media-src 'self' blob:; object-src").replace('</head>','<script defer src="/publishing.js"></script></head>').replace(/<p id="privateLink">.*?<\/p>/,'').replace('href="/master-admin/"','href="https://medtells.com/master-admin/"').replace('href="/marketing-center/"','href="https://medtells.com/marketing-center/"').replace('MEDTells campaign studio ↗</a>','MEDTells campaign studio ↗</a><button id="logout">Sign out</button>').replace('<main>','<main>'+(user.kind==='master-owner-v1'?'<a href="/executive">Executive report →</a> · <a href="/tv-studio.html">Open TV Studio →</a> · <a href="/customer-admin/">Customer administration →</a>':'')).replace('<body>','<body data-storage="d1">'),{headers:out});
}};



