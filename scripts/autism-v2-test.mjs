import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync('autism-hub/'+p,'utf8');
const sw=read('sw.js'),cache=new Map(),handlers={},origin='https://example.test';
const self={location:{origin},addEventListener:(type,f)=>handlers[type]=f,skipWaiting(){},clients:{claim(){}}};
const caches={open:async()=>({addAll:async rs=>{for(const {url} of rs){
 const file=url.slice(1)+(url.endsWith('/')?'index.html':'');
 const buf=fs.readFileSync(file);
 assert.ok(buf.length);cache.set(url,buf);
}}}),match:async path=>cache.get(path),keys:async()=>[]};
vm.runInNewContext(sw,{self,caches,URL,Request:class{constructor(url){this.url=url}},fetch:async()=>{throw Error('offline')}});
let wait;
for(const type of ['install','activate']){handlers[type]({waitUntil:p=>wait=p});await wait}
let resultStatus;
const check=async()=>{
 handlers.message({data:'autism-hub-cache-status',ports:[{postMessage:value=>resultStatus=value}],waitUntil:p=>wait=p});
 await wait;
};
caches.open=async()=>({keys:async()=>Array.from(cache.keys(),path=>({url:origin+path}))});
await check();assert.equal(resultStatus.ready,true);assert.equal(resultStatus.count,cache.size);
const old=cache.get('/autism-hub/');cache.delete('/autism-hub/');
await check();assert.equal(resultStatus.ready,false);cache.set('/autism-hub/',old);
for(const [path,data] of cache){
 let result;
 handlers.fetch({request:{url:origin+path,method:'GET',mode:path.endsWith('/')?'navigate':'cors'},respondWith:p=>result=p});
 assert.equal(await result,data,path);
}
for(const path of ['/api/autism-v2/state','/autism-hub/?data=private','/autism-family-support/','/autism-hub/unlisted/']){
 handlers.fetch({request:{url:origin+path,method:'GET'},respondWith(){assert.fail(path)}});
}
const app=read('assets/app.js');
assert.doesNotMatch(app,/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|\.share\(|sms:|document\.cookie/);
const root={}, store={}, listeners={};
let failSave=false;
const localStorage=Object.defineProperties(store,{
 getItem:{value:k=>store[k]??null},
 setItem:{value:(k,v)=>{if(failSave)throw Error('quota');store[k]=v;}},
 removeItem:{value:k=>delete store[k]}
});
const document={getElementById:id=>id==='root'?root:null,addEventListener:(type,handler)=>(listeners[type]??=[]).push(handler),querySelector:()=>null,documentElement:{classList:{toggle(){}}}};
const fake={document,crypto,TextEncoder,TextDecoder,URL,localStorage,location:{pathname:'/autism-hub/',origin,protocol:'https:'},navigator:{userAgent:'Desktop',onLine:true},matchMedia:()=>({matches:false}),setTimeout,clearTimeout,clearInterval,addEventListener(){},console};
fake.window=fake;
const env=vm.createContext(fake);
for(const name of ['catalog','parents'])vm.runInContext(read('assets/'+name+'.js'),env);
const hook='window.testAPI={render,write,read,seal,unseal,derive,planPanel,cardPanel,phone,mode,forget,lockPhone,migrateLegacy,queue:()=>queue};';
vm.runInContext(app.replace(/\}\)\(\);\s*$/,hook+'})();'),env);
const api=fake.testAPI;
const pages=[...cache.keys()].filter(x=>x.endsWith('/')&&!x.endsWith('/classroom/'));
assert.equal(pages.length,26);
for(const path of pages){
 const html=cache.get(path).toString();
 assert.ok(html.includes("connect-src 'none'")&&html.includes("form-action 'none'"),path);
 fake.location.pathname=path;api.render();
 assert.match(root.innerHTML,/Privacy &amp; disclosures/);
 assert.match(root.innerHTML,/<h1>/);
 if(path==='/autism-hub/'){
  const grid=root.innerHTML.split('class="hub-quick-grid">')[1].split('</div>')[0];
  const tiles=grid.split('class="hub-quick"').slice(1);
  assert.match(tiles[0],/href="\/autism-hub\/parents\/".*Parental controls/);
  assert.match(tiles[1],/find-phone.*Find Phone/);
  assert.match(tiles[14],/data-quick="games".*Games/);
  assert.equal(tiles.filter(t=>t.includes('data-quick="games"')).length,1);
  assert.match(root.innerHTML,/Check installation &amp; offline access/);
  assert.match(root.innerHTML,/Coming Soon/);
 }
 assert.doesNotMatch(root.innerHTML,/Page not found|Remote device sharing|undefined|Not connected. Secure invitation/);
 assert.equal(root.innerHTML.includes('Donate to Support Autism'),path==='/autism-hub/',path);
 if(path.endsWith('/parents/'))assert.match(root.innerHTML,/find-phone.*Find Phone/);
 if(path.endsWith('/find-phone/')){
  assert.equal(root.innerHTML.match(/<summary>/g).length,4);
  for(const target of ['https://www.icloud.com/find/','https://www.android.com/find/','https://www.google.com/maps/']){
   assert.ok(root.innerHTML.includes('href="'+target+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"'));
  }
  assert.match(root.innerHTML,/Stop Sharing My Location/);
  assert.doesNotMatch(app,/navigator\.geolocation|getCurrentPosition|watchPosition/);
 }
 if(path.endsWith('/games/'))assert.match(root.innerHTML,/Pocket Garden.*Shape Studio/s);
}
assert.equal(api.phone(),false);
api.write('projects_daily',[{title:'PRIVATE TEST',done:false}]);
assert.deepEqual(store,{});
fake.navigator.userAgent='Android Mobile';
assert.equal(api.phone(),true);
const pass='temporary test sentence only';
const form={id:'vaultForm',elements:{pass:{value:pass},repeat:{value:pass}},isConnected:true,querySelector:()=>({}),reset(){}};
document.createElement=()=>({setAttribute(){},remove(){}});
document.body={append(){}};
fake.setTimeout=()=>1;
const submit=()=>listeners.submit.find(f=>f.toString().includes('vaultForm'))({target:form,preventDefault(){}});
await submit();
assert.match(api.mode(),/Encrypted/);
api.write('support',[1,2]);
await api.queue();
assert.ok(store.medtells_autism_private_v2);
assert.ok(!JSON.stringify(store).includes('PRIVATE TEST'));
api.lockPhone();assert.equal(api.read('support'),null);
delete form.elements.repeat;form.elements.pass.value='incorrect test sentence';
await submit();assert.equal(api.read('support'),null);
form.elements.pass.value=pass;await submit();
assert.equal(api.read('projects_daily')[0].title,'PRIVATE TEST');
assert.equal(api.read('support')[1],2);
fake.confirm=()=>true;
for(const cb of listeners.click){if(cb.toString().includes("==='clearData'"))cb({target:{id:'clearData'}})}
assert.equal(api.read('support'),null);assert.equal(store.medtells_autism_private_v2,undefined);
// Synthetic v1 records: no automatic deletion, explicit consent, conflicts, malformed
// originals, write failure, verified migration, lock/reload and decryption.
const prefix='medtells_autism_hub_v1_', older=prefix+'projects_daily';
const olderValue=JSON.stringify([{title:'OLDER SYNTHETIC TASK',done:false}]);
store[older]=olderValue;
store[prefix+'visual_routine']=JSON.stringify([1,3]);
store[prefix+'malformed']='not JSON';
store['unrelated-key']='untouched';
fake.navigator.userAgent='Desktop';
form.elements.repeat={value:pass};form.elements.pass.value=pass;
await submit();
assert.match(api.mode(),/Encrypted/);
assert.equal(store[older],olderValue);
api.write('projects_daily',[{title:'NEWER SYNTHETIC TASK',done:true}]);await api.queue();
const protect=listeners.click.find(cb=>cb.toString().includes("==='protectLegacy'"));
fake.confirm=()=>false;protect({target:{id:'protectLegacy'}});
assert.equal(store[older],olderValue);
failSave=true;
assert.equal(await api.migrateLegacy(),false);
assert.equal(store[older],olderValue);
assert.equal(store[prefix+'malformed'],'not JSON');
failSave=false;
assert.equal(await api.migrateLegacy(),true);
assert.equal(Object.keys(store).filter(k=>k.startsWith(prefix)).length,0);
assert.equal(store['unrelated-key'],'untouched');
assert.equal(api.read('projects_daily')[0].title,'NEWER SYNTHETIC TASK');
assert.equal(api.read('visual_routine')[1],3);
assert.equal(api.read('legacy_archive_v1').find(x=>x.key==='projects_daily').raw,olderValue);
assert.equal(api.read('legacy_archive_v1').find(x=>x.key==='malformed').raw,'not JSON');
assert.ok(!JSON.stringify(store).includes('OLDER SYNTHETIC TASK'));
api.lockPhone();
assert.equal(api.read('legacy_archive_v1'),null);
delete form.elements.repeat;await submit();
assert.equal(api.read('legacy_archive_v1').length,2);
// Repeat migration is safe if a stale tab recreates an original.
store[older]=olderValue;assert.equal(await api.migrateLegacy(),true);
assert.equal(api.read('legacy_archive_v1').length,2);
console.log('PASS consent gate, desktop legacy migration, conflict archive, quota failure, verified readback, unlock, retry and unrelated key isolation');
console.log('PASS',pages.length,'routes,',cache.size,'offline resources, donation isolation, games, temporary storage, encrypted save/lock/wrong passphrase/unlock/erase');
