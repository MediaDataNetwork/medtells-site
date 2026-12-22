const staff='https://medtells-api-preview8c73.scoryell.workers.dev';
const site='https://medtells-marketing-protected.scoryell.workers.dev';
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),b=>b.toString(16).padStart(2,'0')).join('');
const valid=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const cookie=(v,n)=>'__Host-mt_bridge='+v+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+n;
function redirect(url,value){
  const h=new Headers({'Location':url,'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'});
  h.append('Set-Cookie',value);
  return new Response(null,{status:303,headers:h});
}
async function confirmOwner(action,body,env,report=()=>{}){
  if(!valid(env.MARKETING_OWNER_SUBJECT))return false;
  try{
    // Owner redemption and live session checks must reach the production staff Worker.
    const r=await env.MASTER_AUTH.fetch(staff+'/marketing/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'manual'});
    if(r.status!==200){report(r.status===403?'expired':'service-'+r.status);return false;}
    const claim=await r.json();
    report('account');
    return claim.aud===site&&claim.role==='owner'&&claim.subject===env.MARKETING_OWNER_SUBJECT;
  }catch(err){report(err instanceof TypeError?'transport':'service');return false}
}
export async function ownerActive(req,env,user){
  if(!user||user.kind!=='master-owner-v1')return !!user;
  if(user.key_id!=='master:'+env.MARKETING_OWNER_SUBJECT)return false;
  const session=(req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('__Host-mt_session='))?.split('=')[1];
  return valid(session)&&confirmOwner('check',{binding:await hash('master-check:'+session)},env);
}
export async function ownerSSO(req,env){
  const u=new URL(req.url);
  let reason='';
  const fail=()=>redirect(site+'/?access=separate'+(reason?'#'+reason:''),cookie('',0));
  if(req.method!=='GET'||u.origin!==site||!valid(env.MARKETING_OWNER_SUBJECT))return fail();
  if(u.pathname==='/sso/start'){
    const verifier=random();
    const result=redirect(staff+'/marketing/authorize?challenge='+await hash(verifier),cookie(verifier,90));
    if(u.searchParams.get('view')==='executive'){
      result.headers.append('Set-Cookie','__Host-mt_report='+await hash('report:'+verifier)+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=90');
    }
    return result;
  }
  reason='browser';
  const code=u.searchParams.get('code');
  const verifier=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('__Host-mt_bridge='))?.split('=')[1];
  if(u.pathname!=='/sso/finish'||!valid(code)||!valid(verifier))return fail();
  try{
    reason='service';
    const session=random(),binding=await hash('master-check:'+session);
    if(!await confirmOwner('redeem',{code,verifier,binding},env,r=>{reason=r}))return fail();
    reason='workspace';
    const id='master:'+env.MARKETING_OWNER_SUBJECT, fp=await hash(id);
    const db=env.DB;
    const [,,created]=await db.batch([
      db.prepare('DELETE FROM marketing_sessions WHERE expires<=unixepoch()'),
      db.prepare("INSERT OR IGNORE INTO marketing_keys(id,public_key,counter,fingerprint,role,created) VALUES(?,'master-owner-v1',0,?,'pending',unixepoch())").bind(id,fp),
      db.prepare("INSERT INTO marketing_sessions SELECT ?,id,unixepoch()+900 FROM marketing_keys WHERE id=? AND fingerprint=? AND public_key='master-owner-v1' AND role='executive'").bind(await hash(session),id,fp),
      db.prepare("INSERT INTO marketing_events(fingerprint,action) SELECT fingerprint,'master-login' FROM marketing_keys WHERE id=? AND fingerprint=? AND role='executive'").bind(id,fp)
    ]);
    if(created.meta.changes!==1){reason='approval';return fail();}
    // Commit the Strict session cookie before starting a fresh same-origin navigation.
    const tag=await hash('report:'+verifier);
    const report=(req.headers.get('Cookie')||'').split(';').some(c=>c.trim()==='__Host-mt_report='+tag);
    const path=report?'/executive':'/';
    const out=new Response('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=' + path + '"><a href="' + path + '">Open workspace</a>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'",'Set-Cookie':cookie('',0)}});
    out.headers.append('Set-Cookie','__Host-mt_session='+session+'; Secure; HttpOnly; SameSite=Strict; Max-Age=900; Path=/');
    return out;
  }catch{return fail()}
}
