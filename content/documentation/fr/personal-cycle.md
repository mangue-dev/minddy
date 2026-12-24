---
{
  "id": "personal-cycle",
  "locale": "fr",
  "title": "Cycles personnels",
  "shareHighlights": [
    {
      "text": "Cycles",
      "tone": "lavender",
      "icon": "cycle"
    }
  ],
  "summary": "Planifiez une ou deux semaines de travail sur vos projets minddy dans un cycle personnel : configurez-le, remplissez-le de tickets, puis terminez ou ajustez la période.",
  "topic": "Planifier et retrouver le travail",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W12"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 10,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-11-17",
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
      "components/cycle/cycle-header.tsx",
      "components/settings/account-cycles-section.tsx",
      "lib/cycle-prefs.ts",
      "lib/server/cycles.ts",
      "components/cycle/use-cycle-menu-actions.tsx",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/cycle/cycle-empty-states.tsx",
      "components/global-board.tsx"
    ]
  },
  "review": {
    "revision": 10,
    "fact": "agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: English alternative text of the cycle figure rewritten for the recaptured Nov 9 – 22 cycle; 1 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-970 changed passage; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "views",
    "issues"
  ],
  "aliases": [],
  "tags": [
    "Planifier votre cycle personnel"
  ],
  "figures": [
    {
      "id": "personal-cycle-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/reader-cycle.webp",
      "alt": "Ticket de démonstration dans le backlog du cycle personnel.",
      "caption": "L’ajout à ce cycle a attribué le ticket au propriétaire du cycle tout en conservant l’état backlog.",
      "revision": 10,
      "reviewed": true,
      "capturedAt": "2026-12-16",
      "viewport": [
        1314,
        1046
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "personal-cycle-steps"
  ]
}
---

## Configurer et remplir votre cycle {#personal-cycle}

Activez les cycles dans **Paramètres du compte** → **Cycles**, ou ouvrez Cycle depuis la palette de commandes et choisissez-y **Activer les cycles**. Une fois les cycles activés, un onglet **Cycle** apparaît dans la barre des vues de **Mes tickets**, et l’onglet **Cycle** d’un tableau de projet, marqué d’une flèche, mène au même cycle personnel ; tant que les cycles sont désactivés, les tableaux n’affichent pas d’onglet **Cycle**. Il appartient à votre compte et peut contenir des tickets qui vous sont assignés dans les projets dont vous êtes propriétaire ou Membre. Un lecteur ne peut pas recevoir d’assignation : un projet que vous ne faites que lire n’apporte donc aucun travail. Ce n’est pas un sprint de projet et il n’appartient pas à un objectif d’équipe.

Choisissez une durée d’une ou deux semaines, le jour de début, un à quatre cycles à venir et une intensité légère, moyenne ou élevée. Ces réglages définissent votre période personnelle et sa capacité cible. Les options de capture automatique déterminent si les tickets qui vous sont attribués entrent dans le cycle courant lorsqu’ils démarrent ou se terminent.

Le cycle courant est rempli automatiquement une fois à partir du travail éligible. Pour ajouter un ticket manuellement, utilisez l’action de cycle dans son menu et choisissez la période courante ou suivante si elle est disponible. L’ajout attribue le ticket au propriétaire du cycle sans changer son état. Les tickets en triage, terminés, annulés ou doublons ne peuvent pas être ajoutés par cette action. Vérifiez le responsable et les blocages après l’ajout ; retirer un ticket du cycle le conserve dans son projet.

![Ticket de démonstration dans le backlog du cycle personnel.](/documentation/fr/reader-cycle.webp)

## Terminer ou ajuster la période {#cycle-results}

Mettez à jour les états des tickets et comparez le travail terminé au travail restant. Au changement de période, les tickets éligibles non terminés des anciens cycles passent automatiquement dans le cycle courant, en gardant leur responsable. Ce report ne les marque pas comme terminés. Quand tous les tickets du cycle courant sont clos, un bandeau **Cycle terminé** propose **Remplir le cycle** pour ajouter du travail éligible ; le cycle n’est pas rempli automatiquement en cours de période. Le sélecteur de dates permet de consulter les cycles passés et à venir : ces vues sont en lecture seule, tandis que le cycle courant permet les modifications.

Si un prérequis est ajouté au cycle courant pour garder des dépendances cohérentes, examinez la raison avant de le retirer. Un ticket disparu après sa clôture peut rester visible dans le travail terminé ou par son identifiant. Les réglages de votre cycle concernent votre planification, pas le cycle personnel d’un autre membre.
