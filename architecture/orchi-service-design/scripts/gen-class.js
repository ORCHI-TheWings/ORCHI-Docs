// Generates UML class diagram HTML + standalone SVG (ORCHI Figma wireframe skin, ORCHI_DIAGRAM_THEME.md) for orchi.
// Usage: bun class-specs.js <outDir>   (class-specs.js imports emit() from this file)
const OUT = process.argv[2];
const R = 8;

const FONT_LINK = `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&amp;family=Noto+Sans+Mono:wght@400;500&amp;family=Noto+Serif:ital@0;1&amp;family=Noto+Serif+KR:wght@400&amp;display=swap`;
const VARS = `--paper:#f3f3f3;--card:#ffffff;--paper-2:#ffffff;--ink:#222222;--ink-strong:#ffffff;--body:#222222;--muted:#6b6b6b;--soft:#6e6e6e;--rule:rgba(34,34,34,.22);--rule-solid:rgba(34,34,34,.43);--accent:#454545;--accent-tint:#dedede;--link:#222222;--sans:'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif;--mono:'Noto Sans Mono',ui-monospace,monospace;--serif:'Noto Serif','Noto Serif KR','AppleMyungjo','Batang',serif`;
// Labels that carry Hangul leave the mono register for Noto Sans KR 500 12px (ORCHI_DIAGRAM_THEME.md §2).
const hasHangul = (s) => /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/.test(s);

const svgRules = (root) => `
${root} .section-heading{font-family:var(--sans);font-size:14px;font-weight:700;fill:var(--ink)}
${root} .tech{font-family:var(--mono);font-size:9px;fill:var(--soft)}
${root} .tech-ko{font-family:var(--sans);font-size:12px;font-weight:500;fill:var(--soft)}
${root} .cls-name{font-family:var(--sans);font-size:12px;font-weight:700;fill:var(--ink)}
${root} .cls-stereo{font-family:var(--mono);font-size:8px;fill:var(--ink);letter-spacing:.08em}
${root} .cls-stereo-ko{font-family:var(--sans);font-size:12px;font-weight:500;fill:var(--ink)}
${root} .cls-member{font-family:var(--mono);font-size:9px;fill:var(--ink)}
${root} .cls-static{text-decoration:underline}
${root} .cls-sep{stroke:var(--rule);stroke-width:1}
${root} .cls-box{fill:var(--card);stroke:var(--ink);stroke-width:1}
${root} .cls-box-focal{fill:var(--accent-tint);stroke:var(--accent);stroke-width:2}
${root} .cls-box-ext{fill:rgba(34,34,34,.02);stroke:rgba(34,34,34,.55);stroke-width:1;stroke-dasharray:4 3}
${root} .zone{fill:none;stroke:var(--rule-solid);stroke-width:1;stroke-dasharray:5 4}
${root} .zone-title{font-family:var(--sans);font-size:13px;font-weight:700;fill:var(--ink)}
${root} .edge-ink{fill:none;stroke:var(--ink);stroke-width:1}
${root} .edge-muted{fill:none;stroke:var(--muted);stroke-width:1}
${root} .mult{font-family:var(--mono);font-size:8px;font-weight:500;fill:var(--ink)}
${root} .role{font-family:var(--mono);font-size:8px;fill:var(--soft)}
${root} .mult-mask{fill:var(--paper)}
${root} .legend-text{font-family:var(--sans);font-size:12px;fill:var(--muted)}
${root} .t-ink{fill:var(--ink)}
${root} .t-accent{fill:var(--accent)}
`;

function markers(slug) {
  return `<marker id="${slug}-tri" markerWidth="16" markerHeight="12" refX="15" refY="6" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0 0, 16 6, 0 12" fill="var(--paper)" stroke="var(--ink)" stroke-width="1" /></marker>` +
    `<marker id="${slug}-dia-filled" markerWidth="18" markerHeight="10" refX="0" refY="5" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0 5, 9 0, 18 5, 9 10" fill="var(--ink)" /></marker>` +
    `<marker id="${slug}-dia-hollow" markerWidth="18" markerHeight="10" refX="0" refY="5" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0 5, 9 0, 18 5, 9 10" fill="var(--paper)" stroke="var(--ink)" stroke-width="1" /></marker>` +
    `<marker id="${slug}-open" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L9,4 L0,8" fill="none" stroke="var(--muted)" stroke-width="1" /></marker>`;
}

