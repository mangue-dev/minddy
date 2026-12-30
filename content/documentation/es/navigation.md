---
{
  "id": "navigation",
  "locale": "es",
  "title": "Navegación y búsqueda",
  "shareHighlights": [
    {
      "text": "Navegación",
      "tone": "sky",
      "icon": "compass"
    }
  ],
  "summary": "Navega por el trabajo personal y los proyectos, usa pestañas y paneles y encuentra elementos accesibles con la búsqueda y los atajos de teclado.",
  "topic": "Primeros pasos",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S04",
    "W15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 44,
  "sourceRevision": 43,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-30",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "app/(app)/home/page.tsx",
      "lib/home-work.ts",
      "lib/home-places.ts",
      "components/home/home-newcomer.tsx",
      "components/home/home-assignment-rules-notice.tsx",
      "components/changelog/whats-new-band.tsx",
      "lib/whats-new-announcement.ts",
      "components/app-sidebar.tsx",
      "lib/use-documentation-href.ts",
      "components/secondary-sidebar.tsx",
      "content/knowledge/agents-and-mcp.md",
      "content/knowledge/productivity.md",
      "components/command-palette.tsx",
      "components/keyboard-cheatsheet.tsx",
      "components/issue-field-shortcuts.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/project-context-actions.tsx",
      "lib/sidebar-context-actions.ts",
      "components/routines/routines-panel.tsx",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/use-hidden-projects.ts",
      "lib/project-order.ts",
      "lib/issue-semantic-query.ts",
      "lib/use-semantic-issue-search.ts",
      "lib/server/issue-semantic-search.ts",
      "app/api/issues/semantic-search/route.ts",
      "lib/use-semantic-mentions.ts",
      "lib/issue-search-order.ts",
      "lib/command-palette/search/engine.ts",
      "lib/command-palette/search/usage.ts",
      "lib/command-palette/views/SearchView.tsx",
      "components/app-tab-strip.tsx",
      "lib/app-tab-indicators.ts",
      "lib/settings-sections.ts",
      "lib/settings-section-focus.ts",
      "components/settings-shell.tsx",
      "components/settings/account-smart-fill-section.tsx",
      "components/objective-relations-section.tsx",
      "components/create-issue-dialog.tsx",
      "components/app-shell-chrome.tsx",
      "components/editor/find-bar.tsx",
      "lib/keyboard/find-shortcut.ts",
      "lib/palette-visits.ts",
      "lib/palette-workspace-groups.ts",
      "components/inbox-content.tsx",
      "lib/inbox-launcher.ts",
      "lib/palette-picker.ts",
      "components/palette-picker-rows.tsx",
      "components/mobile-navigation.tsx",
      "components/mobile-sidebar-reveal.tsx",
      "components/mobile-nav-actions.tsx",
      "lib/keyboard/typeahead.ts",
      "components/app-shell.tsx",
      "lib/keyboard-modality.ts",
      "lib/keyboard/hover-keys.ts",
      "components/usage-indicator.tsx",
      "components/project-nav-model.tsx",
      "components/app-rail.tsx",
      "components/secondary-sidebar-dock.tsx",
      "components/app-shell-palette-commands.tsx",
      "lib/assistant-panel-context.tsx",
      "components/issue-card.tsx",
      "components/agent/build-actions.tsx",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/rail-context-actions.tsx",
      "lib/visited-places.ts",
      "lib/use-bulk-selection-actions.ts"
    ]
  },
  "review": {
    "revision": 44,
    "fact": "agent:claude-code (Home quick access: #home rewritten for Quick access and Needs your attention; checked against app/(app)/home/page.tsx, lib/home-places.ts, lib/visited-places.ts, lib/home-work.ts and components/home/home-panel.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (Home cards: #home says that the cards form a list on a phone; checked against app/(app)/home/page.tsx and components/home/home-resume-card.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (MIN-1417: how the command palette ranks results, what its Recent rows list, and issue order split between the palette and the other searches; checked against lib/command-palette/search/engine.ts, lib/command-palette/search/usage.ts, lib/palette-visits.ts, lib/command-palette/views/SearchView.tsx, components/command-palette.tsx and lib/issue-search-order.ts; run against the preview demo account; search figure recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: the phone's bottom bar and its sidebar on the left; checked against components/mobile-navigation.tsx, components/mobile-sidebar-reveal.tsx and components/app-sidebar.tsx; run on a phone viewport against the preview demo account; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1370: the line on Home about missing assignment rules; checked against components/home/home-assignment-rules-notice.tsx and lib/server/smart-assign.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: Home's cards and board card, the rail's right-click menu, shortcuts on a selection and from text fields; checked against lib/home-resume.ts, lib/last-board.ts, components/app-rail.tsx, lib/use-bulk-selection-actions.ts and lib/keyboard/keyboard-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1358: a pull request opens in a side panel with Expand, like a page; checked against components/global-pull-request-panel.tsx and lib/pull-request-panel-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: new section #home on Home, its first steps and the release band; checked against app/(app)/home/page.tsx, lib/home-resume.ts, components/home/home-newcomer.tsx and lib/whats-new-announcement.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (December UI & UX refinements: opening Code review or Agents returns to the tab that shows it; checked against lib/app-tabs-session.ts); agent:claude-code (MIN-1300: the shimmer and dot of the Agents icon in the rail and the dot of its tab; checked against components/app-rail.tsx, lib/app-tab-indicators.ts and lib/code-agent/code-activity.ts and the locale's catalog; no figure shows it); agent:claude-code (UI & UX refinements: #tabs says which tab a pull request or a conversation opens in; the shortcuts gain Shift+@, the two keys of the pull request page and typing on the Agents page; checked against lib/app-tabs-session.ts, lib/ask-numo-context.tsx, components/agent/use-build-shortcuts.ts and components/code-agent/agents-page.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/app-rail.tsx and components/app-shell-chrome.tsx and messages/es.json); agent:claude-code (MIN-1234: #tabs says an Agents tab takes the open conversation's title; checked against components/app-tab-strip.tsx and lib/use-app-tab-metadata.ts); agent:claude-code (MIN-1234: the rail passage lists **Agents** after **Code review**, and #search-and-shortcuts adds G then C; checked against components/app-rail.tsx, lib/keyboard/shortcuts.ts and messages/es.json; the figure shows the project sidebar and is unchanged); agent:claude-code (UI refinements branch: es text updated from the English revision 30 (Leave project in the project row menu, Shift+P and Shift+A on a hovered card, G then A and G then J with the Code agent command); facts as reviewed in en); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-866 on a self-hosted instance the Documentation command, the Help menu and the manual links in settings open the official manual on www.minddy.app in a new tab, relative on Cloud; checked against lib/documentation-core.mjs documentationHref, lib/use-documentation-href.ts, components/app-sidebar.tsx, components/app-shell-palette-commands.tsx and components/git/git-availability.tsx; no figure shows these links, none recaptured); agent:claude-code (MIN-1100 routines moved from the Home level into each project's sidebar, with New routine on that row for the owner; checked against components/project-nav-model.tsx, components/app-shell-chrome.tsx and components/project-context-actions.tsx; not walked through in a browser; no figure shows the Routines row, existing figures kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 phone bottom bar (menu, search, inbox, Numo, New) and navigation sheet: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-907 phone menu sheet: the account, the AI usage percentage and What's new head the sheet on the close button's row, followed by the New issue button and the destinations; checked against components/app-sidebar.tsx SidebarFrame and SidebarFooter, components/mobile-navigation.tsx, components/usage-indicator.tsx and messages/*.json; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-959 flat phone navigation sheet: one level, a project picker over that project's sections as tiles, no project list, the page's own list in a second tab that the sheet opens on, checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx and in a phone viewport; no figure shows the sheet, none recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; 1 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-1022 phone navigation sheet: a Go to destination with its own list keeps the sheet open and turns it to that list, any other destination closes it, and Show pages on the empty Pages screen opens the sheet on the list of pages; checked against components/mobile-navigation.tsx, components/pages/pages-home.tsx and messages/*.json; no browser walkthrough; no figure shows the sheet, none recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es Home quick access passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (es Home cards sentence self-written in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (es MIN-1417 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (es MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (es MIN-1370 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1300 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1234 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es UI refinements passages translated from en revision 30, informal register and locale glossary, labels taken from messages/es.json; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-866 sentence on the official manual for self-hosted instances, translated from the English revision with the locale glossary and register, catalog labels checked; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-907 phone bottom bar passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-907 phone menu sheet sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-959 phone menu passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1022 phone menu sentences, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "views",
    "applications"
  ],
  "aliases": [
    "productivity",
    "search-and-shortcuts"
  ],
  "tags": [
    "Encontrar trabajo personal y cambiar de proyecto",
    "Encontrar trabajo y usar acciones de teclado"
  ],
  "figures": [
    {
      "id": "navigation-steps",
      "kind": "screenshot",
      "src": "/documentation/es/work-navigation.webp",
      "alt": "Navegación del proyecto junto al tablero de incidencias de demostración.",
      "caption": "La barra del proyecto da acceso a incidencias, objetivos, páginas y clasificación de entradas.",
      "revision": 44,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1440,
        1080
      ],
      "theme": "light",
      "padding": 0,
      "deviceScaleFactor": 2
    },
    {
      "id": "search-and-shortcuts-steps",
      "kind": "screenshot",
      "src": "/documentation/es/work-search.webp",
      "alt": "Resultados de búsqueda del identificador de una incidencia de demostración.",
      "caption": "La paleta encuentra la incidencia por identificador junto a las páginas del proyecto; abrir un resultado conserva sus reglas de acceso.",
      "revision": 44,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        788,
        264
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "navigation-steps",
    "search-and-shortcuts-steps"
  ]
}
---

