# Simuladores y retos

Componentes interactivos para las prácticas (`src/content/docs/semanaNN/practica.mdx`).
Sin frameworks: cada uno es un custom element con `<script>` de Astro, dibujado en SVG
y con los colores del tema de Starlight (claro/oscuro).

## Piezas

| Archivo | Qué es |
|---|---|
| `format.ts` | `formatNumber` (coma decimal), `formatAngle`, `formatValue`, `withUnit`, `parseDecimal` (acepta coma o punto). Sin DOM. |
| `stage.ts` | `Stage`: transformación mundo (m) → pantalla (px) con escala 1:1, cuadrícula y ejes, `arcPath` (parábola exacta); `svgEl`, `setAttrs`, `show`, `setArrow`. Solo cliente. |
| `sim.css` | Estilos comunes: panel `.psim`, lienzo, botones, campos y el marco de retos (`.chal-*`, rastros `.chal-ghost`, marcas `.chal-hit-mark` / `.chal-miss-mark`). |
| `challenge-base.ts` | `ChallengeBase`: lógica común de los retos (lectura y validación, intentos, registro, mensajes, estrellas, soluciones múltiples, reinicio, redimensionado, `runTimeline`). Solo cliente. |
| `ChallengeFrame.astro` | Marcado común de un reto: título y marcador, escenario (slot), datos, campos, veredicto y registro. |
| `ProjectileSim.astro` + `projectile.ts` | Simulador libre de tiro parabólico (semana 5). |
| `ProjectileChallenge.astro` + `projectile-challenge.ts` | Retos de puntería (semana 5). **Implementación de referencia de un reto.** |

## Retos por semana

Cada reto es un componente `<Tema>Challenge.astro` con sus reglas en `<tema>.ts`.

| Semana | Ejercicio | Componente | Incógnita → respuesta |
|---|---|---|---|
| 1 | 10 · Rumbo al aeropuerto | `FlightChallenge` (`flight.ts`) | rumbo θ → 15,2° al oeste del norte |
| 2 | 9 · La puerta pesada | `DoorChallenge` (`door.ts`) | fuerza mínima → 34,2 N |
| 3 | 6 · La parada exacta | `BusChallenge` (`bus.ts`) | tiempo de crucero → 14,9 s |
| 4 | 8 · A la par en el peaje | `PursuitChallenge` (`pursuit.ts`) | aceleración de la moto → 2,84 m/s² |
| 5 | 7–9 · Tiro libre, hoyo en uno, bala humana | `ProjectileChallenge` (`projectile-challenge.ts`) | v₀ y/o α |
| 6 | 8 · El carrito a la caja | `CartPushChallenge` (`cart-push.ts`) | empuje → 14,6 N |
| 7 | 9 · El tobogán seguro | `TobogganChallenge` (`toboggan.ts`) | μk → 0,391 |
| 8 | 11 · El rizo | `LoopChallenge` (`loop.ts`) | rapidez mínima → 2,71 m/s |
| 9 | 9 · El lanzador de pinball | `PinballChallenge` (`pinball.ts`) | compresión → 5,90 cm |
| 10 | 9 · El empujón que se debilita | `PushChallenge` (`push.ts`) | distancia de empuje → 1,20 m |
| 11 | 9 · Acople en el riel de aire | `AirTrackChallenge` (`air-track.ts`) | rapidez de A → 1,13 m/s |
| 12 | 9 · La ruleta de premios | `PrizeWheelChallenge` (`prize-wheel.ts`) | \|α\| → 1,39 rad/s² |
| 13 | 8 · La polea con masa | `PulleyEnergyChallenge` (`pulley-energy.ts`) | masa de la caja → 1,11 kg |
| 14 | 9 · Empate en la rodadura | `RollingRaceChallenge` (`rolling-race.ts`) | altura del aro → 1,86 m |
| 15 | 8 · ¿Hasta dónde camina Throcky? | `PlankWalkChallenge` (`plank-walk.ts`) | distancia al centro → 1,48 m |
| 16 | 9 · Subirse al carrusel | `CarouselChallenge` (`carousel.ts`) | rapidez de la niña → 2,59 m/s |

