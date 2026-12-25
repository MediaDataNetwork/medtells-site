// Manifest contains only already-public catalog IDs, paths and timings.
export function eligiblePrograms(manifest, catalog, now=Date.now()) {
 if(!manifest || manifest.version!==1 || !Number.isSafeInteger(manifest.epochMs) ||
    manifest.epochMs<0 || manifest.epochMs>now || !Array.isArray(manifest.programs) ||
    manifest.programs.length>1000 || Object.keys(manifest).some(k=>!['version','epochMs','programs'].includes(k))) throw Error('Invalid schedule manifest');
 const publicById=new Map(catalog.programs.map(p=>[p.id,p]));
 const seen=new Set(), entries=[];
 for(const entry of manifest.programs) {
  if(!entry || Object.keys(entry).sort().join(',')!=='durationSeconds,id,mediaPath' ||
     typeof entry.id!=='string' || seen.has(entry.id) || !Number.isSafeInteger(entry.durationSeconds) ||
     entry.durationSeconds<=0 || entry.durationSeconds>86400) throw Error('Invalid scheduled program');
  seen.add(entry.id);
  const program=publicById.get(entry.id);
  if(!program || !program.approved || !program.mediaPath || program.mediaPath!==entry.mediaPath ||
     (program.publishAt && Date.parse(program.publishAt)>manifest.epochMs)) continue;
  entries.push({...program,durationSeconds:entry.durationSeconds});
 }
 return entries;
}
