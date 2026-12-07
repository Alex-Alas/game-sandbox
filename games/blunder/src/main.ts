// BLUNDER! — prueba en gris (F1–F3). Flujo: título (elegir clase, con una partida del bot de fondo) → sala → sala limpia
// (cobrar el premio, comprar TABLAS, elegir la puerta: run.ts) → … → la Dama al final del acto → el acto siguiente;
// morir termina la run con el análisis de tu peor jugada. Bucle de paso fijo a 60 Hz con
// el tiempo lento del Alfil (s.scale: la GUARDIA sostenida y la elección de la contra; es del juego, no se apaga) y
// cámara lenta por los eventos 'slow' (parry a un tiro, derribo, JAQUE, corte, frenesí, promoción; AJUSTES → VISTA).
// URL: ?clase=alfil|caballo, ?sala=n (empezar en la sala n), ?seed=s, ?auto=1 o ?bot=<política> (el bot juega por vos:
// full, y las de un solo verbo de cada clase: golpe|guardia|despeje, zarpazo|salto|desgarro).
import { View } from './render.ts';
import { cargarEstilo, IDS } from './estilos/index.ts';
import { GRIS } from './estilos/gris.ts';
import type { Estilo } from './estilos/tipos.ts';
import { Hud, noteHtml, worstNote } from './hud.ts';
import { Controls, KEY_HELPS, PAD_HELPS } from './input.ts';
import * as touch from './touch.ts';
import * as audio from './audio.ts';
import { buildMenu, type Section } from './menu.ts';
import { initFullscreen, autoFs, fsInGame } from './fullscreen.ts';
import { ui, S, saveUi, UI_RANGES, UI_DEFAULTS, NOTE_SHOW, NOTE_POS } from './settings.ts';
import { RANGES, DEFAULTS, type Cfg } from './sim/params.ts';
import { newState, HZ, sec, A, CLASSES, type State, type Input, type Stats, type Cls, type Door } from './sim/state.ts';
import { doors, claim, pick, buy, enter, prizeTxt, tuercaTxt, TUERCAS, GAMBITS, PRIZE_NAME, type Offer } from './sim/run.ts';
import { step } from './sim/sim.ts';
import { makeBot, POLICIES, policyClass, type Policy } from './sim/bot.ts';
import { takeTarget, muted } from './sim/hero.ts';
import { anchorAt } from './sim/combat.ts';
import { frenzied } from './sim/caballo.ts';
import { isRed } from './sim/foes.ts';

const $ = (id: string) => document.getElementById(id)!;
const q = new URLSearchParams(location.search);

// Valores de la sim (AJUSTES; en blunder.cfg se guarda solo lo que difiere de los valores por defecto)
const cfg: Cfg = { ...DEFAULTS };
try {
  const o = JSON.parse(localStorage.getItem('blunder.cfg') ?? '{}') as Partial<Cfg>;
  for (const k of Object.keys(RANGES) as (keyof Cfg)[]) if (typeof o[k] === 'number') cfg[k] = o[k]!;
} catch { /* */ }
const diff = () => Object.fromEntries((Object.keys(RANGES) as (keyof Cfg)[]).filter(k => cfg[k] !== DEFAULTS[k]).map(k => [k, cfg[k]]));
const saveCfg = () => { try { localStorage.setItem('blunder.cfg', JSON.stringify(diff())); } catch { /* */ } };

// El estilo (DD-42: el Templo pixel). Si algo de su armado revienta en este navegador, el juego arranca con el gris
function vestir(e: Estilo): View {
  document.body.dataset.estilo = e.id;
  document.getElementById('estilo-css')?.remove();
  if (e.css) { const st = document.createElement('style'); st.id = 'estilo-css', st.textContent = e.css, document.head.append(st); }
  return new View($('game') as HTMLCanvasElement, ui.SHADOWS > 0.5, e);
}
let estilo = await cargarEstilo(), view: View;
try { view = vestir(estilo); } catch (err) {
  if (estilo === GRIS) throw err;
  console.error(`[estilo ${estilo.id}] no arrancó; uso el gris:`, err);
  view = vestir(estilo = GRIS);
}
const ov = $('ov') as HTMLCanvasElement, g = ov.getContext('2d')!;
const hud = new Hud();
const ctl = new Controls($('game'));

