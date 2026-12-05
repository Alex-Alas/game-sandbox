// Bots para medir (tools/simrun.mjs) y para el piloto automático. Ven los tiempos exactos de la sim (el «techo de
// habilidad»). Políticas: full (todos los verbos de la clase), y las de un solo verbo, que no deberían limpiar las
// salas del medio en adelante (GDD §11). Alfil: golpe (solo GOLPE, que sobre lo ROTO es el DERRIBO), guardia (solo
// GUARDIA: mata con el DESVÍO, las contras y los tiros devueltos) y despeje (GOLPE + DESPEJE, sin GUARDIA: nunca para
// un golpe). Caballo: zarpazo, salto (solo pisotones) y desgarro (agarrar, lanzar, ejecutar). full juega con la clase
// del estado.
import type { Cfg } from './params.ts';
import { A, NO_INPUT, type State, type Input, type Foe, type Cls, type Btn } from './state.ts';
import { KINDS, windF, isRed, isFeint, isPurple } from './foes.ts';
import { MASS, anchorAt, dist, grounded, inFront } from './combat.ts';
import { DAMA, charging } from './boss.ts';
import { COMBO, SHOVE_ST, autoAim, jaqueReady, jaqueTargets, takeTarget } from './hero.ts';
import { jumpF, jumpTarget } from './caballo.ts';
import { segClear, W, H } from './arena.ts';

export type Policy = 'full' | 'golpe' | 'guardia' | 'despeje' | 'zarpazo' | 'salto' | 'desgarro';
export const POLICIES: readonly Policy[] = ['full', 'golpe', 'guardia', 'despeje', 'zarpazo', 'salto', 'desgarro'];
// Las de cada clase (full sirve a las dos)
export const CLASS_POLICIES: Record<Cls, readonly Policy[]> = { alfil: ['full', 'golpe', 'guardia', 'despeje'], caballo: ['full', 'zarpazo', 'salto', 'desgarro'] };
export const policyClass = (p: Policy): Cls | null => p === 'full' ? null : CLASS_POLICIES.alfil.includes(p) ? 'alfil' : 'caballo';

const norm = (x: number, y: number): [number, number] => { const l = Math.hypot(x, y); return l > 1e-6 ? [x / l, y / l] : [0, 0]; };

function steer(s: State, tx: number, ty: number): [number, number] {
  const p = s.hero;
  const [dx, dy] = norm(tx - p.x, ty - p.y);
  if (segClear(p.x, p.y, tx, ty, p.r)) return [dx, dy];
  for (const a of [0.6, -0.6, 1.2, -1.2, 1.6, -1.6]) {
    const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
    if (segClear(p.x, p.y, p.x + rx * 2, p.y + ry * 2, p.r)) return [rx, ry];
  }
  return [dx, dy];
}

export function makeBot(policy: Policy) {
  if (policy !== 'full') return policyClass(policy) === 'caballo' ? caballoBot(policy) : alfilBot(policy);
  const a = alfilBot('full'), b = caballoBot('full');
  return (s: State, c: Cfg): Input => (s.hero.cls === 'caballo' ? b : a)(s, c);
}

