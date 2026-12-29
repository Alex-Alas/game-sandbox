"""El afiche del título: una página de historieta con un panel por reino, impresa a dos tintas, y la banda recortada adelante.
Uso: python arte/portada.py carpeta banda.png   (todo)
     python arte/portada.py banda.png           (solo la banda: no toca los paneles, el estallido ni portada.ts)
  carpeta: capturas limpias `mundo-sala.png` de 800×900.  banda.png: hoja.html?k=heroe-…&col=5&sinfondo=1 con las cinco clases, fondo transparente
  (`yaw` acepta un giro por figura, separados por comas).
Escribe src/ui/portada/*.webp y src/ui/portada.ts. La página entera mide 1600×900."""
import sys, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SOLO = len(sys.argv) == 2; DE = Path(sys.argv[1]); UI = Path(__file__).resolve().parent.parent / 'src' / 'ui'; SAL = UI / 'portada'; SAL.mkdir(exist_ok=True); W, H = 1600, 900
TINTA = (12, 10, 16)
# mundo-sala: contorno, (centro x, centro y, escala) de la captura, las dos tintas (sombra y luz) y el ángulo de la trama
PEDAZOS = {
    'medianoche-islas': ([(-20, -20), (330, -20), (262, 330), (-20, 292)], (.5, .33, 1.0), ((44, 14, 132), (24, 216, 240)), 20),
    'crepusculo-galeon': ([(-20, 292), (262, 330), (180, 720), (-20, 720)], (.5, .3, .8), ((206, 14, 44), (255, 213, 31)), 45),
    'cuento-aldea': ([(330, -20), (742, -20), (640, 720), (180, 720)], (.5, .42, .95), ((84, 34, 235), (55, 245, 138)), 70),
    'sol-zigurat': ([(742, -20), (1176, -20), (1085, 398), (684, 350)], (.5, .33, .72), ((227, 18, 46), (255, 213, 31)), 30),
    'roja-mano': ([(684, 350), (1085, 398), (1014, 720), (640, 720)], (.5, .46, .8), ((16, 10, 20), (255, 46, 136)), 15),
    'damero-mercado': ([(1176, -20), (1620, -20), (1620, 318), (1110, 268)], (.5, .25, .85), ((16, 12, 22), (244, 239, 226)), 60),
    'maqueta-loma': ([(1110, 268), (1620, 318), (1620, 720), (1014, 720)], (.5, .4, .92), ((214, 20, 122), (255, 213, 31)), 40),
}
def trama(l, paso, grados): # puntos que engordan con la sombra: 1 donde va la tinta oscura
    h, w = l.shape; a = math.radians(grados); y, x = np.mgrid[:h, :w]; u, v = (x * math.cos(a) + y * math.sin(a)) / paso, (y * math.cos(a) - x * math.sin(a)) / paso
    d = np.hypot(u % 1 - .5, v % 1 - .5); s = 1 - l; r = np.where(s < .5, np.sqrt(np.clip(s, 0, 1) / math.pi) * .98, 0); claro = np.clip((r - d) * paso * .8 + .5, 0, 1); hueco = np.sqrt(np.clip(l, 0, 1) / math.pi) * .98
    u2, v2 = u + .5, v + .5; e = np.hypot(u2 % 1 - .5, v2 % 1 - .5); return np.where(s < .5, claro, 1 - np.clip((hueco - e) * paso * .8 + .5, 0, 1))
def niveles(l, bajo=6, alto=95, g=1.0): lo, hi = np.percentile(l, (bajo, alto)); return np.clip((l - lo) / max(.04, hi - lo), 0, 1) ** g
def luma(im): return np.asarray(im.convert('RGB'), float) @ (.34, .52, .14) / 255
def guardar(o, n, q=80): Image.fromarray(np.clip(o, 0, 255).astype('uint8'), 'RGBA').save(SAL / f'{n}.webp', quality=q, alpha_quality=90, method=6)
def poligono(w, h, pts, crece=0): # máscara suave; `crece` la agranda o la encoge en puntos
    m = Image.new('L', (w * 2, h * 2)); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in pts], fill=255)
    if crece: m = m.filter(ImageFilter.MaxFilter(2 * crece * 2 + 1) if crece > 0 else ImageFilter.MinFilter(-2 * crece * 2 + 1))
    return np.asarray(m.resize((w, h), Image.LANCZOS), float) / 255
