---
{
  "id": "git",
  "locale": "es",
  "title": "Repositorios Git y sincronización de incidencias",
  "shareHighlights": [
    {
      "text": "Git",
      "tone": "sky",
      "icon": "git"
    },
    {
      "text": "incidencias",
      "tone": "butter",
      "icon": "issue"
    }
  ],
  "summary": "Conecta una cuenta Git personal a minddy, deja que el propietario del proyecto vincule un repositorio y sincroniza sus incidencias con el proveedor Git.",
  "topic": "Numo e integraciones",
  "type": "guide",
  "audiences": [
    "owner",
    "member",
    "integrator"
  ],
  "workflows": [
    "N10",
    "N11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 12,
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
      "components/settings/pr-security-setting.tsx",
      "lib/server/git/project-repository.ts",
      "content/knowledge/integrations.md",
      "components/settings/account-git-connections-section.tsx",
      "components/settings/project-git-section.tsx",
      "components/pull-requests/pull-requests-home.tsx",
      "components/git/git-connect-wizard.tsx",
      "docs/managed-forge-relay-plan.md",
      "docs/github-issue-sync.md"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1337: a project links several repositories, each with its own synchronization and unlink button; checked against components/settings/project-git-section.tsx and components/git/git-connect-wizard.tsx; covered by tests; forge-issue-sync-workflow recaptured on 2026-12-30 from a local candidate with response-only demonstration data and inspected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan and its switch in the Git tab; checked against components/settings/pr-security-setting.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1309: linking a repository through Numo or an agent, checked against lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1106: connecting a GitHub App installation now requires admin access to one of its repositories, added to #recovery, checked against lib/server/git/github-user-auth.ts githubUserCanAccessInstallation and its tests; not exercised against GitHub; no figure affected); agent:claude-code (MIN-1091: paragraph on linking a repository from Code review added to #git-accounts-and-repositories and the link steps of the project settings updated for the shared wizard, written from components/pull-requests/pull-requests-home.tsx and components/git/git-connect-wizard.tsx; quoted labels checked against messages/*.json; covered by tests, no browser walkthrough; no figure affected; rest of the article unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (it/es catalog language review: quoted labels aligned on the corrected es catalog; no behavior change, no new captures); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1337 passages written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1091 paragraph translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es label alignment after the full catalog review; self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "api-and-webhooks",
    "repository-skills",
    "code-work"
  ],
  "aliases": [
    "git-accounts-and-repositories",
    "integrations",
    "forge-issue-sync"
  ],
  "tags": [
    "Conectar Git y vincular un repositorio",
    "Sincronizar incidencias del proveedor Git"
  ],
  "figures": [
    {
      "id": "git-accounts-and-repositories-workflow",
      "kind": "diagram",
      "src": "/documentation/es/git-connection-flow.svg",
      "alt": "Conectar la cuenta personal y vincular un repositorio al proyecto son pasos distintos.",
      "caption": "Autoriza primero la cuenta y después vincula un repositorio como propietario del proyecto.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-10-09",
      "viewport": [
        720,
        580
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Conectar una cuenta y vincular un repositorio",
        "items": [
          {
            "title": "Cuenta personal de Git",
            "detail": "Autoriza GitHub o GitLab para los repositorios que necesites."
          },
          {
            "title": "Propietario del proyecto",
            "detail": "Elige un repositorio disponible en los ajustes de Git del proyecto."
          },
          {
            "title": "Repositorio vinculado",
            "detail": "Aurora → aurora/web. La sincronización de tickets se elige por separado."
          }
        ]
      }
    },
    {
      "id": "forge-issue-sync-mapping",
      "kind": "diagram",
      "src": "/documentation/es/forge-issue-sync-mapping.svg",
      "alt": "Flujo de sincronización de GitHub con configuración, validación de eventos, importación y estados.",
      "caption": "Los eventos de GitHub conservan los cambios recientes y evitan entregas duplicadas. Las correspondencias de GitLab se verifican por separado.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        720
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Sincronización de issues de GitHub",
        "items": [
          {
            "title": "Configuración del propietario",
            "detail": "Vincular repositorio, conceder lectura/escritura de Issues y activar sincronización."
          },
          {
            "title": "Eventos entrantes",
            "detail": "Deduplicar identificadores de entrega; rechazar datos anteriores a cambios locales más recientes."
          },
          {
            "title": "Importación y correspondencias",
            "detail": "Los issues importados entran en triage. Título/cuerpo se convierten en título/descripción; las etiquetas aportan categorías, prioridad y esfuerzo reconocidos."
          },
          {
            "title": "Sincronización del estado",
            "detail": "Los estados abierto/cerrado se reflejan en ambos sentidos. Comparar fechas cuando compiten cambios."
          }
        ],
        "note": "Los comentarios conservan la identidad remota sin duplicarse. Las correspondencias de GitLab pueden variar."
      }
    },
    {
      "id": "forge-issue-sync-workflow",
      "kind": "screenshot",
      "src": "/documentation/es/forge-issue-sync-workflow.webp",
      "alt": "Repositorio de demostración de GitHub vinculado, con la sincronización de incidencias desactivada y la búsqueda de riesgos de seguridad en las pull requests activada.",
      "caption": "El repositorio de demostración está vinculado a GitHub. La sincronización de incidencias sigue desactivada; comprueba el alcance y el backlog existente antes de activarla. Esta captura no demuestra una importación sincronizada.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        288
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "git-accounts-and-repositories-workflow",
    "forge-issue-sync-workflow",
    "forge-issue-sync-mapping"
  ]
}
---

