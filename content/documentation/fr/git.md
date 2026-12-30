---
{
  "id": "git",
  "locale": "fr",
  "title": "Dépôts Git et synchronisation des tickets",
  "shareHighlights": [
    {
      "text": "Git",
      "tone": "sky",
      "icon": "git"
    },
    {
      "text": "tickets",
      "tone": "butter",
      "icon": "issue"
    }
  ],
  "summary": "Connectez un compte Git personnel à minddy, laissez le propriétaire du projet associer un dépôt et synchronisez ses tickets avec le fournisseur Git.",
  "topic": "Numo et intégrations",
  "type": "guide",
  "audiences": [
    "owner",
    "member",
    "integrator"
  ],
  "workflows": [
    "N10",
    "N11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 11,
  "sourceRevision": 11,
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
      "components/settings/pr-security-setting.tsx",
      "lib/server/git/project-repository.ts",
      "content/knowledge/integrations.md",
      "components/settings/account-git-connections-section.tsx",
      "components/settings/project-git-section.tsx",
      "components/pull-requests/pull-requests-home.tsx",
      "components/git/git-connect-wizard.tsx",
      "docs/managed-forge-relay-plan.md",
      "docs/github-issue-sync.md"
    ]
  },
  "review": {
    "revision": 11,
    "fact": "agent:claude-code (MIN-1337: a project links several repositories, each with its own synchronization and unlink button; checked against components/settings/project-git-section.tsx and components/git/git-connect-wizard.tsx; covered by tests; forge-issue-sync-workflow recaptured on 2026-12-30 from a local candidate with response-only demonstration data and inspected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan and its switch in the Git tab; checked against components/settings/pr-security-setting.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1309: linking a repository through Numo or an agent, checked against lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1106: connecting a GitHub App installation now requires admin access to one of its repositories, added to #recovery, checked against lib/server/git/github-user-auth.ts githubUserCanAccessInstallation and its tests; not exercised against GitHub; no figure affected); agent:claude-code (MIN-1091: paragraph on linking a repository from Code review added to #git-accounts-and-repositories and the link steps of the project settings updated for the shared wizard, written from components/pull-requests/pull-requests-home.tsx and components/git/git-connect-wizard.tsx; quoted labels checked against messages/*.json; covered by tests, no browser walkthrough; no figure affected; rest of the article unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1337 passages written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1091 paragraph translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "api-and-webhooks",
    "repository-skills",
    "code-work"
  ],
  "aliases": [
    "git-accounts-and-repositories",
    "integrations",
    "forge-issue-sync"
  ],
  "tags": [
    "Connecter Git et lier un dépôt au projet",
    "Synchroniser les tickets du fournisseur Git"
  ],
  "figures": [
    {
      "id": "git-accounts-and-repositories-workflow",
      "kind": "diagram",
      "src": "/documentation/fr/git-connection-flow.svg",
      "alt": "La connexion du compte personnel et le lien du dépôt au projet sont deux étapes distinctes.",
      "caption": "Autorisez d’abord le compte, puis reliez un dépôt en tant que propriétaire du projet.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-10-09",
      "viewport": [
        720,
        580
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Connecter un compte, puis relier un dépôt",
        "items": [
          {
            "title": "Compte Git personnel",
            "detail": "Autorisez GitHub ou GitLab pour les dépôts dont vous avez besoin."
          },
          {
            "title": "Propriétaire du projet",
            "detail": "Choisissez un dépôt disponible dans les réglages Git du projet."
          },
          {
            "title": "Dépôt lié",
            "detail": "Aurora → aurora/web. La synchronisation des tickets est un choix distinct."
          }
        ]
      }
    },
    {
      "id": "forge-issue-sync-mapping",
      "kind": "diagram",
      "src": "/documentation/fr/forge-issue-sync-mapping.svg",
      "alt": "Parcours de synchronisation GitHub : configuration, contrôle des événements, import et états.",
      "caption": "Les événements GitHub préservent les modifications récentes et évitent les doublons de livraison. Les correspondances GitLab se vérifient séparément.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        720
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Synchronisation des tickets GitHub",
        "items": [
          {
            "title": "Configuration du propriétaire",
            "detail": "Relier le repository, autoriser la lecture/écriture Issues et activer la synchronisation."
          },
          {
            "title": "Événements entrants",
            "detail": "Dédupliquer les identifiants de livraison ; rejeter les données plus anciennes que les modifications locales."
          },
          {
            "title": "Import et correspondances",
            "detail": "Les tickets importés entrent au triage. Titre/corps deviennent titre/description ; les labels donnent catégories, priorité et effort reconnus."
          },
          {
            "title": "États synchronisés",
            "detail": "Les états ouvert et fermé se synchronisent dans les deux sens. Comparer les horodatages en cas de modifications concurrentes."
          }
        ],
        "note": "Les commentaires gardent l’identité distante sans duplication. Les correspondances GitLab peuvent différer."
      }
    },
    {
      "id": "forge-issue-sync-workflow",
      "kind": "screenshot",
      "src": "/documentation/fr/forge-issue-sync-workflow.webp",
      "alt": "Dépôt GitHub de démonstration lié, avec la synchronisation des issues désactivée et la recherche de risques de sécurité dans les pull requests activée.",
      "caption": "Le dépôt de démonstration est lié à GitHub. La synchronisation des issues reste désactivée ; vérifiez la portée et le backlog existant avant de l’activer. Cette capture ne démontre pas un import synchronisé.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        288
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "git-accounts-and-repositories-workflow",
    "forge-issue-sync-workflow",
    "forge-issue-sync-mapping"
  ]
}
---

