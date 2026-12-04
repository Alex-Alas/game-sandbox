// Bots para medir (tools/simrun.mjs) y para el piloto automático. Ven los tiempos exactos de la sim (el «techo de
// habilidad»). Políticas: full (todos los verbos de la clase), y las de un solo verbo, que no deberían limpiar las
// salas del medio en adelante (GDD §11). Alfil: golpe (solo GOLPE), guardia (solo GUARDIA: mata con contras y tiros
// devueltos) y paso (GOLPE + PASO, sin GUARDIA: nunca para un golpe). Caballo: zarpazo, salto (solo pisotones) y
// desgarro (agarrar, lanzar, ejecutar). full juega con la clase del estado.
import type { Cfg } from './params.ts';
import { A, NO_INPUT, sec, type State, type Input, type Foe, type Cls } from './state.ts';
import { KINDS, windF, isRed, isFeint } from './foes.ts';
import { MASS, anchorAt, dist, grounded, inFront } from './combat.ts';
import { aimOf, autoAim, takeTarget } from './hero.ts';
import { jumpF, jumpTarget } from './caballo.ts';
import { segClear } from './arena.ts';

export type Policy = 'full' | 'golpe' | 'guardia' | 'paso' | 'zarpazo' | 'salto' | 'desgarro';
export const POLICIES: readonly Policy[] = ['full', 'golpe', 'guardia', 'paso', 'zarpazo', 'salto', 'desgarro'];
// Las de cada clase (full sirve a las dos)
export const CLASS_POLICIES: Record<Cls, readonly Policy[]> = { alfil: ['full', 'golpe', 'guardia', 'paso'], caballo: ['full', 'zarpazo', 'salto', 'desgarro'] };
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
  const mem = { guardUntil: 0, s: null as State | null, t: -1 };
  const useGuard = policy === 'full' || policy === 'guardia', useDodge = policy === 'full' || policy === 'paso';
  const useAtk = policy !== 'guardia', useTake = policy === 'full', smart = policy === 'full';
  return (s: State, c: Cfg): Input => {
    const p = s.hero, t = s.t, inp: Input = { ...NO_INPUT };
    if (s !== mem.s || t < mem.t) mem.s = s, mem.guardUntil = 0;
    mem.t = t;
    if (s.over) return inp;
    const pf = sec(c.PARRY_PERFECT), lead = Math.max(1, Math.floor(pf / 2));
    let parry = false, dodgeFrom: [number, number] | null = null, soon = false;

    // Amenazas: golpes por llegar (en cuántos cuadros pegan), morteros por caer, tiros que vienen
    for (const f of s.foes) {
      if (!grounded(f) || f.st !== 'wind') continue;
      if (smart && isFeint(f)) continue; // el experto no muerde el amago del Fintero (los de un verbo, sí)
      const d = KINDS[f.kind];
      if (!d.melee && !d.lunge) continue;
      const fd = dist(f.x, f.y, p.x, p.y);
      const reach = d.melee ? d.melee.reach : d.lunge!.len + 0.6;
      if (fd > reach + p.r + 0.5) continue;
      const rem = windF(c, f) - (t - f.stT);
      const travel = d.lunge ? Math.max(0, (fd - f.r - p.r - 0.15) / (d.lunge.len / d.lunge.act) * 60) : 0;
      const hitIn = rem + 1 + Math.floor(travel);
      if (hitIn < 20) soon = true;
      if (isRed(f) || !useGuard) { if (useDodge && hitIn <= 6) dodgeFrom = [f.x, f.y]; }
      else if (hitIn <= lead + 1 && hitIn >= 1) parry = true;
    }
    for (const sh of s.shells) {
      if (dist(sh.x, sh.y, p.x, p.y) < sh.r + p.r + 0.3 && sh.land - t <= 10 && useDodge) dodgeFrom = [sh.x, sh.y];
    }
    for (const b of s.bolts) {
      if (b.refl) continue;
      const rx = p.x - b.x, ry = p.y - b.y, v = Math.hypot(b.vx, b.vy), along = (rx * b.vx + ry * b.vy) / v;
      if (along <= 0) continue;
      const miss = Math.abs(rx * b.vy - ry * b.vx) / v;
      if (miss > p.r + 0.35) continue;
      const hitIn = Math.floor((along - p.r - 0.3) / v * 60) + 1;
      if (hitIn < 20) soon = true;
      if (useGuard && hitIn <= lead + 1 && hitIn >= 0) parry = true;
      else if (!useGuard && useDodge && hitIn <= 4) dodgeFrom = [b.x, b.y];
    }

    // A dónde ir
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
          if (f.kind === 'ancla') sc -= 1;
        }
        if (sc < best) best = sc, target = f;
      }
      if (target) {
        const closed = target.kind === 'caparazon' && target.st !== 'open' && target.st !== 'roto';
        const want = smart && closed ? 1.6 : (useAtk ? c.ATK_REACH + target.r - 0.4 : 1.3);
        const fd = dist(target.x, target.y, p.x, p.y);
        if (smart && spiky(target, p.x, p.y) && fd < 4) goal = flank(target, p.x, p.y, c.ATK_REACH + target.r - 0.3);
        else if (fd > want) goal = [target.x, target.y];
        [inp.ax, inp.ay] = norm(target.x - p.x, target.y - p.y);
      }
    }
    // Salir de los círculos de mortero
    for (const sh of s.shells) {
      if (dist(sh.x, sh.y, p.x, p.y) < sh.r + p.r + 0.4) { const [ax, ay] = norm(p.x - sh.x, p.y - sh.y); goal = [p.x + ax * 3, p.y + ay * 3]; }
    }
    if (goal) [inp.mx, inp.my] = steer(s, goal[0], goal[1]);

    // Botones (cada aprieto necesita el botón suelto el cuadro anterior)
    if (parry && p.act !== A.GUARD && !p.prev.guard) mem.guardUntil = t + pf + 12;
    inp.guard = useGuard && t < mem.guardUntil;
    if (dodgeFrom && !inp.guard && !anchorAt(s, c, p.x, p.y)) {
      const [ax, ay] = norm(p.x - dodgeFrom[0], p.y - dodgeFrom[1]);
      inp.mx = ax * 0.6 - ay * 0.8, inp.my = ay * 0.6 + ax * 0.8;
      inp.dodge = !p.prev.dodge;
    } else if (useTake && takeTarget(s, c) && !inp.guard) inp.take = !p.prev.take;
    else if (useAtk && target && !inp.guard && !(smart && soon)) {
      const closed = target.kind === 'caparazon' && target.st !== 'open' && target.st !== 'roto';
      // El experto no le pega al Erizo de frente ni persigue al Fuego Fatuo (espera que se comprometa)
      const wait = smart && (spiky(target, p.x, p.y) || (target.kind === 'fatuo' && target.st === 'move') || pricks(s, ...autoAim(s, c, ...aimOf(p, inp)), c.ATK_REACH * 1.15, 75));
      if (dist(target.x, target.y, p.x, p.y) <= c.ATK_REACH + target.r && !(smart && closed) && !wait) inp.atk = !p.prev.atk;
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
    for (const f of s.foes) {
      if (!grounded(f) || f.st !== 'wind') continue;
      const d = KINDS[f.kind];
      if (!d.melee && !d.lunge) continue;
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
        if (f.kind === 'fatuo' && f.st === 'move') sc += 3;
      }
      if (sc < best) best = sc, target = f;
    }

    // 1) Cortar lo BLANCO desde el aire
    if (cutF && !p.carry) { jumpTo(cutF); return inp; }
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
