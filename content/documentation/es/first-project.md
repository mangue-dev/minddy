---
{
  "id": "first-project",
  "locale": "es",
  "title": "Primeros pasos",
  "shareHighlights": [
    {
      "text": "Primeros pasos",
      "tone": "peach",
      "icon": "rocket"
    }
  ],
  "summary": "Empieza con minddy: crea un proyecto o únete a uno, registra una primera incidencia, ciérrala cuando hayas comprobado su resultado y resuelve un resultado inesperado.",
  "topic": "Primeros pasos",
  "type": "tutorial",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S01"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 21,
  "sourceRevision": 20,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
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
      "content/knowledge/core-tracker.md",
      "components/home/home-newcomer.tsx",
      "app/(app)/home/page.tsx",
      "components/create-project-wizard.tsx",
      "lib/project-draft.ts",
      "lib/project-key.ts",
      "components/create-issue-dialog.tsx",
      "components/creation-properties.tsx",
      "lib/smart-fill.ts",
      "components/first-run/first-run-gate.tsx",
      "components/first-run/onboarding-screen.tsx",
      "lib/use-onboarding.ts",
      "components/wizard/wizard-dialog.tsx",
      "components/import/import-guide.tsx",
      "lib/import-guides.ts",
      "lib/project-seed-handoff.ts",
      "components/first-run/two-factor-step.tsx",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts",
      "components/project-icon-picker.tsx"
    ]
  },
  "review": {
    "revision": 21,
    "fact": "agent:claude-code (MIN-1354: Home's own button creates the first project; checked against components/home/home-newcomer.tsx; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1297: the Project icon step offers a generated icon, the icon of a website and an upload, checked against components/project-icon-picker.tsx and components/create-project-wizard.tsx; no figure affected); agent:claude-code (MIN-1250: the creation form shows set properties as pills, with an Add property menu and a Smart Fill switch; checked against components/creation-properties.tsx, components/create-issue-dialog.tsx, lib/creation-properties.ts and messages/es.json, and in a browser on desktop and phone sizes); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/create-project-wizard.tsx and messages/es.json); agent:claude-code (MIN-1223: an administrator's getting-started steps start with the two-factor step when it is off, checked against lib/onboarding.ts and messages/*.json and in a browser on a self-hosted development server; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 first-run profile page and phone getting-started tour before Home: checked against components/first-run/first-run-gate.tsx, components/first-run/onboarding-screen.tsx and lib/first-run.ts; no browser walkthrough; existing figure kept); agent:claude-code (MIN-907 tour follow-up: skip confirmation, final screen with confetti, Home after the tour and the issue step completed on creation, checked against components/first-run/onboarding-screen.tsx, lib/use-onboarding.ts and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-907 project wizard: the origin question, the brief step and the name suggestion are gone; the wizard opens on the name and key, with I want to join a project between Continue and Back; steps in order name, icon, repository, Invite your team, Bring your issues over, Finishing touches; Back is a full button from the second step; the import step offers a tool list, a folded How to export from section and Choose the CSV file, and the import dialog opens on the new project; checked against components/create-project-wizard.tsx, lib/project-draft.ts PROJECT_WIZARD_STEPS, components/wizard/wizard-dialog.tsx, components/import/import-guide.tsx, lib/project-seed-handoff.ts, app/(app)/projects/[id]/page.tsx and messages/*.json; no browser walkthrough; the existing figure shows an issue, not the wizard, and was kept); agent:claude-code (MIN-964 tour on every platform: the new-account paragraph no longer limits the getting-started steps to a phone, and components/sidebar-onboarding.tsx left the evidence; checked against components/first-run/first-run-gate.tsx and components/first-run/onboarding-screen.tsx; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1167: an administrator's getting-started steps on a self-hosted instance start with Set up your instance, checked against lib/onboarding.ts, components/first-run/onboarding-screen.tsx and messages/*.json; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1250 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1223 getting-started sentence translated from en with catalog UI labels from messages/es.json, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1105 passages translated from en with catalog UI labels from messages/es.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (es changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-907 new-account paragraph, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-907 tour follow-up skip sentence with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-907 wizard steps, join sentence and import paragraph rewritten, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-964 changed passages on the tour on every platform, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1167 instance setup sentence translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "accounts",
    "projects",
    "issues",
    "glossary-and-data-model"
  ],
  "aliases": [
    "core-tracker"
  ],
  "tags": [
    "Completar tu primera incidencia"
  ],
  "figures": [
    {
      "id": "first-project-steps",
      "kind": "screenshot",
      "src": "/documentation/es/reader-first-project.webp",
      "alt": "Incidencia AUR-3 en curso, con su descripción, responsable, esfuerzo y categoría.",
      "caption": "La incidencia muestra su identificador, estado y propiedades. Márcala como completada solo después de verificar el resultado esperado.",
      "revision": 21,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        508,
        1096
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "first-project-steps"
  ]
}
---

## Del proyecto a una incidencia completada {#first-project}

