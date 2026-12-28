"""Mete en el atlas de iconos los retratos de las criaturas, recortados y con su línea de tinta.
Uso: python retratos.py hoja.png clave1,clave2,...   (hoja.png: captura de arte/hoja.html?sinfondo=1&retrato=1&col=5, celdas cuadradas)"""
import re, sys
from pathlib import Path
from PIL import Image, ImageFilter
AQUI = Path(__file__).resolve().parent; UI = AQUI.parent / 'src' / 'ui'; COL, LADO = 10, 128
hoja = Image.open(sys.argv[1]).convert('RGBA'); claves = sys.argv[2].split(','); c = hoja.width // 5
ts = (UI / 'atlas.ts').read_text(encoding='utf-8'); nombres = re.findall(r"'([^']+)'", ts[ts.index('ATLAS'):])
for k in claves:
    n = k if k == 'caldero' else f'e-{k}'
    if n not in nombres: nombres.append(n)
filas = -(-len(nombres) // COL); viejo = Image.open(UI / 'iconos.webp').convert('RGBA'); atlas = Image.new('RGBA', (COL * LADO, filas * LADO)); atlas.paste(viejo.crop((0, 0, viejo.width, min(viejo.height, atlas.height))))
for i, k in enumerate(claves):
    x, y = (i % 5) * c, (i // 5) * c; m = hoja.crop((x, y, x + c, y + c)); m = m.crop(m.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()); e = 114 / max(m.size); m = m.resize((max(1, round(m.width * e)), max(1, round(m.height * e))), Image.LANCZOS)
    celda = Image.new('RGBA', (LADO, LADO)); celda.paste(m, ((LADO - m.width) // 2, (LADO - m.height) // 2)); a = celda.getchannel('A').point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.MaxFilter(7)); tinta = Image.new('RGBA', (LADO, LADO), (29, 16, 48, 255)); tinta.putalpha(a); tinta.alpha_composite(celda)
    q = nombres.index(k if k == 'caldero' else f'e-{k}'); atlas.paste(tinta, ((q % COL) * LADO, (q // COL) * LADO))
atlas.save(UI / 'iconos.webp', quality=88, method=6)
(UI / 'atlas.ts').write_text("// Lo escriben arte/retratos.py y arte/agrega.py: el orden de los retratos en iconos.webp.\nexport const COLUMNAS = 10, FILAS = %d, ATLAS: readonly string[] = [%s];\n" % (filas, ','.join(f"'{n}'" for n in nombres)), encoding='utf-8', newline='\n'); print(len(nombres), filas)