// El Erizo de frente (y sin romper): pegarle con el cuerpo pincha
const spiky = (f: Foe, x: number, y: number) => f.kind === 'erizo' && f.st !== 'roto' && inFront(f, x, y);
// ¿Un golpe hacia (ax, ay) con este alcance y este arco (grados) se lleva puesto un Erizo de frente?
function pricks(s: State, ax: number, ay: number, reach: number, arc: number): boolean {
  const p = s.hero, cosA = Math.cos(arc * Math.PI / 180);
  return s.foes.some(f => {
    if (!grounded(f) || !spiky(f, p.x, p.y)) return false;
    const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy);
    return d <= reach + f.r + 0.3 && (d < 0.3 || (dx * ax + dy * ay) / d >= cosA);
  });
}
// La embestida de la Dama: si el héroe está en la línea, en cuántos cuadros llega y hacia dónde salir de costado
function chargeLine(s: State, c: Cfg, f: Foe): [number, number, number] | null {
  const p = s.hero, lx = f.tx - f.x, ly = f.ty - f.y, L = Math.hypot(lx, ly) || 1, ux = lx / L, uy = ly / L;
  const rx = p.x - f.x, ry = p.y - f.y, u = Math.max(0, Math.min(L + 0.5, rx * ux + ry * uy)), side = rx * uy - ry * ux;
  const off = Math.abs(side);
  if (rx * ux + ry * uy < -1 || rx * ux + ry * uy > L + f.r + p.r || off > f.r + p.r + 0.6) return null;
  const rem = f.st === 'act' ? 0 : windF(c, f) - (s.t - f.stT);
  let nx = side >= 0 ? uy : -uy, ny = side >= 0 ? -ux : ux;
  // de costado hacia donde hay lugar (la sala es chica)
  if (p.x + nx * 2.5 < 1 || p.x + nx * 2.5 > W - 1 || p.y + ny * 2.5 < 1 || p.y + ny * 2.5 > H - 1) nx = -nx, ny = -ny;
  return [rem + 1 + Math.floor(Math.max(0, u - f.r - p.r) / DAMA.charge.v * 60), nx, ny];
}
// El fuego del Brasero bajo los pies
const fireAt = (s: State) => s.fires.find(fi => dist(fi.x, fi.y, s.hero.x, s.hero.y) < fi.r + s.hero.r) ?? null;
// Un punto para rodearlo hacia su espalda: sobre un círculo de radio rr, girando hasta 1,2 rad por vez
function flank(f: Foe, x: number, y: number, rr: number): [number, number] {
  const a = Math.atan2(y - f.y, x - f.x), b = Math.atan2(-f.dy, -f.dx);
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  const g = a + Math.sign(d || 1) * Math.min(Math.abs(d), 1.2);
  return [f.x + Math.cos(g) * rr, f.y + Math.sin(g) * rr];
}

