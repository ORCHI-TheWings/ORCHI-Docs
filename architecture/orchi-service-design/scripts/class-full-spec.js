// Full reference view: overview package order, all detail fields and operations.
// Usage: bun scripts/class-full-spec.js [output directory]
import path from 'node:path';
import { classSheets, REV18_RULES, REV18_DECISIONS } from './class-specs.js';
import { MODEL, cardText } from './gen-erd.js';
import { buildSvg, buildHtml, classBox } from './gen-class.js';

const slug = 'class-full-fields';
const OUT = process.argv[2] || path.resolve(import.meta.dir, '../diagrams/class');
const W = 5664, H = 2896, STEP = 16;
const detail = classSheets.filter(s => !s.slug.endsWith('overview'));
const overview = classSheets.find(s => s.slug.endsWith('overview'));
const byId = new Map();
for (const sheet of detail) for (const c of sheet.classes) if (!c.external && !byId.has(c.id)) byId.set(c.id, c);
const byName = Object.fromEntries([...byId.values()].map(c => [c.name, c.id]));
// Preserve overview left-to-right package order and the entities' relative rows.
const positions = {
 user:[80,240], refreshToken:[80,800], partGroup:[560,800], membership:[560,1920], announcement:[80,1920],
 processingJob:[1168,240], jobService:[1168,800], jobResultHandler:[1168,1360],
 scoreFile:[2240,240], scoreVersion:[2240,800], score:[1760,1360], instrument:[1760,1920], scorePart:[2240,1920],
 annotation:[2848,240], accompanimentPart:[2848,1360], measure:[3328,1360], musicElement:[3328,1920],
 practiceReport:[3968,240], practiceSession:[3968,800], practiceRun:[3968,1360], comprehensiveFeedback:[3968,1920],
 pdfExportHandler:[2240,2400], recognitionResultHandler:[2848,2400], accompanimentResultHandler:[3328,2400],
};
const flatMember = m => typeof m === 'string' ? m : [].concat(m.text).join(' ');
const classes = [...byId.values()].map(source => {
 const [oldX,y] = positions[source.id];
 const x = Math.round(oldX * 1.25 / STEP) * STEP;
 const entity = MODEL.entities[source.name];
 const shown = new Map((source.attrs || []).filter(a => typeof a === 'string' && a.startsWith('+ ')).map(a => [a.match(/^\+ (\w+):/)?.[1],a]));
 const attrs = entity ? entity.fields.map(f => shown.get(f.name) || `+ ${f.name}: ${f.keys.some(k => k === 'PK' || k === 'FK') ? 'ID' : f.type}`) : [];
 // Operations folded into '…' on a detail sheet are listed in that class's `folded` and restored here.
 let ops = [...(source.ops || []).filter(o => flatMember(o) !== '…'), ...(source.folded || [])];
 if (source.id.endsWith('ResultHandler') || source.id === 'pdfExportHandler') {
  // Realizations in 05 have implicit interface operations; expand them in the full view.
  if (source.id !== 'jobResultHandler') ops = [...byId.get('jobResultHandler').ops];
 }
 const stereo = source.id === 'jobService' ? '«service»' : source.id === 'jobResultHandler' ? '«interface»' : undefined;
 return {...source, x,y,w:source.id==='practiceSession'?448:416, h:undefined, attrs,ops,stereo,external:false,focal:['scoreVersion','practiceSession'].includes(source.id)};
});
const boxes = Object.fromEntries(classes.map(c => [c.id, {...c, ...classBox(slug,c)}]));
const composition = new Set(['PartGroup.parent_group_id','Score.group_id','ScorePart.score_id','ScoreVersion.score_id','ScoreFile.version_id','Measure.version_id','MusicElement.measure_id','Annotation.version_id','AccompanimentPart.version_id','PracticeRun.session_id','PracticeReport.session_id','ComprehensiveFeedback.run_id']);
const edges = MODEL.rels.map(r => {
 const comp=composition.has(r.key);
 return {key:r.key,kind:comp?'comp':'assoc',from:byName[comp?r.parent:r.child],to:byName[comp?r.child:r.parent],aCard:cardText(comp?r.pc:r.cc),bCard:cardText(comp?r.cc:r.pc),fk:r.fk};
});
for(const [from,to,kind,key] of [
 ['jobService','processingJob','dep','JobService.create'],['jobService','jobResultHandler','dep','JobService.dispatch'],
 ['recognitionResultHandler','jobResultHandler','real','RecognitionResultHandler.implements'],
 ['accompanimentResultHandler','jobResultHandler','real','AccompanimentResultHandler.implements'],
 ['pdfExportHandler','jobResultHandler','real','PdfExportHandler.implements'],
]) edges.push({from,to,kind,key});

