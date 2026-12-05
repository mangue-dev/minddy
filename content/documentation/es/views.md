---
{
  "id": "views",
  "locale": "es",
  "title": "Vistas y filtros",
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
  "revision": 14,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-11-17",
  "compatibility": {
    "version": "0.45.1 (MIN-1074 release review)",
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
      "lib/public-board-projection.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/share-view-dialog.tsx",
      "components/filter-menu.tsx"
    ]
  },
  "review": {
    "revision": 14,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected es catalog; no behavior change, no new captures); agent:claude-code (it/es catalog review recapture of views-and-filters-steps on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude (searchable filter menus: views-and-filters-steps recaptured on 2026-11-01 from the local candidate against the preview demo account (Aurora) with documentation-work, API writes blocked, image inspected for labels, margins and clipping; filter-menu paragraph checked against components/board-toolbar.tsx and components/filter-menu.tsx; no browser walkthrough of the procedures); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude (es figure alt text and caption with catalog UI labels; agent self-review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-05"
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
      "src": "/documentation/es/work-view-filters.png",
      "alt": "Menú Filtros con su campo de búsqueda, Crear con Numo, los submenús de propiedades y Ordenar.",
      "caption": "Busca cualquier valor de filtro, abre el submenú de una propiedad o elige un orden. Con Crear con Numo describes en su lugar los filtros que quieres.",
      "revision": 14,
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
      "src": "/documentation/es/work-share-view.png",
      "alt": "Diálogo para compartir una vista con acceso privado seleccionado.",
      "caption": "El acceso privado, protegido por contraseña y público son opciones distintas. La vista permanece privada en esta captura.",
      "revision": 14,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        496,
        234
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

Una vista guarda los filtros y la presentación de las incidencias sin copiarlas ni modificarlas. Configura primero la vista para tu trabajo. Compartir una vista de proyecto compatible es un paso separado que ofrece a los visitantes acceso de solo lectura al contenido publicado. Las vistas globales que abarcan varios proyectos no se pueden compartir.

## Guardar una vista de tu trabajo {#views-and-filters}

Empieza desde un tablero de proyecto o una superficie personal de incidencias entre proyectos. Utiliza sus filtros y controles de ordenación y visualización para elegir el trabajo que necesitas. Comprueba el alcance antes de guardar: una vista personal y una de proyecto no tienen el mismo límite de acceso.

Filtra por propiedades admitidas, como estado, responsable, prioridad, categorías u objetivo. Ordena el resultado para que la siguiente acción sea clara. En kanban, las incidencias siguen agrupadas por estado; cambiar una vista no modifica su estado ni asignación. Sin un filtro de estado propio, un tablero muestra solo **Backlog**, **Pendiente**, **En curso** y **En revisión**. Selecciona **Hecha** o **Cancelada** en el filtro **Estado** para mostrar esas columnas; una vista conserva el filtro de estado que guardes con ella.

Con el orden **Manual**, arrastra una tarjeta dentro de su columna para cambiar su lugar. Con el teclado, pon el foco en la tarjeta y pulsa Mayús+F10, o haz clic derecho en ella: **Reordenar** ofrece **Subir**, **Bajar** y **Mover al principio**. **Todas las incidencias** ofrece la misma entrada, salvo en la pestaña **Ciclo**, cuyo orden se calcula por ti.

En el menú **Filtros**, cada propiedad abre un submenú. Escribe en el campo de búsqueda del menú para encontrar un valor de cualquier propiedad; cada resultado indica la propiedad a la que pertenece, como **Prioridad › Alta**. En un tablero donde Numo está disponible, **Crear con Numo** aparece primero en el menú y pasa al final de la lista en cuanto escribes: elígelo para enviar lo que escribiste a Numo, que actualiza los filtros de la vista actual. Si lo eliges sin escribir nada, abre el cuadro de entrada de Numo.

Guarda la vista con un nombre que describa su propósito, selecciónala de nuevo en la barra de vistas de la parte superior del tablero (un menú en una pantalla estrecha) y verifica sus filtros. Edítala o retírala cuando cambie su propósito. **Eliminar vista** pide confirmación, y un tablero conserva siempre al menos una vista propia. Compartir una vista es una publicación aparte con sus propias reglas de permisos y revocación.

![Menú Filtros con su campo de búsqueda, Crear con Numo, los submenús de propiedades y Ordenar.](/documentation/es/work-view-filters.png)

### Resolver resultados vacíos o inesperados {#view-recovery}

Comprueba todos los filtros, el proyecto activo y tu pertenencia cuando falten incidencias esperadas. Quita los filtros restrictivos antes de suponer que se han eliminado datos. Después de editar una incidencia, es normal que pueda salir de una vista filtrada. Busca su identificador, o selecciona **Hecha** y **Cancelada** en el filtro **Estado** de un tablero de proyecto sin otros filtros, para examinar los valores guardados.

Una vista guardada no es una copia de sus incidencias. Eliminarla retira su configuración, mientras que eliminar incidencias seleccionadas modifica el trabajo subyacente del proyecto.

## Compartir y revocar una vista de solo lectura {#share-a-view}

Abre el menú de una vista compatible en un tablero del proyecto y elige la acción para compartirla. Debes ser el propietario o un Miembro; los lectores conservan sus vistas personales, pero no pueden compartir vistas. Una vista personal dentro del proyecto solo puede compartirla su propio usuario. Las vistas globales entre proyectos no se pueden compartir. Revisa los filtros y el contenido visible antes de publicar. Elige un enlace público secreto o protección por contraseña cuando se ofrezcan; la contraseña debe tener al menos ocho caracteres. Copia el enlace generado solo después de que el cambio se guarde correctamente.

Abre el enlace en una sesión de navegador aparte sin tu cuenta. Comprueba el subconjunto de incidencias, los campos y el contenido enlazado que puede ver un visitante. El enlace público concede acceso de solo lectura a la vista, no pertenencia ni permisos de edición en el proyecto.

Las tarjetas compartidas muestran sus títulos y propiedades visibles, incluidos nombres de responsables, categorías, nombres de objetivos, fechas límite, recurrencia y enlaces a plataformas Git remotas. La proyección pública excluye las descripciones de las incidencias, el contenido de los planes de implementación y los correos de los miembros. Las etiquetas de incidencias principales y relaciones pueden mostrar identificadores de incidencias del proyecto que quedan fuera del filtro de la vista. Revisa esos nombres e identificadores además de las columnas visibles; ocultar una propiedad de tarjeta no es una herramienta general para censurar contenido sensible.

![Diálogo para compartir una vista con acceso privado seleccionado.](/documentation/es/work-share-view.png)

### Revocar y comprobar {#revoke-view}

Vuelve a los controles de uso compartido y cambia la vista a privada para revocar la publicación; luego confirma con **Dejar de compartir**. Volver a compartir crea un enlace nuevo. Abre otra vez el enlace antiguo sin identificarte y comprueba que se deniega el acceso. La revocación no puede recuperar copias o capturas ya guardadas por un visitante.

Los enlaces secretos de vistas utilizan la ruta de publicación de enlaces privados y mantienen `noindex`. Esta política limita su aparición en buscadores, pero no es una contraseña. Mantén el enlace privado si contiene información sensible y utiliza protección por contraseña cuando corresponda. No confundas una vista compartida de un usuario con la documentación oficial indexada.

Si el resultado anónimo difiere de lo esperado, revisa la vista guardada y la configuración antes de reenviar el enlace. Comprueba de nuevo el alcance después de cambiar filtros o contenidos enlazados.
