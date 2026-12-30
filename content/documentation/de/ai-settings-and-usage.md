---
{
  "id": "ai-settings-and-usage",
  "locale": "de",
  "title": "KI-Einstellungen und Verbrauch",
  "shareHighlights": [
    {
      "text": "KI-Einstellungen",
      "tone": "peach",
      "icon": "model"
    },
    {
      "text": "Verbrauch",
      "tone": "sky",
      "icon": "chart"
    }
  ],
  "summary": "Konfiguriere persönliche KI-Schlüssel und Standardmodelle, diktiere Text und verstehe, wie die Pläne von minddy Cloud den KI-Verbrauch begrenzen und erfassen.",
  "topic": "Konto und Apps",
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
  "sourceRevision": 56,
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
    "fact": "agent:claude-code (MIN-1280: a line and a switch per account of a coding agent; checked against lib/code-agent/use-cli-usage.ts and components/billing/code-cli-usage.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1401: when the coding agents' plans refresh; checked against lib/code-agent/use-cli-usage.ts and components/usage-indicator.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the Pull request security share of the budget; checked against lib/ai-features.ts and lib/server/agent/pr-security-payer.ts; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1394: storage included in the plans, 500 MiB on Free and 10 GiB on Cloud; checked against lib/billing-plans.ts and supabase/migrations/20270109200275_smaller_storage_quotas.sql; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: Home without AI and the Inbox message about the budget; checked against app/(app)/home/page.tsx and lib/server/usage-forecast-note.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: translated from English revision 51; see the English fact for sources); agent:claude-code (December UI refinements: the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/settings-sections.ts and lib/server/decisions and messages/de.json); agent:claude-code (MIN-1234: an app default outside the catalog is no longer an option of the model list; checked against components/agent/model-combobox.tsx, components/settings/llm-model-picker.tsx, components/settings/account-ai-keys-section.tsx and messages/en.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1212: #coding-agent-usage names Coding agents on your other computers, the plans each other computer of the account last reported, checked against components/billing/code-cli-usage.tsx, app/(app)/billing/page.tsx and messages/*.json; covered by components/billing/code-machines-usage.test.tsx; not checked in the running app; no figure shows this section, none recaptured); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1205: #coding-agent-usage added for the coding agents' plans shown on Usage & billing and in the usage popover of the desktop app, checked against components/billing/code-cli-usage.tsx, lib/code-agent/use-cli-usage.ts, lib/code-agent/usage.ts, lib/code-agent/engine/session-manager.ts and messages/*.json; Claude Code's get_usage and Codex's account/rateLimits/read read live on the author's computer; covered by unit tests; not checked in the running desktop app; no figure shows this section, none recaptured); agent:claude-code (MIN-1182, MIN-1183 follow-up: #ai-keys-and-models says the instance AI is offered only for the kinds its providers run, a new key takes the kinds the instance AI does not run, and an instance AI without OpenRouter leaves Decision model to an own OpenRouter key; checked against lib/server/ai-routes.ts, lib/server/decisions/engine.ts and components/settings/account-ai-keys-section.tsx; covered by lib/server/ai-routes.test.ts, lib/server/decisions/engine.test.ts and components/settings/account-ai-keys-section.test.tsx; no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #instance-usage-plan added for a self-hosted account capped by a usage plan, #without-ai and #consumption updated, checked against components/usage-indicator.tsx, app/api/billing/usage/route.ts, lib/server/usage.ts, lib/server/ai-availability.ts and messages/*.json; covered by unit and route tests; no figure shows the indicator; existing figures kept, not recaptured); agent:claude-code (MIN-852: Instance AI shown for any provider the administrator shares, and its cost paid to its providers, checked against lib/managed-services.ts and lib/server/instance-ai-credentials.ts; no figure recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-946: Billing usage paragraph (budget forecast, Daily usage chart, hover values, Numo's warning), source audit against the change; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954: Numo Conversations paragraph and the ai-keys-and-models-workflow diagram's third step and caption, source audit against lib/server/assistant/model-preferences.ts, app/api/account/numo-preferences/route.ts and components/settings/account-ai-keys-section.tsx; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-954 model roles: usages and language-model paragraphs of #ai-keys-and-models and the ai-keys-and-models-workflow diagram, source audit against components/settings/account-ai-keys-section.tsx, lib/server/ai-routes.ts and lib/server/ai-runtime.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-980: Decisions paragraph of #ai-keys-and-models, source audit against components/settings/account-ai-keys-section.tsx, lib/server/decisions/engine.ts and app/api/account/ai-decisions/route.ts; no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-979: one sentence in #ai-keys-and-models on model lists limited to callable models and the save-time check of a key's embedding and speech-to-text models, source audit against lib/server/agent/models-catalog.ts, lib/byok-model-catalog.ts and app/api/account/ai-keys/route.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-996: #models paragraph on retired local providers, source audit against components/settings/byok-connect-panel.tsx, app/api/account/ai-keys/route.ts and lib/agent-providers.ts; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1001: sentence on Smart Fill and the decision model in the Decisions row, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: plan defaults checked against lib/billing-plans.ts and stated for 0.40.0; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1021: web search clause in #ai-keys-and-models, source audit against lib/server/web-search.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-998: #models paragraph after the schema cleanup that deletes saved local endpoints, source audit against supabase/migrations/20270109200133_drop_local_ai_keys_and_enabled_surfaces.sql and components/settings/byok-connect-panel.tsx; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1015: one sentence in #plans-and-ai-usage on Stripe selling paid plans as merchant of record, tax added at checkout and receipts, source audit against lib/server/stripe.ts and Stripe's Managed Payments documentation; not checked against a sandbox purchase; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-1040: #plans-and-ai-usage and the #plan-capacities table now describe the two plans, Free and Cloud, and no longer say that models differ by plan, source audit against lib/billing-plans.ts; no browser walkthrough; no figure shows the plan cards; existing figures kept, not recaptured); agent:claude-code (MIN-1045: Storage paragraph in #plan-capacities, source audit against components/billing/storage-section.tsx, lib/server/storage-usage.ts and supabase/migrations/20270109200142_storage_usage_breakdown.sql; no browser walkthrough; no figure shows this section; existing figures kept, not recaptured); agent:claude-code (MIN-1039: one sentence in #plans-and-ai-usage on the welcome dialog shown on return from checkout, source audit against components/billing/checkout-success-dialog.tsx and app/(app)/billing/page.tsx; checked in the running app with ?billing=success, not a sandbox purchase; no figure shows this dialog; existing figures kept, not recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta; corrections applied: the plan capacity reference names minddy 0.45.0, and the Library entry of the account menu (MIN-1044) is documented, checked against components/app-sidebar.tsx, components/mobile-account.tsx and messages/*.json; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: minddy Cloud and OpenRouter default sentences in #ai-keys-and-models and the By task type split of the usage page, source audit against lib/server/ai-runtime.ts and components/billing/usage-tier-breakdown.tsx; no figure shows these; existing figures kept, not recaptured); agent:claude-code (MIN-1097 tiers: #ai-keys-and-models language model rows (three task difficulties with model and reasoning on a personal key, the administrator's provider level before the instance's, decisions on a language model use the Simple tasks model) and the ai-keys-and-models-workflow diagram's third step and caption, source audit against components/settings/account-ai-keys-section.tsx, lib/server/assistant/model-preferences.ts, lib/server/assistant/conversation-config.ts and lib/server/decisions/llm.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-851: features hidden without AI for the account, checked against lib/use-ai-availability.ts, lib/server/ai-availability.ts, lib/settings-sections.ts and the Home notice; not checked in the running app; no figure recaptured); agent:claude-code (MIN-860: the shared provider is minddy Cloud on minddy Cloud and the Instance AI on a self-hosted instance whose administrator set OPENROUTER_API_KEY, with none otherwise; #ai-keys-and-models, #without-ai, #consumption and the ai-keys-and-models-workflow caption and first and third items, source audit against lib/managed-services.ts, lib/server/ai-routes.ts, lib/server/platform-api-key.ts, lib/server/ai-availability.ts, components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx and messages/*.json; diagram SVG fallback updated in every locale; not checked in the running app; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-862: #ai-keys-and-models sentences on the empty state of Connected providers and the hidden Models group on a self-hosted instance without a shared provider or a confirmed key, and on No provider / Choose a provider, source audit against components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx, lib/server/ai-routes.ts and messages/*.json; not checked in the running app; no figure recaptured); agent:claude-code (MIN-1168: #without-ai describes Home without AI (assigned issues, current cycle, unread notifications, recent projects, the no-project call) and the one-line AI notice, checked against components/home/home-without-ai.tsx, components/home/home-ai-setup-notice.tsx, app/api/me/summary/route.ts and messages/*.json; covered by component tests and a rendered preview with sample data; no browser walkthrough on an instance; no figure shows Home without AI, none recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1401 passage translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1394 changed passage written from the English source; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1212 other computers' plans sentence translated from en revision 47, labels taken from messages/de.json, informal register; agent review, not human acceptance); agent:claude-code (de MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1205 coding agents' plans passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1182 and MIN-1183 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-946 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-996 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1001 Smart Fill decision passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1021 web search clause translated from en in the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-998 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1015 sentence translated from en in the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1040 plan passages translated from en with the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1045 Storage paragraph translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1039 sentence translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1061 changed sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-851 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-862 sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1168 Home without AI passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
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
    "Eigene KI-Schlüssel und Modelle konfigurieren",
    "Cloud-Pläne und KI-Verbrauch verstehen"
  ],
  "figures": [
    {
      "id": "ai-keys-and-models-workflow",
      "kind": "diagram",
      "src": "/documentation/de/ai-providers-and-numo-defaults-flow.svg",
      "alt": "Verbundene Anbieter, ein Anbieter je Modellart und das Sprachmodell sind getrennte Einstellungen.",
      "caption": "Jede Modellart läuft über minddy Cloud, die Instanz-KI oder einen verbundenen Anbieter. Auf minddy Cloud und der Instanz-KI legt die Instanz die Sprachmodelle fest; mit einem persönlichen Schlüssel werden die drei Modelle, eines je Schwierigkeit einer Aufgabe, je Anbieter gespeichert, und Gespräche folgen ihnen.",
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
        "title": "Anbieter, Nutzungen und Numo",
        "items": [
          {
            "title": "Verbundene Anbieter",
            "detail": "Deine API-Schlüssel, neben minddy Cloud oder der Instanz-KI, wenn die Instanz eine hat."
          },
          {
            "title": "Ein Anbieter je Modellart",
            "detail": "Sprachmodell, Embeddings und Sprache zu Text wählen jeweils ihren."
          },
          {
            "title": "Anbieter und Modell von Numo",
            "detail": "minddy Cloud und die Instanz-KI nutzen die Modelle der Instanz. Ein eigener Schlüssel wählt seine."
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

Die KI-Kontoeinstellungen legen Anbieter, persönliche Schlüssel und Standardwerte für die unterstützten Funktionen fest. Prüfe vor Arbeitsbeginn die Modellzuordnung. Unterscheide beim Cloud-Verbrauch zwischen Anbieterabrechnung, enthaltenem KI-Kontingent und Routinenlimits.

Der Abschnitt **minddy-KI** der KI-Kontoeinstellungen konfiguriert die API-Anbieter für Numo-Gespräche, Routinen, Automatisierungen, Sprache und Feedback. Coding-Agenten, die du selbst ausführst und über minddy MCP verbinden, nutzen ihr eigenes Abonnement oder API-Konto und verbrauchen keine minddy-KI-Nutzung.

## Eigene KI-Schlüssel und Modelle konfigurieren {#ai-keys-and-models}

In den KI-Kontoeinstellungen führt **Verbundene Anbieter** den gemeinsamen Anbieter deiner Instanz auf, wenn sie einen hat, und die API-Anbieter, die du verbunden hast. In minddy Cloud ist der gemeinsame Anbieter **minddy Cloud**, in deinem Plan enthalten. Auf einer selbst gehosteten Instanz ist es **Instanz-KI**, markiert mit **Von deiner Administration bereitgestellt**, wenn die Administration einen oder mehrere Anbieter mit allen Konten teilt ([eine Instanz-KI teilen](/docs/instance-configuration#instance-ai)); du brauchst dafür keinen Schlüssel. Eine selbst gehostete Instanz ohne sie hat keinen gemeinsamen Anbieter: Füge deinen eigenen Schlüssel hinzu, um KI zu nutzen. Solange kein Schlüssel bestätigt ist, zeigt **Verbundene Anbieter** über **Anbieter hinzufügen** an, dass kein KI-Anbieter verbunden ist, und **Modelle** bleibt ausgeblendet. Wähle **Anbieter hinzufügen**, wähle einen Anbieter, gib seinen API-Schlüssel und gegebenenfalls die erforderliche Basis-URL ein und speichere. Du kannst mehrere Anbieter verbinden; ein neuer entfernt die anderen nicht und ändert nicht, worüber deine Nutzungen laufen. Füge einen Schlüssel nie in ein Gespräch oder einen Screenshot ein.

Darunter wählt **Modelle** einen Anbieter je Modellart: **Sprachmodell** für Numo und jede KI-Funktion, die Text liest oder schreibt, **Embeddings** für die Suche nach Bedeutung sowie verwandte Tickets und verwandtes Feedback, und **Sprache zu Text** für Diktate. Jede Art wählt den gemeinsamen Anbieter oder einen verbundenen Anbieter, der sie bedienen kann: Embeddings und Sprache zu Text brauchen einen Anbieter mit diesen Modellen. Die Instanz-KI wird nur für die Arten angeboten, die ihre Anbieter ausführen. Mit Anthropic allein führt sie zum Beispiel weder Embeddings noch Sprache zu Text aus: Diese Arten sagen, dass die Instanz-KI sie nicht anbietet, und bieten deine verbundenen Anbieter an, die sie können. Keine Funktion hat einen eigenen Anbieter oder ein eigenes Modell; die Websuche läuft bei Anthropic, OpenAI oder OpenRouter über deinen Schlüssel und bleibt bei jedem anderen Anbieter auf dem gemeinsamen Anbieter. Läuft **Embeddings** oder **Sprache zu Text** über einen deiner Schlüssel, erscheint sein Modell unter dem Anbieter: Behalte das vorausgewählte Modell des Anbieters oder wähle ein anderes. Die Listen zeigen nur Modelle, die minddy bei diesem Anbieter aufrufen kann, und ein Modell einer anderen Art wird beim Speichern abgelehnt. Die Auswahl gilt sofort. Ein neu verbundener Anbieter bedient jede Art, die noch keinen Anbieter hat, auf einer Instanz ohne gemeinsamen Anbieter oder für eine Art, die die Instanz-KI nicht ausführt. Eine Art, die keiner deiner Anbieter bedienen kann, zeigt **Kein Anbieter**, und eine Art ohne gewählten Anbieter fordert dich mit **Anbieter wählen** zur Auswahl auf.

Wähle für **Sprachmodell** den Anbieter. Auf dem gemeinsamen Anbieter, **minddy Cloud** oder **Instanz-KI**, nutzt es die Modelle und Reasoning-Stufen, die die Administration der Instanz eingestellt hat; hier wird dann kein Modell angeboten. Jede Aufgabe nutzt das Modell für ihre Schwierigkeit, und jede Anfrage an Numo wird vor der Ausführung als einfach, standard oder komplex eingeordnet. Mit einem deiner Schlüssel folgen drei Zeilen: **Einfache Aufgaben**, **Standardaufgaben** und **Komplexe Aufgaben**. Jede zeigt eine Schaltfläche mit ihrem Modell und ihrer Reasoning-Stufe. Sie öffnet ein Popover, in dem du ein Modell dieses Anbieters wählst, den Schieberegler **Reasoning** einstellst oder **Standardmodell und Standard-Reasoning verwenden** wählst. Jede Textaufgabe nutzt das Modell ihrer Schwierigkeit, und jede Anfrage an Numo wird genauso eingeordnet und läuft dann auf dem Modell dieser Schwierigkeit mit deren Reasoning-Stufe. Die Auswahl zeigt das Standardmodell der App unter seinem eigenen Namen, abgehakt, solange du ihm folgst; wählst du es, folgt die Zeile weiter dem App-Standard, sodass spätere Änderungen daran weiter gelten. Der App-Standard ist das Modell, das die Administration für diese Schwierigkeit und diesen Anbieter eingestellt hat; bei einem OpenRouter-Schlüssel ist es das Modell der Instanz für diese Schwierigkeit. Steht dieses Modell nicht im Katalog, fehlt es in der Liste: Mit **Standardmodell und Standard-Reasoning verwenden** kehrst du zu ihm zurück. Modelle und Reasoning-Stufen werden für dein Konto und getrennt für jeden Anbieter gespeichert, auch über Neuladen und neue Sitzungen hinweg; wählst du einen anderen Anbieter, beginnen seine drei Zeilen mit ihren Standards. Solange du keine Stufe wählst, gilt die Stufe, die die Administration für diesen Anbieter und diese Schwierigkeit eingestellt hat, sonst die Reasoning-Stufe der Instanz für diese Schwierigkeit. Wählst du ein anderes Modell, bleibt deine Stufe erhalten und wird auf die nächstgelegene Stufe gesetzt, die dieses Modell anbietet. **Embeddings**, **Sprache zu Text** und **Entscheidungen** haben keine Reasoning-Stufe. Das Eingabefeld von Numo hat keine Modellauswahl: Gespräche folgen diesen Einstellungen. Bereits zugelassene Durchläufe behalten ihren festgelegten Anbieter und ihr Modell. Ein gespeichertes Modell, das nicht mehr verfügbar ist, wird abgelehnt: Wähle ein anderes Modell oder das Standardmodell der App. Kontoexport und -import enthalten diese Modell- und Reasoning-Einstellungen, ohne Anbieter-Zugangsdaten.

**Entscheidungen** wählt, was Smart Fill, die automatische Zuweisung, Beziehungen, die Ereignisprüfung und die Prüfung von Feedback beantwortet. Die erste Liste wählt die Modellart: **Entscheidungsmodell**, das bei Unsicherheit auf das Sprachmodell zurückfällt, oder **Sprachmodell**, das sie mit dem Modell für **Einfache Aufgaben** beantwortet. Mit einem Entscheidungsmodell füllt Smart Fill die Eigenschaften weiterhin mit dem Sprachmodell aus. Die Art, die die Instanz nutzt, ist als Standard markiert; wählst du sie, folgst du wieder dem Administrator. Eine Instanz-KI ohne OpenRouter hat kein Entscheidungsmodell: Die Art der Instanz ist dann **Sprachmodell**, und **Entscheidungsmodell** wird nur mit deinem eigenen OpenRouter-Schlüssel angeboten. Ohne ihn erscheint die Art als einfacher Text. Die zweite Liste wählt den Anbieter: Ein Entscheidungsmodell braucht den gemeinsamen Anbieter oder einen OpenRouter-Schlüssel, den einzigen Anbieter mit Entscheidungsmodellen, ein Sprachmodell nimmt jeden verbundenen Anbieter, der Text liefert. Die Liste zeigt nur Anbieter, die antworten können, und wird zu einfachem Text, wenn nur einer es kann. Solange du nichts wählst, laufen Entscheidungen über den Anbieter deines Sprachmodells, wenn er sie beantworten kann, sonst über den gemeinsamen Anbieter. Auf einem deiner Schlüssel wählt eine dritte Liste sein Modell: eines seiner Entscheidungsmodelle oder ein beliebiges Sprachmodell. Wechselst du Art oder Anbieter, gilt wieder das Standardmodell des Anbieters.

Solange minddy den Anbieter eines Schlüssels nicht erreicht, um ihn zu bestätigen, bleiben Aufrufe auf dem gemeinsamen Anbieter; auf einer Instanz ohne ihn wird der Schlüssel erst genutzt, wenn der Anbieter antwortet. Dein Anbieter berechnet Aufrufe mit seinem Schlüssel, und minddy erfasst sie nicht. Validierte persönliche Schlüssel und von minddy finanzierte Arbeit folgen den [Budgetregeln unten](#consumption).

![Verbundene Anbieter, ein Anbieter je Modellart und das Sprachmodell sind getrennte Einstellungen.](/documentation/de/ai-providers-and-numo-defaults-flow.svg)

### Ohne KI {#without-ai}

KI wird für jedes Konto einzeln bestimmt. In minddy Cloud ist sie in deinem Tarif enthalten. Auf einer selbst gehosteten Instanz mit Instanz-KI hat jedes Konto sie, außer die Administration gibt ihm einen [Nutzungsplan](#instance-usage-plan) ohne Zugriff. Auf einer anderen Instanz hat dein Konto KI, sobald ein von dir verbundener Anbieter mit bestätigtem Schlüssel das **Sprachmodell** unter **Modelle** ausführt; das Diktieren braucht außerdem **Sprache zu Text**.

Ohne KI blendet minddy seine KI-Funktionen aus, statt sie deaktiviert anzuzeigen: Numo und sein Panel, Smart Fill, die automatische Zuweisung, **Routinen**, das Diktieren sowie die Prüfung und Übersetzung von Feedback. Die Tabs **Smart Fill** und **Numo** deiner Kontoeinstellungen und der Tab **Smart Fill** der Projekteinstellungen sind ebenfalls ausgeblendet. Für dein Konto wird kein KI-Modell aufgerufen, auch nicht im Hintergrund: Deine Routinen laufen nicht, Numo im Hintergrund bleibt untätig, und eine Erwähnung von Numo in einem Kommentar bekommt keine Antwort. Importe ordnen ihre Spalten ohne KI zu. Die **Startseite** zeigt weiterhin [deine laufende Arbeit](/docs/navigation#home), die kein Modell braucht, dazu eine Zeile mit **Schlüssel hinzufügen**; auf einer selbst gehosteten Instanz bietet die Zeile von Administratoren auch an, eine KI mit allen Konten zu teilen. Ein Schlüssel bringt diese Funktionen nur für dein Konto zurück.

### Lokale Modelle {#models}

minddy ruft KI-Modelle von seinem Server aus auf und kann daher kein Modell nutzen, das auf deinem Computer läuft. Lokale Anbieter wie Ollama oder ein lokaler OpenAI-kompatibler Endpunkt werden nicht unterstützt, und **Anbieter hinzufügen** bietet sie nicht an. Ein in einer früheren Version gespeicherter lokaler Endpunkt wurde aus **Verbundene Anbieter** entfernt. Um deinen eigenen Schlüssel zu nutzen, verbinde einen Anbieter, den minddy über das Internet erreicht.


## Cloud-Pläne und KI-Verbrauch verstehen {#plans-and-ai-usage}

minddy Cloud bietet zwei Pläne, Free und Cloud. Beide enthalten MCP, Numo-Konversationen, Kontextaktionen und Routinen. Kapazität, enthaltene KI und Speicher unterscheiden sich. Öffne Nutzung & Abrechnung für dein aktuelles Kontingent und den Verbrauch. Vergleiche vor der Planwahl die öffentliche Preisseite; ihre Angaben bilden die aktuelle Referenz.

Verwende den deinem Konto angebotenen Zahlungs- oder Abonnementverwaltungsbefehl. Stripe verkauft den Cloud-Plan unter der Marke Link. Der angezeigte Preis enthält die Steuer, und Stripe schickt dir den Beleg per E-Mail. Prüfe Betrag, Abrechnungszeitraum und Anbieterbestätigung, bevor du zustimmst. Nach der Zahlung kehrt minddy zu **Nutzung & Abrechnung** zurück und zeigt **Dein Cloud-Abonnement ist aktiv**; **Weiter** schließt die Meldung. Ein erfolgreicher Planwechsel sollte in der Kontoabrechnung erscheinen. Prüfe dies, statt ein geschlossenes Zahlungsfenster als Nachweis zu betrachten.

### Budgetverbrauch {#consumption}

Das enthaltene KI-Kontingent umfasst Numos Reasoning und Werkzeugaufrufe, Routinen, Automatisierungen, Sprachdiktat und Feedback-Verarbeitung. Die monatliche Grenze des enthaltenen KI-Kontingents gilt für Arbeit, die minddy finanziert. Das Limit pro Routinenlauf ist eine eigene Grenze, die den Lauf pausieren kann; abgeschlossene Arbeit bleibt in der Konversation erhalten. Diese Grenzen erlauben keine automatische Abrechnung von Überschreitungen. Prüfe die Limitkarte und das Datum der Budgetzurücksetzung, sofern es verfügbar ist.

Kompatible persönliche Schlüssel lassen Modellaufrufe beim Anbieter abrechnen, statt das enthaltene KI-Kontingent zu verbrauchen. Nicht zugeordnete Familien oder Bereiche, deren Aufrufe minddy finanziert, bleiben an ihr minddy-Kontingent gebunden. Die Administration bezahlt die Instanz-KI bei ihren Anbietern; standardmäßig hat sie kein Budget pro Konto, außer die Administration legt einen [Nutzungsplan](#instance-usage-plan) fest. Self-Hosting hat von der Installation abhängige Infrastruktur- und optionale Anbieterkosten. Derselbe Anwendungskern macht daraus kein Cloud-Abonnement.

### Tarife deiner Coding-Agenten {#coding-agent-usage}

In der minddy-Desktop-App zeigt **Nutzung & Abrechnung** auch, wie viel ihres Tarifs die auf deinem Computer angemeldeten Coding-Agenten verbraucht haben: die aktuelle Sitzung und die Woche von Claude Code, die Zeitfenster von Codex. Ein Agent mit [mehreren Konten](/docs/code-agent#code-agent-accounts) hat für jedes eine Zeile. Jeder Agent meldet diese Zahlen selbst; sie aktualisieren sich jede Minute, solange das minddy-Fenster sichtbar ist, und nach jedem Zug einer Code-Unterhaltung. Das Nutzungs-Popover der Symbolleiste zeigt so beim Öffnen aktuelle Zahlen. Sie sind keine KI-Nutzung von minddy und zählen nicht zu deinem Budget. **Coding-Agenten** wird pro Computer eingestellt: Sein Schalter blendet den Abschnitt aus, und der Schalter neben einem Agenten oder Konto blendet dieses aus, auf der Seite wie im Popover. Ein mit einem API-Schlüssel angemeldeter Agent hat keinen Tarif anzuzeigen.

### Nutzungsplan einer selbst gehosteten Instanz {#instance-usage-plan}

Auf einer selbst gehosteten Instanz kann die Administration deinem Konto einen [Nutzungsplan](/docs/instance-administration#usage-plans) geben, der begrenzt, was es jeden Monat für die Instanz-KI ausgibt. Der Ring unten in der Symbolleiste zeigt dann, wie viel der Obergrenze übrig ist; sein Tooltip nennt den Prozentsatz, sein Panel den Prozentsatz und den Namen des Plans; den Betrag sieht nur die Administration. Die Obergrenze wird am 1. jedes Monats (UTC) zurückgesetzt. Ist sie aufgebraucht, lehnt die Instanz-KI deine Aufrufe bis dahin ab. Aufrufe mit deinem eigenen API-Schlüssel funktionieren weiter und zählen nie zum Plan: **Eigenen API-Schlüssel verwenden** im Bereich der Anzeige öffnet deine KI-Einstellungen. Ein Plan ohne Zugriff lässt dir KI nur über deinen eigenen Schlüssel. Ohne Plan wird nichts gezählt, und es erscheint keine Anzeige.

### Kapazitäten der Pläne {#plan-capacities}

Dies sind die Standardwerte. Prüfe vor einem Kauf die tatsächliche Preisseite und dein Konto. Konfigurierte Zahlungspreise und Kontoausnahmen können abweichen. Die Gästezahl schließt den Projekteigentümer aus und umfasst Mitglieder, Leser und ausstehende Einladungen; eine Abrechnung pro Platz gibt es nicht. Speicher wird dem Eigentümer des Projekts angerechnet, das die Dateien erhält. Wird das Eigentum übertragen, richten sich diese Limits, der Speicher und Hintergrund-KI wie die automatische Zuweisung und die Feedback-Prüfung nach dem Plan des neuen Eigentümers.

| Plan | Projekte | Tickets pro Projekt | Gäste pro Projekt | Speicher | Enthaltene monatliche KI (USD) |
| --- | --- | --- | --- | --- | --- |
| Free | 2 | 300 | 3 | 500 MiB | 0.50 |
| Cloud | Unbegrenzt | Unbegrenzt | Unbegrenzt | 10 GiB | 15 |

Nutzung & Abrechnung zeigt das verbleibende KI-Budget und die nächste Zurücksetzung. **Budget im Zeitverlauf** zeichnet deinen bisherigen Verbrauch als durchgezogene Linie und gestrichelt, wohin das aktuelle Tempo bis zur Erneuerung führt; der Satz unter dem Titel sagt, ob du gut im Plan liegst oder an welchem Tag das Budget aufgebraucht ist. **Was verbraucht dein Budget?** teilt den Verbrauch als Anteil am enthaltenen Budget auf **Routinen**, **Numo**, **Sprachdiktat**, **Feedback**, **Automatisierungen** und **Sicherheit von Pull Requests** auf. **Automatisierungen** zählt außerdem die Spaltenzuordnung bei einem CSV-Import (**Spaltenzuordnung beim Import** im Nutzungsverlauf) und das Aufschlüsseln eines Briefings in Ziele und Tickets (**Briefing aufgeschlüsselt**), auf Rechnung der Person, die sie startet. **Sicherheit von Pull Requests** ist die [Sicherheitsanalyse](/docs/code-work#security-scan) deiner Pull Requests sowie derer in deinen eigenen Projekten, wenn die KI der Person, die sie erstellt hat, nicht genutzt werden kann (**Sicherheitsanalyse eines Pull Requests** im Nutzungsverlauf). Darunter teilt **Nach Aufgabentyp** dasselbe Budget auf **Einfache Aufgaben**, **Standardaufgaben** und **Komplexe Aufgaben** auf: Schwierigere Aufgaben laufen auf einem stärkeren Modell und verbrauchen mehr. Es nennt kein Modell, und eine Art, die du nicht genutzt hast, fehlt. **Nutzung pro Tag** zeigt, was jeder Tag verbraucht hat, nach Nutzungsart; fahre mit der Maus über ein Diagramm, um die Werte eines Tages zu lesen. **Nutzungsverlauf** listet die Aktionen des laufenden Zeitraums und ihren Anteil am Budget. Numo liest dieselben Zahlen und dieselbe Prognose, wenn du nach deinem Budget fragst, und schickt dir einmal pro Nutzungszeitraum eine Nachricht in den Posteingang, wenn das Budget voraussichtlich vor der Erneuerung aufgebraucht ist.

**Speicher** zeigt, wie viel vom Speicher deines Plans das Konto belegt und wodurch: **Anhänge von Tickets und Zielen**, **Dateien in Seiten**, **Bilder im Text**, **Numo-Dateien**, **Anhänge von Pull Requests** sowie **Tickets, Seiten, Kommentare und Verlauf**, also die Daten der Projekte, die dir gehören. **Bibliothek öffnen** listet diese Dateien auf und zeigt, wo jede verwendet wird; dort kannst du sie öffnen oder herunterladen. **Bibliothek** im Kontomenü öffnet dieselbe Liste. Dateien zählen mit ihrer gespeicherten Größe, und die Daten werden höchstens alle zehn Minuten neu gemessen. Ist der Speicher voll, lehnt minddy neue Dateien ab, bis du Speicherplatz freigibst oder den Plan wechselst; Tickets, Seiten und Kommentare kannst du weiterhin schreiben.

## Text und Änderungen diktieren {#voice-dictation}

Mit dem Mikrofon neben einem unterstützten Feld kannst du Tickets, Ziele, Kommentare, Numo-Nachrichten, Feedback oder Routine-Anweisungen diktieren. Du benötigst Schreibrechte an dieser Stelle, ein funktionierendes Mikrofon und einen Browser mit Aufnahmeunterstützung. Erlaube den Mikrofonzugriff für die Website im Browser und im Betriebssystem. Verwende für eine entfernte Instanz HTTPS. In der Cloud muss KI-Budget verfügbar sein; selbst gehostete Instanzen benötigen zusätzlich funktionierende Anbieter für Transkription und Diktat. Persönliche Sprachschlüssel und Modellzuweisungen richtest du [weiter oben](#ai-keys-and-models) ein.

1. Öffne das gewünschte Formular oder Ticket und wähle dessen Mikrofon. In einem geöffneten Ticket schaltet Command+Umschalt+D unter macOS beziehungsweise Strg+Umschalt+D auf anderen Systemen die Sprachbearbeitung um. Unten am Bildschirm öffnet sich eine Diktierleiste, auf dem Telefon als Panel, mit der Aufnahmezeit und einer Welle, die deiner Stimme folgt. Der Rest der Oberfläche wartet, bis die Aufnahme endet.
2. Sprich in der Oberflächensprache, die der Transkription als Hinweis dient. Benenne Änderungen deutlich, etwa „Setze die Priorität auf hoch“. Wähle **Transkribieren** (✓), drücke Command+Eingabe unter macOS beziehungsweise Strg+Eingabe auf anderen Systemen (die Eingabetaste allein funktioniert ebenfalls) oder wiederhole das Tastenkürzel und warte dann auf Transkription und Numo-Verarbeitung. Um die Aufnahme zu verwerfen, wähle **Aufnahme verwerfen** (✕) oder drücke Esc, dann **Verwerfen**: Es wird nichts gesendet.
3. Prüfe das Ergebnis. Numo-Nachrichten, Kommentare und Routine-Anweisungen erhalten bearbeitbaren Text; lies ihn vor dem Senden oder Speichern. Erstellungsformulare erhalten Entwurfsfelder, die du noch bestätigen musst. Im Formular für ein neues Ticket mit aktivem Smart Fill überlässt das Diktat Titel (wenn Smart Fill ihn schreibt), Priorität, Aufwand, Kategorien und Ziel Smart Fill, außer du verlangst eine dieser Eigenschaften ausdrücklich, zum Beispiel „setze den Aufwand auf M“. Die Sprachbearbeitung eines bestehenden Tickets übernimmt Änderungen sofort: prüfe danach die Felder und korrigiere Fehler mit den üblichen Bedienelementen. Diktieren gewährt keine zusätzlichen Rechte.

### Verbrauch und Aufnahmegrenzen {#voice-limits}

Die Audiodaten werden an den konfigurierten Transkriptionsdienst gesendet und können anschließend von einem KI-Modell überarbeitet oder interpretiert werden. Die Bereinigung korrigiert Zeichensetzung, Füllwörter und Selbstkorrekturen; um die Wörter so einzufügen, wie sie gehört wurden, deaktiviere **Diktate bereinigen** unter **Kontoeinstellungen** > **Einstellungen** > **Spracheingabe**. Dann wird für deine Diktate kein Bereinigungsmodell aufgerufen. Mit oder ohne Bereinigung entfernt minddy Sätze, die Transkriptionsmodelle bei Stille erfinden, etwa Untertitel-Hinweise oder ein abschließendes „Danke fürs Zuschauen“. Öffentliches Feedback behält seine eigene Verarbeitung. Unter **Wortschatz**, direkt darunter, fügst du bis zu 50 Namen und Begriffe hinzu, die das Diktat in deiner Schreibweise schreiben soll; fülle **Gehört als** aus, um dieses Wort in jedem Diktat zu ersetzen, auch ohne Bereinigung. Es gelten die Anbieter- und Budgetregeln des Kontos; Aufnahme und anschließende Interpretation können getrennten Verbrauch verursachen. Öffentliches Feedback hat eigene Verfügbarkeits- und Abrechnungsregeln im [Feedback-Leitfaden](/docs/feedback). Die Demo auf der Startseite besitzt ein separates Limit und ist kein Diktatkontingent des Kontos.

Der Transkriptionsendpunkt für angemeldete Nutzer akzeptiert bis zu 10 MiB Audio und 30 Anfragen pro Konto und Stunde. Der gemeinsame Recorder stoppt nach 20 Minuten als Schutzmaßnahme. Kürzere Aufnahmen erleichtern die Prüfung. Behalte vorhandenen Text, bis das Ergebnis geprüft ist; der Recorder ist keine Audiosicherung.

### Nach einem fehlgeschlagenen Diktat fortfahren {#voice-recovery}

Bei verweigertem Zugriff aktiviere die Mikrofonberechtigung für die Website und für den Browser oder die Desktop-App im Betriebssystem. Wird kein Gerät gefunden, schließe ein Mikrofon an oder wähle es aus; ist es belegt, schließe die Anwendung, die es verwendet. Bei fehlender Aufnahmeunterstützung verwende einen kompatiblen Browser oder tippe den Text.

Bei Stille oder leerem Ergebnis prüfe das Eingabegerät und mache eine kurze hörbare Aufnahme. Teile zu große Aufnahmen auf. Eine Meldung zum Anfragelimit nennt eine Wartezeit; warte vor dem nächsten Versuch. Bei Budget- oder Anbieterfehlern prüfe KI-Verbrauch, Sprachzuweisungen und Instanzkonfiguration. Schlägt die Überarbeitung fehl, wird aber erkannter Text zurückgegeben, prüfe und bearbeite diesen Text. Prüfe vor der Wiederholung einer fehlgeschlagenen Ticketänderung die aktuellen Felder, damit du die Änderung nicht doppelt ausführst.