// La clase: ?clase= manda; si no, la última elegida (blunder.cls)
let cls: Cls = 'alfil';
try { const v = localStorage.getItem('blunder.cls'); if (CLASSES.includes(v as Cls)) cls = v as Cls; } catch { /* */ }
if (CLASSES.includes(q.get('clase') as Cls)) cls = q.get('clase') as Cls;

type Mode = 'title' | 'play' | 'pause' | 'clear' | 'dead';
let mode: Mode = 'title';
const qSeed = q.get('seed');
let runSeed = qSeed !== null && qSeed !== '' && Number.isFinite(+qSeed) ? +qSeed : (Math.random() * 1e6 | 0); // ?seed=0 también vale
const startRoom = Math.max(0, (+(q.get('sala') ?? 1) | 0) - 1);
let s: State = newState(cfg, { seed: 7, room: 1 });
let roomStart = structuredClone(s);
let autoBot: ReturnType<typeof makeBot> | null = null;
let demoBot = makeBot('full');
const botQ = q.get('bot') ?? (q.get('auto') ? 'full' : '');
if (POLICIES.includes(botQ as Policy)) { autoBot = makeBot(botQ as Policy); cls = policyClass(botQ as Policy) ?? cls; }
let slowUntil = 0, overAt = 0;

function show(m: Mode) {
  mode = m;
  for (const id of ['title', 'pause', 'clear', 'dead'] as const) $(id).hidden = id !== m;
  hud.setPlaying(m === 'play' || m === 'pause');
  fsInGame(m === 'play');
  if (m !== 'play') touch.clear();
  else ctl.reset();
}
function begin(st: State) {
  s = st, roomStart = structuredClone(st), slowUntil = 0, overAt = 0;
  view.parts.forEach(p => { p.life = 0; p.mesh.visible = false; }), view.waves = [];
  hud.newRoom(st.dir.room);
}
function newRun() {
  runSeed = (runSeed * 1103515245 + 12345) & 0x7fffffff;
  begin(newState(cfg, { seed: runSeed, room: startRoom, cls }));
  show('play');
}
// Elegir clase (en el título): cambia los textos, los botones y la partida de fondo. Solo se recuerda (blunder.cls)
// lo que se elige en el título: la clase de un enlace (?clase=, ?bot=) vale para esa visita
function setCls(c: Cls, demo = true, save = true) {
  cls = c;
  if (save) try { localStorage.setItem('blunder.cls', c); } catch { /* */ }
  for (const k of CLASSES) $('cls-' + k).setAttribute('aria-checked', String(k === c));
  $('keyhelp').textContent = KEY_HELPS[c];
  for (const el of document.querySelectorAll<HTMLElement>('[data-cls]')) el.hidden = el.dataset.cls !== c;
  if (demo && mode === 'title') title();
}
// Entrar por una puerta (la run sigue: vida, oro, Tuercas, Gambitos, ficha)
function enterDoor(d: Door) {
  begin(enter(s, cfg, d, runSeed + (s.dir.room + 1) * 7919));
  show('play');
}
// Sin elegir (pruebas, __blunder): cobra el premio con la primera opción y entra por la primera puerta
function nextRoom() {
  if (s.over !== 'clear') return;
  const cl = claim(s, cfg), o = cl.offer ?? offer;
  if (o && !picked) pick(s, cfg, o.what, o.ids[0]);
  enterDoor(doors(s, cfg)[0]);
}
function title() {
  demoBot = makeBot('full');
  begin(newState(cfg, { seed: (Math.random() * 1e6) | 0, room: 1 + (Math.random() * 2 | 0), cls }));
  show('title');
}
const pause = () => { if (mode === 'play') { show('pause'); $('prun').innerHTML = runHtml(s); syncLogs(); } else if (mode === 'pause' && menu.isOpen() === false) show('play'); };
ctl.onPause = () => { if (menu.isOpen()) menu.close(); else pause(); };

