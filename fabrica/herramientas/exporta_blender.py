"""Pasa un personaje de Blender al formato de poses de la fábrica (fabrica/kit/actor.js).

  blender -b perro.blend -P exporta_blender.py -- salida.json --id perro --clip "Guardia:1x9,10x7" --clip "Correr:20x2,22x2,24x2"

Cada clip es una lista de fotograma x cuadros que se sostiene (a 24 por segundo). El personaje mira a -Y en Blender (sale mirando a +z).
La parte de cada vértice es el nombre de su material: con ese nombre se le asigna [luz, sombra] en colores.js.
La malla tiene que conservar sus vértices en todas las poses (huesos y shape keys sí; booleanos animados no).
"""
import sys, json, base64, argparse, pathlib
import bpy, numpy as np


def malla(partes):
    dg = bpy.context.evaluated_depsgraph_get(); P, T, I, n = [], [], [], 0
    for o in sorted((o for o in bpy.context.view_layer.objects if o.type == 'MESH' and not o.hide_render), key=lambda o: o.name):
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); M = np.array(o.matrix_world); co = np.array([v.co[:] for v in me.vertices]).reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        idx = {}  # un vértice por (vértice, material, cara si es plana): así las aristas duras siguen duras
        for t in me.loop_triangles:
            s = o.material_slots[t.material_index].name if o.material_slots else o.name; p = partes.setdefault(s, len(partes))
            for v in t.vertices:
                k = (v, p, -1 if t.use_smooth else t.polygon_index)
                if k not in idx: idx[k] = n; n += 1; P.append(co[v]); I.append(p)
                T.append(idx[k])
        e.to_mesh_clear()
    P = np.array(P); return np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1), np.array(T), I


def main(argv):
    a = argparse.ArgumentParser(); a.add_argument('salida'); a.add_argument('--id', required=True); a.add_argument('--nombre'); a.add_argument('--clip', action='append', required=True); a = a.parse_args(argv)
    partes, poses, vistos, clips, base = {}, [], {}, [], None
    for c in a.clip:
        nombre, claves = c.split(':'); L = []
        for q in claves.split(','):
            f, h = map(int, q.split('x'))
            if f not in vistos:
                bpy.context.scene.frame_set(f); P, T, I = malla(partes)
                if base is None: base = (T, I)
                assert len(I) == len(base[1]) and (T == base[0]).all(), f'el fotograma {f} cambió de topología'
                assert abs(P).max() < 7.99, 'el modelo mide más de 8 m: achicalo en Blender'
                vistos[f] = len(poses); poses.append(P)
            L.append([vistos[f], h, str(f)])
        clips.append({'nombre': nombre, 'claves': L})
    assert len(base[1]) < 65536, 'más de 65 mil vértices: decimá el modelo'
    b = lambda x, t: base64.b64encode(np.asarray(x).astype(t).tobytes()).decode()
    m = {'id': a.id, 'nombre': a.nombre or a.id, 'alto': float(max(p[:, 1].max() for p in poses)), 'partes': list(partes), 'vp': b(base[1], '<u1'), 'tri': b(base[0], '<u2'), 'clips': clips, 'poses': [b(np.round(p * 4096), '<i2') for p in poses]}
    pathlib.Path(a.salida).write_text(json.dumps([m])); print(f"{a.salida}: {len(base[1])} vértices, {len(base[0]) // 3} triángulos, {len(poses)} poses, partes {list(partes)}")


if __name__ == '__main__': main(sys.argv[sys.argv.index('--') + 1:])
