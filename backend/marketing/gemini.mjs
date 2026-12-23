// No access to D1, Drive, request text or report data. The owner route is disabled unless explicitly activated.
// Cloud identity is a dedicated MEDTells runtime identity. Never accept caller-supplied destinations.
const project='medtells-hq-1797412903';
const topics=new Map([
  ['campaign-medtells','Draft a public-facing MEDTells healthcare technology campaign outline for Monday, Wednesday and Friday. Focus on autism education and clinic engagement. Do not invent clinical outcomes, prices, endorsements or capabilities. Include suggested channels, copy and calls to action for executive review.'],
  ['campaign-giganzo','Draft a three-post public marketing campaign outline for GIGANZO Senior 360. Focus on senior engagement and accessibility. Do not invent features, prices or health outcomes.'],
  ['campaign-greenbridge','Draft a three-post public marketing campaign outline for GreenBridge Mobile wireless services. Do not invent prices, coverage or plan terms.'],
  ['campaign-book','Draft a three-post author marketing campaign outline for StevenCoryell.com. Do not invent book titles, reviews or biographical claims.'],
  ['campaign-mdn','Draft a three-post public marketing campaign outline for Media Data Network business AI services. Do not invent prices, guarantees or customer results.'],
  ['audience','Suggest ethical public business audience segments and research methods for healthcare technology, senior services, wireless, books and business AI. Do not identify individuals or infer sensitive traits.'],
  ['outline','Give a five-item checklist for a business demonstration using only fictional examples.'],
  ['review','List five questions to review public marketing copy for unsupported claims.']
]);
export async function publicGeminiDraft(topic,{token,model,enabled},request=fetch){
  if(enabled!==true||!topics.has(topic)||!token||!/^gemini-[a-z0-9.-]+$/.test(model||''))throw Error('Gemini is disabled or unavailable');
  const call=async(url,body)=>{
    const r=await request(url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error('Google request unavailable');
    return r.json();
  };
  const billing=await call('https://cloudbilling.googleapis.com/v1/projects/'+project+'/billingInfo');
  if(billing.projectId!==project||billing.billingEnabled!==true)throw Error('Project billing not verified');
  const result=await call('https://aiplatform.googleapis.com/v1/projects/'+project+'/locations/global/publishers/google/models/'+model+':generateContent',{
    contents:[{role:'user',parts:[{text:topics.get(topic)}]}],generationConfig:{maxOutputTokens:600}});
  const answer=result.candidates?.[0];
  const text=answer?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join('').trim();
  if(!text||answer.finishReason!=='STOP')throw Error('No complete draft');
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
  if(env.GEMINI_PUBLIC_TASKS!=='approved'||!env.VERTEX_ACCESS_TOKEN||!env.GEMINI_MODEL)return result('API disabled',503);
  const match=/^topic=(outline|review|audience|campaign-medtells|campaign-giganzo|campaign-greenbridge|campaign-book|campaign-mdn)$/.exec(body);
  if(!match)return result('Unknown task',400);
  if(!env.LIMIT||!(await env.LIMIT.limit({key:'executive-model'})).success)return result('Busy',429);
  try{return result(await publicGeminiDraft(match[1],{token:env.VERTEX_ACCESS_TOKEN,model:env.GEMINI_MODEL,enabled:true}),200)}
  catch{return result('Gemini unavailable. Check the MEDTells billing status and runtime authorization.',503)}
}
