---
{
  "id": "api-and-webhooks",
  "locale": "fr",
  "title": "API, webhooks et SSO des retours",
  "shareHighlights": [
    {
      "text": "API",
      "tone": "sky",
      "icon": "api"
    },
    {
      "text": "retours",
      "tone": "lavender",
      "icon": "chat"
    }
  ],
  "summary": "Créez des tickets ou des retours via l’API d’intégration, vérifiez les webhooks signés et authentifiez les visiteurs des retours avec le SSO.",
  "topic": "Concepts techniques",
  "type": "guide",
  "audiences": [
    "integrator"
  ],
  "workflows": [
    "T07",
    "F06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 12,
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
      "desktop",
      "mobile",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/feedback/integration-contract.ts",
      "lib/server/integration-auth.ts",
      "lib/server/integrations.ts",
      "app/api/v1/issues/route.ts",
      "app/api/v1/feedback/route.ts",
      "app/api/v1/feedback/[id]/vote/route.ts",
      "lib/feedback/sso-jwt.ts",
      "app/f/[token]/sso/route.ts",
      "lib/server/feedback/posts.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-integrations.tsx",
      "lib/capabilities.ts",
      "components/integrations/create-integration-wizard.tsx"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-1238: regenerating an integration key, in #integration-api-and-webhooks; checked against lib/server/integrations.ts, lib/server/webhooks.ts, lib/server/mcp/tools.ts and components/project-integrations.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-885: email written e-mail as in the fr catalog; wording only, no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-867: integrations on an instance only this computer or a private network reaches, checked against lib/capabilities.ts, lib/feedback/integration-contract.ts (usage.reachability), lib/server/integration-prompt.ts, lib/server/mcp/tools.ts and components/integrations/create-integration-wizard.tsx; covered by lib/feedback/integration-contract.test.ts and lib/server/integration-prompt.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1238 passage written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "integration-troubleshooting",
    "minddy-mcp"
  ],
  "aliases": [
    "integration-api-and-webhooks",
    "feedback-ingestion-and-sso"
  ],
  "tags": [
    "Créer tickets ou feedback et recevoir des webhooks signés",
    "Connecter ingestion des retours et SSO visiteurs"
  ],
  "figures": [
    {
      "id": "integration-api-and-webhooks-flow",
      "kind": "diagram",
      "src": "/documentation/fr/integration-api-and-webhooks-flow.svg",
      "alt": "Schéma: Le serveur garde la clé d’intégration projet. POST tickets ou feedback avec le bon type. Le propriétaire choisit la destination webhook. Réception : HMAC brut et UUID de livraison.",
      "caption": "Lisez les étapes dans cet ordre. Le serveur garde la clé d’intégration projet. `POST` tickets ou feedback avec le bon type. Le propriétaire choisit la destination webhook. Réception : HMAC brut et UUID de livraison.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "items": [
          {
            "title": "Le serveur garde la clé d’intégration projet"
          },
          {
            "title": "`POST` tickets ou feedback avec le bon type"
          },
          {
            "title": "Le propriétaire choisit la destination webhook"
          },
          {
            "title": "Réception : HMAC brut et UUID de livraison"
          }
        ]
      }
    },
    {
      "id": "feedback-ingestion-and-sso-workflow",
      "kind": "diagram",
      "src": "/documentation/fr/feedback-ingestion-and-sso-workflow.svg",
      "alt": "Séquences distinctes d’ingestion backend et de SSO navigateur, avec deux secrets.",
      "caption": "La clé d’ingestion authentifie les appels serveur. Le secret SSO du tableau signe un jeton visiteur court, à usage unique.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        760
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "columns",
        "title": "Deux parcours de retours distincts",
        "columns": [
          {
            "title": "Ingestion côté serveur",
            "items": [
              "Le backend garde la clé de retours",
              "`POST /api/v1/feedback` avec clé Bearer et identité stable",
              "HTTP 201 : retour enregistré dans la boîte équipe ; tableau désactivé possible"
            ]
          },
          {
            "title": "SSO du visiteur navigateur",
            "items": [
              "Le backend garde le secret SSO séparé du tableau",
              "Signer JWT `HS256` : `sub`, `exp`, `jti` unique ; validité ≤ 600 s",
              "Rediriger le navigateur vers `/f/<board-token>?sso=<jwt>`",
              "Le jeton à usage unique crée la session ; ouvrir Mes retours"
            ]
          }
        ],
        "note": "Ne jamais envoyer clé d’ingestion ou secret SSO au code navigateur. Tolérance d’horloge : 60 s."
      }
    }
  ],
  "requiredFigures": [
    "integration-api-and-webhooks-flow",
    "feedback-ingestion-and-sso-workflow"
  ]
}
---