// Orthogonal path with r=8 rounded elbows from a point list.
function route(pts) {
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    if (x0 !== x1 && y0 !== y1) throw new Error(`diagonal segment ${pts[i - 1]}->${pts[i]}`);
    const last = i === pts.length - 1;
    if (last) { d += ` L ${x1} ${y1}`; break; }
    const [x2, y2] = pts[i + 1];
    const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
    const ex = Math.sign(x2 - x1), ey = Math.sign(y2 - y1);
    d += ` L ${x1 - dx * R} ${y1 - dy * R} Q ${x1} ${y1} ${x1 + ex * R} ${y1 + ey * R}`;
  }
  return d;
}

const KIND = {
  comp: { cls: 'edge-ink', start: 'dia-filled' },
  agg: { cls: 'edge-ink', start: 'dia-hollow' },
  inh: { cls: 'edge-ink', end: 'tri' },
  real: { cls: 'edge-ink', end: 'tri', dash: '5 4' },
  assoc: { cls: 'edge-muted', end: 'open' },
  dep: { cls: 'edge-muted', end: 'open', dash: '4 3' },
};

function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

// c: {id, name, x, y, w, h?, stereo?, attrs?, ops?, focal?, external?}
// h is only honoured for name-only boxes (overview chips); otherwise height follows content.
// A member is a string, or {text: string | string[], isStatic?} — extra strings are continuation lines
// (indented 12px, one 16px row each); isStatic underlines the member (UML class-scope operation).
const memberLines = (m) => (typeof m === 'string' ? [m] : [].concat(m.text));
const rowCount = (list) => list.reduce((n, m) => n + memberLines(m).length, 0);
// tone: '' (backend), ' t-ink' (focal: only ink passes on accent-tint), ' t-accent' (optional / other-package reference).
function memberSvg(list, x, y, tone = '') {
  let s = '', row = 0;
  for (const m of list) {
    const cls = (typeof m !== 'string' && m.isStatic ? 'cls-member cls-static' : 'cls-member') + tone;
    memberLines(m).forEach((t, j) => { s += `<text class="${cls}" x="${x + (j ? 24 : 12)}" y="${y + 16 + row * 16}">${esc(t)}</text>`; row++; });
  }
  return s;
}
function classBox(slug, c) {
  const members = c.attrs?.length || c.ops?.length;
  const nameH = !members && c.h ? c.h : c.stereo ? 44 : 32;
  const attrsH = c.attrs?.length ? rowCount(c.attrs) * 16 + 12 : 0;
  const opsH = c.ops?.length ? rowCount(c.ops) * 16 + 12 : 0;
  const h = nameH + attrsH + opsH;
  const cx = c.x + c.w / 2;
  const boxCls = c.focal ? 'cls-box-focal' : c.external ? 'cls-box-ext' : 'cls-box';
  const tone = c.focal ? ' t-ink' : c.external ? ' t-accent' : '';
  const nameY = c.stereo ? c.y + nameH - 12 : c.y + nameH / 2 + 4;
  // A Hangul stereotype is set in the 12px sans register, so its baseline drops 2px to clear the top edge.
  const stereoKo = c.stereo && hasHangul(c.stereo);
  let s = `<g id="${slug}-cls-${c.id}" data-class="${c.id}"><title>${esc(c.title || c.name)}</title>`;
  s += `<rect class="${boxCls}" x="${c.x}" y="${c.y}" width="${c.w}" height="${h}" />`;
  if (c.stereo) s += `<text class="${stereoKo ? 'cls-stereo-ko' : 'cls-stereo'}${tone}" x="${cx}" y="${c.y + (stereoKo ? 16 : 14)}" text-anchor="middle">${esc(c.stereo)}</text>`;
  s += `<text class="cls-name" x="${cx}" y="${nameY}" text-anchor="middle">${esc(c.name)}</text>`;
  let y = c.y + nameH;
  if (attrsH) {
    s += `<line class="cls-sep" x1="${c.x}" y1="${y}" x2="${c.x + c.w}" y2="${y}" />`;
    s += memberSvg(c.attrs, c.x, y, tone);
    y += attrsH;
  }
  if (opsH) {
    s += `<line class="cls-sep" x1="${c.x}" y1="${y}" x2="${c.x + c.w}" y2="${y}" />`;
    s += memberSvg(c.ops, c.x, y, tone);
  }
  s += `</g>`;
  return { svg: s, h, top: c.y, bottom: c.y + h, left: c.x, right: c.x + c.w, cx, cy: c.y + h / 2 };
}

