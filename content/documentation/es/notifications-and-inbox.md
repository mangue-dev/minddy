---
{
  "id": "notifications-and-inbox",
  "locale": "es",
  "title": "Bandeja de entrada y notificaciones",
  "shareHighlights": [
    {
      "text": "entrada",
      "tone": "sky",
      "icon": "inbox"
    },
    {
      "text": "notificaciones",
      "tone": "peach",
      "icon": "notification"
    }
  ],
  "summary": "Lee la actividad sin leer, las menciones y las invitaciones en tu bandeja de entrada de minddy, y elige qué categorías de notificación recibes y por qué canales.",
  "topic": "Planificar y encontrar trabajo",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W16"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 23,
  "sourceRevision": 23,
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
      "lib/server/agent/pr-notify.ts",
      "content/knowledge/productivity.md",
      "components/inbox-popover.tsx",
      "components/inbox-content.tsx",
      "components/settings/account-notifications-section.tsx",
      "components/notification-badge.tsx",
      "components/settings/account-settings-page.tsx",
      "lib/server/notifications.ts",
      "lib/server/numo-notes.ts",
      "lib/notification-prefs.ts",
      "components/mobile-navigation.tsx",
      "components/inbox-row.tsx",
      "lib/notification-line.ts",
      "mobile/README.md",
      "components/app-rail.tsx",
      "lib/product-email-prefs.ts",
      "components/settings/account-email-section.tsx",
      "lib/server/product-email/onboarding.ts",
      "lib/server/product-email/alerts.ts",
      "app/email/unsubscribe/page.tsx",
      "app/api/email/unsubscribe/route.ts",
      "lib/instance-alerts.ts",
      "lib/server/push/routing.ts",
      "components/device-presence.tsx",
      "lib/push/dismiss.ts",
      "lib/server/push/inbox-seen.ts"
    ]
  },
  "review": {
    "revision": 23,
    "fact": "agent:claude-code (MIN-1424: opening Inbox clears its notifications from the device and from the others, checked against lib/push/dismiss.ts, lib/push/inbox-seen.ts and lib/server/push/inbox-seen.ts; covered by unit tests and a run with two browsers, not run on an iPhone or a Mac; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: one device per notification, the desktop app, then the phone, then the browser among those in use, checked against lib/server/push/routing.ts and components/device-presence.tsx; covered by unit tests and a run against the preview database with a simulated desktop app and phone; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: pull request notifications, the three groups of switches, one switch per pull request event, and Code agents, checked against lib/server/agent/pr-notify.ts, lib/notification-prefs.ts and components/settings/account-notifications-section.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1294: alerts about the server for administrators, checked against lib/notification-prefs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/notification-line.ts and messages/es.json; work-inbox recaptured on a local candidate reading the preview database and inspected); agent:claude-code (MIN-1217: new #product-emails section (Getting started, Usage alerts and Announcements switches under Email on the Notifications tab, one onboarding email about an hour after sign-up, usage alert at most once per period and never in the first week, confirmed address only, Unsubscribe page that changes nothing until confirmed, one-click unsubscribe, section hidden without product email), written from lib/product-email-prefs.ts, components/settings/account-email-section.tsx, lib/server/product-email/onboarding.ts, lib/server/product-email/alerts.ts, app/email/unsubscribe/page.tsx, app/api/email/unsubscribe/route.ts and messages/*.json; covered by unit tests, no email sent through a real provider; no figure affected); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-973: the iOS app among the push delivery channels; checked against components/settings/account-push-devices-section.tsx and mobile/README.md; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 1 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected es catalog; no behavior change, no new captures); agent:claude-code (it/es catalog review recapture of notifications-and-inbox-steps on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the Inbox entry points to include notification search in the command palette, and the preferences section to state that administrators of a self-hosted instance get an unmutable Instance variables notification; no browser walkthrough; figures not reviewed in this pass); agent:claude-code (MIN-914: Numo messages in Inbox, their link targets, recipient rule and Messages from Numo switch, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-924: which routine runs notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-907 inbox button in the phone bottom bar with its dot: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figure kept); agent:claude-code (MIN-975: inbox redesign — view picker and More actions menu, actor/sentence/context rows with mention pills, no date groups, invitation buttons with confirmation, swipe actions on phones; source audit against the change; no browser walkthrough; work-inbox.png recaptured on 2026-11-13 from the local candidate (light, six locales, response-only demo notifications, no writes) and inspected); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1424 paragraphs, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (es MIN-1341 one-device passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (es MIN-1341 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (es MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (es MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1217 #product-emails section, with catalog UI labels, in the locale's register and glossary; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1105 passages translated from en with catalog UI labels from messages/es.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (es MIN-973 iOS app sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-914 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-907 phone inbox entry point, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-975 passages, figure alt and caption with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "applications",
    "accounts"
  ],
  "aliases": [],
  "tags": [
    "Seguir notificaciones e invitaciones en la bandeja de entrada"
  ],
  "figures": [
    {
      "id": "notifications-and-inbox-steps",
      "kind": "screenshot",
      "src": "/documentation/es/work-inbox.webp",
      "alt": "Bandeja de entrada en la vista Todos con menciones, asignaciones y comentarios de demostración: cada fila nombra quién actuó, la incidencia como píldora y su título.",
      "caption": "Cada fila muestra quién actuó, qué pasó con la incidencia y su título. Las filas leídas aparecen atenuadas; Todos lista las notificaciones leídas y sin leer.",
      "revision": 23,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        528,
        648
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "notifications-and-inbox-steps"
  ]
}
---