function alfilBot(policy: Policy) {
  // La memoria es de una sala: con otro estado (sala siguiente, reinicio) o con el reloj hacia atrás, se limpia
  const mem = { s: null as State | null, t: -1 };
  const useGuard = policy === 'full' || policy === 'guardia', useShove = policy === 'full' || policy === 'despeje';
  const useAtk = policy !== 'guardia', smart = policy === 'full';
  return (s: State, c: Cfg): Input => {
    const p = s.hero, t = s.t, inp: Input = { ...NO_INPUT };
    if (s !== mem.s || t < mem.t) mem.s = s;
    mem.t = t;
    if (s.over) return inp;

    // Elegir la contra: rodeado → DIAGONAL (sale del medio); lo liviano con otra pieza cerca → DESVÍO; si no, CLAVADA.
    // El de solo GUARDIA desvía siempre.
    if (p.act === A.QTE) {
      const f = s.foes.find(o => o.id === p.qte);
      if (!f) return inp;
      const near = s.foes.filter(o => o !== f && grounded(o) && dist(o.x, o.y, p.x, p.y) < 3).length;
      const mate = s.foes.some(o => o !== f && grounded(o) && dist(o.x, o.y, f.x, f.y) < c.DESVIO_R);
      const inShell = s.shells.some(sh => dist(sh.x, sh.y, p.x, p.y) < sh.r + p.r + 0.4);
      const k: Btn = !smart ? 'guard' : (near >= 2 || inShell) && !anchorAt(s, c, p.x, p.y) ? 'dodge' : (MASS[f.kind] < 3 && mate) ? 'guard' : 'atk';
      inp[k] = !p.prev[k];
      return inp;
    }

    // Amenazas: golpes por llegar (en cuántos cuadros pegan), morteros por caer, tiros que vienen
    let parryIn = 99, red: Foe | null = null, redIn = 99, soon = false;
    let line: [number, number, number] | null = null, purple: Foe | null = null, purpleIn = 99;
    for (const f of s.foes) {
      if (!grounded(f) || (f.st !== 'wind' && !(f.st === 'act' && !f.hitDone))) continue;
      const d = KINDS[f.kind];
      if (!d.melee && !d.lunge) continue;
      if (charging(f)) { // la embestida de la Dama: salir de la línea de costado
        const l = chargeLine(s, c, f);
        if (l && (!line || l[0] < line[0])) line = l;
        if (l && l[0] < 50) soon = true;
        continue;
      }
      const fd = dist(f.x, f.y, p.x, p.y);
      const reach = f.kind === 'dama' && f.wn === 3 ? DAMA.grab.reach : d.melee ? d.melee.reach : d.lunge!.len + 0.6;
      if (fd > reach + p.r + 0.6) continue;
      const rem = f.st === 'act' ? 0 : windF(c, f) - (t - f.stT);
      const travel = d.lunge ? Math.max(0, (fd - f.r - p.r - 0.15) / (d.lunge.len / d.lunge.act) * 60) : 0;
      const hitIn = rem + 1 + Math.floor(travel);
      if (hitIn < 24) soon = true;
      if (smart && isPurple(f)) { if (hitIn < purpleIn) purpleIn = hitIn, purple = f; } // lo MORADO: cortarlo pegándole o salir
      else if (isRed(f)) { if (hitIn < redIn) redIn = hitIn, red = f; if (hitIn < 50) soon = true; } // lo ROJO: dejar de pegar ya y salir
      else if (!(smart && isFeint(f)) && hitIn < parryIn) parryIn = hitIn; // el experto no muerde el amago (los de un verbo, sí)
    }
    // lo MORADO que no llega a cortar: como lo ROJO
    const cutPurple = !!purple && purpleIn > COMBO[0].st + 3 && dist(purple.x, purple.y, p.x, p.y) <= c.ATK_REACH + c.LUNGE_MAX + purple.r && !p.carry;
    if (purple && !cutPurple && purpleIn < redIn) red = purple, redIn = purpleIn;
    let shell: [number, number] | null = null;
    for (const sh of s.shells) if (dist(sh.x, sh.y, p.x, p.y) < sh.r + p.r + 0.4) { shell = [sh.x, sh.y]; if (sh.land - t < 40) soon = true; }
    for (const b of s.bolts) {
      if (b.refl) continue;
      const rx = p.x - b.x, ry = p.y - b.y, v = Math.hypot(b.vx, b.vy), along = (rx * b.vx + ry * b.vy) / v;
      if (along <= 0 || Math.abs(rx * b.vy - ry * b.vx) / v > p.r + 0.35) continue;
      const hitIn = Math.floor((along - p.r - 0.3) / v * 60) + 1;
      if (hitIn < 24) soon = true;
      if (hitIn < parryIn && hitIn >= 0) parryIn = hitIn;
    }

    // A dónde ir: el Alfil espera; solo se acerca a lo que no viene (tiradores, morteristas, brotes, lo ROTO, la
    // colgada) o si no hay nadie cerca
    let goal: [number, number] | null = null, target: Foe | null = null;
    if (p.carry && s.crown) goal = [s.crown.tx, s.crown.ty];
    else if (smart && s.crown && !s.crown.carried) goal = [s.crown.x, s.crown.y];
    else {
      let best = 1e9;
      for (const f of s.foes) {
        if (!grounded(f)) continue;
        let sc = dist(f.x, f.y, p.x, p.y);
        if (smart) {
          if (f.kind === 'colgada') sc -= 30;
          if (f.kind === 'brote') sc -= 6;
          if (f.st === 'roto' || f.st === 'open') sc -= 8;
          if (f.kind === 'tirador' || f.kind === 'morterista') sc -= 2;
          if (f.kind === 'tambor') sc -= 5; // el que potencia a las demás, primero
          if (f.kind === 'brasero') sc -= 3;
        }
        if (sc < best) best = sc, target = f;
      }
      if (target) {
        const fd = dist(target.x, target.y, p.x, p.y), stays = !KINDS[target.kind].melee && !KINDS[target.kind].lunge;
        const want = useAtk ? c.ATK_REACH + c.LUNGE_MAX + target.r - 0.5 : 1.6;
        if (smart && spiky(target, p.x, p.y) && fd < 4) goal = flank(target, p.x, p.y, c.ATK_REACH + target.r - 0.3);
        else if (fd > want && (!smart || stays || target.st === 'roto' || fd > 5)) goal = [target.x, target.y];
        [inp.ax, inp.ay] = norm(target.x - p.x, target.y - p.y);
      }
    }
    // Lo ROJO: salir caminando de su alcance (si no hay DESPEJE con qué cortarlo) y de los círculos de mortero
    if (red && redIn < 40) { const [ax, ay] = norm(p.x - red.x, p.y - red.y); goal = [p.x + ax * 3, p.y + ay * 3]; }
    const fi = smart ? fireAt(s) : null;
    if (fi && !shell) { const [ax, ay] = norm(p.x - fi.x + 0.01, p.y - fi.y); goal = [p.x + ax * 3, p.y + ay * 3]; } // salir del fuego
    if (shell) { // afuera del círculo (si cayó justo encima, hacia el centro de la sala)
      let [ax, ay] = norm(p.x - shell[0], p.y - shell[1]);
      if (!ax && !ay) [ax, ay] = norm(W / 2 - p.x + 0.1, H / 2 - p.y);
      goal = [p.x + ax * 3, p.y + ay * 3];
    }
    if (line && line[0] < 60) goal = [p.x + line[1] * 3, p.y + line[2] * 3]; // la embestida: de costado, ya
    if (goal) [inp.mx, inp.my] = steer(s, goal[0], goal[1]);

    // Botones (cada aprieto necesita el botón suelto el cuadro anterior)
    // Lo MORADO se corta con un GOLPE mientras avisa (la GUARDIA no lo para)
    if (cutPurple && useAtk && (p.act === A.NONE || p.act === A.GUARD || (p.act === A.ATK && t - p.actT >= COMBO[p.combo].st + COMBO[p.combo].ac))) {
      [inp.ax, inp.ay] = norm(purple!.x - p.x, purple!.y - p.y);
      inp.atk = !p.prev.atk;
      return inp;
    }
    const crowd = s.foes.filter(f => grounded(f) && dist(f.x, f.y, p.x, p.y) < 2.6).length;
    const shoveReady = useShove && t >= p.dodgeCd && (p.act === A.NONE || p.act === A.GUARD || p.act === A.PARRY);
    // JAQUE con la Calma llena y al menos dos piezas (o una, si es la última)
    if (smart && jaqueReady(s) && !p.carry && (p.act === A.NONE || p.act === A.GUARD)) {
      const n = jaqueTargets(s, c).length, left = s.foes.filter(grounded).length;
      if (n >= 2 || (n >= 1 && left === 1)) { inp.take = !p.prev.take; return inp; }
    }
    // DESPEJE: cortar lo ROJO (si llega a pegar antes), sacarse de encima al montón o, el de un verbo, cualquier aviso
    if (shoveReady && ((red && redIn > SHOVE_ST + 1 && redIn < 30) || crowd >= 3 || (policy === 'despeje' && parryIn > SHOVE_ST + 1 && parryIn < 30))) {
      inp.dodge = !p.prev.dodge;
      return inp;
    }
    // GUARDIA: sostenerla con lo que viene y soltarla justo antes de que pegue (abre la ventana del parry)
    // (la sostiene poco: no le hace falta el tiempo lento y le gasta la Calma del JAQUE)
    if (useGuard && parryIn < 11 && p.act !== A.PARRY && !(shell && parryIn > 7)) { // en un círculo de mortero, primero salir
      const late = parryIn <= 7;
      if (p.act === A.GUARD) inp.guard = !late;
      else if (t >= p.guardLag && (p.act === A.NONE || (p.act === A.ATK && t - p.actT >= COMBO[p.combo].st + COMBO[p.combo].ac))) inp.guard = parryIn >= 2;
      if (inp.guard || p.act === A.GUARD) return inp;
    }
    if (p.act === A.GUARD || p.act === A.PARRY) return inp; // la suelta: se abre la ventana (y la espera)
    // GOLPE (sobre lo ROTO es el DERRIBO)
    if (useAtk && !p.carry && (takeTarget(s, c) && policy !== 'despeje' || target) && !(smart && soon)) {
      const tg = takeTarget(s, c);
      if (tg) { inp.atk = !p.prev.atk; return inp; }
      const closed = target!.kind === 'caparazon' && target!.st !== 'open' && target!.st !== 'roto';
      // El experto no le pega al Erizo de frente ni persigue al Fuego Fatuo (espera que se comprometa)
      const wait = smart && (spiky(target!, p.x, p.y) || (target!.kind === 'fatuo' && target!.st === 'move') || pricks(s, ...norm(target!.x - p.x, target!.y - p.y), c.ATK_REACH * 1.15, 75));
      if (dist(target!.x, target!.y, p.x, p.y) <= c.ATK_REACH + c.LUNGE_MAX + target!.r && !(smart && closed) && !wait) inp.atk = !p.prev.atk;
    }
    return inp;
  };
}

