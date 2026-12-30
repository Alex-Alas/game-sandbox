"""Las tapas de los cómics de la selección: cada una en tres capas (reino, villano y figura) que se mueven por separado.
Uso: python arte/tapas.py carpeta [clase…]
  carpeta: w-<clase>.png (el reino, 1000×1236, sin interfaz), h-<clase>.png, v-<jefe>.png y m-<enemigo>.png (hoja.html con &sinfondo=1; las cámaras y poses exactas están en tapas.json)
Escribe src/ui/portada/tapa-<clase>-{fondo,villano,figura}.webp. Lienzo de 900×1112; se muestra un 8 % más grande que la tapa para que nunca se vea el borde al moverse."""
import sys, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
DE = Path(sys.argv[1]); SAL = Path(__file__).resolve().parent.parent / 'src' / 'ui' / 'portada'; W, H = 900, 1112; TINTA = np.array((12, 10, 16.)); Y, X = np.mgrid[:H, :W].astype(float)
NEGRO, PAPEL, ROSA, SOL, CIELO, VERDE, VIOLETA = (12, 10, 16), (250, 246, 236), (255, 46, 136), (255, 213, 31), (24, 216, 240), (55, 245, 138), (91, 43, 255)

def luma(a): return a[..., :3] @ np.array((.34, .52, .14)) / 255
def desenfoca(a, r): return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float)
def puntos(t, paso, ang): # t: cuánta tinta, 0 a 1. Trama de imprenta en todo el lienzo
    a = math.radians(ang); h, w = t.shape; y, x = np.mgrid[:h, :w]; u, v = (x * math.cos(a) + y * math.sin(a)) / paso, (y * math.cos(a) - x * math.sin(a)) / paso
    d = np.hypot(u % 1 - .5, v % 1 - .5); return np.clip((np.sqrt(np.clip(t, 0, 1) / math.pi) * 1.12 - d) * paso * .8 + .5, 0, 1)
