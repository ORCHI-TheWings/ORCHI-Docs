#!/usr/bin/env python3
"""Build architecture/orchi-architecture-explainer.html from its .src.html.

  python3 architecture/explainer-diagrams/assemble.py

1. <dd-svg src="X.html" pick="ID"></dd-svg> -> the <svg id="ID"> element of architecture/explainer-diagrams/X.html
2. %%ICON_*%% / %%FONT_*%% -> stack-diagram build.py (AWS/Lucide icons are fetched into a temp dir,
   never into the repo: AWS allows the icons in diagrams, redistribution is unconfirmed)
3. visual-explainer render.mjs -> architecture/orchi-architecture-explainer.html (render sheets stay in the temp dir)
"""
import os, pathlib, re, shutil, subprocess, sys, tempfile

DOCS = pathlib.Path(__file__).resolve().parent.parent
DIAGRAMS = DOCS / "explainer-diagrams"
SRC = DOCS / "orchi-architecture-explainer.src.html"
OUT = DOCS / "orchi-architecture-explainer.html"
STACK = pathlib.Path(os.environ.get("STACK_DIAGRAM_SKILL", "~/.agents/skills/stack-diagram")).expanduser()
VE = pathlib.Path(os.environ.get("VISUAL_EXPLAINER_SKILL", "~/.omp/agent/skills/visual-explainer")).expanduser()
ICONS = ["awscloud:aws/AWS-Cloud-logo", "vpc:aws/vpc", "pubsub:aws/Public-subnet", "privsub:aws/Private-subnet",
         "elb:aws/alb", "ec2:aws/ec2", "rds:aws/rds", "sqs:aws/sqs", "s3:aws/s3",
         "wave:lucide/audio-waveform", "tablet:lucide/tablet"]
DD_SVG = re.compile(r'<dd-svg src="([\w.-]+)" pick="([\w-]+)"></dd-svg>')


def pick_svg(match):
    name, svg_id = match.groups()
    html = (DIAGRAMS / name).read_text(encoding="utf-8")
    start = html.find(f'<svg id="{svg_id}"')
    if start < 0:
        sys.exit(f"{name}: no <svg id=\"{svg_id}\">")
    depth = 0
    for tag in re.finditer(r"<(/?)svg\b", html[start:]):
        depth += -1 if tag.group(1) else 1
        if depth == 0:
            end = html.index(">", start + tag.end()) + 1
            return html[start:end]
    sys.exit(f"{name}: unbalanced <svg>")


def run(cmd, cwd=None, check=True):
    print("$", " ".join(map(str, cmd)))
    return subprocess.run(cmd, cwd=cwd, check=check).returncode


def main():
    work = pathlib.Path(tempfile.mkdtemp(prefix="orchi-explainer-"))
    icons = work / "icons"
    run([sys.executable, STACK / "scripts/fetch_icons.py", icons, *ICONS])
    shutil.copy(STACK / "assets/generic/device.svg", icons / "device.svg")

    draft = work / "draft.html"
    draft.write_text(DD_SVG.sub(pick_svg, SRC.read_text(encoding="utf-8")), encoding="utf-8")
    page = work / OUT.with_suffix(".src.html").name
    run([sys.executable, STACK / "scripts/build.py", draft, icons, page, "--fonts", STACK / "assets/fonts"])
    status = run(["node", VE / "kit/render.mjs", page.name], cwd=work, check=False)
    if not (work / OUT.name).exists():
        sys.exit("render wrote no page")
    shutil.copy(work / OUT.name, OUT)
    print(f"wrote {OUT}\nrender sheets: {work}")
    sys.exit(status)


if __name__ == "__main__":
    main()
