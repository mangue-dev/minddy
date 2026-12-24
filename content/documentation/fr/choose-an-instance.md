---
{
  "id": "choose-an-instance",
  "locale": "fr",
  "title": "Instances Cloud et auto-hébergées",
  "shareHighlights": [
    {
      "text": "Cloud",
      "tone": "sky",
      "icon": "cloud"
    },
    {
      "text": "auto-hébergées",
      "tone": "sage",
      "icon": "server"
    }
  ],
  "summary": "Comparez minddy Cloud et minddy auto-hébergé : qui exploite le service, où vont vos données, ce que coûte chaque option et quels fournisseurs optionnels vous configurez.",
  "topic": "Premiers pas",
  "type": "explanation",
  "audiences": [
    "member",
    "operator"
  ],
  "workflows": [
    "S07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-13",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "Cloud",
      "self-hosted"
    ],
    "evidence": [
      "docs/editions.md",
      "content/knowledge/open-source.md",
      "docs/self-hosting-distribution.md",
      "app/(marketing)/self-hosting/install/page.tsx",
      "lib/public-routes.ts",
      "desktop/src/local-installer.ts",
      "desktop/src/local-account.ts",
      "lib/managed-services.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the account paragraph and the next step now point local instances to the desktop app's built-in installer; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: #services sentence on AI for a self-hosted instance (personal keys or the instance AI), replacing the stale local AI endpoints claim, source audit against lib/managed-services.ts; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "installation",
    "transfer-between-instances",
    "architecture-and-data-flows",
    "first-project"
  ],
  "aliases": [
    "open-source"
  ],
  "tags": [
    "Choisir le Cloud ou votre propre instance"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Choisir un mode d’exploitation {#choose-an-instance}

minddy Cloud et minddy auto-hébergé utilisent le même cœur public. Choisissez le Cloud si vous souhaitez que minddy exploite l’application, la base de données, Storage et le planificateur. Choisissez l’auto-hébergement si vous devez maîtriser le lieu d’hébergement, les fournisseurs ou le calendrier des mises à jour et pouvez exploiter ces services.

Un compte Cloud appartient au Cloud. Sur une instance auto-hébergée, créez un compte sur cette instance ; aucun compte minddy Cloud n’est nécessaire. Une instance locale installée par l’application desktop crée ce compte pour vous. Vérifiez l’adresse avant de vous connecter ou d’inviter quelqu’un. Deux instances utilisant minddy ne partagent pas automatiquement leurs comptes ni leurs identifiants.


## Responsabilités et coûts {#responsibilities}

| Responsabilité | Cloud | Auto-hébergement |
| --- | --- | --- |
| Infrastructure, mises à jour et incidents | minddy exploite le service. | Vous assurez la maintenance des hôtes, du TLS, de la supervision et des mises à jour. |
| Sauvegardes et récupération | minddy exploite le service Cloud. | Vous conservez les données de la base, les fichiers Storage, la configuration et les clés de chiffrement, puis testez les restaurations. |
| Comptes fournisseurs | minddy détient les comptes des services qu’il exploite. | Vous choisissez et payez l’infrastructure et les fournisseurs optionnels. |
| Assistance | Les conditions d’assistance Cloud s’appliquent. | Les outils de release et l’aide communautaire, sans garantie de résultat, couvrent les défauts reproductibles du cœur ; aucun SLA d’exploitation de votre infrastructure n’est inclus. |

Une équipe sans capacité d’exploitation de bases de données peut par exemple utiliser le Cloud. Un opérateur soumis à des exigences de localisation des données peut choisir l’auto-hébergement et examiner les destinations de chaque fournisseur activé. Héberger l’application ne rend pas local un fournisseur externe d’IA, d’e-mail ou de Git.

## Services nécessaires et optionnels {#services}

Une installation auto-hébergée prise en charge nécessite l’application et Supabase avec PostgreSQL, Auth, Storage et Realtime. PostgreSQL seul ne suffit pas. Utilisez une release étiquetée et sa matrice de compatibilité. Les variantes dérivées de Supabase sans version épinglée et les adaptateurs GitHub Enterprise ou GitLab auto-gérés sont hors du périmètre pris en charge.

L’IA, les e-mails, Git, les notifications push et les statistiques d’usage dépendent de la configuration. L’auto-hébergement n’exige ni Stripe, ni PostHog, ni clé d’IA gérée par minddy, ni compte Cloud. Une configuration optionnelle manquante est signalée ; aucun fournisseur ne la remplace silencieusement. Sur une instance auto-hébergée, chaque personne ajoute sa propre clé de fournisseur d’IA, facturée par ce fournisseur, sauf si l’administrateur partage une clé OpenRouter avec tous les comptes comme [IA de l’instance](/docs/instance-configuration#instance-ai). minddy Cloud inclut l’IA dans ses offres.

Examinez les permissions et les conditions de traitement des données avant d’activer une intégration. Les connexions Git peuvent utiliser le relais de forge géré lorsque vous lancez explicitement l’intégration ; les applications fournisseurs détenues par l’opérateur et la désactivation du relais restent possibles. L’auto-hébergement ne constitue pas une offre réduite pour l’accès aux fonctions du cœur.

## Sources et prochaine étape {#next-step}

Le dépôt de référence est [`mangue-dev/minddy`](https://github.com/mangue-dev/minddy), sous GNU AGPL v3.0 uniquement. Respectez la licence et les règles de nommage pour les versions modifiées ou hébergées. Pour exécuter minddy sur votre propre ordinateur, utilisez l’application desktop : **Auto-héberger minddy** › **Installer sur cet ordinateur** installe et démarre pour vous une [instance locale](/fr/documentation/install-locally#install-locally). Pour un serveur, commencez par l’[assistant d’installation auto-hébergée pas à pas](/fr/auto-hebergement/installer). Consultez la [référence d’installation](/fr/documentation/installation) pour les détails techniques et les vérifications complémentaires. Avant de transférer votre travail, consultez le [guide de transfert entre instances](/fr/documentation/transfer-between-instances) : les identifiants et les abonnements ne sont pas transférés avec les données du compte.