Connecter un compte Git personnel, lier des dépôts au projet et synchroniser les tickets du fournisseur sont des actions distinctes. Autorisez d’abord le compte ; le propriétaire du projet choisit ensuite les dépôts et peut activer la synchronisation avec les permissions requises chez le fournisseur.

## Connecter Git et lier un dépôt au projet {#git-accounts-and-repositories}

Dans les paramètres Git du compte, connectez GitHub ou GitLab et terminez l’autorisation dans le navigateur. Accordez seulement les dépôts nécessaires. Sur desktop, revenez à l’application après le navigateur. La connexion se réutilise entre projets, sans lier automatiquement tous les dépôts.

Le propriétaire ouvre la section Git des paramètres du projet et sélectionne **Lier un dépôt** : choisissez GitHub ou GitLab, puis un dépôt disponible, et confirmez avec **Lier le dépôt**. Vérifiez fournisseur, nom complet du dépôt et compte d’action affiché. Seul le propriétaire peut lier ou délier un dépôt. Le lien fournit le contexte du dépôt, le suivi des pull requests et les skills du dépôt ; la synchronisation des tickets a un interrupteur distinct. Les pull requests sont aussi [analysées à la recherche de risques de sécurité](/docs/code-work#security-scan) dès ce moment ; **Rechercher les risques de sécurité dans les pull requests**, dans le même onglet, permet de désactiver cette analyse pour tous les dépôts du projet.

Un projet peut lier plusieurs dépôts, de GitHub et de GitLab à la fois. Sélectionnez de nouveau **Lier un dépôt** pour en ajouter un : dans la liste, ceux du projet portent la mention **Déjà lié**. Chaque dépôt garde sa propre synchronisation des tickets et son propre bouton **Délier**, et délier un dépôt laisse les autres en place. **Code review** rassemble les pull requests de tous ces dépôts, et Numo lit les skills de tous.

Le propriétaire peut aussi lier un dépôt depuis **Code review** : tant qu’aucune pull request n’y est ouverte, **Lier un dépôt** ouvre les mêmes étapes, en commençant par le choix d’un de ses projets. Choisissez le projet, le fournisseur, puis le dépôt. Une première connexion à GitHub ou GitLab passe toujours par l’autorisation du fournisseur et revient dans les paramètres Git du projet.

Une fois un compte connecté, vous pouvez aussi demander à Numo, ou à un agent connecté au [MCP de minddy](/docs/minddy-mcp), de lier ou délier les dépôts d’un projet dont vous êtes propriétaire. Ils choisissent parmi les dépôts auxquels vos comptes connectés donnent accès et ne peuvent pas connecter de compte à votre place.

![La connexion du compte personnel et le lien du dépôt au projet sont deux étapes distinctes.](/documentation/fr/git-connection-flow.svg)

### Dépôt absent ou accès expiré {#recovery}

Si la liste est vide, vérifiez les permissions et l’autorisation de l’organisation ou du dépôt voulu. Reconnectez un compte expiré plutôt que de placer des jetons dans les tickets. La suppression du lien nécessite le propriétaire ; lisez la confirmation. Pour rattacher une installation de l’application GitHub à votre compte, vous devez administrer au moins l’un de ses dépôts ; sinon, demandez à la personne qui l’a installée de la connecter.

Une instance self-hosted peut utiliser le relais géré configuré ou les applications propres à l’opérateur. La connexion au relais est explicite et ne rend pas le fournisseur local. La disponibilité dépend de la configuration. Vérifiez la politique de l’opérateur avant d’autoriser.


## Synchroniser les tickets du fournisseur Git {#forge-issue-sync}

Comme propriétaire, ouvrez Git dans les paramètres après liaison du dépôt. Quand le projet lie plusieurs dépôts, chacun a son propre interrupteur. Activez la synchronisation avec les permissions d’écriture requises. Les tickets importés arrivent au triage. Vérifiez le rattrapage affiché, puis titre, description et état d’un ticket distant connu.

Les états ouvert et fermé se reflètent dans les deux sens. Pour GitHub, titre et corps deviennent titre et description ; les labels alimentent catégories, priorité et effort reconnus ; le premier assigné lié est retenu et l’échéance du milestone devient celle du ticket. Les commentaires conservent auteur, identité, URL et dates distants. Les relations de blocage exigent les deux tickets dans le même projet importé. Les URL des pièces jointes restent ; leurs octets et les champs GitHub Projects n’ont pas d’équivalent natif.

### Permissions, conflits et désactivation {#forge-issue-sync-recovery}

La GitHub App nécessite Issues en lecture/écriture et les abonnements Issues, Issue comments et Issue dependencies. Les installations existantes doivent accepter les nouveaux droits. Ces correspondances GitHub ne garantissent pas tous les champs GitLab.

Un événement GitHub daté plus ancien ne remplace pas une modification locale récente. Les identifiants de livraison et de commentaires évitent les effets en doublon. Comparez les dates, puis les événements fournisseur et journaux opérateur si le rattrapage manque. Désactivez dans le même réglage réservé au propriétaire ; examinez séparément le travail déjà importé.

![Parcours de synchronisation GitHub : configuration, contrôle des événements, import et états.](/documentation/fr/forge-issue-sync-mapping.svg)

![Dépôt GitHub de démonstration lié, avec la synchronisation des issues désactivée et la recherche de risques de sécurité dans les pull requests activée.](/documentation/fr/forge-issue-sync-workflow.webp)
