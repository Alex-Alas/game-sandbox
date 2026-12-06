// Controles táctiles (solo entrada y dibujo: la sim recibe lo mismo que del teclado). Joystick FIJO abajo a la
// izquierda (zurdo: a la derecha): donde se toca es la dirección, medida desde su centro, sin arrastrar. Del otro lado
// los cuatro botones de la clase. El Alfil: GOLPE (el grande; dice DERRIBO, dorado, si hay algo ROTO al alcance),
// GUARDIA (mantener; soltar abre el parry), DESPEJE (con su recarga) y JAQUE (la Calma como un arco que se llena; se
// enciende llena); mientras elige la contra, GOLPE, GUARDIA y DESPEJE dicen CLAVADA, DESVÍO y DIAGONAL. El Caballo: ZARPAZO (el
// grande), DESGARRO (mantener levanta; soltar lanza hacia el joystick), SALTO (se enciende si hay presa; dorado si la
// presa está avisando BLANCO: el salto la corta) y FRENESÍ (la carga como un arco; se enciende llena). Deslizar de un
// botón a otro aprieta el nuevo. Un toque corto nunca se pierde: queda anotado hasta que la sim lo lee (input.ts).
import type { Btn, Cls } from './sim/state.ts';
import { ui } from './settings.ts';

type Spot = { x: number, y: number, r: number };
type Kind = 'stick' | Btn;
const BTN: readonly Btn[] = ['atk', 'guard', 'dodge', 'take'];
export const LABELS: Record<Cls, Record<Btn, string>> = {
  alfil: { atk: 'GOLPE', guard: 'GUARDIA', dodge: 'DESPEJE', take: 'JAQUE' },
  caballo: { atk: 'ZARPAZO', guard: 'DESGARRO', dodge: 'SALTO', take: 'FRENESÍ' },
};
// La contra que sale de cada botón mientras el Alfil elige (después de un parry)
export const QTE_LABELS: Partial<Record<Btn, string>> = { atk: 'CLAVADA', guard: 'DESVÍO', dodge: 'DIAGONAL' };
// Lo que el dibujo necesita saber de la partida
export type TouchState = {
  cls: Cls, guardLag: boolean, dodgeCd: number,
  derribo: boolean, qte: boolean, diagOff: boolean, calma: number, muted?: boolean, // Alfil: ROTO al alcance, eligiendo la contra, sin DIAGONAL (Ancla)
  prey: number, frenzy: number, frenzied: boolean, hold: boolean, // Caballo: prey 0 sin presa, 1 presa, 2 presa que se corta
};

const STICK_R = 62;
// Desde la esquina de abajo de su lado, al 100 %: [dx, dy, radio]
const DEF: Record<Btn, [number, number, number]> = { atk: [80, 80, 50], guard: [182, 74, 38], dodge: [74, 182, 38], take: [170, 170, 33] };

const touches = new Map<number, { kind: Kind, x: number, y: number }>();
export const tapped: Record<Btn, boolean> = { atk: false, guard: false, dodge: false, take: false };
let shown = matchMedia('(pointer: coarse)').matches;
export const visible = () => shown;
export const clear = () => touches.clear();

export function layout() {
  const W = innerWidth, H = innerHeight, ks = ui.STICK_SIZE / 100, kb = ui.BTN_SIZE / 100, lefty = ui.LEFTY > 0.5;
  const sx = (dx: number) => lefty ? W - dx : dx, bx = (dx: number) => lefty ? dx : W - dx;
  const rs = STICK_R * ks;
  const out = { stick: { x: sx(rs + 34), y: H - rs - 34, r: rs } } as Record<Kind, Spot>;
  for (const b of BTN) { const [dx, dy, r] = DEF[b]; out[b] = { x: bx(dx * kb), y: H - dy * kb, r: r * kb }; }
  return out;
}
function nearest(x: number, y: number): Btn {
  const L = layout();
  let best: Btn = 'atk', bd = 1e9;
  for (const b of BTN) { const d = Math.hypot(x - L[b].x, y - L[b].y) - L[b].r; if (d < bd) bd = d, best = b; }
  return best;
}
const stickSide = (x: number) => ui.LEFTY > 0.5 ? x > innerWidth / 2 : x < innerWidth / 2;

export function bind(el: HTMLElement) {
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    shown = true;
    const kind: Kind = stickSide(e.clientX) ? 'stick' : nearest(e.clientX, e.clientY);
    touches.set(e.pointerId, { kind, x: e.clientX, y: e.clientY });
    if (kind !== 'stick') tapped[kind] = true;
    e.preventDefault();
  });
  el.addEventListener('pointermove', e => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    t.x = e.clientX, t.y = e.clientY;
    if (t.kind !== 'stick') {
      const k = nearest(t.x, t.y);
      if (k !== t.kind) t.kind = k, tapped[k] = true;
    }
  });
  const up = (e: PointerEvent) => touches.delete(e.pointerId);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}

