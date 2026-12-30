---
{
  "id": "navigation",
  "locale": "fr",
  "title": "Navigation et recherche",
  "shareHighlights": [
    {
      "text": "Navigation",
      "tone": "sky",
      "icon": "compass"
    }
  ],
  "summary": "Parcourez votre travail personnel et les projets, utilisez les onglets et les panneaux, et retrouvez les éléments accessibles avec la recherche et les raccourcis clavier.",
  "topic": "Premiers pas",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S04",
    "W15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 43,
  "sourceRevision": 43,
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
      "app/(app)/home/page.tsx",
      "lib/home-work.ts",
      "lib/home-places.ts",
      "components/home/home-newcomer.tsx",
      "components/home/home-assignment-rules-notice.tsx",
      "components/changelog/whats-new-band.tsx",
      "lib/whats-new-announcement.ts",
      "components/app-sidebar.tsx",
      "lib/use-documentation-href.ts",
      "components/secondary-sidebar.tsx",
      "content/knowledge/agents-and-mcp.md",
      "content/knowledge/productivity.md",
      "components/command-palette.tsx",
      "components/keyboard-cheatsheet.tsx",
      "components/issue-field-shortcuts.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/project-context-actions.tsx",
      "lib/sidebar-context-actions.ts",
      "components/routines/routines-panel.tsx",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/use-hidden-projects.ts",
      "lib/project-order.ts",
      "lib/issue-semantic-query.ts",
      "lib/use-semantic-issue-search.ts",
      "lib/server/issue-semantic-search.ts",
      "app/api/issues/semantic-search/route.ts",
      "lib/use-semantic-mentions.ts",
      "lib/issue-search-order.ts",
      "lib/command-palette/search/engine.ts",
      "lib/command-palette/search/usage.ts",
      "lib/command-palette/views/SearchView.tsx",
      "components/app-tab-strip.tsx",
      "lib/app-tab-indicators.ts",
      "lib/settings-sections.ts",
      "lib/settings-section-focus.ts",
      "components/settings-shell.tsx",
      "components/settings/account-smart-fill-section.tsx",
      "components/objective-relations-section.tsx",
      "components/create-issue-dialog.tsx",
      "components/app-shell-chrome.tsx",
      "components/editor/find-bar.tsx",
      "lib/keyboard/find-shortcut.ts",
      "lib/palette-visits.ts",
      "lib/palette-workspace-groups.ts",
      "components/inbox-content.tsx",
      "lib/inbox-launcher.ts",
      "lib/palette-picker.ts",
      "components/palette-picker-rows.tsx",
      "components/mobile-navigation.tsx",
      "components/mobile-sidebar-reveal.tsx",
      "components/mobile-nav-actions.tsx",
      "lib/keyboard/typeahead.ts",
      "components/app-shell.tsx",
      "lib/keyboard-modality.ts",
      "lib/keyboard/hover-keys.ts",
      "components/usage-indicator.tsx",
      "components/project-nav-model.tsx",
      "components/app-rail.tsx",
      "components/secondary-sidebar-dock.tsx",
      "components/app-shell-palette-commands.tsx",
      "lib/assistant-panel-context.tsx",
      "components/issue-card.tsx",
      "components/agent/build-actions.tsx",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/rail-context-actions.tsx",
      "lib/visited-places.ts",
      "lib/use-bulk-selection-actions.ts"
    ]
  },
  "review": {
    "revision": 43,
    "fact": "agent:claude-code (Home quick access: #home rewritten for Quick access and Needs your attention; checked against app/(app)/home/page.tsx, lib/home-places.ts, lib/visited-places.ts, lib/home-work.ts and components/home/home-panel.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (Home cards: #home says that the cards form a list on a phone; checked against app/(app)/home/page.tsx and components/home/home-resume-card.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (MIN-1417: how the command palette ranks results, what its Recent rows list, and issue order split between the palette and the other searches; checked against lib/command-palette/search/engine.ts, lib/command-palette/search/usage.ts, lib/palette-visits.ts, lib/command-palette/views/SearchView.tsx, components/command-palette.tsx and lib/issue-search-order.ts; run against the preview demo account; search figure recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: the phone's bottom bar and its sidebar on the left; checked against components/mobile-navigation.tsx, components/mobile-sidebar-reveal.tsx and components/app-sidebar.tsx; run on a phone viewport against the preview demo account; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1370: the line on Home about missing assignment rules; checked against components/home/home-assignment-rules-notice.tsx and lib/server/smart-assign.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: Home's cards and board card, the rail's right-click menu, shortcuts on a selection and from text fields; checked against lib/home-resume.ts, lib/last-board.ts, components/app-rail.tsx, lib/use-bulk-selection-actions.ts and lib/keyboard/keyboard-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1358: a pull request opens in a side panel with Expand, like a page; checked against components/global-pull-request-panel.tsx and lib/pull-request-panel-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: new section #home on Home, its first steps and the release band; checked against app/(app)/home/page.tsx, lib/home-resume.ts, components/home/home-newcomer.tsx and lib/whats-new-announcement.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (December UI & UX refinements: opening Code review or Agents returns to the tab that shows it; checked against lib/app-tabs-session.ts); agent:claude-code (MIN-1300: the shimmer and dot of the Agents icon in the rail and the dot of its tab; checked against components/app-rail.tsx, lib/app-tab-indicators.ts and lib/code-agent/code-activity.ts and the locale's catalog; no figure shows it); agent:claude-code (UI & UX refinements: #tabs says which tab a pull request or a conversation opens in; the shortcuts gain Shift+@, the two keys of the pull request page and typing on the Agents page; checked against lib/app-tabs-session.ts, lib/ask-numo-context.tsx, components/agent/use-build-shortcuts.ts and components/code-agent/agents-page.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/app-rail.tsx and components/app-shell-chrome.tsx and messages/fr.json); agent:claude-code (MIN-1234: #tabs says an Agents tab takes the open conversation's title; checked against components/app-tab-strip.tsx and lib/use-app-tab-metadata.ts); agent:claude-code (MIN-1234: the rail passage lists **Agents** after **Code review**, and #search-and-shortcuts adds G then C; checked against components/app-rail.tsx, lib/keyboard/shortcuts.ts and messages/fr.json; the figure shows the project sidebar and is unchanged); agent:claude-code (UI refinements branch: fr text updated from the English revision 30: Shift+P and Shift+A on a hovered card, G then A and G then J with the palette's Agent de code entry, and Quitter le projet in a project row's right-click menu; facts as reviewed in en; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-866 on a self-hosted instance the Documentation command, the Help menu and the manual links in settings open the official manual on www.minddy.app in a new tab, relative on Cloud; checked against lib/documentation-core.mjs documentationHref, lib/use-documentation-href.ts, components/app-sidebar.tsx, components/app-shell-palette-commands.tsx and components/git/git-availability.tsx; no figure shows these links, none recaptured); agent:claude-code (MIN-1100 routines moved from the Home level into each project's sidebar, with New routine on that row for the owner; checked against components/project-nav-model.tsx, components/app-shell-chrome.tsx and components/project-context-actions.tsx; not walked through in a browser; no figure shows the Routines row, existing figures kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 phone bottom bar (menu, search, inbox, Numo, New) and navigation sheet: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-907 phone menu sheet: the account, the AI usage percentage and What's new head the sheet on the close button's row, followed by the New issue button and the destinations; checked against components/app-sidebar.tsx SidebarFrame and SidebarFooter, components/mobile-navigation.tsx, components/usage-indicator.tsx and messages/*.json; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-959 flat phone navigation sheet: one level, a project picker over that project's sections as tiles, no project list, the page's own list in a second tab that the sheet opens on, checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx and in a phone viewport; no figure shows the sheet, none recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; 1 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-1022 phone navigation sheet: a Go to destination with its own list keeps the sheet open and turns it to that list, any other destination closes it, and Show pages on the empty Pages screen opens the sheet on the list of pages; checked against components/mobile-navigation.tsx, components/pages/pages-home.tsx and messages/*.json; no browser walkthrough; no figure shows the sheet, none recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr Home quick access passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (fr Home cards sentence self-written in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (fr MIN-1417 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (fr MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (fr MIN-1370 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1300 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1234 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI refinements passages translated from en revision 30, formal register and glossary, labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-866 sentence on the official manual for self-hosted instances, translated from the English revision with the locale glossary and register, catalog labels checked; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-907 phone bottom bar passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-907 phone menu sheet sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-959 phone menu passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1022 phone menu sentences, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "views",
    "applications"
  ],
  "aliases": [
    "productivity",
    "search-and-shortcuts"
  ],
  "tags": [
    "Retrouver votre travail et changer de projet",
    "Retrouver le travail et agir au clavier"
  ],
  "figures": [
    {
      "id": "navigation-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/work-navigation.webp",
      "alt": "Navigation du projet à côté du tableau de tickets de démonstration.",
      "caption": "La barre du projet donne accès aux tickets, objectifs, pages et arrivées en triage.",
      "revision": 43,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1440,
        1080
      ],
      "theme": "light",
      "padding": 0,
      "deviceScaleFactor": 2
    },
    {
      "id": "search-and-shortcuts-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/work-search.webp",
      "alt": "Résultats de recherche pour l’identifiant d’un ticket de démonstration.",
      "caption": "La palette retrouve le ticket par identifiant avec les pages du projet ; ouvrir un résultat conserve ses règles d’accès.",
      "revision": 43,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        788,
        264
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "navigation-steps",
    "search-and-shortcuts-steps"
  ]
}
---