Usa una cuenta de la instancia que quieres utilizar. En este ejemplo, crea un proyecto de demostración para un sitio web y una incidencia para comprobar su enlace de contacto. Puedes seguir la misma secuencia en Cloud o en una instancia autoalojada configurada; no necesitas IA.

Si tu equipo ya tiene un proyecto, pide a alguien de ese proyecto su enlace de invitación, o comunícale el correo de tu cuenta y acepta la invitación en la bandeja de entrada, en lugar de crear un proyecto duplicado. En el primer paso del asistente, **Quiero unirme a un proyecto** explica cómo unirte.

Una cuenta nueva pide primero tu nombre y tu imagen en **¿Cómo deberíamos llamarte?**. Después siguen los primeros pasos, una página cada vez: crea el proyecto desde el primer paso o elige **Omitir la introducción**, confirma y sigue este ejemplo desde Inicio. Consulta [Crear una cuenta e iniciar sesión](/es/documentacion/accounts#account-access). En una instancia autoalojada, los primeros pasos de un administrador empiezan por **Activa la autenticación de dos factores** si no está activada y siguen con **Configura tu instancia** ([configurar la instancia](/es/documentacion/instance-administration#instance-setup)).

1. Abre Inicio después de iniciar sesión y elige **Crear un proyecto**, o **Nuevo proyecto** en la navegación si ya tienes uno. El asistente se abre en **¿Cómo se llama tu proyecto?**: introduce un nombre y una clave de dos a cinco letras y elige **Continuar**.
2. Conserva el icono generado en **Icono del proyecto** y elige **Continuar**. También puedes usar el icono de tu sitio web, que **Continuar** importa desde la dirección que escribas, o subir una imagen. En **Vincular un repositorio**, elige **Omitir** para este ejemplo manual. A partir del segundo paso, **Volver**, debajo de **Continuar**, regresa al paso anterior.
3. En **Trae tus incidencias**, elige **Omitir**: este ejemplo empieza sin incidencias. Para empezar desde otra herramienta, consulta el párrafo que sigue a estos pasos.
4. En **Últimos detalles**, revisa **Asignar incidencias automáticamente**. Elige **Terminar**, espera a que se cree el proyecto y ábrelo. Para trabajar con otras personas, invítalas después desde **Compartir** en la cabecera del proyecto ([invitar a personas](/docs/projects#project-members)).
5. Abre el proyecto y crea una incidencia. Ponle un título concreto, como «Comprobar el enlace de contacto del sitio web». Describe la página, el destino esperado y cómo verificarás el resultado. Si el interruptor Smart Fill aparece y está activado, desactívalo para este ejemplo manual antes de crear la incidencia. Controla el rellenado de esta incidencia y no cambia la asignación automática del proyecto ni sus rutinas.
6. Elige una persona responsable, una prioridad y un esfuerzo si ayudan a planificar la tarea. Confirma la creación, abre la incidencia creada y comprueba su proyecto e identificador.
7. Cambia el estado a «En curso» cuando empiece el trabajo. Realiza la comprobación y registra el resultado en un comentario. Usa «En revisión» si otra persona todavía tiene que revisarlo.
8. Cambia el estado a «Hecha» después de comprobar el resultado esperado. Los tableros ocultan la columna **Hecha** de forma predeterminada: selecciona **Hecha** en el filtro **Estado** del tablero, o busca el identificador de la incidencia, para confirmar el cambio.

Para traer las incidencias de otra herramienta, elígela en la lista de **Trae tus incidencias**: Linear, Jira, Notion, GitHub, Trello o minddy. **Cómo exportar desde …** despliega los pasos de exportación de la herramienta elegida. Exporta allí el CSV y luego elige **Elegir el archivo CSV**. El archivo elegido aparece con un botón para quitarlo. Se importa cuando el proyecto existe: el proyecto se abre con un diálogo de importación que contiene el archivo, donde asocias las columnas y confirmas la importación. Un borrador guardado del asistente no conserva el archivo; si retomas la creación más tarde, vuelve a elegirlo.

![Incidencia AUR-3 en curso, con su descripción, responsable, esfuerzo y categoría.](/documentation/es/reader-first-project.webp)

## Resolver un resultado inesperado {#first-use-recovery}

Una invitación corresponde a una cuenta y una instancia concretas. Si no aparece, comprueba el correo que facilitaste y abre la bandeja de entrada en esa misma instancia. Conocer el nombre de un proyecto no permite unirse a él; un enlace de invitación solo funciona mientras nadie lo haya restablecido. Si una incidencia desaparece del tablero al cambiar su estado, quita los filtros de la vista o busca su identificador antes de crear otra copia. Las incidencias hechas y canceladas salen del tablero de forma predeterminada; selecciona **Hecha** o **Cancelada** en el filtro **Estado** para mostrarlas.

En el móvil, abre el menú de navegación para acceder al proyecto y utiliza sus controles de incidencias. Los selectores de estado y propiedades permiten realizar la misma tarea sin un atajo de teclado de escritorio. Guarda las decisiones propias del proyecto en una página y enlázala a la incidencia cuando la tarea necesite contexto duradero.
