const message=document.getElementById('message');
async function post(path,data={}){
  const r=await fetch('/auth/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),redirect:'error'});
  if(!r.ok)throw Error();
  return r.json();
}
async function start(action){
  const register=action==='register';
  if(!window.PublicKeyCredential?.parseCreationOptionsFromJSON){message.textContent='Please use a current version of Chrome, Edge or Safari with passkeys enabled.';return}
  message.textContent='Follow your device’s passkey prompt.';
  let step='begin';
  try{
    const opts=await post(action+'/begin');
    step='device';
    const cred=register?await navigator.credentials.create({publicKey:PublicKeyCredential.parseCreationOptionsFromJSON(opts)}):await navigator.credentials.get({publicKey:PublicKeyCredential.parseRequestOptionsFromJSON(opts)});
    const data=cred.toJSON();
    step='finish';
    const result=await post(action+'/finish',data);
    if(register)message.textContent='Pending owner approval. This public request ID expires in 24 hours. Give only this ID to the owner, then sign in after approval. '+result.fingerprint;
    else location.replace('/');
  }catch(error){
    if(step==='begin')message.textContent='The server could not start this request. Check your connection and try again.';
    else if(step==='device'){
      if(error.name==='InvalidStateError')message.textContent='A passkey may already exist on this device. Try signing in with your approved passkey.';
      else if(error.name==='NotSupportedError')message.textContent='This device does not support the requested passkey. Use a passkey-enabled device.';
      else message.textContent='Device verification did not finish. '+(register?'No registration was submitted. Choose Request executive access and complete the device prompt.':'Choose Sign in with a passkey and complete the device prompt.');
    }else message.textContent=register?'Registration could not be confirmed. No request ID was received. Check your connection and try again.':'Sign-in could not be confirmed. Check your connection and use an approved passkey.';
  }
}
document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>start(b.dataset.action));

const byId=id=>document.getElementById(id);
byId('passwordAccess').onclick=()=>{
  const panel=byId('passwordPanel');
  panel.hidden=!panel.hidden;
  byId('passwordAccess').setAttribute('aria-expanded',String(!panel.hidden));
  if(!panel.hidden)byId('accessPassword').focus();
  else {byId('issuedPassword').type='password';byId('reveal').textContent='Show password'}
};
byId('requestPassword').onclick=async e=>{
  const button=e.currentTarget;
  button.disabled=true;
  try{
    const result=await post('password/request');
    byId('issuedPassword').value=result.password;
    byId('requestId').textContent=result.fingerprint;
    byId('issued').hidden=false;
    button.hidden=true;
    message.textContent='Password issued. Owner approval pending.';
  }catch{button.disabled=false;message.textContent='Could not issue a password. Wait a minute and try again.'}
};
byId('reveal').onclick=e=>{
  const field=byId('issuedPassword');
  field.type=field.type==='password'?'text':'password';
  e.currentTarget.textContent=field.type==='password'?'Show password':'Hide password';
};
byId('passwordLogin').onsubmit=async e=>{
  e.preventDefault();
  try{
    await post('password/login',{password:byId('accessPassword').value.trim()});
    location.replace('/');
  }catch{message.textContent='Sign-in failed. Check the password and owner approval, then try again in a minute.'}
};


if(new URLSearchParams(location.search).get('access')==='separate'){
  const notices=new Map([
    ['browser','Please open Marketing from the same browser where you signed into Master.'],
    ['expired','Master could not validate this request. Return to the Master dashboard and open Marketing again.'],
    ['service','The Master verification service is unavailable. Direct Marketing sign-in is still available.'],
    ['workspace','Marketing could not open a shared session. Please try again later.'],
    ['account','This Master account does not match the configured Marketing owner.'],
    ['approval','Your Master session was verified. Marketing access still requires active executive enrollment.']
  ]);
  const tip=notices.get(/^#(service-\d+|transport)$/.test(location.hash)?'service':location.hash.slice(1));
  if(tip)message.textContent=tip;
}
