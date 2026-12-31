// HUD: la hoja vista de canto. Trazos finos, casi sin palabras. Solo lee la partida y sus sucesos.
import { aConector } from '../sim/castillo.ts';
import { MUNDO, UTILES } from '../historia.ts';
import type { LienzoId } from '../sim/lienzos.ts';
import { ESTAMPA } from '../render/estampa.ts';
import { Artillera, Cazador, KIT, PATEA, Pendulo, type ClaseId } from '../sim/clases.ts';
import { Hilandera } from '../sim/hilandera.ts';
import { Veladora } from '../sim/veladora.ts';
import { LETRAS } from '../sim/estilo.ts';
import { N } from '../sim/numeros.ts';
import type { Partida, Sucedido } from '../sim/partida.ts';
import type { ClasePrueba } from '../sim/sellos.ts';
import { nombreTecla } from '../entrada.ts';
import type { Accion } from '../progreso.ts';
import { mejora } from '../sim/mejoras.ts';
import { fraccion } from '../render/escena.ts';
import { P, css } from '../render/paleta.ts';
import { hayIcono, icono } from './iconos.ts';
import { cifras, recortes } from './recortes.ts';
import { atras, rumbos } from '../sim/salida.ts';
import { MALES, type Mal } from '../sim/males.ts';
/** El icono de lo que dio tiempo. */ const DE: Record<string, string> = { parry: 'parry', jefe: 'jefe', sol: 'sol', salida: 'mapa' };
import type { Region } from '../sim/obra.ts';
import type { V3 } from '../sim/vec.ts';
import { CAPOS, NOMBRE_EVENTO, type Evento } from '../sim/raros.ts';
import { vale } from '../sim/presagio.ts';
import { lacre } from '../sim/grabados.ts';
import { dibujarCerca, nombreRegion } from './mapa.ts';

/** Icono de cada habilidad y la acción que la dispara. */
export const HABILIDADES: Record<ClaseId, [string, Accion][]> = {
  cazador: [['katana', 'fuego'], ['desvio', 'alt'], ['dash', 'impulso'], ['patada', 'patada'], ['gancho', 'especial'], ['tajo', 'final']], artillera: [['cohete', 'fuego'], ['escopeta', 'alt'], ['impulso', 'impulso'], ['planeo', 'salto'], ['caldera', 'especial'], ['salva', 'final']], pendulo: [['disco', 'fuego'], ['lance', 'alt'], ['impulso', 'impulso'], ['patada', 'patada'], ['clava', 'especial'], ['caza', 'final']],
  veladora: [['farol', 'fuego'], ['vela', 'alt'], ['impulso', 'impulso'], ['patada', 'patada'], ['trueque', 'especial'], ['misa', 'final']],
  hilandera: [['aguja', 'fuego'], ['hilo', 'alt'], ['impulso', 'impulso'], ['patada', 'patada'], ['jala', 'especial'], ['cierre', 'final']],
};
/** Las habilidades con lo que se haya cambiado en el menú. */
export const habilidades = (c: ClaseId, kit: readonly number[] = [0, 0]): [string, Accion][] => HABILIDADES[c].map(([i, a]) => [a === 'alt' ? KIT[c].alt[kit[0]] ?? i : a === 'especial' ? KIT[c].especial[kit[1]] ?? i : i, a]);
const DE_MOV: Record<string, string> = { 'salto-aire': 'salto', pared: 'pared', 'salto-pared': 'trepamuros', slide: 'slide', impulso: 'impulso', riel: 'riel', barra: 'trapecio', trepa: 'trepamuros', surca: 'marea', 'corriente-lanza': 'aliento', gancho: 'gancho', embiste: 'dash', lance: 'lance', bota: 'suela' };
const DE_TIPO: Record<string, string> = { voladora: 'patada', corte: 'katana', remate: 'katana', embiste: 'dash', tajo: 'tajo', explosion: 'cohete', escopeta: 'escopeta', contra: 'contrafuego', fuelle: 'fuelle', disco: 'disco', lance: 'lance', caza: 'caza', parry: 'parry', devuelta: 'desvio', bola: 'desvio', onda: 'salto', peligro: 'sol', rayo: 'rayo', brasa: 'brasa', detona: 'detona', meteoro: 'meteoro', estela: 'estela', orbita: 'orbita', 'onda-filo': 'media-luna', latigazo: 'latigazo', choque: 'choque', alba: 'alba', riel: 'riel', aguja: 'aguja', hebra: 'jala', hilo: 'hilo', honda: 'honda', nudo: 'nudo-ciego', descarrile: 'descarrile', olla: 'olla', brasero: 'suelo', cierre: 'cierre', quiebre: 'quiebre', patada: 'patada', estampa: 'puntera', bolos: 'bolos', ejecuta: 'patada', pisoton: 'suela', caldero: 'caldero', abre: 'escudo' };
/** El dibujo de cada cosa que hace daño; los enemigos usan el suyo. */
const DE_CAUSA: Record<string, string> = { vacio: 'c-vacio', fundido: 'c-fundido', prensa: 'c-prensa', cuchilla: 'c-cuchilla', bola: 'c-bola', onda: 'c-onda', rayo: 'c-rayo', pisoton: 'c-prensa', brasero: 'c-fundido', tinta: 'e-tintero', humo: 'e-sahumador', esporas: 'e-seta' };
/** La prueba se reconoce por el mismo dibujo que está tallado sobre su puerta. */
const DE_PRUEBA: Record<ClasePrueba, string> = { aire: 'despegue', riel: 'reloj', cadena: 'cadena' };
const $ = <T extends HTMLElement = HTMLElement>(s: string): T => document.querySelector(s) as T;
/** El decreto del lugar, con la firma de quien manda. */ const g0 = (l: LienzoId): string => `<i>«${MUNDO[l].decreto}»<small>${MUNDO[l].tirano}</small></i>`;
/** Escribe un estilo solo si cambia. */ const puestos = new WeakMap<HTMLElement, Record<string, string>>();
const pon = (e: HTMLElement, k: string, v: string): void => { let p = puestos.get(e); if (!p) puestos.set(e, (p = {})); if (p[k] !== v) { p[k] = v; e.style.setProperty(k, v); } };

