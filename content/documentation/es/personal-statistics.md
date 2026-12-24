---
{
  "id": "personal-statistics",
  "locale": "es",
  "title": "Estadísticas personales",
  "shareHighlights": [
    {
      "text": "Estadísticas",
      "tone": "sage",
      "icon": "chart"
    }
  ],
  "summary": "Encuentra tus estadísticas en tu perfil de minddy, compara trabajo completado y mediciones de tiempo dentro de su alcance real e interpreta datos escasos o modificados.",
  "topic": "Planificar y encontrar trabajo",
  "type": "explanation",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W18"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 14,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-22",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop"
    ],
    "evidence": [
      "components/stats/profile-statistics.tsx",
      "components/settings/account-profile-section.tsx",
      "components/settings/account-settings-page.tsx",
      "components/stats/effort-durations.tsx",
      "content/knowledge/productivity.md",
      "lib/stats-derive.ts",
      "lib/server/stats.ts",
      "supabase/migrations/20270107070000_history_encryption.sql",
      "supabase/migrations/20270107720000_project_content_encryption.sql",
      "supabase/migrations/20270109200067_stats_distinct_year.sql",
      "lib/settings-sections.ts",
      "components/app-sidebar.tsx",
      "app/(app)/statistics/page.tsx",
      "components/stats/stats-hero.tsx"
    ]
  },
  "review": {
    "revision": 14,
    "fact": "agent:claude-code (December UI refinements: figure personal-statistics-workflow recaptured: statistics cards are gray without a border, and its caption follows the demo account's current count of created issues; text unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 1 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected es catalog; no behavior change, no new captures); agent:claude-code (it/es catalog review recapture of personal-statistics-steps on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the activity grid description to state that its rows follow the First day of the week preference, and added a pointer to project statistics in project settings; no browser walkthrough; figures not reviewed in this pass); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1023: estimated effort durations in the time-by-effort paragraph, source audit against lib/stats-derive.ts, lib/server/stats.ts and components/stats/effort-durations.tsx; no browser walkthrough; no figure shows this section; existing figures kept, not recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es translation of the MIN-1023 passage with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "personal-cycle",
    "objectives",
    "ai-settings-and-usage"
  ],
  "aliases": [],
  "tags": [
    "Leer tus estadísticas personales de trabajo"
  ],
  "figures": [
    {
      "id": "personal-statistics-steps",
      "kind": "screenshot",
      "src": "/documentation/es/personal-statistics-workflow.webp",
      "alt": "Estadísticas del perfil con la franja de cifras, la cuadrícula de actividad de 12 meses, los desgloses por proyecto y categoría y el ritmo de trabajo.",
      "caption": "Historial real de la cuenta de demostración: seis incidencias completadas en dos proyectos, cuarenta y cinco incidencias creadas y ninguna tarea del cuaderno marcada.",
      "revision": 14,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        976
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "personal-statistics-steps"
  ]
}
---

## Abrir e interpretar las estadísticas {#personal-statistics}

Tus estadísticas están en la pestaña **Perfil** de los ajustes de la cuenta. Elige tu nombre en la parte superior del menú de la cuenta para abrirla directamente. **Ajustes de la cuenta** se abre en **Preferencias**; desde ahí, selecciona **Perfil**, la primera pestaña. Las estadísticas aparecen bajo tu avatar, tu nombre y tu correo. La antigua dirección `/statistics` abre ahora esta pestaña.

