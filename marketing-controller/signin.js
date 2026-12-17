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
