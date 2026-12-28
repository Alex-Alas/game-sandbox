"""Los papeles de la interfaz: marcos rasgados para `border-image`, tramas y la franja del pie. Todo a cuadros de 2 px, como una fotocopia ampliada.
Uso: python3 arte/papeles.py   (escribe src/ui/papel/*.webp)"""
from pathlib import Path
import numpy as np
from PIL import Image
SAL = Path(__file__).resolve().parent.parent / 'src' / 'ui' / 'papel'; rng = np.random.default_rng(7)
def ruido(n, pasos, sem): # ruido de una dimensión que cierra sobre sí mismo
    r = np.random.default_rng(sem); y = np.zeros(n)
    for p, a in pasos:
        k = max(2, n // p); v = r.uniform(-1, 1, k); x = np.arange(n) / n * k; i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); y += a * (v[i % k] * (1 - f) + v[(i + 1) % k] * f)
    return y
def mancha(h, w, p, sem):
    r = np.random.default_rng(sem); o = np.zeros((h, w)); a = 1.0
    for q in (p, p // 2, p // 4):
        k, l = max(2, h // q), max(2, w // q); v = r.uniform(0, 1, (k, l)); y = np.arange(h) / h * k; x = np.arange(w) / w * l; i, j = y.astype(int), x.astype(int); f, g = (y - i)[:, None], (x - j)[None]; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
        V = lambda b, c: v[(i + b) % k][:, (j + c) % l]; o += a * ((V(0, 0) * (1 - f) + V(1, 0) * f) * (1 - g) + (V(0, 1) * (1 - f) + V(1, 1) * f) * g); a *= .5
    return (o - o.min()) / (o.max() - o.min())
# fondo, punto, cuánto punto (0 a 1), filo
PAPEL = { 'negro': ((15, 14, 18), (48, 45, 54), .34, (226, 222, 214)), 'gris': ((42, 40, 47), (78, 75, 84), .42, (226, 222, 214)), 'rojo': ((168, 16, 34), (112, 6, 24), .42, (240, 226, 218)), 'blanco': ((226, 223, 214), (196, 192, 184), .3, (250, 249, 244)), 'acido': ((176, 190, 34), (52, 58, 14), .5, (238, 240, 210)) }
def trama(h, w, papel, sem): # puntos al tresbolillo que engordan de a poco, sin borde de mancha, y mugre de fotocopiadora
    a, b, cu, _ = PAPEL[papel]; m = mancha(h, w, 128, sem); y, x = np.mgrid[:h, :w]; r = np.random.default_rng(sem + 1)
    d = np.minimum(np.hypot((x % 4) - 1.5, (y % 4) - 1.5), np.hypot(((x + 2) % 4) - 1.5, ((y + 2) % 4) - 1.5)); k = np.clip((.3 + cu + 1.5 * m - d) / .9, 0, 1) * (.25 + .75 * m)
    o = np.array(a) * (1 - k[..., None]) + np.array(b) * k[..., None]; o = o + r.normal(0, 3.2, (h, w))[..., None]; sucio = r.uniform(0, 1, (h, w)) > .9985; o[sucio] = np.array(b) * .6 + 90 * .4
    if papel in ('rojo', 'gris'): # arrugas: el papel pasó por un bolsillo
        q = mancha(h, w, 64, sem + 5); o *= (.8 + .34 * q + .16 * (np.abs(q - .5) < .02))[..., None]
    return np.clip(o, 0, 255)
def guardar(o, n): SAL.mkdir(exist_ok=True); Image.fromarray(o.astype('uint8')).resize((o.shape[1] * 2, o.shape[0] * 2), 0).save(SAL / f'{n}.webp', lossless=True, method=6)
B, L = 16, 128 # borde y largo del tramo que se repite, en cuadros
def marco(papel, sem, grano=1.0):
    n = L + 2 * B; al = np.zeros((n, n)); lados = [ruido(L, ((26, 2.0 * grano), (9, 1.3 * grano), (3, 1.0 * grano)), sem + i) for i in range(4)]
    prof = [np.concatenate([np.full(B, l[0]), l, np.full(B, l[0])]) + 5.5 for l in lados]; y, x = np.mgrid[:n, :n]
    d = np.minimum.reduce([y - prof[0][x], x - prof[1][y], (n - 1 - y) - prof[2][x], (n - 1 - x) - prof[3][y]]); esq = np.minimum.reduce([x + y, x + n - 1 - y, n - 1 - x + y, 2 * n - 2 - x - y]) - 13.5; d = np.minimum(d, esq * .7)
    t = trama(n, n, papel, sem); filo = np.array(PAPEL[papel][3]); an = 1.35 + .75 * mancha(n, n, 12, sem + 9); o = np.zeros((n, n, 4)); den = d >= 0; o[den, :3] = t[den]; o[den, 3] = 255; bl = den & (d < an); o[bl, :3] = filo - rng.uniform(0, 26, (bl.sum(), 1)); return o
for p in PAPEL:
    for k in range(2): guardar(marco(p, 11 + k * 40 + len(p)), f'{p}{k}')
    guardar(trama(128, 128, p, 31), f't-{p}')
# La franja del pie: una rasgadura blanca de lado a lado y debajo el papel granate
w, h = 640, 56; y0 = 9 + ruido(w, ((160, 3.4), (42, 1.6), (7, 1.0), (3, .8)), 5); y, x = np.mgrid[:h, :w]; d = y - y0[x]; m = mancha(h, w, 56, 3); q = np.hypot((x % 4) - 1.5, (y % 4) - 1.5); k = (np.clip((.2 + 2.2 * m - q) / .9, 0, 1) * (.2 + .8 * m))[..., None]; base = np.array((26, 10, 18)) * (1 - k) + np.array((112, 12, 34)) * k; o = np.zeros((h, w, 4)); den = d >= 0; o[den, :3] = base[den]; o[den, 3] = 255; bl = den & (d < 1.6 + .9 * mancha(h, w, 10, 8)); o[bl, :3] = (236, 232, 224); guardar(o, 'pie')
print(sum(f.stat().st_size for f in SAL.glob('*.webp')) // 1024, 'KB')
