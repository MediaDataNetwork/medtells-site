// Mount only at /marketing/authorize and /marketing/redeem on the staff Worker.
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
    const i=await allowedIdentity(req,env);
    if(!i||i.id!==owner||i.role!=='owner'||i.mustChange||!valid(i.sid))return go('/?access=separate');
    const code=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
    await db.prepare('CREATE TABLE IF NOT EXISTS marketing_owner_codes (digest TEXT PRIMARY KEY,challenge TEXT NOT NULL,session_hash TEXT NOT NULL,expires INTEGER NOT NULL)').run();
    await db.batch([
      db.prepare('DELETE FROM marketing_owner_codes WHERE expires<=unixepoch()'),
      db.prepare('INSERT INTO marketing_owner_codes VALUES(?,?,?,unixepoch()+60)').bind(await digest(code),challenge,await hash10(i.sid))
    ]);
    return go('/sso/finish?code='+code);
  }
  if(u.pathname!=='/marketing/redeem'||req.method!=='POST'||req.headers.get('Content-Type')!=='application/json'||Number(req.headers.get('Content-Length'))>512)return deny();
  const body=await req.json().catch(()=>null);
  if(!valid(body?.code)||!valid(body?.verifier))return deny();
  const row=await db.prepare(`DELETE FROM marketing_owner_codes WHERE digest=? AND challenge=? AND expires>unixepoch()
    AND session_hash IN (SELECT s.session_hash FROM master_password_sessions s JOIN master_password_accounts a ON a.username=s.username
    WHERE a.username=? AND a.role='owner' AND a.active=1 AND a.must_change=0 AND s.expires_at>?)
    RETURNING digest`).bind(await digest(body.code),await digest(body.verifier),owner,now10()).first();
  if(!row)return deny();
  return Response.json({aud:base,subject:await digest('marketing-owner:'+owner),role:'owner'},{headers});
}
