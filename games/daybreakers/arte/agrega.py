"""Agrega o cambia en el atlas unos iconos de iconos.py, sin tocar los demás. Uso: python agrega.py carpeta clave1,clave2,..."""
import re, sys
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter
UI = Path(__file__).resolve().parent.parent / 'src' / 'ui'; COL, LADO = 10, 128; ts = (UI / 'atlas.ts').read_text(encoding='utf-8'); nombres = re.findall(r"'([^']+)'", ts[ts.index('ATLAS'):]); claves = sys.argv[2].split(',')
nombres += [k for k in claves if k not in nombres]; filas = -(-len(nombres) // COL); viejo = Image.open(UI / 'iconos.webp').convert('RGBA'); atlas = Image.new('RGBA', (COL * LADO, filas * LADO)); atlas.paste(viejo.crop((0, 0, viejo.width, min(viejo.height, atlas.height))))
for n in claves: # el mismo revelado y contorno que atlas.py
    g = Image.open(f'{sys.argv[1]}/{n}.png').convert('RGBA'); g = g.crop(g.getbbox()); k = 226 / max(g.size); g = g.resize((round(g.width * k), round(g.height * k)), Image.LANCZOS); q = Image.new('RGBA', (256, 256)); q.paste(g, ((256 - g.width) // 2, (256 - g.height) // 2)); r, v, b, al = q.split()
    c = ImageEnhance.Contrast(ImageEnhance.Color(Image.merge('RGB', (r, v, b))).enhance(1.18)).enhance(1.12); f = Image.new('RGBA', (256, 256), (16, 13, 26, 0)); f.putalpha(al.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1.2))); f.alpha_composite(Image.merge('RGBA', (*c.split(), al))); i = nombres.index(n); atlas.paste(f.resize((LADO, LADO), Image.LANCZOS), (i % COL * LADO, i // COL * LADO))
atlas.save(UI / 'iconos.webp', quality=88, method=6); (UI / 'atlas.ts').write_text("// Lo escriben arte/atlas.py, arte/retratos.py y arte/agrega.py: el orden de los retratos en iconos.webp.\nexport const COLUMNAS = 10, FILAS = %d, ATLAS: readonly string[] = [%s];\n" % (filas, ','.join(f"'{n}'" for n in nombres)), encoding='utf-8', newline='\n'); print(len(nombres), filas)
