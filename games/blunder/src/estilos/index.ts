// Registro de estilos. Perezoso a propósito: solo se importa el archivo del estilo activo, así uno roto (o a medio
// escribir) no tumba a los demás. ?estilo=<id> manda; si no, el último elegido (blunder.estilo); si no, el gris.
import type { Estilo } from './tipos.ts';
import { GRIS } from './gris.ts';

type Mod = Record<string, unknown>;
const CARGA: Record<string, () => Promise<Mod>> = {
  pixel: () => import('./pixel.ts'),
  maqueta: () => import('./maqueta.ts'),
  pintado: () => import('./pintado.ts'),
  tinta: () => import('./tinta.ts'),
};
export const IDS = ['gris', ...Object.keys(CARGA)];

export async function cargarEstilo(): Promise<Estilo> {
  let id = new URLSearchParams(location.search).get('estilo');
  if (!id) try { id = localStorage.getItem('blunder.estilo'); } catch { /* */ }
  if (!id || id === 'gris' || !CARGA[id]) return GRIS;
  try { localStorage.setItem('blunder.estilo', id); } catch { /* */ }
  try {
    const m = await CARGA[id]();
    const e = Object.values(m).find(x => x && typeof x === 'object' && (x as Estilo).id === id) as Estilo | undefined;
    if (!e) throw new Error(`el módulo del estilo «${id}» no exporta un Estilo con ese id`);
    return e;
  } catch (err) { console.error(`[estilo ${id}] no cargó; uso el gris:`, err); return GRIS; }
}
