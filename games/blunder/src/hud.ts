// HUD: vida (con el Hambre del Caballo), Calma (llena: JAQUE; el Caballo: la carga del FRENESÍ), la barra de evaluación, la mesa y la reserva del Contrincante, la partida anotada
// (plegable, con visibilidad, lugar, tamaño y opacidad en AJUSTES → PARTIDA ANOTADA), sellos grandes (BLUNDER??,
// ¡PROMOCIÓN!, ¡JAQUE!) y, en el lienzo 2D de encima, barras de las piezas, números de daño, flechas a lo que queda
// fuera y lo del Alfil: la pieza fijada, el tiempo lento (viñeta), la ventana del parry y la elección de la contra.
// F3: acto y sala, la barra de la Dama (vida, fase, enroque), la ficha de ENROQUE, los élites y la cuenta del Brote.
// TEXTO EN PANTALLA: tiene presupuesto (docs/superpowers/arte/PRESUPUESTO-TEXTO.md; se mide con la escena 10 de
// tools/arte-shots.cjs). La cámara sigue al héroe: el centro es suyo. Avisos (toast) abajo, FUERA de la zona de juego, de a
// dos líneas de ≤ 44 caracteres con la palabra clave en el color de su señal; el sello pega en el centro, sube a la banda de
// arriba y se va; los números del lienzo son breves, chicos y sin caja. Letra mínima 11 px (salvo la partida anotada, cuyo
// tamaño elige el jugador en AJUSTES).
import type { Cfg } from './sim/params.ts';
import { A, HZ, type State, type Note, type Ev, type Foe, type Cls } from './sim/state.ts';
import { active, anchorAt, NAME, qteF } from './sim/combat.ts';
import { PRIZE_NAME } from './sim/run.ts';
import { jaqueReady } from './sim/hero.ts';
import { visible as touchShown, layout as touchLayout } from './touch.ts';
import { onTable } from './sim/director.ts';
import { ui, S, saveUi } from './settings.ts';

