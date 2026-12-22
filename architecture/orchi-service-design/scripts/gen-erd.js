// Generates ERD HTML + standalone SVG (ORCHI Figma wireframe skin, ORCHI_DIAGRAM_THEME.md) for orchi from ../erd.mmd.
// Usage: bun erd-specs.js [outDir] · bun erd-full-spec.js [outDir]   (default outDir: ../diagrams/erd)
// Geometry is hand-placed per spec (erd-specs.js, erd-full-spec.js); verify output with erd-check.js.
// Required spec key: rev { label, date, note? } — the erd.mmd revision named in the kind tag, status note, and footer; note is an optional HTML sentence on what the revision changed.
// Optional spec keys: cardLabels: false (glyphs only, no 1/0..1/0..* text), navLabel (adds this sheet to the footer nav),
//   statusTail (HTML sentence ending the status note; default says value lists and field constraints are undecided).
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(HERE, '../diagrams/erd');
export const ERD_PATH = path.resolve(HERE, '../erd.mmd');
const R = 8;

const FONT_LINK = `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&amp;family=Noto+Sans+Mono:wght@400;500&amp;family=Noto+Serif:ital@0;1&amp;family=Noto+Serif+KR:wght@400&amp;display=swap`;
const VARS = `--paper:#f3f3f3;--card:#ffffff;--paper-2:#ffffff;--ink:#222222;--ink-strong:#ffffff;--body:#222222;--muted:#6b6b6b;--soft:#6e6e6e;--rule:rgba(34,34,34,.22);--rule-solid:rgba(34,34,34,.43);--accent:#454545;--accent-tint:#dedede;--link:#222222;--sans:'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif;--mono:'Noto Sans Mono',ui-monospace,monospace;--serif:'Noto Serif','Noto Serif KR','AppleMyungjo','Batang',serif`;

const svgRules = (root) => `
${root} .section-heading{font-family:var(--sans);font-size:14px;font-weight:700;fill:var(--ink)}
${root} .tech{font-family:var(--mono);font-size:9px;fill:var(--soft)}
${root} .tech-ko{font-family:var(--sans);font-size:12px;font-weight:500;fill:var(--soft)}
${root} .ent-box{fill:var(--card);stroke:var(--ink);stroke-width:1}
${root} .ent-box-focal{fill:var(--accent-tint);stroke:var(--accent);stroke-width:2}
${root} .ent-box-ext{fill:rgba(34,34,34,.02);stroke:rgba(34,34,34,.55);stroke-width:1;stroke-dasharray:4 3}
${root} .ent-sep{stroke:var(--rule);stroke-width:1}
${root} .ent-tag{font-family:var(--mono);font-size:7px;font-weight:500;fill:var(--ink);letter-spacing:.18em}
${root} .ent-name{font-family:var(--sans);font-size:14px;font-weight:700;fill:var(--ink)}
${root} .ent-name-ext{font-family:var(--sans);font-size:13px;font-weight:700;fill:var(--ink)}
${root} .ent-name-ov{font-family:var(--sans);font-size:13px;font-weight:700;fill:var(--ink)}
${root} .f-name{font-family:var(--mono);font-size:9px;fill:var(--ink)}
${root} .f-pk{font-weight:500}
${root} .f-type{font-family:var(--mono);font-size:9px;fill:var(--soft)}
${root} .key-chip{fill:none;stroke:var(--muted);stroke-width:.8}
${root} .key-text{font-family:var(--mono);font-size:7px;font-weight:500;fill:var(--muted);letter-spacing:.04em}
${root} .zone{fill:none;stroke:var(--rule-solid);stroke-width:1;stroke-dasharray:5 4}
${root} .zone-title{font-family:var(--sans);font-size:13px;font-weight:700;fill:var(--ink)}
${root} .rel{fill:none;stroke:var(--muted);stroke-width:1}
${root} .glyph-o{fill:var(--paper);stroke:var(--muted);stroke-width:1}
${root} .lbl-mask{fill:var(--paper)}
${root} .fk-label{font-family:var(--mono);font-size:8px;fill:var(--muted)}
${root} .card{font-family:var(--mono);font-size:8px;font-weight:500;fill:var(--ink)}
${root} .legend-text{font-family:var(--sans);font-size:12px;fill:var(--muted)}
${root} .legend-mono{font-family:var(--mono);font-size:11px;font-weight:500;fill:var(--ink)}
${root} .t-ink{fill:var(--ink)}
${root} .t-accent{fill:var(--accent)}
`;

export function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

