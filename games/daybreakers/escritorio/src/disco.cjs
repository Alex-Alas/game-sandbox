// El guardado en el disco. Se escribe al lado y se cambia de nombre, así un corte de luz nunca deja medio archivo; quedan copias para volver atrás.
const fs = require('node:fs'), path = require('node:path');
const sirve = (t) => { try { const d = JSON.parse(t); return !!d && typeof d === 'object' && !Array.isArray(d); } catch { return false; } };
const TOPE = 1024 * 1024, COPIAS = 3, CADA = 10 * 60 * 1000;
class Disco {
  constructor(carpeta, nombre = 'guardado.json') { this.f = path.join(carpeta, nombre); this.ultima = 0; fs.mkdirSync(carpeta, { recursive: true }); }
  copia(i) { return `${this.f}.${i}`; }
  /** Lo último sano: el guardado o, si está roto, la copia más nueva. */
  lee() { for (const f of [this.f, ...Array.from({ length: COPIAS }, (_, i) => this.copia(i + 1))]) { try { const t = fs.readFileSync(f, 'utf8'); if (sirve(t)) return t; } catch { /* no está */ } } return null; }
  escribe(t) {
    if (typeof t !== 'string' || t.length > TOPE || !sirve(t)) return false;
    try {
      const ahora = Date.now(); if (ahora - this.ultima > CADA) { let ya = null; try { ya = fs.readFileSync(this.f, 'utf8'); } catch { /* el primero */ } if (ya && sirve(ya)) { for (let i = COPIAS - 1; i > 0; i--) try { fs.renameSync(this.copia(i), this.copia(i + 1)); } catch { /* todavía no hay */ } fs.writeFileSync(this.copia(1), ya); } this.ultima = ahora; }
      const n = `${this.f}.nuevo`, h = fs.openSync(n, 'w'); try { fs.writeFileSync(h, t); fs.fsyncSync(h); } finally { fs.closeSync(h); } fs.renameSync(n, this.f); return true;
    } catch (e) { console.error('guardado:', e.message); return false; }
  }
}
module.exports = { Disco };