// Un paso de la sim con sus efectos
function tick(inp?: Input) {
  const bot = mode === 'title' ? demoBot : autoBot;
  step(s, cfg, inp ?? (bot ? bot(s, cfg) : ctl.read(view, s.hero)));
  if (!s.ev.length) return;
  view.onEvents(s.ev);
  if (mode === 'title') return;
  hud.onEvents(s, s.ev);
  audio.play(s.ev);
  for (const e of s.ev) {
    if (e.k === 'slow' && ui.SLOWMO) slowUntil = performance.now() + (e.d as number) * 1000;
    if (e.k === 'clear') s.run.kind === 'jefe' ? hud.bigStamp('¡JAQUE MATE!', `acto ${s.run.act + 1} ganado`, 'st-good') : hud.bigStamp('SALA LIMPIA', roomName(s), 'st-good');
  }
}

// Tras terminar la sala o morir, un momento antes de la pantalla
function checkOver(now: number) {
  if (!s.over) return;
  if (mode === 'title') { if (!overAt) overAt = now + 1500; else if (now > overAt) title(); return; }
  if (mode !== 'play') return;
  if (!overAt) overAt = now + (s.over === 'dead' ? 1600 : 1300);
  else if (now > overAt) s.over === 'dead' ? showDead() : showClear();
}

