// Owner workspace. No submission form, external assets or model calls.
const names=['MEDTells','GIGANZO','GreenBridge Mobile','StevenCoryell.com','Media Data Network'];
const escape=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const number=n=>Number.isSafeInteger(n)&&n>=0?n.toLocaleString('en-US'):'—';
const money=n=>Number.isFinite(n)&&n>=0?n.toLocaleString('en-US',{style:'currency',currency:'USD'}):'—';
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};

export async function executiveReport(req,env,user){
  if(user?.kind!=='master-owner-v1'||req.method!=='GET')return new Response(null,{status:403,headers});
  const ai=env.GEMINI_PUBLIC_TASKS==='approved'&&env.GEMINI_API_KEY&&env.GEMINI_MODEL;
  const row=await env.DB.prepare(`SELECT revision,updated_at,json_extract(body,'$.performance') metrics,
    (SELECT json_group_array(json_object('brand',json_extract(value,'$.brand'),'status',json_extract(value,'$.status')))
     FROM json_each(body,'$.campaigns')) campaigns FROM planner WHERE id=1`).first();
  if(!row)return new Response('Planner unavailable',{status:503,headers});
  const campaigns=JSON.parse(row.campaigns),metrics=JSON.parse(row.metrics)||{};
  const groups=names.map((name,i)=>{
    const list=campaigns.filter(c=>c.brand===i);
    return {name,drafts:list.filter(c=>c.status==='Draft').length,approved:list.filter(c=>c.status==='Approved').length,metrics:metrics[i]||{}};
  });
  const optional=async(sql)=>{try{return (await env.DB.prepare(sql).all()).results}catch{return null}};
  const [delivery,hits,config]=await Promise.all([
    optional("SELECT state,count(*) n FROM deliveries GROUP BY state"),
    optional(`SELECT json_extract(c.value,'$.brand') brand,sum(h.hits) n FROM planner p,json_each(p.body,'$.campaigns') c
      JOIN campaign_link_daily h ON h.campaign=json_extract(c.value,'$.id') WHERE p.id=1 GROUP BY brand`),
    optional("SELECT document_id FROM executive_sources WHERE name='knowledge' LIMIT 1")
  ]);
  const doc=config?.[0]?.document_id;
  const source=/^[a-zA-Z0-9_-]{20,100}$/.test(doc||'')?'https://docs.google.com/document/d/'+doc+'/edit':'https://drive.google.com/drive/search?q=type%3Adocument%20%22MEDTells%20Executive%20Knowledge%20Base%22';
  const sum=k=>groups.reduce((a,g)=>a+g[k],0);
  const count=(...states)=>delivery?number(delivery.filter(x=>states.includes(x.state)).reduce((a,x)=>a+x.n,0)):'—';
  const cards=[['Drafts',number(sum('drafts'))],['Approved',number(sum('approved'))],['Scheduled',count('Scheduled')],['Manual or review',count('Manual','Review')]];
  const rows=groups.map(({name,drafts,approved,metrics:m},i)=>'<tr><th scope="row">'+name+'</th>'+[number(drafts),number(approved),hits?number(hits.find(h=>h.brand===i)?.n??0):'—',number(m.visits),number(m.leads),number(m.sales),money(m.revenue)].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
  const css=`*{box-sizing:border-box}body{margin:0;background:#f1f6f9;color:#123651;font:16px/1.5 system-ui}header{background:#10314a;color:white;border-bottom:4px solid #ddb65d}main,nav{margin:auto;max-width:1150px;padding:22px}nav,.grid{display:flex;gap:14px;flex-wrap:wrap;align-items:center}nav a{color:white}nav b{margin-right:auto}a{color:#076763;font-weight:650}h1,h2,p{margin:0 0 12px}h1{line-height:1.18}h2{font-size:20px}section,article{background:white;border:1px solid #ccdde6;border-radius:14px;padding:18px;margin-bottom:16px;min-width:0}article{flex:1 1 145px;align-self:stretch}article strong{display:block;font-size:30px;color:#016964}small{color:#496377}table{border-collapse:collapse;width:100%;white-space:nowrap;font-size:15px}td,th{text-align:right;padding:12px 8px;border-bottom:1px solid #dbe5ec}th:first-child{text-align:left}thead{background:#edf5f8}.scroll{overflow:auto}summary{cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}@media print{nav,.external{display:none}body{background:white}main{padding:0}td,th{font-size:10px;padding:5px}}`;
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Executive report | MEDTells</title><style>${css}</style>
<header><nav><b>MEDTells · Executive workspace</b><a href="/">Marketing Orchestrator</a><a href="https://medtells.com/master-admin/">Master</a></nav></header>
<main><h1>Executive report</h1><p><a href="/executive/training">Autism 360 training totals</a></p><p>Planner revision ${number(row.revision)} · Saved ${escape(row.updated_at)} UTC · <a href="/executive">Refresh report</a></p>
<div class="grid">${cards.map(([k,v])=>'<article>'+k+'<strong>'+v+'</strong></article>').join('')}</div>
<section><h2>Marketing across five businesses</h2><div class="scroll" tabindex="0" role="region" aria-label="Marketing totals"><table><thead><tr>${['Business','Drafts','Approved','Link requests','Visits','Leads','Sales','Revenue'].map(k=>'<th scope="col">'+k+'</th>').join('')}</tr></thead><tbody>${rows}</tbody></table></div>
<p><small>All current campaigns. Link requests include repeat visits. Visits, leads, sales and revenue come from manual entries. A dash means unavailable.</small></p>
<b>Automatic delivery is ${env.DELIVERY_ENABLED==='yes'?'enabled':'off'}.</b> Approval alone does not schedule a post. Accepted receipts do not prove publication.</section>
<section class="external"><h2>Executive Knowledge Base</h2><p><a target="_blank" rel="noopener noreferrer" href="${source}">Open current document in Google Drive ↗</a></p><p>Google checks document access. This report stays inside MEDTells.</p></section>
<section class="external"><h2>Gemini · Primary AI</h2><p>Opening Gemini does not send any reports or files. Use only nonclinical material approved for Google.</p><a target="_blank" rel="noopener noreferrer" href="https://gemini.google.com/app">Open Gemini ↗</a> · <a href="/report-review">Review report for Gemini</a>
${ai?'<form action="/api/gemini/public-task" method="post"><p>Gemini Developer API requests use fixed, generic prompts only. Free-tier limits apply. Select a task to send it.</p><button name="topic" value="outline">Draft a demo checklist</button> <button name="topic" value="review">Draft marketing review questions</button></form>':'<p><small>General API tasks are off. This report uses MEDTells data only.</small></p>'}</section></main></html>`,{headers});
}

