// Muestrario: ESTILOS (cada estilo con su escena y sus referencias) y MOVIMIENTO (la misma animación suave y trabada, lado a lado).
import { VARIANTES } from '../../../fabrica/kit/variantes.js';
import { Actor, MOV, muestra } from '../../../fabrica/kit/actor.js';
import { ESCENAS, ponEscena } from '../../../fabrica/escenas/escenas.js';
const $ = (i) => document.getElementById(i);

export function creaMuestrario(motor, M, C, { variante, alSalir }) {
  const S = { id: 'maqueta', activo: '', t: 0, giro: 0 }, a = { sarna: new Actor(motor, M.sarna, { escala: .95 }), mano: new Actor(motor, M.mano, { escala: .82, apoya: true }), sarna2: new Actor(motor, M.sarna, { escala: .95 }), mano2: new Actor(motor, M.mano, { escala: .82, apoya: true }) }; let refs = null, sel = 'Tajo 1', quien = 'sarna';
  const muda = () => { for (const k in a) motor.escena.add(a[k].malla); }, oculta = () => { for (const k in a) a[k].malla.visible = false; }; oculta();
  // --- estilos
  const bot = $('e-lista'); for (const [k, v] of Object.entries(VARIANTES)) { const b = document.createElement('button'); b.dataset.est = k; b.textContent = v.nombre; b.onclick = () => estilo(k); bot.append(b); }
  async function traeRefs() { if (refs) return refs; try { const r = await fetch((globalThis.REFS || (import.meta.env?.BASE_URL ?? '/') + 'refs/') + 'catalogo.json'); refs = r.ok ? await r.json() : {}; } catch { refs = {}; } return refs; }
  async function estilo(k) {
    S.id = k; variante(k, false); const v = VARIANTES[k]; for (const b of bot.children) b.ariaPressed = b.dataset.est === k; bot.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); if (v.escena === 'sala') { motor.muestra(); motor.mira.set(7.6, 1.6, 6.2); motor.zoom = 1; } else ponEscena(motor, v.escena); muda(); encuadra();
    $('e-nombre').textContent = v.nombre; $('e-lema').textContent = v.lema; const R = (await traeRefs())[k]; if (S.id !== k) return; $('e-tec').replaceChildren(...(R?.tecnica ?? []).map(t => Object.assign(document.createElement('li'), { textContent: t })));
    $('e-refs').replaceChildren(...(R?.refs ?? []).map(q => { const f = document.createElement('button'), i = document.createElement('img'), c = document.createElement('span'); i.src = (globalThis.REFS || (import.meta.env?.BASE_URL ?? '/') + 'refs/') + q.id + '.webp'; i.alt = q.que; i.loading = 'lazy'; i.width = q.w; i.height = q.h; c.textContent = q.que; f.append(i, c); f.onclick = () => { $('g-img').src = i.src; $('g-img').alt = q.que; $('g-txt').textContent = q.que; $('grande').showModal(); }; return f; }));
    $('e-n').textContent = R?.refs?.length ? `Tus referencias (${R.refs.length})` : 'Las referencias no van en el repositorio público. Se ven en el artefacto.';
  }
  function encuadra() { const v = VARIANTES[S.id], ancho = innerWidth > innerHeight; if (S.activo !== 'estilos') { motor.zoom = innerWidth > innerHeight ? 1 : .95; return; } if (v.escena === 'sala') motor.zoom = ancho ? .86 : .8; else motor.zoom = ancho ? 1 : .86; }
  // --- movimiento
  const clips = { sarna: { Guardia: C.sarna.guardia, Correr: C.sarna.correr, 'Tajo 1': C.sarna.tajo[0], 'Tajo 2': C.sarna.tajo[1], 'Tajo aéreo': C.sarna.tajo[2], Mordida: C.sarna.muerde, Prendida: [...C.sarna.jala[0].slice(0, 1), [C.sarna.prendida[0][0], 3], ...C.sarna.jala[1].slice(0, 1), [C.sarna.prendida[0][0], 3]], Dash: C.sarna.dash, Golpeada: C.sarna.duele, Caída: C.sarna.cae, Aullido: C.sarna.aulla, Rascarse: C.sarna.rasca },
    mano: { Acecho: C.mano.acecho, Rugido: C.mano.ruge, Manotazo: [[C.mano.aviso[0][0], 4], [C.mano.aviso[1][0], 9], ...C.mano.aplasta, ...C.mano.trabada], Barrido: [[C.mano.gira[0][0], 12], ...C.mano.barre], Embestida: [[C.mano.carga[1][0], 10], ...C.mano.corre, ...C.mano.corre, ...C.mano.choque], Trabada: C.mano.trabada, Puño: C.mano.puno, Disparo: [[C.mano.apunta[0][0], 10], ...C.mano.dispara], Muere: [C.mano.muere[0], C.mano.muere[1], [C.mano.muere[2][0], 12]] } };
  const cv = $('m-tira'), cx = cv.getContext('2d');
  function lista() { $('m-clips').replaceChildren(...Object.keys(clips[quien]).map(n => { const b = document.createElement('button'); b.textContent = n; b.ariaPressed = n === sel; b.onclick = () => { sel = n; S.t = 0; lista(); }; return b; })); for (const b of $('m-quien').children) b.ariaPressed = b.dataset.q === quien; }
  for (const b of $('m-quien').children) b.onclick = () => { quien = b.dataset.q; sel = Object.keys(clips[quien])[quien === 'mano' ? 2 : 2]; S.t = 0; lista(); };
  const desl = (id, k, f) => { const i = $(id), pon = () => { i.value = MOV[k]; $(id + '-v').textContent = f(MOV[k]); }; i.oninput = () => { MOV[k] = +i.value; pon(); }; pon(); return pon; }, pinta = [desl('m-sosten', 'sosten', v => Math.round(v * 100) + ' %'), desl('m-fps', 'fps', v => v ? v + ' por segundo' : 'los del clip'), desl('m-raiz', 'raiz', v => v ? v + ' por segundo' : 'sin escalones')]; const DEF = { ...MOV }; $('m-def').onclick = () => { Object.assign(MOV, DEF); pinta.forEach(f => f()); }; $('m-copia').onclick = async () => { const t = JSON.stringify(MOV); try { await navigator.clipboard.writeText(t); $('m-copia').textContent = 'Copiado'; } catch { $('m-copia').textContent = t; } setTimeout(() => { $('m-copia').textContent = 'Copiar valores'; }, 2500); };
  function tira(claves, L, t) { // las claves duplicadas: ancho = cuánto se sostiene; el diente claro es el salto
    const w = cv.width = cv.clientWidth * Math.min(2, devicePixelRatio || 1), h = cv.height = 34 * Math.min(2, devicePixelRatio || 1); let x = 0; claves.forEach(([p, d], i) => { const W = d / L * w, s = W * MOV.sosten; cx.fillStyle = i % 2 ? '#5b4f96' : '#7a6bc4'; cx.fillRect(x, 0, W - 2, h); cx.fillStyle = '#d2de2f'; cx.beginPath(); cx.moveTo(x + s, h); cx.lineTo(x + W - 2, 0); cx.lineTo(x + W - 2, h); cx.fill(); x += W; }); cx.fillStyle = '#e01c33'; cx.fillRect(t / L * w - 2, 0, 5, h); }
  // la imagen ocupa lo que el panel deja libre
  const marco = () => innerWidth > innerHeight ? [innerWidth - Math.min(410, innerWidth * .42), innerHeight] : [innerWidth, Math.ceil(innerHeight * .47) + 2];
  const O = {
    a, get activo() { return S.activo; }, clips, S,
    abre(cual) { motor.marco = marco; S.activo = cual; S.t = 0; S.previa = motor.variante.id; if (cual === 'estilos') { estilo(S.previa); } else { variante('taller', false); ponEscena(motor, 'estudio'); muda(); lista(); encuadra(); } },
    cierra() { const v = cual0(); S.activo = ''; motor.marco = null; oculta(); motor.muestra(); motor.lente = null; motor.zoom = 1; variante(v); alSalir?.(); }, estilo, elige: (q, n) => { quien = q; sel = n; S.t = 0; lista(); }, encuadra,
    paso(dt) { S.t += dt; oculta(); const t = S.t;
      if (S.activo === 'estilos') { const v = VARIANTES[S.id], e = ESCENAS[v.escena], ciclo = t % 9, [x, y, z, g] = e ? e.puesto : [6.6, 0, 8.2, .9], s = a.sarna; s.malla.visible = true; if (ciclo < 5.4) s.anima(C.sarna.guardia, t, { repite: true }); else if (ciclo < 6.7) s.anima(C.sarna.tajo[Math.floor((ciclo - 5.4) / .433) % 3], (ciclo - 5.4) % .433 * 1.5); else s.anima(C.sarna.aulla, ciclo - 6.7, { repite: true }); s.pon(x, y, z, g + (e ? 0 : 0), { reloj: t });
        if (!e) { a.mano.malla.visible = true; a.mano.anima(C.mano.acecho, t, { repite: true }); a.mano.pon(9.6, 0, 5.4, -.6, { reloj: t }); } if (e?.conj.dato.alambre) { const [X, Y, Z, G] = e.conj.dato.alambre, q = a.sarna2; q.malla.visible = true; q.anima(C.sarna.guardia, t, { repite: true }); q.pon(X, Y, Z, G + Math.floor(t * 6) / 6 * .4, {}); q.malla.material = O.alambre; }
        motor.manchas = e ? [[x, y, z, .55]] : [[x, y, z, .55], [9.6, 0, 5.4, 1.8]]; const k = e ? e.camara : { azimut: Math.PI / 4 }; motor.azimut = k.azimut + Math.sin(t * .22) * (e ? .05 : .03) + S.giro; }
      else { const claves = clips[quien][sel], L = claves.reduce((q, k) => q + k[1], 0), vuelta = ['Correr', 'Guardia', 'Acecho', 'Trabada', 'Puño', 'Rascarse', 'Prendida'].includes(sel), fin = vuelta ? L : L + 10, c = t * 24 % fin / 24, p = quien === 'sarna' ? [a.sarna, a.sarna2] : [a.mano, a.mano2], sep = innerWidth > innerHeight ? (quien === 'sarna' ? 1.25 : 1.85) : (quien === 'sarna' ? .85 : 1.35), esc = quien === 'sarna' ? .95 : .55;
        p.forEach((q, i) => { q.malla.visible = true; if (q.malla.material === O.alambre) q.malla.material = O.normal; const f = muestra(claves, c, { repite: vuelta, sosten: i ? undefined : 0, fps: i ? undefined : 0 }); q.pose(f.a, f.b, f.k); q.ult = f.a; q.escala = esc; q.pon(i ? sep : -sep, 0, .5, .45 + S.giro, {}); }); motor.manchas = [[-sep, 0, .5, .6], [sep, 0, .5, .6]]; tira(claves, L, Math.min(L, c * 24)); motor.azimut = .1; }
    },
  };
  O.normal = a.sarna2.malla.material; O.alambre = motor.material(a.sarna2.u, true); O.alambre.wireframe = true; const cual0 = () => S.activo === 'estilos' ? S.id : S.previa || 'maqueta';
  return O;
}
