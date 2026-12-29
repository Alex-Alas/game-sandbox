"""Lo que comparten agrega.py y retratos.py: leer y guardar el atlas, y pasar un retrato a historieta y recortarlo como calcomanía, igual que los iconos de iconos.ts."""
import re
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
UI = Path(__file__).resolve().parent.parent / 'src' / 'ui'; COL, LADO = 10, 240
def abrir():
    ts = (UI / 'atlas.ts').read_text(encoding='utf-8'); return re.findall(r"'([^']+)'", ts[ts.index('ATLAS'):]), Image.open(UI / 'iconos.webp').convert('RGBA')
def lugar(nombres, n): q = nombres.index(n); return (q % COL) * LADO, (q // COL) * LADO
def lienzo(nombres, viejo):
    a = Image.new('RGBA', (COL * LADO, -(-len(nombres) // COL) * LADO)); a.paste(viejo.crop((0, 0, viejo.width, min(viejo.height, a.height))) if viejo.width == a.width else viejo.resize((a.width, viejo.height * a.width // viejo.width), Image.LANCZOS)); return a
def guardar(atlas, nombres):
    atlas.save(UI / 'iconos.webp', quality=66, alpha_quality=80, method=6); (UI / 'atlas.ts').write_text("// Lo escriben arte/retratos.py y arte/agrega.py: el orden de los retratos en iconos.webp.\nexport const COLUMNAS = %d, FILAS = %d, ATLAS: readonly string[] = [%s];\n" % (COL, atlas.height // LADO, ','.join(f"'{n}'" for n in nombres)), encoding='utf-8', newline='\n'); tiras(atlas); print(len(nombres), 'iconos')
def tiras(atlas): # lo que usa el juego: una fila por archivo, porque descomprimir la hoja entera frena la pantalla
    d = UI / 'iconos'; d.mkdir(exist_ok=True); n = atlas.height // LADO
    for y in range(n): atlas.crop((0, y * LADO, atlas.width, (y + 1) * LADO)).save(d / f'{y}.webp', quality=80, alpha_quality=90, method=6)
    for p in d.glob('*.webp'):
        if int(p.stem) >= n: p.unlink()
def encuadrar(m, tope, lado=LADO):
    m = m.crop(m.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()); e = tope / max(m.size); m = m.resize((max(1, round(m.width * e)), max(1, round(m.height * e))), Image.LANCZOS); c = Image.new('RGBA', (lado, lado)); c.paste(m, ((lado - m.width) // 2, (lado - m.height) // 2)); return c
def historieta(m): # el retrato pasado a tintas planas, como en iconos.ts: color subido, cuatro escalones de luz, sombra violeta con trama de puntos y negros llenos
    a = np.asarray(m.getchannel('A')) > 120; c = np.asarray(m.convert('RGB').filter(ImageFilter.MedianFilter(5))).astype(float) / 255; l = c @ (.34, .5, .16); lo, hi = np.percentile(l[a], (3, 97)); l = np.clip((l - lo) / max(.05, hi - lo), 0, 1)
    tono = c / np.maximum(c.max(-1, keepdims=True), .02); g = tono.mean(-1, keepdims=True); tono = np.clip(g + (tono - g) * 1.55, 0, 1); gris = np.clip(1 - (c.max(-1) - c.min(-1)) * 7, 0, 1)[..., None]; tono = tono * (1 - gris) + np.array((.86, .84, 1.)) * gris
    h, w = l.shape; y, x = np.mgrid[:h, :w]; e = h / 36; d = np.hypot((x + y) * .7071 / e % 1 - .5, (y - x) * .7071 / e % 1 - .5); punto = lambda k: (d < .74 * np.sqrt(np.clip(k, 0, 1)))[..., None]
    pr, so, lu = np.clip(tono * 1.02, 0, 1), tono * np.array((.42, .26, .62)) + np.array((.03, .0, .1)), tono * .45 + .55
    o = np.where(l[..., None] > .8, lu, pr); o = np.where(punto((.52 - l) / .2), so, o); o = np.where(l[..., None] < .13, np.array((.047, .039, .063)), o)
    r = np.zeros((h, w, 4), 'uint8'); r[..., :3] = np.clip(o * 255, 0, 255); r[..., 3] = np.where(a, 255, 0); return Image.fromarray(r)
def crece(a, r, sem=None): # engorda una silueta; con semilla, el borde queda cortado a tijera, desparejo
    b = a.point(lambda v: 255 if v > 120 else 0)
    for _ in range(r // 4): b = b.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3)).point(lambda v: 255 if v > 90 else 0)
    if sem is None: return b
    n = b.width // 60; q = np.asarray(Image.fromarray(np.random.default_rng(sem).uniform(0, 255, (n, n)).astype('uint8')).resize(b.size, 0)) / 255.; return Image.fromarray(np.where(np.asarray(b.filter(ImageFilter.GaussianBlur(9))) > 70 + q * 90, 255, 0).astype('uint8'))
def recorta(m):
    G = LADO * 3; m = encuadrar(m, G - 96, G); c = historieta(m); a = m.getchannel('A'); t = Image.new('RGBA', (G, G), (244, 239, 226, 0)); t.putalpha(crece(a, 30, 1)); n = Image.new('RGBA', (G, G), (12, 10, 16, 0)); n.putalpha(crece(a, 12)); t.alpha_composite(n); t.alpha_composite(c); return t.resize((LADO, LADO), Image.LANCZOS)