L’API d’intégration reçoit des tickets ou des retours depuis un serveur, avec des clés propres au projet. Les intégrations de tickets peuvent aussi envoyer des webhooks signés ; le SSO des visiteurs des retours utilise un secret distinct du tableau. Suivez les contrôles des points d’accès, de l’identité et de la livraison : les clés restent sur le serveur et les jetons de redirection SSO ne doivent pas figurer dans les journaux partagés.

## Créer tickets ou feedback et recevoir des webhooks signés {#integration-api-and-webhooks}

Le propriétaire crée une intégration avec **Nouvelle intégration** sur la ligne de titre de **Paramètres du projet** → **Intégrations**. Choisissez `issues` pour les tâches internes en triage, `feedback` pour les besoins utilisateur avec votes/statut public. La clé `mdy_` en clair apparaît une fois. Gardez-la uniquement côté serveur, dans `MINDDY_API_KEY` ou `MINDDY_FEEDBACK_KEY`, jamais navigateur, dépôt ou journaux partagés. Chaque intégration est listée avec son nom, le préfixe de sa clé, sa date de création, sa dernière utilisation et un badge **Tickets** ou **Retours**. Pour remplacer une clé perdue ou qui a fuité, le propriétaire choisit **Régénérer la clé** dans le menu ⋯ de l’intégration et confirme. La nouvelle clé apparaît une seule fois et l’ancienne cesse de fonctionner immédiatement. L’intégration garde son nom, ses tickets, son objectif par défaut et son webhook, dont les signatures sont dès lors calculées avec la nouvelle clé : mettez votre serveur à jour pour les deux. Une intégration révoquée ne peut pas recevoir de nouvelle clé. Le propriétaire peut aussi le demander à un agent connecté par MCP, qui utilise `minddy_regenerate_integration_key` et reçoit la nouvelle clé. Pour en révoquer une, le propriétaire choisit **Révoquer** dans son menu ⋯ et confirme ; elle porte alors le badge **Révoquée** et passe en fin de liste, estompée. La révocation est définitive ; clés inconnues/révoquées retournent 401 `invalid_api_key`. La clé appartient à un projet et ne peut appeler l’autre famille d’endpoints (403 `wrong_key_kind`). Une intégration n’est pas une personne : elle n’a aucun rôle dans le projet et garde les permissions fixes de son type lorsque les rôles des membres changent. Les lecteurs ne voient pas les intégrations.

