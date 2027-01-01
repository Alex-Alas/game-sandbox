# Los definitivos: cómo se cuentan y de dónde sale cada idea

Cinco escenas en tercera persona. La simulación lleva las fases (`src/sim/cine.ts`, tiempos en `N.cine`), el cuerpo las actúa (`src/render/actuacion.ts`), la cámara elige desde dónde (`src/render/planos.ts`) y `src/render/cinema.ts` lo junta. Para verlas: `node tools/definitivos.mjs <carpeta> [clase,…]` arma una hoja de cuadros; `__daybreakers.definitivo()` las dispara en el juego.

| Quién | Fases | Qué tiene que leerse |
|---|---|---|
| EDGEWISE | prepara · corta · guarda · **golpe** · sale | Se enrosca, desaparece, cruza a cada uno más rápido que al anterior. Guarda el sable de espaldas, en silencio, y recién ahí se abren todos los cortes. |
| FIREBRAND | prepara · suelta · enciende · vuela · **golpe** · rebota | Seis cohetes y el séptimo es quien los tiró. Vuela a donde se apunta, dobla con la mira y rebota al explotar. |
| CLOCKWISE | prepara · lanza · caza · **golpe** · vuelve · sale | Se enrosca como lanzador de disco. La cámara se va con la rueda: cada choque pesa más que el anterior. |
| LOOMINARY | prepara · cierra · quieto · **golpe** · sale | Una hebra entre las manos, un abanico de agujas a la espalda, y desde arriba una aguja sobre cada quien con su costura en el piso. Silencio, el puño, y caen todas. La sala no se tapa nunca: sin burbuja y sin hilos de colores (se probó y Alex no lo quiso). |
| WICKED | prepara · ronda · quieto · **golpe** · sale | La ronda enciende velas hasta donde llega, ni un metro más. Una llama marca a cada quien. Toma aire y sopla. |

## Reglas

1. **Anticipación larga, golpe corto, silencio en el medio.** El instante antes del golpe se calla la música y se apaga la luz; por eso después suena enorme.
2. **Un solo golpe grande por escena.** Detiene todo entre 0,42 y 0,55 s: es un remate, no un golpe común (que se queda en 0,05).
3. **Cuadros de impacto:** papel y tinta (0,12 s), el negativo con el color de quien pega (0,12 s), y vuelve el color con la imagen todavía detenida. Son dos cambios de luz por definitivo, por debajo de los tres por segundo que se consideran seguros. Se apagan con Destellos en 0 o con movimiento reducido, y «Velo» los cambia por un velo translúcido.
4. **Nada se dice.** Sin cartel, sin nombre del ataque y sin onomatopeya.
5. **Lo que se ve es lo que pega.** El borde de WICKED se mide con rayos contra la sala y es el mismo radio que usa el daño (`N.vela.sala`). Con la carga llena, ese borde se adelanta en el piso antes de usarlo.
6. **Los marcados son de quien actúa.** De a dos quedan casi quietos, con un rombo del color de esa persona, y nada más los lastima hasta el golpe.
7. **De a dos el juego no para.** `escala` queda en 1, el golpe solo detiene a quien actúa (`Cine.pausa`) y a la otra persona le cruza un cuadro de cómic (`PanelPareja.corte`) lejos de la mira.

## Qué se miró

Solo principios de puesta en escena: ningún dibujo, nombre, símbolo ni gesto ajeno. «Leída» es la página entera; «reseña» es lo que devolvió la búsqueda, sin abrir la página.

### Espacios que se cierran (LOOMINARY y WICKED)

