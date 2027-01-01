/// <reference types="vite/client" />
// Arranque y flujo: título → clase → castillo → resultados → otra vez.
// La simulación corre a 120 Hz fijos y no depende de los cuadros; render, HUD y oyentes solo leen.
import { Hilo } from './red.ts';
import { OFICIO } from './historia.ts';
import { Juntos } from './juntos.ts';
import { codigo, Sala } from './sala.ts';
import { Companero } from './render/companero.ts';
import { Socio } from './sim/pareja.ts';
import { GESTOS, leerPose, limpio, posar } from './sim/replica.ts';
import { PanelPareja } from './ui/pareja.ts';
import { Mando, nombreTecla } from './entrada.ts';
import { APUNTES, HOJAS, hojaNueva, TITULO_FIN } from './historia.ts';
import { Vista } from './render/escena.ts';
import { CONTORNO } from './render/figuras.ts';
import { Bot } from './sim/bot.ts';
import type { Enemigo } from './sim/enemigos.ts';
import { suelto } from './sim/castillo.ts';
import { abrir, anotar, apodar, prestadas, tocaFicha } from './progreso.ts';
import { Anuncios, anunciante } from './anuncios.ts';
import { DEMO, acotar, alcanza } from './edicion.ts';
import { Copia, DICE, ESCRITORIO, direccion, disco } from './escritorio.ts';
import { Ficha } from './ui/reino.ts';
import { Sonido } from './sonido.ts';
import { icono, traerIconos } from './ui/iconos.ts';
import { Lecciones } from './ui/lecciones.ts';
import * as estampa from './render/estampa.ts';
import type { LienzoId } from './sim/lienzos.ts';
import { CLASES, type ClaseId } from './sim/clases.ts';
import { diario } from './sim/juramentos.ts';
import { N } from './sim/numeros.ts';
import { DT, Partida, type Opciones } from './sim/partida.ts';
import { ponerMote } from './sim/motes.ts';
import { copia, type V3 } from './sim/vec.ts';
import { TODOS, templar } from './sim/tramos.ts';
import { Hud } from './ui/hud.ts';
import { Guia } from './gira.ts';
import { Museo } from './museo.ts';
import { Laboratorio } from './laboratorio.ts';
import { curso, practica } from './sim/gira.ts';
import { Menus } from './ui/menus.ts';
import { apagar, cargar, detras, estrenar, tapado } from './ui/telon.ts';
import { Cinta, cifrar, compara, descifrar, retar, type Duelo } from './duelo.ts';
import { Fantasma } from './render/fantasma.ts';
import { ceraDe } from './sim/casa.ts';
import { actualizarDuelo, empezarDuelo } from './ui/duelo.ts';
import { Panel } from './ui/panel.ts';

