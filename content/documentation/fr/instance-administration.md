---
{
  "id": "instance-administration",
  "locale": "fr",
  "title": "Administration d’instance",
  "summary": "Administrez une instance minddy : accès administrateur avec MFA, assistance aux comptes, suivi des coûts, choix des modèles IA et état de l’instance, sauvegarde, redémarrage et variables de l’instance.",
  "topic": "Exploiter une instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H16"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 37,
  "sourceRevision": 37,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-13",
  "compatibility": {
    "version": "0.50.0 (MIN-1096 release review)",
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
      "app/(app)/admin/page.tsx",
      "app/(app)/admin/layout.tsx",
      "components/admin/admin-dashboard.tsx",
      "lib/admin-tabs.ts",
      "lib/server/admin.ts",
      "docs/self-hosting-auth.md",
      "lib/ai-model-config.ts",
      "app/api/admin/app-config/route.ts",
      "lib/server/decisions/model-validation.ts",
      "lib/server/issue-relation-inference.ts",
      "lib/server/model-capability-validation.ts",
      "app/api/cron/issue-index/route.ts",
      "lib/server/issue-semantic-search.ts",
      "components/admin/admin-accounts-dashboard.tsx",
      "components/admin/admin-costs-dashboard.tsx",
      "lib/admin-costs.ts",
      "components/admin/admin-models-dashboard.tsx",
      "lib/ai-model-config-file.ts",
      "lib/server/admin-model-config.ts",
      "lib/server/model-config.ts",
      "lib/server/assistant/admin-tools.ts",
      "lib/instance-variables.ts",
      "lib/server/instance-variables.ts",
      "app/api/admin/instance-variables/route.ts",
      "components/admin/admin-instance-dashboard.tsx",
      "components/agent/model-combobox.tsx",
      "lib/server/assistant/conversation-config.ts",
      "lib/decision-engine.ts",
      "lib/server/decisions/engine.ts",
      "lib/local-owner-admin.ts",
      "components/admin/admin-two-factor-required.tsx",
      "app/api/admin/users/role/route.ts",
      "components/admin/admin-instance-status.tsx",
      "lib/instance-ops.ts",
      "lib/server/instance-ops/view.ts",
      "lib/server/instance-ops/operations.ts",
      "app/api/admin/instance/status/route.ts",
      "app/api/admin/instance/operations/route.ts",
      "deploy/self-hosted/minddyctl",
      "lib/server/scheduled-job-runs.ts",
      "deploy/self-hosted/install.sh",
      "lib/use-admin-capabilities.ts",
      "lib/managed-services.ts",
      "lib/server/agent/models-catalog.ts",
      "components/admin/admin-git-section.tsx",
      "app/api/admin/git/route.ts",
      "components/git/git-availability.tsx",
      "components/admin/admin-models-rows.tsx",
      "components/admin/admin-usage-plans.tsx",
      "lib/server/instance-usage-plans.ts",
      "app/api/admin/usage-plans/route.ts",
      "app/api/admin/usage-plans/assignments/route.ts",
      "lib/server/usage.ts",
      "supabase/migrations/20270109200234_instance_usage_plans.sql",
      "components/admin/admin-push-section.tsx",
      "app/api/admin/push/route.ts",
      "lib/server/push/instance-vapid.ts"
    ]
  },
  "review": {
    "revision": 37,
    "fact": "agent:claude-code (MIN-1159: instance-administration-instance recaptured on 2026-12-13 in the six locales from a disposable local self-hosted instance (pnpm self-host:local --instance, MINDDY_CONFIG_OVERRIDES=1, an administrator with two-factor authentication, a sample Resend key saved in the tab), framed on the Instance variables section; en, fr and de inspected; alt rewritten without the OpenRouter key, which moved to AI > Providers; article text unchanged); agent:claude-code (MIN-856: #push added for the Push notifications section of the Instance tab, written from components/admin/admin-push-section.tsx, app/api/admin/push/route.ts, lib/server/push/instance-vapid.ts and lib/web-push-config.ts, quoted labels checked against messages/*.json; covered by route and unit tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #usage-plans added for the usage plans of a self-hosted instance, #accounts usage plan row, #costs usage plan filter and the per-account limit sentence, #numo usage plan tools, checked against components/admin/admin-usage-plans.tsx, components/admin/admin-costs-dashboard.tsx, components/admin/admin-accounts-dashboard.tsx, lib/server/instance-usage-plans.ts, lib/server/usage.ts, lib/server/assistant/admin-tools.ts and messages/*.json; covered by unit and route tests; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-852: #panels tab renamed AI; new #ai-providers section (providers of account AI settings, key check, unconfirmed keys, second factor, notification, encrypted storage, file key); #costs provider filter, Top providers ranking, computed and unknown-cost notes and CSV columns; #models Provider row per kind of model, kinds no provider offers, removed provider and decision model on OpenRouter only; #models-file provider fields; #instance-variables without the AI keys; #decision-model and #smart-fill-relations under AI; checked against components/admin/admin-ai-providers.tsx, components/settings/provider-credentials-panel.tsx, app/api/admin/ai-providers/route.ts, components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts, components/admin/admin-models-rows.tsx, components/admin/admin-models-shared.tsx, lib/ai-model-config-file.ts, lib/admin-tabs.ts and messages/*.json; not checked in a browser on a self-hosted instance; instance-administration-flow and instance-administration-models recaptured on 2026-12-13 in the six locales from a local candidate against the preview capture admin (Cloud edition, so no Providers card), en and fr inspected; instance-administration-instance not recaptured and still shows the former OpenRouter key row); agent:claude-code (MIN-854: #git added for the Git section of the Instance tab, written from components/admin/admin-git-section.tsx, app/api/admin/git/route.ts and components/git/git-availability.tsx, quoted labels checked against messages/*.json; covered by component tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-853: #instance-health moves the version to the new Updates section with Update available, the Update operation and the local instance's update check, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/ and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-865: Scheduled jobs paragraph, checked against components/admin/admin-instance-status.tsx, lib/server/scheduled-job-runs.ts and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-1076: added the CSV export sentence to Costs, checked against components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts and messages/*.json; not checked in the running app; figures show other tabs and were not recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-928: event screening added to the Assistant category of Models, checked against lib/ai-model-config.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-929: Background turns per day added to the Assistant card of Models, checked against lib/ai-model-config.ts and lib/ai-model-config-file.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-930: home summary added to the Assistant category of Models, checked against lib/ai-model-config.ts); agent:claude-code (MIN-954: sentence on Numo's model on minddy Cloud in #models, source audit against lib/server/assistant/conversation-config.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954 model roles: #models, #models-file, #decision-model and #smart-fill-relations rewritten for one model per role, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot still shows the former category cards and needs a recapture); agent:claude-code (MIN-954: recommended models and routing shortcuts removed from #models and #models-file, checked against components/admin/admin-models-dashboard.tsx and lib/ai-model-config-file.ts); agent:claude-code (MIN-980: decision engine switch in #decision-model, per-member decision model and the models file's decision engine in #models-file, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot does not show the new switch and was not recaptured); agent:claude-code (MIN-1001: Smart Fill leaves the decision model out of #decision-model, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: Models figure text rewritten for one card per kind of model, checked against components/admin/admin-models-dashboard.tsx; 2 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (Accounts tab reworded, mirrored from en revision 23: article text unchanged, labels checked against messages/fr.json; instance-administration-flow recaptured in fr and reviewed; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: #models, #costs and #models-file rewritten for one language model per task difficulty, Numo request sorting and the Model routing card, source audit against lib/ai-router.ts, lib/server/ai-router.ts, lib/ai-model-config.ts, lib/ai-model-config-file.ts and components/admin/admin-costs-dashboard.tsx; instance-administration-models recaptured in six locales on 2026-12-08 from a local candidate against the preview database and inspected; figure alt updated; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 tiers: #models reasoning level per language model, personal-key default models and reasoning levels per task difficulty, earlier-version values, the models file and the language-model decisions toggle, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and lib/server/decisions/engine.ts); agent:claude-code (MIN-1131 Auto router calibration: #costs Model routing counts requests next to calls, and #models describes how a hesitant decision model and the fixed rules pick a difficulty, source audit against lib/ai-router.ts, lib/server/ai-router.ts, components/admin/admin-costs-dashboard.tsx and supabase/migrations/20270109200231_ai_router_calibration.sql; no figure shows these passages; existing figures kept, not recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: two-factor prompt screen, desktop local owner access without a second factor, local re-sign-in for instance variables, and the Admin role controls of Accounts, source audit against lib/server/admin.ts, lib/local-owner-admin.ts, app/(app)/admin/layout.tsx, lib/server/admin-users.ts, app/api/admin/users/role/route.ts and components/admin/admin-accounts-dashboard.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1148: the Admin role controls of #accounts ask for a recent two-factor code, source audit against app/api/admin/users/role/route.ts, lib/server/admin.ts and components/admin/admin-guarded-write.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1146: #instance-health added for the Instance tab's health, features, backups, scheduled jobs, maintenance and recent operations, #panels and #instance-variables updated, source audit against components/admin/admin-instance-status.tsx, components/admin/admin-instance-dashboard.tsx, lib/server/instance-ops/ and deploy/self-hosted/minddyctl; the tab was checked in a local dev server with a fake agent state, not on a real server; the instance-administration-instance figure still shows the variables alone and was not recaptured); agent:claude-code (MIN-860: Costs shown whenever the instance shares AI, the instance AI in #costs and #models, the Instance AI (optional) label in #instance-variables, and the platform catalog available with an instance AI in #decision-model and #smart-fill-relations, source audit against lib/admin-tabs.ts, lib/use-admin-capabilities.ts, lib/server/agent/models-catalog.ts, lib/instance-variables.ts and messages/*.json; no browser walkthrough; the instance-administration-instance screenshot still shows the former OpenRouter key label and was not recaptured, its alt text stays accurate)",
    "language": "agent:claude-code (fr MIN-1159 figure alt with catalog UI labels, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-856 #push section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-854 #git section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1076 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-928 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-929 passage translated from en with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1001 Smart Fill decision passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr text unchanged; figure alt and caption reread against the new capture; agent review, not human acceptance); agent:claude-code (fr MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1131 routing passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-857 admin access and role passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1148 role passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1146 passages sur l’état de l’instance avec les libellés du catalogue ; relu par l’agent ; revue d’agent, pas une validation humaine); agent:claude-code (fr MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-13"
  },
  "related": [
    "authentication-and-email",
    "instance-configuration",
    "recommended-models"
  ],
  "aliases": [],
  "tags": [
    "Utiliser la console d’administration de l’instance"
  ],
  "figures": [
    {
      "id": "instance-administration-flow",
      "kind": "screenshot",
      "src": "/documentation/fr/instance-administration-overview.webp",
      "alt": "Onglet Comptes avec le nombre de comptes et la recherche d’un compte par adresse e-mail exacte.",
      "caption": "Comptes affiche le nombre de comptes et la recherche de support ; la capture provient d’une instance de démonstration.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "instance-administration-models",
      "kind": "screenshot",
      "src": "/documentation/fr/instance-administration-models.webp",
      "alt": "Onglet IA avec une carte par sorte de modèle : modèles de langage des tâches simples, standard et complexes, embeddings, voix et décisions.",
      "caption": "IA affiche les modèles de chaque sorte pour toute l’instance, avec un modèle de langage et un niveau de raisonnement par difficulté de tâche. Aucun réglage de modèle ou de fournisseur n’a été modifié pour cette capture.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "instance-administration-instance",
      "kind": "screenshot",
      "src": "/documentation/fr/instance-administration-instance.webp",
      "alt": "Variables de l’instance dans l’onglet Instance, avec la source de chaque variable, une clé Resend masquée définie ici et les adresses des administrateurs issues du fichier.",
      "caption": "Instance indique d’où vient chaque valeur ; les secrets ne gardent que leurs derniers caractères. Cette capture provient d’une instance auto-hébergée locale jetable.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "instance-administration-flow"
  ]
}
---