// Advance-width budget (px) for layout checks, per ORCHI_DIAGRAM_THEME.md §2:
// full-width Hangul 1em, any other character 0.60em in Noto Sans KR and 0.62em in Noto Sans Mono.
export function textW(s, size, mono = false) {
  let w = 0;
  for (const ch of s) {
    if (/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/.test(ch)) w += size;
    else w += size * (mono ? 0.62 : 0.6);
  }
  return w;
}

// Labels that carry Hangul leave the mono register for Noto Sans KR 500 12px (ORCHI_DIAGRAM_THEME.md §2).
export const hasHangul = (s) => /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/.test(s);

// ---------- erd.mmd ----------
export function parseErd(text) {
  const entities = {}, order = [], rels = [];
  let cur = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('%%') || line === 'erDiagram') continue;
    let m;
    if ((m = line.match(/^(\w+)\s*\{$/))) { cur = { name: m[1], fields: [] }; entities[m[1]] = cur; order.push(m[1]); continue; }
    if (line === '}') { cur = null; continue; }
    if (cur) {
      m = line.match(/^(\w+)\s+(\w+)(?:\s+([A-Z]+(?:,[A-Z]+)*))?(?:\s+"([^"]*)")?$/);
      if (!m) throw new Error(`erd.mmd field: ${line}`);
      const keys = m[3] ? m[3].split(',') : [];
      const comment = m[4] || '';
      cur.fields.push({ type: m[1], name: m[2], keys, comment, nullable: keys.includes('FK') && comment.includes('(선택)') });
      continue;
    }
    m = line.match(/^(\w+)\s+(\|\||\|o|\}\||\}o)\.\.(\|\||o\||\|\{|o\{)\s+(\w+)\s*:\s*"([^"]+)"$/);
    if (!m) throw new Error(`erd.mmd line: ${line}`);
    rels.push({ parent: m[1], pc: m[2], cc: m[3], child: m[4], fk: m[5], key: `${m[4]}.${m[5]}` });
  }
  return { entities, order, rels, relByKey: Object.fromEntries(rels.map(r => [r.key, r])) };
}

export const MODEL = parseErd(await Bun.file(ERD_PATH).text());

const GLYPH = { '||': 'one', '|o': 'zeroOne', 'o|': 'zeroOne', 'o{': 'zeroMany', '}o': 'zeroMany', '|{': 'oneMany', '}|': 'oneMany' };
export const CARD = { one: '1', zeroOne: '0..1', zeroMany: '0..*', oneMany: '1..*' };
export const cardText = (tok) => CARD[GLYPH[tok]];
export const fieldLabel = (f) => f.name + (f.nullable ? '?' : '');

// ---------- geometry ----------
const SIDE_INTO = { l: [1, 0], r: [-1, 0], t: [0, 1], b: [0, -1] };

function boxGeom(spec, b) {
  const ent = MODEL.entities[b.id];
  if (!ent) throw new Error(`${spec.slug}: unknown entity ${b.id}`);
  let h;
  if (spec.overview) h = b.h ?? 40;
  else if (b.ext) h = 64;
  else h = 48 + 16 * ent.fields.length;
  return { ...b, h, l: b.x, r: b.x + b.w, t: b.y, b: b.y + h, cx: b.x + b.w / 2, cy: b.y + h / 2, ent };
}

function sideOf(box, [x, y]) {
  if (x === box.l && y > box.t && y < box.b) return 'l';
  if (x === box.r && y > box.t && y < box.b) return 'r';
  if (y === box.t && x > box.l && x < box.r) return 't';
  if (y === box.b && x > box.l && x < box.r) return 'b';
  return null;
}

function route(pts, hops = []) {
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    if (x0 !== x1 && y0 !== y1) throw new Error(`diagonal segment ${pts[i - 1]} -> ${pts[i]}`);
    const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
    const hs = hops.filter(h => h.seg === i - 1).sort((a, b) => dx * (a.at - b.at));
    for (const h of hs) d += ` L ${h.at - dx * 6} ${y0} Q ${h.at - dx * 6} ${y0 - 8} ${h.at} ${y0 - 8} Q ${h.at + dx * 6} ${y0 - 8} ${h.at + dx * 6} ${y0}`;
    if (i === pts.length - 1) { d += ` L ${x1} ${y1}`; break; }
    const [x2, y2] = pts[i + 1];
    const ex = Math.sign(x2 - x1), ey = Math.sign(y2 - y1);
    d += ` L ${x1 - dx * R} ${y1 - dy * R} Q ${x1} ${y1} ${x1 + ex * R} ${y1 + ey * R}`;
  }
  return d;
}

