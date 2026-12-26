---
{
  "id": "feedback",
  "locale": "es",
  "title": "Sugerencias",
  "shareHighlights": [
    {
      "text": "Sugerencias",
      "tone": "lavender",
      "icon": "chat"
    }
  ],
  "summary": "Publica un tablero de sugerencias, sigue las solicitudes, modera las aportaciones y vincula las solicitudes aceptadas al trabajo del proyecto.",
  "topic": "Comentarios y solicitudes",
  "type": "guide",
  "audiences": [
    "owner",
    "visitor",
    "member"
  ],
  "workflows": [
    "F01",
    "F02",
    "F03",
    "F04",
    "F05"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 20,
  "sourceRevision": 19,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-24",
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
      "content/knowledge/feedback.md",
      "components/project-feedback-settings.tsx",
      "app/api/projects/[id]/feedback/settings/route.ts",
      "lib/server/feedback/posts.ts",
      "app/f/[token]/feedback-auth.tsx",
      "app/f/[token]/actions.ts",
      "app/f/[token]/me/page.tsx",
      "lib/server/feedback/otp.ts",
      "lib/feedback/types.ts",
      "components/feedback/feedback-team-page.tsx",
      "lib/server/feedback/comment-guard.ts",
      "app/api/projects/[id]/feedback/[postId]/comments/route.ts",
      "app/api/projects/[id]/feedback/[postId]/promote/route.ts",
      "app/api/projects/[id]/feedback/[postId]/link/route.ts",
      "lib/server/feedback/merge.ts",
      "lib/server/feedback/status-sync.ts",
      "lib/server/feedback/notify.ts",
      "components/feedback/feedback-settings-shared.tsx",
      "lib/server/feedback/public-nav.ts",
      "app/f/[token]/voice/route.ts",
      "app/f/[token]/feedback-board-client.tsx",
      "lib/server/feedback/voice.ts",
      "lib/server/feedback/voice-limits.ts",
      "supabase/migrations/20270106320000_atomic_public_feedback_and_share_limits.sql",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-integrations.tsx",
      "app/f/[token]/public-comments.tsx",
      "lib/capabilities.ts",
      "components/reachability-note.tsx",
      "components/settings/collaboration-board-group.tsx",
      "components/feedback/feedback-setup-wizard.tsx"
    ]
  },
  "review": {
    "revision": 20,
    "fact": "agent:claude-code (MIN-1297: on a local instance the feedback setup offers the API alone, checked against components/feedback/feedback-setup-wizard.tsx and components/settings/collaboration-board-group.tsx; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; 2 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected es catalog; no behavior change, no new captures); agent:claude-code (it/es catalog review recapture of publish-a-feedback-board-workflow on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 3 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: the settings checklist now greys out a password-protected share with its note and leaves out a disabled link, checked against app/api/projects/[id]/feedback/settings/route.ts, components/feedback/feedback-settings-shared.tsx, lib/server/feedback/public-nav.ts and messages/*.json; the privacy footer left the public pages (components/public-page-shell.tsx), so feedback-pages-and-views-workflow was recaptured on 2026-12-07 from a local candidate against the preview demo account and inspected; the settings checklist was not exercised in a browser); agent:claude-code (MIN-1060 collaboration board: board publication, tabs and visibility sections rewritten against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx, components/share-board-switch.tsx, lib/server/share-board.ts, lib/server/feedback/public-nav.ts and messages/*.json; the Sharing tab, the row and dialog switches, the anonymous board tabs and a protected tab's password prompt were exercised in a browser on a local candidate against the preview database with disposable data; publish-a-feedback-board-workflow recaptured on 2026-12-07 from the Sharing tab with the demo account and inspected in en and fr; SSO and accent color not exercised); agent:claude-code (MIN-1060 optional Feedback tab: the Feedback tab switch, the Feedback on the board switch, visitor identity moved to the Feedback settings, the Copy link button and the single-tab rule, checked against components/settings/collaboration-board-group.tsx, components/project-feedback-settings.tsx, lib/server/feedback/public-nav.ts and messages/*.json, and exercised in a browser on a local candidate against the preview database with disposable data; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales and inspected in en and de); agent:claude-code (MIN-1060: the Feedback tab row of the board card now links to the Feedback settings instead of carrying a switch, checked against components/settings/collaboration-board-group.tsx and messages/*.json; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales and inspected in fr); agent:claude-code (MIN-1060 tab order: the Tab order row of the board card, checked against components/settings/board-tab-order.tsx and lib/server/feedback/public-nav.ts and exercised with mouse and keyboard on a local candidate against the preview database; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales); agent:claude-code (MIN-1060 board chrome: tabs carry an icon and the application's tab style, the content sits in a framed pane on desktop, a tab change shows the target's skeleton, and the email confirmation dialog verifies the code once typed, with Resend code and Change email, checked against components/public-board-tabs.tsx, components/public-page-shell.tsx, components/public-board-content.tsx, app/f/[token]/feedback-auth.tsx and messages/*.json; the email step was exercised in a browser on a local candidate and the code step only with its screen forced, since the candidate sends no email; publish-a-feedback-board-workflow, submit-and-follow-feedback-workflow and feedback-pages-and-views-workflow recaptured on 2026-12-07 in the six locales; no prose correction needed); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-867: the board on an instance only this computer or a private network reaches, checked against lib/capabilities.ts, components/reachability-note.tsx, components/settings/collaboration-board-group.tsx, components/feedback/feedback-setup-wizard.tsx and components/pages/share-choices.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-863: board sign-in without application email (no email-code sign-in, reading stays open, SSO still identifies), checked against app/f/[token]/feedback-auth.tsx, app/f/[token]/header-identity.tsx, app/f/[token]/me/me-client.tsx, lib/server/feedback/otp.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: es paragraph on protected shares in the tab checklist rewritten with the catalog note; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: es changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (es MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "api-and-webhooks"
  ],
  "aliases": [
    "publish-a-feedback-board",
    "submit-and-follow-feedback",
    "moderate-feedback",
    "feedback-to-issue",
    "feedback-pages-and-views"
  ],
  "tags": [
    "Publicar un tablero de feedback",
    "Enviar, votar y seguir feedback",
    "Revisar feedback en privado y responder públicamente",
    "Fusionar feedback y vincularlo a entregas",
    "Añadir páginas y vistas públicas al tablero"
  ],
  "figures": [
    {
      "id": "publish-a-feedback-board-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/publish-a-feedback-board-workflow.webp",
      "alt": "Tarjeta Tablero de colaboración activada, con la URL pública oculta y su botón Copiar enlace, la fila Pestaña Sugerencias con su botón Ajustes de sugerencias, el orden de las pestañas y el interruptor del color de acento.",
      "caption": "En la pestaña Compartir, el propietario activa el tablero de colaboración. La fila Pestaña Sugerencias lleva a los ajustes de sugerencias. La URL de este tablero de demostración está oculta.",
      "revision": 20,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        948,
        470
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "submit-and-follow-feedback-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/submit-and-follow-feedback-workflow.webp",
      "alt": "Formulario de una solicitud de feedback con título, descripción y visibilidad pública activada.",
      "caption": "Un visitante identificado envía una solicitud y elige su visibilidad. El ejemplo se envió realmente con la revisión automática desactivada.",
      "revision": 20,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        624,
        394
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "feedback-objective-selection",
      "kind": "screenshot",
      "src": "/documentation/es/feedback-objective-selection.webp",
      "alt": "Vista previa de los componentes de selección de objetivo para un comentario y una integración, ambos con Docs.",
      "caption": "Selectores de objetivo con datos de demostración. Los nuevos comentarios heredan el ajuste de la integración.",
      "revision": 20,
      "reviewed": true,
      "capturedAt": "2026-10-10",
      "viewport": [
        680,
        301
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "feedback-pages-and-views-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/feedback-pages-and-views-workflow.webp",
      "alt": "Guía de feedback publicada y seleccionada en la navegación del tablero, legible sin iniciar sesión.",
      "caption": "Comparte una página y activa después Incluir en el tablero de colaboración en su enlace. Esta página de demostración se abrió de forma anónima; su URL opaca conserva `noindex`.",
      "revision": 20,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1328,
        668
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "publish-a-feedback-board-workflow",
    "submit-and-follow-feedback-workflow",
    "feedback-objective-selection",
    "feedback-pages-and-views-workflow"
  ]
}
---

Las sugerencias conectan las solicitudes de los visitantes con la revisión y el trabajo del equipo. Los propietarios configuran el tablero público, los visitantes envían y siguen solicitudes, y los miembros las moderan o vinculan a incidencias. Al gestionar el acceso, distingue las respuestas públicas, las notas internas y las páginas o vistas publicadas por separado.

## Publicar un tablero de feedback {#publish-a-feedback-board}

Como propietario, abre **Sugerencias** en los ajustes del proyecto y completa la configuración si el proyecto no tiene ninguna. Con ella se activa el tablero de colaboración del proyecto con su pestaña **Sugerencias**, donde los visitantes publican y votan. El tablero en sí se gestiona en la [pestaña **Compartir**](/docs/projects#shared-items): su interruptor, su **URL pública**, la fila **Pestaña Sugerencias** y el color de acento. Elige **Copiar enlace** junto a la URL pública y ábrela en un navegador sin sesión iniciada para comprobar lo que ve un visitante. Solo el propietario puede cambiar la publicación, renovar los tokens o gestionar el secreto de SSO.

Las sugerencias son opcionales en el tablero. El interruptor de la tarjeta **Sugerencias en el tablero**, en **Sugerencias**, las activa o las desactiva. En **Compartir**, la fila **Pestaña Sugerencias** muestra el estado, y **Ajustes de sugerencias** abre esa tarjeta. Si lo desactivas, el tablero conserva sus otras pestañas, su dirección abre la primera de ellas y las páginas de sugerencias dejan de estar disponibles. La tarjeta **Sugerencias en el tablero** también define los comentarios públicos, si se muestran las categorías y si los visitantes se identifican con un código por correo o mediante el SSO configurado. Revisa los datos visibles antes de difundir la URL. Los visitantes pueden leer sin identificarse; para publicar, votar y comentar necesitan una identidad en el tablero. Las vistas públicas no muestran el correo ni el nombre real de los visitantes, pero el equipo puede tratar en privado las sugerencias identificadas.

En una instancia autoalojada a la que solo llega este ordenador, como una [instancia local](/docs/install-locally#inbound-reachability), los visitantes no pueden abrir el tablero. Por eso la configuración de sugerencias no ofrece allí ningún tablero, solo la API de sugerencias para tu propia aplicación, e indica que solo puede llamarla el código que se ejecuta en este ordenador. Un tablero ya activado sigue en la pestaña **Compartir**, donde puedes desactivarlo. Con una dirección de red privada o VPN, solo los dispositivos conectados a ella pueden abrir el tablero.

### Separar publicación e ingestión {#channels}

Desactivar el tablero, o su pestaña **Sugerencias**, deja las páginas de sugerencias fuera del alcance de los visitantes. La recepción de servidor a servidor utiliza una clave de integración de feedback independiente y puede continuar sin ellos. La elección de visibilidad de una solicitud, su estado de revisión y su estado de spam también determinan si aparece: activar el tablero no publica por sí solo todas las solicitudes.

El propietario activa o desactiva la **Revisión de Numo** en los ajustes de Sugerencias del proyecto; no hay un interruptor aparte para la instancia. Con la revisión activada, los envíos del tablero público y de las integraciones esperan la revisión antes de publicarse, mientras que el feedback creado por el equipo no queda retenido. Lo que se marca como sensible, como una vulnerabilidad o datos personales, pasa a privado y espera en **Por revisar**. La revisión usa el proveedor de IA de la instancia y el presupuesto de IA del propietario del proyecto: cuando el presupuesto se agota, el feedback espera, visible solo para el equipo, salvo que el propietario active **Publicar sin revisión cuando se agote el presupuesto de IA**. Con la revisión desactivada, el feedback se publica tal como se envió, sin categorías automáticas, filtro de bromas ni control de privacidad. Lo mismo ocurre cuando el propietario no tiene IA, ni la de la instancia ni una clave propia: la revisión no se ejecuta. Comprueba la cola después de enviar una solicitud de demostración. Numo solo envía respuestas públicas cuando se le solicita expresamente.

![Tarjeta Tablero de colaboración activada, con la URL pública oculta y su botón Copiar enlace, la fila Pestaña Sugerencias con su botón Ajustes de sugerencias, el orden de las pestañas y el interruptor del color de acento.](/documentation/es/publish-a-feedback-board-workflow.webp)

## Enviar, votar y seguir feedback {#submit-and-follow-feedback}

Abre la URL pública del tablero. Puedes leer solicitudes públicas sin una cuenta minddy. Para enviar, votar o comentar, identifícate mediante el código por email del tablero o el enlace SSO del producto. Los códigos por correo necesitan el correo de la aplicación de la instancia: sin él, el tablero no ofrece inicio de sesión con código, los visitantes pueden seguir leyéndolo y solo el enlace SSO del producto los identifica. El código dura diez minutos y permite cinco intentos; espera al menos sesenta segundos antes de pedir otro. Nunca compartas el código.

Busca solicitudes existentes antes de publicar. Escribe un título concreto y describe la necesidad y su contexto. El título admite 200 caracteres y el cuerpo 10.000. La opción pública está seleccionada por defecto; desmárcala para enviar la solicitud de forma privada al equipo. Revisa el texto para eliminar secretos antes del envío. La moderación opcional puede mantener la solicitud pendiente antes de que aparezca públicamente.

Utiliza el micrófono del formulario de envío para dictar el título y la descripción. Identifícate primero a través del tablero, permite el acceso al micrófono y después detén la grabación. Revisa el texto antes de elegir Enviar. El dictado rellena el borrador; no envía la solicitud. La disponibilidad depende de que la instancia tenga proveedores de transcripción y de IA operativos y del presupuesto de IA del propietario del proyecto; no hay un interruptor aparte de la instancia para la voz. El micrófono solo aparece si el propietario del proyecto tiene transcripción e IA disponibles; la configuración del visitante no cuenta. El consumo se factura a ese propietario según sus ajustes de proveedores, en lugar de a la cuenta del visitante.

Las grabaciones del tablero público están limitadas a 10 MiB. La transcripción permite, por tablero y hora, 20 solicitudes por visitante identificado y 40 por dirección IP; la interpretación del borrador tiene un límite independiente de 40 solicitudes por visitante y hora. Estos límites son distintos de los del dictado de la cuenta. Ante un mensaje de límite de solicitudes, espera antes de reintentar; si la voz no está disponible, escribe la solicitud.

### Votar, comentar y seguir {#follow}

Vota por una solicitud existente en lugar de duplicarla. Cada identidad tiene un voto por solicitud, en una solicitud que aún puede leer: una pública o la suya. Comentar requiere identificación y que los comentarios públicos estén habilitados; un comentario público admite 5.000 caracteres. Un hilo largo se abre en sus comentarios más recientes; elige **Mostrar comentarios anteriores** para leer el resto. Puedes eliminar definitivamente tu propio comentario tras confirmarlo, y el equipo puede moderar los comentarios públicos.

Abre Mis sugerencias para encontrar tus solicitudes y votos según lo que permita tu identidad actual. Lee allí, o en la solicitud, el estado público y las respuestas del equipo. Las notas internas del equipo no son respuestas públicas. Si el SSO ha caducado, vuelve mediante un nuevo enlace del producto; cambiar de navegador o identidad puede cambiar tu lista personal.

![Formulario de una solicitud de feedback con título, descripción y visibilidad pública activada.](/documentation/es/submit-and-follow-feedback-workflow.webp)

## Revisar feedback en privado y responder públicamente {#moderate-feedback}

Los filtros de la lista combinan estado, objetivo, categorías, autor, origen y estado de revisión; la visibilidad está disponible cuando el tablero público está activado. Varios valores de una propiedad son alternativas; las distintas propiedades se combinan. Restablece los filtros para volver a la lista inicial. La lista muestra hasta 500 solicitudes que coinciden con estos filtros a la vez. Abre el submenú de una propiedad para seleccionar sus valores; el número indica cuántos están seleccionados. Escribe en el campo de búsqueda del menú para encontrar un valor de cualquier propiedad, como un autor, sin abrir su submenú. En móvil, los filtros se abren en un panel que muestra cada propiedad con sus valores.

El propietario del proyecto y los Miembros abren Feedback en el proyecto y seleccionan una solicitud de la cola de revisión o la lista. Los lectores pueden leer las solicitudes, pero no moderarlas. Lee el envío original, la elección pública o privada, el estado de revisión y las sugerencias de moderación o duplicados. Puedes aclarar el título y el cuerpo canónicos sin perder los textos originales enviados. Asigna categorías y un estado público adecuado; el spam nunca aparece en el tablero público. Una solicitud privada sigue siendo distinta de una solicitud pública que solo está pendiente.

La traducción opcional aparece junto al texto original para el equipo; el tablero público conserva el feedback tal como se escribió. Comprueba las clasificaciones de IA antes de confiar en ellas. Si una solicitud está vinculada a una incidencia, su estado lo controla esa incidencia y no puede editarse de forma independiente.

Para actuar sobre varias sugerencias a la vez, mantén pulsada Mayús y haz clic en cada sugerencia de la lista; las sugerencias seleccionadas toman un fondo tintado, y un clic en el espacio vacío de la lista borra la selección. Elige **Acciones** en la barra flotante, o pulsa Command+K en macOS o Ctrl+K en otros sistemas, para **Cambiar estado**, **Cambiar objetivo**, **Añadir una categoría** o **Quitar una categoría**, **Cambiar visibilidad** cuando el tablero está publicado, publicar los análisis de IA pendientes o **Mover a la papelera** tras una confirmación. **Rechazada** y **Spam** piden la misma confirmación que en una sola sugerencia, y una sugerencia cuyo estado sigue a una incidencia vinculada lo conserva. **Pregúntale a Numo** en la barra, o @, abre Numo con todas las sugerencias seleccionadas en su contexto.

### Notas y respuestas públicas {#responses}

Elige la discusión interna para las notas del equipo. Las respuestas públicas son visibles para los visitantes: comprueba la visibilidad antes de enviar. Un lector con **Puede comentar** puede participar en los hilos de discusión internos, pero no puede responder públicamente en el tablero. Las respuestas heredan la visibilidad del hilo; elegir el modo interno en el campo de composición no hace privada una respuesta dentro de un hilo público. Las respuestas públicas de Numo requieren una petición expresa; mencionarlo en un comentario público no provoca una respuesta automática.

Los miembros pueden eliminar comentarios públicos para moderarlos. Solo el autor puede editarlos, y el equipo nunca reescribe las palabras de los visitantes. Los comentarios internos conservan las reglas que reservan esas acciones al autor. Tras responder públicamente o moderar, comprueba el tablero sin sesión para confirmar la visibilidad prevista.

### Elegir un objetivo para un comentario {#feedback-objective}

La lista muestra el objetivo vinculado debajo del autor y las categorías. En las propiedades del objetivo, el número de comentarios cuenta las solicitudes existentes y no fusionadas, incluidas las privadas visibles para el equipo. Selecciona el número para abrir los comentarios filtrados por ese objetivo, con todos los estados.

Como propietario o Miembro, elige **Objetivo** en las propiedades del comentario o al crearlo internamente. Elige **Ninguno** para quitar el vínculo. El objetivo debe pertenecer al mismo proyecto. Esta asociación es interna, no expone objetivos privados en el tablero público y no cuenta para el progreso de los tickets.

El propietario puede elegir un objetivo opcional al crear una integración de comentarios en **Ajustes del proyecto** → **Integraciones**, o cambiarlo después en la línea **Objetivo de las nuevas sugerencias** bajo una integración de comentarios existente. Ese selector también puede crear un objetivo nuevo. Los nuevos envíos de la API heredan ese objetivo, incluso con `analyze: false`. Cambiar el ajuste no mueve comentarios existentes. Si el objetivo está en la papelera, elige uno activo o elimina el ajuste antes del siguiente envío. Numo nunca elige un objetivo al revisar comentarios. Pídele explícitamente que vincule una solicitud o quite su vínculo.

Al convertir el comentario, el nuevo ticket hereda su objetivo y categorías. Puedes cambiarlos en el formulario de creación. Si no se eligió objetivo, el campo queda vacío incluso con Smart Fill activado. Cambiar después el objetivo del comentario no mueve un ticket ya vinculado. Las fusiones requieren que ambas solicitudes tengan el mismo objetivo, incluido que ambas no tengan ninguno. Iguala sus objetivos primero si el equipo decide que describen la misma necesidad.

Un grupo fusionado comparte un único objetivo. Cambiar el objetivo de la solicitud principal también actualiza las solicitudes absorbidas, para que el grupo pueda volver a fusionarse.

![Vista previa de los componentes de selección de objetivo para un comentario y una integración, ambos con Docs.](/documentation/es/feedback-objective-selection.webp)

## Fusionar feedback y vincularlo a entregas {#feedback-to-issue}

Como propietario o Miembro, abre la solicitud, elige **Fusionar con…** y selecciona en la paleta de comandos la solicitud canónica del mismo proyecto. La entrada solo aparece cuando otra solicitud puede recibirla. Lee primero ambas necesidades: una redacción parecida no demuestra que busquen el mismo resultado. La solicitud actual se convierte en duplicada, los votos se unen por identidad y el duplicado redirige a la solicitud canónica. Si la solicitud canónica no es pública, el autor del duplicado lo sigue abriendo en modo de solo lectura, y los demás visitantes no obtienen ninguna página. Revisa el evento de unión en la actividad; la acción de deshacer utiliza ese evento. Rechaza una sugerencia de unión incorrecta de la IA en lugar de aceptarla solo para vaciar la cola.

### Crear o vincular trabajo {#work}

Convierte la solicitud en una nueva incidencia si el trabajo aún no está registrado. Revisa los campos de creación antes de confirmar; sin campos proporcionados, la promoción crea por defecto trabajo en el `backlog`. Si ya existe una incidencia, usa la acción de vincular. **Vincular a una incidencia existente** abre la paleta de comandos con las incidencias del proyecto, salvo las canceladas y duplicadas. Si describes la necesidad, también aparecen incidencias encontradas [por el sentido](/docs/navigation#search-by-meaning) bajo **Relacionadas por significado**, después de las coincidencias de texto, lo que ayuda cuando la solicitud no usa las palabras de la incidencia. Una solicitud ya vinculada no puede volver a convertirse. Desvincular pide confirmación antes; conserva el último estado público y detiene la relación con la incidencia.

El estado vinculado sigue a la incidencia: `triage`/`backlog`/`duplicate` → `open`; `todo` → `planned`; `in_progress`/`in_review` → `in_progress`; `done` → `shipped`; `canceled` → `declined`. Devolver el trabajo al `backlog` también reabre el estado de feedback. Tras cambiar un estado, comprueba la incidencia vinculada y la solicitud sin sesión.

Las notificaciones al equipo por nuevo feedback dependen de su origen y de la transición de revisión. No prometas al votante un email automático por cada unión o actualización de incidencia; puede consultar el estado público y las respuestas en Mis sugerencias. El vínculo muestra el avance sin exponer la incidencia privada.


## Añadir páginas, bases de datos y vistas al tablero de colaboración {#feedback-pages-and-views}

El tablero de colaboración reúne los enlaces compartidos que coloques en él y, cuando su pestaña **Sugerencias** está activada, las sugerencias, cada uno en una pestaña. Un enlace que no está en el tablero sigue siendo un enlace directo: se abre desde su propia dirección y no muestra pestañas.

Comparte primero la página, la base de datos o la vista. Después activa **Incluir en el tablero de colaboración** en el último paso del asistente para compartir o en los ajustes del enlace. El propietario también puede usar el interruptor **En el tablero** de cada fila de la [pestaña **Compartir**](/docs/projects#shared-items). El interruptor solo aparece mientras el tablero está activado. Las pestañas siguen la fila **Orden de las pestañas** de esa pestaña, y un enlace colocado después en el tablero queda al final.

Un enlace protegido con contraseña puede estar en el tablero: su pestaña muestra su nombre con un candado y, al abrirla, se pide la contraseña. Deja un enlace fuera del tablero cuando incluso su nombre deba seguir siendo privado. Un enlace desactivado no tiene pestaña.

### Verificar y retirar acceso {#visibility}

Abre el tablero sin iniciar sesión. Recorre las pestañas y comprueba sus títulos y contenidos; una pestaña protegida debe pedir su contraseña. El tablero y los enlaces colocados en él muestran la misma cabecera y las mismas pestañas. Con una sola pestaña, no se muestra ninguna navegación.

Para quitar una pestaña, desactiva **Incluir en el tablero de colaboración** en ese enlace. Eso quita la pestaña, no el enlace: deja de compartir para retirar el acceso directo. Al desactivar el tablero desaparecen todas las pestañas y las páginas de sugerencias; cada enlace sigue abriéndose desde su propia dirección. Tras un cambio, comprueba tanto el tablero como la dirección del enlace.

![Guía de feedback publicada y seleccionada en la navegación del tablero, legible sin iniciar sesión.](/documentation/es/feedback-pages-and-views-workflow.webp)
