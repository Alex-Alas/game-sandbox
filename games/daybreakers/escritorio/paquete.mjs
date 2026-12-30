// Actualización para quien bajó el zip. `node paquete.mjs llave` crea el par de llaves una sola vez; `node paquete.mjs` arma y firma sale/paquete/<versión>.asar y novedad.json.
// La llave privada (llave.pem, o la variable LLAVE_PRIVADA) no se sube nunca: quien la tenga puede mandarle código a cada computadora con el juego. Guardá una copia fuera de este equipo.
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const pide = createRequire(import.meta.url), aqui = import.meta.dirname, PEM = resolve(aqui, 'llave.pem'), publica = (k) => createPublicKey(k).export({ format: 'der', type: 'spki' }).toString('base64');
if (process.argv[2] === 'llave') {
  if (existsSync(PEM)) throw new Error('ya hay una llave.pem: con otra, los juegos que ya se vendieron dejan de actualizarse'); const { privateKey } = generateKeyPairSync('ed25519');
  writeFileSync(PEM, privateKey.export({ format: 'pem', type: 'pkcs8' }), { mode: 0o600 }); console.log(`Poné esto en "llavePublica" de ajustes.json:\n${publica(privateKey)}`);
} else {
  const { firmable, vale } = pide('./src/paquetes.cjs'), { createPackage } = pide('@electron/asar'), { build } = await import('vite'), ajustes = JSON.parse(readFileSync(resolve(aqui, 'ajustes.json'), 'utf8')), { version } = JSON.parse(readFileSync(resolve(aqui, 'package.json'), 'utf8'));
  const k = createPrivateKey(process.env.LLAVE_PRIVADA || readFileSync(PEM)); if (publica(k) !== ajustes.llavePublica) throw new Error('la llave no es la pareja de "llavePublica": nadie aceptaría este paquete');
  await build({ configFile: resolve(aqui, 'vite.config.mjs'), logLevel: 'warn' }); const d = resolve(aqui, 'sale/paquete'), f = resolve(d, `${version}.asar`); mkdirSync(d, { recursive: true }); await createPackage(resolve(aqui, 'web'), f);
  const b = readFileSync(f), n = { version, cascaron: ajustes.cascaron, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; n.firma = sign(null, firmable(n), k).toString('base64'); if (!vale(n, ajustes.llavePublica)) throw new Error('la firma no cierra');
  writeFileSync(resolve(d, 'novedad.json'), JSON.stringify(n)); console.log(`${f} · ${(b.length / 1e6).toFixed(1)} MB`);
}
