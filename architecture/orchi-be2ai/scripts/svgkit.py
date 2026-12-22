"""Small SVG drawing kit for the be2ai guide, in the ORCHI wireframe skin (ORCHI_DIAGRAM_THEME.md).

Every colour and font is written as a presentation attribute, so the same <svg> renders inline in
index.html and alone in a browser or Inkscape without CSS variables.
"""
import html
import re

PAPER = "#f3f3f3"
CARD = "#ffffff"
INK = "#222222"
MUTED = "#6b6b6b"
SOFT = "#6e6e6e"
ACCENT = "#454545"
TINT = "#dedede"
ZONE = "#f8f8f8"  # paper under a 45% white zone: the label mask colour inside zones
ZONE2 = "#fbfbfb"  # paper under two nested 45% white zones (a process zone inside a server zone)

# A connection between the two servers (spec §3.4): a cased line, dark rails around a white core, that starts at a
# dot on the side that opens the connection and ends in an arrowhead on the side that accepts it.
PIPE_OUT, PIPE_IN, PIPE_DOT = 5, 2, 4.5
HEAD_L, HEAD_W = 12, 6

SANS = "'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif"
MONO = "'Noto Sans Mono',ui-monospace,'SF Mono',Menlo,monospace"
SERIF = "'Noto Serif','Noto Serif KR','AppleMyungjo','Batang',serif"

WIDE = re.compile(r"[\u1100-\u11ff\u2190-\u21ff\u2460-\u24ff\u2500-\u27bf\u3000-\u303f\u3130-\u318f\u3200-\u32ff"
                  r"\uac00-\ud7a3]")


def esc(s):
    return html.escape(str(s), quote=True)


def tw(s, size, mono=False):
    """Estimated advance width: full-width glyphs 1em, others sans 0.6em / mono 0.62em (theme §2)."""
    w = 0.0
    for ch in s:
        if WIDE.match(ch):
            w += 1.0
        elif ch == " " and not mono:
            w += 0.3
        else:
            w += 0.62 if mono else 0.6
    return w * size


def segments(s):
    """Split `code` spans out of a label: [(text, is_code), ...]."""
    out = []
    for i, part in enumerate(s.split("`")):
        if part:
            out.append((part, i % 2 == 1))
    return out


