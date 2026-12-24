// Vitrina de muebles y objetos de sala, de a uno por casilla: arte/muebles.html?w=1600&h=900
import { BufferGeometry, Color, DirectionalLight, HemisphereLight, Mesh, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { OFICIOS_MUESTRA } from '../src/render/ajuar.ts';
import { AIRE } from '../src/render/paleta.ts';
import { DE_REGION, U, matCastillo } from '../src/render/materiales.ts';
import { PIEZAS, type Pieza } from '../src/render/piezas.ts';
import { Talla } from '../src/render/talla.ts';
import type { Region } from '../src/sim/obra.ts';
const q = new URLSearchParams(location.search), W = Number(q.get('w') ?? 1600), H = Number(q.get('h') ?? 900), r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.autoClear = false; document.body.append(r.domElement);
const L: [Region, Pieza][] = [...OFICIOS_MUESTRA.map((p): [Region, Pieza] => ['fragua', p]), ['fragua', PIEZAS.fragua[0]], ['temple', PIEZAS.temple[0]]], col = Math.ceil(Math.sqrt(L.length * 1.4)), fil = Math.ceil(L.length / col), w = Math.floor(W / col), h = Math.floor(H / fil), mat = matCastillo(); U.uRango.value.set(200, 900, 0.5); r.setScissorTest(true);
const geo = (p: Pieza, R: Region): BufferGeometry => { const t = new Talla(); t.bisel = 0.05; p.f(t, (k) => { t.extra = k === 3 ? [9999, 9998, 3 + DE_REGION[R]] : [-9999, -9998, k + DE_REGION[R]]; return t; }); return t.geometria(); };
const cuadro = (): void => L.forEach(([R, p], i) => { const A = AIRE[R], s = new Scene(), [bw, bh] = p.b, d = Math.max(bh, bw * (h / w)) * 1.9, c = new PerspectiveCamera(34, w / h, 0.1, 200); U.uNiebla.value.set(A.niebla); U.uCenit.value.set(A.cenit); s.background = new Color(A.niebla); s.add(new HemisphereLight(0xffffff, 0x8877aa, 2.2)); const l = new DirectionalLight(0xfff0d0, 2.4); l.position.set(-3, 5, 6); s.add(l, new Mesh(geo(p, R), mat)); c.position.set(d * 0.3, bh * 0.6, d); c.lookAt(0, bh * 0.5, 0); const x = (i % col) * w, y = H - (Math.floor(i / col) + 1) * h; r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.clear(); r.render(s, c); });
cuadro(); setTimeout(() => { cuadro(); (window as unknown as { lista: boolean }).lista = true; }, 600);
