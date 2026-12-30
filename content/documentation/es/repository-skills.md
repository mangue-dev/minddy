---
{
  "id": "repository-skills",
  "locale": "es",
  "title": "Skills del repositorio",
  "shareHighlights": [
    {
      "text": "Skills",
      "tone": "peach",
      "icon": "code"
    }
  ],
  "summary": "Publica instrucciones reutilizables como archivos SKILL.md en el repositorio vinculado y selecciona hasta cinco skills para Numo en una conversación o una rutina.",
  "topic": "Numo e integraciones",
  "type": "guide",
  "audiences": [
    "member",
    "integrator"
  ],
  "workflows": [
    "N07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 11,
  "sourceRevision": 11,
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
      "content/knowledge/repository-skills.md",
      "components/assistant/skill-preview-dialog.tsx",
      "lib/workflows/schema.ts"
    ]
  },
  "review": {
    "revision": 11,
    "fact": "agent:claude-code (MIN-1337: skills of every linked repository, the first linked one wins on the same path; checked against lib/server/repository-skills.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1423: pointer to the Convert skills workflow, checked against lib/workflows/instructions.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: how a workflow differs from a skill, checked against lib/workflows/schema.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1423 sentence self-written with the catalog label; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "scheduled-routines",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Usar skills del repositorio"
  ],
  "figures": [
    {
      "id": "repository-skills-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/repository-skills-workflow.webp",
      "alt": "Vista previa de una skill del repositorio con su nombre estable, ruta e instrucciones completas.",
      "caption": "Revisa la skill antes de adjuntarla a un mensaje. Esta skill real de demostración solicita `npm test` y prohíbe fusionar la pull request; la vista previa no ejecuta ninguna de estas acciones.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-10-22",
      "viewport": [
        916,
        868
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "repository-skills-workflow"
  ]
}
---

## Hacer que la skill sea accesible {#repository-skills}

Numo lee archivos `SKILL.md` en subdirectorios de `.agents/skills`, `.claude/skills`, `.github/skills`, `.cursor/skills`, `.codex/skills` y `.gemini/skills`, en ese orden de prioridad. Nombre y descripción del frontmatter identifican la skill; scripts y referencias pueden acompañarla.

Haz commit y push de los archivos a la rama predeterminada del repositorio GitHub o GitLab vinculado; Numo lee las skills desde esa rama. Si el proyecto vincula varios repositorios, Numo lee las skills de cada uno, desde su propia rama predeterminada; si dos tienen una skill en la misma ruta, se usa la del primer repositorio vinculado. Los archivos que solo existen en tu ordenador o en otra rama no están disponibles. La lista se actualiza al abrir la conversación o cambiar de proyecto.

## Seleccionar y comprobar {#selection}

Usa `/`, `@` o el menú `+` y revisa la vista previa antes de enviar. Puedes seleccionar hasta cinco skills; las insignias verdes muestran la selección. `@` muestra las skills en **Skills**, entre lo que puedes mencionar, y `/` muestra solo skills. En la instrucción de una rutina, escribe `@` y elige una skill en **Skills**: queda como una mención de skill en la instrucción, y Numo la lee por su nombre. `/` abre el menú de bloques del editor. Una skill se puede mencionar en cualquier texto de su proyecto, como la descripción de una incidencia o una página, y en ningún otro lugar.

La selección se aplica a ese turno del usuario. En rutinas se aplica a cada ejecución. Son archivos del repositorio, no instalaciones globales de cuenta, y no sustituyen instrucciones de sistema o seguridad. Para crear o editar una, cambia los archivos del repositorio tú mismo o con tu propio agente de código. Haz push antes de seleccionar la nueva versión.

Un [workflow](/docs/workflows) es otra cosa: un método con un resultado esperado, guardado en minddy y seguido por el agente de código. Puede nombrar skills del repositorio. El workflow **Convertir skills** crea uno a partir de una skill existente.

![Vista previa de una skill del repositorio con su nombre estable, ruta e instrucciones completas.](/documentation/es/repository-skills-workflow.webp)
