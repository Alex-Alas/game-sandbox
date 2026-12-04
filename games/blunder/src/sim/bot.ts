// Bots del Alfil para medir (tools/simrun.mjs) y para el piloto automático. Ven los tiempos exactos de la sim (el
// «techo de habilidad»). Políticas: full (todos los verbos), y las de un solo verbo, que no deberían limpiar las salas
// del medio en adelante (GDD §11): golpe (solo GOLPE), guardia (solo GUARDIA: mata con contras y tiros devueltos)
// y paso (GOLPE + PASO, sin GUARDIA: nunca para un golpe).
import type { Cfg } from './params.ts';
import { A, NO_INPUT, sec, type State, type Input, type Foe } from './state.ts';
import { KINDS, windF, isRed } from './foes.ts';
import { active, dist } from './combat.ts';
import { takeTarget } from './hero.ts';
import { segClear } from './arena.ts';

export type Policy = 'full' | 'golpe' | 'guardia' | 'paso';
export const POLICIES: readonly Policy[] = ['full', 'golpe', 'guardia', 'paso'];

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
      if (!active(f) || f.st !== 'wind') continue;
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
        if (!active(f)) continue;
        let sc = dist(f.x, f.y, p.x, p.y);
        if (smart) {
          if (f.kind === 'colgada') sc -= 30;
          if (f.kind === 'brote') sc -= 6;
          if (f.st === 'roto' || f.st === 'open') sc -= 8;
          if (f.kind === 'tirador' || f.kind === 'morterista') sc -= 2;
        }
        if (sc < best) best = sc, target = f;
      }
      if (target) {
        const closed = target.kind === 'caparazon' && target.st !== 'open' && target.st !== 'roto';
        const want = smart && closed ? 1.6 : (useAtk ? c.ATK_REACH + target.r - 0.4 : 1.3);
        const fd = dist(target.x, target.y, p.x, p.y);
        if (fd > want) goal = [target.x, target.y];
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
    if (dodgeFrom && !inp.guard) {
      const [ax, ay] = norm(p.x - dodgeFrom[0], p.y - dodgeFrom[1]);
      inp.mx = ax * 0.6 - ay * 0.8, inp.my = ay * 0.6 + ax * 0.8;
      inp.dodge = !p.prev.dodge;
    } else if (useTake && takeTarget(s, c) && !inp.guard) inp.take = !p.prev.take;
    else if (useAtk && target && !inp.guard && !(smart && soon)) {
      const closed = target.kind === 'caparazon' && target.st !== 'open' && target.st !== 'roto';
      if (dist(target.x, target.y, p.x, p.y) <= c.ATK_REACH + target.r && !(smart && closed)) inp.atk = !p.prev.atk;
    }
    return inp;
  };
}