## Leer la bandeja de entrada {#notifications-and-inbox}

Abre la bandeja de entrada con su icono en la columna de iconos del borde izquierdo de la ventana, desde su botón en la barra inferior de la pantalla en un teléfono o pulsando G y luego I fuera de un campo de texto. Un contador rojo en el icono suma las notificaciones sin leer y las invitaciones pendientes, y en un teléfono un punto marca su botón; una PWA instalada muestra el mismo número en el icono de la aplicación. La bandeja de entrada se abre en un panel emergente, o en una hoja en un teléfono, y lista las notificaciones de la más reciente a la más antigua, cada una con su hora. En cuanto escribes en la paleta de comandos, también encuentra notificaciones: elegir una abre la bandeja de entrada en la vista que la lista, Sin leer o Todos, y la resalta sin marcarla como leída.

Se abre con la vista Sin leer. Las pestañas de arriba (un selector en el teléfono) cambian a Todos, que muestra también las notificaciones leídas, o a Menciones, que conserva solo las menciones en comentarios y páginas. Cada fila nombra quién actuó (un miembro, Numo, Smart Fill, un agente MCP, el tablero de sugerencias o la forja), dice qué pasó con la incidencia, la página, la pull request o el proyecto que aparece como píldora, y añade contexto cuando lo hay, como el extracto del comentario o el título de la incidencia. Selecciona una fila para abrir su incidencia, su página o su pull request. Abrir una notificación la marca como leída. En un teléfono, desliza una fila hacia la derecha para marcarla como leída o sin leer, o hacia la izquierda para eliminarla. En un ordenador, al pasar el puntero por una fila aparecen Marcar como leído o Marcar como sin leer, y Marcar todo como leído, en el menú Más acciones junto al selector, quita todos los indicadores de no leído. Marcarla como no leída restaura ese indicador de actividad; no deshace el cambio en la incidencia o página. Una notificación apunta a trabajo accesible; no sustituye su contenido actual.

Numo también puede dejarte un mensaje: un título corto que nombra el elemento del que trata, con una o dos frases de contexto si hace falta, sobre algo que necesita tu atención, escrito por una de tus rutinas o en una conversación en la que le pediste que te avisara más tarde. Lleva el icono de Numo y, al seleccionarlo, abre la incidencia, el objetivo, la página, la pull request o la rutina de la que trata, o el proyecto si no nombra ninguno. Numo solo te escribe estos mensajes a ti, nunca a otros miembros, y no envía el mismo mensaje sobre el mismo elemento más de una vez al día.

