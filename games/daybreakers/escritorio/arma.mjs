// Arma la aplicación para una plataforma y la deja lista para itch.io en sale/<canal>/.
// node arma.mjs [win32|darwin|linux] [x64|arm64|universal]  (sin nada, la de esta máquina). La de macOS solo se arma en macOS.
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { packager } from '@electron/packager';
import { build } from 'vite';
import { licencias } from './licencias.mjs';
const aqui = import.meta.dirname, so = process.argv[2] ?? process.platform, arch = process.argv[3] ?? (so === 'darwin' ? 'universal' : 'x64'), ajustes = JSON.parse(readFileSync(resolve(aqui, 'ajustes.json'), 'utf8')), { version } = JSON.parse(readFileSync(resolve(aqui, 'package.json'), 'utf8'));
const CANAL = { win32: 'windows', darwin: 'mac', linux: 'linux' }[so]; if (!CANAL) throw new Error(`no conozco la plataforma ${so}`);
if (so === 'darwin' && process.platform !== 'darwin') throw new Error('la de macOS se arma en macOS: hay que firmarla ahí');
await build({ configFile: resolve(aqui, 'vite.config.mjs'), logLevel: 'warn' });
const SOBRA = [/^\/(sale|node_modules)($|\/)/, /^\/[^/]+\.(mjs|md|pem)$/, /^\/(package-lock\.json|\.gitignore)$/, /^\/arte\/icono\.(ico|icns)$/];
const [hecha] = await packager({
  dir: aqui, out: resolve(aqui, 'sale/crudo'), overwrite: true, quiet: true, platform: so, arch, asar: true, prune: false, ignore: (f) => SOBRA.some((r) => r.test(f)),
  name: 'DRAWN APART', executableName: so === 'linux' ? 'drawn-apart' : undefined, icon: resolve(aqui, 'arte/icono'), appBundleId: 'io.itch.drawnapart', appCategoryType: 'public.app-category.action-games', appCopyright: 'DRAWN APART', win32metadata: { CompanyName: 'DRAWN APART', FileDescription: 'DRAWN APART', ProductName: 'DRAWN APART' },
});
const canal = resolve(aqui, 'sale', CANAL); rmSync(canal, { recursive: true, force: true }); renameSync(hecha, canal);
if (so !== 'darwin') { const d = resolve(canal, 'locales'); for (const f of readdirSync(d)) if (!/^(en-US|es|es-419)\.pak$/.test(f)) rmSync(resolve(d, f)); } // el juego está en español: los otros idiomas de Chromium pesan 40 MB
writeFileSync(resolve(canal, 'LICENCIAS.txt'), licencias());
if (so === 'linux') { // Chromium se encierra solo si el sistema lo deja; donde no (Ubuntu 24.04 con AppArmor), sin esto no abre
  const f = resolve(canal, 'jugar.sh'); writeFileSync(f, '#!/bin/sh\ncd "$(dirname "$(readlink -f "$0")")" || exit 1\nif unshare -Ur true 2>/dev/null; then exec ./drawn-apart "$@"; fi\nexec ./drawn-apart --no-sandbox "$@"\n'); if (process.platform !== 'win32') for (const x of [f, resolve(canal, 'drawn-apart')]) chmodSync(x, 0o755);
}
const app = { win32: 'DRAWN APART.exe', darwin: 'DRAWN APART.app', linux: 'jugar.sh' }[so]; if (!existsSync(resolve(canal, app))) throw new Error(`falta ${app}`);
if (so === 'darwin') execFileSync('codesign', ['--force', '--deep', '--sign', '-', resolve(canal, app)], { stdio: 'inherit' }); // firma local: alcanza para que abra en Apple Silicon, no para saltear el aviso de Gatekeeper
writeFileSync(resolve(canal, '.itch.toml'), `# --itch: la app de itch.io ya actualiza, así que el juego no busca versiones por su cuenta\n[[actions]]\nname = "play"\npath = "${app}"\nargs = ["--itch"]\n`);
console.log(`${canal}\n${app} ${version} ${arch}${ajustes.nube ? '' : ' · sin nube configurada'}`);
