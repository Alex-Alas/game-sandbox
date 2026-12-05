// Escena 10 de arte-shots.cjs: PRESUPUESTO DE TEXTO EN PANTALLA. Mide, con getBoundingClientRect() de los elementos de
// texto visibles (y sus cajas de fondo) y con las llamadas a fillText del lienzo 2D del HUD, cuánto de la ventana tapa
// cada texto y cuánto de eso cae en la «zona de juego» (el rectángulo centrado del 56 % del ancho × 60 % del alto: ahí
// están siempre el héroe y lo que lo rodea, porque la cámara lo sigue). Se corre en escritorio 1280×720 y en el teléfono
// acostado 844×390 con toque (DPR 2) con CUALQUIER estilo (?estilo=<id>): los estilos pueden tocar la tipografía por su CSS y
// así se les audita. Salida: texto.json + PNGs de cada situación en <salida>/texto/ (y en HD los que se pasan).
// Presupuestos y cómo leerlo: docs/superpowers/arte/PRESUPUESTO-TEXTO.md.
const fs = require('fs');
const path = require('path');

// Presupuestos (% del área de la ventana). `fuente` = tamaño mínimo (px CSS) de cualquier texto.
// TEXTO_SOLO=<regex> corre solo las situaciones cuyo nombre (p. ej. tel-sello-jaque) la cumple: sirve para iterar rápido
const SOLO = process.env.TEXTO_SOLO ? new RegExp(process.env.TEXTO_SOLO) : null;
const PRES = {
  esc: { perm: 3, notas: 3, notas_otras: 3, toast: 1.8, stamp: 6, fuente: 11, lineas: 2, cpl: 44, t_zona: 1200 },
  tel: { perm: 4, notas: 5, notas_otras: 6.5, toast: 2.5, stamp: 6, fuente: 11, lineas: 2, cpl: 44, t_zona: 1200 },
};

// ============================ código que corre DENTRO de la página ============================

