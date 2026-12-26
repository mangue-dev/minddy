---
{
  "id": "first-project",
  "locale": "fr",
  "title": "Premiers pas",
  "shareHighlights": [
    {
      "text": "Premiers pas",
      "tone": "peach",
      "icon": "rocket"
    }
  ],
  "summary": "Débutez avec minddy : créez ou rejoignez un projet, décrivez un premier ticket, clôturez-le une fois son résultat vérifié et réagissez à un résultat inattendu.",
  "topic": "Premiers pas",
  "type": "tutorial",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S01"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 20,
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
    "revision": 20,
    "fact": "agent:claude-code (MIN-1354: Home's own button creates the first project; checked against components/home/home-newcomer.tsx; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1297: the Project icon step offers a generated icon, the icon of a website and an upload, checked against components/project-icon-picker.tsx and components/create-project-wizard.tsx; no figure affected); agent:claude-code (MIN-1250: the creation form shows set properties as pills, with an Add property menu and a Smart Fill switch; checked against components/creation-properties.tsx, components/create-issue-dialog.tsx, lib/creation-properties.ts and messages/fr.json, and in a browser on desktop and phone sizes); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/create-project-wizard.tsx and messages/fr.json); agent:claude-code (MIN-1223: an administrator's getting-started steps start with the two-factor step when it is off, checked against lib/onboarding.ts and messages/*.json and in a browser on a self-hosted development server; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 first-run profile page and phone getting-started tour before Home: checked against components/first-run/first-run-gate.tsx, components/first-run/onboarding-screen.tsx and lib/first-run.ts; no browser walkthrough; existing figure kept); agent:claude-code (MIN-907 tour follow-up: skip confirmation, final screen with confetti, Home after the tour and the issue step completed on creation, checked against components/first-run/onboarding-screen.tsx, lib/use-onboarding.ts and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-907 project wizard: the origin question, the brief step and the name suggestion are gone; the wizard opens on the name and key, with I want to join a project between Continue and Back; steps in order name, icon, repository, Invite your team, Bring your issues over, Finishing touches; Back is a full button from the second step; the import step offers a tool list, a folded How to export from section and Choose the CSV file, and the import dialog opens on the new project; checked against components/create-project-wizard.tsx, lib/project-draft.ts PROJECT_WIZARD_STEPS, components/wizard/wizard-dialog.tsx, components/import/import-guide.tsx, lib/project-seed-handoff.ts, app/(app)/projects/[id]/page.tsx and messages/*.json; no browser walkthrough; the existing figure shows an issue, not the wizard, and was kept); agent:claude-code (MIN-964 tour on every platform: the new-account paragraph no longer limits the getting-started steps to a phone, and components/sidebar-onboarding.tsx left the evidence; checked against components/first-run/first-run-gate.tsx and components/first-run/onboarding-screen.tsx; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1167: an administrator's getting-started steps on a self-hosted instance start with Set up your instance, checked against lib/onboarding.ts, components/first-run/onboarding-screen.tsx and messages/*.json; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1250 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1223 getting-started sentence translated from en with catalog UI labels from messages/fr.json, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1105 passages translated from en with catalog UI labels from messages/fr.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-907 new-account paragraph, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-907 tour follow-up skip sentence with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-907 wizard steps, join sentence and import paragraph rewritten, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-964 changed passages on the tour on every platform, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1167 instance setup sentence translated from the English revision with catalog UI labels, in the locale's formal register and glossary; self-reviewed; agent review, not human acceptance)",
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
    "Terminer votre premier ticket"
  ],
  "figures": [
    {
      "id": "first-project-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/reader-first-project.webp",
      "alt": "Ticket AUR-3 en cours, avec sa description, son assigné, son effort et sa catégorie.",
      "caption": "Le ticket affiche son identifiant, son statut et ses propriétés. Passez-le à terminé seulement après avoir vérifié le résultat attendu.",
      "revision": 20,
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

## Du projet au ticket terminé {#first-project}

Utilisez un compte sur l’instance souhaitée. Dans cet exemple, créez un projet de démonstration pour un site web et un ticket pour vérifier son lien de contact. Le parcours est identique dans le Cloud et sur une instance auto-hébergée configurée ; l’IA n’est pas nécessaire.

Si votre équipe possède déjà un projet, demandez son lien d’invitation à une personne du projet, ou donnez-lui votre e-mail et acceptez l’invitation dans Inbox, plutôt que de créer un doublon. À la première étape de l’assistant, **Je souhaite rejoindre un projet** explique comment rejoindre un projet.

Un nouveau compte demande d’abord votre nom et votre image sur **Comment vous appelle-t-on ?**. Les premiers pas suivent, une page à la fois : créez le projet depuis leur première étape, ou choisissez **Passer l'onboarding**, confirmez, puis suivez cet exemple depuis l’accueil. Consultez [Créer un compte et se connecter](/fr/documentation/accounts#account-access). Sur une instance auto-hébergée, les premiers pas d’un administrateur commencent par **Activez la double authentification** si elle n’est pas activée, puis **Configurer votre instance** ([configurer l’instance](/fr/documentation/instance-administration#instance-setup)).

1. Après connexion, ouvrez l’accueil et choisissez **Créer un projet**, ou **Nouveau projet** dans la navigation si vous en avez déjà un. L’assistant s’ouvre sur **Comment s'appelle votre projet ?** : indiquez un nom et une clé de 2 à 5 lettres, puis choisissez **Continuer**.
2. Gardez l’icône générée sur **Icône du projet** et choisissez **Continuer**. Vous pouvez aussi utiliser l’icône de votre site, que **Continuer** importe depuis l’adresse saisie, ou envoyer une image. Sur **Relier un dépôt**, choisissez **Passer** pour cet exemple manuel. À partir de la deuxième étape, **Retour**, sous **Continuer**, ramène à l’étape précédente.
3. Sur **Récupérez vos tickets**, choisissez **Passer** : cet exemple démarre sans ticket. Pour partir d’un autre outil, consultez le paragraphe qui suit ces étapes.
4. Sur **Finitions**, examinez **Assigner les tickets automatiquement**. Choisissez **Terminer**, attendez la création et ouvrez le projet obtenu. Pour travailler à plusieurs, invitez ensuite d’autres personnes depuis **Partager** dans l’en-tête du projet ([inviter des personnes](/docs/projects#project-members)).
5. Ouvrez le projet et créez un ticket. Choisissez un titre concret, par exemple « Vérifier le lien de contact du site ». Décrivez la page, la destination attendue et la vérification à effectuer. Si l’interrupteur Smart Fill est affiché et activé, désactivez-le pour cet exemple manuel avant de créer le ticket. Il contrôle le remplissage de ce ticket et ne change ni l’attribution automatique du projet ni ses routines.
6. Ajoutez un responsable, une priorité et un effort si ces propriétés facilitent la planification. Confirmez la création, puis ouvrez le ticket obtenu pour vérifier son projet et son identifiant.
7. Passez le ticket en cours lorsque le travail commence. Effectuez la vérification, puis notez le résultat dans un commentaire. Utilisez l’état de revue si quelqu’un doit encore l’inspecter.
8. Passez le ticket à terminé après avoir vérifié le résultat attendu. Les tableaux masquent la colonne **Terminé** par défaut : sélectionnez **Terminé** dans le filtre **Statut** du tableau, ou recherchez l’identifiant du ticket, pour confirmer le changement.

Pour récupérer les tickets d’un autre outil, choisissez cet outil dans la liste de **Récupérez vos tickets** : Linear, Jira, Notion, GitHub, Trello ou minddy. **Comment exporter depuis …** déplie les étapes d’export de l’outil choisi. Exportez le CSV depuis cet outil, puis choisissez **Choisir le fichier CSV**. Le fichier choisi s’affiche avec un bouton pour le retirer. Il est importé une fois le projet créé : le projet s’ouvre sur une fenêtre d’import qui contient le fichier, où vous associez les colonnes et confirmez l’import. Un brouillon de l’assistant ne conserve pas le fichier ; si vous reprenez la création plus tard, choisissez-le de nouveau.

![Ticket AUR-3 en cours, avec sa description, son assigné, son effort et sa catégorie.](/documentation/fr/reader-first-project.webp)

## Résoudre un résultat inattendu {#first-use-recovery}

Une invitation concerne un compte et une instance précis. Si elle manque, vérifiez l’adresse que vous avez fournie et ouvrez Inbox sur cette même instance. Connaître le nom d’un projet ne permet pas de le rejoindre ; un lien d’invitation ne fonctionne que tant que personne ne l’a réinitialisé. Si un ticket disparaît du tableau après un changement d’état, retirez les filtres ou recherchez son identifiant avant d’en créer un autre. Les tickets terminés et annulés quittent le tableau par défaut ; sélectionnez **Terminé** ou **Annulé** dans le filtre **Statut** pour les afficher.

Sur mobile, ouvrez le menu de navigation pour atteindre le projet et ses commandes de tickets. Les sélecteurs d’état et de propriétés permettent le même travail sans raccourci desktop. Conservez les décisions durables dans une page liée au ticket lorsqu’elles sont nécessaires à la tâche.
