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
  try{
    const opts=await post(action+'/begin');
    const cred=register?await navigator.credentials.create({publicKey:PublicKeyCredential.parseCreationOptionsFromJSON(opts)}):await navigator.credentials.get({publicKey:PublicKeyCredential.parseRequestOptionsFromJSON(opts)});
    const result=await post(action+'/finish',cred.toJSON());
    if(register)message.textContent='Pending owner approval. This public request ID expires in 24 hours. Give only this ID to the owner, then sign in after approval. '+result.fingerprint;
    else location.replace('/');
  }catch{message.textContent='No access granted. Check that your passkey was approved and try again.'}
}
document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>start(b.dataset.action));
