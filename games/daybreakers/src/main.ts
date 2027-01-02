/// <reference types="vite/client" />
// Arranque y flujo: título → clase → castillo → resultados → otra vez.
// La simulación corre a 120 Hz fijos y no depende de los cuadros; render, HUD y oyentes solo leen.
import { Grupo, HABLA } from './grupo.ts';
import { limpia, sirve } from './sala.ts';
import { OFICIO } from './historia.ts';
import { Juntos } from './juntos.ts';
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
import { Laboratorio, type Espera } from './laboratorio.ts';
import { enPuerta } from './sim/laboratorio.ts';
import { quieto } from './sim/jugador.ts';
import { TALLA, type Clave } from './sim/enemigos.ts';
import { LIENZOS } from './sim/lienzos.ts';
import { curso, practica } from './sim/gira.ts';
import { Menus, NOMBRE } from './ui/menus.ts';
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
const presentar = (p: Partida): void => { const e = p.jefe?.en ?? p.final?.dia; if (!e) return; if ((bot && !muestra) || juntos) { plantar(e); return; } /* en grupo nadie espera a la cámara */ const corta = vistos.has(e.k); vistos.add(e.k); desde = performance.now(); vista.presentar(e, corta); hud.cine(true); };
const saltar = (): void => { if (vista.presentando && performance.now() - desde > 500) vista.presentar(null); };
const semillaNueva = (): number => Number(parametros.get('semilla')) || 1 + Math.floor(Math.random() * 99999);