La navegación permite acceder a tu trabajo personal o a un proyecto. La paleta de comandos encuentra una incidencia o acción concreta. Los paneles, la navegación móvil y las pestañas de escritorio ofrecen distintas formas de llegar. Antes de hacer cambios, comprueba el proyecto y la instancia seleccionados.

## Encontrar trabajo personal y cambiar de proyecto {#navigation}

La navegación principal da acceso a tu trabajo personal y a tus proyectos. Selecciona un proyecto para ver sus incidencias y destinos secundarios, como clasificación, objetivos, páginas, rutinas y ajustes del proyecto. La fila de regreso sube un nivel de navegación; puede cambiar el contenido de la barra lateral mientras la página principal permanece abierta. En un ordenador, los destinos secundarios de un proyecto muestran su nombre junto a la fila de regreso: elige ahí otro proyecto para abrir el mismo destino en él, como sus objetivos o sus sugerencias. Command/Ctrl+Mayús+P abre esa lista, donde puedes escribir para filtrar los proyectos por nombre; es el mismo atajo que **Crear en** al crear una incidencia o un objetivo. Selecciona un destino para abrirlo. En una lista como clasificación, objetivos, sugerencias, revisión de código o rutinas, el campo de filtro de la parte superior de la barra lateral busca en todos los elementos, sean cuales sean los filtros que acotan la lista; su texto de ejemplo indica el total.

