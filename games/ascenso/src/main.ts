// Arranque y flujo: título → clase → castillo → resultados → otra vez.
// La simulación corre a 120 Hz fijos y no depende de los cuadros; render, HUD y oyentes solo leen.
import { Mando } from './entrada.ts';
import { Vista } from './render/escena.ts';
import { Bot } from './sim/bot.ts';
import { suelto } from './sim/castillo.ts';
import type { ClaseId } from './sim/clases.ts';
import { N } from './sim/numeros.ts';
import { DT, Partida, type Sucedido } from './sim/partida.ts';
import { copia, type V3 } from './sim/vec.ts';
import { TODOS } from './sim/tramos.ts';
import { Hud } from './ui/hud.ts';
import { Menus } from './ui/menus.ts';
import { Panel } from './ui/panel.ts';

type Pantalla = 'titulo' | 'clase' | 'juego' | 'pausa' | 'fin';
const lienzo = document.querySelector<HTMLCanvasElement>('#juego')!, vista = new Vista(lienzo), mando = new Mando(lienzo), hud = new Hud(), menus = new Menus(document.querySelector('#menu')!), panel = new Panel(document.querySelector('#panel')!);
/** Quien quiera enterarse de lo que pasa (sonido, logros, progreso) se suma acá. */
export const oyentes: ((s: Sucedido, g: Partida) => void)[] = [];
const fondo = new Partida({ semilla: 7, clase: 'cazador', conEnemigos: false }), parametros = new URLSearchParams(location.search);
let pantalla: Pantalla = 'titulo', partida = fondo, acumulado = 0, antes: V3 = copia(partida.jugador.pos), bot: Bot | null = null, ultimo = performance.now(), congelada = false;
const semillaNueva = (): number => Number(parametros.get('semilla')) || 1 + Math.floor(Math.random() * 99999);

function poner(p: Partida): void { partida = p; antes = copia(p.jugador.pos); acumulado = 0; mando.yaw = p.jugador.yaw; mando.pitch = 0; bot = null; vista.empezar(p); hud.empezar(p); menus.cerrar(); pantalla = 'juego'; }
function jugar(clase: ClaseId): void { poner(new Partida({ semilla: menus.semilla, clase })); mando.tomar(); }
function titulo(): void { pantalla = 'titulo'; mando.soltar(); hud.mostrar(false); partida = fondo; vista.empezar(fondo, false); menus.verTitulo(); }
function pausar(): void { if (pantalla !== 'juego') return; pantalla = 'pausa'; mando.soltar(); menus.verPausa(); }
menus.semilla = semillaNueva();
menus.alElegir = (o) => {
  if (o === 'elegir') { menus.semilla = semillaNueva(); if (partida !== fondo) { partida = fondo; vista.empezar(fondo, false); } pantalla = 'clase'; menus.verClase(); } else if (o === 'jugar') jugar(menus.clase);
  else if (o === 'seguir') { menus.cerrar(); pantalla = 'juego'; mando.tomar(); } else if (o === 'otra') { menus.semilla = semillaNueva(); jugar(partida.clase.id); } else titulo();
};
mando.alSoltar = () => { if (!panel.abierto) pausar(); };
lienzo.addEventListener('click', () => { if (pantalla === 'juego' && !document.pointerLockElement && !panel.abierto) mando.tomar(); });
addEventListener('resize', () => { vista.medir(); });
addEventListener('keydown', (e) => {
  if (e.code === 'F1') { e.preventDefault(); panel.alternar(); if (pantalla === 'juego') { if (panel.abierto) mando.soltar(); else mando.tomar(); } }
  else if (e.code === 'Tab' && pantalla === 'juego') { e.preventDefault(); if (!e.repeat) hud.mapaVer(true); } else if (e.code === 'Escape' && pantalla === 'juego' && !document.pointerLockElement) pausar();
});
addEventListener('keyup', (e) => { if (e.code === 'Tab') hud.mapaVer(false); });

