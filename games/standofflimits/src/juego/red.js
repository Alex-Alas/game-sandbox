// Salas de 4 sobre el servidor de DOWNCASTLE (plugin de Vite en desarrollo, el Worker en producción, `?ws=` para otro). El anfitrión es la verdad.
//   invitado → anfitrión: hola {g, v, nombre, cuentero} · yo · e {n, e} (entrada, 30 Hz) · frase · elige · prueba · usa · tomate · nota
//   anfitrión → todos: f (fase completa) · s (foto, 15 Hz, con sucesos) · nota · no {por}
import { Anfitrion, CUPO } from './anfitrion.js';
import { Local, Remoto } from './partido.js';
export const JUEGO = 'standofflimits', PROTO = 1, LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const codigo = () => Array.from({ length: 4 }, () => LETRAS[Math.trunc(Math.random() * LETRAS.length)]).join(''), vale = (c) => c.length === 4 && [...c].every(x => LETRAS.includes(x));
export const FALLOS = { exists: 'Ese código ya existe. Probá de nuevo.', noroom: 'No hay ninguna sala con ese código.', full: 'La sala está llena: caben cuatro.', code: 'El código lleva cuatro letras, sin I ni O.', host: 'Quien abrió la sala se fue.', kick: 'Te sacaron de la sala.', net: 'No se pudo llegar al servidor de salas. Podés seguir jugando con bots.', game: 'Ese código es de otro juego.', proto: 'La sala usa otra versión del juego. Recarguen los dos.' };
const donde = () => { const q = new URLSearchParams(location.search).get('ws'); if (q) return q; const h = location.hostname, casa = h === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(h); return casa ? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/downcastle-ws` : 'wss://downcastle.libre-flow.workers.dev/ws'; };
const pid = (c) => { const k = `${JUEGO}.pid.${c}`; try { let p = sessionStorage.getItem(k); if (!p) { p = Math.random().toString(36).slice(2, 12); sessionStorage.setItem(k, p); } return p; } catch { return Math.random().toString(36).slice(2, 12); } };

function enchufe(cod, crea, { alAbrir, alMensaje, alCerrar, alRed }) {
  let ws, dentro = false, mal = '', veces = 0, fin = false, reloj = 0; const c = { manda(o) { if (ws?.readyState === 1 && dentro) ws.send(JSON.stringify(o)); }, cierra() { fin = true; clearTimeout(reloj); try { ws?.close(1000); } catch { /* ya */ } } };
  const abre = () => { try { ws = new WebSocket(`${donde()}?sala=${cod}&pid=${pid(cod)}${crea && !dentro ? `&create=1&max=${CUPO}` : ''}`); } catch { alCerrar('net'); return; } const este = ws, tarde = setTimeout(() => { if (!dentro) mal = 'net'; este.close(); }, 9000); // también al volver: si el servidor no saluda, se intenta otra vez
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'welcome') { clearTimeout(tarde); const otra = dentro; dentro = true; veces = 0; alRed?.('bien'); alAbrir(m, otra); } else if (m.t === 'err' || m.t === 'end') mal = String(m.err ?? m.why ?? 'net'); else alMensaje(m); };
    ws.onclose = () => { clearTimeout(tarde); if (fin) return; if (mal || !dentro || crea || ++veces > 12) { alCerrar(mal || 'net'); return; } alRed?.('volviendo'); reloj = setTimeout(abre, 1200); }; };
  abre(); return c;
}
/** Abre una sala con el anfitrión que ya estaba corriendo: nadie sale del pueblo. */
export function abreSala(anf, yo, on) {
  const cod = codigo(); let c = null, listo = false;
  c = enchufe(cod, true, { alAbrir() { listo = true; anf.manda = (id, m) => c.manda(id == null ? { m } : { to: id, m }); anf.alSoltar = (id) => c.manda({ t: 'drop', id }); on.lista(cod); },
    alMensaje(m) { if (m.t === 'from' && m.m) { if (m.m.t === 'hola') { const por = m.m.g !== JUEGO ? 'game' : m.m.v !== PROTO ? 'proto' : null; if (por) { c.manda({ to: m.id, m: { t: 'no', por } }); c.manda({ t: 'drop', id: m.id }); } else { anf.entra(m.id, m.m); on.entra?.(m.id); } } else anf.recibe(m.id, m.m); } else if (m.t === 'peer' && !m.on) { on.sale?.(m.id); anf.sale(m.id); } },
    alCerrar(por) { anf.manda = () => {}; for (const g of [...anf.gente.values()]) if (g.id !== yo) anf.sale(g.id, true); on.cierra(FALLOS[por] ?? FALLOS.net, listo); } });
  return { cod, cierra() { c.cierra(); anf.manda = () => {}; for (const g of [...anf.gente.values()]) if (g.id !== yo) anf.sale(g.id, true); } };
}
export function entraSala(cod, quien, on) {
  let r = null, por = ''; const c = enchufe(cod, false, { alAbrir(m) { r ??= new Remoto(m.id, o => c.manda(o)); r.id = m.id; c.manda({ t: 'hola', g: JUEGO, v: PROTO, ...quien() }); }, alMensaje(m) { if (m.t === 'no') { por = FALLOS[m.por]; return; } if (m.t === 'nota') { on.nota?.(m.n); return; } const nuevo = !r.estado; r.recibe(m); if (nuevo && r.estado) on.lista(r); }, alCerrar(p) { on.cierra(por || FALLOS[p] || FALLOS.net); }, alRed: on.red });
  return { cod, cierra() { c.cierra(); } };
}
export const solo = (quien) => { const a = new Anfitrion({ semilla: Math.trunc(Math.random() * 1e6) }); a.entra(1, quien); return new Local(a, 1); };