class Fig:
    def __init__(self, fid, w, h, title, desc):
        self.id, self.w, self.h, self.title, self.desc = fid, w, h, title, desc
        self.els = []
        self.codes = []  # every mono token drawn, checked against the spec by build.py

    # primitives -------------------------------------------------------------
    def add(self, s):
        self.els.append(s)

    def rect(self, x, y, w, h, fill=CARD, stroke=INK, sw=1, dash=None, fill_opacity=None,
             stroke_opacity=None, rx=0):
        a = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}"'
        if fill_opacity is not None:
            a += f' fill-opacity="{fill_opacity}"'
        if stroke:
            a += f' stroke="{stroke}" stroke-width="{sw}"'
            if stroke_opacity is not None:
                a += f' stroke-opacity="{stroke_opacity}"'
            if dash:
                a += f' stroke-dasharray="{dash}"'
        if rx:
            a += f' rx="{rx}"'
        self.add(a + "/>")

    def circle(self, cx, cy, r, fill=INK, stroke=None, sw=1):
        a = f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"'
        if stroke:
            a += f' stroke="{stroke}" stroke-width="{sw}"'
        self.add(a + "/>")

    def path(self, d, stroke=MUTED, sw=1, dash=None, head="filled", start=None, fill="none", opacity=None):
        a = f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"'
        if dash:
            a += f' stroke-dasharray="{dash}"'
        if opacity is not None:
            a += f' stroke-opacity="{opacity}"'
        if head:
            a += f' marker-end="url(#{self.marker(head, stroke)})"'
        if start:
            a += f' marker-start="url(#{self.marker(start, stroke)})"'
        self.add(a + "/>")

    def marker(self, kind, color):
        return f"{self.id}-{kind}-{color.lstrip('#')}"

    def text(self, x, y, s, size=12, weight=400, fill=INK, mono=False, anchor="start", italic=False,
             ls=None, serif=False):
        fam = SERIF if serif else (MONO if mono else SANS)
        if mono:
            self.codes.append(s)
        a = (f'<text x="{x}" y="{y}" font-family="{esc(fam)}" font-size="{size}" font-weight="{weight}" '
             f'fill="{fill}"')
        if anchor != "start":
            a += f' text-anchor="{anchor}"'
        if italic:
            a += ' font-style="italic"'
        if ls:
            a += f' letter-spacing="{ls}"'
        self.add(a + f">{esc(s)}</text>")

    def rich(self, x, y, s, size=12, weight=500, fill=MUTED, anchor="start", code_size=None,
             code_weight=None, code_fill=None):
        """A label whose `code` spans use Noto Sans Mono two sizes smaller (theme §2.1 C/E)."""
        cs = code_size or size - 2
        cw = code_weight if code_weight is not None else weight
        cf = code_fill or fill
        parts = []
        for seg, code in segments(s):
            if code:
                self.codes.append(seg)
                parts.append(f'<tspan font-family="{esc(MONO)}" font-size="{cs}" font-weight="{cw}" '
                             f'fill="{cf}">{esc(seg)}</tspan>')
            else:
                parts.append(esc(seg))
        a = (f'<text x="{x}" y="{y}" font-family="{esc(SANS)}" font-size="{size}" font-weight="{weight}" '
             f'fill="{fill}"')
        if anchor != "start":
            a += f' text-anchor="{anchor}"'
        self.add(a + ">" + "".join(parts) + "</text>")

    def rich_w(self, s, size=12, code_size=None):
        cs = code_size or size - 2
        return sum(tw(seg, cs, True) if code else tw(seg, size) for seg, code in segments(s))

    def pipes(self, routes):
        """Cross-server connections. routes: [(points, head, dot)], points an orthogonal polyline from the side that
        opens the connection. All rails are drawn before all cores, so a route that ends on another one joins it."""
        def unit(a, b):
            dx, dy = b[0] - a[0], b[1] - a[1]
            n = abs(dx) + abs(dy)
            return dx / n, dy / n

        def d_of(pts):
            return "M" + " L".join(f"{x:g} {y:g}" for x, y in pts)

        cut = []
        for pts, head, dot in routes:
            pts = list(pts)
            if head:
                ux, uy = unit(pts[-2], pts[-1])
                pts[-1] = (pts[-1][0] - ux * (HEAD_L - 2), pts[-1][1] - uy * (HEAD_L - 2))
            cut.append(pts)
        for pts in cut:
            self.add(f'<path d="{d_of(pts)}" fill="none" stroke="{INK}" stroke-width="{PIPE_OUT}"/>')
        for pts in cut:
            self.add(f'<path d="{d_of(pts)}" fill="none" stroke="{CARD}" stroke-width="{PIPE_IN}"/>')
        for pts, head, dot in routes:
            if head:
                (ax, ay), (ex, ey) = pts[-2], pts[-1]
                ux, uy = unit((ax, ay), (ex, ey))
                bx, by = ex - ux * HEAD_L, ey - uy * HEAD_L
                c1 = (bx - uy * HEAD_W, by + ux * HEAD_W)
                c2 = (bx + uy * HEAD_W, by - ux * HEAD_W)
                self.add(f'<path d="M{ex:g} {ey:g} L{c1[0]:g} {c1[1]:g} L{c2[0]:g} {c2[1]:g} z" fill="{INK}"/>')
            if dot:
                self.circle(pts[0][0], pts[0][1], PIPE_DOT)

    def badge(self, x, y, s, bg=CARD):
        """A step number (①…) on a pipe: the glyph on a disc, so it reads as a bead threaded on the line."""
        self.circle(x, y, 10, fill=bg)
        self.text(x, y + 6, s, size=18, weight=500, anchor="middle")

    def chip(self, x, y, s):
        """A protocol tag centred on (x, y), e.g. on a pipe where it crosses the gap between the servers."""
        w = round((tw(s, 10, True) + 12) / 4) * 4
        self.rect(x - w / 2 + 0.5, y - 7.5, w - 1, 15, fill=CARD, stroke=INK, sw=0.8, rx=2)
        self.text(x, y + 3.5, s, size=10, weight=500, mono=True, anchor="middle")

    def label(self, x, y, lines, size=12, anchor="middle", fill=MUTED, bg=PAPER, weight=500, lead=16,
              code_size=None):
        """Masked multi-line label; y is the first baseline."""
        if isinstance(lines, str):
            lines = [lines]
        w = max(self.rich_w(l, size, code_size) for l in lines)
        x0 = {"start": x, "middle": x - w / 2, "end": x - w}[anchor]
        if bg:
            self.rect(round(x0 - 4), y - size - 1, round(w + 8), lead * (len(lines) - 1) + size + 6, fill=bg,
                      stroke=None)
        for i, l in enumerate(lines):
            self.rich(x, y + i * lead, l, size=size, anchor=anchor, fill=fill, weight=weight,
                      code_size=code_size)

    # composites --------------------------------------------------------------
    STYLES = {
        # kind: fill, fill-opacity, stroke, stroke-opacity, width, dash, sub colour
        "backend": (CARD, None, INK, None, 1, None, MUTED),
        "focal": (TINT, None, ACCENT, None, 2, None, INK),
        "store": (INK, 0.05, MUTED, None, 1, None, ACCENT),
        "external": (INK, 0.03, INK, 0.55, 1, None, ACCENT),
        "optional": (INK, 0.02, INK, 0.55, 1, "4,3", ACCENT),
        "input": (MUTED, 0.10, SOFT, None, 1, None, ACCENT),
    }

    def node(self, x, y, w, h, name, subs=(), kind="backend", name_size=14, check=True, sub_code_size=None):
        fill, fo, stroke, so, sw, dash, subc = self.STYLES[kind]
        if kind == "store":
            # opaque base so lines behind a translucent store never show through
            self.rect(x, y, w, h, fill=PAPER, stroke=None)
        if kind in ("external", "optional", "input"):
            self.rect(x, y, w, h, fill=PAPER, stroke=None)
        self.rect(x, y, w, h, fill=fill, fill_opacity=fo, stroke=stroke, stroke_opacity=so, sw=sw, dash=dash)
        lines = [(name, name_size, 700, INK)] + [(s, 12, 400, subc) for s in subs]
        heights = [name_size] + [12] * len(subs)
        gap = 5
        block = sum(heights) + gap * (len(heights) - 1)
        base = y + (h - block) / 2
        cx = x + w / 2
        for (s, size, weight, color), hh in zip(lines, heights):
            base += hh
            if size == name_size:
                self.rich(cx, round(base - 1, 1), s, size=size, weight=weight, fill=color, anchor="middle",
                          code_size=size - 1, code_weight=500)
            else:
                self.rich(cx, round(base - 1, 1), s, size=size, weight=weight, fill=color, anchor="middle",
                          code_size=sub_code_size)
            base += gap
            if check:
                need = self.rich_w(s, size, size - 1 if size == name_size else sub_code_size) + 16
                if need > w + 2:
                    print(f"  ! {self.id}: '{s}' needs ~{need:.0f}px, box is {w}px")

    def zone(self, x, y, w, h, title, tag=None, fill_opacity=0.45, title_anchor="start", title_x=None):
        """A dashed area. fill_opacity=0 leaves the paper showing, so canvas-colour label masks still match."""
        if fill_opacity:
            self.rect(x, y, w, h, fill=CARD, fill_opacity=fill_opacity, stroke=INK, stroke_opacity=0.43,
                      dash="5,4")
        else:
            self.rect(x, y, w, h, fill="none", stroke=INK, stroke_opacity=0.43, dash="5,4")
        tx = title_x if title_x is not None else (x + 16 if title_anchor == "start" else x + w - 16)
        self.rich(tx, y + 24, title, size=14, weight=700, fill=INK, anchor=title_anchor, code_size=13,
                  code_weight=500)
        if tag:
            self.rich(tx, y + 42, tag, size=12, weight=500, fill=MUTED, anchor=title_anchor)

    def header(self, title, kicker):
        self.text(24, 36, title, size=14, weight=700)
        self.text(self.w - 24, 36, kicker, size=10, weight=500, fill=MUTED, mono=True, anchor="end", ls="0.12em")

    # output ------------------------------------------------------------------
    def defs(self):
        used = set(re.findall(r"url\(#([\w-]+)\)", "".join(self.els)))
        out = []
        for mid in sorted(used):
            kind, color = mid[len(self.id) + 1:].rsplit("-", 1)
            c = "#" + color
            if kind == "filled":
                out.append(f'<marker id="{mid}" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" '
                           f'markerHeight="9" orient="auto-start-reverse" markerUnits="userSpaceOnUse">'
                           f'<path d="M0 1.2 L10 5 L0 8.8 z" fill="{c}"/></marker>')
            elif kind == "open":
                out.append(f'<marker id="{mid}" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" '
                           f'markerHeight="9" orient="auto-start-reverse" markerUnits="userSpaceOnUse">'
                           f'<path d="M1 1.2 L9.5 5 L1 8.8" fill="none" stroke="{c}" stroke-width="1.2"/></marker>')
            elif kind == "diamond":
                out.append(f'<marker id="{mid}" viewBox="0 0 18 10" refX="0.5" refY="5" markerWidth="18" '
                           f'markerHeight="10" orient="auto" markerUnits="userSpaceOnUse">'
                           f'<path d="M0.5 5 L9 0.5 L17.5 5 L9 9.5 z" fill="{c}"/></marker>')
            elif kind == "hollowdiamond":
                out.append(f'<marker id="{mid}" viewBox="0 0 18 10" refX="0.5" refY="5" markerWidth="18" '
                           f'markerHeight="10" orient="auto" markerUnits="userSpaceOnUse">'
                           f'<path d="M0.5 5 L9 0.5 L17.5 5 L9 9.5 z" fill="{PAPER}" stroke="{c}"/></marker>')
            else:
                raise ValueError(kind)
        return "<defs>" + "".join(out) + "</defs>"

    def svg(self, standalone=False):
        head = '<?xml version="1.0" encoding="UTF-8"?>\n' if standalone else ""
        return (f'{head}<svg id="{self.id}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" '
                f'width="{self.w}" height="{self.h}" role="img" aria-labelledby="{self.id}-t {self.id}-d">'
                f'<title id="{self.id}-t">{esc(self.title)}</title><desc id="{self.id}-d">{esc(self.desc)}</desc>'
                + self.defs()
                + f'<rect width="{self.w}" height="{self.h}" fill="{PAPER}"/>\n'
                + "\n".join(self.els) + "\n</svg>\n")