function edgeSvg(slug, e, i) {
  const k = KIND[e.kind];
  const d = e.path ?? route(e.pts);
  let s = `<path id="${slug}-edge-${i + 1}" data-edge-id="${slug}-edge-${i + 1}" data-from="${slug}-cls-${e.from}" data-to="${slug}-cls-${e.to}" class="${k.cls}" d="${d}"`;
  if (k.dash) s += ` stroke-dasharray="${k.dash}"`;
  if (k.start) s += ` marker-start="url(#${slug}-${k.start})"`;
  if (k.end) s += ` marker-end="url(#${slug}-${k.end})"`;
  s += ` />`;
  return s;
}

// m: {edge, x, y, text, anchor?, role?}: (x,y) = text baseline anchor point.
// Multiplicities use .mult; association role names (FK names) use .role.
function multSvg(slug, m) {
  const w = m.text.length * 5.2 + 8, h = 12;
  const rx = m.anchor === 'end' ? m.x - w + 4 : m.anchor === 'middle' ? m.x - w / 2 : m.x - 4;
  const id = `${slug}-edge-${m.edge}`;
  return `<g data-edge-label="${id}"><rect class="mult-mask" data-arrow-label-mask="${id}" x="${rx}" y="${m.y - 9}" width="${w}" height="${h}" rx="2" /><text class="${m.role ? 'role' : 'mult'}" x="${m.x}" y="${m.y}" text-anchor="${m.anchor || 'start'}">${esc(m.text)}</text></g>`;
}

function legend(slug, W, H) {
  const y = H - 30;
  const items = [
    [40, 'inh', '상속'], [160, 'real', '실현'], [280, 'comp', '합성 · 소유'], [440, 'agg', '집약 · 보유'], [600, 'assoc', '연관'], [720, 'dep', '의존 · 사용'],
  ];
  let s = `<line x1="40" y1="${H - 60}" x2="${W - 40}" y2="${H - 60}" stroke="var(--rule-solid)" stroke-width="1" />`;
  for (const [x, kind, label] of items) {
    const k = KIND[kind];
    s += `<path class="${k.cls}" d="M ${x} ${y - 4} L ${x + 36} ${y - 4}"${k.dash ? ` stroke-dasharray="${k.dash}"` : ''}${k.start ? ` marker-start="url(#${slug}-${k.start})"` : ''}${k.end ? ` marker-end="url(#${slug}-${k.end})"` : ''} />`;
    s += `<text class="legend-text" x="${x + 48}" y="${y}">${label}</text>`;
  }
  s += `<rect x="880" y="${y - 10}" width="36" height="20" class="cls-box-ext" /><text class="legend-text" x="928" y="${y + 5}">다른 패키지</text>`;
  s += `<text class="legend-text" x="${W - 40}" y="${y + 5}" text-anchor="end">굵은 테두리·회색 면: 핵심 클래스</text>`;
  return s;
}

