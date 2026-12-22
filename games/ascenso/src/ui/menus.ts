// Pantallas: título, clase, pausa y resultados. Cada una es HTML plano y avisa lo que se eligió por `alElegir`.
import { CLASES, type ClaseId } from '../sim/clases.ts';
import { LETRAS } from '../sim/estilo.ts';
import type { Partida } from '../sim/partida.ts';
import { P, css } from '../render/paleta.ts';
import { HABILIDADES } from './hud.ts';
import { icono } from './iconos.ts';
import { dibujarMapa } from './mapa.ts';

export type Orden = 'elegir' | 'jugar' | 'seguir' | 'otra' | 'titulo';
const NOMBRE: Record<ClaseId, string> = { cazador: 'CAZADOR', artillera: 'ARTILLERA', pendulo: 'PÉNDULO' };
const FIRMA: Record<ClaseId, string> = { // cada clase se presenta por la curva con la que vuela
  cazador: '<path d="M70 10 L70 26 L58 96"/><path class="v" d="M12 40 Q40 118 92 88 Q132 62 146 22"/><path class="p" d="M136 29 L146 22 L149 34"/>',
  artillera: '<path class="b" d="M18 118 L30 104 M44 122 L42 106 M8 100 L24 98"/><path class="v" d="M32 100 Q50 8 88 26 Q104 34 112 52 Q126 78 152 80"/><path class="p" d="M142 72 L152 80 L141 87"/>',
  pendulo: '<path d="M20 100 L62 34 L104 92 L142 24"/><path class="v" d="M20 100 Q40 58 62 34 Q86 66 104 92 Q124 56 142 24"/><circle class="b" cx="62" cy="34" r="9"/><circle class="b" cx="104" cy="92" r="9"/><circle class="b" cx="142" cy="24" r="9"/>',
};
export class Menus {
  private el: HTMLElement; clase: ClaseId = 'cazador'; semilla = 0; alElegir: (o: Orden) => void = () => {};
  constructor(el: HTMLElement) {
    this.el = el; addEventListener('keydown', (e) => {
      if (el.hidden) return; if (e.code === 'Enter' || e.code === 'KeyR') { const b = el.querySelector<HTMLElement>('[data-p]'); if (b) { e.preventDefault(); b.click(); } }
      const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (n >= 0 && el.dataset.v === 'clase') { this.clase = CLASES[n]; this.verClase(); }
    });
  }
  cerrar(): void { this.el.hidden = true; }
  private abrir(v: string, html: string): void { this.el.hidden = false; this.el.dataset.v = v; this.el.innerHTML = html; this.el.querySelectorAll<HTMLElement>('[data-o]').forEach((b) => { b.onclick = () => { this.alElegir(b.dataset.o as Orden); }; }); }
  verTitulo(): void { this.abrir('titulo', `<div class="titulo"><h1>ASCENSO</h1><svg class="corte" viewBox="0 0 600 12" preserveAspectRatio="none"><path d="M0 8 Q300 2 600 5 L590 7 Q300 5 0 9 Z"/></svg><button class="ppal" data-o="elegir" data-p>SUBIR</button></div>`); }
  verClase(): void {
    this.abrir('clase', `<div class="clases">${CLASES.map((c, i) => `<button class="carta${c === this.clase ? ' si' : ''}" data-c="${c}"><small>${i + 1}</small><svg viewBox="0 0 160 130" class="firma">${FIRMA[c]}</svg><h2>${NOMBRE[c]}</h2><div class="kit">${HABILIDADES[c].map(([g, t]) => `<span>${icono(g)}<kbd>${t}</kbd></span>`).join('')}</div></button>`).join('')}</div>
      <div class="teclas"><span><kbd>W A S D</kbd></span><span>${icono('altura')}<kbd>⎵ ⎵</kbd></span><span>${icono('velocidad')}<kbd>⇧</kbd></span><span>${icono('rama')}<kbd>Tab</kbd></span></div>
      <div class="pie"><button data-o="titulo" aria-label="volver">${icono('casa')}</button><button class="ppal" data-o="jugar" data-p>SUBIR</button><button data-s aria-label="otra semilla">${icono('dado')}<small>${this.semilla}</small></button></div>`);
    this.el.querySelectorAll<HTMLElement>('[data-c]').forEach((b) => { b.onclick = () => { this.clase = b.dataset.c as ClaseId; this.verClase(); }; });
    this.el.querySelector<HTMLElement>('[data-s]')!.onclick = () => { this.semilla = 1 + Math.floor(Math.random() * 99999); this.verClase(); };
  }
  verPausa(): void { this.abrir('pausa', `<div class="caja"><h2>PAUSA</h2><button class="ppal" data-o="seguir" data-p>SEGUIR</button><div class="fila"><button data-o="otra" aria-label="reiniciar">${icono('otra')}</button><button data-o="titulo" aria-label="título">${icono('casa')}</button></div></div>`); }
  verFin(g: Partida): void {
    const r = g.resumen(), m = `${Math.floor(r.t / 60)}:${String(Math.floor(r.t % 60)).padStart(2, '0')}`, dato = (i: string, v: string | number): string => `<div>${icono(i)}<b>${v}</b></div>`;
    this.abrir('fin', `<div class="fin ${r.fin}"><canvas id="fin-mapa"></canvas><div class="der">${icono(r.fin === 'gano' ? 'sol' : r.fin === 'tiempo' ? 'reloj' : 'muerte', 'sello')}<h2>${r.fin === 'gano' ? 'EL DÍA HA MUERTO' : r.fin === 'tiempo' ? 'CAYÓ LA NOCHE' : 'CAÍSTE'}</h2><canvas id="fin-hoja"></canvas>
      <div class="datos">${dato('altura', `${Math.round((100 * r.paso) / Math.max(1, r.pasos - 1))}%`)}${dato('reloj', m)}${dato('puntos', r.puntaje.toLocaleString('es'))}${dato('bajas', r.bajas)}${dato('parry', r.parrys)}${dato('velocidad', `${Math.round(r.velMax * 3.6)} km/h`)}<b class="rango">${LETRAS[r.rango]}</b></div>
      <div class="pie"><button data-o="titulo" aria-label="título">${icono('casa')}</button><button class="ppal" data-o="otra" data-p>OTRA VEZ</button><button data-o="elegir" aria-label="cambiar clase">${icono('rama')}</button></div></div></div>`);
    dibujarMapa(this.el.querySelector('#fin-mapa')!, g.castillo, g.visitados, g.tramo); this.hamon(this.el.querySelector('#fin-hoja')!, r.muestras);
  }
  /** El hamon de la carrera: valles donde se perdió tiempo, crestas donde se ganó. Ninguna partida deja la misma hoja. */
  private hamon(cv: HTMLCanvasElement, m: number[]): void {
    const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio), c = cv.getContext('2d')!; cv.width = w * d; cv.height = h * d; c.scale(d, d); c.fillStyle = '#1b1c2e'; c.fillRect(0, 0, w, h); if (m.length < 2) return;
    const g = c.createLinearGradient(0, 0, 0, h), curva = (): void => { m.forEach((v, i) => { c.lineTo((i / (m.length - 1)) * w, h - 4 - (v / 180) * (h - 8)); }); }; g.addColorStop(0, css(P.hilo)); g.addColorStop(0.4, css(P.paja)); g.addColorStop(0.75, css(P.bronce)); g.addColorStop(1, css(P.purpura));
    c.beginPath(); c.moveTo(0, h); curva(); c.lineTo(w, h); c.fillStyle = g; c.fill(); c.strokeStyle = css(P.hilo); c.lineWidth = 2; c.beginPath(); curva(); c.stroke();
  }
}
