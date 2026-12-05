---
{
  "id": "views",
  "locale": "fr",
  "title": "Vues et filtres",
  "summary": "Enregistrez une vue filtrée des tickets qui vous sont accessibles dans minddy, partagez une vue de projet par un lien public en lecture seule et révoquez-le au besoin.",
  "topic": "Planifier et retrouver le travail",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W13",
    "W14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-11-17",
  "compatibility": {
    "version": "0.45.1 (MIN-1074 release review)",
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
      "components/board-toolbar.tsx",
      "components/sidebar-filter-field.tsx",
      "app/api/views/[id]/share/route.ts",
      "app/share/[token]/page.tsx",
      "content/knowledge/feedback.md",
      "lib/server/view-shares.ts",
      "lib/public-board-projection.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/share-view-dialog.tsx",
      "components/filter-menu.tsx"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude (searchable filter menus: views-and-filters-steps recaptured on 2026-11-01 from the local candidate against the preview demo account (Aurora) with documentation-work, API writes blocked, image inspected for labels, margins and clipping; filter-menu paragraph checked against components/board-toolbar.tsx and components/filter-menu.tsx; no browser walkthrough of the procedures); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude (fr figure alt text and caption with catalog UI labels; agent self-review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-05"
  },
  "related": [
    "navigation",
    "pages",
    "permissions-and-public-links"
  ],
  "aliases": [
    "views-and-filters",
    "share-a-view"
  ],
  "tags": [
    "Enregistrer une vue de votre travail",
    "Partager une vue et révoquer son lien"
  ],
  "figures": [
    {
      "id": "views-and-filters-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/work-view-filters.png",
      "alt": "Menu Filtres avec son champ de recherche, Créer avec Numo, les sous-menus des propriétés et Trier.",
      "caption": "Recherchez une valeur de filtre, ouvrez le sous-menu d’une propriété ou choisissez un ordre. Créer avec Numo vous permet plutôt de décrire les filtres voulus.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        304,
        448
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "share-a-view-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/work-share-view.png",
      "alt": "Dialogue de partage d’une vue avec l’accès privé sélectionné.",
      "caption": "Les accès privé, protégé par mot de passe et public correspondent à trois choix distincts. Cette vue reste privée sur la capture.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        496,
        234
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "views-and-filters-steps",
    "share-a-view-steps"
  ]
}
---

Une vue conserve vos filtres et votre affichage des tickets sans les copier ni les modifier. Configurez d’abord la vue pour votre travail. Partager une vue de projet éligible est une étape distincte qui donne aux visiteurs un accès en lecture au contenu publié.

## Enregistrer une vue de votre travail {#views-and-filters}

Partez du tableau d’un projet ou d’une surface personnelle transversale. Utilisez filtres, classement et affichage pour choisir le travail à voir. Contrôlez le périmètre avant d’enregistrer : une vue personnelle et une vue de projet n’ont pas la même limite d’accès.

Filtrez selon les propriétés disponibles, comme état, responsable, priorité, catégories ou objectif. Classez les résultats pour clarifier la prochaine action. En kanban, les tickets restent regroupés par état ; modifier la vue ne modifie ni leurs états ni leurs affectations. Sans filtre d’état qui lui soit propre, un tableau n’affiche que **Backlog**, **À faire**, **En cours** et **En revue**. Sélectionnez **Terminé** ou **Annulé** dans le filtre **Statut** pour afficher ces colonnes ; une vue conserve le filtre d’état enregistré avec elle.

Avec le tri **Manuel**, faites glisser une carte dans sa colonne pour changer sa place. Au clavier, placez le focus sur la carte et appuyez sur Maj+F10, ou faites un clic droit : **Réordonner** propose **Monter**, **Descendre** et **Placer en haut**. **Tous les tickets** offre la même entrée, sauf dans l’onglet **Cycle**, dont l’ordre est calculé pour vous.

Dans le menu **Filtres**, chaque propriété ouvre un sous-menu. Saisissez du texte dans le champ de recherche du menu pour trouver une valeur dans n’importe quelle propriété ; un résultat indique la propriété à laquelle il appartient, par exemple **Priorité › Haute**. Sur un tableau où Numo est disponible, **Créer avec Numo** apparaît en tête du menu, puis passe en fin de liste dès que vous saisissez du texte : choisissez-le pour transmettre votre saisie à Numo, qui met à jour les filtres de la vue courante. Choisi sans texte saisi, il ouvre la zone de saisie de Numo.

Enregistrez la vue avec un nom qui décrit son usage, sélectionnez-la de nouveau dans la barre des vues en haut du tableau (un menu sur un écran étroit) et vérifiez ses filtres. Modifiez-la ou supprimez-la lorsque son usage change. **Supprimer la vue** demande une confirmation, et un tableau garde toujours au moins une vue qui lui est propre. Pour les permissions de publication et la révocation, consultez le [partage d’une vue](#share-a-view).

![Menu Filtres avec son champ de recherche, Créer avec Numo, les sous-menus des propriétés et Trier.](/documentation/fr/work-view-filters.png)

### Résultat vide ou inattendu {#view-recovery}

Vérifiez chaque filtre, le projet actif et votre adhésion si des tickets manquent. Retirez les filtres restrictifs avant de conclure à une suppression. Un ticket modifié peut quitter une vue filtrée. Recherchez son identifiant, ou sélectionnez **Terminé** et **Annulé** dans le filtre **Statut** d’un tableau sans autre filtre, pour vérifier les valeurs.

Une vue enregistrée n’est pas une copie des tickets. Supprimer la vue retire sa configuration ; supprimer les tickets sélectionnés modifie le travail du projet.

## Partager une vue et révoquer son lien {#share-a-view}

Ouvrez le menu de la vue dans un tableau de projet éligible et choisissez Partager la vue. Vous devez être propriétaire ou Membre ; les lecteurs conservent leurs vues personnelles, mais ne peuvent pas partager de vues. Une vue personnelle de ce projet peut être partagée seulement par son utilisateur. Les vues globales couvrant plusieurs projets ne peuvent pas être partagées. Examinez filtres et contenu visible avant publication. Choisissez un lien public secret ou la protection par mot de passe si elle est proposée ; le mot de passe exige au moins huit caractères. Copiez le lien après le succès du changement.

Ouvrez-le dans une session de navigateur sans votre compte. Inspectez tickets, champs et contenus liés accessibles au visiteur. Le lien donne un accès en lecture à la vue, pas une adhésion ni des droits de modification au projet.

Les cartes partagées exposent leurs titres et propriétés affichées : noms des responsables, catégories, noms des objectifs, échéances, récurrences et éventuels liens de forge. La projection exclut les descriptions des tickets, le corps des plans d’implémentation et les e-mails des membres. Les indicateurs de parent et de relation peuvent montrer les identifiants de tickets du projet hors des filtres de la vue. Examinez noms et identifiants autant que les colonnes visibles ; masquer une propriété de carte n’est pas un outil général de suppression de contenu sensible.

![Dialogue de partage d’une vue avec l’accès privé sélectionné.](/documentation/fr/work-share-view.png)

### Révoquer et vérifier {#revoke-view}

Rendez la vue privée depuis le partage pour révoquer sa publication, puis confirmez avec **Arrêter le partage**. Partager à nouveau crée un nouveau lien. Ouvrez de nouveau l’ancien lien anonymement et vérifiez le refus d’accès. La révocation ne rappelle pas les copies ou captures déjà conservées.

Les liens secrets de vues utilisent le circuit de publication privé et restent `noindex`. Cette politique limite la découverte par les moteurs ; ce n’est pas un mot de passe. Gardez le lien confidentiel si le contenu est sensible et utilisez la protection par mot de passe lorsque nécessaire. Distinguez la vue d’un utilisateur de la documentation officielle indexée.

Si le résultat anonyme est inattendu, contrôlez la vue enregistrée et le partage avant d’envoyer le lien. Revérifiez le périmètre après une modification des filtres ou contenus liés.
