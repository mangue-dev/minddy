---
{
  "id": "projects",
  "locale": "es",
  "title": "Proyectos y miembros",
  "shareHighlights": [
    {
      "text": "Proyectos",
      "tone": "lavender",
      "icon": "folder"
    },
    {
      "text": "miembros",
      "tone": "sage",
      "icon": "team"
    }
  ],
  "summary": "Configura un proyecto de minddy, invita a colaboradores, elige qué pueden hacer su propietario, sus miembros y sus lectores, y transfiere la propiedad.",
  "topic": "Primeros pasos",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "S05",
    "S06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 41,
  "sourceRevision": 39,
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
      "desktop",
      "components/home/home-invitations.tsx",
      "lib/server/invite-link.ts",
      "components/invite-link-landing.tsx",
      "components/project-welcome-card.tsx"
    ],
    "evidence": [
      "lib/server/view-shares.ts",
      "content/knowledge/settings-and-data.md",
      "components/settings/project-general-section.tsx",
      "components/inbox-content.tsx",
      "components/home/onboarding-join-dialog.tsx",
      "components/project-members.tsx",
      "lib/server/update-project.ts",
      "lib/project-key.ts",
      "components/project-context-actions.tsx",
      "components/projects/project-trash-dialog.tsx",
      "components/settings/project-visibility-section.tsx",
      "components/settings/account-hidden-projects-section.tsx",
      "lib/use-hidden-projects.ts",
      "lib/use-offered-projects.ts",
      "components/global-board.tsx",
      "app/api/me/issues/export/route.ts",
      "lib/server/cycles.ts",
      "lib/server/hidden-projects.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/settings/project-identity-header.tsx",
      "components/settings/inline-edit-field.tsx",
      "components/project-categories.tsx",
      "lib/server/categories.ts",
      "components/settings/project-settings-page.tsx",
      "components/create-project-wizard.tsx",
      "lib/project-draft.ts",
      "lib/members-api.ts",
      "lib/server/collaborators.ts",
      "lib/collaborator-search.ts",
      "components/collaborator-suggestions.tsx",
      "app/api/me/collaborators/route.ts",
      "components/ui/confirm-delete-dialog.tsx",
      "components/stats/project-statistics.tsx",
      "components/stats/issue-graph.tsx",
      "components/stats/issue-graph-canvas.tsx",
      "components/stats/issue-graph-viewer.tsx",
      "lib/project-stats.ts",
      "lib/issue-graph-layout.ts",
      "app/api/projects/[id]/pull-request-stats/route.ts",
      "components/settings/ai-instructions-section.tsx",
      "components/ai-instruction-proposal-card.tsx",
      "lib/ai-instructions.ts",
      "lib/server/ai-instruction-proposals.ts",
      "lib/server/numo/wake-context.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/share-stats.ts",
      "lib/settings-sections.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/project-presence.ts",
      "components/auth/auth-entry.tsx",
      "app/(auth)/login/page.tsx",
      "app/(auth)/signup/page.tsx",
      "lib/server/invitation-token.ts",
      "lib/server/invite-link.ts",
      "proxy.ts"
    ]
  },
  "review": {
    "revision": 41,
    "fact": "agent:claude-code (MIN-1277: the Secrets tab every role sees and what a transfer does to its access, checked against lib/settings-sections.ts and lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: Share is back in a feedback request's header on a phone; checked against components/feedback/feedback-team-page.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: invitations on Home without Numo's message, and the suggested instruction shown in project settings only; checked against components/home/home-invitations.tsx and components/settings/ai-instructions-section.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1321: members and readers also open the Code tab of the project settings; checked against lib/settings-sections.ts and its test; no figure affected); agent:claude-code (December UI refinements: figures project-statistics and project-issue-graph recaptured: statistics cards are gray without a border; browser clock stopped on 2026-11-01, where the Lumen demo history ends; checked against components/stats/project-statistics.tsx; text unchanged); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/settings/project-settings-page.tsx and lib/settings-sections.ts and messages/es.json); agent:claude-code (UI refinements branch: es text updated from the English revision 32 (Leave project from the sidebar, the invitation card on the sign-in screen for email invitations and invite links); facts as reviewed in en); agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1106: joining by invite link while an email invitation waits keeps the stronger role and notifies its sender, checked against supabase/migrations/20270109200228_invite_link_join_keeps_invitation_role.sql and lib/server/invite-link.ts, probed on the preview database in a rolled-back transaction; not exercised in a browser; no figure affected); agent:claude-code (MIN-1106: an invitation link opened while signed in with the invited address, or after confirming it, now shows the project with Join instead of accepting at once; checked against app/(app)/invitations/[token]/page.tsx, components/invitation-landing.tsx and messages/*.json (Projects inviteLinkTitle and join); not exercised in a browser; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1089 follow-up: several addresses separated by commas in the invitation field, the viewer's own member line reading You, and the link tab showing an existing link with Copy link and Manage link, checked against components/project-members.tsx, lib/invite-emails.ts, components/project-share-panel.tsx and messages/*.json, and exercised in a browser on a local candidate against the preview database; figure project-members recaptured); agent:claude-code (MIN-1089: new section #share-panel and the first sentence of #project-members: the Share button and panel, presence dots and header avatars, the two tabs named after the project and after the view, page or database on screen, the guest count beside Members, command palette and context-menu entries; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment, desktop and phone layouts, with two accounts; labels checked against messages/es.json; not exercised by this reviewer; no figure affected, existing figures kept); agent:claude-code (MIN-1065 follow-up: role table and guest-limit sentence reworded from publication links to share links to match the Share page dialog labels of messages/es.json; no behavior change documented; no figure affected); agent:claude-code (MIN-1065: the owner-only Shared items tab, its rows, 30-day counts and Disable link action, the public-link visitor row and the guest-limit sentence, checked against components/settings/project-shares-section.tsx, lib/server/share-stats.ts, lib/settings-sections.ts and components/settings/project-settings-page.tsx; labels checked against messages/es.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no figure shows the tab, existing figures kept; no screenshot recaptured); agent:claude-code (MIN-962: #project-settings, Categories and AI instructions paragraphs, source audit against components/settings/project-settings-page.tsx, lib/settings-sections.ts and components/project-members.tsx; tab labels checked against messages/*.json; no browser walkthrough; no figure shows a member's settings; existing figures kept, not recaptured); agent:claude-code (MIN-1016: Numo sentence of #hide-project, source audit against lib/server/hidden-projects.ts, lib/server/assistant/execute-tool.ts, lib/server/numo/journal-prompt.ts, memory-prompt.ts, home-brief.ts and wake-context.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-988: AI instructions tab in the tab list, new sections #ai-instructions and #ai-instruction-suggestions, source audit against components/settings/ai-instructions-section.tsx, components/ai-instruction-proposal-card.tsx, lib/ai-instructions.ts, lib/server/update-project.ts, lib/server/ai-instruction-proposals.ts and messages/*.json; no browser walkthrough; no figure shows this tab; existing figures kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 collaboration board: Sharing tab and Shared items rewritten against components/settings/project-shares-section.tsx, components/settings/collaboration-board-group.tsx, lib/settings-sections.ts and messages/*.json; the tab, its board card and the row switch were exercised in a browser on a local candidate against the preview database; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060 optional Feedback tab: the board card rows, the On the board switch and the More actions menu with Copy link, checked against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx and messages/*.json, and exercised in a browser on a local candidate; no figure affected); agent:claude-code (MIN-1060: the Feedback tab row of the board card links to the Feedback settings, checked against components/settings/collaboration-board-group.tsx; no figure affected); agent:claude-code (MIN-1060 tab order: the Tab order row, checked against components/settings/board-tab-order.tsx; no figure affected); agent:claude-code (invite suggestions: people from your other projects now appear in a menu under the field, picked with the pointer or the arrows and Enter, checked against components/collaborator-suggestions.tsx and components/project-members.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: sentence on inviting without application email (Invite people card note, Inbox, invite link, Extend invitation), checked against components/project-members.tsx, lib/server/members.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (es MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1321 sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es UI refinements passages translated from en revision 32, informal register and locale glossary, labels taken from messages/es.json; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1105 passages translated from en with catalog UI labels from messages/es.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (es MIN-1089 follow-up sentences, translated from the English revision 28 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1089 Share panel section and opening sentence, translated from the English revision 27 with catalog UI labels, in the locale's register and glossary; reviewed sentence by sentence against the English; agent review, not human acceptance); agent:claude-code (es MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1065 Shared items section, visitor row and guest-limit sentence, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-962 passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1016 sentence written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: es changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (es sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "git",
    "trash-and-recovery",
    "notifications-and-inbox",
    "permissions-and-public-links",
    "glossary-and-data-model"
  ],
  "aliases": [
    "project-settings",
    "project-members"
  ],
  "tags": [
    "Configurar un proyecto",
    "Invitar personas a un proyecto"
  ],
  "figures": [
    {
      "id": "project-settings-steps",
      "kind": "screenshot",
      "src": "/documentation/es/project-general.webp",
      "alt": "Cabecera del proyecto con el icono y su distintivo de edición, el nombre, la clave y las cifras Incidencias, Miembros, Objetivos, Categorías y Creado.",
      "caption": "Selecciona el icono, el nombre o la clave para cambiarlos ahí mismo; mover el proyecto a la papelera sigue siendo una acción aparte, más abajo.",
      "revision": 41,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        359
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-members-steps",
      "kind": "screenshot",
      "src": "/documentation/es/project-members.webp",
      "alt": "Tarjeta «Invitar a personas», luego la tarjeta «Enlace de invitación» con «Se une como Miembro» y su botón «Copiar enlace», sobre la tarjeta Miembros, que lista tres miembros de demostración con la persona propietaria identificada.",
      "caption": "Invita por correo o comparte el enlace de invitación, e identifica al propietario antes de retirar el acceso de un miembro.",
      "revision": 41,
      "reviewed": true,
      "capturedAt": "2026-12-09",
      "viewport": [
        948,
        600
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-statistics-steps",
      "kind": "screenshot",
      "src": "/documentation/es/project-statistics.webp",
      "alt": "Secciones Ritmo, Estado actual y Colaboradores de un proyecto con unas mil incidencias: barras semanales de incidencias creadas y hechas, una barra de estados, indicadores de salud y una barra de estados por persona.",
      "caption": "El ritmo compara las últimas cuatro semanas con las cuatro anteriores; las incidencias vencidas y estancadas señalan el trabajo que conviene revisar.",
      "revision": 41,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        906
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-issue-graph",
      "kind": "screenshot",
      "src": "/documentation/es/project-issue-graph.webp",
      "alt": "Grafo de las incidencias abiertas agrupadas en burbujas de color por objetivo alrededor de anclas cuadradas, con flechas grises de la incidencia principal a la subincidencia, flechas rojas de bloqueo, vínculos Relacionada en discontinuo, líneas grises entre objetivos, la leyenda, el interruptor Incluir incidencias y objetivos cerrados y el botón Ampliar el grafo arriba a la derecha.",
      "caption": "Pasa el cursor sobre un punto para leer su incidencia y resaltar sus vínculos; selecciónalo para abrir la incidencia en el panel lateral.",
      "revision": 41,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        862
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-settings-steps",
    "project-members-steps",
    "project-statistics-steps",
    "project-issue-graph"
  ]
}
---

Un proyecto reúne incidencias, objetivos, páginas y las personas que trabajan en ellos. Su único propietario gestiona los ajustes administrativos y los roles. Los miembros trabajan con el contenido e invitan a personas, y los lectores lo siguen; unos y otros pueden abandonar el proyecto. Consulta el apartado correspondiente para configurar el proyecto, decidir quién puede hacer qué, transferir la propiedad o resolver un problema de invitación.

## Configurar un proyecto {#project-settings}

Abre el proyecto y después sus ajustes. Los ajustes del proyecto pertenecen a su propietario. Los miembros y los lectores, sea cual sea su rol, solo ven cuatro pestañas: **General**, donde consultan la identidad y las estadísticas del proyecto, lo ocultan para sí mismos o lo abandonan, **Miembros**, que lista a las personas del proyecto, y **Código**, donde eligen [la carpeta del proyecto en sus propios ordenadores](/docs/code-agent#code-agent-setup). La cuarta, **Secretos**, contiene [las contraseñas, los tokens y los archivos del proyecto](/docs/secrets): quien no tiene acceso a ellos solo ve a quién pedirlo.

La pestaña **General** empieza con la identidad del proyecto: su icono, su nombre y su clave, y después cinco cifras: **Incidencias**, **Miembros**, **Objetivos**, **Categorías** y **Creado**. Como propietario, cambias el icono, el nombre y la clave donde se muestran; ya no hay botón Guardar. Selecciona el icono y elige **Nueva esfera** (solo aparece mientras ninguna imagen cubra la esfera), **Subir una imagen**, **Importar desde un sitio web…**, que pide la dirección del sitio e importa su icono al elegir **Importar**, o, si hay una imagen, **Quitar la imagen**, que pide confirmación antes porque la imagen se elimina. Selecciona el nombre o la clave para editarlos: en un ordenador se convierten en un campo donde Intro o salir del campo guarda y Escape cancela; en un teléfono se abre una hoja con **Guardar**. El nombre no puede quedar vacío. La clave se normaliza a mayúsculas y debe tener de 2 a 5 letras (A–Z); si no, aparece un error y la clave no se guarda. Revisa los identificadores resultantes después de cambiarla. El icono solo distingue el proyecto en la navegación; no modifica la pertenencia al proyecto. Los miembros y los lectores ven el mismo encabezado sin estos controles.

Debajo de la cabecera aparecen las estadísticas del proyecto, calculadas con sus propios datos y visibles para todas las personas del proyecto. **Ritmo** compara las incidencias hechas en las últimas cuatro semanas con las cuatro semanas anteriores, indica si el backlog creció o se redujo en ese periodo y da el plazo mediano entre la creación y **Hecha** en los últimos 90 días; su gráfico muestra las incidencias creadas y hechas cada semana durante doce semanas. **Estado actual** reparte todas las incidencias por estado y cuenta las incidencias abiertas vencidas, sin asignar o estancadas, es decir, en curso o en revisión sin cambios desde hace 14 días. Cuando hay pull requests vinculadas a las incidencias del proyecto, **Pull requests** muestra cuántas se fusionaron, el tiempo mediano hasta fusionar, la proporción de incidencias hechas entregadas con una pull request fusionada y las fusiones por semana. **Colaboradores** lista quién hizo más incidencias en los últimos 90 días y reparte las incidencias de cada persona por estado: las abiertas tal como están, las cerradas en esos 90 días. **Grafo de incidencias** dibuja las incidencias abiertas vinculadas por una relación o una incidencia principal, coloreadas según su estado, con flechas de la incidencia principal a la subincidencia y de la que bloquea a la bloqueada. Las incidencias se agrupan en una burbuja de color por objetivo, alrededor de un cuadrado que representa el objetivo y lleva sus propias relaciones; una línea gris entre dos objetivos resume los vínculos entre sus incidencias, que aparecen al pasar el cursor sobre una de ellas. Si hay muchas incidencias, se conservan las más conectadas de cada objetivo y la burbuja indica cuántas quedan ocultas. Selecciona una incidencia para abrirla en el panel lateral, o el cuadrado de un objetivo para abrir el objetivo; **Incluir incidencias y objetivos cerrados** añade el trabajo terminado. **Ampliar el grafo**, arriba a la derecha del grafo, lo abre a pantalla completa y dibuja más incidencias cuando la tarjeta oculta algunas: haz zoom con la rueda, un pellizco o los botones, y arrastra para desplazarte. Pasa el puntero sobre una incidencia para ver su tarjeta completa y los identificadores de las incidencias vinculadas, o sobre el cuadrado de un objetivo para ver la tarjeta del objetivo. Las incidencias canceladas y duplicadas nunca cuentan como hechas. Pasa el cursor sobre una barra o ponle el foco para leer sus cifras exactas. Numo y los clientes de minddy MCP leen las mismas cifras, con las propias incidencias vencidas y estancadas.

![Secciones Ritmo, Estado actual y Colaboradores de un proyecto con unas mil incidencias: barras semanales de incidencias creadas y hechas, una barra de estados, indicadores de salud y una barra de estados por persona.](/documentation/es/project-statistics.webp)

![Grafo de las incidencias abiertas agrupadas en burbujas de color por objetivo alrededor de anclas cuadradas, con flechas grises de la incidencia principal a la subincidencia, flechas rojas de bloqueo, vínculos Relacionada en discontinuo, líneas grises entre objetivos, la leyenda, el interruptor Incluir incidencias y objetivos cerrados y el botón Ampliar el grafo arriba a la derecha.](/documentation/es/project-issue-graph.webp)

Las demás pestañas son **Categorías**, **Miembros**, **Recurrencias**, **Smart Fill**, **Sugerencias**, **Git**, **Importar**, **Integraciones** y **Compartir**; solo el propietario las ve, salvo **Miembros**. Sigue la guía correspondiente antes de activar un proveedor o trabajo automático. Las preferencias de la cuenta, como el idioma de la interfaz, son independientes de los ajustes del proyecto.

En **Categorías**, el propietario gestiona las categorías que clasifican las incidencias. Elige **Nueva categoría** en la línea de título de la tarjeta: aparece arriba de la lista una fila con un punto de color y un campo de nombre. Pulsa Intro o elige **Añadir** para crear la categoría; Escape cierra la fila sin crearla. Selecciona el punto de color de una categoría para abrir la lista de colores, donde puedes escribir el nombre de un color para encontrarlo; el color que eliges se aplica al instante (en un teléfono la lista se abre en una hoja), o selecciona su nombre para renombrarla allí mismo. El botón de eliminar pide confirmación y después quita la categoría de todas las incidencias. En cuanto el proyecto tiene dos categorías o más, cada fila muestra un asa a la izquierda: arrástrala para subir o bajar la categoría. Con el teclado, enfoca el asa, pulsa Espacio, mueve la categoría con las flechas Arriba y Abajo y pulsa Espacio de nuevo para soltarla; Escape cancela. Este orden es el que muestran todos los menús y filtros de categorías a todo el proyecto. Numo y los clientes MCP de minddy también pueden leerlo y cambiarlo, por ejemplo cuando pides a Numo que ponga una categoría en primer lugar.


![Cabecera del proyecto con el icono y su distintivo de edición, el nombre, la clave y las cifras Incidencias, Miembros, Objetivos, Categorías y Creado.](/documentation/es/project-general.webp)

### Orientar a Smart Fill {#ai-instructions}

La pestaña **Smart Fill** tiene dos partes, que solo el propietario ve y cambia. **Asignación** deja que Smart Fill elija quién se encarga de una incidencia, según una regla que escribes para cada miembro ([cómo elige](/docs/issues#create-an-issue)). **Instrucciones de la IA** contiene lo que Smart Fill sigue en este proyecto, la cree quien la cree y sea cual sea la forma de crear la incidencia: el formulario, Numo, una integración o un cliente MCP.

**Idioma de trabajo** fija el idioma en el que Smart Fill escribe los títulos de las incidencias y los nombres de los objetivos, sea cual sea el idioma de la descripción. Las sugerencias también se traducen a él cuando el proyecto no tiene un idioma del equipo. **Automático**, el valor por defecto, mantiene cada título en el idioma de su descripción.

Las instrucciones son opcionales: Smart Fill funciona sin ninguna. Añade una cuando tu equipo, o uno de sus miembros, trabaje de una forma que la IA deba seguir. Elige **Nueva instrucción** y después de qué trata: **Títulos de las incidencias**, **Prioridad, esfuerzo y categorías**, **Objetivos** o **Asignación**. Escríbela con palabras sencillas, en 500 caracteres como máximo, por ejemplo «todo lo relacionado con pagos tiene como mínimo prioridad alta», y elige **Guardar**. Cada uno de los cuatro temas admite una instrucción; la cruz de su línea la quita en el siguiente **Guardar**. La instrucción **Asignación** se suma a las reglas por miembro de la parte anterior y no las sustituye; con ella, Smart Fill elige entre varios miembros aunque ninguno tenga una regla. Una instrucción orienta una elección entre las categorías, los objetivos y los miembros que ya existen en el proyecto. No puede añadir ninguno ni levanta un límite de uso. También puedes pedirle a Numo que fije el idioma o una instrucción ([guía de Numo](/docs/numo#project-instructions)).
### Instrucciones propuestas {#ai-instruction-suggestions}

Una vez por semana, minddy cuenta los valores que Smart Fill fijó y que alguien cambió a mano en los siete días siguientes. Cuando la misma propiedad se ha corregido en al menos cinco incidencias de un proyecto en treinta días, minddy busca qué tienen en común esas correcciones y, si encuentra un patrón, propone una instrucción al propietario. Los cambios hechos por Numo, una integración, un cliente MCP, una rutina o la sincronización de un repositorio no se cuentan.

La propuesta aparece en la parte superior de **Instrucciones de la IA**, en la pestaña **Smart Fill**, con la instrucción en un campo que puedes editar. **Añadir instrucción** guarda ese texto como instrucción de su campo; ya incluye lo que el campo decía antes. **Descartar** aparta la propuesta. Nada cambia hasta que elijas una de las dos opciones. Después de una propuesta, minddy no hace otra para el mismo campo durante treinta días, y un proyecto tiene una sola propuesta a la vez. Redactar una propuesta usa IA y cuenta en la parte **Automatizaciones** del propietario; se omite mientras ese presupuesto esté agotado.

### Seguir los enlaces compartidos del proyecto {#shared-items}

La pestaña **Compartir** reúne lo que el proyecto muestra fuera; solo la ve el propietario. **Tablero de colaboración** aparece primero. Su interruptor activa una dirección pública para las [sugerencias](/docs/feedback#publish-a-feedback-board) y para los enlaces colocados en ella; la tarjeta indica después la **URL pública**, la fila **Pestaña Sugerencias** y el color de acento. Junto a la dirección, **Copiar enlace** la copia, y **Abrir** está en el menú situado junto al botón. **Orden de las pestañas** muestra las pestañas del tablero cuando hay varias: arrastra una pestaña para moverla. La fila **Pestaña Sugerencias** indica si el tablero incluye las sugerencias. **Ajustes de sugerencias** abre la pestaña donde el propietario las activa o las desactiva y define la [identidad de los visitantes](/docs/feedback#publish-a-feedback-board).

**Elementos compartidos** muestra cada página, base de datos y vista del proyecto que tiene un enlace. Mientras el tablero está activado, el interruptor **En el tablero** de una fila coloca ese enlace en el tablero o lo quita ([lo que ven entonces los visitantes](/docs/feedback#feedback-pages-and-views)). Cada fila indica el elemento, su tipo, su protección (**Contraseña** o **Cualquiera con el enlace**) y su acceso (**Puede leer**, **Puede comentar** o **Puede editar**). **Estadísticas** muestra bajo la fila las cifras del enlace en los últimos 30 días: **Visitas**, **Visitantes** y **Última visita**, además de **Comentarios** e **Invitados** si el enlace permite comentar o editar, y **Ediciones** si permite editar. Púlsalo de nuevo para ocultarlas. Un enlace que nadie ha abierto todavía muestra **Sin visitas** como última visita. En un ordenador, una pequeña línea muestra las visitas por día en cuanto el enlace tiene alguna. La vista personal de otro miembro no aparece aquí.

El nombre de un elemento lo abre en el proyecto. El menú **Más acciones** contiene **Abrir**, **Copiar enlace**, **Editar** y, bajo un separador, **Desactivar enlace**. En una página o una base de datos, **Editar** abre los ajustes del enlace, con sus invitados, sin salir de los ajustes del proyecto; la fila de una vista no tiene **Editar**. **Desactivar enlace** pide confirmación y después detiene el enlace de inmediato: sus invitados pierden el acceso, y al compartir de nuevo el elemento se crea un enlace nuevo. Un enlace desactivado permanece en la lista con sus cifras, atenuado y marcado como **Desactivado**; su menú solo conserva **Abrir**. Las visitas se cuentan por día, y no se guarda ninguna dirección IP ni navegador. Consulta [lo que expone una publicación](/docs/permissions-and-public-links#publication).

### Ocultar un proyecto para ti {#hide-project}

Oculta un proyecto que ya no sigues a diario para quitarlo de tu barra lateral y de tu inicio sin abandonarlo. En la configuración general del proyecto, elige **Ocultar** en la **Zona de peligro**, o haz clic derecho en el proyecto en la barra lateral y elige **Ocultar proyecto** y confirma. En ambos casos, un diálogo que nombra el proyecto pide confirmación porque sale de tu navegación; volver a mostrarlo no requiere confirmación. Cualquier persona del proyecto puede ocultarlo, incluidos el propietario y los lectores.

Ocultarlo solo cambia tu propia navegación. Fuera del propio proyecto, minddy ya no lo propone, ni sus incidencias, objetivos y páginas, en ningún lugar donde eliges algo: la paleta de comandos, las sugerencias de mención tras @, el contexto de Numo y la elección del proyecto al crear una incidencia, un objetivo o una rutina. Las menciones y los enlaces ya escritos conservan su nombre y se siguen abriendo. Numo también lo deja fuera: salvo que le preguntes por el proyecto o abras Numo desde dentro de él, Numo no menciona el proyecto ni nada de lo que contiene, ni en sus respuestas, ni en su diario, ni en su trabajo en segundo plano. Sus incidencias también salen del tablero **Mis incidencias** y de sus filtros, de la exportación CSV de todos tus proyectos y del llenado automático de tu ciclo; si eliges el proyecto de forma explícita en la exportación, se sigue incluyendo. La preferencia se guarda en tu cuenta, así que se mantiene al volver a iniciar sesión y en tus otros dispositivos. Conservas tu acceso y puedes seguir abriendo y editando el proyecto desde un enlace directo o desde la pestaña **Proyectos ocultos** de la **Ajustes de la cuenta**. Los demás miembros siguen viendo el proyecto, y sus rutinas, integraciones y notificaciones siguen funcionando. Abrir un proyecto oculto no lo devuelve a tu barra lateral.

Para recuperarlo, elige **Mostrar** en **Proyectos ocultos** o en la configuración general del proyecto, o elige **Mostrar proyecto** en su menú de la barra lateral. Si el cambio no se puede guardar, aparece un error y el proyecto vuelve a su estado anterior; inténtalo de nuevo. A diferencia de abandonar el proyecto o moverlo a la papelera, ocultarlo nunca retira acceso ni contenido.

### Abandonar y eliminar {#project-removal}

Un miembro o un lector puede elegir **Salir** en la zona de peligro, o hacer clic derecho en el proyecto en la barra lateral y elegir **Salir del proyecto**, para retirar su propio acceso; antes, un diálogo que nombra el proyecto pide confirmación. Pide a alguien del proyecto que vuelva a invitarte si lo necesitas más adelante. Abandonarlo no elimina el proyecto para todos. El propietario no puede abandonarlo: antes debe [transferir la propiedad](#transfer-ownership) a un miembro.

Quitar el proyecto es una acción del propietario: en la zona de peligro, elige **Mover a la papelera** junto a **Mover el proyecto a la papelera**. La confirmación nombra el proyecto e indica que sus incidencias, objetivos y sugerencias se van con él; el proyecto se puede restaurar desde la [papelera](/es/documentacion/trash-and-recovery) durante 30 días, y su clave queda libre de inmediato. Lee la confirmación antes de hacerlo, sobre todo si contiene incidencias, páginas, archivos o integraciones. Si falla un guardado normal, conserva los valores que querías introducir, lee el error y actualiza el proyecto antes de intentarlo de nuevo. Evita repetir una acción destructiva cuando no sepas cuál fue su primer resultado.

El propietario también puede hacer clic derecho en el proyecto en la barra lateral y elegir **Mover a la papelera**. Aparece la misma confirmación y solo se ve afectado el proyecto en el que hiciste clic.

## Invitar personas a un proyecto {#project-members}

El propietario y los miembros invitan a personas en **Ajustes del proyecto** → **Miembros**, o desde el botón **Compartir** del encabezado de cualquier pantalla del proyecto ([panel Compartir](#share-panel)); los lectores no pueden invitar. En la tarjeta **Invitar a personas**, busca un nombre o introduce el correo que la persona utiliza en esta instancia. Mientras escribes, **De tus proyectos** propone a las personas que ya se han unido a alguno de tus otros proyectos, como propietario, miembro o lector, con un correo verificado; quien solo ha sido invitado nunca se propone, ni tampoco los miembros actuales ni las invitaciones pendientes. Aparecen en un menú bajo el campo: elige a una persona, o muévete con las flechas arriba y abajo y pulsa Intro, para colocarla en el campo con su avatar y su nombre. Cualquier otra persona se invita por correo. Para invitar a varias personas a la vez, introduce sus direcciones separadas por comas: cada una recibe su propia invitación, y una dirección rechazada se queda en el campo. Después elige su rol y **Invitar**. Una persona elegida de tus proyectos se invita por su cuenta: minddy vuelve a comprobar que se ha unido a alguno de tus proyectos y, si no, lo rechaza con «Esta persona no forma parte de tus proyectos.» La invitación aparece en la tarjeta **Invitaciones pendientes** hasta que se acepta; los miembros actuales figuran en la tarjeta **Miembros**, cuyo título indica cuántos son. En tu propia línea se lee **Tú**. Elige **Miembro** para alguien que trabaja en el proyecto, o **Lector** para alguien que solo lo sigue. Para un lector, activa **Puede comentar** si debe participar en las conversaciones. Un miembro también invita como **Miembro** o **Lector**, y la invitación cuenta para el límite del plan del propietario como cualquier otra. Mientras la invitación esté pendiente, el propietario puede cambiar su rol y la opción de comentar. Cada línea pendiente muestra cuándo se envió y cuándo caduca, 30 días después. **Reenviar invitación** la vuelve a enviar por correo y lleva su caducidad a 30 días a partir de ese momento; el propietario puede reenviar o cancelar cualquier invitación, y un miembro solo las que envió. En una instancia sin correo de la aplicación no se envía nada por correo: la tarjeta **Invitar a personas** lo indica, quien tiene cuenta encuentra la invitación en la **Bandeja de entrada**, los demás necesitan el [enlace de invitación](#invite-link), y **Prolongar invitación** sustituye a **Reenviar invitación** para aplazar su caducidad. Ese mismo correo en otra instancia no concede acceso aquí.

La persona invitada recibe un correo cuyo enlace abre minddy. Sin sesión iniciada, llega a la pantalla de inicio de sesión, donde una tarjeta muestra el icono del proyecto, quién la invitó y la dirección con la que debe iniciar sesión. Sin cuenta, se registra con la dirección invitada y la confirma. Con la sesión iniciada en esa dirección, la página muestra el nombre del proyecto con un botón **Unirse**, que acepta la invitación y abre el proyecto. Si ha iniciado sesión con otra dirección, la página indica a qué dirección va dirigida la invitación y ofrece cerrar la sesión. También puede responder desde la bandeja de entrada, o desde la línea de la parte superior de **Inicio**: **Unirse** abre el proyecto y **Rechazar** declina la invitación. Quien envió la invitación recibe una notificación en la bandeja de entrada cuando se acepta o se rechaza. El diálogo de incorporación inicial ayuda a compartir tu correo con alguien del proyecto; no permite unirse a proyectos sin invitación.

En su primera visita, quien se ha unido encuentra una tarjeta de bienvenida en el tablero del proyecto, durante los 14 días siguientes a su llegada. Nombra a quien le invitó cuando hay alguien a quien nombrar, explica lo que permite su rol y ofrece **Leer las páginas** y **Preguntar a Numo por dónde empezar**. Ciérrala con su cruz: no vuelve a aparecer.

Una invitación pendiente queda registrada, lo que no garantiza que su correo se haya entregado.

### Invitar con un enlace {#invite-link}

La sección **Enlace de invitación** está entre el formulario de invitación y la lista de miembros, para el propietario y los miembros. Copia el enlace y envíalo por cualquier medio: cualquiera que lo abra e inicie sesión puede unirse al proyecto. Esa persona ve **Unirte a {project}** con el rol que recibirá y decide si se une; no ocurre nada antes de esa decisión. Si todavía tiene una invitación por correo pendiente, se une con el rol de los dos que da más acceso, y quien envió la invitación recibe el aviso de que se aceptó. Quien no ha iniciado sesión llega a la pantalla de inicio de sesión, donde una tarjeta muestra el icono del proyecto y **Tienes una invitación para unirte a {project}**. Quien no tiene cuenta se registra primero, y el enlace espera mientras confirma su correo. Unirse mediante el enlace cuenta para el límite de invitados del propietario; cuando se alcanza el límite, la página indica que el proyecto está completo en lugar de unir a la persona.

**Se une como** fija el rol que da el enlace, **Miembro** de forma predeterminada o **Lector**; para un lector, **Puede comentar** decide si puede comentar. El cambio se aplica a las próximas personas que se unan, no a quienes ya están dentro. El enlace no caduca. Si llega a quien no debe, abre el menú que hay junto a él y elige **Restablecer enlace**: tras una confirmación, el enlace anterior deja de funcionar y uno nuevo lo sustituye al instante. Quienes ya se unieron siguen en el proyecto.


![Tarjeta «Invitar a personas» sobre la tarjeta Miembros, que lista tres miembros de demostración con la persona propietaria identificada.](/documentation/es/project-members.webp)

### Invitar y gestionar miembros desde cualquier pantalla del proyecto {#share-panel}

La primera vez que alguien que puede invitar abre un proyecto en el que todavía está solo, un breve tutorial señala el botón **Compartir**. Cada pantalla de un proyecto tiene un botón **Compartir** en su encabezado: el tablero, la clasificación, un objetivo, una página o una base de datos, una solicitud de feedback. Es un botón de icono, llamado **Compartir** en su descripción emergente, situado justo antes del menú de la pantalla cuando lo hay. Las pantallas que abarcan varios proyectos, como **Inicio**, **Mis incidencias** o **Bandeja de entrada**, no lo tienen. **Compartir** abre un panel lateral cuyo título es **Compartir** seguido del proyecto; en un teléfono, el panel sube desde la parte inferior de la pantalla. Contiene la misma gestión de miembros que **Ajustes del proyecto** → **Miembros**. Como propietario o miembro, encuentras ahí **Invitar al proyecto**, con el mismo campo, las mismas sugerencias de **De tus proyectos**, la elección del rol y el botón **Invitar**, y después el [**Enlace de invitación**](#invite-link). Debajo están la lista **Miembros**, donde el propietario cambia un rol o quita a alguien, e **Invitaciones pendientes**, donde cada línea contiene la dirección, su rol, sus fechas y los botones que reenvían o cancelan la invitación. Cuando tu plan limita los invitados, su número aparece junto al título **Miembros** como dos cifras, por ejemplo «2 de 3»; pasa el cursor por encima para leer la frase completa. Una vez alcanzado el límite, una frase bajo el formulario de invitación lo indica, con el enlace **Ver los planes**. Un lector solo ve la lista de miembros. Como propietario o miembro, también puedes abrir el panel eligiendo **Invitar al proyecto** en la paleta de comandos mientras estás en un proyecto, o haciendo clic derecho en el proyecto en la barra lateral.

En este panel, un punto en el avatar de cada miembro indica si esa persona tiene el proyecto abierto en este momento: verde si es así (**En línea**), gris si no (**Sin conexión**). Quienes están en línea aparecen primero. La pestaña **Miembros** de los ajustes no muestra puntos. Junto a **Compartir**, el encabezado muestra los avatares de los demás miembros que tienen el proyecto abierto: hasta tres y, después, el número de los restantes; en un teléfono, un avatar y ese número. No aparece ningún avatar cuando estás solo en el proyecto, y una pestaña del navegador oculta no cuenta como abierta. En una página, el encabezado muestra en su lugar quién está en esa página, así que los avatares del proyecto no se repiten ahí.

Cuando la pantalla muestra algo que se puede compartir por enlace, el panel tiene dos pestañas y siempre se abre en la primera. Es el caso de una vista del tablero del proyecto que se puede compartir, y de una página o una base de datos cuando eres propietario o Miembro. La primera pestaña lleva el nombre del proyecto y contiene la gestión de miembros descrita arriba. La segunda lleva el nombre de la vista, la página o la base de datos en pantalla. Bajo el título **Compartir solo esta vista**, **Compartir solo esta página** o **Compartir solo esta base de datos**, indica que el enlace abre ese elemento sin cuenta y que el resto del proyecto sigue siendo privado. Mientras ese elemento no tenga enlace, el único botón de la pestaña, **Compartir vista** o **Compartir página**, abre el uso compartido por enlace de esa [vista](/docs/views#share-a-view) o [página](/docs/pages#publish-a-page). Cuando ya existe un enlace, la pestaña lo indica (**Esta vista está compartida por enlace**, o lo equivalente para una página o una base de datos), precisa quién puede abrirlo y muestra el enlace con **Copiar enlace**; **Gestionar enlace** abre ese mismo uso compartido, donde lo cambias o lo detienes. La clasificación, los objetivos y el feedback no tienen pestañas. Un invitado que ha llegado por un enlace compartido no ve ni el botón **Compartir** ni los avatares.

### Roles de propietario, miembro y lector {#member-permissions}

| Rol | Acceso al proyecto |
| --- | --- |
| Propietario | Uno por proyecto. Todo lo que puede hacer un miembro, más los ajustes del proyecto, los roles, todas las invitaciones pendientes, las integraciones, el vínculo con Git, las rutinas, la transferencia de la propiedad y la eliminación del proyecto. |
| Miembro | Todo el trabajo sobre el contenido: incidencias, planes, objetivos, sugerencias, páginas y bases de datos, comentarios, archivos, vistas compartidas y enlaces compartidos, acciones de Git y de pull requests, Numo y MCP. Invita a personas por correo o con el enlace de invitación, y reenvía o cancela las invitaciones que envió. Puede abandonar el proyecto. |
| Lector | Lee el contenido, los miembros y las rutinas del proyecto. Puede ocultar el proyecto, aparecer en los avatares de presencia de una página, usar vistas personales y notificaciones, y abandonar el proyecto. No puede editar contenido, recibir asignaciones, liderar un objetivo ni crear enlaces compartidos, y no ve las integraciones ni los tokens de compartición y de tablero. |
| Lector con **Puede comentar** | El acceso de lector más los comentarios en incidencias, objetivos, hilos internos de sugerencias y páginas: respuestas, menciones, archivos adjuntos a sus propios comentarios, y edición o eliminación de sus propios comentarios. Las respuestas públicas en el tablero de feedback y los comentarios o reacciones en pull requests siguen sin estar disponibles. |
| Visitante de un enlace público | Solo el contenido compartido expresamente mediante ese enlace; sin pertenencia al proyecto. En un enlace protegido por contraseña a una página o una base de datos que lo permita, un visitante que da un nombre puede comentar o editar como [invitado de ese enlace](/docs/pages#page-guests). |

Los lectores cuentan para el límite de invitados por proyecto del plan igual que los miembros, y también las invitaciones pendientes. No hay facturación por puesto. Los invitados de un enlace compartido no son miembros y no cuentan para ese límite.

Revisa la lista de miembros antes de retirar a alguien. La fila del propietario no ofrece una acción de retirada; solo una [transferencia](#transfer-ownership) cambia el propietario. El propietario, o el miembro que la envió, puede cancelar una invitación pendiente antes de que se acepte, tras confirmarlo en un diálogo que nombra la dirección invitada; el enlace del correo deja entonces de funcionar, y se puede volver a invitar a esa persona más adelante. El estado pendiente no revela si la dirección ya tiene una cuenta. La retirada termina el acceso como miembro; no recupera exportaciones, capturas o copias ya recibidas. Los enlaces para compartir del proyecto también siguen abiertos: [cambia su contraseña o desactívalos](/docs/permissions-and-public-links#revocation) si la persona los conoce. Las credenciales personales de Git, IA y MCP siguen perteneciendo a la cuenta y no se transfieren por cambiar la propiedad del proyecto.

### Cambiar el rol de un miembro {#change-role}

Como propietario, abre **Ajustes del proyecto** → **Miembros** y elige el nuevo rol de la persona: **Miembro** o **Lector**. Para un lector, elige si **Puede comentar** está activado. Esta opción está desactivada de forma predeterminada y se desactiva cada vez que alguien pasa a ser lector, así que revísala después de cambiar un miembro a Lector. Tu propio rol de propietario solo cambia mediante una transferencia.

Cambiar un miembro a Lector también le retira la asignación de sus incidencias abiertas y lo quita como responsable de sus objetivos, lo que saca esas incidencias de su ciclo personal. Reasigna ese trabajo si debe continuar.

Un cambio de rol se aplica a la siguiente solicitud de la persona, en la aplicación, en Numo y a través de MCP. El contenido que ya cargó o descargó no se recupera, y un enlace firmado a un archivo que ya abrió puede seguir siendo válido unos minutos.

### Resolver la falta de acceso {#invitation-recovery}

Si una invitación no aparece, compara el correo invitado con la cuenta que ha iniciado sesión y verifica la URL de la instancia. Pide a quien te invitó que compruebe las invitaciones pendientes, o que te envíe el enlace de invitación del proyecto, en lugar de crear cuentas repetidamente. Un enlace de invitación que ya no funciona se ha restablecido: pide el actual a alguien del proyecto. Si tu rol cambia durante una sesión abierta, recarga el destino y comprueba tu rol antes de volver a intentar una escritura. Un lector que necesita editar pide al propietario que cambie su rol a Miembro. No compartas la sesión de otra persona para eludir un error de acceso.

## Transferir la propiedad {#transfer-ownership}

Un proyecto tiene exactamente un propietario. Para cederlo, abre **Ajustes del proyecto** → **Miembros** como propietario, elige **Transferir la propiedad del proyecto** para un miembro existente y confirma. Solo un Miembro puede recibir la propiedad; invita antes a la persona o cambia un lector a Miembro. Después de la transferencia, sigues en el proyecto como Miembro.

### Qué cambia con la propiedad {#transfer-effects}

- Tus rutinas en este proyecto se pausan y no pueden iniciar trabajo nuevo. El nuevo propietario crea las rutinas que deban continuar con su propio presupuesto.
- Los límites del plan para incidencias e invitados por proyecto, el almacenamiento y la IA en segundo plano, como la asignación automática y la revisión de sugerencias, pasan a usar el plan y el presupuesto del nuevo propietario. Las incidencias y los miembros existentes se conservan.
- Las suscripciones, los métodos de pago y las claves y conexiones personales se quedan en cada cuenta.
- Las invitaciones pendientes siguen siendo válidas.
- El nuevo propietario tiene acceso a los [secretos](/docs/secrets#secret-access) del proyecto. Tú pierdes el tuyo hasta que te lo devuelva.

La transferencia falla sin cambiar nada si el almacenamiento del nuevo propietario no puede albergar los archivos del proyecto, o si ya es propietario de un proyecto con la misma clave. Libera almacenamiento o cambia la clave del proyecto e inténtalo de nuevo.
