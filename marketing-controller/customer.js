'use strict';
const $=id=>document.getElementById(id),admin=document.body.dataset.mode==='admin';
const msg=text=>$('message').textContent=text;
let user=null,editing=null,working=false,campaignList=[],assetList=[],attachments=new Map(),opsReady=false;
// The one-time invitation stays within this tab and origin. Never put it in a URL,
// localStorage or a log. Remove the handoff on first access, even if malformed or expired.
const handoffKey='medtells.customer.enrollment.v1',handoffAge=60000;
const validInvite=code=>typeof code==='string'&&/^[A-Za-z0-9_-]{43}$/.test(code);
function storeEnrollment(code,storage=sessionStorage,now=Date.now()){
  if(!validInvite(code))throw Error('Issue a valid invitation first.');
  storage.setItem(handoffKey,JSON.stringify({code,issued:now}));
}
function takeEnrollment(storage,now=Date.now()){
  let raw;
  try{raw=storage.getItem(handoffKey);storage.removeItem(handoffKey)}catch{return null}
  try{
    const value=JSON.parse(raw);
    return value&&validInvite(value.code)&&Number.isFinite(value.issued)&&value.issued<=now&&now-value.issued<=handoffAge?value.code:null;
  }catch{return null}
}
function openEnrollment(){
  if(!admin||$('invitation').hidden)throw Error('Issue a company invitation first.');
  const code=$('issued-code').value;
  if(!validInvite(code))throw Error('Issue a valid invitation first.');
  try{
    storeEnrollment(code);
    location.assign('/customer/');
    closeInvite();
  }catch{
    try{sessionStorage.removeItem(handoffKey)}catch{}
    throw Error('This browser could not open enrollment directly. Your invitation is still available to copy.');
  }
}
function receiveEnrollment(){
  try{return takeEnrollment(sessionStorage)}catch{return null}
}
function prepareEnrollment(code){
  if(!code)return;
  if(user){msg('A customer is already signed in. Sign out before enrolling another member, then obtain a new invitation.');return}
  $('invite-details').open=true;
  $('invite-code').value=code;
  $('member-name').focus();
  msg('Invitation ready. Enter your display name and create your passkey.');
}
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function action(label,fn,style='secondary'){const b=el('button',label,style);b.type='button';b.onclick=()=>run(fn);return b}
async function call(path,data){
  const r=await fetch(path,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),cache:'no-store',redirect:'error'});
  const result=await r.json().catch(()=>({}));
  if(!r.ok){const error=new Error(result.error||('Request failed ('+r.status+')'));error.status=r.status;throw error}
  return result;
}
const api=(path,data)=>call('/customer/api/'+path,data);
const platform=(path,data)=>call('/customer-admin/api/'+path,data);
async function run(fn){
  if(working)return;working=true;
  try{msg('');await fn()}catch(e){msg(e.message||'Request could not be completed.')}finally{working=false}
}
function on(id,fn){$(id).onclick=()=>run(fn)}
function submit(id,fn){$(id).onsubmit=e=>{e.preventDefault();run(fn)}}
function showInvite(result){
  $('issued-code').value=result.invite;$('invitation').hidden=false;$('invitation').scrollIntoView({behavior:'smooth',block:'center'});
}
function closeInvite(){$('issued-code').value='';$('invitation').hidden=true}
on('copy-code',async()=>{await navigator.clipboard.writeText($('issued-code').value);msg('Invitation copied.')});
on('close-code',closeInvite);
on('open-enrollment',openEnrollment);
// Native JSON helpers are newer than WebAuthn itself. Support browsers that
// implement WebAuthn but lack those conveniences; server verification is unchanged.
function decodeCredentialBytes(value){
  if(typeof value!=='string'||!value.length||!/^[A-Za-z0-9_-]+$/.test(value)||value.length%4===1)throw Error('Invalid passkey options.');
  const base=value.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(value.length/4)*4,'=');
  return Uint8Array.from(atob(base),c=>c.charCodeAt(0));
}
function encodeCredentialBytes(value){
  if(value==null)return null;
  const bytes=value instanceof ArrayBuffer?new Uint8Array(value):new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
  let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function parsePasskeyOptions(opts,register){
  const method=register?'parseCreationOptionsFromJSON':'parseRequestOptionsFromJSON';
  if(typeof PublicKeyCredential[method]==='function')return PublicKeyCredential[method](opts);
  const result={...opts,challenge:decodeCredentialBytes(opts.challenge)};
  if(register)result.user={...opts.user,id:decodeCredentialBytes(opts.user.id)};
  const list=register?'excludeCredentials':'allowCredentials';
  if(opts[list])result[list]=opts[list].map(item=>({...item,id:decodeCredentialBytes(item.id)}));
  return result;
}
function extensionJSON(value){
  if(value instanceof ArrayBuffer||ArrayBuffer.isView(value))return encodeCredentialBytes(value);
  if(Array.isArray(value))return value.map(extensionJSON);
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,extensionJSON(item)]));
  return value;
}
function passkeyResponse(credential,register){
  if(typeof credential.toJSON==='function')return credential.toJSON();
  const r=credential.response;
  const response={clientDataJSON:encodeCredentialBytes(r.clientDataJSON)};
  if(register){
    response.attestationObject=encodeCredentialBytes(r.attestationObject);
    if(typeof r.getTransports==='function')response.transports=r.getTransports();
  }else{
    response.authenticatorData=encodeCredentialBytes(r.authenticatorData);
    response.signature=encodeCredentialBytes(r.signature);
    response.userHandle=encodeCredentialBytes(r.userHandle);
  }
  return {id:credential.id,rawId:encodeCredentialBytes(credential.rawId),type:credential.type,
    ...(credential.authenticatorAttachment?{authenticatorAttachment:credential.authenticatorAttachment}:{}),
    response,clientExtensionResults:extensionJSON(credential.getClientExtensionResults())};
}
async function ensurePasskeys(register){
  if(!window.PublicKeyCredential||typeof navigator.credentials?.[register?'create':'get']!=='function')throw Error('Passkeys are not available in this browser. Open this workspace in Chrome, Edge, Safari or another passkey-enabled browser on your device.');
}
async function webAuth(register){
  await ensurePasskeys(register);
  const purpose=register?'register':'login',prefix='/customer/auth/'+purpose+'/';
  const data=register?{invite:$('invite-code').value.trim(),name:$('member-name').value.trim()}:{};
  let opts;
  try{opts=await call(prefix+'begin',data)}catch(e){
    if(register&&e.status===403){
      $('invite-code').value='';
      throw Error('Enrollment was rejected. Check the display name and request a fresh company invitation.');
    }
    throw e;
  }
  let credential;
  try{
    credential=register?await navigator.credentials.create({publicKey:parsePasskeyOptions(opts,true)}):await navigator.credentials.get({publicKey:parsePasskeyOptions(opts,false)});
  }catch(e){
    if(e?.name==='NotSupportedError')throw Error('This browser or security device cannot create the required passkey. Open the workspace in a passkey-enabled browser on your device or use a compatible security key.');
    if(e?.name==='InvalidStateError'&&register)throw Error('A matching passkey already exists. Try signing in, or ask your workspace owner to verify your membership.');
    throw Error(register?'Passkey creation was not completed. Choose your device or security key and approve the prompt. Your invitation remains entered.':'Passkey sign-in was not completed. Choose your passkey and approve the device prompt.');
  }
  if(!credential)throw Error('Device verification was not completed. Try again.');
  await call(prefix+'finish',{...data,response:passkeyResponse(credential,register)});
  $('invite-code').value='';
  await refreshPortal();msg(register?'Company membership created.':'Signed in.');
}
function resetForm(){
  editing=null;HTMLFormElement.prototype.reset.call($('campaign-form'));$('form-title').textContent='New campaign draft';$('save').textContent='Save draft';
}
function renderCampaigns(list){
  const root=$('campaigns');root.replaceChildren();
  if(!list.length){root.append(el('p','No campaigns yet.','empty'));return}
  for(const c of list){
    const card=el('article',undefined,'card'),head=el('div',undefined,'heading'),text=el('div');
    text.append(el('h3',c.title),el('p',c.channel+' · '+c.planned_date,'muted'));head.append(text,el('span',c.state==='ready'?'Approved':c.state,'status'));
    card.append(head,el('p',c.content,'snippet'));
    if(opsReady){
      const asset=assetList.find(a=>a.id===attachments.get(c.id));
      if(asset){const link=el('a','Open in Google Drive: '+asset.name);link.href='https://drive.google.com/file/d/'+encodeURIComponent(asset.drive_id)+'/view';link.target='_blank';link.rel='noopener noreferrer';card.append(link)}
      if((user.role==='owner'||(user.role==='editor'&&c.state==='draft'))&&assetList.length){
        const label=el('label','Campaign media'),select=el('select');const none=el('option','No attached file');none.value='';select.append(none);
        for(const a of assetList){const o=el('option',a.name);o.value=a.id;select.append(o)}
        select.value=asset?.id||'';label.append(select);
        card.append(label,action('Save media attachment',async()=>{if(c.state==='ready'&&!confirm('Changing media returns this campaign to draft and invalidates its delivery. Continue?'))return;await api('campaigns/'+c.id+'/media',{revision:c.revision,asset:select.value||null});await refreshAll();msg('Attachment saved. Campaign requires approval.')}))
      }
    }
    const actions=el('div',undefined,'actions');
    if(user.role==='owner'||(user.role==='editor'&&c.state==='draft')){
      actions.append(action('Edit',()=>{editing=c;$('title').value=c.title;$('channel').value=c.channel;$('planned-date').value=c.planned_date;$('content').value=c.content;$('form-title').textContent='Edit campaign';$('save').textContent='Save changes';$('editor').scrollIntoView({behavior:'smooth'})}));
    }
    if(user.role==='owner'){
      const state=c.state==='draft'?'ready':'draft';
      actions.append(action(state==='ready'?'Approve draft':'Return to draft',async()=>{await api('campaigns/'+c.id+'/state',{revision:c.revision,state});await refreshAll()}));
      actions.append(action('Archive',async()=>{if(!confirm('Archive this campaign? It will leave the active calendar.'))return;await api('campaigns/'+c.id+'/state',{revision:c.revision,state:'archived'});await refreshAll()}));
    }
    if(actions.childNodes.length)card.append(actions);root.append(card);
  }
}
async function refreshCampaigns(){const r=await api('campaigns');campaignList=r.campaigns;renderCampaigns(campaignList);if(r.more)msg('The active campaign list is limited to 250 items.')}
function renderOperations(deliveries,events){
  const root=$('drive-assets');root.replaceChildren();
  if(!assetList.length)root.append(el('p','No Drive file references registered.','empty'));
  for(const a of assetList){const row=el('article',undefined,'card');const link=el('a',a.name);link.href='https://drive.google.com/file/d/'+encodeURIComponent(a.drive_id)+'/view';link.target='_blank';link.rel='noopener noreferrer';row.append(link,el('p',a.kind+' · Access controlled by Google Drive','muted'));root.append(row)}
  const select=$('delivery-campaign');select.replaceChildren();const empty=el('option','Choose an approved campaign');empty.value='';select.append(empty);
  for(const c of campaignList.filter(c=>c.state==='ready')){const o=el('option',c.title+' · '+c.channel);o.value=c.id;select.append(o)}
  const list=$('deliveries');list.replaceChildren();
  if(!deliveries.length)list.append(el('p','No manual deliveries scheduled.','empty'));
  const states={planned:'Scheduled — manual',due:'Due — manual action required',reported:'Operator-reported publication',cancelled:'Cancelled',invalidated:'Invalidated — campaign changed'};
  for(const d of deliveries){
    const row=el('article',undefined,'card');row.append(el('h3',d.title+' · '+d.channel),el('p',new Date(d.scheduled*1000).toLocaleString()+' · '+states[d.state]));
    if(d.receipt)row.append(el('p','Operator receipt: '+d.receipt,'muted'));
    if(user.role==='owner'&&['planned','due','invalidated'].includes(d.state)){
      const buttons=el('div',undefined,'actions');
      buttons.append(action('Cancel delivery',async()=>{if(!confirm('Cancel this manual delivery?'))return;await api('deliveries/'+d.id+'/cancel',{});await refreshAll()}));
      if(d.state==='due')buttons.append(action('Record completed external post',async()=>{const receipt=prompt('Enter the actual post URL or publication reference.');if(!receipt)return;if(!confirm('Confirm the post was already published outside this workspace.'))return;await api('deliveries/'+d.id+'/report',{confirm:true,receipt});await refreshAll()}));
      row.append(buttons);
    }list.append(row)
  }
  const audit=$('audit-events');audit.replaceChildren();for(const e of events)audit.append(el('p',new Date(e.created*1000).toLocaleString()+' · '+e.action,'muted'));
}
async function refreshAll(){
  await refreshCampaigns();
  try{
    await api('operations');
    const [media,delivery,audit]=await Promise.all([api('drive-assets'),api('deliveries'),user.role==='owner'?api('audit'):Promise.resolve({events:[]})]);
    assetList=media.assets;attachments=new Map(media.attachments.map(a=>[a.campaign_id,a.asset_id]));opsReady=true;
    $('operations').hidden=false;$('drive-form').hidden=user.role==='viewer';$('delivery-form').hidden=user.role!=='owner';$('audit-panel').hidden=user.role!=='owner';
    renderCampaigns(campaignList);renderOperations(delivery.deliveries,audit.events);
  }catch(e){opsReady=false;assetList=[];attachments.clear();$('operations').hidden=true;renderCampaigns(campaignList);msg('Media and delivery unavailable: '+e.message)}
}
async function refreshMembers(){
  const {members}=await api('members'),root=$('members');root.replaceChildren();
  for(const m of members){const row=el('div',undefined,'card'),head=el('div',undefined,'heading');head.append(el('span',m.name+' · '+m.role+' · '+m.status));if(m.role!=='owner'&&m.status==='active')head.append(action('Suspend',async()=>{if(!confirm('Suspend this team member and revoke their sessions?'))return;await api('members/suspend',{id:m.id});await refreshMembers()}));row.append(head);root.append(row)}
}
const commercialStates={requested:'Requested',invoiced:'Invoice available',approved:'Approved for activation',active:'Active',delivered:'Delivery confirmed',suspended:'Suspended',cancelled:'Cancelled'};
function renderServiceOrders(root,model,isAdmin=false,tenant=null){
  root.replaceChildren();
  if(!model.orders.length)root.append(el('p','No service orders yet.','empty'));
  for(const order of model.orders){
    const service=model.catalog.find(s=>s.id===order.service);
    const card=el('article',undefined,'card'),head=el('div',undefined,'heading');
    head.append(el('h3',service.name),el('span',commercialStates[order.state],'status'));card.append(head);
    if(order.invoice_ref)card.append(el('p','Invoice: '+order.invoice_ref,'muted'));
    if(order.invoice_url&&order.state==='invoiced'){
      const link=el('a','Open secure Stripe invoice');link.href=order.invoice_url;link.target='_blank';link.rel='noopener noreferrer';card.append(link);
    }
    if(order.service!=='marketing')card.append(el('p','Access and fulfillment are coordinated by MEDTells; this record does not grant access to external systems.','muted'));
    if(isAdmin){
      for(const [field,title] of [['approval_ref','Approval reference'],['activation_ref','Activation reference'],['delivery_ref','Delivery reference'],['suspension_ref','Management reference']])if(order[field])card.append(el('p',title+': '+order[field],'muted'));
      const available={requested:['invoice','cancel'],invoiced:['approve','cancel'],approved:['activate','cancel'],active:['deliver','suspend'],delivered:['suspend'],suspended:['resume','cancel'],cancelled:[]}[order.state];
      if(available.length){
        const labels={invoice:'Record issued invoice',approve:'Confirm payment or agreed terms',activate:'Confirm service activation',deliver:'Confirm completed delivery',suspend:'Suspend service',resume:'Approve reactivation',cancel:'Cancel order'};
        const instructions={invoice:'Enter the reference and hosted link of the actual invoice issued through Stripe.',approve:'Verify payment or signed agreed terms outside this workspace before approval.',activate:order.service==='marketing'?'Confirm activation authorization. This enables marketing workspace access for new commercial tenants.':'Confirm actual provisioning with the service owner or partner first.',deliver:'Confirm completed fulfillment with a non-sensitive receipt or handover reference.',suspend:order.service==='marketing'?'Confirm suspension. New commercial tenants will lose marketing access.':'First revoke external access with the service owner or partner.',resume:'Reconfirm approval; a separate activation is still required.',cancel:'Confirm that cancellation and any billing reconciliation have been handled outside this workspace.'};
        const form=el('form'),choice=el('select'),cl=el('label','Action'),ref=el('input'),rl=el('label','Reference (no credentials or patient data)'),url=el('input'),ul=el('label','Hosted Stripe invoice link'),note=el('p',undefined,'muted'),button=el('button');
        for(const value of available){const option=el('option',labels[value]);option.value=value;choice.append(option)}
        ref.required=true;ref.maxLength=120;url.type='url';url.maxLength=2048;url.autocomplete='off';rl.append(ref);ul.append(url);cl.append(choice);button.type='submit';
        const update=()=>{const a=choice.value;note.textContent=instructions[a];button.textContent=labels[a];ul.hidden=a!=='invoice';url.required=a==='invoice'};
        choice.onchange=update;update();form.append(cl,note,rl,ul,button);
        form.onsubmit=e=>{e.preventDefault();run(async()=>{
          const a=choice.value;
          if(!confirm(instructions[a]+' Continue?'))return;
          const data={revision:order.revision,reference:ref.value.trim(),confirm:true};
          if(a==='invoice')data.invoice_url=url.value.trim();
          const updated=await platform('commercial/'+tenant+'/'+order.service+'/'+a,data);
          renderServiceOrders(root,updated,true,tenant);msg('Service record updated.');
        })};card.append(form);
      }
    }
    root.append(card);
  }
}
async function refreshCommercial(){
  const model=await api('commercial');
  $('commercial').hidden=false;
  renderServiceOrders($('service-orders'),model);
  const choices=$('service-choices');choices.replaceChildren();
  const existing=new Set(model.orders.map(o=>o.service));
  for(const service of model.catalog.filter(s=>!existing.has(s.id))){
    const label=el('label'),box=el('input');box.type='checkbox';box.value=service.id;box.name='service';label.append(box,el('span',service.name));choices.append(label);
  }
  $('service-form').hidden=user.role!=='owner'||!choices.childNodes.length;
  $('marketing-workspace').hidden=!model.marketingAccess;
  if(!model.marketingAccess){campaignList=[];assetList=[];attachments.clear();opsReady=false;$('campaigns').replaceChildren();$('drive-assets').replaceChildren();$('deliveries').replaceChildren();$('audit-events').replaceChildren();$('delivery-campaign').replaceChildren();resetForm();$('drive-form').reset();$('delivery-form').reset()}
  else await refreshAll();
}
async function refreshPortal(){
  try{user=await api('session')}catch(e){if(e.status!==403)throw e;user=null}
  $('signin').hidden=!!user;$('workspace').hidden=!user;
  if(!user){$('commercial').hidden=true;$('marketing-workspace').hidden=true;$('service-orders').replaceChildren();$('service-choices').replaceChildren();campaignList=[];assetList=[];attachments.clear();opsReady=false;$('operations').hidden=true;$('drive-assets').replaceChildren();$('deliveries').replaceChildren();$('audit-events').replaceChildren();$('delivery-campaign').replaceChildren();$('drive-form').reset();$('delivery-form').reset();closeInvite();$('campaigns').replaceChildren();$('members').replaceChildren();resetForm();return}
  $('company-name').textContent=user.tenant;$('identity').textContent=user.name+' · '+user.role;
  $('editor').hidden=user.role==='viewer';$('team').hidden=user.role!=='owner';
  await refreshCommercial();if(user.role==='owner')await refreshMembers();
}
async function refreshAdmin(){
  const {tenants}=await platform('tenants'),root=$('tenants');root.replaceChildren();
  if(!tenants.length)root.append(el('p','No customer companies have been provisioned.','empty'));
  for(const t of tenants){const row=el('article',undefined,'card'),head=el('div',undefined,'heading'),label=el('div');
    label.append(el('h3',t.name),el('p',t.members+' active member(s) · '+t.status,'muted'));head.append(label,el('span',t.status,'status'));row.append(head);
    const actions=el('div',undefined,'actions');if(t.status==='active')actions.append(action('Issue owner invitation',async()=>showInvite(await platform('invite',{tenant:t.id,role:'owner'}))));
    const status=t.status==='active'?'suspended':'active';actions.append(action(status==='suspended'?'Suspend workspace':'Reactivate workspace',async()=>{if(!confirm('Change this company workspace to '+status+'?'))return;await platform('status',{tenant:t.id,status});await refreshAdmin()}));row.append(actions);
    const details=el('details'),summary=el('summary','Service orders & fulfillment'),orders=el('div');details.append(summary,orders);
    details.ontoggle=()=>{if(details.open)run(async()=>renderServiceOrders(orders,await platform('commercial/'+t.id),true,t.id))};row.append(details);root.append(row)}
}
if(admin){
  $('executive-link').hidden=false;$('admin').hidden=false;$('open-enrollment').hidden=false;
  submit('new-tenant',async()=>{const result=await platform('tenants',{name:$('tenant-name').value});HTMLFormElement.prototype.reset.call($('new-tenant'));showInvite(result);await refreshAdmin();msg('Company workspace created.')});
  on('admin-refresh',refreshAdmin);run(refreshAdmin);
}else{
  on('login',()=>webAuth(false));
  submit('register',()=>webAuth(true));
  on('logout',async()=>{await call('/customer/auth/logout',{});await refreshPortal();msg('Signed out.')});
  on('refresh',refreshCommercial);on('ops-refresh',refreshCommercial);on('commercial-refresh',refreshCommercial);
  submit('service-form',async()=>{const services=[...$('service-choices').querySelectorAll('input:checked')].map(x=>x.value);if(!services.length)throw Error('Select one or more services.');await api('commercial/request',{services});await refreshCommercial();msg('Service request submitted. MEDTells will issue your invoice after confirming scope.');});
  submit('drive-form',async()=>{await api('drive-assets',{name:$('drive-name').value,url:$('drive-url').value,kind:$('drive-kind').value});$('drive-form').reset();await refreshAll();msg('Drive file reference registered. No file was copied.')});
  submit('delivery-form',async()=>{const c=campaignList.find(x=>x.id===$('delivery-campaign').value),scheduled=Math.floor(new Date($('delivery-time').value).getTime()/1000);if(!c||!Number.isFinite(scheduled))throw Error('Choose an approved campaign and publication time.');if(!confirm('Schedule a manual delivery? This will not automatically publish to a social network.'))return;await api('deliveries',{campaign:c.id,revision:c.revision,scheduled,confirm:true});$('delivery-form').reset();await refreshAll();msg('Manual delivery scheduled.')});
  on('reset',resetForm);
  submit('campaign-form',async()=>{
    const data={title:$('title').value,content:$('content').value,channel:$('channel').value,planned_date:$('planned-date').value};
    if(editing)await api('campaigns/'+editing.id+'/edit',{...data,revision:editing.revision});
    else await api('campaigns',data);
    resetForm();await refreshAll();msg('Campaign saved as draft.');
  });
  submit('team-invite',async()=>showInvite(await api('invite',{role:$('team-role').value})));
  // Consume the tab-local handoff before any asynchronous network request.
  const invitation=receiveEnrollment();
  run(async()=>{await refreshPortal();prepareEnrollment(invitation)});
}

