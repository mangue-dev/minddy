---
{
  "id": "ai-settings-and-usage",
  "locale": "it",
  "title": "Impostazioni e utilizzo dell’IA",
  "shareHighlights": [
    {
      "text": "Impostazioni",
      "tone": "peach",
      "icon": "model"
    },
    {
      "text": "utilizzo dell’IA",
      "tone": "sky",
      "icon": "chart"
    }
  ],
  "summary": "Configura le chiavi IA personali e i modelli predefiniti, detta il testo e scopri come i piani di minddy Cloud limitano e conteggiano l’utilizzo dell’IA.",
  "topic": "Account e applicazioni",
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
  "revision": 58,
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
    "revision": 58,
    "fact": "agent:claude-code (MIN-1431: the plans on the web and in the mobile apps; checked against lib/code-agent/use-machine-usage.ts, lib/server/code-sessions/usage.ts and components/billing/code-cli-usage.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: a line and a switch per account of a coding agent; checked against lib/code-agent/use-cli-usage.ts and components/billing/code-cli-usage.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1401: when the coding agents' plans refresh; checked against lib/code-agent/use-cli-usage.ts and components/usage-indicator.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the Pull request security share of the budget; checked against lib/ai-features.ts and lib/server/agent/pr-security-payer.ts; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1394: storage included in the plans, 500 MiB on Free and 10 GiB on Cloud; checked against lib/billing-plans.ts and supabase/migrations/20270109200275_smaller_storage_quotas.sql; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: Home without AI and the Inbox message about the budget; checked against app/(app)/home/page.tsx and lib/server/usage-forecast-note.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: translated from English revision 51; see the English fact for sources); agent:claude-code (December UI refinements: the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/settings-sections.ts and lib/server/decisions and messages/it.json); agent:claude-code (MIN-1234: an app default outside the catalog is no longer an option of the model list; checked against components/agent/model-combobox.tsx, components/settings/llm-model-picker.tsx, components/settings/account-ai-keys-section.tsx and messages/en.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1212: #coding-agent-usage names Coding agents on your other computers, the plans each other computer of the account last reported, checked against components/billing/code-cli-usage.tsx, app/(app)/billing/page.tsx and messages/*.json; covered by components/billing/code-machines-usage.test.tsx; not checked in the running app; no figure shows this section, none recaptured); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1205: #coding-agent-usage added for the coding agents' plans shown on Usage & billing and in the usage popover of the desktop app, checked against components/billing/code-cli-usage.tsx, lib/code-agent/use-cli-usage.ts, lib/code-agent/usage.ts, lib/code-agent/engine/session-manager.ts and messages/*.json; Claude Code's get_usage and Codex's account/rateLimits/read read live on the author's computer; covered by unit tests; not checked in the running desktop app; no figure shows this section, none recaptured); agent:claude-code (MIN-1182, MIN-1183 follow-up: #ai-keys-and-models says the instance AI is offered only for the kinds its providers run, a new key takes the kinds the instance AI does not run, and an instance AI without OpenRouter leaves Decision model to an own OpenRouter key; checked against lib/server/ai-routes.ts, lib/server/decisions/engine.ts and components/settings/account-ai-keys-section.tsx; covered by lib/server/ai-routes.test.ts, lib/server/decisions/engine.test.ts and components/settings/account-ai-keys-section.test.tsx; no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #instance-usage-plan added for a self-hosted account capped by a usage plan, #without-ai and #consumption updated, checked against components/usage-indicator.tsx, app/api/billing/usage/route.ts, lib/server/usage.ts, lib/server/ai-availability.ts and messages/*.json; covered by unit and route tests; no figure shows the indicator; existing figures kept, not recaptured); agent:claude-code (MIN-852: Instance AI shown for any provider the administrator shares, and its cost paid to its providers, checked against lib/managed-services.ts and lib/server/instance-ai-credentials.ts; no figure recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-946: Billing usage paragraph (budget forecast, Daily usage chart, hover values, Numo's warning), source audit against the change; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954: Numo Conversations paragraph and the ai-keys-and-models-workflow diagram's third step and caption, source audit against lib/server/assistant/model-preferences.ts, app/api/account/numo-preferences/route.ts and components/settings/account-ai-keys-section.tsx; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-954 model roles: usages and language-model paragraphs of #ai-keys-and-models and the ai-keys-and-models-workflow diagram, source audit against components/settings/account-ai-keys-section.tsx, lib/server/ai-routes.ts and lib/server/ai-runtime.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-980: Decisions paragraph of #ai-keys-and-models, source audit against components/settings/account-ai-keys-section.tsx, lib/server/decisions/engine.ts and app/api/account/ai-decisions/route.ts; no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-979: one sentence in #ai-keys-and-models on model lists limited to callable models and the save-time check of a key's embedding and speech-to-text models, source audit against lib/server/agent/models-catalog.ts, lib/byok-model-catalog.ts and app/api/account/ai-keys/route.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-996: #models paragraph on retired local providers, source audit against components/settings/byok-connect-panel.tsx, app/api/account/ai-keys/route.ts and lib/agent-providers.ts; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1001: sentence on Smart Fill and the decision model in the Decisions row, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: plan defaults checked against lib/billing-plans.ts and stated for 0.40.0; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1021: web search clause in #ai-keys-and-models, source audit against lib/server/web-search.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-998: #models paragraph after the schema cleanup that deletes saved local endpoints, source audit against supabase/migrations/20270109200133_drop_local_ai_keys_and_enabled_surfaces.sql and components/settings/byok-connect-panel.tsx; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1015: one sentence in #plans-and-ai-usage on Stripe selling paid plans as merchant of record, tax added at checkout and receipts, source audit against lib/server/stripe.ts and Stripe's Managed Payments documentation; not checked against a sandbox purchase; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-1040: #plans-and-ai-usage and the #plan-capacities table now describe the two plans, Free and Cloud, and no longer say that models differ by plan, source audit against lib/billing-plans.ts; no browser walkthrough; no figure shows the plan cards; existing figures kept, not recaptured); agent:claude-code (MIN-1045: Storage paragraph in #plan-capacities, source audit against components/billing/storage-section.tsx, lib/server/storage-usage.ts and supabase/migrations/20270109200142_storage_usage_breakdown.sql; no browser walkthrough; no figure shows this section; existing figures kept, not recaptured); agent:claude-code (MIN-1039: one sentence in #plans-and-ai-usage on the welcome dialog shown on return from checkout, source audit against components/billing/checkout-success-dialog.tsx and app/(app)/billing/page.tsx; checked in the running app with ?billing=success, not a sandbox purchase; no figure shows this dialog; existing figures kept, not recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta; corrections applied: the plan capacity reference names minddy 0.45.0, and the Library entry of the account menu (MIN-1044) is documented, checked against components/app-sidebar.tsx, components/mobile-account.tsx and messages/*.json; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: minddy Cloud and OpenRouter default sentences in #ai-keys-and-models and the By task type split of the usage page, source audit against lib/server/ai-runtime.ts and components/billing/usage-tier-breakdown.tsx; no figure shows these; existing figures kept, not recaptured); agent:claude-code (MIN-1097 tiers: #ai-keys-and-models language model rows (three task difficulties with model and reasoning on a personal key, the administrator's provider level before the instance's, decisions on a language model use the Simple tasks model) and the ai-keys-and-models-workflow diagram's third step and caption, source audit against components/settings/account-ai-keys-section.tsx, lib/server/assistant/model-preferences.ts, lib/server/assistant/conversation-config.ts and lib/server/decisions/llm.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-851: features hidden without AI for the account, checked against lib/use-ai-availability.ts, lib/server/ai-availability.ts, lib/settings-sections.ts and the Home notice; not checked in the running app; no figure recaptured); agent:claude-code (MIN-860: the shared provider is minddy Cloud on minddy Cloud and the Instance AI on a self-hosted instance whose administrator set OPENROUTER_API_KEY, with none otherwise; #ai-keys-and-models, #without-ai, #consumption and the ai-keys-and-models-workflow caption and first and third items, source audit against lib/managed-services.ts, lib/server/ai-routes.ts, lib/server/platform-api-key.ts, lib/server/ai-availability.ts, components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx and messages/*.json; diagram SVG fallback updated in every locale; not checked in the running app; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-862: #ai-keys-and-models sentences on the empty state of Connected providers and the hidden Models group on a self-hosted instance without a shared provider or a confirmed key, and on No provider / Choose a provider, source audit against components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx, lib/server/ai-routes.ts and messages/*.json; not checked in the running app; no figure recaptured); agent:claude-code (MIN-1168: #without-ai describes Home without AI (assigned issues, current cycle, unread notifications, recent projects, the no-project call) and the one-line AI notice, checked against components/home/home-without-ai.tsx, components/home/home-ai-setup-notice.tsx, app/api/me/summary/route.ts and messages/*.json; covered by component tests and a rendered preview with sample data; no browser walkthrough on an instance; no figure shows Home without AI, none recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1431 passage translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1401 passage translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1394 changed passage written from the English source; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1212 other computers' plans sentence translated from en revision 47, labels taken from messages/it.json, informal register; agent review, not human acceptance); agent:claude-code (it MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1205 coding agents' plans passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1182 and MIN-1183 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-946 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-996 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1001 Smart Fill decision passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1021 web search clause translated from en in the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-998 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1015 sentence translated from en in the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1040 plan passages translated from en with the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1045 Storage paragraph translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1039 sentence translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1061 changed sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-851 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-862 sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1168 Home without AI passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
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
    "Configurare chiavi IA personali e modelli",
    "Capire i piani Cloud e il consumo IA",
    "Capire piani Cloud e consumo IA"
  ],
  "figures": [
    {
      "id": "ai-keys-and-models-workflow",
      "kind": "diagram",
      "src": "/documentation/it/ai-providers-and-numo-defaults-flow.svg",
      "alt": "Fornitori collegati, un fornitore per tipo di modello e il modello linguistico sono impostazioni separate.",
      "caption": "Ogni tipo di modello passa da minddy Cloud, dall’IA dell’istanza o da un fornitore collegato. Su minddy Cloud e sull’IA dell’istanza è l’istanza a stabilire i modelli linguistici; con una chiave personale, i tre modelli, uno per difficoltà di attività, sono salvati per fornitore e le conversazioni li seguono.",
      "revision": 58,
      "reviewed": true,
      "capturedAt": "2026-10-28",
      "viewport": [
        816,
        390
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Fornitori, utilizzi e Numo",
        "items": [
          {
            "title": "Fornitori collegati",
            "detail": "Le tue chiavi API, accanto a minddy Cloud o all’IA dell’istanza quando l’istanza ne ha una."
          },
          {
            "title": "Un fornitore per tipo di modello",
            "detail": "Modello linguistico, embedding e voce a testo scelgono ciascuno il proprio."
          },
          {
            "title": "Fornitore e modello di Numo",
            "detail": "minddy Cloud e l’IA dell’istanza usano i modelli dell’istanza. Una chiave personale sceglie i suoi."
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

Le impostazioni IA dell’account definiscono chiavi personali, ambiti e modelli predefiniti. Controlla l’instradamento dei modelli prima di avviare il lavoro. Su Cloud, usa la fatturazione per distinguere utilizzo incluso, chiamate con chiavi personali e limiti delle routine. In self-hosted, disponibilità e costi dipendono dalla configurazione dell’istanza.

La sezione **IA di minddy** delle impostazioni IA dell’account configura i provider API usati da conversazioni Numo, routine, automazioni, voce e feedback. Gli agenti di codice che esegui per conto tuo, collegati tramite minddy MCP, usano il proprio abbonamento o account API e non consumano l’utilizzo dell’IA di minddy.

## Configurare chiavi IA personali e modelli {#ai-keys-and-models}

Nelle impostazioni IA dell’account, **Fornitori collegati** elenca il fornitore condiviso della tua istanza, quando ne ha uno, e i fornitori API che hai collegato. Su minddy Cloud il fornitore condiviso è **minddy Cloud**, incluso nel tuo piano. Su un’istanza self-hosted è **IA dell’istanza**, con la dicitura **Fornita dal tuo amministratore**, quando l’amministratore condivide uno o più fornitori con tutti gli account ([condividere un’IA dell’istanza](/docs/instance-configuration#instance-ai)); non ti serve nessuna chiave. Un’istanza self-hosted senza di essa non ha un fornitore condiviso: aggiungi una tua chiave per usare l’IA. Finché nessuna chiave è confermata, **Fornitori collegati** indica che nessun fornitore di IA è collegato, sopra **Aggiungi fornitore**, e **Modelli** resta nascosto. Scegli **Aggiungi fornitore**, seleziona un fornitore, inserisci la sua chiave API e l’eventuale URL di base richiesto, poi salva. Puoi collegare più fornitori; aggiungerne uno non rimuove gli altri e non cambia ciò che usano i tuoi utilizzi. Non incollare mai una chiave in una conversazione o in uno screenshot.

Sotto, **Modelli** sceglie un fornitore per ogni tipo di modello: **Modello linguistico** per Numo e ogni funzione IA che legge o scrive testo, **Embedding** per la ricerca per significato e i ticket e feedback collegati, e **Da voce a testo** per la dettatura. Ognuno sceglie il fornitore condiviso o un fornitore collegato in grado di servirlo: embedding e voce a testo richiedono un fornitore con quei modelli. L’IA dell’istanza è proposta solo per i tipi che i suoi fornitori eseguono. Con il solo Anthropic, per esempio, non esegue né embedding né voce a testo: quei tipi indicano che l’IA dell’istanza non li offre e propongono i tuoi fornitori collegati che li offrono. Nessuna funzione ha un fornitore o un modello propri; la ricerca web usa la tua chiave con Anthropic, OpenAI o OpenRouter, e resta sul fornitore condiviso con qualsiasi altro fornitore. Quando **Embedding** o **Da voce a testo** usa una delle tue chiavi, il suo modello compare sotto il fornitore: tieni il modello preselezionato del fornitore o scegline un altro. Gli elenchi propongono solo i modelli che minddy può chiamare presso quel fornitore, e un modello di un altro tipo viene rifiutato al salvataggio. Le scelte si applicano subito. Un fornitore appena collegato serve ogni tipo che non ha ancora un fornitore, su un’istanza senza fornitore condiviso o per un tipo che l’IA dell’istanza non esegue. Un tipo che nessuno dei tuoi fornitori può servire mostra **Nessun fornitore**, e uno senza fornitore scelto ti chiede di sceglierne uno con **Scegli un fornitore**.

Per **Modello linguistico**, scegli il fornitore. Sul fornitore condiviso, **minddy Cloud** o **IA dell’istanza**, usa i modelli e i livelli di ragionamento impostati dall’amministrazione dell’istanza, quindi qui non viene offerto alcun modello. Ogni attività usa il modello impostato per la sua difficoltà, e ogni richiesta a Numo viene classificata come semplice, standard o complessa prima di essere eseguita. Con una delle tue chiavi, seguono tre righe: **Attività semplici**, **Attività standard** e **Attività complesse**. Ognuna mostra un pulsante con il suo modello e il suo livello di ragionamento. Apre un popover in cui scegli un modello di quel fornitore, regoli il cursore **Ragionamento** o scegli **Usa il modello e il ragionamento predefiniti**. Ogni attività di testo usa il modello della sua difficoltà, e ogni richiesta a Numo viene classificata allo stesso modo, poi gira sul modello di quella difficoltà al suo livello di ragionamento. Il selettore mostra il modello predefinito dell’app con il suo nome, spuntato finché lo segui; sceglierlo mantiene la riga legata al predefinito dell’app, quindi le sue modifiche successive continuano ad applicarsi. Il predefinito dell’app è il modello che l’amministrazione ha impostato per quella difficoltà e quel fornitore; con una chiave OpenRouter, è il modello dell’istanza per quella difficoltà. Quando quel modello non è nel catalogo, l’elenco non lo propone: **Usa il modello e il ragionamento predefiniti** permette di tornarci. I modelli e i livelli di ragionamento vengono salvati per il tuo account e separatamente per ogni fornitore, tra un ricaricamento e l’altro e nelle nuove sessioni; scegliendo un altro fornitore, le sue tre righe ripartono dai valori predefiniti. Finché non scegli un livello, vale quello impostato dall’amministrazione per quel fornitore e quella difficoltà, altrimenti il livello di ragionamento dell’istanza per quella difficoltà. Se scegli un altro modello, il tuo livello resta e passa al livello più vicino offerto da quel modello. **Embedding**, **Da voce a testo** e **Decisioni** non hanno un livello di ragionamento. Il composer di Numo non ha alcun controllo del modello: le conversazioni seguono queste impostazioni. I turni già ammessi mantengono fornitore e modello fissati. Un modello salvato che diventa indisponibile viene rifiutato: scegli un altro modello o il modello predefinito dell’app. L’esportazione e l’importazione dell’account includono queste preferenze di modello e di ragionamento, senza le credenziali dei fornitori.

**Decisioni** sceglie cosa risponde a Smart Fill, all’assegnazione automatica, alle relazioni, allo smistamento eventi e alla revisione dei feedback. Il primo elenco sceglie il tipo di modello: **Modello di decisione**, che ripiega sul modello linguistico quando è incerto, o **Modello linguistico**, che risponde con il modello delle **Attività semplici**. Con un modello di decisione, Smart Fill compila comunque le proprietà con il modello linguistico. Il tipo usato dall’istanza è indicato come predefinito; sceglierlo torna a seguire l’amministratore. Un’IA dell’istanza senza OpenRouter non ha un modello di decisione: il tipo dell’istanza è allora **Modello linguistico**, e **Modello di decisione** è proposto solo con una tua chiave OpenRouter. Senza, il tipo compare come semplice testo. Il secondo elenco sceglie il fornitore: un modello di decisione richiede il fornitore condiviso o una chiave OpenRouter, l’unico fornitore con modelli di decisione, mentre un modello linguistico accetta qualsiasi fornitore collegato che serve testo. L’elenco propone solo i fornitori che possono rispondere e diventa semplice testo quando ne può uno solo. Finché non scegli, le decisioni usano il fornitore del tuo modello linguistico se può rispondere, altrimenti il fornitore condiviso. Su una delle tue chiavi, un terzo elenco sceglie il suo modello: uno dei suoi modelli di decisione o qualsiasi modello linguistico. Cambiando il tipo o il fornitore, il modello torna al predefinito del fornitore.

Finché minddy non riesce a raggiungere il fornitore di una chiave per confermarla, le chiamate restano sul fornitore condiviso; su un’istanza che non ne ha, la chiave non viene usata finché il fornitore non risponde. Il fornitore fattura le chiamate effettuate con la sua chiave, e minddy non le registra. Le chiavi personali validate e il lavoro finanziato da minddy seguono le [regole di budget qui sotto](#consumption).

![Fornitori collegati, un fornitore per tipo di modello e il modello linguistico sono impostazioni separate.](/documentation/it/ai-providers-and-numo-defaults-flow.svg)

### Senza IA {#without-ai}

L'IA si decide per ogni account. Su minddy Cloud è inclusa nel tuo piano. Su un'istanza self-hosted con un'IA dell'istanza, ce l'hanno tutti gli account, tranne quelli a cui l'amministratore assegna un [piano di utilizzo](#instance-usage-plan) senza accesso. Su un'altra istanza, il tuo account ha l'IA appena un fornitore che hai collegato, con una chiave confermata, esegue il **Modello linguistico** in **Modelli**; la dettatura richiede anche **Da voce a testo**.

Senza IA, minddy nasconde le sue funzioni di IA invece di mostrarle disattivate: Numo e il suo pannello, Smart Fill, l’assegnazione automatica, le **Routine**, la dettatura, e la revisione e la traduzione dei feedback. Anche le schede **Smart Fill** e **Numo** delle impostazioni del tuo account, e la scheda **Smart Fill** delle impostazioni del progetto, sono nascoste. Nessun modello di IA viene chiamato per il tuo account, nemmeno in background: le tue routine non vengono eseguite, Numo in background resta inattivo e menzionare Numo in un commento non riceve risposta. Le importazioni associano le colonne senza IA. La **Home** mostra sempre [il tuo lavoro in corso](/docs/navigation#home), che non usa alcun modello, con una riga per **Aggiungi una chiave**; su un'istanza self-hosted, quella di un amministratore propone anche di condividere un'IA con tutti gli account. Aggiungere una chiave riporta queste funzioni solo per il tuo account.

### Modelli locali {#models}

minddy chiama i modelli di IA dal suo server, quindi non può usare un modello in esecuzione sul tuo computer. I fornitori locali, come Ollama o un endpoint locale compatibile con OpenAI, non sono supportati e **Aggiungi fornitore** non li offre. Un endpoint locale salvato in una versione precedente è stato rimosso da **Fornitori collegati**. Per usare la tua chiave, collega un fornitore che minddy può raggiungere via internet.


## Capire i piani Cloud e il consumo IA {#plans-and-ai-usage}

minddy Cloud offre due piani, Free e Cloud. Entrambi includono MCP, conversazioni Numo, azioni contestuali e routine. Cambiano capacità, utilizzo IA incluso e spazio di archiviazione. Apri Utilizzo e fatturazione per vedere il budget e i consumi correnti e confronta la pagina pubblica dei prezzi prima di scegliere un piano; i dati pubblicati lì costituiscono il riferimento attuale.

Usa il comando di acquisto o di gestione dell’abbonamento offerto al tuo account. Stripe vende il piano Cloud con il marchio Link. Il prezzo indicato include le tasse e Stripe ti invia la ricevuta via e-mail. Prima di accettare, controlla l’importo, il periodo di fatturazione e la conferma del provider. Dopo il pagamento, minddy torna a **Utilizzo e fatturazione** e mostra **Il tuo abbonamento Cloud è attivo**; **Continua** la chiude. Un cambio di piano riuscito deve risultare nella fatturazione dell’account: verificalo, invece di considerare la chiusura della finestra di pagamento come una prova.

### Consumo del budget {#consumption}

L’utilizzo IA incluso copre ragionamento e chiamate agli strumenti di Numo, routine, automazioni, dettatura vocale ed elaborazione dei feedback. Il limite mensile dell’IA inclusa si applica al lavoro finanziato da minddy. Il tetto per esecuzione di una routine è un limite distinto che può mettere in pausa quell’esecuzione; il lavoro completato rimane nella conversazione. Questi limiti non autorizzano addebiti automatici per il superamento del budget. Controlla la scheda del limite e la data di ripristino del budget quando è disponibile.

Le chiavi personali compatibili fanno fatturare al provider le chiamate ai modelli anziché consumare l’utilizzo IA incluso. Le famiglie o gli ambiti non assegnati le cui chiamate sono finanziate da minddy restano soggetti al rispettivo budget minddy. L’amministratore paga l’IA dell’istanza ai suoi fornitori; per impostazione predefinita non ha budget per account, a meno che l’amministratore non imposti un [piano di utilizzo](#instance-usage-plan). L’auto-hosting comporta costi d’infrastruttura e di provider opzionali determinati dall’installazione; eseguire lo stesso nucleo non lo trasforma in un abbonamento Cloud.

### Piani dei tuoi agenti di codice {#coding-agent-usage}

Nell'app desktop di minddy, **Utilizzo e fatturazione** mostra anche quanto del loro piano hanno usato gli agenti di codice connessi sul tuo computer: la sessione corrente e la settimana di Claude Code, le finestre di Codex. Un agente con [più account](/docs/code-agent#code-agent-accounts) ha una riga per ciascuno. Ogni agente fornisce da sé queste cifre; si aggiornano ogni minuto finché la finestra di minddy è visibile, e dopo ogni turno di una conversazione di codice, quindi il popover di utilizzo della colonna di icone si apre su cifre aggiornate. Non sono utilizzo IA di minddy e non contano nel tuo budget. **Agenti di codice** si imposta per dispositivo: il suo interruttore nasconde la sezione, e l'interruttore accanto a un agente o a un account lo nasconde, nella pagina e nel popover. Un agente connesso con una chiave API non ha un piano da mostrare.

Nel browser e nelle app mobili, queste cifre arrivano dai tuoi computer online: quelli con l'app desktop aperta e i [computer che hai aggiunto](/docs/code-runner), a partire da minddy-runner 0.60.3. Cambiano dopo ogni turno, e ogni minuto mentre le guardi. Quando più computer indicano dei piani, ogni piano riporta il suo computer, e un abbonamento connesso su due di essi compare una volta sola. Le vedi solo tu, anche su un computer che condividi. Le app mobili le mostrano nel popover di utilizzo.

### Piano di utilizzo di un'istanza self-hosted {#instance-usage-plan}

Su un'istanza self-hosted, l'amministratore può assegnare al tuo account un [piano di utilizzo](/docs/instance-administration#usage-plans) che limita quanto spende ogni mese sull'IA dell'istanza. L’anello in fondo alla colonna di icone mostra allora quanto resta del limite; il suo tooltip indica la percentuale, e il suo pannello la percentuale e il nome del piano; l'importo lo vede solo l'amministratore. Il limite si azzera il 1° di ogni mese (UTC). Una volta esaurito, l'IA dell'istanza rifiuta le tue chiamate fino ad allora. Le chiamate fatte con la tua chiave API continuano a funzionare e non contano mai per il piano: **Usa la mia chiave API**, nel pannello dell'indicatore, apre le tue impostazioni IA. Un piano senza accesso ti lascia l'IA solo con la tua chiave. Senza piano, non si conta nulla e non compare alcun indicatore.

### Capacità dei piani {#plan-capacities}

Questi sono i valori predefiniti. Prima di acquistare, verifica la pagina dei prezzi e l’account reali: i prezzi configurati per il pagamento e le deroghe dell’account possono differire. Il conteggio degli ospiti esclude il proprietario del progetto e include membri, lettori e inviti in attesa; non esiste una fatturazione per postazione. Lo spazio occupato dai file viene imputato al proprietario del progetto che li riceve. Quando la proprietà viene trasferita, questi limiti, lo spazio e l’IA in background, come l’assegnazione automatica e la revisione dei feedback, usano il piano del nuovo proprietario.

| Piano | Progetti | Ticket per progetto | Ospiti per progetto | Spazio | IA mensile inclusa (USD) |
| --- | --- | --- | --- | --- | --- |
| Free | 2 | 300 | 3 | 500 MiB | 0.50 |
| Cloud | Illimitati | Illimitati | Illimitati | 10 GiB | 15 |

Utilizzo e fatturazione mostra il budget IA rimanente e il prossimo ripristino. **Andamento del budget** traccia con una linea continua ciò che hai consumato e, tratteggiato, dove porta il ritmo attuale fino al rinnovo; la frase sotto il titolo dice se sei in linea o in quale giorno il budget si esaurirà. **Cosa consuma il budget?** suddivide il consumo in **Routine**, **Numo**, **Dettatura vocale**, **Feedback**, **Automazioni** e **Sicurezza delle pull request** come percentuale del budget incluso. **Automazioni** conta anche la corrispondenza delle colonne di un’importazione CSV (**Corrispondenza delle colonne all'importazione** nella cronologia di utilizzo) e la suddivisione di un brief in obiettivi e ticket (**Brief suddiviso**), a carico di chi li avvia. **Sicurezza delle pull request** è l’[analisi di sicurezza](/docs/code-work#security-scan) delle tue pull request, e di quelle dei progetti che possiedi quando non si può usare l’IA dell’autore (**Analisi di sicurezza di una pull request** nella cronologia di utilizzo). Sotto, **Per tipo di attività** suddivide lo stesso budget in **Attività semplici**, **Attività standard** e **Attività complesse**: le attività più difficili usano un modello più potente e consumano di più. Non nomina alcun modello, e un tipo che non hai usato non compare. **Utilizzo giornaliero** mostra quanto ha consumato ogni giorno, per tipo di utilizzo; passa il puntatore su un grafico per leggere i valori di un giorno. **Cronologia di utilizzo** elenca le azioni del periodo corrente e la loro quota del budget. Numo legge gli stessi dati e la stessa previsione quando gli chiedi del tuo budget, e ti invia un messaggio nella Posta in arrivo, una volta per periodo di utilizzo, quando il budget sta per esaurirsi prima del rinnovo.

**Spazio di archiviazione** mostra quanta parte dello spazio incluso nel tuo piano usa l’account e che cosa lo occupa: **Allegati di ticket e obiettivi**, **File delle pagine**, **Immagini nel testo**, **File di Numo**, **Allegati delle pull request** e **Ticket, pagine, commenti e cronologia**, cioè i dati dei progetti di cui sei proprietario. **Apri la libreria** elenca questi file e dove viene usato ciascuno; lì puoi aprirli o scaricarli. **Libreria**, nel menu dell’account, apre lo stesso elenco. I file contano per la dimensione archiviata, e i dati vengono misurati di nuovo al massimo ogni dieci minuti. Quando lo spazio è pieno, minddy rifiuta i nuovi file finché non liberi spazio o cambi piano; puoi continuare a scrivere ticket, pagine e commenti.

## Dettare testo e modifiche {#voice-dictation}

Usa il microfono accanto a un campo compatibile per dettare un ticket, un obiettivo, un commento, un messaggio Numo, un feedback o un’istruzione per una routine. Servono il permesso di scrivere in quel punto, un microfono funzionante e un browser compatibile con la registrazione. Autorizza il microfono per il sito nel browser e nel sistema operativo. Usa HTTPS per un’istanza remota. Nel Cloud deve essere disponibile il budget IA; le istanze self-hosted richiedono anche fornitori di trascrizione e dettatura funzionanti. Le chiavi personali per la voce e i modelli si configurano [più sopra](#ai-keys-and-models).

1. Apri il modulo o il ticket interessato e scegli il suo microfono. In un ticket aperto, Command+Maiusc+D su macOS o Ctrl+Maiusc+D sugli altri sistemi avvia o interrompe la modifica vocale. In fondo allo schermo si apre una barra di dettatura, come pannello su un telefono, con il timer e un’onda che segue la tua voce. Il resto dell’interfaccia attende la fine della registrazione.
2. Parla nella lingua dell’interfaccia, che guida la trascrizione. Per modificare un ticket, indica chiaramente l’azione, ad esempio «Imposta la priorità su alta». Scegli **Trascrivi** (✓), premi Command+Invio su macOS o Ctrl+Invio sugli altri sistemi (funziona anche Invio) o ripeti la scorciatoia, poi attendi la fine della trascrizione e dell’elaborazione Numo. Per scartare la registrazione, scegli **Scarta registrazione** (✕) o premi Esc, poi conferma **Scarta**: non viene inviato nulla.
3. Controlla il risultato. Messaggi Numo, commenti e istruzioni delle routine ricevono testo modificabile; rileggilo prima di inviarlo o salvarlo. I moduli di creazione ricevono campi di bozza ancora da confermare. Nel modulo di nuovo ticket con Smart Fill attivo, la dettatura lascia a Smart Fill il titolo (quando lo scrive Smart Fill), la priorità, l’impegno, le categorie e l’obiettivo, a meno che tu non chieda una di queste proprietà, per esempio «imposta l’impegno su M». La modifica vocale di un ticket esistente applica subito i cambiamenti: verifica i campi e correggi eventuali errori con i normali comandi. La dettatura non concede permessi aggiuntivi.

### Consumo e limiti di registrazione {#voice-limits}

L’audio viene inviato al servizio di trascrizione configurato, poi può essere corretto o interpretato da un modello IA. La pulizia corregge punteggiatura, intercalari e autocorrezioni; per inserire le parole così come sono state sentite, disattiva **Ripulisci le dettature** in **Impostazioni account** > **Preferenze** > **Dettatura vocale**, e nessun modello di pulizia viene chiamato per le tue dettature. Con o senza pulizia, minddy rimuove le frasi che i modelli di trascrizione inventano sul silenzio, come i crediti dei sottotitoli o un «Grazie per la visione» finale. Il feedback pubblico mantiene la propria elaborazione. In **Vocabolario**, subito sotto, aggiungi fino a 50 nomi e termini che la dettatura deve scrivere a modo tuo; compila **Sentito come** per sostituire quella parola in ogni dettatura, anche senza pulizia. Il consumo segue le regole del fornitore e del budget dell’account; registrazione e interpretazione possono generare consumi separati. Il feedback pubblico ha regole proprie di disponibilità e addebito, descritte nella [guida al feedback](/docs/feedback). La demo della pagina iniziale ha un limite separato e non costituisce una quota di dettatura dell’account.

Il servizio di trascrizione per utenti autenticati accetta fino a 10 MiB di audio e 30 richieste per account all’ora. Il registratore condiviso si ferma dopo 20 minuti come precauzione. Preferisci registrazioni brevi per controllare ogni risultato. Conserva il testo esistente fino alla verifica; il registratore non è un backup dell’audio.

### Riprendere dopo un errore {#voice-recovery}

Se l’accesso è negato, abilita il microfono per il sito e per il browser o l’app desktop nel sistema operativo. Se non viene trovato un dispositivo, collega o seleziona un microfono; se è occupato, chiudi l’applicazione che lo usa. Se la registrazione non è supportata, usa un browser compatibile o scrivi il testo.

In caso di silenzio o risultato vuoto, controlla il dispositivo di ingresso e fai una breve registrazione udibile. Dividi le registrazioni troppo grandi. Il messaggio sul limite di richieste indica quanto attendere; aspetta prima di riprovare. Per errori di budget o del fornitore, controlla il consumo IA, le assegnazioni vocali e la configurazione dell’istanza. Se la correzione fallisce ma viene restituita la trascrizione, rileggi e modifica quel testo. Prima di ripetere una modifica fallita, controlla i campi correnti per non applicarla due volte.