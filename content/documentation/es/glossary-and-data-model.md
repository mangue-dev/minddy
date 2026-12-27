---
{
  "id": "glossary-and-data-model",
  "locale": "es",
  "title": "Glosario y modelo de datos",
  "shareHighlights": [
    {
      "text": "Glosario",
      "tone": "lavender",
      "icon": "book"
    },
    {
      "text": "modelo de datos",
      "tone": "sky",
      "icon": "database"
    }
  ],
  "summary": "Un proyecto reúne el trabajo compartido: miembros, incidencias, categorías, vistas, páginas, integraciones y feedback.",
  "topic": "Conceptos técnicos",
  "type": "explanation",
  "audiences": [
    "member",
    "integrator"
  ],
  "workflows": [
    "T01"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 7,
  "sourceRevision": 7,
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
      "desktop",
      "mobile",
      "full",
      "managed"
    ],
    "evidence": [
      "content/knowledge/core-tracker.md",
      "content/knowledge/productivity.md",
      "content/knowledge/pages.md",
      "content/knowledge/feedback.md",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/workflows/schema.ts"
    ]
  },
  "review": {
    "revision": 7,
    "fact": "agent:claude-code (MIN-1284: the definition of a workflow, checked against lib/workflows/schema.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "permissions-and-public-links",
    "numo"
  ],
  "aliases": [],
  "tags": [
    "Comprender proyectos, incidencias, objetivos y trabajo personal"
  ],
  "figures": [
    {
      "id": "glossary-and-data-model-flow",
      "kind": "diagram",
      "src": "/documentation/es/glossary-and-data-model-flow.svg",
      "alt": "Diagrama: Proyecto: trabajo y conocimiento compartidos. Incidencia: trabajo; objetivo: resultado. Ciclo personal: trabajo entre proyectos. Página: contexto; feedback: necesidad.",
      "caption": "Los objetos relacionan tareas, resultados y contexto duradero, mientras el ciclo personal organiza el trabajo propio entre proyectos.",
      "revision": 7,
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
            "title": "Proyecto: trabajo y conocimiento compartidos"
          },
          {
            "title": "Incidencia: trabajo; objetivo: resultado"
          },
          {
            "title": "Ciclo personal: trabajo entre proyectos"
          },
          {
            "title": "Página: contexto; feedback: necesidad"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "glossary-and-data-model-flow"
  ]
}
---

## Comprender proyectos, incidencias, objetivos y trabajo personal {#glossary-and-data-model}

| Concepto | Significado |
| --- | --- |
| Proyecto | Espacio de trabajo compartido con miembros, incidencias, categorías, vistas, páginas, integraciones y tablero de sugerencias. Cada persona tiene un rol: un único propietario, miembros que trabajan en el contenido y lectores que lo siguen. |
| Incidencia | Tarea concreta con estado y responsable. Puede incluir un plan, fecha límite, objetivo, categorías, relaciones, comentarios y recursos. |
| Objetivo | Agrupa incidencias del proyecto para seguir un resultado y su progreso. |
| Ciclo personal | Selecciona el trabajo de una persona durante una o dos semanas, incluso de distintos proyectos. No es un sprint compartido ni un objetivo del proyecto. |

![Diagrama: Proyecto: trabajo y conocimiento compartidos. Incidencia: trabajo; objetivo: resultado. Ciclo personal: trabajo entre proyectos. Página: contexto; feedback: necesidad.](/documentation/es/glossary-and-data-model-flow.svg)

## Distinguir conocimiento y solicitudes {#knowledge-and-feedback}

Una página conserva contexto duradero, como una especificación, decisión o procedimiento. Puede incluir subpáginas, archivos y discusiones. Una base de datos de páginas añade propiedades a sus entradas, que siguen siendo páginas completas. El feedback representa una necesidad con votos y estado público, distinta de la incidencia interna; al enlazarlo con una incidencia, su estado público sigue automáticamente el estado de ese trabajo. Una vista filtra y ordena incidencias sin modificarlas. El cuaderno conserva notas y casillas privadas: convierte una nota en incidencia cuando el proyecto deba seguirla.

Un [workflow](/docs/workflows) es un método escrito en pasos que el agente de código sigue hasta un resultado. Pertenece a un proyecto o viene incluido en minddy.

## Comprobar con un ejemplo {#example}

Para preparar una versión, crea un objetivo, documenta la decisión en una página y enlázala con las incidencias pertinentes. Cada miembro puede incluir sus incidencias en el ciclo personal. Puedes vincular feedback al trabajo sin publicar la discusión privada. Una rutina inicia una nueva conversación con Numo con el contexto del proyecto según una programación o cuando un evento elegido cumple sus condiciones, por ejemplo una incidencia que entra en un estado o una nueva entrada de base de datos; no es una incidencia recurrente y no modifica el código del repositorio. Conserva los identificadores y la propiedad de los objetos: enlazar contexto no iguala los permisos.
