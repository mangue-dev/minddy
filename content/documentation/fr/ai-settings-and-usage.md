---
{
  "id": "ai-settings-and-usage",
  "locale": "fr",
  "title": "Réglages et consommation IA",
  "shareHighlights": [
    {
      "text": "Réglages",
      "tone": "peach",
      "icon": "model"
    },
    {
      "text": "consommation IA",
      "tone": "sky",
      "icon": "chart"
    }
  ],
  "summary": "Configurez vos clés IA personnelles et les modèles par défaut, dictez du texte et comprenez comment les offres minddy Cloud limitent et comptent la consommation d’IA.",
  "topic": "Compte et applications",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "A04",
    "A08",
    "A10"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 55,
  "sourceRevision": 55,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-29",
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
      "lib/ai-features.ts",
      "app/(app)/home/page.tsx",
      "lib/server/usage-forecast-note.ts",
      "app/api/me/summary/route.ts",
      "content/knowledge/plans-and-billing.md",
      "components/settings/account-ai-keys-section.tsx",
      "components/settings/llm-model-picker.tsx",
      "lib/server/agent/model.ts",
      "lib/server/ai-runtime.ts",
      "lib/server/usage.ts",
      "app/(app)/billing/page.tsx",
      "app/(marketing)/pricing/page.tsx",
      "lib/billing-plans.ts",
      "components/ai-elements/dictate-button.tsx",
      "components/ai-elements/dictation-pill.tsx",
      "components/ai-elements/use-dictation-recorder.ts",
      "components/settings/account-preferences-section.tsx",
      "components/settings/dictation-vocabulary-section.tsx",
      "lib/dictation-vocabulary.ts",
      "lib/dictation-hallucinations.ts",
      "app/api/transcribe/route.ts",
      "lib/use-issue-dictation.ts",
      "components/issue-side-panel.tsx",
      "lib/use-objective-dictation.ts",
      "lib/use-feedback-dictation.ts",
      "components/issue-timeline.tsx",
      "components/assistant/chat-input.tsx",
      "components/routines/routine-prompt-field.tsx",
      "lib/ai-surfaces.ts",
      "components/billing/usage-segment-ui.tsx",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/agent/model-combobox.tsx",
      "lib/server/assistant/model-preferences.ts",
      "app/api/account/numo-preferences/route.ts",
      "lib/server/ai-routes.ts",
      "lib/server/decisions/engine.ts",
      "app/api/account/ai-decisions/route.ts",
      "lib/decision-engine.ts",
      "components/settings/byok-connect-panel.tsx",
      "app/api/account/ai-keys/route.ts",
      "lib/agent-providers.ts",
      "lib/use-ai-availability.ts",
      "lib/server/ai-availability.ts",
      "lib/settings-sections.ts",
      "components/home/home-ai-setup-notice.tsx",
      "lib/managed-services.ts",
      "lib/server/platform-api-key.ts",
      "lib/server/instance-usage-plans.ts",
      "components/usage-indicator.tsx",
      "app/api/billing/usage/route.ts",
      "components/billing/code-cli-usage.tsx"
    ]
  },
  "review": {
    "revision": 55,
    "fact": "agent:claude-code (MIN-1401: when the coding agents' plans refresh; checked against lib/code-agent/use-cli-usage.ts and components/usage-indicator.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the Pull request security share of the budget; checked against lib/ai-features.ts and lib/server/agent/pr-security-payer.ts; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1394: storage included in the plans, 500 MiB on Free and 10 GiB on Cloud; checked against lib/billing-plans.ts and supabase/migrations/20270109200275_smaller_storage_quotas.sql; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: Home without AI and the Inbox message about the budget; checked against app/(app)/home/page.tsx and lib/server/usage-forecast-note.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: translated from English revision 51; see the English fact for sources); agent:claude-code (December UI refinements: the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/settings-sections.ts and lib/server/decisions and messages/fr.json); agent:claude-code (MIN-1234: an app default outside the catalog is no longer an option of the model list; checked against components/agent/model-combobox.tsx, components/settings/llm-model-picker.tsx, components/settings/account-ai-keys-section.tsx and messages/en.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1212: #coding-agent-usage names Coding agents on your other computers, the plans each other computer of the account last reported, checked against components/billing/code-cli-usage.tsx, app/(app)/billing/page.tsx and messages/*.json; covered by components/billing/code-machines-usage.test.tsx; not checked in the running app; no figure shows this section, none recaptured); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1205: #coding-agent-usage added for the coding agents' plans shown on Usage & billing and in the usage popover of the desktop app, checked against components/billing/code-cli-usage.tsx, lib/code-agent/use-cli-usage.ts, lib/code-agent/usage.ts, lib/code-agent/engine/session-manager.ts and messages/*.json; Claude Code's get_usage and Codex's account/rateLimits/read read live on the author's computer; covered by unit tests; not checked in the running desktop app; no figure shows this section, none recaptured); agent:claude-code (MIN-1182, MIN-1183 follow-up: #ai-keys-and-models says the instance AI is offered only for the kinds its providers run, a new key takes the kinds the instance AI does not run, and an instance AI without OpenRouter leaves Decision model to an own OpenRouter key; checked against lib/server/ai-routes.ts, lib/server/decisions/engine.ts and components/settings/account-ai-keys-section.tsx; covered by lib/server/ai-routes.test.ts, lib/server/decisions/engine.test.ts and components/settings/account-ai-keys-section.test.tsx; no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #instance-usage-plan added for a self-hosted account capped by a usage plan, #without-ai and #consumption updated, checked against components/usage-indicator.tsx, app/api/billing/usage/route.ts, lib/server/usage.ts, lib/server/ai-availability.ts and messages/*.json; covered by unit and route tests; no figure shows the indicator; existing figures kept, not recaptured); agent:claude-code (MIN-852: Instance AI shown for any provider the administrator shares, and its cost paid to its providers, checked against lib/managed-services.ts and lib/server/instance-ai-credentials.ts; no figure recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-946: Billing usage paragraph (budget forecast, Daily usage chart, hover values, Numo's warning), source audit against the change; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954: Numo Conversations paragraph and the ai-keys-and-models-workflow diagram's third step and caption, source audit against lib/server/assistant/model-preferences.ts, app/api/account/numo-preferences/route.ts and components/settings/account-ai-keys-section.tsx; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-954 model roles: usages and language-model paragraphs of #ai-keys-and-models and the ai-keys-and-models-workflow diagram, source audit against components/settings/account-ai-keys-section.tsx, lib/server/ai-routes.ts and lib/server/ai-runtime.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-980: Decisions paragraph of #ai-keys-and-models, source audit against components/settings/account-ai-keys-section.tsx, lib/server/decisions/engine.ts and app/api/account/ai-decisions/route.ts; no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-979: one sentence in #ai-keys-and-models on model lists limited to callable models and the save-time check of a key's embedding and speech-to-text models, source audit against lib/server/agent/models-catalog.ts, lib/byok-model-catalog.ts and app/api/account/ai-keys/route.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-996: #models paragraph on retired local providers, source audit against components/settings/byok-connect-panel.tsx, app/api/account/ai-keys/route.ts and lib/agent-providers.ts; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1001: sentence on Smart Fill and the decision model in the Decisions row, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: plan defaults checked against lib/billing-plans.ts and stated for 0.40.0; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1021: web search clause in #ai-keys-and-models, source audit against lib/server/web-search.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-998: #models paragraph after the schema cleanup that deletes saved local endpoints, source audit against supabase/migrations/20270109200133_drop_local_ai_keys_and_enabled_surfaces.sql and components/settings/byok-connect-panel.tsx; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1015: one sentence in #plans-and-ai-usage on Stripe selling paid plans as merchant of record, tax added at checkout and receipts, source audit against lib/server/stripe.ts and Stripe's Managed Payments documentation; not checked against a sandbox purchase; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-1040: #plans-and-ai-usage and the #plan-capacities table now describe the two plans, Free and Cloud, and no longer say that models differ by plan, source audit against lib/billing-plans.ts; no browser walkthrough; no figure shows the plan cards; existing figures kept, not recaptured); agent:claude-code (MIN-1045: Storage paragraph in #plan-capacities, source audit against components/billing/storage-section.tsx, lib/server/storage-usage.ts and supabase/migrations/20270109200142_storage_usage_breakdown.sql; no browser walkthrough; no figure shows this section; existing figures kept, not recaptured); agent:claude-code (MIN-1039: one sentence in #plans-and-ai-usage on the welcome dialog shown on return from checkout, source audit against components/billing/checkout-success-dialog.tsx and app/(app)/billing/page.tsx; checked in the running app with ?billing=success, not a sandbox purchase; no figure shows this dialog; existing figures kept, not recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta; corrections applied: the plan capacity reference names minddy 0.45.0, and the Library entry of the account menu (MIN-1044) is documented, checked against components/app-sidebar.tsx, components/mobile-account.tsx and messages/*.json; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: minddy Cloud and OpenRouter default sentences in #ai-keys-and-models and the By task type split of the usage page, source audit against lib/server/ai-runtime.ts and components/billing/usage-tier-breakdown.tsx; no figure shows these; existing figures kept, not recaptured); agent:claude-code (MIN-1097 tiers: #ai-keys-and-models language model rows (three task difficulties with model and reasoning on a personal key, the administrator's provider level before the instance's, decisions on a language model use the Simple tasks model) and the ai-keys-and-models-workflow diagram's third step and caption, source audit against components/settings/account-ai-keys-section.tsx, lib/server/assistant/model-preferences.ts, lib/server/assistant/conversation-config.ts and lib/server/decisions/llm.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-851: features hidden without AI for the account, checked against lib/use-ai-availability.ts, lib/server/ai-availability.ts, lib/settings-sections.ts and the Home notice; not checked in the running app; no figure recaptured); agent:claude-code (MIN-860: the shared provider is minddy Cloud on minddy Cloud and the Instance AI on a self-hosted instance whose administrator set OPENROUTER_API_KEY, with none otherwise; #ai-keys-and-models, #without-ai, #consumption and the ai-keys-and-models-workflow caption and first and third items, source audit against lib/managed-services.ts, lib/server/ai-routes.ts, lib/server/platform-api-key.ts, lib/server/ai-availability.ts, components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx and messages/*.json; diagram SVG fallback updated in every locale; not checked in the running app; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-862: #ai-keys-and-models sentences on the empty state of Connected providers and the hidden Models group on a self-hosted instance without a shared provider or a confirmed key, and on No provider / Choose a provider, source audit against components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx, lib/server/ai-routes.ts and messages/*.json; not checked in the running app; no figure recaptured); agent:claude-code (MIN-1168: #without-ai describes Home without AI (assigned issues, current cycle, unread notifications, recent projects, the no-project call) and the one-line AI notice, checked against components/home/home-without-ai.tsx, components/home/home-ai-setup-notice.tsx, app/api/me/summary/route.ts and messages/*.json; covered by component tests and a rendered preview with sample data; no browser walkthrough on an instance; no figure shows Home without AI, none recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1401 passage translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1394 changed passage written from the English source; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1212 other computers' plans sentence translated from en revision 47, labels taken from messages/fr.json, formal register; agent review, not human acceptance); agent:claude-code (fr MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1205 coding agents' plans passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1182 and MIN-1183 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-946 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-996 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1001 Smart Fill decision passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1021 web search clause translated from en in the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-998 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1015 sentence translated from en in the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1040 plan passages translated from en with the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1045 Storage paragraph translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1039 sentence translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1061 changed sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-851 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-862 sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1168 Home without AI passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-29"
  },
  "related": [
    "scheduled-routines"
  ],
  "aliases": [
    "ai-keys-and-models",
    "plans-and-ai-usage",
    "plans-and-billing"
  ],
  "tags": [
    "Configurer ses clés IA et modèles",
    "Comprendre forfaits Cloud et consommation IA"
  ],
  "figures": [
    {
      "id": "ai-keys-and-models-workflow",
      "kind": "diagram",
      "src": "/documentation/fr/ai-providers-and-numo-defaults-flow.svg",
      "alt": "Les fournisseurs connectés, un fournisseur par sorte de modèle et le modèle de langage sont des réglages distincts.",
      "caption": "Chaque sorte de modèle passe par minddy Cloud, l’IA de l’instance ou un fournisseur connecté. Sur minddy Cloud et l’IA de l’instance, l’instance fixe les modèles de langage ; avec une clé personnelle, les trois modèles, un par difficulté de tâche, sont enregistrés par fournisseur et les conversations les suivent.",
      "revision": 55,
      "reviewed": true,
      "capturedAt": "2026-10-28",
      "viewport": [
        816,
        390
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Fournisseurs, usages et Numo",
        "items": [
          {
            "title": "Fournisseurs connectés",
            "detail": "Vos clés API, à côté de minddy Cloud ou de l’IA de l’instance quand elle en a une."
          },
          {
            "title": "Un fournisseur par sorte de modèle",
            "detail": "Modèle de langage, embeddings et transcription choisissent chacun le leur."
          },
          {
            "title": "Fournisseur et modèle de Numo",
            "detail": "minddy Cloud ou l’IA de l’instance suivent l’instance. Une clé personnelle choisit ses modèles."
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "ai-keys-and-models-workflow"
  ]
}
---

Les réglages IA du compte définissent les fournisseurs, les clés personnelles et les valeurs par défaut des fonctionnalités prises en charge. Vérifiez le routage des modèles avant de commencer, puis consultez les sections sur la consommation Cloud pour distinguer la facturation du fournisseur, le budget IA inclus et les limites des routines.

La section **IA de minddy** des paramètres IA du compte configure les fournisseurs API utilisés par les conversations Numo, les routines, les automatisations, la voix et le feedback. Les agents de code que vous exécutez vous-même, connectés via le MCP minddy, utilisent leur propre abonnement ou compte API et ne consomment pas l’usage IA de minddy.

## Configurer ses clés IA et modèles {#ai-keys-and-models}

Dans les paramètres IA du compte, **Fournisseurs connectés** liste le fournisseur partagé de votre instance, s’il y en a un, et les fournisseurs API que vous avez connectés. Sur minddy Cloud, le fournisseur partagé est **minddy Cloud**, inclus dans votre offre. Sur une instance auto-hébergée, c’est **IA de l’instance**, marquée **Fournie par votre administrateur**, quand l’administrateur partage un ou plusieurs fournisseurs avec tous les comptes ([partager une IA de l’instance](/docs/instance-configuration#instance-ai)) ; elle ne vous demande aucune clé. Une instance auto-hébergée qui n’en a pas n’a aucun fournisseur partagé : ajoutez votre propre clé pour utiliser l’IA. Tant qu’aucune clé n’est confirmée, **Fournisseurs connectés** indique qu’aucun fournisseur d’IA n’est connecté, au-dessus de **Ajouter un fournisseur**, et **Modèles** reste masqué. Choisissez **Ajouter un fournisseur**, sélectionnez un fournisseur, saisissez sa clé API et l’URL de base éventuellement requise, puis enregistrez. Vous pouvez connecter plusieurs fournisseurs ; en ajouter un ne retire pas les autres et ne change pas ce qu’utilisent vos usages. Ne collez jamais une clé dans une conversation ou une capture d’écran.

En dessous, **Modèles** choisit un fournisseur pour chaque sorte de modèle : **Modèle de langage** pour Numo et toutes les fonctions IA qui lisent ou écrivent du texte, **Embeddings** pour la recherche par le sens et les tickets et retours liés, et **Transcription** pour la dictée. Chacun choisit le fournisseur partagé ou un fournisseur connecté capable de le servir : les embeddings et la transcription demandent un fournisseur qui propose ces modèles. L’IA de l’instance n’est proposée que pour les sortes que ses fournisseurs font tourner. Avec Anthropic seul, par exemple, elle ne fait tourner ni embeddings ni transcription : ces sortes indiquent que l’IA de l’instance ne les propose pas et offrent ceux de vos fournisseurs connectés qui les proposent. Aucune fonction n’a de fournisseur ni de modèle propre ; la recherche web passe par votre clé avec Anthropic, OpenAI ou OpenRouter, et reste sur le fournisseur partagé avec tout autre fournisseur. Quand **Embeddings** ou **Transcription** passe par l’une de vos clés, son modèle apparaît sous le fournisseur : gardez le modèle présélectionné du fournisseur ou choisissez-en un autre. Les listes ne proposent que les modèles que minddy peut appeler chez ce fournisseur, et un modèle d’une autre sorte est refusé à l’enregistrement. Les choix s’appliquent immédiatement. Un fournisseur nouvellement connecté sert chaque sorte qui n’a pas encore de fournisseur, sur une instance sans fournisseur partagé ou pour une sorte que l’IA de l’instance ne fait pas tourner. Une sorte qu’aucun de vos fournisseurs ne peut servir affiche **Aucun fournisseur**, et une sorte sans fournisseur choisi vous invite à **Choisir un fournisseur**.

Pour **Modèle de langage**, choisissez le fournisseur. Sur le fournisseur partagé, **minddy Cloud** ou **IA de l’instance**, il utilise les modèles et les niveaux de raisonnement réglés par l’administrateur de l’instance : aucun modèle n’est donc proposé ici. Chaque tâche utilise le modèle réglé pour sa difficulté, et chaque demande à Numo est classée simple, standard ou complexe avant de s’exécuter. Avec l’une de vos clés, trois lignes suivent : **Tâches simples**, **Tâches standard** et **Tâches complexes**. Chacune affiche un bouton indiquant son modèle et son niveau de raisonnement. Il ouvre une fenêtre contextuelle où vous choisissez un modèle de ce fournisseur, réglez le curseur **Raisonnement** ou choisissez **Utiliser le modèle et le raisonnement par défaut**. Chaque tâche de texte utilise le modèle de sa difficulté, et chaque demande à Numo est classée de la même façon, puis s’exécute sur le modèle de cette difficulté, à son niveau de raisonnement. Le sélecteur affiche le modèle par défaut de l’app sous son propre nom, coché tant que vous le suivez ; le choisir garde la ligne alignée sur le défaut de l’app, dont les changements ultérieurs s’appliquent donc encore. Le défaut de l’app est le modèle que l’administrateur a réglé pour cette difficulté et ce fournisseur ; sur une clé OpenRouter, c’est le modèle de l’instance pour cette difficulté. Si ce modèle ne figure pas au catalogue, la liste ne le propose pas : **Utiliser le modèle et le raisonnement par défaut** permet d’y revenir. Les modèles et les niveaux de raisonnement sont enregistrés pour votre compte et séparément pour chaque fournisseur, entre les rechargements et les nouvelles sessions ; choisir un autre fournisseur remet ses trois lignes sur leurs valeurs par défaut. Tant que vous n’avez pas choisi de niveau, celui que l’administrateur a réglé pour ce fournisseur et cette difficulté s’applique, sinon celui de l’instance pour cette difficulté. Si vous choisissez un autre modèle, votre niveau est conservé et ramené au niveau le plus proche que ce modèle propose. **Embeddings**, **Transcription** et **Décisions** n’ont pas de niveau de raisonnement. Le composeur de Numo n’a aucun réglage de modèle : les conversations suivent ces réglages. Les tours déjà admis conservent leur fournisseur et leur modèle figés. Un modèle enregistré devenu indisponible est refusé : choisissez un autre modèle ou le modèle par défaut de l’app. L’export et l’import du compte incluent ces préférences de modèle et de raisonnement, sans les identifiants des fournisseurs.

**Décisions** choisit ce qui répond à Smart Fill, à l’attribution automatique, aux relations, au tri des événements et à la relecture des retours. La première liste choisit le type de modèle : **Modèle de décision**, qui retombe sur le modèle de langage quand il hésite, ou **Modèle de langage**, qui y répond avec le modèle des **Tâches simples**. Avec un modèle de décision, Smart Fill remplit toujours les propriétés avec le modèle de langage. Le type utilisé par l’instance est marqué par défaut ; le choisir revient au réglage de l’administrateur. Une IA de l’instance sans OpenRouter n’a pas de modèle de décision : le type de l’instance est alors **Modèle de langage**, et **Modèle de décision** n’est proposé qu’avec votre propre clé OpenRouter. Sans elle, le type s’affiche en simple texte. La deuxième liste choisit le fournisseur : un modèle de décision demande le fournisseur partagé ou une clé OpenRouter, seul fournisseur à proposer des modèles de décision, tandis qu’un modèle de langage accepte tout fournisseur connecté qui sert du texte. La liste ne propose que les fournisseurs capables de répondre, et devient un simple texte quand un seul le peut. Tant que vous n’avez rien choisi, les décisions passent par le fournisseur de votre modèle de langage s’il peut y répondre, sinon par le fournisseur partagé. Sur l’une de vos clés, une troisième liste choisit son modèle : l’un de ses modèles de décision, ou n’importe quel modèle de langage. Changer le type ou le fournisseur remet le modèle par défaut du fournisseur.

Tant que minddy ne peut pas joindre le fournisseur d’une clé pour la confirmer, les appels restent sur le fournisseur partagé ; sur une instance qui n’en a pas, la clé n’est pas utilisée tant que le fournisseur ne répond pas. Votre fournisseur facture les appels effectués avec sa clé, et minddy ne les enregistre pas. Les clés personnelles validées et le travail financé par minddy suivent les [règles de budget ci-dessous](#consumption).

![Les fournisseurs connectés, un fournisseur par sorte de modèle et le modèle de langage sont des réglages distincts.](/documentation/fr/ai-providers-and-numo-defaults-flow.svg)

### Sans IA {#without-ai}

L'IA se décide pour chaque compte. Sur minddy Cloud, votre offre l'inclut. Sur une instance auto-hébergée dotée d’une IA de l’instance, tous les comptes l’ont, sauf ceux auxquels l’administrateur donne un [plan d’usage](#instance-usage-plan) sans accès. Sur une autre instance, votre compte a l'IA dès qu'un fournisseur que vous avez connecté, avec une clé confirmée, exécute le **Modèle de langage** sous **Modèles** ; la dictée demande aussi la **Transcription**.

Sans IA, minddy masque ses fonctions d'IA au lieu de les afficher désactivées : Numo et son panneau, Smart Fill, l’attribution automatique, les **Routines**, la dictée, ainsi que l'examen et la traduction des retours. Les onglets **Smart Fill** et **Numo** des réglages de votre compte, et l’onglet **Smart Fill** des réglages du projet, sont masqués eux aussi. Aucun modèle d'IA n'est appelé pour votre compte, en arrière-plan non plus : vos routines ne s'exécutent pas, Numo en arrière-plan reste inactif et mentionner Numo dans un commentaire n'obtient pas de réponse. Les imports associent leurs colonnes sans IA. L'**Accueil** montre toujours [votre travail en cours](/docs/navigation#home), qui n'utilise aucun modèle, avec une ligne qui propose d'**Ajouter une clé** ; sur une instance auto-hébergée, celle d'un administrateur propose aussi de partager une IA avec tous les comptes. Ajouter une clé rétablit ces fonctions pour votre compte seulement.

### Modèles locaux {#models}

minddy appelle les modèles d’IA depuis son serveur : il ne peut donc pas utiliser un modèle qui tourne sur votre ordinateur. Les fournisseurs locaux, comme Ollama ou un endpoint local compatible OpenAI, ne sont pas pris en charge et **Ajouter un fournisseur** ne les propose pas. Un endpoint local enregistré dans une version précédente a été retiré des **Fournisseurs connectés**. Pour utiliser votre propre clé, connectez un fournisseur que minddy peut joindre par Internet.


## Comprendre forfaits Cloud et consommation IA {#plans-and-ai-usage}

minddy Cloud propose deux offres, Free et Cloud. Toutes deux incluent MCP, conversations Numo, actions contextuelles et routines. Les capacités, l’utilisation IA incluse et le stockage diffèrent. Ouvrez Usage & facturation pour consulter votre budget et votre consommation actuels, puis comparez la page publique des prix avant de choisir un plan ; ses chiffres constituent la référence actuelle.

Utilisez l’action de paiement ou de gestion d’abonnement proposée à votre compte. Stripe vend l’offre Cloud sous sa marque Link. Le prix affiché est toutes taxes comprises, et Stripe vous envoie le reçu par e-mail. Vérifiez le montant, la période de facturation et la confirmation du fournisseur avant d’accepter. Après le paiement, minddy revient sur **Usage & facturation** et affiche **Votre abonnement Cloud est actif** ; **Continuer** la ferme. Un changement de plan réussi doit apparaître dans la facturation du compte ; vérifiez cet état plutôt que de considérer une fenêtre de paiement fermée comme une preuve.

### Ce qui consomme le budget {#consumption}

L’utilisation IA incluse couvre le raisonnement et les appels d’outils de Numo, les routines, les automatisations, la dictée vocale et le traitement des retours. La limite mensuelle d’IA incluse s’applique au travail financé par minddy. Le plafond par exécution d’une routine constitue une limite distincte qui peut mettre son exécution en pause ; le travail terminé reste dans la conversation. Ces limites n’autorisent pas la facturation automatique de dépassements. Consultez la carte de limite et la date de réinitialisation du budget lorsqu’elle est disponible.

Les clés personnelles compatibles font facturer les appels aux modèles par leur fournisseur plutôt que par l’utilisation IA incluse. Les familles ou usages non attribués qui passent par des appels financés par minddy restent soumis à leur allocation minddy. L’administrateur paie l’IA de l’instance à ses fournisseurs ; par défaut, elle n’a pas de budget par compte, sauf si l’administrateur fixe un [plan d’usage](#instance-usage-plan). L’auto-hébergement comporte des coûts d’infrastructure et de fournisseurs facultatifs déterminés par l’installation ; exécuter le même cœur ne le transforme pas en abonnement Cloud.

### Forfaits de vos agents de code {#coding-agent-usage}

Dans l’application de bureau minddy, **Usage & facturation** indique aussi la part de leur forfait qu’ont utilisée les agents de code connectés sur votre ordinateur : la session en cours et la semaine de Claude Code, les fenêtres de Codex. Chaque agent fournit lui-même ces chiffres ; ils se mettent à jour chaque minute tant que la fenêtre de minddy est visible, et après chaque tour d’une conversation de code : le popover d’usage de la colonne d’icônes s’ouvre donc sur des chiffres à jour. Ils ne relèvent pas de l’usage IA de minddy et ne comptent pas dans votre budget. **Agents de code** se règle par ordinateur : son interrupteur masque la section, et celui à côté d’un agent masque cet agent, sur la page comme dans le popover. Un agent connecté avec une clé d’API n’a pas de forfait à afficher.

### Plan d’usage d’une instance auto-hébergée {#instance-usage-plan}

Sur une instance auto-hébergée, l’administrateur peut donner à votre compte un [plan d’usage](/docs/instance-administration#usage-plans) qui plafonne ce qu’il dépense chaque mois sur l’IA de l’instance. L’anneau en bas de la colonne d’icônes montre alors ce qui reste du plafond ; son infobulle en donne le pourcentage, et son panneau le pourcentage et le nom du plan ; seul l’administrateur voit le montant. Le plafond repart à zéro le 1er de chaque mois (UTC). Une fois épuisé, l’IA de l’instance refuse vos appels jusque-là. Les appels faits avec votre propre clé d’API continuent de fonctionner et ne comptent jamais dans le plan : **Utiliser ma propre clé d'API**, dans le volet de l’indicateur, ouvre vos paramètres d’IA. Un plan sans accès ne vous laisse l’IA qu’avec votre propre clé. Sans plan, rien n’est compté et aucun indicateur n’apparaît.

### Capacités des formules {#plan-capacities}

Voici les valeurs par défaut. Vérifiez la page de prix et le compte réels avant d’acheter ; les prix configurés au paiement et les dérogations du compte peuvent différer. Le nombre d’invités exclut le propriétaire du projet et inclut les membres, les lecteurs et les invitations en attente ; il n’y a pas de facturation par siège. Le stockage est imputé au propriétaire du projet qui reçoit les fichiers. Lorsque la propriété est transférée, ces limites, le stockage et l’IA de fond comme l’attribution automatique et la relecture des retours reposent sur l’offre du nouveau propriétaire.

| Plan | Projets | Tickets par projet | Invités par projet | Stockage | IA mensuelle incluse (USD) |
| --- | --- | --- | --- | --- | --- |
| Free | 2 | 300 | 3 | 500 MiB | 0.50 |
| Cloud | Illimités | Illimités | Illimités | 10 GiB | 15 |

Usage & facturation affiche le budget IA restant et sa prochaine réinitialisation. **Évolution du budget** trace en trait plein ce que vous avez consommé et, en pointillés, où mène le rythme actuel d'ici le renouvellement ; la phrase sous le titre indique si vous êtes en bonne voie ou le jour où le budget sera épuisé. **Qu’est-ce qui consomme ?** répartit la consommation entre **Routines**, **Numo**, **Dictée vocale**, **Retours**, **Automatisations** et **Sécurité des pull requests**, en pourcentage du budget inclus. **Automatisations** compte aussi la correspondance des colonnes d’un import CSV (**Correspondance des colonnes d'un import** dans l’historique d’usage) et la découpe d’un brief en objectifs et en tickets (**Découpe d'un brief**), à la charge de la personne qui les lance. **Sécurité des pull requests** correspond à l’[analyse de sécurité](/docs/code-work#security-scan) de vos pull requests, et de celles des projets dont vous êtes propriétaire quand l’IA de l’auteur ne peut pas servir (**Analyse de sécurité d'une pull request** dans l’historique d’usage). En dessous, **Par type de tâche** répartit le même budget entre **Tâches simples**, **Tâches standard** et **Tâches complexes** : les tâches difficiles passent par un modèle plus puissant et consomment davantage. Aucun modèle n’y est nommé, et un type que vous n’avez pas utilisé n’apparaît pas. **Usage par jour** montre ce que chaque jour a consommé, par type d'usage ; survolez un graphe pour lire les valeurs d'un jour. **Historique d'usage** liste les actions de la période en cours et leur part du budget. Numo lit les mêmes chiffres et la même prévision quand vous l'interrogez sur votre budget, et vous envoie un message dans l'Inbox, une fois par période d'utilisation, quand le budget est en voie d'être épuisé avant son renouvellement.

**Stockage** indique la part du stockage inclus dans votre offre que le compte utilise, et ce qui l’occupe : **Pièces jointes des tickets et des objectifs**, **Fichiers des pages**, **Images dans le texte**, **Fichiers de Numo**, **Pièces jointes des pull requests** et **Tickets, pages, commentaires et historique**, c’est-à-dire les données des projets dont vous êtes propriétaire. **Ouvrir la bibliothèque** liste ces fichiers et l’endroit où chacun est utilisé ; vous pouvez les y ouvrir ou les télécharger. **Bibliothèque**, dans le menu du compte, ouvre la même liste. Les fichiers comptent pour leur taille stockée, et les données sont mesurées de nouveau au plus toutes les dix minutes. Quand le stockage est plein, minddy refuse les nouveaux fichiers tant que vous n’avez pas libéré de place ou changé d’offre ; vous pouvez toujours écrire des tickets, des pages et des commentaires.

## Dicter du texte et des modifications {#voice-dictation}

Utilisez le microphone à côté d’un champ compatible pour dicter un ticket, un objectif, un commentaire, un message Numo, un feedback ou une instruction de routine. Vous devez pouvoir écrire à cet endroit, disposer d’un microphone fonctionnel et utiliser un navigateur compatible avec l’enregistrement. Autorisez le microphone pour ce site dans le navigateur et le système d’exploitation. Utilisez HTTPS pour une instance distante. Sur le Cloud, votre budget IA doit être disponible ; une instance self-hosted doit aussi disposer de fournisseurs de transcription et de dictée fonctionnels. Les clés personnelles et les modèles de voix se règlent [plus haut](#ai-keys-and-models).

1. Ouvrez le formulaire ou le ticket concerné et choisissez son microphone. Dans un ticket ouvert, Command+Maj+D sur macOS ou Ctrl+Maj+D ailleurs active ou arrête la modification vocale. Une barre de dictée s’ouvre en bas de l’écran, en panneau sur un téléphone, avec le compteur et une onde qui suit votre voix. Le reste de l’interface attend la fin de l’enregistrement.
2. Parlez dans la langue de l’interface, qui guide la transcription. Pour modifier un ticket, formulez clairement l’action, par exemple « Passe la priorité à haute ». Choisissez **Transcrire** (✓), appuyez sur Command+Entrée sur macOS ou Ctrl+Entrée ailleurs (Entrée fonctionne aussi) ou refaites le raccourci, puis attendez la fin de la transcription et du traitement Numo. Pour jeter l’enregistrement, choisissez **Abandonner l’enregistrement** (✕) ou appuyez sur Échap, puis **Abandonner** : rien n’est envoyé.
3. Vérifiez le résultat. Les messages Numo, commentaires et instructions de routine reçoivent du texte modifiable ; relisez-le avant de l’envoyer ou de l’enregistrer. Les formulaires de création reçoivent des champs de brouillon à confirmer. Dans le formulaire de nouveau ticket avec Smart Fill activé, la dictée laisse à Smart Fill le titre (quand Smart Fill l’écrit), la priorité, l’effort, les catégories et l’objectif, sauf si vous demandez l’une de ces propriétés, par exemple « mets l’effort à M ». La modification vocale d’un ticket existant applique immédiatement les changements : vérifiez ensuite ses champs et corrigez toute erreur avec les commandes habituelles. La dictée n’accorde aucun droit supplémentaire.

### Consommation et limites d’enregistrement {#voice-limits}

L’audio est envoyé au service de transcription configuré, puis peut être corrigé ou interprété par un modèle IA. Le nettoyage corrige la ponctuation, les hésitations et les reprises ; pour insérer les mots tels qu’ils ont été entendus, désactivez **Nettoyer les dictées** dans **Paramètres du compte** > **Préférences** > **Dictée vocale** : aucun modèle de nettoyage n’est alors appelé pour vos dictées. Avec ou sans nettoyage, minddy retire les phrases que les modèles de transcription inventent sur un silence, comme les crédits de sous-titrage ou un « Merci d’avoir regardé » final. Le feedback public garde son propre traitement. Sous **Vocabulaire**, juste en dessous, ajoutez jusqu’à 50 noms et termes que la dictée doit écrire à votre façon ; renseignez **Entendu comme** pour remplacer ce mot dans chaque dictée, même sans nettoyage. La consommation suit les règles du fournisseur et du budget du compte ; l’enregistrement et son interprétation peuvent être comptabilisés séparément. Le feedback public possède ses propres conditions de disponibilité et de facturation, décrites dans le [guide du feedback](/docs/feedback). La démo de la page d’accueil a une limite distincte et ne constitue pas un quota de dictée du compte.

Le service de transcription connecté accepte jusqu’à 10 MiB d’audio et 30 requêtes par compte et par heure. L’enregistreur partagé s’arrête après 20 minutes par précaution. Préférez des prises courtes pour vérifier chaque résultat. Conservez le texte existant jusqu’à vérification ; l’enregistreur ne sauvegarde pas vos fichiers audio.

### Reprendre après un échec {#voice-recovery}

Si l’accès est refusé, autorisez le microphone pour le site et pour le navigateur ou l’app desktop dans le système, puis réessayez. Si aucun appareil n’est détecté, branchez ou sélectionnez un microphone ; s’il est occupé, fermez l’application qui l’utilise. Si l’enregistrement n’est pas compatible, utilisez un autre navigateur compatible ou saisissez le texte au clavier.

En cas de silence ou de résultat vide, vérifiez le périphérique d’entrée et faites une courte prise audible. Si l’enregistrement est trop volumineux, divisez-le. Un message de limitation indique le délai d’attente ; attendez avant de réessayer. Pour un problème de budget ou de fournisseur, vérifiez la consommation IA, les affectations de voix et la configuration de l’instance. Si la correction échoue mais que la transcription est renvoyée, relisez et modifiez ce texte. Avant de répéter une modification de ticket qui semble avoir échoué, vérifiez ses champs pour éviter de l’appliquer deux fois.