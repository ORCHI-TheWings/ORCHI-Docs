// Geometry + fidelity checks for ERD SVGs produced by gen-erd.js.
// Usage: bun erd-check.js ../diagrams/erd/erd-*.svg
// Geometry: §6 connector rules (orthogonal, crossings bridged, no collinear/close parallels,
// no transit through boxes, fanned attach points, marker room), label masks vs boxes/lines/glyphs/titles.
// Fidelity: every erd.mmd entity, field, relation appears in the given sheets.
import { MODEL } from './gen-erd.js';

const files = process.argv.slice(2);
const nums = (s) => s.split(',').map(Number);
const rectHit = (a, b, pad = 0) => a[0] < b[0] + b[2] + pad && a[0] + a[2] + pad > b[0] && a[1] < b[1] + b[3] + pad && a[1] + a[3] + pad > b[1];
const segRect = ([a, b]) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])];
const rectDist = (r, q) => {
  const dx = Math.max(0, r[0] - (q[0] + q[2]), q[0] - (r[0] + r[2]));
  const dy = Math.max(0, r[1] - (q[1] + q[3]), q[1] - (r[1] + r[3]));
  return Math.hypot(dx, dy);
};
const isH = ([a, b]) => a[1] === b[1];
const len = ([a, b]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

let total = 0;
const seen = { ent: new Map(), field: new Set(), relDetail: new Set(), relOverview: new Set() };

for (const f of files) {
  const s = await Bun.file(f).text();
  const P = [];
  const [, W, H] = s.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  const legendY = H - 60;
  const boxes = [...s.matchAll(/<rect class="(ent-box(?:-focal|-ext)?)" data-box="(\w+)" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)]
    .map(m => ({ cls: m[1], id: m[2], r: m.slice(3, 7).map(Number) }));
  const edges = [...s.matchAll(/<path id="([^"]+)" data-edge-id="[^"]+" class="rel" data-rel="([^"]+)" data-from="(\w+)" data-to="(\w+)" data-pts="([^"]+)"(?: data-hops="([^"]+)")?/g)]
    .map(m => {
      const pts = m[5].split(' ').map(nums);
      return { id: m[1], rel: m[2], from: m[3], to: m[4], pts, hops: m[6] ? m[6].split(' ').map(nums) : [], segs: pts.slice(1).map((p, i) => [pts[i], p]) };
    });
  const glyphs = [...s.matchAll(/<g class="glyph" data-for="([^"]+)" data-bbox="([^"]+)"/g)].map(m => ({ id: m[1], r: nums(m[2]) }));
  const masks = [...s.matchAll(/<rect class="lbl-mask" data-for="([^"]+)" data-kind="(\w+)"[^>]*? x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)]
    .map(m => ({ id: m[1], kind: m[2], r: m.slice(3, 7).map(Number) }));
  const titles = [...s.matchAll(/<text class="zone-title" data-bbox="([^"]+)"/g)].map(m => nums(m[1]));
  const box = Object.fromEntries(boxes.map(b => [b.id, b]));
  // A full-fields sheet draws every entity, field, and relation, so it counts as both overview and detail.
  const scopes = /-overview\b/.test(f) ? ['overview'] : /-full-fields\b/.test(f) ? ['overview', 'detail'] : ['detail'];

  // boxes
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++)
    if (rectHit(boxes[i].r, boxes[j].r, 16)) P.push(`boxes closer than 16px: ${boxes[i].id} / ${boxes[j].id}`);
  for (const b of boxes) if (b.r[0] < 40 || b.r[0] + b.r[2] > W - 40 || b.r[1] < 56 || b.r[1] + b.r[3] > legendY - 16) P.push(`box outside canvas: ${b.id}`);
  for (const t of titles) for (const b of boxes) if (rectHit(t, b.r, 4)) P.push(`zone title touches box ${b.id}`);

  // segments
  const all = edges.flatMap(e => e.segs.map((sg, k) => ({ e, k, sg, last: k === e.segs.length - 1 })));
  for (const e of edges) {
    e.segs.forEach((sg, k) => {
      if (sg[0][0] !== sg[1][0] && sg[0][1] !== sg[1][1]) P.push(`${e.rel}: diagonal segment`);
      const L = len(sg), end = k === 0 || k === e.segs.length - 1;
      if (end && L < 28) P.push(`${e.rel}: end segment ${k} only ${L}px (marker room 28)`);
      if (!end && L < 16) P.push(`${e.rel}: middle segment ${k} only ${L}px`);
      for (const p of sg) if (p[0] < 24 || p[0] > W - 24 || p[1] < 52 || p[1] > legendY - 8) P.push(`${e.rel}: point ${p} outside drawing area`);
    });
    for (const [end, p] of [['from', e.pts[0]], ['to', e.pts[e.pts.length - 1]]]) {
      const b = box[e[end]];
      if (!b) { P.push(`${e.rel}: missing box ${e[end]}`); continue; }
      const [x, y, w, h] = b.r;
      const corner = Math.min(Math.abs(p[0] - x), Math.abs(p[0] - x - w), Math.abs(p[1] - y), Math.abs(p[1] - y - h));
      const along = p[0] === x || p[0] === x + w ? Math.min(p[1] - y, y + h - p[1]) : Math.min(p[0] - x, x + w - p[0]);
      if (corner !== 0 || along < 10) P.push(`${e.rel}: ${end} attach ${p} not on ${b.id} edge (≥10px from corners)`);
    }
  }
  // attach spacing on a shared edge
  const att = [];
  for (const e of edges) { att.push({ e, b: e.from, p: e.pts[0] }); att.push({ e, b: e.to, p: e.pts[e.pts.length - 1] }); }
  for (let i = 0; i < att.length; i++) for (let j = i + 1; j < att.length; j++) {
    const a = att[i], c = att[j];
    if (a.b !== c.b) continue;
    const sameX = a.p[0] === c.p[0], sameY = a.p[1] === c.p[1];
    if ((sameX && Math.abs(a.p[1] - c.p[1]) < 12) || (sameY && Math.abs(a.p[0] - c.p[0]) < 12)) P.push(`attach points <12px apart on ${a.b}: ${a.e.rel} / ${c.e.rel}`);
  }
  // pairwise segment relations
  let crossings = 0;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const A = all[i], B = all[j];
    if (A.e === B.e) continue;
    const hA = isH(A.sg), hB = isH(B.sg);
    if (hA === hB) {
      const c = hA ? 1 : 0, o = hA ? 0 : 1;
      const lo = Math.max(Math.min(A.sg[0][o], A.sg[1][o]), Math.min(B.sg[0][o], B.sg[1][o]));
      const hi = Math.min(Math.max(A.sg[0][o], A.sg[1][o]), Math.max(B.sg[0][o], B.sg[1][o]));
      const gap = Math.abs(A.sg[0][c] - B.sg[0][c]);
      if (hi > lo && gap === 0) P.push(`collinear overlap ${A.e.rel} / ${B.e.rel}`);
      else if (hi > lo && gap < 12) P.push(`parallel run ${gap}px apart (<12) ${A.e.rel} / ${B.e.rel}`);
    } else {
      const [v, h] = hA ? [B, A] : [A, B];
      const x = v.sg[0][0], y = h.sg[0][1];
      const inX = x > Math.min(h.sg[0][0], h.sg[1][0]) && x < Math.max(h.sg[0][0], h.sg[1][0]);
      const inY = y > Math.min(v.sg[0][1], v.sg[1][1]) && y < Math.max(v.sg[0][1], v.sg[1][1]);
      if (!inX || !inY) continue;
      crossings++;
      if (!h.e.hops.some(([hx, hy]) => hx === x && hy === y)) P.push(`unbridged crossing ${A.e.rel} × ${B.e.rel} @${x},${y}`);
      const dh = Math.min(Math.abs(x - h.sg[0][0]), Math.abs(x - h.sg[1][0])), dv = Math.min(Math.abs(y - v.sg[0][1]), Math.abs(y - v.sg[1][1]));
      if (dh < 16 || dv < 16) P.push(`crossing too close to a bend/end (${dh}/${dv}px) ${A.e.rel} × ${B.e.rel}`);
    }
  }
  // transit through boxes
  for (const { e, sg } of all) for (const b of boxes) {
    const [x, y, w, h] = b.r;
    const r = segRect(sg);
    const interior = r[0] < x + w && r[0] + r[2] > x && r[1] < y + h && r[1] + r[3] > y && !(r[2] === 0 && (r[0] === x || r[0] === x + w)) && !(r[3] === 0 && (r[1] === y || r[1] === y + h));
    if (interior) P.push(`transit ${e.rel} through box ${b.id}`);
  }
  // glyphs: no other edge through them, no glyph overlap
  for (const g of glyphs) {
    for (const { e, sg } of all) if (e.id !== g.id && rectDist(segRect(sg), g.r) < 2) P.push(`segment of ${e.rel} touches glyph of ${g.id}`);
    for (const g2 of glyphs) if (g2 !== g && rectHit(g.r, g2.r, 1) && g.r !== g2.r && glyphs.indexOf(g2) > glyphs.indexOf(g)) P.push(`glyphs overlap ${g.id} / ${g2.id}`);
  }
  // masks
  for (const m of masks) {
    const [mx, my, mw, mh] = m.r;
    if (mx < 8 || mx + mw > W - 8 || my < 48 || my + mh > legendY - 4) P.push(`mask outside drawing ${m.id}`);
    for (const b of boxes) if (rectHit(m.r, b.r)) P.push(`mask ${m.id}/${m.kind} overlaps box ${b.id}`);
    for (const m2 of masks) if (m2 !== m && masks.indexOf(m2) > masks.indexOf(m) && rectHit(m.r, m2.r, 2)) P.push(`masks overlap ${m.id}/${m.kind} & ${m2.id}/${m2.kind}`);
    for (const g of glyphs) if (rectHit(m.r, g.r, 2)) P.push(`mask ${m.id}/${m.kind} overlaps glyph of ${g.id}`);
    for (const t of titles) if (rectHit(m.r, t, 2)) P.push(`mask ${m.id} overlaps zone title`);
    const own = all.filter(a => a.e.id === m.id).map(a => rectDist(segRect(a.sg), m.r));
    const minOwn = Math.min(...own);
    if (minOwn < 6) P.push(`mask ${m.id}/${m.kind} only ${minOwn}px from its line`);
    if (m.kind === 'fk' && minOwn > 10) P.push(`fk label ${m.id} ${minOwn}px from its line (>10)`);
    for (const a of all) if (a.e.id !== m.id && rectDist(segRect(a.sg), m.r) < 4) P.push(`mask ${m.id}/${m.kind} touches line of ${a.e.rel}`);
  }
  // zone titles vs lines
  for (const t of titles) for (const { e, sg } of all) if (rectDist(segRect(sg), t) < 4) P.push(`line ${e.rel} touches zone title`);

  // fidelity bookkeeping
  for (const b of boxes) if (b.cls !== 'ent-box-ext') { const set = seen.ent.get(b.id) || new Set(); for (const sc of scopes) set.add(sc); seen.ent.set(b.id, set); }
  for (const m of s.matchAll(/data-field="([\w.]+)"( data-ref="1")?/g)) if (!m[2]) seen.field.add(m[1]);
  for (const e of edges) for (const sc of scopes) (sc === 'overview' ? seen.relOverview : seen.relDetail).add(e.rel);

  total += P.length;
  console.log(`${f.split('/').pop()}: ${boxes.length} boxes, ${edges.length} relations, ${all.length} segments, ${masks.length} masks, ${crossings} crossing(s) bridged → ${P.length ? P.length + ' problem(s)\n  ' + [...new Set(P)].join('\n  ') : 'OK'}`);
}

// fidelity vs erd.mmd
const missing = [];
for (const name of MODEL.order) {
  const st = seen.ent.get(name);
  if (!st?.has('detail')) missing.push(`entity ${name} has no owning detail sheet`);
  if (!st?.has('overview')) missing.push(`entity ${name} missing from overview`);
  for (const fl of MODEL.entities[name].fields) if (!seen.field.has(`${name}.${fl.name}`)) missing.push(`field ${name}.${fl.name} not drawn`);
}
for (const r of MODEL.rels) {
  if (!seen.relOverview.has(r.key)) missing.push(`relation ${r.key} missing from overview`);
  if (!seen.relDetail.has(r.key)) missing.push(`relation ${r.key} missing from detail sheets`);
}
const nFields = MODEL.order.reduce((a, n) => a + MODEL.entities[n].fields.length, 0);
console.log(`fidelity: erd.mmd ${MODEL.order.length} entities / ${nFields} fields / ${MODEL.rels.length} relations; drawn ${seen.ent.size} entities, ${seen.field.size} fields, ${seen.relOverview.size} relations in overview, ${seen.relDetail.size} in detail sheets → ${missing.length ? missing.join('; ') : 'complete'}`);
process.exit(total || missing.length ? 1 : 0);
