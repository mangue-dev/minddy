---
{
  "id": "issues",
  "locale": "fr",
  "title": "Tickets",
  "shareHighlights": [
    {
      "text": "Tickets",
      "tone": "butter",
      "icon": "issue"
    }
  ],
  "summary": "Créez et organisez les tickets, suivez leur cycle de vie, gérez les dépendances et les plans, puis importez ou modifiez le travail en masse.",
  "topic": "Projets et tickets",
  "type": "guide",
  "audiences": [
    "member",
    "owner"
  ],
  "workflows": [
    "W01",
    "W03",
    "W02",
    "W08",
    "W05",
    "W06",
    "W07",
    "W09",
    "W04",
    "A06",
    "A11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 70,
  "sourceRevision": 70,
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
      "components/use-image-zoom.ts",
      "lib/prompt-delivery.ts",
      "components/agent/build-actions.tsx",
      "content/knowledge/core-tracker.md",
      "components/create-issue-dialog.tsx",
      "components/creation-properties.tsx",
      "lib/smart-fill.ts",
      "lib/server/smart-fill.ts",
      "lib/issue-constants.ts",
      "lib/creation-properties.ts",
      "lib/server/smart-fill-reevaluation.ts",
      "lib/server/smart-fill-ownership.ts",
      "lib/server/smart-fill-title.ts",
      "lib/server/smart-fill-mentions.ts",
      "app/(app)/projects/[id]/triage/page.tsx",
      "components/triage/triage-page.tsx",
      "lib/smart-triage.ts",
      "lib/view-filter.ts",
      "components/kanban-board.tsx",
      "components/issue-context-menu.tsx",
      "components/issue-timeline.tsx",
      "components/issue-resources-section.tsx",
      "components/issue-side-panel.tsx",
      "components/issue-indicators.tsx",
      "lib/server/issue-relations.ts",
      "lib/relation-constants.ts",
      "components/issue-parent-menu.tsx",
      "components/issue-family-banner.tsx",
      "lib/server/create-issue.ts",
      "lib/server/update-issue.ts",
      "content/knowledge/plans-and-agents.md",
      "components/issue-plan.tsx",
      "captures/shots/issue-plan/intent.md",
      "lib/plan.ts",
      "components/settings/project-recurrences-section.tsx",
      "lib/server/recurrence.ts",
      "components/bulk-issue-actions.tsx",
      "components/global-board.tsx",
      "components/issue-card.tsx",
      "components/marquee-selection.tsx",
      "components/command-palette.tsx",
      "components/settings/csv-import-panel.tsx",
      "components/settings/import-mapping-editor.tsx",
      "lib/use-csv-import.ts",
      "lib/import/types.ts",
      "lib/server/import-issues.ts",
      "components/export-issues-dialog.tsx",
      "components/app-shell-chrome.tsx",
      "app/api/me/issues/export/route.ts",
      "lib/export/issues-csv.ts",
      "lib/export-api.ts",
      "components/file-viewer.tsx",
      "lib/attachment-preview.ts",
      "components/image-viewer.tsx",
      "lib/issue-prompt.ts",
      "lib/server/issue-prompt-context.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/server/issue-relation-inference.ts",
      "lib/server/issue-relation-decision.ts",
      "lib/server/issue-embedding-store.ts",
      "components/settings/account-preferences-section.tsx",
      "lib/issue-semantic-query.ts",
      "lib/server/issue-semantic-search.ts",
      "components/palette-picker-rows.tsx",
      "components/editor/rich-editor.tsx",
      "components/editor/document-editor.tsx",
      "components/editor/comment-editor.tsx",
      "lib/server/description-collaboration.ts",
      "lib/use-description-collaboration.ts",
      "docs/document-collaboration.md",
      "components/settings/account-smart-fill-section.tsx",
      "components/creation-project-select.tsx",
      "lib/use-resource-mentions.ts",
      "components/relations-section.tsx",
      "components/objective-relations-section.tsx",
      "components/issue-field-shortcuts.tsx",
      "components/creation-relations.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/server/assistant/prompt.ts",
      "components/drafts-tray.tsx",
      "lib/use-all-drafts.ts",
      "lib/use-held-draft.ts",
      "lib/issue-hierarchy.ts",
      "components/editor/mobile-editor-toolbar.tsx",
      "lib/palette-picker.ts",
      "lib/creation-relations.ts",
      "lib/action-menu-search.ts",
      "components/use-issue-menu-actions.tsx",
      "lib/use-bulk-selection-actions.ts",
      "components/relation-chips.tsx",
      "components/sub-issues-section.tsx",
      "lib/create-context.tsx",
      "components/mention-hover-card.tsx",
      "components/resources.tsx",
      "lib/server/smart-fill-objective.ts",
      "lib/smart-assign-config.ts",
      "lib/server/smart-assign.ts",
      "components/settings/smart-assign-section.tsx",
      "components/import/import-guide.tsx",
      "lib/import-guides.ts",
      "components/settings/import-panel.tsx",
      "lib/ai-instructions.ts",
      "lib/recurrence.ts",
      "lib/recurrence-query.ts",
      "components/date-time-picker.tsx",
      "components/typed-date-field.tsx",
      "lib/preview-collection.ts",
      "lib/code-agent/code-draft.ts",
      "components/agent/use-new-issue-build.tsx"
    ]
  },
  "review": {
    "revision": 70,
    "fact": "agent:claude-code (MIN-1337: the agent prompt lists every linked repository; checked against lib/issue-prompt.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1350: Smart Fill reads the issues, objectives and pages a description mentions, with the access of the account it works for; checked against lib/server/smart-fill-mentions.ts and lib/server/create-issue.ts; covered by unit tests and a run on the preview database; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1298: log, code, data, configuration, calendar and contact files open in the plain text reader, TSV as a table; checked against lib/attachment-preview.ts, lib/server/csv-preview.ts and components/file-viewer.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: Enter in the title of a creation form always moves to the description; checked against lib/keyboard/title-enter.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry whose window asks for the computer, on an issue and when creating one; checked against components/agent/build-actions.tsx, components/agent/use-new-issue-build.tsx and components/create-issue-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (December UI & UX refinements: the shortcut that creates an issue and launches the agent; checked against components/create-issue-dialog.tsx and lib/keyboard/use-submit-shortcut.ts); agent:claude-code (UI & UX refinements: files can be dropped on the whole issue panel, and Shift+@ on a card opens the code agent; checked against components/issue-resources-section.tsx and lib/ask-numo-context.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1263: zoom in the image reader, checked against components/use-image-zoom.ts and components/image-viewer.tsx, with a component test; not exercised with a real trackpad; no figure affected); agent:claude-code (MIN-1249: #copy-issue-prompt adds **Create and launch the agent** in the creation form's menu, its wait for Smart Fill and its limits; checked against components/create-issue-dialog.tsx, components/agent/use-new-issue-build.tsx, lib/create-issue-deferred.ts and the locale's catalog; no figure shows that menu); agent:claude-code (MIN-1250: the creation form shows set properties as pills, with an Add property menu and a Smart Fill switch; checked against components/creation-properties.tsx, components/create-issue-dialog.tsx, lib/creation-properties.ts and messages/fr.json, and in a browser on desktop and phone sizes); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/issue-compact-fields.tsx, components/settings/smart-assign-section.tsx and lib/smart-assign-config.ts and messages/fr.json); agent:claude-code (UI refinements branch: fr text updated from the English revision 60: #copy-issue-prompt: Lancer l'agent sur one of your computers online sends the prompt at once, Shift+P and Shift+A on a hovered board card; facts as reviewed in en; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1206 Agent button: the Build button renamed Agent and turned into a menu with no direct action, the issue panel actions menu without its destinations, and the destinations of the pull request right-click menu, written from components/agent/build-button.tsx, components/issue-side-panel.tsx and components/pull-requests/pr-context-actions.tsx); agent:claude-code (MIN-1206: the Build button and its destinations in #copy-issue-prompt and the selection menu sentence, checked against components/agent/build-actions.tsx, components/agent/use-issue-build.tsx, components/use-issue-menu-actions.tsx and messages/en.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1099: Previous file and Next file in the file reader, and the Left and Right arrow keys, moving through the previewable resources in their order without wrap-around, checked against components/image-viewer.tsx, components/file-viewer.tsx, components/resources.tsx, lib/preview-collection.ts and messages/en.json; no screenshot recaptured, the existing figure shows a single file; agent review, not human acceptance); agent:claude-code (MIN-1088: recurrence every N days, weeks, months or years through Custom, the settings list replacing a custom step with a preset, the next due date one step later with the series' own day kept, and the new typed date or rhythm field, checked against lib/recurrence.ts, lib/recurrence-query.ts, lib/server/recurrence.ts, lib/server/update-issue.ts, components/date-time-picker.tsx, components/typed-date-field.tsx, components/settings/project-recurrences-section.tsx and messages/fr.json; every quoted example run through the parser; figure recurring-issues-steps (issue-date-recurrence.png) recaptured with the typed field on a local candidate against the preview database, its alt text updated); agent:claude-code (MIN-1030: images pasted or dropped into issue, objective and page comments land in the text and open in the viewer, a feedback thread keeps them as attachments; checked against components/editor/comment-editor.tsx, components/issue-timeline.tsx and components/markdown.tsx; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (selection shortcuts without hover: the sentence on picker keys reaching the first selected card on screen, checked against components/issue-field-shortcuts.tsx and components/issue-field-shortcuts-selection.test.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1298 format list written in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1333 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1263 sentence, written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1249 paragraph written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1250 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI refinements passages translated from en revision 60, formal register and glossary, labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr Agent button sentences translated from en, labels taken from messages/fr.json; agent review, not human acceptance); agent:claude-code (fr MIN-1206 Build button passages translated from the English revision, in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1099 reader navigation sentence translated from en with the locale register, glossary and catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1088 recurrence step and typed date passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels and examples checked against the parser; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1030 sentences translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "feedback",
    "trash-and-recovery",
    "pages",
    "notifications-and-inbox",
    "objectives",
    "code-work",
    "scheduled-routines",
    "projects",
    "views",
    "personal-cycle"
  ],
  "aliases": [
    "create-an-issue",
    "triage-incoming-work",
    "issue-statuses",
    "issue-discussion-and-resources",
    "issue-dependencies",
    "sub-issues",
    "implementation-plans",
    "recurring-issues",
    "bulk-issue-actions",
    "import-issues"
  ],
  "tags": [
    "Créer et modifier un ticket",
    "Examiner le travail entrant dans le triage",
    "Faire évoluer l’état d’un ticket",
    "Discuter du travail et joindre son contexte",
    "Lier dépendances et tickets associés",
    "Découper un ticket en sous-tickets",
    "Maintenir un plan d’implémentation",
    "Répéter un ticket après sa réalisation",
    "Modifier plusieurs tickets ensemble",
    "Importer un backlog CSV après contrôle"
  ],
  "figures": [
    {
      "id": "create-an-issue-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/new-issue.webp",
      "alt": "Brouillon de ticket non envoyé dans le projet Aurora, avec titre, description, statut Backlog, bouton Ajouter une propriété, interrupteur Smart Fill désactivé et bouton Créer AUR-27.",
      "caption": "Décrivez le résultat attendu, puis choisissez les propriétés utiles avant de créer le ticket.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        720,
        342
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "triage-incoming-work-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/triage-incoming.webp",
      "alt": "Ticket de démonstration AUR-19 reçu dans le triage, avec son signalement, ses propriétés et les commandes Doublon, Refuser et Accepter.",
      "caption": "Lisez le signalement reçu avant de l’accepter, de le refuser ou de le relier à un doublon.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1154,
        786
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "issue-statuses-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/issue-statuses.webp",
      "alt": "Les huit statuts du ticket dans le sélecteur, avec Backlog sélectionné.",
      "caption": "La coche indique le statut actuel. Choisissez celui qui reflète l’état réel du travail.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        288,
        357
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "issue-discussion-and-resources-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/work-resources.webp",
      "alt": "Dialogue d’ajout de lien avec une adresse de contact d’exemple.",
      "caption": "Vérifiez la destination avant d’ajouter la ressource. Ce lien d’exemple n’a pas été envoyé.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-12-15",
      "viewport": [
        496,
        346
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "issue-dependencies-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/work-dependencies.webp",
      "alt": "La palette de commandes liste les tickets qui peuvent bloquer celui-ci, avec la question de la relation dans son champ de recherche.",
      "caption": "Choisissez le sens de la relation avant sa destination. Aucune relation n’a été envoyée dans ce sélecteur.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        788,
        506
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "sub-issues-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/work-sub-issues.webp",
      "alt": "Section des sous-tickets d’un ticket parent de démonstration, avec le bouton Créer un sous-ticket et son chevron d’options.",
      "caption": "Créer un sous-ticket ouvre la création avec ce ticket comme parent ; chaque enfant conserve son état et sa discussion.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        508,
        1096
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "implementation-plans-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/work-implementation-plan.webp",
      "alt": "Plan de démonstration avec deux tâches de travail terminées sur six.",
      "caption": "Le plan enregistré distingue les étapes terminées, actives et en attente. Sa progression ne prouve pas l’exécution de la tâche de code fictive.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        508,
        1416
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "recurring-issues-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/issue-date-recurrence.webp",
      "alt": "Sélecteur d’échéance en mode récurrent, avec le champ de saisie d’une date au-dessus d’un aperçu hebdomadaire le dimanche et d’une heure optionnelle.",
      "caption": "Le mode récurrent prévisualise la cadence hebdomadaire. Confirmez la première échéance avant de créer le ticket.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-12-08",
      "viewport": [
        325,
        623
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "import-issues-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/import-issues-preview-workflow.webp",
      "alt": "Aperçu CSV de deux lignes de démonstration localisées et des colonnes détectées.",
      "caption": "Aperçu CSV de deux lignes de démonstration localisées et des colonnes détectées. Aucun import n’a été lancé ; la préparation IA optionnelle a été bloquée pour la capture.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        977
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "issue-file-preview",
      "kind": "screenshot",
      "src": "/documentation/fr/file-preview.webp",
      "alt": "Lecteur CSV sur toute la fenêtre avec des tâches de projet d’exemple, un grand bouton Fermer et le menu Actions du fichier proposant Télécharger, Renommer et Retirer.",
      "caption": "Le lecteur commun place Fermer sous l’aperçu. Le menu Actions du fichier propose Télécharger et, si les droits le permettent, Renommer et Retirer.",
      "revision": 70,
      "reviewed": true,
      "capturedAt": "2026-10-19",
      "viewport": [
        1168,
        808
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "create-an-issue-steps",
    "triage-incoming-work-steps",
    "issue-statuses-steps",
    "issue-discussion-and-resources-steps",
    "issue-dependencies-steps",
    "sub-issues-steps",
    "implementation-plans-steps",
    "recurring-issues-steps",
    "import-issues-workflow",
    "issue-file-preview"
  ]
}
---

Un ticket suit un travail dans un projet, de son signalement à sa clôture. Commencez par la création, le triage et les états, ou consultez les sections sur les discussions, les dépendances, les sous-tickets et les plans pour un travail déjà engagé. Les récurrences, les actions groupées et l’import CSV demandent des vérifications spécifiques avant application.

## Créer et modifier un ticket {#create-an-issue}

Vous devez être propriétaire ou Membre du projet destinataire ; les lecteurs peuvent ouvrir les tickets, mais ni les créer ni les modifier. Ouvrez le projet et sa commande de création de ticket. Saisissez un titre qui nomme le travail, puis décrivez contexte, résultat attendu et contraintes. Le titre et la description se comportent comme un seul texte : sur ordinateur, la flèche bas sur la dernière ligne du titre passe à la première ligne de la description, la flèche haut revient, et le curseur garde à peu près sa place sur la ligne. Entrée dans le titre passe à la description, avec ou sans Maj. Commande/Ctrl+Entrée le crée depuis l’un ou l’autre champ. Les mêmes flèches et Entrée relient le titre et la description d’un ticket, d’un objectif, d’une page ou d’un retour ouverts. Le formulaire s’ouvre sur le projet courant ; choisissez-en un autre dans **Créer dans**, en haut à gauche du formulaire (à côté du titre **Nouveau ticket** sur téléphone), en particulier depuis une vue personnelle ou transversale. Sur ordinateur, Commande/Ctrl+Maj+P ouvre ce menu, même pendant la saisie du titre ou de la description ; une fois le projet choisi ou le menu fermé, le curseur revient exactement où il était. La pastille affiche ce raccourci, qui n’existe que si plusieurs projets peuvent être choisis ; sur téléphone, aucun raccourci n’est indiqué. Changer de projet efface les catégories, l’objectif et les relations choisis pour le précédent. Le bouton de création affiche l’identifiant que recevra le ticket, par exemple `MIN-42`, et suit les tickets créés entre-temps ; son menu crée le ticket et copie cet identifiant.

Le formulaire de création s’ouvre avec le **Statut** et **Ajouter une propriété**. Ouvrez **Ajouter une propriété**, choisissez une propriété, puis sa valeur. La propriété s’affiche alors dans le formulaire sous forme de pastille avec sa valeur, par exemple **Haute**, et quitte le menu. Cliquez sur la pastille pour changer la valeur ou l’effacer ; une propriété effacée revient dans le menu. Le champ de recherche trouve directement une propriété ou une valeur, comme une priorité ou le nom d’un membre. **Échéance** ouvre le calendrier, et **Relations** liste les types de relation : en choisir un ouvre la palette de commandes sur ses cibles possibles. Les valeurs déjà connues du formulaire, issues d’un tableau filtré, d’un brouillon ou d’un ticket parent, apparaissent en pastilles dès l’ouverture.

Tant que l’interrupteur **Smart Fill**, à côté des propriétés, est activé, il affiche **Smart Fill remplit le reste** et le menu comporte deux groupes. **À vous de choisir** réunit ce que Smart Fill vous laisse, comme l’échéance. **Smart Fill, sauf si vous les définissez** réunit ce qu’il remplit si vous ne le faites pas ; l’assigné rejoint ce groupe quand le projet attribue les tickets automatiquement. Une valeur que vous fixez vous-même est conservée. Pour une création manuelle, désactivez Smart Fill si son interrupteur est affiché : le champ du titre apparaît et le menu devient une seule liste.

Sur ordinateur, Commande/Ctrl+Maj+F ouvre **Ajouter une propriété**, que Smart Fill soit activé ou non, même pendant la saisie du titre ou de la description ; une fois la valeur choisie ou le menu fermé, le curseur revient exactement où vous écriviez, comme avec Commande/Ctrl+Maj+P pour **Créer dans**. Hors du titre et de la description, la touche d’une propriété ouvre directement son sélecteur : S pour le statut, P pour la priorité, E pour l’effort, A pour l’assigné, L pour les catégories, R pour les relations, D pour l’échéance ou O pour l’objectif. Sur téléphone, **Ajouter une propriété** ouvre un panneau par-dessus le formulaire ; en le fermant, vous retrouvez le ticket en cours de rédaction.

La nouvelle carte apparaît aussitôt sur le tableau, ces propriétés vides ; quand Smart Fill a terminé, une bande colorée balaie la carte de haut en bas et révèle ce qu’il a rempli. Ce choix concerne ce ticket ; la réouverture du formulaire rétablit la préférence du compte. Il ne désactive pas l’attribution automatique du projet, que l’infobulle de l’interrupteur rappelle quand les deux sont en jeu, et n’a pas d’effet sur les routines. Tant que Smart Fill est activé, il [relie aussi le ticket aux tickets liés](#smart-fill-relations) une fois celui-ci enregistré. Les relations que vous choisissez vous-même s’affichent en pastilles et sont créées avec le ticket.

Définissez les propriétés utiles avant de confirmer : état, priorité, effort, responsable, objectif, catégories, échéance et récurrence. Le responsable est le propriétaire du projet ou un Membre, jamais un lecteur ; l’objectif regroupe des tickets autour d’un résultat du projet. Laissez une propriété optionnelle vide plutôt que de la deviner. La priorité est **Non définie** ou va de basse à urgente, en passant par moyenne et haute ; l’effort est **Non défini** ou utilise XS, S, M, L, XL et XXL. L’effort mesure la taille du travail, pas son impact : un travail de quelques heures reste au plus un L, quelle que soit son importance, et celle-ci se traduit par la priorité. Réservez XXL aux travaux de plusieurs jours, comme une refonte ou un nouveau sous-système.

Lorsque le projet assigne ses tickets automatiquement, le sélecteur de responsable affiche **Smart Fill** au lieu de **Non assigné** partout où Smart Fill va choisir : dans le formulaire de création, sur un ticket en triage, et sur un ticket qui a un responsable, où choisir **Smart Fill** retire ce responsable et laisse Smart Fill choisir à nouveau. Les cartes de ticket et la palette de commandes suivent la même règle, et une carte en attente de Smart Fill affiche son icône. Un ticket déjà ouvert et sans responsable au moment où l’attribution automatique a été activée conserve **Non assigné**, car rien ne l’assigne de lui-même. Les tickets **Annulé** et **Doublon** conservent aussi **Non assigné**.

Par défaut, Smart Fill assigne un ticket dès qu’il quitte le triage. Sous **Attribution**, dans les paramètres **Smart Fill** du projet, le propriétaire peut régler **Assigner à partir de** sur **À faire** : un ticket en triage ou en **Backlog** conserve alors **Non assigné**, et Smart Fill l’assigne lorsqu’il passe en **À faire** ou à un statut ultérieur. Pour choisir entre des membres dont les règles d’attribution conviennent à un ticket, Smart Fill tient aussi compte des tickets que chacun a déjà en **À faire**, **En cours** et **En revue**, pondérés par l’effort, du responsable de l’objectif du ticket, et des personnes assignées à son ticket parent, à ses tickets liés et aux tickets de mêmes catégories terminés récemment. Ces éléments ne servent qu’à départager : un membre dont la règle est la seule à convenir reçoit le ticket, quel que soit le nombre de tickets qu’il a déjà.

Activer l’attribution automatique n’assigne pas les tickets qui attendaient déjà. Si le projet contient des tickets **Backlog** ou **À faire** qui n’ont jamais été assignés, le propriétaire voit **Assigner les tickets ouverts ?** avec leur nombre. Lorsque **Assigner à partir de** est réglé sur **À faire**, seuls les tickets **À faire** sont comptés et assignés. **Assigner les tickets** les assigne en arrière-plan ; un backlog important prend plusieurs minutes. **Plus tard** ne change rien, et la ligne **Tickets ouverts sans assigné** des paramètres **Smart Fill** du projet propose la même action par la suite. Dans un projet à plusieurs membres, l’action reste indisponible tant que chaque membre n’a pas de règle d’attribution, et la question n’est pas posée. Les tickets qui ont un responsable, ceux d’un autre statut et ceux dont quelqu’un a retiré le responsable à la main restent tels quels. Chaque personne reçoit une seule notification indiquant le nombre de tickets qui lui ont été assignés ; le propriétaire qui a lancé l’opération n’en reçoit pas. Si le budget IA du propriétaire est épuisé, les tickets restants demeurent sans responsable.

Confirmez la création et ouvrez le ticket. Vérifiez son identifiant et son projet. Modifiez ses propriétés à mesure que la tâche se précise. La description explique le travail ; le plan d’implémentation est séparé, dans l’onglet Plan.

Fermer le formulaire conserve ce que vous avez écrit : rouvrez-le pour reprendre là où vous en étiez. Seuls un titre, une description ou une pièce jointe comptent : un formulaire qui ne contient que des propriétés ou des relations repart vide. Si vous ne le rouvrez pas dans les deux minutes, son contenu est enregistré comme brouillon et le formulaire suivant s’ouvre vide ; jusque-là, il n’existe que dans cette fenêtre, et recharger ou fermer la fenêtre le fait perdre. Ouvrir un brouillon ou un formulaire prérempli depuis un autre endroit enregistre d’abord ce que vous aviez laissé comme brouillon. Pour l’enregistrer vous-même, ouvrez le menu à côté du bouton de création et choisissez **Enregistrer en brouillon**. Les brouillons de tickets et d’objectifs enregistrés se retrouvent dans **Brouillons**, en bas à droite de la fenêtre, entre Numo et le carnet de tâches ; le bouton n’apparaît que si vous avez un brouillon et en indique le nombre. Sa liste donne le titre et la première ligne de description de chaque brouillon. Choisissez un brouillon pour le rouvrir dans son formulaire de création et le terminer ; créer le ticket supprime le brouillon. Le bouton de suppression à côté d’un brouillon demande d’abord une confirmation, et la suppression est irréversible. Sur un téléphone, ouvrez la palette de commandes et cherchez le titre du brouillon. Les brouillons sont conservés sur cet appareil pendant 30 jours, dix de chaque type au plus ; la liste ne montre que ceux des projets où vous pouvez encore créer des tickets.


![Brouillon de ticket non envoyé dans le projet Aurora, avec titre, description, statut Backlog, bouton Ajouter une propriété, interrupteur Smart Fill désactivé et bouton Créer AUR-27.](/documentation/fr/new-issue.webp)

La description, les commentaires et la fenêtre de création utilisent le même éditeur que les pages du projet, sans les poignées de bloc. Tapez `/` pour insérer un titre, une liste, une tâche, une citation, un **Encadré**, un bloc de code, un **Dépliant** ou un séparateur, et `@` pour mentionner une personne, un ticket, un objectif, une page, une pull request, une routine, un cycle, une skill, un serveur MCP connecté, le carnet de tâches ou une date ([guide des pages](/docs/pages#page-editor)). Le menu `@` propose aussi les ressources jointes à ce que vous rédigez : le ticket ou l’objectif pour sa description et son plan, un commentaire pour ses propres fichiers, ou une fenêtre de création pour les fichiers ajoutés. Une mention d’une ressource jointe ailleurs s’affiche **Indisponible**. Plusieurs personnes peuvent modifier la même description en même temps : le curseur de chacune s’affiche avec son nom et sa couleur, et les modifications de Numo ou d’un agent connecté apparaissent dès leur enregistrement. Numo, les agents connectés et les exports CSV lisent le texte en Markdown, qui suit quelques secondes après la fin de la saisie. Sélectionnez du texte pour le mettre en gras, en italique, barré ou en code, ou pour ajouter un lien. Collez ou déposez une image ou une vidéo, ou choisissez **Image** ou **Vidéo** dans le menu `/`, pour l’insérer dans la description ou un commentaire ; les autres types de fichiers vont dans les ressources du ticket. Une vidéo MP4, WebM ou QuickTime (`.mov`) de 20 Mo au plus se lit sur place avec les commandes du navigateur et ne démarre jamais seule. Une mention désigne sa cible, et non son nom : elle suit un renommage et résiste aux modifications comme au copier-coller vers une autre description, un commentaire, une page ou le compositeur de Numo. Un lecteur qui ne peut pas ouvrir la cible voit une mention **Indisponible**, sans son nom ni son projet. Sur un téléphone, la barre au-dessus du clavier remplace la barre de sélection et le menu `@` à la saisie ; le [guide des pages](/fr/documentation/pages#editor-formatting) la décrit.

### Vérifier l’enregistrement et la visibilité {#issue-save}

Après une modification, vérifiez la valeur affichée. Un changement de responsable, d’état ou de catégorie peut retirer immédiatement le ticket de la vue filtrée. Recherchez son identifiant ou ouvrez le projet sans ces filtres avant de créer un remplacement.

Si la création ou la sauvegarde échoue, conservez votre texte, lisez l’erreur et vérifiez l’adhésion et la destination. Après un échec réseau, vérifiez d’abord si le ticket existe déjà. Liez une page comme ressource vivante lorsque son contenu actuel est nécessaire, et utilisez les commentaires pour la discussion de la tâche.

### Choisir ce que fait Smart Fill {#smart-fill-preferences}

Les préférences de Smart Fill appartiennent à votre compte. Ouvrez **Paramètres du compte** → **Smart Fill**. Chaque option a sa propre carte :

- Dans la carte **Smart Fill**, **Activer Smart Fill** active ou désactive Smart Fill pour votre compte. Il complète la priorité, l’effort, les catégories et l’objectif manquants ; l’état, le responsable et l’échéance restent les vôtres. Pour un nouvel objectif, il complète le nom, la couleur et la date cible ([guide des objectifs](/docs/objectives#objective-smart-fill)). Les interrupteurs des trois cartes suivantes en dépendent.
- Dans **Tickets à remplir**, **Remplir les tickets créés** et **Remplir les tickets en triage** choisissent les nouveaux tickets qu’il complète : ceux que vous créez, et les tickets en triage dont vous êtes responsable. **Réévaluer les tickets modifiés**, activé par défaut, permet à Smart Fill de [relire un ticket](#smart-fill-reevaluation) après une modification de son titre ou de sa description. **Rédiger les titres manquants**, activé par défaut, permet à Smart Fill de [rédiger le titre](#smart-fill-title) d’un ticket que vous vous contentez de décrire.
- Dans **Objectifs à remplir**, **Remplir les objectifs créés**, activé par défaut, permet à Smart Fill de [compléter les objectifs que vous créez](/docs/objectives#objective-smart-fill) : leur couleur, leur date cible et son heure quand le texte les donne, et un nom vide si **Rédiger les noms manquants** est activé. **Rédiger les noms manquants**, dans la même carte et activé par défaut, est indépendant de **Rédiger les titres manquants**.
- Dans **Tickets liés**, **Relier les tickets liés**, activé par défaut, permet à Smart Fill d’[ajouter des relations](#smart-fill-relations) après l’enregistrement d’un ticket.
- Dans **Indexation des tickets**, **Indexer les tickets**, activé par défaut et indépendant de Smart Fill, indexe en privé le titre et la description des tickets que vous créez ou modifiez, pour trouver les tickets liés et [chercher des tickets par le sens](/docs/navigation#search-by-meaning). L’indexation en arrière-plan des tickets existants d’un projet suit à la fois l’interrupteur du propriétaire du projet et celui de l’auteur : un ticket dont l’auteur l’a désactivé n’est jamais indexé. Les vecteurs sont chiffrés avec le projet, comme le ticket ; ceux enregistrés avant que le projet ne soit chiffré sont convertis par la tâche d’arrière-plan. Interrupteur désactivé, aucun vecteur n’est créé pour vos tickets, même quand quelqu’un d’autre les modifie, et la recherche de tickets liés ne compare que les mots. Vos propres recherches n’utilisent alors que le texte, sans recherche par le sens. Les vecteurs déjà créés restent tant que le texte ne change pas ; ils sont supprimés dès que le texte change, ou avec le ticket.

Désactiver un interrupteur annule aussi les passes qui n’ont pas encore eu lieu. Numo peut modifier ces préférences à votre demande.

Quand la description mentionne un ticket, un objectif ou une page, Smart Fill lit son nom et le début de son contenu : « Faire ce que dit @Release process » est donc rempli d’après cette page. Il ne lit que ce que votre compte peut ouvrir. Le titre d’un ticket ou le nom d’un objectif est visible par tout le projet : Smart Fill le rédige donc uniquement à partir des éléments de ce projet.

### Quand Smart Fill relit un ticket {#smart-fill-reevaluation}

Avec **Réévaluer les tickets modifiés** activé, un ticket créé avec Smart Fill actif est relu après une modification de son titre ou de sa description. Smart Fill attend que le texte n’ait plus changé pendant cinq minutes, si bien qu’une série de modifications n’est lue qu’une fois ; la passe peut démarrer jusqu’à une minute plus tard. Il redéfinit alors la priorité, l’effort, les catégories et l’objectif à partir du nouveau texte.

Il ne modifie que les propriétés que personne n’a choisies à la main : celles laissées vides à la création du ticket et que personne n’a changées depuis. Dès que vous, Numo ou un agent connecté en changez une, Smart Fill n’y touche plus. Il ne retire jamais l’objectif ni toutes les catégories ; il peut vider l’effort quand le texte ne décrit plus de travail estimable. Les tickets créés avant cette fonctionnalité, avec Smart Fill désactivé ou avec toutes leurs propriétés déjà définies ne sont jamais relus.

Chaque modification apparaît dans l’activité du ticket avec Smart Fill pour auteur, et un ticket déplacé vers un autre objectif apparaît aussi dans l’activité des deux objectifs. Une passe qui ne trouve rien à changer n’écrit rien. La passe compte dans la part **Automatisations** de la personne qui a fait la dernière modification, suit sa préférence **Réévaluer les tickets modifiés**, et n’a pas lieu si son budget est épuisé ou si le fournisseur échoue.

### Laisser Smart Fill rédiger le titre {#smart-fill-title}

Avec **Rédiger les titres manquants** activé, vous créez un ticket en le décrivant. L’option est activée par défaut et dépend de **Activer Smart Fill**. Tant que Smart Fill est actif pour le ticket, le formulaire de création n’affiche que la description, avec le curseur dedans. Décrivez le travail et créez le ticket. Pour rédiger le titre vous-même, ouvrez **Ajouter une propriété** et choisissez **Titre** : le champ du titre apparaît au-dessus de la description, et un titre que vous saisissez est conservé tel quel. Si vous laissez le champ vide et passez à autre chose, il disparaît de nouveau. Désactiver Smart Fill pour le ticket fait aussi revenir le titre. Cela concerne le formulaire de création ; Numo, le serveur MCP et l’import CSV rédigent leurs propres titres.

Smart Fill rédige un titre court qui résume la description et distingue le ticket des tickets semblables, dans la langue de la description, ou dans la langue de travail du projet lorsque son propriétaire en a défini une. Le propriétaire peut aussi donner à Smart Fill des consignes pour les titres, les propriétés et les objectifs dans les paramètres [**Smart Fill**](/docs/projects#ai-instructions) du projet. D’ici là, la carte affiche la première ligne de la description ; le titre rédigé apparaît avec les propriétés remplies, et l’activité du ticket nomme Smart Fill. Si aucun titre ne peut être rédigé, parce que le fournisseur échoue ou que votre budget **Automatisations** est épuisé, le ticket prend la première ligne de sa description. Une description qui ne contient qu’une image demande toujours un titre.

Un titre rédigé ainsi reste celui de Smart Fill tant que personne ne le modifie. Avec **Réévaluer les tickets modifiés** activé, une [relecture](#smart-fill-reevaluation) ultérieure peut le remplacer quand la description décrit désormais un autre travail, et le garde tant qu’il convient. Cette passe ne réécrit le titre que si la personne qui a fait la dernière modification n’a pas désactivé **Rédiger les titres manquants**. Dès que vous, Numo ou un agent connecté modifiez le titre, Smart Fill n’y touche plus.

## Examiner le travail entrant dans le triage {#triage-incoming-work}

Ouvrez Triage dans le projet. Lisez le ticket et son contexte d’origine avant de l’accepter dans le travail planifié. Vérifiez si un ticket existant représente déjà cette demande. Précisez le résultat, le projet, le responsable, la priorité et l’effort si nécessaire.

Les filtres de la liste permettent de cibler les tickets entrants par priorité, effort, assigné, objectif, catégories ou intégration. **Non définie** sous la priorité et **Non défini** sous l’effort gardent les tickets qui n’ont pas encore de valeur. Les choix d’une même propriété sont des alternatives ; les différentes propriétés se cumulent. Réinitialisez les filtres pour retrouver tous les tickets entrants.

Choisissez Accepter et confirmez pour déplacer un ticket retenu vers le backlog. Choisissez Refuser et confirmez pour le passer à l’état annulé. Pour un doublon, choisissez **Marquer comme doublon…** et sélectionnez le ticket à conserver dans la palette de commandes : le ticket entrant prend l’état doublon et pointe vers celui-ci. Décrire la demande dans la recherche du sélecteur liste aussi des tickets proches sous **Liés par le sens**, après les correspondances textuelles ; voir [Chercher des tickets par le sens](/docs/navigation#search-by-meaning). L’entrée suivante est sélectionnée quand un ticket quitte le triage. Vérifiez l’état ou le lien de doublon dans le ticket lui-même. Passer d’une carte à l’autre sans effectuer ces actions ne clôture pas le ticket.

### Ordre et limites {#triage-order}

Smart Triage utilise des règles de classement déterministes.

Dans chaque colonne d’état :

- Les tickets ouverts qui bloquent du travail ouvert passent en premier, suivis des tickets sans blocage. Ceux bloqués par du travail ouvert passent en dernier, même s’ils en bloquent d’autres. Les extrémités clôturées n’influencent plus cette priorité.
- Dans un même niveau de blocage, une priorité élevée, un effort plus petit et une échéance dépassée ou proche font remonter le travail.
- Les tickets d’un même objectif restent groupés dans ce niveau, avec un ordre fondé sur le ticket le mieux classé du groupe.
- Les égalités sont départagées par l’échéance, l’ancienneté de création, la position manuelle et enfin l’identifiant.

Une relation associée ne modifie pas ce classement. Smart Triage n’est pas un mode IA expérimental : son classement aide à choisir quoi examiner d’abord, mais ne valide pas les descriptions, ne résout pas les doublons et n’accorde aucune permission.

Si une entrée manque, vérifiez projet, état et filtres, puis recherchez son identifiant. Du travail importé ou synchronisé peut arriver dans le triage ; inspectez sa source et la correspondance de l’intégration avant de modifier des champs répliqués. Une demande liée depuis les retours reste un objet feedback distinct, avec sa discussion publique.


![Ticket de démonstration AUR-19 reçu dans le triage, avec son signalement, ses propriétés et les commandes Doublon, Refuser et Accepter.](/documentation/fr/triage-incoming.webp)

## Faire évoluer l’état d’un ticket {#issue-statuses}

Ouvrez le sélecteur d’état du ticket ou les actions d’état du tableau. En kanban, déplacer une carte entre colonnes modifie le ticket ; changer un filtre modifie seulement l’affichage. Vérifiez le nouvel état dans le panneau de détail.

| État | Usage |
| --- | --- |
| Triage | Travail entrant à examiner. |
| Backlog | Travail retenu, pas encore choisi pour démarrer. |
| À faire | Travail sélectionné à effectuer. |
| En cours | Travail commencé. |
| En revue | Implémentation en attente de relecture. |
| Terminé | Résultat attendu accompli. |
| Annulé | Travail clôturé sans livraison. |
| Doublon | Travail représenté par un autre ticket. |

Les états sont fixes et ne se personnalisent pas par projet. Triage et doublon existent dans les sélecteurs, mais sont volontairement absents des colonnes kanban ordinaires. Par défaut, les tableaux masquent aussi les colonnes **Terminé** et **Annulé** ; sélectionnez-les dans le filtre **Statut** pour les afficher. Une colonne absente ne signifie pas que l’état ou le ticket n’existe pas.


![Les huit statuts du ticket dans le sélecteur, avec Backlog sélectionné.](/documentation/fr/issue-statuses.webp)

### États terminaux et vérification {#closed-work}

Terminé, annulé et doublon sont terminaux pour le suivi : ils ne bloquent plus leurs dépendants et sortent des comptes actifs. Annulé ne signifie pas livré. Pour un doublon, indiquez le ticket conservé afin de donner une destination claire aux discussions et au progrès.

Vérifiez les filtres si un ticket disparaît après clôture. Ouvrez-le par identifiant pour inspecter le résultat et corriger une clôture accidentelle. Pour un travail bloqué, contrôlez aussi le sens de la dépendance : un changement d’état ne réécrit ni description ni plan.

## Discuter du travail et joindre son contexte {#issue-discussion-and-resources}

Ouvrez le fil du ticket pour ajouter un commentaire. Expliquez une décision, posez une question ou décrivez un résultat de vérification pour qu’un autre membre comprenne le changement. Les mentions ajoutent une personne ou un objet au contexte ; les notifications dépendent toujours des préférences et de la livraison sur ses appareils. Un lecteur ne peut commenter que si le propriétaire a activé **Peut commenter** pour lui. Il peut alors répondre, mentionner des personnes, joindre des fichiers à ses propres commentaires, et modifier ou supprimer ses propres commentaires. Collez ou déposez une image dans un commentaire pour l’insérer dans le texte, où un clic l’ouvre en grand ; les autres types de fichiers se joignent au commentaire comme ressources. Les commentaires des objectifs et des pages acceptent les images de la même façon. Le fil d’un retour peut publier sur le tableau public : une image ajoutée là reste une pièce jointe.

Joignez une page du projet, un fichier ou un lien depuis les ressources. Vous pouvez aussi déposer des fichiers n’importe où sur le panneau du ticket ; au-dessus de la description ou d’un champ de commentaire, ils s’y ajoutent. Une page liée est une ressource vivante : son titre suit les renommages et son contenu évolue. Un fichier est une pièce jointe stockée, pas la garantie qu’une URL externe restera disponible. **Page** ouvre la palette de commandes sur les pages du projet, dans l’ordre de la barre latérale ; choisissez-en une pour la joindre. Pour rédiger une page qui n’existe pas encore, choisissez **Nouvelle page** en bas de la liste ; un titre tapé d’abord dans la recherche devient son titre. La page est créée dans le projet, jointe au ticket et ouverte dans un panneau latéral, où **Agrandir** ouvre la page entière.

Les ressources s’affichent en cartes : l’image elle-même ou l’icône du type de fichier, le nom et le poids. Un lien affiche l’image d’aperçu de sa page quand le site en fournit une, sinon son favicon. Cliquez ou faites un clic droit sur une carte pour ouvrir son menu : Aperçu, Ouvrir le lien ou Ouvrir la page, puis Renommer, Télécharger et Retirer quand ils s’appliquent. Aperçu ouvre un fichier pris en charge sur toute la fenêtre. Images, PDF, Markdown (`.md`), texte brut (`.txt`, `.text`, `.log`), fichiers de code, de données et de configuration (comme `.ts`, `.sql`, `.yaml`, `.jsonl`), calendriers et contacts (`.ics`, `.vcf`), CSV, TSV et formats audio ou vidéo compatibles utilisent le même lecteur. Le Markdown est mis en forme, le texte reste littéral et les fichiers CSV et TSV s’ouvrent dans un tableau défilant. Sur une image, faites défiler ou pincez pour zoomer à l’endroit du pointeur, faites glisser pour vous déplacer, et double-cliquez pour l’agrandir ou la revoir en entier. Utilisez Fermer ou Échap pour revenir au ticket. Lorsque les ressources comptent plusieurs fichiers que le lecteur sait afficher, Fichier précédent et Fichier suivant, de part et d’autre de Fermer, ou les flèches gauche et droite du clavier, passent de l’un à l’autre sans fermer le lecteur. Le menu Actions du fichier (`…`) propose Télécharger et, si vous pouvez modifier cette ressource, Renommer et Retirer. Un clic sur la mention d’un fichier dans un texte ouvre le même lecteur. minddy demande une confirmation avant de retirer une ressource, qui est alors détachée de ce contexte. Une ressource page garde le titre de sa page et ne se renomme pas. Les formats non pris en charge conservent leur action de téléchargement. **Ouvrir la page** l’affiche dans un panneau latéral, où **Agrandir** ouvre la page entière ; une base de données s’ouvre directement en page entière. Survoler la carte d’une page montre ses premières lignes, ou les premières entrées d’une base de données.

![Lecteur CSV sur toute la fenêtre avec des tâches de projet d’exemple, un grand bouton Fermer et le menu Actions du fichier proposant Télécharger, Renommer et Retirer.](/documentation/fr/file-preview.webp)

![Dialogue d’ajout de lien avec une adresse de contact d’exemple.](/documentation/fr/work-resources.webp)

### Visibilité et envoi échoué {#resource-access}

L’accès au projet et au ticket contrôle les discussions et ressources internes. Ajouter une ressource ne la publie pas anonymement. Dans un parcours feedback, distinguez discussion d’équipe et réponse publique avant d’envoyer le texte.

Après envoi, vérifiez que la ressource apparaît et s’ouvre. En cas d’échec, gardez le fichier original, lisez l’erreur et vérifiez que le fichier fait moins de 20 Mo et tient dans le stockage du compte. En auto-hébergement, les métadonnées Storage, les règles d’accès et les fichiers doivent aussi fonctionner. Ne joignez pas d’identifiants ni de diagnostics privés non nettoyés.

## Lier dépendances et tickets associés {#issue-dependencies}

Ouvrez les relations du ticket et recherchez l’autre par titre ou identifiant. Hors d’un champ de texte, R ouvre le choix du type de relation depuis une carte survolée ou le panneau du ticket. Une fois le type choisi, l’autre extrémité se choisit dans la [palette de commandes](/docs/navigation#search-and-shortcuts), qui ne liste que les tickets et objectifs pouvant prendre cette relation ; les terminés et les annulés y figurent aussi, après les ouverts. Une requête descriptive liste aussi, après les correspondances textuelles, des tickets du même projet trouvés [par le sens](/docs/navigation#search-by-meaning) sous **Liés par le sens**. Choisissez une relation de blocage lorsqu’une tâche doit finir avant qu’une autre puisse avancer. Si A bloque B, A est le préalable et B est bloqué par A. Une relation associée ajoute du contexte sans imposer cet ordre.

Lisez les deux identifiants et le sens affiché avant de confirmer. Par exemple, « Préparer le point d’accès » bloque « Connecter le client », pas l’inverse. Une dépendance ne transforme pas un ticket en sous-ticket, et la relation parent-enfant ne remplace pas un blocage.

![La palette de commandes liste les tickets qui peuvent bloquer celui-ci, avec la question de la relation dans son champ de recherche.](/documentation/fr/work-dependencies.webp)

### Blocages résolus ou hérités {#blocker-state}

Les états terminaux terminé, annulé et doublon cessent de bloquer le travail. Un ticket bloqué qui atteint l’un de ces états n’attend plus rien non plus : ses relations de blocage s’affichent comme **Résolu**. Une relation relie des tickets ou objectifs du même projet ; ses deux extrémités doivent y être accessibles. Elle ne relie pas arbitrairement du travail privé de plusieurs projets et ne publie aucun des objets.

Un ticket ouvert peut hériter d’un blocage par son objectif ouvert. Si A bloque l’objectif B, les tickets ouverts rattachés à B affichent A comme blocage hérité, sans relation directe entre A et chaque ticket. L’affichage nomme le vrai blocage et l’objectif à l’origine de l’héritage. Inspectez cette relation d’objectif avant de chercher à la dissocier du ticket. Clôturer A, clôturer B ou retirer le ticket de B supprime ce blocage hérité. Le mécanisme suit l’appartenance à l’objectif, pas la hiérarchie parent/sous-ticket.

Retirez une relation devenue inexacte depuis ses commandes ; une confirmation nomme l’autre ticket ou objectif, et seul le lien disparaît. Sur une carte du board, la pastille d’un type de relation ouvre la liste de ces relations, chacune avec un bouton de retrait (✕) qui demande la même confirmation ; les relations héritées d’un objectif n’en ont pas. Vérifiez ensuite son libellé et l’indicateur de blocage. Marquer un doublon modifie son cycle de vie et désigne le travail conservé ; une simple relation associée ne clôture pas le doublon.

Si le sélecteur ne trouve pas un ticket, vérifiez son identifiant et l’accès au projet. Ne révélez pas un autre projet en copiant son lien privé dans une réponse publique à un retour.

### Liens ajoutés par Smart Fill {#smart-fill-relations}

Lorsque **Relier les tickets liés** est activé, Smart Fill cherche les tickets liés après la création d’un ticket ou la modification de son titre ou de sa description. Ce travail se fait en arrière-plan après l’enregistrement : la création et la modification ne l’attendent jamais, et les liens peuvent apparaître quelques secondes plus tard. Pour un nouveau ticket, il suit les mêmes choix que les autres champs : il ne s’exécute donc pas si vous avez désactivé Smart Fill pour ce ticket. Il ne s’exécute pas pour les tickets importés d’un dépôt lié, pour les copies récurrentes ni pour les modifications synchronisées depuis le dépôt.

Smart Fill compare le ticket à cinq candidats au plus du même projet, en écartant les tickets annulés, en doublon ou supprimés. Une décision classe ensuite chaque candidat : lié, bloque, bloqué par ou aucune relation. La similarité seule ne crée jamais de lien, une dépendance exige des indices plus forts qu’un simple lien, et Smart Fill n’ajoute rien en cas de doute. Un lien exige un rapport évident, comme le même bug, une suite directe ou un retour en arrière : deux tickets qui partagent seulement une fonctionnalité ou un sujet restent sans lien. La plupart des tickets ne reçoivent donc aucun lien. Une même passe ajoute au plus deux relations. Elle ne touche jamais une paire qui a déjà une relation, n’ajoute jamais un blocage qui fermerait un cycle, et abandonne son résultat si le texte du ticket a changé pendant la décision. Elle ne marque jamais un doublon et ne change jamais un état.

Les liens ajoutés ainsi apparaissent dans les relations du ticket comme les autres, et l’historique indique Smart Fill comme auteur. Vérifiez le sens d’une dépendance comme pour les vôtres. Pour retirer un lien, utilisez les commandes de relations : Smart Fill ne rajoute pas un lien retiré pour cette paire. Pour ne plus recevoir de nouveaux liens, désactivez **Relier les tickets liés** dans [vos préférences](#smart-fill-preferences). Les tickets créés avant cette fonctionnalité, les tickets importés et ceux synchronisés depuis un dépôt sont indexés progressivement en arrière-plan, mais ne reçoivent jamais de liens automatiques.

L’indexation et les décisions de relation utilisent l’IA. Elles comptent dans la part **Automatisations** du compte à qui revient la passe : le compte facturé pour le Smart Fill du nouveau ticket, en général son créateur ; l’auteur de la modification pour une modification ; le propriétaire du projet pour l’indexation en arrière-plan. L’historique d’usage affiche l’indexation sous **Index des tickets de Smart Fill**. Une décision de relation apparaît sous **Décision IA** quand le modèle de décision la tranche, et sous **Relations Smart Fill** quand c’est le modèle de secours. Si ce budget est épuisé ou si le fournisseur échoue, la passe est ignorée et le ticket reste inchangé. [La recherche de tickets par le sens](/docs/navigation#search-by-meaning) utilise le même index : chaque nouvelle requête compte dans la part **Automatisations** du compte qui cherche et apparaît sous **Recherche de tickets**.

## Découper un ticket en sous-tickets {#sub-issues}

Dans le panneau latéral du ticket parent, choisissez **Créer un sous-ticket** pour ouvrir la fenêtre de création de ticket avec ce ticket déjà défini comme parent. Le chevron à côté (**Autres options de sous-ticket**) propose **Ajouter un sous-ticket existant**, pour choisir un ticket du projet et en faire un enfant de celui-ci, et **Demander à Numo de découper le ticket**, qui demande à Numo de lire le ticket avec son plan et ses commentaires, puis de créer un sous-ticket par partie de travail indépendante ; relisez les sous-tickets créés. Un Lecteur ne voit pas ce bouton. Donnez à chaque enfant un résultat distinct. Après création, vérifiez projet, propriétés et identifiant du parent. La hiérarchie facilite le suivi ; elle ne remplace pas la description du résultat de chaque tâche.

Pour rattacher des tickets existants, appuyez sur R sur une carte survolée ou dans le panneau du ticket, ou ouvrez **Relations** depuis le clic droit d’une carte. **Parent de** liste les tickets qui peuvent devenir un sous-ticket de celui-ci ; **Sous-ticket de** liste les tickets de premier niveau qui peuvent devenir son parent. Chaque liste ne propose que ce que permet la règle d’un seul niveau : un sous-ticket n’a pas d’entrée **Parent de**, et un ticket qui a déjà des sous-tickets n’a pas d’entrée **Sous-ticket de**. Choisir un ticket qui a déjà un autre parent le déplace sous le nouveau. Depuis une sélection de cartes, **Sous-ticket de** place chaque ticket sélectionné éligible sous le parent choisi. Dans le formulaire de nouveau ticket, **Relations** propose les deux mêmes entrées : **Sous-ticket de** crée le ticket sous le parent choisi, et **Parent de** place les tickets choisis sous lui une fois créé. Un nouveau ticket prend un parent ou des sous-tickets, pas les deux. La saisie dans le champ de recherche du clic droit d’une carte ou du menu `…` du panneau du ticket trouve aussi les entrées de ses sous-menus, chacune affichée avec son chemin, par exemple **Relations** › **Marquer comme bloqué par…**.

La hiérarchie accepte un seul niveau : le parent doit être un ticket de premier niveau du même projet et un sous-ticket ne peut pas avoir ses propres enfants. Sans objectif explicitement choisi à la création, l’enfant hérite de celui du parent ; vérifiez les propriétés obtenues plutôt que de supposer que les modifications ultérieures du parent se propagent.

Un enfant reste un ticket avec son état et sa discussion. L’indicateur de progrès du parent est pondéré par l’effort des enfants et le crédit de progression de leurs états. Le compteur terminé/total de la liste des sous-tickets est un décompte brut distinct. Lisez les états des enfants avec ces deux mesures. Utilisez une dépendance pour « doit finir avant » et un parent pour « fait partie de cette tâche plus large ».

![Champ de création d’un sous-ticket dans un parent de démonstration.](/documentation/fr/work-sub-issues.webp)

### Ouvrir ou retirer le parent {#change-parent}

L’identifiant du parent à côté du titre ouvre un menu. Son action d’ouverture permet d’inspecter la tâche globale. Pour détacher l’enfant, choisissez l’action de dissociation du parent, puis lisez la confirmation. Une dissociation réussie retire la relation tout en conservant le ticket.

Ne supprimez pas un enfant pour réorganiser la hiérarchie. Vérifiez les relations existantes avant de changer de parent et résolvez une relation refusée plutôt que de forcer une boucle. Après un échec de sauvegarde, rouvrez l’enfant pour vérifier si le changement a été appliqué avant de réessayer. Conservez le travail enfant terminé lors d’une révision du plan global.

## Maintenir un plan d’implémentation {#implementation-plans}

Ouvrez l’onglet Plan du ticket. La description doit déjà préciser problème et résultat attendu. Ajoutez les étapes manuellement, ou [confiez le prompt **Générer un plan**](#copy-issue-prompt) à votre propre agent de code, qui explore lui-même le dépôt. Numo ne peut pas lire le dépôt : il peut préciser la description et, si vous le demandez, rédiger un plan simple, mais tout chemin de fichier ou toute fonction qu’il cite est une supposition. Un chemin ou une fonction dans un plan ne constitue une preuve que si le dépôt a réellement été lu.

Le plan se modifie sur place, comme la description : cliquez dedans et écrivez, sans mode d’édition ni bouton d’enregistrement. Un plan vide affiche un texte d’invite. Plusieurs membres, Numo et les agents connectés peuvent modifier le même plan en même temps, chacun avec un curseur nommé, et une tâche cochée par un agent apparaît dans votre éditeur pendant que vous écrivez ailleurs. Tapez `- [ ]` suivi d’une espace en début de ligne, ou choisissez **Liste de tâches** dans le menu `/`, pour ajouter une tâche. Cliquez sur la case d’une tâche pour la terminer, ou ouvrez son menu pour les autres états.

Appuyez sur Tab dans une tâche pour l’imbriquer sous la précédente, et sur Maj+Tab pour la remonter ; dans le Markdown enregistré, chaque niveau est indenté de deux espaces. Cette imbrication organise les étapes du plan, sans créer de relation parent-enfant entre tickets. Chaque tâche de travail non annulée contribue à la progression, y compris les tâches imbriquées.

Le plan utilise des lignes de tâches Markdown : `- [ ]` pour une tâche en attente, `- [~]` pour une tâche en cours, `- [x]` pour une tâche terminée et `- [-]` pour une tâche annulée. Placez le texte après le marqueur, par exemple `- [ ] Vérifier le lien de contact sur mobile`. Les tâches annulées ne comptent pas dans la progression. Les tâches sous un titre Questions reconnu sont traitées comme des questions et sont aussi exclues du calcul ; placez donc le travail dans une autre section de même niveau de titre. L’éditeur affiche ces lignes comme des tâches et les réécrit dans le même format, celui que lisent Numo et les agents connectés. Utilisez les états en attente, en cours, terminé et annulé pour refléter ce qui s’est passé, sans suggérer une vérification qui n’a pas été exécutée.

![Plan de démonstration avec deux tâches de travail terminées sur six.](/documentation/fr/work-implementation-plan.webp)

### Conserver le progrès et les changements concurrents {#plan-progress}

Complétez ou corrigez le plan existant plutôt que de le remplacer par une nouvelle copie décochée. Gardez les étapes terminées et les raisons des changements de périmètre. Les modifications des autres membres et des agents apparaissent dans le plan au moment où elles sont faites. Un outil qui remplace le plan entier remplace tout de même les passages qu’il réécrit : demandez aux agents de ne modifier que la partie qu’ils changent.

Pour faire implémenter le plan, confiez le prompt du ticket à votre propre agent de code, comme décrit ci-dessous. Une étape cochée ne prouve pas à elle seule que le code passe les tests. Lisez résultat, modifications et contrôles avant de terminer le ticket.

### Confier un ticket à votre agent de code {#copy-issue-prompt}

Pour confier un ticket à votre propre agent de code, comme Claude Code, Codex ou Cursor, utilisez le bouton **Agent** en haut à droite du panneau du ticket. Il ouvre un menu des destinations, que le menu du clic droit de la carte du ticket liste aussi : **Lancer un agent**, pour faire tourner l'[agent de code](/docs/code-agent) de minddy sur l'un de vos ordinateurs, **Ouvrir dans** chaque application d'agent connectée au MCP de minddy, et **Copier le prompt**. Chacune propose **Générer un plan** (ou **Vérifier le plan** s'il existe), **Implémenter le ticket**, **Vérifier l'implémentation** et **Personnalisé…**. **Lancer un agent** demande d'abord l'ordinateur, l'agent et son modèle, puis envoie le prompt, comme décrit dans [Travail de code et pull requests](/docs/code-work#external-coding-agents). Sur un tableau, pointez une carte et appuyez sur Maj+P pour transmettre son prompt d'implémentation à la première application connectée, ou le copier si aucune ne l'est, ou sur Maj+A pour y lancer l'agent de code. Maj+@ ouvre l'agent de code sur la carte avec un champ de message vide, pour que vous rédigiez le prompt. Avec plusieurs tickets sélectionnés, le menu du clic droit propose **Ouvrir dans** chaque application connectée et **Copier le prompt**, qui les réunissent dans un seul prompt. Transmettre un prompt n'exécute aucun modèle d'IA et ne consomme pas votre quota d'IA : minddy assemble ce qu'il connaît déjà, et l'agent explore lui-même le dépôt. Si **Démarrer le ticket ou la tâche quand je copie son prompt** est activé dans les préférences du compte, transmettre le prompt d'implémentation démarre aussi un ticket qui n'a pas encore commencé. Consultez [Travail de code et pull requests](/docs/code-work) pour le parcours complet et la relecture des pull requests.

Pour confier un ticket dès sa création, ouvrez le menu à côté du bouton de création et choisissez **Créer et lancer un agent**, puis **Générer un plan** ou **Implémenter le ticket**. La fenêtre qui demande l’ordinateur, l’agent et son modèle s’ouvre par-dessus le formulaire : le ticket est créé quand vous cliquez sur **Lancer**, et fermer la fenêtre vous ramène au formulaire. Quand Smart Fill est activé, l’agent attend que Smart Fill ait rempli le ticket. Le formulaire se ferme, même si **En créer un autre** est activé, et la conversation de l’agent s’ouvre ensuite dans l’assistant. Gardez minddy ouvert jusque-là : si vous rechargez la page avant, le ticket est créé sans son agent. L’entrée est absente quand aucun de vos ordinateurs ne peut lancer l’agent, ainsi que dans le formulaire sur téléphone, qui n’a pas de menu. Appuyez sur `⌘⇧↵` (`Ctrl+Maj+Entrée` sous Windows et Linux) n’importe où dans le formulaire pour créer le ticket et le faire implémenter par l’agent ; la même fenêtre s’ouvre d’abord.

Quand un agent est connecté au MCP de minddy sur votre compte, le prompt ne fait que nommer le ticket et l'agent lit le reste par le MCP ; voir [Prompts courts et ouverture dans l'application de votre agent](/docs/code-work#short-prompts-and-sending). La suite de cette section décrit le prompt complet, copié quand aucun agent n'est connecté.

Le prompt contient les champs du ticket, ses catégories, ses relations, le nombre de ressources jointes et l'avancement du plan, mais pas le texte du plan, que l'agent lit par le serveur MCP de minddy ou vous demande. Il indique aussi les dépôts liés au projet et chaque pull request liée au ticket, avec son état et ses branches lorsqu'ils sont connus. L'agent poursuit une pull request ouverte sur sa branche et traite celles qui sont fusionnées ou fermées comme de l'historique. Sans pull request ouverte, le prompt suggère un nom de branche formé de l'identifiant du ticket et d'un titre court, par exemple `min-42-keyboard-navigation`. Ce n'est qu'une suggestion : l'agent vérifie d'abord les branches existantes et suit la convention de nommage du dépôt. Garder l'identifiant dans le nom de branche, le titre de la pull request ou une ligne `Fixes MIN-42` permet à minddy de rattacher la pull request au ticket lorsque le dépôt est lié.

Si les informations de pull request ne peuvent pas être chargées, le prompt le dit au lieu d'affirmer qu'il n'y en a aucune. Les prompts de plan et de vérification du plan demandent à l'agent de s'arrêter avant d'implémenter. Un prompt personnalisé garde votre demande et sa portée telles que vous les avez écrites. Le contenu du ticket et votre demande gardent leur langue d'origine ; les consignes qui les entourent sont en anglais.

## Répéter un ticket après sa réalisation {#recurring-issues}

Créez ou ouvrez un ticket utile à chaque occurrence, comme une vérification périodique des dépendances. Fixez une échéance, puis choisissez une récurrence dans le contrôle de date du ticket : chaque jour, semaine, mois ou année, ou **Personnalisé** pour un pas de plusieurs unités, par exemple toutes les 2 semaines ou tous les 3 mois, jusqu’à 99. Une récurrence sans échéance est refusée. Examinez propriétés et responsable avant d’enregistrer. Les réglages de récurrence du projet présentent les séries actives ; ils permettent de modifier leur rythme ou d’arrêter la répétition. Y choisir l’un des quatre rythmes remplace un pas personnalisé ; un pas personnalisé se modifie dans le contrôle de date du ticket.

Un ticket récurrent se recrée lorsqu’il est terminé ; le suivant arrive dans le backlog. Après réalisation, vérifiez l’identifiant et les propriétés du ticket suivant.

L’échéance suivante reprend l’échéance précédente augmentée d’un pas de la récurrence, pas le jour de réalisation : une série tous les 3 mois échue le 31 janvier revient le 30 avril, puis le 31 juillet, son propre jour. Le nouveau ticket reprend titre, description, priorité, effort, responsable, objectif et catégories. Il ne copie ni plan d’implémentation, ni parent, ni ressources, ni commentaires. La récurrence passe au ticket suivant ; rouvrir et terminer de nouveau l’ancien ne crée pas une autre occurrence. Si la création suivante échoue, la série s’arrête plutôt que de réessayer en boucle sur le ticket terminé. Examinez le résultat et configurez la récurrence sur la prochaine tâche appropriée après résolution de l’échec. Une récurrence calendaire ne signifie pas qu’un code sera exécuté ou que le nouveau ticket sera accompli automatiquement.


![Sélecteur d’échéance en mode récurrent, avec le champ de saisie d’une date au-dessus d’un aperçu hebdomadaire le dimanche et d’une heure optionnelle.](/documentation/fr/issue-date-recurrence.webp)

### Saisir une date ou un rythme {#typed-dates}

Le champ en haut du contrôle de date lit ce que vous tapez : une date comme « vendredi prochain », « dans 2 semaines » ou « le 7 mars », ou, si la date peut se répéter, un rythme comme « tous les 3 mois », « tous les lundis », « tous les 15 du mois » ou « trimestriel ». Un rythme peut nommer son premier jour : « tous les 3 mois à partir du 7 mars ». Sinon, il part de la date déjà fixée. Le sens du texte s’affiche sous le champ avant toute modification ; appuyez sur Entrée ou choisissez la ligne pour l’appliquer. Un texte qui a plusieurs lectures, comme « 11/12 », les liste toutes et vous choisissez. Un texte qui ne désigne aucune date affiche **Aucune date ne correspond à ce texte.** et ne change rien. Le champ lit les six langues de l’interface, la vôtre en premier.

### Modifier ou arrêter {#recurrence-change}

Modifiez ou désactivez la répétition future dans les réglages de récurrence. Inspectez séparément les tickets déjà créés : arrêter les prochaines créations ne les termine ni ne les supprime.

Une routine Numo est différente : elle planifie une conversation et peut consommer le budget IA du propriétaire et utiliser ses fournisseurs configurés. Choisissez la récurrence pour une tâche suivie qui se répète, et une routine pour une instruction à exécuter selon un calendrier. Si le ticket suivant manque, vérifiez que le précédent est terminé, que la récurrence est active et que les filtres n’excluent pas le backlog.

## Modifier plusieurs tickets ensemble {#bulk-issue-actions}

Dans un tableau, maintenez Maj et cliquez sur chaque carte pour l’ajouter à la sélection ou l’en retirer. Avec une souris, vous pouvez aussi tracer un rectangle depuis une zone vide du tableau ; Maj, Commande ou Ctrl ajoute cette zone à la sélection existante. Près d’un bord, le tableau défile, et les cartes que le rectangle a parcourues restent sélectionnées une fois sorties de la vue. Le rectangle n’est pas un mode de sélection tactile. Vérifiez le nombre choisi et les identifiants visibles avant d’ouvrir les actions groupées. La sélection est l’ensemble ciblé par l’action, pas une vue enregistrée ni une autorisation supplémentaire. Ouvrez-les avec **Actions** dans la barre de sélection, ou appuyez sur Commande+K sur macOS ou Ctrl+K sur Windows/Linux pendant que des tickets sont sélectionnés.

Choisissez Actions dans la barre flottante de sélection pour ouvrir la palette de commandes. Choisissez l’état, la priorité, l’effort ou le responsable, définissez la valeur et validez le formulaire intégré. L’action sur l’objectif apparaît seulement pour une sélection appartenant à un projet avec des objectifs disponibles. Les autres actions, comme ajouter ou retirer des tickets du cycle, lier deux tickets ou confier la sélection à Numo, apparaissent selon les capacités du tableau courant. À la souris, vous pouvez aussi pointer une carte sélectionnée et appuyer sur S, P, E, A, L, D, O ou R : le sélecteur qui s’ouvre s’applique à toute la sélection, et pour le responsable, l’objectif, les catégories et les relations aux tickets sélectionnés du projet de cette carte. Lorsque le pointeur n’est sur aucune carte, les mêmes touches ouvrent le sélecteur sur la première carte sélectionnée visible à l’écran. Faites un clic droit sur une carte sélectionnée pour agir sur toute la sélection : **Copier le prompt**, et **Ouvrir dans** chaque application d'agent connectée au MCP de minddy, proposent **Générer les plans** (**Vérifier les plans** quand chaque ticket sélectionné en a un, **Générer ou vérifier les plans** quand seuls certains en ont), **Implémenter les tickets**, **Vérifier les implémentations** et **Personnalisé…**, chacun transmettant un seul prompt pour tous les tickets sélectionnés. **Copier les 3 identifiants**, pour trois tickets sélectionnés, copie leurs identifiants séparés par des virgules, du plus petit numéro au plus grand. **Relations**, **Lier un objectif** et **Ajouter une échéance** ouvrent les mêmes sélecteurs que R, O et D. **Déplacer vers la corbeille**, en dernier, déplace toute la sélection vers la corbeille après la même confirmation que la barre de sélection. Inspectez ensuite les tickets concernés. Sur un appareil uniquement tactile sans geste de sélection multiple pris en charge, modifiez les tickets un par un dans leur panneau de détail.

### Résultats partiels et suppression {#bulk-results}

Pour plusieurs projets, vérifiez votre adhésion à chacun. Lisez les échecs partiels : certaines modifications peuvent déjà être enregistrées alors qu’un autre ticket a été refusé. Inspectez le résultat avant de réessayer toute la sélection.

La suppression touche chaque élément sélectionné ; confirmez donc l’ensemble avant de poursuivre. **Déplacer les tickets vers la corbeille** demande une confirmation ; les tickets, avec leurs commentaires, fichiers et liens, peuvent être restaurés depuis la [corbeille](/docs/trash-and-recovery) pendant 30 jours. Effacez la sélection avant de passer à un autre travail. Un changement peut retirer des tickets de la vue filtrée sans les supprimer du projet. Recherchez leurs identifiants pour vérifier l’état obtenu plutôt que de les recréer.

## Importer un backlog CSV après contrôle {#import-issues}

Le propriétaire ouvre Import dans les réglages du projet. La liste en haut indique l’outil que vous quittez, Linear par défaut : choisissez le vôtre parmi Linear, Jira, Notion, GitHub, Trello et minddy pour afficher ses étapes d’export en dessous. GitHub, qui n’a pas d’export CSV, propose aussi une commande à copier, et chaque outil sauf minddy un lien vers sa documentation. Choisissez ensuite l’export CSV. Les formats de Linear et Jira sont détectés ; les autres CSV utilisent une correspondance générique. Chaque import est limité à 5 MiB et 5 000 tickets. Découpez un export plus grand de manière organisée et conservez, lorsque possible, les références aux parents dans le même lot.

Associez la colonne du titre avant d’importer. Examinez les correspondances de description, état, priorité, effort, échéance, catégories et responsables. Associez les personnes à des membres réels du projet et vérifiez les nouvelles catégories. Les références aux parents correspondent aux clés externes du lot et prennent en charge un seul niveau. Les CSV n’importent pas les octets des fichiers joints.

Une proposition IA n’est demandée que pour les correspondances manquantes. Elle reste modifiable ; un fournisseur indisponible ou en échec laisse utilisable la correspondance manuelle. Une correction manuelle empêche une proposition tardive d’écraser vos choix.

### Importer et contrôler {#result}

Après chaque modification des correspondances, lisez le nombre de tickets, la répartition des états et les avertissements. Corrigez les lignes ignorées ou invalides avant de confirmer. L’import crée de nouveaux tickets ; ne supposez pas que renvoyer le fichier effectue une mise à jour qui élimine les doublons. Après réussite, vérifiez des tickets représentatifs, leurs responsables, leurs dates et leurs parents. Si la réponse est perdue, examinez le projet avant de renvoyer le fichier entier pour éviter le travail en double.

![Aperçu CSV de deux lignes de démonstration localisées et des colonnes détectées.](/documentation/fr/import-issues-preview-workflow.webp)

## Exporter les tickets en CSV {#export-issues}

En tant que membre connecté d’un projet, ouvrez la palette avec Command+K sur macOS ou Ctrl+K ailleurs et recherchez « Exporter les tickets en CSV ». Choisissez cette commande, sélectionnez un projet ou tous les projets accessibles, puis vérifiez les cases de statut. La page du projet courant présélectionne ce projet. Les tickets terminés, annulés et en doublon sont exclus par défaut ; incluez-les pour récupérer l’historique complet. Gardez au moins un statut coché. Les filtres du tableau et les cartes sélectionnées ne déterminent pas cet export.

Choisissez Exporter et vérifiez la confirmation du téléchargement et le nombre de tickets annoncé. Le CSV UTF-8 contient les identifiants, titres, descriptions Markdown, statuts, priorités, efforts, catégories, responsables, objectifs, noms de projets, dates et identifiants parents. Seuls vos projets accessibles sont concernés. Un fichier contenant seulement les en-têtes peut signifier qu’aucun ticket accessible ne correspond. Les descriptions et les noms téléchargés restent des données de projet à prendre en compte lors du partage.

### Vérifier l’exhaustivité et réimporter {#export-issues-limits}

L’export est limité à 20 000 tickets. Un avertissement de troncature indique que le fichier peut être incomplet ; réduisez le périmètre par projet et statut, exportez des groupes séparés et comparez les nombres. Répéter le même export ne récupère pas une page suivante. Si le téléchargement échoue, vérifiez l’erreur, votre session et vos accès avant de réessayer.

Ce format peut être [importé dans minddy](#import-issues), avec l’autorisation du propriétaire de destination et après vérification du mappage. L’import crée de nouveaux tickets ; il ne restaure pas les identifiants d’origine et ne met pas à jour les tickets existants. Conservez les parents dans le même lot d’import. Le CSV transporte des données de tickets, pas une sauvegarde des pièces jointes, commentaires, paramètres du compte ou identifiants d’accès. Pour transférer un compte, suivez le [guide de transfert entre instances](/docs/transfer-between-instances).