| # | Referencia | Qué se tomó | Cómo se consultó |
|---|---|---|---|
| 1 | Unlimited Void | El mundo entero se reemplaza. Se probó en LOOMINARY y se sacó: queda la pausa antes del golpe | Leída: [ComicBook](https://comicbook.com/anime/news/jujutsu-kaisen-gojo-domain-expansion-anime-director-difficulties-explained/) |
| 2 | Malevolent Shrine | No encierra: se planta sobre el lugar real y tiene un radio. Es la base de WICKED | Leída: [Escapist](https://escapistmagazine.com/every-domain-expansion-in-jujutsu-kaisen-ranked) |
| 3 | Self-Embodiment of Perfection | Fondo negro y una estructura enorme que rodea a quien cayó adentro | Leída: [Escapist](https://escapistmagazine.com/every-domain-expansion-in-jujutsu-kaisen-ranked) |
| 4 | Coffin of the Iron Mountain | El recinto mismo es la amenaza | Leída: [CBR](https://www.cbr.com/jujutsu-kaisen-every-domain-expansion-revealed-so-far-and-their-users/) |
| 5 | Horizon of the Captivating Skandha | Un lugar calmo vuelve más duro el golpe | Leída: [Screen Rant](https://screenrant.com/jujutsu-kaisen-strongest-domain-expansions/) |
| 6 | Chimera Shadow Garden | La amenaza se dibuja en el piso: la costura que se cierra | Reseña: [Sportskeeda](https://sportskeeda.com/anime/chimera-shadow-garden-fushiguro-megumi-s-domain-expansion-jujutsu-kaisen-far) |
| 7 | Time Cell Moon Palace | La animación por cuadros contada como regla del lugar | Leída: [CriticalHits](https://criticalhits.com.br/anime/todas-expansoes-de-dominio-jujutsu-kaisen/) |
| 8 | Graveyard Domain | Cuenta regresiva con algo que cuelga y cae encima: las agujas | Leída: [Epicstream](https://epicstream.com/article/jujutsu-kaisen-every-domain-expansion-ranked) |
| 9 | Deadly Sentencing | Una forma grande detrás ordena el cuadro: el abanico | Leída: [Screen Rant](https://screenrant.com/jujutsu-kaisen-strongest-domain-expansions/) |
| 10 | Idle Death Gamble | El recinto lleva el oficio de quien lo abre | Reseña: [Beebom](https://beebom.com/jujutsu-kaisen-kinji-hakari/amp/) |
| 11 | Authentic Mutual Love | Objetos repetidos hasta el horizonte y nudos en el cielo | Reseña: [otakusnotes](https://otakusnotes.com/yutas-domain-expansion-authentic-mutual-love-explained/) |
| 12 | Womb Profusion | Una figura gigante detrás, sin pared que la encierre | Reseña: [Sportskeeda](https://sportskeeda.com/anime/how-kenjaku-s-domain-work-womb-profusion-jujutsu-kaisen-explained) |
| 13 | Choque de dos recintos | El borde se lee de afuera y de adentro | Reseña: [The Mary Sue](https://themarysue.com/?p=824387) |
| 14 | Visto desde afuera, una esfera negra suspendida | Se probó y se sacó con la burbuja | Leída: [Epicstream](https://epicstream.com/article/jujutsu-kaisen-every-domain-expansion-ranked) |

### Cómo se dirige y cómo pega

| # | Referencia | Qué se tomó | Cómo se consultó |
|---|---|---|---|
| 15 | Entrevista al director, en /Film | Cada recinto tiene su paleta, opuesta a la de los demás | Leída: [/Film](https://slashfilm.com/1038212/some-serious-thought-went-into-animating-jujutsu-kaisens-domain-expansions) |
| 16 | Episodio 41, reseña | Casi sin color, un solo tono vivo, y el silencio después | Leída: [Anime Corner](https://animecorner.me/jujutsu-kaisen-season-2-just-delivered-the-best-action-episode-of-the-year/) |
| 17 | Episodio 41, resumen | Termina en un cráter sin color: el plano vacío también pega | Leída: [Ready Steady Cut](https://readysteadycut.com/2023/11/16/jujutsu-kaisen-season-2-episode-17-recap) |
| 18 | Episodio 13 | La cámara queda adentro de la mano que atrapa | Reseña: [Anime News Network](https://animenewsnetwork.com/review/jujutsu-kaisen/episode-13/.167884) |
| 19 | Tambores que se cortan justo antes | El silencio del tiempo `quieto` | Reseña: [Anime Corner](https://animecorner.me/?p=106282) |
| 20 | Cursed Clash | En un juego el recinto cambia todo el campo y se puede cortar | Reseña: [Bandai Namco](https://en.bandainamcoent.eu/jujutsu-kaisen/jujutsu-kaisen-cursed-clash) |
| 21 | Qué es un cuadro de impacto | Alto contraste por una fracción de segundo | Reseña: [Know Your Meme](https://knowyourmeme.com/memes/cultures/impact-frames) |
| 22 | Sakurai sobre el golpe detenido | Se detienen las dos partes, más cuanto más fuerte, con un tope | Leída: [Source Gaming](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/) |
| 23 | Jason de Heras | Lo que vuelve especial a un súper es la cámara más el golpe detenido | Leída: [hilo](https://threadreaderapp.com/thread/1385104062157254660) |
| 24 | Persona 5, ataque total | Cada quien tiene su remate; el cuadro se corta en diagonal | Leída: [The Outerhaven](https://www.theouterhaven.net/2016/08/going-all-out-an-keeping-it-stylish-in-persona-5/) |
| 25 | Atlus sobre su interfaz | Un color dueño por cuadro | Reseña: [Siliconera](https://www.siliconera.com/atlus-reveals-design-secrets-behind-persona-5s-distinctive-ui/) |
| 26 | Guía de efectos de League of Legends | El dibujo del área coincide con el área | Reseña: [PDF](https://nexus.leagueoflegends.com/wp-content/uploads/2017/10/VFX_Styleguide_final_public_hidpjqwx7lqyx0pjj3ss.pdf) |
| 27 | Avisar un ataque | Se avisa con pose, sonido y efecto a la vez | Reseña: [Game Developer](https://gamedeveloper.com/design/enemy-attacks-and-telegraphing) |
| 28 | Pautas de fotosensibilidad de Xbox | No más de tres destellos por segundo | Leída: [Microsoft](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118) |
