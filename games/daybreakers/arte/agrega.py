"""Agrega o cambia en el atlas unos iconos de iconos.ts, sin tocar los demás. Uso: python agrega.py carpeta [clave1,clave2,...]"""
import sys
from pathlib import Path
from PIL import Image
from recorte import LADO, abrir, encuadrar, guardar, lienzo, lugar
nombres, viejo = abrir(); claves = sys.argv[2].split(',') if len(sys.argv) > 2 else sorted(p.stem for p in Path(sys.argv[1]).glob('*.png')); nombres += [k for k in claves if k not in nombres]; atlas = lienzo(nombres, viejo)
for n in claves: atlas.paste(encuadrar(Image.open(f'{sys.argv[1]}/{n}.png').convert('RGBA'), LADO - 4), lugar(nombres, n))
guardar(atlas, nombres)