// Engancha el lienzo 2D del HUD (cada fillText/strokeText de #ov queda anotado con su caja) y separa lo que dibuja
// hud.draw (números, etiquetas de las piezas, la QTE) de lo que dibuja touch.draw (los botones)
function instalar() {
  const T = { fase: '', cv: [] };
  window.__T = T;
  const proto = CanvasRenderingContext2D.prototype;
  for (const fn of ['fillText', 'strokeText']) {
    const o = proto[fn];
    proto[fn] = function (txt, x, y, ...r) {
      if (T.fase && this.canvas && this.canvas.id === 'ov') {
        const w = this.measureText(String(txt)).width, px = parseFloat((/(\d+(?:\.\d+)?)px/.exec(this.font) || [0, 12])[1]);
        const h = px * 1.15, al = this.textAlign, bl = this.textBaseline;
        const x0 = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x;
        const y0 = bl === 'middle' ? y - h / 2 : bl === 'top' ? y : bl === 'bottom' ? y - h : y - h * 0.8;
        T.cv.push({ fase: T.fase, txt: String(txt), x: x0, y: y0, w, h, px, flot: T.fase === 'hud' && !!T.ft && T.ft.has(String(txt)) });
      }
      return o.call(this, txt, x, y, ...r);
    };
  }
  const hud = window.__blunder.hud, up = hud.update.bind(hud), dr = hud.draw.bind(hud);
  hud.update = (...a) => { T.cv = []; T.fase = ''; return up(...a); };
  hud.draw = (...a) => { T.fase = 'hud'; T.ft = new Set(hud.floats.map(f => f.txt)); try { return dr(...a); } finally { T.fase = 'touch'; } };
  // Lo fijo del HUD de arriba y de los costados (la mesa, la lectura, la jugada, la barra de la Dama, el blunder, las barras
  // de vida/Calma y la evaluación): los números del lienzo y el sello en reposo no tienen que pisarlo
  T.fijos = () => [...document.querySelectorAll('#table, #read, #banner, #blunderbar, #boss, #bars .bar, #eval, #evaltxt, #free, #token')].filter(e => {
    for (let p = e; p; p = p.parentElement) { if (p.hidden) return false; const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden') return false; }
    return e.getBoundingClientRect().width > 0;
  }).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  // Apaga todo lo efímero para empezar una situación limpia
  window.__limpiar = () => {
    const h = window.__blunder.hud;
    h.toastEl.hidden = true; h.stamp.hidden = true; h.ticker.hidden = true; h.bannerEl.hidden = true;
    h.floats = []; h.toastT = 0; h.stampT = 0; h.tickT = 0; h.bannerT = 0;
    for (const a of document.getAnimations()) a.cancel();
  };
}

// La medición. Devuelve todo lo medible de lo que hay a la vista en este momento.
function medir() {
  const W = innerWidth, H = innerHeight, A = W * H, Z = [W * 0.22, H * 0.20, W * 0.78, H * 0.80];
  const T = window.__T;
  const vis = el => {
    if (!el) return false;
    for (let p = el; p; p = p.parentElement) { if (p.hidden) return false; const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden') return false; }
    const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0;
  };
  const efectiva = el => { let o = 1; for (let p = el; p; p = p.parentElement) o *= parseFloat(getComputedStyle(p).opacity); return o; };
  const R = r => [r.left, r.top, r.right, r.bottom];
  const rTxt = el => { const g = document.createRange(); g.selectNodeContents(el); return R(g.getBoundingClientRect()); };
  const px2 = r => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
  const inter = (a, c) => [Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.min(a[2], c[2]), Math.min(a[3], c[3])];
  const union = (rs, clip) => {
    rs = rs.map(r => clip ? inter(r, clip) : r).filter(r => r[2] > r[0] && r[3] > r[1]);
    const xs = [...new Set(rs.flatMap(r => [r[0], r[2]]))].sort((a, b) => a - b);
    let tot = 0;
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i], x1 = xs[i + 1];
      const iv = rs.filter(r => r[0] <= x0 && r[2] >= x1).map(r => [r[1], r[3]]).sort((p, q) => p[0] - q[0]);
      let cur = -1e9, len = 0;
      for (const [y0, y1] of iv) { const s = Math.max(y0, cur); if (y1 > s) { len += y1 - s; cur = y1; } }
      tot += len * (x1 - x0);
    }
    return tot;
  };
  const pct = (rs, clip) => +(union(rs, clip) / A * 100).toFixed(2);
  const r1 = n => +n.toFixed(1);

  // [clave, selector, modo (caja = el rectángulo del elemento con su fondo, texto = lo que ocupa el texto), categoría]
  const SPEC = [
    ['table', '#table', 'caja', 'perm'], ['read', '#read', 'texto', 'perm'], ['evaltxt', '#evaltxt', 'texto', 'perm'],
    ['hptxt', '#hptxt', 'texto', 'perm'], ['free', '#free', 'texto', 'perm'], ['token', '#token', 'texto', 'perm'],
    ['boss', '#boss', 'caja', 'perm'], ['notas', '#notes', 'caja', 'notas'],
    ['banner', '#banner', 'texto', 'temp'], ['blunderbar', '#blunderbar', 'caja', 'temp'], ['ticker', '#ticker', 'caja', 'temp'],
    ['toast', '#toast', 'caja', 'toast'], ['stamp.b', '#stamp b', 'caja', 'stamp'], ['stamp.sub', '#stamp span', 'texto', 'stamp'], // el sub no tiene caja: cuenta lo que ocupa su texto
  ];
  const items = [];
  for (const [id, sel, modo, cat0] of SPEC) {
    const el = document.querySelector(sel);
    if (!el || !vis(el)) continue;
    if (modo === 'texto' && !el.textContent.trim()) continue;
    let cat = cat0;
    if (id === 'notas' && el.classList.contains('folded')) cat = 'perm'; // plegada: solo la cabeza
    const r = modo === 'texto' ? rTxt(el) : R(el.getBoundingClientRect());
    items.push({ id, cat, r, px: parseFloat(getComputedStyle(el).fontSize), txt: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 90), op: +efectiva(el).toFixed(2) });
  }
  const seen = new Set();
  const jugando = ['play', 'pause'].includes(window.__blunder.mode()); // fuera de la partida el lienzo no se redibuja: lo anotado es rancio
  for (const c of jugando ? T.cv : []) {
    const k = c.fase + c.txt + Math.round(c.x) + Math.round(c.y);
    if (seen.has(k)) continue;
    seen.add(k);
    items.push({ id: c.fase === 'hud' ? 'lienzo' : 'boton', cat: c.fase === 'hud' ? 'lienzo' : 'botones', r: [c.x, c.y, c.x + c.w, c.y + c.h], px: c.px, txt: c.txt, op: 1, flot: c.flot });
  }

  // Zonas táctiles (círculos del joystick y los cuatro botones) y barras de vida/Calma/evaluación
  const B = window.__blunder, ui = B.ui, touch = document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches;
  const circ = [];
  if (touch) {
    const ks = ui.STICK_SIZE / 100, kb = ui.BTN_SIZE / 100, lefty = ui.LEFTY > 0.5, sx = d => lefty ? W - d : d, bx = d => lefty ? d : W - d, rs = 62 * ks;
    circ.push({ n: 'joystick', x: sx(rs + 34), y: H - rs - 34, r: rs });
    const DEF = { atk: [80, 80, 50], guard: [182, 74, 38], dodge: [74, 182, 38], take: [170, 170, 33] };
    for (const k in DEF) circ.push({ n: k, x: bx(DEF[k][0] * kb), y: H - DEF[k][1] * kb, r: DEF[k][2] * kb });
  }
  const barras = [...document.querySelectorAll('#bars .bar, #eval')].filter(vis).map(e => R(e.getBoundingClientRect()));
  const solapeCirc = r => { // px² de la caja que caen dentro de algún círculo (muestreo cada 2 px)
    let n = 0;
    for (let x = r[0]; x < r[2]; x += 2) for (let y = r[1]; y < r[3]; y += 2) if (circ.some(c => (x - c.x) ** 2 + (y - c.y) ** 2 <= c.r * c.r)) n++;
    return n * 4;
  };
  const solapeBarras = r => barras.reduce((a, b) => a + px2(inter(r, b)), 0);
  const fijos = T.fijos();
  const solapeFijos = r => fijos.reduce((a, b) => a + px2(inter(r, b)), 0);

  const out = { W, H, items: [], zona: Z.map(Math.round) };
  for (const it of items) {
    const a = px2(it.r), z = px2(inter(it.r, Z));
    const o = { id: it.id, cat: it.cat, txt: it.txt, px: r1(it.px), op: it.op, area_pct: +(a / A * 100).toFixed(3), zona_pct: +(z / A * 100).toFixed(3), r: it.r.map(Math.round) };
    if (it.cat !== 'botones' && it.id !== 'hptxt' && it.id !== 'free' && it.id !== 'token') {
      const sb = circ.length ? solapeCirc(it.r) : 0, sq = solapeBarras(it.r);
      if (sb > 4) o.sobre_botones_px2 = Math.round(sb);
      if (sq > 4 && it.id !== 'lienzo') o.sobre_barras_px2 = Math.round(sq);
    }
    // Un número flotante (los avisos de golpe, parry, derribo…) pisando lo fijo del HUD
    if (it.flot) { const sf = solapeFijos(it.r); if (sf > 4) o.flot_sobre_hud_px2 = Math.round(sf); }
    // Cuántas líneas ocupa el aviso (agrupando cada letra por su altura) y los caracteres de la más larga
    if (it.id === 'toast' || it.id === 'ticker') {
      const el = document.querySelector('#' + it.id), tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), porLinea = {};
      for (let n = tw.nextNode(); n; n = tw.nextNode()) for (let i = 0; i < n.length; i++) {
        const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1);
        const q = g.getClientRects()[0];
        if (q && q.width > 0) { const k = Math.round(q.top / 4); porLinea[k] = (porLinea[k] || 0) + 1; }
      }
      o.lineas = Object.keys(porLinea).length;
      o.cpl = Math.max(0, ...Object.values(porLinea));
    }
    out.items.push(o);
  }
  const cat = (...cs) => items.filter(i => cs.includes(i.cat)).map(i => i.r);
  out.u = {};
  for (const [k, cs] of Object.entries({ perm: ['perm'], notas: ['notas'], temp: ['temp'], toast: ['toast'], stamp: ['stamp'], lienzo: ['lienzo'], todo: ['perm', 'notas', 'temp', 'toast', 'stamp', 'lienzo'] })) {
    out.u[k] = pct(cat(...cs));
    out.u[k + '_zona'] = pct(cat(...cs), Z);
  }
  out.u.hud_zona = pct(cat('perm', 'notas', 'temp'), Z);
  // Tamaño mínimo de letra: DOM (nodos de texto propios de lo visible) y lienzo
  const finos = [];
  let minDom = 99, minNotas = null;
  for (const el of document.body.querySelectorAll('*')) {
    if (['SCRIPT', 'STYLE', 'CANVAS'].includes(el.tagName)) continue;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!vis(el)) continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    // EXCEPCIÓN documentada: la partida anotada (y su «última») sigue el tamaño que el jugador elige en AJUSTES (NOTE_SIZE, mínimo 70 %)
    if (el.closest('#notes, #ticker')) { minNotas = minNotas === null ? px : Math.min(minNotas, px); continue; }
    if (px < minDom) minDom = px;
    if (px < 11) finos.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} ${r1(px)}px «${el.textContent.trim().slice(0, 24)}»`);
  }
  // Números flotantes que se pisan entre sí (más de un tercio de la caja más chica encimada): la lectura se pierde
  const fl = items.filter(i => i.flot);
  let pisados = 0;
  for (let a = 0; a < fl.length; a++) for (let c = a + 1; c < fl.length; c++) if (px2(inter(fl[a].r, fl[c].r)) > 0.34 * Math.min(px2(fl[a].r), px2(fl[c].r))) pisados++;
  out.flot_n = fl.length, out.flot_pisados = pisados;
  out.min_dom = r1(minDom);
  out.min_notas = minNotas === null ? null : r1(minNotas);
  out.finos = [...new Set(finos)].slice(0, 14);
  const cvHud = items.filter(i => i.cat === 'lienzo'), cvTouch = items.filter(i => i.cat === 'botones');
  out.min_lienzo = cvHud.length ? r1(Math.min(...cvHud.map(i => i.px))) : null;
  out.min_botones = cvTouch.length ? r1(Math.min(...cvTouch.map(i => i.px))) : null;
  out.n_lienzo = cvHud.length;
  // Pantallas completas (sala limpia, muerte, pausa, título)
  const pan = [...document.querySelectorAll('.screen')].find(vis);
  if (pan) {
    const card = pan.querySelector('.card');
    // El scroll de una tarjeta es esperable (el registro de jugadas, «cómo se juega»); lo que no: que el botón principal quede fuera de la vista
    const grandes = [...pan.querySelectorAll('button.big')].filter(vis), fuera = grandes.filter(e => { const q = e.getBoundingClientRect(); return q.bottom > innerHeight - 4 || q.bottom > card.getBoundingClientRect().bottom + 1; });
    out.pantalla = { id: pan.id, card_pct: +(px2(R(card.getBoundingClientRect())) / A * 100).toFixed(1), scroll: card.scrollHeight > card.clientHeight + 1, sh: card.scrollHeight, ch: card.clientHeight, fuera: fuera.map(e => e.textContent.trim()) };
  }
  return out;
}

// El sello: avanza su animación a mano (Web Animations) en pasos de 50 ms y mide cada paso
function muestrearSello(vida) {
  const W = innerWidth, H = innerHeight, A = W * H, Z = [W * 0.22, H * 0.20, W * 0.78, H * 0.80], el = document.getElementById('stamp');
  const anims = document.getAnimations().filter(a => a.effect && a.effect.target && el.contains(a.effect.target));
  const dur = vida; // lo que el JS deja el sello en pantalla (hud.ts: STAMP_MS); pasado el final de la animación vale el estilo base
  const inter = (a, c) => [Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.min(a[2], c[2]), Math.min(a[3], c[3])];
  const px2 = r => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
  const b = el.querySelector('b'), sub = el.querySelector('span');
  const efect = e => { let o = 1; for (let p = e; p; p = p.parentElement) o *= parseFloat(getComputedStyle(p).opacity); return o; };
  const fijos = window.__T.fijos();
  const rs = () => [b, sub].filter(e => e && efect(e) >= 0.2).map(e => { const r = e === sub ? (() => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); })() : e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  const union = (rr, clip) => { // las dos cajas no se pisan: suma de áreas (el sub va debajo de b)
    return rr.reduce((a, r) => a + px2(clip ? inter(r, clip) : r), 0);
  };
  const m = [];
  const paso = 50;
  for (let t = 0; t <= Math.max(dur, 1); t += paso) {
    for (const a of anims) { a.pause(); a.currentTime = t; }
    const rr = rs();
    m.push({ t, fijo: t >= 600 ? Math.round(rr.reduce((a, r) => a + fijos.reduce((q, f) => q + px2(inter(r, f)), 0), 0)) : 0, area: +(union(rr) / A * 100).toFixed(2), zona: +(union(rr, Z) / A * 100).toFixed(3), op: +parseFloat(getComputedStyle(el).opacity).toFixed(2), y: rr.length ? Math.round(Math.min(...rr.map(r => r[1]))) : null, y1: rr.length ? Math.round(Math.max(...rr.map(r => r[3]))) : null });
  }
  const vistas = m.filter(x => x.op >= 0.2), pico = (vistas.length ? vistas : m).reduce((a, x) => x.area > a.area ? x : a, (vistas.length ? vistas : m)[0]);
  // invisible no cuenta, ni el roce de un borde con la línea de la zona (< 0,1 % del área ≈ un parche de 33×10 px en el teléfono)
  const enZona = m.filter(x => x.zona > 0.1 && x.op >= 0.2);
  const tras = enZona.filter(x => x.t >= 450);
  return {
    dur, pico_pct: pico.area, t_pico: pico.t, sobre_hud_px2: Math.max(...m.map(x => x.fijo)),
    t_en_zona_ms: enZona.length * paso, zona_max_pct: Math.max(...m.map(x => x.zona)),
    op_max_en_zona_tras_golpe: tras.length ? Math.max(...tras.map(x => x.op)) : null,
    reposo: m[Math.min(m.length - 1, Math.round(dur * 0.8 / paso))],
    muestras: m.filter((_, i) => i % 2 === 0),
  };
}
// Deja el sello a medio camino (t ms) para fotografiarlo
function sellarEn(t) {
  for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; }
}

// ---- Situaciones (cada una devuelve nada: deja la pantalla lista y después se mide)
function pEvento(arg) { // dispara eventos reales de la sim por hud.onEvents
  const B = window.__blunder, s = B.state(), h = B.hud;
  window.__limpiar();
  if (arg.seen) h.seen.clear();
  const st = arg.cls ? { ...s, hero: { ...s.hero, cls: arg.cls } } : s;
  const evs = (arg.evs || []).map(e => ({ x: s.hero.x + (e.dx || 0), y: s.hero.y + (e.dy || 0), ...e }));
  // el blunder en juego: junto con su sello aparece la barra amarilla fija (que empuja hacia abajo el lugar de reposo del sello)
  s.dir.blunder = arg.blunder ? { kind: arg.blunder, until: s.t + 600 } : null;
  if (arg.blunder === 'corona') { s.crown = { x: s.hero.x, y: s.hero.y, tx: s.hero.x + 5, ty: s.hero.y, carried: false }; } else s.crown = null;
  h.onEvents(st, evs);
  if (arg.toast) h.toast(arg.toast, 4);
  if (arg.stamp) h.bigStamp(arg.stamp[0], arg.stamp[1], arg.stamp[2]);
  if (arg.soloToast) h.floats = [];
  if (arg.soloSello) h.floats = [];
  B.advance(0);
  if (!h.stamp.hidden) for (const a of document.getAnimations()) { a.pause(); a.currentTime = 250; } // el sello a medir es el del golpe
  for (const a of document.getAnimations()) if (a.effect && a.effect.target === h.toastEl) a.finish(); // y el aviso, ya entrado (si no, la captura lo pilla a medio aparecer)
}
function pNotas(arg) {
  const B = window.__blunder, s = B.state(), h = B.hud, d = s.dir;
  window.__limpiar();
  const T = [
    ['n', '', 'Reposición: Peón de barro (2), Sabueso (3)'], ['b', '!', 'Parry (Sabueso)'], ['b', '!!', 'Cadena: DERRIBO (Escudero)'],
    ['n', '', 'Lectura: abusás del GOLPE → Erizo'], ['b', '?', 'Te quemaste en el fuego del Brasero'], ['n', '', 'Hoguera (4)'],
    ['b', '??', 'Dejaste pasar la ventana del Caparazón'], ['n', '', 'Verdugo suelto (4)'], ['b', '!', 'Le cortaste el agarre a un Carcelero'], ['n', '', 'BLUNDER: pieza colgada'],
  ];
  s.notes.length = 0;
  T.forEach(([side, ann, txt], i) => s.notes.push({ t: 60 * (3 + i * 4), side, ann, txt, why: ann.startsWith('?') ? 'Pedía salir del fuego' : undefined, cost: ann.startsWith('?') ? 6 : 0, n: i + 1, room: d.room }));
  h.lastNote = null; h.dirty = true;
  const nh = document.getElementById('notehead'), folded = document.getElementById('notes').classList.contains('folded');
  if (!!arg.plegada !== folded) nh.click();
  h.notes.classList.remove('pos-der', 'pos-izq', 'pos-arriba'); h.notes.classList.add('pos-' + (arg.pos || 'der'));
  B.advance(0);
  if (arg.ticker) { h.ticker.className = 'pos-' + (arg.pos || 'der'); h.ticker.innerHTML = h.list.lastElementChild.outerHTML; h.ticker.hidden = false; h.tickT = performance.now() + 1e7; h.notes.hidden = true; }
}
function pFlotantes() { // muchos números y avisos de lienzo a la vez, pegados al héroe y a las piezas
  const B = window.__blunder, s = B.state(), h = B.hud;
  window.__limpiar();
  const foes = s.foes.filter(f => f.st !== 'dead' && f.st !== 'spawn').slice(0, 5);
  const E = [{ k: 'hit', dmg: 18 }, { k: 'hit', dmg: 7, armor: 1, dx: 0.6 }, { k: 'hurt', dmg: 12 }, { k: 'parry' }, { k: 'takedown', chain: 1 }, { k: 'counter', kind: 'clavada' }, { k: 'diagCut', n: 2 }, { k: 'interrupt' }, { k: 'tear', kind: 'ancla' }, { k: 'swat' }, { k: 'fooled' }, { k: 'elite', afijo: 'rencoroso' }, { k: 'rip', chain: 1 }, { k: 'flip' }];
  const evs = E.map((e, i) => { const f = foes[i % Math.max(1, foes.length)]; return { x: (f ? f.x : s.hero.x) + (i % 3) * 0.4, y: (f ? f.y : s.hero.y) + ((i * 7) % 3) * 0.3, ...e }; });
  h.onEvents(s, evs);
  for (const f of foes.slice(0, 3)) f.st = ['roto', 'open', 'roto'][foes.indexOf(f) % 3];
  B.advance(0);
}

// ============================ lado Node ============================
const until = async (page, n, step, fn) => { for (let k = 0; k < n; k++) { const r = await page.evaluate(([st, f]) => { const B = window.__blunder; B.advance(st); return new Function('B', 'return (' + f + ')(B)')(B); }, [step, fn.toString()]); if (r) return true; } return false; };

module.exports = async function escenaTexto({ b, open, out, estilo, etiqueta }) {
  const dir = `${out}/texto`;
  fs.mkdirSync(dir, { recursive: true });
  const root = path.join(__dirname, '..', 'src');
  const leer = f => fs.readFileSync(path.join(root, f), 'utf8');
  // Los textos de los avisos que no salen de hud.ts: el de pantalla completa (fullscreen.ts) y las lecturas del
  // Contrincante (director.ts + los nombres de combat.ts)
  const fsMsg = ((/toast\('([^']+)'\)/.exec(leer('fullscreen.ts')) || [])[1] || '').replace(/\\n/g, '\n');
  const nombres = {};
  { const blk = /export const NAME[^{]*\{([\s\S]*?)\};/.exec(leer('sim/combat.ts'))[1]; for (const m of blk.matchAll(/(\w+):\s*'([^']+)'/g)) nombres[m[1]] = m[2]; }
  const lecturas = [];
  for (const m of leer('sim/director.ts').matchAll(/return \[\[([^\]]*)\],\s*'([^']+)'\]/g)) {
    const ks = [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1]);
    // la pieza de nombre más largo es el peor caso de esa lectura
    const k = ks.sort((p, q) => (nombres[q] || '').length - (nombres[p] || '').length)[0];
    lecturas.push({ txt: m[2], kind: k });
  }

  const VP = [
    ['esc', { viewport: { width: 1280, height: 720 } }, '&seed=3'],
    ['tel', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, '&seed=5'],
  ];
  const res = { estilo, presupuesto: PRES, situaciones: [] };
  for (const [vp, opts, q] of VP) {
    const P = PRES[vp];
    const { ctx, page } = await open(opts, q);
    await page.evaluate(instalar);
    // TEXTO_AUTOPRUEBA=1: la auditoría se prueba a sí misma. Deja el HUD de arriba «sin medidas» (hud.topc mide 0), con lo que ni los
    // números flotantes ni el sello en reposo se apartan de la mesa, y la corrida TIENE que dar fallas por pisar lo fijo del HUD
    if (process.env.TEXTO_AUTOPRUEBA) await page.evaluate(() => { window.__blunder.hud.topc = { getBoundingClientRect: () => ({ left: 0, right: 0, top: 0, bottom: 0 }) }; });
    const sit = async (id, cat, prep, arg, extra) => {
      if (SOLO && !SOLO.test(`${vp}-${id}`)) return null;
      if (prep) await page.evaluate(prep, arg);
      let m = await page.evaluate(medir);
      let sello = null;
      if (cat === 'stamp') sello = await page.evaluate(muestrearSello, 1900);
      const fallas = [];
      const u = m.u;
      if (cat === 'combate') {
        if (u.perm > P.perm) fallas.push(`permanente ${u.perm}% > ${P.perm}%`);
        if (u.notas > P.notas) fallas.push(`notas desplegadas ${u.notas}% > ${P.notas}%`);
        if (u.hud_zona > 0.3) fallas.push(`texto fijo del HUD en la zona de juego ${u.hud_zona}%`);
      }
      if (cat === 'toast') {
        const t = m.items.find(i => i.id === 'toast');
        if (!t) fallas.push('no apareció');
        else {
          if (t.area_pct > P.toast) fallas.push(`toast ${t.area_pct}% > ${P.toast}%`);
          if ((t.lineas || 1) > P.lineas) fallas.push(`${t.lineas} líneas > ${P.lineas}`);
          if (t.zona_pct > 0) fallas.push(`toast en la zona de juego (${t.zona_pct}%)`);
          if ((t.cpl || 0) > P.cpl) fallas.push(`línea de ${t.cpl} caracteres > ${P.cpl}`);
        }
      }
      if (cat === 'stamp' && sello) {
        if (sello.pico_pct > P.stamp) fallas.push(`sello ${sello.pico_pct}% > ${P.stamp}%`);
        if (sello.t_en_zona_ms > P.t_zona) fallas.push(`pasa ${sello.t_en_zona_ms} ms por la zona > ${P.t_zona}`);
        if (sello.op_max_en_zona_tras_golpe !== null && sello.op_max_en_zona_tras_golpe > 0.7) fallas.push(`opaco (${sello.op_max_en_zona_tras_golpe}) en la zona tras el golpe`);
        if (sello.sobre_hud_px2 > 4) fallas.push(`el sello en reposo pisa lo fijo del HUD (${sello.sobre_hud_px2}px²)`);
      }
      // La partida anotada desplegada: `notas` en su lugar por defecto (derecha) y `notas_otras` a la izquierda. ARRIBA AL CENTRO es una
      // opción del jugador que entra a la zona de juego por diseño: se mide y se informa, no se juzga
      if (cat === 'notas' && !(arg && arg.pos === 'arriba')) { const lim = arg && arg.pos === 'izq' ? P.notas_otras : P.notas; if (u.notas > lim) fallas.push(`notas desplegadas ${u.notas}% > ${lim}%`); }
      const fuente = Math.min(m.min_dom, m.min_lienzo ?? 99);
      if (fuente < P.fuente) fallas.push(`letra de ${fuente}px < ${P.fuente}px (${m.finos.slice(0, 3).join('; ')}${m.min_lienzo !== null && m.min_lienzo < P.fuente ? '; lienzo ' + m.min_lienzo + 'px' : ''})`);
      if (vp === 'tel' && m.min_botones !== null && m.min_botones < P.fuente) fallas.push(`etiqueta de botón de ${m.min_botones}px`);
      for (const i of m.items) {
        if (i.sobre_botones_px2) fallas.push(`${i.id} sobre botones táctiles (${i.sobre_botones_px2}px²)`);
        if (i.sobre_barras_px2) fallas.push(`${i.id} sobre la barra de vida/Calma (${i.sobre_barras_px2}px²)`);
        if (i.flot_sobre_hud_px2) fallas.push(`número flotante «${i.txt}» sobre lo fijo del HUD (${i.flot_sobre_hud_px2}px²)`);
      }
      // «cómo se juega» es una página de lectura: el scroll es esperable
      if (m.pantalla && m.pantalla.fuera.length) fallas.push(`en la pantalla ${m.pantalla.id} el botón ${m.pantalla.fuera.join(', ')} queda fuera de la vista (contenido ${m.pantalla.sh} > ${m.pantalla.ch})`);
      const nombre = `${vp}-${id}`;
      const r = { vp, id: nombre, cat, hud_zona: u.hud_zona, perm: u.perm, notas: u.notas, toast: u.toast, stamp: sello ? sello.pico_pct : u.stamp, lienzo: u.lienzo, todo: u.todo, todo_zona: u.todo_zona, flot_n: m.flot_n, flot_pisados: m.flot_pisados, min_dom: m.min_dom, min_notas: m.min_notas, min_lienzo: m.min_lienzo, min_botones: m.min_botones, fallas, items: m.items, pantalla: m.pantalla, sello, texto: extra && extra.texto };
      res.situaciones.push(r);
      // PNG de la situación (px CSS: livianos) y, si se pasa, también en HD
      if (sello) { await page.evaluate(sellarEn, sello.reposo.t); await page.screenshot({ path: `${dir}/${nombre}-reposo.png`, scale: 'css' }); await page.evaluate(sellarEn, sello.t_pico); }
      await page.screenshot({ path: `${dir}/${nombre}.png`, scale: 'css' });
      if (fallas.length && vp === 'tel') await page.screenshot({ path: `${dir}/hd-${nombre}.png` });
      console.log(`   ${nombre.padEnd(34)} perm ${String(u.perm).padStart(5)}%  notas ${String(u.notas).padStart(5)}%  toast ${String(u.toast).padStart(5)}%  sello ${String(sello ? sello.pico_pct : u.stamp).padStart(5)}%  lienzo ${String(u.lienzo).padStart(5)}%  zona ${String(u.hud_zona).padStart(5)}%  ${fallas.length ? 'X ' + fallas.slice(0, 3).join(' | ') : 'ok'}`);
      return r;
    };

    // 1) combate normal (el Alfil en la sala 3 con el Brasero; el Caballo en la 4), con los ajustes por defecto
    await page.evaluate(() => { const B = window.__blunder; B.start(3, 11, 'alfil'); B.auto(true); });
    await until(page, 40, 30, B => B.state().fires.length > 0 || B.state().over);
    await page.evaluate(() => { window.__blunder.auto(false); });
    await sit('combate-alfil', 'combate', () => window.__limpiar());
    await sit('combate-alfil-flotantes', 'combate', pFlotantes);
    await sit('combate-alfil-notas-plegadas', 'combate', pNotas, { plegada: true });
    await page.evaluate(() => { document.getElementById('notes').classList.contains('folded') && document.getElementById('notehead').click(); window.__blunder.auto(true); });
    await page.evaluate(() => { const B = window.__blunder; B.auto(false); B.start(4, 8, 'caballo'); B.auto(true); });
    await until(page, 60, 20, B => B.state().foes.filter(f => f.st === 'wind').length >= 2 || B.state().over);
    await page.evaluate(() => { window.__blunder.auto(false); });
    await sit('combate-caballo', 'combate', () => window.__limpiar());
    // el blunder en juego (la barra amarilla fija) y la corona que se lleva
    await sit('blunder-barra', 'combate', () => {
      const B = window.__blunder, s = B.state(); window.__limpiar();
      s.dir.blunder = { kind: 'colgada', until: s.t + 600 };
      B.advance(0);
    });
    await sit('corona-llevada', 'combate', () => {
      const B = window.__blunder, s = B.state(); window.__limpiar();
      s.dir.blunder = { kind: 'corona', until: s.t + 600 }; s.crown = { x: s.hero.x, y: s.hero.y, tx: s.hero.x + 5, ty: s.hero.y, carried: true };
      s.hero.carry = true;
      B.advance(0);
    });
    await page.evaluate(() => { const s = window.__blunder.state(); s.dir.blunder = null; s.crown = null; s.hero.carry = false; });
    // lectura del Contrincante persistente (#read) + jugada del Contrincante (banner) con mesa llena y fiado
    await sit('lectura-y-banner', 'combate', () => {
      const B = window.__blunder, s = B.state(), h = B.hud; window.__limpiar();
      s.dir.counter = 'morterista'; s.dir.reading = 'todo lo resolvés con la GUARDIA'; s.dir.fiado = 12;
      h.onEvents(s, [{ k: 'jugada', id: 'x', name: 'Verdugo suelto', cost: 4 }]);
      B.advance(0);
    });
    await page.evaluate(() => { const s = window.__blunder.state(); s.dir.counter = ''; s.dir.fiado = 0; });

    // 2) cada aviso (toast) con los textos reales; se miden en el combate del Caballo con las notas a la vista
    const toasts = [
      ['escape', { evs: [{ k: 'escape' }] }], ['corona-perdida', { evs: [{ k: 'crownLost' }] }], ['calma', { evs: [{ k: 'calma' }] }],
      ['ancla-alfil', { evs: [{ k: 'anchored' }], cls: 'alfil' }], ['ancla-caballo', { evs: [{ k: 'anchored' }], cls: 'caballo' }],
      ['frenesi-listo', { evs: [{ k: 'frenzyReady' }] }], ['escudero', { evs: [{ k: 'shield' }], seen: true }], ['morado', { evs: [{ k: 'grabbed' }], seen: true }],
      ['elite-enroque', { evs: [{ k: 'enroqueElite' }] }],
      ...lecturas.map((l, i) => ['lee-' + i, { evs: [{ k: 'reading', txt: l.txt, kind: l.kind }] }]),
    ];
    for (const [id, arg] of toasts) {
      arg.soloToast = true;
      await page.evaluate(pEvento, arg);
      const texto = await page.evaluate(() => document.getElementById('toast').innerText);
      await sit('toast-' + id, 'toast', null, null, { texto });
    }
    if (fsMsg) { await page.evaluate(pEvento, { toast: fsMsg, soloToast: true }); await sit('toast-pantalla-completa', 'toast', null, null, { texto: await page.evaluate(() => document.getElementById('toast').innerText) }); }

    // 3) sellos
    const sellos = [
      ['blunder-colgada', { evs: [{ k: 'blunder', kind: 'colgada' }], blunder: 'colgada' }], ['blunder-corona', { evs: [{ k: 'blunder', kind: 'corona' }], blunder: 'corona' }],
      ['captura', { evs: [{ k: 'capture', heal: 12 }] }], ['promocion', { evs: [{ k: 'promo', heal: 20, cut: 3 }] }],
      ['jaque', { evs: [{ k: 'jaque', ids: [1, 2, 3] }] }], ['frenesi', { evs: [{ k: 'frenzy' }] }],
      ['ficha-enroque', { evs: [{ k: 'enroqueGot' }] }], ['enroque', { evs: [{ k: 'castle' }] }],
      ['dama-medio-juego', { evs: [{ k: 'phase', ph: 2 }] }], ['dama-final', { evs: [{ k: 'phase', ph: 3 }] }],
      // los dos que arma main.ts al limpiar la sala (mismos textos que roomName())
      ['sala-limpia', { stamp: ['SALA LIMPIA', 'acto 1 · sala 3/6', 'st-good'] }], ['jaque-mate', { stamp: ['¡JAQUE MATE!', 'acto 1 ganado', 'st-good'] }],
    ];
    for (const [id, arg] of sellos) {
      arg.soloSello = true;
      await sit('sello-' + id, 'stamp', pEvento, arg);
    }
    await page.evaluate(() => window.__limpiar());

    // 4) la partida anotada: desplegada en sus tres lugares, y solo la última
    await sit('notas-der', 'notas', pNotas, { pos: 'der' });
    await sit('notas-izq', 'notas', pNotas, { pos: 'izq' });
    await sit('notas-arriba', 'notas', pNotas, { pos: 'arriba' });
    await sit('notas-ultima', 'notas', pNotas, { pos: 'der', ticker: true });
    await sit('notas-plegada', 'notas', pNotas, { plegada: true, pos: 'der' });
    await page.evaluate(() => { document.getElementById('notes').classList.contains('folded') && document.getElementById('notehead').click(); });

    // 5) pantallas completas: sala limpia (premio + puertas), muerte con análisis, pausa, título (y «cómo se juega»)
    await page.evaluate(() => { const B = window.__blunder; B.auto(false); B.start(3, 11, 'alfil'); B.auto(true); });
    await until(page, 200, 30, B => !!B.state().over);
    await page.evaluate(() => { const B = window.__blunder, s = B.state(); if (s.over !== 'clear') { s.over = 'clear'; s.hero.hp = Math.max(1, s.hero.hp); } B.clear(); B.advance(0); });
    await sit('pantalla-sala-limpia', 'pantalla');
    await page.evaluate(() => {
      const B = window.__blunder; B.auto(false); B.start(4, 8, 'caballo');
      const s = B.state(), d = s.dir;
      s.notes.push({ t: 600, side: 'b', ann: '??', txt: 'Saltaste sobre un aviso ROJO', why: 'Pedía saltar a otra pieza', cost: 14, n: 1, room: d.room });
      s.notes.push({ t: 900, side: 'b', ann: '?', txt: 'Te quemaste en el fuego del Brasero', why: 'Pedía salir del fuego', cost: 6, n: 2, room: d.room });
      s.over = 'dead'; s.hero.hp = 0; B.dead(); B.advance(0);
    });
    await sit('pantalla-muerte', 'pantalla');
    await page.evaluate(() => { const B = window.__blunder; B.start(3, 11, 'alfil'); document.getElementById('pausebtn').click(); });
    await sit('pantalla-pausa', 'pantalla');
    await page.evaluate(() => { document.getElementById('resume').click(); window.__blunder.title(); window.__blunder.advance(1); });
    await sit('pantalla-titulo', 'pantalla');
    await page.evaluate(() => { document.getElementById('howbtn').click(); });
    await sit('pantalla-titulo-como-se-juega', 'pantalla');
    await ctx.close();
  }

  // Resumen y los peores casos (copias con nombre propio para mirarlos de un vistazo)
  const peores = [];
  const topPor = (campo, filtro, n, etq) => [...res.situaciones].filter(filtro).sort((a, c) => c[campo] - a[campo]).slice(0, n).forEach(s => peores.push({ criterio: etq, id: s.id, valor: s[campo] }));
  topPor('perm', s => s.cat === 'combate' && s.vp === 'tel', 1, 'permanente (teléfono)');
  topPor('perm', s => s.cat === 'combate' && s.vp === 'esc', 1, 'permanente (escritorio)');
  topPor('toast', s => s.cat === 'toast' && s.vp === 'tel', 2, 'toast (teléfono)');
  topPor('toast', s => s.cat === 'toast' && s.vp === 'esc', 1, 'toast (escritorio)');
  topPor('stamp', s => s.cat === 'stamp', 1, 'sello');
  res.peores = peores;
  res.fallas = res.situaciones.filter(s => s.fallas.length).map(s => ({ id: s.id, fallas: s.fallas }));
  const resumen = (cat, vp, campo) => { const v = res.situaciones.filter(s => s.cat === cat && s.vp === vp).map(s => cat === 'stamp' && s.sello ? s.sello.pico_pct : s[campo]); return v.length ? +Math.max(...v).toFixed(2) : null; };
  res.maximos = {};
  for (const vp of ['esc', 'tel']) res.maximos[vp] = {
    permanente: resumen('combate', vp, 'perm'), notas_desplegadas: resumen('notas', vp, 'notas'), toast: resumen('toast', vp, 'toast'), sello: resumen('stamp', vp, 'stamp'),
    zona_toast: Math.max(0, ...res.situaciones.filter(s => s.cat === 'toast' && s.vp === vp).map(s => (s.items.find(i => i.id === 'toast') || {}).zona_pct || 0)),
    sello_t_en_zona_ms: Math.max(0, ...res.situaciones.filter(s => s.cat === 'stamp' && s.vp === vp).map(s => s.sello.t_en_zona_ms)),
  };
  for (const s of res.situaciones) for (const i of s.items) delete i.r; // el detalle por elemento queda, sin las coordenadas
  fs.writeFileSync(`${out}/texto.json`, JSON.stringify(res, null, 1));
  console.log('   texto.json en', out);
  console.log('   fallas:', res.fallas.length, ' máximos:', JSON.stringify(res.maximos));
  return res;
};
