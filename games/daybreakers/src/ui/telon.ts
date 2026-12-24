// El telón: un iris de dibujo animado que tapa las esperas y cierra las partidas. Adentro vive la última vela del castillo.
const el = document.querySelector<HTMLElement>('#telon')!; let vez = 0;
const pon = (c: string): void => { el.className = c; void el.offsetWidth; };
const espera = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
/** Detrás de la vela no corre el reloj de nadie. */
export const tapado = (): boolean => el.className === 'carga';
/** Tapa la pantalla, hace el trabajo pesado y vuelve a abrir. La vela se mueve solo con transformaciones: sigue ardiendo aunque el hilo principal esté ocupado. */
export async function cargar(f: () => void, adelanto = 900): Promise<void> {
  const yo = ++vez; pon('carga'); await espera(250);
  try { f(); await new Promise((r) => { requestAnimationFrame(() => { requestAnimationFrame(r); }); }); await espera(adelanto); /* mientras, el castillo sigue tallándose a toda prisa */ } finally { if (yo === vez) await abrir(); }
}
export async function abrir(): Promise<void> { const yo = ++vez; pon('abre'); await espera(620); if (yo === vez) pon('nada'); }
/** Se acabó: el iris se cierra sobre la vela, que se asusta y se apaga. Con la pantalla a oscuras llegan los resultados. */
export async function apagar(luego: () => void): Promise<void> { const yo = ++vez; pon('apaga'); await espera(1900); if (yo !== vez) return; luego(); await abrir(); }
