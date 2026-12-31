"""
Generates the case-study diagrams (SVG) in assets/images/projects/.
Run from the repo root: python3 scripts/diagrams/make_diagrams.py

The SVGs animate themselves when loaded: boxes pop in one after another, arrows draw, and a red "packet"
rides each flow once. All motion sits inside a prefers-reduced-motion: no-preference block, so visitors who
asked for less motion (and any viewer that ignores CSS animation) see the finished diagram.
"""
import html

INK = '#141414'; SOFT = '#f7f7f7'; MUTED = '#5c5c5c'; ACCENT = '#e10600'
FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"

STYLE = f'''<style>
.pkt{{display:none}}
@media (prefers-reduced-motion: no-preference){{
  .n{{transform-box:fill-box;transform-origin:center;animation:pop .6s cubic-bezier(.22,1,.36,1) var(--d,0s) both}}
  .a{{stroke-dasharray:1;animation:draw .6s cubic-bezier(.22,1,.36,1) var(--d,0s) both}}
  .h{{animation:head .2s ease-out calc(var(--d,0s) + .4s) both}}
  .pkt{{display:block;offset-rotate:0deg;animation:ride var(--t,5s) cubic-bezier(.45,0,.55,1) var(--d,0s) both}}
}}
@keyframes pop{{from{{opacity:0;transform:translateY(12px) scale(.93)}}to{{opacity:1;transform:none}}}}
@keyframes draw{{0%{{opacity:0;stroke-dashoffset:1}}1%{{opacity:1;stroke-dashoffset:1}}100%{{opacity:1;stroke-dashoffset:0}}}}
@keyframes head{{from{{opacity:0}}to{{opacity:1}}}}
@keyframes ride{{0%{{offset-distance:0%;opacity:0}}6%{{opacity:1}}94%{{opacity:1}}100%{{offset-distance:100%;opacity:0}}}}
</style>'''

_k = 0
def D():
    """Next animation delay: each element starts a little after the previous one."""
    global _k
    v = min(0.12 + _k * 0.1, 2.6); _k += 1
    return f'{v:.2f}s'

def head(w, h, title, desc):
    global _k
    _k = 0
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-labelledby="t d" font-family="{FONT}">\n'
            f'<title id="t">{html.escape(title)}</title><desc id="d">{html.escape(desc)}</desc>\n{STYLE}\n'
            f'<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="{INK}"/></marker></defs>\n'
            f'<rect width="{w}" height="{h}" fill="#ffffff"/>\n')

def g(inner, d=None):
    return f'<g class="n" style="--d:{d or D()}">\n{inner}</g>\n'

def box(x, y, w, h, lines, bold_first=True, fill=SOFT, size=15, dashed=False, d=None):
    dash = ' stroke-dasharray="7 6"' if dashed else ''
    out = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{INK}" stroke-width="2"{dash}/>\n'
    n = len(lines); lh = size + 5; total = n * lh; y0 = y + (h - total) / 2 + size
    for i, l in enumerate(lines):
        wt = '700' if (i == 0 and bold_first) else '500'
        col = INK if (i == 0 and bold_first) else MUTED
        fs = size if i == 0 else size - 2
        out += f'<text x="{x+w/2}" y="{y0+i*lh}" text-anchor="middle" font-size="{fs}" font-weight="{wt}" fill="{col}">{html.escape(l)}</text>\n'
    return g(out, d)

def group(x, y, w, h, title):
    return g(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="none" stroke="{INK}" stroke-width="1.6" stroke-dasharray="8 6"/>\n'
             f'<text x="{x+16}" y="{y+26}" font-size="13" font-weight="800" letter-spacing="1.6" fill="{MUTED}">{html.escape(title.upper())}</text>\n')

