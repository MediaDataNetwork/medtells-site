// No access to D1, Drive, request text or report data. The owner route is disabled unless explicitly activated.
// Public fixed prompts only; Developer API key stays server-side.
const topics=new Map([
  ['campaign-autism-donations','Draft three public awareness posts for the proposed Autism 360 family sponsorship initiative. Focus on education, caregiver resources, immersive VR educational experiences and Autism 360 TV educational programming for families, educators and support staff. Do not assert hardware compatibility, availability or therapeutic benefits. Use learn-more calls to action only. Do not assert nonprofit status, tax deductibility, verified payment links, funding allocations, prices, clinical outcomes or personal stories. Require executive review before publication.'],
  ['campaign-medtells','Draft a public-facing MEDTells healthcare technology campaign outline for Monday, Wednesday and Friday. Focus on autism education and clinic engagement. Do not invent clinical outcomes, prices, endorsements or capabilities. Include suggested channels, copy and calls to action for executive review.'],
  ['campaign-giganzo','Draft a three-post public marketing campaign outline for GIGANZO Senior 360. Focus on senior engagement and accessibility. Do not invent features, prices or health outcomes.'],
  ['campaign-greenbridge','Draft a three-post public marketing campaign outline for GreenBridge Mobile wireless services. Do not invent prices, coverage or plan terms.'],
  ['campaign-book','Draft a three-post author marketing campaign outline for StevenCoryell.com. Do not invent book titles, reviews or biographical claims.'],
  ['campaign-mdn','Draft a three-post public marketing campaign outline for Media Data Network business AI services. Do not invent prices, guarantees or customer results.'],
  ['audience','Suggest ethical public business audience segments and research methods for healthcare technology, senior services, wireless, books and business AI. Do not identify individuals or infer sensitive traits.'],
  ['outline','Give a five-item checklist for a business demonstration using only fictional examples.'],
  ['review','List five questions to review public marketing copy for unsupported claims.']
]);
export async function publicGeminiDraft(topic,{apiKey,model,enabled},request=(url,options)=>globalThis.fetch(url,options)){
  if(enabled!==true||!topics.has(topic)||!apiKey||!/^gemini-[a-z0-9.-]+$/.test(model||''))throw Error('Gemini is disabled or unavailable');
  const call=async(url,body)=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),25000);
    let r;
    try{
      const options={method:body?'POST':'GET',headers:{'x-goog-api-key':apiKey.trim(),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,redirect:'manual',signal:controller.signal};
      for(let hop=0;hop<3;hop++){
        r=await request(url,options);
        if(![301,302,303,307,308].includes(r.status))break;
        const location=r.headers.get('location');
        let next;try{next=new URL(location||'',url);}catch{}
        if(!location||!next||next.origin!=='https://generativelanguage.googleapis.com'||next.username||next.password||next.search||next.hash||!/^\/v1(?:beta)?\/models\/gemini-[a-z0-9.-]+:generateContent$/.test(next.pathname)||next.href===url||hop===2||r.status===303){
          const e=new Error('Redirect blocked');e.stage='Google redirect HTTP '+r.status+' blocked (destination not approved or redirect loop)';throw e;
        }
        url=next.href;
      }
    }
    catch(cause){if(cause?.stage)throw cause;const e=new Error('Gemini transport failed');e.stage=controller.signal.aborted?'Request timeout':/illegal invocation/i.test(cause?.message||'')?'Fetch invocation failed':cause?.name==='TypeError'?'Fetch transport TypeError: '+(/invalid header|header value|byte.?string|latin.?1/i.test(cause.message||'')?'invalid header encoding':/network|connection|connect|dns|socket|tls/i.test(cause.message||'')?'network connection failure':/redirect/i.test(cause.message||'')?'unexpected redirect':/fetch failed/i.test(cause.message||'')?'fetch failed':/signal|abort/i.test(cause.message||'')?'abort signal error':/not a function/i.test(cause.message||'')?'function unavailable':/invalid|unsupported/i.test(cause.message||'')?'invalid request option':'unclassified runtime error'):'Fetch transport failure';throw e;}
    finally{clearTimeout(timer);}
    if(!r.ok){
      const e=new Error('Google Gemini API returned HTTP '+r.status);e.googleStatus=r.status;
      try{const data=await r.json();const msg=data?.error?.message;if(typeof msg==='string'){e.googleDetail=msg.replaceAll(apiKey.trim(),'[redacted]').replace(/AIza[\w-]+/g,'[redacted]').replace(/https?:\/\/\S+/g,'[url]').replace(/[\r\n]/g,' ').slice(0,400);}}catch{}
      throw e;
    }
    try{return await r.json();}catch{const e=new Error('Invalid response');e.stage='Google response JSON parsing failed';throw e;}
  };
  const payload={contents:[{role:'user',parts:[{text:topics.get(topic)}]}],generationConfig:{maxOutputTokens:2048}};
  let result;
  try{result=await call('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',payload);}
  catch(e){
    if(e.googleStatus!==404)throw e;
    let catalog;
    try{catalog=await call('https://generativelanguage.googleapis.com/v1beta/models');}
    catch(cause){const err=new Error('Model catalog unavailable');err.stage='Generation HTTP 404; model catalog '+(cause.googleStatus?'HTTP '+cause.googleStatus:cause.stage||'unavailable');throw err;}
    const names=(Array.isArray(catalog.models)?catalog.models:[]).filter(m=>m.supportedGenerationMethods?.includes('generateContent')&&/^models\/gemini-[a-z0-9.-]+$/.test(m.name)).map(m=>m.name.slice(7));
    if(!names.includes(model)){const err=new Error('Model availability');err.stage='Configured model not listed; available generation models: '+(names.slice(0,15).join(', ')||'none');throw err;}
    try{result=await call('https://generativelanguage.googleapis.com/v1/models/'+model+':generateContent',{contents:payload.contents,generationConfig:{maxOutputTokens:2048}});}
    catch(cause){const err=new Error('Generation unavailable');err.stage='Model listed; v1beta generation HTTP 404; v1 generation '+(cause.googleStatus?'HTTP '+cause.googleStatus+(cause.googleDetail?' — '+cause.googleDetail:''):cause.stage||'unavailable')+(e.googleDetail?' | beta: '+e.googleDetail:'');throw err;}
  }
  const answer=result.candidates?.[0];
  const text=answer?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join('').trim();
  if(!text||answer.finishReason!=='STOP'){const e=new Error('Gemini did not return a complete draft');e.finishReason=['STOP','MAX_TOKENS','SAFETY','RECITATION','OTHER','BLOCKLIST','PROHIBITED_CONTENT','SPII','MALFORMED_FUNCTION_CALL'].includes(answer?.finishReason)?answer.finishReason:'UNKNOWN';throw e;}
  return text;
}

