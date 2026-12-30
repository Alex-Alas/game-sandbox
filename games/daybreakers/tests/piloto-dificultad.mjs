// Cuántas corridas llegan hasta dónde. El piloto esquiva una parte de los golpes, pega más y pierde menos tiempo, como alguien con experiencia:
// con ESQUIVA 0.9, FUERZA 2.4 y RELOJ 0.75 ganaba el 67 % en MOTÍN antes de los cambios de la 1.9, y ahora gana entre el 10 y el 15 %.
// Uso: node tests/piloto-dificultad.mjs <dificultad 0-3> [clases] [semillas] · varias a la vez, una por proceso. No entra en npm test: tarda.
import { Azar } from '../src/sim/azar.ts'; import { Bot } from '../src/sim/bot.ts'; import { Partida } from '../src/sim/partida.ts';
const [dif = '2', clases = 'hilandera,veladora,artillera', semillas = '4,13,22'] = process.argv.slice(2), E = Number(process.env.ESQUIVA ?? 0.9), F = Number(process.env.FUERZA ?? 2.4), R = Number(process.env.RELOJ ?? 0.75), pasan = [0, 0, 0, 0, 0]; let n = 0;
const gasto = Object.getOwnPropertyDescriptor(Partida.prototype, 'gasto').get;
for (const clase of clases.split(',')) for (const s of semillas.split(',').map(Number)) {
  const g = new Partida({ semilla: s, clase, dificultad: Number(dif), mundos: true, don: true }), b = new Bot(g), az = new Azar(s * 17 + 3), herir = g.herir.bind(g), potencia = g.potencia.bind(g);
  g.herir = (d, de, c, a) => { if (!g.ajeno && (g.jugador.gracia <= 0 || a) && c !== 'vacio' && az.sig() < E) { g.jugador.gracia = Math.max(g.jugador.gracia, 0.35); return false; } return herir(d, de, c, a); }; g.potencia = (e, d, t) => potencia(e, d, t) * F; Object.defineProperty(g, 'gasto', { get() { return gasto.call(g) * R; } });
  for (let i = 0; !g.fin && i < 120 * 2400; i++) { g.tick(b.piensa(g)); g.vaciar(); }
  n++; for (let k = 0; k < 4; k++) if (g.jefes > k) pasan[k]++; if (g.fin === 'gano') pasan[4]++; console.log(clase, s, g.fin, `jefes ${g.jefes}`, `${Math.round(g.t)} s`, `cartas ${g.mejoras.sueltas}`);
}
console.log(`de ${n}: 1º ${pasan[0]} · 2º ${pasan[1]} · 3º ${pasan[2]} · 4º ${pasan[3]} · HARDLINE ${pasan[4]}`);
