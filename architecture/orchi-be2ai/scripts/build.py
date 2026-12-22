#!/usr/bin/env python3
"""Build the be2ai guide: index.html and diagrams/be2ai-NN-*.svg.

  python3 docs/architecture/orchi-be2ai/scripts/build.py

Facts are not retyped: tables, lists, paragraphs and code blocks of ai-backend-spec.md and ai-backend-mvp.md are
copied into index.template.html at its {{table:SEC:N}}, {{list:SEC:N}}, {{para:SEC:N}} and {{code:SEC:N}} markers
(the N-th block of that kind under section SEC; SEC "mvp.4" is §4 of ai-backend-mvp.md), so the guide always shows
the documents' own words. Tables, lists and code blocks that no marker uses are reported. Diagram labels are
written in figures.py; every monospace token they draw is checked against the two documents and reported when it
does not appear there.
"""
import html
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
SPEC = ROOT / "ai-backend-spec.md"
MVP = ROOT / "ai-backend-mvp.md"
TEMPLATE = HERE / "index.template.html"
OUT = ROOT / "index.html"
DIAGRAMS = ROOT / "diagrams"

sys.path.insert(0, str(HERE))
import figures  # noqa: E402

FIGURES = [figures.fig_mvp_architecture, figures.fig_mvp_sequence, figures.fig_mvp_servers, figures.fig_architecture,
           figures.fig_servers, figures.fig_sequence, figures.fig_states, figures.fig_pipeline,
           figures.fig_message_classes, figures.fig_result_classes]

# Monospace tokens in the diagrams that are notation, not spec text (formulas, example sizes, path names).
NOT_IN_SPEC_OK = {
    "e = a", "e = a + 1", "attempt = e", "attempt = 0", "attempt < 3", "attempt = 3", "scale = 1.0",
    "image.scale = 1.0", "retryable", "retryable: true", "true", "false", "bbox: null",
    # member paths of spec types: StageInputError.code, RestorationStage.run, sourcePosition { fileOrder, bbox }
    "StageInputError.code", "RestorationStage.run", "RecognitionStage.run", "sourcePosition.bbox",
}

# Blocks the guide replaces on purpose: the five Mermaid diagrams are redrawn as figures 01–04 and 06.
NOT_IN_GUIDE_OK = {("3.2", "code", 0), ("4", "code", 0), ("mvp.2", "code", 0), ("mvp.3", "code", 0),
                   ("mvp.8", "code", 0)}


# Types a class-diagram row may show: the spec's type column, plus "(계약 1)" for fields it calls "버전 1과 같다".
SPEC_TYPES = {"integer", "uuid", "enum", "datetime", "object", "array", "string", "boolean", "number", "ObjectRef",
              "string(hex)", "(계약 1)"}


# ------------------------------------------------------------------------------------------------ spec
def parse_spec(text):
    """{section key: [blocks]} where a block is ('table'|'list'|'para', lines) or ('code', (lang, text)) in order."""
    sections = {}
    key = "0"
    lines = text.split("\n")
    i = 0
    cur = sections.setdefault(key, [])
    while i < len(lines):
        line = lines[i]
        m = re.match(r"^#{2,3} (\d+(?:\.\d+)?)\.? ", line)
        if m:
            key = m.group(1)
            cur = sections.setdefault(key, [])
            i += 1
            continue
        if line.startswith("```"):
            lang = line[3:].strip()
            j = i + 1
            while not lines[j].startswith("```"):
                j += 1
            cur.append(("code", (lang, "\n".join(lines[i + 1:j]))))
            i = j + 1
            continue
        # a list block also takes its indented sub-items
        for kind, pat, more in (("table", r"^\|", r"^\|"), ("list", r"^(- |\d+\. )", r"^\s*(- |\d+\. )")):
            if re.match(pat, line):
                j = i + 1
                while j < len(lines) and re.match(more, lines[j]):
                    j += 1
                cur.append((kind, lines[i:j]))
                i = j
                break
        else:
            if line.strip() and not line.startswith("#"):
                cur.append(("para", [line]))
            i += 1
    return sections