En un ordenador, una columna de iconos recorre el borde izquierdo de la ventana. Su botón superior oculta o muestra la barra lateral (Command+B en macOS, Ctrl+B en Windows/Linux); le siguen **Inicio**, **Bandeja de entrada**, **Revisión de código**, **Agentes** y **Buscar**, y al pie están **Ayuda**, un anillo con lo que queda de tu presupuesto de IA cuando minddy te proporciona la IA, y el menú de tu cuenta. La barra lateral, a su lado y dentro de la página, lista **Inicio**, **Mis incidencias** y, bajo **Proyectos**, tus proyectos. Con la barra lateral oculta, la página ocupa todo el ancho; pasa el puntero por la columna de iconos para mostrar la barra lateral sobre la página hasta que el puntero salga de ambas.

En un ordenador, arrastra un proyecto hacia arriba o hacia abajo en la navegación principal para poner tus proyectos en el orden que quieras, o enfoca su fila y pulsa Alt+Mayús+Flecha arriba o abajo. El orden es solo tuyo y sigue a tu cuenta en todos tus dispositivos; la lista de proyectos junto a la fila de regreso también lo usa. Un proyecto al que te unas más tarde se añade al final.

Los contadores y las alertas te acompañan entre niveles. **Inicio**, en la columna de iconos, y el control que vuelve a él muestran el total por clasificar en los proyectos que lista **Inicio**, incluido el actual, y una alerta cuando a uno de tus proyectos le faltan reglas de asignación. Una fila de retorno muestra el contador del nivel al que regresa como insignia sobre su flecha, en ámbar mientras se aplique esa alerta. Dentro de un proyecto, **Clasificación** y **Sugerencias** conservan los contadores de ese proyecto. En la columna de iconos, un brillo recorre **Agentes** mientras uno de tus agentes de código trabaja, y después queda un punto hasta que abres la conversación: azul cuando ha terminado, naranja cuando el agente espera tu respuesta. Las pestañas de la app de escritorio llevan la misma insignia que su entrada de la columna de iconos o de la barra lateral: la alerta en **Inicio**, el punto en **Agentes** y los contadores en **Bandeja de entrada**, **Revisión de código** y en **Clasificación** y **Sugerencias** de un proyecto, actualizados aunque la pestaña esté en segundo plano.

Los ciclos personales y el tablero **Mis incidencias** abarcan los proyectos a los que tienes acceso. Los objetivos, las páginas y las sugerencias de un proyecto pertenecen a un único proyecto. Comprueba el proyecto activo antes de crear trabajo o modificar ajustes.

![Navegación del proyecto junto al tablero de incidencias de demostración.](/documentation/es/work-navigation.webp)

### Retomar tu trabajo desde Inicio {#home}

**Inicio** se abre con los lugares a los que vuelves. Bajo el saludo, **Acceso rápido** muestra hasta seis: los tableros, las páginas, las bases de datos, los objetivos y las pantallas de proyecto que más visitas, como **Clasificación** o **Sugerencias**. Una visita cuenta menos a medida que pasan las semanas, así que la lista sigue lo que haces ahora. Mientras quede sitio, la completan las últimas páginas que editaste y los tableros de tus proyectos. Es también lo que encuentras en un dispositivo nuevo: tus visitas se quedan en el dispositivo donde las hiciste y se borran al cerrar sesión. **Revisión de código** y **Agentes** siempre están en la barra de iconos, así que solo se suman a los accesos cuando los abres a menudo. En un teléfono, los accesos van de dos en dos. En una aplicación con pestañas, un acceso se abre en la pestaña que ya lo muestra, o en una nueva, así que **Inicio** sigue abierto. Si usas ciclos, la línea junto al saludo muestra cómo va el actual y lo abre.