def arrow(d_, label=None, lx=0, ly=0, anchor='middle', d=None):
    dd = d or D()
    out = f'<path class="a" pathLength="1" style="--d:{dd}" d="{d_}" fill="none" stroke="{INK}" stroke-width="2"/>\n'
    out += f'<path class="h" style="--d:{dd}" d="{d_}" fill="none" stroke="none" stroke-width="2" marker-end="url(#a)"/>\n'
    if label:
        out += f'<text class="n" style="--d:{dd}" x="{lx}" y="{ly}" text-anchor="{anchor}" font-size="12.5" font-weight="600" fill="{MUTED}">{html.escape(label)}</text>\n'
    return out

def dashed_link(d_, d=None, arrowhead=False):
    mk = ' marker-end="url(#a)"' if arrowhead else ''
    return f'<path class="n" style="--d:{d or D()}" d="{d_}" stroke="{INK}" stroke-width="2" stroke-dasharray="5 4" fill="none"{mk}/>\n'

def caption(x, y, text, size=12.5, weight=600, anchor='middle', d=None, spacing=None):
    sp = f' letter-spacing="{spacing}"' if spacing else ''
    return f'<text class="n" style="--d:{d or D()}" x="{x}" y="{y}" text-anchor="{anchor}" font-size="{size}" font-weight="{weight}"{sp} fill="{MUTED}">{html.escape(text)}</text>\n'

def packet(path, delay, dur=5):
    """A small red dot that rides the flow once, after the diagram has built."""
    return (f'<g class="pkt" style="--d:{delay:.2f}s;--t:{dur}s;offset-path:path(\'{path}\')">'
            f'<circle r="10" fill="#ffffff" fill-opacity=".85"/><circle r="6.5" fill="{ACCENT}"/></g>\n')

def last_delay():
    return min(0.12 + _k * 0.1, 2.6)

def save(path, s):
    open(path, 'w').write(s + '</svg>\n')

# ---------- home lab roles and loop ----------
s = head(1000, 500, 'Enterprise home lab: roles and the test-and-detect loop', 'Attacker systems test a segmented enterprise network made of a domain controller, user workstations and Linux servers. Logs forward to logging and monitoring nodes with SIEM visibility. A loop of five steps improves detections: build the environment, introduce a vulnerable path, test exploitation, observe telemetry, refine detections.')
s += box(30, 95, 160, 90, ['Attacker', 'systems'], bold_first=False, size=16)
s += arrow('M190 140 H250', 'attacks', 220, 128)
s += group(250, 40, 420, 200, 'Segmented enterprise network')
s += box(270, 80, 125, 70, ['Domain', 'controller'], size=14)
s += box(405, 80, 125, 70, ['User', 'workstations'], size=14)
s += box(540, 80, 115, 70, ['Linux', 'servers'], size=14)
s += caption(460, 205, 'network separation imitates trust boundaries')
s += arrow('M670 140 H730', 'logs', 700, 128)
s += group(730, 40, 240, 200, 'Monitoring')
s += box(750, 80, 200, 56, ['Log forwarding'], size=14, fill='#ffffff')
s += box(750, 150, 200, 56, ['SIEM visibility'], size=14, fill='#ffffff')
s += caption(30, 292, 'THE LOOP', 13, 800, 'start', spacing='1.6')
loop = [('Build', 'the environment'), ('Introduce', 'a vulnerable path'), ('Test', 'exploitation'), ('Observe', 'telemetry'), ('Refine', 'detections')]
lw = 172; lg = 22
for i, (a, b) in enumerate(loop):
    x = 26 + i * (lw + lg)
    s += box(x, 308, lw, 70, [a, b])
    if i < 4: s += arrow(f'M{x+lw} 343 H{x+lw+lg}')
s += arrow('M898 378 V430 H112 V378')
s += caption(505, 452, 'Repeat: every cycle improves detection coverage for the exact techniques exercised', 13, 700)
s += packet('M112 343 H898 V430 H112 V343', last_delay() + 0.3, 7)
save('assets/images/projects/enterprise-homelab/lab-roles-and-loop.svg', s)
print('diagrams written')