// Only allow fixed nonclinical requests. Never accept free text or report content.
export async function geminiAction(req,env,user,origin){
  const result=(message,status)=>new Response(message,{status,headers:{'Content-Type':'text/plain;charset=utf-8','Cache-Control':'private,no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}});
  if(user?.kind!=='master-owner-v1')return result('Sign in through Master Controller as the verified owner.',403);
  if(req.method!=='POST'||req.headers.get('Origin')!==origin)return result('Invalid request origin or method.',403);
  if(req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/x-www-form-urlencoded')return result('Unsupported request format.',415);
  const reader=req.body?.getReader();
  if(!reader)return result('Missing task',400);
  let size=0,body='';
  const decoder=new TextDecoder();
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>64){await reader.cancel();return result('Task too large',413);}
      body+=decoder.decode(value,{stream:true});
    }
    body+=decoder.decode();
  }catch{return result('Invalid task body',400);}
  const missing=[];
  if(env.GEMINI_PUBLIC_TASKS!=='approved')missing.push('GEMINI_PUBLIC_TASKS must be approved');
  if(!env.GEMINI_API_KEY)missing.push('GEMINI_API_KEY missing');
  if(!env.GEMINI_MODEL)missing.push('GEMINI_MODEL missing');
  else if(!/^gemini-[a-z0-9.-]+$/.test(env.GEMINI_MODEL))missing.push('GEMINI_MODEL invalid');
  if(missing.length){console.warn('Gemini configuration: '+missing.join('; '));return result('API disabled: '+missing.join('; '),503);}
  const match=/^topic=(outline|review|audience|campaign-autism-donations|campaign-medtells|campaign-giganzo|campaign-greenbridge|campaign-book|campaign-mdn)$/.exec(body);
  if(!match)return result('Unknown task',400);
  if(!env.LIMIT||!(await env.LIMIT.limit({key:'executive-model'})).success)return result('Busy',429);
  try{return result(await publicGeminiDraft(match[1],{apiKey:env.GEMINI_API_KEY,model:env.GEMINI_MODEL,enabled:true}),200)}
  catch(e){const status=e?.googleStatus;const reason=Number.isInteger(status)&&status>=400&&status<=599?'Google Gemini API HTTP '+status:e?.stage?e.stage:e?.finishReason?'Incomplete generation: '+e.finishReason:e?.name==='TimeoutError'||e?.name==='AbortError'?'Google request timed out':'Google request or response processing failed';console.warn('Gemini generation: '+reason);return result(reason,503)}
}