def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", r'<a href="\2">\1</a>', s)
    s = re.sub(r"`([^`]+)`", lambda m: f'<code{" class=\"long\"" if len(m.group(1)) > 28 else ""}>{m.group(1)}</code>', s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", s)
    return s


def cells(row):
    return [c.strip() for c in row.strip().strip("|").split("|")]


def table_html(lines, sec):
    head, rows = cells(lines[0]), [cells(r) for r in lines[2:]]
    out = ['<div class="tbl"><table>', "<thead><tr>"]
    out += [f"<th scope=\"col\">{inline(h)}</th>" for h in head]
    out.append("</tr></thead><tbody>")
    who = next((head.index(h) for h in ("누구와", "담당") if h in head), None)
    for r in rows:
        cls = ' class="ai"' if who is not None and "AI 파트" in r[who] else ""
        tds = []
        for k, c in enumerate(r):
            mark = ""
            if c == "✓":
                mark = ' class="mark"'
            elif c == "✗":
                mark = ' class="mark no"'
            tds.append(f"<td{mark}>{inline(c)}</td>")
        out.append(f"<tr{cls}>" + "".join(tds) + "</tr>")
    out.append("</tbody></table></div>")
    return "".join(out)


def list_html(lines):
    first = re.match(r"^(\d+)\. ", lines[0])
    tag = "ol" if first else "ul"
    items = []  # (text, indented sub-items)
    for line in lines:
        indent, text = re.match(r"^(\s*)(?:- |\d+\. )(.*)$", line).groups()
        if indent:
            items[-1][1].append(text)
        else:
            items.append((text, []))
    start = f' start="{first.group(1)}"' if first and first.group(1) != "1" else ""
    out = [f'<{tag} class="spec-list"{start}>']
    for text, subs in items:
        sub = '<ul class="spec-list">' + "".join(f"<li>{inline(s)}</li>" for s in subs) + "</ul>" if subs else ""
        out.append(f"<li>{inline(text)}{sub}</li>")
    out.append(f"</{tag}>")
    return "".join(out)


JSON_TOKEN = re.compile(r'("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?)')


def highlight(lang, code):
    if lang == "json":
        out, pos = [], 0
        for m in JSON_TOKEN.finditer(code):
            out.append(html.escape(code[pos:m.start()], quote=False))
            if m.group(1):
                cls = "k" if m.group(2) else "s"
                out.append(f'<span class="{cls}">{html.escape(m.group(1), quote=False)}</span>'
                           + (html.escape(m.group(2), quote=False) if m.group(2) else ""))
            else:
                out.append(f'<span class="n">{html.escape(m.group(0), quote=False)}</span>')
            pos = m.end()
        out.append(html.escape(code[pos:], quote=False))
        return "".join(out)
    if lang == "python":
        res = []
        for line in code.split("\n"):
            body, _, comment = line.partition("#")
            body = html.escape(body, quote=False)
            body = re.sub(r"\b(class|def|Protocol|Exception)\b", r'<span class="kw">\1</span>', body)
            body = re.sub(r"(@dataclass)", r'<span class="kw">\1</span>', body)
            res.append(body + (f'<span class="c">#{html.escape(comment, quote=False)}</span>' if _ else ""))
        return "\n".join(res)
    return html.escape(code, quote=False)


# ------------------------------------------------------------------------------------------------ build
def main():
    spec_src, mvp_src = SPEC.read_text(encoding="utf-8"), MVP.read_text(encoding="utf-8")
    spec_text = spec_src + "\n" + mvp_src
    sections = parse_spec(spec_src)
    sections.update({f"mvp.{k}": v for k, v in parse_spec(mvp_src).items()})
    DIAGRAMS.mkdir(exist_ok=True)

    svgs, missing = {}, set()
    for make in FIGURES:
        fig = make()
        (DIAGRAMS / f"{fig.id}.svg").write_text(fig.svg(standalone=True), encoding="utf-8")
        svgs[fig.id] = (fig.svg(), fig.w)
        for tok in fig.codes:
            if tok.startswith(": "):  # a class-diagram type
                if tok[2:].rstrip("?") not in SPEC_TYPES:
                    missing.add((fig.id, tok))
                continue
            if tok == tok.upper() or tok.startswith("§"):  # header kicker
                continue
            for piece in re.split(r"\s*[,·]\s*|\s+\+\s+|\s+->\s+|\(|\)", tok.strip("() ,")):
                piece = re.sub(r"\s*[=<]\s*[\d.]+$", "", piece.strip())  # `x = 1` notation: check x
                if piece and piece not in spec_text and piece not in NOT_IN_SPEC_OK:
                    missing.add((fig.id, piece))
        print(f"wrote diagrams/{fig.id}.svg ({fig.w}×{fig.h})")
    for old in sorted(DIAGRAMS.glob("be2ai-*.svg")):
        if old.stem not in svgs:
            old.unlink()
            print(f"removed diagrams/{old.name}")

    used = set()

    def block(sec, kind, n):
        found = [b for b in sections.get(sec, []) if b[0] == kind]
        if n >= len(found):
            sys.exit(f"spec §{sec} has no {kind} #{n}")
        used.add((sec, kind, n))
        return found[n][1]

    def sub(m):
        what, arg = m.group(1), m.group(2)
        if what == "svg":
            svg, w = svgs[arg]
            svg = svg.replace(f'<svg id="{arg}"', f'<svg id="{arg}" style="min-width:{w}px"', 1)
            return svg
        sec, n = arg.rsplit(":", 1)
        found = block(sec, what, int(n))
        if what == "code":
            lang, code = found
            return f'<pre class="code" data-lang="{lang}"><code>{highlight(lang, code)}</code></pre>'
        if what == "table":
            return table_html(found, sec)
        if what == "list":
            return list_html(found)
        return inline(found[0])

    page = re.sub(r"\{\{(svg|code|table|list|para):([^}]+)\}\}", sub, TEMPLATE.read_text(encoding="utf-8"))
    OUT.write_text(page, encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT.parent.parent.parent)}")
    for fid, tok in sorted(missing):
        print(f"  ? {fid}: `{tok}` is not in the spec text")
    for sec, blocks in sections.items():
        count = {}
        for kind, _ in blocks:
            n = count[kind] = count.get(kind, -1) + 1
            if kind != "para" and (sec, kind, n) not in used | NOT_IN_GUIDE_OK:
                print(f"  ? §{sec} {kind} #{n} is not in the guide")


if __name__ == "__main__":
    main()
