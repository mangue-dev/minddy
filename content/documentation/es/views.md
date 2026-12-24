---
{
  "id": "views",
  "locale": "es",
  "title": "Vistas y filtros",
  "shareHighlights": [
    {
      "text": "filtros",
      "tone": "lavender",
      "icon": "filter"
    }
  ],
  "summary": "Guarda una vista filtrada de las incidencias a las que accedes en minddy, comparte una vista de proyecto con un enlace público de solo lectura y revócalo si hace falta.",
  "topic": "Planificar y encontrar trabajo",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W13",
    "W14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 16,
  "sourceRevision": 15,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-07",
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
      "content/knowledge/productivity.md",
      "components/board-toolbar.tsx",
      "components/sidebar-filter-field.tsx",
      "app/api/views/[id]/share/route.ts",
      "app/share/[token]/page.tsx",
      "content/knowledge/feedback.md",
      "lib/server/view-shares.ts",
      "lib/server/view-share-board.ts",
      "components/share-board-shell.tsx",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/view-share-flow.tsx",
      "components/settings/project-shares-section.tsx",
      "components/filter-menu.tsx",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx"
    ]
  },
  "review": {
    "revision": 16,
    "fact": "agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1089: Share view left the active view's menu on a project board; the share procedure and the revocation step now go through the header's Share panel, in the tab named after the view, or through a right-click on a view's tab; written from the implementing agent's change description and the source files components/board-toolbar.tsx, components/project-share-panel.tsx and components/project-share-button.tsx; labels checked against messages/es.json; not exercised by this reviewer; figures not recaptured, share-a-view-steps still shows the unchanged first step of the wizard); agent:claude-code (MIN-1060 read-only scope: the share procedure, the visitor paragraph, the revocation step and the share figure; checked against components/view-share-flow.tsx (creation steps, link settings, Stop sharing), components/settings/project-shares-section.tsx (Edit on a view), lib/server/view-share-board.ts (issues kept by the view filters, never triage, assignee and author served, plan and internal fields withheld, the closed list of activity events) and components/share-board-shell.tsx (15-second refresh); exercised by this agent on a local candidate against the preview database, signed in for the share flow and signed out for the link; labels checked against the catalog; figure share-a-view-steps recaptured with captures/shots/documentation-work); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/view-share-flow.tsx, components/share-board-switch.tsx and messages/*.json; the view switch itself was not exercised in a browser, the resulting board tab was; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1089 share path and revocation sentences, translated from the English revision 15 with catalog UI labels, in the locale's register and glossary; reviewed sentence by sentence against the English; agent review, not human acceptance); agent:claude-code (es MIN-1060 share procedure, visitor paragraph, revocation step, figure alt and caption; self-reviewed key by key against the English source and the catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: es changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "navigation",
    "pages",
    "permissions-and-public-links"
  ],
  "aliases": [
    "views-and-filters",
    "share-a-view"
  ],
  "tags": [
    "Guardar una vista de tu trabajo",
    "Compartir y revocar una vista de solo lectura"
  ],
  "figures": [
    {
      "id": "views-and-filters-steps",
      "kind": "screenshot",
      "src": "/documentation/es/work-view-filters.webp",
      "alt": "Menú Filtros con su campo de búsqueda, Crear con Numo, los submenús de propiedades y Ordenar.",
      "caption": "Busca cualquier valor de filtro, abre el submenú de una propiedad o elige un orden. Con Crear con Numo describes en su lugar los filtros que quieres.",
      "revision": 16,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        320,
        448
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "share-a-view-steps",
      "kind": "screenshot",
      "src": "/documentation/es/work-share-view.webp",
      "alt": "Primer paso para compartir una vista: la elección entre Contraseña y Cualquiera con el enlace.",
      "caption": "Compartir una vista empieza por elegir quién puede abrir el enlace. Las vistas compartidas son siempre de solo lectura.",
      "revision": 16,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1156,
        1048
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "views-and-filters-steps",
    "share-a-view-steps"
  ]
}
---

