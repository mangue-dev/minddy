---
{
  "id": "permissions-and-public-links",
  "locale": "fr",
  "title": "Permissions et liens publics",
  "summary": "Comment minddy contrôle les rôles de projet à chaque opération, ce qu’expose un lien public ou une page publiée, et comment vérifier qu’une révocation a pris effet.",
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
  "revision": 9,
  "sourceRevision": 9,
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
      "components/public-page-body.tsx"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:claude-code (published-page mention sentence checked against components/public-page-body.tsx and app/p/[token]/published-page.tsx: a mention of a page in the published set shows its title and opens under the same link, any other page shows the Sub-page not published label, inert; rest of the article unchanged since the previous review; no figure recaptured, existing figures do not show the changed behavior); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr changed sentence with catalog UI labels; equivalent meaning to en revision 8; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-05"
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
      "revision": 9,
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

Le serveur contrôle l’accès au projet et votre rôle dans le projet à chaque opération. Chaque projet a un seul propriétaire, qui gère paramètres réservés, membres, rôles et intégrations. Les membres travaillent sur le contenu du projet. Les lecteurs peuvent le lire et, lorsque le propriétaire active **Peut commenter** pour eux, le commenter ; ils ne peuvent ni modifier le contenu ni publier de liens, et ne voient ni les intégrations ni les jetons de partage et de board. Le tableau des [rôles du projet](/docs/projects#member-permissions) détaille l’accès de chaque rôle. Masquer un contrôle côté client n’est pas une autorisation. Paramètres personnels, carnet et conversations Numo privées ne deviennent pas partagés avec un projet ajouté au contexte. MCP agit au nom du compte autorisé et applique, à chaque appel, le rôle actuel de ce compte dans chaque projet, sans donner à l’agent les droits d’administrateur d’instance. Les intégrations de projet avec des clés `mdy_` ne sont pas des personnes : elles gardent les permissions fixes de leur type et ne reçoivent aucun rôle.

Un changement de rôle ou un retrait s’applique à la requête suivante. Le contenu déjà transmis n’est pas rappelé, et une URL signée déjà émise pour un fichier privé reste valide jusqu’à son expiration, au plus 10 minutes plus tard.


![Schéma: Contrôles du compte et du projet. Objet privé ou publication explicite. Ensemble publié uniquement et fichiers signés. Révoquer le lien ; fichiers signés expirent après.](/documentation/fr/permissions-and-public-links-flow.svg)

## Comprendre la portée de publication {#publication}

Une page publiée ou vue partagée utilise un lien opaque, éventuellement protégé par mot de passe. Le propriétaire et les membres peuvent publier et révoquer ces liens ; les lecteurs ne le peuvent pas. Toute personne possédant le lien et, lorsqu’il est exigé, son mot de passe peut accéder au contenu publié. Révoquez le lien dès qu’il n’est plus nécessaire. Sur une page publiée, une mention d’une page de l’ensemble publié affiche son titre et ouvre cette page sous le même lien ; une mention de toute autre page affiche **Sous-page non publiée** et ne s’ouvre pas, si bien que les titres exclus ne sortent pas. Les fichiers sont signés uniquement pour les pages publiées, le bucket privé et les routes authentifiées restent fermés. Les mentions peuvent rester du texte sans lien vers un profil privé. Une base publiée montre uniquement les entrées incluses dans sa branche publiée.

## Tester le partage et sa révocation {#revocation}

Ouvrez le résultat dans une session déconnectée séparée, examinez contenu et fichiers attendus et vérifiez l’inaccessibilité des éléments exclus. Révoquez la publication et testez à nouveau. Les données déjà copiées ne peuvent être rappelées ; une URL de fichier signée reste éventuellement valide jusqu’à expiration ; les URL de fichiers émises pour une page publiée restent valides 24 heures. Les liens secrets utilisateurs restent `noindex`, contrairement à la documentation officielle indexable. `noindex` guide les robots, sans contrôler l’accès. Ne collez pas de lien privé dans un rapport public ou un exemple.
