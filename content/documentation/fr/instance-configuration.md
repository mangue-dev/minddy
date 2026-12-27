---
{
  "id": "instance-configuration",
  "locale": "fr",
  "title": "Configuration d’instance",
  "shareHighlights": [
    {
      "text": "Configuration",
      "tone": "sky",
      "icon": "settings"
    }
  ],
  "summary": "Configurez les origines, les secrets et les fournisseurs optionnels, exposez les points d’accès réseau prévus et maintenez l’exécution des tâches planifiées.",
  "topic": "Exploiter une instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H05",
    "H09",
    "H08"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 30,
  "sourceRevision": 29,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "self-hosted"
    ],
    "profiles": [
      "full",
      "managed",
      "source",
      "local"
    ],
    "evidence": [
      ".env.example",
      "docs/self-hosting.md",
      "lib/capabilities.ts",
      "docs/editions.md",
      "content/knowledge/self-hosting.md",
      "docs/self-hosting-distribution.md",
      "vercel.json",
      "deploy/self-hosted/Caddyfile.full",
      "deploy/self-hosted/compose.full.yml",
      "deploy/self-hosted/scheduler.mjs",
      "app/api/cron/issue-index/route.ts",
      "app/api/cron/smart-fill-reevaluation/route.ts",
      "app/api/cron/ai-instruction-proposals/route.ts",
      "app/api/cron/default-branch-commits/route.ts",
      "lib/scheduled-jobs.ts",
      "app/api/cron/schedule/route.ts",
      "lib/managed-services.ts",
      "lib/server/platform-api-key.ts",
      "lib/instance-variables.ts",
      "lib/forge-relay.ts",
      "lib/server/forge-relay/provisioning.ts",
      "lib/server/forge-relay/status.ts",
      "lib/instance-ai-providers.ts",
      "lib/server/instance-ai-key-check.ts",
      "lib/server/model-config.ts",
      "lib/capability-availability.ts",
      "components/capability-notice.tsx",
      "lib/server/capabilities.ts",
      "lib/web-push-config.ts",
      "lib/server/push/instance-vapid.ts",
      "lib/server/instance-storage-policy.ts",
      "lib/self-hosted-public-routes.ts",
      "lib/server/recommended-models-remote.ts",
      "lib/product-email-config.ts",
      "lib/server/product-email/config.ts",
      "app/api/cron/product-emails/route.ts",
      "deploy/self-hosted/Caddyfile",
      "deploy/self-hosted/compose.managed.yml",
      "app/api/cron/instance-alerts/route.ts"
    ]
  },
  "review": {
    "revision": 30,
    "fact": "agent:claude-code (MIN-1294: instance-alerts job in the job table, checked against lib/scheduled-jobs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-654: translated from English revision 28; see the English fact for sources); agent:claude-code (MIN-1217: PRODUCT_EMAIL_FROM sentence of #optional-providers and the /api/cron/product-emails row of the scheduled jobs table, checked against lib/product-email-config.ts, lib/server/product-email/config.ts, lib/instance-variables.ts, lib/scheduled-jobs.ts and vercel.json; covered by unit tests, not checked on a running server; no figure affected); agent:claude-code (MIN-1178 lot: translated from English revision 26; see the English fact for sources); agent:claude-code (MIN-1157 and MIN-1158: #capabilities sentences on the absent storage quota without billing and on the public site and sign-up terms an instance does not serve, checked against supabase/migrations/20270109200235_instance_storage_policy.sql, lib/server/instance-storage-policy.ts, a rolled-back probe of the quota functions on the preview database, lib/self-hosted-public-routes.ts, proxy.ts and components/auth/auth-chrome.tsx; covered by tests, not checked on a running self-hosted instance; no figure affected); agent:claude-code (MIN-856: #configure Web Push sentence rewritten for the instance's own VAPID pair, the subject defaulting to the HTTPS address, file priority, what the push services see and the apps a self-hosted instance cannot reach, checked against lib/web-push-config.ts, lib/server/push/instance-vapid.ts, lib/server/push/vapid.ts and lib/capabilities.ts; covered by unit tests, not checked on a real HTTPS server; no figure affected); agent:claude-code (MIN-852: #instance-ai rewritten for providers added in Administration → AI (the providers of account AI settings, keys checked and stored encrypted, OPENROUTER_API_KEY still read from the file), one provider per kind of model and the default choice, kinds a provider lacks, the decision model on OpenRouter only, removing a provider, calls priced from tokens; checked against lib/instance-ai-providers.ts, lib/server/instance-ai-credentials.ts, lib/server/model-config.ts, lib/model-catalog-capability.ts, app/api/admin/ai-providers/route.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-854: #git-and-code rewritten around the default relay, what passes through minddy, your own app, the opt-out and instances out of reach of the internet, checked against lib/forge-relay.ts, lib/server/forge-relay/provisioning.ts, lib/server/forge-relay/status.ts, lib/server/forge-relay/fanout.ts, app/api/cron/default-branch-commits/route.ts and lib/instance-variables.ts; covered by tests, not exercised against a running relay; no figure affected); agent:claude-code (MIN-1149: a failed scheduled run is retried after 15 minutes, then at growing intervals, checked against lib/scheduled-jobs.ts isJobDue and its tests; not checked on a running server); agent:claude-code (MIN-865: scheduler asks /api/cron/schedule what is due and catches a missed pass up once, checked against deploy/self-hosted/scheduler.mjs, lib/scheduled-jobs.ts, app/api/cron/schedule/route.ts and their tests; not checked on a running server; diagram kept); agent:claude-code (MIN-1072: full-profile proxy sentence of the network section, checked against deploy/self-hosted/Caddyfile.full, deploy/self-hosted/database-proxy.mjs and the upstream self-hosted/v0.8.4 Envoy routes; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1067: /api/cron/default-branch-commits row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/default-branch-commits/route.ts; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-988: weekly /api/cron/ai-instruction-proposals row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/ai-instruction-proposals/route.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: new #instance-ai section (no shared AI by default, OPENROUTER_API_KEY shared with every account from the file or the Instance AI (optional) variable, no plan or per-account quota, Costs and Models tabs, credit limit at OpenRouter, anonymous calls excluded) and the #optional-providers paragraph, which also drops the stale local AI endpoint claim, source audit against lib/managed-services.ts, lib/capabilities.ts, lib/server/platform-api-key.ts, lib/instance-variables.ts, lib/admin-tabs.ts and messages/*.json; not checked on a running instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-863: new #capability-absence section (what disappears without Git, a scheduler or application email, the notice on the Code review page, the capability_unavailable code), checked against lib/capability-availability.ts, lib/use-capability.ts, components/capability-notice.tsx, components/create-project-wizard.tsx, components/pull-requests/pull-requests-home.tsx, lib/server/routines.ts, lib/server/assistant/tools/reminders.ts, lib/server/mcp/tools.ts, lib/server/agent/pr-access.ts and messages/*.json; covered by tests, not walked through on a running instance; no figure affected); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (fr MIN-654 CDN paragraph, in the locale's formal register; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1217 PRODUCT_EMAIL_FROM sentence and scheduled job row, with catalog UI labels, in the locale's register and glossary; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1178 passages with catalog UI labels, in the locale's formal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1157 storage quota and MIN-1158 public site sentences, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-856 Web Push passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-854 #git-and-code passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1149 retry sentence, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1072 proxy sentence; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1067 table row, code only; agent review, not human acceptance); agent:claude-code (fr changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "workspace-encryption",
    "authentication-and-email",
    "architecture-and-data-flows",
    "update-an-instance",
    "numo"
  ],
  "aliases": [
    "optional-providers",
    "proxy-network-and-jobs"
  ],
  "tags": [
    "Configurer les origines, secrets et capacités de l’instance",
    "Activer volontairement les fournisseurs optionnels",
    "Exposer les origines publiques et exécuter les tâches planifiées"
  ],
  "figures": [
    {
      "id": "optional-providers-flow",
      "kind": "diagram",
      "src": "/documentation/fr/optional-providers-flow.svg",
      "alt": "Schéma: L’opérateur choisit une capacité optionnelle. Identifiants complets et conditions fournisseur. Destination externe explicitement choisie. Vérifier le comportement et suivre les coûts.",
      "caption": "Activer un service optionnel ajoute ses propres identifiants, destinations de données et coûts d’utilisation.",
      "revision": 30,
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
            "title": "L’opérateur choisit une capacité optionnelle"
          },
          {
            "title": "Identifiants complets et conditions fournisseur"
          },
          {
            "title": "Destination externe explicitement choisie"
          },
          {
            "title": "Vérifier le comportement et suivre les coûts"
          }
        ]
      }
    },
    {
      "id": "proxy-network-and-jobs-flow",
      "kind": "diagram",
      "src": "/documentation/fr/proxy-network-and-jobs-flow.svg",
      "alt": "Schéma: Proxy HTTPS public. Origines application et Supabase public. Base et ports internes privés. Jobs authentifiés, arrêtés en maintenance.",
      "caption": "L’accès public utilise HTTPS, tandis que les services internes restent privés et les tâches planifiées sont arrêtées pendant la maintenance.",
      "revision": 30,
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
            "title": "Proxy HTTPS public"
          },
          {
            "title": "Origines application et Supabase public"
          },
          {
            "title": "Base et ports internes privés"
          },
          {
            "title": "Jobs authentifiés, arrêtés en maintenance"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "optional-providers-flow",
    "proxy-network-and-jobs-flow"
  ]
}
---

