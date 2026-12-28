"""Agrega o cambia en el atlas unos iconos de iconos.py, sin tocar los demás. Uso: python agrega.py carpeta [clave1,clave2,...]"""
import re, sys
from pathlib import Path
from PIL import Image, ImageFilter
UI = Path(__file__).resolve().parent.parent / 'src' / 'ui'; COL, LADO = 10, 128; ts = (UI / 'atlas.ts').read_text(encoding='utf-8'); nombres = re.findall(r"'([^']+)'", ts[ts.index('ATLAS'):]); claves = sys.argv[2].split(',') if len(sys.argv) > 2 else sorted(p.stem for p in Path(sys.argv[1]).glob('*.png'))
nombres += [k for k in claves if k not in nombres]; filas = -(-len(nombres) // COL); viejo = Image.open(UI / 'iconos.webp').convert('RGBA'); atlas = Image.new('RGBA', (COL * LADO, filas * LADO)); atlas.paste(viejo.crop((0, 0, viejo.width, min(viejo.height, atlas.height))))
for n in claves: # el mismo recorte y la misma tinta que los retratos
    m = Image.open(f'{sys.argv[1]}/{n}.png').convert('RGBA'); m = m.crop(m.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()); e = 114 / max(m.size); m = m.resize((max(1, round(m.width * e)), max(1, round(m.height * e))), Image.LANCZOS)
    celda = Image.new('RGBA', (LADO, LADO)); celda.paste(m, ((LADO - m.width) // 2, (LADO - m.height) // 2)); a = celda.getchannel('A').point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.MaxFilter(5)); tinta = Image.new('RGBA', (LADO, LADO), (18, 14, 28, 0)); tinta.putalpha(a); tinta.alpha_composite(celda)
    q = nombres.index(n); atlas.paste(tinta, ((q % COL) * LADO, (q // COL) * LADO))
atlas.save(UI / 'iconos.webp', quality=88, method=6); (UI / 'atlas.ts').write_text("// Lo escriben arte/retratos.py y arte/agrega.py: el orden de los retratos en iconos.webp.\nexport const COLUMNAS = 10, FILAS = %d, ATLAS: readonly string[] = [%s];\n" % (filas, ','.join(f"'{n}'" for n in nombres)), encoding='utf-8', newline='\n'); print(len(nombres), filas)