// Direction and attachment intent are derived from the hand-placed package layout.
// A grid search chooses empty orthogonal corridors; it never relocates a class.
const dirs={l:[-1,0],r:[1,0],t:[0,-1],b:[0,1]};
const ports=new Map();
for(const e of edges){
 const a=boxes[e.from],b=boxes[e.to];
 if(e.from===e.to){e.sa=e.fk==='root_group_id'?'l':'r';e.sb='b';}
 else if(e.kind==='real'){e.sa='b';e.sb='b';}
 else if(e.from==='jobService'){e.sa=e.to==='processingJob'?'t':'b';e.sb=e.to==='processingJob'?'b':'t';}
 else if(Math.abs(a.cx-b.cx)<80){e.sa=a.y<b.y?'b':'t';e.sb=a.y<b.y?'t':'b';}
 else {e.sa=a.cx<b.cx?'r':'l';e.sb=a.cx<b.cx?'l':'r';}
 if(e.to==='user')e.sb={refreshToken:'b',membership:'b',announcement:'l',scoreVersion:'r',processingJob:'r',annotation:'t',practiceSession:'l'}[e.from];
 for(const [end,id,side] of [['a',e.from,e.sa],['b',e.to,e.sb]]){
  const key=id+':'+side;if(!ports.has(key))ports.set(key,[]);ports.get(key).push({e,end});
 }
}
const labels=[];
// Where the cy rule would force avoidable crossings, ports follow the direction each route leaves:
// on User's right edge the author reference rises over D, the job requester runs straight to D, and the
// publisher reference drops under D; on ScoreVersion's left edge the publisher enters below the job reference.
const portRank={
 'user:r':['ScoreVersion.created_by','ProcessingJob.requested_by','ScoreVersion.published_by'],
 'scoreVersion:l':['ScoreVersion.created_by','ProcessingJob.version_id','ScoreVersion.published_by','ScoreVersion.score_id'],
};
for(const [key,items] of ports){
 const [id,side]=key.split(':'),b=boxes[id],vertical=side==='l'||side==='r';
 const rank=portRank[key];
 items.sort((u,v)=>{if(rank)return rank.indexOf(u.e.key)-rank.indexOf(v.e.key);const ub=boxes[u.end==='a'?u.e.to:u.e.from],vb=boxes[v.end==='a'?v.e.to:v.e.from];return (vertical?ub.cy-vb.cy:ub.cx-vb.cx)||u.e.key.localeCompare(v.e.key);});
 const length=vertical?b.h:b.w;
 if(length/(items.length+1)<16)throw new Error('Crowded ports '+key);
 items.forEach(({e,end},i)=>{
  const delta=Math.round((length*(i+1)/(items.length+1))/STEP)*STEP;
  const pt=vertical?[side==='l'?b.left:b.right,b.top+delta]:[b.left+delta,side==='t'?b.top:b.bottom];
  const [dx,dy]=dirs[side];
  const outer=[pt[0]+dx*32,pt[1]+dy*32];
  if(dx)outer[0]=Math.round(outer[0]/STEP)*STEP;
  if(dy)outer[1]=Math.round(outer[1]/STEP)*STEP;
  e[end]={pt,outer,side};
 });
}
const rects=classes.map(c=>[c.x-16,c.y-16,c.w+32,boxes[c.id].h+32]);
const labelRect=m=>{const w=m.text.length*5.2+8;return [m.anchor==='middle'?m.x-w/2:m.anchor==='end'?m.x-w+4:m.x-4,m.y-9,w,12];};
const inside=(p,r)=>p[0]>r[0]&&p[0]<r[0]+r[2]&&p[1]>r[1]&&p[1]<r[1]+r[3];
const NX=W/STEP+1|0,NY=H/STEP+1|0;
const gridIndex=(x,y)=>y*NX+x;
const occupied=new Uint8Array(NX*NY);
for(let y=6;y<NY-6;y++)for(let x=2;x<NX-2;x++)if(rects.some(r=>inside([x*STEP,y*STEP],r)))occupied[gridIndex(x,y)]=1;
const used=[];
const segments=pts=>pts.slice(1).map((b,i)=>({a:pts[i],b}));
for(const e of edges) for(const p of [e.a,e.b])used.push({...segments([p.pt,p.outer])[0],owner:e.key,lead:true});
class Heap{
 a=[];push(v){let i=this.a.length;this.a.push(v);while(i){const p=(i-1)>>1;if(this.a[p].f<=v.f)break;this.a[i]=this.a[p];i=p;}this.a[i]=v;}
 pop(){const out=this.a[0],v=this.a.pop();if(this.a.length){let i=0;while(i*2+1<this.a.length){let c=i*2+1;if(c+1<this.a.length&&this.a[c+1].f<this.a[c].f)c++;if(this.a[c].f>=v.f)break;this.a[i]=this.a[c];i=c;}this.a[i]=v;}return out;}
}
// Routes fixed by hand where A* ties would place the jog at the wrong end and force avoidable crossings:
// the job requester jogs beside ProcessingJob so the publisher reference can drop from User underneath it.
const pinned={'ProcessingJob.requested_by':e=>[e.a.pt,e.a.outer,[e.a.outer[0],e.b.pt[1]],e.b.pt]};
function routeEdge(e){
 if(pinned[e.key]){e.points=pinned[e.key](e);for(const s of segments(e.points))used.push({...s,owner:e.key});return;}
 const start=e.a.outer.map(v=>v/STEP),goal=e.b.outer.map(v=>v/STEP);
 const heap=new Heap(),cost=new Map(),prev=new Map();
 const encode=(x,y,d)=>(y*NX+x)*2+d;
 const sd=e.a.side==='l'||e.a.side==='r'?0:1;
 const first=encode(...start,sd);cost.set(first,0);heap.push({x:start[0],y:start[1],d:sd,k:first,f:0,g:0});
 let last;
 while(heap.a.length){
  const n=heap.pop();if(n.g!==cost.get(n.k))continue;
  if(n.x===goal[0]&&n.y===goal[1]){last=n.k;break;}
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=n.x+dx,y=n.y+dy,d=dx?0:1;
   if(n.k===first && dx*dirs[e.a.side][0]+dy*dirs[e.a.side][1]<0)continue;
   if(x===goal[0] && y===goal[1] && dx*dirs[e.b.side][0]+dy*dirs[e.b.side][1]>0)continue;
   if(x<2||y<6||x>=NX-2||y>=NY-6||occupied[gridIndex(x,y)])continue;
   const p=[x*STEP,y*STEP],q=[n.x*STEP,n.y*STEP];let blocked=false,cross=0;
   for(const u of used){
    if(u.owner===e.key)continue;
    const ud=u.a[1]===u.b[1]?0:1;
    if(ud===d){
     const axis=d?1:0,off=d?0:1;
     if(Math.abs(p[off]-u.a[off])<16 && Math.max(Math.min(p[axis],q[axis]),Math.min(u.a[axis],u.b[axis]))<=Math.min(Math.max(p[axis],q[axis]),Math.max(u.a[axis],u.b[axis]))){blocked=true;break;}
    }else{
     const h=d?u:{a:q,b:p},v=d?{a:q,b:p}:u;
     const ix=v.a[0],iy=h.a[1];
     if(ix>=Math.min(h.a[0],h.b[0])&&ix<=Math.max(h.a[0],h.b[0])&&iy>=Math.min(v.a[1],v.b[1])&&iy<=Math.max(v.a[1],v.b[1])){
      const dist=Math.min(Math.abs((ud?iy:ix)-(ud?u.a[1]:u.a[0])),Math.abs((ud?iy:ix)-(ud?u.b[1]:u.b[0])));
      if(u.lead||dist<32){blocked=true;break;}cross+=256;
     }
    }
   }
   if(blocked)continue;
   const k=encode(x,y,d),g=n.g+1+(n.d!==d?8:0)+cross;
   if(g>=(cost.get(k)??Infinity))continue;
   cost.set(k,g);prev.set(k,n.k);heap.push({x,y,d,k,g,f:g+Math.abs(x-goal[0])+Math.abs(y-goal[1])});
  }
 }
 if(last===undefined)throw new Error('No route '+e.key);
 const points=[];for(let k=last;k!==undefined;k=prev.get(k)){const pos=k>>1;points.push([(pos%NX)*STEP,Math.floor(pos/NX)*STEP]);}points.reverse();
 points.unshift(e.a.pt);points.push(e.b.pt);
 const compact=[];
 for(const p of points){if(compact.length&&p[0]===compact.at(-1)[0]&&p[1]===compact.at(-1)[1])continue;while(compact.length>=2){const a=compact.at(-2),b=compact.at(-1);if((a[0]===b[0]&&b[0]===p[0])||(a[1]===b[1]&&b[1]===p[1]))compact.pop();else break;}compact.push(p);}
 for(const s of segments(compact))used.push({...s,owner:e.key});
 e.points=compact;
}
// Local and realization relationships first; long cross-package references use outer corridors.
const ordered=[...edges].sort((a,b)=>{
 const len=e=>Math.abs(e.a.outer[0]-e.b.outer[0])+Math.abs(e.a.outer[1]-e.b.outer[1]);
 return len(a)-len(b);
});
for(const e of ordered)routeEdge(e);

