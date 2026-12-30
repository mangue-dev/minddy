---
{
  "id": "permissions-and-public-links",
  "locale": "es",
  "title": "Permisos y enlaces públicos",
  "shareHighlights": [
    {
      "text": "Permisos",
      "tone": "lavender",
      "icon": "team"
    },
    {
      "text": "enlaces públicos",
      "tone": "sky",
      "icon": "share"
    }
  ],
  "summary": "Cómo comprueba minddy los roles de proyecto en cada operación, qué expone un enlace público o una página compartida y cómo verificar que una revocación ha surtido efecto.",
  "topic": "Conceptos técnicos",
  "type": "explanation",
  "audiences": [
    "owner",
    "integrator"
  ],
  "workflows": [
    "T02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 18,
  "sourceRevision": 18,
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
      "desktop",
      "mobile",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/pages.ts",
      "lib/server/page-publication.ts",
      "lib/server/mcp/auth.ts",
      "proxy.ts",
      "content/knowledge/settings-and-data.md",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pages/page-publish-dialog.tsx",
      "lib/server/page-actor.ts",
      "lib/server/share-guests.ts",
      "components/pages/share-shell.tsx",
      "lib/server/share-stats.ts",
      "lib/server/view-shares.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/use-public-reachability.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/workflow-shares.ts"
    ]
  },
  "review": {
    "revision": 18,
    "fact": "agent:claude-code (MIN-1277: the access list of project secrets, checked against lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: what a workflow link shows, checked against lib/server/workflow-shares.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1297: a local instance offers no new shared link, checked against lib/use-public-reachability.ts and components/settings/project-shares-section.tsx; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1079: a link's guest also exports a database as a CSV table, limited to the entries of the link, checked against lib/server/pages-export.ts and its guest test and components/pages/page-document-actions.tsx; exercised in a browser on a local candidate against the preview database; the diagram is unaffected and kept; no screenshot recaptured); agent:claude-code (MIN-1089: paragraph added on inviting into the project (account, role, whole project; the Share panel or Project settings, Members) versus sharing by link (no account, the shared item only; the panel's tab named after the item), and on link guests not seeing the Share button; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/es.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the diagram is unaffected and kept; no screenshot in scope); agent:claude-code (MIN-1065 second follow-up: corrects the earlier statement that a guest only reads a database's table; a guest on a Can edit link editing a shared database, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/es.json; no figure affected); agent:claude-code (MIN-1065 follow-up: prose aligned with the Share page dialog labels of messages/es.json; what a guest sees of members, activity, versions and databases written from the ticket's change description; not exercised in a browser for this review; the diagram and its SVG fallback still say publication and were left unchanged); agent:claude-code (MIN-1065: access levels, share guests, per-day link statistics and the effect of changing or revoking a link on guest sessions, checked against docs/security/project-roles.md section 8, lib/server/page-actor.ts, lib/server/share-guests.ts, lib/server/share-stats.ts and lib/server/view-shares.ts; labels checked against messages/es.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; the diagram is unaffected and kept; no screenshot recaptured); agent:claude-code (published-page mention sentence checked against components/public-page-body.tsx and app/p/[token]/published-page.tsx: a mention of a page in the published set shows its title and opens under the same link, any other page shows the Sub-page not published label, inert; rest of the article unchanged since the previous review; no figure recaptured, existing figures do not show the changed behavior); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 follow-up: the guest of a link keeps Export in Page options, a Markdown file or the print view for a page and an archive for a database, limited to the pages of the link, checked against components/pages/page-document-actions.tsx, app/api/projects/[id]/pages/[pageId]/export/route.ts, lib/server/pages-export.ts and its tests, app/p/[token]/print/[pageId]/page.tsx and messages/*.json; a link that only reads shows no comments button; exercised signed out on a local candidate against the preview database: both downloads, the print view and the absence of a member's comment; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the sentence on links listed on the board checked against lib/server/feedback/public-nav.ts and messages/*.json; a protected link's named tab and password prompt were opened anonymously in a browser on a local candidate; rest of the article unchanged; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1105 passages translated from en with catalog UI labels from messages/es.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (es MIN-1079 CSV export passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1089 share panel passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1065 access-level, guest, statistics and session-revocation paragraphs, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es changed sentence with catalog UI labels; equivalent meaning to en revision 8; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: es label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: es sentence on what a guest reaches rewritten for the export, with catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: es changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "pages",
    "views",
    "encryption-and-data-boundaries"
  ],
  "aliases": [],
  "tags": [
    "Comprender permisos y enlaces públicos"
  ],
  "figures": [
    {
      "id": "permissions-and-public-links-flow",
      "kind": "diagram",
      "src": "/documentation/es/permissions-and-public-links-flow.svg",
      "alt": "Diagrama: Permisos de cuenta y proyecto. Objeto privado o publicación explícita. Solo conjunto publicado y archivos firmados. Revocar enlace; archivos caducan después.",
      "caption": "Compartir da acceso solo al contenido seleccionado; los enlaces de archivo ya emitidos pueden seguir siendo válidos después de revocar el acceso compartido.",
      "revision": 18,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Permisos de cuenta y proyecto"
          },
          {
            "title": "Objeto privado o publicación explícita"
          },
          {
            "title": "Solo conjunto publicado y archivos firmados"
          },
          {
            "title": "Revocar enlace; archivos caducan después"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "permissions-and-public-links-flow"
  ]
}
---