// Crow's-foot glyph at an edge end. p: point on the box edge, u: unit vector pointing into the box.
function glyph(kind, [px, py], [ux, uy]) {
  const nx = -uy, ny = ux;
  const at = (d, o = 0) => [px - ux * d + nx * o, py - uy * d + ny * o];
  const seg = (a, b) => `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`;
  const bar = (d) => seg(at(d, 6), at(d, -6));
  const foot = () => seg(at(12), at(0, 6)) + ' ' + seg(at(12), at(0, -6));
  let path = '', circle = null, len;
  if (kind === 'one') { path = bar(6) + ' ' + bar(11); len = 11; }
  else if (kind === 'zeroOne') { path = bar(6); circle = at(14); len = 17.5; }
  else if (kind === 'zeroMany') { path = foot(); circle = at(17); len = 20.5; }
  else if (kind === 'oneMany') { path = foot() + ' ' + bar(16); len = 16; }
  const a = at(0, 6), b = at(len, -6);
  const bbox = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])];
  let s = `<path class="rel" d="${path}" />`;
  if (circle) s += `<circle class="glyph-o" cx="${circle[0]}" cy="${circle[1]}" r="3.5" />`;
  return { svg: s, bbox };
}

// Mask + text helpers. Masks are 12px tall; text baseline sits 9px below the mask top.
function maskText(cls, kind, edgeId, mx, my, w, text) {
  return `<g data-edge-label="${edgeId}"><rect class="lbl-mask" data-for="${edgeId}" data-kind="${kind}" data-arrow-label-mask="${edgeId}" x="${mx}" y="${my}" width="${w}" height="12" rx="2" /><text class="${cls}" x="${mx + w / 2}" y="${my + 9}" text-anchor="middle">${esc(text)}</text></g>`;
}

// Cardinality label near an end. p: end point, u: unit into box, side: a|b|l|r.
function cardLabel(edgeId, text, [px, py], [ux, uy], side) {
  const w = Math.ceil(textW(text, 8, true)) + 6;
  const vx = -ux, vy = -uy; // away from the box along the line
  let mx, my;
  if (uy === 0) { // horizontal end segment
    if (side !== 'a' && side !== 'b') throw new Error(`${edgeId}: card side ${side} on horizontal end`);
    my = side === 'a' ? py - 22 : py + 10;
    mx = vx > 0 ? px + 4 : px - 4 - w;
  } else {
    if (side !== 'l' && side !== 'r') throw new Error(`${edgeId}: card side ${side} on vertical end`);
    mx = side === 'l' ? px - 10 - w : px + 10;
    my = vy > 0 ? py + 4 : py - 16;
  }
  return maskText('card', 'card', edgeId, mx, my, w, text);
}

function fkLabel(edgeId, text, pts, lab = {}) {
  const segs = pts.slice(1).map((p, i) => [pts[i], p]);
  let si = lab.seg;
  if (si === undefined) {
    let best = -1;
    segs.forEach(([a, b], i) => { const L = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); if (L > best) { best = L; si = i; } });
  }
  const [a, b] = segs[si];
  const t = lab.t ?? 0.5;
  const w = Math.ceil(textW(text, 8, true)) + 8;
  let mx, my;
  if (a[1] === b[1]) {
    const side = lab.side ?? 'a';
    const cx = lab.x ?? a[0] + (b[0] - a[0]) * t;
    mx = Math.round(cx - w / 2); my = side === 'a' ? a[1] - 20 : a[1] + 8;
  } else {
    const side = lab.side ?? 'r';
    const cy = lab.y ?? a[1] + (b[1] - a[1]) * t;
    my = Math.round(cy - 6); mx = side === 'r' ? a[0] + 8 : a[0] - 8 - w;
  }
  return maskText('fk-label', 'fk', edgeId, mx, my, w, text);
}

function segCross(s1, s2) {
  const v1 = s1[0][0] === s1[1][0], v2 = s2[0][0] === s2[1][0];
  if (v1 === v2) return null;
  const [v, h] = v1 ? [s1, s2] : [s2, s1];
  const x = v[0][0], y = h[0][1];
  const inX = x > Math.min(h[0][0], h[1][0]) && x < Math.max(h[0][0], h[1][0]);
  const inY = y > Math.min(v[0][1], v[1][1]) && y < Math.max(v[0][1], v[1][1]);
  return inX && inY ? [x, y] : null;
}

// ---------- boxes ----------
// tone: '' (backend), ' t-ink' (focal: only ink passes on accent-tint), ' t-accent' (optional / other-package reference).
function keyChips(keys, xr, by, tone = '') {
  let s = '', x = xr;
  for (const k of [...keys].reverse()) {
    const w = Math.ceil(textW(k, 7, true)) + 6;
    x -= w;
    s += `<rect class="key-chip" x="${x}" y="${by - 7.5}" width="${w}" height="10" rx="2" /><text class="key-text${tone}" x="${x + w / 2}" y="${by}" text-anchor="middle">${k}</text>`;
    x -= 3;
  }
  return { svg: s, left: x + 3 };
}