Les intégrations appellent l’instance à son adresse configurée. Sur une instance auto-hébergée que seul cet ordinateur peut joindre, comme une [instance locale](/docs/install-locally#inbound-reachability), seul du code qui tourne sur le même ordinateur peut appeler l’API ; sur une adresse de réseau privé ou de VPN, seuls les appareils qui y sont connectés le peuvent. L’assistant **Nouvelle intégration** le dit dès sa première étape. Une clé créée par MCP ou par Numo renvoie un objet `reachability` dans son `usage`, et le prompt généré le dit à votre agent de code. Les webhooks sortants ne sont pas concernés : minddy livre toujours à une adresse que votre app expose.

![Schéma: Le serveur garde la clé d’intégration projet. POST tickets ou feedback avec le bon type. Le propriétaire choisit la destination webhook. Réception : HMAC brut et UUID de livraison.](/documentation/fr/integration-api-and-webhooks-flow.svg)

### Envoyer les champs corrects {#send}

Utilisez `GET /api/v1/issues/options` pour obtenir les identifiants des catégories du projet et les valeurs de priorité et d’effort. Envoyez ensuite `POST /api/v1/issues` avec un titre non vide et, si nécessaire, une description Markdown, une priorité, un effort et des catégories.

| Champ | Limite |
| --- | --- |
| Titre | 500 caractères |
| Description | 65 536 caractères |
| Catégories | 50 identifiants |

Le ticket créé entre toujours en triage ; son statut, son responsable et son `parent` ne sont pas réglables de l’extérieur. La réponse 201 contient `id`, `number`, `identifier` et `status`. Pour les champs des retours, les contrôles d’identité et la modération, suivez la [procédure d’ingestion des retours](#feedback-ingestion-and-sso).

```bash
curl --fail-with-body --request POST "$MINDDY_ORIGIN/api/v1/issues" \
  --header "Authorization: Bearer $MINDDY_API_KEY" \
  --header 'Content-Type: application/json' \
  --data '{"title":"Rapport de démonstration","description":"Reproduire avec des données de démonstration","priority":"low","effort":"s"}'
```

### Vérifier et dédupliquer les événements {#receive}

Une intégration `issues` envoie `issue.created`, `issue.status_changed` et `issue.updated`. Le propriétaire choisit toute nouvelle destination avec **Configurer le webhook…** dans le menu ⋯ de l’intégration. Une fois la destination définie, la ligne **Webhook** sous l’intégration indique la dernière livraison, acceptée ou refusée avec sa date, ou **Aucune livraison pour le moment**. Les agents peuvent régler événements/périmètre existants ou désactiver, sans créer de nouveau canal sortant. Le périmètre `integration` limite aux tickets de cette clé ; `all` couvre tout le projet. Vérifiez `X-minddy-Signature` : `sha256=` suivi de HMAC-SHA256 sur les octets bruts reçus, avec comme clé le digest SHA-256 hexadécimal minuscule de la clé API. Comparez en temps constant avant de croire le contenu. Ne parsez/résérialisez pas avant le hash. `X-minddy-Delivery` correspond à `delivery_id` ; dédupliquez par UUID.

### Traiter les échecs et limites {#limits}

La livraison est sans garantie : délai de cinq secondes et une tentative immédiate après erreur réseau ou 5xx, puis abandon définitif. Doublons et désordre sont possibles. Persistez le contenu vérifié, retournez 2xx rapidement et traitez après. `issue.updated` regroupe les changements ; description et plan indiquent le champ sans sa valeur. Vérifiez le dernier statut dans les paramètres. Pour 429, respectez `Retry-After`. Les erreurs de validation sont 422 ; un quota atteint est un 403 `issue_limit_reached` définitif. Une création dont la réponse a expiré peut avoir abouti : contrôlez le résultat avant de réessayer. Le vote sur les retours possède son [point d’accès et ses limites](#errors).

## Connecter ingestion des retours et SSO visiteurs {#feedback-ingestion-and-sso}

Le propriétaire du projet crée une clé d’intégration feedback dans les réglages du projet. Enregistrez la clé, affichée une seule fois, sous `MINDDY_FEEDBACK_KEY` dans la configuration secrète de votre backend. Ne l’intégrez jamais au code du navigateur. Définissez `MINDDY_ORIGIN` sur l’origine de l’instance cible, sans barre oblique finale.

```bash
curl -i "$MINDDY_ORIGIN/api/v1/feedback"   -H "Authorization: Bearer $MINDDY_FEEDBACK_KEY"   -H 'Content-Type: application/json'   --data '{"title":"Afficher la date de livraison","body":"Le support a besoin de la date prévue.","user":{"external_id":"demo-user-1","name":"Lecteur de démonstration"}}'
```

Fournissez un titre non vide de 200 caractères maximum, un corps facultatif de 10 000 caractères maximum et `user.external_id` et/ou `user.email`. `user.name` est facultatif. L’identifiant externe accepte 255 caractères, l’e-mail 254 et le nom 200. Votre backend garantit l’identité transmise ; l’ingestion anonyme est refusée. Le succès renvoie HTTP 201 avec `id`, `status`, `review_state`, les votes et le pseudonyme. Le board n’a pas besoin d’être activé pour l’ingestion. `analyze` est un booléen qui vaut `true` par défaut ; la chaîne `"false"` est refusée. Définissez-le sur `false` pour ignorer la modération, la catégorisation et la fusion des doublons de ce retour et lui donner l’état de revue `published` sans attente. Cet état de revue n’active pas le board et ne contourne pas les règles de visibilité du retour ou son statut spam. L’API crée les retours publics par défaut et n’accepte pas de paramètre de visibilité privée.

### Votes, erreurs et webhooks {#errors}

Envoyez `{"user":{"external_id":"demo-user-1"}}` par `POST` à `/api/v1/feedback/<id>/vote`, avec les mêmes en-têtes. Chaque identité dispose d’un vote ; répéter ce vote est idempotent. Un retour fusionné renvoie 409 `post_merged` et indique sa cible canonique.

La création autorise 20 appels par minute et par clé ; le vote, 60. Respectez `Retry-After` après 429. Vérifiez 401 `invalid_api_key`, 403 `wrong_key_kind`, 400 `invalid_json` et les erreurs de champs 422 avant de réessayer. La création n’est pas une mise à jour idempotente : si la réponse est perdue, vérifiez la boîte de retours de l’équipe avant de répéter. Les clés feedback n’ont pas de webhook sortant de tickets. Une intégration tickets configurée séparément fournit ce canal, avec sa signature et son contrat de livraison sans garantie.

### Identifier les visiteurs par SSO {#sso}

En tant que propriétaire, activez le board et configurez son secret SSO distinct. Votre backend signe un JWT `HS256` avec un `sub` stable, un `exp` obligatoire et un e-mail et un nom facultatifs. Limitez sa validité à 600 secondes et utilisez un `jti` unique ; la vérification tolère un décalage d’horloge de 60 secondes. Redirigez immédiatement vers `/f/<board-token>?sso=<jwt>`. Un token n’est consommable qu’une fois par board ; une nouvelle tentative exige un token fraîchement signé. Ne réutilisez jamais la clé d’ingestion comme secret SSO. Gardez les tokens hors des journaux et captures partagées.

Vérifiez que le visiteur ouvre Mes retours avec l’identité prévue. Un token expiré exige une nouvelle redirection. Si le secret est compromis, renouvelez-le avec la confirmation du board et mettez à jour le backend en même temps. Le parcours par code e-mail reste disponible lorsque le SSO ne l’est pas.

![Séquences distinctes d’ingestion backend et de SSO navigateur, avec deux secrets.](/documentation/fr/feedback-ingestion-and-sso-workflow.svg)


## Choisir un objectif pour un retour {#feedback-objective-default}

Pour une intégration `feedback`, le propriétaire peut choisir l’objectif à la création, ou plus tard sur la ligne **Objectif des nouveaux retours** sous l’intégration existante dans **Paramètres du projet** → **Intégrations** ; ce sélecteur peut aussi créer un nouvel objectif. Seul un objectif actif du même projet est accepté. Chaque nouvel envoi `POST /api/v1/feedback` hérite de ce réglage, y compris avec `analyze: false` ; n’envoyez pas `objective_id` dans le corps de la requête. La réponse 201 contient l’`objective_id` associé ou `null`. Modifier ou retirer le réglage affecte uniquement les futurs envois. Un objectif indisponible provoque une réponse 422 `objective_not_found` : choisissez un objectif actif ou retirez le réglage avant de réessayer. La revue Numo ne déduit pas les objectifs. La conversion reprend l’objectif et les catégories du retour.
