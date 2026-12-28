"""Lo que comparten agrega.py y retratos.py: leer y guardar el atlas, y recortar un retrato con su línea de tinta y su borde de papel, como los iconos de iconos.ts."""
import re
from pathlib import Path
from PIL import Image, ImageChops, ImageEnhance, ImageFilter
UI = Path(__file__).resolve().parent.parent / 'src' / 'ui'; COL, LADO = 10, 160
def abrir():
    ts = (UI / 'atlas.ts').read_text(encoding='utf-8'); return re.findall(r"'([^']+)'", ts[ts.index('ATLAS'):]), Image.open(UI / 'iconos.webp').convert('RGBA')
def lugar(nombres, n): q = nombres.index(n); return (q % COL) * LADO, (q // COL) * LADO
def lienzo(nombres, viejo):
    a = Image.new('RGBA', (COL * LADO, -(-len(nombres) // COL) * LADO)); a.paste(viejo.crop((0, 0, viejo.width, min(viejo.height, a.height)))); return a
def guardar(atlas, nombres):
    atlas.save(UI / 'iconos.webp', quality=80, alpha_quality=85, method=6); (UI / 'atlas.ts').write_text("// Lo escriben arte/retratos.py y arte/agrega.py: el orden de los retratos en iconos.webp.\nexport const COLUMNAS = %d, FILAS = %d, ATLAS: readonly string[] = [%s];\n" % (COL, atlas.height // LADO, ','.join(f"'{n}'" for n in nombres)), encoding='utf-8', newline='\n'); print(len(nombres), 'iconos')
def encuadrar(m, tope):
    m = m.crop(m.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()); e = tope / max(m.size); m = m.resize((max(1, round(m.width * e)), max(1, round(m.height * e))), Image.LANCZOS); c = Image.new('RGBA', (LADO, LADO)); c.paste(m, ((LADO - m.width) // 2, (LADO - m.height) // 2)); return c
def crece(a, r): # a doble tamaño y suavizado al volver: así el corte no queda dentado
    g = a.resize((LADO * 2, LADO * 2), Image.BICUBIC).point(lambda v: 255 if v > 110 else 0)
    for _ in range(r): g = g.filter(ImageFilter.MaxFilter(3))
    return g.filter(ImageFilter.GaussianBlur(2.2)).point(lambda v: 255 if v > 128 else 0).resize((LADO, LADO), Image.LANCZOS)
def aplana(m): # junta los cuadros de pintura en planos de color, como los tres tonos de los iconos, y los aviva
    q = Image.new('RGB', m.size, (24, 16, 42)); q.paste(m, (0, 0), m); q = q.filter(ImageFilter.MedianFilter(5)); q = ImageEnhance.Brightness(ImageEnhance.Color(q).enhance(1.12)).enhance(1.14).convert('RGBA'); q.putalpha(m.getchannel('A')); return q
def recorta(m):
    c = encuadrar(aplana(m), LADO - 24); a = c.getchannel('A'); papel = Image.new('RGBA', (LADO, LADO), (249, 238, 216, 0)); papel.putalpha(crece(a, 15)); t = crece(a, 5); tinta = Image.new('RGBA', (LADO, LADO), (24, 16, 42, 0)); tinta.putalpha(ImageChops.lighter(t, ImageChops.offset(t, 1, 1))); papel.alpha_composite(tinta); papel.alpha_composite(c); return papel
