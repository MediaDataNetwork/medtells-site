'use strict';

const businesses=[['MEDTells','Autism services, clinic acquisition and healthcare integration','https://medtells.com'],['GIGANZO','Senior 360 customer acquisition','https://giganzo.com'],['GreenBridge Mobile','Wireless subscriptions and GREEN wrAPP','https://greenbridgemobile.com'],['StevenCoryell.com','The Relationship Entrepreneur book sales','https://stevencoryell.com'],['Media Data Network','Commercial AI business solutions','https://mediadatanetwork.com']];const $=id=>document.getElementById(id);
const key='medtellsMarketingV1', fields=['title','channel','date','content'], totals=['visits','leads','sales','revenue'];
let selectedOffer=null,studioLanding=null;
let db={campaigns:[],performance:{}},brand=0,editing=null,timer,revision=0;
const shared=document.body.dataset.storage==='d1';
try{const previous=sessionStorage.getItem('marketingSelectedBrand');if(previous!==null&&/^[0-4]$/.test(previous))brand=Number(previous);}catch{}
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
  if(d.outcomes!==undefined){
    const reported=new Set();
    if(!Array.isArray(d.outcomes)||d.outcomes.length>ids.size)throw Error();
    for(const r of d.outcomes){
      if(!r||!ids.has(r.id)||reported.has(r.id)||Object.keys(r).length!==6||
         !['recurring donors','appointments','leads','sales'].includes(r.kind)||
         !['visits','count','value','spend'].every(k=>Number.isFinite(r[k])&&r[k]>=0&&r[k]<=1e9)||
         !Number.isInteger(r.count)||!Number.isInteger(r.visits)||r.count>r.visits)throw Error();
      reported.add(r.id);
    }
  }
  return d;
}
async function save(next,message,reset=false){
  document.querySelector('main').inert=true;
  let stage='Input validation';
  try{
    validate(next);
    const data=JSON.stringify(next);
    if(new Blob([data]).size>1000000)throw Error();
    if(shared){
      stage='Database write';
      const res=await fetch('/api/planner',{method:'PUT',headers:{'Content-Type':'application/json','If-Match':String(revision)},body:data,redirect:'error'});
      if(!res.ok)throw Error('HTTP '+res.status);
      revision=(await res.json()).revision;
      stage='Database read-back';
      const verify=await fetch('/api/planner',{cache:'no-store',redirect:'error'});
      if(!verify.ok)throw Error('HTTP '+verify.status);
      const stored=await verify.json();
      if(stored.revision!==revision||JSON.stringify(stored.data)!==data)throw Error('Read-back mismatch');
    }else localStorage.setItem(key,data);
    db=next;
    if(reset)clearEditor();
    stage='Screen refresh (data already saved)';
    render();notify(message);if(shared)window.refreshDelivery?.();
  }catch(err){
    const detail=/^HTTP (400|401|403|409|413|428|429|500|503)$/.test(err.message)?err.message:err.message==='Read-back mismatch'?'Read-back mismatch':'';
    alert('Save issue: '+stage+(detail?' — '+detail:'')+'. Preserve your draft. '+(detail==='HTTP 409'?'Another save changed the database; reload before retrying.':detail==='HTTP 401'||detail==='HTTP 403'?'Return to Master Controller and sign in again.':'Do not repeatedly submit until the cause is identified.'));
  }finally{document.querySelector('main').inert=false}
}
function el(tag,text,parent){
  const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;
}
function button(label,parent,action){
  const b=el('button',label,parent);b.type='button';b.onclick=action;return b;
}
function clearEditor(){
  editing=null;selectedOffer=null;studioLanding=null;$('form').reset();$('editor').textContent='Campaign creator';
  const day=shared?new Date(new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'})+'T12:00'):new Date();
  while(![1,3,5].includes(day.getDay()))day.setDate(day.getDate()+1);
  $('date').value=[day.getFullYear(),day.getMonth()+1,day.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
}
// Results live outside the approved creative so reporting never invalidates a queued post.
function campaignMetrics(c,n){
  const record=db.outcomes?.find(r=>r.id===c.id);
  const details=el('details','',n);
  el('summary',record?'Campaign results • '+record.count+' '+record.kind:'Record campaign results',details);
  el('p','Enter cumulative totals only. Saving replaces this campaign’s earlier report. No names, contact information or patient details.',details);
  const form=el('form','',details),grid=el('div','',form);grid.className='grid';
  const kind=el('select','',el('label','Outcome',grid));
  for(const k of ['recurring donors','appointments','leads','sales'])kind.add(new Option(k,k));
  kind.value=record?.kind||(/Practice360/i.test(c.title)?'appointments':/Autism 360/i.test(c.title)?'recurring donors':'leads');
  const fields={};
  for(const [k,label] of [['spend','Spend ($)'],['visits','Visits'],['count','Outcomes'],['value','Attributed value ($)']]){
    const field=fields[k]=el('input','',el('label',label,grid));
    field.type='number';field.min='0';field.max='1000000000';field.step=['spend','value'].includes(k)?'0.01':'1';
    field.required=true;field.value=record?.[k]??'';
  }
  if(record)el('p',describeResult(record),details);
  el('button','Save campaign results',form).type='submit';
  form.onsubmit=e=>{
    e.preventDefault();
    const entry={id:c.id,kind:kind.value,...Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f.valueAsNumber]))};
    if(entry.count>entry.visits)return notify('Use unique converted visits as outcomes. Check the visit count.');
    save({...db,outcomes:[...(db.outcomes||[]).filter(r=>r.id!==c.id),entry]},'Campaign results saved');
  };
}
function describeResult(r){
  const cost=r.count?'$'+(r.spend/r.count).toFixed(2):'—';
  return '$'+r.spend.toFixed(2)+' spent • '+r.count+' '+r.kind+' • '+cost+' per outcome • '+
    (r.visits?(100*r.count/r.visits).toFixed(1)+'% converted':'No visits')+' • $'+r.value.toFixed(2)+' attributed';
}
function reportCampaigns(cs){
  let box=$('campaign-report');
  if(!box){box=el('article','',$('metrics').parentElement);box.id='campaign-report'}
  box.replaceChildren();
  const lookup=new Map(cs.map(c=>[c.id,c]));
  const rows=(db.outcomes||[]).filter(r=>lookup.has(r.id));
  el('h3','Campaign results • '+rows.length+' of '+cs.length+' reported',box);
  el('small','Use Record campaign results on a campaign. These manual figures stay separate from business totals. Partner donations are not company revenue.',box);
  if(!rows.length)return;
  for(const kind of new Set(rows.map(r=>r.kind))){
    const group=rows.filter(r=>r.kind===kind);
    const sum={kind,spend:0,count:0,visits:0,value:0};
    for(const row of group)for(const k of ['spend','count','visits','value'])sum[k]+=row[k];
    el('p',describeResult(sum),box);
  }
  button('Export campaign results (CSV)',box,()=>{
    const data=[['Campaign','Channel','Date','Outcome','Count','Visits','Spend USD','Attributed USD','Cost per outcome USD'],
      ...rows.map(r=>{const c=lookup.get(r.id);return [c.title,c.channel,c.date,r.kind,r.count,r.visits,r.spend,r.value,r.count?(r.spend/r.count).toFixed(2):'']})];
    download('campaign-results.csv',data.map(row=>row.map(v=>csv(String(v))).join(',')).join('\r\n'),'text/csv');
  });
}

