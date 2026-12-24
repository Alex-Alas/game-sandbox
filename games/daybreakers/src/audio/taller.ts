// El hilo donde se fabrican los sonidos: el juego nunca espera por ellos.
import { fabrica } from './banco.ts';
import { respuesta, type Tamano } from './salas.ts';
import type { Region } from '../sim/obra.ts';

export type Pedido = { k: string; i: number; sr: number } | { sala: [Region, Tamano, boolean]; sr: number };
const yo = self as unknown as { onmessage: (e: MessageEvent<Pedido>) => void; postMessage: (m: unknown, t: Transferable[]) => void };
yo.onmessage = ({ data: p }) => {
  if ('sala' in p) { const [a, b] = respuesta(p.sr, ...p.sala); yo.postMessage({ clave: p.sala.join(), ondas: [a, b], sr: p.sr }, [a.buffer, b.buffer]); return; }
  const a = fabrica(p.k, p.i, p.sr); yo.postMessage({ clave: `${p.k}/${p.i}`, ondas: [a], sr: p.sr }, [a.buffer]);
};