sale = []
for nombre, (ps, (cx, cy, e), (osc, cla), ang) in () if SOLO else PEDAZOS.items():
    foto = Image.open(DE / f'{nombre}.png').convert('RGB'); x0, y0 = max(0, min(p[0] for p in ps) - 8), max(0, min(p[1] for p in ps) - 8); x1, y1 = min(W, max(p[0] for p in ps) + 8), min(H, max(p[1] for p in ps) + 8); w, h = x1 - x0, y1 - y0
    k = max(w / foto.width, h / foto.height, e); f = foto.resize((round(foto.width * k), round(foto.height * k)), Image.LANCZOS); ox = min(max(0, round(f.width * cx - w / 2)), f.width - w); oy = min(max(0, round(f.height * cy - h / 2)), f.height - h); f = f.crop((ox, oy, ox + w, oy + h))
    l = niveles(luma(f.filter(ImageFilter.GaussianBlur(1.2))), g=.9); t = np.where(l > .84, 0, np.where(l < .2, 1, trama(np.clip((l - .1) / .85, 0, 1), 8.5, ang)))
    # el dibujo por encima de la trama: los bordes de la captura se entintan
    b = luma(f.filter(ImageFilter.GaussianBlur(1))); gy, gx = np.gradient(b); linea = np.clip((np.hypot(gx, gy) - .045) * 16, 0, 1); rgb = np.array(cla) * (1 - t[..., None]) + np.array(osc) * t[..., None]; rgb = rgb * (1 - linea[..., None]) + np.array(TINTA) * linea[..., None]
    pts = [(x - x0, y - y0) for x, y in ps]; fuera, den = poligono(w, h, pts), poligono(w, h, pts, -5); rgb = rgb * den[..., None] + np.array(TINTA) * (1 - den[..., None])
    mundo = nombre.split('-')[0]; guardar(np.dstack([rgb, fuera * 255]), mundo, 72); sale.append((mundo, x0 / W * 100, y0 / H * 100, w / W * 100, h / H * 100))
# El estallido que va detrás de la banda: tres capas de puntas, cada una con su tinta, y trama en el corazón
def puntas(n, r0, r1, sem, w, h):
    r = np.random.default_rng(sem); a = np.sort((np.arange(n) + r.uniform(-.32, .32, n)) / n * 2 * math.pi); p = []
    for i in range(n):
        q = r.uniform(.72, 1.0); m = (a[i] + (a[(i + 1) % n] + (2 * math.pi if i == n - 1 else 0))) / 2; p += [(w / 2 + math.cos(a[i]) * r1 * q * w / 2, h / 2 + math.sin(a[i]) * r1 * q * h / 2), (w / 2 + math.cos(m) * r0 * w / 2, h / 2 + math.sin(m) * r0 * h / 2)]
    return p
if not SOLO:
  w, h = 1500, 760; o = np.zeros((h, w, 4)); y, x = np.mgrid[:h, :w]; lejos = np.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2))
def capa(p, color, crece=0, corre=(0, 0)):
    m = poligono(w, h, [(a + corre[0], b + corre[1]) for a, b in p], crece)[..., None]; o[..., :3] = o[..., :3] * (1 - m) + (color if isinstance(color, np.ndarray) else np.array(color)) * m; o[..., 3:] = np.maximum(o[..., 3:], m * 255)
if not SOLO:
  P1, P2, P3 = puntas(26, .62, .97, 4, w, h), puntas(22, .5, .84, 9, w, h), puntas(18, .38, .68, 2, w, h)
  capa(P1, TINTA, 5, (9, 12)); capa(P1, TINTA, 5); t = trama(np.clip(1.25 - lejos, 0, 1), 11, 30)[..., None]; capa(P1, np.array((255, 46, 136)) * (1 - t) + np.array((120, 12, 96)) * t)
  capa(P2, TINTA, 4); t = trama(np.clip(.25 + lejos, 0, 1), 11, 50)[..., None]; capa(P2, np.array((255, 213, 31)) * (1 - t) + np.array((255, 122, 24)) * t); capa(P3, TINTA, 3); capa(P3, (250, 246, 236)); guardar(o, 'boom', 74)