La navigation permet de choisir votre travail personnel ou un projet ; la palette de commandes retrouve un ticket ou une action précise. Les panneaux, la navigation mobile et les onglets desktop donnent accès à ce travail selon votre appareil. Vérifiez le projet et l’instance sélectionnés avant une modification.

## Retrouver votre travail et changer de projet {#navigation}

La navigation principale donne accès au travail personnel et aux projets. Sélectionnez un projet pour consulter ses tickets et ses destinations secondaires : triage, objectifs, pages, routines et réglages du projet. La ligne de retour remonte d’un niveau de navigation ; elle peut modifier la barre latérale tout en laissant la page principale ouverte. Sur ordinateur, les pages secondaires d’un projet affichent son nom à côté de la ligne de retour : choisissez-y un autre projet pour ouvrir la même page dans celui-ci, par exemple ses objectifs ou ses retours. Commande/Ctrl+Maj+P ouvre cette liste, où la saisie filtre les projets par nom ; c’est le même raccourci que **Créer dans** à la création d’un ticket ou d’un objectif. Choisissez une destination pour y naviguer. Dans une liste comme le triage, les objectifs, les retours, la revue de code ou les routines, le champ de filtre en haut de la barre latérale cherche dans tous les éléments, quels que soient les filtres qui restreignent la liste ; son texte indicatif en donne le total.