export class Hud {
  private raiz = $('#hud'); private hoja = $<HTMLCanvasElement>('#hoja'); private mira = $<HTMLCanvasElement>('#mira'); private cifra = $('#cifra'); private deltas = $('#deltas'); private vida = $('#vida'); private tajo = $('#tajo'); private letra = $('#letra'); private barraE = $('#barra-e'); private lista = $('#lista'); private avisos = $('#avisos'); private habs = $('#habs'); private olas = $('#olas'); private mapa = $<HTMLCanvasElement>('#mapa');
  private tictac = 0; private gana = 0; private marca = 0; private cargo = true; /** Destello de la mira al terminar de recargar. */ private suena1 = 0; private mata = 0; private golpes: { a: number; t: number }[] = []; private verMapa = false; private jefe = $('#jefe'); private nivel = $('#nivel'); private mejoras = $('#mejoras'); private puntos = $('#puntos'); private pura = 0;
  /** Los impulsos, como placas reveladas. */ private placas: HTMLElement[] = [];
  teclas: Record<Accion, string> | null = null; /** Por dónde pasó: lo dibuja el mapa. */ private huella: V3[] = []; private heridas = 0; private herida = 0;
  /** El capo de la sala: su nombre y lo que le queda. */ private capo = (() => { const e = document.createElement('div'); e.id = 'capo'; e.className = 'barra-jefe'; e.hidden = true; $('#reloj').append(e); return e; })(); private capoId = 0;
  /** Qué lo golpeó: su cara al lado de la mira, un instante. */
  private culpar(causa: string, s = 0, largo = false): void { const k = DE_CAUSA[causa] ?? `e-${causa}`; if (!hayIcono(k)) return; this.culpa.querySelectorAll('div').forEach((e) => { e.remove(); }); this.flota(this.culpa, `${icono(k)}${s >= 1 ? `<b>−${Math.round(s)}</b>` : ''}`, largo ? 'quien largo' : 'quien', largo ? 2600 : 1500); }
  private culpa = (() => { const e = document.createElement('div'); e.id = 'culpa'; $('#hud').append(e); return e; })();
  empezar(g: Partida): void { this.capoId = 0; this.capo.hidden = true; this.habs.innerHTML = habilidades(g.clase.id, g.clase.kit).map(([i, t]) => `<div class="hab"><i></i>${icono(i)}<kbd>${nombreTecla(this.teclas![t])}</kbd></div>`).join('') + '<div class="hab util" hidden></div>'; this.utilDe = ''; this.raiz.classList.toggle('sin-vida', g.conReloj); this.huella = []; this.llega = null; this.caras.clear(); this.acecho.innerHTML = ''; this.cine(false); this.raiz.classList.remove('dorada'); this.jefe.hidden = true; this.pintarMejoras(g); this.vida.innerHTML = `${icono('tinta')}<span class="num"></span><span class="placas">${`<u>${icono('dash')}</u>`.repeat(g.jugador.cargas)}</span>`; this.placas = [...this.vida.querySelectorAll<HTMLElement>('.placas u')]; this.lista.innerHTML = this.avisos.innerHTML = this.olas.innerHTML = ''; this.golpes = []; this.mostrar(true); this.region(g.castillo.tramos[0].region); if ($('#telon').className === 'carga') this.ensayar(); }
  /** La primera vez que el navegador pinta un filtro, una máscara o un recorte nuevo se traba más de cien milisegundos. Detrás del telón se pinta un ejemplar de cada cosa que aparece peleando. */
  private ensayado = false; private ensayar(): void {
    if (this.ensayado) return; this.ensayado = true; const l: HTMLElement[] = [], nuevo = (donde: HTMLElement, cls: string, html: string): HTMLElement => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; donde.append(e); l.push(e); return e; }, copia = (de: HTMLElement, cls: string): HTMLElement => { const e = de.cloneNode(true) as HTMLElement; e.className = cls; de.after(e); l.push(e); return e; };
    nuevo(this.culpa, 'quien', `${icono('e-enjambre')}<b>−9</b>`); for (const c of ['', 'pega']) { const e = nuevo(this.acecho, c, `<i></i>${icono('e-tirador')}`); e.dataset.n = '×2'; e.style.transform = `translate(${c ? 200 : -200}px, 0)`; }
    for (const c of ['ent', 'ent pel', 'ent combo']) nuevo(this.lista, c, `${icono('parry')}<span>${c === 'ent combo' ? recortes('COMBO') : '+99'}</span>`); for (const c of ['mas', 'menos', 'mas de']) nuevo(this.deltas, c, `${icono('parry')}+1.0`);
    LETRAS.forEach((t, i) => { const e = copia(this.letra, 'sube'); e.textContent = t; e.dataset.r = String(i); }); copia(this.tajo, 'llena').style.setProperty('--k', '1'); copia(this.vida, 'baja canto pega'); copia(this.agonia, 'va').style.setProperty('--a', '1'); this.falla(); setTimeout(() => { l.forEach((e) => { e.remove(); }); }, 700);
  }
  /** Las mejoras juntadas, con el número de copias. */
  /** Solo las que mandan: las seis más raras, y a igual rareza las últimas. La lista entera está en la pausa. */
  private pintarMejoras(g: Partida): void { const l = [...g.mejoras.tiene].map(([id, n], i) => ({ id, n, i, r: mejora(id).r })), q = [...l].sort((a, b) => b.r - a.r || b.i - a.i).slice(0, 6), mas = l.length - q.length; this.mejoras.innerHTML = q.map(({ id, n, r }) => `<span class="r${r}">${icono(id)}${n > 1 ? `<b>${n}</b>` : ''}</span>`).join('') + (mas > 0 ? `<small>+${mas}</small>` : ''); }
  /** Los censores te rastrean: la imagen se cierra desde los bordes y aparecen sus miras. Queda poco. */
  private agonia = $('#agonia'); private ojos = (() => { const l = [[4, 20], [93, 28], [9, 72], [88, 78], [12, 9], [87, 11], [3, 47], [95, 54], [14, 89], [84, 91], [17, 38], [81, 62]]; this.agonia.innerHTML = l.map(([x, y], i) => `<i style="left:${x}%;top:${y}%;--s:${(0.75 + ((i * 7) % 5) * 0.17).toFixed(2)};animation-delay:-${i * 0.7}s"><b></b></i>`).join('') + '<u></u>'; return [...this.agonia.querySelectorAll('i')]; })(); private grande = this.agonia.querySelector('u')!; private seg = 0;
  private agonizar(g: Partida): void {
    const q = g.fin ? 0 : g.conReloj ? 1 - g.reloj / 22 : 1 - g.jugador.vida / 32, a = Math.max(0, Math.min(1, q)); this.agonia.style.setProperty('--a', a.toFixed(3)); this.agonia.classList.toggle('va', a > 0); this.ojos.forEach((o, i) => { o.classList.toggle('abre', a > 0.12 + i * 0.065); });
    const s = g.conReloj && !g.fin && g.reloj < 10 ? Math.ceil(g.reloj) : 0; if (s !== this.seg) { this.seg = s; this.grande.textContent = s ? String(s) : ''; if (s) this.repite(this.grande, 'late'); }
  }
  mostrar(si: boolean): void { this.raiz.hidden = !si; if (!si) this.mapaVer(false); }
  mapaVer(si: boolean): void { this.verMapa = si; this.mapa.hidden = !si; }
  /** En grupo la mejora llega sola: un rodillo chico al costado, sin frenar a nadie. */
  private regalo(id: string, g: Partida): void { const m = mejora(id), otros = [...g.mejoras.tiene.keys(), 'filo', 'pulso', 'temple', 'sangria', 'brasa', 'nivel'], e = document.createElement('div'); e.className = `regalo r${m.r}`; e.innerHTML = `<small>MEJORA NUEVA</small><span class="tambor"><span class="tira-r">${Array.from({ length: 9 }, (_, k) => `<i>${icono(k ? otros[(k * 5) % otros.length] : id)}</i>`).join('')}</span></span><b>${m.nombre}</b><p>${m.texto}${m.contra ? `. ${m.contra}` : ''}</p>`; $('#hud').querySelector('.regalo')?.remove(); $('#hud').append(e); setTimeout(() => { e.remove(); }, 5600); }
  /** El compañero se llevó una carta. */ llevo(c: ClaseId, id: string): void { this.flota(this.avisos, `${icono(`k-${c}`)}${icono(id)}<b>${mejora(id).nombre}</b>`, 'libre llevo', 2600); }
  private flota(donde: HTMLElement, html: string, cls: string, ms: number): void { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; donde.append(e); setTimeout(() => { e.remove(); }, ms); while (donde.children.length > 5) donde.firstElementChild!.remove(); }
  private repite(e: HTMLElement, cls: string): void { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
  /** El jefe que está entrando: su nombre espera a que se plante, y su barra a que termine la escena. */
  private llega: { nombre: string; barra: string; t: number } | null = null;
  plantar(): void { const l = this.llega; if (!l) return; if (l.nombre) this.flota(this.avisos, recortes(l.nombre), 'region nombre', 2700); l.t = Math.min(l.t, 1.5); }
  /** Presentación de jefe: solo queda su nombre. */
  cine(si: boolean): void { this.raiz.classList.toggle('cine', si); if (!si && this.llega) this.llega.t = 0.15; }
  /** Solo nombres propios: dónde estás y a quién tenés enfrente. Qué hacer lo muestra el castillo, y la historia está en el cuaderno. */
  private sellosH = -1;
  private region(r: Region): void { this.avisos.querySelectorAll('.region').forEach((e) => { e.remove(); }); this.flota(this.avisos, recortes(nombreRegion[r]), 'region', 2600); }
  /** Al cruzar solo se dice dónde se está: lo que hay que leer lo cuenta la ficha (reino.ts), con el juego detenido. */
  private mundo(l: LienzoId): void { this.avisos.querySelectorAll('.mundo').forEach((e) => { e.remove(); }); this.flota(this.avisos, `<b>${recortes(MUNDO[l].nombre)}</b>`, 'mundo', 1800); }
  /** Los colores y la letra de la interfaz siguen al mundo. */
  private piel(g: Partida): void { if (this.raiz.dataset.mundo !== g.lienzo) { this.raiz.dataset.mundo = g.lienzo; const [a, b, c] = ESTAMPA[g.lienzo].portal.map((h) => `#${h.toString(16).padStart(6, '0')}`), s = this.raiz.style; s.setProperty('--m0', a); s.setProperty('--m1', b); s.setProperty('--m2', c); this.rotulo.textContent = g.lienzo === 'alba' ? '' : MUNDO[g.lienzo].nombre; } this.umbral(g); }
  /** Lo prestado: cambia de dibujo al cruzar, y muestra sus dos cargas. */
  private utilDe = '';
  private util(g: Partida): void {
    const e = this.habs.lastElementChild as HTMLElement, q = g.presta, k = q.k ?? ''; if (k !== this.utilDe) { this.utilDe = k; e.hidden = !k; if (k) { e.innerHTML = `<i></i>${icono(`p-${k}`)}<span class="usos"></span><kbd>${nombreTecla(this.teclas!.prestado)}</kbd>`; this.repite(e, 'llega'); } } if (!k) return;
    const fila = e.querySelector('.usos'), n = Math.round(q.tope); if (fila && fila.childElementCount !== n) fila.innerHTML = '<u></u>'.repeat(n);
    e.style.setProperty('--k', String(q.ficha ? 1 : Math.min(1, q.carga))); e.classList.toggle('no', q.carga < 0.999 && !q.ficha); e.classList.toggle('ficha', !!q.ficha); e.querySelectorAll('u').forEach((x, i) => { x.classList.toggle('va', q.carga >= i + 0.999); });
  }
  /** Al acercarse a una puerta abierta dice qué hay del otro lado: en una horqueta se elige sabiendo. */
  private rotulo = $('#rotulo'); private cartel = $('#umbral'); private cartelDe: string = '';
  /** De un punto del mundo a la pantalla, de -1 a 1; la pone quien tiene la cámara. */ proyecta: (p: V3) => { x: number; y: number; z: number } = () => ({ x: 0, y: 0, z: 2 });
  /** La flecha de la salida: marca la puerta si se ve y, si no, el camino. Con poco reloj crece, late más rápido y cambia de color. */
  private guias = (() => { const e = document.createElement('div'); e.id = 'guias'; $('#hud').append(e); return e; })(); private libreDesde = 0; private guiaDe = -1; private rumbo: ReturnType<typeof rumbos> = []; private tRumbo = 0;
  private guiar(g: Partida, dt: number, yaw: number): void {
    if (g.tramo !== this.guiaDe) { this.guiaDe = g.tramo; this.libreDesde = 0; this.tRumbo = 0; } this.tRumbo -= dt; if (this.tRumbo <= 0) { this.tRumbo = 0.12; this.rumbo = rumbos(g, this.libreDesde); } const l = this.rumbo; this.libreDesde = l.length ? this.libreDesde + dt : 0;
    while (this.guias.children.length < l.length) { const e = document.createElement('div'); e.innerHTML = '<svg viewBox="-50 -50 100 100"><path d="M-40-17H2V-42L46 0 2 42V17H-40Z"/></svg><b>SALIDA</b><i></i>'; this.guias.append(e); this.repite(e, 'nace'); }
    [...this.guias.children].forEach((q, i) => {
      const e = q as HTMLElement, r = l[i]; if (e.hidden !== !r) { e.hidden = !r; if (r) this.repite(e, 'nace'); } if (!r) return; const s = this.proyecta(r.p), ve = s.z < 1 && Math.abs(s.x) < 0.82 && Math.abs(s.y) < 0.7, w = innerWidth / 2, h = innerHeight / 2; let x = s.x, y = -s.y, giro = 90;
      if (!ve) { const a = Math.atan2(r.p.x - g.jugador.pos.x, r.p.z - g.jugador.pos.z) - yaw, u = -Math.sin(a), v = s.z < 1 ? Math.max(-0.9, Math.min(0.9, -s.y)) : -Math.cos(a) * 0.9, k = 1 / Math.max(Math.abs(u) / 0.8, Math.abs(v) / 0.62, 0.001); x = u * k; y = v * k; if (y > 0.4) y = 0.4; giro = (Math.atan2(y * h, x * w) * 180) / Math.PI; }
      pon(e, 'transform', `translate(${(x * w).toFixed(0)}px,${(y * h).toFixed(0)}px)`); pon(e, '--giro', `${giro.toFixed(0)}deg`); pon(e, '--k', (0.9 + r.apura * 0.75).toFixed(2)); pon(e, '--late', `${(0.95 - r.apura * 0.6).toFixed(1)}s`); e.classList.toggle('apura', r.apura > 0.45); const t = e.lastElementChild!, m = `${Math.round(r.lejos)} m`; if (t.textContent !== m) t.textContent = m;
    });
  }
  /** Los males que se llevan encima: nombre, qué hacen y lo que falta. Y la mancha, sobre la imagen. */
  private males = (() => { const e = document.createElement('div'); e.id = 'males'; $('#hud').append(e); return e; })(); private lente = (() => { const e = document.createElement('div'); e.id = 'lente'; e.innerHTML = [[24, 30, 34, 12], [66, 24, 27, 80], [78, 66, 36, 200], [36, 72, 30, 310], [52, 48, 15, 45]].map(([x, y, s, r]) => `<svg viewBox="-60 -60 120 120" style="left:${x}%;top:${y}%;width:${s}vmin;rotate:${r}deg"><path d="M0-42C15-50 21-31 31-28 46-24 50-8 40 2 34 9 45 22 33 31 22 39 16 26 8 34 0 55-14 44-13 32-13 24-30 34-37 21-43 8-29 5-34-4-45-20-30-33-19-28-10-24-12-38 0-42Z"/><path d="M-4 30V56Q0 62 4 56V30Z"/><circle cx="46" cy="38" r="5"/><circle cx="-46" cy="-34" r="6"/></svg>`).join(''); $('#hud').append(e); return e; })(); private malesDe = '';
  private aquejado(g: Partida): void {
    const d = g.males.de, l = Object.keys(d) as Mal[], k = l.join(); if (k !== this.malesDe) { this.malesDe = k; this.males.innerHTML = l.map((m) => `<div data-m="${m}">${icono(hayIcono(MALES[m].icono) ? MALES[m].icono : 'reloj')}<p><b>${MALES[m].nombre}</b><span>${MALES[m].texto}</span></p><u></u></div>`).join(''); this.raiz.classList.toggle('reves', !!d.reves); }
    for (const e of this.males.children) { const m = (e as HTMLElement).dataset.m as Mal; pon(e as HTMLElement, '--k', Math.max(0, Math.min(1, (d[m] ?? 0) / MALES[m].dura)).toFixed(2)); } pon(this.lente, 'opacity', Math.min(1, (d.mancha ?? 0) / 1.2).toFixed(2));
  }
  private umbral(g: Partida): void {
    const c = g.castillo.tramos[g.tramo], j = g.jugador; let hacia: LienzoId | '' = ''; if (c && !(g.director.encuentro?.cierre && g.director.encuentro.tramo === g.tramo)) c.dato.salidas.forEach((s, n) => { const p = aConector(c, s).p, x = p.x - j.pos.x, y = p.y - j.pos.y, z = p.z - j.pos.z, d = Math.hypot(x, z); if (d < 13 && d > 0.5 && Math.abs(y) < 5 && (Math.sin(j.yaw) * x + Math.cos(j.yaw) * z) / d > 0.75) { const l = g.mundoTras(g.tramo, n); if (l !== g.lienzo) hacia = l; } }); const propio = hacia ? g.o.cartel : undefined;
    const vuelve = !hacia && atras(g), k = vuelve ? 'atras' : hacia; if (k === this.cartelDe) return; this.cartelDe = k; this.cartel.classList.toggle('ve', !!k); this.cartel.classList.toggle('vuelve', vuelve); if (vuelve) this.cartel.innerHTML = `<b>${recortes('POR ACÁ NO')}</b><span>Es la sala anterior: la salida está del otro lado</span>`; else if (hacia) { const w = MUNDO[hacia as LienzoId], m = propio ? { nombre: propio.nombre, regla: propio.texto } : w; this.cartel.innerHTML = `<b>${recortes(m.nombre)}</b><span>${m.regla}</span>`; this.cartel.style.setProperty('--c', `#${ESTAMPA[hacia as LienzoId].portal[1].toString(16).padStart(6, '0')}`); }
  }
  suelta(): void { this.flota(this.avisos, icono('libro'), 'libre', 1800); }
  /** Quién llegó y no se ve: su retrato en el borde de la pantalla, hacia donde está. En PRESAGIO se queda, tenue, y se enciende cuando va a pegar. */
  private acecho = (() => { const e = document.createElement('div'); e.id = 'acecho'; $('#hud').append(e); return e; })(); private caras = new Map<number, { el: HTMLElement; t: number }>();
  private acechar(g: Partida, dt: number, yaw: number): void {
    const p = g.jugador.pos, w = innerWidth / 2, h = innerHeight / 2; for (const [id, c] of this.caras) if (!g.rivales.some((e) => e.id === id && e.vida > 0)) { c.el.remove(); this.caras.delete(id); }
    const orden = g.rivales.filter((e) => this.caras.has(e.id)).sort((a, b) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - Math.hypot(b.pos.x - p.x, b.pos.z - p.z)); let n = 0; const puestos: { a: number; k: string; n: number; el: HTMLElement }[] = [];
    for (const e of orden) {
      const c = this.caras.get(e.id)!; if (e.estado !== 'nace' || e.t > 0) c.t += dt; const dx = e.pos.x - p.x, dz = e.pos.z - p.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - yaw, visto = Math.cos(a) > 0.66, pega = e.aviso > 0.05 && l < 45, dura = g.pres ? 4 : 2.6, k = visto || c.t <= 0 || n >= 8 ? 0 : pega ? 1 : c.t < dura ? Math.min(1, (dura - c.t) * 2) : g.pres ? 0.5 : 0, junto = k > 0 ? puestos.find((q) => q.k === e.k && Math.cos(q.a - a) > 0.95) : undefined;
      if (junto) { junto.n++; junto.el.dataset.n = `×${junto.n}`; if (pega) junto.el.classList.add('pega'); pon(c.el, 'opacity', '0'); continue; } // un grupo es un solo retrato, con cuántos son
      if (k > 0) { n++; puestos.push({ a, k: e.k, n: 1, el: c.el }); if (c.el.dataset.n) c.el.dataset.n = ''; const x = -Math.sin(a), y = -Math.cos(a), q = 1 / Math.max(Math.abs(x) / 0.88, Math.abs(y) / 0.72), s = (pega ? 1.25 : 1) * Math.max(0.62, 1.2 - l / 60) * (1 + 0.6 * Math.max(0, 1 - c.t * 4)); pon(c.el, 'transform', `translate(${(x * q > 0.66 && y * q > -0.6 && y * q < 0 ? 0.66 * w : x * q * w).toFixed(1)}px,${(y * q * h).toFixed(1)}px) translate(-50%, -50%) scale(${s.toFixed(2)})`); pon(c.el, '--a', `${Math.atan2(y, x).toFixed(3)}rad`); c.el.classList.toggle('pega', pega); }
      pon(c.el, 'opacity', k.toFixed(2));
    }
  }
  /** La interfaz también falla: un instante corrida de su lugar. */ private falla(): void { this.repite(this.raiz, 'falla-ya'); }
  /** Lo que grita quien sale de la jaula. */
  private globo(t: string, n: number): void { this.globos.innerHTML = ''; this.flota(this.globos, `<p>${t}</p>`, `globo g${n}`, 2600); }
  private globos = (() => { const e = document.createElement('div'); e.id = 'globos'; $('#hud').append(e); return e; })();
  /** Las jaulas de la sala: cuántas hay y cuántas ya se abrieron. */ private jaulas = (() => { const e = document.createElement('div'); e.id = 'jaulas'; $('#hud').append(e); return e; })(); private jaulasDe = '';
  private contarJaulas(g: Partida): void { const q = g.enemigos.filter((e) => e.k === 'preso' && e.vida > 0 && e.tramo === g.tramo).length, a = g.jaulas.get(g.tramo) ?? 0, k = q ? `${a}/${a + q}` : ''; if (k === this.jaulasDe) return; this.jaulasDe = k; this.jaulas.classList.toggle('ve', !!k); if (k) { this.jaulas.innerHTML = `${icono('preso')}${Array.from({ length: a + q }, (_, i) => `<u class="${i < a ? 'va' : ''}"></u>`).join('')}`; this.repite(this.jaulas, 'pega'); } }
  suceso(s: Sucedido, g: Partida): void {
    const d = s.d;
    switch (s.t) {
      case 'tiempo': if (d.de === 'salida' && d.s >= 0.5) this.flota(this.avisos, `<b>${recortes('SALIDA')}</b><i>se cobran +${d.s.toFixed(1).replace('.', ',')} s</i>`, 'cobra', 1500); if (d.s >= 0.5) { this.gana = 1; this.flota(this.deltas, `${DE[d.de as string] ? icono(DE[d.de as string]) : ''}+${d.s.toFixed(1)}`, d.de ? 'mas de' : 'mas', d.de ? 1300 : 900); } else if (d.s <= -0.5) this.flota(this.deltas, `−${(-d.s).toFixed(1)}`, 'menos', 900); break;
      case 'caida': if (d.s) this.flota(this.deltas, `−${d.s}`, 'menos', 900); break;
      case 'aparece': if (d.id && hayIcono(`e-${d.k}`) && !this.caras.has(d.id) && g.rivales.some((e) => e.id === d.id)) { const el = document.createElement('div'); el.innerHTML = `<i></i>${icono(`e-${d.k}`)}`; el.style.opacity = '0'; this.acecho.append(el); this.caras.set(d.id, { el, t: 0 }); } break;
      case 'regalo': this.regalo(d.id, g); break; case 'mejora': this.pintarMejoras(g); break; case 'nivel': this.repite(this.nivel, 'pega'); break;
      case 'jefe': this.jefe.hidden = true; this.avisos.innerHTML = ''; this.llega = { nombre: d.nombre, barra: `<h3>${recortes(d.nombre)}</h3><div><i></i><u style="left:33%"></u><u style="left:66%"></u></div>`, t: 9 }; break;
      case 'jefe-huye': this.jefe.hidden = true; this.llega = null; this.flota(this.avisos, `<small>ETAPA ${d.etapa} DE 3</small><b>${recortes('SE ESCAPA')}</b><u>SE ABRIÓ LA COMPUERTA</u>`, 'grita cae', 3000); this.falla(); break; case 'jefe-asoma': this.flota(this.avisos, '<i>Sigue tirando cosas desde arriba. Devolverle un disparo lo calla un rato.</i>', 'cobra pista', 3600); break;
      case 'piso': this.flota(this.avisos, `<b>${recortes(`PISO ${Number(d.n) + 1} DE 3`)}</b>`, 'grita cae', 1700); break; case 'sube-final': this.flota(this.avisos, `<b>${recortes('HARDLINE SUBE')}</b><u>${g.socio ? 'HAY QUE SEGUIRLO' : 'LA TINTA VIENE ATRÁS'}</u>`, 'grita cae', 3000); this.falla(); break; case 'dia-cae': this.flota(this.avisos, `<b>${recortes('AHORA')}</b>`, 'grita cae', 1200); break;
      case 'planchas': this.flota(this.avisos, `<i>${icono('plancha')} +${d.n} ${d.n > 1 ? 'planchas' : 'plancha'}: ${d.golpes ? `${d.golpes} ${d.golpes > 1 ? 'golpes recibidos' : 'golpe recibido'}` : 'ni un golpe recibido'}</i>`, 'cobra pista', 2600); break; case 'reimprime': this.flota(this.avisos, `<b>${recortes('HOJA EN BLANCO')}</b>`, 'grita cae', 2400); this.falla(); this.pintarMejoras(g); break;
      case 'crecida': this.flota(this.avisos, `<b>${recortes('SUBE LA TINTA')}</b><u>HAY QUE TREPAR</u>`, 'grita cae', 2600); break; case 'ola': this.flota(this.avisos, `<b>${recortes('SALTAR')}</b>`, 'grita cae', 1300); break; case 'cebo': this.flota(this.avisos, `<b>${recortes('ERA UN CEBO')}</b>`, 'grita cae', 1500); break; case 'mal': this.falla(); break;
      case 'dia': this.jefe.hidden = true; this.avisos.innerHTML = ''; this.llega = { nombre: 'HARDLINE', barra: `<h3>${recortes('HARDLINE')}</h3><div><i></i><u style="left:33%"></u><u style="left:66%"></u></div><small class="sellos-h"></small>`, t: 9 }; break;
      case 'jefe-muere': this.jefe.hidden = true; this.llega = null; break; case 'record': this.flota(this.avisos, `${icono('copa')} RÉCORD`, 'libre', 2200); break; case 'alba': this.flota(this.avisos, icono('alba'), 'libre', 1800); break; case 'critico': this.mata = Math.max(this.mata, 0.5); break;
      case 'premio': this.flota(this.avisos, icono(d.p === 'tiempo' ? 'reloj' : d.p === 'vida' ? 'temple' : 'filo'), 'libre', 1600); break;
      case 'golpe': this.marca = 1; break; case 'presta-falla': this.repite(this.habs.lastElementChild as HTMLElement, 'falla'); break;
      case 'muerte': this.marca = 1; this.mata = 1; break;
      case 'portal': this.mundo(d.a); this.falla(); break;
      case 'libera': this.globo(MUNDO[d.mundo as LienzoId].libre, d.id % 3); break;
      case 'alza': this.flota(this.avisos, `<b>${recortes('UPRISING')}</b><i>${d.mundo === 'alba' ? 'se levantó la sala' : `se levantó la sala · ${UTILES[d.mundo as keyof typeof UTILES].nombre} +1`}</i>`, 'grita', 2300); this.falla(); break;
      case 'derroca': { const m = MUNDO[d.mundo as LienzoId]; this.flota(this.avisos, `<small>${m.nombre} SIN TIRANO</small><b>${recortes(m.tirano)}</b><u>DEPUESTO</u>`, 'grita cae', 3200); this.falla(); break; } case 'region': this.region(d.region); { const n = lacre(g); if (n) this.flota(this.avisos, `<i>Lacre ${n}: acá se pega menos y duele más. Se rompe grabando</i>`, 'cobra pista', 3600); } break; case 'evento': if (NOMBRE_EVENTO[d.k as Evento]) this.flota(this.avisos, recortes(NOMBRE_EVENTO[d.k as Evento]), 'region evento', 2000); break;
      case 'despierta': this.culpar(d.causa, 0, true); this.repite(this.raiz, 'suena'); break; case 'presagio-cobra': this.repite(this.puntos, 'pega'); break;
      case 'herido': if (d.causa) this.culpar(d.causa, d.s); if (d.desde) this.golpes.push({ a: Math.atan2(d.desde.x - g.jugador.pos.x, d.desde.z - g.jugador.pos.z), t: 1 }); this.repite(this.vida, 'pega'); break;
      case 'duo': this.flota(this.lista, `${icono('eslabon')}<span>${recortes(`DÚO${d.n > 1 ? ` ×${d.n}` : ''}`)}</span>`, 'ent combo', 1700); break;
      case 'combo': this.flota(this.lista, `${icono(DE_MOV[d.mov] ?? 'impulso')}<i>+</i>${icono(DE_TIPO[d.tipo] ?? (String(d.tipo).startsWith('p-') ? d.tipo : 'puntos'))}<span>${recortes(`COMBO${d.n > 1 ? ` ×${d.n}` : ''}`)}</span>`, 'ent combo', 1700); break;
      case 'estilo': if (!String(d.tipo).startsWith('roce') && !String(d.tipo).startsWith('combo')) this.flota(this.lista, `${icono(DE_TIPO[d.tipo] ?? (String(d.tipo).startsWith('p-') ? d.tipo : 'puntos'))}<span>${d.p}</span>`, `ent${d.tipo === 'peligro' ? ' pel' : ''}`, 1700); break;
      case 'rango': if (d.sube) this.repite(this.letra, 'sube'); break;
      case 'encierro': this.olas.innerHTML = '<b></b>'.repeat(d.olas); break;
      case 'oleada': [...this.olas.children].forEach((e, i) => e.classList.toggle('va', i < d.n)); break;
      case 'sello-entra': this.jefe.hidden = false; this.jefe.innerHTML = `<h3 class="prueba">${icono(DE_PRUEBA[d.k as ClasePrueba])}${'<b></b>'.repeat(d.meta)}</h3><p class="velas">${Array.from({ length: d.de }, (_, i) => `<span${i < d.velas ? '' : ' class="no"'}>${icono('vela')}</span>`).join('')}</p><div><i></i></div>`; break;
      case 'sello-falla': this.repite(this.jefe, 'falla'); this.jefe.querySelectorAll('.velas span').forEach((e, i) => { e.classList.toggle('no', i >= d.velas); }); break; case 'sello-muerde': this.repite(this.jefe, 'falla'); break; case 'sello-abre': this.jefe.hidden = true; this.flota(this.avisos, icono('sello'), 'libre', 1600); break; case 'sello-sale': this.jefe.hidden = true; break;
      case 'dorada': this.raiz.classList.add('dorada'); break; case 'dorada-fin': this.raiz.classList.remove('dorada'); break;
      case 'sala-limpia': this.olas.innerHTML = ''; this.flota(this.avisos, icono('rama'), 'libre', 1200); break;
    }
  }
  /** Por cuadro solo se escribe lo que cambió: cambiar un texto, aunque sea por el mismo, rehace el estilo de toda la página (hay reglas `body:has(…)`). */
  private puntosDe = ''; private pintarPuntos(t: string): void { if (t !== this.puntosDe) { this.puntosDe = t; this.puntos.innerHTML = t; } }
  actualizar(g: Partida, dt: number, yaw: number): void {
    const j = g.jugador, r = g.reloj, m = Math.floor(r / 60), poco = r < 15 && g.conReloj, seg = poco ? r.toFixed(1) : `${m}:${String(Math.floor(r - m * 60)).padStart(2, '0')}`; cifras(this.cifra, seg); this.cifra.classList.toggle('poco', poco); this.cifra.classList.toggle('sangra', g.heridas > 0); this.cifra.classList.toggle('lento', g.conReloj && g.intemperie.si); this.raiz.classList.toggle('quieto', g.quieto); this.heridas = g.heridas; this.herida += dt; const u = this.huella[this.huella.length - 1]; if (!u || Math.hypot(u.x - j.pos.x, u.y - j.pos.y, u.z - j.pos.z) > 1.6) { this.huella.push({ ...j.pos }); if (this.huella.length > 260) this.huella.shift(); }
    this.gana = Math.max(0, this.gana - dt * 2.5); this.marca = Math.max(0, this.marca - dt * 5); this.mata = Math.max(0, this.mata - dt * 3.2); this.tictac += dt; this.dibujarHoja(r);
    if (this.placas.length !== j.cargas) { this.vida.querySelector('.placas')!.innerHTML = `<u>${icono('dash')}</u>`.repeat(j.cargas); this.placas = [...this.vida.querySelectorAll<HTMLElement>('.placas u')]; }
    this.placas.forEach((e, i) => { e.style.setProperty('--k', Math.max(0, Math.min(1, j.aguante - i)).toFixed(2)); }); cifras(this.vida.querySelector<HTMLElement>('.num')!, String(Math.max(0, Math.ceil(j.vida)))); this.vida.classList.toggle('baja', j.vida < 30); this.vida.classList.toggle('canto', j.mods.escudo > 0 && g.canto >= 1);
    this.nivel.style.setProperty('--k', String(g.xp / g.pide)); if (this.nivel.dataset.n !== String(g.nivel)) this.nivel.dataset.n = String(g.nivel);
    if (this.llega && !this.raiz.classList.contains('cine') && (this.llega.t -= dt) <= 0) { this.jefe.innerHTML = this.llega.barra; this.jefe.hidden = false; this.repite(this.jefe, 'nace'); this.llega = null; }
    { const c = g.enemigos.find((e) => e.elite === 4 && e.vida > 0 && e.estado !== 'nace') ?? null, id = c?.id ?? 0; if (id !== this.capoId) { this.capoId = id; this.capo.hidden = !c; if (c) { this.capo.innerHTML = `<h3>${recortes(g.lienzo === 'alba' ? CAPOS[c.k] ?? '' : MUNDO[g.lienzo].tirano)}</h3><div><i></i></div>`; this.repite(this.capo, 'nace'); } } if (c) this.capo.style.setProperty('--k', String(c.vida / c.vidaMax)); }
    const q0 = g.prueba; if (q0 && !this.jefe.hidden) { this.jefe.classList.remove('abierto'); this.jefe.style.setProperty('--k', String(q0.fase === 'va' ? Math.max(0, Math.min(1, q0.queda / q0.limite)) : 1)); this.jefe.querySelectorAll('h3 b').forEach((e, i) => { e.classList.toggle('va', i < q0.n); }); }
    else if (!this.jefe.hidden) { const e = g.jefe?.en ?? g.final?.dia, k = e ? e.vida / e.vidaMax : 0; if (e?.k === 'dia') { const n = g.enemigos.filter((x) => x.k === 'nucleo' && x.vida > 0).length; if (n !== this.sellosH) { this.sellosH = n; const s = this.jefe.querySelector('.sellos-h'); if (s) s.textContent = n ? `${n} ${n > 1 ? 'SELLOS' : 'SELLO'} EN PIE` : ''; this.jefe.classList.toggle('sellado', n > 0); } } this.jefe.style.setProperty('--k', String(Math.max(0, k))); this.jefe.classList.toggle('abierto', !!e && e.abierto > 0); }
    this.contarJaulas(g); this.piel(g); this.guiar(g, dt, yaw); this.aquejado(g); if (g.infinito) { const p = g.estilo.pureza; this.pintarPuntos(`<b>${g.puntaje.toLocaleString('es')}</b><span>${icono('sube')}${Math.round(g.alturaMax)} m${g.record > 5 ? ` / ${Math.round(g.record)}` : ''}</span><em>×${p.toFixed(1)}</em>`); if (this.pura - p > 0.3) this.repite(this.puntos, 'pega'); this.pura = p; } else if (g.pres) { const s = g.pres.hecha ? 0 : vale(g, g.pres); this.pintarPuntos(s ? `<b class="junta-t">${icono('ojo')}+${s.toFixed(1)}</b>` : ''); } else this.pintarPuntos('');
    const c = g.estilo.carga; this.tajo.style.setProperty('--k', String(c)); this.tajo.classList.toggle('llena', c >= 1);
    this.barraE.parentElement!.style.setProperty('--f', String(g.estilo.flujo)); this.barraE.parentElement!.classList.toggle('fluye', g.estilo.flujo > 0.85); const R = N.estilo.rangos, q = g.estilo.rango, on = g.estilo.puntos > 8; const le = on ? LETRAS[q] : ''; if (this.letra.textContent !== le) this.letra.textContent = le; if (this.letra.dataset.r !== String(q)) this.letra.dataset.r = String(q); if (this.barraE.hidden === on) this.barraE.hidden = !on; this.barraE.style.setProperty('--k', String(on ? (g.estilo.puntos - R[q]) / ((R[q + 1] ?? N.estilo.max) - R[q]) : 0));
    const cl = g.clase, ag = Math.min(1, j.aguante); let listo: number[];
    if (cl instanceof Cazador) listo = [1, Math.min(1, cl.tDesvio / N.desvio.espera), cl.mira.en ? cl.cargaEmbiste : ag, cl.kit[1] === 1 ? 1 - cl.tCruza / N.cruza.espera : cl.mira.gancho ? 1 : 0.35, c];
    else if (cl instanceof Artillera) listo = [Math.min(1, cl.tCohete / N.cohete.espera), cl.cargada, ag, cl.combustible / N.planeo.combustible, Math.min(1, cl.tEspecial / cl.esperaE), c];
    else if (cl instanceof Veladora) listo = [1, Math.min(1, cl.tVela / N.vela.espera), ag, cl.velas.length ? Math.min(1, cl.tTrueque / N.vela.trueque) : 0.3, c];
    else if (cl instanceof Hilandera) listo = [1, Math.min(1, cl.tHilo / N.hilo.espera), ag, cl.cosidos.size ? Math.min(1, cl.tJala / N.hebra.espera) : 0.3, c];
    else { const k = (cl as Pendulo).disco.modo; listo = [k === 'mano' ? 1 : 0.4, k === 'mano' ? 0.3 : 1, ag, k === 'va' || k === 'vuelve' ? 1 : 0.3, c]; }
    if (PATEA[cl.id]) listo.splice(3, 0, g.patada.lista); this.util(g); [...this.habs.children].slice(0, listo.length).forEach((e, i) => { (e as HTMLElement).style.setProperty('--k', String(listo[i])); e.classList.toggle('no', listo[i] < 0.999); }); this.dibujarMira(g, dt, yaw); this.acechar(g, dt, yaw); this.agonizar(g); if (this.verMapa) dibujarCerca(this.mapa, g, yaw, this.huella);
  }
  /** El reloj es la señal de BACKTALK: la onda de la radio pirata, que se va quedando muda desde las puntas hacia el aparato. Se mueve a doce por segundo. */
  private dibujarHoja(r: number): void {
    const cv = this.hoja, [w, h] = this.medida, d = Math.min(2, devicePixelRatio); if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    const c = cv.getContext('2d')!, q = 1 - fraccion(r), cx = w / 2, cy = h / 2, a = 40, paso = 9, N = Math.floor((cx - a - 12) / paso), poco = r < 15, t = Math.floor(this.tictac * 12), late = poco && t % 6 < 3, n = Math.ceil(this.heridas); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    const azar = (i: number): number => { const x = Math.sin(i * 127.1 + t * 311.7) * 43758.5; return x - Math.floor(x); }, vivas = q * N;
    for (const s of [-1, 1]) {
      const X = (x: number): number => cx + s * x, L = a + N * paso + 7; c.beginPath(); c.moveTo(X(a - 16), cy - 15); c.lineTo(X(L), cy - 11); c.lineTo(X(L - 7), cy + 12); c.lineTo(X(a - 16), cy + 15); c.closePath(); c.fillStyle = '#0c0a10'; c.fill(); c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#f4efe2'; c.stroke();
      for (let i = 0; i < N; i++) { const viva = Math.max(0, Math.min(1, vivas - i)), voz = (0.35 + 0.65 * azar(i + s * 40)) * (0.55 + 0.45 * Math.sin(i * 0.8 + t * 0.5)) + this.gana * 0.5, y = viva > 0 ? 2.5 + Math.min(1, Math.max(0.12, voz)) * 7 * viva : 1.2; c.fillStyle = viva <= 0 ? '#4a4456' : late ? '#e3122e' : this.gana > 0.05 ? '#ffffff' : i % 4 === 3 ? '#ff2e88' : '#ffd51f'; c.fillRect(X(a + i * paso) - (s < 0 ? 5.5 : 0), cy - y, 5.5, y * 2); }
      if (vivas < N) { const x = X(a + vivas * paso + 1); c.fillStyle = '#f4efe2'; for (let k = 0; k < 7; k++) c.fillRect(x + (azar(k + s) - 0.5) * 12, cy + (azar(k * 3 + s) - 0.5) * 18, 3, 2); } // estática donde se corta
      for (let i = s < 0 ? 0 : 1; i < n; i += 2) { const x = X(a + 16 + (i >> 1) * 22); c.strokeStyle = '#0c0a10'; c.lineWidth = 7; c.beginPath(); c.moveTo(x + 6, cy - 13); c.lineTo(x - 6, cy + 13); c.stroke(); c.strokeStyle = '#ff2e88'; c.lineWidth = 3; c.stroke(); } // cada herida abierta es un tijeretazo por donde se va la señal
    }
    if (!this.radio.isConnected) { this.radio.innerHTML = icono('senal'); this.hoja.after(this.radio); } this.radio.style.transform = `translate(-50%, -50%) scale(${(1 + 0.22 * this.gana).toFixed(3)}) rotate(${poco ? (t % 2 ? 5 : -5) : t % 12 < 6 ? -2 : 1}deg)`; this.radio.classList.toggle('muda', late);
  }
  /** Tamaño del reloj. Preguntárselo a la página en cada cuadro la obliga a acomodarse en el acto. */ private medida = ((): [number, number] => { const cv = this.hoja, m: [number, number] = [cv.clientWidth, cv.clientHeight]; new ResizeObserver(() => { m[0] = cv.clientWidth; m[1] = cv.clientHeight; }).observe(cv); return m; })();
  private radio = (() => { const e = document.createElement('div'); e.id = 'radio'; return e; })();
  /** Dónde están los que no se ven: grande y encendida la del que está por pegar, y se apaga con la distancia. El triángulo chico dice si arriba o abajo. */
  private flechas(c: CanvasRenderingContext2D, g: Partida, yaw: number): void {
    const p = g.jugador.pos; let n = 0;
    const cierre = !!g.director.encuentro?.cierre, lejos = (e: { pos: V3 }): number => Math.hypot(e.pos.x - p.x, e.pos.y - p.y, e.pos.z - p.z);
    for (const { e, d } of g.rivales.map((e) => ({ e, d: lejos(e) - (e.aviso > 0.05 ? 40 : 0) })).sort((a, b) => a.d - b.d)) {
      const l = d + (e.aviso > 0.05 ? 40 : 0), ataca = e.aviso > 0.05 && l < 45, a = Math.atan2(e.pos.x - p.x, e.pos.z - p.z) - yaw, b = -Math.PI / 2 - a, r = 98, y = e.pos.y - p.y; if ((!cierre && l > 38) || Math.cos(a) > 0.55 || n++ > 5) continue; const x = Math.cos(b), z = Math.sin(b), k = ataca ? 1.55 + 0.25 * Math.sin(this.tictac * 22) : 1;
      c.globalAlpha = ataca ? 1 : Math.max(0.4, 1.15 - l / 45); c.fillStyle = 'rgba(10,12,16,.7)'; c.beginPath(); c.arc(x * r, z * r, 7 * k, 0, 7); c.fill(); c.fillStyle = css(ataca ? P.aviso : P.peligro); c.beginPath(); c.moveTo(x * (r + 6 * k), z * (r + 6 * k)); c.lineTo(Math.cos(b + 0.06 * k) * (r - 4 * k), Math.sin(b + 0.06 * k) * (r - 4 * k)); c.lineTo(Math.cos(b - 0.06 * k) * (r - 4 * k), Math.sin(b - 0.06 * k) * (r - 4 * k)); c.fill();
      if (Math.abs(y) > 4) { const s = Math.sign(y), u = x * (r - 15), v = z * (r - 15); c.fillStyle = css(P.texto); c.beginPath(); c.moveTo(u, v - 5 * s); c.lineTo(u + 4, v + 3 * s); c.lineTo(u - 4, v + 3 * s); c.fill(); }
    }
  }
  private dibujarMira(g: Partida, dt: number, yaw: number): void {
    const cv = this.mira, s = 220, d = Math.min(2, devicePixelRatio); if (cv.width !== s * d) { cv.width = s * d; cv.height = s * d; } const c = cv.getContext('2d')!, j = g.jugador, tx = css(P.texto), cl = g.clase; c.setTransform(d, 0, 0, d, (s / 2) * d, (s / 2) * d); c.clearRect(-s, -s, s * 2, s * 2);
    const traza = (color: string, w: number, f: () => void): void => { for (const [k, x] of [['rgba(10,12,16,.75)', w + 2.4], [color, w]] as const) { c.strokeStyle = k; c.lineWidth = x; c.beginPath(); f(); c.stroke(); } };
    const aspa = (a: number, r: number, l: number): void => { c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + l), Math.sin(a) * (r + l)); };
    if (cl instanceof Cazador) { if (cl.kit[1] === 0 && cl.mira.gancho && !cl.gancho) traza(css(P.gancho), 1.8, () => { c.arc(0, 0, 15, 2.4, 6.6); }); if (cl.mira.en && cl.cargaEmbiste >= 1) for (const k of [0, Math.PI]) traza(css(P.impulsoF), 2.4, () => { c.arc(Math.cos(k) * 4, 0, 22, k - 0.8, k + 0.8); }); }
    else if (cl instanceof Artillera) {
      const k = cl.cargada, lista = k >= 1; if (lista && !this.cargo) this.suena1 = 1; this.cargo = lista; this.suena1 = Math.max(0, this.suena1 - dt * 5); // las aspas se abren con el tiro y se cierran a medida que carga; al llegar, un destello
      for (let i = 0; i < 4; i++) traza(lista ? tx : 'rgba(205,233,243,.5)', 1.8 + 1.6 * this.suena1, () => { aspa((i * Math.PI) / 2 + Math.PI / 4, 13 + 15 * (1 - k) ** 1.5, 7); });
      if (cl.kit[0] === 0 && (!lista || this.suena1 > 0)) { const a0 = -Math.PI / 2, cola = (1 - k) * cl.esperaAlt / g.jugador.cadencia < N.escopeta.cola; if (!lista) traza('rgba(205,233,243,.25)', 3.5, () => { c.arc(0, 0, 37, 0, 6.284); }); traza(lista ? '#fff' : css(cola ? P.gancho : P.aviso), lista ? 3 + 5 * this.suena1 : 4.5, () => { c.arc(0, 0, 37 + (lista ? 5 * (1 - this.suena1) : 0), a0, a0 + 6.283 * k); }); } if (cl.kit[0] !== 1) for (const s of [0, 1]) { const va = s < cl.canos, x = s ? 5 : -5; if (cl.rojo || va) traza(css(cl.rojo ? P.peligro : P.paja), cl.rojo ? 4.5 : 3.2, () => { c.moveTo(x, 22); c.lineTo(x, 30); }); else traza('rgba(205,233,243,.45)', 1.4, () => { c.moveTo(x, 25); c.lineTo(x, 30); }); } /* los dos caños: llenos, vacíos o al rojo */ if (cl.rojo) traza(css(P.peligro), 2.6, () => { for (const m of [0, Math.PI]) { c.moveTo(Math.cos(m - 0.7) * 27, Math.sin(m - 0.7) * 27); c.arc(0, 0, 27, m - 0.7, m - 0.7 + 1.4 * Math.max(0, cl.tRojo / N.contra.dura)); } }); if (cl.planea) traza(css(P.gancho), 2.5, () => { c.arc(0, 0, 32, 0.6, 0.6 + (Math.PI - 1.2) * (cl.combustible / N.planeo.combustible)); }); }
    else if (cl instanceof Veladora) { // tres velas alrededor de la mira; con las tres, el círculo se cierra
      for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094, x = Math.cos(a) * 17, y = Math.sin(a) * 17, v = cl.velas[i]; traza(v ? css(P.paja) : tx, v ? 3 : 1.4, () => { c.moveTo(x, y - 3); c.lineTo(x, y + 3); }); } if (cl.cerrado) traza(css(P.paja), 1.4, () => { c.arc(0, 0, 17, 0, 6.284); }); }
    else if (cl instanceof Hilandera) { // dos agujas cruzadas; abajo, una puntada por hebra; en el hilo, el arco que se tensa
      const m = !!cl.marca; for (const s of [-1, 1]) traza(m ? css(P.gancho) : tx, 1.8, () => { c.moveTo(s * 9, -9); c.lineTo(s * 16, -16); c.moveTo(s * 9, 9); c.lineTo(s * 14, 14); }); let n = 0; for (const q of cl.cosidos.values()) n = Math.max(n, q.n); for (let i = 0; i < n; i++) traza(css(P.cobre), 2.2, () => { const x = (i - (n - 1) / 2) * 8; c.moveTo(x - 2.5, 27); c.lineTo(x + 2.5, 22); });
      if (cl.tension > 0) traza(css(cl.tension >= 1 ? P.aviso : P.gancho), 3, () => { c.arc(0, 0, 32, -Math.PI / 2 - 1.1 * cl.tension, -Math.PI / 2 + 1.1 * cl.tension); });
    }
    else { const k = (cl as Pendulo).disco.modo === 'mano'; traza(k ? tx : css(P.impulsoF), 1.8, () => { c.arc(0, 0, k ? 12 : 17, 0, 7); }); }
    { const q = g.patada.carga; if (q > 0) for (const l of [-1, 1]) traza(css(q >= 1 ? P.aviso : P.paja), q >= 1 ? 4 : 3, () => { const m = l > 0 ? 0 : Math.PI, r = 58 - 18 * q; c.arc(0, 0, r, m - 0.95 * q, m + 0.95 * q); }); } // los dos pies: dos arcos que se cierran sobre la mira
    c.fillStyle = 'rgba(10,12,16,.8)'; c.fillRect(-2.8, -2.8, 5.6, 5.6); c.fillStyle = tx; c.fillRect(-1.6, -1.6, 3.2, 3.2);
    for (let i = 0; i < j.cargas; i++) { const k = Math.max(0, Math.min(1, j.aguante - i)), a = Math.PI * 0.5 + (i - (j.cargas - 1) / 2) * -0.42; c.lineWidth = 5; c.strokeStyle = 'rgba(10,12,16,.55)'; c.beginPath(); c.arc(0, 0, 44, a - 0.18, a + 0.18); c.stroke(); if (k <= 0) continue; c.lineWidth = 2.6; c.strokeStyle = k >= 1 ? css(P.gancho) : 'rgba(205,233,243,.45)'; c.beginPath(); c.arc(0, 0, 44, a + 0.17 - 0.34 * k, a + 0.17); c.stroke(); }
    const cae = g.enemigos.find((e) => e.rendido > 0 && Math.hypot(e.pos.x - j.pos.x, e.pos.z - j.pos.z) < 5.5 && Math.abs(e.pos.y - j.pos.y) < 3); if (cae) { const y = 66, q = 0.5 + 0.5 * Math.sin(this.tictac * 14); traza(css(P.solCima), 3, () => { for (const s of [-1, 1]) { c.moveTo(s * (y - 8 * q), -16); c.lineTo(s * (y - 14 - 8 * q), 0); c.lineTo(s * (y - 8 * q), 16); } }); } // uno de rodillas a mano: la mira se cierra sobre él
    if (g.brasero > 0.15) traza(css(g.brasero > 0.7 ? P.peligro : P.aviso), 3.4, () => { c.arc(0, 0, 56, Math.PI / 2 - 0.9 * Math.min(1, g.brasero), Math.PI / 2 + 0.9 * Math.min(1, g.brasero)); });
    if (this.marca > 0) for (let i = 0; i < 4; i++) traza(this.mata > 0.4 ? css(P.peligro) : '#fff', this.mata > 0 ? 3.2 : 2, () => { aspa((i * Math.PI) / 2 + Math.PI / 4, 9 + (1 - this.marca) * 6, 9); });
    this.flechas(c, g, yaw); c.globalAlpha = 1;
    this.golpes = this.golpes.filter((q) => (q.t -= dt * 0.9) > 0); for (const q of this.golpes) { const a = -Math.PI / 2 - (q.a - yaw); c.globalAlpha = Math.min(1, q.t * 2); c.strokeStyle = css(P.encierro); c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 84, a - 0.3, a + 0.3); c.stroke(); c.globalAlpha = 1; }
  }
}