function buildSvg(spec) {
  const { slug, title, desc, heading, kindTag, zones = [], classes, edges, mults = [] } = spec;
  const [W, H] = spec.size || [1280, 720];
  const boxes = {};
  let classSvg = '';
  for (const c of classes) { const b = classBox(slug, c); boxes[c.id] = b; classSvg += b.svg + '\n'; }
  const resolved = edges.map(e => ({ ...e, pts: e.pts(boxes) }));
  let s = `<svg id="${slug}-root" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${slug}-title ${slug}-desc">\n`;
  s += `<title id="${slug}-title">${esc(title)}</title><desc id="${slug}-desc">${esc(desc)}</desc>`;
  s += `<defs><style>#${slug}-root{${VARS}}${svgRules(`#${slug}-root`)}</style>${markers(slug)}</defs>\n`;
  s += `<rect width="${W}" height="${H}" fill="var(--paper)" />`;
  s += `<text class="section-heading" x="40" y="40">${esc(heading)}</text><text class="${hasHangul(kindTag) ? 'tech-ko' : 'tech'}" x="${W - 40}" y="40" text-anchor="end">${esc(kindTag)}</text>\n`;
  for (const z of zones) s += `<rect class="zone" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" /><text class="zone-title" x="${z.x + 16}" y="${z.y + 24}">${esc(z.title)}</text>\n`;
  resolved.forEach((e, i) => { s += edgeSvg(slug, e, i) + '\n'; });
  mults.forEach((m) => { s += multSvg(slug, m) + '\n'; });
  s += classSvg;
  s += legend(slug, W, H);
  s += `</svg>`;
  return { svg: s, boxes, resolved, W };
}