/** El reto que trajo un enlace, el que se está jugando y su vela. */ let reto: Duelo | null = null, duelo: Duelo | null = null, fantasma: Fantasma | null = null, cinta = new Cinta();
/** Subir en grupo: quiénes están, la partida unida, y si se está en el laboratorio o subiendo. `tanda` cambia con cada sala: lo que llega de otra no vale. */
let grupo: Grupo | null = null, juntos: Juntos | null = null, fase: 'lab' | 'sube' | null = null, tanda = 0, reinoSala: LienzoId = 'taller', suben = new Set<number>(), listos = new Set<number>();
/** Hasta cuándo se espera a que carguen todos; el conteo de la puerta; si se cortó la señal; y el laboratorio que espera detrás de los resultados. */ let largada = 0, cuenta: number | null = null, cortada = false, espera: { tanda: number; reino: LienzoId } | null = null;
/** El doble de `espejo()`, para probar. */ let amigo: Companero | null = null, reflejo: { s: Socio; x: number; z: number } | null = null; const amigos = new Map<number, { c: Companero; s: Socio }>(); let tFaro = 0;
const cartel = document.querySelector<HTMLElement>('#juntos')!, par = new PanelPareja(document.querySelector<HTMLElement>('#hud')!); let aviso: { html: string; hasta: number } | null = null, cartelDe = '';
const avisa = (t: string, s = 3500): void => { aviso = { html: `<b>${t}</b>`, hasta: performance.now() + s }; };
const esClase = (x: unknown): x is ClaseId => typeof x === 'string' && Object.hasOwn(OFICIO, x), esReino = (x: unknown): x is LienzoId => (LIENZOS as readonly unknown[]).includes(x), entero = (x: unknown, a: number, b: number): x is number => Number.isInteger(x) && (x as number) >= a && (x as number) <= b;
const soltarAmigos = (): void => { for (const { c } of amigos.values()) c.soltar(); amigos.clear(); par.quitar(); };
function unir(p: Partida, gente: [number, ClaseId][], fila: boolean): void { const G = grupo!; juntos = new Juntos(p, { manda: (c, m, a) => { if (grupo === G) G.dile(c, m, a); } }, { yo: G.yo, gente, tanda, fila, clase: (id) => (fase === 'lab' || suben.has(id) ? G.gente.get(id) : undefined) }); escuchar(juntos); }
/** Lo que los demás hacen se ve, se oye desde donde están y se nota en su cuerpo. */
function escuchar(j: Juntos): void {
  const quien = (id: number): Socio | undefined => (juntos === j ? partida.socios.find((s) => s.id === id) : undefined); j.oidos = {
    hace: (t, d, de) => { const q = quien(de); if (!q) return; const s = { t, d }; if (t === 'ulti' && d.f === 'prepara') par.corte(q.clase.id); if (!document.hidden) cuida(() => { vista.ajeno(s, de); }); cuida(() => { sonido.suceso(s, partida, q.j.centro); }); amigos.get(de)?.c.gesto(t, d); if (t === 'rescoldo') avisa(`HAY QUE IR A LEVANTAR A ${NOMBRE[q.clase.id]}`, 4000); },
    senal: (p, k, de) => { const q = quien(de); if (!q) return; par.senal(p, k, q.clase.id, de); vista.senal(p, 0x7fe8ff); sonido.suceso({ t: 'senal', d: {} }, partida); }, saludo: (de) => { if (!quien(de)) return; par.saludo(de); amigos.get(de)?.c.gesto('saludo'); sonido.suceso({ t: 'senal', d: {} }, partida); }, carta: (_id, de) => { amigos.get(de)?.c.gesto('carta'); }, mote: (id, de) => { if (juntos === j) menus.moteAjeno(id, de); } };
}
function senalar(): void { const s = juntos?.senalar(); if (!s) return; lecciones.suceso({ t: 'senal', d: {} }); sonido.suceso({ t: 'senal', d: {} }, partida); if (s === 'saludo') return; par.senal(s.p, s.k, progreso.ultima.clase, -1); vista.senal(s.p, 0xffd66b); }
const soy = (): void => { grupo?.dile('fijo', { q: 'soy', clase: progreso.ultima.clase }); };
/** Antes de cambiar de sala: se cierra la pausa. Desde el título o los resultados no hay partida que mostrar, y eso lo cambia `poner`. */ const despejar = (): void => { if (pantalla === 'pausa' || pantalla === 'oferta') { menus.cerrar(); pantalla = 'juego'; } mando.tomar(); };
/** Quien abrió la sala saca al grupo del laboratorio. */
function subirGrupo(): void { if (!grupo?.manda || fase !== 'lab') return; const a = { tanda: ++tanda, semilla: semillaNueva(), dificultad: progreso.ultima.dificultad, suben: [0, ...grupo.gente.keys()] }; grupo.dile('fijo', { q: 'sube', ...a }); empezarGrupo(a); }
function empezarGrupo(a: { tanda: number; semilla: number; dificultad: number; suben: number[] }): void {
  const G = grupo!; fase = 'sube'; tanda = a.tanda; suben = new Set(a.suben); listos = new Set(); cuenta = null; espera = null; juntos = null; largada = performance.now() + 60000; despejar();
  void cargar(() => { if (grupo !== G || tanda !== a.tanda) return; salirLab(); museo?.cerrar(); museo = null; delDia = false; const u = progreso.ultima, p = new Partida({ mundos: true, don: true, semilla: a.semilla, clase: u.clase, arma: u.arma, kit: progreso.kits[u.clase], dificultad: a.dificultad, abiertas: progreso.mejoras, casa: progreso.casa }); poner(p); hud.mostrar(true); unir(p, a.suben.filter((id) => id !== G.yo && G.gente.has(id)).map((id) => [id, G.gente.get(id)!]), true); antes = copia(p.jugador.pos); }).then(() => { if (grupo !== G || tanda !== a.tanda) return; largada = performance.now() + 20000; if (G.manda) { listos.add(0); largar(); } else G.dile('fijo', { q: 'listo', tanda }); });
}
/** Cuando ya cargaron todos, arrancan a la vez. */
function largar(): void { if (!grupo?.manda || !largada || fase !== 'sube' || !listos.has(0) || [...grupo.gente.keys()].some((id) => suben.has(id) && !listos.has(id))) return; largada = 0; grupo.dile('fijo', { q: 'ya', tanda }); }
/** El grupo se junta en el laboratorio. Con `t` en -1 es una espera a solas: los demás ya están subiendo. */
function salaDeEspera(t: number, reino: LienzoId): void {
  const G = grupo!; fase = 'lab'; tanda = t; reinoSala = reino; espera = null; cuenta = null; largada = 0; juntos = null; despejar();
  void cargar(() => { if (grupo !== G || fase !== 'lab' || tanda !== t) return; museo?.cerrar(); museo = null; gira?.cerrar(); gira = null; salirLab(); lab = new Laboratorio(manosLab, undefined, reino); hud.mostrar(true); const p = partida.jugador.pos; colocar({ x: p.x + (Math.max(0, G.yo) % 4 - 1.5) * 2, y: p.y, z: p.z + 1 }, mando.yaw); });
}
/** Para el laboratorio: quiénes están y cuánto falta. Es null si se está solo. */
const enEspera = (): Espera | null => { const G = grupo; if (!G || fase !== 'lab') return null; return { codigo: G.codigo, manda: G.manda, tarde: tanda < 0, gente: [{ clase: progreso.ultima.clase, yo: true }, ...[...G.gente.values()].map((clase) => ({ clase, yo: false }))], enPuerta: (enPuerta(partida, partida.jugador.pos) ? 1 : 0) + partida.socios.filter((s) => enPuerta(partida, s.j.pos)).length, cuenta, subir: subirGrupo, copiar: async () => { try { await navigator.clipboard.writeText(`${direccion()}#sala=${G.codigo}`); return true; } catch { return false; } }, reino: (l) => { if (!G.manda) return; reinoSala = l; tanda++; G.dile('fijo', { q: 'lab', tanda, reino: l }); }, llamar: (k) => { G.dile('fijo', { q: 'llama', k }); } }; };
/** Con todos en la puerta del fondo, tres segundos y afuera. */
function puerta(dt: number): void { const S = enEspera(); if (!S || S.tarde || S.gente.length < 2 || S.enPuerta < S.gente.length) { cuenta = null; return; } cuenta = (cuenta ?? 3) - dt; if (cuenta <= 0) { cuenta = 0; subirGrupo(); } }
function oirGrupo(m: unknown, de: number): void {
  const G = grupo; if (!G || typeof m !== 'object' || m === null) return; const q = m as Record<string, unknown>;
  if (q.q === 'soy') { if (!esClase(q.clase)) return; const era = G.gente.get(de); G.gente.set(de, q.clase); if (era !== q.clase) juntos?.sale(de); if (!era) { avisa(`LLEGÓ ${NOMBRE[q.clase]}`, 2500); sonido.toque(true); } return; }
  if (G.manda) { if (q.q === 'listo') { if (q.tanda === tanda) { listos.add(de); largar(); if (!largada) G.dile('fijo', { q: 'ya', tanda }, de); } return; } if (q.q === 'llama') { if (lab && fase === 'lab' && typeof q.k === 'string' && Object.hasOwn(TALLA, q.k)) lab.llamar(q.k as Clave); return; } juntos?.oye(m, de); return; }
  if (de === 0) switch (q.q) {
    case 'hola': {
      if (q.v !== HABLA) { G.cierra(); adiosGrupo('version'); return; } if (!entero(q.yo, 1, 1e6) || !Array.isArray(q.gente) || !entero(q.tanda, 0, 1e9) || !esReino(q.reino)) return; G.yo = q.yo; G.gente.clear(); for (const x of q.gente.slice(0, 4)) if (Array.isArray(x) && entero(x[0], 0, 1e6) && x[0] !== G.yo && esClase(x[1])) G.gente.set(x[0], x[1]);
      const sigue = cortada && !!juntos && q.fase === fase && q.tanda === tanda; cortada = false; soy(); if (sigue) return; if (juntos && fase === 'sube') { quedarSolo(); G.cierra(); return; } salaDeEspera(q.fase === 'lab' ? q.tanda : -1, q.reino); return;
    }
    case 'lab': if (!entero(q.tanda, 0, 1e9) || !esReino(q.reino)) return; if (fase === 'sube' && partida.fin) espera = { tanda: q.tanda, reino: q.reino }; else salaDeEspera(q.tanda, q.reino); return;
    case 'sube': if (!entero(q.tanda, 0, 1e9) || !entero(q.semilla, 1, 1e9) || !entero(q.dificultad, 0, 3) || !Array.isArray(q.suben) || q.suben.length > 4 || !q.suben.every((x) => entero(x, 0, 1e6)) || !q.suben.includes(G.yo)) return; empezarGrupo({ tanda: q.tanda, semilla: q.semilla, dificultad: q.dificultad, suben: q.suben as number[] }); return;
    case 'ya': if (q.tanda === tanda) largada = 0; return;
  }
  juntos?.oye(m, de);
}
function armarGrupo(anfitrion: boolean): Grupo {
  soltarGrupo(); const G = new Grupo(anfitrion); grupo = G; G.alOir = (m, de) => { if (grupo === G) oirGrupo(m, de); };
  G.alAtar = (id) => { if (grupo !== G || !G.manda) return; if (!fase) salaDeEspera(++tanda, reinoSala); G.dile('fijo', { q: 'hola', v: HABLA, yo: id, gente: [[0, progreso.ultima.clase], ...[...G.gente].filter(([k]) => k !== id)], fase: fase ?? 'lab', tanda, reino: reinoSala }, id); };
  G.alSalir = (id) => { if (grupo !== G) return; juntos?.sale(id); listos.delete(id); largar(); avisa('SE FUE ALGUIEN DEL GRUPO'); }; G.alCortar = () => { cortada = true; }; G.alFallar = (f) => { if (grupo === G) adiosGrupo(f); }; return G;
}
function abrirSala(): void { const G = armarGrupo(true); menus.verJuntos({ paso: 'arma' }); G.alCodigo = (c) => { if (grupo !== G) return; if (c && !fase) salaDeEspera(++tanda, 'taller'); else if (!c && !fase) void enlazar(); else if (!c) avisa('LA SALA SE CERRÓ: YA NO ENTRA MÁS GENTE'); }; G.abrir(); }
function entrar(c: string): void { pantalla = 'clase'; const G = armarGrupo(false); menus.verJuntos({ paso: 'arma' }); G.entrar(c); }
/** Sin servidor de salas queda el enlace, para una sola persona. */
async function enlazar(): Promise<void> { const G = armarGrupo(true); menus.verJuntos({ paso: 'arma' }); const r = await G.enlazar(); if (grupo !== G) return; if (!r) { menus.verJuntos({ paso: 'roto' }); return; } menus.verJuntos({ paso: 'invita', texto: `${direccion()}#juntos=${r.punta}`, pega: (t) => r.acepta(t.replace(/^.*#respuesta=/, '')) }); }
function invitar(): void { pantalla = 'clase'; soltarGrupo(); menus.verJuntos({ paso: 'inicio', abre: abrirSala, entra: entrar, enlaza: () => { void enlazar(); } }); }
function acudir(c: string, conSala: boolean): void { pantalla = 'clase'; menus.verJuntos({ paso: 'llega', acepta: () => { if (conSala) { entrar(c); return; } const G = armarGrupo(false); menus.verJuntos({ paso: 'arma' }); void G.contestar(c).then((r) => { if (grupo === G) menus.verJuntos(r ? { paso: 'contesta', texto: r } : { paso: 'roto' }); }); } }); }
function soltarGrupo(): void { const G = grupo; grupo = null; juntos = null; fase = null; largada = 0; cuenta = null; cortada = false; espera = null; aviso = null; soltarAmigos(); cartel.hidden = true; G?.cierra(); }
/** Se terminó el grupo: la subida sigue sola, con la sala abierta para no dejar a nadie encerrado. */
function quedarSolo(): void { const p = partida, unida = !!juntos; grupo = null; juntos = null; fase = null; largada = 0; cuenta = null; cortada = false; espera = null; soltarAmigos(); if (!unida) return; p.socios = []; if (p.eco) { p.eco = null; p.jefe = null; for (const d of p.lev.puertas) d.solido.on = false; p.enemigos = []; if (!lab) p.director.entrar(p, p.tramo); } p.levantar(); avisa('EL GRUPO SE SEPARÓ', 4000); }
function adiosGrupo(f: string): void { const nada = !fase; quedarSolo(); if (nada && pantalla === 'clase') menus.verJuntos({ paso: 'roto', motivo: f }); else avisa(f === 'version' ? 'HAY VERSIONES DISTINTAS: TODOS TIENEN QUE RECARGAR' : 'EL GRUPO SE SEPARÓ', 4000); }
addEventListener('pagehide', () => { grupo?.cierra(); });
/** El cartel del medio: qué le falta al grupo o qué hay que hacer para que alguien se levante. Solo se escribe cuando cambia. */
function cartelGrupo(ahora: number): void {
  if (aviso && ahora > aviso.hasta) aviso = null; const p = partida, ayuda = p.socios.find((s) => s.roce > 0); let k = '', h = '', roce = 0;
  if (pantalla === 'juego') { if (cortada) h = '<b>SE CORTÓ LA SEÑAL · BUSCÁNDOLA DE NUEVO</b>'; else if (largada) h = '<b>ESPERANDO A TODO EL GRUPO</b>'; else if (p.caido && !p.fin) { k = 'caido'; roce = Math.min(1, p.roce); const l = p.socios.filter((s) => !s.caido).map((s) => Math.hypot(s.j.pos.x - p.jugador.pos.x, s.j.pos.y - p.jugador.pos.y, s.j.pos.z - p.jugador.pos.z)); h = `<b>${roce ? 'YA CASI' : 'SIN TIEMPO'}</b><span>${roce ? 'Falta un segundo' : l.length ? `Alguien del grupo tiene que quedarse al lado. La persona más cercana está a ${Math.round(Math.min(...l))} m` : 'No queda nadie en pie'}</span><u></u>`; } else if (ayuda) { k = 'ayuda'; h = '<b>LEVANTANDO · SIN ALEJARSE</b>'; } else if (aviso) h = aviso.html; }
  if (h + k !== cartelDe) { cartelDe = h + k; cartel.hidden = !h; cartel.className = k; cartel.innerHTML = h; } if (k === 'caido') cartel.style.setProperty('--roce', roce.toFixed(2));
}
/** Un cuerpo por persona, sus marcas y, sobre quien está en el piso, un faro que se ve de lejos. */
function dibujarGrupo(dt: number): void {
  const p = partida; for (const [id, a] of amigos) if (!p.socios.includes(a.s)) { a.c.soltar(); amigos.delete(id); } for (const s of p.socios) if (!amigos.has(s.id)) amigos.set(s.id, { s, c: new Companero(s, s.clase.id, vista.escena) }); if (!amigos.size && !juntos) return;
  tFaro -= dt; const faro = tFaro <= 0; if (faro) tFaro = 1.3; for (const { c, s } of amigos.values()) { c.actualizar(dt, vista.camara.position); if (faro && s.caido) vista.senal(s.j.centro, 0xffd51f); }
  if (pantalla === 'juego') par.actualizar(dt, p.jugador.ojo, [...amigos.values()].map(({ c, s }) => ({ id: s.id, clase: s.clase.id, p: c.lugar, reloj: s.reloj, caido: s.caido, roce: s.roce })), (q) => vista.proyecta(q), fase === 'sube');
}
function subirDuelo(): void { const d = reto!; delDia = false; poner(new Partida({ ...d.reglas, mundos: true, don: true, abiertas: progreso.mejoras }), d); }
async function leerReto(): Promise<void> { const v = /^#(juntos|sala)=(.+)$/.exec(location.hash); if (v) { history.replaceState(null, '', location.pathname + location.search); const c = v[1] === 'sala' ? limpia(v[2]) : v[2]; if ((pantalla === 'titulo' || pantalla === 'clase') && (v[1] !== 'sala' || sirve(c))) acudir(c, v[1] === 'sala'); return; } const m = /^#duelo=(.+)$/.exec(location.hash); if (!m) return; reto = await descifrar(m[1]); if (pantalla === 'titulo' || pantalla === 'clase') { if (pantalla === 'clase') { menus.alElegir('titulo'); } menus.verReto(reto); } }
/** El enlace para que otro suba este mismo castillo contra tu vela. */
async function enlace(p: Partida): Promise<string> { return `${direccion()}#duelo=${await cifrar(retar(p, cinta))}`; }
function poner(p: Partida, contra: Duelo | null = null): void { gira?.cerrar(); gira = null; soltarAmigos(); amigo?.soltar(); amigo = null; reflejo = null; juntos = null; fantasma?.soltar(); duelo = contra; fantasma = contra && new Fantasma(contra, vista.escena); empezarDuelo(contra); cinta = new Cinta(); partida = p; antes = copia(p.jugador.pos); acumulado = 0; mando.yaw = p.jugador.yaw; mando.pitch = 0; bot = null; vista.empezar(p); hud.empezar(p); lecciones.empezar(p); menus.cerrar(); ficha.quitar(); apuntes = []; pantalla = 'juego'; }
function jugarDia(): void { mando.tomar(); void cargar(subirDia); }
function jugar(): void { mando.tomar(); void cargar(subir); }
function subirDia(): void { const f = hoy(), d = diario(f); delDia = true; poner(new Partida({ mundos: true, semilla: d.semilla, clase: d.clase, arma: 0, dificultad: d.dificultad, juramentos: d.juramentos, diario: f, abiertas: progreso.mejoras })); }
function subir(): void { delDia = false; const u = progreso.ultima; guardar(); poner(new Partida({ mundos: true, don: true, semilla: menus.semilla, clase: u.clase, arma: u.arma, kit: progreso.kits[u.clase], dificultad: u.dificultad, infinito: u.infinito, presagio: u.presagio, juramentos: u.juramentos, abiertas: progreso.mejoras, record: u.infinito ? progreso.infinito[u.clase].altura : 0, casa: progreso.casa, ayuda: prestadas(progreso) })); }
/** Lleva las opciones a la imagen, el sonido y los controles, y las guarda. */
const calma = matchMedia('(prefers-reduced-motion: reduce)'); calma.addEventListener('change', () => { aplicar(); });
function aplicar(): void { const o = progreso.opciones; document.querySelector<HTMLElement>('#mira')!.style.transform = `scale(${o.mira})`; vista.calma = calma.matches; vista.ajustar({ fov: o.fov, sacudida: o.sacudida, destellos: o.destellos, calidad: o.calidad, retro: o.retro, impacto: o.impacto }); CONTORNO.on = o.contorno > 0; sonido.volumen(o); mando.sensibilidad = o.sensibilidad; const cuida = !ESCRITORIO && o.atajo > 0; if (mando.bloqueo !== cuida) { mando.bloqueo = cuida; if (mando.bloqueo) mando.cuidar(); else mando.descuidar(); } mando.invertir = o.invertir === 1; mando.poner(progreso.teclas); hud.teclas = progreso.teclas; quieta = 0; guardar(); }
function ofrecer(): void { pantalla = 'oferta'; mando.soltar(); menus.verOferta(partida.oferta!, partida); }
/** ROOM SERVICE: un paseo por todas las salas. Mientras está abierto no se anota, no se gana ni se pierde nada. */ let museo: Museo | null = null;
/** La gira de bienvenida. Tampoco anota nada, salvo lo aprendido. */ let gira: Guia | null = null; /** Qué se quería hacer cuando apareció la gira. */ let luego: 'elegir' | 'dia' | null = null;
function girar(): void {
  salirLab(); soltarGrupo(); delDia = false; mando.tomar(); void cargar(() => {
    const p = new Partida({ mundos: true, semilla: 1, clase: progreso.ultima.clase, castillo: curso(), conEnemigos: false, paseo: true }); p.conReloj = false; for (const a of p.lev.altares) a.usado = true; poner(p); lecciones.quitar();
    gira = new Guia(p, { mando, progreso, guardar, suena: () => { sonido.toque(true); }, colocar: (q, yaw) => { p.jugador.lanzar({ x: 0, y: 0, z: 0 }); p.jugador.pos = copia(q); antes = copia(q); mando.yaw = yaw; mando.pitch = 0; }, termina: () => { gira?.cerrar(); gira = null; if (!progreso.aprendido.includes('gira')) { progreso.aprendido.push('gira'); guardar(); } lab = new Laboratorio(manosLab, p); lab.decir('YA SABES RAYAR. ESTO QUEDA PARA TI'); } });
  });
}
/** El laboratorio: se llega al terminar el tutorial, desde el museo o desde el título. Nada de lo que pasa ahí se anota. */ let lab: Laboratorio | null = null;
const colocar = (q: V3, yaw: number): void => { partida.jugador.lanzar({ x: 0, y: 0, z: 0 }); partida.jugador.pos = copia(q); antes = copia(q); mando.yaw = yaw; mando.pitch = 0; };
const manosLab = { espera: enEspera, poner: (p: Partida) => { poner(p); lecciones.quitar(); if (!grupo || fase !== 'lab') return; const u = progreso.ultima, cambia = u.clase !== p.clase.id; u.clase = p.clase.id; u.arma = p.arma ?? 0; if (p.o.kit) progreso.kits[u.clase] = [...p.o.kit] as [number, number]; guardar(); unir(p, [], false); if (cambia) soy(); }, colocar, partida: () => partida, mando, progreso, tapar: (f: () => void) => { menus.cerrar(); pantalla = 'juego'; mando.tomar(); void cargar(f, 350); }, museo: () => { salirLab(); pasear(); } };
function salirLab(): void { lab?.cerrar(); lab = null; }
function alLab(): void { soltarGrupo(); delDia = false; mando.tomar(); void cargar(() => { museo?.cerrar(); museo = null; salirLab(); lab = new Laboratorio(manosLab); hud.mostrar(true); }); }
/** La práctica del personaje puesto: los mismos carteles del tutorial, adentro del laboratorio. */
function practicar(): void { const L = lab; if (!L) return; manosLab.tapar(() => { L.montar(false); const p = partida; gira = new Guia(p, { mando, progreso, guardar, suena: () => { sonido.toque(true); }, colocar, termina: () => { gira?.cerrar(); gira = null; L.decir('PRÁCTICA TERMINADA'); } }, practica(L.clase)); }); }
function pasear(): void {
  salirLab(); soltarGrupo(); delDia = false; mando.tomar(); void cargar(() => {
    museo = new Museo({ poner: (p) => { poner(p); lecciones.quitar(); hud.mostrar(false); }, colocar: (p, yaw, pitch = 0) => { partida.jugador.lanzar({ x: 0, y: 0, z: 0 }); partida.jugador.pos = copia(p); antes = copia(p); mando.yaw = yaw; mando.pitch = pitch; }, partida: () => partida, clase: () => progreso.ultima.clase, vista, mando, tapar: (f) => { void cargar(f, 350); }, lab: alLab, suena: (f) => { sonido.toque(f); } }); museo.hall();
  });
}
addEventListener('keydown', (e) => { if (gira && pantalla === 'juego' && !tapado() && !e.repeat) { if (e.code === 'Tab') gira.G.vio('mapa'); else if (e.code === 'Enter') { if (gira.G.paso?.lee) gira.G.vio('sigue'); else gira.saltear(); } } else if (lab && pantalla === 'juego' && !tapado() && !e.repeat && e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); pausar(); return; } if (museo && pantalla === 'juego' && !tapado()) museo.tecla(e); }, true);
addEventListener('mousedown', () => { if (pantalla !== 'juego' || tapado()) return; if (gira?.G.paso?.lee) gira.G.vio('sigue'); museo?.saludar(); }, true);
function titulo(): void { salirLab(); ficha.quitar(); museo?.cerrar(); museo = null; gira?.cerrar(); gira = null; soltarGrupo(); pantalla = 'titulo'; sonido.callar(); lecciones.quitar(); mando.soltar(); hud.mostrar(false); partida = fondo; vista.empezar(fondo, false); adelantar(); menus.verTitulo(); void respaldo?.sincroniza(); }
/** La nube, solo en el escritorio y si está configurada. Al traer algo, las opciones vuelven a aplicarse. */
const respaldo = ESCRITORIO?.nube ? new Copia(ESCRITORIO, progreso, () => { aplicar(); }, () => pantalla === 'titulo' || pantalla === 'fin') : null;
if (respaldo) { menus.nube = () => DICE[respaldo.estado]; respaldo.alCambiar = () => { menus.refrescaNube(); }; }
ESCRITORIO?.alActualizar((v) => { menus.nuevaVersion = v; });
function pausar(): void { if (pantalla !== 'juego' && pantalla !== 'oferta') return; museo?.dejar(); pantalla = 'pausa'; mando.soltar(); sonido.callar(); if (museo) menus.verMuseo(museo); else if (lab) menus.verLab(lab, practicar, enEspera); else if (gira) menus.verPausaGira(); else menus.verPausa(partida); }
menus.semilla = semillaNueva(); menus.hoy = hoy;
menus.alElegir = (o) => {
  if (menus.vista === 'fin' && (o === 'otra' || o === 'elegir' || o === 'titulo') && !grupo && anuncios.toca) { void anuncios.entre().then(() => { if (menus.vista === 'fin') menus.alElegir(o); }); return; }
  if (o === 'salir') { ESCRITORIO?.salir(); return; } if (o === 'pantalla') { ESCRITORIO?.pantalla(); return; }
  if (o === 'nube') { if (respaldo && respaldo.estado !== 'yendo') { if (respaldo.estado === 'fuera' || respaldo.estado === 'sin-compra') { respaldo.estado = 'yendo'; menus.refrescaNube(); void ESCRITORIO!.entra().then((si) => { if (si) void respaldo.sincroniza(); else { respaldo.estado = 'fuera'; menus.refrescaNube(); } }); } else void respaldo.sincroniza(); } return; }
  if (o === 'completa' || (DEMO && (o === 'dia' || o === 'subir-dia'))) { menus.verCompleta(); return; }
  if ((o === 'elegir' || o === 'dia') && !progreso.cuaderno.includes('prologo') && !progreso.aprendido.includes('gira')) { luego = o; menus.verMedida(true, () => { menus.verTitulo(); }); return; }
  if (o === 'gira') { girar(); return; } if (o === 'sin-gira') { if (!progreso.aprendido.includes('gira')) { progreso.aprendido.push('gira'); guardar(); } const q = luego; luego = null; if (gira || lab) titulo(); if (q) menus.alElegir(q); return; }
  if ((o === 'elegir' || o === 'dia') && !progreso.cuaderno.includes('prologo')) { progreso.cuaderno.push('prologo'); guardar(); menus.verPrologo(o); return; }
  if (o === 'lab') { alLab(); return; } if (o === 'museo') { pasear(); return; } if (o === 'museo-hall') { menus.cerrar(); pantalla = 'juego'; mando.tomar(); void cargar(() => { museo?.hall(); }, 350); return; }
  if (o === 'juntos') { invitar(); return; } if (o === 'otra' && grupo) { if (grupo.manda) { tanda++; grupo.dile('fijo', { q: 'lab', tanda, reino: reinoSala }); salaDeEspera(tanda, reinoSala); } else salaDeEspera(espera?.tanda ?? -1, espera?.reino ?? reinoSala); return; } if (o === 'elegir' && grupo) soltarGrupo();
  if (o === 'dia') { if (partida !== fondo) { partida = fondo; vista.empezar(fondo, false); } pantalla = 'clase'; menus.verDia(diario(hoy())); } else if (o === 'subir-dia') jugarDia(); else if (o === 'duelo') { if (!reto) return; if (!alcanza(reto.reglas)) { menus.verCompleta(reto.reglas.clase); return; } mando.tomar(); void cargar(subirDuelo); }
  else if (o === 'elegir') { menus.semilla = semillaNueva(); if (partida !== fondo) { partida = fondo; vista.empezar(fondo, false); } pantalla = 'clase'; menus.verClase(); } else if (o === 'jugar') jugar();
  else if (o === 'seguir') { menus.cerrar(); pantalla = 'juego'; if (partida.oferta) ofrecer(); else mando.tomar(); } else if (o === 'otra' && duelo) { mando.tomar(); void cargar(subirDuelo); } else if (o === 'otra' && delDia) jugarDia(); else if (o === 'otra') { menus.semilla = semillaNueva(); jugar(); } else titulo();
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
menus.alMejorar = (i) => { if (!partida.elegir(i)) return false; menus.cerrar(); pantalla = 'juego'; mando.tomar(); return true; }; menus.alCambiar = aplicar; menus.alTocar = (f) => { sonido.toque(f); }; menus.alCaer = () => { sonido.caeComic(); }; menus.alGirar = (q, r, k) => { sonido.maquina(q, r, k); };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { sonido.despertar(); }, true);
mando.alSoltar = () => { if (!panel.abierto) pausar(); };
/** Sin el ratón fijo no se juega: todo espera y se pide un clic. */ const pide = document.querySelector<HTMLElement>('#pide')!; let flojo = false;
/** La ficha de un reino nuevo: el juego espera a que se lea. */ const ficha = new Ficha(document.querySelector<HTMLElement>('#ficha')!);
function estrenarReino(l: LienzoId): void { if (bot || museo || gira || lab || juntos || partida.fin || !tocaFicha(progreso, l)) return; if (!progreso.visitados.includes(l)) { progreso.visitados.push(l); guardar(); } ficha.abrir(l, nombreTecla(progreso.teclas.prestado)); }
ficha.alCerrar = () => { mando.olvidar(); acumulado = 0; sonido.toque(true); };
for (const q of ['mousedown', 'keydown'] as const) addEventListener(q, (e) => { if (!ficha.abierta || pantalla !== 'juego' || flojo || tapado()) return; if ('code' in e && (e.repeat || !['Space', 'Enter', 'NumpadEnter'].includes(e.code))) return; if (ficha.toca()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); // ese clic es para leer, no para atacar
function vigilar(): void { ficha.ver(pantalla === 'juego' && !tapado()); const f = pantalla === 'juego' && mando.flojo; if (f !== flojo) flojo = f; const v = f && mando.pideClic && !tapado(); if (pide.hidden === v) pide.hidden = !v; }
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

function paso(): void { antes = copia(partida.jugador.pos); if (museo?.vuela) { museo.pasoLibre(DT); return; } const e = bot ? bot.piensa(partida) : juntos && (pantalla !== 'juego' || flojo) ? { ...quieto(), yaw: mando.yaw, pitch: mando.pitch } : mando.leer(); if (bot) { mando.yaw = e.yaw; mando.pitch = e.pitch; } partida.tick(e); gira?.tick(); }
function terminar(p: Partida): void { if (partida !== p || (pantalla !== 'juego' && !(juntos && pantalla === 'pausa'))) return; pantalla = 'fin'; mando.soltar(); sonido.callar(); lecciones.quitar(); hud.mostrar(false); const r = p.resumen(), n = anotar(progreso, r), m = ponerMote(p, progreso.motes), estreno = apodar(progreso, m.id); guardar(); void respaldo?.sincroniza(); juntos?.contarMote(m.id); menus.verFin(p, n, apuntes, { mote: m.id, estreno, cera: ceraDe(r), duelo: duelo ? compara({ gano: r.fin === 'gano', t: r.t, paso: r.paso, puntos: r.puntaje }, duelo) : null, enlace: () => enlace(p), grupo: juntos?.cuentas ? { gente: juntos.cuentas.de.map(([id, bajas]) => ({ id, bajas, clase: id === grupo?.yo ? p.clase.id : p.socios.find((q) => q.id === id)?.clase.id ?? 'cazador', mote: juntos!.motes.get(id) ?? '' })).sort((a, b) => Number(b.id === grupo?.yo) - Number(a.id === grupo?.yo)), duos: juntos.cuentas.duos } : undefined }); }
let suena = ''; /** Un oyente que falla no puede congelar el juego: se anota una vez y el cuadro sigue. */ const quejas = new Set<string>();
function cuida(f: () => void): void { try { f(); } catch (e) { const m = String((e as Error)?.stack ?? e); if (!quejas.has(m)) { quejas.add(m); console.error(e); } } }
/** Con la pestaña tapada el grupo sigue: de ese lado solo se atiende lo que cambia el lugar. */ const SIEMPRE = new Set(['portal', 'tramo', 'region', 'jefe', 'dia', 'jefe-muere', 'jefe-huye', 'piso', 'acto', 'encierro', 'sala-limpia', 'mejora', 'fin']);
function repartir(): void {
  const l = partida.vaciar(); if (juntos) { const J = juntos; cuida(() => { J.despues(l as never); }); }
  for (const s of l) {
    if (reflejo && GESTOS.has(s.t)) amigo?.gesto(s.t, limpio(s.d ?? {}) as Record<string, unknown>);
    if ((museo || gira || lab) && (s.t === 'region' || s.t === 'encierro' || s.t === 'fin')) continue; // de paseo no hay carteles ni finales
    if (!document.hidden || SIEMPRE.has(s.t)) { cuida(() => { vista.suceso(s); }); cuida(() => { hud.suceso(s, partida); }); } cuida(() => { sonido.suceso(s, partida); }); cuida(() => { if (gira) gira.suceso(s); else if (!lab) lecciones.suceso(s); });
    if (reflejo && s.t === 'ulti' && s.d.f === 'prepara') par.corte(partida.clase.id); if (reflejo && GESTOS.has(s.t)) amigo?.gesto(s.t, limpio(s.d ?? {}) as Record<string, unknown>);
    if (s.t === 'muerte') apuntar(s.d.k); else if (s.t === 'gato' && s.d.q === 'ronronea') apuntar('gato'); else if (s.t === 'ratero' && s.d.q === 'cae') apuntar('ratero'); else if (s.t === 'sello-abre') { const h = hojaNueva(progreso.cuaderno); if (apuntar(h)) hud.suelta(); }
    if (s.t === 'presagio' || s.t.startsWith('sello-') && 'yaw' in s.d) { mando.yaw = s.d.yaw; mando.pitch = 0; } if (s.t === 'portal') estrenarReino(s.d.a); if (s.t === 'jefe' || s.t === 'dia') presentar(partida); if (s.t === 'fin') { const p = partida; if (s.d.f === 'gano') setTimeout(terminar, 3600, p); else setTimeout(() => { if (partida === p) void apagar(TITULO_FIN[p.fin ?? 'murio'], () => { terminar(p); }); }, 450); }
  }
}
/** El último cuadro, guardado aparte mientras hay un menú encima. */
const foto = document.createElement('canvas'); foto.id = 'foto'; foto.hidden = true; lienzo.after(foto);
/** Hay un definitivo en escena: la interfaz se corre. */ let actua = false;
/** Hace correr el juego. A solas, un menú lo detiene; en grupo sigue siempre, aunque haya un menú o la pestaña esté tapada: los demás no esperan. */
function avanza(dt: number, ahora: number, cine: boolean): boolean {
  if (largada && ahora > largada) largada = 0; cartelGrupo(ahora); const corre = !congelada && (juntos ? (pantalla === 'juego' || pantalla === 'pausa') && !cortada && !largada : pantalla === 'juego' && !ficha.abierta && !cine && !flojo && !tapado() && !largada); if (!corre) return false;
  acumulado += dt; while (acumulado >= DT) { acumulado -= DT; if (!partida.oferta) paso(); } repartir(); if (grupo?.manda && fase === 'lab') puerta(dt); if (!bot) cinta.graba(partida); actualizarDuelo(partida); if (pantalla === 'juego') cuida(() => { sonido.actualizar(partida, dt); }); if (museo) { const M = museo; cuida(() => { M.cuadro(dt); }); } else if (gira || lab) { const g = gira, L = lab; cuida(() => { g?.cuadro(); L?.cuadro(dt); }); } else cuida(() => { lecciones.actualizar(partida, dt); }); if (partida.oferta && pantalla === 'juego') { if (bot && !muestra) partida.elegir(bot.elige(partida)); else ofrecer(); } return true;
}
/** Un reloj que no se duerme con la pestaña tapada. Solo hace falta en grupo: si quien manda mira otra cosa, los enemigos de todos se quedarían quietos. */
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' }))); w.onmessage = () => { if (!document.hidden || !juntos) return; const t = performance.now(), dt = Math.min(0.1, (t - ultimo) / 1000); ultimo = t; avanza(dt, t, false); }; } catch { /* sin ese reloj, en grupo hay que dejar la pestaña a la vista */ }
function cuadro(ahora: number): void {
  requestAnimationFrame(cuadro); if (vista.visible && !lienzo.classList.contains('va')) lienzo.classList.add('va'); const dt = Math.min(0.1, (ahora - ultimo) / 1000); if (quieta > 3) vista.descansa(); else vista.adaptar(ahora - ultimo); /* con un menú encima no se dibuja el juego: lo que tarde el menú no dice nada de la placa, y bajar la resolución por eso trababa justo al volver */ ultimo = ahora; vigilar();
  if (pantalla === 'titulo' || pantalla === 'clase') { foto.hidden = true; quieta = 0; vista.prisa = tapado(); vista.orbitar(vista.casa ? partida : fondo, dt, pantalla === 'titulo'); if (suena !== estampa.actual) { suena = estampa.actual; document.querySelectorAll('.titulo .l').forEach((e) => e.classList.toggle('va', e.classList.contains(`l-${suena}`))); document.querySelectorAll<HTMLElement>('.pd').forEach((e) => e.classList.toggle('va', e.dataset.m === suena)); } return; }
  const cine = pantalla === 'juego' && vista.presentando && !ficha.abierta, corre = avanza(dt, ahora, !!cine);
  if (pantalla === 'oferta' || pantalla === 'pausa' || pantalla === 'fin') { if (++quieta > 3) { if (pantalla === 'oferta' && menus.lista) vista.aprovecha(5); return; } } else quieta = 0; if (!foto.hidden) foto.hidden = true; // con un menú encima no se dibuja: el último cuadro alcanza
  vista.prisa = tapado(); if (cine) cuida(() => { sonido.actualizar(partida, 0); });
  if (reflejo) { const p = leerPose(JSON.parse(JSON.stringify(posar(partida)))); if (p) { p.p.x += reflejo.x; p.p.z += reflejo.z; reflejo.s.poner(p); } }
  amigo?.actualizar(corre ? dt : 0, vista.camara.position); dibujarGrupo(corre ? dt : 0); fantasma?.actualizar(partida.t, partida.jugador.pos); vista.dibujar(partida, corre || cine ? dt : 0, corre ? acumulado / DT : 1, antes, mando.yaw, mando.pitch); if (quieta === 3) { foto.width = lienzo.width; foto.height = lienzo.height; foto.getContext('2d')!.drawImage(lienzo, 0, 0); foto.hidden = false; } if (cine && !vista.presentando) hud.cine(false); { const c = pantalla === 'juego' && !!partida.cine; if (c !== actua) { actua = c; hud.cine(c || vista.presentando); } } if (!museo && (pantalla === 'juego' || pantalla === 'oferta')) hud.actualizar(partida, dt, mando.yaw);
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
  cortar(): void { grupo?.corta(); }, atado: (): boolean => !!grupo?.atado && !!juntos, get grupo(): Grupo | null { return grupo; }, abrirSala, entrar, subirGrupo, congelar(si = true): void { congelada = si; }, bot(si = true, lento = false): void { bot = si ? new Bot(partida) : null; muestra = lento; },
  /** La carta que tomaría el bot. */
  carta(): number { return partida.oferta ? (bot ?? new Bot(partida)).elige(partida) : -1; },
  estado(): Record<string, unknown> { const j = partida.jugador, i = vista.r.info.render; return { pantalla, tramo: partida.castillo.tramos[partida.tramo].id, paso: partida.paso, pos: j.pos, vel: j.vel, suelo: j.enSuelo, vida: j.vida, reloj: partida.reloj, enemigos: partida.enemigos.map((e) => `${e.k}:${e.estado}`), fin: partida.fin, ms: vista.ms, escala: vista.escalaPix, dibujos: i.calls, triangulos: i.triangles }; },
};
declare global { interface Window { __daybreakers: typeof depurar } }
window.__daybreakers = depurar;
/* solo con el servidor de desarrollo: las notas del museo se copian a notas.local.json, para leerlas sin pedirlas */
if (import.meta.hot) { const manda = (): void => { try { const n: unknown = JSON.parse(localStorage.getItem('daybreakers-notas') ?? '[]'); if (Array.isArray(n) && n.length) import.meta.hot!.send('daybreakers:notas', n); } catch { /* sin notas */ } }; manda(); setInterval(manda, 15000); }
