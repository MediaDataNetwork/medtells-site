// Deterministic UTC linear-channel scheduling; no private media URLs or credentials.
export function schedule(programs, channel, epochMs, nowMs=Date.now()) {
 if(!Number.isSafeInteger(epochMs)||!Number.isSafeInteger(nowMs)||nowMs<epochMs) throw new RangeError('Invalid schedule clock');
 const entries=programs.filter(p=>p.approved===true&&p.channel===channel&&p.mediaPath&&(!p.publishAt||Date.parse(p.publishAt)<=epochMs));
 if(!entries.length)return null;
 if(entries.some(p=>!Number.isSafeInteger(p.durationSeconds)||p.durationSeconds<=0))throw new Error('Verified media durations required');
 const total=entries.reduce((n,p)=>n+p.durationSeconds*1000,0);
 if(!Number.isSafeInteger(total))throw new RangeError('Schedule duration overflow');
 const elapsed=nowMs-epochMs;
 const cycleStart=epochMs+Math.floor(elapsed/total)*total;
 let offset=elapsed%total, start=cycleStart;
 for(let i=0;i<entries.length;i++){
 const p=entries[i],duration=p.durationSeconds*1000;
 if(offset<duration)return {programId:p.id,mediaPath:p.mediaPath,offsetSeconds:offset/1000,startMs:start,endMs:start+duration,nextProgramId:entries[(i+1)%entries.length].id};
 offset-=duration;start+=duration;
 }
 throw new Error('Invalid schedule');
}