function buildHtml(spec, svg, W) {
  // erd: {label, counts, extra?} names the ERD revision the sheet was drawn from (status note + footer);
  // extra lists further sources for the footer. statusExtra (optional) is appended to the status note.
  const { slug, title, lead, eyebrow, context, figcaption, notes, trace, decisions, erd, statusExtra } = spec;
  const css = `:root{${VARS}}
*{box-sizing:border-box}html{background:var(--paper);color:var(--ink)}body{color:var(--body);margin:0;padding:40px 24px;font-family:var(--sans);line-height:1.75;word-break:keep-all;overflow-wrap:break-word;-webkit-font-smoothing:antialiased}
main,header,section,figure,div,footer{min-width:0;max-width:100%}main{width:1280px;margin:auto}header{max-width:900px}.eyebrow{font:500 12px var(--mono);letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}h1{color:var(--ink);font:700 1.75rem/1.35 var(--sans);letter-spacing:-.02em;margin:12px 0 20px;text-wrap:balance}h2{color:var(--ink);font-size:18px;font-weight:700;line-height:1.5;margin:0 0 12px;text-wrap:balance}p{margin:12px 0;text-wrap:pretty}.lead{font-size:17px;max-width:760px}.context{border-top:1px solid var(--rule);padding-top:16px;margin-top:24px}.context dt{color:var(--muted);font-size:12px;font-weight:700}.context dd{margin:4px 0 16px}.status-note{font-size:13px;color:var(--muted);max-width:900px}
a{color:var(--link);text-underline-offset:4px;touch-action:manipulation}a:hover{color:var(--ink);text-decoration-thickness:2px}a:active{color:var(--accent)}a:focus-visible,.diagram-container:focus-visible,.table-container:focus-visible{outline:2px solid var(--accent);outline-offset:5px}.skip{position:absolute;top:8px;left:8px;transform:translateY(-160%);background:var(--card);border:1px solid var(--rule);padding:8px 16px}.skip:focus{transform:none}.diagram-container{width:100%;overflow-x:auto;overscroll-behavior-inline:contain}.table-container{width:100%;overflow-x:auto}figure{margin:32px 0 40px}svg{width:100%;min-width:${W}px;display:block}figcaption{font-size:13px;color:var(--muted);margin:12px 0}section{padding:24px 0;border-top:1px solid var(--rule)}ul{padding-left:20px;margin:0}li+li{margin-top:10px}table{width:100%;border-collapse:collapse;font-size:13px;text-align:left;background:var(--card);border:1px solid var(--rule)}caption{text-align:left;font-size:12px;color:var(--muted);padding-bottom:12px}th,td{border-bottom:1px solid var(--rule);padding:12px 16px;vertical-align:top}th{font-weight:700}td:first-child{font:400 11px/1.7 var(--mono);white-space:nowrap}code{font-family:var(--mono);font-size:.92em}footer{font-size:12px;color:var(--muted);padding:24px 0;border-top:1px solid var(--rule)}
${svgRules('svg')}
@media(max-width:600px){body{padding:24px 16px}.lead{font-size:15px}th,td{padding:12px}}
@media print{html,body{background:#ffffff;color:var(--body)}body{padding:0}.diagram-container,.table-container{overflow-x:visible}svg{min-width:0}figure{break-inside:avoid}a{color:var(--ink)}.skip{display:none}}`;
  // strip the embedded <style> from the inline svg; page CSS covers it
  const inlineSvg = svg.replace(/<style>[\s\S]*?<\/style>/, '');
  const ctx = context.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('');
  const traceRows = trace.map(([id, what, st]) => `<tr><td>${esc(id)}</td><td>${what}</td><td>${esc(st)}</td></tr>`).join('');
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#f3f3f3"><title>${esc(title)} — 합주온 도메인 모델</title><link rel="stylesheet" href="${FONT_LINK}"><style>
${css}
</style></head>
<body><a class="skip" href="#${slug}-main">본문으로 이동</a><main id="${slug}-main"><header><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1><p class="lead">${lead}</p><dl class="context">${ctx}</dl><p class="status-note">팀이 확정한 ${erd.label}(<code>erd.mmd</code>)의 Entity·필드·관계를 그대로 옮긴 UML 클래스 도식이다. 속성은 ERD 필드명(<code>snake_case</code>)을 그대로 쓰고 식별자·참조 필드는 <code>ID</code>로 적었다. 연산은 요구사항 명세서 v0.1에서 도출한 ‘제안’이며 API·메서드 시그니처·저장 형식을 확정하지 않는다.${statusExtra ? ` ${statusExtra}` : ''}</p></header>
<figure><div class="diagram-container" role="region" aria-label="${esc(title)} 다이어그램 — 좁은 화면에서 좌우로 스크롤" tabindex="0">${inlineSvg}</div><figcaption>${figcaption}</figcaption></figure>
<section aria-labelledby="${slug}-notes"><h2 id="${slug}-notes">설계 결정과 경계</h2><ul>${notes.map(n => `<li>${n}</li>`).join('')}</ul></section>
<section aria-labelledby="${slug}-coverage"><h2 id="${slug}-coverage">요구사항 추적</h2><div class="table-container" role="region" aria-label="요구사항 추적 표" tabindex="0"><table><caption>이 그림의 클래스·속성·연산이 근거로 삼는 요구사항 ID와, 도식에서 생략한 ERD 필드.</caption><thead><tr><th scope="col">요구사항 ID</th><th scope="col">반영 클래스·속성·연산</th><th scope="col">원문 상태</th></tr></thead><tbody>${traceRows}</tbody></table></div></section>
<section aria-labelledby="${slug}-decisions"><h2 id="${slug}-decisions">확정 전 결정할 사항</h2><ul>${decisions.map(d => `<li>${d}</li>`).join('')}</ul></section>
<footer><p><a href="../../index.html">서비스 설계 문서로 돌아가기</a></p><p>근거: ${erd.label}(<code>erd.mmd</code>, ${erd.counts}) · 합주온 기능별 요구사항 명세서 v0.1 §3.2·§4·§5.1·§7·§8.1${erd.extra ? ` · ${erd.extra}` : ''} · 시각 방향: ORCHI Figma 와이어프레임 테마(<code>ORCHI_DIAGRAM_THEME.md</code>) · 회색 캔버스·흰 카드·진회색 강조. 서체: 클래스 이름 Noto Sans KR, 속성·연산 Noto Sans Mono, 콜아웃 Noto Serif KR. 외부 의존성은 Google Fonts 스타일시트뿐이다.</p></footer></main></body></html>
`;
}

async function emit(spec) {
  const { svg, boxes, resolved, W } = buildSvg(spec);
  await Bun.write(`${OUT}/${spec.slug}.svg`, `<?xml version="1.0" encoding="UTF-8"?>\n` + svg);
  await Bun.write(`${OUT}/${spec.slug}.html`, buildHtml(spec, svg, W));
  console.log(`${spec.slug}: ${spec.classes.length} classes, ${resolved.length} edges`);
  for (const [id, b] of Object.entries(boxes)) console.log(`  ${id}: y ${b.top}..${b.bottom} x ${b.left}..${b.right}`);
}

export { emit, route, buildSvg, buildHtml, classBox };