function render(){
  renderAudience();
  renderProducts();
  if(shared)window.showDelivery?.();
  $('brands').replaceChildren();
  businesses.forEach(([name],i)=>{
    const b=button(name,$('brands'),()=>{
      if(i===brand)return;
      if(($('content').value||$('title').value)&&!confirm('Discard unsaved campaign edits?'))return;
      if(!productForm.hidden&&!confirm('Discard unsaved product changes?'))return;
      closeProduct();queueFilters.reset();brand=i;try{sessionStorage.setItem('marketingSelectedBrand',String(i));}catch{}clearEditor();render();
    });
    b.setAttribute('aria-pressed',String(brand===i));
    if(brand===i)b.className='active';
  });
  const sponsorTab=button('Autism 360 Donations',$('brands'),()=>{
    if(brand!==0){
      if(($('content').value||$('title').value)&&!confirm('Discard unsaved campaign edits?'))return;
      if(!productForm.hidden&&!confirm('Discard unsaved product changes?'))return;
      closeProduct();queueFilters.reset();brand=0;try{sessionStorage.setItem('marketingSelectedBrand','0');}catch{}clearEditor();render();
    }
    document.getElementById('autism-donation-hub')?.scrollIntoView({behavior:'smooth',block:'start'});
  });
  sponsorTab.style.cssText='background:#126b70;color:white;font-weight:700;border:1px solid #126b70;border-radius:6px';
  sponsorTab.setAttribute('aria-label','Open Autism 360 family sponsorship dashboard');
  [$('brandTitle').textContent,$('goal').textContent]=businesses[brand];
  const linkCounts=shared?fetch('/api/campaign-hits',{cache:'no-store',redirect:'error'})
    .then(r=>r.ok?r.json():null).then(rows=>Array.isArray(rows)?new Map(rows.map(r=>[r.campaign,r.hits])):null).catch(()=>null):null;
  const cs=db.campaigns.filter(c=>c.brand===brand),p=db.performance[brand]||{};
  reportCampaigns(cs);
  $('metrics').replaceChildren();
  for(const [k,v] of [['Drafts',cs.filter(c=>c.status==='Draft').length],['Approved',cs.filter(c=>c.status==='Approved').length],['Leads',p.leads??'—'],['Sales',p.sales??'—'],['Revenue',p.revenue?.toLocaleString('en-US',{style:'currency',currency:'USD'})??'—'],['Visits to leads',p.visits?(100*p.leads/p.visits).toFixed(1)+'%':'—']]){
    const n=el('div','',$('metrics'));n.className='metric';el('small',k,n);el('b',v,n);
  }
  totals.forEach(k=>$(k).value=p[k]??'');
  const previous=offerFilter.value;
  offerFilter.replaceChildren(new Option('All products',''));
  for(const p of db.products||[])if(p.brand===brand)offerFilter.add(new Option(p.name,p.id));
  offerFilter.value=previous;
  if(offerFilter.selectedIndex<0)offerFilter.selectedIndex=0;
  $('queue').replaceChildren();
  if(!cs.length)el('p','No campaigns planned for '+businesses[brand][0]+'. Save a draft to start the calendar.',$('queue')).className='empty';
  for(const c of cs.sort((a,b)=>a.date.localeCompare(b.date))){
    const n=el('article','',$('queue'));
    const offer=db.products?.find(x=>x.id===c.productId&&x.brand===brand);
    n.dataset.offer=offer?.id||'';
    n.dataset.status=c.status;
    n.dataset.channel=c.channel;
    n.dataset.search=[c.title,c.content,offer?.name,c.date].join(' ').toLowerCase();
    if(offer)el('small',offer.name,n).className='offerTag';
    el('strong',c.title,n);
    el('p',new Date(c.date+'T12:00').toLocaleDateString('en-US',{dateStyle:'full'})+' · '+c.channel+' · '+c.status+(c.suggestedTime?' · Suggested '+c.suggestedTime+' PT':''),n);
    el('p',c.content,n);
    if(shared&&/^[A-Za-z0-9_-]{8,100}$/.test(c.id)){
      const count=el('p','Loading link activity…',n);
      linkCounts.then(data=>{count.textContent=data?'Link requests · '+(data.get(c.id)??0)+' total (includes repeat visits)':'Link activity unavailable'});
      const tracking=location.origin+'/r/'+c.id;
      const destination=c.brand===0&&c.landing==='family'?'medtells.com/autism-family-support/':c.brand===0&&c.landing==='clinic'?'medtells.com/healthcare/':['medtells.com/app/','senior.giganzo.com/','greenbridgemobile.com/','stevencoryell.com/','mediadatanetwork.com/mdn-advantage/'][c.brand];
      const panel=el('details','',n);
      el('summary','Campaign link · '+destination,panel);
      el('p','Only active while approved. Use this link in the copy or profile before scheduling. Automated previews can affect counts.',panel);
      const input=el('input','',panel);
      if(c.status==='Draft'&&['family','clinic'].includes(c.landing)&&c.brand===0&&!c.content.includes(tracking)){
        button('Use tracked link in draft',panel,()=>{
          const direct='https://'+destination;
          const content=c.content.includes(direct)?c.content.replaceAll(direct,tracking):c.content+'\n'+tracking;
          if(content.length>12000)return notify('Shorten the draft before inserting its link.');
          if(editing===c.id)return notify('Finish editing this draft first.');
          if(confirm('Save this tracked link in the draft? It will redirect to '+destination+' only while approved.'))
            save({...db,campaigns:db.campaigns.map(x=>x.id===c.id?{...x,content}:x)},'Tracked draft link saved.');
        });
      }
      input.readOnly=true;input.value=tracking;input.setAttribute('aria-label','Campaign URL');input.onclick=()=>input.select();
    }
    campaignMetrics(c,n);
    const warnings=reviewCopy(offer,c);
    if(warnings.length)el('p','Copy review • '+warnings.join(' '),n);
    button('Edit',n,()=>{
      if(($('title').value||$('content').value)&&!confirm('Discard unsaved campaign edits?'))return;
      editing=c.id;selectedOffer=c.productId;fields.forEach(k=>$(k).value=c[k]);
      $('editor').textContent='Edit campaign • Saves as draft';$('title').focus();
    }).className='secondary';
    const review=el('details','',n);
    const reviewButton=el('summary',c.status==='Approved'?'Review delivery & manual tasks':'Review and approve draft',review);
    reviewButton.className='btn secondary';
    el('h3','Private campaign preview — not published',review);
    el('p',businesses[c.brand][0]+' • '+(offer?.name||'No product selected'),review);
    el('p','Destination: '+c.channel+' • '+c.date+' • '+(c.suggestedTime||'08:00')+' Pacific (suggested)',review);
    el('strong',c.title,review);
    const preview=el('textarea','',el('label','Complete advertising copy',review));
    preview.value=c.content;preview.readOnly=true;preview.rows=12;
    el('p','Media is not automatically attached. Review the selected asset separately in the Marketing Media Library and confirm the actual destination and media in the delivery step.',review);
    const library=el('a','Open Marketing Media Library',review);
    library.href='https://drive.google.com/drive/u/0/home';library.target='_blank';library.rel='noopener noreferrer';
    el('p',warnings.length?'Review warnings: '+warnings.join(' '):'No automated copy warnings. Verify all claims, links and media rights yourself.',review);
    const checked=el('input','',el('label',c.status==='Approved'?'I reviewed the campaign. Show delivery options and manual tasks.':'I have reviewed the complete campaign copy, destination and proposed schedule.',review));checked.type='checkbox';
    const approval=button(c.status==='Approved'?'Revoke approval':'Approve reviewed campaign',review,()=>{
      const status=c.status==='Draft'?'Approved':'Draft';
      if(status==='Approved'&&!checked.checked)return;
      if(status==='Approved'&&warnings.length&&!confirm(reviewMessage(warnings)))return;
      save({...db,campaigns:db.campaigns.map(x=>x.id===c.id?{...x,status}:x)},status+' • No messages sent');
    });
    approval.disabled=c.status!=='Approved';
    const delivery=el('div','',review);
    delivery.hidden=true;
    checked.onchange=()=>{approval.disabled=c.status!=='Approved'&&!checked.checked;delivery.hidden=!checked.checked;};
    if(shared&&c.status==='Approved')window.offerDelivery?.(delivery,c);
    button('Delete',n,()=>{
      if(confirm('Delete this campaign and any recorded results?'))save({...db,outcomes:(db.outcomes||[]).filter(r=>r.id!==c.id),campaigns:db.campaigns.filter(x=>x.id!==c.id)},'Campaign deleted',editing===c.id);
    }).className='secondary';
  }
  filterQueue();
}
const queueFilters=document.createElement('form');
queueFilters.className='queueFilters';
queueFilters.setAttribute('aria-label','Filter campaigns');
const search=el('input','',el('label','Search campaigns',queueFilters));
search.type='search';search.placeholder='Title, product, text or date';
const choices=el('div','',queueFilters);
choices.className='grid';
function choose(label,all,options){
  const field=el('select','',el('label',label,choices));
  field.add(new Option(all,''));
  for(const value of options)field.add(new Option(value,value));
  return field;
}
const offerFilter=choose('Product','All products',[]);
const statusFilter=choose('Approval','All statuses',['Draft','Approved']);
const channelFilter=choose('Channel','All channels',Array.from($('channel').options,o=>o.value));
const count=el('small','',queueFilters);count.setAttribute('role','status');
button('Clear filters',queueFilters,()=>{queueFilters.reset();filterQueue()}).className='secondary';
const noMatches=el('p','No matching campaigns. Try clearing the filters.',queueFilters);
$('queue').previousElementSibling.before(queueFilters);
queueFilters.oninput=filterQueue;
queueFilters.onsubmit=e=>e.preventDefault();
function filterQueue(){
  const rows=$('queue').querySelectorAll(':scope > article');
  const term=search.value.trim().toLowerCase();
  let shown=0;
  for(const row of rows){
    const d=row.dataset;
    row.hidden=!!((offerFilter.value&&d.offer!==offerFilter.value)||(channelFilter.value&&d.channel!==channelFilter.value)||(statusFilter.value&&d.status!==statusFilter.value)||!d.search.includes(term));
    if(!row.hidden)shown++;
  }
  count.textContent=shown+' of '+rows.length+' campaigns';
  noMatches.hidden=shown!==0||!rows.length;
  queueFilters.hidden=!rows.length;
}
$('form').onsubmit=e=>{
  e.preventDefault();
  const c={...db.campaigns.find(x=>x.id===editing),id:editing||crypto.randomUUID(),brand,status:'Draft'};
  if(selectedOffer)c.productId=selectedOffer;
  if(studioLanding&&brand===0)c.landing=studioLanding;
  fields.forEach(k=>c[k]=$(k).value.trim());
  if(!c.title||!c.content)return notify('Enter a campaign title and content.');
  queueFilters.reset();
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
    if(shared&&location.hash.startsWith('#tv=')){
      const raw=location.hash.slice(4);history.replaceState(null,'','/');
      try{
        const [title,copy]=JSON.parse(decodeURIComponent(raw));
        if(typeof title==='string'&&typeof copy==='string'&&title.length<=160&&copy.length<=12000&&confirm('Load this unsaved TV draft for review?\n\n'+title+'\n'+copy)){
         $('title').value=title;$('content').value=copy;$('title').focus();
        }
      }catch{}
    }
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
const productHelp=el('p','',productForm);
productHelp.setAttribute('aria-live','polite');
productForm.addEventListener('input',()=>{
  productHelp.textContent=reviewCopy(Object.fromEntries(Object.entries(inputs).map(([k,input])=>[k,input.value]))).join(' ');
});
el('button','Save product',productForm).type='submit';
button('Cancel',productForm,closeProduct).className='secondary';
const list=el('div','',catalog);
function closeProduct(){
  productId=null;add.hidden=false;productForm.hidden=true;
}
function openProduct(p){
  if(!productForm.hidden&&!confirm('Discard unsaved product changes?'))return;
  productId=p?.id;
  productHelp.textContent=p?.id?reviewCopy(p).join(' '):'';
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
  const warnings=reviewCopy(p);
  if(warnings.length&&!confirm(reviewMessage(warnings)))return;
  const next={...db,products:productId?products.map(x=>x.id===p.id?p:x):[...products,p]};
  await save(next,'Product saved');
  if(db===next)closeProduct();
};
function nextMonday(now=new Date()){
  const d=new Date(now.toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'})+'T12:00Z');
  d.setUTCDate(d.getUTCDate()+7-(d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
}
// Shared copy review for every product, including products created after deployment.
function reviewCopy(p,c){
  const issues=new Set();
  const prices=s=>Array.from(s.matchAll(/\$\s*(\d[\d,]*(?:\.\d{1,2})?)/g),m=>Number(m[1].replaceAll(',','')));
  const value=c?c.title+'\n'+c.content:[p.name,p.action,p.benefit,p.price].join('\n');
  const text=value.replace(/https?:\/\/\S+/g,'');
  if(/\*\*|__[^_]+__/.test(text))issues.add('Remove Markdown formatting that may appear as literal symbols.');
  if(/\b([a-z]{3,})\s+\1\b/i.test(text))issues.add('Check for a repeated word.');
  if(/\b(?:moibile|unlimted|recieve|teh|coveearn)\b/i.test(text))issues.add('Check spelling in the product name and caption.');
  if(/\b[A-Z]{2}[a-z]{3,}\b/.test(text)&&/(?:\b[A-Z]{2}[a-z]{3,}\b.*\b[A-Za-z]{10,}\b|\bLStay\b)/.test(text))issues.add('Check for words pasted together.');
  if(!c&&p.action.split(/\s+/).length>9)issues.add('Shorten the call to action to one clear instruction.');
  const reference=prices(p?.price||'');
  if(reference.length&&prices(value).some(n=>!reference.includes(n)))issues.add('Check prices against the saved offer ('+p.price+').');
  if(c&&prices(value).length&&/annual|yearly/i.test(p?.price||'')&&!/annual|yearly/i.test(value))issues.add('Include the annual billing condition with the price.');
  if(!c&&/https?:\/\//i.test(p.benefit))issues.add('Keep the link in the landing page field to avoid repeating it.');
  if(c&&/\b(?:undefined|null|TODO|TBD)\b|\{\{[^}]+\}\}/i.test(value))issues.add('Replace unfinished text.');
  if(c&&new Set(c.content.match(/https?:\/\/\S+/g)||[]).size<(c.content.match(/https?:\/\/\S+/g)||[]).length)issues.add('Remove the duplicate link.');
  if(c&&p&&p.state&&p.state!=='Active')issues.add('The linked product is no longer active.');
  return [...issues];
}
function reviewMessage(issues){
  return 'Review before continuing\n\n'+issues.map(s=>'• '+s).join('\n')+'\n\nContinue with this copy?';
}
function productCaption(p,opening='',extra=''){
  const name=p.name.trim();
  const benefit=p.benefit.replace(/https?:\/\/\S+/g,u=>u===p.url?'':u).replace(/\*\*([^*]+)\*\*/g,'$1').trim();
  return [opening,opening.includes(name)||benefit.includes(name)?'':name,benefit,
    p.price&& !benefit.includes(p.price)?p.price:'',p.action.trim()+' → '+p.url,extra].filter(Boolean).join('\n\n');
}

const themes=[
  ['Identify the problem','What would you like to simplify?','Where does your current process slow down?','Which task would you change first?'],
  ['Show the product','What does getting started look like?','Here’s what you get.','Ready to take a closer look?'],
  ['Answer questions','Is this a fit for you?','What should you compare before deciding?','Still weighing your options?'],
  ['Invite a decision','What would make this worth trying?','Here’s the offer in one place.','Ready for the next step?']
];
const autismPlan=[
 ['Who owns the first call?', 'A referral arrives just before closing. Can the morning team see who promised to call the family and when?'],
 ['What happens after an autism referral?', 'Watch the 30-second Autism 360 overview. Follow the steps from intake to visit preparation and follow-up. Which handoff would your clinic like to see in detail?'],
 ['Try a five-minute intake check', 'Give two staff members the same fictional referral. Ask each to identify the next task, its owner and its due date. Do their answers match?'],
 ['When a form is missing', 'A family has already completed part of intake. How would your team tell them exactly what remains without asking them to start over? Bring that scenario to a MEDTells walkthrough.'],
 ['Before the first visit', 'Imagine receiving one clear message with where to go, what to bring and whom to call. What would your clinic include for families preparing for a first visit?'],
 ['After the visit', 'A follow-up is due in two weeks. Who checks whether it happened? Ask us to walk through that question using a fictional clinic visit.'],
 ['Where does the referral go next?', 'Draw the route from your front desk to the intake coordinator. Mark every place someone has to enter the same information twice. Start your demo there.'],
 ['When the coordinator is away', 'A caregiver calls for an update while the usual contact is out. What does the covering teammate need to know to give a clear answer?'],
 ['What would you measure?', 'Pick one measure for a small pilot. For example, count how many open referrals have a named owner and a follow-up date at the end of each week.'],
 ['Bring one handoff to a demo', 'Choose a fictional example of a delayed callback or incomplete intake. We’ll use it to discuss how Autism 360 could fit your clinic’s routine.'],
 ['Who should join the walkthrough?', 'Invite the person who takes the first call and the person who schedules the visit. Ask each to bring one question about the handoff.'],
 ['Plan a clinic walkthrough', 'Would your team start with referral intake, visit preparation or follow-up? Tell MEDTells which step to focus on when you request an Autism 360 demo.']
];
const donationUrl='https://www.ladiesturnglobal.org/women-empowerment-organization-donate';
const isDonation=p=>p.brand===0&&/autism\s*360\b/i.test(p.name)&&/donation|sponsor/i.test(p.name);
const isAutism=p=>p.brand===0&&/autism\s*360\b/i.test(p.name)&&!isDonation(p);
const donationPlan=[["Help families access education","Support the goal of making autism education and caregiver resources more accessible."],["Autism 360 TV","Explore educational programming designed for families, educators and support staff."],["Become a family sponsor","Learn about the proposed family sponsorship initiative."],["Immersive VR learning","Explore the potential of virtual reality educational experiences for autism families."],["Caregiver education matters","Discover resources designed to support parents and caregivers."],["Community support","Share the family sponsorship initiative with your community."],["Inclusive education","Help promote accessible learning opportunities."],["Autism 360 TV training","Discover educational programming for caregivers, educators and support professionals."],["Make a difference","Learn how the proposed sponsorship program aims to help families."],["Build awareness","Share Autism 360 educational resources with your network."],["Explore VR education","Learn about immersive educational experiences and the goal of expanding family access."],["Join the initiative","Learn more about the family sponsorship initiative and its goals."]];
function draftSeries(p,start,channels,clinic=false){
  const d=new Date(start+'T12:00Z');
  if(!Number.isFinite(+d)||d.getUTCDay()!==1||d.toISOString().slice(0,10)!==start||start<nextMonday())throw Error('Choose a future Monday.');
  return Array.from({length:12},(_,i)=>{
    const day=i%3,week=Math.floor(i/3),channel=channels[day];
    const date=new Date(+d+(week*7+day*2)*86400000).toISOString().slice(0,10);
    const custom=clinic&&isAutism(p);
    const [hook,body]=isDonation(p)?donationPlan[i]:custom?autismPlan[i]:[themes[week][day+1],p.benefit];
    const opening=channel==='Email'?'Subject: '+p.name+' • '+hook:
      channel==='TikTok'||channel==='YouTube'?'Video script • '+hook:
      channel==='LinkedIn'&&p.audience?p.audience+' — '+hook:hook;
    const content=productCaption({...p,benefit:body,...(isDonation(p)?{price:'',action:'Donate through Ladies Turn Global',url:donationUrl}:{})},opening,custom?'Please leave patient details out of replies and messages.':'');
    return {id:crypto.randomUUID(),brand:p.brand,productId:p.id,status:'Draft',channel,date,
      suggestedTime:day===1?'12:00':'10:00',title:(p.name+' • '+hook).slice(0,100),content};
  });
}
function planProduct(p,row){
  const panel=el('details','',row);
  el('summary','Plan four weeks • 12 drafts',panel);
  el('p','Choose a future Monday and one channel per day. Times are Pacific suggestions. Review holidays, media and copy before approval. No deliveries will be scheduled.',panel);
  const form=el('form','',panel);
  let clinic;
  if(isDonation(p))el('p','Private review: verify fundraising authorization, payment destination, sponsorship fee and allocation before approval. Do not claim tax deductibility or request patient details.',panel);
  if(isAutism(p)){
    clinic=el('input','',el('label','Use Autism 360 clinic outreach copy',form));
    clinic.type='checkbox';clinic.checked=true;
    el('p','Week 1 Wednesday needs the 30-second Reel. Attach it separately before sharing. Uncheck for standard product copy.',form);
  }
  const start=el('input','',el('label','First Monday',form));
  start.type='date';start.required=true;start.value=start.min=nextMonday();start.step='7';
  const grid=el('div','',form);grid.className='grid';
  const picks=['Monday • 10 am','Wednesday • noon','Friday • 10 am'].map((label,i)=>{
    const select=el('select','',el('label',label,grid));
    for(const name of ['LinkedIn','Facebook','Instagram','TikTok','Email','YouTube'])el('option',name,select);
    select.value=(isDonation(p)?['Facebook','Instagram','Facebook']:[p.brand===0||p.brand===4?'LinkedIn':'Facebook','Instagram','Email'])[i];
    return select;
  });
  el('button','Preview calendar',form).type='submit';
  const preview=el('div','',panel);
  form.oninput=()=>preview.replaceChildren();
  form.onsubmit=e=>{
    e.preventDefault();preview.replaceChildren();
    let series;
    try{series=draftSeries(p,start.value,picks.map(n=>n.value),clinic?.checked)}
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
  if(brand===0){
    const donation=items.find(isDonation);
    const hub=el('section','',list);hub.id='autism-donation-hub';hub.style.cssText='border:1px solid #b9d6d5;border-radius:14px;padding:18px;margin:12px 0;background:#f4fbfa;color:#173b40';
    el('h3','Autism 360 • Family Sponsorship',hub);
    el('p','In partnership with Ladies Turn Global • Autism education, immersive VR, Autism 360 TV and caregiver training.',hub);
    const campaigns=db.campaigns.filter(c=>items.some(p=>isDonation(p)&&p.id===c.productId));
    const metrics=el('div','',hub);metrics.className='grid';
    for(const [label,value] of [['Campaign drafts',campaigns.filter(c=>c.status==='Draft').length],['Approved campaigns',campaigns.filter(c=>c.status==='Approved').length],['Total campaign records',campaigns.length],['Confirmed donations','Reported by partner'],['Recurring donors','Reported by partner'],['Families sponsored','Reported by partner']]){
      const tile=el('div','',metrics);tile.style.cssText='background:white;border:1px solid #d4e5e4;border-radius:9px;padding:12px';
      el('small',label,tile);el('h3',String(value),tile);
    }
    el('p','Proposed sponsorship: $100 monthly. Proposed allocation: 90% family support / 10% administration. Confirm the funding agreement before public use. Donation totals are not inferred from campaign activity.',hub);
    button('Open Autism 360 Media Library',hub,()=>window.open('https://drive.google.com/drive/folders/1GIJJDjaeTqe6VSYQCh2u_EOQ_3XElfiD','_blank','noopener,noreferrer'));
    button('Review Campaign Queue',hub,()=>{$('queue').scrollIntoView({block:'start'});});

    const launch=button('Build Autism 360 Donation Campaign',hub,async()=>{
      if(!productForm.hidden||$('title').value||$('content').value)return alert('Save or clear the open editor first.');
      const p=donation?{...donation,action:'Donate through Ladies Turn Global',url:donationUrl}:{id:crypto.randomUUID(),brand:0,state:'Active',name:'Autism 360 Donations',audience:'Community supporters and prospective sponsors',price:'',benefit:'Help expand access to autism education, VR learning experiences, Autism 360 TV educational programming and caregiver resources.',action:'Donate through Ladies Turn Global',url:donationUrl};
      if(p.state&&p.state!=='Active')return alert('Activate the donation product first.');
      const start=nextMonday();
      const drafts=draftSeries({...p,price:'',action:'Donate through Ladies Turn Global',url:donationUrl},start,['Facebook','Instagram','Facebook']);
      if(drafts.some(c=>db.campaigns.some(x=>x.brand===0&&x.productId===p.id&&x.date===c.date&&x.channel===c.channel)))return alert('Donation drafts already exist for this calendar. Review the existing campaigns.');
      if(!confirm('Create 12 private Autism 360 donation awareness drafts starting '+start+'? Includes VR and Autism 360 TV. No posts or payments will be sent.'))return;
      const next={...db,products:donation?db.products.map(x=>x.id===p.id?p:x):[...(db.products||[]),p],campaigns:[...db.campaigns,...drafts]};
      queueFilters.reset();
      await save(next,'Autism 360 donation campaign saved: 12 private drafts.');
      if(db===next)$('queue').scrollIntoView({block:'start'});
    });
    el('p','Create four weeks of private family sponsorship awareness drafts, including VR education and Autism 360 TV. Donations go through Ladies Turn Global. Confirm Autism 360 fund designation and review media before approval.',list);
    button('Open Ladies Turn Global Donation Page',hub,()=>window.open(donationUrl,'_blank','noopener,noreferrer'));
    const partner=el('section','',hub);partner.style.cssText='margin-top:16px;padding:14px;border:1px solid #b9d6d5;border-radius:10px;background:white';
    el('h3','Ladies Turn Global — Partner Reporting Center',partner);
    el('p','All donation collection, financial reporting and verification are handled by Ladies Turn Global. These links open the partner website; request official reports directly from the partner. No dedicated reporting portal has been confirmed.',partner);
    for(const label of ['Partner Financial Reporting','Donation Verification','Monthly Financial Reports','Visit Ladies Turn Global']){
      const b=button(label,partner,()=>window.open('https://www.ladiesturnglobal.org/','_blank','noopener,noreferrer'));
      b.style.cssText='background:#126b70;color:white;border:1px solid #126b70;border-radius:8px;padding:10px 14px;margin:4px;font-weight:600';
    }
  }
  if(brand===0&&!items.some(isAutism)){
    button('Set up Autism 360 clinic outreach',list,()=>openProduct({
      name:'MEDTells Autism 360',audience:'Autism clinic leaders',
      benefit:'Explore referral intake, visit preparation and follow-up in a clinic walkthrough.',
      action:'Request a clinic demo',url:'https://medtells.com/'
    }));
  }
  const starters=[null,
    ['GIGANZO Senior 360','Older adults and families','Explore games and activities to enjoy on your own or with someone you love.','Explore Senior 360','https://senior.giganzo.com/'],
    ['GreenBridge Mobile','Households comparing wireless plans','Compare wireless plans and explore the GREEN wrAPP tools for your family.','Compare plans','https://greenbridgemobile.com/'],
    ['The Relationship Entrepreneur™','Entrepreneurs and business owners','Use the interactive digital book to plan follow-ups and strengthen business relationships.','Explore the book','https://stevencoryell.com/'],
    ['Media Data Network Business Orchestrator','Small business owners','Choose a business task and explore how AI tools can support your team’s workflow.','Explore business solutions','https://mediadatanetwork.com/']
  ];
  if(brand!==0&&!items.length){
    const [name,audience,benefit,action,url]=starters[brand];
    button('Set up '+name,list,()=>openProduct({name,audience,benefit,action,url}));
  }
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
    const linked=db.campaigns.filter(c=>c.brand===brand&&c.productId===p.id);
    if(linked.length)button('View campaigns ('+linked.length+')',row,()=>{
      queueFilters.reset();offerFilter.value=p.id;filterQueue();
      queueFilters.scrollIntoView({block:'center'});search.focus({preventScroll:true});
    }).className='secondary';
    button('Edit product',row,()=>openProduct(p)).className='secondary';
    if(status!=='Active')continue;
    const issues=reviewCopy(p);
    if(issues.length)el('p','Copy review • '+issues.join(' '),row);
    if(shared)button('Find an audience',row,()=>{
      if(editingAudience())return;
      const picker=document.getElementById('discovery-product');
      if(!picker)return;
      picker.value=p.id;picker.dispatchEvent(new Event('change'));
      const box=document.getElementById('discovery-results');
      box.open=true;box.querySelector('button').click();box.scrollIntoView({block:'center'});
    }).className='secondary';
    planProduct(p,row);
    button('Start campaign',row,()=>{
      if(($('title').value||$('content').value)&&!confirm('Replace the editor contents with a new campaign?'))return;
      const channel=$('channel').value;
      clearEditor();selectedOffer=p.id;$('channel').value=channel;
      $('title').value=p.name;
      $('content').value=productCaption(p,channel==='Email'?'Subject: '+p.name:'');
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
const discoveryDrafts=new Map();
init();


let editingAudience=()=>false;
function renderAudience(){
  if(!shared)return;
  let panel=document.getElementById('audience-growth');
  if(!panel){panel=document.createElement('section');panel.id='audience-growth';document.querySelector('.panes').after(panel);}
  panel.replaceChildren();
  el('h2','Audience Growth & Distribution • '+businesses[brand][0],panel);
  el('p','Research public organizations, review relationships and record permission. Following an account does not grant permission to send advertisements. No automatic following or messaging.',panel);
  const records=db.audience||[];
  const own=records.filter(a=>a.brand===brand);
  el('p','All businesses: '+records.length+' saved audience accounts. Select the business above to view its records.',panel);
  el('p',own.length+' accounts • '+own.filter(a=>a.status==='Follower').length+' reported followers • '+own.filter(a=>a.consent==='Opted in').length+' recorded opt-ins',panel);
  const form=el('form','',panel);
  const field=(label,type='text')=>{const n=el('input','',el('label',label,form));n.type=type;n.maxLength=500;return n;};
  const select=(label,values)=>{const n=el('select','',el('label',label,form));for(const v of values)n.add(new Option(v,v));return n;};
  const name=field('Organization or public account');name.required=true;
  const platform=select('Platform',['Facebook','Instagram','TikTok','LinkedIn','YouTube','X','Email','Website']);
  const profile=field('Public profile or website URL','url');
  const industry=field('Industry / audience segment');
  const product=el('select','',el('label','Product or service',form));product.add(new Option('All products',''));
  for(const p of db.products||[])if(p.brand===brand)product.add(new Option(p.name,p.id));
  const status=select('Relationship',['Identified','Approved to follow','Following','Connected','Follower','Archived']);
  const consent=select('Direct communication permission',['Unknown','Opted in','Opted out']);
  const evidence=field('Consent source and date (required for opt-in)');
  const last=field('Last engagement','date');
  const notes=field('Campaign history / conversion notes');
  let editingId=null;
  editingAudience=()=>{if(!editingId&&!name.value&&!profile.value&&!notes.value&&!industry.value&&!evidence.value&&!last.value)return false;notify('Save or clear your audience form before changing products.');return true};
  product.id='discovery-product';
  discoveryPanel(panel,product,records,d=>{
    if((editingId||Array.from(form.elements).some(n=>n!==product&&(n.tagName==='SELECT'?n.selectedIndex>0:n.value)))&&!confirm('Replace your unsaved audience changes?'))return;
    const selected=product.value;
    editingId=null;form.reset();product.value=selected;
    name.value=d.name;profile.value=d.profile;industry.value=d.industry;
    platform.value='Website';status.value='Identified';consent.value='Unknown';
    name.focus();form.scrollIntoView({block:'center'});
  });
  const submit=el('button','Save audience account',form);submit.type='submit';
  button('Clear',form,()=>{editingId=null;form.reset();});
  form.onsubmit=async e=>{
    e.preventDefault();
    if(profile.value&&!/^https:\/\//i.test(profile.value))return alert('Use an HTTPS profile URL.');
    if(consent.value==='Opted in'&&!evidence.value.trim())return alert('Record the permission source and date.');
    if(!name.value.trim())return;
    const a={id:editingId||crypto.randomUUID(),brand,name:name.value.trim(),platform:platform.value,profile:profile.value.trim(),industry:industry.value.trim(),productId:product.value,status:status.value,consent:consent.value,evidence:evidence.value.trim(),last:last.value,notes:notes.value.trim()};
    if(records.some(x=>x.id!==a.id&&x.brand===brand&&x.platform===a.platform&&((a.profile&&x.profile===a.profile)||x.name.toLowerCase()===a.name.toLowerCase())))return alert('Account already recorded.');
    await save({...db,audience:[...records.filter(x=>x.id!==a.id),a]},'Audience account saved.');
  };
  for(const a of own){
    const row=el('article','',panel);el('strong',a.name+' • '+a.platform,row);el('p',a.status+' • '+a.consent+' • '+a.industry,row);
    if(/^https:\/\//i.test(a.profile)){button('Open public profile',row,()=>window.open(a.profile,'_blank','noopener,noreferrer'));}
    button('Edit relationship',row,()=>{editingId=a.id;name.value=a.name;platform.value=a.platform;profile.value=a.profile;industry.value=a.industry;product.value=a.productId;status.value=a.status;consent.value=a.consent;evidence.value=a.evidence;last.value=a.last;notes.value=a.notes;form.scrollIntoView();});
    button('Archive',row,async()=>{if(confirm('Archive this account?'))await save({...db,audience:records.map(x=>x.id===a.id?{...x,status:'Archived'}:x)},'Audience account archived.');});
  }
}

// Content-based recommendations. No user data leaves the planner during ranking.
function parsePublicList(raw){
  const rows=raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if(rows.length>200)throw Error('Use up to 200 organizations at a time.');
  return rows.map((line,i)=>{
    const [name,website,tags,extra]=line.split('|').map(s=>s.trim());
    const invalid=()=>new Error('Check entry '+(i+1)+'. Use name | https://website | keywords, with no private data.');
    if(!name||!website||!tags||extra!==undefined||name.length>150||tags.length>300)throw invalid();
    let u;
    try{u=new URL(website)}catch{throw invalid()}
    if(u.protocol!=='https:'||!u.hostname.includes('.')||u.username||u.password||u.port||u.search||u.hash||u.href.length>500)throw invalid();
    return [name,u.host+u.pathname.replace(/\/$/,''),tags];
  });
}
function discoverOrganizations(index, product, records, focus='',additional=[]){
  const directory=[
    ['Autism Society','autismsociety.org','Autism services, families, disability support and community resources'],
    ['National Association of Community Health Centers','www.nachc.org','Community health centers, clinics and healthcare leadership'],
    ['National Council on Aging','www.ncoa.org','Older adults, senior benefits, aging and wellness'],
    ['USAging','www.usaging.org','Aging agencies, senior community services and caregivers'],
    ['National Digital Inclusion Alliance','www.digitalinclusion.org','Digital inclusion, internet access and connectivity'],
    ['EveryoneOn','www.everyoneon.org','Affordable internet, family connectivity and digital skills'],
    ['Human-I-T','www.human-i-t.org','Digital access, affordable devices and internet'],
    ['SCORE','www.score.org','Small business mentoring, entrepreneurs and workshops'],
    ["Entrepreneurs' Organization",'www.eonetwork.org','Entrepreneurs, founders, networking and peer learning'],
    ['Toastmasters International','www.toastmasters.org','Leadership, communication and public speaking'],
    ["America’s SBDC",'americassbdc.org','Small business development, consulting and training'],
    ['U.S. Chamber of Commerce','www.uschamber.com','Business advocacy, technology and enterprise'],
    ['NFIB','www.nfib.com','Small business owners and advocacy']
  ];
  const seed=['autism clinics healthcare families health','senior aging caregivers older adults','connectivity affordable digital internet devices','entrepreneurs networking communication founders mentoring','small business technology enterprise consulting'][index];
  const tokens=s=>new Set(s.toLowerCase().match(/[a-z0-9]+/g)?.filter(w=>w.length>2&&!['and','the','for','with'].includes(w)));
  const key=s=>s.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/,'').replace(/\/+$/,'');
  const known=new Set(records.filter(a=>a.brand===index||a.consent==='Opted out').flatMap(a=>[key(a.name),key(a.profile)]));
  const docs=[...additional,...directory].map(([name,domain,industry])=>({name,industry,profile:'https://'+domain+(domain.includes('/')?'':'/'),terms:tokens(name+' '+industry)}));
  const weights=new Map();
  for(const [input,w] of [[seed,1],[product?.audience||'',3],[focus,5]]){
    for(const term of tokens(input))weights.set(term,(weights.get(term)||0)+w);
  }
  // Learn a bounded preference from reviewed organizations in this business.
  for(const a of records){
    if(a.brand!==index||a.consent==='Opted out'||!['Approved to follow','Following','Connected','Follower'].includes(a.status))continue;
    if(product&&a.productId!==product.id)continue;
    for(const t of tokens(a.industry))weights.set(t,Math.min(8,(weights.get(t)||0)+0.5));
  }
  // Binary TF-IDF cosine ranking, with a weighted query vector.
  const idf=new Map();
  for(const {terms} of docs)for(const t of terms)idf.set(t,(idf.get(t)||0)+1);
  for(const [t,n] of idf)idf.set(t,1+Math.log((docs.length+1)/(n+1)));
  const norm=Math.hypot(...Array.from(weights,([t,w])=>w*(idf.get(t)||0)))||1;
  return docs.filter(d=>!known.has(key(d.name))&&!known.has(key(d.profile))).map(d=>{
    const matches=[...d.terms].filter(t=>weights.has(t));
    const dot=matches.reduce((sum,t)=>sum+weights.get(t)*idf.get(t)**2,0);
    const score=dot/(norm*Math.hypot(...[...d.terms].map(t=>idf.get(t))));
    return {...d,score,matches};
  }).filter(d=>d.score>0).sort((a,b)=>b.score-a.score).filter(d=>{
    if(known.has(key(d.profile))||known.has(key(d.name)))return false;
    known.add(key(d.profile));known.add(key(d.name));return true;
  }).slice(0,10);
}

function discoveryPanel(panel,product,records,review){
  const box=el('details','',panel);
  box.id='discovery-results';
  el('summary','AI Audience Discovery',box);
  el('p','Rank public organizations using your business, selected product audience, reviewed relationships and keywords. Includes 13 starter organizations. Review each website before saving. No outreach is sent.',box);
  const focus=el('input','',el('label','Optional keywords',box));
  focus.maxLength=120;
  const extra=el('textarea','',el('label','Optional public organizations, one per line',box));
  extra.placeholder='Organization | https://example.org | digital inclusion, connectivity';
  extra.maxLength=100000;extra.rows=3;
  const currentBrand=brand;
  const draft=discoveryDrafts.get(currentBrand);
  if(draft){focus.value=draft.focus;extra.value=draft.extra}
  const remember=()=>discoveryDrafts.set(currentBrand,{focus:focus.value,extra:extra.value});
  for(const input of [extra,focus])input.addEventListener('input',remember);
  el('p','Enter up to 200 public organizations. Use a vertical bar between name, HTTPS website and keywords. Matching runs in this tab. Only accounts you review and save go into shared storage.',box);
  const find=button('Find organizations',box,()=>{
    results.replaceChildren();
    const selected=(db.products||[]).find(p=>p.brand===brand&&p.id===product.value);
    let added;
    try{added=parsePublicList(extra.value)}catch(e){el('p',e.message,results);return}
    const list=discoverOrganizations(brand,selected,records,focus.value,added);
    if(list.length)el('p','Top matches • '+list.length+' shown. These are suggestions only.',results);
    if(!list.length)el('p','No new matches in this directory.',results);
    for(const d of list){
      const item=el('article','',results);
      el('strong',d.name,item);
      el('p',d.industry,item);
      el('p','Matched on '+d.matches.join(', '),item);
      const link=el('a','Visit '+new URL(d.profile).hostname,item);
      link.href=d.profile;link.target='_blank';link.rel='noopener noreferrer';
      button('Review organization',item,()=>review(d));
    }
  });
  const results=el('div','',box);results.setAttribute('aria-live','polite');
  product.addEventListener('change',()=>results.replaceChildren());
  extra.addEventListener('input',()=>results.replaceChildren());
  focus.addEventListener('input',()=>results.replaceChildren());
  box.addEventListener('toggle',()=>{if(box.open&&!results.childElementCount)find.click();});
}


