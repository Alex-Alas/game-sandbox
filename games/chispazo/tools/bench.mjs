// Mide el rendimiento de CHISPAZO en un teléfono emulado con la CPU frenada: una partida guionada de 22 s
// (gana cada panel ~0,5 s después de encenderse y falla uno de cada cinco), con zoom, multitarea y chispazo.
// Informa ms de hilo principal por segundo (tarea, script, estilo, layout) y la distribución de cuadros.
//
//   npm run dev                                       # en otra terminal
//   node games/chispazo/tools/bench.mjs               # CPU ×4
//   CPU=6 PORT=5174 node games/chispazo/tools/bench.mjs
//   Q='?lite=1' node games/chispazo/tools/bench.mjs   # forzar la calidad liviana
const { chromium } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));

const URL = `http://localhost:${process.env.PORT || 5173}/games/chispazo/${process.env.Q || ''}`;
const CPU = +(process.env.CPU || 4), SECS = 22;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2.5, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto(URL);
await page.waitForTimeout(1200);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
await cdp.send('Performance.enable');
const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
const m0 = await metrics();
await page.evaluate(() => {
  window.__frames = [];
  let last = performance.now();
  const loop = (t) => { window.__frames.push(t - last); last = t; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const c = window.__chispazo;
  c.start();
  let n = 0;
  setInterval(() => {
    for (const p of c.panels.filter((q) => q.state === 'active' && q.t > .5)) { n++; (n % 5 === 0 ? c.fail : c.win)(p.i); }
  }, 300);
});
await page.waitForTimeout(SECS * 1000);
const m1 = await metrics();
const per = (k) => Math.round((m1[k] - m0[k]) / SECS * 1000);
const f = (await page.evaluate(() => window.__frames.slice(5))).sort((a, b) => a - b);
const G = await page.evaluate(() => ({ ronda: window.__chispazo.G.round, paneles: window.__chispazo.G.tasks, lite: document.documentElement.classList.contains('lite') }));
await browser.close();

const mean = f.reduce((a, b) => a + b, 0) / f.length, q = (x) => f[Math.floor(f.length * x)].toFixed(1);
const pct = (ms) => (f.filter((x) => x > ms).length / f.length * 100).toFixed(1) + ' %';
console.log(`CPU ×${CPU} · ${SECS} s · ronda ${G.ronda}, ${G.paneles} paneles${G.lite ? ' · calidad liviana' : ''}`);
console.log(`hilo principal: ${per('TaskDuration')} ms/s (script ${per('ScriptDuration')}, estilo ${per('RecalcStyleDuration')}, layout ${per('LayoutDuration')})`);
console.log(`cuadros: ${(1000 / mean).toFixed(1)} fps · p50 ${q(.5)} ms · p95 ${q(.95)} ms · p99 ${q(.99)} ms · >33 ms ${pct(33.4)} · >50 ms ${pct(50)}`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