Conectar una cuenta Git personal, vincular repositorios al proyecto y sincronizar las incidencias del proveedor son acciones separadas. Autoriza primero la cuenta. El propietario del proyecto elige después los repositorios y puede activar la sincronización con los permisos necesarios del proveedor.

## Conectar Git y vincular un repositorio {#git-accounts-and-repositories}

Conecta GitHub o GitLab en los ajustes Git de cuenta y completa la autorización en el navegador. Concede solo los repositorios necesarios. En escritorio vuelve a la aplicación después. La conexión sirve para varios proyectos, sin vincular automáticamente todos los repositorios.

El propietario abre Git en los ajustes del proyecto y selecciona **Vincular un repositorio**: elige GitHub o GitLab, después un repositorio disponible, y confirma con **Vincular repositorio**. Comprueba proveedor, nombre completo y cuenta que actuará. Solo el propietario puede vincular o desvincular un repositorio. El vínculo permite el contexto del repositorio, el seguimiento de pull requests y las skills del repositorio; la sincronización de incidencias es un interruptor separado. A partir de ese momento, también se [buscan riesgos de seguridad en las pull requests](/docs/code-work#security-scan); **Buscar riesgos de seguridad en las pull requests**, en la misma pestaña, lo desactiva para todos los repositorios del proyecto.

Un proyecto puede vincular varios repositorios, de GitHub y de GitLab a la vez. Selecciona de nuevo **Vincular un repositorio** para añadir otro: la lista marca con **Vinculado** los que ya lo están. Cada repositorio conserva su propia sincronización de incidencias y su propio botón **Desvincular**, y desvincular uno deja los demás como están. **Revisión de código** reúne las pull requests de todos ellos, y Numo lee las skills de todos.

El propietario también puede vincular un repositorio desde **Revisión de código**: mientras no haya ninguna pull request abierta allí, **Vincular un repositorio** abre los mismos pasos, empezando por la elección de uno de sus proyectos. Elige el proyecto, el proveedor y después el repositorio. Una primera conexión con GitHub o GitLab sigue pasando por la autorización del proveedor y vuelve a los ajustes de Git del proyecto.

Una vez conectada una cuenta, también puedes pedir a Numo, o a un agente conectado al [MCP de minddy](/docs/minddy-mcp), que vincule o desvincule los repositorios de un proyecto del que eres propietario. Eligen entre los repositorios a los que dan acceso tus cuentas conectadas y no pueden conectar una cuenta por ti.

![Conectar la cuenta personal y vincular un repositorio al proyecto son pasos distintos.](/documentation/es/git-connection-flow.svg)

### Repositorios ausentes o acceso caducado {#recovery}

Si la lista está vacía, comprueba permisos y autorización de la organización o repositorio. Reconecta cuentas caducadas en vez de pegar tokens en incidencias. Desvincular requiere ser propietario; lee la confirmación. Para conectar una instalación de la app de GitHub a tu cuenta necesitas acceso de administrador a al menos uno de sus repositorios; si no, pide a quien la instaló que la conecte.

Self-hosted puede usar un relay gestionado configurado o aplicaciones propias del operador. La conexión al relay se inicia expresamente y no convierte la plataforma Git en local. La disponibilidad depende de la configuración. Revisa la política del operador antes de autorizar.


## Sincronizar incidencias del proveedor Git {#forge-issue-sync}

Como propietario, abre Git tras vincular el repositorio. Si el proyecto vincula varios repositorios, cada uno tiene su propio interruptor. Activa sincronización con los permisos de escritura necesarios. Las incidencias importadas llegan al triaje. Comprueba la carga inicial indicada y título, descripción y estado de una incidencia remota conocida.

Los estados abierto y cerrado se reflejan en ambas direcciones. En GitHub, título y cuerpo pasan a título y descripción; las etiquetas aportan categorías y prioridad o esfuerzo reconocidos; se usa el primer responsable vinculado y la fecha del hito como vencimiento. Los comentarios conservan autor, identidad, URL y fechas remotas. Bloqueos requieren ambas incidencias en el mismo proyecto importado. Permanecen URL de adjuntos; bytes y campos de GitHub Projects no tienen equivalente nativo.

### Permisos, conflictos y desactivación {#forge-issue-sync-recovery}

La GitHub App necesita lectura/escritura de Issues y suscripciones Issues, Issue comments e Issue dependencies. Instalaciones existentes deben aceptar permisos nuevos. Estas correspondencias no garantizan todos los campos GitLab.

Eventos GitHub antiguos con fecha no sobrescriben cambios locales recientes. Identidades de entregas y comentarios evitan duplicados. Compara fechas y consulta eventos del proveedor y registros del operador si falta carga inicial. Desactiva en el mismo ajuste exclusivo del propietario; revisa por separado trabajo ya importado.

![Flujo de sincronización de GitHub con configuración, validación de eventos, importación y estados.](/documentation/es/forge-issue-sync-mapping.svg)

![Repositorio de demostración de GitHub vinculado, con la sincronización de incidencias desactivada y la búsqueda de riesgos de seguridad en las pull requests activada.](/documentation/es/forge-issue-sync-workflow.webp)