**Requiere tu atención** lista después hasta cinco cosas que te esperan: la pregunta de un agente de programación, una conversación que terminó o se detuvo por un error desde la última vez que la abriste, una revisión que pide cambios en tu pull request y, como mucho, tres de tus incidencias con la fecha límite cercana o vencida. Un mismo trabajo aparece una sola vez: la conversación de un agente representa su incidencia y su pull request. El panel desaparece cuando no te espera nada.

Debajo, **Revisión de código** lista las revisiones que te piden y tus pull requests listas para fusionar, y **Bandeja de entrada** tus notificaciones sin leer, tres como mucho en cada panel; **Ver todo** abre la lista completa. Una invitación a un proyecto aparece encima de tu trabajo, con **Unirse** y **Rechazar**. Si Smart Fill asigna incidencias en un proyecto del que eres propietario y algún miembro no tiene regla de asignación, una línea encima de tu trabajo nombra el proyecto; **Añadir reglas** abre sus ajustes de **Smart Fill**. Los proyectos que ocultaste no aparecen. Ningún modelo de IA escribe esta página, así que funciona igual sin IA.

Una cuenta nueva encuentra en su lugar sus primeros pasos en **Inicio**, aunque haya omitido la introducción: crear un proyecto o unirse a uno, y después crear una primera incidencia o importar las suyas. Las tarjetas de debajo presentan lo demás que tu cuenta puede usar, como las páginas, los agentes de programación y Numo.

Durante los siete días posteriores a la salida de una versión de minddy con novedades ilustradas, una banda color lavanda al pie de **Inicio** la anuncia. **Ver las novedades** abre el registro de cambios. En cuanto lo abres desde la banda, o cierras la banda con su cruz, no vuelve a aparecer para esa versión en ninguno de tus dispositivos.

### Actuar desde una fila de la barra lateral {#sidebar-menus}

Haz clic derecho en una fila de la barra lateral para actuar sobre lo que representa sin abrirlo primero. Las filas de enlace también ofrecen **Abrir en una pestaña nueva** y **Copiar enlace**, igual que **Inicio**, **Bandeja de entrada**, **Revisión de código** y **Agentes** en la barra de iconos. Una acción que mueve algo a la papelera siempre aparece al final, tras un separador.

