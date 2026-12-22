// Refresh the source-generated SVGs embedded in index.html: chapter 15·16 architecture diagrams,
// chapter 17 ERD and class overviews, and chapter 18 sequence diagrams.
// Each embed is replaced by its standalone source SVG (diagrams/<kind>/<slug>.svg); exactly one
// embedded <svg id="<slug>-root"> must exist per source.
// Usage: bun scripts/sync-index.js (working directory independent).
import path from 'node:path';
const base = path.resolve(import.meta.dir, '..');
const target = path.join(base, 'index.html');
let index = await Bun.file(target).text();
const sources = [
  ['architecture', 'architecture-overview'],
  ['architecture', 'architecture-analysis'],
  ['erd', 'erd-00-overview'],
  ['class', 'class-00-overview'],
  ['sequence', 'seq-01-realtime-loop'],
  ['sequence', 'seq-02-session-save'],
];
for (const [kind, slug] of sources) {
  const source = await Bun.file(path.join(base, 'diagrams', kind, `${slug}.svg`)).text();
  const svg = source.match(/<svg\b[\s\S]*?<\/svg>/)?.[0];
  if (!svg) throw new Error(`Missing SVG: ${slug}`);
  const width = svg.match(/viewBox="[\d.]+ [\d.]+ ([\d.]+) [\d.]+"/)?.[1];
  if (!width) throw new Error(`Missing viewBox: ${slug}`);
  const pattern = new RegExp(`<svg\\b[^>]*id="${slug}-root"[\\s\\S]*?<\\/svg>`, 'g');
  const count = [...index.matchAll(pattern)].length;
  if (count !== 1) throw new Error(`Expected one embedded SVG for ${slug}, found ${count}`);
  index = index.replace(pattern, () => svg.replace('<svg ', `<svg style="min-width:${width}px" `));
}
await Bun.write(target, index);
console.log(`Updated ${sources.length} embedded SVGs: ${sources.map(([, slug]) => slug).join(', ')}.`);
