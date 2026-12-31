"""Taller de modelado en Blender (bpy). Medidas del juego: y arriba, z al frente, la derecha del cuerpo es -x. Cada pieza lleva un solo color, su material (`tela`, ver dibujo.js) y si la tiñe el ropero."""
import bpy, bmesh, math, json, struct, gzip
import numpy as np
from mathutils import Vector, Euler, noise
from mathutils.bvhtree import BVHTree

PANO, CUERO, METAL, PELO, ESCAMA, PALO, VIDRIO, ACOLCHADO, MEZCLILLA, PIEL, CARA = range(1, 12)
B = lambda x, y, z: (x, -z, y)


class Taller:
    def __init__(self, id): self.id = id; self.piezas = []; bpy.ops.wm.read_factory_settings(use_empty=True); self.parte = 'cuerpo'

    def _obj(self, bm, nombre='p'): me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o); return o

    def _hornea(self, o):
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = bpy.data.meshes.new_from_object(e); o.modifiers.clear(); o.data = me; return o

    def _pon(self, o, color, tela=0, tine=1, filo=38, parte=None, **k): self.piezas.append(dict(o=o, color=color if isinstance(color, list) else [color], tela=tela, tine=tine, filo=filo, parte=parte or self.parte, **k)); return o

    def _formas(self, bm, formas):
        for f in formas:
            if f[0] == 'b':
                _, x, y, z, rx, ry, rz = f[:7]; g = f[7] if len(f) > 7 else (0, 0, 0); r = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
                R = Euler((g[0], g[1], g[2])).to_matrix()
                for v in r['verts']: q = R @ Vector((v.co.x * rx, v.co.y * ry, v.co.z * rz)); v.co = B(x + q.x, y + q.y, z + q.z)
            else: self._manguera(bm, f[1], f[2] if len(f) > 2 else 1)

    def _manguera(self, bm, pts, ap=1, n=12, arriba=None, tapa=True):
        """Capsula por puntos (x, y, z, r). `ap` la aplana en el eje `arriba`."""
        P = np.array(pts, 'f8'); L = []
        for i in range(len(P) - 1):
            a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
            for t in np.linspace(0, 1, 5, endpoint=False): L.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        L.append(P[-1]); L = np.array(L); T = np.gradient(L[:, :3], axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; U = np.array(arriba or ((0, 0, 1) if abs(T[0][2]) < .9 else (1, 0, 0)), 'f8'); filas = []
        def aro(p, r, t, u): w = np.cross(t, u); return [bm.verts.new(B(*(p + u * math.cos(a) * r * ap + w * math.sin(a) * r))) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
        for i, q in enumerate(L):
            t = T[i]; U = U - t * U.dot(t); U /= np.linalg.norm(U) + 1e-9; r = max(q[3], .001)
            if i == 0 and tapa: filas.append(aro(q[:3] - t * r * .6, r * .55, t, U))
            filas.append(aro(q[:3], r, t, U))
            if i == len(L) - 1 and tapa: filas.append(aro(q[:3] + t * r * .6, r * .55, t, U))
        for a, b in zip(filas, filas[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(filas[0][::-1]); bm.faces.new(filas[-1])

    # ── piezas
    def masa(self, formas, color, tela=0, voxel=.018, suave=4, caras=700, bulto=0, **k):
        """Funde las formas en un solo volumen, lo alisa y lo deja en pocas caras."""
        bm = bmesh.new(); self._formas(bm, formas); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = self._obj(bm); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = suave; self._hornea(o)
        if bulto:
            for v in o.data.vertices: v.co += v.normal * (noise.noise(v.co * 6) + .5 * noise.noise(v.co * 13)) * bulto
        self._reduce(o, caras); return self._pon(o, color, tela, **k)

    def _reduce(self, o, caras):
        n = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if n > caras: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = caras / n; self._hornea(o)

    def tubo(self, pts, color, tela=0, n=8, ap=1, arriba=None, **k): bm = bmesh.new(); self._manguera(bm, pts, ap, n, arriba); o = self._obj(bm); self._limpia(o); return self._pon(o, color, tela, **k)
    def bola(self, x, y, z, r, color, tela=0, sx=1, sy=1, sz=1, d=2, **k):
        bm = bmesh.new(); q = bmesh.ops.create_icosphere(bm, subdivisions=d, radius=r)
        for v in q['verts']: v.co = B(x + v.co.x * sx, y + v.co.y * sy, z + v.co.z * sz)
        return self._pon(self._obj(bm), color, tela, **k)
    def _limpia(self, o): bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()

    def caja(self, x, y, z, w, h, d, color, tela=0, giro=(0, 0, 0), bisel=.012, **k):
        bm = bmesh.new(); q = bmesh.ops.create_cube(bm, size=1); R = Euler(giro).to_matrix()
        for v in q['verts']: v.co = Vector((v.co.x * w, v.co.y * h, v.co.z * d))
        if bisel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bisel, w * .3, h * .3, d * .3), segments=1, affect='EDGES')
        for v in bm.verts: p = R @ v.co; v.co = B(x + p.x, y + p.y, z + p.z)
        o = self._obj(bm); self._limpia(o); return self._pon(o, color, tela, **k)
    def aro(self, x, y, z, r, g, color, tela=0, giro=(0, 0, 0), n=16, sx=1, **k):
        bm = bmesh.new(); R = Euler(giro).to_matrix(); F = []
        for i in range(n):
            a = i / n * 2 * math.pi; F.append([bm.verts.new(B(*(np.array((x, y, z)) + np.array(R @ Vector(((r + g * math.cos(b)) * math.cos(a) * sx, (r + g * math.cos(b)) * math.sin(a), g * math.sin(b))))))) for b in np.linspace(0, 2 * math.pi, 5, endpoint=False)])
        for i in range(n):
            for j in range(5): bm.faces.new((F[i][j], F[(i + 1) % n][j], F[(i + 1) % n][(j + 1) % 5], F[i][(j + 1) % 5]))
        o = self._obj(bm); self._limpia(o); return self._pon(o, color, tela, **k)
    def figura(self, pts, g, color, tela=0, en=(0, 0, 0), giro=(0, 0, 0), **k):
        """Silueta plana (x, y) con grosor g, girada y puesta en `en`."""
        bm = bmesh.new(); R = Euler(giro).to_matrix(); C = [[bm.verts.new(B(*(np.array(en) + np.array(R @ Vector((x, y, z)))))) for x, y in pts] for z in (0, g)]; n = len(pts); bm.faces.new(C[0]); bm.faces.new(C[1][::-1])
        for i in range(n): bm.faces.new((C[0][i], C[1][i], C[1][(i + 1) % n], C[0][(i + 1) % n]))
        bmesh.ops.triangulate(bm, faces=bm.faces); o = self._obj(bm); self._limpia(o); return self._pon(o, color, tela, filo=20, **k)

    def paño(self, perfil, color, sobre, n=72, filas=20, abre=0, sz=.86, vuelo=.05, pliegues=9, fijas=1, cuadros=46, caras=900, rasga=0, sem=1, z=0, peso=1, rigido=.6, centro=0, tela=PANO, **k):
        """Tela de verdad: se corta en cono (perfil [radio, y] de arriba abajo), se cose por arriba y Blender la deja caer sobre `sobre`. Varios colores = franjas."""
        r = np.random.default_rng(sem); T = np.linspace(0, 1, filas); pr = np.array(perfil, 'f8'); S = np.linspace(0, 1, len(pr)); bm = bmesh.new(); V = []; m = n + 1 if abre else n; rot = r.random(m)
        for j, t in enumerate(T):
            R, y = np.interp(t, S, pr[:, 0]), np.interp(t, S, pr[:, 1]); fila = []
            for i in range(m):
                a = math.pi / 2 + centro + abre / 2 + i / n * (2 * math.pi - abre); q = R * (1 + vuelo * t * math.cos(a * pliegues + math.sin(a * 2 + sem) * .9)); fila.append(bm.verts.new(B(math.cos(a) * q, y + (rasga * rot[i] * max(0, t - .8) * 5), math.sin(a) * q * sz + z)))
            V.append(fila)
        capa = bm.loops.layers.uv.new('fila')
        for j in range(filas - 1):
            for i in range(m if not abre else n):
                f = bm.faces.new((V[j][i], V[j][(i + 1) % m], V[j + 1][(i + 1) % m], V[j + 1][i])); f.material_index = min(len(color) - 1, int(j / (filas - 1) * len(color))) if isinstance(color, list) else 0
        o = self._obj(bm); [o.data.materials.append(None) for _ in (color if isinstance(color, list) else [0])]; g = o.vertex_groups.new(name='f'); g.add(list(range(m * fijas)), 1, 'REPLACE')
        for c in sobre:
            if 'c' not in c.modifiers: c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = .012; c.collision.cloth_friction = 12
        q = o.modifiers.new('t', 'CLOTH'); s = q.settings; s.quality = 7; s.mass = .25 * peso; s.vertex_group_mass = 'f'; s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 6; s.bending_stiffness = rigido; s.air_damping = 1.5; q.collision_settings.distance_min = .012; q.collision_settings.collision_quality = 3; q.point_cache.frame_start = 1; q.point_cache.frame_end = cuadros
        for f in range(1, cuadros + 1): bpy.context.scene.frame_set(f)
        self._hornea(o); s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 1; s.factor = .4; self._hornea(o); bpy.context.scene.frame_set(1)
        if not isinstance(color, list): self._reduce(o, caras)  # reducir revuelve las franjas
        return self._pon(o, color, tela, filo=70, **k)

    def vacia(self, o, formas, caras):
        """Le saca un hueco a una pieza: capuchas, cuencas, solapas abiertas."""
        c = self.masa_cruda(formas, .014, 2, 2500); m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'; self._hornea(o); bpy.data.objects.remove(c); self._reduce(o, caras); return o

    # ── manos y brazos
    def mano(self, color, x, y, z, s=1, k=1, modo='puno', giro=(0, 0, 0), tela=PIEL, garra=0, caras=620, **q):
        F = []
        if modo == 'puno':
            F += [('b', 0, 0, 0, .075, .1, .085)] + [('c', [(s * .055, .073 - i * .05, .045, .025), (s * .01, .073 - i * .05, .11, .027), (-s * .07, .073 - i * .05, .07, .023)]) for i in range(4)] + [('c', [(-s * .05, .05, .02, .036), (-s * .045, .115, .075, .032), (.0, .12, .125, .025)])]
        else:
            F += [('b', 0, 0, 0, .1, .115, .055)]
            for i in range(4): a = 1.57 + (i - 1.5) * .34; l = .21 - abs(i - 1.4) * .025; c, e = math.cos(a), math.sin(a); F.append(('c', [(c * .07, e * .07, 0, .037), (c * (.08 + l * .55), e * (.08 + l * .55), .025, .034), (c * (.08 + l), e * (.08 + l), .06, .01 if garra else .027)]))
            F.append(('c', [(s * .06, -.02, .01, .042), (s * .16, .02, .05, .037), (s * .21, .09, .08, .012 if garra else .027)]))
        o = self.masa(F, color, tela, voxel=.0085, suave=2, caras=caras, **q); R = Euler(giro).to_matrix()
        for v in o.data.vertices: p = Vector((v.co.x, v.co.z, -v.co.y)) * k; p = R @ p; v.co = B(x + p.x, y + p.y, z + p.z)
        return o

    def manga(self, pts, color, puno, tela=PANO, tpuno=CUERO, caras=420, **k):
        L = [('c', pts)]; a, b = np.array(pts[-2]), np.array(pts[-1]); r = np.random.default_rng(len(self.piezas))
        for t in np.linspace(.18, .92, 5): p = a * (1 - t) + b * t if len(pts) == 2 else np.array(pts[min(int(t * (len(pts) - 1)), len(pts) - 2)]) * (1 - (t * (len(pts) - 1)) % 1) + np.array(pts[min(int(t * (len(pts) - 1)) + 1, len(pts) - 1)]) * ((t * (len(pts) - 1)) % 1); L.append(('b', p[0] + r.uniform(-.02, .02), p[1] - .012, p[2], p[3] * 1.1, p[3] * .5, p[3] * 1.1, (r.uniform(-.6, .6), 0, r.uniform(-.8, .8))))
        o = self.masa(L, color, tela, voxel=.015, suave=2, caras=caras, **k); d = (b - a)[:3]; d /= np.linalg.norm(d); p = b[:3]; self.tubo([(*(p - d * .05), b[3] * 1.12), (*(p + d * .035), b[3] * 1.3)], puno, tpuno, n=11, parte=k.get('parte'), tine=k.get('tine', 1)); return o

    def cabeza(self, formas, y, r, modo='cil', z=0, caras=900, suave=5, voxel=.014, **k): return self._pon(self.masa_cruda(formas, voxel, suave, caras), '#ffffff', CARA, 0, filo=80, parte='cabeza', uv=(modo, y, r, z), **k)
    def masa_cruda(self, formas, voxel, suave, caras): o = self.masa(formas, '#fff', 0, voxel, suave, caras); self.piezas.pop(); return o

    # ── salida
    def exporta(self):
        """Una lista por parte: triángulos con su normal, material, sombra de contacto y, en la cabeza, dónde cae en la ilustración."""
        M, sal = {}, {}; todo_v, todo_f = [], []
        for p in self.piezas:
            me = p['o'].data; me.calc_loop_triangles(); W = [v.co.copy() for v in me.vertices]
            if p['parte'] != 'brazo': b = len(todo_v); todo_v += W; todo_f += [[i + b for i in t.vertices] for t in me.loop_triangles]
        bvh = BVHTree.FromPolygons(todo_v, todo_f); r = np.random.default_rng(5); D = r.normal(size=(26, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = [Vector(d) for d in D]
        for p in self.piezas:
            o = p['o']; me = o.data
            for q in me.polygons: q.use_smooth = True
            try: me.set_sharp_from_angle(angle=math.radians(p['filo']))
            except Exception: pass
            me.calc_loop_triangles(); N = [c.vector.copy() for c in me.corner_normals]; s = sal.setdefault(p['parte'], dict(k={}, p=[], n=[], m=[], a=[], u=[], i=[])); mats = [M.setdefault((c, p['tela'], p['tine']), len(M)) for c in p['color']]; ao = {}
            def luz(v):
                if v not in ao:
                    c = me.vertices[v].co; n = me.vertices[v].normal; h = 0; t = 0
                    for d in D:
                        e = d if d.dot(n) > 0 else -d; w = e.dot(n); t += w; q = bvh.ray_cast(c + n * .012, e, .45)
                        if q[0] is not None: h += w * (1 - q[3] / .45)
                    ao[v] = 1 - h / max(t, 1e-6)
                return ao[v]
            for t in me.loop_triangles:
                q = [me.vertices[v].co for v in t.vertices]; uv = None
                if 'uv' in p:
                    modo, y, R, z = p['uv']; uv = []
                    for c in q:
                        X, Y, Z = c.x, c.z, -c.y
                        uv.append([math.atan2(X, Z - z) * 333 / 1280 + .5, (Y - y) / R * 333 / 960 + .5] if modo == 'cil' else [((Z - z) / R - .72) * 520 / 1280 + .5, (Y - y) / R * 520 / 960 + .5])
                    if modo == 'cil' and max(a[0] for a in uv) - min(a[0] for a in uv) > .8:
                        for a in uv: a[0] += 2 * math.pi * 333 / 1280 if a[0] < .5 else 0
                for e in range(3):
                    v = t.vertices[e]; c = q[e]; n = N[t.loops[e]]; u = uv[e] if uv else (0, 0); key = (p['o'].name, v, round(n.x, 2), round(n.y, 2), round(n.z, 2), t.material_index, round(u[0], 3)); j = s['k'].get(key)
                    if j is None: j = s['k'][key] = len(s['m']); s['p'] += [c.x, c.z, -c.y]; s['n'] += [n.x, n.z, -n.y]; s['m'].append(mats[min(t.material_index, len(mats) - 1)]); s['a'].append(luz(v)); s['u'] += u
                    s['i'].append(j)
        return dict(paleta=[[*k] for k in M], partes={k: {q: v[q] for q in 'pnmaui'} for k, v in sal.items()})


def escribe(ruta, todos):
    cab, bl = {}, b''
    def pega(a):
        nonlocal bl; bl += b'\0' * (-len(bl) % 4); o = len(bl); bl += a.tobytes(); return o
    for id, d in todos.items():
        cab[id] = dict(paleta=d['paleta'], partes={})
        for k, s in d['partes'].items():
            P = np.array(s['p']); assert abs(P).max() < 3.9, id; n = len(s['m']); h = dict(v=n, i=len(s['i']), p=pega(np.round(P * 8192).astype('<i2')), n=pega(np.round(np.clip(s['n'], -1, 1) * 127).astype('i1')), m=pega(np.array(s['m'], 'u1')), a=pega(np.round(np.clip(s['a'], 0, 1) * 255).astype('u1')), t=pega(np.array(s['i'], '<u2')))
            if k == 'cabeza': h['u'] = pega(np.array(s['u'], '<f4'))
            cab[id]['partes'][k] = h; print(f"{id:10} {k:8} {n:6} vértices {len(s['i']) // 3:6} triángulos")
    j = json.dumps(cab, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(ruta, 'wb').write(gzip.compress(struct.pack('<I', len(j)) + j + bl, 9, mtime=0))
