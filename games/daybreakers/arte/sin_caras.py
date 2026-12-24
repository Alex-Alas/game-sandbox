"""Borra las caras que traían cuatro iconos y cambia los dos ojos por el Everday abierto y cerrado. Uso: python sin_caras.py ojo.png cerrado.png"""
import re, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
UI = Path(__file__).resolve().parent.parent / 'src' / 'ui'; COL, L = 10, 128
ts = (UI / 'atlas.ts').read_text(encoding='utf-8'); nom = re.findall(r"'([^']+)'", ts[ts.index('ATLAS'):]); at = Image.open(UI / 'iconos.webp').convert('RGBA')
pos = lambda n: ((nom.index(n) % COL) * L, (nom.index(n) // COL) * L)
for n, (cx, cy, rx, ry) in {'sol': (64, 62, 25, 20), 'diario': (64, 82, 15, 12), 'hoja-corta': (52, 64, 19, 9), 'sello': (64, 66, 34, 26)}.items():
    x, y = pos(n); c = at.crop((x, y, x + L, y + L)); rgb = c.convert('RGB').filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(5)); m = Image.new('L', (L, L)); ImageDraw.Draw(m).ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=255); m = m.filter(ImageFilter.GaussianBlur(3)); d = Image.composite(rgb, c.convert('RGB'), m).convert('RGBA'); d.putalpha(c.getchannel('A')); at.paste(d, (x, y))
for n, f in (('ojo', sys.argv[1]), ('cerrado', sys.argv[2])):
    m = Image.open(f).convert('RGBA'); m = m.crop(m.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()); e = 116 / max(m.size); m = m.resize((round(m.width * e), round(m.height * e)), Image.LANCZOS); c = Image.new('RGBA', (L, L)); c.paste(m, ((L - m.width) // 2, (L - m.height) // 2)); a = c.getchannel('A').point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.MaxFilter(7)); t = Image.new('RGBA', (L, L), (29, 16, 48, 255)); t.putalpha(a); t.alpha_composite(c); at.paste(t, pos(n))
at.save(UI / 'iconos.webp', quality=90, method=6)
