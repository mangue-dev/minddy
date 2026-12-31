---
{
  "id": "ai-settings-and-usage",
  "locale": "en",
  "title": "AI settings and usage",
  "shareHighlights": [
    {
      "text": "AI settings",
      "tone": "peach",
      "icon": "model"
    },
    {
      "text": "usage",
      "tone": "sky",
      "icon": "chart"
    }
  ],
  "summary": "Configure personal AI keys and model defaults, dictate text, and understand how minddy Cloud plans limit and account for AI usage.",
  "topic": "Account and apps",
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
  "revision": 57,
  "sourceRevision": 57,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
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
      "components/billing/code-cli-usage.tsx",
      "lib/code-agent/use-cli-usage.ts"
    ]
  },
  "review": {
    "revision": 57,
    "fact": "agent:claude-code (MIN-1431: the plans on the web and in the mobile apps; checked against lib/code-agent/use-machine-usage.ts, lib/server/code-sessions/usage.ts and components/billing/code-cli-usage.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: a line and a switch per account of a coding agent; checked against lib/code-agent/use-cli-usage.ts and components/billing/code-cli-usage.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1401: when the coding agents' plans refresh; checked against lib/code-agent/use-cli-usage.ts and components/usage-indicator.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the Pull request security share of the budget; checked against lib/ai-features.ts and lib/server/agent/pr-security-payer.ts; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1394: storage included in the plans, 500 MiB on Free and 10 GiB on Cloud; checked against lib/billing-plans.ts and supabase/migrations/20270109200275_smaller_storage_quotas.sql; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: Home without AI and the Inbox message about the budget; checked against app/(app)/home/page.tsx and lib/server/usage-forecast-note.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: the Cloud price includes tax, checked against lib/server/plan-prices.ts and lib/server/stripe.ts; no checkout replayed; figures carried forward unchanged); agent:claude-code (December UI refinements: the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/settings-sections.ts and lib/server/decisions and messages/en.json); agent:claude-code (MIN-1234: an app default outside the catalog is no longer an option of the model list; checked against components/agent/model-combobox.tsx, components/settings/llm-model-picker.tsx, components/settings/account-ai-keys-section.tsx and messages/en.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1212: #coding-agent-usage names Coding agents on your other computers, the plans each other computer of the account last reported, checked against components/billing/code-cli-usage.tsx, app/(app)/billing/page.tsx and messages/*.json; covered by components/billing/code-machines-usage.test.tsx; not checked in the running app; no figure shows this section, none recaptured); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1205: #coding-agent-usage added for the coding agents' plans shown on Usage & billing and in the usage popover of the desktop app, checked against components/billing/code-cli-usage.tsx, lib/code-agent/use-cli-usage.ts, lib/code-agent/usage.ts, lib/code-agent/engine/session-manager.ts and messages/*.json; Claude Code's get_usage and Codex's account/rateLimits/read read live on the author's computer; covered by unit tests; not checked in the running desktop app; no figure shows this section, none recaptured); agent:claude-code (MIN-1182, MIN-1183 follow-up: #ai-keys-and-models says the instance AI is offered only for the kinds its providers run, a new key takes the kinds the instance AI does not run, and an instance AI without OpenRouter leaves Decision model to an own OpenRouter key; checked against lib/server/ai-routes.ts, lib/server/decisions/engine.ts and components/settings/account-ai-keys-section.tsx; covered by lib/server/ai-routes.test.ts, lib/server/decisions/engine.test.ts and components/settings/account-ai-keys-section.test.tsx; no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #instance-usage-plan added for a self-hosted account capped by a usage plan, #without-ai and #consumption updated, checked against components/usage-indicator.tsx, app/api/billing/usage/route.ts, lib/server/usage.ts, lib/server/ai-availability.ts and messages/*.json; covered by unit and route tests; no figure shows the indicator; existing figures kept, not recaptured); agent:claude-code (MIN-852: Instance AI shown for any provider the administrator shares, and its cost paid to its providers, checked against lib/managed-services.ts and lib/server/instance-ai-credentials.ts; no figure recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-946: Billing usage paragraph (budget forecast, Daily usage chart, hover values, Numo's warning), source audit against the change; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954: Numo Conversations paragraph and the ai-keys-and-models-workflow diagram's third step and caption, source audit against lib/server/assistant/model-preferences.ts, app/api/account/numo-preferences/route.ts and components/settings/account-ai-keys-section.tsx; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-954 model roles: usages and language-model paragraphs of #ai-keys-and-models and the ai-keys-and-models-workflow diagram, source audit against components/settings/account-ai-keys-section.tsx, lib/server/ai-routes.ts and lib/server/ai-runtime.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-980: Decisions paragraph of #ai-keys-and-models, source audit against components/settings/account-ai-keys-section.tsx, lib/server/decisions/engine.ts and app/api/account/ai-decisions/route.ts; no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-979: one sentence in #ai-keys-and-models on model lists limited to callable models and the save-time check of a key's embedding and speech-to-text models, source audit against lib/server/agent/models-catalog.ts, lib/byok-model-catalog.ts and app/api/account/ai-keys/route.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-996: #models paragraph on retired local providers, source audit against components/settings/byok-connect-panel.tsx, app/api/account/ai-keys/route.ts and lib/agent-providers.ts; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1001: sentence on Smart Fill and the decision model in the Decisions row, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: plan defaults checked against lib/billing-plans.ts and stated for 0.40.0; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1021: web search clause in #ai-keys-and-models, source audit against lib/server/web-search.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-998: #models paragraph after the schema cleanup that deletes saved local endpoints, source audit against supabase/migrations/20270109200133_drop_local_ai_keys_and_enabled_surfaces.sql and components/settings/byok-connect-panel.tsx; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1015: one sentence in #plans-and-ai-usage on Stripe selling paid plans as merchant of record, tax added at checkout and receipts, source audit against lib/server/stripe.ts and Stripe's Managed Payments documentation; not checked against a sandbox purchase; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-1040: #plans-and-ai-usage and the #plan-capacities table now describe the two plans, Free and Cloud, and no longer say that models differ by plan, source audit against lib/billing-plans.ts; no browser walkthrough; no figure shows the plan cards; existing figures kept, not recaptured); agent:claude-code (MIN-1045: Storage paragraph in #plan-capacities, source audit against components/billing/storage-section.tsx, lib/server/storage-usage.ts and supabase/migrations/20270109200142_storage_usage_breakdown.sql; no browser walkthrough; no figure shows this section; existing figures kept, not recaptured); agent:claude-code (MIN-1039: one sentence in #plans-and-ai-usage on the welcome dialog shown on return from checkout, source audit against components/billing/checkout-success-dialog.tsx and app/(app)/billing/page.tsx; checked in the running app with ?billing=success, not a sandbox purchase; no figure shows this dialog; existing figures kept, not recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta; corrections applied: the plan capacity reference names minddy 0.45.0, and the Library entry of the account menu (MIN-1044) is documented, checked against components/app-sidebar.tsx, components/mobile-account.tsx and messages/*.json; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: minddy Cloud and OpenRouter default sentences in #ai-keys-and-models and the By task type split of the usage page, source audit against lib/server/ai-runtime.ts and components/billing/usage-tier-breakdown.tsx; no figure shows these; existing figures kept, not recaptured); agent:claude-code (MIN-1097 tiers: #ai-keys-and-models language model rows (three task difficulties with model and reasoning on a personal key, the administrator's provider level before the instance's, decisions on a language model use the Simple tasks model) and the ai-keys-and-models-workflow diagram's third step and caption, source audit against components/settings/account-ai-keys-section.tsx, lib/server/assistant/model-preferences.ts, lib/server/assistant/conversation-config.ts and lib/server/decisions/llm.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-851: features hidden without AI for the account, checked against lib/use-ai-availability.ts, lib/server/ai-availability.ts, lib/settings-sections.ts and the Home notice; not checked in the running app; no figure recaptured); agent:claude-code (MIN-860: the shared provider is minddy Cloud on minddy Cloud and the Instance AI on a self-hosted instance whose administrator set OPENROUTER_API_KEY, with none otherwise; #ai-keys-and-models, #without-ai, #consumption and the ai-keys-and-models-workflow caption and first and third items, source audit against lib/managed-services.ts, lib/server/ai-routes.ts, lib/server/platform-api-key.ts, lib/server/ai-availability.ts, components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx and messages/*.json; diagram SVG fallback updated in every locale; not checked in the running app; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-862: #ai-keys-and-models sentences on the empty state of Connected providers and the hidden Models group on a self-hosted instance without a shared provider or a confirmed key, and on No provider / Choose a provider, source audit against components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx, lib/server/ai-routes.ts and messages/*.json; not checked in the running app; no figure recaptured); agent:claude-code (MIN-1168: #without-ai describes Home without AI (assigned issues, current cycle, unread notifications, recent projects, the no-project call) and the one-line AI notice, checked against components/home/home-without-ai.tsx, components/home/home-ai-setup-notice.tsx, app/api/me/summary/route.ts and messages/*.json; covered by component tests and a rendered preview with sample data; no browser walkthrough on an instance; no figure shows Home without AI, none recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1431 passage written in English from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1401 passage written in English from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1329 passage written in English from the code and the catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1394 changed passage written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1354 passages written in English with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en December UI refinements passages written in English with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1251 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1212 other computers' plans sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1207 rail and sidebar passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1205 coding agents' plans passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1182 and MIN-1183 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-946 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-996 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1001 Smart Fill decision passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en source passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-998 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1015 sentence written; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1040 plan passages written; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1045 Storage paragraph written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1039 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1061 changed sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1097 Auto router passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-851 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-862 sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1168 Home without AI passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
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
    "Configure personal AI keys and model defaults",
    "Understand Cloud plans and AI consumption"
  ],
  "figures": [
    {
      "id": "ai-keys-and-models-workflow",
      "kind": "diagram",
      "src": "/documentation/en/ai-providers-and-numo-defaults-flow.svg",
      "alt": "Connected providers, a provider per kind of model, and the language model are separate settings.",
      "caption": "Each kind of model runs on minddy Cloud, the instance AI or a connected provider. On minddy Cloud and the instance AI, the instance sets the language models; on a personal key, the three models, one per task difficulty, are saved per provider and conversations follow them.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-10-28",
      "viewport": [
        816,
        390
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Providers, usages and Numo",
        "items": [
          {
            "title": "Connected providers",
            "detail": "Your API keys, next to minddy Cloud or the instance AI when the instance has one."
          },
          {
            "title": "A provider per kind of model",
            "detail": "The language model, embeddings and speech to text each choose theirs."
          },
          {
            "title": "Numo provider and model",
            "detail": "minddy Cloud or the instance AI runs the instance's models. A personal key picks its own."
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

Account AI settings choose the providers, personal keys and defaults used by supported features. Check model routing before starting work, then use the Cloud usage sections to distinguish provider billing, included AI allowance and routine limits.

The **minddy AI** section of account AI settings configures the API providers used by Numo conversations, routines, automations, voice and feedback. Coding agents you run yourself, connected through minddy MCP, use their own subscription or API account and do not consume minddy AI usage.

## Configure personal AI keys and model defaults {#ai-keys-and-models}

In account AI settings, **Connected providers** lists the shared provider of your instance, when it has one, and the API providers you connected. On minddy Cloud, the shared provider is **minddy Cloud**, included in your plan. On a self-hosted instance, it is **Instance AI**, marked **Provided by your administrator**, when the administrator shares one or more providers with every account ([share an instance AI](/docs/instance-configuration#instance-ai)); it needs no key from you. A self-hosted instance without it has no shared provider: add your own key to use AI. Until a key is confirmed, **Connected providers** says that no AI provider is connected, above **Add provider**, and **Models** stays hidden. Choose **Add provider**, select a provider, enter its API key and any required base URL, then save. You can connect several providers; adding one neither removes the others nor changes what your usages run on. Never paste a key into a conversation or screenshot.

Below, **Models** chooses a provider for each kind of model: **Language model** for Numo and every AI feature that reads or writes text, **Embeddings** for search by meaning and related issues and feedback, and **Speech to text** for dictation. Each chooses the shared provider or a connected provider that can serve it: embeddings and speech to text need a provider with those models. The instance AI is offered only for the kinds its providers run. With Anthropic alone, for example, it runs neither embeddings nor speech to text: those kinds say that the instance AI does not offer them and list your connected providers that do. No feature has a provider or a model of its own; web search runs on your key with Anthropic, OpenAI or OpenRouter, and stays on the shared provider with any other provider. When **Embeddings** or **Speech to text** runs on one of your keys, its model appears under the provider: keep the provider's preselected model or choose another. The lists offer only the models minddy can call on that provider, and a model of another kind is refused on save. Choices apply at once. A newly connected provider serves every kind that has no provider yet, on an instance without a shared provider or for a kind the instance AI does not run. A kind that none of your providers can serve shows **No provider**, and one that has no provider chosen yet asks you to **Choose a provider**.

For **Language model**, choose the provider. On the shared provider, **minddy Cloud** or **Instance AI**, it runs the models and reasoning levels set by the instance's administrator, so no model is offered here: each task runs the model set for its difficulty, and each request to Numo is sorted as simple, standard or complex before it runs. With one of your keys, three rows follow: **Simple tasks**, **Standard tasks** and **Complex tasks**. Each shows a button with its model and reasoning level. It opens a popover where you choose a model from that provider, set the **Reasoning** slider, or choose **Use the default model and reasoning**. Every text task runs the model of its difficulty, and each request to Numo is sorted the same way, then runs that difficulty's model at its reasoning level. The picker shows the app's default model under its own name, checked while you follow it; choosing it keeps the row following the app default, so later changes to that default still apply. The app default is the model the administrator set for that difficulty and provider; on an OpenRouter key, it is the instance's model for that difficulty. When that model is not in the catalog, the list leaves it out: **Use the default model and reasoning** goes back to it. The models and reasoning levels are saved for your account and separately for each provider, across reloads and new sessions; choosing another provider starts its three rows on their defaults. Until you choose a level, the level the administrator set for that provider and difficulty applies, or else the instance's level for that difficulty. Choosing another model keeps your level, moved to the nearest one that model offers. **Embeddings**, **Speech to text** and **Decisions** have no reasoning level. The Numo composer has no model control: conversations follow these settings. Already admitted turns retain their frozen provider and model. A saved model that becomes unavailable is refused: choose another model or the app's default model. Account export/import includes these model and reasoning preferences, without provider credentials.

**Decisions** chooses what answers Smart Fill, automatic assignment, relations, background screening and the feedback review. The first list picks the kind of model: **Decision model**, which falls back to the language model when it is unsure, or **Language model**, which answers them with the **Simple tasks** model. With a decision model, Smart Fill still fills in properties with the language model. The kind the instance uses is marked as the default; choosing it follows the administrator again. An instance AI without OpenRouter has no decision model: the instance's kind is then **Language model**, and **Decision model** is offered only with your own OpenRouter key. Without one, the kind shows as plain text. The second list picks the provider: a decision model needs the shared provider or an OpenRouter key, the only provider with decision models, while a language model accepts any connected provider that serves text. The list offers only the providers that can answer, and shows plain text when only one can. Until you choose, decisions run on your language model's provider when it can answer them, and on the shared provider otherwise. On one of your keys, a third list picks its model: one of its decision models, or any language model. Changing the kind or the provider returns the model to the provider's default.

While minddy cannot reach a key's provider to confirm it, calls stay on the shared provider; on an instance without one, the key is not used until the provider answers. Your provider bills calls made with its key, and minddy does not record them. Validated personal keys and minddy-funded work follow the [budget rules below](#consumption).

![Connected providers, a provider per kind of model, and the language model are separate settings.](/documentation/en/ai-providers-and-numo-defaults-flow.svg)

### Without AI {#without-ai}

AI is decided for each account. On minddy Cloud, your plan includes it. On a self-hosted instance with an instance AI, every account has it, unless the administrator gives it a [usage plan](#instance-usage-plan) without access. On another instance, your account has AI once a provider you connected, with a confirmed key, runs the **Language model** under **Models**; dictation also needs **Speech to text**.

Without AI, minddy hides its AI features instead of showing them disabled: Numo and its panel, Smart Fill, automatic assignment, **Routines**, dictation, and the feedback review and translation. The **Smart Fill** and **Numo** tabs of your account settings, and the **Smart Fill** tab of project settings, are hidden too. Nothing calls an AI model for your account, in the background either: your routines do not run, Numo in the background stays idle, and mentioning Numo in a comment gets no answer. Imports map their columns without AI. **Home** still shows [your work in progress](/docs/navigation#home), which uses no model, with a line that offers to **Add a key**; on a self-hosted instance, an administrator's line also offers to share an AI with every account. Adding a key brings these features back for your account only.

### Local models {#models}

minddy calls AI models from its server, so it cannot use a model running on your computer: local providers such as Ollama or a local OpenAI-compatible endpoint are not supported, and **Add provider** does not offer them. A local endpoint saved in an earlier version has been removed from **Connected providers**. To use your own key, connect a provider minddy can reach over the internet.


## Understand Cloud plans and AI consumption {#plans-and-ai-usage}

minddy Cloud has two plans, Free and Cloud. Both include MCP, Numo conversations, contextual actions and routines. Capacity, included AI and storage differ. Open Usage & billing for your current allowance and usage, and compare the public pricing page before choosing a plan; the figures shown there are the current reference.

Use the offered checkout or subscription-management action for your account. Stripe sells the Cloud plan under its Link brand. The listed price includes tax, and Stripe emails the receipt. Review the amount, billing period and provider confirmation before accepting. After payment, minddy returns to **Usage & billing** and shows **Your Cloud subscription is active**; **Continue** closes it. A successful plan change should appear in account billing; verify that rather than treating a closed checkout window as proof.

### What consumes budget {#consumption}

Included AI usage covers Numo reasoning and tool calls, routines, automations, voice dictation and feedback processing. The monthly included-AI limit applies to work funded by minddy. A routine’s per-run cap is a separate limit that can pause its execution; completed work stays in the conversation. These limits do not authorize automatic overage charges. Inspect the limit card and reset date when available.

Compatible personal keys bill model calls to their provider instead of included AI usage. Unassigned families or surfaces that use minddy-funded calls remain subject to their minddy allowance. The administrator pays the instance AI's providers; by default it has no per-account budget, unless the administrator sets a [usage plan](#instance-usage-plan). Self-hosting has infrastructure and optional-provider costs determined by your installation; it does not become a Cloud subscription merely by running the same core.

### Your coding agents' plans {#coding-agent-usage}

In the minddy desktop app, **Usage & billing** also shows how much of their plan the coding agents signed in on your computer have used: the current session and week of Claude Code, the windows of Codex. An agent with [several accounts](/docs/code-agent#code-agent-accounts) has a line for each. Each agent reports these figures itself; they refresh every minute while the minddy window is visible, and after each turn of a code conversation, so the usage popover of the rail opens on current figures. They are not minddy AI usage and do not count against your budget. **Coding agents** is set per device: its switch hides the section, and the switch next to an agent or an account hides it, on the page and in the popover. An agent signed in with an API key has no plan to show.

In the browser and in the mobile apps, these figures come from your computers that are online: those with the desktop app open, and the [computers you added](/docs/code-runner), from minddy-runner 0.60.3. They change after each turn, and every minute while you look at them. Once several computers report plans, each plan names its computer, and a subscription signed in on two of them shows once. Only you see them, even on a computer you share. The mobile apps show them in the usage popover.

### Usage plan of a self-hosted instance {#instance-usage-plan}

On a self-hosted instance, the administrator can give your account a [usage plan](/docs/instance-administration#usage-plans) that caps what it spends on the instance AI each month. The ring at the foot of the rail then shows what is left of the cap; its tooltip gives the percentage, and its panel the percentage and the plan's name; only the administrator sees the amount. The cap resets on the 1st of each month (UTC). Once it is used up, the instance AI refuses your calls until then. Calls made with your own API key keep working and never count toward the plan: **Use my own API key**, in the indicator's panel, opens your AI settings. A plan without access leaves you AI only through your own key. Without a plan, nothing is counted and no indicator appears.

### Plan capacity reference {#plan-capacities}

These are the default values. Verify the live pricing page and account before purchasing; configured checkout prices and account overrides can differ. Guests exclude the project owner and include members, readers and pending invitations; there is no per-seat billing. Storage is charged to the owner of the project receiving files. When ownership is transferred, these limits, storage and background AI such as automatic assignment and feedback review use the new owner's plan.

| Plan | Projects | Issues per project | Guests per project | Storage | Included monthly AI (USD) |
| --- | --- | --- | --- | --- | --- |
| Free | 2 | 300 | 3 | 500 MiB | 0.50 |
| Cloud | Unlimited | Unlimited | Unlimited | 10 GiB | 15 |

Usage & billing shows the remaining AI budget and its next reset. **Budget over time** draws what you have used so far as a solid line and, dashed, where the current pace leads by the reset; the sentence under its title says whether you are on track or on which day the budget runs out. **What uses your budget?** splits consumption into **Routines**, **Numo**, **Voice dictation**, **Feedback**, **Automations** and **Pull request security** as a percentage of the included budget. **Automations** also counts matching the columns of a CSV import (**Import column matching** in usage history) and breaking a brief down into objectives and issues (**Brief broken down**), charged to the person who runs them. **Pull request security** is the [security scan](/docs/code-work#security-scan) of your pull requests, and of the projects you own when an author's AI can't be used (**Pull request security scan** in usage history). Below it, **By task type** splits the same budget into **Simple tasks**, **Standard tasks** and **Complex tasks**: harder tasks run on a stronger model and use more of the budget. It names no model, and a type you did not use is left out. **Daily usage** shows what each day used, by usage type; hover a chart to read the values of a day. **Usage history** lists the actions of the current period and their share of the budget. Numo reads the same figures and forecast when you ask about your budget, and sends you an Inbox message, once per usage period, when the budget is on track to run out before it resets.

**Storage** shows how much of the storage included in your plan the account uses, and what uses it: **Issue and objective attachments**, **Page files**, **Images in text**, **Numo files**, **Pull request attachments**, and **Issues, pages, comments and history**, which is the data of the projects you own. **Open the library** lists these files and where each one is used; you can open or download them there. **Library** in the account menu opens the same list. Files count at their stored size, and the data figure is measured again at most every ten minutes. When the storage is full, minddy refuses new files until you free some space or change plan; you can still write issues, pages and comments.

## Dictate text and edits {#voice-dictation}

Use the microphone beside a supported field to dictate an issue, objective, comment, Numo message, feedback or routine instruction. You need permission to write there, a working microphone and a browser that supports recording. Allow microphone access for this site in the browser and operating system. Use HTTPS for a remote instance. Cloud needs available AI usage; self-hosted instances also need working transcription and dictation providers. Personal voice keys and model assignments are configured [above](#ai-keys-and-models).

1. Open the intended form or issue and choose its microphone control. In an open issue, Command+Shift+D on macOS or Ctrl+Shift+D elsewhere toggles voice editing. A dictation bar opens at the bottom of the screen, as a sheet on a phone, with the timer and a wave that follows your voice. The rest of the interface waits until the take ends.
2. Speak in the interface language, which guides transcription. For an issue edit, name the intended change clearly, for example “Set the priority to high”. Choose **Transcribe** (✓), press Command+Enter on macOS or Ctrl+Enter elsewhere (Enter also works) or repeat the shortcut, then wait for transcription and any Numo processing to finish. To throw the take away, choose **Discard recording** (✕) or press Esc, then **Discard**: nothing is sent.
3. Inspect the result. Numo messages, comments and routine instructions receive editable text; review it before sending or saving. Creation forms receive draft fields that still need confirmation. In the new-issue form with Smart Fill on, dictation leaves the title (when Smart Fill writes it), priority, effort, categories and objective to Smart Fill unless you ask for one of them, for example “set the effort to M”. Voice editing of an existing issue applies field changes immediately: inspect the issue afterward and correct an unintended change through its normal controls. Dictation does not grant additional permissions.

### Usage and recording limits {#voice-limits}

Audio is sent to the configured transcription service, then may be cleaned up or interpreted by an AI model. The cleanup fixes punctuation, filler words and self-corrections; to insert the words as they were heard, turn off **Clean up dictations** under **Account settings** > **Preferences** > **Voice dictation**, and no cleanup model is called for your dictations. With cleanup on or off, minddy removes the phrases transcription models invent on silence, such as subtitle credits or a closing “Thanks for watching”. Public feedback keeps its own processing. Under **Vocabulary**, below that setting, add up to 50 names and terms dictation should spell your way; fill in **Heard as** to replace that word in every dictation, even with cleanup off. Usage follows the account's provider and budget rules; a recording and its subsequent interpretation can incur separate usage. Public feedback has its own availability and charging rules, described in the [feedback guide](/docs/feedback). The public landing-page demo uses a separate limit and is not an account dictation allowance.

The signed-in transcription endpoint accepts up to 10 MiB of audio and 30 requests per account per hour. The shared recorder stops after 20 minutes as a safeguard. Prefer shorter takes so you can inspect each result. Keep existing text until the result is verified; the recorder is not an audio backup.

### Recover a failed dictation {#voice-recovery}

If access is denied, enable the site's microphone permission and the browser or desktop app's operating-system permission, then try again. If no device is found, connect or select a microphone; if it is busy, close the application using it. An unsupported recorder requires a compatible browser, or you can type instead.

For silence or an empty result, check the input device and record a short audible take. For an oversized recording, split it into shorter takes. A rate-limit message gives a wait time; wait before retrying. For budget or provider failures, check AI usage, voice assignments and instance configuration. If cleanup fails but recognized text is returned, review and edit that text. Before repeating a failed issue edit, inspect the current fields to avoid applying the same change twice.