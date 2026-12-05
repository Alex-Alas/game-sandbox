// El paso de la sim (60 Hz): el héroe de la clase, las piezas, los morteros, los tiros y el fuego, y el Contrincante.
// La run aplica sus Tuercas y Gambitos a los valores (params.ts → effCfg) y, si moriste con la ficha, el ENROQUE.
import { effCfg, type Cfg } from './params.ts';
import { NO_INPUT, type State, type Input } from './state.ts';
import { stepHero } from './hero.ts';
import { stepFoes, stepShots, stepFires } from './foes.ts';
import { stepDirector } from './director.ts';
import { castle } from './run.ts';

export function step(s: State, c0: Cfg, inp: Input = NO_INPUT): State {
  s.ev = [];
  if (s.over === 'dead') castle(s, effCfg(c0, s.run)); // por si murió fuera del paso (pruebas, herramientas)
  if (s.over) { s.t++; return s; }
  const c = effCfg(c0, s.run);
  stepHero(s, c, inp); stepFoes(s, c); stepShots(s, c); stepFires(s, c); stepDirector(s, c);
  castle(s, c);
  s.t++;
  return s;
}
