// La cuenta de itch.io y la copia en la nube. La llave se queda en este proceso, cifrada por el sistema; el juego nunca la ve.
const http = require('node:http'), fs = require('node:fs'), { randomBytes, createHash } = require('node:crypto');
const ESPERA = 5 * 60 * 1000, b64 = (b) => b.toString('base64url');
class Nube {
  constructor({ url, cliente, archivo, cofre, abre, pide = fetch }) { Object.assign(this, { url: url.replace(/\/$/, ''), cliente, archivo, cofre, abre, pide }); this.llave = null; this.entrando = null; try { if (cofre.isEncryptionAvailable()) this.llave = cofre.decryptString(fs.readFileSync(archivo)); } catch { /* sin cuenta */ } }
  get hay() { return /^https:\/\//.test(this.url) && !!this.cliente; }
  get dentro() { return this.hay && !!this.llave; }
  /** Sin un cofre del sistema la llave vive solo hasta cerrar el juego: nunca se escribe sin cifrar. */
  recuerda(t) { this.llave = t; try { if (this.cofre.isEncryptionAvailable()) fs.writeFileSync(this.archivo, this.cofre.encryptString(t), { mode: 0o600 }); } catch { /* solo por esta vez */ } }
  olvida() { this.llave = null; try { fs.unlinkSync(this.archivo); } catch { /* no había */ } }
  /** Abre itch.io en el navegador de siempre y espera la vuelta en esta misma computadora. */
  entra() { if (!this.hay) return Promise.resolve(false); return (this.entrando ??= this.#entra().catch(() => false).finally(() => { this.entrando = null; })); }
  async #entra() {
    const verifica = b64(randomBytes(48)), estado = b64(randomBytes(24)), s = http.createServer(); await new Promise((si, no) => { s.once('error', no); s.listen(0, '127.0.0.1', si); }); const vuelta = `http://127.0.0.1:${s.address().port}/callback`;
    try {
      const codigo = await new Promise((si, no) => {
        const t = setTimeout(() => no(new Error('tarde')), ESPERA); t.unref?.();
        s.on('request', (q, r) => { const u = new URL(q.url, vuelta); if (q.method !== 'GET' || u.pathname !== '/callback' || u.searchParams.get('state') !== estado) { r.writeHead(404).end(); return; } const c = u.searchParams.get('code'); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', connection: 'close' }).end(`<!doctype html><meta charset="utf-8"><title>DRAWN APART</title><body style="font:600 22px system-ui;background:#0c0a10;color:#f6efe2;display:grid;place-items:center;height:100vh;margin:0">${c ? 'Listo. Volvé al juego.' : 'No se conectó. Volvé al juego y probá de nuevo.'}`); clearTimeout(t); if (c) si(c); else no(new Error('negado')); });
        void Promise.resolve(this.abre(`https://itch.io/user/oauth?${new URLSearchParams({ client_id: this.cliente, scope: 'profile:me game:view:ownership', redirect_uri: vuelta, response_type: 'code', state: estado, code_challenge: b64(createHash('sha256').update(verifica).digest()), code_challenge_method: 'S256' })}`)).catch(no);
      });
      const r = await this.pide('https://api.itch.io/oauth/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'authorization_code', code: codigo, code_verifier: verifica, redirect_uri: vuelta, client_id: this.cliente }), signal: AbortSignal.timeout(15000) }), d = await r.json(); if (!r.ok || typeof d.access_token !== 'string') return false; this.recuerda(d.access_token); return true;
    } finally { s.close(); }
  }
  async #habla(ruta, o = {}) { const r = await this.pide(`${this.url}${ruta}`, { ...o, headers: { authorization: `Bearer ${this.llave}`, ...(o.body ? { 'content-type': 'application/json' } : {}) }, signal: AbortSignal.timeout(o.espera ?? 15000) }); if (r.status === 401) this.olvida(); return r; }
  /** Siempre contesta: { estado: 'bien' | 'choque' | 'fuera' | 'sin-compra' | 'falla', … } */
  async #guardado(o) { if (!this.dentro) return { estado: 'fuera' }; try { const r = await this.#habla('/v1/guardado', o); if (r.status === 401) return { estado: 'fuera' }; if (r.status === 403) return { estado: 'sin-compra' }; if (!r.ok && r.status !== 409) return { estado: 'falla' }; const d = await r.json(); return { estado: r.status === 409 ? 'choque' : 'bien', datos: d.datos ?? null, rev: Number(d.rev) || 0 }; } catch { return { estado: 'falla' }; } }
  trae() { return this.#guardado(); }
  lleva(texto, rev) { let datos; try { datos = JSON.parse(texto); } catch { return Promise.resolve({ estado: 'falla' }); } return this.#guardado({ method: 'PUT', body: JSON.stringify({ datos, rev: Number.isSafeInteger(rev) ? rev : 0 }) }); }
  async novedad() { if (!/^https:\/\//.test(this.url)) return null; try { const r = await this.pide(`${this.url}/v1/novedad`, { signal: AbortSignal.timeout(15000) }); return r.ok ? await r.json() : null; } catch { return null; } }
  async paquete(n) { if (!this.dentro) return null; try { const r = await this.#habla(`/v1/paquete/${n.version}`, { espera: 10 * 60 * 1000 }); if (!r.ok || Number(r.headers.get('content-length') ?? n.bytes) !== n.bytes) return null; return Buffer.from(await r.arrayBuffer()); } catch { return null; } }
}
module.exports = { Nube };