const dStats = (a: Stats, b: Stats, k: keyof Stats) => (a[k] as number) - (b[k] as number);
// Las contras elegidas (CLAVADA, DESVÍO, DIAGONAL; sin la floja de no elegir)
const chosen = (st: Stats) => (st.qte.clavada ?? 0) + (st.qte.desvio ?? 0) + (st.qte.diagonal ?? 0);
function roomLog(why: boolean) {
  const ns = s.notes.filter(n => n.room === s.dir.room && (ui.NOTE_BLACK || n.side === 'b'));
  return ns.length ? ns.map(n => noteHtml(n, why, s.hero.cls)).join('') : '<div class="help">Todavía nada.</div>';
}
// Los registros de pausa, sala limpia y derrota siguen la visibilidad elegida (OCULTA los esconde; el análisis al
// morir queda) y se rehacen al cambiar los ajustes con la pantalla abierta
function syncLogs() {
  const hide = S.notes === 'oculta', html = roomLog(true);
  for (const id of ['pnotes', 'cnotes', 'dnotes']) $(id).hidden = hide;
  for (const id of ['plog', 'clog', 'dlog']) $(id).innerHTML = html;
}
// La run en una línea: acto, sala, vida, oro, ficha, Tuercas y Gambitos
const roomName = (st: State) => st.run.kind === 'jefe' ? `acto ${st.run.act + (st.over === 'clear' ? 0 : 1)} · la Dama` : `acto ${st.run.act + 1} · sala ${st.run.n}/${cfg.ACT_ROOMS}${st.run.kind === 'sala' ? '' : ` · ${PRIZE_NAME[st.run.kind]}`}`;
function runHtml(st: State) {
  const r = st.run, p = st.hero;
  const tk = Object.entries(r.tuercas).filter(([, n]) => n > 0).map(([id, n]) => { const t = TUERCAS.find(x => x.id === id); return `<span class="tk" title="${t ? tuercaTxt(t, p.cls) : ''}">${t?.name ?? id}${n > 1 ? ` ×${n}` : ''}</span>`; });
  const gb = r.gambits.map(id => { const g = GAMBITS.find(x => x.id === id); return `<span class="tk g" title="${g?.txt ?? ''}">${g?.name ?? id}</span>`; });
  return `<div><b>${roomName(st).toUpperCase()}</b> · vida <b>${Math.ceil(p.hp)}/${p.hpMax}</b> · oro <b>${p.gold}</b>${r.won ? ` · actos ganados <b>${r.won}</b>` : ''}</div>` +
    `<div>${r.enroque > 0 ? '<span class="tk e">♜ ficha de ENROQUE</span>' : ''}${tk.join('') || '<span class="help">Sin Tuercas todavía.</span>'}${gb.join('')}</div>`;
}
// El premio de esta sala: lo que se eligió (o falta elegir)
let offer: Offer | null = null, picked = '';
function renderClear() {
  const p = s.hero, won = s.run.kind === 'jefe';
  $('crun').innerHTML = runHtml(s);
  // Elegir: Tuerca (obligatoria) o Gambito (o ninguno)
  const box = $('picks');
  box.innerHTML = '';
  if (offer) {
    const o = offer, list = o.what === 'tuerca' ? TUERCAS : GAMBITS;
    for (const id of [...o.ids, ...(o.skip ? [''] : [])]) {
      const it = list.find(x => x.id === id), b = document.createElement('button');
      b.className = 'pick' + (o.what === 'gambito' ? ' g' : '');
      b.innerHTML = it ? `<b>${it.name}</b><span>${o.what === 'tuerca' ? tuercaTxt(it, p.cls) : it.txt}</span>` : '<b>NINGUNO</b><span>Seguís como estás.</span>';
      b.setAttribute('aria-pressed', String(picked === (id || '-')));
      b.disabled = !!picked;
      b.onclick = () => { if (picked) return; picked = id || '-'; pick(s, cfg, o.what, id); audio.unlock(); renderClear(); };
      box.appendChild(b);
    }
  }
  const need = !!offer && !picked;
  // La tienda: TABLAS por oro
  const bb = $('buy') as HTMLButtonElement;
  bb.textContent = `TABLAS · ${cfg.BUY_COST} de oro`;
  bb.disabled = p.gold < cfg.BUY_COST || p.hp >= p.hpMax;
  $('buytxt').textContent = `cura ${Math.round(cfg.BUY_HEAL * 100)} % de la vida · tenés ${p.gold} de oro`;
  // Las puertas
  const dbox = $('doors');
  dbox.innerHTML = '';
  $('dtitle2').textContent = need ? 'ELEGÍ EL PREMIO Y DESPUÉS LA PUERTA' : won ? `ACTO ${s.run.act + 1}: ELEGÍ LA PUERTA` : 'ELEGÍ LA PUERTA';
  for (const d of doors(s, cfg)) {
    const b = document.createElement('button');
    b.className = 'door ' + d.kind;
    const label = d.kind === 'jefe' ? 'LA DAMA DE LAS CRIPTAS' : d.kind === 'sala' ? `SALA · ${PRIZE_NAME[d.prize]}` : PRIZE_NAME[d.kind];
    b.innerHTML = `<b>${label}</b><span>${prizeTxt(cfg, d.prize)}</span>`;
    b.disabled = need;
    b.onclick = () => { audio.unlock(); enterDoor(d); };
    dbox.appendChild(b);
  }
  syncLogs();
}
function showClear() {
  const st = s.stats, s0 = s.stats0, d = s.dir, p = s.hero, won = s.run.kind === 'jefe';
  const mine = s.notes.filter(n => n.room === d.room);
  if (!s.run.claimed) {
    const cl = claim(s, cfg);
    offer = cl.offer, picked = '';
    $('ptxt').textContent = cl.txt;
    $('prize').hidden = !cl.txt && !cl.offer;
  }
  $('clear').classList.toggle('won', won);
  $('ctitle').textContent = won ? `¡JAQUE MATE! ACTO ${s.run.act} GANADO` : `SALA ${s.run.n} DE ${cfg.ACT_ROOMS} LIMPIA`;
  const verbs = p.cls === 'caballo'
    ? [['saltos', dStats(st, s0, 'jumps')], ['cortes', dStats(st, s0, 'cuts')], ['saltos al vacío', dStats(st, s0, 'voids')], ['lanzamientos que pegaron', dStats(st, s0, 'throwHits')],
      ['desgarros', dStats(st, s0, 'takes')], ['frenesís', dStats(st, s0, 'frenzies')], ['espinas', dStats(st, s0, 'thorns')]]
    : [['parries', dStats(st, s0, 'perfect')], ['contras elegidas', chosen(st) - chosen(s0)], ['parries al aire', dStats(st, s0, 'lags')],
      ['despejes (avisos cortados)', `${dStats(st, s0, 'shoves')} (${dStats(st, s0, 'interrupts')})`], ['derribos', dStats(st, s0, 'takes')], ['jaques', dStats(st, s0, 'jaques')],
      ['tiempo lento', `${(dStats(st, s0, 'bt') / HZ).toFixed(1)} s`], ['espinas', dStats(st, s0, 'thorns')]];
  $('cstats').innerHTML = [
    ['tiempo', `${(s.t / HZ).toFixed(0)} s`], ['vida', `${Math.ceil(p.hp)} / ${p.hpMax}`], ['daño recibido', dStats(st, s0, 'taken').toFixed(0)],
    ...verbs, ['golpes al aire', dStats(st, s0, 'whiffs')], ['anclado', dStats(st, s0, 'anchored')],
    ['blunders (cobrados)', `${dStats(st, s0, 'blunders')} (${dStats(st, s0, 'captures') + dStats(st, s0, 'promos')})`],
    ['fiado', d.fiado], ['oro', p.gold], ['! / ?', `${mine.filter(n => n.side === 'b' && n.ann.startsWith('!')).length} / ${mine.filter(n => n.side === 'b' && n.ann.startsWith('?')).length}`],
    ['al pasar de sala', `+${Math.round(cfg.REST_HEAL * 100)} % de vida`],
  ].map(([k, v]) => `<div>${k}: <b>${v}</b></div>`).join('');
  renderClear();
  show('clear');
}
function showDead() {
  const st = s.stats, w = worstNote(s.notes), lastHit = [...s.notes].reverse().find(n => n.side === 'b' && n.cost > 0);
  const an = (title: string, n: typeof w) => n ? `<div class="analysis"><div>${title}: <b>${n.txt}</b> <b class="${n.ann === '??' ? 'q2' : 'q1'}">${n.ann}</b> <span class="help">(−${n.cost} de vida, sala ${n.room + 1}, ${(n.t / HZ).toFixed(0)} s)</span></div>${n.why ? `<div class="why">Lo que pedía: ${n.why}</div>` : ''}</div>` : '';
  const C = s.hero.cls === 'caballo';
  const none = C ? 'No regalaste nada: te ganaron por desgaste. Cortá más (saltá sobre lo BLANCO) y cobrá los blunders.' : 'No regalaste nada: te ganaron por desgaste. Esperá el golpe, pará y elegí la contra; derribá lo ROTO y cobrá los blunders.';
  $('analysis').innerHTML = (w ? an('Tu peor jugada', w) : `<div class="analysis">${none}</div>`) +
    (lastHit && lastHit !== w ? an('El golpe final', lastHit) : '');
  $('dstats').innerHTML = [
    ['llegaste a', roomName(s)], ['salas limpias', st.rooms], ['piezas', st.kills],
    ...(C ? [['cortes', st.cuts], ['saltos al vacío', st.voids], ['lanzamientos que pegaron', st.throwHits], ['desgarros', st.takes], ['frenesís', st.frenzies]]
      : [['parries', st.perfect], ['contras elegidas', chosen(st)], ['despejes (avisos cortados)', `${st.shoves} (${st.interrupts})`], ['derribos', st.takes], ['jaques', st.jaques]]),
    ['espinas', st.thorns], ['blunders (cobrados)', `${st.blunders} (${st.captures + st.promos})`], ['oro', s.hero.gold],
  ].map(([k, v]) => `<div>${k}: <b>${v}</b></div>`).join('');
  $('drun').innerHTML = runHtml(s);
  syncLogs();
  show('dead');
}