// El Caballo: se defiende atacando. Corta lo BLANCO saltándole encima (si llega antes de que pegue), se escapa de lo
// ROJO saltando a otra presa, lanza lo liviano contra el resto y ejecuta lo ROTO.
function caballoBot(policy: Policy) {
  const full = policy === 'full';
  const useZ = full || policy === 'zarpazo', useJ = full || policy === 'salto', useG = full || policy === 'desgarro', smart = full;
  return (s: State, c: Cfg): Input => {
    const p = s.hero, t = s.t, inp: Input = { ...NO_INPUT };
    if (s.over) return inp;
    const jf = jumpF(c), inField = !!anchorAt(s, c, p.x, p.y);
    const jumpReady = useJ && t >= p.dodgeCd && !inField && (p.act === A.NONE || p.act === A.ATK || p.act === A.THROW);
    // ¿El SALTO hacia f cae en f? (la presa es la mejor hacia esa dirección)
    const jumpable = (f: Foe) => { const [dx, dy] = norm(f.x - p.x, f.y - p.y); return jumpTarget(s, c, dx, dy, true)?.id === f.id; };
    const jumpTo = (f: Foe) => { [inp.ax, inp.ay] = norm(f.x - p.x, f.y - p.y); inp.dodge = !p.prev.dodge; };

    // Con una pieza en alto: lanzarla contra la más cercana (si no hay otra, se lanza sola al rato)
    if (p.act === A.HOLD) {
      let to: Foe | null = null, bd = 1e9;
      for (const f of s.foes) if (grounded(f) && f.id !== p.grab) { const d = dist(f.x, f.y, p.x, p.y); if (d < bd) bd = d, to = f; }
      if (to) { [inp.ax, inp.ay] = norm(to.x - p.x, to.y - p.y); return inp; }
      inp.guard = true;
      return inp;
    }

    // Amenazas: golpes por llegar (cuadros hasta que pegan), morteros por caer, tiros que vienen
    let cutF: Foe | null = null, runFrom: [number, number] | null = null, swat: [number, number] | null = null, soon = 99;
    let line: [number, number, number] | null = null;
    for (const f of s.foes) {
      if (!grounded(f) || (f.st !== 'wind' && !(charging(f) && f.st === 'act'))) continue;
      const d = KINDS[f.kind];
      if (!d.melee && !d.lunge) continue;
      if (charging(f)) { const l = chargeLine(s, c, f); if (l && (!line || l[0] < line[0])) line = l; continue; }
      const fd = dist(f.x, f.y, p.x, p.y);
      const rem = windF(c, f) - (t - f.stT);
      // cortarlo: llega en el aire antes de que termine el aviso (el Erizo no se corta; lo ROJO tampoco)
      if (!isRed(f) && f.kind !== 'erizo' && rem >= jf + 1 && fd <= c.JUMP_R + f.r && jumpReady && jumpable(f) && (!cutF || fd < dist(cutF.x, cutF.y, p.x, p.y))) cutF = f;
      const reach = d.melee ? d.melee.reach : d.lunge!.len + 0.6;
      if (fd > reach + p.r + 0.5) continue;
      const travel = d.lunge ? Math.max(0, (fd - f.r - p.r - 0.15) / (d.lunge.len / d.lunge.act) * 60) : 0;
      const hitIn = rem + 1 + Math.floor(travel);
      if (hitIn < soon) soon = hitIn, runFrom = [f.x, f.y];
    }
    for (const sh of s.shells) {
      if (dist(sh.x, sh.y, p.x, p.y) < sh.r + p.r + 0.3 && sh.land - t < soon) soon = sh.land - t, runFrom = [sh.x, sh.y];
    }
    for (const b of s.bolts) {
      if (b.refl) continue;
      const rx = p.x - b.x, ry = p.y - b.y, v = Math.hypot(b.vx, b.vy), along = (rx * b.vx + ry * b.vy) / v;
      if (along <= 0 || Math.abs(rx * b.vy - ry * b.vx) / v > p.r + 0.35) continue;
      const hitIn = Math.floor((along - p.r - 0.3) / v * 60) + 1;
      if (hitIn <= 5 && hitIn >= 1) swat = [b.x, b.y];
    }

    // La presa
    let goal: [number, number] | null = null, target: Foe | null = null, best = 1e9;
    if (p.carry && s.crown) goal = [s.crown.tx, s.crown.ty];
    else if (smart && s.crown && !s.crown.carried) goal = [s.crown.x, s.crown.y];
    for (const f of s.foes) {
      if (!grounded(f)) continue;
      let sc = dist(f.x, f.y, p.x, p.y);
      if (smart) {
        if (f.kind === 'colgada') sc -= 30;
        if (f.kind === 'brote') sc -= 6;
        if (f.st === 'roto' || f.st === 'open') sc -= 8;
        if (f.kind === 'tirador' || f.kind === 'morterista') sc -= 2;
        if (f.kind === 'tambor') sc -= 5; // el que potencia a las demás, primero
        if (f.kind === 'brasero') sc -= 3;
        if (f.kind === 'fatuo' && f.st === 'move') sc += 3;
      }
      if (sc < best) best = sc, target = f;
    }

    // 1) Cortar lo BLANCO desde el aire
    if (cutF && !p.carry) { jumpTo(cutF); return inp; }
    // La embestida de la Dama: saltar a una presa fuera de la línea o salir caminando de costado
    if (line && line[0] < 50) {
      if (jumpReady && line[0] > jf) {
        const l = line, to = s.foes.find(f => grounded(f) && f.kind !== 'dama' && jumpable(f) && Math.abs((f.x - p.x) * l[1] + (f.y - p.y) * l[2]) > 2.5);
        if (to) { jumpTo(to); return inp; }
      }
      [inp.mx, inp.my] = steer(s, p.x + line[1] * 3, p.y + line[2] * 3);
      return inp;
    }
    // El fuego: salir (el experto; en el aire no quema)
    const fi = smart && p.act !== A.JUMP ? fireAt(s) : null;
    if (fi && !(runFrom && soon <= 12)) { const [ax, ay] = norm(p.x - fi.x + 0.01, p.y - fi.y); [inp.mx, inp.my] = steer(s, p.x + ax * 3, p.y + ay * 3); }
    // 2) Lo que pega ya: saltar a otra presa, lejos; si no hay, alejarse caminando (el experto)
    if (runFrom && soon <= 12) {
      if (jumpReady) {
        let to: Foe | null = null, bd = -1;
        for (const f of s.foes) {
          if (!grounded(f) || !jumpable(f)) continue;
          const away = dist(f.x, f.y, runFrom[0], runFrom[1]);
          if (away > 3 && away > bd && !(smart && f.kind === 'fatuo' && f.st === 'move')) bd = away, to = f;
        }
        if (to) { jumpTo(to); return inp; }
      }
      if (smart || p.carry) {
        const [ax, ay] = norm(p.x - runFrom[0], p.y - runFrom[1]);
        [inp.mx, inp.my] = steer(s, p.x + ax * 3, p.y + ay * 3);
        return inp;
      }
    }
    if (goal) { [inp.mx, inp.my] = steer(s, goal[0], goal[1]); return inp; }
    // 3) Los tiros de frente se rompen con el ZARPAZO
    if (swat && useZ && smart && (p.act === A.NONE || p.act === A.ATK)) { [inp.ax, inp.ay] = norm(swat[0] - p.x, swat[1] - p.y); inp.atk = !p.prev.atk; return inp; }
    if (!target) return inp;

    const fd = dist(target.x, target.y, p.x, p.y), [tx, ty] = norm(target.x - p.x, target.y - p.y);
    [inp.ax, inp.ay] = [tx, ty];
    const front = spiky(target, p.x, p.y), moving = target.kind === 'fatuo' && target.st === 'move';
    // 4) FRENESÍ con la carga llena y gente cerca (o poca vida)
    if (smart && p.frenzy >= 1 && (p.hp < p.hpMax * 0.4 || s.foes.filter(f => grounded(f) && dist(f.x, f.y, p.x, p.y) < 3.5).length >= 2)) { inp.take = !p.prev.take; return inp; }
    // 5) DESGARRO: ejecutar lo ROTO, arrancar el Brote, dar vuelta el Caparazón, arrancarle la cadena al Ancla,
    //    levantar lo liviano para lanzarlo (si hay contra qué)
    const others = s.foes.some(f => grounded(f) && f !== target && dist(f.x, f.y, target!.x, target!.y) < 9);
    const grabIt = useG && fd <= c.GRAB_R + target.r - 0.15 && (policy === 'desgarro' || (!front &&
      (target.st === 'roto' || target.kind === 'colgada' || target.kind === 'brote' || (target.kind === 'caparazon' && target.st !== 'open') ||
        target.kind === 'ancla' || (MASS[target.kind] < 3 && others && !moving && target.st !== 'wind' && target.st !== 'act')))); // lo que ataca se zafa
    if (grabIt && soon > 10) { inp.guard = !p.prev.guard; return inp; }
    // 6) ZARPAZO a lo que está al alcance (al Erizo, por la espalda; al Fuego Fatuo, cuando se comprometió)
    const zIt = useZ && fd <= c.Z_REACH + target.r - 0.1 && !(smart && (front || moving || pricks(s, ...autoAim(s, c, tx, ty), c.Z_REACH * 1.15, 80))) && !(smart && target.kind === 'caparazon' && target.st !== 'open' && target.st !== 'roto');
    if (zIt && (soon > 14 || !smart)) { inp.atk = !p.prev.atk; }
    // 7) SALTO para acercarse (a lo que no lo espera de frente)
    else if (jumpReady && fd > (useZ || useG ? 2.6 : 0) && jumpable(target) && !(smart && (front || moving)) && soon > 12) { jumpTo(target); return inp; }
    // A dónde caminar
    const want = useZ ? c.Z_REACH + target.r - 0.3 : useG ? c.GRAB_R + target.r - 0.3 : Math.max(2, c.JUMP_R - 2);
    if (smart && front && fd < 4) goal = flank(target, p.x, p.y, c.Z_REACH + target.r - 0.3);
    else if (smart && moving && fd < 2.5) goal = null; // quieto: que venga
    else if (fd > want) goal = [target.x, target.y];
    if (goal) [inp.mx, inp.my] = steer(s, goal[0], goal[1]);
    return inp;
  };
}
