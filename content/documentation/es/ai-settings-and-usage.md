---
{
  "id": "ai-settings-and-usage",
  "locale": "es",
  "title": "Ajustes y consumo de IA",
  "shareHighlights": [
    {
      "text": "Ajustes",
      "tone": "peach",
      "icon": "model"
    },
    {
      "text": "consumo de IA",
      "tone": "sky",
      "icon": "chart"
    }
  ],
  "summary": "Configura tus claves personales de IA y los modelos predeterminados, dicta texto y entiende cómo los planes de minddy Cloud limitan y contabilizan el consumo de IA.",
  "topic": "Cuenta y aplicaciones",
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
    "fact": "agent:claude-code (MIN-1431: the plans on the web and in the mobile apps; checked against lib/code-agent/use-machine-usage.ts, lib/server/code-sessions/usage.ts and components/billing/code-cli-usage.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: a line and a switch per account of a coding agent; checked against lib/code-agent/use-cli-usage.ts and components/billing/code-cli-usage.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1401: when the coding agents' plans refresh; checked against lib/code-agent/use-cli-usage.ts and components/usage-indicator.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the Pull request security share of the budget; checked against lib/ai-features.ts and lib/server/agent/pr-security-payer.ts; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1394: storage included in the plans, 500 MiB on Free and 10 GiB on Cloud; checked against lib/billing-plans.ts and supabase/migrations/20270109200275_smaller_storage_quotas.sql; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: Home without AI and the Inbox message about the budget; checked against app/(app)/home/page.tsx and lib/server/usage-forecast-note.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: translated from English revision 51; see the English fact for sources); agent:claude-code (December UI refinements: the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/settings-sections.ts and lib/server/decisions and messages/es.json); agent:claude-code (MIN-1234: an app default outside the catalog is no longer an option of the model list; checked against components/agent/model-combobox.tsx, components/settings/llm-model-picker.tsx, components/settings/account-ai-keys-section.tsx and messages/en.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1212: #coding-agent-usage names Coding agents on your other computers, the plans each other computer of the account last reported, checked against components/billing/code-cli-usage.tsx, app/(app)/billing/page.tsx and messages/*.json; covered by components/billing/code-machines-usage.test.tsx; not checked in the running app; no figure shows this section, none recaptured); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1205: #coding-agent-usage added for the coding agents' plans shown on Usage & billing and in the usage popover of the desktop app, checked against components/billing/code-cli-usage.tsx, lib/code-agent/use-cli-usage.ts, lib/code-agent/usage.ts, lib/code-agent/engine/session-manager.ts and messages/*.json; Claude Code's get_usage and Codex's account/rateLimits/read read live on the author's computer; covered by unit tests; not checked in the running desktop app; no figure shows this section, none recaptured); agent:claude-code (MIN-1182, MIN-1183 follow-up: #ai-keys-and-models says the instance AI is offered only for the kinds its providers run, a new key takes the kinds the instance AI does not run, and an instance AI without OpenRouter leaves Decision model to an own OpenRouter key; checked against lib/server/ai-routes.ts, lib/server/decisions/engine.ts and components/settings/account-ai-keys-section.tsx; covered by lib/server/ai-routes.test.ts, lib/server/decisions/engine.test.ts and components/settings/account-ai-keys-section.test.tsx; no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #instance-usage-plan added for a self-hosted account capped by a usage plan, #without-ai and #consumption updated, checked against components/usage-indicator.tsx, app/api/billing/usage/route.ts, lib/server/usage.ts, lib/server/ai-availability.ts and messages/*.json; covered by unit and route tests; no figure shows the indicator; existing figures kept, not recaptured); agent:claude-code (MIN-852: Instance AI shown for any provider the administrator shares, and its cost paid to its providers, checked against lib/managed-services.ts and lib/server/instance-ai-credentials.ts; no figure recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-946: Billing usage paragraph (budget forecast, Daily usage chart, hover values, Numo's warning), source audit against the change; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954: Numo Conversations paragraph and the ai-keys-and-models-workflow diagram's third step and caption, source audit against lib/server/assistant/model-preferences.ts, app/api/account/numo-preferences/route.ts and components/settings/account-ai-keys-section.tsx; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-954 model roles: usages and language-model paragraphs of #ai-keys-and-models and the ai-keys-and-models-workflow diagram, source audit against components/settings/account-ai-keys-section.tsx, lib/server/ai-routes.ts and lib/server/ai-runtime.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-980: Decisions paragraph of #ai-keys-and-models, source audit against components/settings/account-ai-keys-section.tsx, lib/server/decisions/engine.ts and app/api/account/ai-decisions/route.ts; no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-979: one sentence in #ai-keys-and-models on model lists limited to callable models and the save-time check of a key's embedding and speech-to-text models, source audit against lib/server/agent/models-catalog.ts, lib/byok-model-catalog.ts and app/api/account/ai-keys/route.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-996: #models paragraph on retired local providers, source audit against components/settings/byok-connect-panel.tsx, app/api/account/ai-keys/route.ts and lib/agent-providers.ts; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1001: sentence on Smart Fill and the decision model in the Decisions row, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: plan defaults checked against lib/billing-plans.ts and stated for 0.40.0; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1021: web search clause in #ai-keys-and-models, source audit against lib/server/web-search.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-998: #models paragraph after the schema cleanup that deletes saved local endpoints, source audit against supabase/migrations/20270109200133_drop_local_ai_keys_and_enabled_surfaces.sql and components/settings/byok-connect-panel.tsx; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1015: one sentence in #plans-and-ai-usage on Stripe selling paid plans as merchant of record, tax added at checkout and receipts, source audit against lib/server/stripe.ts and Stripe's Managed Payments documentation; not checked against a sandbox purchase; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-1040: #plans-and-ai-usage and the #plan-capacities table now describe the two plans, Free and Cloud, and no longer say that models differ by plan, source audit against lib/billing-plans.ts; no browser walkthrough; no figure shows the plan cards; existing figures kept, not recaptured); agent:claude-code (MIN-1045: Storage paragraph in #plan-capacities, source audit against components/billing/storage-section.tsx, lib/server/storage-usage.ts and supabase/migrations/20270109200142_storage_usage_breakdown.sql; no browser walkthrough; no figure shows this section; existing figures kept, not recaptured); agent:claude-code (MIN-1039: one sentence in #plans-and-ai-usage on the welcome dialog shown on return from checkout, source audit against components/billing/checkout-success-dialog.tsx and app/(app)/billing/page.tsx; checked in the running app with ?billing=success, not a sandbox purchase; no figure shows this dialog; existing figures kept, not recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta; corrections applied: the plan capacity reference names minddy 0.45.0, and the Library entry of the account menu (MIN-1044) is documented, checked against components/app-sidebar.tsx, components/mobile-account.tsx and messages/*.json; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: minddy Cloud and OpenRouter default sentences in #ai-keys-and-models and the By task type split of the usage page, source audit against lib/server/ai-runtime.ts and components/billing/usage-tier-breakdown.tsx; no figure shows these; existing figures kept, not recaptured); agent:claude-code (MIN-1097 tiers: #ai-keys-and-models language model rows (three task difficulties with model and reasoning on a personal key, the administrator's provider level before the instance's, decisions on a language model use the Simple tasks model) and the ai-keys-and-models-workflow diagram's third step and caption, source audit against components/settings/account-ai-keys-section.tsx, lib/server/assistant/model-preferences.ts, lib/server/assistant/conversation-config.ts and lib/server/decisions/llm.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-851: features hidden without AI for the account, checked against lib/use-ai-availability.ts, lib/server/ai-availability.ts, lib/settings-sections.ts and the Home notice; not checked in the running app; no figure recaptured); agent:claude-code (MIN-860: the shared provider is minddy Cloud on minddy Cloud and the Instance AI on a self-hosted instance whose administrator set OPENROUTER_API_KEY, with none otherwise; #ai-keys-and-models, #without-ai, #consumption and the ai-keys-and-models-workflow caption and first and third items, source audit against lib/managed-services.ts, lib/server/ai-routes.ts, lib/server/platform-api-key.ts, lib/server/ai-availability.ts, components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx and messages/*.json; diagram SVG fallback updated in every locale; not checked in the running app; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-862: #ai-keys-and-models sentences on the empty state of Connected providers and the hidden Models group on a self-hosted instance without a shared provider or a confirmed key, and on No provider / Choose a provider, source audit against components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx, lib/server/ai-routes.ts and messages/*.json; not checked in the running app; no figure recaptured); agent:claude-code (MIN-1168: #without-ai describes Home without AI (assigned issues, current cycle, unread notifications, recent projects, the no-project call) and the one-line AI notice, checked against components/home/home-without-ai.tsx, components/home/home-ai-setup-notice.tsx, app/api/me/summary/route.ts and messages/*.json; covered by component tests and a rendered preview with sample data; no browser walkthrough on an instance; no figure shows Home without AI, none recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1431 passage translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1401 passage translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1394 changed passage written from the English source; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1212 other computers' plans sentence translated from en revision 47, labels taken from messages/es.json, informal register; agent review, not human acceptance); agent:claude-code (es MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1205 coding agents' plans passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1182 and MIN-1183 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-946 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-996 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1001 Smart Fill decision passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1021 web search clause translated from en in the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-998 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1015 sentence translated from en in the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1040 plan passages translated from en with the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1045 Storage paragraph translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1039 sentence translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1061 changed sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-851 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-862 sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1168 Home without AI passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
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
    "Configurar claves personales de IA y modelos",
    "Entender planes Cloud y consumo de IA"
  ],
  "figures": [
    {
      "id": "ai-keys-and-models-workflow",
      "kind": "diagram",
      "src": "/documentation/es/ai-providers-and-numo-defaults-flow.svg",
      "alt": "Los proveedores conectados, un proveedor por tipo de modelo y el modelo de lenguaje son ajustes separados.",
      "caption": "Cada tipo de modelo funciona con minddy Cloud, la IA de la instancia o un proveedor conectado. En minddy Cloud y en la IA de la instancia, la instancia fija los modelos de lenguaje; con una clave personal, los tres modelos, uno por dificultad de tarea, se guardan por proveedor y las conversaciones los siguen.",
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
        "title": "Proveedores, usos y Numo",
        "items": [
          {
            "title": "Proveedores conectados",
            "detail": "Tus claves API, junto a minddy Cloud o la IA de la instancia cuando la instancia tiene una."
          },
          {
            "title": "Un proveedor por tipo de modelo",
            "detail": "El modelo de lenguaje, los embeddings y la voz a texto eligen cada uno el suyo."
          },
          {
            "title": "Proveedor y modelo de Numo",
            "detail": "minddy Cloud o la IA de la instancia usa sus modelos. Una clave personal elige los suyos."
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

Los ajustes de IA de la cuenta determinan los proveedores, las claves personales y los valores predeterminados de las funciones compatibles. Antes de empezar, comprueba la asignación de modelos. En el consumo Cloud, distingue la facturación del proveedor, la cuota de IA incluida y los límites de las rutinas.

La sección **IA de minddy** de los ajustes de IA de la cuenta configura los proveedores API que usan las conversaciones de Numo, las rutinas, las automatizaciones, la voz y el feedback. Los agentes de código que ejecutas por tu cuenta, conectados mediante minddy MCP, usan su propia suscripción o cuenta API y no consumen uso de IA de minddy.

## Configurar claves personales de IA y modelos {#ai-keys-and-models}

En los ajustes de IA de la cuenta, **Proveedores conectados** muestra el proveedor compartido de tu instancia, cuando tiene uno, y los proveedores API que has conectado. En minddy Cloud, el proveedor compartido es **minddy Cloud**, incluido en tu plan. En una instancia autoalojada, es **IA de la instancia**, marcada como **La proporciona tu administrador**, cuando la administración comparte uno o varios proveedores con todas las cuentas ([compartir una IA de la instancia](/docs/instance-configuration#instance-ai)); no necesita ninguna clave tuya. Una instancia autoalojada sin ella no tiene proveedor compartido: añade tu propia clave para usar la IA. Mientras no haya ninguna clave confirmada, **Proveedores conectados** indica que no hay ningún proveedor de IA conectado, encima de **Añadir proveedor**, y **Modelos** queda oculto. Elige **Añadir proveedor**, selecciona un proveedor, introduce su clave API y la URL base que pueda requerir, y guarda. Puedes conectar varios proveedores; añadir uno no elimina los demás ni cambia lo que usan tus usos. Nunca pegues una clave en una conversación ni en una captura de pantalla.

Debajo, **Modelos** elige un proveedor para cada tipo de modelo: **Modelo de lenguaje** para Numo y todas las funciones de IA que leen o escriben texto, **Embeddings** para la búsqueda por significado y las incidencias y sugerencias relacionadas, y **Voz a texto** para el dictado. Cada uno elige el proveedor compartido o un proveedor conectado que pueda servirlo: los embeddings y la voz a texto necesitan un proveedor con esos modelos. La IA de la instancia solo se ofrece para los tipos que ejecutan sus proveedores. Con Anthropic solo, por ejemplo, no ejecuta ni embeddings ni voz a texto: esos tipos indican que la IA de la instancia no los ofrece y muestran tus proveedores conectados que sí los ofrecen. Ninguna función tiene un proveedor ni un modelo propios; la búsqueda web usa tu clave con Anthropic, OpenAI u OpenRouter, y sigue en el proveedor compartido con cualquier otro proveedor. Cuando **Embeddings** o **Voz a texto** usa una de tus claves, su modelo aparece bajo el proveedor: conserva el modelo preseleccionado del proveedor o elige otro. Las listas solo ofrecen los modelos que minddy puede llamar en ese proveedor, y un modelo de otro tipo se rechaza al guardar. Los cambios se aplican al instante. Un proveedor recién conectado sirve cada tipo que aún no tiene proveedor, en una instancia sin proveedor compartido o para un tipo que la IA de la instancia no ejecuta. Un tipo que ninguno de tus proveedores puede servir muestra **Sin proveedor**, y uno sin proveedor elegido te pide que elijas uno con **Elige un proveedor**.

Para **Modelo de lenguaje**, elige el proveedor. En el proveedor compartido, **minddy Cloud** o **IA de la instancia**, usa los modelos y los niveles de razonamiento que fijó la administración de la instancia, así que aquí no se ofrece ningún modelo. Cada tarea usa el modelo fijado para su dificultad, y cada solicitud a Numo se clasifica como simple, estándar o compleja antes de ejecutarse. Con una de tus claves, siguen tres filas: **Tareas simples**, **Tareas estándar** y **Tareas complejas**. Cada una muestra un botón con su modelo y su nivel de razonamiento. Abre una ventana emergente donde eliges un modelo de ese proveedor, ajustas el control deslizante **Razonamiento** o eliges **Usar el modelo y el razonamiento predeterminados**. Cada tarea de texto usa el modelo de su dificultad, y cada solicitud a Numo se clasifica igual y luego se ejecuta con el modelo de esa dificultad y su nivel de razonamiento. El selector muestra el modelo predeterminado de la app con su propio nombre, marcado mientras lo sigues; elegirlo mantiene la fila siguiendo el predeterminado de la app, así que sus cambios posteriores se siguen aplicando. El predeterminado de la app es el modelo que la administración fijó para esa dificultad y ese proveedor; con una clave de OpenRouter, es el modelo de la instancia para esa dificultad. Cuando ese modelo no está en el catálogo, la lista no lo ofrece: **Usar el modelo y el razonamiento predeterminados** permite volver a él. Los modelos y los niveles de razonamiento se guardan para tu cuenta y por separado para cada proveedor, entre recargas y sesiones nuevas; al elegir otro proveedor, sus tres filas empiezan en sus valores predeterminados. Mientras no elijas un nivel, se aplica el que la administración fijó para ese proveedor y esa dificultad o, si no hay, el nivel de razonamiento de la instancia para esa dificultad. Si eliges otro modelo, tu nivel se conserva y pasa al nivel más cercano que ofrezca ese modelo. **Embeddings**, **Voz a texto** y **Decisiones** no tienen nivel de razonamiento. El campo de composición de Numo no tiene control de modelo: las conversaciones siguen estos ajustes. Los turnos ya admitidos conservan su proveedor y su modelo fijados. Un modelo guardado que deja de estar disponible se rechaza: elige otro modelo o el modelo predeterminado de la app. La exportación e importación de la cuenta incluyen estas preferencias de modelo y razonamiento, sin las credenciales de los proveedores.

**Decisiones** elige qué responde a Smart Fill, la asignación automática, las relaciones, la revisión de eventos y la revisión de sugerencias. La primera lista elige el tipo de modelo: **Modelo de decisión**, que recurre al modelo de lenguaje cuando duda, o **Modelo de lenguaje**, que las responde con el modelo de **Tareas simples**. Con un modelo de decisión, Smart Fill sigue completando las propiedades con el modelo de lenguaje. El tipo que usa la instancia aparece como predeterminado; elegirlo vuelve a seguir al administrador. Una IA de la instancia sin OpenRouter no tiene modelo de decisión: el tipo de la instancia es entonces **Modelo de lenguaje**, y **Modelo de decisión** solo se ofrece con tu propia clave de OpenRouter. Sin ella, el tipo se muestra como texto. La segunda lista elige el proveedor: un modelo de decisión necesita el proveedor compartido o una clave de OpenRouter, el único proveedor con modelos de decisión, mientras que un modelo de lenguaje acepta cualquier proveedor conectado que sirva texto. La lista solo ofrece los proveedores que pueden responder y se muestra como texto cuando solo uno puede. Mientras no elijas, las decisiones usan el proveedor de tu modelo de lenguaje si puede responderlas y, si no, el proveedor compartido. Con una de tus claves, una tercera lista elige su modelo: uno de sus modelos de decisión o cualquier modelo de lenguaje. Al cambiar el tipo o el proveedor, el modelo vuelve al predeterminado del proveedor.

Mientras minddy no pueda contactar con el proveedor de una clave para confirmarla, las llamadas siguen en el proveedor compartido; en una instancia sin él, la clave no se usa hasta que el proveedor responda. Tu proveedor factura las llamadas realizadas con su clave, y minddy no las registra. Las claves personales validadas y el trabajo financiado por minddy siguen las [reglas de presupuesto siguientes](#consumption).

![Los proveedores conectados, un proveedor por tipo de modelo y el modelo de lenguaje son ajustes separados.](/documentation/es/ai-providers-and-numo-defaults-flow.svg)

### Sin IA {#without-ai}

La IA se decide para cada cuenta. En minddy Cloud, tu plan la incluye. En una instancia autoalojada con IA de la instancia, todas las cuentas la tienen, salvo las que la administración pone en un [plan de uso](#instance-usage-plan) sin acceso. En otra instancia, tu cuenta tiene IA en cuanto un proveedor que conectaste, con una clave confirmada, ejecuta el **Modelo de lenguaje** en **Modelos**; el dictado también necesita **Voz a texto**.

Sin IA, minddy oculta sus funciones de IA en lugar de mostrarlas desactivadas: Numo y su panel, Smart Fill, la asignación automática, las **Rutinas**, el dictado, y la revisión y la traducción de los comentarios. Las pestañas **Smart Fill** y **Numo** de los ajustes de tu cuenta, y la pestaña **Smart Fill** de los ajustes del proyecto, también se ocultan. Ningún modelo de IA se llama para tu cuenta, tampoco en segundo plano: tus rutinas no se ejecutan, Numo en segundo plano queda inactivo y mencionar a Numo en un comentario no obtiene respuesta. Las importaciones asignan sus columnas sin IA. **Inicio** sigue mostrando [tu trabajo en curso](/docs/navigation#home), que no usa ningún modelo, con una línea para **Añadir una clave**; en una instancia autoalojada, la de un administrador también ofrece compartir una IA con todas las cuentas. Añadir una clave recupera estas funciones solo para tu cuenta.

### Modelos locales {#models}

minddy llama a los modelos de IA desde su servidor, por lo que no puede usar un modelo que se ejecute en tu ordenador. Los proveedores locales, como Ollama o un endpoint local compatible con OpenAI, no son compatibles, y **Añadir proveedor** no los ofrece. Un endpoint local guardado en una versión anterior se ha eliminado de **Proveedores conectados**. Para usar tu propia clave, conecta un proveedor al que minddy pueda acceder por internet.


## Entender planes Cloud y consumo de IA {#plans-and-ai-usage}

minddy Cloud ofrece dos planes, Free y Cloud. Ambos incluyen MCP, conversaciones de Numo, acciones contextuales y rutinas. Se diferencian en capacidad, IA incluida y almacenamiento. Abre Uso y facturación para consultar el presupuesto y el uso actuales de tu cuenta, y compara la página pública de precios antes de elegir un plan; las cifras que aparecen allí son la referencia vigente.

Usa el proceso de compra o la gestión de suscripciones que se ofrece para tu cuenta. Stripe vende el plan Cloud con su marca Link. El precio indicado incluye los impuestos, y Stripe te envía el recibo por correo electrónico. Antes de aceptar, revisa el importe, el periodo de facturación y la confirmación del proveedor. Tras el pago, minddy vuelve a **Uso y facturación** y muestra **Tu suscripción a Cloud está activa**; **Continuar** la cierra. Después, comprueba que el plan actualizado aparece en la facturación de la cuenta; cerrar la ventana de compra no demuestra que el cambio se haya completado.

### Qué consume el presupuesto {#consumption}

El uso de IA incluido cubre el razonamiento y las llamadas a herramientas de Numo, las rutinas, las automatizaciones, el dictado por voz y el procesamiento del feedback. El límite mensual de IA incluida se aplica al trabajo financiado por minddy. El límite por ejecución de una rutina es independiente y puede pausar esa ejecución; el trabajo ya terminado permanece en la conversación. Estos límites no autorizan cargos automáticos por exceso. Consulta la tarjeta de límite y la fecha de restablecimiento del presupuesto cuando esté disponible.

Las claves personales compatibles hacen que el proveedor facture las llamadas al modelo en lugar de consumir la IA incluida. Las familias o funciones sin asignación cuyas llamadas financia minddy siguen sujetas a su asignación de minddy. La administración paga a los proveedores de la IA de la instancia; por defecto no tiene presupuesto por cuenta, salvo que la administración fije un [plan de uso](#instance-usage-plan). Una instalación self-hosted tiene los costes de infraestructura y de proveedores opcionales que determine su configuración; ejecutar el mismo núcleo no crea una suscripción Cloud.

### Planes de tus agentes de código {#coding-agent-usage}

En la app de escritorio de minddy, **Uso y facturación** también muestra cuánto de su plan han usado los agentes de código conectados en tu ordenador: la sesión actual y la semana de Claude Code, las ventanas de Codex. Un agente con [varias cuentas](/docs/code-agent#code-agent-accounts) tiene una línea para cada una. Cada agente informa estas cifras por sí mismo; se actualizan cada minuto mientras la ventana de minddy está visible, y después de cada turno de una conversación de código, así que el popover de uso de la columna de iconos se abre con cifras al día. No son uso de IA de minddy y no cuentan en tu presupuesto. **Agentes de código** se ajusta por dispositivo: su interruptor oculta la sección, y el interruptor junto a un agente o una cuenta lo oculta, en la página y en el popover. Un agente conectado con una clave de API no tiene plan que mostrar.

En el navegador y en las apps móviles, estas cifras vienen de tus ordenadores en línea: los que tienen abierta la app de escritorio y los [ordenadores que añadiste](/docs/code-runner), a partir de minddy-runner 0.60.3. Cambian después de cada turno, y cada minuto mientras las miras. Cuando varios ordenadores informan planes, cada plan indica su ordenador, y una suscripción conectada en dos de ellos aparece una sola vez. Solo tú las ves, incluso en un ordenador que compartes. Las apps móviles las muestran en el popover de uso.

### Plan de uso de una instancia autoalojada {#instance-usage-plan}

En una instancia autoalojada, la administración puede dar a tu cuenta un [plan de uso](/docs/instance-administration#usage-plans) que limita lo que gasta cada mes en la IA de la instancia. El anillo al pie de la columna de iconos muestra entonces lo que queda del límite; su descripción emergente da el porcentaje, y su panel, el porcentaje y el nombre del plan; el importe solo lo ve la administración. El límite se restablece el día 1 de cada mes (UTC). Una vez agotado, la IA de la instancia rechaza tus llamadas hasta entonces. Las llamadas hechas con tu propia clave de API siguen funcionando y nunca cuentan para el plan: **Usar mi propia clave de API**, en el panel del indicador, abre tus ajustes de IA. Un plan sin acceso te deja la IA solo con tu propia clave. Sin plan, no se cuenta nada y no aparece ningún indicador.

### Capacidad de los planes {#plan-capacities}

Estos son los valores predeterminados. Comprueba la página vigente de precios y tu cuenta antes de comprar: los precios configurados en el proceso de compra y las excepciones de cada cuenta pueden variar. El número de invitados no incluye al propietario del proyecto, pero sí a los miembros, los lectores y las invitaciones pendientes; no hay facturación por puesto. El almacenamiento se carga al propietario del proyecto que recibe los archivos. Cuando se transfiere la propiedad, estos límites, el almacenamiento y la IA en segundo plano, como la asignación automática y la revisión de feedback, usan el plan del nuevo propietario.

| Plan | Proyectos | Tickets por proyecto | Invitados por proyecto | Almacenamiento | IA mensual incluida (USD) |
| --- | --- | --- | --- | --- | --- |
| Free | 2 | 300 | 3 | 500 MiB | 0.50 |
| Cloud | Ilimitado | Ilimitado | Ilimitado | 10 GiB | 15 |

Uso y facturación muestra el presupuesto de IA restante y su próximo restablecimiento. **Evolución del presupuesto** dibuja lo que has consumido con una línea continua y, en discontinua, adónde lleva el ritmo actual hasta la renovación; la frase bajo el título dice si vas bien o qué día se agotará el presupuesto. **¿Qué consume tu presupuesto?** reparte el consumo entre **Rutinas**, **Numo**, **Dictado por voz**, **Sugerencias**, **Automatizaciones** y **Seguridad de las pull requests** como porcentaje del presupuesto incluido. **Automatizaciones** también cuenta la correspondencia de columnas de una importación CSV (**Correspondencia de columnas de importación** en el historial de uso) y el desglose de un brief en objetivos y tickets (**Desglose de brief**), a cargo de quien los lanza. **Seguridad de las pull requests** es el [análisis de seguridad](/docs/code-work#security-scan) de tus pull requests, y de las de los proyectos que te pertenecen cuando no se puede usar la IA de quien las creó (**Análisis de seguridad de una pull request** en el historial de uso). Debajo, **Por tipo de tarea** reparte el mismo presupuesto entre **Tareas simples**, **Tareas estándar** y **Tareas complejas**: las tareas más difíciles usan un modelo más potente y consumen más. No nombra ningún modelo, y un tipo que no usaste no aparece. **Uso por día** muestra lo que consumió cada día, por tipo de uso; pasa el cursor sobre un gráfico para leer los valores de un día. **Historial de uso** enumera las acciones del periodo actual y su parte del presupuesto. Numo lee las mismas cifras y la misma previsión cuando le preguntas por tu presupuesto, y te envía un mensaje a la bandeja de entrada, una vez por periodo de uso, cuando el presupuesto va camino de agotarse antes de renovarse.

**Almacenamiento** muestra qué parte del almacenamiento incluido en tu plan usa la cuenta y qué lo ocupa: **Adjuntos de incidencias y objetivos**, **Archivos de las páginas**, **Imágenes en el texto**, **Archivos de Numo**, **Adjuntos de pull requests** e **Incidencias, páginas, comentarios e historial**, es decir, los datos de los proyectos de los que eres propietario. **Abrir la biblioteca** enumera estos archivos y dónde se usa cada uno; allí puedes abrirlos o descargarlos. **Biblioteca**, en el menú de la cuenta, abre la misma lista. Los archivos cuentan por su tamaño almacenado, y los datos se vuelven a medir como máximo cada diez minutos. Cuando el almacenamiento está lleno, minddy rechaza los archivos nuevos hasta que liberes espacio o cambies de plan; puedes seguir escribiendo incidencias, páginas y comentarios.

## Dictar texto y cambios {#voice-dictation}

Usa el micrófono junto a un campo compatible para dictar una incidencia, un objetivo, un comentario, un mensaje de Numo, feedback o una instrucción de rutina. Necesitas permiso para escribir ahí, un micrófono funcional y un navegador compatible con la grabación. Autoriza el micrófono para este sitio en el navegador y el sistema operativo. Usa HTTPS para una instancia remota. En Cloud debe haber presupuesto de IA disponible; las instancias autoalojadas también necesitan proveedores de transcripción y dictado operativos. Las claves personales de voz y los modelos se configuran [más arriba](#ai-keys-and-models).

1. Abre el formulario o la incidencia y elige su micrófono. En una incidencia abierta, Command+Mayús+D en macOS o Ctrl+Mayús+D en otros sistemas inicia o detiene la edición por voz. Se abre una barra de dictado en la parte inferior de la pantalla, como panel en un teléfono, con el temporizador y una onda que sigue tu voz. El resto de la interfaz espera a que termine la grabación.
2. Habla en el idioma de la interfaz, que orienta la transcripción. Para editar una incidencia, indica el cambio claramente, por ejemplo «Pon la prioridad en alta». Elige **Transcribir** (✓), pulsa Command+Intro en macOS o Ctrl+Intro en otros sistemas (Intro también funciona) o repite el atajo y espera a que terminen la transcripción y el procesamiento de Numo. Para desechar la grabación, elige **Descartar grabación** (✕) o pulsa Esc y luego **Descartar**: no se envía nada.
3. Revisa el resultado. Los mensajes de Numo, comentarios e instrucciones de rutina reciben texto editable; revísalo antes de enviarlo o guardarlo. Los formularios de creación reciben campos de borrador que debes confirmar. En el formulario de nueva incidencia con Smart Fill activado, el dictado deja a Smart Fill el título (cuando Smart Fill lo escribe), la prioridad, el esfuerzo, las categorías y el objetivo, salvo que pidas una de esas propiedades, por ejemplo «pon el esfuerzo en M». La edición por voz de una incidencia existente aplica los cambios de inmediato: revisa los campos después y corrige cualquier error con los controles habituales. El dictado no concede permisos adicionales.

### Consumo y límites de grabación {#voice-limits}

El audio se envía al servicio de transcripción configurado y después un modelo de IA puede corregirlo o interpretarlo. La limpieza corrige la puntuación, las muletillas y las autocorrecciones; para insertar las palabras tal como se oyeron, desactiva **Limpiar los dictados** en **Ajustes de la cuenta** > **Preferencias** > **Dictado por voz**, y no se llama a ningún modelo de limpieza para tus dictados. Con o sin limpieza, minddy elimina las frases que los modelos de transcripción inventan ante el silencio, como los créditos de subtítulos o un «Gracias por ver el video» final. El feedback público mantiene su propio procesamiento. En **Vocabulario**, justo debajo, añade hasta 50 nombres y términos que el dictado debe escribir a tu manera; rellena **Se oye como** para sustituir esa palabra en cada dictado, incluso sin limpieza. El consumo sigue las reglas del proveedor y del presupuesto de la cuenta; la grabación y su interpretación pueden generar consumos separados. El feedback público tiene sus propias reglas de disponibilidad y facturación, descritas en la [guía de feedback](/docs/feedback). La demo de la página de inicio tiene un límite independiente y no es una cuota de dictado de la cuenta.

El servicio de transcripción para usuarios conectados acepta hasta 10 MiB de audio y 30 solicitudes por cuenta y hora. El grabador compartido se detiene a los 20 minutos como precaución. Usa grabaciones cortas para revisar cada resultado. Conserva el texto existente hasta verificarlo; el grabador no es una copia de seguridad de audio.

### Recuperarse de un dictado fallido {#voice-recovery}

Si se deniega el acceso, activa el permiso de micrófono del sitio y el del navegador o la app de escritorio en el sistema operativo. Si no se encuentra ningún dispositivo, conecta o selecciona un micrófono; si está ocupado, cierra la aplicación que lo usa. Si la grabación no es compatible, usa un navegador compatible o escribe el texto.

Si hay silencio o el resultado está vacío, comprueba el dispositivo de entrada y graba una toma corta y audible. Divide las grabaciones demasiado grandes. El mensaje de límite de solicitudes indica cuánto esperar; espera antes de reintentar. Ante fallos de presupuesto o proveedor, revisa el consumo de IA, las asignaciones de voz y la configuración de la instancia. Si falla la corrección pero se devuelve texto reconocido, revísalo y edítalo. Antes de repetir una edición fallida, revisa los campos actuales para evitar aplicar el mismo cambio dos veces.