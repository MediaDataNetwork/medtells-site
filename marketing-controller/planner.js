'use strict';

const businesses=[['MEDTells','Autism services, clinic acquisition and healthcare integration','https://medtells.com'],['GIGANZO','Senior 360 customer acquisition','https://giganzo.com'],['GreenBridge Mobile','Wireless subscriptions and GREEN wrAPP','https://greenbridgemobile.com'],['StevenCoryell.com','The Relationship Entrepreneur book sales','https://stevencoryell.com'],['Media Data Network','Commercial AI business solutions','https://mediadatanetwork.com']];const $=id=>document.getElementById(id);
const key='medtellsMarketingV1', fields=['title','channel','date','content'], totals=['visits','leads','sales','revenue'];
let db={campaigns:[],performance:{}},brand=0,editing=null,timer,revision=0;
const shared=document.body.dataset.storage==='d1';
function notify(message){
  clearTimeout(timer);
  $('feedback').textContent=message;
  timer=setTimeout(()=>$('feedback').textContent='',3500);
}
function validate(d){
  const ids=new Set(),validBrand=i=>Number.isInteger(i)&&i>=0&&i<businesses.length;
  if(!d||!Array.isArray(d.campaigns)||!d.performance||typeof d.performance!=='object'||Array.isArray(d.performance))throw Error();
  for(const c of d.campaigns){
    if(!validBrand(c.brand)||typeof c.id!=='string'||!c.id||ids.has(c.id)||!fields.every(k=>typeof c[k]==='string'&&c[k].trim())||
      !['Approved','Draft'].includes(c.status)||!/^\d{4}-\d\d-\d\d$/.test(c.date)||new Date(c.date).toISOString().slice(0,10)!==c.date||
      !Array.from($('channel').options).some(o=>o.value===c.channel))throw Error();
    ids.add(c.id);
  }
  for(const [k,p] of Object.entries(d.performance)){
    if(!validBrand(+k)||String(+k)!==k||!totals.every(f=>Number.isFinite(p[f])&&p[f]>=0&&(f==='revenue'||Number.isInteger(p[f]))))throw Error();
  }
  if(d.products!==undefined&&(!Array.isArray(d.products)||d.products.some(p=>!validProduct(p))||new Set(d.products.map(p=>p.id)).size!==d.products.length))throw Error();
  return d;
}
async function save(next,message,reset=false){
  document.querySelector('main').inert=true;
  try{
    validate(next);
    const data=JSON.stringify(next);
    if(new Blob([data]).size>1000000)throw Error();
    if(shared){
      const res=await fetch('/api/planner',{method:'PUT',headers:{'Content-Type':'application/json','If-Match':String(revision)},body:data,redirect:'error'});
      if(!res.ok)throw Error();
      revision=(await res.json()).revision;
    }else localStorage.setItem(key,data);
    db=next;
    if(reset)clearEditor();
    render();notify(message);if(shared)window.refreshDelivery?.();
  }catch{
    alert('Save failed. Check your inputs and storage. If another session made changes, copy your draft before reloading.');
  }finally{document.querySelector('main').inert=false}
}
function el(tag,text,parent){
  const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;
}
function button(label,parent,action){
  const b=el('button',label,parent);b.type='button';b.onclick=action;return b;
}
function clearEditor(){
  editing=null;$('form').reset();$('editor').textContent='Campaign creator';
  const day=shared?new Date(new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'})+'T12:00'):new Date();
  while(![1,3,5].includes(day.getDay()))day.setDate(day.getDate()+1);
  $('date').value=[day.getFullYear(),day.getMonth()+1,day.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
}
function render(){
  renderProducts();
  if(shared)window.showDelivery?.();
  $('brands').replaceChildren();
  businesses.forEach(([name],i)=>{
    const b=button(name,$('brands'),()=>{
      if(i===brand)return;
      if(($('content').value||$('title').value)&&!confirm('Discard unsaved campaign edits?'))return;
      if(!productForm.hidden&&!confirm('Discard unsaved product changes?'))return;
      closeProduct();brand=i;clearEditor();render();
    });
    b.setAttribute('aria-pressed',String(brand===i));
    if(brand===i)b.className='active';
  });
  [$('brandTitle').textContent,$('goal').textContent]=businesses[brand];
  const cs=db.campaigns.filter(c=>c.brand===brand),p=db.performance[brand]||{};
  $('metrics').replaceChildren();
  for(const [k,v] of [['Drafts',cs.filter(c=>c.status==='Draft').length],['Approved',cs.filter(c=>c.status==='Approved').length],['Leads',p.leads??'—'],['Sales',p.sales??'—'],['Revenue',p.revenue?.toLocaleString('en-US',{style:'currency',currency:'USD'})??'—'],['Visits to leads',p.visits?(100*p.leads/p.visits).toFixed(1)+'%':'—']]){
    const n=el('div','',$('metrics'));n.className='metric';el('small',k,n);el('b',v,n);
  }
  totals.forEach(k=>$(k).value=p[k]??'');
  $('queue').replaceChildren();
  if(!cs.length)el('p','No campaigns planned for '+businesses[brand][0]+'. Save a draft to start the calendar.',$('queue')).className='empty';
  for(const c of cs.sort((a,b)=>a.date.localeCompare(b.date))){
    const n=el('article','',$('queue'));
    el('strong',c.title,n);
    el('p',new Date(c.date+'T12:00').toLocaleDateString('en-US',{dateStyle:'full'})+' · '+c.channel+' · '+c.status+(c.suggestedTime?' · Suggested '+c.suggestedTime+' PT':''),n);
    el('p',c.content,n);
    button('Edit',n,()=>{
      if(($('title').value||$('content').value)&&!confirm('Discard unsaved campaign edits?'))return;
      editing=c.id;fields.forEach(k=>$(k).value=c[k]);
      $('editor').textContent='Edit campaign • Saves as draft';$('title').focus();
    }).className='secondary';
    button(c.status==='Approved'?'Revoke approval':'Approve',n,()=>{
      const status=c.status==='Draft'?'Approved':'Draft';
      save({...db,campaigns:db.campaigns.map(x=>x.id===c.id?{...x,status}:x)},status+' • No messages sent');
    });
    if(shared&&c.status==='Approved')window.offerDelivery?.(n,c);
    button('Delete',n,()=>{
      if(confirm('Delete this campaign?'))save({...db,campaigns:db.campaigns.filter(x=>x.id!==c.id)},'Campaign deleted',editing===c.id);
    }).className='secondary';
  }
}
$('form').onsubmit=e=>{
  e.preventDefault();
  const c={...db.campaigns.find(x=>x.id===editing),id:editing||crypto.randomUUID(),brand,status:'Draft'};
  fields.forEach(k=>c[k]=$(k).value.trim());
  if(!c.title||!c.content)return notify('Enter a campaign title and content.');
  save({...db,campaigns:[...db.campaigns.filter(x=>x.id!==c.id),c]},'Draft saved',true);
};
$('cancel').onclick=clearEditor;
$('template').onclick=()=>{
  if(($('title').value||$('content').value)&&!confirm('Replace the title and campaign copy?'))return;
  const [name,,url]=businesses[brand];
  const [title,body]=[
    ['From referral to first visit','Who follows up after a referral? Explore how MEDTells helps clinics and autism service providers coordinate the next step.'],
    ['Explore Senior 360','Looking for a new activity to share with family? Discover Senior 360 from GIGANZO.'],
    ['Find a wireless plan for your family','Compare GreenBridge Mobile plans and explore GREEN wrAPP for your family.'],
    ['The Relationship Entrepreneur™','Which relationship deserves a follow-up this week? Explore Steven Coryell’s interactive business book.'],
    ['Where could AI save your team time?','Choose one repetitive task and talk with Media Data Network about an AI solution for your business.']
  ][brand];
  $('title').value=title;
  $('content').value=($('channel').value==='Email'?'Subject: '+title+'\n\n':'')+body+'\n\n'+url;
};
$('performance').onsubmit=e=>{
  e.preventDefault();
  const p=Object.fromEntries(totals.map(k=>[k,Number($(k).value)]));
  save({...db,performance:{...db.performance,[brand]:p}},'Totals saved');
};
function download(name,data,type){
  const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
  a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
}
$('export').onclick=()=>download('medtells-marketing-backup.json',JSON.stringify(db,null,2),'application/json');
function csv(v){
  v=String(v);if(/^\s*[=+@-]|^[\t\r\n]/.test(v))v="'"+v;
  return '"'+v.replaceAll('"','""')+'"';
}
$('approved').onclick=()=>{
  const rows=db.campaigns.filter(c=>c.status==='Approved').map(c=>[businesses[c.brand][0],c.title,c.channel,c.date,c.suggestedTime||'',c.content]);
  download('approved-campaigns.csv',[['Business','Title','Channel','Date','Suggested time PT','Content'],...rows].map(r=>r.map(csv).join(',')).join('\r\n'),'text/csv');
};
$('restore').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  try{
    if(file.size>1000000)throw Error();
    const d=validate(JSON.parse(await file.text()));
    if(confirm('Replace all five workspaces with this backup? Existing products, drafts and totals will be replaced. Imported campaigns return to Draft.')){
      d.campaigns.forEach(c=>c.status='Draft');await save(d,'Backup restored',true);if(db===d)closeProduct();
    }
  }catch{alert('Invalid backup or file larger than 1 MB. Nothing changed.')}
};
async function init(){
  if(shared)window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
  if(shared) $("logout").onclick=async()=>{try{const r=await fetch("/auth/logout",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});if(!r.ok)throw Error();location.replace("/")}catch{alert("Sign-out failed. Retry before leaving this device.")}};
  const main=document.querySelector('main');main.inert=true;
  try{
    if(shared){
      const res=await fetch('/api/planner',{cache:'no-store',redirect:'error'});
      if(!res.ok)throw Error();
      const state=await res.json();db=validate(state.data);revision=state.revision;
      $('mode').textContent='Executive workspace • Shared storage';
      $('notice').textContent='Approval alone never sends a post. Use Review delivery to authorize a specific destination and time. Do not enter patient information, passwords or contact lists.';
    }else{
      const raw=localStorage.getItem(key);if(raw)db=validate(JSON.parse(raw));
    }
    clearEditor();render();main.inert=false;if(shared)window.refreshDelivery?.();
  }catch{main.textContent='Workspace unavailable. Check your sign-in or browser storage and reload. No data has been replaced.'}
}
const catalog=el('section','',document.querySelector('main'));
document.querySelector('.panes').before(catalog);
const heading=el('h2','',catalog);
el('small','Use public sales copy only. Each campaign gets a separate copy of the offer.',catalog);
const add=button('+ Add product',el('div','',catalog),()=>openProduct());
const productForm=el('form','',catalog), inputs={};
const subtitle=el('h3','',productForm);
const grid=el('div','',productForm);
grid.className='grid';
let productId;
for(const [key,label,max] of [
  ['name','Product or service name',120],['audience','Target audience (optional)',150],
  ['price','Price or offer (optional)',80],['action','Call to action',80],
  ['url','Landing page (https://)',1000],['benefit','What does the customer get?',1500]
]){
  const parent=el('label',label,['url','benefit'].includes(key)?productForm:grid);
  const input=inputs[key]=el(key==='benefit'?'textarea':'input','',parent);
  input.maxLength=max;
  input.required=!['price','audience'].includes(key);
  if(key==='url')input.type='url';
  input.oninput=()=>input.setCustomValidity('');
}
el('button','Save product',productForm).type='submit';
button('Cancel',productForm,closeProduct).className='secondary';
const list=el('div','',catalog);
function closeProduct(){
  productId=null;add.hidden=false;productForm.hidden=true;
}
function openProduct(p){
  if(!productForm.hidden&&!confirm('Discard unsaved product changes?'))return;
  productId=p?.id;
  subtitle.textContent=(p?.id?'Edit product for ':'Add product for ')+businesses[brand][0];
  for(const [k,input] of Object.entries(inputs)){
    input.setCustomValidity('');
    input.value=p?.[k]??({url:businesses[brand][2],action:'Learn more'}[k]||'');
  }
  add.hidden=true;productForm.hidden=false;inputs.name.focus();
}
function validProduct(p){
  if(!p||!['Active','Inactive','Archived'].includes(p.state??'Active')||typeof p.id!=='string'||!p.id.trim()||!Number.isInteger(p.brand)||!businesses[p.brand])return false;
  for(const [k,input] of Object.entries(inputs)){
    if(typeof p[k]!=='string'||p[k].length>input.maxLength||(input.required&&!p[k].trim()))return false;
  }
  try{
    const url=new URL(p.url);
    return /^https:\/\//i.test(p.url)&&!url.username&&!url.password;
  }catch{return false}
}
productForm.onsubmit=async e=>{
  e.preventDefault();
  const p={brand,state:db.products?.find(x=>x.id===productId)?.state||'Active',id:productId||crypto.randomUUID()};
  for(const [k,input] of Object.entries(inputs)){
    p[k]=input.value.trim();
    if(input.required&&!p[k]){input.setCustomValidity('Enter a value.');input.reportValidity();return}
  }
  if(!validProduct(p)){
    inputs.url.setCustomValidity('Use a public HTTPS address without login details.');
    inputs.url.reportValidity();return;
  }
  const products=db.products||[];
  if(products.some(x=>x.id!==p.id&&x.brand===brand&&x.name.toLowerCase()===p.name.toLowerCase()))return notify('This product already exists. Edit it or use another name.');
  const next={...db,products:productId?products.map(x=>x.id===p.id?p:x):[...products,p]};
  await save(next,'Product saved');
  if(db===next)closeProduct();
};
function nextMonday(now=new Date()){
  const d=new Date(now.toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'})+'T12:00Z');
  d.setUTCDate(d.getUTCDate()+7-(d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
}
const themes=[
  ['Identify the problem','What would you like to simplify?','Where does your current process slow down?','Which task would you change first?'],
  ['Show the product','What does getting started look like?','Here’s what you get.','Ready to take a closer look?'],
  ['Answer questions','Is this a fit for you?','What should you compare before deciding?','Still weighing your options?'],
  ['Invite a decision','What would make this worth trying?','Here’s the offer in one place.','Ready for the next step?']
];
function draftSeries(p,start,channels){
  const d=new Date(start+'T12:00Z');
  if(!Number.isFinite(+d)||d.getUTCDay()!==1||d.toISOString().slice(0,10)!==start||start<nextMonday())throw Error('Choose a future Monday.');
  return Array.from({length:12},(_,i)=>{
    const day=i%3,week=Math.floor(i/3),channel=channels[day];
    const date=new Date(+d+(week*7+day*2)*86400000).toISOString().slice(0,10);
    const hook=themes[week][day+1];
    const opening=channel==='Email'?'Subject: '+p.name+' • '+hook:
      channel==='TikTok'||channel==='YouTube'?'Video script • '+hook:
      channel==='LinkedIn'&&p.audience?p.audience+' — '+hook:hook;
    const content=[opening,p.name,p.benefit,p.price,p.action+' → '+p.url].filter(Boolean).join('\n\n');
    return {id:crypto.randomUUID(),brand:p.brand,productId:p.id,status:'Draft',channel,date,
      suggestedTime:day===1?'12:00':'10:00',title:p.name+' • '+themes[week][0],content};
  });
}
function planProduct(p,row){
  const panel=el('details','',row);
  el('summary','Plan four weeks • 12 drafts',panel);
  el('p','Choose a future Monday and one channel per day. Times are Pacific suggestions. Review holidays, media and copy before approval. No deliveries will be scheduled.',panel);
  const form=el('form','',panel);
  const start=el('input','',el('label','First Monday',form));
  start.type='date';start.required=true;start.value=start.min=nextMonday();start.step='7';
  const grid=el('div','',form);grid.className='grid';
  const picks=['Monday • 10 am','Wednesday • noon','Friday • 10 am'].map((label,i)=>{
    const select=el('select','',el('label',label,grid));
    for(const name of ['LinkedIn','Facebook','Instagram','TikTok','Email','YouTube'])el('option',name,select);
    select.value=[p.brand===0||p.brand===4?'LinkedIn':'Facebook','Instagram','Email'][i];
    return select;
  });
  el('button','Preview calendar',form).type='submit';
  const preview=el('div','',panel);
  form.oninput=()=>preview.replaceChildren();
  form.onsubmit=e=>{
    e.preventDefault();preview.replaceChildren();
    let series;
    try{series=draftSeries(p,start.value,picks.map(n=>n.value))}
    catch(err){el('p',err.message,preview);return}
    let overlap=false;
    for(const c of series){
      const duplicate=db.campaigns.some(x=>x.brand===p.brand&&x.productId===p.id&&x.date===c.date&&x.channel===c.channel);
      overlap ||= duplicate;
      const item=el('details','',preview);
      el('summary',[c.date,c.suggestedTime+' PT',c.channel,c.title,duplicate?'Already planned':'',/-(12-25|01-01)$/.test(c.date)?'Holiday • review date':''].filter(Boolean).join(' · '),item);
      el('p',c.content,item);
    }
    if(overlap)return el('p','Choose a different start or channel to avoid duplicate drafts.',preview);
    button('Save 12 drafts',preview,()=>save({...db,campaigns:[...db.campaigns,...series]},'12 drafts saved. No deliveries scheduled.'));
  };
}
function renderProducts(){
  const items=(db.products||[]).filter(p=>p.brand===brand);
  heading.textContent=businesses[brand][0]+' products & services ('+items.length+')';
  list.replaceChildren();
  for(const p of items){
    const row=el('article','',list);
    el('strong',[p.name,p.price].filter(Boolean).join(' · '),row);
    if(p.audience)el('p','Audience • '+p.audience,row);
    el('p',p.benefit,row);
    el('p',p.action+' • '+p.url,row);
    button('Duplicate',row,()=>{
      openProduct({...p,id:undefined,name:(p.name.slice(0,112)+' copy')});
    }).className='secondary';
    const status=p.state||'Active';
    el('small',status,row);
    for(const state of ['Active','Inactive','Archived']){
      if(status===state)continue;
      button(({Active:'Activate',Inactive:'Deactivate',Archived:'Archive'})[state],row,()=>{
        if(state!=='Active'&&!confirm('Existing campaigns and deliveries will remain unchanged. Continue?'))return;
        save({...db,products:db.products.map(x=>x.id===p.id?{...x,state}:x)},'Product updated');
      }).className='secondary';
    }
    button('Edit product',row,()=>openProduct(p)).className='secondary';
    if(status!=='Active')continue;
    planProduct(p,row);
    button('Start campaign',row,()=>{
      if(($('title').value||$('content').value)&&!confirm('Replace the editor contents with a new campaign?'))return;
      const channel=$('channel').value;
      clearEditor();$('channel').value=channel;
      $('title').value=p.name;
      $('content').value=[(channel==='Email'?'Subject: ':'')+p.name,p.benefit,p.price,p.action+' → '+p.url].filter(Boolean).join('\n\n');
      $('editor').scrollIntoView();$('content').focus();
      notify('Review the channel, date and copy, then save your draft.');
    });
    button('Remove',row,async()=>{
      if(!confirm('Remove '+p.name+'? Existing campaigns and scheduled posts will remain unchanged.'))return;
      const next={...db,products:db.products.filter(x=>x.id!==p.id)};
      await save(next,'Product removed');
      if(db===next&&productId===p.id)closeProduct();
    }).className='secondary';
  }
}
closeProduct();
init();