- En la barra de iconos, **Inicio** ofrece **Nueva incidencia**, **Nuevo proyecto** y **Mis incidencias**; **Bandeja de entrada** ofrece **Marcar todo como leído** y **Ajustes de la bandeja de entrada**; **Revisión de código** ofrece **Ajustes de Git**; **Agentes** ofrece **Nueva conversación** y **Ajustes del agente de código**.
- La fila **Mis incidencias** ofrece **Nueva incidencia**, y la fila **Rutinas** de un proyecto ofrece **Nueva rutina** si eres su propietario.
- Una fila de proyecto, o el nombre del proyecto en la parte superior de su panel, ofrece **Nuevo** (una incidencia, un objetivo o una página en ese proyecto) y **Ajustes del proyecto**. El propietario del proyecto también ve **Mover a la papelera**, que pide la misma confirmación que los ajustes del proyecto; un miembro o un lector ve en su lugar **Salir del proyecto**, que te pide confirmación antes de quitar tu acceso ([salir de un proyecto](/docs/projects#project-removal)). El mismo menú también ofrece **Ocultar proyecto**, o **Mostrar proyecto** para un proyecto que ocultaste; consulta [Ocultar un proyecto para ti](/docs/projects#hide-project).
- Una pestaña de proyecto ofrece su propia creación: **Nueva incidencia** en Incidencias, **Nuevo objetivo** en Objetivos, **Nueva página** en Páginas y **Nueva sugerencia** en Sugerencias, que abre el formulario interno de sugerencias.
- Una fila de clasificación ofrece **Aceptar**, **Rechazar** y **Marcar como duplicada…**, que piden la misma confirmación o el mismo selector que el panel de clasificación, y después **Prioridad**, **Esfuerzo**, **Responsable**, **Categorías** y **Objetivo**, la copia de su identificador y **Mover a la papelera**. Un lector solo puede copiar el identificador. Consulta [Revisar el trabajo entrante en clasificación](/docs/issues#triage-incoming-work).
- Una fila de objetivo ofrece **Estado**, **Responsable** y **Color**, **Nueva incidencia** en ese objetivo, **Ver incidencias** en el tablero del proyecto y **Mover a la papelera**. Un lector solo ve **Ver incidencias**.
- Una fila de feedback ofrece **Estado**, salvo que lo fije una incidencia vinculada, **Objetivo**, **Categorías**, **Visibilidad** cuando el tablero público está activado, **Publicar** mientras la revisión de la IA la retiene, **Vincular a una incidencia existente**, **Fusionar con…** cuando otra solicitud puede recibirla, y **Mover a la papelera**. Las propiedades se cambian desde la fila; las demás acciones abren la solicitud y piden la misma confirmación que su panel.
- Una fila de rutina ofrece **Abrir la última ejecución** y, al propietario del proyecto, **Ejecutar ahora**, **Pausar** o **Reanudar**, **Editar** y **Mover a la papelera**. Consulta [Gestionar y comprobar ejecuciones](/es/documentacion/scheduled-routines#runs).
- Una fila de pull request ofrece los cambios que permite su estado actual, **Fusionar** cuando está lista y acciones de corrección cuando algo la bloquea. Consulta [Revisión y fusión](/es/documentacion/code-work#decision).

La acción se aplica a la fila en la que hiciste clic, aunque haya otro proyecto o elemento abierto.

### Paneles y navegación móvil {#panels}

Una incidencia se abre en un panel de detalle para mantener disponible el tablero que hay debajo. Una página o una [pull request](/es/documentacion/code-work#review-pull-requests) abierta desde una mención o un enlace se abre del mismo modo, en un panel lateral con **Ampliar** para llegar a la página completa. Numo se abre desde su botón flotante en un panel de conversación compartido. La bandeja de entrada se abre como un panel emergente de navegación con notificaciones e invitaciones. Los antiguos enlaces a pantallas propias de la bandeja de entrada y Numo llevan a los accesos actuales; no representan pantallas independientes actuales.

En el móvil, la barra inferior de la pantalla reúne, de izquierda a derecha, **Inicio**, la búsqueda, la bandeja de entrada, Numo y **Nuevo** (+). Un punto en la bandeja de entrada indica una notificación sin leer o una invitación pendiente; un punto en **Inicio** indica que faltan reglas de asignación.

La barra lateral está a la izquierda de la página. Ábrela con el botón de menú, arriba a la izquierda en cualquier página, o desliza la página hacia la derecha: la página se aparta y la deja a la vista. Desliza hacia la izquierda o toca la página para cerrarla. Si un tablero o una tabla ancha está desplazado hacia la derecha, el gesto lo devuelve primero al principio; empieza desde el borde izquierdo de la pantalla para abrir directamente la barra lateral.

La barra lateral tiene un solo nivel, sin filas para volver. Primero aparece un selector de proyecto, con el proyecto de la página o el último en el que creaste una incidencia, y las secciones de ese proyecto como mosaicos (**Incidencias**, **Objetivos**, **Clasificación**, **Sugerencias**, **Páginas**, **Rutinas**) y, junto a su nombre, un engranaje que abre sus ajustes. Elegir otro proyecto cambia los mosaicos, no la página. Después vienen tus otros destinos, y la parte inferior de la barra reúne tu cuenta (avatar y nombre), el porcentaje de uso de la IA cuando minddy proporciona tu IA, y **Ayuda**. Crea un proyecto con **Nuevo proyecto** (+), junto al campo de búsqueda del selector, o desde **Nuevo** (+) en la barra inferior. Cuando la página tiene su propia lista, como los objetivos o los ajustes, una segunda pestaña en la parte superior de la barra la muestra, y la barra se abre en esa pestaña; **Ir a** lleva a todo lo demás. Un destino con su propia lista, como **Páginas** o **Clasificación**, deja la barra abierta y la lleva a esa lista, para que elijas lo que muestra la página; cualquier otro destino la cierra. Cuando no hay ninguna página abierta en **Páginas**, **Ver páginas** abre la barra en la lista de páginas.

Una barra de carga en la parte superior indica que la navegación está en curso, también mientras terminan los guardados pendientes de la página. Los paneles usan el ancho disponible, así que ciérralos o vuelve desde el panel actual para ver de nuevo la lista. Utiliza los botones visibles cuando no haya un atajo de teclado disponible.

### Pestañas de escritorio {#tabs}

La aplicación de escritorio añade pestañas nativas y un selector de servidor alrededor de la aplicación. Una pestaña es una superficie de navegación, no otra cuenta ni otra pertenencia a un proyecto. En la página Agentes, la pestaña toma el título de la conversación abierta. Una pull request que amplías a página completa, o una conversación de código que abres desde otro lugar, aparece en la primera pestaña **Revisión de código** o **Agentes** que ya tengas, muestre lo que muestre, y abrir una de esas páginas vuelve a esa pestaña; **Abrir en una pestaña nueva** le da una propia. **Nueva pestaña** (+), justo después de las pestañas, abre una pestaña nueva. Las pestañas que ya no caben en la barra pasan al menú **Más pestañas**, justo antes; cierra una con la cruz de su fila o con la tecla Supr en la fila seleccionada. Comprueba la instancia seleccionada al cambiar de servidor. Consulta la guía de escritorio para la instalación, los atajos nativos y las actualizaciones; los permisos de páginas e incidencias siguen aplicándose.

## Encontrar trabajo y usar acciones de teclado {#search-and-shortcuts}

Abre la paleta de comandos con **Buscar** en la columna de iconos o, en un teléfono, con el botón de búsqueda de la barra inferior de la pantalla. Busca un título distintivo o un identificador de incidencia y elige un resultado. Los resultados se limitan al trabajo al que tu cuenta puede acceder; conocer un identificador no da acceso a otro proyecto. El comando Documentación abre el manual público en tu idioma actual. En una instancia autoalojada, este comando y el menú Ayuda abren el manual oficial en `www.minddy.app` en una pestaña nueva, igual que los enlaces al manual de los ajustes.

Antes de escribir, **Recientes** muestra las últimas cinco incidencias, objetivos, páginas, pull requests y rutinas que abriste, de lo más reciente a lo más antiguo, desde la paleta o desde cualquier otro lugar de minddy. Lo que ya está en pantalla no aparece, así que `Intro` te devuelve a lo anterior. Esta lista se queda en tu navegador: otro dispositivo tiene la suya, y al cerrar sesión se borra.

Lo que escribes da una sola lista, con la mejor coincidencia primero, sea cual sea el tipo de cada resultado. Al nombre de un proyecto, un ajuste, una página o un objetivo le sigue su tipo a la derecha de la fila. Una coincidencia en el título es la que más cuenta, luego otros términos de búsqueda como los sinónimos y después el texto de una página. Entre resultados que coinciden igual de bien, los comandos van primero, y suben el proyecto en el que estás, lo que abres a menudo y lo que cambió hace poco. Todas tus palabras deben coincidir, pero una de ellas puede nombrar el proyecto o el tipo: `aurora ajustes` encuentra los ajustes del proyecto Aurora. También funcionan las iniciales de un comando, como `ni` para **Nueva incidencia**, y se corrigen las pequeñas erratas en palabras de cuatro letras o más.

En cuanto escribes, la paleta también encuentra rutinas, pull requests, vistas y notificaciones de la **Bandeja de entrada**; no aparecen en la lista que se muestra antes de escribir, salvo las pull requests y las rutinas de **Recientes**. Las rutinas y las pull requests aparecen si tu plan las incluye, y las pull requests abarcan las 100 actualizadas más recientemente en tus repositorios vinculados. Las vistas abarcan **Mis incidencias** y el proyecto en el que estás. Elegir una rutina, una pull request o una vista la abre. Elegir una notificación abre la **Bandeja de entrada** en la pestaña que la lista, **Sin leer** o **Todos**, se desplaza hasta ella y la resalta un momento; sigue sin leer hasta que la abras. Los proyectos que ocultaste quedan fuera de estos resultados.

Lo que vinculas también se elige en la paleta. Añadir una relación, vincular una incidencia a una pull request o una pull request a una incidencia y adjuntar una página como recurso la abren solo con los elementos que puedes elegir, y su campo de búsqueda indica qué estás eligiendo. Para una relación, elige primero su tipo en el menú; la paleta muestra después las incidencias y objetivos que la admiten. Elegir un elemento lo vincula; Escape cierra la paleta sin vincular nada.

Pulsa Command+K en macOS o Ctrl+K en Windows/Linux para abrir la paleta de comandos; Command/Ctrl+P es un atajo alternativo de la aplicación. Fuera del texto editable, ? abre la ayuda de atajos y C la creación de incidencias. Sobre una tarjeta de incidencia bajo el puntero o en sus controles de detalle compatibles, S abre el estado, P la prioridad, E el esfuerzo, A el responsable, L las categorías, D la fecha límite y O el objetivo. R añade una relación desde esos mismos lugares, en la página de un objetivo y en el formulario de nueva incidencia: elige el tipo de relación y después la otra incidencia u objetivo. Si la tarjeta forma parte de una selección, estas teclas cambian todas las incidencias seleccionadas; el responsable, el objetivo, las categorías y las relaciones solo se aplican a las incidencias seleccionadas del proyecto de esa tarjeta. Sobre una tarjeta bajo el puntero, Mayús+P entrega el prompt de implementación de la incidencia a la primera aplicación de agente conectada al MCP de minddy, o lo copia si no hay ninguna conectada, y Mayús+A inicia al instante el [agente de código](/docs/code-agent) de minddy en la incidencia: en este ordenador si puede ejecutar el agente; si no, en el primero de tus ordenadores conectados. Si ninguno de tus ordenadores puede ejecutarlo, un mensaje lo indica. En la página de una pull request, esas dos teclas entregan su corrección si algo la bloquea; si no, su revisión. Sobre una tarjeta bajo el puntero, Mayús+@ abre el asistente en su modo **Code** en esa incidencia, con el campo de mensaje vacío y listo para escribir; si tu teclado ya necesita Mayús u Opción para escribir @, pulsa Opción+Mayús+2 en macOS o Alt+Mayús+2 en Windows/Linux. Con varias incidencias seleccionadas, Mayús+A y Mayús+@ las abarcan todas. Mayús+C lleva a un campo de comentario listo para escribir, con el hilo desplazado hasta su último mensaje: el de una tarjeta de incidencia bajo el puntero o de una fila bajo el puntero en la lista de objetivos, sugerencias, pull requests, páginas o clasificación, o, si no hay nada bajo el puntero, el de la incidencia, el objetivo, la sugerencia, la pull request o la página en pantalla. Una página abre para ello su panel **Actividad**. Mayús+C solo actúa sobre ese elemento, aunque la tarjeta forme parte de una selección. En la página de un objetivo y en el formulario de nuevo objetivo, S abre su estado, A su responsable, D su fecha objetivo y C su color; ahí, C no crea una incidencia. Estas acciones de una sola tecla no interceptan la escritura en campos, áreas de texto ni editores de contenido. Command/Ctrl+Mayús+K, para el cuaderno de tareas, funciona mientras escribes; también Command/Ctrl+Mayús con una flecha, que cambia de pestaña o de opción de la barra lateral, salvo en una página, el cuaderno de tareas o una descripción, donde selecciona texto. Las secuencias de navegación como G y después H (Inicio) o G y después I (Bandeja de entrada) usan dos teclas sucesivas. G y después W lleva a Páginas solo dentro de un proyecto. G y después A abre el panel de Numo, G y después J abre el agente de código, el asistente en su modo **Code**, y G y después C abre la [página Agentes](/docs/code-agent#agents-page); la paleta de comandos lo muestra como **Agente de código** en la aplicación de escritorio o en cuanto tienes un proyecto en el que puedes escribir. En el panel de Numo ampliado, una ráfaga rápida de teclas se escribe en cambio en el campo de redacción de Numo (en la página Agentes, en el campo de mensaje de la conversación), y una sola tecla ejecuta su atajo tras una breve pausa ([escribir a Numo](/docs/numo#work-with-numo)).

Para llegar a un ajuste, escribe su nombre en la paleta de comandos o en el campo de filtro de la parte superior de la barra lateral de ajustes. Ambos encuentran cada tarjeta de ajustes y los ajustes individuales, como el idioma, el tema, cada paleta, la transparencia y los dos interruptores de **Iniciar una incidencia**. Al elegir un resultado se abre la pestaña de ajustes correcta, se desplaza hasta la tarjeta o la fila y la resalta. Comando+T en macOS o Ctrl+T en Windows/Linux abre la paleta de nueva pestaña; un ajuste elegido allí se abre en una nueva pestaña de la app. Dentro de un proyecto, también ofrece **Nueva página**, que crea una página en ese proyecto y la abre en una nueva pestaña. Las palabras clave en inglés y en francés funcionan sea cual sea el idioma de la interfaz.

Comando+F en macOS o Ctrl+F en Windows/Linux busca en la página o el cuaderno de tareas en pantalla con la [barra de búsqueda y reemplazo](/es/documentacion/pages#find-and-replace) de minddy. En otras pantallas, y cuando hay otro cuadro de diálogo abierto sobre la página, abre la búsqueda del navegador.

Utiliza la ayuda de atajos para consultar los comandos disponibles en tu plataforma. Ábrela con `?`, desde la paleta de comandos o con **Atajos de teclado** en el menú **Ayuda**, al pie de la columna de iconos. minddy distingue los atajos de la aplicación, las acciones de propiedades de incidencias y los atajos nativos de pestañas o ventanas de escritorio. Comprueba dónde está el foco antes de usar un comando: escribir en un editor y actuar sobre la incidencia que lo rodea son contextos diferentes.

![Resultados de búsqueda del identificador de una incidencia de demostración.](/documentation/es/work-search.webp)

### Orden de las incidencias en la búsqueda {#issue-search-order}

En la paleta de comandos, también cuando se abre para elegir la incidencia de una relación, un duplicado, una pull request o un comentario de feedback, las incidencias se ordenan según lo bien que coinciden con lo que escribes. Su estado decide entre coincidencias parecidas: **En curso** y **En revisión** suben un poco la incidencia, mientras que **Clasificación**, **Hecha**, **Cancelada** y **Duplicada** la bajan, así que solo pasa por delante de una abierta cuando coincide claramente mejor. Antes de escribir, las incidencias se muestran por estado, como se indica a continuación.

Las menciones `@`, el menú **Añadir contexto** → **Incidencia** de Numo y la búsqueda que usan Numo y los agentes MCP muestran primero las incidencias **En curso** y **En revisión**, luego las de **Backlog** y **Pendiente**. Las incidencias en **Clasificación**, **Hecha**, **Cancelada** y **Duplicada** siempre van al final y siguen siendo seleccionables. Dentro de cada grupo, la mejor coincidencia de texto va primero.

En todas partes, un identificador escrito completo, como `MIN-42`, pone esa incidencia primero, sea cual sea su estado.

### Buscar incidencias por el sentido {#search-by-meaning}

Cuando una búsqueda describe el trabajo en lugar de nombrarlo, la búsqueda de incidencias también encuentra incidencias de sentido parecido, aunque usen otras palabras. Por ejemplo, «el inicio de sesión falla tras restablecer la contraseña» puede encontrar una incidencia titulada «Sesión perdida al cambiar la contraseña». Esto se aplica a la paleta de comandos, las menciones `@` en descripciones, páginas, comentarios y el compositor de Numo, los selectores de relaciones, **Marcar como duplicada…** en el triaje, **Vincular una incidencia** en una pull request, el menú **Añadir contexto** → **Incidencia** de Numo y **Vincular a una incidencia existente** en el feedback.

Las coincidencias de texto y los identificadores exactos aparecen siempre primero y conservan su orden. Poco después de que dejes de escribir, se añaden detrás, bajo **Relacionadas por significado**, como máximo cinco incidencias encontradas por el sentido. Mientras llegan, una línea **Buscando por significado…** indica que la búsqueda sigue en curso (en la paleta de comandos, solo cuando ningún resultado de texto coincide). Si no se encuentra ninguna, indica **Ninguna incidencia relacionada por significado**; un menú `@` sin coincidencias de texto se cierra en su lugar. Una incidencia ya mostrada no se repite y la fila resaltada no se mueve. Cada selector conserva sus propias reglas, así que solo aparecen incidencias que ya podía ofrecer: un selector de relaciones, por ejemplo, sigue ofreciendo solo incidencias del mismo proyecto que aún no están vinculadas. La paleta de comandos busca en los proyectos que puedes leer, hasta los 25 actualizados más recientemente; sus acciones de selección múltiple no usan la búsqueda por el sentido.

La búsqueda por el sentido tiene estos límites:

- La búsqueda necesita al menos dos palabras, o una palabra de al menos seis letras. Los identificadores como `MIN-42`, `#42` o `42`, y las búsquedas muy cortas, solo usan la búsqueda de texto.
- Se basa en el índice que Smart Fill construye con el título y la descripción de las incidencias. Una incidencia aún no indexada, o cuyo autor desactivó [**Indexar incidencias**](/docs/issues#smart-fill-preferences), solo se encuentra por sus palabras. Las incidencias de la papelera nunca aparecen.
- Si desactivaste **Indexar incidencias** en **Ajustes de la cuenta** → **Smart Fill** → **Indexación de incidencias**, tus búsquedas solo comparan palabras. Lo mismo ocurre cuando tu presupuesto de IA está agotado o cuando el proveedor no responde en pocos segundos. Los resultados de texto se mantienen y no se muestra ningún error.
- Una consulta `@` cuyo texto ya coincide con una persona, un proyecto o una página no se busca por el sentido. En un proyecto con más de 3000 incidencias indexadas, solo se comparan las 3000 indexadas más recientemente; las demás se encuentran por sus palabras.

Cada búsqueda nueva usa una llamada de IA, que cuenta en tu parte **Automatizaciones** y aparece en el historial de uso como **Búsqueda de incidencias**. Una búsqueda repetida en unos 15 minutos normalmente no se cobra de nuevo.

### Moverse con el teclado {#keyboard-navigation}

La primera pulsación de Tab en una página muestra **Ir al contenido**: pulsa Intro para saltar la barra lateral y llegar a la página. Mientras te mueves con Tab, el control enfocado tiene un contorno del color de acento, que desaparece al hacer clic. En un tablero, Tab llega a cada tarjeta de incidencia: Intro abre la incidencia, y las acciones de una tecla descritas arriba (S, P, E…) actúan sobre la tarjeta enfocada igual que sobre una tarjeta bajo el puntero.

### Usar un control visible equivalente {#shortcut-alternatives}

Los campos de las incidencias tienen selectores de propiedades visibles además de acciones de teclado. Úsalos en el móvil o cuando el navegador o sistema operativo intercepte un atajo. Cierra un panel superpuesto o devuelve el foco a la superficie prevista antes de intentar otra acción.

La búsqueda puede encontrar una incidencia ausente de la vista filtrada actual. Si falta un resultado, confirma proyecto, cuenta e instancia y usa una consulta más distintiva. No crees un duplicado solo porque el tablero oculte la tarea. La documentación pública tiene su propia búsqueda textual localizada, independiente de Numo y de la configuración de proveedores.