const TYPE_COL = 132;

function entityBox(slug, spec, g) {
  const cls = g.focal ? 'ent-box-focal' : g.ext ? 'ent-box-ext' : 'ent-box';
  const tone = g.focal ? ' t-ink' : g.ext ? ' t-accent' : '';
  const ent = g.ent;
  let s = `<g id="${slug}-ent-${g.id}" data-entity="${g.id}"${g.ext ? ' data-ref="1"' : ''}>`;
  if (spec.overview) {
    s += `<title>${esc(g.id)} — 필드 ${ent.fields.length}개</title>`;
    s += `<rect class="${cls}" data-box="${g.id}" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" />`;
    s += `<text class="ent-name-ov" x="${g.cx}" y="${g.cy + 4.5}" text-anchor="middle">${esc(g.id)}</text>`;
    if (textW(g.id, 13) > g.w - 24) throw new Error(`${slug}: name overflows ${g.id}`);
    return s + `</g>`;
  }
  const pk = ent.fields.find(f => f.keys.includes('PK'));
  const rows = g.ext ? [pk] : ent.fields;
  // The type column starts at TYPE_COL, or further right (4px grid) when the longest field name needs the room.
  const typeCol = g.ext ? TYPE_COL : Math.max(TYPE_COL, Math.ceil((12 + Math.max(...rows.map(f => textW(fieldLabel(f), 9, true))) + 8) / 4) * 4);
  s += `<title>${esc(g.id)}${g.ext ? ` — ${g.ext} 패키지 참조` : ` — 필드 ${ent.fields.length}개`}</title>`;
  s += `<rect class="${cls}" data-box="${g.id}" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" />`;
  s += `<text class="ent-tag${g.ext ? tone : ''}" x="${g.x + 12}" y="${g.y + 15}">${g.ext ? `REF · ${esc(g.ext)}` : 'ENTITY'}</text>`;
  s += `<text class="${g.ext ? 'ent-name-ext' : 'ent-name'}" x="${g.x + 12}" y="${g.y + 31}">${esc(g.id)}</text>`;
  s += `<line class="ent-sep" x1="${g.x}" y1="${g.y + 40}" x2="${g.x + g.w}" y2="${g.y + 40}" />`;
  rows.forEach((f, i) => {
    const by = g.y + 54 + 16 * i;
    const name = fieldLabel(f);
    const chips = keyChips(f.keys, g.x + g.w - 10, by, tone);
    const nameEnd = g.x + 12 + textW(name, 9, true);
    const typeEnd = g.x + typeCol + textW(f.type, 9, true);
    if (g.ext ? nameEnd > chips.left - 8 : nameEnd > g.x + typeCol - 8) throw new Error(`${slug}: field name overflows ${g.id}.${f.name}`);
    if (!g.ext && typeEnd > chips.left - 6) throw new Error(`${slug}: type/key overlap ${g.id}.${f.name}`);
    s += `<text class="f-name${f.keys.includes('PK') ? ' f-pk' : ''}${g.ext ? tone : ''}" data-field="${g.id}.${f.name}"${g.ext ? ' data-ref="1"' : ''} x="${g.x + 12}" y="${by}">${esc(name)}</text>`;
    if (!g.ext) s += `<text class="f-type${tone}" x="${g.x + typeCol}" y="${by}">${esc(f.type)}</text>`;
    s += chips.svg;
  });
  if (textW(g.id, 14) > g.w - 24) throw new Error(`${slug}: name overflows ${g.id}`);
  return s + `</g>`;
}

