// Verify full reference fidelity and route geometry, including bridge crossings.
// Usage: bun scripts/class-full-check.js
import assert from 'node:assert/strict';
import path from 'node:path';
import {MODEL} from './gen-erd.js';
import {classSheets} from './class-specs.js';
import {fullClassModel as M,fullClassSpec as S} from './class-full-spec.js';
const base=path.resolve(import.meta.dir,'../diagrams/class');
const svg=await Bun.file(path.join(base,'class-full-fields.svg')).text();
const decode=t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const compact=t=>t.replace(/\s+/g,' ').trim();
const flatten=m=>typeof m==='string'?m:[].concat(m.text).join(' ');
const details=classSheets.filter(s=>!s.slug.endsWith('overview'));
assert.equal(M.classes.length,24);
assert.equal(new Set(M.classes.map(c=>c.name)).size,24);
let fields=0,operations=0;
for(const c of M.classes){
 const match=svg.match(new RegExp(`<g id="${S.slug}-cls-${c.id}" data-class="${c.id}">([\\s\\S]*?)</g>`));
 assert.ok(match,`missing ${c.name}`);
 const texts=[...match[1].matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map(m=>decode(m[1]));
 assert.ok(!texts.includes('…'),`folded member ${c.name}`);
 const entity=MODEL.entities[c.name];
 if(entity)for(const f of entity.fields){assert.equal(texts.filter(t=>t.startsWith(`+ ${f.name}:`)).length,1,`${c.name}.${f.name}`);fields++;}
 for(const o of c.ops){assert.ok(compact(texts.join(' ')).includes(compact(flatten(o))),`operation ${c.name}.${flatten(o)}`);operations++;}
 // Every explicit operation from its owning detail sheet must survive.
 const source=details.flatMap(s=>s.classes).find(x=>x.id===c.id&&!x.external&&x.ops);
 for(const o of source?.ops||[]){
  const text=flatten(o);if(text==='…')continue;
  for(const part of text.split(' · '))assert.ok(compact(texts.join(' ')).includes(compact(part)),`lost detail operation ${c.name}.${part}`);
 }
}
assert.equal(fields,127);
assert.equal(operations,57);
assert.equal(M.edges.length,MODEL.rels.length+5);
for(const r of MODEL.rels)assert.equal(M.edges.filter(e=>e.key===r.key).length,1,`relationship ${r.key}`);
const segs=M.edges.flatMap((e,i)=>e.points.slice(1).map((b,k)=>({a:e.points[k],b,i,k})));
for(const s of segs){
 assert.ok(s.a[0]===s.b[0]||s.a[1]===s.b[1],'diagonal');
 for(const b of Object.values(M.boxes)){
  const penetrates=s.a[0]===s.b[0]
   ?s.a[0]>b.left&&s.a[0]<b.right&&Math.max(Math.min(s.a[1],s.b[1]),b.top)<Math.min(Math.max(s.a[1],s.b[1]),b.bottom)
   :s.a[1]>b.top&&s.a[1]<b.bottom&&Math.max(Math.min(s.a[0],s.b[0]),b.left)<Math.min(Math.max(s.a[0],s.b[0]),b.right);
  assert.ok(!penetrates,`route through ${b.name}: ${M.edges[s.i].key}`);
 }
}
for(const c of M.crossings){
 const e=M.edges[c.i],a=e.points[c.seg],b=e.points[c.seg+1];
 assert.ok(Math.min(Math.abs(a[0]-c.x),Math.abs(b[0]-c.x))>=16,`bridge too close to elbow ${e.key}`);
 assert.ok(S.edges[c.i].path.includes(`${c.x} ${c.y-8}`),`missing bridge ${e.key}`);
 for(const box of Object.values(M.boxes))assert.ok(!(c.x+8>box.left&&c.x-8<box.right&&c.y>box.top&&c.y-8<box.bottom),`bridge overlaps ${box.name}`);
}
// Ports must not share a point, even for self references.
for(const id of Object.keys(M.boxes)){
 const pts=M.edges.flatMap(e=>[...(e.from===id?[e.a.pt]:[]),...(e.to===id?[e.b.pt]:[])]);
 for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++)assert.ok(Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])>=12,`crowded ports ${id}`);
}
console.log({classes:24,entityFields:fields,displayedOperations:operations,relationships:M.edges.length,bridgedCrossings:M.crossings.length,fidelity:'complete',geometry:'PASS'});