Sur un ordinateur, une colonne d’icônes longe le bord gauche de la fenêtre. Son bouton du haut masque ou affiche la barre latérale (Commande+B sur macOS, Ctrl+B sur Windows/Linux) ; suivent **Accueil**, **Inbox**, **Code review**, **Agents** et **Rechercher**, puis, en bas, **Aide**, un anneau qui montre ce qui reste de votre budget d’IA lorsque minddy fournit votre IA, et le menu de votre compte. La barre latérale, à côté, dans la page, liste **Accueil**, **Mes tickets** puis, sous **Projets**, vos projets. Barre latérale masquée, la page occupe toute la largeur ; posez le pointeur sur la colonne d’icônes pour afficher la barre latérale par-dessus la page, jusqu’à ce que le pointeur quitte l’une et l’autre.

Sur ordinateur, faites glisser un projet vers le haut ou vers le bas de la navigation principale pour classer vos projets dans l’ordre voulu, ou placez le focus sur sa ligne et appuyez sur Alt+Maj+Flèche haut ou bas. Cet ordre n’appartient qu’à vous et suit votre compte sur tous vos appareils ; la liste de projets à côté de la ligne de retour l’utilise aussi. Un projet que vous rejoignez plus tard s’ajoute à la fin.

Les compteurs et les alertes vous suivent d’un niveau à l’autre. **Accueil**, dans la colonne d’icônes, et le contrôle qui y ramène affichent le total à trier dans les projets que liste l’**Accueil**, projet courant compris, ainsi qu’une alerte quand il manque des règles d’attribution à l’un de vos projets. Une ligne de retour affiche le compteur du niveau vers lequel elle remonte en pastille sur sa flèche, en orange tant que cette alerte s’applique. Dans un projet, **Triage** et **Retours** gardent les compteurs propres à ce projet. Dans la colonne d’icônes, un reflet parcourt **Agents** tant qu’un de vos agents de code travaille, puis un point y reste jusqu’à ce que vous ouvriez la conversation : bleu quand elle est terminée, orange quand l’agent attend votre réponse. Les onglets de l’app de bureau portent le même badge que leur entrée de la colonne d’icônes ou de la barre latérale : l’alerte sur l’**Accueil**, le point sur **Agents** et les compteurs sur **Inbox**, **Code review**, ainsi que **Triage** et **Retours** d’un projet, mis à jour même quand l’onglet est en arrière-plan.

Les cycles personnels et le tableau **Mes tickets** couvrent les projets accessibles à votre compte. Les objectifs, les pages et les retours appartiennent à un projet précis. Vérifiez le projet actif avant de créer du travail ou de modifier ses réglages.

![Navigation du projet à côté du tableau de tickets de démonstration.](/documentation/fr/work-navigation.webp)

### Reprendre votre travail depuis l’Accueil {#home}

L’**Accueil** s’ouvre sur les endroits où vous revenez. Sous la salutation, **Accès rapide** en montre jusqu’à six : les tableaux, les pages, les bases de données, les objectifs et les écrans de projet que vous consultez le plus, comme **Triage** ou **Retours**. Une visite compte de moins en moins au fil des semaines : la liste suit ce sur quoi vous travaillez en ce moment. Tant qu’il reste de la place, les dernières pages que vous avez modifiées et les tableaux de vos projets la complètent ; c’est aussi ce que vous trouvez sur un nouvel appareil, car vos visites restent sur l’appareil où vous les avez faites et sont effacées à la déconnexion. **Code review** et **Agents** sont toujours dans la barre d’icônes : ils ne rejoignent les tuiles que si vous les ouvrez souvent. Sur un téléphone, les tuiles vont par deux. Dans une application à onglets, une tuile s’ouvre dans l’onglet qui l’affiche déjà, ou dans un nouveau : l’**Accueil** reste ouvert. Si vous utilisez les cycles, la ligne à côté de la salutation indique où en est le cycle en cours et l’ouvre.

