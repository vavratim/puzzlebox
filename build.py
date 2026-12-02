#!/usr/bin/env python3
"""Assemble Puzzle Box into one self-contained index.html."""
import base64, io, json, re, sys
from PIL import Image, ImageDraw

ROOT = "/home/claude/pb"
OUT = sys.argv[1] if len(sys.argv) > 1 else f"{ROOT}/index.html"
ORDER = ["core.js", "gen_custom.js", "g_pipes.js", "g_snap.js", "g_kings.js", "g_shikaku.js", "g_atoms.js", "g_flood.js", "g_mosaic.js", "g_tower.js", "g_lightup.js", "g_tents.js", "g_galaxies.js", "g_unruly.js", "g_pattern.js"]

def esc(t):
    return re.sub(r"</script", r"<\\/script", t, flags=re.I)

def icon_png(size=512):
    im = Image.new("RGB", (size, size), "#161a21")
    d = ImageDraw.Draw(im)
    s = size / 16
    # gold pipe elbow + bulb on dark
    out, gold = "#b7bbc3", "#d8cc80"
    def tube(w):
        d.line([(3*s, 8*s), (8*s, 8*s)], fill=out if w else gold, width=int(s*(3.2 if w else 2.3)))
        d.line([(8*s, 8*s), (8*s, 13.2*s)], fill=out if w else gold, width=int(s*(3.2 if w else 2.3)))
    tube(True)
    d.ellipse([8*s-1.6*s-.45*s, 8*s-1.6*s-.45*s, 8*s+1.6*s+.45*s, 8*s+1.6*s+.45*s], fill=out)
    r = 2.6*s
    d.ellipse([12*s-r-.45*s, 4*s-r-.45*s, 12*s+r+.45*s, 4*s+r+.45*s], fill=out)
    d.line([(8*s, 8*s), (12*s, 4*s)], fill=out, width=int(s*3.2))
    tube(False)
    d.line([(8*s, 8*s), (12*s, 4*s)], fill=gold, width=int(s*2.3))
    d.ellipse([8*s-1.6*s, 8*s-1.6*s, 8*s+1.6*s, 8*s+1.6*s], fill=gold)
    d.ellipse([12*s-r, 4*s-r, 12*s+r, 4*s+r], fill=gold)
    buf = io.BytesIO(); im.save(buf, "PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()

icon = icon_png()
manifest = {"name": "Puzzle Box", "short_name": "Puzzle Box", "start_url": ".", "display": "standalone",
            "background_color": "#161a21", "theme_color": "#161a21",
            "icons": [{"src": icon, "sizes": "512x512", "type": "image/png", "purpose": "any"}]}
man_uri = "data:application/manifest+json;base64," + base64.b64encode(json.dumps(manifest).encode()).decode()

app = "\n".join(open(f"{ROOT}/src/{f}").read() for f in ORDER)
pbgen = open("/home/claude/gen/pbgen.js").read()
shell = open(f"{ROOT}/src/shell.html").read()
VERSION = re.search(r"puzzlebox-v(\d+)", open("/home/claude/puzzlebox/sw.js").read()).group(1)
shell = shell.replace("%%VERSION%%", VERSION)
html = (shell.replace("%%ICON%%", icon).replace("%%MANIFEST%%", "manifest.json")
             .replace("%%PBGEN%%", esc(pbgen)).replace("%%APP%%", esc(app)))
open(OUT, "w").write(html)
open(f"{ROOT}/icon.png", "wb").write(base64.b64decode(icon.split(",")[1]))
print(OUT, len(html) // 1024, "KB")
