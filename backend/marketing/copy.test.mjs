import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
const js=readFileSync(new URL('../../marketing-controller/planner.js',import.meta.url),'utf8');
const {reviewCopy,draftSeries,nextMonday}=runInNewContext(js.slice(js.indexOf('function nextMonday('),js.indexOf('function planProduct('))+'\n({reviewCopy,draftSeries,nextMonday})',{crypto});
for(let brand=0;brand<5;brand++){
 const p={id:'new-'+brand,name:'Example '+brand,action:'See details',price:'$29 billed annually',url:'https://example.org',benefit:'Try **one** demo. https://example.org',brand,audience:'Businesses'};
 for(const channel of ['Facebook','Instagram','LinkedIn','YouTube','TikTok','Email','X']){
  const series=draftSeries(p,nextMonday(),[channel,channel,channel]);
  assert.equal(series.length,12);
  assert.equal(new Set(series.map(c=>c.title)).size,12);
  for(const c of series){
   assert(c.brand===brand&&c.productId===p.id&&c.status==='Draft'&&c.channel===channel);
   assert.equal(c.content.split(p.url).length,2);
   assert.equal(reviewCopy(p,c).length,0);
  }
 }
 assert(reviewCopy(p,{title:'Moibile',content:'LStay $23.95 coveearn'}).length>=3);
 assert(reviewCopy(undefined,{title:'Company',content:'Hello there'}).length===0);
}
console.log('420 product drafts passed');
