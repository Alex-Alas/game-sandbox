// Empaqueta CHISPAZO en un solo HTML (contenido de página, sin <html>/<head>) para publicarlo como artifact de claude.ai:
// JS con rolldown en IIFE, CSS en línea y las fuentes desde Google Fonts (el sandbox del artifact no sirve archivos del repo).
// Uso: node games/chispazo/tools/artifact.mjs <salida.html>
import { rolldown } from 'rolldown';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const dir = resolve(import.meta.dirname, '..');
const out = process.argv[2] || resolve(dir, 'chispazo-artifact.html');

const bundle = await rolldown({ input: resolve(dir, 'src/main.js'), logLevel: 'warn' });
const { output } = await bundle.generate({ format: 'iife', minify: false });
const js = output[0].code.replace(/<\/script/gi, '<\\/script');
const css = await readFile(resolve(dir, 'src/style.css'), 'utf8');
const html = await readFile(resolve(dir, 'index.html'), 'utf8');
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script type="module"[^>]*><\/script>/, '').trim();
const fonts = 'https://fonts.googleapis.com/css2?family=Doto:wght@300..700&family=Jost:ital,wght@0,200..600;1,200..600&display=swap';

const page = `<title>CHISPAZO</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="theme-color" content="#232428">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fonts}">
<style>
${css}
</style>
${body}
<script>
${js}
</script>
`;
await writeFile(out, page);
console.log(`${out} · ${(page.length / 1024).toFixed(1)} KB`);
