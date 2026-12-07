// Registro de estilos. El del juego es el Templo pixel (DD-42); el gris de F1–F3 queda como respaldo (si pixel no carga, con
// `console.error`) y para depurar con ?estilo=gris. Perezoso: pixel se importa recién al cargar, así un error ahí no tumba el juego.
import type { Estilo } from './tipos.ts';
import { GRIS } from './gris.ts';

type Mod = Record<string, unknown>;
const CARGA: Record<string, () => Promise<Mod>> = {
  pixel: () => import('./pixel.ts'),
};
export const IDS = ['gris', ...Object.keys(CARGA)];
export const DEFECTO = 'pixel';

export async function cargarEstilo(): Promise<Estilo> {
  const pedido = new URLSearchParams(location.search).get('estilo');
  const id = pedido === 'gris' ? 'gris' : pedido && Object.hasOwn(CARGA, pedido) ? pedido : DEFECTO;
  if (id === 'gris') return GRIS;
  try {
    const m = await CARGA[id]();
    const e = Object.values(m).find(x => x && typeof x === 'object' && (x as Estilo).id === id) as Estilo | undefined;
    if (!e) throw new Error(`el módulo del estilo «${id}» no exporta un Estilo con ese id`);
    return e;
  } catch (err) { console.error(`[estilo ${id}] no cargó; uso el gris:`, err); return GRIS; }
}
