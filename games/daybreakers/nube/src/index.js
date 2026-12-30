// Copia en la nube de los guardados. Quien juega entra con su cuenta de itch.io y tiene que haber comprado el juego.
// La llave la verifica itch.io en cada tanda; acá no se guarda ninguna, ni nada de la persona salvo su número.
const ITCH = 'https://api.itch.io', TOPE = 64 * 1024, VALE = 5 * 60 * 1000, visto = new Map();
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, status) => json({ error }, status);
const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Número de usuario de quien llama, o la respuesta que explica por qué no. */
async function quien(req, env) {
  const t = /^Bearer ([\w.~+/=-]{8,512})$/.exec(req.headers.get('authorization') ?? '')?.[1]; if (!t) return mal('sin-llave', 401);
  if (!/^\d+$/.test(env.JUEGO ?? '')) return mal('sin-configurar', 503);
  const h = await huella(t), ya = visto.get(h); if (ya && ya.hasta > Date.now()) return ya.id;
  const pide = (r) => fetch(`${ITCH}${r}`, { headers: { authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(8000) });
  let a, b, perfil, compra; try { [a, b] = await Promise.all([pide('/profile'), pide(`/games/${env.JUEGO}/ownership`)]); if (a.status >= 500 || b.status >= 500 || a.status === 429 || b.status === 429) return mal('itch-caido', 502); if (!a.ok || !b.ok) return mal('llave-invalida', 401); [perfil, compra] = await Promise.all([a.json(), b.json()]); } catch { return mal('itch-caido', 502); }
  const id = perfil?.user?.id; if (!Number.isSafeInteger(id) || id <= 0) return mal('llave-invalida', 401);
  // Que itch.io conteste por este juego prueba que la llave es de nuestra aplicación y no de otra: vale también para los dueños.
  if (String(compra?.game_id) !== env.JUEGO) return mal('llave-invalida', 401);
  if (compra.owns !== true && !(env.DUENOS ?? '').split(',').map((x) => x.trim()).includes(String(id))) return mal('sin-compra', 403);
  if (visto.size > 5000) visto.clear(); visto.set(h, { id, hasta: Date.now() + VALE }); return id;
}
const fila = (env, id) => env.DB.prepare('SELECT datos, rev, cuando FROM guardado WHERE usuario = ?').bind(id).first();
const sale = (f) => (f ? { datos: JSON.parse(f.datos), rev: f.rev, cuando: f.cuando } : { datos: null, rev: 0, cuando: 0 });
/** Lee el cuerpo sin pasarse del tope, diga lo que diga el encabezado. */
async function cuerpo(req) { if (!req.body) return ''; const l = req.body.getReader(), p = []; let n = 0; for (;;) { const { done, value } = await l.read(); if (done) break; n += value.byteLength; if (n > TOPE) { await l.cancel(); return null; } p.push(value); } const u = new Uint8Array(n); let i = 0; for (const x of p) { u.set(x, i); i += x.byteLength; } return new TextDecoder().decode(u); }

/** Escribe solo si nadie escribió antes: `rev` es la última que vio este equipo. */
async function guarda(req, env, id) {
  const t = await cuerpo(req); if (t === null) return mal('muy-grande', 413); let d; try { d = JSON.parse(t); } catch { return mal('ilegible', 400); }
  const g = d?.datos, rev = d?.rev; if (!g || typeof g !== 'object' || Array.isArray(g) || !Number.isSafeInteger(g.v) || !Number.isSafeInteger(rev) || rev < 0) return mal('ilegible', 400);
  const s = JSON.stringify(g), ahora = Date.now();
  const r = rev === 0 ? await env.DB.prepare('INSERT INTO guardado (usuario, datos, rev, cuando) VALUES (?, ?, 1, ?) ON CONFLICT (usuario) DO NOTHING').bind(id, s, ahora).run() : await env.DB.prepare('UPDATE guardado SET datos = ?, rev = rev + 1, cuando = ? WHERE usuario = ? AND rev = ?').bind(s, ahora, id, rev).run();
  return r.meta.changes ? json({ rev: rev + 1, cuando: ahora }) : json(sale(await fila(env, id)), 409);
}
/** Qué versión hay. Es pública: va firmada, y la aplicación no acepta otra firma. */
async function novedad(env) { const o = await env.PAQUETES?.get('novedad.json'); return o ? new Response(o.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' } }) : mal('no-existe', 404); }
/** El juego en sí: solo para quien lo compró. */
async function paquete(req, env, v) { const id = await quien(req, env); if (id instanceof Response) return id; const o = await env.PAQUETES?.get(`${v}.asar`); return o ? new Response(o.body, { headers: { 'content-type': 'application/octet-stream', 'content-length': String(o.size), 'cache-control': 'private, no-store' } }) : mal('no-existe', 404); }
export default {
  async fetch(req, env) {
    const ruta = new URL(req.url).pathname; if (req.method === 'GET' && ruta === '/v1/novedad') return novedad(env); const v = /^\/v1\/paquete\/(\d{1,5}\.\d{1,5}\.\d{1,5})$/.exec(ruta)?.[1]; if (req.method === 'GET' && v) return paquete(req, env, v);
    if (ruta !== '/v1/guardado') return mal('no-existe', 404); if (!['GET', 'PUT', 'DELETE'].includes(req.method)) return mal('metodo', 405);
    const id = await quien(req, env); if (id instanceof Response) return id;
    try { if (req.method === 'GET') return json(sale(await fila(env, id))); if (req.method === 'PUT') return await guarda(req, env, id); await env.DB.prepare('DELETE FROM guardado WHERE usuario = ?').bind(id).run(); return json({ rev: 0 }); } catch (e) { console.error('guardado', e instanceof Error ? e.message : 'falla'); return mal('base-caida', 503); }
  },
};
export const olvidar = () => visto.clear();