def mezcla(a, b, k): return a * (1 - k[..., None]) + np.array(b, float) * k[..., None]
def trazos(l, umbral, fuerza): gy, gx = np.gradient(l); return np.clip((np.hypot(gx, gy) - umbral) * fuerza, 0, 1)
def engorda(m, r): return np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).resize((m.shape[1] // 2, m.shape[0] // 2)).filter(ImageFilter.MaxFilter(max(3, r | 1))).resize((m.shape[1], m.shape[0]), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.1)), float) / 255
def aguda(m): return np.clip((m - .5) * 3 + .5, 0, 1)

def pone(nombre, alto, cx, cy, giro=0, espejo=False): # un modelo, recortado a su silueta, en el lienzo: RGB y máscara. `alto`, `cx` y `cy` en fracción del alto y del lienzo
    m = Image.open(DE / f'{nombre}.png').convert('RGBA'); m = m.crop(m.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox())
    if espejo: m = m.transpose(Image.FLIP_LEFT_RIGHT)
    k = alto * H / m.height; m = m.filter(ImageFilter.MedianFilter(5)) if k > .6 else m; m = m.resize((max(1, round(m.width * k)), max(1, round(m.height * k))), Image.LANCZOS).rotate(giro, Image.BICUBIC, True)
    o = Image.new('RGBA', (W, H)); o.paste(m, (round(cx * W - m.width / 2), round(cy * H - m.height / 2))); q = np.asarray(o, float); return q[..., :3], aguda(q[..., 3] / 255)

def entinta(rgb, a, paso=7, ang=35, sombra=(44, 8, 92), hondo=.3, luz=1.): # a color: planos, sombra con trama, negro donde no llega la luz y línea
    q = desenfoca(rgb, 1.6); l = luma(q); den = a > .5; lo, hi = np.percentile(l[den], (3, 97)); s = np.clip((l - lo) / max(.05, hi - lo), 0, 1); mx = q.max(2, keepdims=True); mn = q.min(2, keepdims=True); viva = np.clip((q - mn) * 1.45 + mn * .92, 0, 255); viva = viva / np.maximum(60, viva.max(2, keepdims=True)) * np.clip(mx * 1.5 * luz + 26, 0, 255)
    c = np.where((s > .66)[..., None], np.clip(viva * 1.06 + 10, 0, 255), viva); t = puntos(np.clip((.62 - s) * 1.7, 0, 1), paso, ang) * (s < .62); c = mezcla(c, sombra, t * .72); c = mezcla(c, NEGRO, aguda(desenfoca((s < hondo * .42) * 255., 1.2) / 255)); c = mezcla(c, NEGRO, trazos(luma(desenfoca(rgb, 1.3)), .035, 20)); return c
def dos(rgb, a, oscura, media, clara, paso=9, ang=20): # a pocas tintas, para lo que queda lejos
    l = luma(desenfoca(rgb, 2)); den = a > .5; lo, hi = np.percentile(l[den], (4, 96)); s = np.clip((l - lo) / max(.05, hi - lo), 0, 1); c = np.empty(rgb.shape); c[:] = media; c = mezcla(c, clara, puntos(np.clip((s - .45) * 2.2, 0, 1), paso, ang + 40)); c = mezcla(c, clara, aguda((s > .8) * 1.)); c = mezcla(c, oscura, puntos(np.clip((.5 - s) * 2.3, 0, 1), paso, ang)); return mezcla(c, NEGRO, trazos(l, .03, 22))
def capa(o, c, a, borde=0, color=NEGRO, corre=(0, 0)): # pega sobre la capa, con contorno y sombra corrida
    def tapa(m, v): o[..., :3] = o[..., :3] * (1 - m[..., None]) + (v if isinstance(v, np.ndarray) else np.array(v, float)) * m[..., None]; o[..., 3] = np.maximum(o[..., 3], m)
    if borde:
        g = engorda(a, borde)
        if corre != (0, 0): tapa(np.roll(g, corre, (1, 0)), NEGRO)
        tapa(g, color)
    tapa(a, c)

def rayos(cx, cy, r0, sem, n=150, ancho=.5): # líneas de velocidad: cuñas que nacen lejos del foco y engordan hacia el borde
    r = np.random.default_rng(sem); an = (np.arctan2(Y - cy * H, X - cx * W) / (2 * math.pi)) % 1 * n; i = an.astype(int) % n; f = np.abs(an % 1 - .5) * 2; d = np.hypot(X - cx * W, Y - cy * H) / H; nace = (r0 + r.uniform(0, .38, n) ** 1.3)[i]; g = (r.uniform(.15, 1, n) * ancho * 2)[i]; return np.clip((g * np.clip((d - nace) / .5, 0, 1) - f) * d * 18, 0, 1)
def chispas(cx, cy, r0, r1, sem, n=240): # burbujas de energía, negras y apretadas, en una corona
    r = np.random.default_rng(sem); m = Image.new('L', (W, H)); d = ImageDraw.Draw(m)
    for _ in range(n):
        an, k = r.uniform(0, 2 * math.pi), r.beta(1.4, 2.4); q = r0 + (r1 - r0) * k; z = (1 - k) * r.uniform(8, 34) + 3; x, y = cx * W + math.cos(an) * q * H + r.normal(0, 7), cy * H + math.sin(an) * q * H + r.normal(0, 7); d.ellipse((x - z, y - z, x + z, y + z), fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(.8)), float) / 255
def estrella(cx, cy, r0, r1, n, sem): # estallido de puntas
    r = np.random.default_rng(sem); p = []
    for i in range(n): a = (i + r.uniform(-.25, .25)) / n * 2 * math.pi; q = r1 * r.uniform(.7, 1.1); p += [(cx * W + math.cos(a) * q * H, cy * H + math.sin(a) * q * H), (cx * W + math.cos(a + math.pi / n) * r0 * H, cy * H + math.sin(a + math.pi / n) * r0 * H)]
    m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(p, fill=255); return np.asarray(m.filter(ImageFilter.GaussianBlur(.8)), float) / 255
def humo(cx, cy, r, sem, n=26): # nubes redondas de historieta
    g = np.random.default_rng(sem); m = Image.new('L', (W, H)); d = ImageDraw.Draw(m)
    for _ in range(n): a = g.uniform(0, 2 * math.pi); q = r * g.uniform(.3, 1); z = r * g.uniform(.25, .5) * H; x, y = cx * W + math.cos(a) * q * H * 1.25, cy * H + math.sin(a) * q * H * .7; d.ellipse((x - z, y - z, x + z, y + z), fill=255)
    return np.asarray(m, float) / 255

def reino(clase, oscura, clara, zoom=1.0, dx=.5, dy=.5, ang=25):
    m = Image.open(DE / f'w-{clase}.png').convert('RGB'); k = max(W / m.width, H / m.height) * zoom; m = m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS); x, y = round((m.width - W) * dx), round((m.height - H) * dy); q = np.asarray(m.crop((x, y, x + W, y + H)), float)
    l = luma(desenfoca(q, 1.6)); lo, hi = np.percentile(l, (6, 94)); s = np.clip((l - lo) / (hi - lo), 0, 1); c = np.empty((H, W, 3)); c[:] = clara; c = mezcla(c, oscura, np.where(s < .22, 1., puntos(np.clip(1 - s * 1.12, 0, 1), 10, ang))); return mezcla(c, NEGRO, trazos(luma(desenfoca(q, 1.2)), .035, 16))
