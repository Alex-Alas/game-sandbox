// Actualizaciones para quien bajó el zip: el juego (no la aplicación) viene en un paquete firmado. Con la app de itch.io esto no corre, porque ella ya actualiza.
// Un paquete solo se usa si la firma y la huella cierran, y es más nuevo que lo que hay. Si dos veces seguidas no llega a abrir el título, se descarta.
const fs = require('node:fs'), path = require('node:path'), { createHash, verify, createPublicKey } = require('node:crypto');
const TOPE = 200 * 1024 * 1024, partes = (v) => (/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(v) ? v.split('.').map(Number) : null);
/** Si `a` es una versión posterior a `b`. */
const mayor = (a, b) => { const x = partes(a), y = partes(b); if (!x || !y) return false; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
/** Lo que se firma: siempre el mismo texto para los mismos datos. */
const firmable = (n) => Buffer.from(['drawn-apart', n.version, n.cascaron, n.bytes, n.sha256].join('\n'));
function vale(n, llave) { try { return !!n && !!partes(n.version) && !!partes(n.cascaron) && Number.isSafeInteger(n.bytes) && n.bytes > 0 && n.bytes <= TOPE && /^[0-9a-f]{64}$/.test(n.sha256) && typeof n.firma === 'string' && verify(null, firmable(n), createPublicKey({ key: Buffer.from(llave, 'base64'), format: 'der', type: 'spki' }), Buffer.from(n.firma, 'base64')); } catch { return false; } }
// Electron lee los .asar como carpetas; para mirarlos como archivos hace falta su fs original.
const crudo = (() => { try { return require('original-fs'); } catch { return fs; } })();
class Paquetes {
  constructor(carpeta, version, llave) { this.dir = carpeta; this.version = version; this.llave = llave; this.f = path.join(carpeta, 'estado.json'); crudo.mkdirSync(carpeta, { recursive: true }); try { this.e = JSON.parse(crudo.readFileSync(this.f, 'utf8')); } catch { this.e = null; } if (!this.e || typeof this.e !== 'object') this.e = {}; this.e.malas = Array.isArray(this.e.malas) ? this.e.malas : []; this.usa = null; }
  guarda() { const n = `${this.f}.nuevo`; crudo.writeFileSync(n, JSON.stringify(this.e)); crudo.renameSync(n, this.f); }
  archivo(v) { return path.join(this.dir, `${v}.asar`); }
  /** Qué juego abrir: el paquete, o null para el que vino con la aplicación. */
  elige() {
    const n = this.e.novedad; if (!n || !this.llave) return null;
    if (this.e.aprueba === n.version && (this.e.intentos ?? 0) >= 2) { this.e.malas.push(n.version); return this.descarta(); } // dos veces seguidas no llegó al título
    if (!mayor(n.version, this.version) || mayor(n.cascaron, this.version) || !vale(n, this.llave)) return this.descarta();
    try { const b = crudo.readFileSync(this.archivo(n.version)); if (b.length !== n.bytes || createHash('sha256').update(b).digest('hex') !== n.sha256) return this.descarta(); } catch { return this.descarta(); }
    if (this.e.probada !== n.version) { this.e.intentos = this.e.aprueba === n.version ? (this.e.intentos ?? 0) + 1 : 1; this.e.aprueba = n.version; this.guarda(); } this.usa = n.version; return this.archivo(n.version);
  }
  descarta() { const v = this.e.novedad?.version; delete this.e.novedad; delete this.e.aprueba; delete this.e.probada; this.guarda(); if (partes(v ?? '')) try { crudo.unlinkSync(this.archivo(v)); } catch { /* ya no estaba */ } return null; }
  /** El juego llegó al título: el paquete queda aprobado. */
  anda() { if (this.usa && this.e.aprueba === this.usa) { this.e.probada = this.usa; delete this.e.aprueba; this.guarda(); } }
  /** Si esa novedad interesa. */ interesa(n) { return !!this.llave && vale(n, this.llave) && mayor(n.version, this.usa ?? this.version) && !mayor(n.cascaron, this.version) && !this.e.malas.includes(n.version) && this.e.novedad?.version !== n.version; }
  /** Deja el paquete listo para la próxima vez que se abra. */
  recibe(n, b) {
    if (!this.interesa(n) || b.length !== n.bytes || createHash('sha256').update(b).digest('hex') !== n.sha256) return false; const v = this.e.novedad?.version, t = `${this.archivo(n.version)}.nuevo`;
    crudo.writeFileSync(t, b); crudo.renameSync(t, this.archivo(n.version)); this.e.novedad = { version: n.version, cascaron: n.cascaron, bytes: n.bytes, sha256: n.sha256, firma: n.firma }; delete this.e.probada; delete this.e.aprueba; this.guarda();
    if (v && v !== this.usa && partes(v)) try { crudo.unlinkSync(this.archivo(v)); } catch { /* da igual */ } return true;
  }
}
module.exports = { Paquetes, mayor, vale, firmable };