function paso(): void { antes = copia(partida.jugador.pos); const e = bot ? bot.piensa(partida) : mando.leer(); if (bot) { mando.yaw = e.yaw; mando.pitch = e.pitch; } partida.tick(e); }
function terminar(p: Partida): void { if (pantalla !== 'juego' || partida !== p) return; pantalla = 'fin'; mando.soltar(); hud.mostrar(false); menus.verFin(p); }
function repartir(): void {
  for (const s of partida.vaciar()) {
    vista.suceso(s); hud.suceso(s, partida); for (const o of oyentes) o(s, partida);
    if (s.t === 'caida') { mando.yaw = s.d.yaw; mando.pitch = 0; } if (s.t === 'fin') setTimeout(terminar, s.d.f === 'gano' ? 2200 : 1300, partida);
  }
}
function cuadro(ahora: number): void {
  requestAnimationFrame(cuadro); const dt = Math.min(0.1, (ahora - ultimo) / 1000); vista.adaptar(ahora - ultimo); ultimo = ahora;
  if (pantalla === 'titulo' || pantalla === 'clase') { vista.orbitar(fondo, dt); return; }
  const corre = pantalla === 'juego' && !congelada; if (corre) { acumulado += dt; while (acumulado >= DT) { acumulado -= DT; paso(); } repartir(); }
  vista.dibujar(partida, corre ? dt : 0, corre ? acumulado / DT : 1, antes, mando.yaw, mando.pitch); if (pantalla === 'juego') hud.actualizar(partida, dt, mando.yaw);
}
vista.empezar(fondo, false); menus.verTitulo(); hud.mostrar(false); requestAnimationFrame(cuadro);

/** Depuración desde la consola. Todo pasa por la misma Partida que se juega. */
const depurar = {
  N, tramos: TODOS, vista, get partida(): Partida { return partida; },
  /** Empieza una partida: jugar('cazador', 42). */
  jugar(clase: ClaseId = 'cazador', semilla = 1): void { menus.semilla = semilla; poner(new Partida({ semilla, clase })); mando.activo = true; },
  /** Un solo tramo aislado, sin reloj. */
  probar(id: string, clase: ClaseId = 'cazador', enemigos = false): void { const p = new Partida({ semilla: 1, clase, castillo: suelto(id), conEnemigos: enemigos }); p.conReloj = false; poner(p); mando.activo = true; },
  /** Salta al tramo i del castillo actual, o al primero con ese nombre. */
  ir(q: number | string): string { const c = typeof q === 'number' ? partida.castillo.tramos[q] : partida.castillo.tramos.find((t) => t.id === q); if (!c) return 'no está en este castillo'; const [a, b] = partida.lev.rutas[c.i][0].map((h) => h.p); depurar.mirar(a.x, a.y + 0.05, a.z, Math.atan2(b.x - a.x, b.z - a.z)); return c.id; },
  /** Pone el cuerpo en un punto, mirando hacia yaw y pitch. */
  mirar(x: number, y: number, z: number, yaw: number, pitch = 0): void { partida.jugador.lanzar({ x: 0, y: 0, z: 0 }); partida.jugador.pos = { x, y, z }; antes = { x, y, z }; mando.yaw = yaw; mando.pitch = pitch; },
  /** Avanza la simulación sin esperar cuadros. */
  avanzar(s: number): void { for (let i = 0; i < s / DT && !partida.fin; i++) paso(); repartir(); },
  congelar(si = true): void { congelada = si; }, bot(si = true): void { bot = si ? new Bot(partida) : null; },
  estado(): Record<string, unknown> { const j = partida.jugador, i = vista.r.info.render; return { pantalla, tramo: partida.castillo.tramos[partida.tramo].id, paso: partida.paso, pos: j.pos, vel: j.vel, suelo: j.enSuelo, vida: j.vida, reloj: partida.reloj, enemigos: partida.enemigos.map((e) => `${e.k}:${e.estado}`), fin: partida.fin, ms: vista.ms, escala: vista.escalaPix, dibujos: i.calls, triangulos: i.triangles }; },
};
declare global { interface Window { __ascenso: typeof depurar } }
window.__ascenso = depurar;