Una rutina te avisa por sí sola cuando una ejecución falla, agota su presupuesto o no puede iniciarse. Una ejecución que termina con normalidad solo te llega como mensaje de Numo. Consulta [Rutinas](/docs/scheduled-routines#runs).

La bandeja de entrada también sigue las pull requests de los repositorios vinculados a tus proyectos. Cuando se abre una, se avisa a todos los miembros del proyecto, salvo a quien la abrió; una pull request abierta por un bot de GitHub no se anuncia. También recibes un aviso cuando alguien solicita tu revisión y cuando una de tus pull requests se aprueba, recibe una solicitud de cambios en GitHub, se fusiona o falla en la CI. Una pull request es tuya cuando se abrió desde la cuenta de GitHub o GitLab [conectada a tu cuenta de minddy](/docs/git#git-accounts-and-repositories), o la abrió el [agente de código](/docs/code-agent#code-agent-pull-requests) en una de tus conversaciones. Lo que haces tú nunca te notifica, pero sí una pull request que abre tu agente y una fusión automática. Mientras la **Corrección automática** trabaja en una CI fallida, no recibes nada, salvo que se rinda. Cada pull request conserva una sola fila sin leer, con la última novedad.

Cuando Numo responde a una mención `@Numo` en un comentario con una pregunta, la publica en el hilo y recibes en la bandeja de entrada una notificación de que espera tu respuesta, con la pregunta como contexto. Responde en el mismo hilo y Numo continúa.

Eliminar, que aparece al pasar el puntero por una fila en un ordenador, borra esa notificación tras una confirmación, y Eliminar leídas, en el menú Más acciones, borra todas las notificaciones leídas tras una confirmación. Ambas eliminaciones son definitivas; las notificaciones sin leer se conservan, y la incidencia, la página o la pull request a la que apunta una notificación no se ven afectadas.

Las invitaciones pendientes a proyectos aparecen al principio de las vistas Sin leer y Todos, con los botones Rechazar y Unirse. Cada uno pide una confirmación: comprueba el proyecto y quién te invita antes de responder; al unirte, se abre el proyecto. Cuando alguien acepta o rechaza una invitación que enviaste, la bandeja de entrada te lo indica; ningún interruptor de categoría oculta estas respuestas. Los enlaces antiguos de la bandeja de entrada abren el acceso actual, no una página independiente.

![Bandeja de entrada en la vista Todos con menciones, asignaciones y comentarios de demostración: cada fila nombra quién actuó, la incidencia como píldora y su título.](/documentation/es/work-inbox.webp)

## Elegir canales de notificación {#notification-preferences}

Elige Ajustes de la bandeja de entrada en el menú Más acciones de la bandeja de entrada, o abre Ajustes de la cuenta y la pestaña Notificaciones. Tres grupos de interruptores deciden qué te notifica. Notificaciones de los proyectos reúne Asignaciones, Menciones, Comentarios, Páginas y Sugerencias. Notificaciones de las pull requests tiene un interruptor por evento: Nuevas pull requests, Solicitudes de revisión, Aprobaciones, Solicitudes de cambios, Fusiones y Fallos de CI. Notificaciones de los agentes reúne Agentes de código, Preguntas de Numo, Mensajes de Numo y Rutinas. Desactivar un interruptor detiene las futuras notificaciones de ese tipo, en la bandeja de entrada y en tus dispositivos; no elimina las notificaciones que ya recibiste. Agentes de código solo actúa en tus dispositivos: desactiva el aviso que recibes cuando [un agente ha terminado, se ha detenido por un error o te está esperando](/docs/code-agent#follow-code-turn), que nunca aparece en la bandeja de entrada. En una instancia self-hosted, los administradores también reciben una notificación Variables de la instancia cuando otro administrador cambia una variable de la instancia; ningún interruptor la desactiva. También reciben las [alertas sobre el servidor](/es/documentacion/self-hosted-diagnostics#alerts), que tienen su propio interruptor en el panel de administración. Consulta [Editar las variables de la instancia](/docs/instance-administration#instance-variables).

La sección Notificaciones push de la misma pestaña muestra los dispositivos que reciben avisos. La entrega por navegador, PWA, aplicación de iOS o escritorio también requiere registrar el dispositivo y obtener permiso del sistema operativo. Desactivar o quitar un dispositivo detiene los avisos solo en ese dispositivo; tu bandeja de entrada y sus categorías no cambian.

Cada notificación llega a un solo dispositivo, el que con más probabilidad estás usando. Entre los dispositivos usados en los últimos minutos, la aplicación de escritorio va primero, luego tu teléfono o tableta y luego el navegador. La aplicación de escritorio cuenta como en uso mientras usas el ordenador, en cualquier aplicación, hasta que lo bloqueas o lo suspendes. Un navegador cuenta mientras trabajas en la pestaña de minddy. Cuando no usas ninguno, la notificación llega a tu teléfono; si no tienes, a la aplicación de escritorio y después al navegador. Si no se puede contactar con un dispositivo, el siguiente recibe la notificación. No se vuelve a enviar más tarde a otro dispositivo, pero sigue en tu bandeja de entrada. Una aplicación de escritorio sin actualizar cuenta como en uso mientras está abierta, aunque el ordenador esté bloqueado.

Cuando abres la bandeja de entrada, sus notificaciones desaparecen del centro de notificaciones del dispositivo que estás usando, donde el sistema guarda los avisos anteriores. Siguen sin leer en la bandeja de entrada hasta que las abres o las marcas como leídas. Los avisos de los agentes de código permanecen en el centro de notificaciones, porque la bandeja de entrada no los muestra. En las aplicaciones de iOS y macOS hace falta la última versión de la aplicación.

Tus otros dispositivos quitan las mismas notificaciones, pero conservan las enviadas después de que abrieras la bandeja de entrada. Un dispositivo donde minddy está abierto lo hace al momento. En un iPhone o iPad, iOS decide cuándo, a veces unos minutos más tarde. Un dispositivo donde minddy está cerrado lo hace la próxima vez que abres minddy en él; esto incluye un iPhone donde cerraste la aplicación deslizándola.

Si una notificación lleva a contenido no disponible, comprueba si cambió la pertenencia al proyecto o se eliminó el objeto. Si faltan notificaciones push, verifica el permiso y registro del dispositivo con la guía correspondiente; la bandeja de entrada sigue siendo útil para consultar la actividad. Nunca envíes cookies de sesión ni contenido privado de notificaciones en capturas de diagnóstico.

## Elegir qué correos recibes {#product-emails}

Además de las invitaciones y los enlaces de inicio de sesión, minddy puede enviarte tres tipos de correo, cada uno con su interruptor en Correo, en la pestaña Notificaciones de Ajustes de la cuenta:

- Primeros pasos: un único correo más o menos una hora después de registrarte, con el siguiente paso que encaja con tu cuenta: crear un primer proyecto, añadir una primera incidencia, o conectar un agente de código e instalar las aplicaciones de escritorio y de iOS.
- Avisos de uso: un correo cuando tu cuenta alcanza su límite mensual de uso de IA, con la fecha en que vuelven las funciones de IA. Lo recibes como mucho una vez por periodo de uso, y nunca durante tu primera semana.
- Anuncios: nuevas funciones importantes y betas.

Los tres están activados hasta que los desactives, y solo se envían a una dirección confirmada. Cada uno de estos correos termina con un enlace Cancelar suscripción, que abre una página donde Cancelar suscripción desactiva solo ese tipo de correo; abrir el enlace no cambia nada por sí solo. Una aplicación de correo que muestra su propio botón para darse de baja lo desactiva en un paso. Las invitaciones, los enlaces de inicio de sesión y tu bandeja de entrada no se ven afectados. La sección Correo solo aparece cuando la instancia envía estos correos; consulta [Activar proveedores opcionales de forma explícita](/docs/instance-configuration#optional-providers).
