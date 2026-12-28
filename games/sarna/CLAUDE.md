# SARNA: La Perrera

Código en `games/sarna/src/`. Es el ejemplo de la fábrica (`fabrica/`): tres noches de tres tandas, La Mano al final de cada una y placas para elegir. El diseño, la matriz de verbos y las decisiones DD-01 a DD-07 están en `DISENO.md`; léelo antes de tocar números.

- `sim.js` es pura: medidas, obstáculos, `N` (todos los números), `PLACAS`, enemigos (`manita`, `dedo`, `puno`), La Mano y `piloto(s, solo)`. Con `solo` = `tajo|muerde|dash` juega con un solo verbo: así las pruebas vigilan que ninguno alcance.
- `clips.js` reparte las poses por estado. La sim manda los tiempos: si cambia un tiempo, el clip se estira solo (`dur`) o hay que tocarlo acá.
- `sala.js` dibuja la sala con las medidas de `sim.js`; `main.js` traduce los sucesos `s.ev` en efectos, sonido y carteles; la entrada es la del kit.
- `muestrario.js`: ESTILOS (los once con su escena, técnicas y referencias) y ANIMACIÓN (la misma animación interpolada y con poses duplicadas, lado a lado, con los valores de `MOV` para calibrar). `?ver=estilos|movimiento`.
- Las manos chicas son La Mano con otra piel (`conColores`): comparten poses y no pesan. La Mano se para en las yemas: en `trabada` se acuesta con `ladeo`/`hunde`.
- Modelos: `arte/v3/exporta.py` (con el `bpy` de pip; `sarna` o `mano` exporta uno, `junta` arma `web/modelos.json`, que se copia a `public/sarna/`).
- `window.__sarna`: `empieza(seed)`, `auto()`, `avanza(seg, f?)`, `pinta(dt)`, `variante(id)`, `vitrina('estilos'|'movimiento')`, `mira(x, y, z, zoom)`, `s`, `app`, `motor`. `?estilo=<id>`, `?jugar=1&seed=n`, `?quieto=1` (sin rAF). Por software, no encoles decenas de `pinta` seguidos: la captura se cuelga.
- La dificultad está medida con el piloto, no con gente: cómo calibrarla, al final de `DISENO.md`.
