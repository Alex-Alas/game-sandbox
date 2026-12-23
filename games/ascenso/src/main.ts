// Arranque y flujo: título → clase → castillo → resultados → otra vez.
// La simulación corre a 120 Hz fijos y no depende de los cuadros; render, HUD y oyentes solo leen.
import { Mando, nombreTecla } from './entrada.ts';
import { APUNTES, HOJAS, hojaNueva } from './historia.ts';
import { Vista } from './render/escena.ts';
import { CONTORNO } from './render/figuras.ts';
import { Bot } from './sim/bot.ts';
import type { Enemigo } from './sim/enemigos.ts';
import { suelto } from './sim/castillo.ts';
import { abrir, anotar, prestadas } from './progreso.ts';
import { Sonido } from './sonido.ts';
import { icono } from './ui/iconos.ts';
import { Lecciones } from './ui/lecciones.ts';
import type { ClaseId } from './sim/clases.ts';
import { diario } from './sim/juramentos.ts';
import { N } from './sim/numeros.ts';
import { DT, Partida, type Opciones } from './sim/partida.ts';
import { copia, type V3 } from './sim/vec.ts';
import { TODOS } from './sim/tramos.ts';
import { Hud } from './ui/hud.ts';
import { Menus } from './ui/menus.ts';
import { abrir as abrirTelon, apagar, cargar, tapado } from './ui/telon.ts';
import { Cinta, cifrar, compara, descifrar, retar, type Duelo } from './duelo.ts';
import { Fantasma } from './render/fantasma.ts';
import { ceraDe } from './sim/casa.ts';
import { actualizarDuelo, empezarDuelo } from './ui/duelo.ts';
import { Panel } from './ui/panel.ts';

type Pantalla = 'titulo' | 'clase' | 'juego' | 'oferta' | 'pausa' | 'fin';
const { p: progreso, guardar } = abrir(() => localStorage), sonido = new Sonido();
const lienzo = document.querySelector<HTMLCanvasElement>('#juego')!, vista = new Vista(lienzo), mando = new Mando(lienzo), hud = new Hud(), menus = new Menus(document.querySelector('#menu')!, document.querySelector('#cursor')!, progreso), panel = new Panel(document.querySelector('#panel')!);
const lecciones = new Lecciones(document.querySelector('#leccion')!, progreso.aprendido, (l) => `${icono(l.icono)}<span>${l.icono === 'mapa' ? '<kbd>Tab</kbd>' : l.teclas.map((t) => `<kbd>${nombreTecla(progreso.teclas[t])}</kbd>`).join('')}</span>`); lecciones.alAprender = guardar;
const fondo = new Partida({ semilla: 7, clase: 'cazador', conEnemigos: false }), parametros = new URLSearchParams(location.search);
let pantalla: Pantalla = 'titulo', partida = fondo, acumulado = 0, quieta = 0, antes: V3 = copia(partida.jugador.pos), bot: Bot | null = null, /** El bot juega, pero las cartas y los jefes se muestran como a cualquiera. */ muestra = false, ultimo = performance.now(), congelada = false;
/** La fecha del jugador, en su huso: lo único que la simulación recibe del calendario. */
const hoy = (): string => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }; let delDia = false;
/** Jefes ya presentados en esta visita: la primera vez el castillo se detiene a mostrarlos. */ const vistos = new Set<string>(); let desde = 0;
/** El jefe ya está en su lugar: tiembla, suena y recién entonces sale su nombre. */
const plantar = (e: Enemigo): void => { sonido.suceso({ t: 'desembarca', d: { k: e.k, p: e.centro } }, partida); const p = partida; setTimeout(() => { if (partida === p) hud.plantar(); }, 260); }; // primero se lo ve caer; el nombre llega con el polvo
const presentar = (p: Partida): void => { const e = p.jefe?.en ?? p.final?.dia; if (!e) return; if (bot && !muestra) { plantar(e); return; } const corta = vistos.has(e.k); vistos.add(e.k); desde = performance.now(); vista.presentar(e, corta); hud.cine(true); };
const saltar = (): void => { if (vista.presentando && performance.now() - desde > 500) vista.presentar(null); };
const semillaNueva = (): number => Number(parametros.get('semilla')) || 1 + Math.floor(Math.random() * 99999);

