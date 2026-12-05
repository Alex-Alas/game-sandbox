// HUD: vida (con el Hambre del Caballo), Calma (llena: JAQUE; el Caballo: la carga del FRENESÍ), la barra de evaluación, la mesa y la reserva del Contrincante, la partida anotada
// (plegable, con visibilidad, lugar, tamaño y opacidad en AJUSTES → PARTIDA ANOTADA), sellos grandes (BLUNDER??,
// ¡PROMOCIÓN!, ¡JAQUE!) y, en el lienzo 2D de encima, barras de las piezas, números de daño, flechas a lo que queda
// fuera y lo del Alfil: la pieza fijada, el tiempo lento (viñeta), la ventana del parry y la elección de la contra.
// F3: acto y sala, la barra de la Dama (vida, fase, enroque), la ficha de ENROQUE, los élites y la cuenta del Brote.
import type { Cfg } from './sim/params.ts';
import { A, HZ, type State, type Note, type Ev, type Foe, type Cls } from './sim/state.ts';
import { active, anchorAt, NAME, qteF } from './sim/combat.ts';
import { PRIZE_NAME } from './sim/run.ts';
import { jaqueReady } from './sim/hero.ts';
import { visible as touchShown } from './touch.ts';
import { onTable } from './sim/director.ts';
import { ui, S, saveUi } from './settings.ts';

