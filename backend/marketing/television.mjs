import {clean,empty,available,origin} from '../../marketing-controller/tv-model.mjs';
export async function television(request,env,user){
 const path=new URL(request.url).pathname,publicRead=path==='/tv-feed',event=path==='/tv-count',db=env.DB;
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 const out=(status,obj={})=>Response.json(obj,{status,headers});
 if(publicRead||event)headers['Access-Control-Allow-Origin']='https://medtells.com';
 if(!publicRead&&!event&&user?.kind!=='master-owner-v1')return out(403);
 if(event){
  if(request.method!=='POST'||request.headers.get('origin')!=='https://medtells.com'||Number(request.headers.get('content-length')||999)>160)return out(403);
  if(!env.LIMIT||!(await env.LIMIT.limit({key:'tv:'+request.headers.get('cf-connecting-ip')})).success)return out(429);
  const [type,id]= (await request.text()).split(':');
  if(!['open','play','complete','spot'].includes(type)||!/^[-a-z0-9]{1,64}$/.test(id||''))return out(400);
  const row=await db.prepare('SELECT body FROM tv_releases ORDER BY revision DESC LIMIT 1').first();
  if(!row)return out(404);
  const data=available(JSON.parse(row.body)),episode=data.episodes.find(p=>p.id===id);
  if(!episode||['kids','health','autism'].includes(data.shows.find(s=>s.id===episode.show)?.station))return out(404);
  await db.prepare("INSERT INTO tv_counts(day,episode,action,total) VALUES(date('now'),?,?,1) ON CONFLICT(day,episode,action) DO UPDATE SET total=total+1").bind(id,type).run();
  return out(200);
 }
 if(publicRead&&request.method!=='GET')return out(405);
 if(!publicRead){
  await db.batch(['CREATE TABLE IF NOT EXISTS tv_releases(revision INTEGER PRIMARY KEY,body TEXT NOT NULL,editor TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP)','CREATE TABLE IF NOT EXISTS tv_counts(day TEXT,episode TEXT,action TEXT,total INTEGER,PRIMARY KEY(day,episode,action))'].map(sql=>db.prepare(sql)));
 }
 const row=await db.prepare('SELECT revision,body FROM tv_releases ORDER BY revision DESC LIMIT 1').first();
 const data=row?JSON.parse(row.body):empty(),revision=row?.revision||0;
 if(publicRead)return out(200,available(data));
 if(request.method==='GET'){
  const stats=(await db.prepare("SELECT episode,action,SUM(total) AS n FROM tv_counts WHERE day>=date('now','-29 days') GROUP BY episode,action").all()).results;
  return out(200,{data,revision,stats});
 }
 if(request.method!=='PUT'||request.headers.get('origin')!==origin||request.headers.get('content-type')!=='application/json'||Number(request.headers.get('content-length')||999999)>750000)return out(403);
 if(request.headers.get('if-match')!==String(revision))return out(409);
 let next;try{next=clean(await request.json())}catch(e){return out(400,{error:e.message})}
 const write=await db.prepare('INSERT OR IGNORE INTO tv_releases(revision,body,editor) VALUES(?,?,?)').bind(revision+1,JSON.stringify(next),user.fingerprint).run();
 return write.meta.changes===1?out(200,{revision:revision+1}):out(409);
}
