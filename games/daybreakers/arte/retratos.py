"""Mete en el atlas de iconos los retratos de las criaturas, recortados y con su línea de tinta y su borde de papel.
Uso: python retratos.py hoja.png clave1,clave2,...   (hoja.png: captura de arte/hoja.html?sinfondo=1&retrato=1&col=5, celdas cuadradas)"""
import sys
from PIL import Image
from recorte import abrir, guardar, lienzo, lugar, recorta
hoja = Image.open(sys.argv[1]).convert('RGBA'); claves = sys.argv[2].split(','); c = hoja.width // 5; nombres, viejo = abrir(); de = lambda k: k if k == 'caldero' else f'e-{k}'; nombres += [de(k) for k in claves if de(k) not in nombres]; atlas = lienzo(nombres, viejo)
for i, k in enumerate(claves): atlas.paste(recorta(hoja.crop(((i % 5) * c, (i // 5) * c, (i % 5 + 1) * c, (i // 5 + 1) * c))), lugar(nombres, de(k)))
guardar(atlas, nombres)