## Comprender permisos y enlaces públicos {#permissions-and-public-links}

El servidor comprueba el acceso al proyecto y el rol de cada persona en él en cada operación. Cada proyecto tiene un único propietario, que administra la configuración restringida, los roles y las integraciones. Los miembros trabajan en el contenido del proyecto y pueden invitar a personas. Los lectores pueden leerlo y, cuando el propietario les activa **Puede comentar**, comentar; no pueden editar contenido ni crear enlaces compartidos, y no ven las integraciones ni los tokens de compartición y de tablero. Los [secretos](/docs/secrets#secret-access) de un proyecto siguen su propia lista de acceso, que gestiona el propietario. La tabla de [roles del proyecto](/docs/projects#member-permissions) detalla el acceso de cada rol. Ocultar un control no concede autorización. Las preferencias personales, el cuaderno y las conversaciones privadas no se comparten al añadir contexto de proyecto. MCP actúa con la cuenta que lo autorizó y aplica en cada llamada el rol actual de esa cuenta en cada proyecto; no concede privilegios de administrador al agente. Las integraciones de proyecto con claves `mdy_` no son personas: conservan los permisos fijos de su tipo y no reciben ningún rol.

Un cambio de rol o una retirada se aplica a la siguiente solicitud. El contenido ya entregado no se recupera, y una URL firmada ya emitida para un archivo privado sigue siendo válida hasta que caduca, como máximo 10 minutos después.

![Diagrama: Permisos de cuenta y proyecto. Objeto privado o publicación explícita. Solo conjunto publicado y archivos firmados. Revocar enlace; archivos caducan después.](/documentation/es/permissions-and-public-links-flow.svg)

## Entender el alcance de publicación {#publication}

Una página, una base de datos o una vista compartida usa un enlace opaco, que puede tener contraseña. El propietario y los miembros pueden crear y revocar estos enlaces; los lectores no. Quien tenga el enlace y la contraseña, cuando se exija, puede acceder al contenido: revócalo cuando deje de ser necesario. En una página compartida, una mención de una página del conjunto compartido muestra su título y abre esa página con el mismo enlace; una mención de cualquier otra página muestra **No disponible** y no se abre, así que no se revelan títulos de páginas excluidas. Las URL firmadas de archivos abarcan únicamente las páginas incluidas; los buckets y las rutas privadas siguen protegidos. Las menciones pueden quedar como texto sin un perfil accesible. Una base de datos compartida incluye siempre sus entradas. Una [instancia local](/es/documentacion/install-locally#inbound-reachability) solo se abre en un equipo, así que no ofrece crear enlaces nuevos; los ya creados se pueden abrir o desactivar.

Una vista compartida y un enlace abierto a cualquiera son de solo lectura. Un enlace protegido por contraseña a una página o una base de datos tiene además un nivel de acceso: **Puede leer**, **Puede comentar** o **Puede editar**. Con los dos últimos, un visitante escribe un nombre después de la contraseña y se convierte en invitado de ese enlace, sin cuenta de minddy; lo que escribe se firma con ese nombre seguido de «(invitado)». Un invitado no es miembro del proyecto y no cuenta para el límite de invitados por proyecto del plan. Accede a la página compartida y, si se incluyen las subpáginas, a las páginas que hay debajo, y a nada más del proyecto: ni barra lateral, ni incidencias, objetivos u otras páginas, ni Numo o búsqueda. **Opciones de la página** › **Exportar** le da igualmente lo que lee en un archivo: Markdown o PDF para una página, un archivo comprimido o una tabla CSV para una base de datos, limitados a las páginas del enlace. De los miembros del proyecto, un invitado solo ve el nombre y el avatar, nunca la dirección de correo ni el rol. Sea cual sea el nivel de acceso, un invitado nunca ve la actividad ni el historial de versiones de una página. Un invitado con un enlace en **Puede editar** edita una base de datos compartida como una página; en los demás niveles, la tabla es de solo lectura. La [guía de páginas](/docs/pages#page-guests) detalla lo que permite cada nivel.

Una invitación da a una cuenta un rol en todo el proyecto: el propietario o un miembro la envía desde el panel **Compartir**, que se abre desde el encabezado de cada pantalla del proyecto, o desde **Ajustes del proyecto** → **Miembros**. El [enlace de invitación](/docs/projects#invite-link) del proyecto también da un rol en todo el proyecto, pero solo a quien inicia sesión y decide unirse; restablécelo si se difunde más allá de las personas que tenías en mente. Un enlace no necesita cuenta y solo abre el elemento compartido: en una página, una base de datos o una vista guardada que se puede compartir, el propietario y los miembros lo crean desde la pestaña de ese panel que lleva el nombre del elemento. Un invitado que ha llegado por un enlace no ve el botón **Compartir**.

Para la [pestaña **Compartir**](/docs/projects#shared-items) del propietario, minddy cuenta por enlace y por día las visitas, los visitantes, los comentarios, las ediciones y los invitados. Con esos recuentos no guarda ninguna dirección IP, navegador ni cuenta. Para contar a un visitante una sola vez al día, conserva durante dos días como máximo una huella con clave de su dirección, que no se puede relacionar entre días ni entre enlaces.

Un enlace colocado en el [tablero de colaboración](/docs/feedback#feedback-pages-and-views) del proyecto aparece ahí con su nombre, aunque esté protegido; para abrirlo sigue haciendo falta su contraseña.

El enlace de un [workflow](/docs/workflows#share-workflow) está abierto a cualquiera y es de solo lectura. Muestra el texto completo del workflow y el nombre de quien lo compartió, nunca el proyecto, sus conversaciones ni sus resultados. El propietario y los miembros lo crean y lo desactivan.

## Probar publicación y revocación {#revocation}

Abre el enlace en una sesión independiente sin iniciar sesión y comprueba contenido, archivos y exclusiones. Revócalo y repite la prueba. Las copias ya descargadas no se pueden retirar; las URL firmadas siguen siendo válidas hasta que expiran, y las URL de archivos emitidas para una página compartida duran 24 horas. Los enlaces secretos mantienen `noindex`, mientras el centro de documentación puede indexarse. `noindex` orienta a los rastreadores; no controla el acceso. No incluyas enlaces privados en informes ni ejemplos públicos.

Cambiar la contraseña o el acceso de un enlace, o pasarlo de contraseña a público o al revés, termina las sesiones abiertas con la configuración anterior en su siguiente solicitud: los visitantes vuelven a escribir la contraseña, y los invitados también su nombre. Eliminar a un invitado en el diálogo **Compartir página** solo termina su sesión, y puede volver a unirse mientras conozca la contraseña. Revocar o desactivar el enlace termina todas las sesiones.

Retirar a un miembro, o pasarlo a lector, no cierra ningún enlace a una página, una base de datos o una vista del proyecto, tampoco los que creó. Esa persona puede seguir abriendo un enlace que conozca, como cualquier visitante, con la contraseña si la tiene, y editar a través de él si concede **Puede editar**. Antes o después del cambio, revisa los enlaces en [**Elementos compartidos**](/docs/projects#shared-items) y cambia la contraseña de los que quieras conservar o elige **Desactivar enlace**. El enlace de una vista personal sí se cierra cuando su propietario abandona el proyecto o pasa a ser lector.
