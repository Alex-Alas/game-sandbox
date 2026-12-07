// Capturas de un estilo de BLUNDER! para compararlos (las mismas escenas, la misma semilla, el reloj congelado).
//   node arte-shots.cjs [--estilo pixel|gris] --port 5201 --out /ruta/out [--solo 01,04] [--tel]
// Necesita `npm run dev` (PORT=<puerto>) y Playwright (ver tools/arte.sh, que lo arma y serializa el Chromium con flock: en una
// máquina con poca RAM, un solo Chromium a la vez).
const fs = require('fs');
// Playwright y el Chromium: ARTE_PW / ARTE_CHROME / ARTE_LIBS mandan; si no, la receta del homelab (si existe) y si no, el Playwright
// que haya (el del proyecto, o el global con su Chromium)
const HOME_PW = '/home/alx/.cache/blf3-pw/node_modules/playwright-core';
const HOME_CHROME = '/home/alx/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const HOME_LIBS = '/home/alx/.cache/blf3-libs/root/usr/lib/x86_64-linux-gnu';
const pw = () => {
  for (const m of [process.env.ARTE_PW, fs.existsSync(HOME_PW) && HOME_PW, 'playwright-core', 'playwright', '/opt/node22/lib/node_modules/playwright'].filter(Boolean)) {
    try { return require(m); } catch { /* el siguiente */ }
  }
  throw new Error('no encuentro Playwright: instalalo o poné ARTE_PW=<ruta del módulo>');
};
const { chromium } = pw();
const CHROME = process.env.ARTE_CHROME || (fs.existsSync(HOME_CHROME) ? HOME_CHROME : undefined);
const LIBS = process.env.ARTE_LIBS || (fs.existsSync(HOME_LIBS) ? HOME_LIBS : undefined);
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] ?? true); };
const estilo = arg('estilo', 'pixel'), port = arg('port', '5173'), out = arg('out', '/tmp/arte/' + estilo);
const solo = (arg('solo', '') || '').split(',').filter(Boolean);
const want = id => !solo.length || solo.some(s => id.startsWith(s));
fs.mkdirSync(out, { recursive: true });
const URL = (q = '') => `http://localhost:${port}/games/blunder/?estilo=${estilo}${q}`;

