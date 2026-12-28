#!/usr/bin/env python3
"""Prepara las imágenes de referencia para el muestrario: public/refs/<id>.webp + catalogo.json.

  python3 fabrica/herramientas/referencias.py <carpeta con las imágenes>

Las imágenes son de otros autores: public/refs/ está fuera de git y solo viaja en el artefacto privado.
fabrica/referencias.json dice, por estilo, qué se estudió de cada una (id = primeros 8 caracteres del archivo)."""
import json, sys
from pathlib import Path
from PIL import Image
raiz = Path(__file__).resolve().parents[2]; sal = raiz / 'public/refs'; sal.mkdir(parents=True, exist_ok=True)
cat = json.loads((raiz / 'fabrica/referencias.json').read_text()); arch = {p.name[:8]: p for p in Path(sys.argv[1]).iterdir()}; falta = []
for e in cat.values():
    for r in e['refs']:
        if r['id'] not in arch: falta.append(r['id']); continue
        m = Image.open(arch[r['id']]).convert('RGB')
        if c := r.pop('recorte', None): m = m.crop([int(q * m.size[i % 2]) for i, q in enumerate(c)])
        m.thumbnail((1000, 1000)); m.save(sal / f"{r['id']}.webp", quality=80); r['w'], r['h'] = m.size
    e['refs'] = [r for r in e['refs'] if 'w' in r]
(sal / 'catalogo.json').write_text(json.dumps(cat, ensure_ascii=False)); print(sum(len(e['refs']) for e in cat.values()), 'referencias;', 'faltan ' + ', '.join(falta) if falta else 'ninguna falta')
