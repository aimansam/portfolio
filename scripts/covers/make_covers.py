"""
One-off generator for the project cover images (not part of `npm run build`).
Renders a flat title card per project with Playwright and saves WebP files next to the case study.
Usage: python3 scripts/covers/make_covers.py
"""
import os, io
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
INK, ACCENT, SOFT = '#141414', '#e10600', '#f7f7f7'

def motif_ox():
    cells = ''
    for r in range(3):
        for c in range(3):
            x, y = 20 + c * 118, 20 + r * 118
            fill = ACCENT if (r, c) == (1, 1) else (INK if (r, c) in [(0, 2), (2, 0)] else 'none')
            cells += f'<rect x="{x}" y="{y}" width="92" height="92" rx="12" fill="{fill}" stroke="{INK}" stroke-width="6"/>'
    return f'<svg viewBox="0 0 380 380" width="380" height="380"><rect x="4" y="4" width="372" height="372" rx="22" fill="none" stroke="{INK}" stroke-width="4" stroke-dasharray="14 10"/>{cells}</svg>'

def motif_ciss():
    s = ''
    for r in range(6):
        for c in range(6):
            x, y = 22 + c * 58, 22 + r * 58
            fill = ACCENT if (r, c) in [(2, 3), (3, 3)] else ('#ffffff' if (r + c) % 2 else INK)
            s += f'<rect x="{x}" y="{y}" width="46" height="46" rx="8" fill="{fill}" stroke="{INK}" stroke-width="5"/>'
    return f'<svg viewBox="0 0 380 380" width="380" height="380">{s}</svg>'

def motif_huss():
    ys = [60, 130, 200, 270, 340]
    ws = [340, 280, 220, 160, 100]
    s = ''
    for i, (y, w) in enumerate(zip(ys, ws)):
        fill = ACCENT if i == 4 else ('#ffffff' if i % 2 else SOFT)
        s += f'<rect x="{190 - w / 2}" y="{y - 26}" width="{w}" height="46" rx="10" fill="{fill}" stroke="{INK}" stroke-width="5"/>'
    return f'<svg viewBox="0 0 380 380" width="380" height="380">{s}</svg>'

COVERS = [
    dict(path='assets/images/projects/oxblood/cover.webp', kicker='Infrastructure / Cyber range', title='OxBlood', sub='Cyber drill platform', chips=['Proxmox', 'Docker', 'Grafana'], motif=motif_ox()),
    dict(path='assets/images/projects/ciss/cover.webp', kicker='Research / Rust', title='ciss', sub='Binary inspection tool', chips=['PE', 'ELF', 'Mach-O'], motif=motif_ciss()),
    dict(path='assets/images/projects/huss/cover.webp', kicker='Web security / Rust', title='huss', sub='Web testing toolkit', chips=['Recon', 'Crawl', 'Scan', 'Report'], motif=motif_huss()),
]

def page(c):
    chips = ''.join(f'<span class="chip">{x}</span>' for x in c['chips'])
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
*{{box-sizing:border-box}} body{{margin:0;width:1200px;height:742px;background:{SOFT};font-family:"Liberation Sans",Arial,Helvetica,sans-serif;color:{INK};position:relative;overflow:hidden}}
.frame{{position:absolute;inset:28px;border:6px solid {INK};border-radius:28px}}
.kicker{{position:absolute;left:84px;top:84px;font-size:26px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#5c5c5c}}
.title{{position:absolute;left:80px;top:150px;font-size:150px;font-weight:700;letter-spacing:-.03em;line-height:1}}
.sub{{position:absolute;left:86px;top:330px;font-size:46px;font-weight:700;color:#444}}
.chips{{position:absolute;left:84px;bottom:92px;display:flex;gap:16px}}
.chip{{font-size:28px;font-weight:700;padding:10px 22px;border:4px solid {INK};border-radius:10px;background:#fff}}
.motif{{position:absolute;right:84px;top:50%;transform:translateY(-50%) scale(.84);transform-origin:right center}}
.dot{{position:absolute;left:84px;top:132px;width:70px;height:8px;background:{ACCENT}}}
</style></head><body><div class="frame"></div><div class="kicker">{c['kicker']}</div><div class="dot"></div>
<div class="title">{c['title']}</div><div class="sub">{c['sub']}</div><div class="chips">{chips}</div><div class="motif">{c['motif']}</div></body></html>'''

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1200, 'height': 742})
    for c in COVERS:
        pg.set_content(page(c)); pg.wait_for_timeout(200)
        png = pg.screenshot()
        out = os.path.join(ROOT, c['path'])
        Image.open(io.BytesIO(png)).convert('RGB').save(out, quality=86, method=6)
        print('wrote', c['path'], os.path.getsize(out))
