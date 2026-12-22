# Actualización 1: EL TEMPLE

El castillo es una hoja que se está haciendo. Se forja (LA FRAGUA), se orea (EL VIENTO), se **templa** y se afila (EL FILO). Faltaba el baño donde el acero al rojo se hunde y sale duro. Esta actualización lo agrega y, con él, una forma nueva de moverse que comparten todas las clases.

Regla de todo lo que entra: tiene que cambiar cómo te movés o qué decidís. Si solo suma cantidad, no entra.

## 1. Rieles (todas las clases)

Cadenas tensas, canaletas y filos por los que se corre de pie.

- Caer cerca de un riel te engancha solo; se conserva la velocidad y la pendiente la suma o la quita. Mirar decide el sentido.
- Encima se puede pelear, saltar (sale con la velocidad del riel más un empuje), dejarse caer con slide y pasar a otro riel.
- Suma estilo y su propio icono. Devuelve el salto en el aire y el aguante.
- Van en tramos existentes de las tres regiones, como ruta alta rápida y arriesgada, y son parte central de EL TEMPLE. El bot sabe usarlos, pero ningún tramo los exige sin otra salida.

## 2. Cuarta región: EL TEMPLE (entre EL VIENTO y EL FILO)

Canales, cisternas, esclusas y galerías inundadas colgadas del castillo. Frío después de tanto naranja: azul de temple, verde de cobre, vapor blanco y reflejos de paja.

- **La marea.** En sus salas el agua sube y baja con un ritmo visible (marca en los muros, sonido). El agua no mata: arriba abre balcones y rieles; abajo descubre túneles y premios. La misma sala se juega de dos formas según cuándo llegás.
- **Corrientes.** Deslizarse sobre el agua no frena; la corriente te acelera y te lanza en las caídas. Nadar es lento: el agua premia pasar por encima.
- **Choque térmico.** Los enemigos al rojo que tocan el agua se quiebran: quedan frágiles y reciben mucho más daño. Los empujes, el cohete y el disco sirven para tirarlos.
- **Vapor.** Chorros que empujan hacia arriba, avisados.
- Al menos seis tramos propios, de cuatro tipos o más, uno exterior, más su arena. Las reglas de variedad del castillo siguen iguales.
- Un enemigo propio que use el agua y uno que use los rieles.
- **Jefe: LA CAMPANA.** Una campana de buzo enorme colgada sobre una cisterna. La marea de la arena marca sus fases; sus toques son ondas que se saltan o se esquivan por riel; se la hiere de verdad cuando se hunde al rojo y se quiebra. Se pelea en alto, en el agua y sobre rieles.

## 3. Cuarta clase: LA HILANDERA

Agujas e hilo de acero. Cazador se cuelga, Artillera explota, Péndulo se lanza: ella **dibuja su propio camino**.

- M1: agujas rápidas; clavan una hebra en lo que tocan.
- M2: tiende un hilo entre donde estás y donde mirás, o entre dos puntos. Es un riel de verdad, dura unos segundos y tiene un máximo de dos.
- Tensar: pararte en tu hilo y soltarte te dispara como una honda.
- E: jala las hebras: los enemigos cosidos chocan entre sí o contra la pared, el agua o el fundido.
- F (final): todos los hilos se cierran y cortan la sala.
- Los hilos tendidos también cortan a quien los cruza. Arma alterna desbloqueable, seis mejoras propias o más, lección propia y manos y arma propias.

## 4. Razones para volver

- **Juramentos.** Antes de subir se eligen hasta tres reglas que cambian la partida (la marea nunca para, sin suelo seguro, enemigos veloces, un solo golpe…). Cada una sube el puntaje y tiene su marca en los resultados. Son de verdad distintas, no solo más vida enemiga.
- **Castillo del día.** La misma semilla, clase y juramento para todos según la fecha local. Récord propio del día y racha. Sin servidor.
- **Salas selladas.** Una puerta por región con una prueba corta (sin tocar el suelo, contrarreloj por rieles, en cadena). Premio: una mejora épica. Se pueden ignorar.
- Mejoras nuevas para rieles, agua y combinaciones entre lo viejo y lo nuevo.

## 5. Visual: que el castillo esté vivo

Misma identidad (Línea de Temple, índigo, paja, sol partido, enemigos negros con filo de luz, corte limpio). Nada de neón genérico ni partículas porque sí.

- **La luz cuenta la partida.** El sol baja de verdad con el reloj: sombras más largas, cielo que pasa de paja a brasa y a índigo. Con poco tiempo, el mundo casi se apaga y solo brillan las líneas de temple. Ganar tiempo lo vuelve a encender.
- **El estilo se ve.** Con rango alto, la Línea de Temple de los muros corre con vos y la música se abre.
- **Agua propia**: plana y gráfica, con bandas de temple, espuma dibujada en los bordes, estela al deslizar, ondas al caer y reflejo del sol partido.
- **Detalle con historia**: estandartes que se mueven con el viento y con tu paso, cadenas que vibran al rielar, herramientas de gigantes, moldes, hojas a medio hacer, polvo en los haces de luz, chispas que rebotan, hojas de metal que caen al pasar. Cada región con objetos que no estén en otra.
- **Peso**: el corte limpio deja las dos mitades cayendo con el borde al rojo; en el agua silban y hacen vapor. Aterrizajes, cambios de clase de superficie y armas con inercia.
- **Entradas**: cada región abre con una vista compuesta, y cada jefe con una presentación corta que se puede saltar.
- Todo dentro del rendimiento actual en gráfica integrada, con la opción de calidad respetada y los destellos y sacudidas reducibles.

## 6. Arreglos que entran

- El primer tramo de EL VIENTO ya no se come el reloj con caídas repetidas.
- Un enemigo nunca tapa la cámara.
- Artillera en ACERO, al nivel de las otras.
- Una partida ganada dura más por la región nueva, no por enemigos con más vida.
- Castillos que no se alejen más de 700 m.
- `prefers-reduced-motion` respetado.

## Orden

1. **Tanda A, juego:** rieles, región y marea, enemigos y jefe, Hilandera, juramentos, castillo del día, salas selladas, mejoras, bot, pruebas y arreglos. Con aspecto correcto y legible, sin pulir.
2. **Tanda B, aspecto y sonido:** sección 5 completa, sonido y música de lo nuevo, HUD, menús, lecciones, novedades en el título, portada y equilibrio final.
3. Revisión en el navegador, publicación y comprobación del sitio en vivo.
