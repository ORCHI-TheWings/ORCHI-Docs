// Geometry check for gen-class.js output (SVG or HTML).
// Usage: bun geom-check.js <file...>
// Checks: edge crossings/overlaps, edges transiting a box, label masks overlapping boxes / other masks,
// label masks closer than 6px to any edge segment, attach points closer than 12px on one box edge,
// end segments shorter than 16px (marker + elbow room).
const GAP = 6, FAN = 12, END = 16;
let total = 0;
for (const f of process.argv.slice(2)) {
  const s = await Bun.file(f).text();
  const rects = (cls) => [...s.matchAll(new RegExp(`<rect class="${cls}"[^>]*?x="([-\\d.]+)" y="([-\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"`, 'g'))].map(m => m.slice(1, 5).map(Number));
  // class boxes only (legend swatch is drawn with class after x/y, so it does not match this pattern)
  const boxes = [...rects('cls-box'), ...rects('cls-box-focal'), ...rects('cls-box-ext')];
  const masks = [...s.matchAll(/<rect class="mult-mask" data-arrow-label-mask="([^"]+)" x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(m => ({ edge: m[1], r: m.slice(2, 6).map(Number) }));
  const paths = [...s.matchAll(/<path id="([^"]+-edge-\d+)"[^>]*\sd="([^"]+)"/g)].map(m => [m[1], m[2]]);
  const segs = [], ends = [];
  for (const [id, d] of paths) {
    const nums = [...d.matchAll(/([MLQ])\s*([-\d.]+)\s+([-\d.]+)(?:\s+([-\d.]+)\s+([-\d.]+))?/g)];
    let cur = null;
    const pts = [];
    for (const n of nums) {
      if (n[1] === 'M') { cur = [+n[2], +n[3]]; pts.push(cur); }
      else if (n[1] === 'L') { segs.push({ id, a: cur, b: [+n[2], +n[3]] }); cur = [+n[2], +n[3]]; pts.push(cur); }
      else if (n[1] === 'Q') { cur = [+n[4], +n[5]]; pts.push(cur); }
    }
    const first = segs.filter(g => g.id === id)[0], last = segs.filter(g => g.id === id).at(-1);
    ends.push({ id, p: pts[0], seg: first }, { id, p: pts.at(-1), seg: last });
  }
  const problems = [];
  const vert = (p, q) => p[0] === q[0];
  const inter = (a, b, c, d) => {
    if (vert(a, b) === vert(c, d)) {
      if (vert(a, b) && a[0] === c[0]) { const lo = Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])), hi = Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1])); return hi > lo; }
      if (!vert(a, b) && a[1] === c[1]) { const lo = Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])), hi = Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])); return hi > lo; }
      return false;
    }
    const [v1, v2, h1, h2] = vert(a, b) ? [a, b, c, d] : [c, d, a, b];
    const x = v1[0], y = h1[1];
    return x > Math.min(h1[0], h2[0]) && x < Math.max(h1[0], h2[0]) && y > Math.min(v1[1], v2[1]) && y < Math.max(v1[1], v2[1]);
  };
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    if (segs[i].id === segs[j].id) continue;
    if (inter(segs[i].a, segs[i].b, segs[j].a, segs[j].b)) problems.push(`cross ${segs[i].id} x ${segs[j].id}`);
  }
  // segment vs rectangle (open interior, shrunk by `pad`)
  const segHitsRect = (a, b, [x, y, w, h], pad) => {
    const x0 = x + pad, x1 = x + w - pad, y0 = y + pad, y1 = y + h - pad;
    if (vert(a, b)) { const lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); return a[0] > x0 && a[0] < x1 && hi > y0 && lo < y1; }
    const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]); return a[1] > y0 && a[1] < y1 && hi > x0 && lo < x1;
  };
  for (const sg of segs) for (const bx of boxes) if (segHitsRect(sg.a, sg.b, bx, 0.5)) problems.push(`transit ${sg.id} through box @${bx[0]},${bx[1]}`);
  for (const { edge, r: [mx, my, mw, mh] } of masks) {
    for (const [x, y, w, h] of boxes) if (mx < x + w && mx + mw > x && my < y + h && my + mh > y) problems.push(`mask ${edge} @${mx},${my} overlaps box @${x},${y}`);
    for (const sg of segs) if (segHitsRect(sg.a, sg.b, [mx - GAP, my - GAP, mw + 2 * GAP, mh + 2 * GAP], 0.01)) problems.push(`mask ${edge} @${mx.toFixed(1)},${my} within ${GAP}px of ${sg.id}`);
  }
  for (let i = 0; i < masks.length; i++) for (let j = i + 1; j < masks.length; j++) {
    const [a, b] = [masks[i].r, masks[j].r];
    if (a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1]) problems.push(`masks overlap ${masks[i].edge} / ${masks[j].edge}`);
  }
  // attach spacing: endpoints lying on the same box edge
  const side = (p, [x, y, w, h]) => {
    if (p[1] === y && p[0] >= x && p[0] <= x + w) return 'top';
    if (p[1] === y + h && p[0] >= x && p[0] <= x + w) return 'bottom';
    if (p[0] === x && p[1] >= y && p[1] <= y + h) return 'left';
    if (p[0] === x + w && p[1] >= y && p[1] <= y + h) return 'right';
    return null;
  };
  const onEdge = new Map();
  for (const e of ends) {
    let hit = false;
    for (const bx of boxes) {
      const sd = side(e.p, bx);
      if (!sd) continue;
      hit = true;
      const key = `${bx[0]},${bx[1]}:${sd}`;
      if (!onEdge.has(key)) onEdge.set(key, []);
      onEdge.get(key).push(e);
    }
    if (!hit) problems.push(`endpoint ${e.id} @${e.p} not on a box edge`);
    const len = e.seg ? Math.abs(e.seg.a[0] - e.seg.b[0]) + Math.abs(e.seg.a[1] - e.seg.b[1]) : 0;
    if (len < END) problems.push(`short end segment ${e.id} (${len}px)`);
  }
  for (const [key, list] of onEdge) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const d = Math.abs(list[i].p[0] - list[j].p[0]) + Math.abs(list[i].p[1] - list[j].p[1]);
    if (d < FAN) problems.push(`attach ${list[i].id} / ${list[j].id} ${d}px apart on ${key}`);
  }
  total += problems.length;
  console.log(`${f.split('/').at(-1)}: ${boxes.length} boxes, ${paths.length} edges, ${segs.length} segs, ${masks.length} masks → ${problems.length ? '\n  ' + problems.join('\n  ') : 'OK'}`);
}
process.exitCode = total ? 1 : 0;