Una vista guarda los filtros y la presentación de las incidencias sin copiarlas ni modificarlas. Configura primero la vista para tu trabajo. Compartir una vista de proyecto compatible es un paso separado que ofrece a los visitantes acceso de solo lectura al contenido publicado. El tablero **Mis incidencias** no se puede compartir.

## Guardar una vista de tu trabajo {#views-and-filters}

Empieza desde un tablero de proyecto. Utiliza sus filtros y controles de ordenación y visualización para elegir el trabajo que necesitas. Comprueba el alcance antes de guardar: una vista personal y una de proyecto no tienen el mismo límite de acceso. **Mis incidencias**, el tablero que reúne tus incidencias de todos los proyectos, tiene una sola vista: cambia allí sus filtros y elige **Guardar** para conservarlos. Las vistas que creas pertenecen al tablero de un proyecto.

Filtra por propiedades admitidas, como estado, responsable, prioridad, categorías u objetivo. Ordena el resultado para que la siguiente acción sea clara. En kanban, las incidencias siguen agrupadas por estado; cambiar una vista no modifica su estado ni asignación. Sin un filtro de estado propio, un tablero muestra solo **Backlog**, **Pendiente**, **En curso** y **En revisión**. Selecciona **Hecha** o **Cancelada** en el filtro **Estado** para mostrar esas columnas; una vista conserva el filtro de estado que guardes con ella.

Con el orden **Manual**, arrastra una tarjeta dentro de su columna para cambiar su lugar. Con el teclado, pon el foco en la tarjeta y pulsa Mayús+F10, o haz clic derecho en ella: **Reordenar** ofrece **Subir**, **Bajar** y **Mover al principio**. **Mis incidencias** ofrece la misma entrada, salvo en la pestaña **Ciclo**, cuyo orden se calcula por ti.

En el menú **Filtros**, cada propiedad abre un submenú. Escribe en el campo de búsqueda del menú para encontrar un valor de cualquier propiedad; cada resultado indica la propiedad a la que pertenece, como **Prioridad › Alta**. En un tablero donde Numo está disponible, **Crear con Numo** aparece primero en el menú y pasa al final de la lista en cuanto escribes: elígelo para enviar lo que escribiste a Numo, que actualiza los filtros de la vista actual. Si lo eliges sin escribir nada, abre el cuadro de entrada de Numo.

Guarda la vista con un nombre que describa su propósito, selecciónala de nuevo en la barra de vistas de la parte superior del tablero (un menú en una pantalla estrecha) y verifica sus filtros. Edítala o retírala cuando cambie su propósito. **Eliminar vista** pide confirmación, y un tablero conserva siempre al menos una vista propia. Compartir una vista es una publicación aparte con sus propias reglas de permisos y revocación.

![Menú Filtros con su campo de búsqueda, Crear con Numo, los submenús de propiedades y Ordenar.](/documentation/es/work-view-filters.webp)

### Resolver resultados vacíos o inesperados {#view-recovery}

Comprueba todos los filtros, el proyecto activo y tu pertenencia cuando falten incidencias esperadas. Quita los filtros restrictivos antes de suponer que se han eliminado datos. Después de editar una incidencia, es normal que pueda salir de una vista filtrada. Busca su identificador, o selecciona **Hecha** y **Cancelada** en el filtro **Estado** de un tablero de proyecto sin otros filtros, para examinar los valores guardados.

Una vista guardada no es una copia de sus incidencias. Eliminarla retira su configuración, mientras que eliminar incidencias seleccionadas modifica el trabajo subyacente del proyecto.

## Compartir y revocar una vista de solo lectura {#share-a-view}

