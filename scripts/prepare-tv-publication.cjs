'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {catalog,enforceRights}=require('../tv/cloud-media/catalog.js');
const filename='tv/cloud-media/catalog.json';
function prepare(payload,current){
 assert.equal(typeof payload,'string');assert.ok(Buffer.byteLength(payload)<=60000,'Publication request exceeds 60 KB');
 const req=JSON.parse(payload);
 assert.ok(req&&typeof req==='object'&&!Array.isArray(req));
 assert.deepEqual(Object.keys(req).sort(),['baseSha256','catalog']);
 assert.match(req.baseSha256,/^[a-f0-9]{64}$/);
 assert.equal(crypto.createHash('sha256').update(current).digest('hex'),req.baseSha256,'Published catalog has changed; reload Media Manager and prepare a new request');
 const next=catalog(req.catalog);enforceRights(next,JSON.parse(fs.readFileSync('scripts/tv-legacy-rights-baseline.json','utf8')));enforceRights(next,JSON.parse(current));
 for(const p of next.programs) {
  assert.ok(!/drive\.google\.com|docs\.google\.com|(?:Bearer\s+[A-Za-z0-9._-]+)|-----BEGIN [A-Z ]*PRIVATE KEY-----/i.test(JSON.stringify(p)),'Private links or credentials are not allowed in public metadata');
 }
 return JSON.stringify(next,null,2)+'\n';
}
if(require.main===module){
 const next=prepare(process.env.TV_REQUEST,fs.readFileSync(filename));
 fs.writeFileSync(filename,next);console.log('Validated catalog update; private Drive files not accessed');
}
module.exports={prepare};