type Pantalla = 'titulo' | 'clase' | 'juego' | 'oferta' | 'pausa' | 'fin';
/** Corre un trabajo largo de a ratos, para que la página nunca se quede dura. */
const turnar = async (g: Generator<void, void>): Promise<void> => { let t = performance.now(); while (!g.next().done) if (performance.now() - t > 12) { await new Promise((r) => { setTimeout(r); }); t = performance.now(); } };
const { p: progreso, guardar } = abrir(() => disco()), sonido = new Sonido(), anuncios = new Anuncios(anunciante()); acotar(progreso);
/** Sin WebGL2 no hay juego: se dice qué pasa en vez de dejar el telón girando para siempre. */
function arranca<T>(f: () => T): T { try { return f(); } catch (e) { const p = document.createElement('p'); p.className = 'sin-placa'; p.setAttribute('role', 'alert'); p.textContent = 'Esta computadora no pudo encender los gráficos 3D (WebGL2). Hay que actualizar los controladores de la placa de video y volver a abrir el juego. El progreso está guardado.'; document.body.append(p); throw e; } }
const lienzo = document.querySelector<HTMLCanvasElement>('#juego')!, vista = arranca(() => new Vista(lienzo)), mando = new Mando(lienzo), hud = new Hud(), menus = new Menus(document.querySelector('#menu')!, progreso), panel = new Panel(document.querySelector('#panel')!);
const lecciones = new Lecciones(document.querySelector('#leccion')!, progreso.aprendido, (l) => `${icono(l.icono)}<span>${l.icono === 'mapa' ? '<kbd>Tab</kbd>' : l.teclas.map((t) => `<kbd${l.sosten ? ' class="sosten"' : ''}>${nombreTecla(progreso.teclas[t])}</kbd>`).join('')}</span>`); lecciones.alAprender = guardar;
await turnar(templar());
hud.proyecta = (p) => vista.proyecta(p);
const parametros = new URLSearchParams(location.search), /** El castillo de la portada; `?fondo=` prueba otro. */ fondo = new Partida({ semilla: Number(parametros.get('fondo')) || 8, clase: 'cazador', conEnemigos: false });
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
/** Subir de a dos: el hilo, quién manda, la partida unida y si el otro está con un menú encima. */
let hilo: Hilo | null = null, juntos: Juntos | null = null, amigo: Companero | null = null, reflejo: { s: Socio; x: number; z: number } | null = null, manda = false, ajena = false, oido = 0, acuerdo: { semilla: number; dificultad: number; otro: ClaseId } | null = null; const cartel = document.querySelector<HTMLElement>('#juntos')!, par = new PanelPareja(document.querySelector<HTMLElement>('#hud')!);
const esClase = (x: unknown): x is ClaseId => typeof x === 'string' && Object.hasOwn(OFICIO, x), avisar = (m: unknown): void => { hilo?.manda('fijo', m); };
function subirJuntos(): void { const a = acuerdo!, u = progreso.ultima; delDia = false; const p = new Partida({ mundos: true, don: true, semilla: a.semilla, clase: u.clase, arma: u.arma, kit: progreso.kits[u.clase], dificultad: a.dificultad, abiertas: progreso.mejoras, casa: progreso.casa }); poner(p); juntos = new Juntos(p, { manda: (c, m) => { hilo?.manda(c, m); } }, manda, a.otro); antes = copia(p.jugador.pos); amigo = new Companero(p.socio!, a.otro, vista.escena); par.empezar(a.otro); escuchar(juntos, a.otro); avisar({ q: 'espera', on: false }); }
/** Lo que el otro hace se ve, se oye desde donde está y se nota en su cuerpo. */
function escuchar(j: Juntos, otro: ClaseId): void {
  const vivo = (): boolean => juntos === j && !!partida.socio; j.oidos = {
    hace: (t, d) => { if (!vivo()) return; const s = { t, d }; if (t === 'ulti' && d.f === 'prepara') par.corte(otro); cuida(() => { vista.ajeno(s); }); cuida(() => { sonido.suceso(s, partida, partida.socio!.j.centro); }); amigo?.gesto(t, d); },
    senal: (p, k) => { if (!vivo()) return; par.senal(p, k, otro, false); vista.senal(p, 0x7fe8ff); sonido.suceso({ t: 'senal', d: {} }, partida); }, saludo: () => { if (!vivo()) return; par.saludo(); amigo?.gesto('saludo'); sonido.suceso({ t: 'senal', d: {} }, partida); }, carta: (id) => { if (vivo()) { hud.llevo(otro, id); amigo?.gesto('carta'); } }, mote: (id) => { if (juntos === j) menus.moteAjeno(id); } };
}
function senalar(): void { const s = juntos?.senalar(); if (!s) return; lecciones.suceso({ t: 'senal', d: {} }); sonido.suceso({ t: 'senal', d: {} }, partida); if (s === 'saludo') return; par.senal(s.p, s.k, progreso.ultima.clase, true); vista.senal(s.p, 0xffd66b); }
function empezarJuntos(): void { ajena = true; oido = performance.now(); mando.tomar(); void cargar(subirJuntos); }
function proponer(): void { acuerdo = { semilla: semillaNueva(), dificultad: progreso.ultima.dificultad, otro: acuerdo?.otro ?? 'cazador' }; avisar({ q: 'hola', clase: progreso.ultima.clase, semilla: acuerdo.semilla, dificultad: acuerdo.dificultad }); }
function oir(m: unknown): void {
  oido = performance.now(); if (typeof m !== 'object' || m === null) return; const q = m as { q?: unknown; clase?: unknown; semilla?: unknown; dificultad?: unknown; on?: unknown };
  if (q.q === 'late') return; if (q.q === 'adios') { sala?.cierra(); sala = null; hilo?.cierra(); return; } if (q.q === 'espera') { ajena = q.on === true; return; } if (q.q === 'otra') { if (manda && pantalla === 'fin') proponer(); return; }
  if (q.q !== 'hola') { juntos?.oye(m); return; } if (!esClase(q.clase)) return;
  if (manda) { if (!acuerdo) return; acuerdo.otro = q.clase; empezarJuntos(); return; }
  if (!Number.isInteger(q.semilla) || (q.semilla as number) < 1 || (q.semilla as number) > 1e9 || ![0, 1, 2, 3].includes(q.dificultad as number)) return; acuerdo = { semilla: q.semilla as number, dificultad: q.dificultad as number, otro: q.clase }; avisar({ q: 'hola', clase: progreso.ultima.clase }); empezarJuntos();
}
/** Se fue el otro: la subida sigue sola, con la sala abierta para no dejar a nadie encerrado. */
function quedarSolo(): void { hilo = null; sala?.cierra(); sala = null; remienda = 0; par.quitar(); ajena = false; acuerdo = null; amigo?.soltar(); amigo = null; if (juntos) { juntos = null; const p = partida; p.socio = null; if (p.eco) { p.eco = null; p.jefe = null; for (const d of p.lev.puertas) d.solido.on = false; p.enemigos = []; p.director.entrar(p, p.tramo); } cartel.innerHTML = '<b>LA OTRA PERSONA SE FUE</b>'; cartel.hidden = false; setTimeout(() => { if (!juntos) cartel.hidden = true; }, 3500); } else if (pantalla === 'clase') menus.verJuntos({ paso: 'roto' }); }
/** Un latido por segundo: así un menú abierto no parece un abandono, y una pestaña cerrada sí. */
setInterval(() => { if (!hilo?.vivo) return; avisar({ q: 'late' }); if (oido && performance.now() - oido > 12000) hilo.cierra(); }, 1000); addEventListener('pagehide', () => { avisar({ q: 'adios' }); sala?.cierra(); hilo?.cierra(); });
/** La sala de cuatro letras y, si el hilo se cortó en plena subida, hasta cuándo se intenta atarlo de nuevo. */
let sala: Sala | null = null, remienda = 0; const REMIENDA = 25000;
/** Se cortó: si están jugando y la sala sigue, el reloj espera mientras se ata otro hilo. Si no vuelve, se sigue a solas. */
function cortado(h: Hilo): void {
  if (hilo !== h) return; if (!juntos || !sala || partida.fin) { quedarSolo(); return; }
  if (!remienda) { remienda = performance.now() + REMIENDA; ajena = true; setTimeout(() => { if (remienda && performance.now() >= remienda - 50) quedarSolo(); }, REMIENDA); } if (manda) void tender(); else sala.manda('volvi', '');
}
/** El anfitrión arma un hilo nuevo y manda la punta por la sala. */
async function tender(): Promise<void> { const s = sala; if (!s) return; const h = atar(), c = await h.invita().catch(() => null); if (hilo === h && sala === s && c) s.manda('punta', c); }
function atar(): Hilo { const v = hilo; if (v) { v.cae = () => {}; v.cierra(); } const h = new Hilo(); hilo = h; h.oye = oir; h.cae = () => { cortado(h); }; h.lista = () => { oido = performance.now(); if (juntos) { remienda = 0; ajena = pantalla !== 'juego' && pantalla !== 'fin' ? ajena : false; juntos.reanuda(); avisar({ q: 'espera', on: pantalla === 'pausa' || pantalla === 'oferta' }); } else if (manda) proponer(); }; return h; }
function abrirSala(c: string, crea: boolean): Sala {
  const s = new Sala(c, crea); sala = s; s.oye = (m) => { if (sala !== s) return; if (m.k === 'punta' && !manda) { const h = atar(); void h.contesta(m.c).then((r) => { if (r && hilo === h) s.manda('cabo', r); }); } else if (m.k === 'cabo' && manda) void hilo?.acepta(m.c); else if (m.k === 'volvi' && manda && juntos && !hilo?.vivo) void tender(); };
  s.llega = () => { if (sala === s && manda && !hilo?.vivo) { if (!juntos) menus.verJuntos({ paso: 'arma' }); void tender(); } }; return s;
}
/** Con las cuatro letras que pasó el otro. */
function entrar(c: string): void { pantalla = 'clase'; soltarHilo(); manda = false; menus.verJuntos({ paso: 'arma' }); const s = abrirSala(c, false); s.falla = (f) => { if (sala !== s) return; sala = null; if (!juntos) menus.verJuntos({ paso: 'roto', motivo: f }); }; s.abre(); setTimeout(() => { if (sala === s && !hilo?.vivo && !juntos) { soltarHilo(); menus.verJuntos({ paso: 'roto' }); } }, 20000); }
function soltarHilo(): void { sala?.cierra(); sala = null; remienda = 0; const h = hilo; hilo = null; juntos = null; acuerdo = null; ajena = false; par.quitar(); amigo?.soltar(); amigo = null; cartel.hidden = true; if (h) { h.cae = () => {}; h.cierra(); } }
function nuevoHilo(anfitrion: boolean): Hilo { soltarHilo(); manda = anfitrion; const h = new Hilo(); hilo = h; h.oye = oir; h.cae = () => { cortado(h); }; h.lista = () => { oido = performance.now(); if (manda) proponer(); }; return h; }
async function invitar(): Promise<void> { pantalla = 'clase'; menus.verJuntos({ paso: 'arma' }); const h = nuevoHilo(true), c = await h.invita().catch(() => null); if (hilo !== h) return; if (!c) { menus.verJuntos({ paso: 'roto' }); return; } const s = abrirSala(codigo(), true); s.lista = () => { if (sala === s) menus.ponerCodigo(s.codigo); }; s.falla = () => { if (sala === s) { sala = null; menus.ponerCodigo(''); } }; s.abre(); menus.verJuntos({ paso: 'invita', entra: entrar, texto: `${direccion()}#juntos=${c}`, pega: (r) => h.acepta(r.replace(/^.*#respuesta=/, '')) }); }
async function acudir(c: string): Promise<void> { pantalla = 'clase'; menus.verJuntos({ paso: 'llega', acepta: () => { menus.verJuntos({ paso: 'arma' }); const h = nuevoHilo(false); void h.contesta(c).then((r) => { if (hilo === h) menus.verJuntos(r ? { paso: 'contesta', texto: r } : { paso: 'roto' }); }); } }); }
function subirDuelo(): void { const d = reto!; delDia = false; poner(new Partida({ ...d.reglas, mundos: true, don: true, abiertas: progreso.mejoras }), d); }
async function leerReto(): Promise<void> { const v = /^#juntos=(.+)$/.exec(location.hash); if (v) { history.replaceState(null, '', location.pathname + location.search); if (pantalla === 'titulo' || pantalla === 'clase') void acudir(v[1]); return; } const m = /^#duelo=(.+)$/.exec(location.hash); if (!m) return; reto = await descifrar(m[1]); if (pantalla === 'titulo' || pantalla === 'clase') { if (pantalla === 'clase') { menus.alElegir('titulo'); } menus.verReto(reto); } }
/** El enlace para que otro suba este mismo castillo contra tu vela. */
async function enlace(p: Partida): Promise<string> { return `${direccion()}#duelo=${await cifrar(retar(p, cinta))}`; }
function poner(p: Partida, contra: Duelo | null = null): void { gira?.cerrar(); gira = null; par.quitar(); amigo?.soltar(); amigo = null; reflejo = null; juntos = null; fantasma?.soltar(); duelo = contra; fantasma = contra && new Fantasma(contra, vista.escena); empezarDuelo(contra); cinta = new Cinta(); partida = p; antes = copia(p.jugador.pos); acumulado = 0; mando.yaw = p.jugador.yaw; mando.pitch = 0; bot = null; vista.empezar(p); hud.empezar(p); lecciones.empezar(p); menus.cerrar(); ficha.quitar(); apuntes = []; pantalla = 'juego'; }
function jugarDia(): void { mando.tomar(); void cargar(subirDia); }
function jugar(): void { mando.tomar(); void cargar(subir); }
function subirDia(): void { const f = hoy(), d = diario(f); delDia = true; poner(new Partida({ mundos: true, semilla: d.semilla, clase: d.clase, arma: 0, dificultad: d.dificultad, juramentos: d.juramentos, diario: f, abiertas: progreso.mejoras })); }
function subir(): void { delDia = false; const u = progreso.ultima; guardar(); poner(new Partida({ mundos: true, don: true, semilla: menus.semilla, clase: u.clase, arma: u.arma, kit: progreso.kits[u.clase], dificultad: u.dificultad, infinito: u.infinito, presagio: u.presagio, juramentos: u.juramentos, abiertas: progreso.mejoras, record: u.infinito ? progreso.infinito[u.clase].altura : 0, casa: progreso.casa, ayuda: prestadas(progreso) })); }
/** Lleva las opciones a la imagen, el sonido y los controles, y las guarda. */
const calma = matchMedia('(prefers-reduced-motion: reduce)'); calma.addEventListener('change', () => { aplicar(); });
function aplicar(): void { const o = progreso.opciones; document.querySelector<HTMLElement>('#mira')!.style.transform = `scale(${o.mira})`; vista.calma = calma.matches; vista.ajustar({ fov: o.fov, sacudida: o.sacudida, destellos: o.destellos, calidad: o.calidad, retro: o.retro, impacto: o.impacto }); CONTORNO.on = o.contorno > 0; sonido.volumen(o); mando.sensibilidad = o.sensibilidad; const cuida = !ESCRITORIO && o.atajo > 0; if (mando.bloqueo !== cuida) { mando.bloqueo = cuida; if (mando.bloqueo) mando.cuidar(); else mando.descuidar(); } mando.invertir = o.invertir === 1; mando.poner(progreso.teclas); hud.teclas = progreso.teclas; quieta = 0; guardar(); }
function ofrecer(): void { avisar({ q: 'espera', on: true }); pantalla = 'oferta'; mando.soltar(); menus.verOferta(partida.oferta!, partida); }
/** ROOM SERVICE: un paseo por todas las salas. Mientras está abierto no se anota, no se gana ni se pierde nada. */ let museo: Museo | null = null;
/** La gira de bienvenida. Tampoco anota nada, salvo lo aprendido. */ let gira: Guia | null = null; /** Qué se quería hacer cuando apareció la gira. */ let luego: 'elegir' | 'dia' | null = null;
function girar(): void {
  salirLab(); soltarHilo(); delDia = false; mando.tomar(); void cargar(() => {
    const p = new Partida({ mundos: true, semilla: 1, clase: progreso.ultima.clase, castillo: curso(), conEnemigos: false, paseo: true }); p.conReloj = false; for (const a of p.lev.altares) a.usado = true; poner(p); lecciones.quitar();
    gira = new Guia(p, { mando, progreso, guardar, suena: () => { sonido.toque(true); }, colocar: (q, yaw) => { p.jugador.lanzar({ x: 0, y: 0, z: 0 }); p.jugador.pos = copia(q); antes = copia(q); mando.yaw = yaw; mando.pitch = 0; }, termina: () => { gira?.cerrar(); gira = null; if (!progreso.aprendido.includes('gira')) { progreso.aprendido.push('gira'); guardar(); } lab = new Laboratorio(manosLab, p); lab.decir('YA SABES RAYAR. ESTO QUEDA PARA TI'); } });
  });
}
/** El laboratorio: se llega al terminar el tutorial, desde el museo o desde el título. Nada de lo que pasa ahí se anota. */ let lab: Laboratorio | null = null;
const colocar = (q: V3, yaw: number): void => { partida.jugador.lanzar({ x: 0, y: 0, z: 0 }); partida.jugador.pos = copia(q); antes = copia(q); mando.yaw = yaw; mando.pitch = 0; };
const manosLab = { poner: (p: Partida) => { poner(p); lecciones.quitar(); }, colocar, partida: () => partida, mando, progreso, tapar: (f: () => void) => { menus.cerrar(); pantalla = 'juego'; mando.tomar(); void cargar(f, 350); }, museo: () => { salirLab(); pasear(); } };
function salirLab(): void { lab?.cerrar(); lab = null; }
function alLab(): void { soltarHilo(); delDia = false; mando.tomar(); void cargar(() => { museo?.cerrar(); museo = null; salirLab(); lab = new Laboratorio(manosLab); hud.mostrar(true); }); }
/** La práctica del personaje puesto: los mismos carteles del tutorial, adentro del laboratorio. */
function practicar(): void { const L = lab; if (!L) return; manosLab.tapar(() => { L.montar(false); const p = partida; gira = new Guia(p, { mando, progreso, guardar, suena: () => { sonido.toque(true); }, colocar, termina: () => { gira?.cerrar(); gira = null; L.decir('PRÁCTICA TERMINADA'); } }, practica(L.clase)); }); }
function pasear(): void {
  salirLab(); soltarHilo(); delDia = false; mando.tomar(); void cargar(() => {
    museo = new Museo({ poner: (p) => { poner(p); lecciones.quitar(); hud.mostrar(false); }, colocar: (p, yaw, pitch = 0) => { partida.jugador.lanzar({ x: 0, y: 0, z: 0 }); partida.jugador.pos = copia(p); antes = copia(p); mando.yaw = yaw; mando.pitch = pitch; }, partida: () => partida, clase: () => progreso.ultima.clase, vista, mando, tapar: (f) => { void cargar(f, 350); }, lab: alLab, suena: (f) => { sonido.toque(f); } }); museo.hall();
  });
}
addEventListener('keydown', (e) => { if (gira && pantalla === 'juego' && !tapado() && !e.repeat) { if (e.code === 'Tab') gira.G.vio('mapa'); else if (e.code === 'Enter') { if (gira.G.paso?.lee) gira.G.vio('sigue'); else gira.saltear(); } } else if (lab && pantalla === 'juego' && !tapado() && !e.repeat && e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); pausar(); return; } if (museo && pantalla === 'juego' && !tapado()) museo.tecla(e); }, true);
addEventListener('mousedown', () => { if (pantalla !== 'juego' || tapado()) return; if (gira?.G.paso?.lee) gira.G.vio('sigue'); museo?.saludar(); }, true);
function titulo(): void { salirLab(); ficha.quitar(); museo?.cerrar(); museo = null; gira?.cerrar(); gira = null; soltarHilo(); pantalla = 'titulo'; sonido.callar(); lecciones.quitar(); mando.soltar(); hud.mostrar(false); partida = fondo; vista.empezar(fondo, false); adelantar(); menus.verTitulo(); void respaldo?.sincroniza(); }
/** La nube, solo en el escritorio y si está configurada. Al traer algo, las opciones vuelven a aplicarse. */
const respaldo = ESCRITORIO?.nube ? new Copia(ESCRITORIO, progreso, () => { aplicar(); }, () => pantalla === 'titulo' || pantalla === 'fin') : null;
if (respaldo) { menus.nube = () => DICE[respaldo.estado]; respaldo.alCambiar = () => { menus.refrescaNube(); }; }
ESCRITORIO?.alActualizar((v) => { menus.nuevaVersion = v; });
function pausar(): void { if (pantalla !== 'juego' && pantalla !== 'oferta') return; museo?.dejar(); avisar({ q: 'espera', on: true }); pantalla = 'pausa'; mando.soltar(); sonido.callar(); if (museo) menus.verMuseo(museo); else if (lab) menus.verLab(lab, practicar); else if (gira) menus.verPausaGira(); else menus.verPausa(partida); }
menus.semilla = semillaNueva(); menus.hoy = hoy;
menus.alElegir = (o) => {
  if (menus.vista === 'fin' && (o === 'otra' || o === 'elegir' || o === 'titulo') && !hilo && anuncios.toca) { void anuncios.entre().then(() => { if (menus.vista === 'fin') menus.alElegir(o); }); return; }
  if (o === 'salir') { ESCRITORIO?.salir(); return; } if (o === 'pantalla') { ESCRITORIO?.pantalla(); return; }
  if (o === 'nube') { if (respaldo && respaldo.estado !== 'yendo') { if (respaldo.estado === 'fuera' || respaldo.estado === 'sin-compra') { respaldo.estado = 'yendo'; menus.refrescaNube(); void ESCRITORIO!.entra().then((si) => { if (si) void respaldo.sincroniza(); else { respaldo.estado = 'fuera'; menus.refrescaNube(); } }); } else void respaldo.sincroniza(); } return; }
  if (o === 'completa' || (DEMO && (o === 'dia' || o === 'subir-dia'))) { menus.verCompleta(); return; }
  if ((o === 'elegir' || o === 'dia') && !progreso.cuaderno.includes('prologo') && !progreso.aprendido.includes('gira')) { luego = o; menus.verMedida(true, () => { menus.verTitulo(); }); return; }
  if (o === 'gira') { girar(); return; } if (o === 'sin-gira') { if (!progreso.aprendido.includes('gira')) { progreso.aprendido.push('gira'); guardar(); } const q = luego; luego = null; if (gira || lab) titulo(); if (q) menus.alElegir(q); return; }
  if ((o === 'elegir' || o === 'dia') && !progreso.cuaderno.includes('prologo')) { progreso.cuaderno.push('prologo'); guardar(); menus.verPrologo(o); return; }
  if (o === 'lab') { alLab(); return; } if (o === 'museo') { pasear(); return; } if (o === 'museo-hall') { menus.cerrar(); pantalla = 'juego'; mando.tomar(); void cargar(() => { museo?.hall(); }, 350); return; }
  if (o === 'juntos') { void invitar(); return; } if (o === 'otra' && hilo) { if (manda) proponer(); else avisar({ q: 'otra' }); return; }
  if (o === 'dia') { if (partida !== fondo) { partida = fondo; vista.empezar(fondo, false); } pantalla = 'clase'; menus.verDia(diario(hoy())); } else if (o === 'subir-dia') jugarDia(); else if (o === 'duelo') { if (!reto) return; if (!alcanza(reto.reglas)) { menus.verCompleta(reto.reglas.clase); return; } mando.tomar(); void cargar(subirDuelo); }
  else if (o === 'elegir') { menus.semilla = semillaNueva(); if (partida !== fondo) { partida = fondo; vista.empezar(fondo, false); } pantalla = 'clase'; menus.verClase(); } else if (o === 'jugar') jugar();
  else if (o === 'seguir') { menus.cerrar(); pantalla = 'juego'; if (partida.oferta) ofrecer(); else { mando.tomar(); avisar({ q: 'espera', on: !!ficha.abierta }); } } else if (o === 'otra' && duelo) { mando.tomar(); void cargar(subirDuelo); } else if (o === 'otra' && delDia) jugarDia(); else if (o === 'otra') { menus.semilla = semillaNueva(); jugar(); } else titulo();
};
/** El reino de cada personaje: sala, mundo y desde dónde se lo mira mientras se lo elige. */
const CASA: Record<ClaseId | 'cuaderno', [string, LienzoId, number]> = { cazador: ['zigurat', 'sol', 0.1], artillera: ['loma', 'maqueta', 0.06], pendulo: ['mercado', 'damero', 0.06], hilandera: ['aldea', 'cuento', 0.06], veladora: ['islas', 'medianoche', 0.08], cuaderno: ['galeon', 'crepusculo', 0.2] };
let enCasa: keyof typeof CASA | null = null; /** Lo que se levanta tarda: si se pasa rápido por varios personajes, solo se levanta el reino del último. */ let mudanza = 0;
const reinos = new Map<keyof typeof CASA, Partida>(); function reino(c: keyof typeof CASA): Partida { let p = reinos.get(c); if (!p) { const [s, l] = CASA[c]; reinos.set(c, (p = new Partida({ lienzo: l, semilla: 1, clase: c === 'cuaderno' ? 'cazador' : c, castillo: suelto(s), conEnemigos: false }))); p.conReloj = false; } return p; }
/** Mientras se mira el menú se levantan los demás reinos, primero el del último personaje. */ function adelantar(): void { if (innerWidth <= innerHeight) return; const u = progreso.ultima.clase, l = [u, ...CLASES.filter((c) => c !== u)]; vista.adelantar([...l, 'cuaderno' as const].map((c) => () => reino(c)), l.map((c) => [c, c === u ? progreso.ultima.arma : 0, progreso.kits[c][0]])); }
function alReino(c: keyof typeof CASA): void { const i = CASA[c][2]; enCasa = c; partida = reino(c); vista.mudarse(partida, partida.jugador.pos, partida.jugador.yaw, i); }
function acasa(c: ClaseId): void { clearTimeout(mudanza); if (enCasa === c && vista.casa) return; const va = (): void => { if (pantalla !== 'clase') return; alReino(c); vista.vitrina(c, menus.arma, 0, true, progreso.kits[c][0]); }; if (vista.casa && !vista.tiene(reino(c))) mudanza = window.setTimeout(va, 160); else va(); }
menus.alLucir = (c, a, corre) => { cuida(() => { if (pantalla === 'clase' && innerWidth > innerHeight) acasa(c); }); /* si el fondo falla, el menú sigue */ vista.vitrina(c, a, corre, true, progreso.kits[c][0]); }; menus.alMostrar = (k) => { if ((k || menus.vista === 'cuaderno') && innerWidth > innerHeight && pantalla !== 'juego') { if (enCasa !== 'cuaderno' || !vista.casa) alReino('cuaderno'); } else if (pantalla === 'titulo' && vista.casa) { enCasa = null; partida = fondo; vista.empezar(fondo, false); } vista.vitrina(null); vista.mostrar(k); };
/** Lo que se anotó en el cuaderno durante la subida; los resultados lo cuentan. */ let apuntes: string[] = [];
function apuntar(k: string | null): boolean { if (bot || !k || !APUNTES.has(k) || progreso.cuaderno.includes(k)) return false; progreso.cuaderno.push(k); apuntes.push(k); guardar(); return true; }
menus.alMejorar = (i) => { if (!partida.elegir(i)) return false; avisar({ q: 'espera', on: false }); menus.cerrar(); pantalla = 'juego'; mando.tomar(); return true; }; menus.alCambiar = aplicar; menus.alTocar = (f) => { sonido.toque(f); }; menus.alCaer = () => { sonido.caeComic(); }; menus.alGirar = (q, r, k) => { sonido.maquina(q, r, k); };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { sonido.despertar(); }, true);
mando.alSoltar = () => { if (!panel.abierto) pausar(); };
/** Sin el ratón fijo no se juega: todo espera y se pide un clic. */ const pide = document.querySelector<HTMLElement>('#pide')!; let flojo = false;
/** La ficha de un reino nuevo: el juego espera a que se lea. */ const ficha = new Ficha(document.querySelector<HTMLElement>('#ficha')!);
function estrenarReino(l: LienzoId): void { if (bot || museo || gira || lab || partida.fin || !tocaFicha(progreso, l)) return; if (!progreso.visitados.includes(l)) { progreso.visitados.push(l); guardar(); } ficha.abrir(l, nombreTecla(progreso.teclas.prestado)); avisar({ q: 'espera', on: true }); }
ficha.alCerrar = () => { mando.olvidar(); acumulado = 0; avisar({ q: 'espera', on: false }); sonido.toque(true); };
for (const q of ['mousedown', 'keydown'] as const) addEventListener(q, (e) => { if (!ficha.abierta || pantalla !== 'juego' || flojo || tapado()) return; if ('code' in e && (e.repeat || !['Space', 'Enter', 'NumpadEnter'].includes(e.code))) return; if (ficha.toca()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); // ese clic es para leer, no para atacar
function vigilar(): void { ficha.ver(pantalla === 'juego' && !tapado()); const f = pantalla === 'juego' && mando.flojo; if (f !== flojo) { flojo = f; if (pantalla === 'juego') avisar({ q: 'espera', on: f || !!ficha.abierta }); } const v = f && mando.pideClic && !tapado(); if (pide.hidden === v) pide.hidden = !v; }
vista.alPlantar = plantar; vista.alRugir = (e) => { sonido.suceso({ t: 'ruge', d: { k: e.k, p: e.centro } }, partida); }; vista.alCaer = (p, agua) => { sonido.cae(p, agua, partida); }; addEventListener('pointerdown', saltar); addEventListener('keydown', (e) => { if (!e.repeat && ['Space', 'Enter'].includes(e.code)) saltar(); });
addEventListener('resize', () => { vista.medir(); quieta = 0; });
addEventListener('keydown', (e) => {
  if (juntos && pantalla === 'juego' && !e.repeat && e.code === mando.teclas.senal) { e.preventDefault(); senalar(); return; }
  if (e.code === 'F1') { e.preventDefault(); panel.alternar(); if (pantalla === 'juego') { if (panel.abierto) mando.soltar(); else mando.tomar(); } }
  else if (e.code === 'Tab' && pantalla === 'juego') { e.preventDefault(); if (!e.repeat) hud.mapaVer(true); } else if (e.code === 'Escape' && (pantalla === 'juego' || pantalla === 'oferta')) pausar();
});
/** Último resguardo contra un Ctrl+W: fuera de la pantalla completa, el navegador pregunta antes de cerrar. */
addEventListener('beforeunload', (e) => { if (!ESCRITORIO && progreso.opciones.atajo && pantalla !== 'titulo' && pantalla !== 'fin' && !bot) { e.preventDefault(); if (mando.conCtrl) menus.avisoCtrl = true; } });
addEventListener('keyup', (e) => { if (e.code === 'Tab') hud.mapaVer(false); });

function paso(): void { antes = copia(partida.jugador.pos); if (museo?.vuela) { museo.pasoLibre(DT); return; } const e = bot ? bot.piensa(partida) : mando.leer(); if (bot) { mando.yaw = e.yaw; mando.pitch = e.pitch; } partida.tick(e); gira?.tick(); }
function terminar(p: Partida): void { if (pantalla !== 'juego' || partida !== p) return; pantalla = 'fin'; mando.soltar(); sonido.callar(); lecciones.quitar(); hud.mostrar(false); const r = p.resumen(), n = anotar(progreso, r), m = ponerMote(p, progreso.motes), estreno = apodar(progreso, m.id); guardar(); void respaldo?.sincroniza(); juntos?.contarMote(m.id); menus.verFin(p, n, apuntes, { mote: m.id, estreno, cera: ceraDe(r), duelo: duelo ? compara({ gano: r.fin === 'gano', t: r.t, paso: r.paso, puntos: r.puntaje }, duelo) : null, enlace: () => enlace(p), dos: juntos?.cuentas ? { yo: p.clase.id, el: acuerdo!.otro, ...juntos.cuentas, mote: juntos.suMote } : undefined }); }
let suena = ''; /** Un oyente que falla no puede congelar el juego: se anota una vez y el cuadro sigue. */ const quejas = new Set<string>();
function cuida(f: () => void): void { try { f(); } catch (e) { const m = String((e as Error)?.stack ?? e); if (!quejas.has(m)) { quejas.add(m); console.error(e); } } }
function repartir(): void {
  const l = partida.vaciar(); if (juntos) { const J = juntos; cuida(() => { J.despues(l as never); }); }
  for (const s of l) {
    if (reflejo && s.t === 'ulti' && s.d.f === 'prepara') par.corte(partida.clase.id); if (reflejo && GESTOS.has(s.t)) amigo?.gesto(s.t, limpio(s.d ?? {}) as Record<string, unknown>);
    if ((museo || gira || lab) && (s.t === 'region' || s.t === 'encierro' || s.t === 'fin')) continue; // de paseo no hay carteles ni finales
    cuida(() => { vista.suceso(s); }); cuida(() => { hud.suceso(s, partida); }); cuida(() => { sonido.suceso(s, partida); }); cuida(() => { if (gira) gira.suceso(s); else if (!lab) lecciones.suceso(s); });
    if (s.t === 'muerte') apuntar(s.d.k); else if (s.t === 'gato' && s.d.q === 'ronronea') apuntar('gato'); else if (s.t === 'ratero' && s.d.q === 'cae') apuntar('ratero'); else if (s.t === 'sello-abre') { const h = hojaNueva(progreso.cuaderno); if (apuntar(h)) hud.suelta(); }
    if (s.t === 'presagio' || s.t.startsWith('sello-') && 'yaw' in s.d) { mando.yaw = s.d.yaw; mando.pitch = 0; } if (s.t === 'portal') estrenarReino(s.d.a); if (s.t === 'jefe' || s.t === 'dia') presentar(partida); if (s.t === 'fin') { const p = partida; if (s.d.f === 'gano') setTimeout(terminar, 3600, p); else setTimeout(() => { if (partida === p) void apagar(TITULO_FIN[p.fin ?? 'murio'], () => { terminar(p); }); }, 450); }
  }
}
/** Hay un definitivo en escena: la interfaz se corre. */ let actua = false;
/** El último cuadro, guardado aparte mientras hay un menú encima. */
const foto = document.createElement('canvas'); foto.id = 'foto'; foto.hidden = true; lienzo.after(foto);
function cuadro(ahora: number): void {
  requestAnimationFrame(cuadro); if (vista.visible && !lienzo.classList.contains('va')) lienzo.classList.add('va'); const dt = Math.min(0.1, (ahora - ultimo) / 1000); vista.adaptar(ahora - ultimo); ultimo = ahora; vigilar();
  if (pantalla === 'titulo' || pantalla === 'clase') { foto.hidden = true; quieta = 0; vista.prisa = tapado(); vista.orbitar(vista.casa ? partida : fondo, dt, pantalla === 'titulo'); if (suena !== estampa.actual) { suena = estampa.actual; document.querySelectorAll('.titulo .l').forEach((e) => e.classList.toggle('va', e.classList.contains(`l-${suena}`))); document.querySelectorAll<HTMLElement>('.pd').forEach((e) => e.classList.toggle('va', e.dataset.m === suena)); } return; }
  if (pantalla === 'oferta' || pantalla === 'pausa' || pantalla === 'fin') { if (++quieta > 3) return; } else quieta = 0; if (!foto.hidden) foto.hidden = true; // con un menú encima el castillo no se mueve: el último cuadro alcanza
  const cine = pantalla === 'juego' && vista.presentando && !ficha.abierta, corre = pantalla === 'juego' && !ficha.abierta && !congelada && !cine && !flojo && !tapado() && !(hilo && ajena && !partida.fin && !(partida.t < 0.1 && partida.debe) /* los regalos de la puerta se eligen a la vez */); if (hilo && juntos) { const brasa = partida.rescoldo > 0; cartel.classList.toggle('brasa', brasa); const lejos = ahora - oido > 2500; cartel.hidden = !(ajena || lejos || brasa) || pantalla !== 'juego'; if (!cartel.hidden) { const m = brasa ? `SIN TINTA · HAY QUE JUNTARSE · ${Math.max(0, Math.ceil(partida.rescoldo))}` : remienda ? 'SE CORTÓ LA SEÑAL · BUSCÁNDOLA DE NUEVO' : ajena ? 'ESPERANDO A LA OTRA PERSONA' : 'LA OTRA PERSONA NO RESPONDE'; if (cartel.textContent !== m) cartel.innerHTML = `<b>${m}</b>`; } } vista.prisa = tapado(); if (cine) cuida(() => { sonido.actualizar(partida, 0); }); if (corre) { acumulado += dt; while (acumulado >= DT) { acumulado -= DT; if (!partida.oferta) paso(); } repartir(); if (!bot) cinta.graba(partida); actualizarDuelo(partida); cuida(() => { sonido.actualizar(partida, dt); }); if (museo) { const M = museo; cuida(() => { M.cuadro(dt); }); } else if (gira || lab) { const g = gira, L = lab; cuida(() => { g?.cuadro(); L?.cuadro(dt); }); } else cuida(() => { lecciones.actualizar(partida, dt); }); if (partida.oferta && pantalla === 'juego') { if (bot && !muestra) partida.elegir(bot.elige(partida)); else ofrecer(); } }
  if (reflejo) { const p = leerPose(JSON.parse(JSON.stringify(posar(partida)))); if (p) { p.p.x += reflejo.x; p.p.z += reflejo.z; reflejo.s.poner(p); } }
  amigo?.actualizar(corre ? dt : 0, vista.camara.position); if (amigo && !reflejo && pantalla === 'juego') par.actualizar(dt, partida.jugador.ojo, amigo.lugar, (p) => vista.proyecta(p)); fantasma?.actualizar(partida.t, partida.jugador.pos); vista.dibujar(partida, corre || cine ? dt : 0, corre ? acumulado / DT : 1, antes, mando.yaw, mando.pitch); if (quieta === 3) { foto.width = lienzo.width; foto.height = lienzo.height; foto.getContext('2d')!.drawImage(lienzo, 0, 0); foto.hidden = false; } if (cine && !vista.presentando) hud.cine(false); { const c = pantalla === 'juego' && !!partida.cine; if (c !== actua) { actua = c; hud.cine(c || vista.presentando); } } if (!museo && (pantalla === 'juego' || pantalla === 'oferta')) hud.actualizar(partida, dt, mando.yaw);
}
aplicar(); traerIconos(); vista.empezar(fondo, false); adelantar(); menus.verTitulo(); addEventListener('hashchange', () => { void leerReto(); }); void leerReto(); hud.mostrar(false); detras.listo = () => (pantalla === 'juego' ? vista.lista : vista.visible); requestAnimationFrame((t) => { cuadro(t); requestAnimationFrame(() => { void estrenar().then(() => { ESCRITORIO?.listo(); }); }); });

/** Depuración desde la consola. Todo pasa por la misma Partida que se juega. */
const depurar = {
  N, tramos: TODOS, vista, sonido, progreso, get partida(): Partida { return partida; },
  /** Empieza una partida: jugar('cazador', 42). */
  jugar(clase: ClaseId = 'cazador', semilla = 1, mas: Partial<Opciones> = {}): void { menus.semilla = semilla; poner(new Partida({ mundos: true, semilla, clase, ...mas })); mando.activo = true; },
  /** Un solo tramo aislado, sin reloj. */
  probar(id: string, clase: ClaseId = 'cazador', enemigos = false, lienzo?: LienzoId): void { const p = new Partida({ lienzo, semilla: 1, clase, castillo: suelto(id), conEnemigos: enemigos }); p.conReloj = false; poner(p); mando.activo = true; },
  /** Salta al tramo i del castillo actual, o al primero con ese nombre. */
  ir(q: number | string): string { const c = typeof q === 'number' ? partida.castillo.tramos[q] : partida.castillo.tramos.find((t) => t.id === q); if (!c) return 'no está en este palacio'; const [a, b] = partida.lev.rutas[c.i][0].map((h) => h.p); depurar.mirar(a.x, a.y + 0.05, a.z, Math.atan2(b.x - a.x, b.z - a.z)); return c.id; },
  /** Pone el cuerpo en un punto, mirando hacia yaw y pitch. */
  mirar(x: number, y: number, z: number, yaw: number, pitch = 0): void { partida.jugador.lanzar({ x: 0, y: 0, z: 0 }); partida.jugador.pos = { x, y, z }; antes = { x, y, z }; mando.yaw = yaw; mando.pitch = pitch; },
  /** Avanza la simulación sin esperar cuadros. */
  avanzar(s: number): void { for (let i = 0; i < s / DT && !partida.fin; i++) { if (partida.oferta) partida.elegir(0); paso(); } repartir(); },
  get museo(): Museo | null { return museo; }, pasear, girar, alLab, practicar, get lab(): Laboratorio | null { return lab; }, get gira(): Guia | null { return gira; },
  estampa, /** Juega sin tener fijo el ratón. */ activar(): void { mando.libre = mando.activo = true; },
  /** Un doble a `d` metros que repite lo que se hace, por el mismo camino que lo de la otra persona: para ver las animaciones de a dos sin otra máquina. */
  espejo(d = 5, clase: ClaseId = partida.clase.id): void { amigo?.soltar(); const j = partida.jugador, s = new Socio(clase, j.pos); reflejo = { s, x: Math.sin(mando.yaw) * d, z: Math.cos(mando.yaw) * d }; amigo = new Companero(s, clase, vista.escena); },
  /** Un definitivo ya, con quien esté enfrente; sin nadie, pone cuatro. */
  definitivo(): void { const j = partida.jugador; if (!partida.rivales.length) for (const [x, z] of [[-4, 9], [3, 11], [0, 15], [7, 8]]) { const s = Math.sin(mando.yaw), c = Math.cos(mando.yaw); partida.nacer('enjambre', { x: j.pos.x + x * c + z * s, y: j.pos.y, z: j.pos.z - x * s + z * c }).estado = 'sigue'; } partida.estilo.carga = 1; j.pulso.final = true; },
  cortar(): void { hilo?.cierra(); }, atado: (): boolean => !!hilo?.vivo && !!juntos, congelar(si = true): void { congelada = si; }, bot(si = true, lento = false): void { bot = si ? new Bot(partida) : null; muestra = lento; },
  /** La carta que tomaría el bot. */
  carta(): number { return partida.oferta ? (bot ?? new Bot(partida)).elige(partida) : -1; },
  estado(): Record<string, unknown> { const j = partida.jugador, i = vista.r.info.render; return { pantalla, tramo: partida.castillo.tramos[partida.tramo].id, paso: partida.paso, pos: j.pos, vel: j.vel, suelo: j.enSuelo, vida: j.vida, reloj: partida.reloj, enemigos: partida.enemigos.map((e) => `${e.k}:${e.estado}`), fin: partida.fin, ms: vista.ms, escala: vista.escalaPix, dibujos: i.calls, triangulos: i.triangles }; },
};
declare global { interface Window { __daybreakers: typeof depurar } }
window.__daybreakers = depurar;
/* solo con el servidor de desarrollo: las notas del museo se copian a notas.local.json, para leerlas sin pedirlas */
if (import.meta.hot) { const manda = (): void => { try { const n: unknown = JSON.parse(localStorage.getItem('daybreakers-notas') ?? '[]'); if (Array.isArray(n) && n.length) import.meta.hot!.send('daybreakers:notas', n); } catch { /* sin notas */ } }; manda(); setInterval(manda, 15000); }