const $ = (id: string) => document.getElementById(id)!;
const esc = (t: string) => t.replace(/[&<>]/g, c => c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;');
const ANN_CLS: Record<string, string> = { '!!': 'a2', '!': 'a1', '?': 'q1', '??': 'q2' };
// Cuánto vive un sello en pantalla (la animación `stamp` de index.html dura lo mismo)
const STAMP_MS = 1900;
// El tono de un aviso (toast): el color de la señal del juego a la que se refiere. Pinta el borde de la caja y las palabras
// que van entre dobles corchetes ([[MORADO]]). BLANCO se para o se corta, ROJO se evita, MORADO agarra, DORADO es
// oportunidad, ROTO es postura en cero, CELESTE es la Calma, NARANJA es fuego (FRENESÍ), AZUL el campo del Ancla.
export type Tono = '' | 'blanco' | 'rojo' | 'morado' | 'dorado' | 'roto' | 'celeste' | 'naranja' | 'azul';

// Una línea de la partida anotada en HTML (tu pieza: ♗ el Alfil, ♘ el Caballo; ♚ el Contrincante)
export function noteHtml(n: Note, why = false, cls: Cls = 'alfil') {
  const side = n.side === 'n' ? '<i class="sd n">♚</i>' : `<i class="sd b">${cls === 'caballo' ? '♘' : '♗'}</i>`;
  const ann = n.ann ? `<b class="${ANN_CLS[n.ann]}">${n.ann}</b>` : '';
  const sec = (n.t / HZ).toFixed(0).padStart(3, ' ');
  return `<div class="nt ${n.side}"><span class="tm">${sec}s</span>${side}<span class="tx">${esc(n.txt)}${ann}</span>` +
    (why && n.why ? `<div class="why">${esc(n.why)}</div>` : '') + '</div>';
}
// La peor jugada propia (para el análisis al morir): la que más vida costó, desempata ?? sobre ?
export function worstNote(notes: Note[]): Note | null {
  let best: Note | null = null;
  for (const n of notes) {
    if (n.side !== 'b' || !n.ann.startsWith('?')) continue;
    const sc = n.cost + (n.ann === '??' ? 0.5 : 0);
    if (!best || sc >= best.cost + (best.ann === '??' ? 0.5 : 0)) best = n;
  }
  return best;
}

type Float = { x: number, y: number, h: number, txt: string, col: string, t: number, big: boolean, dy?: number };
type View = { project(x: number, h: number, y: number): [number, number] };

export class Hud {
  hp = $('hp') as HTMLElement; hpTxt = $('hptxt'); calma = $('calma') as HTMLElement; free = $('free');
  evalFill = $('evalfill') as HTMLElement; evalTxt = $('evaltxt'); evalBox = $('eval');
  table = $('table'); notes = $('notes'); list = $('notelist'); ticker = $('ticker'); stamp = $('stamp'); toastEl = $('toast');
  blunder = $('blunderbar'); read = $('read'); topc = $('topc'); room = 0;
  floats: Float[] = [];
  lastNote: Note | null = null; lastLen = 0; dirty = true; tickT = 0; stampT = 0; toastT = 0;
  playing = false; tableHtml = '';
  seen = new Set<string>(); // los avisos que salen una sola vez por visita
  boss = $('boss'); bossHp = $('bosshp') as HTMLElement; bossPh = $('bossph'); bossTxt = $('bosstxt'); token = $('token');

  constructor() {
    $('notehead').onclick = () => { S.folded = !S.folded; saveUi(); this.layout(); };
    // body.compact: pantalla chica (el teléfono acostado): textos más cortos (CSS de index.html, .l largo / .s corto)
    const compact = () => document.body.classList.toggle('compact', innerHeight < 520 || innerWidth < 600);
    addEventListener('resize', compact), compact();
    this.layout();
  }

  // Lugar, tamaño, opacidad y visibilidad de la partida anotada (se llama al cambiar los ajustes)
  layout() {
    const n = this.notes;
    n.className = `pos-${S.pos}` + (S.folded ? ' folded' : '');
    n.style.setProperty('--ns', String(ui.NOTE_SIZE / 100));
    n.style.setProperty('--nw', String(ui.NOTE_WIDTH / 100));
    n.style.opacity = String(ui.NOTE_OPACITY);
    this.ticker.className = `pos-${S.pos}`;
    this.ticker.style.opacity = String(ui.NOTE_OPACITY);
    this.ticker.style.setProperty('--ns', String(ui.NOTE_SIZE / 100));
    n.hidden = !this.playing || S.notes !== 'siempre';
    $('notehead').setAttribute('aria-expanded', String(!S.folded));
    this.lastNote = null, this.dirty = true;
  }
  setPlaying(on: boolean) { this.playing = on; $('hud').hidden = !on; this.layout(); if (!on) this.ticker.hidden = true; }
  newRoom(room: number) { this.room = room; if (ui.NOTE_FOLD) S.folded = true; this.floats = [], this.stampT = 0, this.stamp.hidden = true; this.layout(); }

  // Un aviso: abajo al centro, fuera de la zona de juego. Máximo 2 líneas de ≤ 44 caracteres (\n corta); lo que va entre
  // dobles corchetes toma el color de `tono` (la señal del juego a la que se refiere)
  toast(msg: string, secs = 2.4, tono: Tono = '') {
    const el = this.toastEl;
    el.innerHTML = esc(msg).replace(/\[\[(.+?)\]\]/g, '<b class="tg">$1</b>');
    el.dataset.tono = tono, el.hidden = false, el.classList.remove('out');
    // En el teléfono el aviso cabe entre el joystick y los botones (la geometría real de touch.ts, con los tamaños del jugador)
    if (touchShown()) {
      const L = touchLayout(), bt = [L.atk, L.guard, L.dodge, L.take], lefty = ui.LEFTY > 0.5;
      const lo = lefty ? Math.max(...bt.map(b => b.x + b.r)) + 8 : L.stick.x + L.stick.r + 8;
      const hi = lefty ? L.stick.x - L.stick.r - 8 : Math.min(...bt.map(b => b.x - b.r)) - 8;
      el.style.left = `${lo}px`, el.style.right = `${innerWidth - hi}px`, el.style.maxWidth = `${Math.max(120, hi - lo)}px`;
    } else el.style.left = el.style.right = el.style.maxWidth = '';
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    this.toastT = performance.now() + secs * 1000;
  }
  // Dónde descansa el sello (justo bajo lo fijo del centro de arriba, que puede crecer con la barra del blunder o una lectura: se
  // vuelve a medir mientras el sello está a la vista) y cuánto cae el golpe: al 22 % de la altura, al 15 % en la pantalla
  // chica (ahí el héroe queda más arriba y el rótulo no tiene que pisarlo)
  private stampRest = -1;
  private stampPos() {
    const rest = Math.round(this.topc.getBoundingClientRect().bottom) + 9;
    if (rest === this.stampRest) return;
    this.stampRest = rest;
    this.stamp.style.setProperty('--rest', `${rest}px`);
    this.stamp.style.setProperty('--dy', `${Math.max(0, Math.round(innerHeight * (document.body.classList.contains('compact') ? 0.15 : 0.22) - rest))}px`);
  }
  // El sello: pega en el centro (el golpe de entrada), enseguida queda semitransparente, sube a la banda de arriba (justo
  // debajo de lo fijo del HUD: fuera de la zona de juego) y se va. Pasa menos de 1,2 s por la zona; la animación está en
  // index.html (@keyframes stamp) con --rest (dónde descansa) y --dy (cuánto cae el golpe más abajo)
  bigStamp(title: string, sub: string, cls: string) {
    this.stamp.innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    this.stamp.className = cls, this.stamp.hidden = false;
    this.stampRest = -1, this.stampPos();
    this.stamp.style.animation = 'none'; void this.stamp.offsetWidth; this.stamp.style.animation = '';
    this.stampT = performance.now() + STAMP_MS;
  }

  onEvents(s: State, evs: Ev[]) {
    for (const e of evs) {
      const x = e.x as number, y = e.y as number;
      switch (e.k) {
        case 'hit': if (ui.DMG_NUMS) this.float(x, y, 1.6, `${e.dmg}`, e.armor ? '#8d939e' : '#f4f1e8', false); break; // blindado: gris
        case 'hurt': if (ui.DMG_NUMS) this.float(x, y, 2, `-${e.dmg}`, '#ff3b30', true); break;
        case 'block': if (ui.DMG_NUMS && (e.dmg as number) > 0) this.float(x, y, 2, `-${e.dmg}`, '#c8ccd4', false); break;
        case 'parry': this.float(x, y, 2.3, 'PARRY !', '#7fd8ff', true); break;
        case 'takedown': this.float(x, y, 2, e.chain ? 'CADENA !!' : 'DERRIBO !', '#f2c14e', true); break;
        case 'harden': this.float(x, y, 2, 'SE CIERRA ??', '#8d939e', false); break;
        case 'bloom': this.float(x, y, 2.2, 'FLORECIÓ', '#d07aa6', true); break;
        case 'reflect': this.float(x, y, 1.4, 'DEVUELTO', '#f2c14e', false); break;
        case 'blunder': this.bigStamp('BLUNDER??', e.kind === 'colgada' ? 'pieza colgada: capturala' : 'cayó la corona: llevala a la casilla', 'st-blunder'); break;
        case 'capture': this.bigStamp('¡CAPTURA! !!', `+${e.heal} de vida`, 'st-good'); break;
        case 'promo': this.bigStamp('¡PROMOCIÓN! !!', `+${e.heal} de vida · −${e.cut} de material`, 'st-good'); break;
        case 'escape': this.toast('La pieza colgada se escapó ?', 2.4, 'dorado'); break;
        case 'crownLost': this.toast('La corona se perdió ?', 2.4, 'dorado'); break;
        case 'calma': this.toast(touchShown() ? 'Calma llena: [[JAQUE]] listo' : 'Calma llena: [[JAQUE]] listo (E)', 2.4, 'dorado'); break;
        // El Alfil: la contra elegida, el DESPEJE, el JAQUE
        case 'counter': this.float(x, y, 2.3, e.kind === 'clavada' ? 'CLAVADA !' : e.kind === 'desvio' ? 'DESVÍO !' : 'CONTRA', e.kind === 'contra' ? '#c9cdd4' : '#7fd8ff', e.kind !== 'contra'); break;
        case 'diagCut': this.float(x, y, 2.3, (e.n as number) > 0 ? `DIAGONAL ×${(e.n as number) + 1}` : 'DIAGONAL !', '#7fd8ff', true); break;
        case 'interrupt': this.float(x, y, 2.1, 'CORTADO !', '#f2c14e', true); break;
        case 'parryMiss': this.float(x, y, 1.9, 'AL AIRE', '#8d939e', false); break;
        case 'bt': if (e.out) this.float(s.hero.x, s.hero.y, 0.4, 'SIN CALMA', '#8d939e', false); break;
        case 'jaque': this.bigStamp('¡JAQUE!', `${(e.ids as number[]).length} ${(e.ids as number[]).length === 1 ? 'pieza' : 'piezas'}`, 'st-good'); break;
        // El Caballo y las contras
        case 'cut': this.float(x, y, 2.3, '¡CORTE!', '#f2c14e', true); break;
        case 'land': if (e.void) this.float(x, y, 2, 'AL VACÍO ?', '#8d939e', false); break;
        case 'thorns': this.float(x, y, 2.1, 'ESPINAS ?', '#ff8a80', true); break;
        case 'blink': this.float(e.x0 as number, e.y0 as number, 1.8, 'SE FUE', '#bfffd0', false); break;
        case 'slip': this.float(x, y, 2, 'SE ZAFA ?', '#ffb14e', false); break;
        case 'impact': this.float(x, y, 2.2, '¡LANZADO!', '#f2c14e', true); break;
        case 'flip': this.float(x, y, 2, 'DADO VUELTA', '#f4f1e8', true); break;
        case 'tear': this.float(x, y, 2, e.kind === 'ancla' ? 'ARRANCADA' : 'DESGARRO', '#f4f1e8', true); break;
        case 'rip': this.float(x, y, 2, e.chain ? 'CADENA !!' : 'DESGARRO !', '#f2c14e', true); break;
        case 'swat': this.float(x, y, 1.4, 'ROTO AL VUELO', '#f4f1e8', false); break;
        case 'anchored': this.float(x, y, 2, 'ANCLADO', '#9fb4ff', true); this.toast(s.hero.cls === 'caballo' ? '[[ANCLA]]: sin SALTO en su campo.\nSalí o rompela.' : '[[ANCLA]]: sin DIAGONAL en su campo.\nElegí CLAVADA o DESVÍO.', 2.8, 'azul'); break;
        case 'frenzyReady': this.toast(touchShown() ? '[[FRENESÍ]] listo' : '[[FRENESÍ]] listo (E)', 2.4, 'naranja'); break;
        // Las contras del Alfil
        case 'feint': this.float(x, y, 1.9, 'AMAGO', '#d6c8ff', false); break;
        case 'fooled': this.float(x, y, 2.2, 'TE LO COMISTE ?', '#ff8a80', true); break;
        case 'chain': this.float(x, y, 2.2, 'OTRO HACHAZO', '#ff8a80', false); break;
        case 'swatted': this.float(x, y, 1.3, 'APARTADO', '#c9cdd4', false); break;
        case 'frenzy': this.bigStamp('¡FRENESÍ!', 'comés ×2 y saltás sin recarga', 'st-frenzy'); break;
        case 'reading': this.toast(`${e.txt}\n[[TE LEE]] → ${NAME[e.kind as keyof typeof NAME]}`, 3.2); break;
        case 'jugada': this.banner(e.id === 'dama' ? `♛ ${e.name}` : `♚ ${e.name} (${e.cost})`); break;
        // F3: el nivel 1, los élites, el enroque y la Dama
        case 'shield': this.float(x, y, 2, 'ESCUDO', '#c9cdd4', false); if (!this.seen.has('shield')) this.seen.add('shield'), this.toast('[[ESCUDERO]] frena lo de frente.\nRodealo o rompele la postura.', 3, 'blanco'); break;
        case 'grabbed': this.float(x, y, 2.2, 'AGARRADO ??', '#c89bff', true); if (!this.seen.has('grab')) this.seen.add('grab'), this.toast('Lo [[MORADO]] no se para.\nPegale mientras avisa, o salí.', 3.2, 'morado'); break;
        case 'drum': this.float(x, y, 2.4, 'REDOBLE', '#ffb14e', false); break;
        case 'douse': this.float(x, y, 1.6, 'SE APAGÓ', '#c9cdd4', false); break;
        case 'elite': this.float(x, y, 2.6, `ÉLITE · ${String(e.afijo).toUpperCase()}`, '#f2c14e', true); break;
        case 'enroqueElite': this.toast('Élite con ficha de [[ENROQUE]]:\nmatalo y es tuya.', 3.4, 'dorado'); break;
        case 'enroqueGot': this.bigStamp('♜ FICHA DE ENROQUE', 'la próxima muerte te salva', 'st-good'); break;
        case 'castle': this.bigStamp('¡ENROQUE!', 'a una esquina, con media vida', 'st-good'); break;
        case 'phase': this.bigStamp(e.ph === 2 ? 'MEDIO JUEGO' : 'FINAL', e.ph === 2 ? 'la embestida rebota; entran piezas' : 'agarre MORADO; entran tus contras', 'st-blunder'); break;
      }
    }
  }
  private bannerEl = $('banner'); private bannerT = 0;
  private banner(txt: string) { this.bannerEl.textContent = txt; this.bannerEl.hidden = false; this.bannerT = performance.now() + 1800; }
  private float(x: number, y: number, h: number, txt: string, col: string, big: boolean) {
    // sin repetidos: el mismo texto cerca y recién salido no se vuelve a dibujar (ni 5 «PARRY !» juntos)
    if (this.floats.some(f => f.txt === txt && f.t < 0.35 && Math.hypot(f.x - x, f.y - y) < 0.9)) return;
    // y los que salen juntos y pegados se escalonan hacia arriba (hasta 3), para que no queden uno encima de otro
    h += Math.min(3, this.floats.filter(f => f.t < 0.5 && Math.hypot(f.x - x, f.y - y) < 1).length) * 0.4;
    this.floats.push({ x: x + (Math.random() - 0.5) * 0.4, y, h, txt, col, t: 0, big });
    if (this.floats.length > 24) this.floats.shift();
  }

  update(s: State, c: Cfg) {
    const p = s.hero, d = s.dir, now = performance.now();
    this.hp.style.width = `${(p.hp / p.hpMax) * 100}%`;
    this.hp.classList.toggle('low', p.hp / p.hpMax < 0.3);
    this.hpTxt.textContent = `${Math.ceil(p.hp)} / ${p.hpMax}`;
    const C = p.cls === 'caballo', fz = C && s.t < p.frenzyT;
    const jr = jaqueReady(s), need = s.run.gambits.includes('fianchetto') ? 0.5 : 1; // con el Fianchetto, media Calma alcanza
    this.calma.style.width = `${Math.min(1, fz ? (p.frenzyT - s.t) / (c.FRENZY_T * HZ) : C ? p.frenzy : p.calma / need) * 100}%`;
    this.calma.parentElement!.classList.toggle('fr', C);
    this.calma.parentElement!.classList.toggle('full', jr);
    this.calma.parentElement!.classList.toggle('bt', !C && p.bt);
    // El Hambre: la barra late cuando se está consumiendo y hace rato que no comés
    this.hp.classList.toggle('hunger', C && !fz && !s.over && s.t - p.fedT > 2.5 * HZ && (s.foes.some(active) || s.marks.length > 0));
    this.free.className = C ? 'fr' : jr ? 'full' : '';
    this.free.textContent = p.carry ? (C ? '♛ CORONA: solo SALTO' : '♛ CORONA: sin GOLPE ni JAQUE') :
      C ? (fz ? `FRENESÍ ${((p.frenzyT - s.t) / HZ).toFixed(1)} s` : p.frenzy >= 1 ? 'FRENESÍ LISTO' : '') :
      jr ? 'JAQUE LISTO' : p.bt ? 'TIEMPO LENTO' : '';
    // Evaluación: blancas abajo, como la barra de los motores de ajedrez (+ = vas ganando)
    const e = d.eval, k = 0.5 + 0.5 * Math.tanh(e / 4);
    this.evalFill.style.height = `${k * 100}%`;
    this.evalTxt.textContent = (e >= 0 ? '+' : '') + e.toFixed(1);
    this.evalBox.classList.toggle('behind', e <= c.BEHIND_E);
    const fi = d.fiado ? ` · <em>FIADO ${d.fiado}</em>` : '';
    // La mesa: en el teléfono (body.compact) las palabras largas se abrevian (A1 · S4/6 · MESA 10/13 · RES 5)
    const r = s.run, prize = r.kind === 'sala' || r.kind === 'jefe' ? '' : ` · ${PRIZE_NAME[r.kind]}`;
    const tbl = `<span class="l">ACTO ${r.act + 1} · ${r.kind === 'jefe' ? 'LA DAMA' : `SALA ${r.n}/${c.ACT_ROOMS}${prize}`}</span><span class="s">A${r.act + 1} · ${r.kind === 'jefe' ? 'LA DAMA' : `S${r.n}/${c.ACT_ROOMS}${prize}`}</span>` +
      ` · MESA ${onTable(s)}/${d.table} · <span class="l">RESERVA</span><span class="s">RES</span> ${Math.max(0, d.bank)}${fi}`;
    if (tbl !== this.tableHtml) this.table.innerHTML = this.tableHtml = tbl;
    // La Dama: vida, fase y si está enrocando (invulnerable)
    const dm = d.boss >= 0 ? s.foes.find(f => f.id === d.boss && f.st !== 'dead') : undefined;
    this.boss.hidden = !dm;
    if (dm) {
      this.bossHp.style.width = `${Math.max(0, dm.hp / dm.hpMax) * 100}%`;
      this.bossPh.textContent = ['', 'APERTURA', 'MEDIO JUEGO', 'FINAL'][d.phase] ?? '';
      this.bossTxt.textContent = s.t < dm.inv ? 'ENROCA' : dm.st === 'roto' ? 'ROTA · DERRIBO' : '';
      this.boss.classList.toggle('inv', s.t < dm.inv);
    }
    this.token.hidden = !(r.enroque > 0);
    this.read.hidden = !d.counter;
    if (d.counter) this.read.innerHTML = `<span class="l">te lee: ${esc(d.reading)} → ${NAME[d.counter]}</span><span class="s">te lee → ${NAME[d.counter]}</span>`;
    // El blunder en juego: cuánto le queda
    const b = d.blunder;
    if (b && !s.over) {
      const left = Math.max(0, (b.until - s.t) / HZ);
      this.blunder.hidden = false;
      this.blunder.innerHTML = b.kind === 'colgada' ? `PIEZA COLGADA · ${left.toFixed(0)} s` :
        (s.crown?.carried ? `♛ A LA CASILLA · ${left.toFixed(0)} s` : `♛ CORONA EN EL PISO · ${left.toFixed(0)} s`);
    } else this.blunder.hidden = true;
    // Partida anotada
    const last = s.notes[s.notes.length - 1] ?? null;
    if (last !== this.lastNote || this.dirty) {
      const fresh = last !== this.lastNote && (this.lastNote !== null || s.notes.length !== this.lastLen);
      this.lastNote = last, this.lastLen = s.notes.length, this.dirty = false;
      const mine = s.notes.filter(n => n.room === d.room && (ui.NOTE_BLACK || n.side === 'b'));
      const lines = mine.slice(-Math.round(ui.NOTE_LINES));
      this.list.innerHTML = lines.map(n => noteHtml(n, false, s.hero.cls)).join('');
      $('notecount').textContent = `${mine.filter(n => n.ann === '!' || n.ann === '!!').length}! · ${mine.filter(n => n.ann.startsWith('?')).length}?`;
      if (S.notes === 'ultima' && fresh && last && this.playing && (ui.NOTE_BLACK || last.side === 'b') && last.room === d.room) {
        this.ticker.innerHTML = noteHtml(last, false, s.hero.cls), this.ticker.hidden = false, this.tickT = now + 3500;
      }
    }
    if (now > this.tickT) this.ticker.hidden = true;
    if (now > this.stampT) this.stamp.hidden = true; else if (!this.stamp.hidden) this.stampPos();
    this.toastEl.classList.toggle('out', now > this.toastT - 350); // se esfuma los últimos 0,35 s
    if (now > this.toastT) this.toastEl.hidden = true;
    if (now > this.bannerT) this.bannerEl.hidden = true;
  }

  // Lienzo de encima: barras y estados de las piezas, números, flechas fuera de cuadro
  draw(g: CanvasRenderingContext2D, s: State, c: Cfg, view: View, dt: number) {
    const W = innerWidth, H = innerHeight;
    g.save();
    g.textAlign = 'center', g.textBaseline = 'middle';
    if (ui.BARS) for (const f of s.foes) {
      if (!active(f)) continue;
      const [sx, sy] = view.project(f.x, 1.55 + f.r, f.y);
      this.foeBars(g, s, c, f, sx, sy);
    }
    // Flechas a la pieza colgada, la corona y la casilla de promoción si quedan fuera
    const marks: [number, number, string, string][] = [];
    const col = s.foes.find(f => f.kind === 'colgada' && active(f));
    if (col) marks.push([col.x, col.y, '#f2c14e', '♟']);
    if (s.crown) {
      if (!s.crown.carried) marks.push([s.crown.x, s.crown.y, '#f2c14e', '♛']);
      marks.push([s.crown.tx, s.crown.ty, '#f2c14e', '■']);
    }
    for (const [x, y, colr, glyph] of marks) {
      const [px, py] = view.project(x, 0.5, y), m = 28;
      if (px > m && px < W - m && py > m && py < H - m) continue;
      const cx = W / 2, cy = H / 2, ang = Math.atan2(py - cy, px - cx);
      const k = Math.min((W / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(ang) || 1e-6));
      const ax = cx + Math.cos(ang) * k, ay = cy + Math.sin(ang) * k;
      g.fillStyle = colr;
      g.beginPath();
      g.moveTo(ax + Math.cos(ang) * 14, ay + Math.sin(ang) * 14);
      g.lineTo(ax + Math.cos(ang + 2.4) * 10, ay + Math.sin(ang + 2.4) * 10);
      g.lineTo(ax + Math.cos(ang - 2.4) * 10, ay + Math.sin(ang - 2.4) * 10);
      g.fill();
      g.font = 'bold 14px ui-monospace, monospace';
      g.fillText(glyph, ax - Math.cos(ang) * 12, ay - Math.sin(ang) * 12);
    }
    // Números que suben: chicos, breves y sin caja; en pantallas chicas bajan a 11 px (los grandes a 13)
    // Cada número, al salir, se corre hacia arriba hasta no pisar a los que ya están (dy queda fijo: así no saltan después), y
    // ninguno pasa por encima de lo fijo del centro de arriba (mesa, lectura, jugada, barra de la Dama): una pieza pegada al
    // borde de arriba deja sus números justo debajo de eso, apilados (si no, caen todos en la misma línea y no se leen)
    const k = Math.min(1, Math.min(W, H) / 600);
    const tb = this.floats.length ? this.topc.getBoundingClientRect() : null;
    const puestos: { x0: number, x1: number, y: number, fs: number }[] = [];
    const pisa = (x0: number, x1: number, y: number, fs: number) => puestos.find(q => x0 < q.x1 && x1 > q.x0 && Math.abs(y - q.y) < (fs + q.fs) / 2);
    this.floats = this.floats.filter(f => {
      f.t += dt;
      if (f.t > 0.9) return false;
      const [px, py0] = view.project(f.x, f.h + f.t * 1.4, f.y);
      const fs = Math.round(f.big ? Math.max(13, 17 * k) : Math.max(11, 13 * k));
      g.globalAlpha = Math.min(1, (0.9 - f.t) * 3);
      g.font = `bold ${fs}px ui-monospace, monospace`;
      const hw = g.measureText(f.txt).width / 2, tope = tb ? tb.bottom + fs / 2 + 3 : 0;
      if (f.dy === undefined) {
        f.dy = 0;
        for (let n = 0; n < 14 && pisa(px - hw, px + hw, py0 + f.dy, fs); n++) f.dy -= fs + 1;
      }
      let py = py0 + f.dy;
      if (tb && py < tope && px + hw > tb.left - 6 && px - hw < tb.right + 6) {
        py = tope;
        for (let n = 0, q; n < 14 && (q = pisa(px - hw, px + hw, py, fs)); n++) py = q.y + (fs + q.fs) / 2 + 1;
      }
      puestos.push({ x0: px - hw, x1: px + hw, y: py, fs });
      g.lineWidth = 3, g.strokeStyle = '#000c';
      g.strokeText(f.txt, px, py);
      g.fillStyle = f.col;
      g.fillText(f.txt, px, py);
      return true;
    });
    g.globalAlpha = 1;
    if (s.hero.cls === 'alfil') this.alfil(g, s, c, view);
    g.restore();
  }

  // El Alfil: la pieza fijada, el tiempo lento, la ventana del parry (un anillo que se cierra: el tiempo exacto) y la
  // elección de la contra (las tres, con su tecla, y el tiempo que queda)
  private alfil(g: CanvasRenderingContext2D, s: State, c: Cfg, view: View) {
    const p = s.hero, W = innerWidth, H = innerHeight, e = s.t - p.actT;
    if (p.bt || p.act === A.QTE) { // viñeta fría
      const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      gr.addColorStop(0, '#7fd8ff00'), gr.addColorStop(1, p.act === A.QTE ? '#7fd8ff40' : '#7fd8ff28');
      g.fillStyle = gr, g.fillRect(0, 0, W, H);
    }
    const lf = !s.over && (p.act === A.NONE || p.act === A.ATK || p.act === A.GUARD || p.act === A.PARRY) ? s.foes.find(f => f.id === p.lock && active(f)) : undefined;
    if (lf) { // la fijada: un triangulito sobre la cabeza
      const [fx, fy] = view.project(lf.x, 1.95 + lf.r, lf.y);
      g.fillStyle = '#f4f1e8cc';
      g.beginPath(); g.moveTo(fx, fy + 6); g.lineTo(fx - 6, fy - 4); g.lineTo(fx + 6, fy - 4); g.fill();
    }
    const [hx, hy] = view.project(p.x, 1.2, p.y);
    if (p.act === A.PARRY) {
      const k = Math.min(1, e / Math.max(1, c.PARRY_WIN * HZ));
      g.strokeStyle = '#7fd8ff', g.lineWidth = 3;
      g.beginPath(); g.arc(hx, hy, 40 * (1 - k) + 8, 0, Math.PI * 2); g.stroke();
    }
    if (p.act === A.QTE) {
      const k = Math.min(1, e / qteF(c)), keys = !touchShown(), off = !!anchorAt(s, c, p.x, p.y);
      g.strokeStyle = '#7fd8ff', g.lineWidth = 3;
      g.beginPath(); g.arc(hx, hy, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); g.stroke();
      const opts: [string, number, number, boolean][] = [
        [keys ? 'J · CLAVADA' : 'CLAVADA', -100, -14, false],
        [keys ? 'K · DESVÍO' : 'DESVÍO', 100, -14, false],
        [keys ? 'ESP · DIAGONAL' : 'DIAGONAL', 0, 64, off],
      ];
      g.font = 'bold 14px ui-monospace, monospace';
      for (const [txt, dx, dy, dim] of opts) {
        const x = hx + dx, y = hy + dy;
        g.lineWidth = 4, g.strokeStyle = '#000d';
        g.strokeText(txt, x, y);
        g.fillStyle = dim ? '#f4f1e855' : '#7fd8ff';
        g.fillText(txt, x, y);
      }
    }
  }

  private foeBars(g: CanvasRenderingContext2D, s: State, c: Cfg, f: Foe, x: number, y: number) {
    const hurt = f.hp < f.hpMax - 0.5 && f.kind !== 'dama', broken = f.post < f.postMax - 0.5 && f.postMax < 900;
    // El Brote: cuánto le falta para florecer
    if (f.kind === 'brote') {
      const left = Math.max(0, c.BLOOM_T - (s.t - f.born) / HZ);
      g.font = `bold ${left < 2 ? 13 : 11}px ui-monospace, monospace`;
      g.fillStyle = left < 2 ? '#ff6fa8' : '#d07aa6';
      g.fillText(`${left.toFixed(left < 2 ? 1 : 0)}s`, x, y - 4);
    }
    // El élite: su afijo (la ficha de enroque, con la torre)
    if (f.elite) {
      g.font = 'bold 11px ui-monospace, monospace';
      g.fillStyle = '#f2c14e';
      g.fillText(`${s.run.elite === f.id ? '♜ ' : ''}${f.elite.toUpperCase()}`, x, y - (f.st === 'roto' || f.st === 'open' ? 19 : 7));
    }
    if (f.kind === 'colgada') {
      const b = s.dir.blunder, left = b ? Math.max(0, (b.until - s.t) / HZ) : 0;
      g.font = 'bold 12px ui-monospace, monospace';
      g.fillStyle = '#f2c14e';
      g.fillText(`COLGADA ${left.toFixed(0)}s`, x, y - 6);
    }
    if (f.st === 'roto') {
      g.font = 'bold 12px ui-monospace, monospace';
      g.fillStyle = '#ffd23f';
      g.fillText(s.hero.cls === 'caballo' ? 'ROTO · DESGARRO' : 'ROTO · DERRIBO', x, y - 6);
    } else if (f.st === 'open') {
      g.font = 'bold 11px ui-monospace, monospace';
      g.fillStyle = '#f4f1e8';
      g.fillText('ABIERTO', x, y - 6);
    }
    if (!hurt && !broken) return;
    const w = 34 + f.r * 20;
    g.fillStyle = '#000b';
    g.fillRect(x - w / 2 - 1, y - 1, w + 2, broken ? 9 : 6);
    g.fillStyle = f.fiado > 0 ? '#e07b52' : '#d8d2c2';
    g.fillRect(x - w / 2, y, w * Math.max(0, f.hp / f.hpMax), 4);
    if (broken) { g.fillStyle = '#ffd23f'; g.fillRect(x - w / 2, y + 5, w * Math.max(0, f.post / f.postMax), 2); }
  }
}
