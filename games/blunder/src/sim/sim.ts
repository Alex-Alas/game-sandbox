// Un paso de la sim a 60 Hz: héroe → piezas → morteros y tiros → el Contrincante. Pura: Node la corre sin compilar.
import type { Cfg } from './params.ts';
import { NO_INPUT, type State, type Input } from './state.ts';
import { stepHero } from './hero.ts';
import { stepFoes, stepShots } from './foes.ts';
import { stepDirector } from './director.ts';

export function step(s: State, c: Cfg, inp: Input = NO_INPUT): State {
  s.ev = [];
  if (s.over) { s.t++; return s; }
  stepHero(s, c, inp);
  stepFoes(s, c);
  stepShots(s, c);
  stepDirector(s, c);
  s.t++;
  return s;
}
