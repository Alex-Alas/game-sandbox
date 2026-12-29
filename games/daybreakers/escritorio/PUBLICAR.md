# Vender DRAWN APART en itch.io

Todo lo que se puede hacer sin una cuenta está hecho. Esto es lo que falta, en orden. Nada de aquí se publica solo.

## 1. La página

1. Crear el juego en itch.io: tipo **Downloadable**, precio mínimo a elección, visibilidad **Draft**.
2. Pegar los textos de abajo y subir una portada de 630×500 y de tres a cinco capturas. **Todavía no están hechas**: conviene sacarlas con los modelos nuevos de los personajes.
3. Marcar la casilla de contenido hecho con IA generativa: itch.io la pide.
4. Anotar la dirección (`cuenta/juego`) y el número del juego (sale en la dirección de la página de edición).

## 2. Subir las tres versiones

1. En itch.io, Settings → API keys: crear una llave. En GitHub, Settings → Secrets and variables → Actions: guardarla como secreto `BUTLER_API_KEY`.
2. Ahí mismo, en Variables: `ITCH` = `cuenta/juego`.
3. Subir el número en `package.json` (acá) y correr «DRAWN APART de escritorio» con **publicar**.

Quien instala con la app de itch.io recibe cada versión sola: no hace falta nada más.

## 3. La demo

- En itch.io, como un juego aparte de tipo **HTML**: `TIENDA=<página del juego> npm run demo`, comprimir el contenido de `sale/demo` y subirlo. Tamaño 1280×720, con botón de pantalla completa.
- En la dirección de siempre: poner en GitHub las variables `EDICION=demo` y `TIENDA=<página del juego>`. **Hasta que se haga, la web sigue siendo el juego completo y gratis.**
- GitHub Pages no admite sitios pensados para vender. `sale/demo` es una carpeta suelta que se puede subir a cualquier otro lado.
- Anuncios: `ANUNCIOS=h5:ca-pub-…` (Google H5 Games). Vacío, no hay. Falta la cuenta aprobada, el aviso de consentimiento para Europa y probarlo con una cuenta real. itch.io prefiere que no los haya.

## 4. La nube y las actualizaciones del zip (opcional)

Sin esto el juego guarda en el disco igual, y quien usa la app de itch.io se actualiza igual.

1. En itch.io, Settings → OAuth applications: crear una, con vuelta a `http://127.0.0.1/callback`. El Client ID va en `cliente` de `ajustes.json`.
2. Desplegar `../nube` (su `LEEME.md`) y poner su dirección en `nube`.
3. `npm run paquete -- llave`: crea la llave de firma y muestra la parte pública, que va en `llavePublica`. **Guardar `llave.pem` fuera de esta computadora y no subirla nunca.** Si se pierde, los zips vendidos dejan de actualizarse; si se filtra, otra persona puede mandarles código.
4. Con cada versión: `npm run paquete` y subir a R2 primero `<versión>.asar` y después `novedad.json`.
5. Si cambia algo de `src/` o la versión de Electron, eso no viaja en un paquete: subir `cascaron` en `ajustes.json` y publicar las tres versiones.

## Antes de cobrar

- **El repositorio es público**: cualquiera puede compilar el juego completo gratis. Para que comprarlo tenga sentido hay que pasar DRAWN APART a uno privado.
- **Avisos al abrir**: sin certificado, Windows muestra SmartScreen y macOS bloquea la primera vez (clic derecho → Abrir, o Ajustes → Privacidad y seguridad). Firmar para macOS cuesta 99 USD al año; para Windows hace falta un certificado aparte. Instalado desde la app de itch.io molesta menos.
- **macOS y Linux** se arman y se abren en GitHub, pero nadie los jugó todavía en una computadora de verdad.

## Textos

**Resumen:** Un roguelite de acción y movimiento donde cada mundo está dibujado con otro estilo, y mezclarlos es ilegal.

**Descripción:**

> HARDLINE, una pluma con corona, partió el mundo en reinos. En cada uno hay un tirano, un decreto y un solo estilo de dibujo permitido. A vos te dibujaron para romperlo.
>
> Corré por las paredes, deslizate, enganchate y cortá camino entre reinos antes de que se corte la señal de BACKTALK, la radio pirata que marca tu tiempo.
>
> - Cinco personajes que se juegan distinto, con dos armas cada uno.
> - Reinos con su propio trazo, su propia regla y un útil prestado que solo funciona ahí.
> - Partidas nuevas cada vez, jefes, jaulas para abrir y tiranos para derrocar.
> - De a dos por internet, con un código de cuatro letras.
> - Guardado en tu computadora y sin conexión obligatoria.
>
> En español. Teclado y ratón. La demo se juega gratis en el navegador.

**Etiquetas:** action-roguelike, fps, fast-paced, 3d, comics, co-op, singleplayer, movement-shooter

**Requisitos:** Windows 10, macOS 12 o Linux de 64 bits; 4 GB de memoria; gráfica integrada (va mejor con una dedicada); 400 MB.
