// El telón: cinco tiras de reinos que tapan las esperas y cierran las partidas. En el medio, el escudo de HARDLINE tachado una y otra vez mientras BACKTALK busca señal. El dibujo está en index.html y se mueve en punk.css.
import { recortes } from './recortes.ts';
const el = document.querySelector<HTMLElement>('#telon')!; let vez = 0;
const pon = (c: string): void => { el.className = c; void el.offsetWidth; };
const espera = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
/** Detrás del telón no corre el reloj de nadie. */
export const tapado = (): boolean => el.className === 'carga';
/** Tapa la pantalla, hace el trabajo pesado y vuelve a abrir. El escudo se mueve solo con transformaciones: sigue vivo aunque el hilo principal esté ocupado. */
export async function cargar(f: () => void, adelanto = 900): Promise<void> {
  const yo = ++vez; pon('carga'); await espera(250);
  try { f(); await new Promise((r) => { requestAnimationFrame(() => { requestAnimationFrame(r); }); }); await espera(adelanto); /* mientras, el palacio sigue tallándose a toda prisa */ } finally { if (yo === vez) await abrir(); }
}
export async function abrir(): Promise<void> { const yo = ++vez; pon('abre'); await espera(620); if (yo === vez) pon('nada'); }
/** Se acabó: las tiras caen como persianas y encima se estampa qué pasó. Detrás llegan los resultados. */
export async function apagar(que: string, luego: () => void): Promise<void> { const yo = ++vez; el.querySelector('h1')!.innerHTML = recortes(que); pon('apaga'); await espera(1900); if (yo !== vez) return; luego(); await abrir(); }