// ---------- legend ----------
// One strip, left to right; GAP between items. The focal item is right-aligned and must not reach the last left item.
function legend(spec, B, crossings) {
  const { W, H, overview } = spec;
  const boxes = Object.values(B);
  const ly = H - 60, ty = H - 30, GAP = 16;
  let s = `<line x1="40" y1="${ly}" x2="${W - 40}" y2="${ly}" stroke="var(--rule-solid)" stroke-width="1" />`;
  let x = 40;
  const item = (kind, token, label) => {
    s += `<path class="rel" d="M ${x} ${ty - 4} L ${x + 32} ${ty - 4}" />` + glyph(kind, [x + 32, ty - 4], [1, 0]).svg;
    s += `<rect class="ent-box" x="${x + 32}" y="${ty - 12}" width="6" height="16" />`;
    s += `<text class="legend-text" x="${x + 48}" y="${ty}"><tspan class="legend-mono">${token}</tspan> ${label}</text>`;
    x += 48 + Math.ceil(textW(token, 11, true) + textW(` ${label}`, 12)) + GAP;
  };
  item('one', '1', '정확히 하나');
  item('zeroOne', '0..1', '없거나 하나');
  item('zeroMany', '0..*', '없거나 여럿');
  const bridge = () => {
    s += `<path class="rel" d="M ${x} ${ty - 4} L ${x + 12} ${ty - 4} Q ${x + 12} ${ty - 12} ${x + 18} ${ty - 12} Q ${x + 24} ${ty - 12} ${x + 24} ${ty - 4} L ${x + 36} ${ty - 4} M ${x + 18} ${ty - 18} L ${x + 18} ${ty + 10}" />`;
    s += `<text class="legend-text" x="${x + 48}" y="${ty}">선 넘김 · 교차</text>`;
    x += 48 + Math.ceil(textW('선 넘김 · 교차', 12)) + GAP;
  };
  if (overview) {
    bridge();
  } else {
    const own = boxes.filter(b => !b.ext);
    const used = ['PK', 'FK', 'UK'].filter(k => own.some(b => b.ent.fields.some(f => f.keys.includes(k))));
    for (const k of used) {
      s += `<rect class="key-chip" x="${x}" y="${ty - 11}" width="16" height="12" rx="2" /><text class="key-text" x="${x + 8}" y="${ty - 2}" text-anchor="middle">${k}</text>`;
      x += 20;
    }
    const keyLabel = own.some(b => b.ent.fields.some(f => f.nullable)) ? '키 태그 · 이름 끝 ? = 선택 FK' : '키 태그';
    s += `<text class="legend-text" x="${x + 4}" y="${ty}">${keyLabel}</text>`;
    x += 4 + Math.ceil(textW(keyLabel, 12)) + GAP;
    if (crossings.length) bridge();
    if (boxes.some(b => b.ext)) {
      const extLabel = '점선 상자 · 다른 패키지';
      s += `<rect class="ent-box-ext" x="${x}" y="${ty - 14}" width="24" height="20" /><text class="legend-text" x="${x + 36}" y="${ty}">${extLabel}</text>`;
      x += 36 + Math.ceil(textW(extLabel, 12)) + GAP;
    }
  }
  const focalLabel = '굵은 테두리·회색 면 · 핵심 entity';
  const fx = W - 40 - Math.ceil(textW(focalLabel, 12)) - 36;
  if (fx < x) throw new Error(`${spec.slug}: legend overflows (focal item at ${fx}, left items end at ${x})`);
  s += `<rect class="ent-box-focal" x="${fx}" y="${ty - 14}" width="24" height="20" /><text class="legend-text" x="${fx + 36}" y="${ty}">${focalLabel}</text>`;
  return s;
}

