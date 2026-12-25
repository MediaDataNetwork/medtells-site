const encoder=new TextEncoder();
export async function stripeTestRequest(env,path,params,fetcher=fetch){
 if(env.CUSTOMER_SANDBOX_BILLING!=='enabled'||!/^sk_test_/.test(env.STRIPE_TEST_SECRET||''))throw Error('Sandbox billing unavailable');
 if(!['/v1/checkout/sessions','/v1/billing_portal/sessions'].includes(path))throw Error('Unsupported Stripe operation');
 const r=await fetcher('https://api.stripe.com'+path,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+env.STRIPE_TEST_SECRET,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params)});
 if(!r.ok)throw Error('Sandbox billing provider rejected request');
 const result=await r.json();
 if(result.livemode!==false)throw Error('Non-test provider response');
 return result;
}
export async function verifyStripeEvent(raw,signature,secret,now=Math.floor(Date.now()/1000)){
 if(typeof raw!=='string'||raw.length>262144||!secret?.startsWith('whsec_'))throw Error('Invalid webhook');
 const fields=(signature||'').split(',').map(x=>x.split('='));
 const stamps=fields.filter(x=>x[0]==='t');
 const t=stamps[0]?.[1];
 if(stamps.length!==1||!/^\d+$/.test(t||'')||Math.abs(now-Number(t))>300)throw Error('Invalid webhook timestamp');
 const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 let valid=false;
 for(const [,hex] of fields.filter(x=>x[0]==='v1')){
  if(!/^[a-f0-9]{64}$/i.test(hex||''))continue;
  const bytes=Uint8Array.from(hex.match(/../g),x=>parseInt(x,16));
  if(await crypto.subtle.verify('HMAC',key,bytes,encoder.encode(t+'.'+raw)))valid=true;
 }
 if(!valid)throw Error('Invalid webhook signature');
 const event=JSON.parse(raw);
 if(event.livemode!==false||typeof event.id!=='string'||!Number.isSafeInteger(event.created))throw Error('Invalid test event');
 return event;
}