La configuration d’instance définit les origines publiques, les secrets et les services proposés aux utilisateurs. Préservez les identifiants existants avant de modifier l’environnement protégé, renseignez tous les paramètres nécessaires à chaque fournisseur optionnel, puis vérifiez l’exposition réseau et les tâches planifiées authentifiées.

## Configurer les origines, secrets et capacités de l’instance {#instance-configuration}

Définissez `MINDDY_PUBLIC_APP_URL` comme une origine absolue unique, sans chemin ni barre finale. Un service public utilise HTTPS ; `localhost` et une IPv4 privée de confiance peuvent utiliser HTTP. `MINDDY_PUBLIC_SUPABASE_URL` et `MINDDY_PUBLIC_SUPABASE_ANON_KEY` doivent désigner la même pile Supabase. Ces valeurs arrivent au navigateur. `SUPABASE_SERVICE_ROLE_KEY` reste exclusivement côté serveur et est obligatoire en production. Ne la mettez jamais dans une variable publique ni un bundle client. L’URL de base de données sert aux outils et ne remplace pas la configuration API.

### Conserver les secrets {#secrets}

L’installateur crée les valeurs manquantes de `GIT_STATE_SECRET`, `GIT_TOKEN_ENCRYPTION_SECRET`, `AI_KEY_ENCRYPTION_SECRET`, `FEEDBACK_SSO_ENCRYPTION_SECRET`, `MINDDY_DATA_ROOT_KEY` et `CRON_SECRET`. La racine de chiffrement contient exactement 64 caractères hexadécimaux. Gardez-la hors de PostgreSQL avec une copie de récupération protégée. Conservez l’environnement en mode `0600` et hors de Git. Ne l’exécutez pas comme script shell et ne l’affichez pas. Relancer l’installation ne renouvelle pas les secrets. Leur perte peut rendre les données existantes illisibles ; une rotation volontaire exige la procédure de récupération correspondante.

