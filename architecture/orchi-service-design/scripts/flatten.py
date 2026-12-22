"""Make design SVGs readable outside the browser.

Two modes:
  python3 scripts/flatten.py --standalone DIR
      Rewrite DIR/<kind>/<slug>.svg in place (DIR/flatten is skipped) so Inkscape and other
      non-browser renderers draw them: every CSS var() is resolved in the <style> block and in
      presentation attributes, rgba() becomes hex + *-opacity, custom-property declarations are
      dropped, and class rules are copied onto elements as presentation attributes. The scoped
      <style> and class attributes stay, so the same file still embeds in index.html unchanged
      in a browser. Idempotent.
  python3 scripts/flatten.py SRC OUT
      Figma import copies: same resolution, then drop <style> and class attributes.
"""
import re, sys, pathlib
import xml.etree.ElementTree as ET

SVG_PROPS = {"fill","stroke","stroke-width","stroke-dasharray","fill-opacity","stroke-opacity",
             "opacity","font-family","font-size","font-weight","font-style","text-anchor","letter-spacing","text-decoration"}

def parse_vars(css):
    m = re.search(r"#[\w-]+-root\s*\{([^}]*--[^}]*)\}", css)
    if not m: return {}  # already resolved by --standalone
    return {k: v.strip() for k, v in re.findall(r"(--[\w-]+)\s*:\s*([^;]+)", m.group(1))}

def resolve(value, vars_):
    prev = None
    while prev != value:
        prev = value
        value = re.sub(r"var\((--[\w-]+)\)", lambda m: vars_.get(m.group(1), m.group(0)), value)
    return value

def expand_font(decls):
    """font: [weight] size[/lh] family -> font-weight/size/family."""
    if "font" not in decls: return decls
    raw = decls.pop("font")
    m = re.match(r"\s*(?:(\d{3}|normal|bold)\s+)?([\d.]+px)(?:/[\d.]+)?\s+(.+)$", raw)
    if not m: raise ValueError(f"font shorthand: {raw}")
    if m.group(1): decls["font-weight"] = m.group(1)
    decls["font-size"] = m.group(2)
    decls["font-family"] = m.group(3).strip()
    return decls

def rgba_to_attrs(prop, value):
    """rgba(r,g,b,a) -> hex + *-opacity. Inkscape and the Figma importer handle hex reliably."""
    m = re.match(r"rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)", value)
    if not m: return {prop: value}
    r, g, b, a = m.groups()
    out = {prop: "#%02x%02x%02x" % (int(r), int(g), int(b))}
    if a is not None and prop in ("fill", "stroke"):
        out[f"{prop}-opacity"] = a
    return out

def parse_class_rules(css, vars_):
    rules = {}  # class -> ordered decls
    for sel, body in re.findall(r"([^{}]+)\{([^}]*)\}", css):
        for s in sel.split(","):
            s = s.strip()
            m = re.fullmatch(r"#[\w-]+-root\s+\.([\w-]+)", s)
            if not m: continue
            decls = {}
            for k, v in re.findall(r"([\w-]+)\s*:\s*([^;]+)", body):
                decls[k.strip()] = resolve(v.strip(), vars_)
            decls = expand_font(decls)
            rules.setdefault(m.group(1), {}).update({k: v for k, v in decls.items() if k in SVG_PROPS})
    return rules

def resolve_css(css, vars_):
    """Resolve var(), drop custom properties and @import, split rgba() into hex + opacity."""
    css = resolve(css, vars_)
    css = re.sub(r"--[\w-]+\s*:\s*[^;{}]+;?", "", css)
    # @import pulls web fonts over the network; Inkscape cannot open it and logs CRITICAL errors.
    css = re.sub(r"@import\s+url\([^)]*\)\s*;?", "", css)
    def decl(m):
        return ";".join(f"{k}:{v}" for k, v in rgba_to_attrs(m.group(1), m.group(2)).items())
    css = re.sub(r"(?<![\w-])([\w-]+)\s*:\s*(rgba?\([^)]*\))", decl, css)
    # rgba() left inside composite values (e.g. border: 1px solid rgba(…)) style HTML wrappers only;
    # composite it over the white paper so no renderer has to parse rgba().
    def over_white(m):
        r, g, b, a = (float(x) for x in m.groups())
        return "#%02x%02x%02x" % tuple(round(255 - a * (255 - c)) for c in (r, g, b))
    return re.sub(r"rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)", over_white, css)

def transform(s, name, keep_style):
    style = re.search(r"<style>(.*?)</style>", s, re.S)
    if not style: raise ValueError(f"{name}: no <style> block")
    css = style.group(1)
    vars_ = parse_vars(css)
    rules = parse_class_rules(css, vars_)
    s = s.replace(style.group(0), f"<style>{resolve_css(css, vars_)}</style>" if keep_style else "")

    def inject(m):
        tag, before, classes, after, close = m.groups()
        attrs = {}
        for c in classes.split():
            attrs.update(rules.get(c, {}))
        existing = set(re.findall(r'([\w-]+)="', before + after))
        pieces = []
        for k, v in attrs.items():
            if k in existing: continue  # inline attribute wins
            for kk, vv in rgba_to_attrs(k, v).items():
                if kk not in existing: pieces.append(f'{kk}="{vv}"')
        extra = (" " + " ".join(pieces)) if pieces else ""
        cls = f' class="{classes}"' if keep_style else ""
        return f"<{tag}{before}{cls}{after}{extra}{close}>"
    s = re.sub(r'<(\w+)([^>]*?)\s+class="([^"]+)"([^>]*?)(/?)>', inject, s)

    # remaining var() in presentation attributes
    def attr_var(m):
        prop, val = m.group(1), resolve(m.group(2), vars_)
        return " ".join(f'{k}="{v}"' for k, v in rgba_to_attrs(prop, val).items())
    s = re.sub(r'([\w-]+)="(var\([^"]*\))"', attr_var, s)

    s = s.replace("<defs></defs>", "")
    s = re.sub(r"\n{3,}", "\n\n", s)
    leftover = set(re.findall(r"var\(--[\w-]+\)", s)) | set(re.findall(r"rgba\([^)]*\)", s))
    if leftover: raise ValueError(f"{name}: unresolved {leftover}")
    ET.fromstring(s)  # Reject malformed output before writing.
    return s, len(rules)

def main(argv):
    if len(argv) == 3 and argv[1] == "--standalone":
        root = pathlib.Path(argv[2])
        for p in sorted(q for q in root.glob("*/*.svg") if q.parent.name != "flatten"):
            s, n = transform(p.read_text(encoding="utf-8"), p.name, keep_style=True)
            p.write_text(s, encoding="utf-8")
            print(f"{p.parent.name}/{p.name}: {n} class rules inlined, standalone")
    elif len(argv) == 3:
        src, out = pathlib.Path(argv[1]), pathlib.Path(argv[2])
        out.mkdir(parents=True, exist_ok=True)
        for p in sorted(q for q in src.rglob("*.svg") if out.resolve() not in q.resolve().parents):
            s, n = transform(p.read_text(encoding="utf-8"), p.name, keep_style=False)
            (out / p.name).write_text(s, encoding="utf-8")
            print(f"{p.name}: {n} class rules inlined")
    else:
        sys.exit(__doc__)

if __name__ == "__main__":
    main(sys.argv)
