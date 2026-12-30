---
{
  "id": "code-work",
  "locale": "es",
  "title": "Trabajo con código y pull requests",
  "shareHighlights": [
    {
      "text": "pull requests",
      "tone": "sky",
      "icon": "git"
    }
  ],
  "summary": "Encarga una incidencia a tu propio agente de código con el botón Agente y minddy MCP, y después revisa y fusiona la pull request vinculada.",
  "topic": "Numo e integraciones",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N03",
    "N04"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 41,
  "sourceRevision": 41,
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
      "lib/pr-code-files.ts",
      "lib/server/agent/pr-security-payer.ts",
      "lib/server/agent/pr-security-scan.ts",
      "components/pull-requests/pr-security-row.tsx",
      "components/agent/build-actions.tsx",
      "components/agent/build-button.tsx",
      "components/agent/use-issue-build.tsx",
      "lib/prompt-delivery.ts",
      "lib/prompt-delivery-context.tsx",
      "components/agent/custom-prompt-dialog.tsx",
      "components/issue-side-panel.tsx",
      "components/comment-follow-up-button.tsx",
      "components/pull-requests/pr-review-comments.tsx",
      "components/settings/account-preferences-section.tsx",
      "components/pull-requests/pr-detail.tsx",
      "lib/pr-review-prompt.ts",
      "components/pull-requests/pr-unresolved-conversations.tsx",
      "lib/server/agent/pr-mention.ts",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/pr-context-menu.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pull-requests/pr-link-issue.tsx",
      "components/pull-requests/pr-link-target-picker.tsx",
      "lib/bulk-pull-request-links.ts",
      "components/settings/account-issues-section.tsx",
      "components/markdown-image.tsx",
      "components/pull-requests/pr-image-diff.tsx",
      "components/image-viewer.tsx",
      "components/issue-card.tsx",
      "lib/palette-picker.ts",
      "components/use-issue-menu-actions.tsx",
      "lib/use-link-issues-to-pull-request.ts",
      "lib/pr-issue-status.ts",
      "lib/pr-merge-intent.ts",
      "components/issue-pr-context.tsx",
      "components/issue-pr-chip.tsx",
      "components/pull-requests/pr-hover-card.tsx",
      "lib/forge-work-status.ts",
      "lib/server/git/commit-ingest.ts",
      "components/issue-code-work-section.tsx",
      "lib/server/git/commit-link.ts",
      "components/link-commit-dialog.tsx",
      "components/pull-requests/pr-readiness.tsx",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/code-agent/code-new-session.tsx",
      "components/issue-pull-requests-section.tsx",
      "lib/server/agent/pr-link.ts",
      "lib/use-pull-request-link.ts",
      "app/api/pull-requests/resolve/route.ts",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/pull-requests/pr-code-sessions.tsx",
      "lib/server/code-sessions/repository.ts"
    ]
  },
  "review": {
    "revision": 41,
    "fact": "agent:claude-code (MIN-1337: the list names the repository when a project links several; checked against app/api/pull-requests/route.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan of pull requests, new #security-scan; checked against lib/server/agent/pr-security-scan.ts, pr-security-payer.ts, pr-security-view.ts and components/pull-requests/pr-security-row.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1318: the code agent conversations a pull request lists and the one that watches it, in #review-pull-requests; checked against components/pull-requests/pr-code-sessions.tsx and lib/server/code-sessions/repository.ts; covered by unit tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1358: pull requests open in a side panel outside Code review, in #review-pull-requests, and View pull request opens it; checked against components/global-pull-request-panel.tsx, components/use-issue-menu-actions.tsx and lib/pr-comment-draft.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry whose window asks for the computer and takes custom instructions; checked against components/agent/build-actions.tsx and components/code-agent/code-launch-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (December UI & UX refinements: a link to a pull request minddy holds shows its state icon and its card; checked against components/markdown-link.tsx, components/editor/pull-request-links.tsx and components/editor/link-preview.tsx); agent:claude-code (December UI refinements: #review-pull-requests says that a link to a pull request opens in minddy, and how to open it on the forge, checked against lib/use-pull-request-link.ts, app/api/pull-requests/resolve/route.ts, components/markdown-link.tsx and components/markdown-link-menu.tsx; figure review-pull-requests-workflow recaptured with the labeled sections of the pull request list); agent:claude-code (MIN-1227: #several-pull-requests added for the **Pull requests** row of the issue panel and the status rule with several pull requests, and #link-work and #commits-without-pull-request no longer limit an issue to one open pull request; checked against components/issue-pull-requests-section.tsx, lib/forge-work-status.ts, lib/server/agent/pr-link.ts, lib/bulk-pull-request-links.ts and the locale's catalog; no figure shows these controls); agent:claude-code (UI refinements branch: es text updated from the English revision 33 (Launch the agent on a computer sending the prompt at once or keeping it in the message field, the Agent menus of notebook and page tasks and sections); facts as reviewed in en); agent:claude-code (MIN-1206 Agent button: the Build button renamed Agent and turned into a menu with no direct action, the issue panel actions menu without its destinations, and the destinations of the pull request right-click menu, written from components/agent/build-button.tsx, components/issue-side-panel.tsx and components/pull-requests/pr-context-actions.tsx); agent:claude-code (MIN-1206 follow-up: the pull request header button of #review-pull-requests, with Review the pull request and Custom…, written from components/pull-requests/pr-detail.tsx, components/agent/build-actions.tsx and lib/pr-review-prompt.ts); agent:claude-code (MIN-1206: Build button paragraphs of #external-coding-agents, #short-prompts-and-sending, #review-pull-requests and #decision written from components/agent/build-actions.tsx, build-button.tsx, use-issue-build.tsx, lib/prompt-delivery.ts, components/issue-side-panel.tsx, components/pull-requests/pr-detail.tsx, pr-unresolved-conversations.tsx, pr-review-comments.tsx and pr-context-actions.tsx; quoted labels checked against messages/en.json; covered by tests, no browser walkthrough; figure review-pull-requests-workflow not recaptured); agent:claude-code (card menu Merge: the merge confirmation now opens over the current page instead of opening the pull request's tab, checked against components/use-issue-menu-actions.tsx, components/pull-requests/pr-card-merge-host.tsx, components/pull-requests/pr-merge-dialog.tsx and lib/issue-menu-actions.test.ts; merged from a board card in a browser on a local candidate against the preview database with the demo forge; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1069: manual commit link paragraph of #commits-without-pull-request written from lib/server/git/commit-link.ts, components/link-commit-dialog.tsx, components/use-issue-menu-actions.tsx, components/issue-code-work-section.tsx and lib/server/mcp/tools.ts; quoted labels checked against messages/es.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1067: catch-up sentence of #commits-without-pull-request rewritten from app/api/cron/default-branch-commits/route.ts, vercel.json and the push warning of components/settings/project-git-section.tsx; code_work and reopen sentences checked against lib/server/issue-reads.ts, lib/server/agent/issue-status-sync.ts and lib/server/mcp/tools.ts; quoted labels checked against messages/*.json; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1037: commit tracking section #commits-without-pull-request written from lib/server/git/commit-ingest.ts, lib/forge-work-status.ts, lib/server/agent/pr-ingest-core.ts and components/issue-code-work-section.tsx; quoted labels checked against messages/*.json; the receiver was exercised against the preview database; no browser walkthrough; no figure shows this flow; existing figure kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1133: fix-prompt sentence of #review-pull-requests written from components/pull-requests/pr-readiness.tsx and pr-detail.tsx, label checked against messages/es.json; figure review-pull-requests-workflow recaptured on a local candidate with response-only demo data and inspected: property pills, branch row, merge state without inner chevron); agent:claude-code (merge state: the merging label shown until the forge confirms the merge, checked against components/pull-requests/use-pr-state-change.ts and pr-readiness.tsx, label checked against messages/es.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1318 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1227 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es UI refinements passages translated from en revision 33, informal register and locale glossary, labels taken from messages/es.json; self-reviewed; agent review, not human acceptance); agent:claude-code (es Agent button sentences translated from en, labels taken from messages/es.json; agent review, not human acceptance); agent:claude-code (es pull request header button sentences of #review-pull-requests translated from en, labels taken from messages/es.json; agent review, not human acceptance); agent:claude-code (es MIN-1206 Build button passages translated from the English revision, in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es card menu Merge clause, translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1069 paragraph translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1067 changed sentences; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1037 section translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1133 sentence translated from English; self-reviewed; agent review, not human acceptance); agent:claude-code (es sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "minddy-mcp",
    "git"
  ],
  "aliases": [
    "delegate-code-work",
    "plans-and-agents",
    "review-pull-requests"
  ],
  "tags": [
    "Encargar una incidencia a un agente de código externo",
    "Revisar una pull request vinculada"
  ],
  "figures": [
    {
      "id": "review-pull-requests-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/review-pull-requests-workflow.webp",
      "alt": "Pestaña Cambios de la PR de demostración abierta, con la fila Seguridad que indica Nada señalado, las diferencias de greeting y un aviso de autorización de GitHub no disponible.",
      "caption": "PR de demostración que sigue abierta, sin fusionar. Las diferencias eliminan los espacios alrededor del nombre y usan World para un valor vacío. Esta instancia no puede solicitar autorización de usuario de GitHub; la indicación de disponibilidad no concede permisos para fusionar ni demuestra que la CI del proveedor haya pasado.",
      "revision": 41,
      "reviewed": true,
      "capturedAt": "2026-12-29",
      "viewport": [
        1528,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "review-pull-requests-workflow"
  ]
}
---

minddy hace el seguimiento del trabajo; tu propio agente de código, como Claude Code, Codex o Cursor, modifica el código. Encarga la incidencia con su botón **Agente**, deja que el agente lea y actualice la incidencia a través de minddy MCP y revisa después la pull request vinculada en minddy antes de fusionarla. Numo no escribe código, no abre ramas ni ejecuta pruebas.

## Encargar una incidencia a un agente de código externo {#external-coding-agents}

Conecta primero tu agente a minddy MCP para que pueda leer el plan y actualizar sus tareas; consulta [Conectar un asistente externo al MCP de minddy](/docs/minddy-mcp#external-minddy-mcp). El agente se ejecuta en tu ordenador o en tu propio servicio, con tu propia suscripción o tus propios costes de API. minddy no le proporciona acceso al repositorio.

1. Abre la incidencia y describe el comportamiento esperado, las restricciones y las comprobaciones de aceptación. Escribe o revisa el plan en su pestaña Plan cuando el trabajo tenga varios pasos.
2. Haz clic en el botón **Agente** arriba a la derecha del panel de la incidencia. Abre un menú con los destinos a los que puede ir el prompt, cada destino con las mismas opciones: **Generar un plan** (o **Revisar el plan** si ya existe) para delimitar el trabajo sin programar, **Implementar la incidencia** para empezar el cambio, **Verificar la implementación** para que el agente revise el trabajo terminado frente al plan y los comentarios, o **Personalizado…** para escribir tu propia instrucción. Los mismos destinos aparecen en el menú del clic derecho de la tarjeta de la incidencia.
3. Elige el destino. **Iniciar un agente** abre una ventana que pide el ordenador, el agente y su modelo, después una conversación con el [agente de código](/docs/code-agent#start-code-conversation) de minddy en el modo Code del asistente, y envía el prompt al instante. Si tu agente ya está trabajando en la incidencia, se abre su conversación, con el prompt en su campo de mensaje. **Abrir en Claude Code**, con el nombre de cada aplicación de agente conectada al MCP de minddy, abre el prompt en esa aplicación; consulta [Prompts cortos y apertura en la aplicación de tu agente](#short-prompts-and-sending). **Copiar como prompt** lo copia para que lo pegues en tu agente, dentro de la copia de trabajo del repositorio. Entregar un prompt no ejecuta ningún modelo de IA de minddy ni consume cuota de IA.
4. Sigue el progreso del plan en la incidencia mientras el agente actualiza sus tareas a través de MCP. Responde a sus preguntas en el agente o añade las decisiones a la incidencia para que el siguiente prompt las incluya.

Cuando tu agente ha comentado la incidencia a través de MCP y llegan comentarios después, incluidos los traídos de una pull request vinculada, aparece sobre el campo de comentario el botón **Atender N comentarios nuevos**. Abre los mismos destinos que el botón **Agente**. El prompt pide al agente que lea esos comentarios a través de MCP y atienda cada uno; no los copia. Una respuesta bajo un comentario del agente sigue esperando hasta que el agente responda en ese hilo, aunque entretanto comente en otra parte de la incidencia; el prompt indica esos hilos y pide al agente que responda dentro de ellos. En un tablero, la tarjeta de la incidencia muestra cuántos comentarios esperan, un clic en ese número entrega el mismo prompt al primer destino y cada destino del menú del clic derecho de la tarjeta ofrece **Atender los comentarios nuevos**.

El contenido del prompt, la rama sugerida y las reglas de idioma se describen en [Encargar una incidencia a tu agente de código](/docs/issues#copy-issue-prompt).

### Prompts cortos y apertura en la aplicación de tu agente {#short-prompts-and-sending}

En cuanto un agente está conectado al MCP de minddy en tu cuenta, los prompts de las incidencias se vuelven cortos: nombran la incidencia y piden al agente que la lea con `minddy_get_issue`, pasando el brief de la tarea. El resultado empieza por ese brief, es decir, el procedimiento que de otro modo lleva el prompt completo: el estado del plan, la rama que hay que continuar y qué guardar y comunicar. Sin un agente conectado, minddy copia el prompt completo. Un prompt para **Iniciar un agente** siempre es corto, ya que ese agente trabaja a través del MCP de minddy. Los prompts de las pull requests, de las tareas del cuaderno y de los asistentes de configuración siguen siendo completos.

Cuando Claude Code, Codex o Cursor está conectado al MCP de minddy, el menú **Agente** ofrece **Abrir en Claude Code**, **Abrir en Codex** o **Abrir en Cursor** para cada uno. No hay nada que activar. El prompt se abre en la aplicación de escritorio del agente como un borrador que revisas y envías tú. También se copia, por si la aplicación no se abre, y un prompt demasiado largo para la aplicación solo se copia. En el diseño móvil, minddy no ofrece ninguna aplicación y copia el prompt. En la aplicación de escritorio de minddy, abrir una aplicación requiere una versión que lo admita; una anterior solo ofrece la copia.

### Mantener el trabajo vinculado a la incidencia {#link-work}

Cuando el repositorio está vinculado al proyecto, mantén el identificador de la incidencia en el nombre de la rama, en el título de la pull request o en una línea `Fixes MIN-42`. minddy vincula entonces la pull request a la incidencia, y los prompts siguientes indican al agente que continúe la pull request abierta en su rama. Para vincular una incidencia a mano, usa **Vincular una incidencia** en la pull request: la paleta de comandos se abre con las incidencias del proyecto y la elegida se vincula tras confirmar. Su búsqueda acepta un identificador o palabras del título, y una descripción también muestra incidencias del proyecto encontradas [por el sentido](/docs/navigation#search-by-meaning) bajo **Relacionadas por significado**.

Desde un tablero, haz clic derecho en una incidencia y elige **Vincular a una pull request** para escoger en la paleta de comandos una de las pull requests abiertas de su proyecto, incluidos los borradores. La opción solo aparece cuando ese proyecto tiene al menos una a la que la incidencia aún no está vinculada. Con varias incidencias seleccionadas, **Acciones** ofrece la misma opción para toda la selección, y **Vincular las demás incidencias a #N** cuando algunas ya tienen la pull request N; al hacer clic derecho en una de las incidencias seleccionadas también aparece **Vincular las demás incidencias a #N**. **Vincular a una pull request** vincula las incidencias seleccionadas que aún no tienen esa pull request; **Desvincular N incidencias de sus pull requests** quita todos los vínculos de la selección, después de que lo confirmes. Los vínculos aparecen al instante en las tarjetas, y cada tarjeta pasa enseguida al estado que implican sus pull requests, por ejemplo **En revisión** mientras una esté abierta; un vínculo rechazado desaparece cuando el tablero se actualiza. Una tarjeta con una pull request abierta muestra su número, coloreado según su estado, y su preparación para la fusión, el mismo indicador que en **Revisión de código**; cuando la fusión automática está activada, su descripción emergente añade **Fusión automática** tras el estado. Pasa el puntero por el número, o por la etiqueta de la pull request en la parte superior del panel de la incidencia, para ver el repositorio, el estado y el título de la pull request y, mientras esté abierta o en borrador, cómo van sus comprobaciones. Haz clic en la tarjeta para abrir la pull request.

Cuando una incidencia tiene una pull request vinculada, su menú del clic derecho agrupa las acciones de esa pull request en un submenú **Pull request**. **Ver pull request** abre la pull request en un [panel lateral](#review-pull-requests) sobre el tablero. **Fusionar** aparece cuando la pull request está abierta y puede fusionarse, y tu cuenta del proveedor puede escribir en el repositorio; abre la confirmación de fusión habitual de la pull request sobre la página en la que estás, donde eliges el método y el mensaje del commit, o usas **Fusionar con Numo**. **Activar la fusión automática** aparece mientras la pull request todavía no puede fusionarse y el repositorio permite la fusión automática; **Desactivar la fusión automática** lo sustituye cuando la fusión automática está activada. **Vincular a una pull request** vincula la incidencia a otra pull request abierta del proyecto. **Desvincular de la pull request**, aparte y en rojo al final del submenú, quita el vínculo después de que lo confirmes.

En **Ajustes de la cuenta → Incidencias → Iniciar una incidencia**, **Iniciar la incidencia o la tarea cuando copio su prompt** pasa a «En curso» una incidencia o una tarea del cuaderno que aún no ha empezado cuando entregas su prompt de implementación, sea cual sea el destino. Déjalo desactivado si solo copias prompts para leerlos. Las tareas y las secciones del cuaderno de tareas y de las páginas ofrecen los mismos destinos desde sus menús **Agente**; consulta las guías del [cuaderno de tareas](/docs/task-notebook#task-notebook) y de [Páginas](/docs/pages#page-editor).

### Incidencias con varias pull requests {#several-pull-requests}

Una incidencia puede tener varias pull requests, en cualquier estado. El panel de la incidencia las muestra todas en **Pull requests**, primero las abiertas y los borradores. Haz clic en una pull request para abrirla. El icono de enlace de esa fila vincula otra pull request abierta del proyecto, y **Desvincular la pull request #N**, junto a cada una, quita su vínculo después de que lo confirmes, sin cambiar el estado de la incidencia. La tarjeta, la parte superior del panel y el submenú **Pull request** muestran solo una: la abierta o en borrador actualizada más recientemente, o la última actualizada cuando todas están terminadas.

El estado de la incidencia las tiene todas en cuenta. Mientras una esté abierta, la incidencia está **En revisión**; cuando solo quedan borradores, está **En curso**. Una fusión la pasa a **Hecha** cuando ninguna de las demás está abierta o en borrador, y no reabre una incidencia que ya hayas marcado como **Hecha**. Cuando la última se cierra sin fusionarse, la incidencia pasa a **Hecha** si otra se fusionó mientras tanto. Una pull request abierta después devuelve la incidencia a revisión.

### Trabajo subido sin pull request {#commits-without-pull-request}

minddy también sigue el trabajo que se sube directamente al repositorio vinculado, con la misma convención de identificador:

- Un commit cuyo mensaje cita `MIN-42`, en cualquier rama, se vincula a la incidencia y la pasa a **En curso** si no había empezado. Un mismo commit puede citar varias incidencias.
- Un commit que llega a la rama predeterminada con una palabra de cierre delante del identificador, como `Fixes MIN-42`, `Closes MIN-42` o `Resolves MIN-42`, pasa la incidencia a **Hecha**. Una simple mención en la rama predeterminada no la completa.
- Una rama subida cuyo nombre contiene el identificador, como `min-42-keyboard-navigation`, pasa la incidencia a **En curso**.

El panel de la incidencia muestra estos commits en **Commits**, con su título, autores, fecha y SHA corto, y estas ramas en **Ramas**; cada línea lleva a la forja. Un autor que forma parte del proyecto y ha conectado esa cuenta de la forja aparece con su nombre y avatar de minddy; cualquier otra persona aparece con su cuenta de la forja. Un commit firmado por varias personas muestra a todos sus autores. La actividad de la incidencia registra cada push en una línea, por ejemplo «ha subido 3 commits». Para nombrar una rama a partir de una incidencia, abre el menú de acciones de la incidencia y elige **Copiar el nombre de la rama**.

Una pull request tiene prioridad. Los commits subidos a la rama de una pull request abierta o en borrador, y el commit que produce su fusión, pertenecen a esa pull request: aparecen en ella, y el estado de la incidencia sigue a la pull request. Un commit de cierre subido fuera de ella completa la incidencia en cuanto ninguna de sus pull requests está abierta o en borrador. Esto vale para las incidencias vinculadas a la pull request: un commit de esa rama que nombra otra incidencia sigue siendo trabajo propio de esa incidencia. Un commit nunca hace retroceder una incidencia, no la saca de **Cancelada** ni de **Duplicada** y no sustituye un estado más avanzado. Una pull request cerrada no devuelve a **Pendiente** una incidencia que un commit completó mientras la pull request estaba abierta.

Cuando el mensaje de un commit no cita la incidencia, vincula el commit a mano: abre el menú de acciones de la incidencia, elige **Vincular un commit** y pega el SHA del commit o su URL en la forja. Marca **Este commit completa la incidencia** para contarlo como un commit de cierre. El vínculo cambia el estado como un commit subido, y la actividad lo registra, por ejemplo «ha vinculado el commit 8963588». El trabajo que pasó por una pull request se vincula con esa pull request: un commit de una pull request vinculada a la incidencia se rechaza, y el mensaje nombra la pull request. Para desvincular un commit, selecciona **Desvincular commit** en su fila de **Commits** y confirma; la incidencia mantiene su estado. Numo vincula y desvincula un commit cuando se lo pides, y un agente conectado por el MCP de minddy usa `minddy_link_commit` y `minddy_unlink_commit`.

minddy ve un commit una vez subido; el trabajo que solo existe en tu ordenador no se sigue. Si un push pasó desapercibido, minddy vuelve a leer la rama predeterminada cada 15 minutos, y también cuando abrir **Revisión de código** actualiza las pull requests del repositorio. Los commits reescritos por un rebase o un push forzado siguen en la lista. En GitHub, la instalación de minddy debe aceptar el evento Push; mientras no lo haga, los ajustes **Git** del proyecto muestran un enlace para aceptar en GitHub los permisos actualizados de minddy, y los push a una rama no se ven; en GitLab, minddy activa los eventos de push en el hook del proyecto que gestiona. Un agente conectado por el MCP de minddy lee los commits y las ramas que citan una incidencia, incluidos los de sus pull requests, en el campo `code_work` de `minddy_get_issue`; cambiar el estado a mano los mantiene vinculados. Cuando un commit de cierre o una pull request fusionada completó la incidencia, un agente que escribe otro estado con `minddy_update_issues` la deja completada, salvo que pase `reopen: true` porque pediste reabrir el trabajo.

## Revisar una pull request vinculada {#review-pull-requests}

Abre la pull request vinculada a una incidencia o búscala en la lista de pull requests. Si un proyecto vincula varios repositorios, cada fila de la lista indica el suyo. Sigue siendo necesario acceder al repositorio; pertenecer al proyecto no concede permisos del proveedor Git.

Fuera de **Revisión de código**, una pull request se abre en un panel lateral sobre la página en la que estás: desde una incidencia, una mención, un enlace, una conversación, el Inicio, la **Bandeja de entrada** o la paleta de comandos. Ahí puedes hacer todo lo que ofrece su página completa, y luego cerrar el panel y seguir donde estabas. El panel es tan estrecho como el de la incidencia, así que el estado de la pull request y su fusión están en el menú **Acciones de la pull request** (`…`). **Ampliar** abre la página completa en **Revisión de código**. Un comentario empezado se conserva al ampliar o cerrar el panel, hasta que recargues minddy. Para abrir la página completa en una pestaña nueva, mantén pulsada la tecla ⌘ o Ctrl al hacer clic en una pull request de una incidencia.

Cuando abres un enlace a una pull request desde un comentario, una página o una respuesta de Numo, la pull request se abre en minddy si su repositorio está vinculado a uno de tus proyectos. El enlace lleva el icono de su estado; pasa el puntero por encima para ver su título y su CI. Para abrirla en el proveedor Git desde un comentario o una respuesta, mantén pulsada la tecla ⌘ o Ctrl al hacer clic.

Lee la descripción y la actividad y después los archivos modificados y los bloques de diferencias. Abre las conversaciones sin resolver y responde en el hilo correspondiente en lugar de crear un comentario aparte. Para devolver a tu agente los comentarios pendientes, abre **Ver conversaciones** y usa **Corregir todo**, o **Corregir** bajo una conversación. Como el botón **Agente**, cada uno abre un menú con **Iniciar un agente**, cada aplicación conectada y **Copiar como prompt**. El botón de la parte superior de una pull request abierta entrega la pull request completa: en cada destino de su menú, **Revisar la pull request** pide a tu agente que señale los problemas sin cambiar nada, y **Personalizado…** recibe tus propias instrucciones. En **Iniciar un agente**, las escribes en la ventana de inicio. Cuando falla una comprobación, queda una conversación sin resolver o la rama tiene conflictos o está desactualizada, el botón muestra **Corregir la pull request**, y cada destino ofrece primero esa corrección: pide a tu agente que lo corrija todo. Si no, el botón muestra **Iniciar un agente** en la aplicación de escritorio de minddy y **Agente** en los demás casos. Marcar archivos como revisados registra su lectura, pero no constituye una aprobación del proveedor. Comprueba los commits, los resultados de CI y las incidencias vinculadas para confirmar que el cambio propuesto cubre el trabajo solicitado.

Cuando el agente de código ha trabajado en la pull request, la página muestra esas conversaciones en **Conversaciones de agente**, debajo de los checks y las revisiones; haz clic en una para abrirla. La que tiene activada la [**Corrección automática**](/docs/code-agent#code-agent-auto-fix) para esta pull request aparece primero e indica **Vigila esta pull request**, hasta que la corrección automática se detiene o la pull request se fusiona o se cierra. La lista contiene tus conversaciones y las que el proyecto puede leer: la conversación personal de otro miembro no aparece.

En una descripción, un comentario o la diferencia de una imagen, haz clic en una imagen para abrirla en toda la ventana; la diferencia de una imagen abre por separado sus lados **Antes** y **Después**. Usa **Cerrar** o Escape para volver a la pull request.

Menciona `@numo` en un comentario de la pull request para pedir a Numo una revisión de solo lectura en una conversación. Numo lee la pull request y responde; no sube commits. Una mención escrita en el proveedor Git solo cuenta si su autor está vinculado al propietario o a un Miembro (no a un lector) de un proyecto que vincula el repositorio, y su uso se imputa al propietario de ese proyecto.

Lo que se escribe en una pull request o merge request vinculada también aparece en los comentarios de cada incidencia a la que está vinculada: los comentarios de la conversación, el mensaje de una revisión enviada y los comentarios sobre el código con el archivo, la línea y, en GitHub, el fragmento al que se refieren, con las respuestas agrupadas debajo. Los comentarios de bots se quedan en la pull request, salvo los comentarios sobre el código. Una edición actualiza la copia, y un comentario eliminado en GitHub aparece como eliminado; GitLab no notifica las eliminaciones. Cada vez que una pull request se vincula a una incidencia, a mano o porque su rama, su título o su descripción nombra la incidencia, se traen los comentarios que ya tiene con la fecha en que se escribieron, aunque sea anterior a la creación de la incidencia. Responde bajo uno de estos comentarios para contestar en la pull request con tu propia cuenta de Git, como en la vista de la pull request; una conversación sobre el código también muestra **Resuelta** u **Obsoleto** y ofrece **Resolver** o **Reabrir**. Las copias en sí no se pueden editar en minddy.

![Pestaña Cambios de la PR de demostración abierta, con la fila Seguridad que indica Nada señalado, las diferencias de greeting y un aviso de autorización de GitHub no disponible.](/documentation/es/review-pull-requests-workflow.webp)

### Análisis de seguridad {#security-scan}

Cuando se abre una pull request en un repositorio vinculado a un proyecto, un modelo de IA pequeño lee el código que cambia y busca riesgos de seguridad, como una inyección, un control de acceso ausente, un secreto expuesto o un cifrado débil. Con cada commit nuevo, minddy solo vuelve a leer los archivos cuyos cambios son nuevos y conserva su resultado para los demás. Analiza un borrador cuando está listo para revisión. El resultado es la fila **Seguridad**, la primera de las propiedades de la pull request. Se queda en minddy: no se publica nada en GitHub ni en GitLab, y el análisis nunca bloquea la fusión.

La fila indica **Análisis en curso** y después **Nada señalado** o cuántos archivos hay que comprobar. Haz clic en ella para leer, para cada archivo señalado, el tipo de riesgo y una explicación breve, y haz clic en la ruta de un archivo para abrirlo en **Cambios**. Usa **Descartar** con un aviso que ya has comprobado: sigue descartado mientras no cambien esas líneas. Para pasar los avisos a un agente, abre en el mismo lugar el menú **Agente** y elige **Iniciar un agente**, una aplicación conectada o **Copiar como prompt**. Mientras quede un archivo por comprobar, el menú del botón de la parte superior de la pull request ofrece lo mismo: **Corregir los riesgos de seguridad**. El prompt dice que proceden de un modelo pequeño que a veces se equivoca: el agente comprueba primero cada uno y no cambia nada si es una falsa alarma. En una conversación que tiene activada la [**Corrección automática**](/docs/code-agent#code-agent-auto-fix) para la pull request, minddy los envía por su cuenta.

**Nada señalado** no significa que el código sea seguro. El modelo puede señalar código correcto y pasar por alto problemas reales, así que sigue revisando la pull request como siempre. Solo lee archivos de código, sin las pruebas, los documentos, las imágenes, los lockfiles, las traducciones ni los archivos generados. Una pull request grande se lee en varias partes, y lo que no cupo en un análisis se lee en el commit siguiente. Los archivos que el análisis no pudo leer se cuentan debajo del resultado, y la fila indica entonces **Nada señalado, análisis parcial** si en el resto no apareció nada.

El análisis usa la IA de quien creó la pull request cuando su cuenta de GitHub o GitLab está conectada a la cuenta de minddy de un miembro del proyecto, salvo los lectores. Si no, o cuando esa IA no puede hacerlo, usa la del propietario del proyecto. Hace falta un **Modelo de decisión** en [**Decisiones**](/docs/ai-settings-and-usage#ai-keys-and-models), en los ajustes de IA de esa persona. Nunca se usa la IA de alguien que ha [ocultado el proyecto](/docs/projects#hide-project). Cuando ninguna de las dos puede hacerlo, la fila indica **Sin analizar** y el motivo. minddy analiza una pull request 20 veces al día como máximo.

Para desactivar el análisis, el propietario del proyecto abre la pestaña **Git** de los ajustes del proyecto y desactiva **Buscar riesgos de seguridad en las pull requests**. La fila desaparece entonces de las pull requests del proyecto.

### Revisión y fusión {#decision}

Usa **Solicitar revisión** para elegir un revisor cuando haga falta una segunda revisión. Comprueba si es borrador o está lista para revisión, las discusiones abiertas, las revisiones solicitadas y la política de fusión del proveedor.

Fusiona solo después de satisfacer los controles y revisiones aplicables y cuando tu cuenta del proveedor tenga permiso. **Fusionar con Numo** permite que Numo redacte el título y la descripción del commit de fusión a partir de la pull request y fusione en cuanto estén listos. El mensaje cuenta en tu uso de IA y aparece en tu historial de uso como **Mensaje de fusión de una pull request**. Cuando agotas tu uso de IA, Numo no escribe nada y la pull request no se fusiona: fusiónala sin Numo. Mientras el proveedor fusiona, el estado de fusión muestra **Fusionando…**; la pull request aparece como fusionada solo cuando el proveedor lo confirma. El proveedor Git puede rechazar una acción visible. Si el estado mostrado parece desactualizado, actualiza y consulta el proveedor antes de repetir la acción. Una vista previa vinculada depende de un despliegue real del proveedor.

Haz clic derecho en una pull request de la lista para cambiar su estado, fusionarla o encargársela a un agente sin abrirla. Una pull request abierta ofrece **Convertir en borrador** y **Cerrar pull request**, un borrador ofrece **Lista para revisión** y **Cerrar pull request**, y una cerrada ofrece **Reabrir**; cada cambio pide confirmación. Una pull request fusionada no ofrece ningún cambio de estado. Las acciones de escritura solo aparecen cuando tu cuenta del proveedor puede escribir en el repositorio y no están disponibles hasta que el menú vuelve a leer la pull request. **Fusionar** aparece cuando la pull request está abierta, no es un borrador y puede fusionarse; abre la pull request en su confirmación de fusión habitual. Una pull request abierta también muestra los destinos del botón de su parte superior, cada uno con **Revisar la pull request**, **Personalizado…** y, cuando falla una comprobación, hay una conversación sin resolver o la rama tiene conflictos o está desactualizada, primero **Corregir la pull request**. En esos casos también aparece **Corregir con Numo**: envía un prompt a Numo con la pull request como contexto. Numo puede leer la pull request, responder a una conversación de revisión que no requiere cambios en el código y resolver las conversaciones que la rama ya atiende, pero no modifica el código ni hace push de commits; para los cambios de código, usa **Corregir la pull request**. Los permisos y la posibilidad de fusionar se vuelven a comprobar al confirmar.
