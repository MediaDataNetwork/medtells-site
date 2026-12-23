// Mount only at /marketing/authorize, /marketing/redeem and /marketing/check on the staff Worker.
// The host supplies allowedIdentity, hash10, now10 and the verified owner's username.
export async function masterOwner(req,env,owner,allowedIdentity,hash10,now10){
  const u=new URL(req.url), db=env.MEDTELLS_DB;
  const base='https://medtells-marketing-protected.scoryell.workers.dev';
  const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
  const deny=()=>new Response('Owner session unavailable',{status:403,headers});
  const go=path=>new Response(null,{status:303,headers:{...headers,Location:base+path}});
  const valid=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
  const digest=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),b=>b.toString(16).padStart(2,'0')).join('');
  if(!owner||typeof owner!=='string'||u.origin!=='https://medtells-api-preview8c73.scoryell.workers.dev')return deny();
  if(u.pathname==='/marketing/authorize'&&req.method==='GET'){
    const challenge=u.searchParams.get('challenge');
    if(!valid(challenge))return deny();
    // Restart navigation at the staff origin so Strict staff cookies can participate.
    if(!u.searchParams.has('local')){
      const target='/marketing/authorize?local=1&amp;challenge='+challenge;
      return new Response('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url='+target+'"><a href="'+target+'">Continue to marketing</a>',
        {headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'"}});
    }
    const i=await allowedIdentity(req,env);
    if(!i)return go('/?access=separate#master-session');
    if(i.id!==owner||i.role!=='owner')return go('/?access=separate#master-identity');
    if(i.mustChange)return go('/?access=separate#master-password');
    if(!valid(i.sid))return go('/?access=separate#master-session-format');
    const code=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
    await db.prepare('CREATE TABLE IF NOT EXISTS marketing_owner_codes (digest TEXT PRIMARY KEY,challenge TEXT NOT NULL,session_hash TEXT NOT NULL,expires INTEGER NOT NULL)').run();
    await db.batch([
      db.prepare('DELETE FROM marketing_owner_codes WHERE expires<=unixepoch()'),
      db.prepare('INSERT INTO marketing_owner_codes VALUES(?,?,?,unixepoch()+60)').bind(await digest(code),challenge,await hash10(i.sid))
    ]);
    return go('/sso/finish?code='+code);
  }
  if(!['/marketing/redeem','/marketing/check'].includes(u.pathname)||req.method!=='POST'||req.headers.get('Content-Type')!=='application/json')return deny();
  const length=Number(req.headers.get('Content-Length'));
  if(!Number.isInteger(length)||length<1||length>512)return deny();
  const body=await req.json().catch(()=>null);
  if(!valid(body?.binding))return deny();
  const active=`session_hash IN (SELECT s.session_hash FROM master_password_sessions s JOIN master_password_accounts a ON a.username=s.username
    WHERE a.username=? AND a.role='owner' AND a.active=1 AND a.must_change=0 AND s.expires_at>?)`;
  // Both session cookies stay on their own origins. This reference can only check liveness.
  const ref='link:'+await digest(body.binding);
  const claim={aud:base,subject:await digest('marketing-owner:'+owner),role:'owner'};
  try{
    if(u.pathname==='/marketing/check'){
      const live=await db.prepare(`SELECT 1 FROM marketing_owner_codes WHERE digest=? AND expires>unixepoch() AND ${active}`).bind(ref,owner,now10()).first();
      return live?Response.json(claim,{headers}):deny();
    }
    if(!valid(body.code)||!valid(body.verifier))return deny();
    // Consume exactly once and tie the new reference to the original Master session.
    const row=await db.prepare(`UPDATE marketing_owner_codes SET digest=?,challenge='',expires=unixepoch()+900
      WHERE digest=? AND challenge=? AND expires>unixepoch() AND ${active} RETURNING digest`)
      .bind(ref,await digest(body.code),await digest(body.verifier),owner,now10()).first();
    return row?Response.json(claim,{headers}):deny();
  }catch{return deny()}
}