### Appliquer et contrôler une modification {#capabilities}

`MINDDY_PUBLIC_SITE_NAME` et `MINDDY_PUBLIC_CONTACT_EMAIL` identifient votre instance. `ADMIN_EMAILS` est une liste d’administrateurs séparés par des virgules ; l’accès privilégié exige aussi MFA. `MINDDY_PUBLISH_MODEL_CONFIG=1` publie la configuration de modèles IA de l’instance à l’adresse `/api/recommended-models` (voir [la configuration de modèles recommandée](/docs/recommended-models)) ; laissez-la vide sauf si d’autres instances l’importent ou la suivent. `MINDDY_CONFIG_OVERRIDES=1` permet aux administrateurs de modifier certaines variables depuis l’administration, dont les valeurs remplacent alors celles de ce fichier ([modifier les variables de l’instance](/docs/instance-administration#instance-variables)) ; seul le fichier peut la définir. `OAUTH_ISSUER` reste normalement vide, sauf si vous publiez volontairement OAuth à une autre origine stable. Désactivez IA et facturation gérées en self-hosted. Sans facturation, les comptes n’ont pas de quota de stockage : seuls les plafonds par fichier et le disque du serveur limitent les envois. L’instance ne sert aucune page du site de minddy Cloud : son adresse ouvre la connexion, les liens vers les tarifs, les conditions ou le journal des modifications ouvrent www.minddy.app, et l’inscription ne fait accepter les conditions de minddy à personne ; informez vous-même les personnes qui s’inscrivent. Activez les services optionnels avec leur configuration complète. Redémarrez ou recréez l’application après un changement de valeurs publiques au runtime ; l’image OCI ne nécessite pas de reconstruction. Le doctor distingue capacité incomplète et panne du cœur. Testez ensuite les liens de compte et callbacks sur l’origine prévue.

### Ce que l’on voit quand une fonction est désactivée {#capability-absence}

Quand une capacité optionnelle est désactivée ou incomplète, minddy retire ce qui en dépend plutôt que de proposer une commande qui échoue. Sans GitHub ni GitLab, l’assistant de création de projet saute son étape Git et aucun nouveau dépôt ne peut être lié ; les dépôts liés auparavant gardent leur connexion. Sans scheduler, les routines et les rappels de Numo ne peuvent pas être créés, et une routine en pause ne peut pas être reprise. Sans e-mail applicatif, les invitations parviennent aux comptes existants par l’**Inbox** et aux autres par le lien d’invitation, et les visiteurs d’un tableau de retours ne peuvent pas se connecter avec un code par e-mail.

L’écran où se trouverait la fonction dit pourquoi. Sur la page **Code review** sans GitHub ni GitLab, un membre lit que la fonction n’est pas disponible sur cette instance et qu’un administrateur peut l’activer ; un administrateur obtient aussi un lien vers **Administration** → **Instance**, dont le groupe **Fonctionnalités** nomme ce qui manque, et vers cet article. L’API répond `503` avec le code `capability_unavailable`, et les outils de Numo et du MCP renvoient le même code : un client ou un agent signale alors la fonction comme indisponible au lieu de réessayer.

### Configurer les retours et les signalements de documentation {#product-feedback}

Définissez `MINDDY_FEEDBACK_KEY` avec une clé d’intégration de retours pour activer Partager un retour dans l’app. Pour les signalements de documentation, créez une intégration de retours distincte dans le projet destinataire, choisissez l’objectif Documentation par défaut et enregistrez sa clé sous `MINDDY_DOCUMENTATION_FEEDBACK_KEY`. Les deux clés restent côté serveur. Les envois passent par `/api/v1/feedback` sur l’origine définie par `MINDDY_PUBLIC_APP_URL`. Redémarrez l’application après toute modification de ces valeurs.

Signaler une erreur sur un article nécessite un compte connecté. Après connexion, le lecteur retrouve le même article avec le modal Partager un retour ouvert. Le titre et la description sont initialement vides. Après l’envoi, le serveur ajoute l’identifiant de l’article, sa langue, sa révision et son URL publique au signalement ; ces informations ne sont pas des champs modifiables du formulaire. L’intégration de documentation rattache automatiquement le retour à l’objectif choisi. Sans `MINDDY_DOCUMENTATION_FEEDBACK_KEY`, le bouton de signalement est désactivé avec une explication.

## Activer volontairement les fournisseurs optionnels {#optional-providers}

Le cœur n’exige ni Stripe, ni PostHog, ni compte Cloud, ni clé IA gérée par minddy. Les services externes ajoutent coûts, permissions et destinations des données. Examinez leurs conditions avant activation. Les diagnostics signalent les valeurs manquantes au lieu de choisir un fournisseur de secours. Laissez `MINDDY_MANAGED_AI` et `MINDDY_MANAGED_BILLING` désactivés : ils servent les offres de minddy Cloud. Pour l’IA, consultez [partager une IA de l’instance](#instance-ai).


![Schéma: L’opérateur choisit une capacité optionnelle. Identifiants complets et conditions fournisseur. Destination externe explicitement choisie. Vérifier le comportement et suivre les coûts.](/documentation/fr/optional-providers-flow.svg)

### Renseigner les fournisseurs {#configure}

L’e-mail applicatif exige `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `FEEDBACK_EMAIL_FROM` et `INVITATION_EMAIL_FROM`. Les e-mails de premiers pas, les alertes d’utilisation et les annonces décrits dans [Choisir les e-mails que vous recevez](/docs/notifications-and-inbox#product-emails) exigent aussi `PRODUCT_EMAIL_FROM` ; sans elle, l’instance n’en envoie aucun et les paramètres du compte masquent leurs interrupteurs. `console` est refusé en production ; SMTP Auth reste séparé. Web Push ne demande aucune variable sur une instance auto-hébergée servie en HTTPS : sans `MINDDY_PUBLIC_VAPID_PUBLIC_KEY` ni `VAPID_PRIVATE_KEY`, l’instance crée sa propre paire à son premier démarrage et la garde dans sa base de données, et `VAPID_SUBJECT` prend par défaut l’adresse de l’instance. Une paire définie dans le fichier l’emporte ; renseignez les deux moitiés ou aucune. Les abonnements existants dépendent de la paire utilisée. Les navigateurs reçoivent alors les notifications directement de l’instance, par le service de push de leur éditeur, qui voit l’adresse de l’instance et la taille de chaque message, jamais son contenu ; les appareils doivent pouvoir joindre ce service par Internet. Les apps iOS, macOS et Windows ne peuvent pas recevoir de notifications push d’une instance auto-hébergée. Voir [Vérifier les notifications push](/docs/instance-administration#push). L’analytique exige une paire clé/hôte PostHog complète ; le suivi d’erreurs ajoute `MINDDY_PUBLIC_ERROR_TRACKING=1`. L’assistant d’installation propose `application-email` et `web-push`, à vous de fournir les identifiants externes. N’employez pas les identités d’expéditeur minddy ni ses identifiants de release native sur une autre instance.

### Partager une IA de l’instance {#instance-ai}

Une instance auto-hébergée n’a pas d’IA partagée par défaut. Chaque personne ajoute sa propre clé de fournisseur dans **Paramètres du compte** → **IA**, et un compte sans clé n’a aucune fonctionnalité IA. L’installation ne demande aucune clé d’IA.

Pour donner l’IA à tous les comptes, ajoutez un ou plusieurs fournisseurs dans l’onglet **IA** du tableau de bord d’administration, sous **Fournisseurs** ([ajouter les fournisseurs](/docs/instance-administration#ai-providers)). Il propose les mêmes fournisseurs que les réglages IA d’un compte : OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen et tout point d’accès compatible OpenAI. Le fournisseur vérifie chaque clé avant son enregistrement, la clé est stockée chiffrée et s’applique en une minute, sans redémarrage. Une clé OpenRouter peut aussi se définir dans `OPENROUTER_API_KEY`, dans le fichier d’environnement ; redémarrez l’application après l’avoir modifié. Chaque compte trouve alors **IA de l’instance** dans ses [réglages IA](/docs/ai-settings-and-usage#ai-keys-and-models), et peut toujours ajouter ses propres clés et choisir un fournisseur pour chaque usage.

Les appels partent vers chaque fournisseur exactement comme avec la clé personnelle d’un membre pour ce fournisseur. Le même onglet choisit un fournisseur pour les modèles de langage, un pour les embeddings et un pour la transcription, puis leurs modèles ([choisir les modèles](/docs/instance-administration#models)). Tant que vous n’avez pas choisi, chaque type de modèle passe par OpenRouter si l’instance l’a, sinon par le premier fournisseur qui propose ce type de modèle. Certains fournisseurs n’en proposent pas tous les types : Anthropic n’a par exemple aucun modèle d’embeddings ni de transcription. Avec Anthropic seul, la dictée, la recherche par le sens et **Indexer les tickets** ne s’affichent pas pour les comptes qui n’ont pas leur propre clé pour ce type de modèle. Le modèle de décision ne passe que par OpenRouter : sans lui, les décisions reviennent au modèle de langage des **Tâches simples**.

Un modèle que vous ne choisissez pas suit la [configuration recommandée](/docs/recommended-models) de minddy, que l’instance lit sur minddy Cloud au plus toutes les six heures, par une requête anonyme qui n’envoie rien sur l’instance. C’est la seule requête qu’une instance auto-hébergée adresse d’elle-même à minddy. Définissez `MINDDY_RECOMMENDED_MODELS_URL=off` pour l’arrêter : les modèles intégrés à minddy s’appliquent alors. Pour suivre une autre instance, donnez à cette variable l’adresse `/api/recommended-models` de celle-ci. Quand un fournisseur est retiré, les types de modèle qui passaient par lui passent sur un autre fournisseur avec ses modèles par défaut, et l’onglet **IA** l’indique sur chaque carte.

Vous payez à chaque fournisseur ce que tous les comptes consomment. Par défaut, aucun compte n’a de plafond : pour en fixer un, attribuez aux comptes un plan dans **Plans d’usage**, sous l’onglet **Coûts** ([plafonner les comptes](/docs/instance-administration#usage-plans)). Suivez la dépense dans ce même onglet, et fixez une limite de crédit sur chaque clé chez son fournisseur pour plafonner le total. Seul OpenRouter renvoie le prix de chaque appel : l’onglet **Coûts** calcule celui des appels des autres fournisseurs à partir de leurs tokens, et un modèle qu’OpenRouter ne liste pas a un prix inconnu. Les appels anonymes (la démo de dictée de la page d’accueil et les réponses de la FAQ) n’utilisent jamais ces clés. Retirer tous les fournisseurs désactive l’IA de l’instance ; les comptes sans clé personnelle perdent alors leurs fonctionnalités IA.

### Connecter Git et l’exécution de code {#git-and-code}

GitHub.com et GitLab.com sont pris en charge, contrairement à Enterprise Server et GitLab autogéré.

Sans application à vous, GitHub et GitLab se connectent par le relais de minddy, qui utilise l’application GitHub et l’application GitLab de minddy ; aucune variable n’est nécessaire. L’instance s’enregistre auprès du relais à la première connexion, ou quand vous cliquez sur **Enregistrer maintenant** sous **Git**, dans l’onglet **Instance** de l’[administration](/docs/instance-administration#git), qui indique aussi pourquoi un enregistrement a échoué. Par le relais, minddy reçoit l’identifiant et le nom d’hôte de l’instance, émet des jetons d’accès de courte durée, gère les connexions à GitHub et à GitLab (le jeton de renouvellement de GitLab y transite), transmet les événements des dépôts liés et garde la liste des dépôts liés. Les tickets, les pages, les commentaires et le reste du contenu des projets restent sur l’instance.

Pour utiliser votre propre application, créez une application GitHub ou une application OAuth GitLab et renseignez ses variables (`GITHUB_APP_*`, `GITLAB_OAUTH_*`) : les nouvelles connexions à cette forge contournent alors le relais. Pour désactiver le relais, lancez l’installeur avec `--no-forge-relay` ou définissez `MINDDY_FORGE_RELAY=0` ; avec `MINDDY_CONFIG_OVERRIDES=1`, l’interrupteur **Relais de minddy** sous **Git** fait de même. Les connexions établies par le relais continuent de l’utiliser jusqu’à leur reconnexion, même une fois votre propre application configurée. Désactiver le relais les arrête jusqu’à ce que vous les reconnectiez par votre propre application. Le relais ne transmet les événements qu’à une adresse joignable depuis Internet : sur une instance locale ou une adresse de réseau privé, les pull requests se mettent à jour quand vous les ouvrez et les commits de la branche par défaut toutes les 15 minutes, mais les tickets synchronisés et les mentions de Numo faites sur la forge n’arrivent pas.

Numo n’exécute pas de code : le serveur de référence n’a besoin d’aucun runner de code ni d’aucune sandbox, et aucun service ne reçoit le socket Docker. Les réglages laissés par une release antérieure, comme `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` et les identifiants Vercel Sandbox, sont ignorés ; retirez-les de l’environnement protégé.

## Exposer les origines publiques et exécuter les tâches planifiées {#proxy-network-and-jobs}

Une installation publique exige un proxy TLS et une redirection HTTP vers HTTPS. Origines applicative et Supabase, redirections Auth, callbacks OAuth et en-têtes transmis doivent correspondre. Gardez PostgreSQL, Studio et ports internes hors d’Internet. En full, le proxy ne transmet que les API Supabase (`/auth/v1`, `/rest/v1`, `/realtime/v1`, `/storage/v1`, `/functions/v1`, `/graphql/v1`) et répond 404 ailleurs ; ouvrez Studio par un tunnel SSH vers `127.0.0.1:8001` sur le serveur. En full, l’application appelle `http://api-gw:8000` en interne ; le navigateur et les liens générés conservent l’origine publique Supabase. HTTP privé exige `localhost` ou une IPv4 privée de confiance, sans redirection de ports du routeur.

Derrière un CDN ou un autre proxy inverse, indiquez au Caddy du profil de référence quelles connexions viennent de lui : renseignez `MINDDY_TRUSTED_PROXIES` avec ses plages d’adresses, séparées par des espaces, et `MINDDY_CLIENT_IP_HEADER` avec l’en-tête qui porte l’adresse du visiteur. Pour Cloudflare, utilisez les plages qu’il publie et `CF-Connecting-IP`. Caddy transmet alors l’adresse du visiteur à minddy, qui compte ses limites de requêtes par adresse, et à Supabase ; sur toute autre connexion, il ignore cet en-tête. Sans ces variables, tous les visiteurs passés par le proxy partagent son adresse, et donc les mêmes limites.


![Schéma: Proxy HTTPS public. Origines application et Supabase public. Base et ports internes privés. Jobs authentifiés, arrêtés en maintenance.](/documentation/fr/proxy-network-and-jobs-flow.svg)

### Fournir une planification authentifiée {#schedules}

Les profils Compose de référence démarrent leur planificateur et génèrent `CRON_SECRET`. Un déploiement personnalisé depuis les sources doit fournir un planificateur HTTP équivalent. Chaque requête envoie `Authorization: Bearer <CRON_SECRET>` ; une valeur vide ou incorrecte retourne 401. Ne journalisez pas cet en-tête. Les horaires ci-dessous sont en UTC et appartiennent à cette version. Utilisez l’ensemble de la version déployée : les routes peuvent évoluer avec l’application.

Le planificateur de référence ne porte pas de liste à lui. Chaque minute, il demande à `/api/cron/schedule` quelles tâches sont dues, appelle chacune et signale l’exécution à l’application. Une tâche est due quand sa dernière heure prévue est plus récente que sa dernière exécution enregistrée : un passage manqué pendant l’arrêt du serveur ou du planificateur s’exécute une fois à son redémarrage, jamais une fois par occurrence manquée. Une exécution en échec est relancée 15 minutes plus tard, puis à intervalles croissants, jusqu’à ce qu’elle réussisse ou que l’heure prévue suivante arrive. Un planificateur personnalisé qui appelle le tableau ci-dessous à chaque minute fonctionne toujours, mais il ne rattrape rien et laisse **Tâches planifiées** vide dans la console d’administration. Pour avoir les deux, lancez `deploy/self-hosted/scheduler.mjs` de la version installée avec `CRON_SECRET` et `MINDDY_SCHEDULER_URL`.


Par rapport au scheduler de la v0.11.0, cette version ajoute `numo-turns`, `forge-relay-maintenance`, `page-materialization`, `issue-index` et `smart-fill-reevaluation`, et n’appelle plus `/api/cron/agent-drain` ni `/api/cron/automations`, retirés avec le travail de code de Numo et les automatisations de projet. Un scheduler personnalisé copié depuis la v0.11.0 doit être mis à jour selon ce tableau.

| Endpoint | Horaire (UTC) |
| --- | --- |
| `/api/cron/feedback-analysis` | `0 * * * *` |
| `/api/cron/numo-turns` | `* * * * *` |
| `/api/cron/forge-relay-deliveries` | `* * * * *` |
| `/api/cron/forge-relay-maintenance` | `35 * * * *` |
| `/api/cron/page-materialization` | `* * * * *` |
| `/api/cron/smart-assign` | `*/5 * * * *` |
| `/api/cron/smart-fill-reevaluation` | `* * * * *` |
| `/api/cron/issue-index` | `25 * * * *` |
| `/api/cron/default-branch-commits` | `*/15 * * * *` |
| `/api/cron/routines` | `*/5 * * * *` |
| `/api/cron/instance-alerts` | `*/5 * * * *` |
| `/api/cron/billing-sync` | `15 * * * *` |
| `/api/cron/fx-rate` | `30 15 * * *` |
| `/api/cron/encryption-maintenance` | `47 * * * *` |
| `/api/cron/data-retention` | `45 3 * * *` |
| `/api/cron/ai-instruction-proposals` | `20 4 * * 1` |
| `/api/cron/product-emails` | `7,22,37,52 * * * *` |

### Arrêter les jobs en maintenance {#maintenance}

Arrêtez planificateur, application, workers et accès public Supabase avant sauvegarde ou migration. L’arrêt de l’application seule autorise encore des écritures API directes. Effectuez les contrôles de maintenance pendant que jobs et entrée publique restent fermés, puis rouvrez après validation de la base, Auth, Storage et application. Pour un job inactif, vérifiez en privé état du planificateur, origine canonique et secret. Les routines et les rappels de Numo exigent le planificateur serveur, sans application desktop ouverte.