/** El reto que trajo un enlace, el que se está jugando y su vela. */ let reto: Duelo | null = null, duelo: Duelo | null = null, fantasma: Fantasma | null = null, cinta = new Cinta();
function subirDuelo(): void { const d = reto!; delDia = false; poner(new Partida({ ...d.reglas, abiertas: progreso.mejoras }), d); }
async function leerReto(): Promise<void> { const m = /^#duelo=(.+)$/.exec(location.hash); if (!m) return; reto = await descifrar(m[1]); if (pantalla === 'titulo' || pantalla === 'clase') { if (pantalla === 'clase') { menus.alElegir('titulo'); } menus.verReto(reto); } }
/** El enlace para que otro suba este mismo castillo contra tu vela. */
async function enlace(p: Partida): Promise<string> { return `${location.origin}${location.pathname}#duelo=${await cifrar(retar(p, cinta))}`; }
function poner(p: Partida, contra: Duelo | null = null): void { fantasma?.soltar(); duelo = contra; fantasma = contra && new Fantasma(contra, vista.escena); empezarDuelo(contra); cinta = new Cinta(); partida = p; antes = copia(p.jugador.pos); acumulado = 0; mando.yaw = p.jugador.yaw; mando.pitch = 0; bot = null; vista.empezar(p); hud.empezar(p); lecciones.empezar(p); menus.cerrar(); apuntes = []; pantalla = 'juego'; }
function jugarDia(): void { mando.tomar(); void cargar(subirDia); }
function jugar(): void { mando.tomar(); void cargar(subir); }
function subirDia(): void { const f = hoy(), d = diario(f); delDia = true; poner(new Partida({ semilla: d.semilla, clase: d.clase, arma: 0, dificultad: d.dificultad, juramentos: d.juramentos, diario: f, abiertas: progreso.mejoras })); }
function subir(): void { delDia = false; const u = progreso.ultima; guardar(); poner(new Partida({ semilla: menus.semilla, clase: u.clase, arma: u.arma, kit: progreso.kits[u.clase], dificultad: u.dificultad, infinito: u.infinito, presagio: u.presagio, juramentos: u.juramentos, abiertas: progreso.mejoras, record: u.infinito ? progreso.infinito[u.clase].altura : 0, casa: progreso.casa, ayuda: prestadas(progreso) })); }
/** Lleva las opciones a la imagen, el sonido y los controles, y las guarda. */
const calma = matchMedia('(prefers-reduced-motion: reduce)'); calma.addEventListener('change', () => { aplicar(); });
function aplicar(): void { const o = progreso.opciones; vista.calma = calma.matches; vista.ajustar({ fov: o.fov, sacudida: o.sacudida, destellos: o.destellos, calidad: o.calidad, retro: o.retro }); CONTORNO.on = o.contorno > 0; sonido.volumen(o); mando.sensibilidad = o.sensibilidad; mando.invertir = o.invertir === 1; mando.poner(progreso.teclas); hud.teclas = progreso.teclas; quieta = 0; guardar(); }
function ofrecer(): void { pantalla = 'oferta'; mando.limpiar(); mando.alMover = (x, y) => { menus.mover(x, y); }; menus.verOferta(partida.oferta!, partida); }
function titulo(): void { pantalla = 'titulo'; sonido.callar(); lecciones.quitar(); mando.soltar(); hud.mostrar(false); partida = fondo; vista.empezar(fondo, false); menus.verTitulo(); }
function pausar(): void { if (pantalla !== 'juego' && pantalla !== 'oferta') return; pantalla = 'pausa'; mando.soltar(); sonido.callar(); menus.verPausa(partida); }
menus.semilla = semillaNueva(); menus.hoy = hoy;
menus.alElegir = (o) => {
  if ((o === 'elegir' || o === 'dia') && !progreso.cuaderno.includes('prologo')) { progreso.cuaderno.push('prologo'); guardar(); menus.verPrologo(o); return; }
  if (o === 'dia') { if (partida !== fondo) { partida = fondo; vista.empezar(fondo, false); } pantalla = 'clase'; menus.verDia(diario(hoy())); } else if (o === 'subir-dia') jugarDia(); else if (o === 'duelo') { if (!reto) return; mando.tomar(); void cargar(subirDuelo); }
  else if (o === 'elegir') { menus.semilla = semillaNueva(); if (partida !== fondo) { partida = fondo; vista.empezar(fondo, false); } pantalla = 'clase'; menus.verClase(); } else if (o === 'jugar') jugar();
  else if (o === 'seguir') { menus.cerrar(); pantalla = 'juego'; mando.tomar(); if (partida.oferta) ofrecer(); } else if (o === 'otra' && duelo) { mando.tomar(); void cargar(subirDuelo); } else if (o === 'otra' && delDia) jugarDia(); else if (o === 'otra') { menus.semilla = semillaNueva(); jugar(); } else titulo();
};
menus.alLucir = (c, a, corre) => { vista.vitrina(c, a, corre); }; menus.alMostrar = (k) => { vista.vitrina(null); vista.mostrar(k); };
/** Lo que se anotó en el cuaderno durante la subida; los resultados lo cuentan. */ let apuntes: string[] = [];
function apuntar(k: string | null): boolean { if (bot || !k || !APUNTES.has(k) || progreso.cuaderno.includes(k)) return false; progreso.cuaderno.push(k); apuntes.push(k); guardar(); return true; }
menus.alMejorar = (i) => { if (!partida.elegir(i)) return false; menus.cerrar(); pantalla = 'juego'; mando.tomar(); return true; }; menus.alCambiar = aplicar; menus.alTocar = (f) => { sonido.toque(f); };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { sonido.despertar(); }, true);
mando.alSoltar = () => { if (!panel.abierto) pausar(); };
lienzo.addEventListener('click', () => { if (pantalla === 'juego' && !document.pointerLockElement && !panel.abierto) mando.tomar(); });
vista.alPlantar = plantar; vista.alRugir = (e) => { sonido.suceso({ t: 'ruge', d: { k: e.k, p: e.centro } }, partida); }; vista.alCaer = (p, agua) => { sonido.cae(p, agua, partida); }; addEventListener('pointerdown', saltar); addEventListener('keydown', (e) => { if (!e.repeat && ['Space', 'Enter'].includes(e.code)) saltar(); });
addEventListener('resize', () => { vista.medir(); quieta = 0; });
addEventListener('keydown', (e) => {
  if (e.code === 'F1') { e.preventDefault(); panel.alternar(); if (pantalla === 'juego') { if (panel.abierto) mando.soltar(); else mando.tomar(); } }
  else if (e.code === 'Tab' && pantalla === 'juego') { e.preventDefault(); if (!e.repeat) hud.mapaVer(true); } else if (e.code === 'Escape' && (pantalla === 'juego' || pantalla === 'oferta') && !document.pointerLockElement) pausar();
});
addEventListener('keyup', (e) => { if (e.code === 'Tab') hud.mapaVer(false); });