**À traiter** liste ensuite jusqu’à cinq choses qui vous attendent : la question d’un agent de code, une conversation terminée ou arrêtée sur une erreur depuis votre dernière visite, une relecture qui demande des changements sur votre pull request, et au plus trois de vos tickets dont l’échéance est proche ou dépassée. Un même travail n’apparaît qu’une fois : la conversation d’un agent représente son ticket et sa pull request. Le panneau disparaît quand rien ne vous attend.

En dessous, **Code review** liste les relectures qu’on vous demande et vos pull requests prêtes à fusionner, et **Inbox** vos notifications non lues, trois au plus dans chaque panneau ; **Tout voir** ouvre la liste complète. Une invitation à un projet s’affiche au-dessus de votre travail, avec **Rejoindre** et **Refuser**. Si Smart Fill assigne les tickets d’un projet dont vous êtes propriétaire alors qu’un membre n’a pas de règle d’attribution, une ligne au-dessus de votre travail nomme le projet ; **Ajouter des règles** ouvre ses paramètres **Smart Fill**. Les projets que vous avez masqués n’apparaissent pas. Aucun modèle d’IA n’écrit cette page : elle fonctionne de la même façon sans IA.

Un nouveau compte trouve à la place ses premiers pas sur l’**Accueil**, même s’il a passé l’onboarding : créer un projet ou en rejoindre un, puis créer un premier ticket ou importer les siens. Les cartes en dessous présentent ce que votre compte peut aussi utiliser, comme les pages, les agents de code et Numo.

Pendant les sept jours qui suivent la sortie d’une version de minddy dont les nouveautés sont illustrées, un bandeau lavande en bas de l’**Accueil** l’annonce. **Voir les nouveautés** ouvre le journal des nouveautés. Dès que vous l’avez ouvert depuis le bandeau, ou que vous avez fermé le bandeau avec sa croix, il ne revient plus pour cette version, sur aucun de vos appareils.

### Agir depuis une ligne de la barre latérale {#sidebar-menus}

Faites un clic droit sur une ligne de la barre latérale pour agir sur ce qu’elle représente sans l’ouvrir d’abord. Les lignes de lien proposent aussi **Ouvrir dans un nouvel onglet** et **Copier le lien**, tout comme **Accueil**, **Inbox**, **Code review** et **Agents** dans la barre d’icônes. Une action qui place un élément dans la corbeille vient toujours en dernier, après un séparateur.

