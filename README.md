# FG1 — Física General I

[![Sitio en producción](https://img.shields.io/badge/sitio-fg1--astro.vercel.app-black?style=flat-square&logo=vercel)](https://fg1-astro.vercel.app/)

Un sitio web de curso universitario, rápido como una landing page.

Estudiantes acceden al plan semanal, evaluaciones, horarios de atención y lecturas desde cualquier dispositivo, incluso sin internet. Profesores pueden adaptarlo como plantilla para sus propios cursos.

## Secciones

| Ruta | Sistema | Qué encontrás |
|---|---|---|
| `/` | Astro | Dashboard con la semana actual, stats de evaluaciones y acceso rápido a cada sección |
| `/weekly/{n}` | Astro | Plan detallado de la semana n: objetivos, contenidos, materiales, actividades (getStaticPaths) |
| `/weekly/` | Astro | Redirección 302 → `/weekly/{maxCurrentWeek}` |
| `/planner` | Astro | Calendario de evaluaciones con filtros (todas, hoy, próximas) |
| `/schedule` | Astro | Horarios de atención estudiantil — filtrá por docente, modalidad o día |
| `/documentos/` | Astro | Índice navegable de lecturas por semana (ShellLayout) |
| `/semana-N/{lectura|practica|solucion}/` | Starlight | Lecturas, prácticas y soluciones académicas con fórmulas KaTeX, ejercicios interactivos |
| `/offline` | Astro | Página offline personalizada con estilos inline autónomos |
| `/404` | Astro | Página no encontrada personalizada con variantes dark/light y navegación |
| `/course-status.json` | Astro | Semana y semestre con que se construyó el sitio (lo usa el rebuild automático) |

## Características

- **Sin recarga de página** — View Transitions en ShellLayout (`<ViewTransitions />`): navegación instantánea con `transition:animate="morph"` en wrappers de contenido. Elementos estáticos (`#sidebar-toggle`, barra móvil) con `transition:persist`. Starlight no se ve afectado (ruteo propio)
- **Instalable como PWA** — Service worker custom (`src/sw.ts`, Workbox `injectManifest`), manifiesto, iconos maskables. Offline fallback con 3 niveles: precache → network → `/offline` → 503
- **Modo oscuro/claro** — Persiste en `localStorage`, sin flash al cargar. Script `is:inline` en ShellLayout lee preferencia antes de renderizar
- **Responsive** — Sidebar colapsable en desktop, menú drawer en mobile. Banner offline en todos los tamaños
- **Filtros en cliente** — Horarios (CustomEvent + data-attributes) y evaluaciones (inline JS) se filtran al instante sin recargar
- **100% estático** — HTML prerenderizado, cero JavaScript en carga inicial (solo scripts inline críticos)
- **Ejercicios interactivos** — Web Components nativos (MultipleChoice, Exercise) con validación instantánea, feedback visual y animations
- **Matemáticas renderizadas** — KaTeX 0.18.1 (única versión forzada en `package.json` con overrides), soporte para inline (`$...$`) y display (`$$...$$`), macros estándar
- **Offline/Online banner** — Integración personalizada `offline-banner.ts` con transiciones suaves (5s offline, 2.5s online)
- **SEO optimizado** — Sitemap, robots.txt, OpenGraph, Twitter Cards, Schema.org JSON-LD. Descripción mejorada en `src/content/docs/index.md`
- **Seguridad** — Headers CSP, X-Frame-Options, X-XSS-Protection via middleware. Meta tags adicionales en ShellLayout (referrer, permissions-policy)

## Componentes principales

### Componentes Astro (reutilizables)

| Componente | Funcionalidad |
|---|---|
| `ShellLayout.astro` | Layout único de Astro pages: sidebar, footer, `<ViewTransitions />`, theme script, SW registration |
| `Sidebar.astro` | Navegación lateral con iconos, colapso desktop, drawer mobile, delegación de eventos VT-safe |
| `WeekTimeline.astro` | Línea de tiempo semanal con navegación entre semanas (VT-enabled via `<a>` links) |
| `WeekItem.astro` | Ítem individual de timeline, sem bloqueadas con `aria-disabled="true"` + `pointer-events-none` |
| `WeekNavigation.astro` | Botones anterior/siguiente semana (VT-enabled via `<a>` links) |
| `ScheduleTable.astro` | Tabla de horarios con `data-instructor`, `data-modalidad`, `data-dia` para filtrado cliente |
| `ScheduleFilters.astro` | Pills de filtro (modalidad/día) con `rounded-l-lg`/`rounded-r-lg` en extremos |
| `ExamCard.astro` | Tarjeta de evaluación con links dinámicos desde `exams.json` array `links[]` |
| `ExamStats.astro` | Estadísticas de evaluaciones (upcoming/today) calculadas desde datos |
| `Filters.astro` | Filtros de planner con pill animada (CSS transitions) |
| `LinkCard.astro` | Tarjeta de enlace a recursos (`variant: default | evaluation`) |
| `Section.astro` | Contenedor de sección con iconos dinámicos por título |
| `ObjectivesList.astro` | Lista de objetivos de aprendizaje |
| `ContentList.astro` | Lista de contenidos de la semana |
| `PageHeader.astro` | Encabezado reutilizable (título + subtítulo) |
| `NavCard.astro` | Tarjeta de navegación del dashboard (href, icon, title, description, color) |
| `Footer.astro` | Pie de página con datos del curso (`variant: minimal | full`) |

### Componentes educativos

| Componente | Tipo | Funcionalidad |
|---|---|---|
| `MultipleChoice.astro` | Web Component nativo | Preguntas de selección múltiple con validación instantánea, feedback visual (correct/wrong), animations CSS (`tada`, `nope`), `data-isCorrect` en input radio |
| `Option.astro` | Componente Astro | Opción individual para `<MultipleChoice>` con template de feedback opcional |
| `Exercise.astro` | Web Component nativo | Ejercicios interactivos con hints y soluciones desplegables |
| `ExerciseHint.astro` | Componente Astro | Hint/pista para ejercicios |
| `ExerciseBlock.astro` | Componente Astro | Bloque contenedor de ejercicios |
| `Box.astro` | Componente Astro | Contenedores reutilizables (`icon: question-mark | check-list`) con iconos dinámicos |
| `PreCheck.astro` | Componente Astro | Lista de objetivos de pre-evaluación antes de cada lectura |

### Componentes Starlight/MDX

| Componente | Funcionalidad |
|---|---|
| `KaTeXStyles.astro` | Estilos optimizados para fórmulas matemáticas KaTeX 0.18.1 |
| `SistemaCartesiano.astro` | Diagrama interactivo del sistema de coordenadas rectangulares |
| `SistemaPolar.astro` | Diagrama interactivo del sistema de coordenadas polares |

## Stack técnico

| Capa | Tecnología |
|---|---|
| **Framework** | [Astro 7.1](https://astro.build) (static output, server-side rendering) |
| **UI/Componentes** | Componentes `.astro` + JavaScript vanilla (no frameworks cliente) |
| **Estilos** | [TailwindCSS 3.4](https://tailwindcss.com) (dark mode vía clase) |
| **Documentación académica** | [Starlight 0.41](https://starlight.astro.build) (lecturas, prácticas, soluciones) |
| **Matemáticas** | [KaTeX 0.18.1](https://katex.org) (remark-math + rehype-katex) |
| **PWA** | `@vite-pwa/astro` + Workbox 7 (modo injectManifest, SW custom en src/sw.ts) |
| **Iconos** | [astro-icon](https://github.com/natemoo-re/astro-icon) + Lucide |
| **Interactividad** | Web Components nativos (MultipleChoice, Exercise) + CustomEvents |
| **Fuentes** | Inter (autohosteada con `@fontsource/inter`) |
| **Imágenes** | Astro Image + Sharp (optimización WebP/AVIF) |
| **Build** | Vite 6 + pnpm 8.15.8 |
| **Deploy** | Vercel (static hosting) |
| **SEO** | Sitemap, robots.txt, OpenGraph, Schema.org JSON-LD |
| **Calidad** | TypeScript 5.7, ESLint 9 (flat config), Biome 2.5 |

## Arquitectura

### Sistema dual de renderizado

El sitio combina dos sistemas de renderizado independientes bajo el mismo dominio:

| Sistema | Layout | View Transitions | SW precache | Rutas |
|---|---|---|---|---|
| **Astro pages** | ShellLayout.astro | Sí | Sí | `/`, `/weekly/*`, `/planner`, `/schedule`, `/documentos/` (índice) |
| **Starlight docs** | Starlight (propio) | No | Sí | `/semana-N/{lectura|practica|solucion}/` |

**Interacciones entre sistemas:**
- Navegar desde ShellLayout → Starlight: VT intercepta, hace `fetch()`, SW responde desde precache (trailing slash normalizado) o red → Starlight renderiza su layout
- Navegar desde Starlight → ShellLayout: full page load (Starlight no tiene VT). Scripts se re-inicializan
- Navegar dentro de ShellLayout: VT + SW precache (instantáneo)
- Navegar dentro de Starlight: Starlight maneja internamente, sin VT ni SW

### Componentes educativos

| Componente | Tipo | Funcionalidad |
|---|---|---|
| `MultipleChoice.astro` | Web Component nativo | Preguntas de selección múltiple con validación instantánea, feedback visual (correct/wrong), animations |
| `Exercise.astro` | Web Component nativo | Ejercicios interactivos con hints y soluciones desplegables |
| `Box.astro` | Componente Astro | Contenedores reutilizables (question-mark, check-list) con iconos dinámicos |
| `PreCheck.astro` | Componente Astro | Lista de objetivos de pre-evaluación antes de cada lectura |
| `KaTeXStyles.astro` | Componente Astro | Estilos optimizados para fórmulas matemáticas (única versión 0.18.1) |

### Librería de librerías

```
src/lib/
├── shared/
│   ├── config.ts            # Configuración centralizada (curso, temas, breakpoints)
│   ├── academic-calendar.ts # Semana del curso según el calendario del TEC
│   ├── tec-calendar.json    # Calendario del TEC guardado (pnpm calendar:sync)
│   ├── theme.ts             # Utilidades de tema dark/light (vanilla JS)
│   ├── media.ts             # Detección mobile
│   └── index.ts             # Barrel export
├── weekly/
│   └── weeks.ts             # Tipos + loadWeeksData() (getCollection desde content/weeks/) + COURSE_CONFIG
├── planner/
│   ├── index.ts             # Lógica de planner (Exam, ExamLink, getExams, getStats, filterExams)
│   └── exams.json           # Datos de evaluaciones con array links[]
├── schedule.ts              # Lógica de horarios (formatLocation, filterInstructors)
├── schedule-filter.client.ts # Filtrado cliente de horarios (CustomEvent + data-attributes)
├── instructors.ts           # Datos de instructores (tipos en src/types.ts)
├── types.ts                 # Tipos compartidos: Attention, Instructor
└── remark-mdx-math-brace-fix.mjs # Plugin MDX para corregir sintaxis KaTeX en brace expressions
```

### Integraciones Astro personalizadas

| Integración | Funcionalidad |
|---|---|
| `offline-banner.ts` | Banner de conexión online/offline con transiciones suaves (5s offline, 2.5s online) |
| `remark-mdx-math-brace-fix.mjs` | Plugin MDX para corregir sintaxis KaTeX en brace expressions (math mode en JSX) |

### Service Worker (PWA) - src/sw.ts

- **Modo**: `injectManifest` (vs `generateSW`). SW custom en `src/sw.ts`.
- **Registro**: `<script is:inline>` en `ShellLayout.astro` — necesario `is:inline` para evitar tree-shaking en producción.
- **Estrategia**: Precache → Network → Offline fallback (`/offline`) → 503
- **Normalización de trailing slashes**: SW normaliza antes de `matchPrecache()` (resuelve incompatibilidad Workbox/Starlight)
- **Trailing slash normalization**: `src/sw.ts` normaliza trailing slashes antes de buscar en precache (`matchPrecache(pathname.replace(/\/$/, '') || '/')`)
- **404 exclusion**: Filtra `self.__WB_MANIFEST` en `src/sw.ts` antes de `precache()` — Workbox rechaza respuestas non-2xx
- **setDefaultHandler vs NavigationRoute**: `setDefaultHandler` reemplazó `NavigationRoute` para atrapar todos los modos de request (incluyendo VT `fetch()` con `mode: 'same-origin'`)

### Content Collections

- **Semanas**: `src/content/weeks/semana-N.json` (N = 1..16). Schema Zod en `src/content/config.ts`.
  - Cargar con `await loadWeeksData()` (usa `getCollection('weeks')`) → retorna `Record<number, WeekData>`.
  - Async, requiere `await` en frontmatter de páginas/componentes.
  - Referencias a docs: `url: "./../semana-0N/lectura/"` (formato por semana)
- **Lecturas**: Starlight docs en `src/content/docs/`. Schema via `docsSchema()`.
  - Estructura: `docs/semana-0N/{lectura|practica|solucion}.mdx` + `index.md` por semana
  - Cada semana tiene `week: N` en frontmatter para agrupación
  - Soporta KaTeX, múltiples componentes (Box, PreCheck, MultipleChoice, Exercise)

### Filtros cliente

- **Schedule**: `src/lib/schedule-filter.client.ts` — `document.dispatchEvent(new CustomEvent("filter-change"))` → cards tienen `data-instructor`, `data-modalidad`, `data-dia`
- **Planner**: Inline en `planner/index.astro` — filter buttons con `data-filter`, pill animada. Cards tienen `data-date`

### Offline/Online Banner

`src/integrations/offline-banner.ts` — Astro integration que inyecta un script inline en todas las páginas vía `injectScript('head-inline')`. Crea un `<div>` fixed en `top:0` con `z-index:9999` y transiciones CSS.

| Transición | Texto | Color | Comportamiento |
|---|---|---|---|
| Online → Offline | "Sin conexión — algunos contenidos pueden no estar disponibles" | Ámbar (`#fef3cd`) | Aparece, se desvanece tras 5s |
| Offline → Online | "Conectado" | Verde (`#d4edda`) | Aparece, sube tras 2.5s |

Usa un flag `r` (previous state, inicializado en `null`) para detectar transiciones reales vs carga inicial. Se re-ejecuta en `astro:after-swap` para VT.

## Desarrollo

```bash
pnpm install
pnpm dev            # http://localhost:4321
pnpm build          # Build → dist/
pnpm preview        # Preview del build
pnpm test           # Vitest
pnpm lint           # ESLint
pnpm typecheck      # tsc --noEmit
pnpm calendar:sync  # Actualiza el calendario del TEC (ver Calendario académico automático)
```

## Deploy

Producción: **[https://fg1-astro.vercel.app/](https://fg1-astro.vercel.app/)**

```bash
git push origin main   # Vercel deploy automático
```

Además del deploy por push, el sitio se reconstruye solo cuando cambia la semana del curso (ver [Calendario académico automático](#calendario-académico-automático)).

## Calendario académico automático

La semana disponible y el nombre del semestre no se editan a mano: se calculan en cada build a partir del [calendario institucional del TEC](https://www.tec.ac.cr/calendario-institucional), con la fecha de Costa Rica.

| Momento | Semanas disponibles en `/weekly/` | Semestre que se muestra |
|---|---|---|
| Primer día lectivo de un semestre | Solo la 1 (el sitio "se reinicia") | El semestre que empieza |
| Cada lunes lectivo | Una más (2, 3, … 16) | El semestre en curso |
| Semana Santa (vacaciones) | No avanza: sigue la última semana lectiva | El semestre en curso |
| Entre semestres (finales, vacaciones) | Las 16 | El semestre que terminó |

Las lecturas y prácticas de Starlight (`/semanaNN/…`) no se bloquean: siempre están las 16.

### Configuración inicial (una sola vez)

Como el sitio es estático, la semana queda fija en cada build. Para que avance sin hacer commits, un workflow de GitHub Actions revisa el sitio cada noche y le pide a Vercel que lo reconstruya cuando corresponde. Hace falta conectarlos:

1. **Crear el Deploy Hook en Vercel.** En el proyecto: **Settings → Git → Deploy Hooks**. Poné un nombre (por ejemplo `semana-actual`), elegí la rama `main` y tocá **Create Hook**. Copiá la URL que aparece.
   > Esa URL funciona como una contraseña: cualquiera que la tenga puede disparar deploys. No la pongas en el código ni en issues.
2. **Guardarla como secreto en GitHub.** En el repositorio: **Settings → Secrets and variables → Actions → New repository secret**.
   - Name: `VERCEL_DEPLOY_HOOK_URL`
   - Secret: la URL del paso 1
3. **Revisar el comando de build en Vercel.** En **Settings → Build and Deployment**, el *Build Command* debe quedar con el valor por defecto (usa `pnpm build`, que primero sincroniza el calendario). Si está sobrescrito con `astro build`, el sitio funciona igual pero no descarga calendarios nuevos: usa solo el que está en el repo.
4. **Verificar que GitHub Actions esté habilitado** en **Settings → Actions → General**. El workflow pide sus propios permisos (`actions: write`, `contents: read`); no hace falta cambiar los permisos por defecto.
5. **Hacer merge a `main`.** GitHub solo ejecuta workflows programados desde la rama por defecto.
6. **Probarlo.** En **Actions → Semana actual → Run workflow**. Una ejecución manual siempre reconstruye el sitio. Deberías ver un deploy nuevo en Vercel y, al terminar, el estado publicado en <https://fg1-astro.vercel.app/course-status.json>:

   ```json
   {
     "builtOn": "2027-02-20",
     "semester": { "id": "2027-I", "label": "I semestre 2027", "start": "2027-02-15", "end": "2027-06-12" },
     "phase": "lectivo",
     "lessonWeek": 1,
     "maxCurrentWeek": 1,
     "nextChange": "2027-02-22"
   }
   ```

   `nextChange` es el día en que el workflow va a reconstruir el sitio la próxima vez (el lunes siguiente, el día después del fin de lecciones o el inicio del próximo semestre).

### Cómo funciona

| Pieza | Qué hace |
|---|---|
| `scripts/sync-tec-calendar.mjs` | Lee las páginas del calendario del TEC (año anterior, actual y siguiente): periodo lectivo, semanas lectivas, fin de evaluaciones y Semana Santa. Escribe `tec-calendar.json` solo si algo cambió. |
| `src/lib/shared/tec-calendar.json` | Copia guardada del calendario. Si el TEC no responde durante el build, se usa esta. |
| `src/lib/shared/academic-calendar.ts` | Calcula la semana del curso para una fecha (`courseStatus`). |
| `src/lib/shared/config.ts` | Expone `COURSE_STATUS` y llena `COURSE_CONFIG.maxCurrentWeek` y `COURSE_CONFIG.semester`. |
| `src/pages/course-status.json.ts` | Publica `/course-status.json` con el estado del último build. |
| `.github/workflows/semana-actual.yml` | Todos los días a las 00:20 (hora de Costa Rica) compara la fecha con `nextChange` y, si ya llegó, llama al Deploy Hook. |

### Comandos

```bash
pnpm calendar:sync                              # actualiza tec-calendar.json desde tec.ac.cr
node scripts/sync-tec-calendar.mjs --check      # solo muestra lo que leyó; no escribe nada
COURSE_TODAY=2027-02-20 pnpm dev                # simula otra fecha (bash)
```

En PowerShell, la fecha simulada se pone así: `$env:COURSE_TODAY = '2027-02-20'; pnpm dev`. Para cambiarla hay que reiniciar el servidor de desarrollo.

### Mantenimiento

- **Calendario de un año nuevo.** Cuando el TEC publica el calendario del año siguiente, el próximo build lo toma solo. Conviene correr `pnpm calendar:sync` y hacer commit de `tec-calendar.json` para que la copia guardada también lo tenga.
- **Si el TEC cambia el formato de sus páginas**, el build no falla: muestra `[calendario TEC] ⚠ …` en el log de Vercel y usa la copia guardada. Se puede corregir el script o agregar el semestre a mano en `tec-calendar.json`:

  ```json
  {
    "id": "2026-I",
    "label": "I semestre 2026",
    "start": "2026-02-16",
    "end": "2026-06-13",
    "lessonWeeks": 16,
    "breaks": [{ "name": "Semana Santa", "start": "2026-03-30", "end": "2026-04-01" }],
    "finalsEnd": "2026-07-02",
    "source": "https://www.tec.ac.cr/semestre-verano"
  }
  ```

  `start` y `end` son el primer y el último día de lecciones; cada entrada de `breaks` es una semana de vacaciones que no cuenta como semana lectiva.
- **Si el workflow falla con "Falta el secreto VERCEL_DEPLOY_HOOK_URL"**, revisá el paso 2.
- **Si el workflow aparece desactivado.** GitHub desactiva los workflows programados después de 60 días sin actividad en el repositorio. El workflow intenta mantenerse activo solo, pero si pasa, se reactiva en **Actions → Semana actual → Enable workflow**.
- **Evaluaciones y horarios siguen siendo manuales.** `src/lib/planner/exams.json` y los horarios hay que actualizarlos cada semestre. Desde el primer día lectivo esas páginas ya muestran el nombre del semestre nuevo.
- **Quien tiene la PWA instalada** puede ver la semana anterior la primera vez que la abre después de un rebuild; se actualiza en la siguiente navegación.

## Documentación del proyecto

- [Estructura del proyecto](./PROJECT_STRUCTURE.md)
- [Convenciones de desarrollo](./AGENTS.md)
- [Documentación de la migración](./MIGRATION_DOCUMENTATION.md)

## Licencia

| Componente | Licencia |
|---|---|
| Código fuente (componentes, layouts, lib, config) | [MIT](./LICENSE) |
| Contenido educativo (lecturas, planes semanales, exámenes, PDFs) | [CC BY-SA 4.0](./LICENSE-content) |

---

**Legacy**: [fg1 (React SPA)](https://github.com/glacy/fg1) · **Actual**: fg1-astro