function paso(): void { antes = copia(partida.jugador.pos); const e = bot ? bot.piensa(partida) : mando.leer(); if (bot) { mando.yaw = e.yaw; mando.pitch = e.pitch; } partida.tick(e); }
function terminar(p: Partida): void { if (pantalla !== 'juego' || partida !== p) return; pantalla = 'fin'; mando.soltar(); sonido.callar(); lecciones.quitar(); hud.mostrar(false); const r = p.resumen(), n = anotar(progreso, r); guardar(); menus.verFin(p, n, apuntes, { cera: ceraDe(r), duelo: duelo ? compara({ gano: r.fin === 'gano', t: r.t, paso: r.paso, puntos: r.puntaje }, duelo) : null, enlace: () => enlace(p) }); }
/** Un oyente que falla no puede congelar el juego: se anota una vez y el cuadro sigue. */ const quejas = new Set<string>();
function cuida(f: () => void): void { try { f(); } catch (e) { const m = String((e as Error)?.stack ?? e); if (!quejas.has(m)) { quejas.add(m); console.error(e); } } }
function repartir(): void {
  for (const s of partida.vaciar()) {
    cuida(() => { vista.suceso(s); }); cuida(() => { hud.suceso(s, partida); }); cuida(() => { sonido.suceso(s, partida); }); cuida(() => { lecciones.suceso(s); });
    if (s.t === 'muerte') apuntar(s.d.k); else if (s.t === 'sello-abre') { const h = hojaNueva(progreso.cuaderno); if (apuntar(h)) hud.suelta(); }
    if (s.t === 'presagio' || s.t.startsWith('sello-') && 'yaw' in s.d) { mando.yaw = s.d.yaw; mando.pitch = 0; } if (s.t === 'jefe' || s.t === 'dia') presentar(partida); if (s.t === 'fin') { const p = partida; if (s.d.f === 'gano') setTimeout(terminar, 3600, p); else setTimeout(() => { if (partida === p) void apagar(() => { terminar(p); }); }, 450); }
  }
}
/** El último cuadro, guardado aparte mientras hay un menú encima. */
const foto = document.createElement('canvas'); foto.id = 'foto'; foto.hidden = true; lienzo.after(foto);
function cuadro(ahora: number): void {
  requestAnimationFrame(cuadro); const dt = Math.min(0.1, (ahora - ultimo) / 1000); vista.adaptar(ahora - ultimo); ultimo = ahora;
  if (pantalla === 'titulo' || pantalla === 'clase') { vista.orbitar(fondo, dt); return; }
  if (pantalla === 'oferta' || pantalla === 'pausa' || pantalla === 'fin') { if (++quieta > 3) return; } else quieta = 0; foto.hidden = true; // con un menú encima el castillo no se mueve: el último cuadro alcanza
  const cine = pantalla === 'juego' && vista.presentando, corre = pantalla === 'juego' && !congelada && !cine && !tapado(); vista.prisa = tapado(); if (cine) cuida(() => { sonido.actualizar(partida, 0); }); if (corre) { acumulado += dt; while (acumulado >= DT) { acumulado -= DT; if (!partida.oferta) paso(); } repartir(); if (!bot) cinta.graba(partida); actualizarDuelo(partida); cuida(() => { sonido.actualizar(partida, dt); }); cuida(() => { lecciones.actualizar(partida, dt); }); if (partida.oferta && pantalla === 'juego') { if (bot && !muestra) partida.elegir(bot.elige(partida)); else ofrecer(); } }
  fantasma?.actualizar(partida.t, partida.jugador.pos); vista.dibujar(partida, corre || cine ? dt : 0, corre ? acumulado / DT : 1, antes, mando.yaw, mando.pitch); if (quieta === 3) { foto.width = lienzo.width; foto.height = lienzo.height; foto.getContext('2d')!.drawImage(lienzo, 0, 0); foto.hidden = false; } if (cine && !vista.presentando) hud.cine(false); if (pantalla === 'juego' || pantalla === 'oferta') hud.actualizar(partida, dt, mando.yaw);
}
aplicar(); vista.empezar(fondo, false); menus.verTitulo(); addEventListener('hashchange', () => { void leerReto(); }); void leerReto(); hud.mostrar(false); requestAnimationFrame((t) => { cuadro(t); requestAnimationFrame(() => { void abrirTelon(); }); });

