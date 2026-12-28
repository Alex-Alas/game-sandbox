// Por dónde se puede caminar en cada escena: [x0, z0, x1, z1] en metros. Datos puros, para que la simulación no importe Three.
export const ZONAS = {
  aposento: [1.2, 1.2, 10.6, 8.8], claustro: [-3.2, -2.4, 3.2, 2.4], castillo: [-1.7, -1.6, .9, 2.2], damero: [-2.1, -1.8, 2.1, 2],
  mirador: [-1.4, -1.6, 2.4, 1.8], cocina: [-1.6, .8, 2.2, 2.4], calle: [-2.2, -3.4, 2.2, 1.9], estudio: [-2.4, -1.4, 2.4, 1.5],
};
/** La escena jugable de un estilo: los que nacieron con la sala de SARNA usan el aposento, y el taller, su estudio vacío. */
export const escenaDe = (estilo) => ({ sala: 'aposento', taller: 'estudio' })[estilo.escena] ?? estilo.escena;
