// Pantallas: título, preparar, oferta de mejoras, pausa, opciones, récords y resultados. HTML plano que avisa lo elegido por `alElegir`.
import { carta, inclinar, soltar } from './cartas.ts';
import { nombreTecla } from '../entrada.ts';
import { P, css } from '../render/paleta.ts';
import { JURAMENTOS, TOPE, juramento, premioDe, type Diario } from '../sim/juramentos.ts';
import { CLASES, type ClaseId } from '../sim/clases.ts';
import { FINAL, HERRAMIENTAS, HOJAS, LEMA, LEMA_FIN, OFICIO, PROLOGO, REGLAS, TITULO_FIN, cierre } from '../historia.ts';
import { NOVEDADES, RANGOS, TECLAS, rachaDe, type Accion, type Novedad, type Opciones, type Progreso } from '../progreso.ts';
import type { Clave } from '../sim/enemigos.ts';
import { LETRAS } from '../sim/estilo.ts';
import { mejora, type Oferta } from '../sim/mejoras.ts';
import { DIFICULTADES, type Partida } from '../sim/partida.ts';
import type { Fin } from '../historia.ts';
import { HABILIDADES } from './hud.ts';
import { icono } from './iconos.ts';
import { dibujarMapa } from './mapa.ts';

export type Orden = 'elegir' | 'jugar' | 'dia' | 'subir-dia' | 'seguir' | 'otra' | 'titulo';
const ARMAS: Record<ClaseId, [string, string]> = { cazador: ['katana', 'nodachi'], artillera: ['cohete', 'mortero'], pendulo: ['disco', 'sierra'], hilandera: ['aguja', 'punzon'], veladora: ['farol', 'incensario'] }, ARMA_TXT: Record<string, string> = { katana: 'SABLE', nodachi: 'MEDIA TIJERA', cohete: 'TOBERA', mortero: 'CRISOL', disco: 'RUEDA', sierra: 'RUEDA MAYOR', aguja: 'PUNTADORA', punzon: 'BASTIDOR', farol: 'FAROL', incensario: 'INCENSARIO' };
const FIRMA: Record<ClaseId, string> = { // cada clase se presenta por la curva con la que vuela
  cazador: '<path d="M70 10 L70 26 L58 96"/><path class="v" d="M12 40 Q40 118 92 88 Q132 62 146 22"/><path class="p" d="M136 29 L146 22 L149 34"/>',
  artillera: '<path class="b" d="M18 118 L30 104 M44 122 L42 106 M8 100 L24 98"/><path class="v" d="M32 100 Q50 8 88 26 Q104 34 112 52 Q126 78 152 80"/><path class="p" d="M142 72 L152 80 L141 87"/>',
  pendulo: '<path d="M20 100 L62 34 L104 92 L142 24"/><path class="v" d="M20 100 Q40 58 62 34 Q86 66 104 92 Q124 56 142 24"/><circle class="b" cx="62" cy="34" r="9"/><circle class="b" cx="104" cy="92" r="9"/><circle class="b" cx="142" cy="24" r="9"/>',
  veladora: '<path d="M30 112 L82 22 L134 112 Z"/><path class="v" d="M30 112 Q58 40 82 22 Q92 78 134 112"/><path class="p" d="M122 112 L134 112 L130 100"/><path class="b" d="M30 104 V92 M82 14 V2 M134 104 V92"/>',
  hilandera: '<path d="M14 26 L74 74 M146 14 L74 74 M74 74 L38 122"/><path class="v" d="M14 26 Q52 78 74 74 Q104 70 148 40"/><path class="p" d="M136 38 L148 40 L143 51"/><path class="b" d="M8 18 L22 32 M22 18 L8 32 M138 8 L152 22 M152 8 L138 22"/>',
};
const NOMBRE = Object.fromEntries(CLASES.map((c) => [c, OFICIO[c].nombre])) as Record<ClaseId, string>, FRASE = Object.fromEntries(CLASES.map((c) => [c, OFICIO[c].frase])) as Record<ClaseId, string>;
const HAB: Record<string, string> = { katana: 'Sable', desvio: 'Desvío', dash: 'Embestida', gancho: 'Gancho', tajo: 'Tajo del ocaso', cohete: 'Cohete', escopeta: 'Escopeta', impulso: 'Impulso', patada: 'Patada', planeo: 'Planeo', salva: 'Salva', disco: 'Rueda', lance: 'Lance', clava: 'Clavar la rueda', caza: 'Caza', aguja: 'Agujas', hilo: 'Tender hilo', jala: 'Jalar hebras', cierre: 'Cierre', farol: 'Polillas', vela: 'Plantar vela', trueque: 'Trueque', misa: 'Misa de apagar' };
const ACCION: Record<Accion, string> = { adelante: 'Adelante', atras: 'Atrás', izquierda: 'Izquierda', derecha: 'Derecha', salto: 'Saltar', slide: 'Deslizarse', impulso: 'Impulso', patada: 'Patada', fuego: 'Ataque', alt: 'Secundario', especial: 'Especial', final: 'Definitivo' };
const AJUSTE: Record<keyof Opciones, [string, string[]?]> = { sensibilidad: ['Sensibilidad'], fov: ['Campo de visión'], invertir: ['Invertir vertical', ['NO', 'SÍ']], contorno: ['Contorno enemigo', ['NO', 'SÍ']], volumen: ['Volumen'], musica: ['Música'], efectos: ['Efectos'], retro: ['Imagen retro', ['NO', 'SUAVE', 'FUERTE', 'PSX']], calidad: ['Calidad', ['MÍNIMA', 'BAJA', 'MEDIA', 'ALTA']], sacudida: ['Sacudida'], destellos: ['Destellos'] };
const reloj = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export class Menus {
  private el: HTMLElement; private p: Progreso; semilla = 0; /** La fecha de hoy; la pone quien arranca el juego. */ hoy: () => string = () => ''; private listo = 0; private espera: Accion | null = null; private cursor: HTMLElement; private cx = 0; private cy = 0; private oferta: Oferta | null = null; private volver: () => void = () => {};
  private cajon = false; /** Qué arma se muestra detrás del menú. */ alLucir: (c: ClaseId, arma: number, corre: number) => void = () => {}; private luce = ''; /** Qué pieza se pone sobre la mesa del cuaderno. */ alMostrar: (k: Clave | null) => void = () => {}; private hoja = 0; private sel = 0;
  alElegir: (o: Orden) => void = () => {}; alMejorar: (i: number) => boolean = () => false; alCambiar: () => void = () => {}; alTocar: (fuerte: boolean) => void = () => {};
  constructor(el: HTMLElement, cursor: HTMLElement, p: Progreso) {
    this.el = el; this.cursor = cursor; this.p = p;
    addEventListener('keydown', (e) => {
      if (el.hidden) return; if (this.espera) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code !== 'Escape') this.asignar(e.code); else { this.espera = null; this.verOpciones(); } return; }
      const v = this.vista, d = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4'].indexOf(e.code), n = d < 0 ? -1 : d % 4; if (e.repeat) return;
      if (v === 'oferta') { if (n >= 0 && n < 3) this.tomar(n); else if (n === 3 || e.code === 'KeyX') this.tomar(-1); return; } if (v === 'clase' && n >= 0) { this.elegirClase(CLASES[n]); return; }
      if (e.code === 'Escape' && this.cajon) { this.cajon = false; this.verClase(); return; } if (e.code === 'Escape' && (v === 'opciones' || v === 'records' || v === 'cuaderno')) { this.volver(); return; } if (e.code === 'Escape' && (v === 'clase' || v === 'dia')) { this.alElegir('titulo'); return; }
      if (e.code === 'Enter' || (e.code === 'KeyR' && v === 'fin')) { const b = el.querySelector<HTMLElement>('[data-p]'); if (b) { e.preventDefault(); b.click(); } }
    }, true);
    addEventListener('mousedown', (e) => { if (this.espera) { e.preventDefault(); e.stopImmediatePropagation(); this.asignar(`Mouse${e.button}`); return; } if (document.pointerLockElement && this.vista === 'oferta' && e.button === 0) document.elementFromPoint(this.cx, this.cy)?.closest<HTMLElement>('[data-i]')?.click(); }, true);
    el.addEventListener('mousemove', (e) => { if (this.vista === 'oferta' && !document.pointerLockElement) this.apuntar(e.target as Element, e.clientX, e.clientY); });
    el.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button')) this.alTocar(false); });
  }
  get vista(): string { return this.el.hidden ? '' : this.el.dataset.v ?? ''; }
  cerrar(): void { this.luce = ''; this.cajon = false; this.el.hidden = true; this.cursor.hidden = true; this.oferta = null; }
  private abrir(v: string, html: string): void { this.el.hidden = false; this.cursor.hidden = true; this.el.dataset.v = v; this.el.innerHTML = html; this.el.querySelectorAll<HTMLElement>('[data-o]').forEach((b) => { b.onclick = () => { this.alElegir(b.dataset.o as Orden); }; }); this.en('[data-ajustes]', () => { this.verOpciones(true); }); this.en('[data-records]', () => { this.verRecords(); }); }
  private en(s: string, f: (b: HTMLElement) => void): void { this.el.querySelectorAll<HTMLElement>(s).forEach((b) => { b.onclick = () => { f(b); }; }); }
  /** Quien ya tenía guardado ve una sola vez qué trae la actualización. */
  private novedades(): string {
    if (this.p.novedad >= NOVEDADES) return ''; this.p.novedad = NOVEDADES; this.alCambiar();
    return `<aside class="nuevas"><small>ACTUALIZACIÓN</small><h2>LA VIGILIA</h2><ul><li>${icono('farol')}<span>La Veladora: planta velas, cierra el círculo y cambia de lugar con ellas</span></li><li>${icono('ojal')}<span>Desvelado: se queda quieto mientras lo mires</span></li><li>${icono('badajo')}<span>El Coro canta anillos: se saltan</span></li><li>${icono('nube')}<span>Nodriza: si no la buscás, no para de mecer</span></li><li>${icono('misa')}<span>El castillo oscureció: capillas, celdas, archivos y criptas</span></li><li>${icono('forja-lenta')}<span>Juramento nuevo, FORJA LENTA: las mejoras tardan el doble</span></li></ul><button data-visto>ENTENDIDO</button></aside>`;
  }
  verTitulo(): void { this.luce = ''; this.alMostrar(null); const r = rachaDe(this.p, this.hoy()); this.abrir('titulo', `<div class="titulo"><h1>ASCENSO</h1><p class="lema">${this.todos ? LEMA_FIN : LEMA}</p><svg class="corte" viewBox="0 0 600 12" preserveAspectRatio="none"><path d="M0 8 Q300 2 600 5 L590 7 Q300 5 0 9 Z"/></svg><div class="pie"><button class="ppal" data-o="elegir" data-p>SUBIR</button><button data-o="dia">${icono('diario')}<small>CASTILLO DEL DÍA${r > 1 ? ` · ${r} SEGUIDOS` : ''}</small></button><button data-cuaderno>${icono('libro')}<small>CUADERNO</small></button><button data-records>${icono('copa')}<small>RÉCORDS</small></button><button data-ajustes>${icono('ajustes')}<small>OPCIONES</small></button></div></div>${this.novedades()}`); this.en('[data-cuaderno]', () => { this.hoja = this.sel = 0; this.verCuaderno(); }); this.en('[data-visto]', (b) => { b.closest('aside')!.remove(); }); }

  // ── Antes de subir ──
  private lucir(c: ClaseId, arma = 0, corre = 0): void { if (this.luce !== c + arma) { this.luce = c + arma; this.alLucir(c, arma, corre); } }
  private elegirClase(c: ClaseId): void { const u = this.p.ultima; if (u.clase !== c) u.arma = 0; u.clase = c; this.verClase(); }
  private kit(c: ClaseId): string { return `<ul class="kit">${HABILIDADES[c].map(([g, a]) => `<li>${icono(g)}<span>${HAB[g]}</span><kbd>${nombreTecla(this.p.teclas[a])}</kbd></li>`).join('')}</ul>`; }
  /** El castillo del día: el mismo para todos, con clase y reglas puestas. */
  verDia(d: Diario): void {
    const q = this.p.diario, ya = q.fecha === d.fecha, r = rachaDe(this.p, d.fecha), [, m, x] = d.fecha.split('-'), regla = (i: string, a: string, b: string): string => `<li>${icono(i)}<span><b>${a}</b>${b}</span></li>`; this.lucir(d.clase);
    this.abrir('dia', `<div class="prep"><section class="izq"><h3>CASTILLO DEL DÍA</h3><h2 class="fecha">${Number(x)}/${Number(m)}</h2><p>El mismo castillo y las mismas reglas para todos. Mañana cambia.</p><h3>REGLAS DE HOY</h3><ul class="reglas">${regla('filo', DIFICULTADES[d.dificultad].id, 'Dificultad fija')}${d.juramentos.map((j) => regla(j, juramento(j)!.nombre, juramento(j)!.texto)).join('')}</ul></section>
      <section class="luce"><h2>${NOMBRE[d.clase]}</h2><p>${FRASE[d.clase]}</p></section><section class="det"><h3>HABILIDADES</h3>${this.kit(d.clase)}<h3>TU MARCA DE HOY</h3><p class="gran">${ya ? q.puntos.toLocaleString('es') : '—'}</p><p>${ya ? `${q.gano ? 'Terminaste el día · ' : ''}${q.veces} ${q.veces === 1 ? 'intento' : 'intentos'}` : 'Todavía no subiste hoy.'}</p><p class="racha${r ? ' si' : ''}">${icono('racha')}${r} ${r === 1 ? 'día seguido' : 'días seguidos'}${q.mejor > r ? ` · mejor: ${q.mejor}` : ''}</p></section></div>
      <footer class="barra"><button class="ico" data-o="titulo" aria-label="Volver">${icono('casa')}</button><span class="llena"></span><button class="ppal" data-o="subir-dia" data-p>SUBIR</button></footer>`);
  }
  verClase(): void {
    const u = this.p.ultima, m = this.p[u.infinito ? 'infinito' : 'normal'][u.clase], armada = this.p.armas.includes(u.clase), js = u.juramentos, por = (x: number): string => `×${x.toFixed(2).replace('.', ',')}`; this.lucir(u.clase, u.arma);
    const armas = ARMAS[u.clase].map((a, i) => { const no = i === 1 && !armada; return `<button data-arma="${i}" class="${i === u.arma ? 'si' : ''}"${no ? ' disabled' : ''}>${icono(no ? 'candado' : a)}<b>${ARMA_TXT[a]}</b>${no ? '<i>Vencé a un jefe con esta clase</i>' : ''}</button>`; }).join('');
    const cajon = `<div class="cajon" role="group" aria-label="Juramentos"><header><h2>JURAMENTOS</h2><p>Reglas que te ponés para subir. Más difícil, más puntos. Hasta ${TOPE}.</p><b class="gran">${por(premioDe(js))}</b></header><div>${JURAMENTOS.map((j) => { const si = js.includes(j.id), no = !si && js.length >= TOPE; return `<button data-j="${j.id}" class="${si ? 'si' : ''}" aria-pressed="${si}"${no ? ' disabled' : ''}>${icono(j.id)}<span><b>${j.nombre}</b>${j.texto}</span><em>+${Math.round(j.premio * 100)} %</em></button>`; }).join('')}</div><button class="ppal" data-cajon>LISTO</button></div>`;
    this.abrir('clase', `<div class="prep"><nav class="izq" aria-label="Clase">${CLASES.map((c, i) => `<button class="${c === u.clase ? 'si' : ''}" data-c="${c}"><small>${i + 1}</small><b>${NOMBRE[c]}</b><svg viewBox="0 0 160 130" class="firma">${FIRMA[c]}</svg></button>`).join('')}</nav>
      <section class="luce"><h2>${NOMBRE[u.clase]}</h2><p>${FRASE[u.clase]}</p><small class="puso${this.p.normal[u.clase].victorias ? ' si' : ''}">${icono(this.p.normal[u.clase].victorias ? 'cerrado' : 'ojo')}${this.p.normal[u.clase].victorias ? 'YA LE QUITÓ' : 'LE PUSO AL DÍA'} ${OFICIO[u.clase].puso}</small><div class="armas" role="group" aria-label="Arma">${armas}</div></section>
      <section class="det"><h3>HABILIDADES</h3>${this.kit(u.clase)}${m.altura || m.puntos ? `<h3>TU MEJOR MARCA</h3><p class="gran">${u.infinito ? `${Math.round(m.altura)} m` : m.puntos.toLocaleString('es')}</p>` : ''}</section></div>
      <footer class="barra"><button class="ico" data-o="titulo" aria-label="Volver">${icono('casa')}</button><div role="group" aria-label="Modo"><small>MODO</small><button data-modo="0" class="${u.infinito ? '' : 'si'}">TERMINAR EL DÍA</button><button data-modo="1" class="${u.infinito ? 'si' : ''}">INFINITO</button></div>
      <div role="group" aria-label="Dificultad"><small>DIFICULTAD</small>${DIFICULTADES.map((d, i) => { const no = i >= this.p.dificultades; return `<button data-dif="${i}" class="${i === u.dificultad ? 'si' : ''}"${no ? ` disabled title="${i === 2 ? 'Terminá el día' : 'Terminá el día en NOCHE'}"` : ''}>${no ? icono('candado') : ''}${d.id}</button>`; }).join('')}</div>
      <div class="votar"><small>JURAMENTOS</small><button data-cajon class="${js.length ? 'si' : ''}">${js.length ? `${js.map((j) => icono(j)).join('')}${por(premioDe(js))}` : 'NINGUNO +'}</button></div><div><small>CASTILLO</small><button data-s title="Otro castillo">${icono('dado')}${this.semilla}</button></div><span class="llena"></span><button class="ppal" data-o="jugar" data-p>SUBIR</button></footer>${this.cajon ? cajon : ''}`);
    this.en('[data-c]', (b) => { this.elegirClase(b.dataset.c as ClaseId); }); this.en('[data-arma]', (b) => { u.arma = Number(b.dataset.arma); this.verClase(); }); this.en('[data-modo]', (b) => { u.infinito = b.dataset.modo === '1'; this.verClase(); }); this.en('[data-dif]', (b) => { u.dificultad = Number(b.dataset.dif); this.verClase(); }); this.en('[data-cajon]', () => { this.cajon = !this.cajon; this.verClase(); });
    this.en('[data-j]', (b) => { const j = b.dataset.j as (typeof js)[number]; u.juramentos = js.includes(j) ? js.filter((x) => x !== j) : [...js, j]; this.verClase(); }); this.en('[data-s]', () => { this.semilla = 1 + Math.floor(Math.random() * 99999); this.verClase(); });
  }

  // ── Mejoras ──
  verOferta(o: Oferta, g: Partida): void {
    this.listo = performance.now() + 350;
    this.abrir('oferta', `<div class="oferta"><div class="cab m-${o.motivo}"><span class="rayos"></span>${icono(o.motivo)}${o.motivo === 'nivel' ? `<b>${g.nivel}</b>` : ''}</div><div class="cartas">${o.ops.map((q, i) => carta(q, i, g)).join('')}</div>${o.motivo === 'altar' ? '<button class="pasa" data-i="-1">SEGUIR <kbd>4</kbd></button>' : ''}</div>`);
    this.oferta = o; this.en('[data-i]', (b) => { this.tomar(Number(b.dataset.i)); }); if (document.pointerLockElement) { this.cx = innerWidth / 2; this.cy = innerHeight * 0.86; this.cursor.hidden = false; this.mover(0, 0); }
  }
  /** Con el ratón tomado, el cursor lo dibujamos nosotros: así no hay que soltar y volver a pedir el ratón en cada nivel. */
  mover(dx: number, dy: number): void { this.cx = Math.min(innerWidth - 4, Math.max(4, this.cx + dx)); this.cy = Math.min(innerHeight - 4, Math.max(4, this.cy + dy)); this.cursor.style.transform = `translate(${this.cx}px, ${this.cy}px)`; this.apuntar(document.elementFromPoint(this.cx, this.cy), this.cx, this.cy); }
  private apuntado: Element | null = null;
  private apuntar(e: Element | null, x: number, y: number): void { const b = e?.closest('[data-i]') ?? null; this.el.querySelectorAll('[data-i]').forEach((q) => { q.classList.toggle('sobre', q === b); }); inclinar(this.el.querySelectorAll<HTMLElement>('.mej'), b, x, y); if (b !== this.apuntado) { this.apuntado = b; if (b) this.alTocar(false); } }
  private tomar(i: number): void { if (!this.oferta || performance.now() < this.listo) return; const l = [...this.el.querySelectorAll<HTMLElement>('.mej')]; soltar(l, i); if (this.alMejorar(i)) this.alTocar(true); else document.getElementById('sueltas')?.remove(); }

  // ── La historia ──
  private get todos(): boolean { return CLASES.every((c) => this.p.normal[c].victorias > 0); }
  /** A quién le falta quitarle su parte al Día. */
  private faltan(): string { const f = CLASES.filter((c) => !this.p.normal[c].victorias).map((c) => OFICIO[c].el); return f.length ? `<p class="falta">El Día va a volver a salir. Todavía ${f.length > 1 ? 'faltan' : 'falta'} ${f.length > 1 ? `${f.slice(0, -1).join(', ')} y ${f.at(-1)}` : f[0]}.</p>` : ''; }
  verPrologo(sigue: Orden): void { this.abrir('prologo', `<div class="prologo"><h2>HACE MUCHO QUE ES HOY</h2>${PROLOGO.map((x, i) => `<p style="animation-delay:${0.25 + i * 0.9}s">${x}</p>`).join('')}<button class="ppal" data-o="${sigue}" data-p>SUBIR</button></div>`); }
  /** El cuaderno: lo que se sabe del Día, de los cinco, de cada herramienta vencida y las hojas encontradas. */
  verCuaderno(): void {
    this.volver = () => { this.luce = ''; this.alMostrar(null); this.verTitulo(); }; const q = this.p.cuaderno, H = HERRAMIENTAS.filter((h) => q.includes(h.k)), n = HOJAS.filter((_, i) => q.includes(`hoja${i + 1}`)).length;
    const T: [string, string, string][] = [['ojo', 'EL DÍA', ''], ['impulso', 'LOS CUATRO', `${CLASES.filter((c) => this.p.normal[c].victorias).length}/4`], ['ajustes', 'HERRAMIENTAS', `${H.length}/${HERRAMIENTAS.length}`], ['libro', 'HOJAS SUELTAS', `${n}/${HOJAS.length}`], ['nivel', 'EL OFICIO', '']];
    const lista = (l: { t: string; si: boolean }[]): string => `<div class="indice">${l.map((x, i) => `<button data-sel="${i}" class="${i === this.sel ? 'si' : ''}"${x.si ? '' : ' disabled'}>${x.t}</button>`).join('')}</div>`; let c = '', pieza: Clave | null = null;
    if (this.hoja === 0) { c = `<h2>${this.todos ? 'POR FIN ES MAÑANA' : 'HACE MUCHO QUE ES HOY'}</h2><div class="texto">${(this.todos ? [...PROLOGO.slice(0, 3), ...FINAL] : PROLOGO).map((x) => `<p>${x}</p>`).join('')}</div>`; pieza = 'dia'; }
    else if (this.hoja === 1) { const k = CLASES[this.sel], o = OFICIO[k], gano = this.p.normal[k].victorias > 0; c = `${lista(CLASES.map((x) => ({ t: OFICIO[x].nombre, si: true })))}<h2>${o.nombre}</h2><small class="puso${gano ? ' si' : ''}">${icono(gano ? 'cerrado' : 'ojo')}${gano ? 'YA LE QUITÓ' : 'LE PUSO AL DÍA'} ${o.puso}</small><div class="texto"><p>${o.historia}</p>${gano ? `<p>${o.final}</p>` : '<p class="falta">Lo que pasa cuando termina su parte se escribe al terminar el Día con esta clase.</p>'}</div>`; }
    else if (this.hoja === 2) { const h = HERRAMIENTAS[this.sel], si = !!h && q.includes(h.k); c = `${lista(HERRAMIENTAS.map((x) => ({ t: q.includes(x.k) ? x.nombre : '· · ·', si: q.includes(x.k) })))}${si ? `<h2>${h.nombre}</h2><div class="texto"><p>${h.texto}</p></div>` : '<div class="texto"><p class="falta">Cada herramienta que venzas se anota acá.</p></div>'}`; if (si) pieza = h.k; }
    else if (this.hoja === 3) { const h = HOJAS[this.sel], si = q.includes(`hoja${this.sel + 1}`); c = `${lista(HOJAS.map((_, i) => ({ t: String(i + 1), si: q.includes(`hoja${i + 1}`) })))}${si ? `<div class="papel"><p>${h.texto}</p><em>${h.de}</em></div>` : '<div class="texto"><p class="falta">En cada sala sellada quedó una hoja. Pasá la prueba y es tuya.</p></div>'}`; }
    else c = `<ul class="reglas">${REGLAS.map(([i, a, b]) => `<li>${icono(i)}<span><b>${a}</b>${b}</span></li>`).join('')}</ul>`;
    this.abrir('cuaderno', `<div class="cuaderno"><nav aria-label="Cuaderno">${T.map(([i, a, b], k) => `<button data-hoja="${k}" class="${k === this.hoja ? 'si' : ''}">${icono(i)}<b>${a}</b><small>${b}</small></button>`).join('')}</nav><section class="t${this.hoja}">${c}</section><button class="ppal" data-volver data-p>LISTO</button></div>`);
    if (this.hoja === 1) this.lucir(CLASES[this.sel], 0, 0.2); else { this.luce = ''; this.alMostrar(pieza); }
    this.en('[data-hoja]', (b) => { this.hoja = Number(b.dataset.hoja); this.sel = this.hoja === 2 ? Math.max(0, HERRAMIENTAS.findIndex((h) => q.includes(h.k))) : 0; this.verCuaderno(); }); this.en('[data-sel]', (b) => { this.sel = Number(b.dataset.sel); this.verCuaderno(); }); this.en('[data-volver]', () => { this.volver(); });
  }

  verPausa(g: Partida): void {
    this.abrir('pausa', `<div class="caja"><h2>PAUSA</h2><div class="tengo">${[...g.mejoras.tiene].map(([id, n]) => { const m = mejora(id); return `<span class="r${m.r}">${icono(id)}<b>${n}</b><i>${m.texto}</i></span>`; }).join('')}</div><button class="ppal" data-o="seguir" data-p>SEGUIR</button><div class="fila"><button data-ajustes>${icono('ajustes')}<small>OPCIONES</small></button><button data-o="otra">${icono('otra')}<small>REINICIAR</small></button><button data-o="titulo">${icono('casa')}<small>SALIR</small></button></div></div>`); this.volver = () => { this.verPausa(g); };
  }
  // ── Opciones y récords ──
  verOpciones(entra = false): void {
    if (entra && this.vista === 'titulo') this.volver = () => { this.verTitulo(); }; const o = this.p.opciones, muestra = (k: keyof Opciones): string => { const n = AJUSTE[k][1]; return n ? n[o[k]] : k === 'fov' ? `${o.fov}°` : k === 'sensibilidad' ? o[k].toFixed(2) : `${Math.round(o[k] * 100)} %`; };
    this.abrir('opciones', `<div class="opciones"><h2>OPCIONES</h2><div class="cols"><div>${(Object.keys(AJUSTE) as (keyof Opciones)[]).map((k) => { const [a, b, s] = RANGOS[k]; return `<label><span>${AJUSTE[k][0]}</span><input type="range" min="${a}" max="${b}" step="${s}" value="${o[k]}" data-k="${k}"><output>${muestra(k)}</output></label>`; }).join('')}</div><div class="mapeo">${(Object.keys(ACCION) as Accion[]).map((a) => `<button data-a="${a}" class="${this.espera === a ? 'oye' : ''}"><span>${ACCION[a]}</span><kbd>${this.espera === a ? '…' : nombreTecla(this.p.teclas[a])}</kbd></button>`).join('')}<button data-fabrica><span>Restaurar</span>${icono('otra')}</button></div></div><button class="ppal" data-volver data-p>LISTO</button></div>`);
    this.el.querySelectorAll<HTMLInputElement>('[data-k]').forEach((i) => { i.oninput = () => { const k = i.dataset.k as keyof Opciones; o[k] = Number(i.value); i.nextElementSibling!.textContent = muestra(k); this.alCambiar(); }; });
    this.en('[data-a]', (b) => { this.espera = b.dataset.a as Accion; this.verOpciones(); }); this.en('[data-fabrica]', () => { Object.assign(this.p.teclas, TECLAS); this.alCambiar(); this.verOpciones(); }); this.en('[data-volver]', () => { this.volver(); });
  }
  /** Pone una tecla a la acción que espera. Si ya era de otra, se intercambian. */
  private asignar(c: string): void { const a = this.espera!, t = this.p.teclas, otra = (Object.keys(t) as Accion[]).find((k) => t[k] === c); this.espera = null; if (!['Tab', 'F1', 'MetaLeft', 'ControlLeft', 'ControlRight'].includes(c)) { if (otra) t[otra] = t[a]; t[a] = c; this.alCambiar(); } setTimeout(() => { this.verOpciones(); }, 0); }
  verRecords(): void {
    this.volver = () => { this.verTitulo(); }; const f = (modo: 'normal' | 'infinito'): string => CLASES.map((c) => { const m = this.p[modo][c]; return `<tr><th>${NOMBRE[c]}</th><td>${modo === 'normal' ? m.victorias : `${Math.round(m.altura)} m`}</td><td>${modo === 'normal' ? (m.tiempo ? reloj(m.tiempo) : '—') : ''}</td><td>${m.puntos ? m.puntos.toLocaleString('es') : '—'}</td></tr>`; }).join('');
    const c = (si: boolean, i: string, ya: string, falta: string): string => `<span class="${si ? 'si' : ''}">${icono(si ? i : 'candado')}<small>${si ? ya : falta}</small></span>`, q = this.p;
    this.abrir('records', `<div class="records"><h2>RÉCORDS</h2><div class="cols"><table><caption>${icono('castillo')} TERMINAR EL DÍA</caption><tr><td></td><td>${icono('sol')}</td><td>${icono('reloj')}</td><td>${icono('puntos')}</td></tr>${f('normal')}</table><table><caption>${icono('infinito')} INFINITO</caption><tr><td></td><td>${icono('sube')}</td><td></td><td>${icono('puntos')}</td></tr>${f('infinito')}</table></div>
      <div class="logros">${CLASES.map((k) => c(q.armas.includes(k), ARMAS[k][1], ARMA_TXT[ARMAS[k][1]], `Un jefe con ${OFICIO[k].el}`)).join('')}${c(q.mejoras.includes('ladron'), 'ladron', 'Mejora: más tiempo', 'Dos jefes en una subida')}${c(q.mejoras.includes('eclipse'), 'eclipse', 'Mejora: mucho daño', 'Terminá el día o llegá a 200 m')}${c(q.dificultades > 2, 'eclipse', 'NOCHE', 'Terminá el día')}${c(q.dificultades > 3, 'muerte', 'ECLIPSE', 'Terminá el día en NOCHE')}</div><div class="logros chicos">${JURAMENTOS.map((j) => c(q.jurados.includes(j.id), j.id, j.nombre, `Terminá el día con ${j.nombre.toLowerCase()}`)).join('')}${c(q.diario.mejor > 0, 'racha', `Racha: ${q.diario.mejor}`, 'Jugá el castillo de hoy')}</div><button class="ppal" data-volver data-p>LISTO</button></div>`); this.en('[data-volver]', () => { this.volver(); });
  }

  verFin(g: Partida, nov: Novedad[], apuntes: string[] = []): void {
    const r = g.resumen(), dato = (i: string, v: string | number): string => `<div>${icono(i)}<b>${v}</b></div>`, marca = nov.some((n) => n.t === 'record' || n.t === 'diario'), gana = nov.filter((n) => n.t !== 'record' && n.t !== 'diario'), hojas = apuntes.filter((a) => a.startsWith('hoja')).length, piezas = apuntes.length - hojas, hallo = apuntes.length ? `CUADERNO: ${[piezas ? `${piezas} ${piezas === 1 ? 'HERRAMIENTA' : 'HERRAMIENTAS'}` : '', hojas ? `${hojas} ${hojas === 1 ? 'HOJA' : 'HOJAS'}` : ''].filter(Boolean).join(' · ')}` : '', ultima = r.fin === 'gano' && !r.infinito && this.todos && this.p.normal[r.clase].victorias === 1;
    const pinta = (n: Novedad): string => n.t === 'arma' ? `${icono(ARMAS[n.id as ClaseId][1])}<b>${ARMA_TXT[ARMAS[n.id as ClaseId][1]]}</b>` : n.t === 'mejora' ? `${icono(n.id)}<b>${mejora(n.id).texto}</b>` : n.t === 'juramento' ? `${icono(n.id)}<b>${juramento(n.id)!.nombre} CUMPLIDO</b>` : `${icono('eclipse')}<b>${DIFICULTADES[Number(n.id)].id}</b>`;
    this.abrir('fin', `<div class="fin ${r.fin}"><canvas id="fin-mapa"></canvas><div class="der">${icono(r.fin === 'gano' ? 'cerrado' : r.fin === 'tiempo' ? 'reloj' : 'muerte', 'sello')}<h2>${TITULO_FIN[r.fin as Fin]}</h2><div class="cuento">${ultima ? FINAL.map((x) => `<p>${x}</p>`).join('') : `<p>${cierre(r.fin as Fin, r.clase, r.infinito, this.p.partidas)}</p>`}${r.fin === 'gano' && !ultima ? this.faltan() : ''}</div>${marca ? `<div class="nuevo">${icono('copa')} RÉCORD</div>` : ''}${r.juramentos.length || r.diario ? `<div class="votos">${r.diario ? `<span>${icono('diario')}<b>EL DE HOY${this.p.diario.racha > 1 ? ` · ${this.p.diario.racha} DÍAS` : ''}</b></span>` : ''}${r.juramentos.map((j) => `<span title="${juramento(j)!.texto}">${icono(j)}<b>${juramento(j)!.nombre}</b></span>`).join('')}${r.juramentos.length ? `<em>×${premioDe(r.juramentos).toFixed(2).replace('.', ',')}</em>` : ''}</div>` : ''}<canvas id="fin-hoja"></canvas>
      <div class="datos">${dato('sube', r.infinito ? `${Math.round(r.altura)} m` : `${Math.round((100 * r.paso) / Math.max(1, r.pasos - 1))}%`)}${dato('reloj', reloj(r.t))}${dato('puntos', r.puntaje.toLocaleString('es'))}${dato('bajas', r.bajas)}${dato('jefe', r.jefes)}${dato('nivel', r.nivel)}${dato('parry', r.parrys)}${dato('velocidad', `${Math.round(r.velMax * 3.6)} km/h`)}<b class="rango">${LETRAS[r.rango]}</b></div>
      <div class="tengo corto">${r.mejoras.map(([id, n]) => `<span class="r${mejora(id).r}" title="${mejora(id).texto}">${icono(id)}<b>${n}</b></span>`).join('')}</div>${gana.length || hallo ? `<div class="gana">${gana.map((n) => `<div>${pinta(n)}</div>`).join('')}${hallo ? `<div>${icono('libro')}<b>${hallo}</b></div>` : ''}</div>` : ''}
      <div class="pie"><button data-o="titulo" aria-label="Título">${icono('casa')}</button><button class="ppal" data-o="otra" data-p>OTRA VEZ</button><button data-o="elegir" aria-label="Cambiar clase">${icono('rama')}</button></div></div></div>`);
    dibujarMapa(this.el.querySelector('#fin-mapa')!, g.castillo, g.visitados, g.tramo, undefined, r.infinito ? g.record : 0); this.hamon(this.el.querySelector('#fin-hoja')!, r.muestras);
  }
  /** El hamon de la carrera: valles donde se perdió tiempo, crestas donde se ganó. Ninguna partida deja la misma hoja. */
  private hamon(cv: HTMLCanvasElement, m: number[]): void {
    const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio), c = cv.getContext('2d')!; cv.width = w * d; cv.height = h * d; c.scale(d, d); c.fillStyle = '#1b1c2e'; c.fillRect(0, 0, w, h); if (m.length < 2) return;
    const g = c.createLinearGradient(0, 0, 0, h), curva = (): void => { m.forEach((v, i) => { c.lineTo((i / (m.length - 1)) * w, h - 4 - (v / 180) * (h - 8)); }); }; g.addColorStop(0, css(P.hilo)); g.addColorStop(0.4, css(P.paja)); g.addColorStop(0.75, css(P.bronce)); g.addColorStop(1, css(P.purpura));
    c.beginPath(); c.moveTo(0, h); curva(); c.lineTo(w, h); c.fillStyle = g; c.fill(); c.strokeStyle = css(P.hilo); c.lineWidth = 2; c.beginPath(); curva(); c.stroke();
  }
}