/** Depuración desde la consola. Todo pasa por la misma Partida que se juega. */
const depurar = {
  N, tramos: TODOS, vista, sonido, progreso, get partida(): Partida { return partida; },
  /** Empieza una partida: jugar('cazador', 42). */
  jugar(clase: ClaseId = 'cazador', semilla = 1, mas: Partial<Opciones> = {}): void { menus.semilla = semilla; poner(new Partida({ semilla, clase, ...mas })); mando.activo = true; },
  /** Un solo tramo aislado, sin reloj. */
  probar(id: string, clase: ClaseId = 'cazador', enemigos = false): void { const p = new Partida({ semilla: 1, clase, castillo: suelto(id), conEnemigos: enemigos }); p.conReloj = false; poner(p); mando.activo = true; },
  /** Salta al tramo i del castillo actual, o al primero con ese nombre. */
  ir(q: number | string): string { const c = typeof q === 'number' ? partida.castillo.tramos[q] : partida.castillo.tramos.find((t) => t.id === q); if (!c) return 'no está en este castillo'; const [a, b] = partida.lev.rutas[c.i][0].map((h) => h.p); depurar.mirar(a.x, a.y + 0.05, a.z, Math.atan2(b.x - a.x, b.z - a.z)); return c.id; },
  /** Pone el cuerpo en un punto, mirando hacia yaw y pitch. */
  mirar(x: number, y: number, z: number, yaw: number, pitch = 0): void { partida.jugador.lanzar({ x: 0, y: 0, z: 0 }); partida.jugador.pos = { x, y, z }; antes = { x, y, z }; mando.yaw = yaw; mando.pitch = pitch; },
  /** Avanza la simulación sin esperar cuadros. */
  avanzar(s: number): void { for (let i = 0; i < s / DT && !partida.fin; i++) { if (partida.oferta) partida.elegir(0); paso(); } repartir(); },
  congelar(si = true): void { congelada = si; }, bot(si = true, lento = false): void { bot = si ? new Bot(partida) : null; muestra = lento; },
  /** La carta que tomaría el bot. */
  carta(): number { return partida.oferta ? (bot ?? new Bot(partida)).elige(partida) : -1; },
  estado(): Record<string, unknown> { const j = partida.jugador, i = vista.r.info.render; return { pantalla, tramo: partida.castillo.tramos[partida.tramo].id, paso: partida.paso, pos: j.pos, vel: j.vel, suelo: j.enSuelo, vida: j.vida, reloj: partida.reloj, enemigos: partida.enemigos.map((e) => `${e.k}:${e.estado}`), fin: partida.fin, ms: vista.ms, escala: vista.escalaPix, dibujos: i.calls, triangulos: i.triangles }; },
};
declare global { interface Window { __ascenso: typeof depurar } }
window.__ascenso = depurar;
