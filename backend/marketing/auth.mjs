import {generateRegistrationOptions,generateAuthenticationOptions,verifyRegistrationResponse,verifyAuthenticationResponse} from '@simplewebauthn/server';
import {Buffer} from 'node:buffer';
export const origin='https://medtells-marketing-protected.scoryell.workers.dev';
const rpID=new URL(origin).hostname;
const random=()=>Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
const hash=async text=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))).toString('hex');
const cookie=(name,value,age)=>'__Host-mt_'+name+'='+value+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+age;
async function digest(req,name){
  const entry=(req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('__Host-mt_'+name+'='));
  return entry?hash(entry.split('=')[1]):'';
}
const json=(body,status=200,c='')=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(c?{'Set-Cookie':c}:{})}});
export async function executive(req,db){
  const d=await digest(req,'session');
  return d&&db.prepare("SELECT fingerprint,s.key_id,CASE WHEN k.public_key='master-owner-v1' THEN 'master-owner-v1' ELSE 'direct' END AS kind FROM marketing_sessions s JOIN marketing_keys k ON k.id=s.key_id WHERE s.digest=? AND s.expires>unixepoch() AND k.role='executive'").bind(d).first();
}
export async function auth(req,env,path){
  const db=env.DB,deny=()=>json({error:'Not authorized'},403);
  if(req.method!=='POST'||req.headers.get('Origin')!==origin||req.headers.get('Content-Type')!=='application/json')return deny();
  if(path==='/auth/logout'){
    await db.prepare('DELETE FROM marketing_sessions WHERE digest=?').bind(await digest(req,'session')).run();
    return json({},200,cookie('session','',0));
  }
  // Only server-issued 256-bit random passwords. Never accept a user-selected registration secret.
  if(path==='/auth/password/request'||path==='/auth/password/login'){
    if(!env.LIMIT||!(await env.LIMIT.limit({key:'password:'+ (req.headers.get('CF-Connecting-IP')||'unknown')})).success)return json({},429);
    if(Number(req.headers.get('Content-Length')||Infinity)>256)return deny();
    try{
      const enroll=path.endsWith('/request');
      const password=enroll?random():(await req.json()).password;
      if(typeof password!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(password))return deny();
      const id='pw:'+await hash('marketing-password-v1:'+password);
      if(enroll){
        const fingerprint=(await hash('request:'+id)).slice(0,32);
        await db.batch([
          db.prepare("DELETE FROM marketing_keys WHERE role='pending' AND created<unixepoch()-86400"),
          db.prepare("INSERT INTO marketing_keys(id,public_key,counter,fingerprint,created) VALUES(?,'password-v1',0,?,unixepoch())").bind(id,fingerprint)
        ]);
        return json({password,fingerprint});
      }
      const key=await db.prepare("SELECT fingerprint FROM marketing_keys WHERE id=? AND public_key='password-v1' AND role='executive'").bind(id).first();
      if(!key)return deny();
      const token=random();
      await db.batch([db.prepare('DELETE FROM marketing_sessions WHERE expires<=unixepoch()'),
        db.prepare('INSERT INTO marketing_sessions VALUES(?,?,unixepoch()+3600)').bind(await hash(token),id),
        db.prepare("INSERT INTO marketing_events(fingerprint,action) VALUES(?,'password-login')").bind(key.fingerprint)]);
      return json({},200,cookie('session',token,3600));
    }catch{return deny()}
  }
  const match=/^\/auth\/(register|login)\/(begin|finish)$/.exec(path);
  if(!match)return deny();
  const [,purpose,stage]=match;
  if(env.LIMIT && !(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})).success)return json({},429);
  const register=purpose==='register';
  if(stage==='begin'){
    const nonce=random();
    const opts=register?await generateRegistrationOptions({rpName:'MEDTells Marketing',rpID,userName:'Executive '+nonce.slice(0,6),attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}}):await generateAuthenticationOptions({rpID,userVerification:'required'});
    await db.batch([db.prepare('DELETE FROM marketing_challenges WHERE expires<=unixepoch()'),db.prepare('DELETE FROM marketing_sessions WHERE expires<=unixepoch()'),
      db.prepare("DELETE FROM marketing_keys WHERE role='pending' AND created<unixepoch()-86400"),
      db.prepare('INSERT INTO marketing_challenges VALUES(?,?,?,unixepoch()+180)').bind(await hash(nonce),opts.challenge,purpose)]);
    return json(opts,200,cookie('challenge',nonce,180));
  }
  const n=Number(req.headers.get('Content-Length'));
  if(!n||n>65536)return deny();
  const row=await db.prepare('DELETE FROM marketing_challenges WHERE digest=? AND purpose=? AND expires>unixepoch() RETURNING challenge').bind(await digest(req,'challenge'),purpose).first();
  if(!row)return deny();
  try{
    const response=await req.json();
    const opts={response,expectedChallenge:row.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true};
    if(register){
      const result=await verifyRegistrationResponse(opts);
      if(!result.verified)return deny();
      const {id,publicKey,counter}=result.registrationInfo.credential;
      const pk=Buffer.from(publicKey).toString('base64url'),fingerprint=(await hash(id+'.'+pk)).slice(0,32);
      await db.prepare('INSERT INTO marketing_keys(id,public_key,counter,fingerprint,created) VALUES(?,?,?,?,unixepoch())').bind(id,pk,counter,fingerprint).run();
      return json({fingerprint});
    }
    const key=await db.prepare("SELECT * FROM marketing_keys WHERE id=? AND role='executive'").bind(response.id).first();
    if(!key||key.id.startsWith("pw:"))return deny();
    const result=await verifyAuthenticationResponse({...opts,credential:{id:key.id,publicKey:Buffer.from(key.public_key,'base64url'),counter:key.counter}});
    if(!result.verified)return deny();
    const ok=await db.prepare("UPDATE marketing_keys SET counter=? WHERE id=? AND role='executive' AND counter=?").bind(result.authenticationInfo.newCounter,key.id,key.counter).run();
    if(ok.meta.changes!==1)return deny();
    const token=random();
    await db.batch([db.prepare('INSERT INTO marketing_sessions VALUES(?,?,unixepoch()+3600)').bind(await hash(token),key.id),
      db.prepare("INSERT INTO marketing_events(fingerprint,action) VALUES(?,'login')").bind(key.fingerprint)]);
    return json({},200,cookie('session',token,3600));
  }catch{return deny()}
}