(async () => {
  const b = await chromium.launch({
    executablePath: CHROME,
    env: LIBS ? { ...process.env, LD_LIBRARY_PATH: LIBS } : process.env,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const errs = [];
  const open = async (opts, q, intento = 1) => {
    const ctx = await b.newContext(opts);
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`[${m.type()}] ${m.text().slice(0, 300)}`); });
    page.on('pageerror', e => errs.push('pageerror ' + e.message.slice(0, 300)));
    try {
      await page.clock.install();
      await page.goto(URL(q));
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 5000); // con la máquina cargada, +1000 fallaba («fast-forward to the past»)
    } catch (e) {
      // Tras tocar el código, la primera carga (vite transforma, los shaders compilan) puede dejar la página ocupada más de 5 s y
      // pauseAt llega «al pasado»: se reintenta con la página ya tibia
      await ctx.close();
      if (intento >= 3 || !/past/.test(String(e.message))) throw e;
      console.log('   (el reloj llegó tarde; reintento ' + (intento + 1) + ')');
      return open(opts, q, intento + 1);
    }
    await page.waitForFunction(() => window.__blunder);
    return { ctx, page };
  };
  const shot = async (page, name) => { await page.screenshot({ path: `${out}/${name}.png` }); console.log('  ', name); };
  const until = async (page, n, step, fn) => { for (let k = 0; k < n; k++) { const r = await page.evaluate(([st, f]) => { const B = window.__blunder; B.advance(st); return new Function('B', 'return (' + f + ')(B)')(B); }, [step, fn.toString()]); if (r) return true; } return false; };

  // Costo relativo (SwiftShader: sirve para comparar estilos entre sí, no es un teléfono). El reloj de la página está
  // congelado, así que el tiempo se mide desde Node: N dibujos seguidos y un gl.finish().
  const perf = async (page, N = 10) => {
    await page.evaluate(() => { const v = window.__blunder.view; v.renderer.info.autoReset = false; v.render(); v.renderer.getContext().finish(); });
    const t0 = Date.now();
    await page.evaluate(N => { const v = window.__blunder.view; for (let i = 0; i < N; i++) v.render(); v.renderer.getContext().finish(); }, N);
    const ms = (Date.now() - t0) / N;
    const info = await page.evaluate(() => { const v = window.__blunder.view, i = v.renderer.info; i.reset(); v.render(); return { calls: i.render.calls, triangulos: i.render.triangles, geometrias: i.memory.geometries, texturas: i.memory.textures, programas: (i.programs || []).length, dpr: devicePixelRatio, pantalla: innerWidth + 'x' + innerHeight }; });
    return { ms_por_cuadro: +ms.toFixed(1), ...info };
  };
  // Costo con y sin las mallas de efectos (partículas y sombras de fx3d, `name = 'fx3d'`): 3 repeticiones alternadas de cada una y se queda con
  // la mejor (SwiftShader varía mucho de una corrida a otra con la máquina cargada); la diferencia es el costo de esos efectos
  const perfAB = async page => {
    const fx = v => page.evaluate(v => window.__blunder.view.root.traverse(o => { if (o.name === 'fx3d') { if (o.userData.vis === undefined) o.userData.vis = o.visible; o.visible = v ? o.userData.vis : false; } }), v);
    const con = [], sin = [];
    for (let i = 0; i < 3; i++) { await fx(true); con.push(await perf(page)); await fx(false); sin.push(await perf(page)); }
    await fx(true);
    const mejor = a => a.reduce((m, r) => r.ms_por_cuadro < m.ms_por_cuadro ? r : m);
    return [mejor(con), mejor(sin)];
  };
  // Peor caso: el pool de aire lleno (160 vivas) con golpes pesados alrededor del héroe; el render estático no avanza las partículas
  const llenarPool = page => page.evaluate(() => {
    const B = window.__blunder, v = B.view, h = B.state().hero;
    for (let i = 0; i < 14; i++) v.fx.golpe(h.x + Math.cos(i) * 1.6, h.y + Math.sin(i) * 1.6, 0.7, { p: 2, c: 0xffe7b0, po: 0x9a8f7e, es: 0x8d8478, br: 0xffa94d, dir: i * 0.45 });
    v.fx.paso(0.05); // un instante: ya salieron del todo y siguen todas vivas
    return v.fx.vivas;
  });
  const costo = {};

  // ---- Escritorio 1280×720
  {
    const { ctx, page } = await open({ viewport: { width: 1280, height: 720 } }, '&seed=3');
    if (want('01')) { // el Alfil en la sala 3 con el Brasero encendido (avisos en el piso, partículas, HUD)
      await page.evaluate(() => { const B = window.__blunder; B.start(3, 11, 'alfil'); B.auto(true); });
      await until(page, 40, 30, B => B.state().fires.length > 0 || B.state().over);
      await shot(page, '01-lucha-alfil');
    }
    if (want('02')) { // el Caballo (sala 4) con avisos de las piezas
      await page.evaluate(() => { const B = window.__blunder; B.auto(false); B.start(4, 8, 'caballo'); B.auto(true); });
      await until(page, 60, 20, B => B.state().foes.filter(f => f.st === 'wind').length >= 2 || B.state().over);
      await shot(page, '02-lucha-caballo');
    }
    if (want('03')) { // la Dama: entra y la embestida ROJA
      await page.evaluate(() => { const B = window.__blunder; B.auto(false); B.start(5, 21, 'alfil'); const s = B.state(); s.run.tuercas = { corte: 1, r_fuego: 2 }; s.run.enroque = 1; B.boss(); B.auto(true); B.advance(120); });
      await shot(page, '03-dama-entra');
      await until(page, 80, 6, B => { const s = B.state(), d = s.foes.find(f => f.kind === 'dama'); return !!d && d.st === 'wind' && (d.wn === 1 || d.wn === 2) && s.t - d.stT > 25; });
      await shot(page, '03b-dama-embestida');
    }
    if (want('04')) { // el elenco: las dos clases y las 19 piezas en 3 filas (siluetas y materiales), sin pilares
      await page.evaluate(() => { const B = window.__blunder; B.auto(false); B.start(1, 5, 'alfil'); B.elenco(true); B.view.viewH = 12; B.view.resize(); B.advance(1); });
      await shot(page, '04-elenco');
      // una fila por vez, con una ventana ancha: ahí se ven las siluetas de cerca
      await page.setViewportSize({ width: 1800, height: 560 });
      for (const r of [0, 1, 2]) {
        await page.evaluate(r => { const B = window.__blunder, v = B.view, [x, z] = v.elencoFila(r); v.fixedTarget.set(x, 0.5, z); v.viewH = 5.6; v.resize(); B.advance(1); }, r);
        await shot(page, `04${'abc'[r]}-fila-${r + 1}`);
      }
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.evaluate(() => { const B = window.__blunder; B.elenco(false); B.view.viewH = 12; B.view.resize(); });
    }
    if (want('05')) { // la maqueta entera, sin nadie: la sala como identidad
      await page.evaluate(() => { const B = window.__blunder; B.auto(false); B.start(1, 5, 'alfil'); const v = B.view; v.fixedTarget = v.target.clone().set(12, 0, 8); v.viewH = 21; v.resize(); B.advance(2); });
      await shot(page, '05-sala-entera');
    }
    if (want('06')) { // sala limpia: premios y puertas (DOM sobre el 3D)
      await page.evaluate(() => { const B = window.__blunder; B.view.fixedTarget = null; B.view.viewH = 12; B.view.resize(); B.start(3, 11, 'alfil'); B.auto(true); });
      await until(page, 200, 30, B => !!B.state().over);
      await page.evaluate(() => { const B = window.__blunder; const s = B.state(); if (s.over !== 'clear') { s.over = 'clear'; s.hero.hp = Math.max(1, s.hero.hp); } B.clear(); });
      await shot(page, '06-sala-limpia');
    }
    if (want('07')) { // título
      await page.evaluate(() => { const B = window.__blunder; B.auto(false); B.title(); B.advance(1); });
      await shot(page, '07-titulo');
    }
    if (want('09')) { // costo en la escena de lucha (sala 3 con piezas y avisos)
      await page.evaluate(() => { const B = window.__blunder; B.elenco(false); B.auto(false); B.start(3, 11, 'alfil'); B.auto(true); });
      await until(page, 40, 30, B => B.state().fires.length > 0 || B.state().over);
      [costo.escritorio_lucha, costo.escritorio_sin_fx] = await perfAB(page);
      console.log('   09 escritorio', JSON.stringify(costo.escritorio_lucha)); console.log('   09 escritorio sin fx', JSON.stringify(costo.escritorio_sin_fx));
      console.log('   09 pool lleno: vivas', await llenarPool(page)); [costo.escritorio_pool_lleno, costo.escritorio_pool_lleno_sin_fx] = await perfAB(page);
      console.log('   09 escritorio pool lleno', JSON.stringify(costo.escritorio_pool_lleno)); console.log('   09 escritorio pool lleno sin fx', JSON.stringify(costo.escritorio_pool_lleno_sin_fx));
    }
    await ctx.close();
  }
  // ---- Teléfono acostado 844×390 con toque
  if (want('08') || want('09')) {
    const { ctx, page } = await open({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, '&seed=5');
    await page.evaluate(() => { const B = window.__blunder; B.start(4, 8, 'caballo'); B.auto(true); });
    await until(page, 60, 20, B => B.state().foes.some(f => f.st === 'wind') || B.state().over);
    if (want('08')) await shot(page, '08-tel-lucha');
    if (want('09')) {
      [costo.telefono_lucha, costo.telefono_sin_fx] = await perfAB(page);
      console.log('   09 teléfono', JSON.stringify(costo.telefono_lucha)); console.log('   09 teléfono sin fx', JSON.stringify(costo.telefono_sin_fx));
      console.log('   09 pool lleno: vivas', await llenarPool(page)); [costo.telefono_pool_lleno, costo.telefono_pool_lleno_sin_fx] = await perfAB(page);
      console.log('   09 teléfono pool lleno', JSON.stringify(costo.telefono_pool_lleno)); console.log('   09 teléfono pool lleno sin fx', JSON.stringify(costo.telefono_pool_lleno_sin_fx));
    }
    await ctx.close();
  }
  if (want('09')) fs.writeFileSync(`${out}/perf.json`, JSON.stringify(costo, null, 2));
  // ---- 11: la TELEGRAFÍA (anticipación del cuerpo + calco del piso + tells) con el drawFoe REAL. View.telegrafia(c, filas) arma una
  // grilla con Foes sintéticos y los calcos de siempre: filas = las piezas que atacan, columnas = reposo / aviso 33 % / 66 % / 100 %
  // (el último cuadro del aviso) / golpe / recobro, de perfil (az 0), el reloj congelado y los tells ya en marcha (determinista).
  // Salida: 11a..11f-hoja*.png. TELE_ROWS=4,5 (índices de FILAS, desde 0) agrega 11z-<fila>-izq/der.png: la fila
  // en dos mitades, mucho más cerca.
  if (want('11')) {
    // Las hojas (4 filas de 3,3 m; la Dama, de calco grande, de a dos filas con más aire) y, abajo, FILAS para TELE_ROWS
    const HOJAS = [
      [['peon', 0, 'peón'], ['enjambre', 0, 'enjambre'], ['escudero', 0, 'escudero'], ['carcelero', 0, 'carcelero (morado)']],
      [['verdugo', 0, 'verdugo\n1.er hachazo'], ['verdugo', 1, 'verdugo\n2.º (encadena)'], ['fintero', 0, 'fintero\namago'], ['fintero', 1, 'fintero\ngolpe real']],
      [['ancla', 0, 'ancla'], ['sabueso', 0, 'sabueso'], ['tirador', 0, 'tirador'], ['morterista', 0, 'morterista']],
      [['brasero', 0, 'brasero'], ['tambor', 0, 'tambor\n(anillo a 1,7 m)'], ['flor', 0, 'flor'], ['caparazon', 0, 'caparazón']],
      [['fatuo', 0, 'fatuo'], ['dama', 0, 'dama\nbarrido']],
      [['dama', 1, 'dama\nembestida'], ['dama', 3, 'dama\nagarre']],
    ];
    const FILAS = HOJAS.flat();
    const VP = (process.env.TELE_VP || '1600x900').split('x').map(Number);
    const { ctx, page } = await open({ viewport: { width: VP[0], height: VP[1] } }, '&seed=3');
    await page.addStyleTag({ content: '#hud,#notes,#ticker,#corner,#ov,#title,#pause,#clear,#dead,#menu,#touch{display:none !important}' });
    await page.evaluate(() => { const B = window.__blunder; B.auto(false); B.start(1, 5, 'alfil'); B.advance(1); });
    // Arma la grilla, deja correr 40 cuadros (los tells largan) y rotula con DOM sobre el 3D
    const armar = async (filas, etq, cols, vH, cx, rowh = 3.3) => {
      await page.evaluate(([filas, vH, cx, rowh]) => {
        const B = window.__blunder, v = B.view;
        v.telegrafia(B.cfg, null);
        v.telegrafia(B.cfg, filas.map(([kind, wn]) => ({ kind, wn })), rowh);
        v.fixedTarget = v.target.clone().set(cx, 0.4, 8), v.viewH = vH, v.resize();
        // Cada celda corre su línea de tiempo (aviso → golpe → recobro) y llega a su cuadro justo en el horizonte; sin dibujar
        // (SwiftShader tarda ~1 s por cuadro con 24 piezas). Luego un solo dibujo.
        for (let i = 0; i < v.tele.horizon; i++) v.sync(B.state(), B.cfg, 1 / 60);
        B.advance(1);
      }, [filas, vH, cx, rowh]);
      await page.evaluate(([etq, cols]) => {
        const v = window.__blunder.view, T = v.tele;
        document.querySelectorAll('.__tl').forEach(e => e.remove());
        const L = (txt, x, y, css) => { const d = document.createElement('div'); d.className = '__tl'; d.textContent = txt; d.style.cssText = 'position:fixed;left:' + x + 'px;top:' + y + 'px;font:600 12px/1.15 monospace;white-space:pre;color:#fff;background:rgba(0,0,0,.62);padding:2px 5px;border-radius:3px;z-index:99;' + css; document.body.appendChild(d); };
        etq.forEach((txt, r) => { const [x, y] = v.teleXY(r, 0), [px, py] = v.project(x - 1.9, 0, y); L(txt, 4, py - 14, ''); });
        const r0 = T.cells[0];
        for (const k of cols) { const [x, y] = v.teleXY(0, k), [px, py] = v.project(x, 0, y - 1.7), c = r0[k]; L(['reposo', 'aviso 33 %', 'aviso 66 %', 'aviso 100 %', 'golpe', 'recobro'][k], px - 38, py - 22, 'font-size:13px;'); }
        T.cells.forEach((row, r) => row.forEach((c, k) => { if (!cols.includes(k)) return; const [x, y] = v.teleXY(r, k), [px, py] = v.project(x, 0, y + 1.25); L(c.st + ' ' + c.el + '/' + c.wf, px - 24, py, 'font-weight:400;font-size:10px;opacity:.8;'); }));
      }, [etq, cols]);
    };
    for (let h = 0; h < HOJAS.length; h++) {
      const fr = HOJAS[h];
      await armar(fr.map(f => [f[0], f[1]]), fr.map(f => f[2]), [0, 1, 2, 3, 4, 5], 14.9, 12, fr.length < 4 ? 5.2 : 3.3);
      await shot(page, `11${'abcdef'[h]}-hoja${h + 1}`);
    }
    const Z = (process.env.TELE_ROWS || '').split(',').filter(Boolean).map(Number);
    if (Z.length) {
      await page.setViewportSize({ width: 1568, height: 560 });
      for (const i of Z) {
        const f = FILAS[i];
        for (const [lado, cols, cx] of [['izq', [0, 1, 2], 6.45], ['der', [3, 4, 5], 17.55]]) {
          await armar([[f[0], f[1]]], [f[2]], cols, 4.8, cx);
          await shot(page, `11z-${String(i).padStart(2, '0')}-${f[0]}${f[1] ? f[1] : ''}-${lado}`);
        }
      }
    }
    await page.evaluate(() => { const v = window.__blunder.view; v.telegrafia(window.__blunder.cfg, null); });
    await ctx.close();
  }
  // ---- 12: la GALERÍA DE IMPACTOS (efectos de src/fx3d.ts + recetas de View.onEvents). View.galeriaFx(t) dispara en una grilla de 7 × 5 casillas
  // CADA receta con su evento real y la deja a `t` segundos del disparo: nacimiento (0,03 s), pico (0,12 s) y final (0,45 s), con cámara de
  // perfil, reloj congelado y semilla fija (sale igual cada vez). Salida: 12a-nacimiento, 12b-pico, 12c-final (FX_VP=1600x900 por defecto;
  // para ver la forma de cada partícula se recorta y amplía una fila con un recortador de PNG).
  if (want('12')) {
    const VP = (process.env.FX_VP || '1600x900').split('x').map(Number);
    const { ctx, page } = await open({ viewport: { width: VP[0], height: VP[1] } }, '&seed=3');
    await page.addStyleTag({ content: '#hud,#notes,#ticker,#corner,#ov,#title,#pause,#clear,#dead,#menu,#touch{display:none !important}' });
    await page.evaluate(() => { const B = window.__blunder; B.auto(false); B.start(1, 5, 'alfil'); B.advance(1); });
    for (const [nombre, t] of [['a-nacimiento', 0.03], ['b-pico', 0.12], ['c-final', 0.45]]) {
      await page.evaluate(([t, vH]) => {
        const B = window.__blunder, v = B.view;
        v.galeriaFx(t), v.viewH = vH, v.resize(), B.advance(0);
        document.querySelectorAll('.__tl').forEach(e => e.remove());
        const L = (txt, x, y) => { const d = document.createElement('div'); d.className = '__tl'; d.textContent = txt; d.style.cssText = 'position:fixed;left:' + x + 'px;top:' + y + 'px;font:600 11px/1.1 monospace;white-space:pre;color:#fff;background:rgba(0,0,0,.6);padding:1px 4px;border-radius:3px;z-index:99;transform:translateX(-50%);'; document.body.appendChild(d); };
        v.constructor.GALERIA.forEach((g, i) => { const [x, y] = v.galeriaXY(i), [px, py] = v.project(x, 0, y + 1.15); L(g[2], px, py); });
        L('t = ' + t.toFixed(2).replace('.', ',') + ' s   vivas ' + v.fx.vivas + '/' + v.fx.tope, 70, 6);
      }, [t, 15]);
      await shot(page, `12${nombre}`);
    }
    await page.evaluate(() => window.__blunder.view.galeriaFx(null));
    await ctx.close();
    // Y en el juego real (escritorio y teléfono): el cuadro 4 de la sim después del primer golpe fuerte (kill, derribo, parry o hit ≥ 16), con
    // el bot jugando: así se ve si las partículas tapan los calcos del piso y cuánto pesan en pantalla de 844 × 390
    for (const [nombre, opts, q, ini] of [['12d-juego-golpe', { viewport: { width: 1280, height: 720 } }, '&seed=3', [3, 11, 'alfil']],
      ['12e-tel-golpe', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, '&seed=5', [4, 8, 'caballo']]]) {
      const g = await open(opts, q);
      await g.page.evaluate(i => { const B = window.__blunder; B.start(i[0], i[1], i[2]); B.auto(true); }, ini);
      const ok = await until(g.page, 500, 1, B => B.state().ev.some(e => e.k === 'kill' || e.k === 'takedown' || e.k === 'parry' || (e.k === 'hit' && e.dmg >= 16)));
      if (ok) { await g.page.evaluate(() => window.__blunder.advance(4)); await shot(g.page, nombre); } else console.log('   (' + nombre + ': no hubo golpe fuerte)');
      await g.ctx.close();
    }
  }
  // ---- 10: presupuesto de texto en pantalla (mide cuánto tapa cada texto y cuánto cae en la zona de juego; escritorio y
  // teléfono con toque). Todo en tools/arte-texto.cjs; salida: texto.json y texto/*.png. Funciona con cualquier ?estilo=
  // El código de salida es 3 si la auditoría tiene fallas (para encadenarla en un script)
  if (want('10')) { const r10 = await require('./arte-texto.cjs')({ b, open, out, estilo }); if (r10 && r10.fallas.length) process.exitCode = 3; }
  await b.close();
  if (errs.length) { console.log('CONSOLA (' + errs.length + '):'); [...new Set(errs)].slice(0, 12).forEach(e => console.log('  ' + e)); } else console.log('consola limpia');
})().catch(e => { console.error('FALLÓ', e); process.exit(1); });
