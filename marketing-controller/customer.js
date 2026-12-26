'use strict';
const $=id=>document.getElementById(id),admin=document.body.dataset.mode==='admin';
const msg=text=>$('message').textContent=text;
let user=null,editing=null,working=false;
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
async function ensurePasskeys(register){
  if(!window.PublicKeyCredential||!PublicKeyCredential[register?'parseCreationOptionsFromJSON':'parseRequestOptionsFromJSON'])throw Error('Use a current passkey-enabled browser.');
}
async function webAuth(register){
  await ensurePasskeys(register);
  const purpose=register?'register':'login',prefix='/customer/auth/'+purpose+'/';
  const data=register?{invite:$('invite-code').value.trim(),name:$('member-name').value.trim()}:{};
  try{
    const opts=await call(prefix+'begin',data);
    const credential=register?await navigator.credentials.create({publicKey:PublicKeyCredential.parseCreationOptionsFromJSON(opts)}):await navigator.credentials.get({publicKey:PublicKeyCredential.parseRequestOptionsFromJSON(opts)});
    if(!credential)throw Error('Device verification was not completed.');
    await call(prefix+'finish',{...data,response:credential.toJSON()});
    $('invite-code').value='';
    await refreshPortal();msg(register?'Company membership created.':'Signed in.');
  }finally{if(register)$('invite-code').value=''}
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
    card.append(head,el('p',c.content,'snippet'));const actions=el('div',undefined,'actions');
    if(user.role==='owner'||(user.role==='editor'&&c.state==='draft')){
      actions.append(action('Edit',()=>{editing=c;$('title').value=c.title;$('channel').value=c.channel;$('planned-date').value=c.planned_date;$('content').value=c.content;$('form-title').textContent='Edit campaign';$('save').textContent='Save changes';$('editor').scrollIntoView({behavior:'smooth'})}));
    }
    if(user.role==='owner'){
      const state=c.state==='draft'?'ready':'draft';
      actions.append(action(state==='ready'?'Approve draft':'Return to draft',async()=>{await api('campaigns/'+c.id+'/state',{revision:c.revision,state});await refreshCampaigns()}));
      actions.append(action('Archive',async()=>{if(!confirm('Archive this campaign? It will leave the active calendar.'))return;await api('campaigns/'+c.id+'/state',{revision:c.revision,state:'archived'});await refreshCampaigns()}));
    }
    if(actions.childNodes.length)card.append(actions);root.append(card);
  }
}
async function refreshCampaigns(){const r=await api('campaigns');renderCampaigns(r.campaigns);if(r.more)msg('The active campaign list is limited to 250 items.')}
async function refreshMembers(){
  const {members}=await api('members'),root=$('members');root.replaceChildren();
  for(const m of members){const row=el('div',undefined,'card'),head=el('div',undefined,'heading');head.append(el('span',m.name+' · '+m.role+' · '+m.status));if(m.role!=='owner'&&m.status==='active')head.append(action('Suspend',async()=>{if(!confirm('Suspend this team member and revoke their sessions?'))return;await api('members/suspend',{id:m.id});await refreshMembers()}));row.append(head);root.append(row)}
}
async function refreshPortal(){
  try{user=await api('session')}catch(e){if(e.status!==403)throw e;user=null}
  $('signin').hidden=!!user;$('workspace').hidden=!user;
  if(!user){closeInvite();$('campaigns').replaceChildren();$('members').replaceChildren();resetForm();return}
  $('company-name').textContent=user.tenant;$('identity').textContent=user.name+' · '+user.role;
  $('editor').hidden=user.role==='viewer';$('team').hidden=user.role!=='owner';
  await refreshCampaigns();if(user.role==='owner')await refreshMembers();
}
async function refreshAdmin(){
  const {tenants}=await platform('tenants'),root=$('tenants');root.replaceChildren();
  if(!tenants.length)root.append(el('p','No customer companies have been provisioned.','empty'));
  for(const t of tenants){const row=el('article',undefined,'card'),head=el('div',undefined,'heading'),label=el('div');
    label.append(el('h3',t.name),el('p',t.members+' active member(s) · '+t.status,'muted'));head.append(label,el('span',t.status,'status'));row.append(head);
    const actions=el('div',undefined,'actions');if(t.status==='active')actions.append(action('Issue owner invitation',async()=>showInvite(await platform('invite',{tenant:t.id,role:'owner'}))));
    const status=t.status==='active'?'suspended':'active';actions.append(action(status==='suspended'?'Suspend workspace':'Reactivate workspace',async()=>{if(!confirm('Change this company workspace to '+status+'?'))return;await platform('status',{tenant:t.id,status});await refreshAdmin()}));row.append(actions);root.append(row)}
}
if(admin){
  $('executive-link').hidden=false;$('admin').hidden=false;
  submit('new-tenant',async()=>{const result=await platform('tenants',{name:$('tenant-name').value});HTMLFormElement.prototype.reset.call($('new-tenant'));showInvite(result);await refreshAdmin();msg('Company workspace created.')});
  on('admin-refresh',refreshAdmin);run(refreshAdmin);
}else{
  on('login',()=>webAuth(false));
  submit('register',()=>webAuth(true));
  on('logout',async()=>{await call('/customer/auth/logout',{});await refreshPortal();msg('Signed out.')});
  on('refresh',refreshCampaigns);on('reset',resetForm);
  submit('campaign-form',async()=>{
    const data={title:$('title').value,content:$('content').value,channel:$('channel').value,planned_date:$('planned-date').value};
    if(editing)await api('campaigns/'+editing.id+'/edit',{...data,revision:editing.revision});
    else await api('campaigns',data);
    resetForm();await refreshCampaigns();msg('Campaign saved.');
  });
  submit('team-invite',async()=>showInvite(await api('invite',{role:$('team-role').value})));
  run(refreshPortal);
}