## Cómo funciona un reto

El estudiante **calcula** la incógnita, la escribe y presiona *Probar*: la escena anima el
intento y dice si acertó o, si no, **por cuánto** falló ("se quedó corto por 0,19 m").
No hay deslizadores ni respuesta prevista en pantalla: la idea es calcular, no tantear.
Cada intento queda en el registro; al acertar se dan estrellas según los fallos.

## Crear un reto nuevo

1. **Física y reglas** en `src/components/sim/<tema>.ts`, sin DOM:
   - función `evaluate…(values, config) → { hit, detail, … }` (`detail`: frase en minúscula,
     sin punto final, con la magnitud del error y su sentido);
   - función con la solución exacta (para pruebas y para escribir la solución del ejercicio).
2. **Componente** `src/components/sim/<Tema>Challenge.astro`:
   - frontmatter: props del escenario → `config` serializable, `inputs` (`ChallengeInput[]`),
     `givens` (datos formateados con `formatNumber`), y
     `<ChallengeFrame tag="<tema>-challenge" …><svg class="psim-svg" …>…</svg></ChallengeFrame>`;
   - `<style is:global>` con clases propias prefijadas y bajo el selector de la etiqueta
     (`<tema>-challenge .xyz-…`); colores solo con variables `--sl-color-*`;
   - `<script>`: `class … extends ChallengeBase<Config, Outcome>` con los ganchos
     `setup`, `layout(width)`, `evaluate`, `play(values, outcome, done)` y, si hacen falta,
     `preview`, `afterAttempt`, `onRestart`, `sameSolution`; y
     `if (!customElements.get(tag)) customElements.define(tag, Clase)`.
3. **Ejercicio** nuevo al final de la práctica de la semana: `<Aside type="note" icon="pencil"
   title="Ejercicio N — 🎯 Reto: …">` con enunciado, el componente y la solución completa en
   `<details><summary>Ver solución</summary>…</details>`, como el resto del archivo.

## Convenciones

- Español; coma decimal en todo lo que ve el estudiante; `g = 9,8 m/s²` salvo que el
  problema diga otra cosa. En MDX, la matemática sigue el estilo del archivo (`$$…$$`) y la
  coma decimal se escribe `{,}` (`16{,}0`): con una coma sola, KaTeX muestra "16, 0".
- **Tolerancias:** una respuesta bien calculada con 3 cifras significativas debe acertar;
  una aproximación gruesa (2 cifras mal redondeadas, o ±1 unidad en la última cifra
  relevante) debe fallar. Justifica la tolerancia con algo físico del escenario
  (ancho del aro, de la zona, de la red…) y dila en el enunciado.
- Escala 1:1 en escenas espaciales (`Stage`) para que los ángulos se vean reales.
- Animación en tiempo real (o acelerada con `speed` si el fenómeno dura mucho);
  `runTimeline` respeta "reducir movimiento".
- Diseño adaptable: el contenedor `.psim` es un *container* (`@container`), no uses
  `@media` para el ancho del simulador.
- No modifiques las piezas compartidas para un reto concreto; si falta algo general,
  agrégalo de forma retrocompatible.
- Decide el acierto con el mismo valor redondeado que se muestra, para que el mensaje
  nunca contradiga la tolerancia del enunciado.
- `layout` y `preview` pueden ejecutarse a mitad de una animación (p. ej., al aparecer una
  barra de desplazamiento): la escena debe guardar su propio estado dibujado.
- SVG: una propiedad CSS `text-anchor` anula el atributo `text-anchor`. Si el script fija
  la alineación de una etiqueta, no la pongas también en la clase.

## Verificación

- `pnpm lint` y `pnpm typecheck` (el `<script>` de los `.astro` lo revisa `pnpm astro check`).
- Probar las reglas con Node (las importaciones sin extensión requieren copiar los `.ts`
  y reescribirlas a `./x.ts`): respuesta exacta y con 3 cifras aciertan; valores cercanos
  fallan con un mensaje útil.
- Jugar el reto en el navegador (fallo, acierto, entrada inválida, reinicio), sin errores en
  consola, en tema claro y oscuro y a 390 px de ancho.