# La banda: cada quien recortado, sombreado con trama y con tres filos: blanco, tinta plana y negro
# CORTE: hasta dónde baja cada recorte (las piernas quedan detrás del título, y así entran más grandes)
CORTE = (.76, .84, .84, .82, .82); NOMBRES = ('cazador', 'artillera', 'pendulo', 'hilandera', 'veladora'); FILO = ((255, 213, 31), (55, 245, 138), (255, 46, 136), (24, 216, 240), (255, 122, 24)); hoja = Image.open(sys.argv[-1]).convert('RGBA'); c = hoja.width // 5; sal = []
def crece(m, n, sem, tosco=0): # tijera: agranda la silueta con quiebres rectos
    a = np.asarray(m.resize((m.width // 2, m.height // 2), Image.BOX), float) / 255; g = Image.fromarray((np.random.default_rng(sem).uniform(0, 255, (max(2, a.shape[0] // 26), max(2, a.shape[1] // 26)))).astype('uint8')).resize((a.shape[1], a.shape[0]), Image.NEAREST)
    d = np.zeros_like(a); R = (n + tosco) // 2
    for r in range(1, R + 1):
        borde = np.asarray(Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.MaxFilter(2 * r + 1)), float) / 255; d = np.maximum(d, borde * (r * 2 <= n + tosco * np.asarray(g, float) / 255))
    return Image.fromarray((d * 255).astype('uint8')).resize(m.size, Image.BICUBIC).filter(ImageFilter.ModeFilter(9)).filter(ImageFilter.GaussianBlur(.8))
for i, n in enumerate(NOMBRES):
    m = hoja.crop((i * c, 0, (i + 1) * c, hoja.height)); m = m.crop(m.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()); m = m.crop((0, 0, m.width, round(m.height * CORTE[i]))); m = m.crop(m.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()); k = 560 / m.height; m = m.resize((round(m.width * k), 560), Image.LANCZOS); g = Image.new('RGBA', (m.width + 72, m.height + 72)); g.paste(m, (36, 36)); q = np.asarray(g, float); a = g.getchannel('A').point(lambda v: 255 if v > 120 else 0); al = np.asarray(a, float)[..., None] / 255
    col = q[..., :3] / 255; v = col.max(2, keepdims=True); piso = col.min(2, keepdims=True); l = col @ (.34, .52, .14); den = al[..., 0] > 0; lo, hi = np.percentile(l[den], (4, 96)); s = np.clip((l - lo) / (hi - lo), 0, 1); tono = np.clip((col - piso) * 1.35 + piso, 0, 1); tono = tono / np.maximum(.5, v) * np.clip(v * 1.5, 0, 1)
    t = trama(np.clip(s * 1.15 + .12, 0, 1), 7, 35 + i * 11)[..., None] * (s[..., None] < .8); rgb = (tono * (1 - .62 * t) + np.array((.17, .03, .3)) * .5 * t) * 255; gris = np.asarray(g.convert('RGB').filter(ImageFilter.GaussianBlur(1.7)).convert('L'), float) / 255; gy, gx = np.gradient(gris); linea = np.clip((np.hypot(gx, gy) - .06) * 11, 0, 1)[..., None]; rgb = rgb * (1 - linea) + np.array(TINTA) * linea
    o = np.zeros((g.height, g.width, 4))
    for masc, color, corre in ((crece(a, 30, i, 6), TINTA, 0), (crece(a, 22, i + 9, 8), FILO[i], 0), (crece(a, 11, i + 20, 2), TINTA, 0), (crece(a, 6, i), (250, 246, 236), 0)):
        z = np.asarray(masc, float)[..., None] / 255; o[..., :3] = o[..., :3] * (1 - z) + np.array(color) * z; o[..., 3:] = np.maximum(o[..., 3:], z * 255)
    o[..., :3] = o[..., :3] * (1 - al) + rgb * al; guardar(o, f'banda-{n}', 80); sal.append((n, g.width, g.height))
if not SOLO: (UI / 'portada.ts').write_text("// Lo escribe arte/portada.py: dónde va cada panel de la página del título, en porcentaje de 1600×900.\nimport type { LienzoId } from '../sim/lienzos.ts';\nexport const PEDAZOS: readonly (readonly [LienzoId, number, number, number, number])[] = [\n" + ''.join(f"  ['{m}', {a:.2f}, {b:.2f}, {c:.2f}, {d:.2f}],\n" for m, a, b, c, d in sale) + "];\n", encoding='utf-8', newline='\n')
print(sal, sum(p.stat().st_size for p in SAL.glob('*.webp')) // 1024, 'KB')