def pie(c, desde, color=NEGRO, paso=13): return mezcla(c, color, np.maximum(puntos(np.clip((Y / H - desde) / (1 - desde) * 1.25, 0, 1), paso, 45), (Y / H > desde + (1 - desde) * .82) * 1.))
def vacia(): return np.zeros((H, W, 4))
def guarda(o, n, q):
    if o.shape[2] == 4: o = o.copy(); o[..., 3] *= 255
    Image.fromarray(np.clip(o, 0, 255).astype('uint8')).save(SAL / f'{n}.webp', quality=q, alpha_quality=80, method=6)

def cazador(): # cae con el sable por delante sobre la horda, y atrás se levanta el juez
    f = reino('cazador', (226, 30, 60), SOL, 1.15, .5, .12); f = mezcla(f, PAPEL, rayos(.62, .4, .24, 3, 130, .42)); f = mezcla(f, (150, 10, 60), rayos(.62, .4, .4, 8, 110, .3)); f = pie(f, .62, (120, 8, 60))
    v = vacia(); r, a = pone('v-juez', .86, .3, .5, 7); capa(v, dos(r, a, (60, 8, 84), (232, 36, 84), (255, 170, 40)), a, 9)
    for n, h, x, y, g, e in (('m-enjambre', .3, .82, .9, 6, True), ('m-enjambre2', .34, .44, .93, -14, False), ('m-enjambre', .36, .1, .9, -8, False)): r, a = pone(n, h, x, y, g, e); capa(v, entinta(r, a, 6, 20, hondo=.12, luz=1.25), a, 7)
    h = vacia(); r, a = pone('h-cazador', .84, .5, .52, 4); capa(h, entinta(r, a, 7, 35), a, 9, corre=(14, 16)); return f, v, h
def artillera(): # sale volando de su propia explosión, delante de los puños de la fragua
    f = reino('artillera', (64, 20, 150), (255, 122, 24), 1.1, .5, .2); f = mezcla(f, SOL, rayos(.5, .72, .2, 5, 120, .5)); f = mezcla(f, (64, 20, 150), rayos(.5, .72, .42, 9, 90, .28))
    v = vacia(); r, a = pone('v-fraguador', .9, .42, .4, -4); capa(v, dos(r, a, (44, 14, 120), (110, 60, 240), (24, 216, 240)), a, 9)
    m = humo(.5, .9, .3, 4); c = np.empty((H, W, 3)); c[:] = (255, 110, 30); c = mezcla(c, ROSA, puntos(np.clip((Y / H - .74) * 3.4, 0, 1), 11, 30)); capa(v, c, m, 13); m = estrella(.5, .86, .17, .34, 17, 6); c[:] = SOL; capa(v, c, m, 11); m = estrella(.5, .87, .09, .2, 13, 2); c[:] = PAPEL; capa(v, c, m)
    h = vacia(); r, a = pone('h-artillera', .84, .46, .6, -4); capa(h, entinta(r, a, 7, 50), a, 9, corre=(12, 16)); return f, v, h
