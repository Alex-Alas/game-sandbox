# Junta los retratos (los de Blender y los `e-…`, sacados de los modelos del juego) en una sola imagen con contorno oscuro. Uso: python atlas.py carpeta ../src/ui/iconos.webp ../src/ui/atlas.ts
import sys, os
from PIL import Image, ImageFilter, ImageEnhance
de, a, ts = sys.argv[1:4]; T, N = 128, 10; l = sorted(f[:-4] for f in os.listdir(de) if f.endswith('.png')); S = Image.new('RGBA', (T * N, T * ((len(l) + N - 1) // N)))
for i, n in enumerate(l):
    g = Image.open(f'{de}/{n}.png').convert('RGBA'); g = g.crop(g.getbbox()); k = 226 / max(g.size); g = g.resize((round(g.width * k), round(g.height * k)), Image.LANCZOS); q = Image.new('RGBA', (256, 256)); q.paste(g, ((256 - g.width) // 2, (256 - g.height) // 2))
    r, v, b, al = q.split()
    if n.startswith('e-'): r, v, b = [x.point([round(255 * (i / 255) ** .62) for i in range(256)]) for x in (r, v, b)] # los retratos de enemigos salen del juego, sin revelar
    c = ImageEnhance.Contrast(ImageEnhance.Color(Image.merge('RGB', (r, v, b))).enhance(1.18)).enhance(1.12); borde = al.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1.2)); f = Image.new('RGBA', (256, 256), (16, 13, 26, 0)); f.putalpha(borde); f.alpha_composite(Image.merge('RGBA', (*c.split(), al)))
    S.paste(f.resize((T, T), Image.LANCZOS), (i % N * T, i // N * T))
S.save(a, quality=88, method=6); open(ts, 'w', encoding='utf8', newline='\n').write(f"// Lo escribe arte/atlas.py: el orden de los retratos en iconos.webp.\nexport const COLUMNAS = {N}, FILAS = {S.height // T}, ATLAS: readonly string[] = {str(l).replace(', ', ',')};\n"); print(len(l), os.path.getsize(a) // 1024, 'KB')
