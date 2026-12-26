export const labels={family:'Family & inclusion',mission:'Mission spotlight'};
const local=(s,ext)=>typeof s==='string'&&/^\/(?!\/)[a-zA-Z0-9_./-]+$/.test(s)&&!s.includes('..')&&ext.test(s);
export function resolvePrograms(selection,catalog,now=Date.now()){
 if(!Array.isArray(selection?.programs)||!Array.isArray(catalog?.programs))return [];
 const entries=new Map(catalog.programs.map(p=>[p.id,p])),seen=new Set();
 return selection.programs.flatMap(s=>{const p=entries.get(s.id);if(!p||seen.has(s.id)||p.approved!==true||!Object.hasOwn(labels,s.category)||!local(p.mediaPath,/\.mp4$/i)||!local(s.poster,/\.(?:jpg|jpeg|webp|png)$/i)||p.publishAt&&(!Number.isFinite(Date.parse(p.publishAt))||Date.parse(p.publishAt)>now)||typeof p.title!=='string'||typeof p.description!=='string')return [];seen.add(s.id);return [{id:p.id,title:p.title,description:p.description,category:s.category,poster:s.poster,mediaPath:p.mediaPath,captions:p.captions===true,captionPath:local(p.captionPath,/\.vtt$/i)?p.captionPath:''}]})
}
export function filterPrograms(programs,category='all',query=''){const q=String(query).trim().toLowerCase();return programs.filter(p=>(category==='all'||p.category===category)&&(!q||[p.title,p.description,labels[p.category]].some(s=>s.toLowerCase().includes(q))))}
