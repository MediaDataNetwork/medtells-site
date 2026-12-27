// Central commercial records: no payment collection, external provisioning, or
// disclosure of another company. Caller authenticates and validates same-origin JSON.
const q=(db,query,...args)=>db.prepare(query).bind(...args);
const result=(status,data={})=>({status,data});
const deny=()=>result(403,{error:'Not authorized'});
const bad=()=>result(400,{error:'Invalid commercial request'});
const missing=()=>result(404,{error:'Not found'});
const conflict=()=>result(409,{error:'Order changed or this action is not available. Refresh the workspace.'});
const changed=r=>Number(r?.meta?.changes)===1;
const idOK=x=>typeof x==='string'&&/^[0-9a-f-]{36}$/.test(x);
const refOK=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9 ._:/#-]{0,119}$/.test(x)&&!x.includes('://');
export const catalog=Object.freeze([
  {id:'healthcare',name:'Healthcare & Practice360'},
  {id:'autism',name:'Autism 360'},
  {id:'nonprofit',name:'Impact TV · Nonprofit'},
  {id:'broadcast',name:'OTT Broadcasting'},
  {id:'marketing',name:'Marketing Orchestrator'},
  {id:'digital',name:'Digital & Mobile Services'},
  {id:'workflow',name:'Enterprise workflow'},
  {id:'education',name:'Education & training'},
  {id:'integration',name:'Security & governed integrations'},
  {id:'workforce',name:'Workforce & financial solutions'}
]);
const serviceOK=x=>catalog.some(s=>s.id===x);
export function invoiceURL(value){
  if(typeof value!=='string'||value.length>2048||!value.startsWith('https://invoice.stripe.com/i/')||/[\u0000-\u0020\u007f\\]/.test(value))return null;
  try{
    const u=new URL(value);
    return u.origin==='https://invoice.stripe.com'&&!u.username&&!u.password&&!u.hash&&/^\/i\/(?:acct_[A-Za-z0-9]+\/)?[A-Za-z0-9_-]+\/?$/.test(u.pathname)?u.href:null;
  }catch{return null}
}
export async function commercialReady(db){return !!await q(db,'SELECT version FROM customer_schema_version WHERE version=3').first()}
export async function marketingAllowed(db,tenant){
  // Do not retroactively remove access from an existing customer.
  const row=await q(db,`SELECT EXISTS(SELECT 1 FROM customer_commercial_tenants WHERE tenant_id=?) managed,
    EXISTS(SELECT 1 FROM customer_service_orders WHERE tenant_id=? AND service='marketing' AND state IN ('active','delivered')) entitled`,tenant,tenant).first();
  return !row.managed||!!row.entitled;
}
export const isCommercialPath=p=>p==='commercial'||p.startsWith('commercial/');
const ownerActive="EXISTS(SELECT 1 FROM customer_members m JOIN customer_tenants t ON t.id=m.tenant_id WHERE m.tenant_id=? AND m.id=? AND m.role='owner' AND m.status='active' AND t.status='active')";
const registered="EXISTS(SELECT 1 FROM customer_members m JOIN customer_tenants t ON t.id=m.tenant_id WHERE m.tenant_id=? AND m.role='owner' AND m.status='active' AND t.status='active')";
const audit=(db,tenant,actor,action,service)=>q(db,'INSERT INTO customer_audit(tenant_id,actor,action,target) SELECT ?,?,?,? WHERE changes()=1',tenant,actor,'commercial-'+action,service);
async function snapshot(db,tenant,privateInvoice,admin=false){
  const rows=await q(db,`SELECT service,state,revision,invoice_ref,${privateInvoice?'invoice_url':'NULL invoice_url'},updated
    FROM customer_service_orders WHERE tenant_id=? ORDER BY service`,tenant).all();
  const state={catalog,orders:rows.results,marketingAccess:await marketingAllowed(db,tenant)};
  if(admin){
    const records=await q(db,'SELECT service,approval_ref,activation_ref,delivery_ref,suspension_ref FROM customer_service_orders WHERE tenant_id=?',tenant).all();
    const refs=new Map(records.results.map(r=>[r.service,r]));
    state.orders=state.orders.map(r=>({...r,...refs.get(r.service)}));
  }
  return state;
}
export async function commercialCustomer(db,path,method,user,data){
  if(!await commercialReady(db))return result(503,{error:'Commercial workspace migration required'});
  const tenant=user.tenant_id,actor=user.member_id;
  if(path==='commercial'&&method==='GET')return result(200,await snapshot(db,tenant,user.role==='owner'));
  if(path!=='commercial/request'||method!=='POST'||user.role!=='owner')return deny();
  // Exactly one record per company/service; request retries do not create duplicates.
  const ids=data.services;
  if(!Array.isArray(ids)||!ids.length||ids.length>catalog.length||new Set(ids).size!==ids.length||!ids.every(serviceOK))return bad();
  const statements=[];
  for(const service of ids){
    statements.push(q(db,`INSERT INTO customer_service_orders(tenant_id,service) SELECT ?,? WHERE ${ownerActive}
      ON CONFLICT(tenant_id,service) DO NOTHING`,tenant,service,tenant,actor),
      audit(db,tenant,actor,'requested',service));
  }
  await db.batch(statements);
  return result(200,await snapshot(db,tenant,true));
}
export async function commercialAdmin(db,path,method,data){
  if(!await commercialReady(db))return result(503,{error:'Commercial workspace migration required'});
  const match=/^commercial\/([0-9a-f-]{36})(?:\/([a-z]+)\/(invoice|approve|activate|deliver|suspend|resume|cancel))?$/.exec(path);
  if(!match)return missing();
  const [,tenant,service,action]=match;
  if(!idOK(tenant)||!await q(db,'SELECT id FROM customer_tenants WHERE id=?',tenant).first())return missing();
  if(method==='GET'&&!action)return result(200,await snapshot(db,tenant,true,true));
  if(method!=='POST'||!serviceOK(service)||!action||!Number.isSafeInteger(data.revision)||data.revision<1||data.confirm!==true)return bad();
  let from,to,field,params=[];
  switch(action){
    case 'invoice':{
      const url=invoiceURL(data.invoice_url);
      if(!refOK(data.reference)||!url)return bad();
      from='requested';to='invoiced';field='invoice_ref=?,invoice_url=?,';params=[data.reference,url];break;
    }
    case 'approve':
      if(!refOK(data.reference))return bad();
      from='invoiced';to='approved';field='approval_ref=?,';params=[data.reference];break;
    case 'activate':
      if(!refOK(data.reference))return bad();
      from='approved';to='active';field='activation_ref=?,';params=[data.reference];break;
    case 'deliver':
      if(!refOK(data.reference))return bad();
      from='active';to='delivered';field='delivery_ref=?,';params=[data.reference];break;
    case 'suspend':
      if(!refOK(data.reference))return bad();
      from=['active','delivered'];to='suspended';field='suspension_ref=?,';params=[data.reference];break;
    case 'resume':
      if(!refOK(data.reference))return bad();
      from='suspended';to='approved';field='approval_ref=?,activation_ref=NULL,delivery_ref=NULL,';params=[data.reference];break;
    case 'cancel':
      if(!refOK(data.reference))return bad();
      from=['requested','invoiced','approved','suspended'];to='cancelled';field='suspension_ref=?,';params=[data.reference];break;
  }
  const stages=Array.isArray(from)?from:[from];
  // Activation/delivery requires an active registered company. Suspend/cancel
  // remain possible even after the platform owner suspends the whole company.
  const needsRegistration=!['suspend','cancel'].includes(action);
  const [write]=await db.batch([
    q(db,`UPDATE customer_service_orders SET ${field}state=?,revision=revision+1,updated=unixepoch()
      WHERE tenant_id=? AND service=? AND revision=? AND state IN (${stages.map(()=>'?').join(',')})
      ${needsRegistration?' AND '+registered:''}`,...params,to,tenant,service,data.revision,...stages,...(needsRegistration?[tenant]:[])),
    audit(db,tenant,'platform-owner',action,service)
  ]);
  return changed(write)?result(200,await snapshot(db,tenant,true,true)):conflict();
}