const $ = (id: string) => document.getElementById(id)!;
const esc = (t: string) => t.replace(/[&<>]/g, c => c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;');
const ANN_CLS: Record<string, string> = { '!!': 'a2', '!': 'a1', '?': 'q1', '??': 'q2' };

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

type Float = { x: number, y: number, h: number, txt: string, col: string, t: number, big: boolean };
type View = { project(x: number, h: number, y: number): [number, number] };

export class Hud {
  hp = $('hp') as HTMLElement; hpTxt = $('hptxt'); calma = $('calma') as HTMLElement; free = $('free');
  evalFill = $('evalfill') as HTMLElement; evalTxt = $('evaltxt'); evalBox = $('eval');
  table = $('table'); notes = $('notes'); list = $('notelist'); ticker = $('ticker'); stamp = $('stamp'); toastEl = $('toast');
  blunder = $('blunderbar'); read = $('read'); room = 0;
  floats: Float[] = [];
  lastNote: Note | null = null; lastLen = 0; dirty = true; tickT = 0; stampT = 0; toastT = 0;
  playing = false;
  seen = new Set<string>(); // los avisos que salen una sola vez por visita
  boss = $('boss'); bossHp = $('bosshp') as HTMLElement; bossPh = $('bossph'); bossTxt = $('bosstxt'); token = $('token');

  constructor() {
    $('notehead').onclick = () => { S.folded = !S.folded; saveUi(); this.layout(); };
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

  toast(msg: string, secs = 2.4) {
    this.toastEl.textContent = msg, this.toastEl.hidden = false;
    this.toastT = performance.now() + secs * 1000;
  }
  bigStamp(title: string, sub: string, cls: string) {
    this.stamp.innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    this.stamp.className = cls, this.stamp.hidden = false;
    this.stamp.style.animation = 'none'; void this.stamp.offsetWidth; this.stamp.style.animation = '';
    this.stampT = performance.now() + 1900;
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
        case 'blunder': this.bigStamp('BLUNDER??', e.kind === 'colgada' ? 'dejó una pieza colgada: capturala' : 'dejó caer la corona: llevala a la casilla', 'st-blunder'); break;
        case 'capture': this.bigStamp('¡CAPTURA! !!', `+${e.heal} de vida`, 'st-good'); break;
        case 'promo': this.bigStamp('¡PROMOCIÓN! !!', `+${e.heal} de vida · −${e.cut} de material`, 'st-good'); break;
        case 'escape': this.toast('La pieza colgada se escapó ?'); break;
        case 'crownLost': this.toast('La corona se perdió ?'); break;
        case 'calma': this.toast(touchShown() ? 'Calma llena: JAQUE listo' : 'Calma llena: JAQUE listo (E)'); break;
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
        case 'tear': this.float(x, y, 2, e.kind === 'ancla' ? 'CADENA ARRANCADA' : 'DESGARRO', '#f4f1e8', true); break;
        case 'rip': this.float(x, y, 2, e.chain ? 'CADENA !!' : 'DESGARRO !', '#f2c14e', true); break;
        case 'swat': this.float(x, y, 1.4, 'ROTO EN EL AIRE', '#f4f1e8', false); break;
        case 'anchored': this.float(x, y, 2, 'ANCLADO', '#9fb4ff', true); this.toast(s.hero.cls === 'caballo' ? 'En el campo del Ancla no hay SALTO: salí o rompela' : 'En el campo del Ancla no hay DIAGONAL: elegí CLAVADA o DESVÍO'); break;
        case 'frenzyReady': this.toast('FRENESÍ listo: E / FRENESÍ'); break;
        // Las contras del Alfil
        case 'feint': this.float(x, y, 1.9, 'AMAGO', '#d6c8ff', false); break;
        case 'fooled': this.float(x, y, 2.2, 'TE LO COMISTE ?', '#ff8a80', true); break;
        case 'chain': this.float(x, y, 2.2, 'OTRO HACHAZO', '#ff8a80', false); break;
        case 'swatted': this.float(x, y, 1.3, 'APARTADO', '#c9cdd4', false); break;
        case 'frenzy': this.bigStamp('¡FRENESÍ!', 'sin Hambre, comés el doble y saltás sin recarga', 'st-frenzy'); break;
        case 'reading': this.toast(`El Contrincante te lee: ${e.txt} → ${NAME[e.kind as keyof typeof NAME]}`, 3.2); break;
        case 'jugada': this.banner(e.id === 'dama' ? `♛ ${e.name}` : `♚ ${e.name} (${e.cost})`); break;
        // F3: el nivel 1, los élites, el enroque y la Dama
        case 'shield': this.float(x, y, 2, 'ESCUDO', '#c9cdd4', false); if (!this.seen.has('shield')) this.seen.add('shield'), this.toast('El Escudero para todo lo de frente: rodealo o rompele la postura', 3); break;
        case 'grabbed': this.float(x, y, 2.2, 'AGARRADO ??', '#c89bff', true); if (!this.seen.has('grab')) this.seen.add('grab'), this.toast('Lo MORADO no se para: pegale mientras avisa (o salí)', 3.2); break;
        case 'drum': this.float(x, y, 2.4, 'REDOBLE', '#ffb14e', false); break;
        case 'douse': this.float(x, y, 1.6, 'SE APAGÓ', '#c9cdd4', false); break;
        case 'elite': this.float(x, y, 2.6, `ÉLITE · ${String(e.afijo).toUpperCase()}`, '#f2c14e', true); break;
        case 'enroqueElite': this.toast('Un élite guarda la ficha de ENROQUE: matalo y es tuya', 3.4); break;
        case 'enroqueGot': this.bigStamp('♜ FICHA DE ENROQUE', 'la próxima vez que mueras, te salva', 'st-good'); break;
        case 'castle': this.bigStamp('¡ENROQUE!', 'a una esquina, con media vida', 'st-good'); break;
        case 'phase': this.bigStamp(e.ph === 2 ? 'MEDIO JUEGO' : 'FINAL', e.ph === 2 ? 'la Dama enroca: la embestida rebota y entran piezas' : 'la Dama enroca: agarre MORADO y entran tus contras', 'st-blunder'); break;
      }
    }
  }
  private bannerEl = $('banner'); private bannerT = 0;
  private banner(txt: string) { this.bannerEl.textContent = txt; this.bannerEl.hidden = false; this.bannerT = performance.now() + 1800; }
  private float(x: number, y: number, h: number, txt: string, col: string, big: boolean) {
    this.floats.push({ x: x + (Math.random() - 0.5) * 0.4, y, h, txt, col, t: 0, big });
    if (this.floats.length > 40) this.floats.shift();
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
    this.free.textContent = p.carry ? (C ? '♛ LLEVÁS LA CORONA: solo SALTO' : '♛ LLEVÁS LA CORONA: sin GOLPE ni JAQUE') :
      C ? (fz ? `FRENESÍ ${((p.frenzyT - s.t) / HZ).toFixed(1)} s` : p.frenzy >= 1 ? 'FRENESÍ LISTO' : '') :
      jr ? 'JAQUE LISTO' : p.bt ? 'TIEMPO LENTO' : '';
    // Evaluación: blancas abajo, como la barra de los motores de ajedrez (+ = vas ganando)
    const e = d.eval, k = 0.5 + 0.5 * Math.tanh(e / 4);
    this.evalFill.style.height = `${k * 100}%`;
    this.evalTxt.textContent = (e >= 0 ? '+' : '') + e.toFixed(1);
    this.evalBox.classList.toggle('behind', e <= c.BEHIND_E);
    const fi = d.fiado ? ` · <em>FIADO ${d.fiado}</em>` : '';
    const r = s.run, where = r.kind === 'jefe' ? `ACTO ${r.act + 1} · LA DAMA` : `ACTO ${r.act + 1} · SALA ${r.n}/${c.ACT_ROOMS}${r.kind === 'sala' ? '' : ` · ${PRIZE_NAME[r.kind]}`}`;
    this.table.innerHTML = `${where} · MESA ${onTable(s)}/${d.table} · RESERVA ${Math.max(0, d.bank)}${fi}`;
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
    if (d.counter) this.read.textContent = `te lee: ${d.reading} → ${NAME[d.counter]}`;
    // El blunder en juego: cuánto le queda
    const b = d.blunder;
    if (b && !s.over) {
      const left = Math.max(0, (b.until - s.t) / HZ);
      this.blunder.hidden = false;
      this.blunder.innerHTML = b.kind === 'colgada' ? `PIEZA COLGADA · se escapa en ${left.toFixed(0)} s` :
        (s.crown?.carried ? `♛ A LA CASILLA DE PROMOCIÓN · ${left.toFixed(0)} s` : `♛ CORONA EN EL PISO · ${left.toFixed(0)} s`);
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
    if (now > this.stampT) this.stamp.hidden = true;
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
    // Números que suben
    this.floats = this.floats.filter(f => {
      f.t += dt;
      if (f.t > 0.9) return false;
      const [px, py] = view.project(f.x, f.h + f.t * 1.4, f.y);
      g.globalAlpha = Math.min(1, (0.9 - f.t) * 3);
      g.font = `bold ${f.big ? 17 : 13}px ui-monospace, monospace`;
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
      g.font = 'bold 10px ui-monospace, monospace';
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