def pendulo(): # la rueda viene hacia quien mira; el ancla cuelga arriba y los peones esperan abajo
    f = reino('pendulo', (20, 14, 60), (55, 245, 138), 1.1, .3, .35, 60); f = mezcla(f, PAPEL, rayos(.58, .45, .26, 11, 140, .4)); f = mezcla(f, NEGRO, rayos(.58, .45, .42, 4, 100, .34)); f = pie(f, .66)
    v = vacia(); r, a = pone('v-ancla', .95, .27, .44, -9); capa(v, dos(r, a, (10, 60, 90), (15, 154, 138), (190, 255, 120)), a, 9)
    for n, h, x, y, g, e in (('m-alfil', .46, .9, .86, 9, True), ('m-farsante', .4, .13, .84, -8, False)): r, a = pone(n, h, x, y, g, e); capa(v, entinta(r, a, 6, 20, hondo=.12, luz=1.25), a, 7)
    h = vacia(); r, a = pone('h-pendulo', .84, .56, .63, -4); capa(h, entinta(r, a, 7, 20), a, 9, corre=(14, 14)); return f, v, h
def hilandera(): # teje contra una araña enorme
    f = reino('hilandera', (92, 14, 120), (255, 122, 176), 1.15, .5, .3, 70); f = mezcla(f, PAPEL, rayos(.5, .38, .26, 21, 120, .36)); f = mezcla(f, (74, 10, 100), chispas(.5, .3, .22, .62, 3, 330)); f = pie(f, .64, (54, 6, 80))
    v = vacia(); r, a = pone('v-devana', 1.0, .5, .28, 0); capa(v, dos(r, a, (40, 6, 66), (170, 14, 96), (255, 90, 60)), a, 9)
    for n, h, x, y, g, e in (('m-seta', .3, .88, .92, 8, False), ('m-enjambre', .3, .12, .92, -10, False)): r, a = pone(n, h, x, y, g, e); capa(v, entinta(r, a, 6, 20, hondo=.12, luz=1.25), a, 7)
    h = vacia(); r, a = pone('h-hilandera', .86, .5, .6, -5); capa(h, entinta(r, a, 7, 65), a, 9, corre=(12, 16)); return f, v, h
def veladora(): # el farol por delante, y atrás un sol que quiere apagarla
    f = reino('veladora', (30, 10, 96), VIOLETA, 1.1, .5, .1, 45); f = mezcla(f, (255, 122, 24), rayos(.6, .3, .2, 31, 130, .46)); f = mezcla(f, (30, 10, 96), chispas(.6, .3, .3, .7, 8, 320)); f = pie(f, .62, (20, 6, 60))
    v = vacia(); r, a = pone('v-astro', .86, .62, .36, 14); capa(v, dos(r, a, (150, 30, 20), (255, 122, 24), SOL), a, 9)
    for n, h, x, y, g, e in (('m-coro', .36, .16, .88, -6, False), ('m-nodriza', .5, .88, .84, 8, True)): r, a = pone(n, h, x, y, g, e); capa(v, entinta(r, a, 6, 20, hondo=.12, luz=1.25), a, 7)
    h = vacia(); r, a = pone('h-veladora', .84, .5, .58, 3); capa(h, entinta(r, a, 7, 35, (20, 6, 70)), a, 9, corre=(12, 16)); return f, v, h

if __name__ == '__main__':
    for n in sys.argv[2:] or ('cazador', 'artillera', 'pendulo', 'hilandera', 'veladora'):
        for o, k, q in zip(globals()[n](), ('fondo', 'villano', 'figura'), (58, 66, 80)): guarda(o, f'tapa-{n}-{k}', q)
        print(n, [p.stat().st_size // 1024 for p in SAL.glob(f'tapa-{n}-*.webp')], 'KB')
