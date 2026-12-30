---
{
  "id": "permissions-and-public-links",
  "locale": "fr",
  "title": "Permissions et liens publics",
  "shareHighlights": [
    {
      "text": "Permissions",
      "tone": "lavender",
      "icon": "team"
    },
    {
      "text": "liens publics",
      "tone": "sky",
      "icon": "share"
    }
  ],
  "summary": "Comment minddy contrôle les rôles de projet à chaque opération, ce qu’expose un lien public ou une page partagée, et comment vérifier qu’une révocation a pris effet.",
  "topic": "Concepts techniques",
  "type": "explanation",
  "audiences": [
    "owner",
    "integrator"
  ],
  "workflows": [
    "T02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 18,
  "sourceRevision": 18,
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
      "desktop",
      "mobile",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/pages.ts",
      "lib/server/page-publication.ts",
      "lib/server/mcp/auth.ts",
      "proxy.ts",
      "content/knowledge/settings-and-data.md",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pages/page-publish-dialog.tsx",
      "lib/server/page-actor.ts",
      "lib/server/share-guests.ts",
      "components/pages/share-shell.tsx",
      "lib/server/share-stats.ts",
      "lib/server/view-shares.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/use-public-reachability.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/workflow-shares.ts"
    ]
  },
  "review": {
    "revision": 18,
    "fact": "agent:claude-code (MIN-1277: the access list of project secrets, checked against lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: what a workflow link shows, checked against lib/server/workflow-shares.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1297: a local instance offers no new shared link, checked against lib/use-public-reachability.ts and components/settings/project-shares-section.tsx; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1079: a link's guest also exports a database as a CSV table, limited to the entries of the link, checked against lib/server/pages-export.ts and its guest test and components/pages/page-document-actions.tsx; exercised in a browser on a local candidate against the preview database; the diagram is unaffected and kept; no screenshot recaptured); agent:claude-code (MIN-1089: paragraph added on inviting into the project (account, role, whole project; the Share panel or Project settings, Members) versus sharing by link (no account, the shared item only; the panel's tab named after the item), and on link guests not seeing the Share button; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/fr.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the diagram is unaffected and kept; no screenshot in scope); agent:claude-code (MIN-1065 second follow-up: corrects the earlier statement that a guest only reads a database's table; a guest on a Can edit link editing a shared database, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/fr.json; no figure affected); agent:claude-code (MIN-1065 follow-up: prose aligned with the Share page dialog labels of messages/fr.json; what a guest sees of members, activity, versions and databases written from the ticket's change description; not exercised in a browser for this review; the diagram and its SVG fallback still say publication and were left unchanged); agent:claude-code (MIN-1065: access levels, share guests, per-day link statistics and the effect of changing or revoking a link on guest sessions, checked against docs/security/project-roles.md section 8, lib/server/page-actor.ts, lib/server/share-guests.ts, lib/server/share-stats.ts and lib/server/view-shares.ts; labels checked against messages/fr.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; the diagram is unaffected and kept; no screenshot recaptured); agent:claude-code (published-page mention sentence checked against components/public-page-body.tsx and app/p/[token]/published-page.tsx: a mention of a page in the published set shows its title and opens under the same link, any other page shows the Sub-page not published label, inert; rest of the article unchanged since the previous review; no figure recaptured, existing figures do not show the changed behavior); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 follow-up: the guest of a link keeps Export in Page options, a Markdown file or the print view for a page and an archive for a database, limited to the pages of the link, checked against components/pages/page-document-actions.tsx, app/api/projects/[id]/pages/[pageId]/export/route.ts, lib/server/pages-export.ts and its tests, app/p/[token]/print/[pageId]/page.tsx and messages/*.json; a link that only reads shows no comments button; exercised signed out on a local candidate against the preview database: both downloads, the print view and the absence of a member's comment; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the sentence on links listed on the board checked against lib/server/feedback/public-nav.ts and messages/*.json; a protected link's named tab and password prompt were opened anonymously in a browser on a local candidate; rest of the article unchanged; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1105 passages translated from en with catalog UI labels from messages/fr.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (fr MIN-1079 CSV export passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1089 share panel passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1065 access-level, guest, statistics and session-revocation paragraphs, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed sentence with catalog UI labels; equivalent meaning to en revision 8; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: fr label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: fr sentence on what a guest reaches rewritten for the export, with catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: fr changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "pages",
    "views",
    "encryption-and-data-boundaries"
  ],
  "aliases": [],
  "tags": [
    "Comprendre permissions et liens publics"
  ],
  "figures": [
    {
      "id": "permissions-and-public-links-flow",
      "kind": "diagram",
      "src": "/documentation/fr/permissions-and-public-links-flow.svg",
      "alt": "Schéma: Contrôles du compte et du projet. Objet privé ou publication explicite. Ensemble publié uniquement et fichiers signés. Révoquer le lien ; fichiers signés expirent après.",
      "caption": "La publication expose uniquement le contenu sélectionné ; les liens de fichiers déjà délivrés peuvent rester valides après révocation, jusqu’à leur expiration.",
      "revision": 18,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Contrôles du compte et du projet"
          },
          {
            "title": "Objet privé ou publication explicite"
          },
          {
            "title": "Ensemble publié uniquement et fichiers signés"
          },
          {
            "title": "Révoquer le lien ; fichiers signés expirent après"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "permissions-and-public-links-flow"
  ]
}
---