## Utiliser la console d’administration de l’instance {#instance-administration}

L’administration de l’instance est distincte de la propriété d’un projet. Définissez `ADMIN_EMAILS` dans l’environnement serveur avec les adresses confirmées des comptes autorisés. Le rôle `app_metadata.role=admin` signé côté serveur est aussi accepté. Une session administrateur exige `aal2`, une MFA inscrite et vérifiée, ainsi que les contrôles courants du compte et de la session. L’accès est refusé si ces contrôles échouent. Connectez-vous, validez le code TOTP et ouvrez `/admin`. Ne modifiez pas les rôles de la base pour contourner l’inscription MFA. La console et ses API privées restent `noindex`.

Un administrateur qui n’a pas activé la double authentification et ouvre `/admin` voit **Activez la double authentification pour administrer cette instance** à la place de la console ; **Ouvrir les paramètres de sécurité** mène au [réglage](/docs/accounts#account-security). L’entrée du menu reste visible en attendant. Une exception : sur l’instance que l’app de bureau installe sur votre ordinateur, l’app écrit `MINDDY_LOCAL_OWNER_ADMIN=1` dans `.env.local`, et ses administrateurs ouvrent la console sans second facteur. Le serveur n’en tient compte que sur l’édition auto-hébergée et quand `MINDDY_PUBLIC_APP_URL` est une adresse locale comme `http://localhost:6463` ; ailleurs, il l’ignore et l’indique dans ses journaux. L’onglet **Instance** ne peut pas modifier cette valeur.


![Onglet Comptes avec le nombre de comptes et la recherche d’un compte par adresse e-mail exacte.](/documentation/fr/instance-administration-overview.webp)

![Onglet IA avec une carte par sorte de modèle : modèles de langage des tâches simples, standard et complexes, embeddings, voix et décisions.](/documentation/fr/instance-administration-models.webp)

## Utiliser les capacités présentes {#panels}

La console compte quatre onglets : **Comptes**, **Coûts**, **IA** et **Instance**. **Coûts** reste masqué quand l’instance ne partage aucune IA avec ses comptes : il apparaît sur minddy Cloud et sur une instance auto-hébergée dotée d’une [IA de l’instance](/docs/instance-configuration#instance-ai). Les liens vers les anciens onglets Vue d’ensemble, Utilisateurs, Finances et Modèles ouvrent **Comptes**, **Coûts** ou **IA**. L’attribution d’un plan dépend d’une facturation configurée ou d’une dérogation existante. Ouvrir la console ne donne pas accès à la facturation Cloud sur une instance auto-hébergée sans fournisseur commercial. Ces changements concernent l’instance entière ; vérifiez-les avec des comptes de démonstration.

## Assister un compte {#accounts}

**Comptes** affiche le nombre de comptes de l’instance. En dessous, trouvez un compte uniquement par son adresse e-mail exacte avec **Rechercher**. Ouvrez-le pour voir l’état de confirmation de son e-mail, consulter ou **Remettre à zéro** son budget d’usage IA, ou **Offrir un plan** dans la condition ci-dessus. Sur une instance auto-hébergée dotée d’une IA de l’instance, le compte affiche aussi son **Plan d’usage**, que vous pouvez y changer, et ce qu’il a dépensé ce mois-ci face au plafond du plan. L’onglet n’affiche ni activité, ni inscriptions, ni accueil, ni nombre de projets, ni contenu personnel ; n’ouvrez un compte que pour une tâche de support ou de facturation.

**Rôle d’administrateur**, dans un compte ouvert, lui donne le rôle d’administrateur avec **Rendre administrateur** ou le lui retire avec **Retirer le rôle**, après confirmation. L’instance garde toujours un administrateur : retirer le rôle au dernier est refusé. Changer un rôle demande votre code à deux facteurs si vous ne l’avez pas saisi ces dernières minutes ; sur l’instance locale de l’app de bureau, l’app reconnecte elle-même un compte sans double authentification. Un compte dont l’adresse figure dans `ADMIN_EMAILS` administre l’instance quel que soit son rôle ; modifiez cette liste dans le fichier ou dans l’onglet **Instance**. Un nouvel administrateur doit lui aussi activer la double authentification, sauf sur l’instance locale de l’app de bureau.

## Suivre les coûts de l’instance {#costs}

**Coûts** affiche ce que les fournisseurs d’IA coûtent à l’instance, en dollars, comme ils le facturent, et se met à jour tout seul tant qu’il reste ouvert. Choisissez la période dans le menu en haut à droite du volet, et restreignez tout avec le bouton **Filtres** à côté, par fonctionnalité, par modèle ou par fournisseur quand l’instance en utilise plusieurs, ou par **Plan d’usage** quand l’instance en a. Les appels effectués avec les clés personnelles des membres ne sont jamais enregistrés et n’apparaissent donc pas ici. Sur une instance auto-hébergée, cet onglet suit ce que dépense l’IA de l’instance ; les [plans d’usage](#usage-plans) plafonnent ce que dépense chaque compte, et une limite de crédit sur chaque clé, chez son fournisseur, plafonne l’instance entière. Quatre chiffres suivent, chacun avec sa tendance et son évolution par rapport à la période précédente : dépense totale, requêtes, tokens et coût par million de tokens. OpenRouter renvoie le prix de chaque appel, les autres fournisseurs non : minddy calcule le prix de leurs appels à partir de leurs tokens, aux tarifs qu’OpenRouter publie pour le même modèle. Un modèle qu’OpenRouter ne liste pas, par exemple celui d’un point d’accès compatible OpenAI, a un prix inconnu. Sous les chiffres, une note compte les appels calculés ainsi et ceux dont le prix est inconnu, que la dépense laisse de côté. Avec plusieurs fournisseurs, **Fournisseurs les plus coûteux** les classe à côté des fonctionnalités et des modèles. Viennent ensuite les fonctionnalités et les modèles les plus coûteux, puis la dépense par jour par modèle et par famille de fonctionnalités, les requêtes par jour par modèle, **Répartition entre modèles** et les exécutions récentes, qui s’ouvrent sur leurs appels. **Répartition entre modèles** donne, pour les tâches simples, standard et complexes, leur part des appels de texte, leurs demandes, leurs appels et leur dépense, et les modèles utilisés par chacune ; puis comment la difficulté de chaque demande a été choisie (par le type de tâche, le modèle de décision ou les règles fixes), la répartition des demandes à Numo classées, et ce qu’a coûté ce classement, facturé sous la fonctionnalité **Classement des tâches**. Elle couvre toujours toute la période, quels que soient les filtres. **Exporter les coûts en CSV**, le bouton à côté de **Filtres**, télécharge la dépense par jour, puis par fonctionnalité, par modèle et par fournisseur, avec requêtes, tokens, coût et requêtes au prix inconnu, pour la période et les filtres affichés. Les revenus, abonnements et marges ne sont pas affichés : la facturation Stripe se gère dans Stripe. Les clés OpenRouter par compte qu’aucun compte n’utilise plus sont supprimées chaque nuit.

## Plafonner les comptes avec des plans d’usage {#usage-plans}

Sur une instance auto-hébergée dotée d’une IA de l’instance, **Plans d’usage**, en bas de **Coûts**, plafonne ce que chaque compte dépense sur l’IA de l’instance. Par défaut, il n’y en a aucun et tous les comptes utilisent l’IA de l’instance sans plafond. **Nouveau plan** demande un nom et un **Plafond mensuel (USD)** ; désactivez **Accès à l’IA de l’instance** pour un plan qui n’en donne aucun. Donnez un plan à un compte depuis sa fiche dans [Comptes](#accounts), sous **Plan d’usage** ; **Illimité** le lui retire. **Plan des nouveaux comptes** donne un plan à chaque compte créé à partir de ce moment, et les comptes existants gardent le leur. Supprimer un plan rend ses comptes illimités. minddy Cloud n’a pas de plans d’usage : ses propres offres plafonnent son IA.

Un plan compte ce que le compte a dépensé sur l’IA de l’instance depuis le 1er du mois (UTC), ou depuis la dernière remise à zéro de son budget dans **Comptes**. Un plan changé en cours de mois garde les dépenses du mois : un plafond plus bas peut arrêter le compte aussitôt. Une fois le plafond atteint, l’IA de l’instance refuse les appels du compte jusqu’au mois suivant, dans les conversations, les routines et les automatisations comme pour Numo en arrière-plan. Un plan sans accès les refuse tous. Les appels faits avec la propre clé du compte passent toujours : minddy ne les enregistre jamais, ils ne comptent donc jamais. Les appels dont le prix est inconnu ne comptent pas non plus : un plan ne peut pas plafonner un fournisseur qui ne publie pas ses prix.

Un compte plafonné voit ce qui reste de son plafond en pourcentage dans la barre latérale, avec le nom du plan et **Utiliser ma propre clé d'API**, jamais le montant. Un compte illimité ne voit aucun indicateur. Dans **Coûts**, le filtre **Plan d’usage** restreint les chiffres aux comptes d’un plan, ou aux comptes illimités, selon le plan que chaque compte a aujourd’hui ; **Répartition entre modèles** et les exécutions récentes restent sur l’instance entière.

## Ajouter les fournisseurs de l’IA de l’instance {#ai-providers}

Sur une instance auto-hébergée, **IA** s’ouvre sur **Fournisseurs** : les fournisseurs sur lesquels tourne l’[IA de l’instance](/docs/instance-configuration#instance-ai), pour tous les comptes qui n’ont pas leur propre clé. **Ajouter un fournisseur** propose les mêmes fournisseurs que les réglages IA d’un compte : OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen et **Générique (OpenAI-compatible)**, qui demande aussi l’adresse du point d’accès. Le fournisseur vérifie la clé avant qu’elle soit enregistrée : une clé refusée n’est pas enregistrée, et une clé enregistrée indique à combien de modèles de langage, d’embeddings et de transcription elle donne accès. Quand le fournisseur ne répond pas, la clé est enregistrée et la liste signale qu’elle n’est pas encore confirmée. **Modifier** remplace une clé et **Supprimer** retire le fournisseur après confirmation. Chaque changement demande votre code à deux facteurs si vous ne l’avez pas saisi ces dernières minutes ; sur l’instance locale de l’app de bureau, l’app reconnecte elle-même un compte sans double authentification. Les autres administrateurs sont prévenus de chaque changement, comme pour une [variable de l’instance](#instance-variables).

Les clés sont stockées chiffrées, et la liste n’en affiche que les premiers caractères. Une clé OpenRouter définie dans le fichier d’environnement (`OPENROUTER_API_KEY`) porte la mention **Défini dans le fichier de configuration** : **Modifier** la remplace par une clé stockée ici, et seul le fichier permet de la retirer. Les changements s’appliquent en une minute, sans redémarrage. minddy Cloud n’a pas de carte **Fournisseurs**.

## Choisir les modèles {#models}

**IA** compte une carte par sorte de modèle. **Modèles de langage** contient trois modèles, un par difficulté de tâche, et chaque tâche de texte utilise l’un d’eux. **Tâches simples** sert aux titres de conversation, à Smart Fill et ses titres, à Smart Assign, aux décisions de relation, au tri des événements, au mot de l’accueil, aux messages de commit de fusion et au nettoyage des dictées. **Tâches standard** sert à la recherche web, à la correspondance des imports CSV, à la relecture des retours et aux questions de la FAQ. **Tâches complexes** sert au découpage des briefs. Chaque demande à Numo, dans une conversation, un commentaire ou une routine, est classée avant de s’exécuter : le [modèle de décision](#decision-model) la lit et choisit simple, standard ou complexe. Quand il n’est pas sûr de lui, la plus exigeante des deux difficultés qu’il juge les plus probables s’applique. Une demande ne passe en complexe que si le modèle de décision lui donne au moins 35 % de chances et, pour Numo en arrière-plan, seulement s’il en est sûr. Quand le modèle de décision ne répond pas en 2,5 secondes ou que les décisions passent par un modèle de langage, des règles fixes tranchent d’après la longueur de la demande, ses pièces jointes, les compétences choisies et ses mots, et choisissent toujours standard en arrière-plan ; une demande de quelques mots passe directement par ces règles. Chacun des trois sélecteurs règle aussi le niveau de raisonnement de son modèle, parmi ceux que ce modèle propose ; une demande à Numo s’exécute au niveau de sa difficulté. La même carte contient **Tours en arrière-plan par jour**, qui plafonne les tours que [Numo en arrière-plan](/docs/numo#background) fait pour un membre en 24 heures : 20 si le champ est vide, 0 pour désactiver Numo en arrière-plan pour tous ; le fichier des modèles ne le contient ni ne le réinitialise. **Embeddings** règle le modèle d’embeddings unique des tickets et des retours, **Voix** le modèle de transcription vocale et **Décisions** le [modèle de décision](#decision-model). Aucune tâche n’a de modèle propre. Une instance qui avait réglé un modèle de langage unique, ou un modèle par défaut de catégorie, dans une version antérieure continue de l’utiliser pour les tâches simples : **Tâches simples** l’affiche, et enregistrer ce champ le remplace. **Tâches standard** et **Tâches complexes** démarrent sur leur modèle par défaut. Un niveau de raisonnement réglé dans une version antérieure s’applique aux trois ; en enregistrer un ne change que celui-là. **Clés personnelles** est replié en bas : pour chaque fournisseur, il contient les modèles qu’utilise la clé d’un membre quand ce membre n’en a choisi aucun, dont trois modèles de langage, un par difficulté de tâche. Pour OpenAI, Anthropic et Google, chacun de ces trois a aussi un niveau de raisonnement ; **Niveau de l’instance** suit le niveau de cette carte pour cette difficulté. Le modèle de langage unique d’un fournisseur, réglé dans une version antérieure, remplit les trois ; en enregistrer un ne change que celui-là.

Sur minddy Cloud et sur l’IA de l’instance d’une instance auto-hébergée, chaque membre utilise les modèles et les niveaux de raisonnement de la carte **Modèles de langage**, que les membres ne peuvent pas changer. Une clé personnelle donne à un membre le choix de trois modèles de langage, un par difficulté de tâche, chacun avec son niveau de raisonnement ; ils servent à Numo et à toutes ses tâches de texte, classées de la même façon. Une difficulté laissée sur le défaut de l’app utilise le modèle du fournisseur sous **Clés personnelles** ; sur une clé OpenRouter, elle utilise le modèle de cette carte pour cette difficulté, comme minddy Cloud. Tant que le membre n’a pas choisi de niveau, celui du fournisseur sous **Clés personnelles** s’applique, sinon celui de cette carte pour cette difficulté.

Sur une instance auto-hébergée, **Modèles de langage**, **Embeddings** et **Voix** commencent par **Fournisseur**, comme dans les réglages IA d’un compte : un fournisseur pour les trois modèles de langage, un pour le modèle d’embeddings et un pour le modèle de transcription. Ce menu liste les [fournisseurs](#ai-providers) de l’instance qui proposent ce type de modèle, et les sélecteurs en dessous listent les modèles du fournisseur choisi. Choisir un autre fournisseur remet les modèles de la carte sur les modèles par défaut de ce fournisseur. Quand aucun fournisseur de l’instance ne propose ce type de modèle, par exemple les embeddings avec Anthropic seul, la carte l’indique et ne propose aucun modèle. Quand le fournisseur choisi est retiré, la carte l’indique, et ses modèles passent sur un autre fournisseur, avec les modèles par défaut de celui-ci, jusqu’à ce que vous en choisissiez un. Le modèle de décision passe toujours par OpenRouter : sans OpenRouter, les décisions reviennent au modèle de langage des **Tâches simples** et les règles fixes classent les demandes à Numo.

## Exporter et importer la configuration des modèles {#models-file}

En haut à droite du volet **IA**, **Exporter** télécharge la configuration des modèles dans un fichier JSON versionné (format `minddy.instance-models`) : le modèle de chaque sorte, le niveau de raisonnement de chaque modèle de langage, le moteur des décisions et les modèles par défaut des clés personnelles. Il ne contient ni clé d’API ni compte. **Importer** lit un tel fichier et liste chaque changement avant toute écriture ; **Appliquer** les écrit tous, ou aucun si une valeur est refusée, par exemple un modèle qui n’est pas un modèle de décision. Un import remplace la configuration : les réglages absents du fichier reviennent à leur valeur par défaut. Un fichier d’une version antérieure de minddy est mis au format actuel : son modèle de langage unique, ou son modèle par défaut de la catégorie Assistant, remplit **Tâches simples**, son niveau de raisonnement remplit les trois modèles de langage, le modèle de langage de chaque fournisseur des clés personnelles remplit les trois de ce fournisseur, son modèle par défaut de la catégorie Embeddings remplit le modèle d’embeddings, et ses modèles par tâche, raccourcis de routage et modèles conseillés sont listés puis ignorés. Un fichier d’une version plus récente est refusé tant que l’instance n’est pas mise à jour. Le fichier indique le fournisseur des modèles de langage, celui du modèle d’embeddings et celui du modèle de transcription. Sur une instance qui n’a pas ce fournisseur, l’import conserve ce choix, et les modèles passent sur un autre fournisseur, avec les modèles par défaut de celui-ci, jusqu’à l’ajout du fournisseur.

## Administrer l’instance avec Numo {#numo}

Dans une conversation Numo ouverte depuis une session administrateur, Numo peut lire les coûts IA de l’instance, avec les mêmes chiffres et filtres que **Coûts**, lire et modifier la configuration des modèles, prévisualiser et appliquer un import, y compris un fichier de configuration joint à la conversation, trouver un compte par son adresse e-mail exacte, lire son plan et son budget d’usage IA, offrir ou retirer un plan et, sur une instance auto-hébergée, lire les [plans d’usage](#usage-plans) et en donner un à un compte. La session administrateur est vérifiée à nouveau avant chacune de ces actions, et Numo vous fait confirmer chaque changement avant de l’effectuer. Ces outils ne renvoient ni l’activité, ni les projets, ni le contenu d’un autre compte. [Numo en arrière-plan](/docs/numo#background) y a aussi accès tant que votre compte est administrateur avec l’authentification à deux facteurs activée : il lit de lui-même la configuration des modèles, les coûts et les plans d’usage, et toute autre action demande l’un de vos souvenirs, qui remplace votre confirmation. Les mentions @Numo, les routines et l’aide publique de la documentation n’y ont jamais accès.

## Vérifier l’instance et lancer des opérations {#instance-health}

L’onglet **Instance** s’ouvre sur l’état de l’instance. **État** indique les services arrêtés ou en erreur et l’espace disque libre, avec un avertissement sous 10 %. **Mises à jour** indique la version installée et, quand une release est sortie, **Mise à jour disponible** avec ses notes de version et le bouton **Mettre à jour**, décrits dans [Mises à jour d’instance](/fr/documentation/update-an-instance#minddyctl). Sur l’instance locale de l’app de bureau, elle indique la version de l’app et **Rechercher des mises à jour…** : l’instance locale se met à jour avec l’app. **Fonctionnalités** liste ce que la configuration active ; une fonctionnalité incomplète nomme ses variables manquantes, chacune reliée à sa ligne sous **Variables de l’instance** quand cette section est activée. **Sauvegardes** indique la dernière sauvegarde et le dernier test de restauration, **Tâches planifiées** la dernière exécution de chaque tâche, et **Opérations récentes** qui a demandé chaque opération depuis l’onglet et comment elle s’est terminée.

Sur un serveur installé avec `minddyctl`, un agent de l’hôte écrit cet état chaque minute et lance les opérations que l’onglet demande : **Mettre à jour** sous **Mises à jour**, **Sauvegarder maintenant**, **Redémarrer** sous **Maintenance**, et **Lancer** à côté de **Diagnostic**, qui exécute les vérifications de `minddyctl doctor`. Chacune demande votre code de double authentification si vous ne l’avez pas saisi dans les dernières minutes, **Mettre à jour** et **Redémarrer** demandent d’abord une confirmation, et une seule opération tourne à la fois. L’agent n’accepte que ces quatre opérations, et l’app n’a jamais accès à Docker. Sur un serveur installé avant cette version, lancez `sudo minddyctl agent install`. D’ici là, ou quand l’agent ne s’est pas manifesté depuis cinq minutes, chaque section affiche la commande à lancer sur le serveur à la place de son bouton. Pour savoir si une version plus récente est sortie, l’agent interroge GitHub au plus toutes les six heures ; `MINDDY_UPDATE_CHECK=0` dans `/etc/minddy/minddyctl.conf` le désactive.

Sur l’instance locale de l’app desktop, **Redémarrer** la redémarre par l’app ; la sauvegarde et le diagnostic n’y sont pas encore disponibles. minddy Cloud n’affiche que **Fonctionnalités**.

**Tâches planifiées** liste chaque tâche avec sa dernière exécution, la prochaine et, après une réussite plus récente, son dernier échec. Le planificateur signale chaque exécution à l’application : la section fonctionne de la même façon sur un serveur et sur l’instance locale de l’application de bureau. Quand aucune exécution n’a été signalée depuis 15 minutes, elle affiche **Aucun planificateur ne tourne** ; sur un serveur, elle donne la commande qui affiche le journal du planificateur. Les exécutions manquées entre-temps sont rattrapées une fois, au redémarrage du planificateur.

## Choisir comment Git se connecte {#git}

**Git**, dans l’onglet **Instance** d’une instance auto-hébergée, indique pour GitHub et pour GitLab si les nouvelles connexions passent par votre propre application, par le relais de minddy ou par rien. La ligne **Relais de minddy** liste ce qui passe par minddy et ce qui reste sur l’instance. Tant que le relais est utilisé, **Enregistrement auprès du relais** indique si l’instance est enregistrée : **Enregistrer maintenant** l’enregistre avant la première connexion et, après un échec, la ligne donne la cause, par exemple un relais qui ne répond pas, avec **Réessayer**. Sur une instance qui n’est pas joignable depuis Internet, **Événements en direct** prévient que les tickets synchronisés et les mentions de Numo faites sur la forge n’arrivent pas. Avec `MINDDY_CONFIG_OVERRIDES=1`, l’interrupteur **Relais de minddy** désactive le relais après confirmation, ou le réactive ; sans cette variable, la ligne affiche la ligne du fichier d’environnement à modifier. Les réglages sont décrits dans [Connecter Git et l’exécution de code](/docs/instance-configuration#git-and-code) ; minddy Cloud n’a pas de section **Git**.

Quand GitHub et GitLab ne peuvent pas être connectés, les écrans de connexion envoient un administrateur vers cette section et invitent un membre à s’adresser à l’administrateur de l’instance.

## Vérifier les notifications push {#push}

**Notifications push**, dans l’onglet **Instance** d’une instance auto-hébergée, indique si les navigateurs peuvent recevoir les notifications de l’instance. Ils les reçoivent directement d’elle : sans clés VAPID dans le fichier d’environnement, l’instance crée les siennes à son premier démarrage et les garde dans sa base de données. **Navigateurs** indique quelles clés signent les notifications, ou pourquoi aucune ne peut partir, par exemple une adresse qui n’est pas en HTTPS. **Contact transmis aux services de push** affiche ce que voient les services de push des éditeurs de navigateurs : `VAPID_SUBJECT`, ou à défaut l’adresse de l’instance. **Régénérer** remplace les clés de l’instance après une confirmation et un code de double authentification récent : les navigateurs ne reçoivent plus de notifications tant que minddy n’y est pas rouvert, et les autres administrateurs en sont avertis dans leur Inbox. Les clés définies dans le fichier d’environnement ne se modifient que dans ce fichier. **Apps iOS, macOS et Windows** rappelle que ces apps ne peuvent pas recevoir de notifications d’une instance auto-hébergée. Les réglages sont décrits dans [Renseigner les fournisseurs](/docs/instance-configuration#configure) ; minddy Cloud n’a pas de section **Notifications push**.

## Modifier les variables de l’instance {#instance-variables}

Sur une instance auto-hébergée dont le fichier d’environnement définit `MINDDY_CONFIG_OVERRIDES=1`, la section **Variables de l’instance** de l’onglet **Instance** modifie certaines de ses variables sans toucher au fichier : les adresses des administrateurs, le fournisseur et les expéditeurs d’e-mail, vos propres apps GitHub et GitLab, les statistiques, le nom et l’adresse de contact de l’instance, et la publication de la configuration des modèles. Le guide d’installation demande s’il faut l’autoriser, et l’app desktop l’active pour l’instance qu’elle installe sur votre ordinateur. Seul le fichier l’active ou le désactive ; minddy Cloud ne le propose jamais. Les clés de l’IA de l’instance ne sont pas des variables de l’instance : ajoutez-les dans l’onglet **IA** ([ajouter les fournisseurs](#ai-providers)), que cette section soit activée ou non.

![Variables de l’instance dans l’onglet Instance, avec la source de chaque variable, une clé Resend masquée définie ici et les adresses des administrateurs issues du fichier.](/documentation/fr/instance-administration-instance.webp)

Le champ de recherche au-dessus de la liste retrouve une variable par son nom, son libellé ou sa description. Une valeur enregistrée dans l’onglet remplace celle du fichier, et **Retirer** ramène la valeur du fichier. Chaque variable indique d’où vient sa valeur ; les secrets n’affichent que leurs derniers caractères. La plupart des changements s’appliquent en une minute ; l’onglet signale ceux qui s’appliquent après le redémarrage de l’instance, et un avis au-dessus de la liste propose alors **Redémarrer**, ou la commande à lancer sur le serveur. L’accès à la base, les clés de chiffrement, l’adresse de l’app et les valeurs fixées à la compilation ne se définissent que dans le fichier : une mauvaise valeur dans l’onglet ne vous bloque donc jamais. Retirez-la, ou définissez `MINDDY_CONFIG_OVERRIDES=0` dans le fichier pour revenir à ses valeurs.

Enregistrer un secret ou les adresses des administrateurs demande votre code à deux facteurs si vous ne l’avez pas saisi ces dernières minutes, et vous ne pouvez pas retirer votre propre adresse. Sur l’instance locale de l’app de bureau, l’app reconnecte elle-même un compte sans double authentification. Chaque changement apparaît dans l’Inbox des autres administrateurs, y compris ceux désignés par rôle, et par e-mail chez tous les administrateurs, vous compris, si l’instance envoie des e-mails. Enregistrer une valeur inchangée n’enregistre rien. Chaque variable garde ses dernières versions, avec qui l’a modifiée et quand ; **Restaurer** en remet une en place. Les valeurs sont stockées dans la base, chiffrées quand le chiffrement de l’espace de travail est activé.

## Choisir le modèle de décision IA {#decision-model}

Dans **IA**, **Décisions**, **Modèle de décision** règle le modèle de décision unique qui répond à toutes les décisions IA de l’instance : Smart Assign, décisions de relation, tri des événements et relecture des retours. Smart Fill s’en passe et interroge directement le modèle de langage : le choix des catégories laissait le modèle de décision indécis sur la plupart des tickets, et l’interroger d’abord ajoutait surtout un appel et une attente. Il n’existe aucun choix par projet ou par fonction ; un membre peut choisir un autre modèle de décision pour sa propre clé OpenRouter dans ses réglages IA. Le sélecteur ne liste que les modèles OpenRouter qui publient la capacité de décision ; les modèles de chat, d’embeddings et de transcription n’y apparaissent jamais. L’enregistrement teste le candidat avec une décision représentative. Un modèle qui n’est pas un modèle de décision, refuse la requête, renvoie une réponse invalide ou met plus de 5 secondes est refusé, et le modèle actuel reste en service. Quand le catalogue ne peut pas être chargé, tout changement est refusé. Les instances auto-hébergées dont l’IA de l’instance n’a pas de fournisseur OpenRouter n’ont pas de catalogue de décision et gardent le modèle par défaut, Jev.

**Utiliser un modèle de langage pour les décisions**, sur la même carte, confie plutôt chaque décision au modèle de langage des **Tâches simples** et masque **Modèle de décision**. C’est le réglage par défaut de chaque membre, qui peut en décider autrement dans ses [réglages IA](/docs/ai-settings-and-usage#ai-keys-and-models). Activez-le quand votre instance n’a accès à aucun modèle de décision, par exemple une instance auto-hébergée sans IA de l’instance dont les membres utilisent leurs propres clés.

Les nouvelles décisions utilisent le modèle enregistré en une minute environ, sur chaque processus serveur. Quand le modèle échoue ou répond sous le seuil de confiance, la décision retombe sur le modèle de langage. Le seuil a été calibré sur Jev et les autres modèles de décision répartissent leur confiance autrement : après un changement, vérifiez l’accord par modèle dans la vue `ai_decision_evaluations_weekly` de la base. Les lignes d’usage indiquent le modèle qui a répondu.

## Configurer les relations Smart Fill {#smart-fill-relations}

Une fois un ticket enregistré, Smart Fill peut l’indexer et le lier aux tickets liés. **Modèle d’embeddings**, dans **IA**, **Embeddings**, transforme le titre et la description des tickets, ainsi que les retours, en vecteurs. Le modèle par défaut est `openai/text-embedding-3-small`. Le changer démarre une nouvelle version de l’index : anciens et nouveaux vecteurs ne sont jamais comparés. La tâche horaire `/api/cron/issue-index` indexe alors les tickets existants, 100 par passage, et facture le propriétaire de chaque projet ; elle ne crée jamais de relation. Le même modèle transforme chaque requête de recherche par le sens en vecteur, avec les réglages de fournisseur IA du membre qui cherche, et les requêtes ne sont comparées qu’aux vecteurs de la version actuelle de l’index. Tant qu’un ticket n’est pas réindexé, la recherche de tickets liés et la recherche par le sens ne le trouvent que par ses mots. La même tâche chiffre les vecteurs stockés en clair dès que leur projet est chiffré. Les décisions de relation utilisent le [modèle de décision](#decision-model) et retombent sur le modèle de langage quand il échoue ou hésite.

Les champs d’embedding et de transcription refusent à l’enregistrement un modèle de la mauvaise famille, par exemple un modèle de conversation dans un champ d’embeddings, et le modèle actuel reste utilisé. Cette vérification nécessite le catalogue de la plateforme : quand il ne peut pas être chargé, comme sur une instance auto-hébergée sans IA de l’instance, le choix ne peut pas être vérifié et il est accepté. Pour les membres qui exécutent les automatisations avec leur propre clé, les valeurs par défaut par fournisseur comprennent `issue_embedding_model` : `text-embedding-3-small` pour OpenAI et `gemini-embedding-001` pour Google.

## Conserver les responsabilités opérateur {#responsibilities}

Vous restez responsable des droits minimaux des administrateurs, de la récupération MFA, des secrets serveur, des sauvegardes, de la rétention, des incidents et des coûts des fournisseurs. La console ne remplace ni une restauration de la base et de Storage ni un test SMTP. Si l’accès est refusé, vérifiez l’adresse confirmée, la liste autorisée, la MFA vérifiée et la session active avant toute modification. Une session révoquée ou bannie ne conserve pas ses privilèges parce que son JWT n’a pas encore expiré. N’incluez aucune donnée privée d’un autre utilisateur, aucun facteur de sécurité ni détail financier dans les captures.