Primero aparece una franja de seis cifras: **Completadas**, **Tareas completadas**, **Creadas**, **Proyectos**, **Racha más larga** y **Racha actual**. Sustituye a la antigua sección de totales históricos. Debajo, consulta la cifra de los 12 meses y la cuadrícula de actividad, luego **Dónde se concentró tu trabajo**, con los desgloses por proyecto, categoría y objetivo, y **Ritmo de trabajo**, con **Carga de trabajo actual**, **Incidencias por ciclo**, **Diferencia respecto a la fecha límite** y **Desglose por esfuerzo**. **Incidencias por ciclo**, **Diferencia respecto a la fecha límite** y **Desglose por esfuerzo** solo aparecen cuando tienen datos. La pestaña muestra sus períodos configurados; no tiene un filtro de fechas para elegir otro intervalo. Resume tu trabajo, sin establecer una clasificación del rendimiento de otros miembros. Las estadísticas de un proyecto entero, visibles para sus miembros, están en sus ajustes: consulta [Configurar un proyecto](/docs/projects#project-settings).

Utiliza los tickets completados, el ritmo, los días activos, las rachas y las mediciones de tiempo para examinar tu propia actividad. La cuadrícula de actividad cuenta eventos de finalización de incidencias y de tareas del cuaderno, agrupados por días del calendario en tu zona horaria. Sus filas empiezan por el día elegido en **Primer día de la semana**, en **Preferencias**. La cuadrícula nunca se desplaza: muestra las semanas más recientes que caben en la pantalla, así que un teléfono muestra menos meses que un ordenador. Un día activo tiene al menos uno de esos eventos; la racha actual permite que hoy aún esté vacío, pero termina en el siguiente día vacío. La cifra **Completadas** elimina identificadores repetidos: mover dos veces la misma incidencia a Hecha solo cuenta una vez, por lo que el número de eventos y el total de incidencias distintas responden a preguntas diferentes. La cifra sobre la cuadrícula suma las incidencias y las tareas del cuaderno que completaste en los últimos 12 meses; señala el número para ver su reparto en incidencias, tareas y días activos. También cuenta cada incidencia una sola vez en esos 12 meses: una incidencia completada de nuevo marca cada uno de sus días en la cuadrícula, pero suma una sola incidencia a la cifra.

El tiempo por esfuerzo es la mediana del tiempo transcurrido desde el primer cambio registrado de una incidencia a En curso hasta su finalización. Se consideran incidencias aptas en Hecha, asignadas a ti, con esfuerzo y ambas marcas temporales. Incluye el tiempo de espera; no es un cronómetro de horas trabajadas. La vista **Número de incidencias** muestra el tamaño de la muestra utilizada. En cuanto un esfuerzo tiene mediana, cada esfuerzo sin mediciones aptas muestra una estimación, señalada con un icono de información y una barra más clara: las medianas medidas se escalan según el peso relativo de cada esfuerzo (XS 1, S 2, M 3, L 5, XL 8, XXL 13), y un esfuerzo medido en más incidencias cuenta más. Una mediana medida sustituye a la estimación en cuanto una incidencia de ese esfuerzo es apta. La vista **Número de incidencias** solo muestra los esfuerzos medidos. Lee la unidad y el período de cada sección antes de comparar los valores.

## Interpretar datos escasos o cambiantes {#statistics-limits}

Una cuenta que aún no ha creado ni completado ninguna incidencia ni marcado ninguna tarea del cuaderno ve **No hay nada que medir aún** en lugar de las cifras, con un botón **Nueva incidencia**, o **Crear el primer proyecto** si no tiene ningún proyecto donde crear una incidencia. Un período vacío puede indicar que no hay trabajo completado que coincida o que la actividad es insuficiente. No demuestra que la cuenta no tenga tickets. Los cambios en las etiquetas de esfuerzo, el alcance o la combinación de tipos de trabajo pueden modificar la comparación sin demostrar que trabajas más rápido o más despacio.

Numo puede consultar tus estadísticas mediante herramientas de solo lectura y explicar los mismos números. Su acceso al uso del plan y a las ejecuciones recientes también es de solo lectura: informar sobre tu presupuesto no lo modifica. Ante un problema de costes de IA, abre las pantallas de uso y de ajustes de la cuenta en lugar de cambiar el esfuerzo de un ticket para ocultar la medición.


![Estadísticas del perfil con la franja de cifras, la cuadrícula de actividad de 12 meses, los desgloses por proyecto y categoría y el ritmo de trabajo.](/documentation/es/personal-statistics-workflow.webp)