## Comprendre permissions et liens publics {#permissions-and-public-links}

Le serveur contrôle l’accès au projet et votre rôle dans le projet à chaque opération. Chaque projet a un seul propriétaire, qui gère paramètres réservés, rôles et intégrations. Les membres travaillent sur le contenu du projet et peuvent inviter des personnes. Les lecteurs peuvent le lire et, lorsque le propriétaire active **Peut commenter** pour eux, le commenter ; ils ne peuvent ni modifier le contenu ni créer de liens de partage, et ne voient ni les intégrations ni les jetons de partage et de board. Les [secrets](/docs/secrets#secret-access) d’un projet suivent leur propre liste d’accès, gérée par le propriétaire. Le tableau des [rôles du projet](/docs/projects#member-permissions) détaille l’accès de chaque rôle. Masquer un contrôle côté client n’est pas une autorisation. Paramètres personnels, carnet et conversations Numo privées ne deviennent pas partagés avec un projet ajouté au contexte. MCP agit au nom du compte autorisé et applique, à chaque appel, le rôle actuel de ce compte dans chaque projet, sans donner à l’agent les droits d’administrateur d’instance. Les intégrations de projet avec des clés `mdy_` ne sont pas des personnes : elles gardent les permissions fixes de leur type et ne reçoivent aucun rôle.

Un changement de rôle ou un retrait s’applique à la requête suivante. Le contenu déjà transmis n’est pas rappelé, et une URL signée déjà émise pour un fichier privé reste valide jusqu’à son expiration, au plus 10 minutes plus tard.


![Schéma: Contrôles du compte et du projet. Objet privé ou publication explicite. Ensemble publié uniquement et fichiers signés. Révoquer le lien ; fichiers signés expirent après.](/documentation/fr/permissions-and-public-links-flow.svg)

## Comprendre la portée de publication {#publication}

Une page, une base de données ou une vue partagée utilise un lien opaque, éventuellement protégé par mot de passe. Le propriétaire et les membres peuvent créer et révoquer ces liens ; les lecteurs ne le peuvent pas. Toute personne possédant le lien et, lorsqu’il est exigé, son mot de passe peut accéder au contenu partagé. Révoquez le lien dès qu’il n’est plus nécessaire. Sur une page partagée, une mention d’une page de l’ensemble partagé affiche son titre et ouvre cette page sous le même lien ; une mention de toute autre page affiche **Indisponible** et ne s’ouvre pas, si bien que les titres exclus ne sortent pas. Les fichiers sont signés uniquement pour les pages partagées, le bucket privé et les routes authentifiées restent fermés. Les mentions peuvent rester du texte sans lien vers un profil privé. Une base de données partagée inclut toujours ses entrées. Une [instance locale](/fr/documentation/install-locally#inbound-reachability) ne s’ouvre que sur un seul ordinateur : elle ne propose donc pas de nouveau lien, mais vous pouvez toujours ouvrir ou désactiver ceux déjà créés.

Une vue partagée et un lien ouvert à tous sont en lecture seule. Un lien protégé par mot de passe vers une page ou une base de données porte en plus un niveau d’accès : **Peut lire**, **Peut commenter** ou **Peut modifier**. Avec les deux derniers, un visiteur saisit un nom après le mot de passe et devient un invité de ce lien, sans compte minddy ; ce qu’il écrit est signé de ce nom suivi de « (invité) ». Un invité n’est pas membre du projet et ne compte pas dans la limite d’invités par projet de l’offre. Il accède à la page partagée et, si les sous-pages sont incluses, aux pages situées en dessous, et à rien d’autre dans le projet : ni barre latérale, ni tickets, objectifs, autres pages, Numo ou recherche. **Options de la page** › **Exporter** lui donne tout de même ce qu’il lit sous forme de fichier : Markdown ou PDF pour une page, archive ou tableau CSV pour une base, limités aux pages du lien. Des membres du projet, un invité ne voit que le nom et l’avatar, jamais l’adresse e-mail ni le rôle. Quel que soit le niveau d’accès, un invité ne voit jamais l’activité ni l’historique des versions d’une page. Un invité dont le lien est réglé sur **Peut modifier** modifie une base de données partagée comme une page ; aux autres niveaux, le tableau est en lecture seule. Le [guide des pages](/docs/pages#page-guests) détaille ce que permet chaque niveau.

Une invitation donne à un compte un rôle sur tout le projet : le propriétaire ou un membre l’envoie depuis le panneau **Partager**, qui s’ouvre depuis l’en-tête de chaque écran du projet, ou depuis **Paramètres du projet** → **Membres**. Le [lien d’invitation](/docs/projects#invite-link) du projet donne lui aussi un rôle sur tout le projet, mais seulement à une personne qui se connecte et choisit de le rejoindre ; réinitialisez-le s’il circule au-delà des personnes visées. Un lien ne demande pas de compte et n’ouvre que l’élément partagé : sur une page, une base de données ou une vue enregistrée qui peut être partagée, le propriétaire et les membres le créent depuis l’onglet de ce panneau qui porte le nom de l’élément. Un invité arrivé par un lien ne voit pas le bouton **Partager**.

Pour l’[onglet **Partage**](/docs/projects#shared-items) du propriétaire, minddy compte par lien et par jour les visites, les visiteurs, les commentaires, les modifications et les invités. Il n’enregistre avec ces compteurs ni adresse IP, ni navigateur, ni compte. Pour ne compter un visiteur qu’une fois par jour, il conserve pendant deux jours au plus une empreinte à clé de son adresse, impossible à rapprocher d’un jour ou d’un lien à l’autre.

Un lien placé sur le [tableau de collaboration](/docs/feedback#feedback-pages-and-views) du projet y figure sous son nom, même s’il est protégé ; son mot de passe reste nécessaire pour l’ouvrir.

Le lien d’un [workflow](/docs/workflows#share-workflow) est ouvert à tous et en lecture seule. Il montre le texte complet du workflow et le nom de la personne qui l’a partagé, jamais le projet, ses conversations ou ses résultats. Le propriétaire et les membres le créent et le désactivent.

## Tester le partage et sa révocation {#revocation}

Ouvrez le résultat dans une session déconnectée séparée, examinez contenu et fichiers attendus et vérifiez l’inaccessibilité des éléments exclus. Révoquez le lien et testez-le à nouveau. Les données déjà copiées ne peuvent être rappelées ; une URL de fichier signée reste éventuellement valide jusqu’à expiration ; les URL de fichiers émises pour une page partagée restent valides 24 heures. Les liens secrets utilisateurs restent `noindex`, contrairement à la documentation officielle indexable. `noindex` guide les robots, sans contrôler l’accès. Ne collez pas de lien privé dans un rapport public ou un exemple.

Changer le mot de passe ou l’accès d’un lien, ou le faire passer du mot de passe au public et inversement, met fin aux sessions ouvertes avec les réglages précédents dès leur requête suivante : les visiteurs saisissent de nouveau le mot de passe, et les invités leur nom aussi. Retirer un invité dans la fenêtre **Partager la page** ne met fin qu’à sa session, et il peut revenir tant qu’il connaît le mot de passe. Révoquer ou désactiver le lien met fin à toutes les sessions.

Retirer un membre, ou le passer en lecteur, ne ferme aucun lien vers une page, une base ou une vue du projet, y compris ceux qu’il a créés. Il peut encore ouvrir un lien qu’il connaît, comme tout visiteur, avec le mot de passe s’il y en a un, et modifier le contenu si le lien accorde **Peut modifier**. Avant ou après ce changement, passez en revue les liens dans [**Éléments partagés**](/docs/projects#shared-items), puis changez le mot de passe de ceux à garder ou choisissez **Désactiver le lien**. Le lien d’une vue personnelle, lui, se ferme quand son propriétaire quitte le projet ou devient lecteur.
