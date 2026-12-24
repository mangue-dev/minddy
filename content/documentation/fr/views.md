---
{
  "id": "views",
  "locale": "fr",
  "title": "Vues et filtres",
  "shareHighlights": [
    {
      "text": "filtres",
      "tone": "lavender",
      "icon": "filter"
    }
  ],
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
  "revision": 15,
  "sourceRevision": 15,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-07",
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
      "components/board-toolbar.tsx",
      "components/sidebar-filter-field.tsx",
      "app/api/views/[id]/share/route.ts",
      "app/share/[token]/page.tsx",
      "content/knowledge/feedback.md",
      "lib/server/view-shares.ts",
      "lib/server/view-share-board.ts",
      "components/share-board-shell.tsx",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/view-share-flow.tsx",
      "components/settings/project-shares-section.tsx",
      "components/filter-menu.tsx",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx"
    ]
  },
  "review": {
    "revision": 15,
    "fact": "agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1089: Share view left the active view's menu on a project board; the share procedure and the revocation step now go through the header's Share panel, in the tab named after the view, or through a right-click on a view's tab; written from the implementing agent's change description and the source files components/board-toolbar.tsx, components/project-share-panel.tsx and components/project-share-button.tsx; labels checked against messages/fr.json; not exercised by this reviewer; figures not recaptured, share-a-view-steps still shows the unchanged first step of the wizard); agent:claude-code (MIN-1060 read-only scope: the share procedure, the visitor paragraph, the revocation step and the share figure; checked against components/view-share-flow.tsx (creation steps, link settings, Stop sharing), components/settings/project-shares-section.tsx (Edit on a view), lib/server/view-share-board.ts (issues kept by the view filters, never triage, assignee and author served, plan and internal fields withheld, the closed list of activity events) and components/share-board-shell.tsx (15-second refresh); exercised by this agent on a local candidate against the preview database, signed in for the share flow and signed out for the link; labels checked against the catalog; figure share-a-view-steps recaptured with captures/shots/documentation-work); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/view-share-flow.tsx, components/share-board-switch.tsx and messages/*.json; the view switch itself was not exercised in a browser, the resulting board tab was; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1089 share path and revocation sentences, translated from the English revision 15 with catalog UI labels, in the locale's register and glossary; reviewed sentence by sentence against the English; agent review, not human acceptance); agent:claude-code (fr MIN-1060 share procedure, visitor paragraph, revocation step, figure alt and caption; self-reviewed key by key against the English source and the catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: fr changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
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
      "src": "/documentation/fr/work-view-filters.webp",
      "alt": "Menu Filtres avec son champ de recherche, Créer avec Numo, les sous-menus des propriétés et Trier.",
      "caption": "Recherchez une valeur de filtre, ouvrez le sous-menu d’une propriété ou choisissez un ordre. Créer avec Numo vous permet plutôt de décrire les filtres voulus.",
      "revision": 15,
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
      "src": "/documentation/fr/work-share-view.webp",
      "alt": "Première étape du partage d’une vue : le choix entre Mot de passe et Toute personne ayant le lien.",
      "caption": "Le partage d’une vue commence par le choix de qui peut ouvrir le lien. Les vues partagées sont toujours en lecture seule.",
      "revision": 15,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1156,
        1048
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

Partez du tableau d’un projet. Utilisez filtres, classement et affichage pour choisir le travail à voir. Contrôlez le périmètre avant d’enregistrer : une vue personnelle et une vue de projet n’ont pas la même limite d’accès. **Mes tickets**, le tableau qui rassemble vos tickets de tous vos projets, n’a qu’une vue : modifiez-y ses filtres et choisissez **Enregistrer** pour les garder. Les vues que vous créez appartiennent au tableau d’un projet.

Filtrez selon les propriétés disponibles, comme état, responsable, priorité, catégories ou objectif. Classez les résultats pour clarifier la prochaine action. En kanban, les tickets restent regroupés par état ; modifier la vue ne modifie ni leurs états ni leurs affectations. Sans filtre d’état qui lui soit propre, un tableau n’affiche que **Backlog**, **À faire**, **En cours** et **En revue**. Sélectionnez **Terminé** ou **Annulé** dans le filtre **Statut** pour afficher ces colonnes ; une vue conserve le filtre d’état enregistré avec elle.

Avec le tri **Manuel**, faites glisser une carte dans sa colonne pour changer sa place. Au clavier, placez le focus sur la carte et appuyez sur Maj+F10, ou faites un clic droit : **Réordonner** propose **Monter**, **Descendre** et **Placer en haut**. **Mes tickets** offre la même entrée, sauf dans l’onglet **Cycle**, dont l’ordre est calculé pour vous.

Dans le menu **Filtres**, chaque propriété ouvre un sous-menu. Saisissez du texte dans le champ de recherche du menu pour trouver une valeur dans n’importe quelle propriété ; un résultat indique la propriété à laquelle il appartient, par exemple **Priorité › Haute**. Sur un tableau où Numo est disponible, **Créer avec Numo** apparaît en tête du menu, puis passe en fin de liste dès que vous saisissez du texte : choisissez-le pour transmettre votre saisie à Numo, qui met à jour les filtres de la vue courante. Choisi sans texte saisi, il ouvre la zone de saisie de Numo.

Enregistrez la vue avec un nom qui décrit son usage, sélectionnez-la de nouveau dans la barre des vues en haut du tableau (un menu sur un écran étroit) et vérifiez ses filtres. Modifiez-la ou supprimez-la lorsque son usage change. **Supprimer la vue** demande une confirmation, et un tableau garde toujours au moins une vue qui lui est propre. Pour les permissions de publication et la révocation, consultez le [partage d’une vue](#share-a-view).

![Menu Filtres avec son champ de recherche, Créer avec Numo, les sous-menus des propriétés et Trier.](/documentation/fr/work-view-filters.webp)

### Résultat vide ou inattendu {#view-recovery}

Vérifiez chaque filtre, le projet actif et votre adhésion si des tickets manquent. Retirez les filtres restrictifs avant de conclure à une suppression. Un ticket modifié peut quitter une vue filtrée. Recherchez son identifiant, ou sélectionnez **Terminé** et **Annulé** dans le filtre **Statut** d’un tableau sans autre filtre, pour vérifier les valeurs.

Une vue enregistrée n’est pas une copie des tickets. Supprimer la vue retire sa configuration ; supprimer les tickets sélectionnés modifie le travail du projet.

## Partager une vue et révoquer son lien {#share-a-view}

Pour partager la vue affichée, choisissez **Partager** dans l’en-tête d’un tableau de projet éligible, ouvrez l’onglet qui porte le nom de la vue et choisissez **Partager la vue** ; [le panneau de partage du projet](/docs/projects#share-panel) décrit ce panneau. Vous pouvez aussi faire un clic droit sur l’onglet de n’importe quelle vue dans la barre des vues et choisir **Partager la vue**. Vous devez être propriétaire ou Membre ; les lecteurs conservent leurs vues personnelles, mais ne peuvent pas partager de vues. Une vue personnelle de ce projet peut être partagée seulement par son utilisateur. Le tableau **Mes tickets** ne peut pas être partagé. Examinez filtres et contenu visible avant publication. Choisissez un lien public secret ou la protection par mot de passe si elle est proposée ; le mot de passe exige au moins huit caractères. Copiez le lien après le succès du changement. Une fois le lien créé, Partager la vue ouvre ses réglages : qui peut l’ouvrir, le lien lui-même et ses visites sur les 30 derniers jours.

Ouvrez-le dans une session de navigateur sans votre compte. Inspectez tickets, champs et contenus liés accessibles au visiteur. Le lien donne un accès en lecture à la vue, pas une adhésion ni des droits de modification au projet.

Un visiteur obtient le tableau du projet en lecture seule, limité aux tickets que les filtres de la vue retiennent. Les tickets en **Triage** n’apparaissent jamais. Il peut ouvrir un ticket et lire sa description ainsi que les propriétés de sa carte : catégories, noms des objectifs, échéances, récurrences et éventuels liens de forge. Il voit aussi qui a créé un ticket, à qui il est assigné et son activité : qui a changé le statut, la priorité, l’effort, l’assigné, les catégories, l’échéance ou la récurrence, et quand. Une modification du titre ou de la description est listée sans le texte. Les plans d’implémentation, les commentaires, les ressources, les pull requests et les e-mails des membres restent dans le projet. Un lien ouvert suit le tableau : il recharge les tickets, les colonnes et l’ordre de la vue toutes les 15 secondes. Un parent ou une relation n’apparaît que si les deux tickets sont dans la vue. Relisez les descriptions des tickets retenus par la vue avant de la partager ; masquer une propriété de carte ne retire pas ce contenu du lien.

![Première étape du partage d’une vue : le choix entre Mot de passe et Toute personne ayant le lien.](/documentation/fr/work-share-view.webp)

### Révoquer et vérifier {#revoke-view}

Quand le tableau de collaboration du projet est activé, **Inclure sur le tableau de collaboration** donne au lien un onglet sur le tableau. L’interrupteur se trouve à la dernière étape de l’assistant et dans les réglages du lien. [Ajouter des pages, des bases de données et des vues au tableau de collaboration](/docs/feedback#feedback-pages-and-views) décrit ce que voient les visiteurs.

Ouvrez de nouveau **Partager la vue**, depuis le panneau **Partager** ou par un clic droit sur l’onglet de la vue, sélectionnez **Arrêter le partage** et confirmez. Dans les Paramètres du projet, l’onglet **Partage** liste tous les liens du projet ; le menu d’une vue y ouvre les mêmes réglages du lien avec **Modifier** et permet de désactiver le lien. Partager à nouveau crée un nouveau lien. Ouvrez de nouveau l’ancien lien anonymement et vérifiez le refus d’accès. La révocation ne rappelle pas les copies ou captures déjà conservées.

Les liens secrets de vues utilisent le circuit de publication privé et restent `noindex`. Cette politique limite la découverte par les moteurs ; ce n’est pas un mot de passe. Gardez le lien confidentiel si le contenu est sensible et utilisez la protection par mot de passe lorsque nécessaire. Distinguez la vue d’un utilisateur de la documentation officielle indexée.

Si le résultat anonyme est inattendu, contrôlez la vue enregistrée et le partage avant d’envoyer le lien. Revérifiez le périmètre après une modification des filtres ou contenus liés.
