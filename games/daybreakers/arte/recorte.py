"""Lo que comparten agrega.py y retratos.py: leer y guardar el atlas, y pasar un retrato por la fotocopiadora y recortarlo con un filo de papel roto, como los iconos de iconos.ts."""
import re
from pathlib import Path
import numpy as np
from PIL import Image
UI = Path(__file__).resolve().parent.parent / 'src' / 'ui'; COL, LADO = 10, 160
def abrir():
    ts = (UI / 'atlas.ts').read_text(encoding='utf-8'); return re.findall(r"'([^']+)'", ts[ts.index('ATLAS'):]), Image.open(UI / 'iconos.webp').convert('RGBA')
def lugar(nombres, n): q = nombres.index(n); return (q % COL) * LADO, (q // COL) * LADO
def lienzo(nombres, viejo):
    a = Image.new('RGBA', (COL * LADO, -(-len(nombres) // COL) * LADO)); a.paste(viejo.crop((0, 0, viejo.width, min(viejo.height, a.height)))); return a
def guardar(atlas, nombres):
    atlas.save(UI / 'iconos.webp', quality=66, alpha_quality=80, method=6); (UI / 'atlas.ts').write_text("// Lo escriben arte/retratos.py y arte/agrega.py: el orden de los retratos en iconos.webp.\nexport const COLUMNAS = %d, FILAS = %d, ATLAS: readonly string[] = [%s];\n" % (COL, atlas.height // LADO, ','.join(f"'{n}'" for n in nombres)), encoding='utf-8', newline='\n'); print(len(nombres), 'iconos')
def encuadrar(m, tope):
    m = m.crop(m.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()); e = tope / max(m.size); m = m.resize((max(1, round(m.width * e)), max(1, round(m.height * e))), Image.LANCZOS); c = Image.new('RGBA', (LADO, LADO)); c.paste(m, ((LADO - m.width) // 2, (LADO - m.height) // 2)); return c
def fotocopia(m): # la foto pasada por la fotocopiadora, como en iconos.ts: gris con contraste, trama de puntos en los medios y solo el rojo se salva
    q = np.asarray(m).astype(float); a, c = q[..., 3] > 110, q[..., :3] / 255; l = c @ (.34, .5, .16); v = l[a]; lo, hi = np.percentile(v, (4, 97)); l = np.clip((l - lo) / max(.05, hi - lo), 0, 1) ** .85; l = l * .55 + l * l * (3 - 2 * l) * .45
    h, w = l.shape; y, x = np.mgrid[:h, :w]; e = LADO / 40; u, z = (x + y) * .7071 / e, (y - x) * .7071 / e; d = np.hypot(u % 1 - .5, z % 1 - .5); punto = np.clip((.72 * np.sqrt(1 - l) - d) / .12 + .5, 0, 1); medio = np.clip((l - .04) / .16, 0, 1) * (1 - np.clip((l - .62) / .24, 0, 1)); l = l + (l * 1.35 + .08 - l * .93 * punto - l) * .62 * medio + np.random.default_rng(3).normal(0, .035, l.shape)
    l = np.clip(l, 0, 1)[..., None]; gris = np.array((11, 11, 14)) * (1 - l) + np.array((237, 237, 230)) * l; k = np.clip(l * 1.9, 0, 1); rojo = np.array((38, 3, 10)) * (1 - k) + np.array((255, 46, 136)) * k; r, g, b = c[..., 0], c[..., 1], c[..., 2]; es = np.clip((r - np.maximum(g, b * 1.05) - .26) / .14, 0, 1)[..., None]
    o = np.zeros(q.shape, 'uint8'); o[..., :3] = np.clip(gris * (1 - es) + rojo * es, 0, 255); o[..., 3] = np.where(a, 255, 0); return Image.fromarray(o)
def rasga(a, r0, r1, sem): # crece una silueta entre r0 y r1, a cuadros de dos puntos y desparejo
    b = np.asarray(a.resize((LADO // 2, LADO // 2), Image.BOX)) > 110; n = b.shape[0]; g = np.asarray(Image.fromarray((np.random.default_rng(sem).uniform(0, 255, (n // 6, n // 6))).astype('uint8')).resize((n, n), Image.BICUBIC)) / 255.; o = b.copy()
    for dy in range(-6, 7):
        for dx in range(-6, 7):
            t = np.hypot(dx, dy) * 2
            if t <= r1: o |= np.roll(np.roll(b, dy, 0), dx, 1) & (t <= r0 + (r1 - r0) * g)
    return Image.fromarray((o * 255).astype('uint8')).resize((LADO, LADO), 0)
def recorta(m):
    c = fotocopia(encuadrar(m, LADO - 18)); a = c.getchannel('A'); papel = Image.new('RGBA', (LADO, LADO), (237, 235, 227, 0)); papel.putalpha(rasga(a, 4, 8, 1)); tinta = Image.new('RGBA', (LADO, LADO), (13, 12, 14, 0)); tinta.putalpha(rasga(a, 1, 3.4, 2)); papel.alpha_composite(tinta); papel.alpha_composite(c); return papel
