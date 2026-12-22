// Pantallas: título, preparar, oferta de mejoras, pausa, opciones, récords y resultados. HTML plano que avisa lo elegido por `alElegir`.
import { nombreTecla } from '../entrada.ts';
import { P, css } from '../render/paleta.ts';
import { JURAMENTOS, TOPE, juramento, premioDe, type Diario } from '../sim/juramentos.ts';
import { NOVEDADES, RANGOS, TECLAS, rachaDe, type Accion, type Novedad, type Opciones, type Progreso } from '../progreso.ts';
import { CLASES, type ClaseId } from '../sim/clases.ts';
import { LETRAS } from '../sim/estilo.ts';
import { mejora, type Oferta } from '../sim/mejoras.ts';
import { DIFICULTADES, type Partida } from '../sim/partida.ts';
import { HABILIDADES } from './hud.ts';
import { icono } from './iconos.ts';
import { dibujarMapa } from './mapa.ts';

export type Orden = 'elegir' | 'jugar' | 'dia' | 'subir-dia' | 'seguir' | 'otra' | 'titulo';
const NOMBRE: Record<ClaseId, string> = { cazador: 'CAZADOR', artillera: 'ARTILLERA', pendulo: 'PÉNDULO', hilandera: 'HILANDERA' };
const ARMAS: Record<ClaseId, [string, string]> = { cazador: ['katana', 'nodachi'], artillera: ['cohete', 'mortero'], pendulo: ['disco', 'sierra'], hilandera: ['aguja', 'punzon'] }, ARMA_TXT: Record<string, string> = { katana: 'SABLE', nodachi: 'ESPADÓN', cohete: 'LANZACOHETES', mortero: 'MORTERO', disco: 'DISCO', sierra: 'SIERRA', aguja: 'PUNTADORA', punzon: 'PUNZÓN' };
const FIRMA: Record<ClaseId, string> = { // cada clase se presenta por la curva con la que vuela
  cazador: '<path d="M70 10 L70 26 L58 96"/><path class="v" d="M12 40 Q40 118 92 88 Q132 62 146 22"/><path class="p" d="M136 29 L146 22 L149 34"/>',
  artillera: '<path class="b" d="M18 118 L30 104 M44 122 L42 106 M8 100 L24 98"/><path class="v" d="M32 100 Q50 8 88 26 Q104 34 112 52 Q126 78 152 80"/><path class="p" d="M142 72 L152 80 L141 87"/>',
  pendulo: '<path d="M20 100 L62 34 L104 92 L142 24"/><path class="v" d="M20 100 Q40 58 62 34 Q86 66 104 92 Q124 56 142 24"/><circle class="b" cx="62" cy="34" r="9"/><circle class="b" cx="104" cy="92" r="9"/><circle class="b" cx="142" cy="24" r="9"/>',
  hilandera: '<path d="M14 26 L74 74 M146 14 L74 74 M74 74 L38 122"/><path class="v" d="M14 26 Q52 78 74 74 Q104 70 148 40"/><path class="p" d="M136 38 L148 40 L143 51"/><path class="b" d="M8 18 L22 32 M22 18 L8 32 M138 8 L152 22 M152 8 L138 22"/>',
};
/** Una frase por clase: cómo se juega. */
const FRASE: Record<ClaseId, string> = { cazador: 'Corta de cerca, desvía y se engancha. Nunca frena.', artillera: 'Vuela con sus propias explosiones.', pendulo: 'Lanza el disco, lo hace rebotar y va tras él.', hilandera: 'Hiló la luz del día; ahora sube a descoserla. Tiende su camino y cose enemigos.' };
const HAB: Record<string, string> = { katana: 'Sable', desvio: 'Desvío', dash: 'Embestida', gancho: 'Gancho', tajo: 'Tajo del ocaso', cohete: 'Cohete', escopeta: 'Escopeta', impulso: 'Impulso', planeo: 'Planeo', salva: 'Salva', disco: 'Disco', lance: 'Lance', clava: 'Clavar el disco', caza: 'Caza', aguja: 'Agujas', hilo: 'Tender hilo', jala: 'Jalar hebras', cierre: 'Cierre' };
const RAREZA = ['COMÚN', 'RARA', 'ÉPICA'], ACCION: Record<Accion, string> = { adelante: 'Adelante', atras: 'Atrás', izquierda: 'Izquierda', derecha: 'Derecha', salto: 'Saltar', slide: 'Deslizarse', impulso: 'Impulso', fuego: 'Ataque', alt: 'Secundario', especial: 'Especial', final: 'Definitivo' };
const AJUSTE: Record<keyof Opciones, [string, string[]?]> = { sensibilidad: ['Sensibilidad'], fov: ['Campo de visión'], invertir: ['Invertir vertical', ['NO', 'SÍ']], volumen: ['Volumen'], musica: ['Música'], efectos: ['Efectos'], retro: ['Imagen retro', ['NO', 'SUAVE', 'FUERTE']], calidad: ['Calidad', ['MÍNIMA', 'BAJA', 'MEDIA', 'ALTA']], sacudida: ['Sacudida'], destellos: ['Destellos'] };
const reloj = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export class Menus {
  private el: HTMLElement; private p: Progreso; semilla = 0; /** La fecha de hoy; la pone quien arranca el juego. */ hoy: () => string = () => ''; private listo = 0; private espera: Accion | null = null; private cursor: HTMLElement; private cx = 0; private cy = 0; private oferta: Oferta | null = null; private volver: () => void = () => {};
  private cajon = false; /** Qué arma se muestra detrás del menú. */ alLucir: (c: ClaseId) => void = () => {}; private luce: ClaseId | null = null;
  alElegir: (o: Orden) => void = () => {}; alMejorar: (i: number) => boolean = () => false; alCambiar: () => void = () => {}; alTocar: (fuerte: boolean) => void = () => {};
  constructor(el: HTMLElement, cursor: HTMLElement, p: Progreso) {
    this.el = el; this.cursor = cursor; this.p = p;
    addEventListener('keydown', (e) => {
      if (el.hidden) return; if (this.espera) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code !== 'Escape') this.asignar(e.code); else { this.espera = null; this.verOpciones(); } return; }
      const v = this.vista, d = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4'].indexOf(e.code), n = d < 0 ? -1 : d % 4; if (e.repeat) return;
      if (v === 'oferta') { if (n >= 0 && n < 3) this.tomar(n); else if (n === 3 || e.code === 'KeyX') this.tomar(-1); return; } if (v === 'clase' && n >= 0) { this.elegirClase(CLASES[n]); return; }
      if (e.code === 'Escape' && this.cajon) { this.cajon = false; this.verClase(); return; } if (e.code === 'Escape' && (v === 'opciones' || v === 'records')) { this.volver(); return; } if (e.code === 'Escape' && (v === 'clase' || v === 'dia')) { this.alElegir('titulo'); return; }
      if (e.code === 'Enter' || (e.code === 'KeyR' && v === 'fin')) { const b = el.querySelector<HTMLElement>('[data-p]'); if (b) { e.preventDefault(); b.click(); } }
    }, true);
    addEventListener('mousedown', (e) => { if (this.espera) { e.preventDefault(); e.stopImmediatePropagation(); this.asignar(`Mouse${e.button}`); return; } if (document.pointerLockElement && this.vista === 'oferta' && e.button === 0) document.elementFromPoint(this.cx, this.cy)?.closest<HTMLElement>('[data-i]')?.click(); }, true);
    el.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button')) this.alTocar(false); });
  }
  get vista(): string { return this.el.hidden ? '' : this.el.dataset.v ?? ''; }
  cerrar(): void { this.luce = null; this.cajon = false; this.el.hidden = true; this.cursor.hidden = true; this.oferta = null; }
  private abrir(v: string, html: string): void { this.el.hidden = false; this.cursor.hidden = true; this.el.dataset.v = v; this.el.innerHTML = html; this.el.querySelectorAll<HTMLElement>('[data-o]').forEach((b) => { b.onclick = () => { this.alElegir(b.dataset.o as Orden); }; }); this.en('[data-ajustes]', () => { this.verOpciones(true); }); this.en('[data-records]', () => { this.verRecords(); }); }
  private en(s: string, f: (b: HTMLElement) => void): void { this.el.querySelectorAll<HTMLElement>(s).forEach((b) => { b.onclick = () => { f(b); }; }); }
  /** Quien ya tenía guardado ve una sola vez qué trae la actualización. */
  private novedades(): string {
    if (this.p.novedad >= NOVEDADES) return ''; this.p.novedad = NOVEDADES; this.alCambiar();
    return `<aside class="nuevas"><small>ACTUALIZACIÓN</small><h2>FLUJO</h2><ul><li>${icono('ajustes')}<span>Imagen retro, suave o fuerte. Se cambia en opciones</span></li><li>${icono('aguja')}<span>La Hilandera estrena la puntadora y la lanzadera</span></li><li>${icono('impulso')}<span>Encadená movimientos distintos: el flujo da daño, velocidad y sostiene tu rango</span></li><li>${icono('gancho')}<span>Combos: matá justo después de un movimiento y ganás estilo y tiempo</span></li><li>${icono('castillo')}<span>Los puentes ahora van por dentro del castillo</span></li></ul><button data-visto>ENTENDIDO</button></aside>`;
  }
  verTitulo(): void { this.luce = null; const r = rachaDe(this.p, this.hoy()); this.abrir('titulo', `<div class="titulo"><h1>ASCENSO</h1><svg class="corte" viewBox="0 0 600 12" preserveAspectRatio="none"><path d="M0 8 Q300 2 600 5 L590 7 Q300 5 0 9 Z"/></svg><div class="pie"><button class="ppal" data-o="elegir" data-p>SUBIR</button><button data-o="dia">${icono('diario')}<small>CASTILLO DEL DÍA${r > 1 ? ` · ${r} SEGUIDOS` : ''}</small></button><button data-records>${icono('copa')}<small>RÉCORDS</small></button><button data-ajustes>${icono('ajustes')}<small>OPCIONES</small></button></div></div>${this.novedades()}`); this.en('[data-visto]', (b) => { b.closest('aside')!.remove(); }); }

  // ── Antes de subir ──
  private lucir(c: ClaseId): void { if (this.luce !== c) { this.luce = c; this.alLucir(c); } }
  private elegirClase(c: ClaseId): void { const u = this.p.ultima; if (u.clase !== c) u.arma = 0; u.clase = c; this.verClase(); }
  private kit(c: ClaseId): string { return `<ul class="kit">${HABILIDADES[c].map(([g, a]) => `<li>${icono(g)}<span>${HAB[g]}</span><kbd>${nombreTecla(this.p.teclas[a])}</kbd></li>`).join('')}</ul>`; }
  /** El castillo del día: el mismo para todos, con clase y reglas puestas. */
  verDia(d: Diario): void {
    const q = this.p.diario, ya = q.fecha === d.fecha, r = rachaDe(this.p, d.fecha), [, m, x] = d.fecha.split('-'), regla = (i: string, a: string, b: string): string => `<li>${icono(i)}<span><b>${a}</b>${b}</span></li>`; this.lucir(d.clase);
    this.abrir('dia', `<div class="prep"><section class="izq"><h3>CASTILLO DEL DÍA</h3><h2 class="fecha">${Number(x)}/${Number(m)}</h2><p>El mismo castillo y las mismas reglas para todos. Mañana cambia.</p><h3>REGLAS DE HOY</h3><ul class="reglas">${regla('filo', DIFICULTADES[d.dificultad].id, 'Dificultad fija')}${d.juramentos.map((j) => regla(j, juramento(j)!.nombre, juramento(j)!.texto)).join('')}</ul></section>
      <section class="luce"><h2>${NOMBRE[d.clase]}</h2><p>${FRASE[d.clase]}</p></section><section class="det"><h3>HABILIDADES</h3>${this.kit(d.clase)}<h3>TU MARCA DE HOY</h3><p class="gran">${ya ? q.puntos.toLocaleString('es') : '—'}</p><p>${ya ? `${q.gano ? 'Mataste el día · ' : ''}${q.veces} ${q.veces === 1 ? 'intento' : 'intentos'}` : 'Todavía no subiste hoy.'}</p><p class="racha${r ? ' si' : ''}">${icono('racha')}${r} ${r === 1 ? 'día seguido' : 'días seguidos'}${q.mejor > r ? ` · mejor: ${q.mejor}` : ''}</p></section></div>
      <footer class="barra"><button class="ico" data-o="titulo" aria-label="Volver">${icono('casa')}</button><span class="llena"></span><button class="ppal" data-o="subir-dia" data-p>SUBIR</button></footer>`);
  }
  verClase(): void {
    const u = this.p.ultima, m = this.p[u.infinito ? 'infinito' : 'normal'][u.clase], armada = this.p.armas.includes(u.clase), js = u.juramentos, por = (x: number): string => `×${x.toFixed(2).replace('.', ',')}`; this.lucir(u.clase);
    const armas = ARMAS[u.clase].map((a, i) => { const no = i === 1 && !armada; return `<button data-arma="${i}" class="${i === u.arma ? 'si' : ''}"${no ? ' disabled' : ''}>${icono(no ? 'candado' : a)}<b>${ARMA_TXT[a]}</b>${no ? '<i>Vencé a un jefe con esta clase</i>' : ''}</button>`; }).join('');
    const cajon = `<div class="cajon" role="group" aria-label="Juramentos"><header><h2>JURAMENTOS</h2><p>Reglas que te ponés para subir. Más difícil, más puntos. Hasta ${TOPE}.</p><b class="gran">${por(premioDe(js))}</b></header><div>${JURAMENTOS.map((j) => { const si = js.includes(j.id), no = !si && js.length >= TOPE; return `<button data-j="${j.id}" class="${si ? 'si' : ''}" aria-pressed="${si}"${no ? ' disabled' : ''}>${icono(j.id)}<span><b>${j.nombre}</b>${j.texto}</span><em>+${Math.round(j.premio * 100)} %</em></button>`; }).join('')}</div><button class="ppal" data-cajon>LISTO</button></div>`;
    this.abrir('clase', `<div class="prep"><nav class="izq" aria-label="Clase">${CLASES.map((c, i) => `<button class="${c === u.clase ? 'si' : ''}" data-c="${c}"><small>${i + 1}</small><b>${NOMBRE[c]}</b><svg viewBox="0 0 160 130" class="firma">${FIRMA[c]}</svg></button>`).join('')}</nav>
      <section class="luce"><h2>${NOMBRE[u.clase]}</h2><p>${FRASE[u.clase]}</p><div class="armas" role="group" aria-label="Arma">${armas}</div></section>
      <section class="det"><h3>HABILIDADES</h3>${this.kit(u.clase)}${m.altura || m.puntos ? `<h3>TU MEJOR MARCA</h3><p class="gran">${u.infinito ? `${Math.round(m.altura)} m` : m.puntos.toLocaleString('es')}</p>` : ''}</section></div>
      <footer class="barra"><button class="ico" data-o="titulo" aria-label="Volver">${icono('casa')}</button><div role="group" aria-label="Modo"><small>MODO</small><button data-modo="0" class="${u.infinito ? '' : 'si'}">MATAR EL DÍA</button><button data-modo="1" class="${u.infinito ? 'si' : ''}">INFINITO</button></div>
      <div role="group" aria-label="Dificultad"><small>DIFICULTAD</small>${DIFICULTADES.map((d, i) => { const no = i >= this.p.dificultades; return `<button data-dif="${i}" class="${i === u.dificultad ? 'si' : ''}"${no ? ` disabled title="${i === 2 ? 'Matá el día' : 'Matá el día en NOCHE'}"` : ''}>${no ? icono('candado') : ''}${d.id}</button>`; }).join('')}</div>
      <div class="votar"><small>JURAMENTOS</small><button data-cajon class="${js.length ? 'si' : ''}">${js.length ? `${js.map((j) => icono(j)).join('')}${por(premioDe(js))}` : 'NINGUNO +'}</button></div><div><small>CASTILLO</small><button data-s title="Otro castillo">${icono('dado')}${this.semilla}</button></div><span class="llena"></span><button class="ppal" data-o="jugar" data-p>SUBIR</button></footer>${this.cajon ? cajon : ''}`);
    this.en('[data-c]', (b) => { this.elegirClase(b.dataset.c as ClaseId); }); this.en('[data-arma]', (b) => { u.arma = Number(b.dataset.arma); this.verClase(); }); this.en('[data-modo]', (b) => { u.infinito = b.dataset.modo === '1'; this.verClase(); }); this.en('[data-dif]', (b) => { u.dificultad = Number(b.dataset.dif); this.verClase(); }); this.en('[data-cajon]', () => { this.cajon = !this.cajon; this.verClase(); });
    this.en('[data-j]', (b) => { const j = b.dataset.j as (typeof js)[number]; u.juramentos = js.includes(j) ? js.filter((x) => x !== j) : [...js, j]; this.verClase(); }); this.en('[data-s]', () => { this.semilla = 1 + Math.floor(Math.random() * 99999); this.verClase(); });
  }

  // ── Mejoras ──
  verOferta(o: Oferta, g: Partida): void {
    this.listo = performance.now() + 350;
    this.abrir('oferta', `<div class="oferta"><div class="cab">${icono(o.motivo)}${o.motivo === 'nivel' ? `<b>${g.nivel}</b>` : ''}</div><div class="cartas">${o.ops.map((q, i) => { const m = mejora(q.id), n = g.mejoras.n(q.id), caro = q.costo > 0 && g.reloj < q.costo + 5; return `<button class="mej r${m.r}${caro ? ' no' : ''}" data-i="${i}" style="animation-delay:${i * 60}ms"><small>${RAREZA[m.r]}</small>${icono(m.id)}<p>${m.texto}</p><span class="muescas">${Array.from({ length: m.max }, (_, k) => `<i class="${k < n ? 'ya' : k === n ? 'va' : ''}"></i>`).join('')}</span>${q.costo ? `<em>${icono('reloj')}−${q.costo}</em>` : ''}<kbd>${i + 1}</kbd></button>`; }).join('')}</div>${o.motivo === 'altar' ? '<button class="pasa" data-i="-1">SEGUIR <kbd>4</kbd></button>' : ''}</div>`);
    this.oferta = o; this.en('[data-i]', (b) => { this.tomar(Number(b.dataset.i)); }); if (document.pointerLockElement) { this.cx = innerWidth / 2; this.cy = innerHeight * 0.86; this.cursor.hidden = false; this.mover(0, 0); }
  }
  /** Con el ratón tomado, el cursor lo dibujamos nosotros: así no hay que soltar y volver a pedir el ratón en cada nivel. */
  mover(dx: number, dy: number): void { this.cx = Math.min(innerWidth - 4, Math.max(4, this.cx + dx)); this.cy = Math.min(innerHeight - 4, Math.max(4, this.cy + dy)); this.cursor.style.transform = `translate(${this.cx}px, ${this.cy}px)`; const b = document.elementFromPoint(this.cx, this.cy)?.closest('[data-i]'); this.el.querySelectorAll('[data-i]').forEach((x) => { x.classList.toggle('sobre', x === b); }); }
  private tomar(i: number): void { if (!this.oferta || performance.now() < this.listo) return; if (this.alMejorar(i)) this.alTocar(true); }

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
    this.abrir('records', `<div class="records"><h2>RÉCORDS</h2><div class="cols"><table><caption>${icono('castillo')} MATAR EL DÍA</caption><tr><td></td><td>${icono('sol')}</td><td>${icono('reloj')}</td><td>${icono('puntos')}</td></tr>${f('normal')}</table><table><caption>${icono('infinito')} INFINITO</caption><tr><td></td><td>${icono('sube')}</td><td></td><td>${icono('puntos')}</td></tr>${f('infinito')}</table></div>
      <div class="logros">${CLASES.map((k) => c(q.armas.includes(k), ARMAS[k][1], ARMA_TXT[ARMAS[k][1]], `Un jefe con ${NOMBRE[k].toLowerCase()}`)).join('')}${c(q.mejoras.includes('ladron'), 'ladron', 'Mejora: más tiempo', 'Dos jefes en una subida')}${c(q.mejoras.includes('eclipse'), 'eclipse', 'Mejora: mucho daño', 'Matá el día o llegá a 200 m')}${c(q.dificultades > 2, 'eclipse', 'NOCHE', 'Matá el día')}${c(q.dificultades > 3, 'muerte', 'ECLIPSE', 'Matá el día en NOCHE')}</div><div class="logros chicos">${JURAMENTOS.map((j) => c(q.jurados.includes(j.id), j.id, j.nombre, `Matá el día con ${j.nombre.toLowerCase()}`)).join('')}${c(q.diario.mejor > 0, 'racha', `Racha: ${q.diario.mejor}`, 'Jugá el castillo de hoy')}</div><button class="ppal" data-volver data-p>LISTO</button></div>`); this.en('[data-volver]', () => { this.volver(); });
  }

  verFin(g: Partida, nov: Novedad[]): void {
    const r = g.resumen(), dato = (i: string, v: string | number): string => `<div>${icono(i)}<b>${v}</b></div>`, marca = nov.some((n) => n.t === 'record' || n.t === 'diario'), gana = nov.filter((n) => n.t !== 'record' && n.t !== 'diario');
    const pinta = (n: Novedad): string => n.t === 'arma' ? `${icono(ARMAS[n.id as ClaseId][1])}<b>${ARMA_TXT[ARMAS[n.id as ClaseId][1]]}</b>` : n.t === 'mejora' ? `${icono(n.id)}<b>${mejora(n.id).texto}</b>` : n.t === 'juramento' ? `${icono(n.id)}<b>${juramento(n.id)!.nombre} CUMPLIDO</b>` : `${icono('eclipse')}<b>${DIFICULTADES[Number(n.id)].id}</b>`;
    this.abrir('fin', `<div class="fin ${r.fin}"><canvas id="fin-mapa"></canvas><div class="der">${icono(r.fin === 'gano' ? 'sol' : r.fin === 'tiempo' ? 'reloj' : 'muerte', 'sello')}<h2>${r.fin === 'gano' ? 'EL DÍA HA MUERTO' : r.fin === 'tiempo' ? 'CAYÓ LA NOCHE' : 'CAÍSTE'}</h2>${marca ? `<div class="nuevo">${icono('copa')} RÉCORD</div>` : ''}${r.juramentos.length || r.diario ? `<div class="votos">${r.diario ? `<span>${icono('diario')}<b>EL DE HOY${this.p.diario.racha > 1 ? ` · ${this.p.diario.racha} DÍAS` : ''}</b></span>` : ''}${r.juramentos.map((j) => `<span title="${juramento(j)!.texto}">${icono(j)}<b>${juramento(j)!.nombre}</b></span>`).join('')}${r.juramentos.length ? `<em>×${premioDe(r.juramentos).toFixed(2).replace('.', ',')}</em>` : ''}</div>` : ''}<canvas id="fin-hoja"></canvas>
      <div class="datos">${dato('sube', r.infinito ? `${Math.round(r.altura)} m` : `${Math.round((100 * r.paso) / Math.max(1, r.pasos - 1))}%`)}${dato('reloj', reloj(r.t))}${dato('puntos', r.puntaje.toLocaleString('es'))}${dato('bajas', r.bajas)}${dato('jefe', r.jefes)}${dato('nivel', r.nivel)}${dato('parry', r.parrys)}${dato('velocidad', `${Math.round(r.velMax * 3.6)} km/h`)}<b class="rango">${LETRAS[r.rango]}</b></div>
      <div class="tengo corto">${r.mejoras.map(([id, n]) => `<span class="r${mejora(id).r}" title="${mejora(id).texto}">${icono(id)}<b>${n}</b></span>`).join('')}</div>${gana.length ? `<div class="gana">${gana.map((n) => `<div>${pinta(n)}</div>`).join('')}</div>` : ''}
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