// AJUSTES
const simKeys = (a: keyof Cfg, b: keyof Cfg) => { const ks = Object.keys(RANGES) as (keyof Cfg)[]; return ks.slice(ks.indexOf(a), ks.indexOf(b) + 1); };
const uiKeys = (...ks: (keyof typeof UI_RANGES)[]) => ks;
const vals = cfg as unknown as Record<string, number>, uvals = ui as unknown as Record<string, number>;
const resetSim = (ks: readonly string[]) => () => { for (const k of ks) vals[k] = DEFAULTS[k as keyof Cfg]; };
const resetUi = (ks: readonly string[]) => () => { for (const k of ks) uvals[k] = UI_DEFAULTS[k as keyof typeof UI_DEFAULTS]; };
const K = {
  ctl: uiKeys('STICK_SIZE', 'BTN_SIZE', 'STICK_DEAD', 'LEFTY', 'FS_AUTO'),
  notes: uiKeys('NOTE_LINES', 'NOTE_SIZE', 'NOTE_WIDTH', 'NOTE_OPACITY', 'NOTE_BLACK', 'NOTE_FOLD'),
  view: uiKeys('CAM_H', 'CAM_ELEV', 'SHADOWS', 'SHAKE', 'SLOWMO', 'DMG_NUMS', 'BARS', 'SOUND'),
  hero: simKeys('RUN', 'HURT_INV'), cab: simKeys('C_RUN', 'FRENZY_T'), foes: simKeys('FOE_HP', 'GRAB_STUN'), dir: simKeys('BANK', 'FIADO'), back: simKeys('BEHIND_E', 'REWARD_K'),
  run: simKeys('ACT_ROOMS', 'BOSS_TAKE'),
};
const SECTIONS: Section[] = [
  { id: 'notes', label: 'PARTIDA ANOTADA', reset: () => { resetUi(K.notes)(); S.notes = 'siempre', S.pos = 'der', S.folded = false; }, fields: [
    { title: 'Visibilidad', note: 'En partida, tocá el título del panel para plegarlo o desplegarlo.' },
    { choice: NOTE_SHOW, get: () => S.notes, set: id => { S.notes = id as typeof S.notes; } },
    { title: 'Lugar' },
    { choice: NOTE_POS, get: () => S.pos, set: id => { S.pos = id as typeof S.pos; } },
    { title: 'Tamaño y contenido' },
    { rows: UI_RANGES, keys: K.notes, vals: uvals },
  ] },
  { id: 'ctl', label: 'CONTROLES', reset: resetUi(K.ctl), fields: [
    { title: 'El Alfil: teclado, ratón y mando', note: `${KEY_HELPS.alfil}. ${PAD_HELPS.alfil}` },
    { title: 'El Caballo: teclado, ratón y mando', note: `${KEY_HELPS.caballo}. ${PAD_HELPS.caballo}` },
    { title: 'Táctil', note: 'El joystick es fijo: donde tocás es la dirección. Deslizar de un botón a otro aprieta el nuevo.' },
    { rows: UI_RANGES, keys: K.ctl, vals: uvals },
  ] },
  { id: 'view', label: 'VISTA', reset: resetUi(K.view), fields: [{ rows: UI_RANGES, keys: K.view, vals: uvals }] },
  { id: 'hero', label: 'ALFIL', reset: resetSim(K.hero), fields: [{ title: 'El Alfil (sin calibrar)', note: 'Cambian la sim en vivo. «copiar JSON» lleva los valores a params.ts. GUARDIA sostenida = tiempo lento (gasta Calma por segundo real); soltarla abre el parry; tras el parry, la contra se elige con el mundo casi quieto.' }, { rows: RANGES, keys: K.hero, vals }] },
  { id: 'cab', label: 'CABALLO', reset: resetSim(K.cab), fields: [{ title: 'El Caballo (sin calibrar)', note: 'El Hambre consume la vida con piezas en la sala; cada golpe la devuelve. La vida y la recarga del SALTO se fijan al empezar la sala.' }, { rows: RANGES, keys: K.cab, vals }] },
  { id: 'foes', label: 'PIEZAS', reset: resetSim(K.foes), fields: [{ title: 'Nivel 0, nivel 1 y las contras', note: 'El nivel 1 entra de a una: Escudero en la sala 2, Brasero en la 3, Tambor en la 4 y Carcelero (MORADO) en la 5. Las contras de tu clase salen desde la sala 4 y las de la otra una sala después.' }, { rows: RANGES, keys: K.foes, vals }] },
  { id: 'dir', label: 'CONTRINCANTE', reset: resetSim(K.dir), fields: [{ title: 'Reserva, mesa y ritmo', note: 'La reserva y la mesa se fijan al empezar cada sala.' }, { rows: RANGES, keys: K.dir, vals }] },
  { id: 'back', label: 'REMONTADA', reset: resetSim(K.back), fields: [{ title: 'Blunders', note: 'Con la evaluación por debajo de «abajo desde» durante «abajo durante», cada 4 s tira la probabilidad.' }, { rows: RANGES, keys: K.back, vals }] },
  { id: 'run', label: 'RUN', reset: resetSim(K.run), fields: [{ title: 'Puertas, premios, élites y la Dama (sin calibrar)', note: 'Un acto son «salas por acto» salas y la Dama. Las Tuercas se apilan; «Tuercas: efecto» las escala todas. La vida de la Dama crece con el acto.' }, { rows: RANGES, keys: K.run, vals }] },
];
{ // toda clave tiene que estar en alguna pestaña
  const seen = new Set(Object.values(K).flat());
  for (const k of [...Object.keys(RANGES), ...Object.keys(UI_RANGES)]) if (!seen.has(k as never)) console.warn(`AJUSTES: ${k} no tiene pestaña`);
}
let shadowsOn = ui.SHADOWS > 0.5;
function applyUi() {
  saveUi(), saveCfg(), hud.layout(), syncLogs();
  if ((ui.SHADOWS > 0.5) !== shadowsOn) shadowsOn = ui.SHADOWS > 0.5, view.setShadows(shadowsOn);
  view.viewH = ui.CAM_H, view.elev = ui.CAM_ELEV;
  view.resize();
}
const menu = buildMenu($('menu'), SECTIONS, {
  changed: applyUi,
  copy: () => JSON.stringify({ sim: diff(), ui, notas: S }, null, 1),
  onOpen: () => touch.clear(),
  onClose: () => { if (mode === 'play') show('pause'); },
});
const openMenu = (tab?: string) => { if (mode === 'play') show('pause'); menu.open(tab); };