- Dans la barre d’icônes, **Accueil** propose **Nouveau ticket**, **Nouveau projet** et **Mes tickets** ; **Inbox** propose **Tout marquer comme lu** et **Paramètres de l'inbox** ; **Code review** propose **Paramètres Git** ; **Agents** propose **Nouvelle conversation** et **Paramètres de l'agent de code**.
- La ligne **Mes tickets** propose **Nouveau ticket**, et la ligne **Routines** d’un projet propose **Nouvelle routine** si vous en êtes propriétaire.
- Une ligne de projet, ou le nom du projet en haut de son panneau, propose **Nouveau** (un ticket, un objectif ou une page dans ce projet) et **Paramètres du projet**. Le propriétaire du projet voit aussi **Déplacer vers la corbeille**, qui demande la même confirmation que les paramètres du projet ; un membre ou un lecteur voit plutôt **Quitter le projet**, qui vous demande confirmation avant de retirer votre accès ([quitter un projet](/docs/projects#project-removal)). Le même menu propose aussi **Masquer le projet**, ou **Réafficher le projet** pour un projet que vous avez masqué ; voir [Masquer un projet pour vous](/docs/projects#hide-project).
- Un onglet de projet propose sa propre création : **Nouveau ticket** sur Tickets, **Nouvel objectif** sur Objectifs, **Nouvelle page** sur Pages et **Nouveau retour** sur Retours, qui ouvre le formulaire de retour interne.
- Une ligne de triage propose **Accepter**, **Refuser** et **Marquer comme doublon…**, qui demandent la même confirmation ou le même sélecteur que le panneau de triage, puis **Priorité**, **Effort**, **Assigné**, **Catégories** et **Objectif**, la copie de son identifiant et **Déplacer vers la corbeille**. Un lecteur ne peut que copier l’identifiant. Voir [Examiner le travail entrant dans le triage](/docs/issues#triage-incoming-work).
- Une ligne d’objectif propose **Statut**, **Responsable** et **Couleur**, **Nouveau ticket** dans cet objectif, **Voir les tickets** sur le tableau du projet et **Déplacer vers la corbeille**. Un lecteur ne voit que **Voir les tickets**.
- Une ligne de retour propose **Statut**, sauf si un ticket lié le détermine, **Objectif**, **Catégories**, **Visibilité** lorsque le tableau public est activé, **Publier** tant que la revue par l’IA la retient, **Lier à un ticket existant**, **Fusionner dans…** lorsqu’une autre demande peut l’accueillir, et **Déplacer vers la corbeille**. Les propriétés se modifient depuis la ligne ; les autres actions ouvrent la demande et demandent la même confirmation que son panneau.
- Une ligne de routine propose **Ouvrir la dernière exécution** et, pour le propriétaire du projet, **Lancer maintenant**, **Mettre en pause** ou **Réactiver**, **Modifier** et **Déplacer vers la corbeille**. Voir [Gérer et vérifier les exécutions](/fr/documentation/scheduled-routines#runs).
- Une ligne de pull request propose les changements que son état actuel autorise, **Fusionner** lorsqu’elle est prête, et des actions de correction lorsqu’un problème la bloque. Voir [Revue et fusion](/fr/documentation/code-work#decision).

L’action s’applique à la ligne sur laquelle vous avez cliqué, même lorsqu’un autre projet ou élément est ouvert.

### Panneaux et navigation mobile {#panels}

Un ticket s’ouvre dans un panneau de détail qui laisse le tableau sous-jacent disponible. Une page ou une [pull request](/fr/documentation/code-work#review-pull-requests) ouverte depuis une mention ou un lien s’affiche de la même façon, dans un panneau latéral avec **Agrandir** pour atteindre la page entière. Le bouton flottant Numo ouvre le panneau commun de conversations. La boîte de réception est un volet de navigation avec notifications et invitations. Les anciens liens vers des pages dédiées Numo ou Inbox renvoient vers les accès actuels ; ils n’indiquent pas des écrans distincts.

Sur téléphone, la barre en bas de l’écran réunit, de gauche à droite, **Accueil**, la recherche, la boîte de réception, Numo et **Nouveau** (+). Un point sur la boîte de réception signale une notification non lue ou une invitation en attente ; un point sur **Accueil** signale qu’il manque des règles d’attribution.

La barre latérale se trouve à gauche de la page. Ouvrez-la avec le bouton de menu en haut à gauche de chaque page, ou en balayant la page vers la droite : la page glisse sur le côté et la découvre. Balayez vers la gauche ou touchez la page pour la fermer. Lorsqu’un tableau ou une table large a défilé vers la droite, le balayage le ramène d’abord au début ; partez du bord gauche de l’écran pour ouvrir directement la barre latérale.

La barre latérale tient sur un seul niveau, sans ligne de retour. Un sélecteur de projet vient en premier, réglé sur le projet de la page ou sur celui où vous avez créé un ticket en dernier, avec les sections de ce projet sous forme de tuiles (**Tickets**, **Objectifs**, **Triage**, **Retours**, **Pages**, **Routines**) et, à côté de son nom, un engrenage qui ouvre ses paramètres. Choisir un autre projet change les tuiles, pas la page. Vos autres destinations suivent, et le bas de la barre réunit votre compte (avatar et nom), le pourcentage d’usage de l’IA lorsque minddy fournit votre IA, et **Aide**. Créez un projet avec **Nouveau projet** (+), à côté du champ de recherche du sélecteur, ou depuis **Nouveau** (+) dans la barre du bas. Lorsque la page a sa propre liste, comme les objectifs ou les paramètres, un second onglet en haut de la barre l’affiche, et la barre s’ouvre sur cet onglet ; **Aller à** mène partout ailleurs. Une destination qui a sa propre liste, comme **Pages** ou **Triage**, laisse la barre ouverte et l’amène sur cette liste, pour que vous choisissiez ce que la page affiche ; toute autre destination la ferme. Lorsqu’aucune page n’est ouverte dans **Pages**, **Afficher les pages** ouvre la barre sur la liste des pages.

Une barre de chargement en haut indique qu’un changement de page est en cours, y compris pendant la fin des enregistrements en attente. Les panneaux utilisent la largeur disponible ; fermez le panneau ou revenez en arrière pour retrouver la liste. Utilisez les boutons visibles lorsqu’aucun raccourci clavier n’est disponible.

### Onglets desktop {#tabs}

L’application desktop ajoute des onglets natifs et un sélecteur de serveur. Un onglet est une surface de navigation, pas un autre compte ni une autre adhésion au projet. Sur la page Agents, l’onglet prend le titre de la conversation ouverte. Une pull request que vous agrandissez en page entière, ou une conversation de code ouverte depuis un autre endroit, s’affiche dans le premier onglet **Code review** ou **Agents** déjà présent, quel que soit son contenu, et ouvrir l’une de ces pages ramène à cet onglet ; **Ouvrir dans un nouvel onglet** lui en donne un à elle. **Nouvel onglet** (+), juste après les onglets, ouvre un nouvel onglet. Les onglets qui ne tiennent plus dans la barre passent dans le menu **Plus d'onglets**, juste avant ; fermez-en un avec la croix de sa ligne, ou avec la touche Suppr sur la ligne sélectionnée. Vérifiez l’instance lors d’un changement de serveur. La [section de l’application desktop](/fr/documentation/applications#desktop-app) décrit installation, raccourcis natifs et mises à jour ; les permissions des pages et tickets restent applicables.

## Retrouver le travail et agir au clavier {#search-and-shortcuts}

Ouvrez la palette de commandes avec **Rechercher** dans la colonne d’icônes, ou avec le bouton de recherche de la barre en bas de l’écran sur téléphone. Cherchez un titre distinctif ou un identifiant de ticket, puis choisissez un résultat. La recherche couvre le travail accessible au compte ; connaître un identifiant n’ouvre pas un autre projet. La commande Documentation ouvre le manuel public dans votre langue actuelle. Sur une instance auto-hébergée, cette commande et le menu Aide ouvrent le manuel officiel sur `www.minddy.app` dans un nouvel onglet, comme les liens vers le manuel dans les réglages.

Avant la saisie, **Récents** liste les cinq derniers tickets, objectifs, pages, pull requests et routines que vous avez ouverts, du plus récent au plus ancien, depuis la palette ou depuis n’importe quel endroit de minddy. L’élément déjà à l’écran n’y figure pas : `Entrée` vous ramène donc au précédent. Cette liste reste dans votre navigateur : un autre appareil a la sienne, et la déconnexion l’efface.

Votre saisie donne une seule liste, la meilleure correspondance en premier, quel que soit le type de chaque résultat. Le nom d’un projet, d’un réglage, d’une page ou d’un objectif est suivi de son type à droite de la ligne. Une correspondance dans le titre compte le plus, puis les autres termes de recherche comme les synonymes, puis le texte d’une page. Entre des résultats qui correspondent aussi bien, les commandes passent en premier, et le projet où vous êtes, ce que vous ouvrez souvent et ce qui a changé récemment remontent. Tous vos mots doivent correspondre, mais l’un d’eux peut nommer le projet ou le type : `aurora paramètres` trouve les paramètres du projet Aurora. Les initiales d’une commande fonctionnent aussi, comme `nt` pour **Nouveau ticket**, et les petites fautes de frappe dans les mots d’au moins quatre lettres sont corrigées.

Dès que vous tapez, la palette trouve aussi les routines, les pull requests, les vues et les notifications de l’**Inbox** ; elles n’apparaissent pas dans la liste affichée avant la saisie, sauf les pull requests et les routines sous **Récents**. Les routines et les pull requests apparaissent si votre offre les inclut, et les pull requests couvrent les 100 plus récemment mises à jour dans vos dépôts liés. Les vues couvrent **Mes tickets** et le projet dans lequel vous vous trouvez. Choisir une routine, une pull request ou une vue l’ouvre. Choisir une notification ouvre l’**Inbox** sur l’onglet qui la liste, **Non lues** ou **Toutes**, fait défiler jusqu’à elle et la met brièvement en évidence ; elle reste non lue tant que vous ne l’ouvrez pas. Les projets que vous avez masqués restent absents de ces résultats.

Le choix de ce que vous liez se fait aussi dans la palette. Ajouter une relation, lier un ticket à une pull request ou une pull request à un ticket, et joindre une page comme ressource l’ouvrent sur les seuls éléments que vous pouvez choisir, et son champ de recherche indique ce que vous cherchez. Pour une relation, choisissez d’abord son type dans le menu ; la palette liste ensuite les tickets et objectifs qui peuvent la prendre. Choisir un élément le lie ; Échap ferme la palette sans rien lier.

Utilisez Commande+K sur macOS ou Ctrl+K sur Windows/Linux pour ouvrir la palette ; Commande/Ctrl+P constitue une autre combinaison de l’application. Hors d’un champ de texte, ? ouvre l’aide des raccourcis et C la création de ticket. Sur une carte survolée ou les commandes de détail compatibles, S ouvre l’état, P la priorité, E l’effort, A le responsable, L les catégories, D l’échéance et O l’objectif. R ajoute une relation depuis les mêmes endroits, sur la page d’un objectif et dans le formulaire de nouveau ticket : choisissez le type de relation, puis l’autre ticket ou objectif. Si la carte fait partie d’une sélection, ces touches modifient tous les tickets sélectionnés ; le responsable, l’objectif, les catégories et les relations ne s’appliquent qu’aux tickets sélectionnés du projet de cette carte. Sur une carte survolée, Maj+P transmet le prompt d’implémentation du ticket à la première application d’agent connectée au MCP de minddy, ou le copie si aucune ne l’est, et Maj+A lance aussitôt l’[agent de code](/docs/code-agent) de minddy sur le ticket : sur cet ordinateur s’il peut faire tourner l’agent, sinon sur le premier de vos ordinateurs en ligne. Si aucun de vos ordinateurs ne peut le faire tourner, un message l’indique. Sur la page d’une pull request, ces deux touches transmettent sa correction si quelque chose la bloque, sinon sa relecture. Sur une carte survolée, Maj+@ ouvre l’assistant dans son mode **Code** sur ce ticket, avec le champ de message vide et prêt pour la saisie ; si votre clavier demande déjà Maj ou Option pour taper @, appuyez sur Option+Maj+2 sur macOS ou Alt+Maj+2 sur Windows/Linux. Quand plusieurs tickets sont sélectionnés, Maj+A et Maj+@ les prennent tous en compte. Maj+C mène à un champ de commentaire prêt pour la saisie, le fil défilé jusqu’à son dernier message : celui d’une carte de ticket survolée ou d’une ligne survolée dans la liste des objectifs, des retours, des pull requests, des pages ou du triage, ou, sans rien survoler, celui du ticket, de l’objectif, du retour, de la pull request ou de la page à l’écran. Une page ouvre pour cela son panneau **Activité**. Maj+C ne concerne que cet élément, même si la carte fait partie d’une sélection. Sur la page d’un objectif et dans le formulaire de nouvel objectif, S ouvre son état, A son responsable, D sa date cible et C sa couleur ; à ces endroits, C ne crée pas de ticket. Ces touches seules n’interceptent pas la saisie dans un champ, une zone de texte ou un éditeur. Commande/Ctrl+Maj+K, pour le carnet de tâches, fonctionne pendant la saisie ; Commande/Ctrl+Maj avec une flèche, qui change d’onglet ou d’option de la barre latérale, aussi, sauf dans une page, le carnet de tâches ou une description, où ce raccourci sélectionne du texte. Les séquences G puis H (Accueil) et G puis I (Boîte de réception) utilisent deux touches successives ; G puis W ouvre les pages uniquement dans le contexte d’un projet. G puis A ouvre le panneau de Numo, G puis J ouvre l’agent de code, c’est-à-dire l’assistant dans son mode **Code**, et G puis C ouvre la [page Agents](/docs/code-agent#agents-page) ; la palette de commandes le liste sous **Agent de code** dans l’application de bureau ou dès que vous avez un projet où vous pouvez écrire. Dans le panneau Numo agrandi, une rafale rapide de touches s’écrit plutôt dans le champ de saisie de Numo (sur la page Agents, dans le champ de message de la conversation), et une touche seule lance son raccourci après une courte pause ([écrire à Numo](/docs/numo#work-with-numo)).

Pour atteindre un réglage, tapez son nom dans la palette de commandes ou dans le champ de filtre en haut de la barre latérale des paramètres. Les deux trouvent chaque carte de réglages et les réglages individuels, comme la langue, le thème, chaque palette, la transparence et les deux interrupteurs de **Démarrer un ticket**. Choisir un résultat ouvre le bon onglet des paramètres, fait défiler jusqu’à la carte ou la ligne et la met en évidence. Commande+T sur macOS ou Ctrl+T sur Windows/Linux ouvre la palette du nouvel onglet ; un réglage choisi depuis celle-ci s’ouvre dans un nouvel onglet de l’app. Dans un projet, elle propose aussi **Nouvelle page**, qui crée une page dans ce projet et l’ouvre dans un nouvel onglet. Les mots-clés anglais et français fonctionnent quelle que soit la langue de l’interface.

Commande+F sur macOS ou Ctrl+F sur Windows/Linux recherche dans la page ou le carnet de tâches à l’écran avec la [barre de recherche et de remplacement](/fr/documentation/pages#find-and-replace) de minddy. Sur les autres écrans, et lorsqu’une autre boîte de dialogue est ouverte au-dessus de la page, il ouvre la recherche du navigateur.

Consultez l’aide des raccourcis pour votre plateforme. Ouvrez-la avec `?`, depuis la palette de commandes ou avec **Raccourcis clavier** dans le menu **Aide**, en bas de la colonne d’icônes. minddy distingue raccourcis de l’application, actions de propriétés des tickets et commandes natives d’onglets ou de fenêtres desktop. Vérifiez le focus avant une commande : saisir dans un éditeur et agir sur le ticket environnant sont des contextes différents.

![Résultats de recherche pour l’identifiant d’un ticket de démonstration.](/documentation/fr/work-search.webp)

### Ordre des tickets dans la recherche {#issue-search-order}

Dans la palette de commandes, y compris quand elle s’ouvre pour choisir le ticket d’une relation, d’un doublon, d’une pull request ou d’un feedback, les tickets sont classés selon leur correspondance avec votre saisie. Leur statut départage les correspondances proches : **En cours** et **En revue** font légèrement remonter un ticket, tandis que **Triage**, **Terminé**, **Annulé** et **Doublon** le font descendre ; un tel ticket ne passe devant un ticket ouvert que s’il correspond nettement mieux. Avant la saisie, les tickets sont listés par statut, comme ci-dessous.

Les mentions `@`, le menu **Ajouter du contexte** → **Ticket** de Numo et la recherche utilisée par Numo et les agents MCP affichent d’abord les tickets **En cours** et **En revue**, puis les tickets **Backlog** et **À faire**. Les tickets **Triage**, **Terminé**, **Annulé** et **Doublon** viennent toujours en dernier et restent sélectionnables. Dans chaque groupe, la meilleure correspondance de texte passe en premier.

Partout, un identifiant tapé en entier, comme `MIN-42`, place ce ticket en tête, quel que soit son statut.

### Chercher des tickets par le sens {#search-by-meaning}

Quand une requête décrit le travail au lieu de le nommer, la recherche de tickets trouve aussi les tickets de sens proche, même s’ils emploient d’autres mots. Par exemple, « la connexion échoue après une réinitialisation du mot de passe » peut trouver un ticket intitulé « Session perdue au changement de mot de passe ». C’est le cas dans la palette de commandes, les mentions `@` des descriptions, des pages, des commentaires et du compositeur de Numo, les sélecteurs de relation, **Marquer comme doublon…** dans le triage, **Lier un ticket** sur une pull request, le menu **Ajouter du contexte** → **Ticket** de Numo et **Lier à un ticket existant** sur un feedback.

Les correspondances textuelles et les identifiants exacts passent toujours en premier et gardent leur ordre. Peu après la fin de la saisie, au plus cinq tickets trouvés par le sens s’ajoutent à leur suite sous **Liés par le sens**. En attendant, une ligne **Recherche par le sens…** indique que la recherche est en cours (dans la palette de commandes, seulement si aucun résultat textuel ne correspond). Si aucun n’est trouvé, elle indique **Aucun ticket lié par le sens** ; un menu `@` sans correspondance textuelle se ferme à la place. Un ticket déjà affiché n’est pas répété et la ligne en surbrillance ne bouge pas. Chaque sélecteur garde ses propres règles : seuls les tickets qu’il pouvait déjà proposer apparaissent. Un sélecteur de relation, par exemple, ne propose toujours que des tickets du même projet qui ne sont pas encore liés. La palette de commandes cherche dans les projets que vous pouvez lire, jusqu’aux 25 mis à jour le plus récemment ; ses actions de sélection groupée n’utilisent pas la recherche par le sens.

La recherche par le sens a ces limites :

- La requête doit compter au moins deux mots, ou un mot d’au moins six lettres. Les identifiants comme `MIN-42`, `#42` ou `42`, ainsi que les requêtes très courtes, n’utilisent que la recherche textuelle.
- Elle s’appuie sur l’index que Smart Fill construit à partir du titre et de la description des tickets. Un ticket pas encore indexé, ou dont l’auteur a désactivé [**Indexer les tickets**](/docs/issues#smart-fill-preferences), n’est trouvé que par ses mots. Les tickets de la corbeille n’apparaissent jamais.
- Si vous avez désactivé **Indexer les tickets** dans **Paramètres du compte** → **Smart Fill** → **Indexation des tickets**, vos recherches ne comparent que les mots. Il en va de même quand votre budget IA est épuisé ou quand le fournisseur ne répond pas en quelques secondes. Les résultats textuels restent et aucune erreur n’est affichée.
- Une requête `@` dont le texte correspond déjà à une personne, un projet ou une page n’est pas cherchée par le sens. Dans un projet de plus de 3 000 tickets indexés, seuls les 3 000 indexés le plus récemment sont comparés ; les autres sont trouvés par leurs mots.

Chaque nouvelle requête utilise un appel d’IA, compté dans votre part **Automatisations** et affiché dans l’historique d’usage sous **Recherche de tickets**. Une requête répétée dans les 15 minutes environ n’est normalement pas facturée à nouveau.

### Se déplacer au clavier {#keyboard-navigation}

La première tabulation d’une page affiche **Aller au contenu** : appuyez sur Entrée pour passer la barre latérale et arriver sur la page elle-même. Tant que vous vous déplacez avec Tab, la commande active est entourée de la couleur d’accent ; ce contour disparaît dès que vous cliquez. Sur un tableau, Tab atteint chaque carte de ticket : Entrée ouvre le ticket, et les actions à une touche décrites plus haut (S, P, E…) agissent sur la carte active comme sur une carte survolée.

### Utiliser une commande visible équivalente {#shortcut-alternatives}

Les propriétés disposent de sélecteurs visibles en plus des actions clavier. Utilisez-les sur mobile ou si un raccourci est intercepté par le navigateur ou le système. Fermez un volet ou replacez le focus sur la bonne surface avant une autre action.

La recherche peut retrouver un ticket masqué par les filtres du tableau. Si un résultat manque, vérifiez projet, compte et instance, puis précisez la requête. Ne créez pas de doublon parce que la vue cache une tâche. La documentation publique possède sa recherche textuelle localisée, indépendante de Numo et des fournisseurs.
