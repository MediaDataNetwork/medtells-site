const assert=require('node:assert/strict'),fs=require('node:fs');
const d=require('../tv/free-programs/programs.json');
assert.equal(d.delivery,'external-links-only');assert.ok(d.programs.length>=25);assert.equal(new Set(d.programs.map(p=>p.id)).size,d.programs.length);
const hosts=new Set(['www.youtube.com','consumer.ftc.gov','www.loc.gov','science.nasa.gov','svs.gsfc.nasa.gov','www.cdc.gov','www.nia.nih.gov','www.nps.gov','www.si.edu','naturalhistory.si.edu']);
for(const p of d.programs){assert.ok(p.creator&&p.rights&&p.source&&p.title);for(const s of [p.url,p.source]){const u=new URL(s);assert.equal(u.protocol,'https:');assert.ok(hosts.has(u.hostname));assert.ok(!u.username&&!u.password)}}
assert.ok(fs.readFileSync('tv/cloud-media/index.html','utf8').includes('/tv/free-programs/'));assert.ok(fs.readFileSync('autism-tv/channel-3/index.html','utf8').includes('/tv/free-programs/?network=autism'));assert.ok(!fs.readFileSync('tv/free-programs/free.js','utf8').includes("createElement('iframe')"));console.log('PASS free program sources, links and non-embedding policy');

for(const category of ['Classic Films and History','Travel and Nature','Museums and Culture','Spanish Language Programming']){assert.ok(d.programs.some(p=>p.channel===category));assert.ok(fs.readFileSync('tv/free-programs/free.js','utf8').includes(category));}