// ---------- svg ----------
function buildSvg(spec) {
  const { slug, W, H, title, desc, heading, kindTag, zones = [] } = spec;
  const B = {};
  for (const b of spec.boxes) B[b.id] = boxGeom(spec, b);
  const edges = spec.edges.map((e, i) => {
    const rel = MODEL.relByKey[e.rel];
    if (!rel) throw new Error(`${slug}: unknown relation ${e.rel}`);
    const P = B[rel.parent], C = B[rel.child];
    if (!P || !C) throw new Error(`${slug}: ${e.rel} needs boxes ${rel.parent}, ${rel.child}`);
    const pts = typeof e.pts === 'function' ? e.pts(B) : e.pts;
    const s0 = sideOf(P, pts[0]), s1 = sideOf(C, pts[pts.length - 1]);
    if (!s0 || !s1) throw new Error(`${slug}: ${e.rel} endpoints not on box edges (${pts[0]} / ${pts[pts.length - 1]})`);
    const uStart = SIDE_INTO[s0], uEnd = SIDE_INTO[s1];
    const first = [Math.sign(pts[1][0] - pts[0][0]), Math.sign(pts[1][1] - pts[0][1])];
    const lastP = pts[pts.length - 2], endP = pts[pts.length - 1];
    const last = [Math.sign(endP[0] - lastP[0]), Math.sign(endP[1] - lastP[1])];
    if (first[0] !== -uStart[0] || first[1] !== -uStart[1]) throw new Error(`${slug}: ${e.rel} first segment must leave ${rel.parent} outward`);
    if (last[0] !== uEnd[0] || last[1] !== uEnd[1]) throw new Error(`${slug}: ${e.rel} last segment must enter ${rel.child}`);
    return { ...e, i, id: `${slug}-rel-${i + 1}`, relObj: rel, pts, uStart, uEnd, hops: [] };
  });
  // crossings → hop on the horizontal segment
  const crossings = [];
  for (let a = 0; a < edges.length; a++) for (let b = a + 1; b < edges.length; b++) {
    const ea = edges[a], eb = edges[b];
    for (let i = 1; i < ea.pts.length; i++) for (let j = 1; j < eb.pts.length; j++) {
      const sa = [ea.pts[i - 1], ea.pts[i]], sb = [eb.pts[j - 1], eb.pts[j]];
      const c = segCross(sa, sb);
      if (!c) continue;
      crossings.push({ a: ea.rel, b: eb.rel, at: c });
      if (sa[0][1] === sa[1][1]) ea.hops.push({ seg: i - 1, at: c[0] }); else eb.hops.push({ seg: j - 1, at: c[0] });
    }
  }
  let s = `<svg id="${slug}-root" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${slug}-title ${slug}-desc">\n`;
  s += `<title id="${slug}-title">${esc(title)}</title><desc id="${slug}-desc">${esc(desc)}</desc>`;
  s += `<defs><style>#${slug}-root{${VARS}}${svgRules(`#${slug}-root`)}</style></defs>\n`;
  s += `<rect width="${W}" height="${H}" fill="var(--paper)" />`;
  s += `<text class="section-heading" x="40" y="40">${esc(heading)}</text><text class="${hasHangul(kindTag) ? 'tech-ko' : 'tech'}" x="${W - 40}" y="40" text-anchor="end">${esc(kindTag)}</text>\n`;
  for (const z of zones) {
    const tw = Math.ceil(textW(z.title, 13));
    const tx = z.tx ?? (z.anchor === 'end' ? z.x + z.w - 16 : z.x + 16);
    const ty = z.ty ?? z.y + 24;
    const bx = z.anchor === 'end' ? tx - tw : tx;
    const zoneShape = z.outline
      ? `<path class="zone" d="${z.outline}" />`
      : `<rect class="zone" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" />`;
    s += `${zoneShape}<text class="zone-title" data-bbox="${bx},${ty - 11},${tw},14" x="${tx}" y="${ty}"${z.anchor === 'end' ? ' text-anchor="end"' : ''}>${esc(z.title)}</text>\n`;
  }
  let lines = '', glyphs = '', labels = '';
  for (const e of edges) {
    const r = e.relObj;
    const from = r.parent, to = r.child;
    const ptsAttr = e.pts.map(p => p.join(',')).join(' ');
    const hopAttr = e.hops.map(h => `${h.at},${e.pts[h.seg][1]}`).join(' ');
    lines += `<path id="${e.id}" data-edge-id="${e.id}" class="rel" data-rel="${r.key}" data-from="${from}" data-to="${to}" data-pts="${ptsAttr}"${hopAttr ? ` data-hops="${hopAttr}"` : ''} d="${route(e.pts, e.hops)}"><title>${esc(`${r.parent} ${cardText(r.pc)} — ${cardText(r.cc)} ${r.child} · ${r.child}.${r.fk}`)}</title></path>\n`;
    const g0 = glyph(GLYPH[r.pc], e.pts[0], e.uStart), g1 = glyph(GLYPH[r.cc], e.pts[e.pts.length - 1], e.uEnd);
    glyphs += `<g class="glyph" data-for="${e.id}" data-bbox="${g0.bbox.join(',')}">${g0.svg}</g><g class="glyph" data-for="${e.id}" data-bbox="${g1.bbox.join(',')}">${g1.svg}</g>\n`;
    if (!spec.overview) {
      labels += fkLabel(e.id, r.fk, e.pts, e.lab) + '\n';
      if (spec.cardLabels !== false) {
        labels += cardLabel(e.id, cardText(r.pc), e.pts[0], e.uStart, e.cs ?? (e.uStart[1] === 0 ? 'b' : 'l')) + '\n';
        labels += cardLabel(e.id, cardText(r.cc), e.pts[e.pts.length - 1], e.uEnd, e.ce ?? (e.uEnd[1] === 0 ? 'b' : 'l')) + '\n';
      }
    }
  }
  s += lines + glyphs + labels;
  for (const g of Object.values(B)) s += entityBox(slug, spec, g) + '\n';
  s += legend(spec, B, crossings);
  s += `</svg>`;
  return { svg: s, B, edges, crossings };
}

