export const channels=['Facebook','Instagram','LinkedIn','YouTube','TikTok'];
const sizes=[5000,2200,3000,5000,4000];
export function account(env,brand,channel){
  if(!Number.isInteger(brand)||brand<0||brand>4||!channels.includes(channel))return null;
  if(channel==='TikTok')return {id:'Manual • TikTok',manual:true};
  try{
    const raw=env['SOCIAL_'+brand+'_'+channel.toUpperCase()].trim();
    // Only MEDTells has a pinned Facebook destination. Accept a direct Page token here.
    const direct=brand===0&&channel==='Facebook'&&/^EAA[A-Za-z0-9_-]{40,2048}$/.test(raw);
    const a=direct?{id:'1533072333220260',token:raw,direct:true}:JSON.parse(raw);
    if(typeof a?.token!=='string'||!a.token.trim()||a.token.includes('PASTE_TOKEN_HERE'))return null;
    if(typeof a.id!=='string'||!a.id||typeof a.token!=='string'||!a.token)return null;
    // Meta Business Suite Page ID, distinct from the public profile URL.
    if(channel==='Facebook' && (brand===0)!==(a.id==='1533072333220260'))return null;
    if(channel==='LinkedIn'?!/^urn:li:(organization|person):[\w-]+$/.test(a.id):
      channel==='YouTube'?!/^UC[\w-]{22}$/.test(a.id):!/^\d+$/.test(a.id))return null;
    if(['Instagram','YouTube'].includes(channel)&&!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(a.mediaHost||''))return null;
    return a;
  }catch{return null}
}
export function valid(c,a,media){
  if(!a||c.status!=='Approved'||typeof media!=='string'||c.content.length>sizes[channels.indexOf(c.channel)])return false;
  if(c.channel==='YouTube'&&(c.title.length>100||/[<>]/.test(c.title+c.content)||new TextEncoder().encode(c.content).length>5000))return false;
  if(!['YouTube','Instagram'].includes(c.channel))return !media;
  const ext=c.channel==='Instagram'?'jpg':'mp4';
  return media.startsWith('https://'+a.mediaHost+'/')&&/^[a-zA-Z0-9_/-]{0,150}[a-f0-9]{64}$/.test(media.split('/').slice(3).join('/').slice(0,-4))&&media.endsWith('.'+ext);
}
async function send(url,opt={}){
  const r=await fetch(url,{...opt,redirect:'error',signal:AbortSignal.timeout(25000)});
  if(!r.ok)throw Error('Provider or media error');
  return r;
}
async function file(url,type){
  const r=await send(url);
  const length=Number(r.headers.get('content-length'));
  if(r.headers.get('content-type')?.split(';')[0]!==type||!Number.isSafeInteger(length)||length<1||length>24*1024*1024)throw Error();
  const bytes=new Uint8Array(length);
  let offset=0;
  for await(const chunk of r.body){bytes.set(chunk,offset);offset+=chunk.length}
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(offset!==length||!url.endsWith(hash+url.slice(-4)))throw Error();
  return bytes;
}
export async function deliver(c,a,media){
  if(!valid(c,a,media)||a.manual)throw Error();
  const auth={Authorization:'Bearer '+a.token};
  const form=async(url,data)=> (await send(url,{method:'POST',headers:auth,body:new URLSearchParams(data)})).json();
  const meta='https://graph.facebook.com/v24.0/'+a.id;
  let receipt,state='Posted';
  if(c.channel==='Facebook'){
    if(a.direct){
      const page=await (await send('https://graph.facebook.com/v24.0/me?fields=id',{headers:auth})).json();
      if(page.id!==a.id)throw Error('Page mismatch');
    }
    receipt=(await form(meta+'/feed',{message:c.content})).id;
  }else if(c.channel==='LinkedIn'){
    const res=await send('https://api.linkedin.com/rest/posts',{method:'POST',headers:{...auth,'LinkedIn-Version':a.version||'202611','X-Restli-Protocol-Version':'2.0.0','Content-Type':'application/json'},body:JSON.stringify({author:a.id,commentary:c.content,visibility:'PUBLIC',distribution:{feedDistribution:'MAIN_FEED',targetEntities:[],thirdPartyDistributionChannels:[]},lifecycleState:'PUBLISHED'})});
    receipt=res.headers.get('x-restli-id');
  }else if(c.channel==='Instagram'){
    await file(media,'image/jpeg');
    const container=(await form(meta+'/media',{image_url:media,caption:c.content})).id;
    if(!/^\d+$/.test(container))throw Error();
    for(let i=0;i<5;i++){
      const status=await (await send('https://graph.facebook.com/v24.0/'+container+'?fields=status_code',{headers:auth})).json();
      if(status.status_code==='FINISHED')break;
      if(status.status_code!=='IN_PROGRESS'||i===4)throw Error();
      await new Promise(resolve=>setTimeout(resolve,3000));
    }
    receipt=(await form(meta+'/media_publish',{creation_id:container})).id;
  }else if(c.channel==='YouTube'){
    const info=await (await send('https://www.googleapis.com/youtube/v3/channels?part=id&mine=true',{headers:auth})).json();
    if(info.items?.length!==1||info.items[0].id!==a.id)throw Error();
    const video=await file(media,'video/mp4');
    const init=await send('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',{method:'POST',headers:{...auth,'Content-Type':'application/json','X-Upload-Content-Type':'video/mp4','X-Upload-Content-Length':String(video.length)},body:JSON.stringify({snippet:{title:c.title,description:c.content},status:{privacyStatus:'public'}})});
    const location=new URL(init.headers.get('location'));
    if(!['https://www.googleapis.com','https://youtube.googleapis.com'].includes(location.origin)||!location.pathname.startsWith('/upload/youtube/'))throw Error();
    const result=await (await send(location.href,{method:'PUT',headers:{...auth,'Content-Type':'video/mp4'},body:video})).json();
    receipt=result.id;state='Accepted';
  }
  if(typeof receipt!=='string'||!/^[-\w.:]{1,200}$/.test(receipt))throw Error();
  return {receipt,state};
}