Para compartir la vista en pantalla, elige **Compartir** en el encabezado de un tablero de proyecto compatible, abre la pestaña que lleva el nombre de la vista y elige **Compartir vista**; [el panel para compartir del proyecto](/docs/projects#share-panel) describe ese panel. También puedes hacer clic derecho en la pestaña de cualquier vista de la barra de vistas y elegir **Compartir vista**. Debes ser el propietario o un Miembro; los lectores conservan sus vistas personales, pero no pueden compartir vistas. Una vista personal dentro del proyecto solo puede compartirla su propio usuario. El tablero **Mis incidencias** no se puede compartir. Revisa los filtros y el contenido visible antes de publicar. Elige un enlace público secreto o protección por contraseña cuando se ofrezcan; la contraseña debe tener al menos ocho caracteres. Copia el enlace generado solo después de que el cambio se guarde correctamente. Cuando el enlace ya existe, Compartir vista abre sus ajustes: quién puede abrirlo, el propio enlace y sus visitas de los últimos 30 días.

Abre el enlace en una sesión de navegador aparte sin tu cuenta. Comprueba el subconjunto de incidencias, los campos y el contenido enlazado que puede ver un visitante. El enlace público concede acceso de solo lectura a la vista, no pertenencia ni permisos de edición en el proyecto.

Quien visita el enlace obtiene el tablero del proyecto en modo de solo lectura, limitado a las incidencias que conservan los filtros de la vista. Las incidencias en **Clasificación** nunca aparecen. Puede abrir una incidencia y leer su descripción junto con las propiedades de su tarjeta: categorías, nombres de objetivos, fechas límite, recurrencia y enlaces a plataformas Git remotas. También ve quién creó una incidencia, a quién está asignada y su actividad: quién cambió el estado, la prioridad, el esfuerzo, la asignación, las categorías, la fecha límite o la recurrencia, y cuándo. Un cambio de título o de descripción aparece sin el texto. Los planes de implementación, los comentarios, los recursos, las pull requests y los correos de los miembros se quedan en el proyecto. Un enlace abierto sigue el tablero: recarga las incidencias, las columnas y el orden de la vista cada 15 segundos. Una incidencia principal o una relación solo aparece cuando ambas incidencias están en la vista. Lee las descripciones de las incidencias que conserva la vista antes de compartirla; ocultar una propiedad de tarjeta no retira ese contenido del enlace.

![Primer paso para compartir una vista: la elección entre Contraseña y Cualquiera con el enlace.](/documentation/es/work-share-view.webp)

### Revocar y comprobar {#revoke-view}

Mientras el tablero de colaboración del proyecto está activado, **Incluir en el tablero de colaboración** da al enlace una pestaña en el tablero. El interruptor está en el último paso del asistente y en los ajustes del enlace. [Añadir páginas, bases de datos y vistas al tablero de colaboración](/docs/feedback#feedback-pages-and-views) describe lo que ven los visitantes.

Abre de nuevo **Compartir vista**, desde el panel **Compartir** o con clic derecho en la pestaña de la vista, selecciona **Dejar de compartir** y confirma. En los Ajustes del proyecto, la pestaña **Compartir** muestra todos los enlaces del proyecto; el menú de una vista abre ahí los mismos ajustes del enlace con **Editar** y permite desactivar el enlace. Volver a compartir crea un enlace nuevo. Abre otra vez el enlace antiguo sin identificarte y comprueba que se deniega el acceso. La revocación no puede recuperar copias o capturas ya guardadas por un visitante.

Los enlaces secretos de vistas utilizan la ruta de publicación de enlaces privados y mantienen `noindex`. Esta política limita su aparición en buscadores, pero no es una contraseña. Mantén el enlace privado si contiene información sensible y utiliza protección por contraseña cuando corresponda. No confundas una vista compartida de un usuario con la documentación oficial indexada.

Si el resultado anónimo difiere de lo esperado, revisa la vista guardada y la configuración antes de reenviar el enlace. Comprueba de nuevo el alcance después de cambiar filtros o contenidos enlazados.
