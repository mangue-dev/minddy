---
{
  "id": "projects",
  "locale": "fr",
  "title": "Projets et membres",
  "shareHighlights": [
    {
      "text": "Projets",
      "tone": "lavender",
      "icon": "folder"
    },
    {
      "text": "membres",
      "tone": "sage",
      "icon": "team"
    }
  ],
  "summary": "Configurez un projet minddy, invitez des collaborateurs, choisissez ce que peuvent faire son propriétaire, ses membres et ses lecteurs, et transférez sa propriété.",
  "topic": "Premiers pas",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "S05",
    "S06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 39,
  "sourceRevision": 39,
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
      "desktop",
      "components/home/home-invitations.tsx",
      "lib/server/invite-link.ts",
      "components/invite-link-landing.tsx",
      "components/project-welcome-card.tsx"
    ],
    "evidence": [
      "lib/server/view-shares.ts",
      "content/knowledge/settings-and-data.md",
      "components/settings/project-general-section.tsx",
      "components/inbox-content.tsx",
      "components/home/onboarding-join-dialog.tsx",
      "components/project-members.tsx",
      "lib/server/update-project.ts",
      "lib/project-key.ts",
      "components/project-context-actions.tsx",
      "components/projects/project-trash-dialog.tsx",
      "components/settings/project-visibility-section.tsx",
      "components/settings/account-hidden-projects-section.tsx",
      "lib/use-hidden-projects.ts",
      "lib/use-offered-projects.ts",
      "components/global-board.tsx",
      "app/api/me/issues/export/route.ts",
      "lib/server/cycles.ts",
      "lib/server/hidden-projects.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/settings/project-identity-header.tsx",
      "components/settings/inline-edit-field.tsx",
      "components/project-categories.tsx",
      "lib/server/categories.ts",
      "components/settings/project-settings-page.tsx",
      "components/create-project-wizard.tsx",
      "lib/project-draft.ts",
      "lib/members-api.ts",
      "lib/server/collaborators.ts",
      "lib/collaborator-search.ts",
      "components/collaborator-suggestions.tsx",
      "app/api/me/collaborators/route.ts",
      "components/ui/confirm-delete-dialog.tsx",
      "components/stats/project-statistics.tsx",
      "components/stats/issue-graph.tsx",
      "components/stats/issue-graph-canvas.tsx",
      "components/stats/issue-graph-viewer.tsx",
      "lib/project-stats.ts",
      "lib/issue-graph-layout.ts",
      "app/api/projects/[id]/pull-request-stats/route.ts",
      "components/settings/ai-instructions-section.tsx",
      "components/ai-instruction-proposal-card.tsx",
      "lib/ai-instructions.ts",
      "lib/server/ai-instruction-proposals.ts",
      "lib/server/numo/wake-context.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/share-stats.ts",
      "lib/settings-sections.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/project-presence.ts",
      "components/auth/auth-entry.tsx",
      "app/(auth)/login/page.tsx",
      "app/(auth)/signup/page.tsx",
      "lib/server/invitation-token.ts",
      "lib/server/invite-link.ts",
      "proxy.ts"
    ]
  },
  "review": {
    "revision": 39,
    "fact": "agent:claude-code (MIN-1277: the Secrets tab every role sees and what a transfer does to its access, checked against lib/settings-sections.ts and lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: Share is back in a feedback request's header on a phone; checked against components/feedback/feedback-team-page.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: invitations on Home without Numo's message, and the suggested instruction shown in project settings only; checked against components/home/home-invitations.tsx and components/settings/ai-instructions-section.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1321: members and readers also open the Code tab of the project settings; checked against lib/settings-sections.ts and its test; no figure affected); agent:claude-code (December UI refinements: figures project-statistics and project-issue-graph recaptured: statistics cards are gray without a border; browser clock stopped on 2026-11-01, where the Lumen demo history ends; checked against components/stats/project-statistics.tsx; text unchanged); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/settings/project-settings-page.tsx and lib/settings-sections.ts and messages/fr.json); agent:claude-code (UI refinements branch: fr text updated from the English revision 32: #project-removal: Quitter le projet from the sidebar; #project-members and #invite-link: the invitation card on the sign-in screen; facts as reviewed in en; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1106: joining by invite link while an email invitation waits keeps the stronger role and notifies its sender, checked against supabase/migrations/20270109200228_invite_link_join_keeps_invitation_role.sql and lib/server/invite-link.ts, probed on the preview database in a rolled-back transaction; not exercised in a browser; no figure affected); agent:claude-code (MIN-1106: an invitation link opened while signed in with the invited address, or after confirming it, now shows the project with Join instead of accepting at once; checked against app/(app)/invitations/[token]/page.tsx, components/invitation-landing.tsx and messages/*.json (Projects inviteLinkTitle and join); not exercised in a browser; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1089 follow-up: several addresses separated by commas in the invitation field, the viewer's own member line reading You, and the link tab showing an existing link with Copy link and Manage link, checked against components/project-members.tsx, lib/invite-emails.ts, components/project-share-panel.tsx and messages/*.json, and exercised in a browser on a local candidate against the preview database; figure project-members recaptured); agent:claude-code (MIN-1089: new section #share-panel and the first sentence of #project-members: the Share button and panel, presence dots and header avatars, the two tabs named after the project and after the view, page or database on screen, the guest count beside Members, command palette and context-menu entries; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment, desktop and phone layouts, with two accounts; labels checked against messages/fr.json; not exercised by this reviewer; no figure affected, existing figures kept); agent:claude-code (MIN-1065 follow-up: role table and guest-limit sentence reworded from publication links to share links to match the Share page dialog labels of messages/fr.json; no behavior change documented; no figure affected); agent:claude-code (MIN-1065: the owner-only Shared items tab, its rows, 30-day counts and Disable link action, the public-link visitor row and the guest-limit sentence, checked against components/settings/project-shares-section.tsx, lib/server/share-stats.ts, lib/settings-sections.ts and components/settings/project-settings-page.tsx; labels checked against messages/fr.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no figure shows the tab, existing figures kept; no screenshot recaptured); agent:claude-code (MIN-962: #project-settings, Categories and AI instructions paragraphs, source audit against components/settings/project-settings-page.tsx, lib/settings-sections.ts and components/project-members.tsx; tab labels checked against messages/*.json; no browser walkthrough; no figure shows a member's settings; existing figures kept, not recaptured); agent:claude-code (MIN-1016: Numo sentence of #hide-project, source audit against lib/server/hidden-projects.ts, lib/server/assistant/execute-tool.ts, lib/server/numo/journal-prompt.ts, memory-prompt.ts, home-brief.ts and wake-context.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-988: AI instructions tab in the tab list, new sections #ai-instructions and #ai-instruction-suggestions, source audit against components/settings/ai-instructions-section.tsx, components/ai-instruction-proposal-card.tsx, lib/ai-instructions.ts, lib/server/update-project.ts, lib/server/ai-instruction-proposals.ts and messages/*.json; no browser walkthrough; no figure shows this tab; existing figures kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 collaboration board: Sharing tab and Shared items rewritten against components/settings/project-shares-section.tsx, components/settings/collaboration-board-group.tsx, lib/settings-sections.ts and messages/*.json; the tab, its board card and the row switch were exercised in a browser on a local candidate against the preview database; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060 optional Feedback tab: the board card rows, the On the board switch and the More actions menu with Copy link, checked against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx and messages/*.json, and exercised in a browser on a local candidate; no figure affected); agent:claude-code (MIN-1060: the Feedback tab row of the board card links to the Feedback settings, checked against components/settings/collaboration-board-group.tsx; no figure affected); agent:claude-code (MIN-1060 tab order: the Tab order row, checked against components/settings/board-tab-order.tsx; no figure affected); agent:claude-code (invite suggestions: people from your other projects now appear in a menu under the field, picked with the pointer or the arrows and Enter, checked against components/collaborator-suggestions.tsx and components/project-members.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: sentence on inviting without application email (Invite people card note, Inbox, invite link, Extend invitation), checked against components/project-members.tsx, lib/server/members.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (fr MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1321 sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI refinements passages translated from en revision 32, formal register and glossary, labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1105 passages translated from en with catalog UI labels from messages/fr.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (fr MIN-1089 follow-up sentences, translated from the English revision 28 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1089 Share panel section and opening sentence, translated from the English revision 27 with catalog UI labels, in the locale's register and glossary; reviewed sentence by sentence against the English; agent review, not human acceptance); agent:claude-code (fr MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1065 Shared items section, visitor row and guest-limit sentence, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-962 passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1016 sentence written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: fr changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (fr sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "git",
    "trash-and-recovery",
    "notifications-and-inbox",
    "permissions-and-public-links",
    "glossary-and-data-model"
  ],
  "aliases": [
    "project-settings",
    "project-members"
  ],
  "tags": [
    "Configurer un projet",
    "Inviter des personnes dans un projet"
  ],
  "figures": [
    {
      "id": "project-settings-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/project-general.webp",
      "alt": "En-tête du projet avec l’icône et son badge de modification, le nom, la clé et les chiffres Tickets, Membres, Objectifs, Catégories et Créé en.",
      "caption": "Sélectionnez l’icône, le nom ou la clé pour les changer sur place ; la mise à la corbeille reste une action distincte, plus bas.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        359
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-members-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/project-members.webp",
      "alt": "Carte « Inviter des personnes », puis la carte « Lien d'invitation » réglée sur « Rejoint en tant que Membre » avec son bouton « Copier le lien », au-dessus de la carte Membres, qui liste trois membres de démonstration avec le propriétaire identifié.",
      "caption": "Invitez par e-mail ou partagez le lien d'invitation, et identifiez le propriétaire avant de retirer l’accès d’un membre.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-09",
      "viewport": [
        948,
        600
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-statistics-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/project-statistics.webp",
      "alt": "Sections Élan, Où en sont les tickets et Contributeurs d’un projet d’environ mille tickets : barres hebdomadaires des tickets créés et terminés, barre des statuts, compteurs de santé et une barre de statuts par personne.",
      "caption": "L’élan compare les quatre dernières semaines aux quatre précédentes ; les tickets en retard et au point mort signalent le travail à regarder.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        906
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-issue-graph",
      "kind": "screenshot",
      "src": "/documentation/fr/project-issue-graph.webp",
      "alt": "Graphe des tickets ouverts regroupés dans des bulles colorées par objectif autour de carrés d’ancrage, avec des flèches grises du parent vers le sous-ticket, des flèches rouges de blocage, des liens « Lié à » en pointillés, des traits gris entre objectifs, la légende, l’interrupteur Inclure les tickets et objectifs fermés et le bouton Agrandir le graphe en haut à droite.",
      "caption": "Survolez un point pour lire son ticket et mettre ses liens en évidence ; sélectionnez-le pour ouvrir le ticket dans le panneau latéral.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        862
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-settings-steps",
    "project-members-steps",
    "project-statistics-steps",
    "project-issue-graph"
  ]
}
---

Un projet rassemble les tickets, les objectifs, les pages et les personnes qui y travaillent. Son unique propriétaire gère les réglages administratifs et les rôles. Les membres travaillent sur son contenu et invitent des personnes, et les lecteurs le suivent ; les uns comme les autres peuvent quitter le projet. Les sections suivantes expliquent comment configurer le projet, choisir qui peut faire quoi, transférer la propriété ou résoudre un problème d’invitation.

## Configurer un projet {#project-settings}

Ouvrez le projet, puis ses réglages. Les réglages du projet appartiennent à son propriétaire. Les membres et les lecteurs, quel que soit leur rôle, ne voient que quatre onglets : **Général**, où ils consultent l’identité et les statistiques du projet, le masquent pour eux-mêmes ou le quittent, **Membres**, qui liste les personnes du projet, et **Code**, où ils choisissent [le dossier du projet sur leurs propres ordinateurs](/docs/code-agent#code-agent-setup). Le quatrième, **Secrets**, contient [les mots de passe, tokens et fichiers du projet](/docs/secrets) : une personne qui n’y a pas accès voit seulement à qui le demander.

L’onglet **Général** s’ouvre sur l’identité du projet : son icône, son nom et sa clé, puis cinq chiffres : **Tickets**, **Membres**, **Objectifs**, **Catégories** et **Créé en**. En tant que propriétaire, vous modifiez l’icône, le nom et la clé là où ils s’affichent ; il n’y a plus de bouton Enregistrer. Sélectionnez l’icône et choisissez **Nouvelle orbe** (proposée seulement tant qu’aucune image ne couvre l’orbe), **Importer une image**, **Importer depuis un site…**, qui demande l’adresse du site et importe son icône quand vous choisissez **Importer**, ou, si une image est définie, **Retirer l’image**, qui demande d’abord une confirmation, car l’image est supprimée. Sélectionnez le nom ou la clé pour les modifier : sur ordinateur, ils deviennent un champ où Entrée ou la sortie du champ enregistre et Échap annule ; sur téléphone, une feuille s’ouvre avec **Enregistrer**. Le nom ne peut pas être vide. La clé est normalisée en majuscules et doit compter 2 à 5 lettres (A–Z) ; sinon une erreur s’affiche et la clé n’est pas enregistrée. Vérifiez les identifiants obtenus après sa modification. L’icône sert seulement à distinguer le projet dans la navigation ; elle ne modifie pas ses membres. Les membres et les lecteurs voient le même en-tête, sans ces commandes.

Sous l’en-tête viennent les statistiques du projet, calculées à partir de ses propres données et visibles par toutes les personnes du projet. **Élan** compare les tickets terminés ces quatre dernières semaines avec les quatre semaines précédentes, indique si le backlog a grossi ou diminué sur cette période et donne le délai médian entre la création et **Terminé** sur les 90 derniers jours ; son graphique montre les tickets créés et terminés chaque semaine sur douze semaines. **Où en sont les tickets** répartit tous les tickets par statut et compte les tickets ouverts en retard, non assignés ou au point mort, c’est-à-dire en cours ou en revue sans aucun changement depuis 14 jours. Quand des pull requests sont liées aux tickets du projet, **Pull requests** indique combien ont été fusionnées, le délai médian de fusion, la part des tickets terminés livrés via une pull request fusionnée et les fusions par semaine. **Contributeurs** liste les personnes qui ont terminé le plus de tickets ces 90 derniers jours et répartit les tickets de chacune par statut : les ouverts tels qu’ils sont, les fermés sur ces 90 jours. **Graphe des tickets** dessine les tickets ouverts liés par une relation ou un parent, colorés selon leur statut, avec des flèches du parent vers le sous-ticket et du ticket bloquant vers le ticket bloqué. Les tickets se regroupent dans une bulle colorée par objectif, autour d’un carré qui représente l’objectif et porte ses propres relations ; un trait gris entre deux objectifs résume les liens entre leurs tickets, qui apparaissent au survol de l’un d’eux. S’il y a beaucoup de tickets, les plus connectés de chaque objectif sont gardés et la bulle indique combien sont masqués. Sélectionnez un ticket pour l’ouvrir dans le panneau latéral, ou le carré d’un objectif pour ouvrir l’objectif ; **Inclure les tickets et objectifs fermés** ajoute le travail terminé. **Agrandir le graphe**, en haut à droite du graphe, l’ouvre en plein écran et y dessine davantage de tickets lorsque la carte en masque : zoomez avec la molette, un pincement ou les boutons, et faites glisser pour vous déplacer. Survolez un ticket pour voir sa carte complète et les identifiants des tickets qui lui sont liés, ou le carré d’un objectif pour voir la carte de l’objectif. Les tickets annulés et les doublons ne comptent jamais comme terminés. Survolez une barre ou placez-y le focus pour lire ses chiffres exacts. Numo et les clients minddy MCP lisent les mêmes chiffres, avec les tickets en retard et au point mort eux-mêmes.

![Sections Élan, Où en sont les tickets et Contributeurs d’un projet d’environ mille tickets : barres hebdomadaires des tickets créés et terminés, barre des statuts, compteurs de santé et une barre de statuts par personne.](/documentation/fr/project-statistics.webp)

![Graphe des tickets ouverts regroupés dans des bulles colorées par objectif autour de carrés d’ancrage, avec des flèches grises du parent vers le sous-ticket, des flèches rouges de blocage, des liens « Lié à » en pointillés, des traits gris entre objectifs, la légende, l’interrupteur Inclure les tickets et objectifs fermés et le bouton Agrandir le graphe en haut à droite.](/documentation/fr/project-issue-graph.webp)

Les autres onglets sont **Catégories**, **Membres**, **Récurrences**, **Smart Fill**, **Retours**, **Git**, **Import**, **Intégrations** et **Partage** ; seul le propriétaire les voit, à l’exception de **Membres**. Consultez le guide correspondant avant d’activer un fournisseur ou du travail automatique. Les préférences du compte, comme la langue de votre interface, restent distinctes de la configuration du projet.

Dans **Catégories**, le propriétaire gère les catégories qui classent les tickets. Choisissez **Nouvelle catégorie** sur la ligne de titre de la carte : une ligne avec une pastille de couleur et un champ de nom apparaît en haut de la liste. Appuyez sur Entrée ou choisissez **Ajouter** pour créer la catégorie ; Échap referme la ligne sans la créer. Sélectionnez la pastille d’une catégorie pour ouvrir la liste des couleurs, où vous pouvez taper le nom d’une couleur pour la trouver ; la couleur choisie s’applique aussitôt (sur téléphone, la liste s’ouvre dans une feuille), ou sélectionnez son nom pour la renommer sur place. Le bouton de suppression demande une confirmation, puis retire la catégorie de tous les tickets. Dès que le projet compte au moins deux catégories, chaque ligne porte une poignée à gauche : faites-la glisser pour monter ou descendre la catégorie. Au clavier, placez le focus sur la poignée, appuyez sur Espace, déplacez la catégorie avec les flèches Haut et Bas, puis appuyez de nouveau sur Espace pour la déposer ; Échap annule. Cet ordre est celui de tous les menus et filtres de catégories, pour tout le projet. Numo et les clients MCP de minddy peuvent aussi le lire et le modifier, par exemple quand vous demandez à Numo de placer une catégorie en premier.


![En-tête du projet avec l’icône et son badge de modification, le nom, la clé et les chiffres Tickets, Membres, Objectifs, Catégories et Créé en.](/documentation/fr/project-general.webp)

### Orienter Smart Fill {#ai-instructions}

L’onglet **Smart Fill** a deux parties, que seul le propriétaire voit et modifie. **Attribution** laisse Smart Fill choisir qui prend un ticket, d’après une règle que vous écrivez pour chaque membre ([comment il choisit](/docs/issues#create-an-issue)). **Consignes de l'IA** contient ce que Smart Fill suit dans ce projet, quel que soit l’auteur du ticket et la façon dont il est créé : le formulaire, Numo, une intégration ou un client MCP.

**Langue de travail** fixe la langue dans laquelle Smart Fill écrit les titres des tickets et les noms des objectifs, quelle que soit la langue de la description. Les retours sont aussi traduits vers elle lorsque le projet n’a pas de langue de l’équipe. **Automatique**, la valeur par défaut, garde chaque titre dans la langue de sa description.

Les consignes sont facultatives : Smart Fill fonctionne sans aucune. Ajoutez-en une lorsque votre équipe, ou l’un de ses membres, a une façon de travailler que l’IA doit suivre. Choisissez **Nouvelle consigne**, puis ce qu’elle concerne : **Titres des tickets**, **Priorité, effort et catégories**, **Objectifs** ou **Attribution**. Écrivez-la simplement, en 500 caractères au plus, par exemple « tout ce qui touche au paiement est au moins en priorité haute », puis choisissez **Enregistrer**. Chacun des quatre sujets reçoit une consigne ; la croix sur sa ligne la retire au prochain **Enregistrer**. La consigne **Attribution** s’ajoute aux règles par membre de la partie précédente sans les remplacer ; avec elle, Smart Fill choisit entre plusieurs membres même si aucun n’a de règle. Une consigne oriente un choix parmi les catégories, les objectifs et les membres existants du projet. Elle ne peut pas en ajouter et ne lève aucune limite d’usage. Vous pouvez aussi demander à Numo de régler la langue ou une consigne ([guide Numo](/docs/numo#project-instructions)).
### Consignes suggérées {#ai-instruction-suggestions}

Une fois par semaine, minddy compte les valeurs posées par Smart Fill que quelqu’un a modifiées à la main dans les sept jours. Lorsque la même propriété a été corrigée sur au moins cinq tickets d’un projet en trente jours, minddy cherche ce que ces corrections ont en commun et, s’il trouve un motif, suggère une consigne au propriétaire. Les modifications faites par Numo, une intégration, un client MCP, une routine ou la synchronisation d’un dépôt ne sont pas comptées.

La suggestion apparaît en haut des **Consignes de l'IA**, dans l’onglet **Smart Fill**, avec la consigne dans un champ que vous pouvez modifier. **Ajouter la consigne** enregistre ce texte comme consigne de son champ ; il reprend déjà ce que le champ disait. **Ignorer** écarte la suggestion. Rien ne change tant que vous n’avez pas choisi. Après une suggestion, minddy n’en fait pas d’autre pour le même champ pendant trente jours, et un projet n’a qu’une suggestion à la fois. La rédaction d’une suggestion utilise l’IA et compte dans la part **Automatisations** du propriétaire ; elle est sautée tant que ce budget est épuisé.

### Suivre les liens partagés du projet {#shared-items}

L’onglet **Partage** réunit ce que le projet montre à l’extérieur ; seul le propriétaire le voit. **Tableau de collaboration** vient en premier. Son interrupteur active une adresse publique pour les [retours](/docs/feedback#publish-a-feedback-board) et pour les liens qui y sont placés ; la carte donne ensuite l’**URL publique**, la ligne **Onglet Retours** et la couleur d’accent. À côté de l’adresse, **Copier le lien** la copie, et **Ouvrir** se trouve dans le menu voisin du bouton. **Ordre des onglets** présente les onglets du tableau dès qu’il y en a plusieurs : faites glisser un onglet pour le déplacer. La ligne **Onglet Retours** indique si le tableau présente les retours. **Paramètres des retours** ouvre l’onglet où le propriétaire les active ou les désactive et règle l’[identité des visiteurs](/docs/feedback#publish-a-feedback-board).

**Éléments partagés** liste chaque page, base de données et vue du projet qui a un lien. Quand le tableau est activé, l’interrupteur **Sur le tableau** d’une ligne place ce lien sur le tableau ou l’en retire ([ce que voient alors les visiteurs](/docs/feedback#feedback-pages-and-views)). Chaque ligne indique l’élément, son type, sa protection (**Mot de passe** ou **Toute personne ayant le lien**) et son accès (**Peut lire**, **Peut commenter** ou **Peut modifier**). **Statistiques** affiche sous la ligne les chiffres du lien sur les 30 derniers jours : **Visites**, **Visiteurs** et **Dernière visite**, ainsi que **Commentaires** et **Invités** si le lien autorise les commentaires ou les modifications, et **Modifications** s’il autorise les modifications. Cliquez de nouveau dessus pour les masquer. Un lien que personne n’a encore ouvert indique **Aucune visite** comme dernière visite. Sur un ordinateur, une petite courbe montre les visites par jour dès que le lien en compte. La vue personnelle d’un autre membre n’y figure pas.

Le nom d’un élément l’ouvre dans le projet. Le menu **Plus d’actions** contient **Ouvrir**, **Copier le lien**, **Modifier** et, sous un séparateur, **Désactiver le lien**. Pour une page ou une base de données, **Modifier** ouvre les réglages du lien, avec ses invités, sans quitter les paramètres du projet ; la ligne d’une vue n’a pas **Modifier**. **Désactiver le lien** demande confirmation, puis arrête le lien immédiatement : ses invités perdent l’accès, et partager de nouveau l’élément crée un nouveau lien. Un lien désactivé reste dans la liste avec ses chiffres, grisé et marqué **Désactivé** ; son menu ne contient plus que **Ouvrir**. Les visites sont comptées par jour, et aucune adresse IP ni aucun navigateur n’est enregistré. Consultez [ce qu’expose une publication](/docs/permissions-and-public-links#publication).

### Masquer un projet pour vous {#hide-project}

Masquez un projet que vous ne suivez plus au quotidien pour le retirer de votre barre latérale et de votre accueil sans le quitter. Dans les réglages généraux du projet, choisissez **Masquer** dans la **Zone sensible**, ou faites un clic droit sur le projet dans la barre latérale et choisissez **Masquer le projet**, puis confirmez. Dans les deux cas, une boîte de dialogue qui nomme le projet demande une confirmation, car il quitte votre navigation ; le réafficher ne demande aucune confirmation. Toute personne du projet peut le masquer, y compris le propriétaire et les lecteurs.

Le masquage ne modifie que votre propre navigation. En dehors du projet lui-même, minddy ne le propose plus, ni ses tickets, objectifs et pages, partout où vous choisissez quelque chose : la palette de commandes, les suggestions de mention après @, le contexte de Numo et le choix du projet à la création d’un ticket, d’un objectif ou d’une routine. Les mentions et liens déjà écrits gardent leur nom et s’ouvrent toujours. Numo le laisse aussi de côté : sauf si vous l’interrogez sur ce projet ou l’ouvrez depuis le projet, Numo ne cite ni le projet ni rien de ce qu’il contient, que ce soit dans ses réponses, son journal ou son travail en arrière-plan. Ses tickets quittent aussi le tableau **Mes tickets** et ses filtres, l’export CSV de tous vos projets et le remplissage automatique de votre cycle ; choisir explicitement le projet dans l’export l’inclut toujours. La préférence est enregistrée sur votre compte : vous la retrouvez après une reconnexion et sur vos autres appareils. Vous conservez votre accès et pouvez toujours ouvrir et modifier le projet depuis un lien direct ou depuis l’onglet **Projets masqués** des **Paramètres du compte**. Les autres membres voient toujours le projet, et ses routines, intégrations et notifications continuent de fonctionner. Ouvrir un projet masqué ne le réaffiche pas dans votre barre latérale.

Pour le retrouver, choisissez **Réafficher** dans **Projets masqués** ou dans les réglages généraux du projet, ou choisissez **Réafficher le projet** dans son menu de la barre latérale. Si la modification ne peut pas être enregistrée, une erreur s’affiche et le projet revient à son état précédent ; réessayez. Contrairement au départ ou à la mise à la corbeille, le masquage ne retire jamais d’accès ni de contenu.

### Quitter ou supprimer {#project-removal}

Un membre ou un lecteur peut choisir **Quitter** dans la zone sensible, ou faire un clic droit sur le projet dans la barre latérale et choisir **Quitter le projet**, pour retirer son propre accès ; une boîte de dialogue qui nomme le projet lui demande d’abord de confirmer. Demandez à une personne du projet de vous inviter de nouveau si vous en avez besoin plus tard. Quitter un projet ne le supprime pas pour les autres. Le propriétaire ne peut pas quitter le projet : [transférez d’abord la propriété](#transfer-ownership) à un membre.

Retirer le projet est une action du propriétaire : dans la zone sensible, choisissez **Déplacer vers la corbeille** à côté de **Déplacer le projet vers la corbeille**. La confirmation nomme le projet et indique que ses tickets, objectifs et retours partent avec lui ; le projet reste restaurable depuis la [corbeille](/fr/documentation/trash-and-recovery) pendant 30 jours, et sa clé est libérée aussitôt. Lisez la confirmation avant de l’utiliser, notamment si le projet contient tickets, pages, fichiers ou intégrations. Si une sauvegarde ordinaire échoue, conservez vos valeurs, lisez l’erreur et actualisez le projet avant de réessayer. Ne répétez pas une action destructive dont le premier résultat est incertain.

Le propriétaire peut aussi faire un clic droit sur le projet dans la barre latérale et choisir **Déplacer vers la corbeille**. La même confirmation apparaît, et seul le projet sur lequel vous avez cliqué est concerné.

## Inviter des personnes dans un projet {#project-members}

Le propriétaire et les membres invitent des personnes dans **Paramètres du projet** → **Membres**, ou depuis le bouton **Partager** dans l’en-tête de n’importe quel écran du projet ([panneau Partager](#share-panel)) ; les lecteurs ne peuvent pas inviter. Dans la carte **Inviter des personnes**, cherchez un nom ou saisissez l’e-mail que la personne utilise sur cette instance. Pendant la saisie, **De vos projets** propose les personnes qui ont déjà rejoint l’un de vos autres projets, comme propriétaire, membre ou lecteur, avec un e-mail vérifié ; une personne seulement invitée n’est jamais proposée, pas plus que les membres actuels et les invitations en attente. Elles apparaissent dans un menu sous le champ : choisissez une personne, ou déplacez-vous avec les flèches haut et bas puis appuyez sur Entrée, pour la placer dans le champ avec son avatar et son nom. Toute autre personne est invitée par e-mail. Pour inviter plusieurs personnes d’un coup, saisissez leurs adresses séparées par des virgules : chacune reçoit sa propre invitation, et une adresse refusée reste dans le champ. Choisissez ensuite son rôle, puis **Inviter**. Une personne choisie parmi vos projets est invitée par son compte : minddy vérifie de nouveau qu’elle a rejoint l’un de vos projets et refuse sinon avec « Cette personne ne fait pas partie de vos projets. » L’invitation figure dans la carte **Invitations en attente** jusqu’à son acceptation ; les membres actuels sont listés dans la carte **Membres**, dont le titre indique leur nombre. Votre propre ligne indique **Vous**. Choisissez **Membre** pour une personne qui travaille sur le projet, ou **Lecteur** pour une personne qui se contente de le suivre. Pour un lecteur, activez **Peut commenter** s’il doit participer aux discussions. Un membre invite lui aussi en tant que **Membre** ou **Lecteur**, et l’invitation compte dans la limite de l’offre du propriétaire comme toute autre. Tant que l’invitation est en attente, le propriétaire peut modifier son rôle et l’option de commentaire. Chaque ligne en attente indique la date d’envoi et la date d’expiration, 30 jours plus tard. **Renvoyer l'invitation** envoie de nouveau l’e-mail et repousse l’expiration à 30 jours à partir de maintenant ; le propriétaire peut renvoyer ou annuler toute invitation, un membre seulement celles qu’il a envoyées. Sur une instance sans e-mail applicatif, rien n’est envoyé par e-mail : la carte **Inviter des personnes** le dit, les personnes qui ont un compte trouvent l’invitation dans l’**Inbox**, les autres ont besoin du [lien d’invitation](#invite-link), et **Prolonger l'invitation** remplace **Renvoyer l'invitation** pour repousser son expiration. La même adresse sur une autre instance ne donne pas accès ici.

La personne invitée reçoit un e-mail dont le lien ouvre minddy. Si elle n’est pas connectée, elle arrive sur l’écran de connexion, où une carte affiche l’icône du projet, la personne qui l’a invitée et l’adresse avec laquelle se connecter. Sans compte, elle s’inscrit avec l’adresse invitée et la confirme. Connectée avec cette adresse, la page nomme le projet avec un bouton **Rejoindre**, qui accepte l’invitation et ouvre le projet. Si elle est connectée avec une autre adresse, la page indique à quelle adresse l’invitation est destinée et propose de se déconnecter. Elle peut aussi répondre depuis Inbox, ou depuis la ligne en haut de l’**Accueil** : **Rejoindre** ouvre le projet, **Refuser** décline l’invitation. La personne qui a envoyé l’invitation reçoit une notification dans Inbox quand celle-ci est acceptée ou refusée. Le dialogue de premier démarrage aide à transmettre son e-mail à une personne du projet ; il ne permet pas de rejoindre un projet sans invitation.

Lors de sa première visite, une personne qui a rejoint le projet trouve une carte de bienvenue sur son tableau, pendant les 14 jours qui suivent son arrivée. La carte nomme la personne qui l’a invitée quand il y a quelqu’un à nommer, indique ce que permet son rôle et propose **Lire les pages** et **Demander à Numo par où commencer**. Fermez-la avec sa croix : elle ne revient pas.

Une invitation en attente est enregistrée, ce qui ne garantit pas que son e-mail a été remis.

### Inviter avec un lien {#invite-link}

La section **Lien d'invitation** se trouve entre le formulaire d’invitation et la liste des membres, pour le propriétaire et les membres. Copiez le lien et envoyez-le par le canal de votre choix : toute personne qui l’ouvre et se connecte peut rejoindre le projet. Elle voit **Rejoindre {project}** avec le rôle qu’elle obtiendra, et choisit de rejoindre le projet ; rien ne se passe avant ce choix. Si une invitation par e-mail l’attend encore, elle rejoint avec celui des deux rôles qui donne le plus d’accès, et la personne qui a envoyé l’invitation est prévenue qu’elle a été acceptée. Une personne non connectée arrive sur l’écran de connexion, où une carte affiche l’icône du projet et **Vous êtes invité à rejoindre {project}**. Une personne sans compte s’inscrit d’abord, et le lien patiente pendant la confirmation de son e-mail. Rejoindre par le lien compte dans la limite d’invités du propriétaire ; quand la limite est atteinte, la page indique que le projet est complet au lieu de faire rejoindre la personne.

**Rejoint en tant que** fixe le rôle que donne le lien, **Membre** par défaut ou **Lecteur** ; pour un lecteur, **Peut commenter** décide s’il peut commenter. Le changement s’applique aux prochaines personnes qui rejoignent le projet, pas à celles qui y sont déjà. Le lien n’expire pas. S’il parvient aux mauvaises personnes, ouvrez le menu à côté de lui et choisissez **Réinitialiser le lien** : après une confirmation, l’ancien lien cesse de fonctionner et un nouveau le remplace aussitôt. Les personnes qui ont déjà rejoint le projet y restent.


![Carte « Inviter des personnes » au-dessus de la carte Membres, qui liste trois membres de démonstration avec le propriétaire identifié.](/documentation/fr/project-members.webp)

### Inviter et gérer les membres depuis n’importe quel écran du projet {#share-panel}

La première fois qu’une personne autorisée à inviter ouvre un projet où elle est encore seule, un court tutoriel désigne le bouton **Partager**. Chaque écran d’un projet a un bouton **Partager** dans son en-tête : le tableau, le triage, un objectif, une page ou une base de données, une demande de retour. C’est un bouton à icône, nommé **Partager** dans son infobulle, placé juste avant le menu de l’écran quand il y en a un. Les écrans qui couvrent plusieurs projets, comme **Accueil**, **Mes tickets** ou **Inbox**, ne l’ont pas. **Partager** ouvre un panneau latéral dont le titre est **Partager** suivi du projet ; sur téléphone, le panneau monte depuis le bas de l’écran. Il contient la même gestion des membres que **Paramètres du projet** → **Membres**. En tant que propriétaire ou membre, vous y trouvez **Inviter dans le projet**, avec le même champ, les mêmes suggestions **De vos projets**, le choix du rôle et le bouton **Inviter**, puis le [**Lien d'invitation**](#invite-link). Viennent ensuite la liste **Membres**, où le propriétaire modifie un rôle ou retire une personne, et **Invitations en attente**, où chaque ligne contient l’adresse, son rôle, ses dates et les boutons qui renvoient ou annulent l’invitation. Quand votre plan limite les invités, leur nombre figure à côté du titre **Membres** sous la forme de deux nombres, par exemple « 2 sur 3 » ; survolez-les pour lire la phrase complète. Une fois la limite atteinte, une phrase sous le formulaire d’invitation l’indique, avec le lien **Voir les offres**. Un lecteur ne voit que la liste des membres. En tant que propriétaire ou membre, vous pouvez aussi ouvrir ce panneau en choisissant **Inviter dans le projet** dans la palette de commandes lorsque vous êtes dans un projet, ou en faisant un clic droit sur le projet dans la barre latérale.

Dans ce panneau, une pastille sur l’avatar de chaque membre indique si la personne a le projet ouvert en ce moment : verte si c’est le cas (**En ligne**), grise sinon (**Hors ligne**). Les personnes en ligne figurent en premier. L’onglet **Membres** des paramètres n’affiche pas de pastille. À côté de **Partager**, l’en-tête affiche les avatars des autres membres qui ont le projet ouvert : jusqu’à trois, puis le nombre des autres ; sur téléphone, un avatar et ce nombre. Aucun avatar n’apparaît quand vous êtes seul dans le projet, et un onglet de navigateur masqué ne compte pas comme ouvert. Sur une page, l’en-tête affiche à la place les personnes présentes sur cette page ; les avatars du projet n’y sont donc pas répétés.

Quand l’écran affiche un élément qui peut être partagé par lien, le panneau a deux onglets et s’ouvre toujours sur le premier. C’est le cas d’une vue du tableau du projet qui peut être partagée, et d’une page ou d’une base de données quand vous êtes propriétaire ou Membre. Le premier onglet porte le nom du projet et contient la gestion des membres décrite plus haut. Le second porte le nom de la vue, de la page ou de la base de données affichée. Sous le titre **Partager uniquement cette vue**, **Partager uniquement cette page** ou **Partager uniquement cette base de données**, il indique que le lien ouvre cet élément sans compte et que le reste du projet reste privé. Tant que cet élément n’a pas de lien, le seul bouton de l’onglet, **Partager la vue** ou **Partager la page**, ouvre le partage par lien de cette [vue](/docs/views#share-a-view) ou de cette [page](/docs/pages#publish-a-page). Dès qu’un lien existe, l’onglet le dit (**Cette vue est partagée par lien**, ou l’équivalent pour une page ou une base de données), précise qui peut l’ouvrir et affiche le lien avec **Copier le lien** ; **Gérer le lien** ouvre ce même partage, où vous le modifiez ou l’arrêtez. Le triage, les objectifs et les retours n’ont pas d’onglets. Un invité arrivé par un lien de partage ne voit ni le bouton **Partager** ni les avatars.

### Rôles de propriétaire, de membre et de lecteur {#member-permissions}

| Rôle | Accès au projet |
| --- | --- |
| Propriétaire | Un seul par projet. Tout ce que peut faire un membre, plus les réglages du projet, les rôles, toutes les invitations en attente, les intégrations, la liaison Git, les routines, le transfert de propriété et la suppression du projet. |
| Membre | Tout le travail sur le contenu : tickets, plans, objectifs, retours, pages et bases de données, commentaires, fichiers, vues partagées et liens de partage, actions Git et pull requests, Numo et MCP. Invite des personnes par e-mail ou avec le lien d’invitation, et renvoie ou annule les invitations qu’il a envoyées. Peut quitter le projet. |
| Lecteur | Lit le contenu, les membres et les routines du projet. Peut masquer le projet, apparaître parmi les personnes qui consultent une page, utiliser ses vues personnelles et ses notifications, et quitter le projet. Ne peut pas modifier le contenu, recevoir une assignation, être responsable d’un objectif ni créer de liens de partage, et ne voit ni les intégrations ni les jetons de partage et de board. |
| Lecteur avec **Peut commenter** | L’accès d’un lecteur, plus les commentaires sur les tickets, les objectifs, les fils de discussion internes des retours et les pages : réponses, mentions, fichiers joints à ses propres commentaires, modification ou suppression de ses propres commentaires. Les réponses publiques sur le board de retours ainsi que les commentaires et réactions sur les pull requests restent indisponibles. |
| Visiteur d’un lien public | Contenu explicitement partagé par ce lien, sans adhésion au projet. Sur un lien protégé par mot de passe vers une page ou une base de données qui l’autorise, un visiteur qui donne un nom peut commenter ou modifier en tant qu’[invité de ce lien](/docs/pages#page-guests). |

Les lecteurs comptent comme les membres dans la limite d’invités par projet de l’offre, tout comme les invitations en attente. Il n’y a pas de facturation par siège. Les invités d’un lien de partage ne sont pas des membres et ne comptent pas dans cette limite.

Examinez la liste avant de retirer un membre. La ligne du propriétaire ne propose pas de retrait ; seul un [transfert](#transfer-ownership) change le propriétaire. Le propriétaire, ou le membre qui l’a envoyée, peut annuler une invitation en attente avant son acceptation, après confirmation dans une boîte de dialogue qui nomme l’adresse invitée ; le lien reçu par e-mail cesse alors de fonctionner, et la personne pourra être invitée à nouveau plus tard. L’état en attente ne révèle pas si l’adresse possède déjà un compte. Le retrait arrête l’accès lié à l’adhésion ; il ne rappelle pas les exports, captures ou copies déjà reçus. Les liens de partage du projet restent ouverts eux aussi : [changez leur mot de passe ou désactivez-les](/docs/permissions-and-public-links#revocation) si la personne les connaît. Les identifiants Git, IA et MCP restent personnels et ne sont pas transférés par un simple changement de propriétaire.

### Changer le rôle d’un membre {#change-role}

En tant que propriétaire, ouvrez **Paramètres du projet** → **Membres** et choisissez le nouveau rôle de la personne : **Membre** ou **Lecteur**. Pour un lecteur, choisissez si **Peut commenter** est activé. Cette option est désactivée par défaut et se désactive chaque fois qu’une personne devient lecteur : vérifiez-la donc après avoir fait passer un membre en Lecteur. Votre propre rôle de propriétaire ne change que par un transfert.

Faire passer un membre en Lecteur retire aussi son assignation de ses tickets ouverts et lui retire la responsabilité de ses objectifs, ce qui sort ces tickets de son cycle personnel. Réassignez ce travail s’il doit se poursuivre.

Un changement de rôle s’applique à la prochaine requête de la personne, dans l’application, dans Numo et via MCP. Le contenu qu’elle a déjà chargé ou téléchargé n’est pas rappelé, et un lien de fichier signé qu’elle a déjà ouvert peut rester valide quelques minutes.

### Invitation ou accès absent {#invitation-recovery}

Comparez l’adresse invitée avec le compte connecté et vérifiez l’URL de l’instance. Demandez à la personne qui vous a invité de contrôler les invitations en attente, ou de vous envoyer le lien d’invitation du projet, plutôt que de créer plusieurs comptes. Un lien d’invitation qui ne fonctionne plus a été réinitialisé : demandez le lien actuel à une personne du projet. Si votre rôle change pendant une session, rechargez la destination et vérifiez votre rôle avant de réessayer une modification. Un lecteur qui doit modifier du contenu demande au propriétaire de le faire passer en Membre. Ne partagez pas la session d’une autre personne pour contourner un refus d’accès.

## Transférer la propriété {#transfer-ownership}

Un projet a exactement un propriétaire. Pour le céder, ouvrez **Paramètres du projet** → **Membres** en tant que propriétaire, choisissez **Transférer la propriété du projet** pour un membre existant et confirmez. Seul un Membre peut recevoir la propriété : invitez d’abord la personne ou faites passer un lecteur en Membre. Après le transfert, vous restez dans le projet en tant que Membre.

### Ce qui change avec la propriété {#transfer-effects}

- Vos routines dans ce projet sont mises en pause et ne peuvent plus lancer de nouveau travail. Le nouveau propriétaire crée les routines qui doivent continuer, sur son propre budget.
- Les limites de l’offre en tickets et en invités par projet, le stockage et l’IA de fond comme l’attribution automatique et la relecture des retours reposent désormais sur l’offre et le budget du nouveau propriétaire. Les tickets et les membres existants sont conservés.
- Les abonnements, les moyens de paiement ainsi que les clés et connexions personnelles restent attachés à chaque compte.
- Les invitations en attente restent valides.
- Le nouveau propriétaire a accès aux [secrets](/docs/secrets#secret-access) du projet. Vous perdez le vôtre jusqu’à ce qu’il vous le rende.

Le transfert échoue sans rien modifier si le stockage du nouveau propriétaire ne peut pas accueillir les fichiers du projet, ou s’il possède déjà un projet avec la même clé. Libérez de l’espace ou changez la clé du projet, puis réessayez.