// ---------- html ----------
function buildHtml(spec, svg, B, edges) {
  const { slug, W, title, lead, eyebrow, context, figcaption, notes, trace, decisions, rev } = spec;
  if (!rev) throw new Error(`${slug}: spec.rev missing`);
  const css = `:root{${VARS}}
*{box-sizing:border-box}html{background:var(--paper);color:var(--ink)}body{color:var(--body);margin:0;padding:40px 24px;font-family:var(--sans);line-height:1.75;word-break:keep-all;overflow-wrap:break-word;-webkit-font-smoothing:antialiased}
main,header,section,figure,div,footer{min-width:0;max-width:100%}main{width:1280px;margin:auto}header{max-width:900px}.eyebrow{font:500 12px var(--mono);letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}h1{color:var(--ink);font:700 1.75rem/1.35 var(--sans);letter-spacing:-.02em;margin:12px 0 20px;text-wrap:balance}h2{color:var(--ink);font-size:18px;font-weight:700;line-height:1.5;margin:0 0 12px;text-wrap:balance}p{margin:12px 0;text-wrap:pretty}.lead{font-size:17px;max-width:760px}.context{border-top:1px solid var(--rule);padding-top:16px;margin-top:24px}.context dt{color:var(--muted);font-size:12px;font-weight:700}.context dd{margin:4px 0 16px}.status-note{font-size:13px;color:var(--muted);max-width:900px}
a{color:var(--link);text-underline-offset:4px;touch-action:manipulation}a:hover{color:var(--ink);text-decoration-thickness:2px}a:active{color:var(--accent)}a:focus-visible,.diagram-container:focus-visible,.table-container:focus-visible{outline:2px solid var(--accent);outline-offset:5px}.skip{position:absolute;top:8px;left:8px;transform:translateY(-160%);background:var(--card);border:1px solid var(--rule);padding:8px 16px}.skip:focus{transform:none}.diagram-container{width:100%;overflow-x:auto;overscroll-behavior-inline:contain}.table-container{width:100%;overflow-x:auto}figure{margin:32px 0 40px}svg{width:100%;min-width:${W}px;display:block}figcaption{font-size:13px;color:var(--muted);margin:12px 0}section{padding:24px 0;border-top:1px solid var(--rule)}ul{padding-left:20px;margin:0}li+li{margin-top:10px}table{width:100%;border-collapse:collapse;font-size:13px;text-align:left;background:var(--card);border:1px solid var(--rule)}caption{text-align:left;font-size:12px;color:var(--muted);padding-bottom:12px}th,td{border-bottom:1px solid var(--rule);padding:12px 16px;vertical-align:top}th{font-weight:700}td:first-child{font:400 11px/1.7 var(--mono);white-space:nowrap}td.num{font-variant-numeric:tabular-nums}code{font-family:var(--mono);font-size:.92em}footer{font-size:12px;color:var(--muted);padding:24px 0;border-top:1px solid var(--rule)}
${svgRules('svg')}
@media(max-width:600px){body{padding:24px 16px}.lead{font-size:15px}th,td{padding:12px}}
@media print{html,body{background:#ffffff;color:var(--body)}body{padding:0}.diagram-container,.table-container{overflow-x:visible}svg{min-width:0}figure{break-inside:avoid}a{color:var(--ink)}.skip{display:none}}`;
  const inlineSvg = svg.replace(/<style>[\s\S]*?<\/style>/, '');
  const ctx = context.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('');
  const traceRows = trace.map(([id, what, st]) => `<tr><td>${esc(id)}</td><td>${what}</td><td>${esc(st)}</td></tr>`).join('');
  const relRows = edges.map((e) => {
    const r = e.relObj;
    const fkField = MODEL.entities[r.child].fields.find(f => f.name === r.fk);
    const sheet = spec.relSheet ? `<td>${spec.relSheet(r)}</td>` : '';
    return `<tr><td>${esc(r.child)}.${esc(fieldLabel(fkField))}</td><td><code>${esc(r.parent)}</code> → <code>${esc(r.child)}</code></td><td class="num"><code>${cardText(r.pc)} : ${cardText(r.cc)}</code></td><td>${esc(fkField.comment)}</td>${sheet}</tr>`;
  }).join('');
  let fieldSection = '';
  if (!spec.overview) {
    const own = Object.values(B).filter(g => !g.ext);
    const rows = own.flatMap(g => g.ent.fields.map(f => `<tr><td>${esc(g.id)}.${esc(fieldLabel(f))}</td><td><code>${esc(f.type)}</code></td><td>${f.keys.join(' · ') || '—'}</td><td>${esc(f.comment)}</td></tr>`)).join('');
    const n = own.reduce((a, g) => a + g.ent.fields.length, 0);
    fieldSection = `<section aria-labelledby="${slug}-fields"><h2 id="${slug}-fields">필드와 주석</h2><div class="table-container" role="region" aria-label="필드와 주석 표" tabindex="0"><table><caption>이 시트가 소유한 entity ${own.length}개의 필드 ${n}개 전부. 주석은 erd.mmd 원문 그대로다.</caption><thead><tr><th scope="col">Entity.필드</th><th scope="col">타입</th><th scope="col">키</th><th scope="col">주석</th></tr></thead><tbody>${rows}</tbody></table></div></section>\n`;
  }
  const relSection = `<section aria-labelledby="${slug}-rels"><h2 id="${slug}-rels">관계</h2><div class="table-container" role="region" aria-label="관계 표" tabindex="0"><table><caption>그림에 그린 관계 ${edges.length}개. 표기는 부모 쪽 : 자식 쪽 다중도, 설명은 FK 필드의 erd.mmd 주석이다.</caption><thead><tr><th scope="col">FK</th><th scope="col">부모 → 자식</th><th scope="col">다중도</th><th scope="col">FK 주석</th>${spec.relSheet ? '<th scope="col">상세 시트</th>' : ''}</tr></thead><tbody>${relRows}</tbody></table></div></section>\n`;
  const sheets = [['erd-00-overview', '00 개요'], ['erd-01-identity-org', '01 계정·조직'], ['erd-02-score-version', '02 악보·파트·버전'], ['erd-03-measure-element', '03 마디·요소·필기·반주'], ['erd-04-practice-feedback', '04 연습·분석·결과'], ['erd-05-jobs', '05 작업']];
  if (spec.navLabel) sheets.push([slug, spec.navLabel]);
  const nav = sheets.map(([s, n]) => s === slug ? `<span aria-current="page">${n}</span>` : `<a href="${s}.html">${n}</a>`).join(' · ');
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#f3f3f3"><title>${esc(title)} — 합주온 ERD</title><link rel="stylesheet" href="${FONT_LINK}"><style>
${css}
</style></head>
<body><a class="skip" href="#${slug}-main">본문으로 이동</a><main id="${slug}-main"><header><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1><p class="lead">${lead}</p><dl class="context">${ctx}</dl><p class="status-note">erd.mmd ${esc(rev.label)}(${esc(rev.date)})를 옮긴 정제본이다.${rev.note ? ` ${rev.note}` : ''} 필드는 논리 모델이며 SQL DDL이 아니다. <code>?</code>는 주석에 ‘(선택)’이 붙은 nullable FK다. ${spec.statusTail ?? '상태·역할 값 목록과 필드 간 제약은 아직 정하지 않았다.'}</p></header>
<figure><div class="diagram-container" role="region" aria-label="${esc(title)} 다이어그램 — 좁은 화면에서 좌우로 스크롤" tabindex="0">${inlineSvg}</div><figcaption>${figcaption}</figcaption></figure>
${fieldSection}${relSection}<section aria-labelledby="${slug}-notes"><h2 id="${slug}-notes">설계 결정과 경계</h2><ul>${notes.map(n => `<li>${n}</li>`).join('')}</ul></section>
<section aria-labelledby="${slug}-coverage"><h2 id="${slug}-coverage">요구사항 추적</h2><div class="table-container" role="region" aria-label="요구사항 추적 표" tabindex="0"><table><caption>이 그림의 entity·필드가 근거로 삼는 요구사항 ID.</caption><thead><tr><th scope="col">요구사항 ID</th><th scope="col">반영 entity·필드</th><th scope="col">원문 상태</th></tr></thead><tbody>${traceRows}</tbody></table></div></section>
<section aria-labelledby="${slug}-decisions"><h2 id="${slug}-decisions">확정 전 결정할 사항</h2><ul>${decisions.map(d => `<li>${d}</li>`).join('')}</ul></section>
<footer><p>ERD 시트: ${nav} · <a href="../../index.html">서비스 설계 문서</a></p><p>근거: <code>erd.mmd</code> ${esc(rev.label)} · 합주온 기능별 요구사항 명세서 v0.1 §3.2·§4·§5.1·§7·§8.1·§11.1 · 시각 방향: ORCHI Figma 와이어프레임 테마(<code>ORCHI_DIAGRAM_THEME.md</code>) · 회색 캔버스·흰 카드·진회색 강조. 서체: Entity 이름 Noto Sans KR, 필드·FK·다중도 Noto Sans Mono, 콜아웃 Noto Serif KR. 외부 의존성은 Google Fonts 스타일시트뿐이다.</p></footer></main></body></html>
`;
}

export async function emit(spec) {
  const { svg, B, edges, crossings } = buildSvg(spec);
  await Bun.write(`${OUT}/${spec.slug}.svg`, `<?xml version="1.0" encoding="UTF-8"?>\n` + svg);
  await Bun.write(`${OUT}/${spec.slug}.html`, buildHtml(spec, svg, B, edges));
  console.log(`${spec.slug}: ${Object.keys(B).length} boxes (${Object.values(B).filter(b => b.ext).length} ref), ${edges.length} relations, ${crossings.length} bridged crossing(s)${crossings.length ? ' ' + crossings.map(c => `[${c.a} × ${c.b} @${c.at}]`).join(' ') : ''}`);
}
