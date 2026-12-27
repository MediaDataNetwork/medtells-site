import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../../marketing-controller/customer.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../../marketing-controller/customer.html',import.meta.url),'utf8');
const token='A'.repeat(43),key='medtells.customer.enrollment.v1';
const storage=()=>{
  const items=new Map();
  return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,String(v)),removeItem:k=>items.delete(k)};
};
class Element {
  constructor(){this.value='';this.hidden=true;this.childNodes=[];this.textContent='';this.open=false}
  append(...nodes){this.childNodes.push(...nodes)}
  replaceChildren(...nodes){this.childNodes=nodes}
  reset(){}
  scrollIntoView(){}
  focus(){this.focused=true}
}
async function app(mode,shared=storage()){
  const elements=new Map(),requests=[],navigation=[];
  let denyBegin=false,passkeyCalls=0;
  const $=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id)};
  const creds={parseCreationOptionsFromJSON:o=>o,parseRequestOptionsFromJSON:o=>o};
  const reply=(status,data)=>({status,ok:status<400,json:async()=>data});
  const ctx=vm.createContext({
    document:{body:{dataset:{mode}},getElementById:$,createElement:()=>new Element()},
    sessionStorage:shared,location:{assign:p=>navigation.push(p)},
    HTMLFormElement:Element,
    window:{PublicKeyCredential:creds},PublicKeyCredential:creds,
    navigator:{credentials:{create:async()=>{passkeyCalls++;throw Error('Device declined')},get:async()=>{passkeyCalls++;throw Error('Device declined')}}},
    fetch:async(path,opts)=>{
      requests.push({path,method:opts.method});
      if(path==='/customer-admin/api/tenants')return reply(200,{tenants:[]});
      if(path==='/customer/api/session')return reply(403,{error:'Not authorized'});
      if(path==='/customer/auth/register/begin')return denyBegin?reply(403,{error:'Not authorized'}):reply(200,{challenge:'synthetic'});
      throw Error('Unexpected request '+path);
    }
  });
  vm.runInContext(source,ctx);
  await new Promise(resolve=>setImmediate(resolve));
  return {$,ctx,requests,navigation,shared,eval:expr=>vm.runInContext(expr,ctx),deny:()=>denyBegin=true,passkeyCalls:()=>passkeyCalls};
}
assert.match(html,/<details id="invite-details">/);
assert.match(html,/<button id="open-enrollment" type="button" hidden>Open customer enrollment<\/button>/);
assert.match(html,/<input id="invite-code" type="password"/);
const a=await app('admin');
assert.equal(a.$('open-enrollment').hidden,false);
a.$('issued-code').value=token;a.$('invitation').hidden=false;
a.eval('openEnrollment()');
assert.deepEqual(a.navigation,['/customer/']);
assert.equal(a.$('issued-code').value,'');
assert.equal(a.$('invitation').hidden,true);
assert.equal(a.requests.length,1);
assert.equal(JSON.parse(a.shared.getItem(key)).code,token);
const customer=await app('portal',a.shared);
assert.equal(customer.shared.getItem(key),null);
assert.equal(customer.$('invite-code').value,token);
assert.equal(customer.$('invite-details').open,true);
assert.equal(customer.$('member-name').focused,true);
assert.equal(customer.$('open-enrollment').hidden,true);
assert.equal(customer.passkeyCalls(),0);
assert.deepEqual(customer.requests,[{path:'/customer/api/session',method:'GET'}]);
customer.$('member-name').value='Synthetic QA';
await assert.rejects(customer.eval('webAuth(true)'),/Passkey creation was not completed/);
assert.equal(customer.$('invite-code').value,token);
assert.equal(customer.passkeyCalls(),1);
assert.equal(customer.shared.getItem(key),null);
customer.deny();
await assert.rejects(customer.eval('webAuth(true)'),/Enrollment was rejected/);
assert.equal(customer.$('invite-code').value,'');
assert.equal(customer.passkeyCalls(),1);
const replay=await app('portal',a.shared);
assert.equal(replay.$('invite-code').value,'');
assert.equal(replay.passkeyCalls(),0);
replay.eval('user={role:"owner"};prepareEnrollment("'+token+'")');
assert.equal(replay.$('invite-code').value,'');
assert.match(replay.$('message').textContent,/already signed in/);
assert.equal(replay.passkeyCalls(),0);
for(const bad of [
  'malformed JSON',
  JSON.stringify({code:'wrong',issued:Date.now()}),
  JSON.stringify({code:token,issued:Date.now()-61000}),
  JSON.stringify({code:token,issued:Date.now()+60000})
]){
  const s=storage();s.setItem(key,bad);
  const p=await app('portal',s);
  assert.equal(p.$('invite-code').value,'');
  assert.equal(s.getItem(key),null);
  assert.equal(p.passkeyCalls(),0);
}
const b=await app('admin',{setItem(){throw Error('storage denied')},removeItem(){},getItem(){return null}});
b.$('invitation').hidden=false;b.$('issued-code').value=token;
assert.throws(()=>b.eval('openEnrollment()'),/still available to copy/);
assert.equal(b.$('issued-code').value,token);
assert.deepEqual(b.navigation,[]);
assert.throws(()=>replay.eval('openEnrollment()'),/Issue a company invitation first/);
console.log('Customer onboarding UI: admin-only handoff, fixed same-origin destination, one-time storage removal, expired/malformed rejection, blocked-storage fallback, and passkey retry passed. No production requests or credentials used.');
