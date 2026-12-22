// Mounted after the existing executive() and ownerActive() checks.
// Aggregate counts are manually entered by the pilot owner, never exported from learner devices.
const origin='https://medtells-marketing-protected.scoryell.workers.dev';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'no-referrer'};
const reply=(status,body='')=>new Response(body,{status,headers});
export async function training(req,env,user){
 const u=new URL(req.url);
 if(user?.kind!=='master-owner-v1'||u.origin!==origin||u.pathname!=='/executive/training'||u.search)return reply(403);
 if(!['POST','GET'].includes(req.method))return reply(405);
 const db=env.DB;
 if(req.method==='POST'){
  if(req.headers.get('Origin')!==origin||req.headers.get('Content-Type')?.split(';')[0]!=='application/x-www-form-urlencoded')return reply(403);
  const len=Number(req.headers.get('Content-Length'));if(!len||len>160)return reply(413);
  const data=new URLSearchParams(await req.text());
  const keys=['day','mode','started','finished'];
  if(data.size!==keys.length||keys.some(k=>!data.has(k)))return reply(400);
  const [day,mode,a,b]=keys.map(k=>data.get(k));
  if(!/^20\d\d-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day||day>new Date().toISOString().slice(0,10)||!['screen','quest'].includes(mode)||![a,b].every(x=>/^(0|[1-9]\d{0,3})$/.test(x))||+b>+a)return reply(400);
  await db.prepare('INSERT INTO autism360_pilot_days(day,mode,started,finished) VALUES(?,?,?,?) ON CONFLICT(day,mode) DO UPDATE SET started=excluded.started,finished=excluded.finished').bind(day,mode,+a,+b).run();
  return new Response(null,{status:303,headers:{...headers,Location:origin+u.pathname}});
 }
 const {results}=await db.prepare('SELECT day,mode,started,finished FROM autism360_pilot_days ORDER BY day DESC,mode LIMIT 60').all();
 const rows=results.map(r=>{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(r.day)||!['quest','screen'].includes(r.mode)||![r.started,r.finished].every(Number.isSafeInteger))throw Error('Invalid row');
 return '<tr><td>'+r.day+'</td><td>'+r.mode+'</td><td>'+r.started+'</td><td>'+r.finished+'</td></tr>'}).join('');
 return reply(200,`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Autism 360 training totals</title>
 <style>body{font:17px/1.5 system-ui;color:#133650;max-width:760px;margin:4vh auto;padding:1rem}form{background:#edf6f6;padding:20px;border-radius:12px}label{display:block;margin:10px}input,select,button{font:inherit;padding:8px;max-width:90%}button{background:#075f60;color:white}table{width:100%;text-align:left}td,th{padding:5px;border-bottom:1px solid #ccc}</style>
 <a href="/executive">Executive report</a> · <a href="https://medtells.com/autism-360/classroom/">Open classroom</a>
 <h1>Autism 360 training totals</h1><p>Master owner only. Record observed adult practice sessions. Device progress stays local. No names or case notes.</p>
 <form method="post"><label>Pilot day (UTC) <input name="day" type="date" required></label><label>Mode <select name="mode"><option value="screen">Screen</option><option value="quest">Quest</option></select></label>
 <label>Started <input type="number" name="started" required min="0" max="9999"></label><label>Finished <input type="number" name="finished" required min="0" max="9999"></label>
 <p>This replaces any previous totals for that day and mode.</p><button>Save daily totals</button></form>
 <h2>Latest 60 entries</h2><table><thead><tr><th>Day</th><th>Mode</th><th>Started</th><th>Finished</th></tr></thead><tbody>${rows}</tbody></table>${rows?'':'<p>No entries yet.</p>'}</html>`);
}
