"""Rompe el dibujo del título: cada reino queda en un pedazo de papel rasgado, con su canto de fibra blanca.
Uso: python arte/portada.py carpeta   (carpeta: capturas limpias `mundo-sala.png` de 800×900). Escribe src/ui/portada/*.webp y src/ui/portada.ts.
El dibujo entero mide 1600×900; los pedazos comparten vértices, así que calzan si se los vuelve a juntar."""
import sys, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
DE = Path(sys.argv[1]); UI = Path(__file__).resolve().parent.parent / 'src' / 'ui'; SAL = UI / 'portada'; SAL.mkdir(exist_ok=True); W, H = 1600, 900
# mundo-sala: contorno, y (centro x, centro y, escala) de la captura que se ve en él
PEDAZOS = {
    'medianoche-islas': ([(-20, -20), (365, -20), (267, 360), (-20, 335)], (.5, .33, 1.0)),
    'crepusculo-galeon': ([(-20, 335), (267, 360), (180, 720), (-20, 720)], (.5, .3, .8)),
    'cuento-aldea': ([(365, -20), (765, -20), (585, 720), (180, 720)], (.5, .42, .95)),
    'sol-zigurat': ([(765, -20), (1136, -20), (1000, 420), (658, 420)], (.5, .33, .72)),
    'roja-mano': ([(658, 420), (1000, 420), (907, 720), (585, 720)], (.5, .46, .8)),
    'damero-mercado': ([(1136, -20), (1620, -20), (1620, 305), (1049, 262)], (.5, .25, .85)),
    'maqueta-loma': ([(1049, 262), (1620, 305), (1620, 720), (907, 720)], (.5, .4, .92)),
}
az = np.random.default_rng(7)
def ruido(n, paso):  # ruido de una dimensión, suave
    k = az.uniform(-1, 1, n // paso + 3); x = np.arange(n) / paso; i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); return k[i] * (1 - f) + k[i + 1] * f
_bordes = {}
def rasga(a, b, borde=None):  # la línea rota entre dos vértices es la misma para los dos pedazos que la comparten
    clave = tuple(sorted((a, b)));
    if clave not in _bordes:
        p, q = clave; l = math.dist(p, q); n = max(4, int(l / 3)); t = np.linspace(0, 1, n); d = (ruido(n, 26) * 9 + ruido(n, 7) * 4 + ruido(n, 2) * 1.6) * np.minimum(1, np.minimum(t, 1 - t) * 12); ux, uy = (q[0] - p[0]) / l, (q[1] - p[1]) / l
        _bordes[clave] = [(p[0] + ux * l * k - uy * e, p[1] + uy * l * k + ux * e) for k, e in zip(t, d)]
    r = _bordes[clave]; return r if clave[0] == a else r[::-1]
def grano(w, h, s, k): return np.asarray(Image.fromarray((az.uniform(0, 1, (max(2, h // s), max(2, w // s))) * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float) / 255 * k
def fibra(w, h, base): # papel: grano fino, fibras y algo de mancha
    g = grano(w, h, 1, 14) + grano(w, h, 3, 12) + grano(w, h, 22, 14) - 20; return np.clip(np.array(base)[None, None] + g[..., None], 0, 255).astype('uint8')
sale = []
for nombre, (ps, (cx, cy, e)) in PEDAZOS.items():
    foto = Image.open(DE / f'{nombre}.png').convert('RGB'); pts = [p for i in range(len(ps)) for p in rasga(ps[i], ps[(i + 1) % len(ps)])[:-1]]
    x0, y0 = max(0, int(min(p[0] for p in pts)) - 14), max(0, int(min(p[1] for p in pts)) - 14); x1, y1 = min(W, int(max(p[0] for p in pts)) + 14), min(H, int(max(p[1] for p in pts)) + 14); w, h = x1 - x0, y1 - y0
    k = max(w / foto.width, h / foto.height, e); f = foto.resize((round(foto.width * k), round(foto.height * k)), Image.LANCZOS); ox = min(max(0, round(f.width * cx - w / 2)), f.width - w); oy = min(max(0, round(f.height * cy - h / 2)), f.height - h); f = f.crop((ox, oy, ox + w, oy + h))
    m = Image.new('L', (w * 2, h * 2)); ImageDraw.Draw(m).polygon([((x - x0) * 2, (y - y0) * 2) for x, y in pts], fill=255); m = m.resize((w, h), Image.LANCZOS)
    # el papel asoma de forma despareja: el dibujo se gasta más en unos tramos que en otros
    hondo = np.asarray(m.filter(ImageFilter.GaussianBlur(9)), float) / 255; corte = .60 + .20 * (grano(w, h, 26, 1) - .5) * 2 + .10 * (grano(w, h, 5, 1) - .5) * 2; pinta = np.clip((hondo - corte) * 9, 0, 1)[..., None]
    borde_y = np.asarray(m, float) / 255; papel = fibra(w, h, (246, 238, 220)); sombra = np.clip((hondo - .5) * 2, 0, 1)[..., None]; papel = papel * (.80 + .20 * sombra)
    rgb = np.asarray(f, float) * pinta + papel * (1 - pinta); im = Image.fromarray(np.dstack([rgb, borde_y * 255]).astype('uint8'), 'RGBA'); mundo = nombre.split('-')[0]; im.save(SAL / f'{mundo}.webp', quality=82, method=6)
    sale.append((mundo, x0 / W * 100, y0 / H * 100, w / W * 100, h / H * 100))
# la hoja de abajo, donde va el menú
w, h, y0 = W, 260, H - 260; pts = [(x, y + 26) for x, y in rasga((-20, 0), (1620, 14))] + [(W + 20, h + 20), (-20, h + 20)]; m = Image.new('L', (w * 2, h * 2)); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in pts], fill=255); m = m.resize((w, h), Image.LANCZOS)
hondo = np.asarray(m.filter(ImageFilter.GaussianBlur(9)), float) / 255; pinta = np.clip((hondo - (.62 + .2 * (grano(w, h, 26, 1) - .5) * 2)) * 9, 0, 1)[..., None]; pinta[60:] = 1
rgb = fibra(w, h, (27, 22, 44)) * pinta + fibra(w, h, (246, 238, 220)) * (1 - pinta); Image.fromarray(np.dstack([rgb, np.asarray(m, float)]).astype('uint8'), 'RGBA').save(SAL / 'hoja.webp', quality=82, method=6)
(UI / 'portada.ts').write_text("// Lo escribe arte/portada.py: dónde va cada pedazo del dibujo roto, en porcentaje de 1600×900.\nimport type { LienzoId } from '../sim/lienzos.ts';\nexport const PEDAZOS: readonly (readonly [LienzoId, number, number, number, number])[] = [\n" + ''.join(f"  ['{m}', {a:.2f}, {b:.2f}, {c:.2f}, {d:.2f}],\n" for m, a, b, c, d in sale) + "];\n", encoding='utf-8', newline='\n')
print(sum(p.stat().st_size for p in SAL.glob('*.webp')) // 1024, 'KB')