// El joystick en pantalla (x a la derecha, y hacia arriba), con zona muerta y a fondo desde 0,7 del radio
export function stick(): [number, number] {
  const L = layout().stick;
  for (const t of touches.values()) {
    if (t.kind !== 'stick') continue;
    const dx = (t.x - L.x) / L.r, dy = -(t.y - L.y) / L.r, m = Math.hypot(dx, dy);
    if (m < ui.STICK_DEAD) return [0, 0];
    const k = Math.min(1, (m - ui.STICK_DEAD) / Math.max(0.05, 0.7 - ui.STICK_DEAD)) / m;
    return [dx * k, dy * k];
  }
  return [0, 0];
}
export function held(b: Btn) { for (const t of touches.values()) if (t.kind === b) return true; return false; }

// Dibujo en el lienzo de encima
export function draw(g: CanvasRenderingContext2D, st: TouchState) {
  if (!shown) return;
  const { guardLag, dodgeCd } = st, C = st.cls === 'caballo', LABEL = LABELS[st.cls], Q = !C && st.qte;
  const L = layout(), s = L.stick;
  g.save();
  g.lineWidth = 2;
  g.strokeStyle = '#f4f1e855', g.fillStyle = '#0006';
  g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2); g.fill(); g.stroke();
  const [vx, vy] = stick();
  g.fillStyle = '#f4f1e8aa';
  g.beginPath(); g.arc(s.x + vx * s.r * 0.6, s.y - vy * s.r * 0.6, s.r * 0.38, 0, Math.PI * 2); g.fill();
  g.textAlign = 'center', g.textBaseline = 'middle';
  for (const b of BTN) {
    const p = L[b], on = held(b);
    let fill = on ? '#f4f1e8cc' : '#000a', ink = on ? '#111' : '#f4f1e8', stroke = '#f4f1e866';
    if (!C) {
      if (b === 'take' && (st.calma < 1 || Q)) ink = '#f4f1e855', stroke = '#f4f1e822';
      else if (b === 'take') stroke = '#f2c14e', ink = on ? '#111' : '#f2c14e', fill = on ? '#f2c14e' : '#2a2210cc';
      if (b === 'atk' && st.derribo && !Q) stroke = '#f2c14e', ink = on ? '#111' : '#f2c14e';
      else if (b === 'atk' && st.muted && !Q) ink = '#f4f1e855', stroke = '#f4f1e822'; // el Voto de silencio: solo DERRIBA
      if (Q && b !== 'take') { // la contra que sale de cada botón
        const off = b === 'dodge' && st.diagOff;
        stroke = off ? '#f4f1e822' : '#7fd8ff', ink = off ? '#f4f1e855' : on ? '#111' : '#7fd8ff', fill = on && !off ? '#7fd8ff' : '#0c1c24cc';
      }
    }
    if (b === 'take' && C) {
      if (st.frenzy < 1 && !st.frenzied) ink = '#f4f1e855', stroke = '#f4f1e822';
      else stroke = '#ff8a3c', ink = on ? '#111' : '#ff8a3c', fill = on ? '#ff8a3c' : '#2a160ccc';
    }
    if (b === 'dodge' && C) {
      if (!st.prey) ink = '#f4f1e855', stroke = '#f4f1e822';
      else if (st.prey === 2) stroke = '#f2c14e', ink = on ? '#111' : '#f2c14e';
      else stroke = '#7fd8ff';
    }
    if (b === 'guard' && guardLag && !Q) ink = '#f4f1e855';
    g.fillStyle = fill, g.strokeStyle = stroke, g.lineWidth = (b === 'take' && (C ? st.frenzy >= 1 : st.calma >= 1)) || (C && b === 'dodge' && st.prey === 2) || (Q && b !== 'take') ? 3 : 2;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill(); g.stroke();
    if (b === 'dodge' && dodgeCd > 0 && !Q) { // la recarga del DESPEJE o del SALTO como un arco que se vacía
      g.strokeStyle = '#7fd8ff', g.lineWidth = 3;
      g.beginPath(); g.arc(p.x, p.y, p.r - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dodgeCd); g.stroke();
    }
    const charge = C ? st.frenzy : st.calma; // la carga del FRENESÍ o la Calma (el JAQUE) como un arco que se llena
    if (b === 'take' && charge > 0 && charge < 1) {
      g.strokeStyle = C ? '#ff8a3c' : '#7fd8ff', g.lineWidth = 3;
      g.beginPath(); g.arc(p.x, p.y, p.r - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge); g.stroke();
    }
    g.fillStyle = ink;
    const lbl = C && b === 'guard' && st.hold ? 'LANZAR' : Q && QTE_LABELS[b] ? QTE_LABELS[b]! : !C && b === 'atk' && st.derribo ? 'DERRIBO' : LABEL[b];
    g.font = `bold ${Math.max(11, Math.round(p.r * (b === 'atk' ? 0.34 : 0.3) * (lbl.length > 8 ? 0.9 : 1)))}px ui-monospace, monospace`; // 11 px de piso (presupuesto de texto)
    g.fillText(lbl, p.x, p.y);
  }
  g.restore();
}
