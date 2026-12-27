---
{
  "id": "trash-and-recovery",
  "locale": "es",
  "title": "Papelera y recuperación",
  "shareHighlights": [
    {
      "text": "Papelera",
      "tone": "peach",
      "icon": "trash"
    }
  ],
  "summary": "Encuentra una incidencia, un objetivo, una página o un proyecto eliminado en la papelera de minddy, restáuralo con sus dependencias y distingue la eliminación definitiva.",
  "topic": "Planificar y encontrar trabajo",
  "type": "guide",
  "audiences": [
    "member",
    "owner"
  ],
  "workflows": [
    "W19"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 11,
  "sourceRevision": 11,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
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
      "components/ui/confirm-delete-dialog.tsx",
      "lib/repeat-deletions.ts",
      "app/(app)/trash/page.tsx",
      "content/knowledge/productivity.md",
      "lib/server/trash.ts",
      "components/app-sidebar.tsx"
    ]
  },
  "review": {
    "revision": 11,
    "fact": "agent:claude-code (MIN-1284: workflows in the list of recoverable items, checked against lib/server/trash.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1266: Don't ask again for 5 minutes in the confirmation of a recoverable deletion, checked against components/ui/confirm-delete-dialog.tsx, lib/repeat-deletions.ts, its call sites and messages/en.json, with a component test; no figure shows a confirmation); agent:claude-code (December UI refinements: figure reader-trash recaptured: trash rows are gray cards without a border, shown with the seeded issue as response-only data; checked against app/(app)/trash/page.tsx; text unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1266 paragraph, written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "pages",
    "accounts",
    "projects"
  ],
  "aliases": [],
  "tags": [
    "Restaurar trabajo eliminado"
  ],
  "figures": [
    {
      "id": "trash-and-recovery-steps",
      "kind": "screenshot",
      "src": "/documentation/es/reader-trash.webp",
      "alt": "Incidencia AUR-20 recuperable en la papelera, con su proyecto, quién la eliminó y el tiempo de conservación restante.",
      "caption": "Las acciones de la fila permiten restaurarla. Vaciar la papelera es una operación permanente independiente.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        938,
        526
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "trash-and-recovery-steps"
  ]
}
---

## Encontrar y restaurar un elemento {#trash-and-recovery}

Abre la papelera desde el menú de la cuenta. Contiene trabajo eliminado recuperable, incluidas incidencias, objetivos, sugerencias, rutinas, workflows, proyectos y páginas compatibles. Comprueba el tipo, la fecha de eliminación y la retención restante mostrada antes de restaurar.

Restaura primero el objeto principal o el contenedor requerido cuando el elemento dependa de él. Por ejemplo, restaura una base de datos eliminada antes de una entrada eliminada por separado. Abre el destino restaurado e inspecciona contenido y propiedades. Los elementos eliminados se pueden recuperar durante 30 días antes de que la retención los retire definitivamente. Solo el propietario puede restaurar o eliminar permanentemente un proyecto o una rutina. El propietario y los Miembros pueden restaurar o retirar los demás objetos compatibles del proyecto mientras conserven acceso. Un Lector no puede modificar un proyecto, así que los elementos de un proyecto que solo lees no aparecen en tu papelera.

Cuando elimines varios elementos seguidos, marca **No volver a preguntar durante 5 minutos** en la confirmación. Durante ese tiempo, o hasta que recargues minddy, los siguientes elementos del mismo tipo se eliminan sin preguntar. La opción existe para una incidencia, un objetivo, una página, una entrada de base de datos y una sugerencia, que van a la papelera, y para una fila o columna de tabla y una columna de base de datos, que se recuperan al deshacer. minddy sigue preguntando ante una selección de varios elementos, una página o entrada con subpáginas, la última fila o columna de una tabla y todo lo que no se puede recuperar.

![Incidencia AUR-20 recuperable en la papelera, con su proyecto, quién la eliminó y el tiempo de conservación restante.](/documentation/es/reader-trash.webp)

## Eliminación permanente y recuperación fallida {#permanent-removal}

La eliminación permanente y el vaciado de la papelera no se pueden deshacer. Lee la confirmación y el número de elementos antes de continuar; no son controles ordinarios para ocultar trabajo terminado. Un elemento fuera de la retención disponible puede dejar de ser recuperable mediante la interfaz.

Si falla la restauración, lee el error y comprueba que exista el proyecto o contenedor y que aún tengas acceso. No elimines permanentemente ni recrees objetos repetidamente para resolver un conflicto de restauración. Exporta datos importantes antes de eliminar la cuenta; eliminar la cuenta tiene consecuencias distintas de enviar un solo objeto a la papelera recuperable.