// Place endpoint cardinalities beside the real route, not on a rounded corner.
labels.length=0;
const hit=(a,b,pad=0)=>a[0]<b[0]+b[2]+pad&&a[0]+a[2]+pad>b[0]&&a[1]<b[1]+b[3]+pad&&a[1]+a[3]+pad>b[1];
const segmentRect=s=>[Math.min(s.a[0],s.b[0]),Math.min(s.a[1],s.b[1]),Math.abs(s.a[0]-s.b[0]),Math.abs(s.a[1]-s.b[1])];
const routeRects=edges.flatMap(e=>segments(e.points).map(segmentRect));
const nodeRects=classes.map(c=>[c.x,c.y,c.w,boxes[c.id].h]);
// Label sides fixed by hand where the default first try would squeeze a label between two routes:
// 개정 16 raised the PracticeSession.version_id run to 960, so the slot above the "1" of the
// AccompanimentPart composition at ScoreVersion (line 992) would sit between both lines; keep it below its own line.
const labelSides={'AccompanimentPart.version_id:a':[1,-1]};
function placeLabel(e,index,text,end,role=false){
 const pts=end==='a'?e.points:[...e.points].reverse();
 const candidates=segments(pts);
 for(const s of candidates){
  const dx=Math.sign(s.b[0]-s.a[0]),dy=Math.sign(s.b[1]-s.a[1]),length=Math.abs(s.a[0]-s.b[0])+Math.abs(s.a[1]-s.b[1]);
  const distances=role?[length/2,length/3,length*2/3]:[24,40,56,72,88,104,120];
  for(const distance of distances){
   if(distance>length-12)continue;
   const x=s.a[0]+dx*distance,y=s.a[1]+dy*distance;
   for(const sign of labelSides[`${e.key}:${end}`]||[-1,1]){
    const m=dx?{x,y:y+(sign<0?-12:18),text,anchor:'middle',role,edge:index+1}:{x:x+sign*14,y:y+3,text,anchor:sign<0?'end':'start',role,edge:index+1};
    const rect=labelRect(m);
    if(nodeRects.some(b=>hit(rect,b,4))||routeRects.some(b=>hit(rect,b,6))||labels.some(b=>hit(rect,labelRect(b),4)))continue;
    labels.push(m);return;
   }
  }
 }
 throw new Error('No room for label '+e.key+' '+text+' '+end);
}
edges.forEach((e,i)=>{if(e.kind==='comp'||e.kind==='assoc'){placeLabel(e,i,e.aCard,'a');placeLabel(e,i,e.bCard,'b');}});
// Role names on self references and on parallel pairs (the same two classes joined by more than one FK).
const parallel=e=>edges.filter(o=>o.from===e.from&&o.to===e.to).length>1;
edges.forEach((e,i)=>{if(e.from===e.to||parallel(e))placeLabel(e,i,e.fk,'a',true);});

