# Para retomar

Rama `claude/drawn-apart-sinfin`, un solo PR a `master`. No se fusiona: lo hace Alex. Borrar este archivo al terminar.

## Hecho

Torres de jefe de tres pisos, HARDLINE nuevo, mejoras más espaciadas, grabados, reimpresión en SIN FIN, 21 mejoras de sinergia con icono, panel de novedades, historial de actualizaciones, animaciones de a dos y el sello de experimental. Cómo funciona cada cosa está en `CLAUDE.md`.

Medido con el piloto (24 partidas en MOTÍN): pasa los jefes 79/38/29/17 % y gana 12 %. En REVUELTA (12 partidas, antes de arreglar el bot) ganó 0 %.

## Falta, en este orden

1. **Cerrar lo de arriba.** Una prueba falla: «el bot mata el día con artillera» (`tests/partida.test.mjs`), porque el bot se queda sin tiempo en HARDLINE en SUSURRO con las cuatro semillas. Hay que ver si es el bot o la pelea; con los otros personajes gana. Pruebas para `grabados.ts`, `reimprimir`, `sinergias.ts` y `hardline.ts` (no tienen propias). Volver a medir SUSURRO, GRITO y REVUELTA con `tests/piloto-dificultad.mjs`: los dos primeros se ablandaron después de la última medición. Revisar de a dos una torre y la pelea final: que quien está invitado vea bien pisos, compuerta, sellos y ofertas.
2. **El cómic cae sobre la mesa.** Al elegir personaje, el cómic cae desde arriba y golpea la mesa; la pila muestra como mucho los últimos tres. Hoy ya hay una caída corta (`cae-comic` y `asienta` en `src/ui/comic.css`, `hojear` en `src/ui/menus.ts`) y la pila (`Menus.pila`) no tiene tope. Tiene que sentirse la caída y el golpe (sombra que se junta, rebote de la pila) y respetar menos movimiento.
3. **Rendimiento.** La segunda mitad de una partida normal se traba aun con los gráficos al mínimo y una placa RTX. Tiene que ir fluida sin perder estilo.
4. Al terminar 2 y 3, sumar su línea a la 1.9 en `src/versiones.ts` y tachar `PENDIENTES.md`.

## Lo que ya se midió del rendimiento

Con `tools/rendimiento.mjs`, calidad 0, semilla 7, cazador, 1600×900:

| Paso | Sala | Triángulos | Dibujos | Geometrías | JS por cuadro | Placa |
|---|---|---|---|---|---|---|
| 3 | mina | 1,64 M | 637 | 985 | 2,6 ms | 8,6 ms |
| 5 | ramaDucto | 1,89 M | 1533 | 1184 | 5,1 ms | 9,8 ms |
| 7 | islas | 2,16 M | 679 | 1351 | 6,6 ms | 12 ms |
| 9 | arenaAltaFragua | 6,64 M | 1176 | 1447 | 5,5 ms | 17,4 ms |

- Las geometrías solo crecen: en el castillo normal nadie suelta lo de las salas que quedaron atrás (`Castillo3D.poda` solo se usa en SIN FIN). El recorrido se frenó en la primera torre, así que la segunda mitad todavía no está medida.
- Una torre dibuja 6,6 M de triángulos aun al mínimo. Primer candidato: partirla por pisos y no dibujar los que no se ven, también en la sombra y en el contorno.
- Las mediciones corrieron en la placa integrada Intel aunque la máquina tiene una RTX y el juego pide `high-performance`. En Windows el navegador puede ignorar ese pedido; conviene confirmar con Alex qué placa usa su navegador.
- `castillo.actualizar` recorre todos los tramos en cada cuadro y `mundo` (`escena.ts`) ordena todos los focos; revisar cuánto crece con el avance.
- La nube no tiene placa de video: ahí valen triángulos, dibujos, geometrías y tiempo de JS. Los fps los confirma Alex.

## Reglas

- No tocar otros juegos. El repositorio es público: nada de datos personales, claves ni imágenes de terceros.
- No desplegar, publicar, crear cuentas ni activar anuncios sin un sí explícito.
- Antes de avisar que está: `npm test -- daybreakers`, `npm run typecheck`, `npm run build` y mirar la versión compilada, con capturas.
- Textos al usuario en español, con voseo, cortos.