// Botones de las pantallas
$('play').onclick = () => { audio.unlock(); autoFs(); newRun(); };
for (const k of CLASSES) $('cls-' + k).onclick = () => setCls(k);
$('howbtn').onclick = () => { $('how').hidden = !$('how').hidden; };
$('setbtn').onclick = () => openMenu();
$('resume').onclick = () => show('play');
$('pset').onclick = () => openMenu();
$('restart').onclick = () => { begin(structuredClone(roomStart)); show('play'); };
$('quit').onclick = () => title();
$('buy').onclick = () => { if (buy(s, cfg) > 0) { audio.unlock(); renderClear(); } };
$('cset').onclick = () => openMenu('notes');
$('again').onclick = () => { audio.unlock(); autoFs(); newRun(); };
$('dtitle').onclick = () => title();
$('dset').onclick = () => openMenu('notes');
$('pausebtn').onclick = () => pause();
initFullscreen($('fsbtn') as HTMLButtonElement, m => hud.toast(m, 4));
addEventListener('pointerdown', () => audio.unlock(), { once: true });
addEventListener('keydown', () => audio.unlock(), { once: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });

function resize() {
  const dpr = Math.min(2, devicePixelRatio);
  ov.width = Math.round(innerWidth * dpr), ov.height = Math.round(innerHeight * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  view.resize();
}
addEventListener('resize', resize);
view.viewH = ui.CAM_H, view.elev = ui.CAM_ELEV;
resize();

// Bucle
let acc = 0, last = performance.now();
function draw(dt: number) {
  if (!ui.SHAKE) view.shake = 0;
  view.sync(s, cfg, dt);
  view.render();
  g.clearRect(0, 0, innerWidth, innerHeight);
  if (mode === 'play' || mode === 'pause') {
    document.body.classList.toggle('touch', touch.visible());
    document.body.style.setProperty('--bs', String(ui.BTN_SIZE / 100));
    document.body.style.setProperty('--ss', String(ui.STICK_SIZE / 100));
    hud.update(s, cfg);
    hud.draw(g, s, cfg, view, dt);
    const p = s.hero, C = p.cls === 'caballo';
    const prey = C && p.prey >= 0 && s.t >= p.dodgeCd ? s.foes.find(f => f.id === p.prey) : undefined;
    touch.draw(g, {
      cls: p.cls, guardLag: s.t < p.guardLag,
      dodgeCd: Math.max(0, (p.dodgeCd - s.t) / Math.max(1, sec(C ? cfg.JUMP_CD : cfg.DESPEJE_CD))),
      derribo: !C && !s.over && !!takeTarget(s, cfg), qte: p.act === A.QTE, diagOff: p.act === A.QTE && !!anchorAt(s, cfg, p.x, p.y), calma: C ? 0 : Math.min(1, p.calma / (s.run.gambits.includes('fianchetto') ? 0.5 : 1)),
      muted: !C && muted(s, cfg),
      prey: prey ? (prey.st === 'wind' && !isRed(prey) && prey.kind !== 'erizo' ? 2 : 1) : 0,
      frenzy: p.frenzy, frenzied: frenzied(s), hold: p.act === A.HOLD,
    });
  }
}
function frame(now: number) {
  requestAnimationFrame(frame);
  const real = Math.min(0.1, (now - last) / 1000);
  last = now;
  ctl.pollPause();
  const running = (mode === 'play' && !menu.isOpen()) || mode === 'title';
  // El tiempo lento del Alfil manda (s.scale, del último paso); la cámara lenta de los eventos, si es más lenta
  const scale = Math.min(s.scale, now < slowUntil ? 0.35 : 1);
  if (running) {
    acc += real * scale;
    let n = 0;
    while (acc >= 1 / HZ && n < 8) {
      tick(); acc -= 1 / HZ; n++;
      if (s.scale < scale - 1e-6) { acc = 0; break; } // entró en tiempo lento: lo que sobraba de este cuadro no corre a velocidad normal
    }
    if (n === 8) acc = 0;
    checkOver(now);
  }
  draw(running ? real * scale : 0);
}
setCls(cls, false, false);
title();
if (q.has('sala') || q.has('auto') || q.has('bot')) newRun();
requestAnimationFrame(frame);

// Para depurar y para las pruebas con Playwright
Object.assign(window, {
  __blunder: {
    state: () => s, cfg, ui, view, hud, menu, estilo, estilos: () => IDS,
    elenco: (on?: boolean) => view.elenco(on),
    mode: () => mode,
    start: (room = 0, seed?: number, c?: Cls) => { if (c) setCls(c, false, false); if (seed !== undefined) runSeed = seed; begin(newState(cfg, { seed: seed ?? runSeed, room, cls })); show('play'); },
    cls: (c?: Cls) => { if (c) setCls(c); return cls; },
    // n cuadros sin rAF (la entrada fija o una función por cuadro) y un dibujo al final
    advance(n: number, inp?: Partial<Input> | ((k: number) => Partial<Input>)) {
      for (let k = 0; k < n && !s.over; k++) {
        const v = typeof inp === 'function' ? inp(k) : inp;
        tick(v ? { mx: 0, my: 0, ax: 0, ay: 0, atk: false, guard: false, dodge: false, take: false, ...v } : undefined);
      }
      draw(Math.min(1, n / HZ));
      return s;
    },
    auto: (on: boolean | Policy = true) => { autoBot = on ? makeBot(on === true ? 'full' : on) : null; },  // una política de la otra clase no juega bien
    clear: () => showClear(), dead: () => showDead(), title, nextRoom, enterDoor, doors: () => doors(s, cfg),
    // Saltar a la sala del jefe (con la run que traés)
    boss: () => { s.over = 'clear', s.run.claimed = true, s.run.n = cfg.ACT_ROOMS; enterDoor({ kind: 'jefe', prize: 'jefe' }); },
  },
});
