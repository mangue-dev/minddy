---
{
  "id": "trash-and-recovery",
  "locale": "fr",
  "title": "Corbeille et restauration",
  "shareHighlights": [
    {
      "text": "Corbeille",
      "tone": "peach",
      "icon": "trash"
    }
  ],
  "summary": "Retrouvez un ticket, un objectif, une page ou un projet supprimé dans la corbeille minddy, restaurez-le avec ses dépendances et repérez les suppressions définitives.",
  "topic": "Planifier et retrouver le travail",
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
    "language": "agent:claude-code (fr MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1266 paragraph, written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "pages",
    "accounts",
    "projects"
  ],
  "aliases": [],
  "tags": [
    "Restaurer du travail supprimé"
  ],
  "figures": [
    {
      "id": "trash-and-recovery-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/reader-trash.webp",
      "alt": "Ticket AUR-20 récupérable dans la corbeille, avec son projet, l’auteur de la suppression et la durée de conservation restante.",
      "caption": "Les actions de la ligne permettent de restaurer le ticket. Vider la corbeille est une opération permanente distincte.",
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

## Retrouver et restaurer {#trash-and-recovery}

Ouvrez la corbeille depuis le menu du compte. Elle contient le travail supprimé récupérable : tickets, objectifs, retours, routines, workflows, projets et pages pris en charge. Vérifiez type, date et délai restant affichés avant de restaurer.

Restaurez d’abord le parent ou conteneur nécessaire. Par exemple, restaurez la base de données avant une entrée supprimée séparément. Ouvrez ensuite la destination et inspectez contenu et propriétés. Les objets supprimés restent récupérables pendant 30 jours, avant leur suppression définitive par la rétention. Seul le propriétaire peut restaurer ou supprimer définitivement un projet ou une routine. Le propriétaire et les Membres peuvent restaurer ou supprimer les autres objets pris en charge du projet tant qu’ils y ont accès. Un Lecteur ne peut pas modifier un projet : les éléments d’un projet que vous ne faites que lire n’apparaissent donc pas dans votre corbeille.

Lorsque vous supprimez plusieurs éléments à la suite, cochez **Ne plus demander pendant 5 minutes** dans la confirmation. Pendant ce délai, ou jusqu’au rechargement de minddy, les éléments suivants du même type sont supprimés sans confirmation. L’option existe pour un ticket, un objectif, une page, une entrée de base de données et un retour, qui vont dans la corbeille, ainsi que pour une ligne ou une colonne de tableau et une colonne de base de données, que l’annulation rétablit. minddy demande toujours confirmation pour une sélection de plusieurs éléments, une page ou une entrée qui a des sous-pages, la dernière ligne ou colonne d’un tableau et tout ce qui ne se récupère pas.

![Ticket AUR-20 récupérable dans la corbeille, avec son projet, l’auteur de la suppression et la durée de conservation restante.](/documentation/fr/reader-trash.webp)

## Suppression définitive et récupération échouée {#permanent-removal}

Supprimer définitivement ou vider la corbeille est irréversible. Lisez confirmation et nombre d’éléments ; ces actions ne servent pas à masquer simplement du travail terminé. Après le délai de conservation disponible, l’objet peut ne plus être récupérable dans l’interface.

Si la restauration échoue, lisez l’erreur et vérifiez que projet ou parent existe et reste accessible. Ne purgez ou ne recréez pas plusieurs fois pour résoudre un conflit. Exportez les données importantes avant une suppression du compte ; ses conséquences diffèrent de la mise d’un objet dans la corbeille récupérable.