const crossings=[];
for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++)for(const [si,s]of segments(edges[i].points).entries())for(const [tj,t]of segments(edges[j].points).entries()){
 if((s.a[0]===s.b[0])===(t.a[0]===t.b[0]))continue;
 const h=s.a[1]===s.b[1]?s:t,v=h===s?t:s,x=v.a[0],y=h.a[1];
 if(x>Math.min(h.a[0],h.b[0])&&x<Math.max(h.a[0],h.b[0])&&y>Math.min(v.a[1],v.b[1])&&y<Math.max(v.a[1],v.b[1]))crossings.push({i:h===s?i:j,seg:h===s?si:tj,x,y});
}
function bridgedPath(e,index){
 let out=`M ${e.points[0].join(' ')}`;
 for(let i=1;i<e.points.length;i++){
  const a=e.points[i-1],b=e.points[i],n=e.points[i+1],dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]);
  const hops=crossings.filter(c=>c.i===index&&c.seg===i-1).sort((u,v)=>dx*(u.x-v.x));
  for(const c of hops)out+=` L ${c.x-dx*8} ${c.y} Q ${c.x-dx*8} ${c.y-8} ${c.x} ${c.y-8} Q ${c.x+dx*8} ${c.y-8} ${c.x+dx*8} ${c.y}`;
  if(n)out+=` L ${b[0]-dx*8} ${b[1]-dy*8} Q ${b.join(' ')} ${b[0]+Math.sign(n[0]-b[0])*8} ${b[1]+Math.sign(n[1]-b[1])*8}`;
  else out+=` L ${b.join(' ')}`;
 }
 return out;
}
const fieldCount=classes.reduce((n,c)=>n+c.attrs.length,0);
const spec={slug,size:[W,H],erd:overview.erd,eyebrow:'ORCHI / FULL CLASS REFERENCE',title:'전체 클래스 · 모든 속성과 연산',heading:'FULL / A → D → B → B′ → C · 01~05 상세 통합',kindTag:'UML CLASS · FIT · FAITHFUL · 개정 18',
 desc:'기존 개요의 패키지 순서 안에 모든 entity 속성과 도메인 연산, 작업 서비스와 결과 핸들러를 통합한 전체 클래스 다이어그램.',
 lead:`00 개요의 패키지 순서를 유지하고 01~05의 내용을 한 장으로 펼쳤다. Entity 19개의 필드 ${fieldCount}개를 모두 표시하고, 작업 서비스·인터페이스·구현 핸들러 5개를 포함한다. 기존 개요와 상세 시트는 수정하지 않는다.`,
 context:[['범위',`${classes.length}개 클래스 · ${fieldCount}개 Entity 필드 · 모든 상세 연산 · ${MODEL.rels.length}개 데이터 관계와 ${edges.length-MODEL.rels.length}개 서비스 관계`],['읽는 순서','A 계정·조직 → D 작업 → B 악보·버전 → B′ 요소 → C 연습·결과'],['기존 도식','<a href="class-00-overview.html">00 개요</a> · <a href="class-01-identity-org.html">01</a> · <a href="class-02-score-version.html">02</a> · <a href="class-03-measure-element.html">03</a> · <a href="class-04-practice-feedback.html">04</a> · <a href="class-05-jobs.html">05</a>'],['다운로드','<a href="class-full-fields.svg" download>원본 SVG</a> · <a href="../flatten/class-full-fields.svg" download>Figma용 SVG</a>']],
 figcaption:`전체 참조용 fit ${W} × ${H}. 일반 상세 도식의 클래스 수 제한 대신 전체 보존을 우선했다. ${classes.length}개 클래스, 필드 ${fieldCount}개, 관계 ${edges.length}개. 교차 ${crossings.length}곳은 반원 넘김으로 표시한다. 밑줄은 정적 연산이며 채운 마름모는 기존 도식의 합성 의미를 유지한다. 같은 두 클래스를 잇는 평행선(<code>Membership</code> → <code>PartGroup</code>, <code>ScoreVersion</code> → <code>User</code>)과 자기 참조에는 참조 필드명을 적었다.`,
 zones:[{x:32,y:80,w:976,h:2624,title:'01 · A 계정·조직'},{x:1088,y:80,w:560,h:2624,title:'05 · D 작업'},{x:1728,y:80,w:1008,h:2624,title:'02 · B 악보·버전'},{x:2816,y:80,w:960,h:2624,title:'03 · B′ 마디·요소'},{x:3904,y:80,w:560,h:2624,title:'04 · C 연습·결과'}].map(z=>({...z,x:Math.round(z.x*1.25/16)*16,w:Math.round(z.w*1.25/16)*16})),
 classes,edges:edges.map((e,i)=>({...e,pts:()=>e.points,path:bridgedPath(e,i)})),mults:labels,
 notes:[...REV18_RULES,'전체판이므로 속성이나 연산을 …로 접지 않았다. 다중 시트에 반복된 외부 참조는 실제 클래스 한 개로 합쳤다.','01에서 접었던 PartGroup.deleteGroup()·announce(body)·subtree()와 02에서 접었던 ScoreVersion.annotate(…)를 복원했다. 05의 세 핸들러에는 실현하는 handles·apply 계약을 펼쳐 표시했다. 상세 도식에 없는 업무 연산은 추가하지 않았다. 개정 9에서 늘어난 ScoreVersion.discard(by: Membership)도 02 도식의 연산이다. 개정 10은 연산을 더하지 않고 ⑦·⑧ 규칙만 더했다. 개정 11에서 늘어난 PartGroup.deleteGroup()은 01 도식의 연산이며 ⑨·⑩ 규칙과 함께 더했다. 개정 12는 연산을 더하지 않고 ERD 필드 PartGroup.group_status와 ⑪ 규칙을 더했으며, 이 속성은 01 도식과 같이 전체판에도 표시된다. 소유 그룹이 폐기됨이면 활성 버전이 없으므로 Score.activeVersion()의 반환형은 02 도식과 같이 ScoreVersion?이다. 개정 13도 연산을 더하지 않고 ERD 필드 PracticeSession.accompaniment_snapshot과 ⑫~⑰ 규칙을 더했으며, 그 필드를 채우도록 PracticeSession.begin(…)에 인자 accompaniment를 더했다. 04 도식은 다섯 줄 예산 때문에 session_status를 접었지만 전체판은 PracticeSession의 필드 12개를 모두 표시하고, 길어진 begin(…)을 04 도식과 같이 두 줄로 나눴으므로 상자가 개정 12보다 두 줄 길어졌다. 그 상자에 닿는 선은 같은 격자 탐색으로 다시 그렸다. 개정 14도 연산을 더하지 않고 ERD 필드 User.handle과 ⑱~㉑ 규칙을 더했다. 이 속성은 01 도식과 같이 전체판에도 user_id 다음에 표시되어 User 상자가 한 줄 길어졌고, 그 상자에 닿는 선도 같은 격자 탐색으로 다시 그렸다. ProcessingJob.retry()의 최대 3회와 JobService.submit(PDF_EXPORT, version)의 버전당 1회 생성은 연산의 의미이고 시그니처는 그대로다. 개정 15도 속성·연산을 더하지 않고 ㉒·㉓ 규칙과 ⑥·⑳·㉑의 문구만 바꿨으므로 상자와 선은 개정 14와 같다. ProcessingJob.status의 값 네 개와 업로드 때의 자동 인식 요청, 실행 시간 한도 T의 운영 설정, PDF 캐시 단위는 속성의 값과 연산의 의미다. 개정 16은 ERD 필드 User.timezone과 ㉔·㉕ 규칙을 더하고 ㉓을 고쳤으며, ⑥에 파생 버전의 준비 상태 계산과 그 계산 범위(활성·초안 버전)를 더했다(문구만 바뀌어 상자·선에는 영향이 없다). 이 속성은 01 도식과 같이 전체판에도 account_status 다음에 표시되어 User 상자가 한 줄 길어졌다. 04 도식의 start()·pause()·resume()을 삭제했다. 그래서 개정 15까지 세 줄로 펼쳤던 start()·pause()·resume()이 모두 빠져 PracticeSession 상자가 세 줄 짧아졌고 연산은 55개에서 52개가 되었다. 두 상자에 닿는 선은 같은 격자 탐색으로 다시 그렸다. PracticeSession.creditSeconds(policy)는 시그니처를 그대로 두고 ㉕의 산출 규칙을 따른다. 개정 17은 속성·연산을 더하거나 빼지 않고 ㉓·㉔의 문구만 고쳤으므로 상자와 선은 개정 16과 같다. 일시정지·재개(RUN-006)는 채택하되 앱 안의 클라이언트 전용 절차라 도메인 모델 밖이므로, 삭제한 start()·pause()·resume()은 되살리지 않고 연산은 52개 그대로다(세션을 진행 상태와 started_at으로 만드는 일은 begin(…)이 맡는다). 연속 연습일(스트릭, HIST-005)은 폐기(팀 결정)로 적었다.','overview의 패키지 순서와 entity의 상대적인 행을 유지하되 전체 필드가 들어가도록 간격을 확장했다. PDF·인식·반주 핸들러는 실제 소속 B·B′ 안에 추가했다.','기존의 합성·연관 의미를 보존했다. 합성 표시는 데이터베이스 CASCADE 정책을 새로 결정하는 것이 아니다. 데이터 FK와 코드 의존은 구분하며 JobResultHandler의 실현 화살표는 B·B′에서 D로 향한다.','개정 18(API 명세 E-1~E-16)은 entity RefreshToken과 그 연산 rotate(): RefreshToken·revoke()를 01 도식에 더해 클래스가 24개가 되었고, PartGroup.removeMember(membership)(01, addMember 옆), Measure.addSymbol(beat_offset, payload, source_position): MusicElement·MusicElement.removeSymbol()(03)을 더해 연산은 52개에서 57개가 되었다. 01 도식은 다섯 줄 예산 때문에 removeMember를 펼치는 대신 deleteGroup()을 …로 접었고 전체판은 이를 복원한다. 필드는 User.handle을 지우고 email·password_hash를, Annotation에 visibility·detached를 더했으며 PracticeReport.generation_status·storage_status를 지워 120개에서 127개가 되었다. RefreshToken은 User 아래 빈 자리에 두고 User 아랫변으로 연관을 이었다. PracticeReport.retrySave()는 이번 개정에서 연산을 바꾸지 않는 범위에 따라 그대로 두었다(저장 상태 속성은 ㉞으로 삭제).'],
 trace:MODEL.order.map(name=>[name,MODEL.entities[name].fields.map(f=>`<code>${f.name}</code>`).join(' · '),'필드 전부 표시']),
 decisions:[...REV18_DECISIONS,'이 도식은 새 정책을 확정하지 않는다. 시트 고유의 결정 사항은 00 개요와 01~05 상세 도식의 ‘확정 전 결정할 사항’에 있다.'],
};
export const fullClassSpec=spec;
export const fullClassModel={classes,edges,crossings,boxes};
if(import.meta.main){
 const {svg,W:width}=buildSvg(spec);
 await Bun.write(path.join(OUT,`${slug}.svg`),'<?xml version="1.0" encoding="UTF-8"?>\n'+svg);
 await Bun.write(path.join(OUT,`${slug}.html`),buildHtml(spec,svg,width));
 console.log({classes:classes.length,fields:classes.reduce((n,c)=>n+c.attrs.length,0),relations:edges.length,crossings:crossings.length,size:spec.size});
}
