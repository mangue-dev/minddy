---
{
  "id": "ai-settings-and-usage",
  "locale": "pt-BR",
  "title": "Configurações e uso de IA",
  "shareHighlights": [
    {
      "text": "Configurações",
      "tone": "peach",
      "icon": "model"
    },
    {
      "text": "uso de IA",
      "tone": "sky",
      "icon": "chart"
    }
  ],
  "summary": "Configure suas chaves pessoais de IA e os modelos padrão, dite texto e entenda como os planos do minddy Cloud limitam e contabilizam o uso de IA.",
  "topic": "Conta e aplicativos",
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
    "fact": "agent:claude-code (MIN-1431: the plans on the web and in the mobile apps; checked against lib/code-agent/use-machine-usage.ts, lib/server/code-sessions/usage.ts and components/billing/code-cli-usage.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: a line and a switch per account of a coding agent; checked against lib/code-agent/use-cli-usage.ts and components/billing/code-cli-usage.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1401: when the coding agents' plans refresh; checked against lib/code-agent/use-cli-usage.ts and components/usage-indicator.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the Pull request security share of the budget; checked against lib/ai-features.ts and lib/server/agent/pr-security-payer.ts; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1394: storage included in the plans, 500 MiB on Free and 10 GiB on Cloud; checked against lib/billing-plans.ts and supabase/migrations/20270109200275_smaller_storage_quotas.sql; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: Home without AI and the Inbox message about the budget; checked against app/(app)/home/page.tsx and lib/server/usage-forecast-note.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: translated from English revision 51; see the English fact for sources); agent:claude-code (December UI refinements: the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/settings-sections.ts and lib/server/decisions and messages/pt-BR.json); agent:claude-code (MIN-1234: an app default outside the catalog is no longer an option of the model list; checked against components/agent/model-combobox.tsx, components/settings/llm-model-picker.tsx, components/settings/account-ai-keys-section.tsx and messages/en.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1212: #coding-agent-usage names Coding agents on your other computers, the plans each other computer of the account last reported, checked against components/billing/code-cli-usage.tsx, app/(app)/billing/page.tsx and messages/*.json; covered by components/billing/code-machines-usage.test.tsx; not checked in the running app; no figure shows this section, none recaptured); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1205: #coding-agent-usage added for the coding agents' plans shown on Usage & billing and in the usage popover of the desktop app, checked against components/billing/code-cli-usage.tsx, lib/code-agent/use-cli-usage.ts, lib/code-agent/usage.ts, lib/code-agent/engine/session-manager.ts and messages/*.json; Claude Code's get_usage and Codex's account/rateLimits/read read live on the author's computer; covered by unit tests; not checked in the running desktop app; no figure shows this section, none recaptured); agent:claude-code (MIN-1182, MIN-1183 follow-up: #ai-keys-and-models says the instance AI is offered only for the kinds its providers run, a new key takes the kinds the instance AI does not run, and an instance AI without OpenRouter leaves Decision model to an own OpenRouter key; checked against lib/server/ai-routes.ts, lib/server/decisions/engine.ts and components/settings/account-ai-keys-section.tsx; covered by lib/server/ai-routes.test.ts, lib/server/decisions/engine.test.ts and components/settings/account-ai-keys-section.test.tsx; no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #instance-usage-plan added for a self-hosted account capped by a usage plan, #without-ai and #consumption updated, checked against components/usage-indicator.tsx, app/api/billing/usage/route.ts, lib/server/usage.ts, lib/server/ai-availability.ts and messages/*.json; covered by unit and route tests; no figure shows the indicator; existing figures kept, not recaptured); agent:claude-code (MIN-852: Instance AI shown for any provider the administrator shares, and its cost paid to its providers, checked against lib/managed-services.ts and lib/server/instance-ai-credentials.ts; no figure recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-946: Billing usage paragraph (budget forecast, Daily usage chart, hover values, Numo's warning), source audit against the change; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954: Numo Conversations paragraph and the ai-keys-and-models-workflow diagram's third step and caption, source audit against lib/server/assistant/model-preferences.ts, app/api/account/numo-preferences/route.ts and components/settings/account-ai-keys-section.tsx; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-954 model roles: usages and language-model paragraphs of #ai-keys-and-models and the ai-keys-and-models-workflow diagram, source audit against components/settings/account-ai-keys-section.tsx, lib/server/ai-routes.ts and lib/server/ai-runtime.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (MIN-980: Decisions paragraph of #ai-keys-and-models, source audit against components/settings/account-ai-keys-section.tsx, lib/server/decisions/engine.ts and app/api/account/ai-decisions/route.ts; no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-979: one sentence in #ai-keys-and-models on model lists limited to callable models and the save-time check of a key's embedding and speech-to-text models, source audit against lib/server/agent/models-catalog.ts, lib/byok-model-catalog.ts and app/api/account/ai-keys/route.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-996: #models paragraph on retired local providers, source audit against components/settings/byok-connect-panel.tsx, app/api/account/ai-keys/route.ts and lib/agent-providers.ts; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1001: sentence on Smart Fill and the decision model in the Decisions row, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: plan defaults checked against lib/billing-plans.ts and stated for 0.40.0; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1021: web search clause in #ai-keys-and-models, source audit against lib/server/web-search.ts; no browser walkthrough; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-998: #models paragraph after the schema cleanup that deletes saved local endpoints, source audit against supabase/migrations/20270109200133_drop_local_ai_keys_and_enabled_surfaces.sql and components/settings/byok-connect-panel.tsx; no browser walkthrough; no figure shows the provider list; existing figures kept, not recaptured); agent:claude-code (MIN-1015: one sentence in #plans-and-ai-usage on Stripe selling paid plans as merchant of record, tax added at checkout and receipts, source audit against lib/server/stripe.ts and Stripe's Managed Payments documentation; not checked against a sandbox purchase; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-1040: #plans-and-ai-usage and the #plan-capacities table now describe the two plans, Free and Cloud, and no longer say that models differ by plan, source audit against lib/billing-plans.ts; no browser walkthrough; no figure shows the plan cards; existing figures kept, not recaptured); agent:claude-code (MIN-1045: Storage paragraph in #plan-capacities, source audit against components/billing/storage-section.tsx, lib/server/storage-usage.ts and supabase/migrations/20270109200142_storage_usage_breakdown.sql; no browser walkthrough; no figure shows this section; existing figures kept, not recaptured); agent:claude-code (MIN-1039: one sentence in #plans-and-ai-usage on the welcome dialog shown on return from checkout, source audit against components/billing/checkout-success-dialog.tsx and app/(app)/billing/page.tsx; checked in the running app with ?billing=success, not a sandbox purchase; no figure shows this dialog; existing figures kept, not recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta; corrections applied: the plan capacity reference names minddy 0.45.0, and the Library entry of the account menu (MIN-1044) is documented, checked against components/app-sidebar.tsx, components/mobile-account.tsx and messages/*.json; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: minddy Cloud and OpenRouter default sentences in #ai-keys-and-models and the By task type split of the usage page, source audit against lib/server/ai-runtime.ts and components/billing/usage-tier-breakdown.tsx; no figure shows these; existing figures kept, not recaptured); agent:claude-code (MIN-1097 tiers: #ai-keys-and-models language model rows (three task difficulties with model and reasoning on a personal key, the administrator's provider level before the instance's, decisions on a language model use the Simple tasks model) and the ai-keys-and-models-workflow diagram's third step and caption, source audit against components/settings/account-ai-keys-section.tsx, lib/server/assistant/model-preferences.ts, lib/server/assistant/conversation-config.ts and lib/server/decisions/llm.ts; diagram SVG fallback updated in every locale; no browser walkthrough); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-851: features hidden without AI for the account, checked against lib/use-ai-availability.ts, lib/server/ai-availability.ts, lib/settings-sections.ts and the Home notice; not checked in the running app; no figure recaptured); agent:claude-code (MIN-860: the shared provider is minddy Cloud on minddy Cloud and the Instance AI on a self-hosted instance whose administrator set OPENROUTER_API_KEY, with none otherwise; #ai-keys-and-models, #without-ai, #consumption and the ai-keys-and-models-workflow caption and first and third items, source audit against lib/managed-services.ts, lib/server/ai-routes.ts, lib/server/platform-api-key.ts, lib/server/ai-availability.ts, components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx and messages/*.json; diagram SVG fallback updated in every locale; not checked in the running app; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-862: #ai-keys-and-models sentences on the empty state of Connected providers and the hidden Models group on a self-hosted instance without a shared provider or a confirmed key, and on No provider / Choose a provider, source audit against components/settings/account-ai-keys-section.tsx, components/settings/byok-connect-panel.tsx, lib/server/ai-routes.ts and messages/*.json; not checked in the running app; no figure recaptured); agent:claude-code (MIN-1168: #without-ai describes Home without AI (assigned issues, current cycle, unread notifications, recent projects, the no-project call) and the one-line AI notice, checked against components/home/home-without-ai.tsx, components/home/home-ai-setup-notice.tsx, app/api/me/summary/route.ts and messages/*.json; covered by component tests and a rendered preview with sample data; no browser walkthrough on an instance; no figure shows Home without AI, none recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1431 passage translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1401 passage translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1394 changed passage written from the English source; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1212 other computers' plans sentence translated from en revision 47, labels taken from messages/pt-BR.json, informal register; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1205 coding agents' plans passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1182 and MIN-1183 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-946 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-996 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1001 Smart Fill decision passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1021 web search clause translated from en in the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-998 local-provider passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1015 sentence translated from en in the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1040 plan passages translated from en with the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1045 Storage paragraph translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1039 sentence translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1061 changed sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-851 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-862 sentences with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1168 Home without AI passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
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
    "Configurar chaves pessoais de IA e modelos",
    "Entender os planos Cloud e o consumo de IA",
    "Entender planos Cloud e consumo de IA"
  ],
  "figures": [
    {
      "id": "ai-keys-and-models-workflow",
      "kind": "diagram",
      "src": "/documentation/pt-BR/ai-providers-and-numo-defaults-flow.svg",
      "alt": "Provedores conectados, um provedor por tipo de modelo e o modelo de linguagem são ajustes separados.",
      "caption": "Cada tipo de modelo passa pelo minddy Cloud, pela IA da instância ou por um provedor conectado. No minddy Cloud e na IA da instância, a instância define os modelos de linguagem; com uma chave pessoal, os três modelos, um por dificuldade de tarefa, são salvos por provedor e as conversas os seguem.",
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
        "title": "Provedores, usos e Numo",
        "items": [
          {
            "title": "Provedores conectados",
            "detail": "Suas chaves de API, ao lado do minddy Cloud ou da IA da instância, quando ela existe."
          },
          {
            "title": "Um provedor por tipo de modelo",
            "detail": "Modelo de linguagem, embeddings e voz para texto escolhem cada um o seu."
          },
          {
            "title": "Provedor e modelo do Numo",
            "detail": "O minddy Cloud ou a IA da instância segue a instância. Uma chave pessoal escolhe seus modelos."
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

As configurações de IA da conta definem chaves pessoais, escopos e modelos padrão. Confira o roteamento dos modelos antes de iniciar o trabalho. No Cloud, use a área de faturamento para distinguir uso incluído, chamadas com chaves pessoais e limites de rotinas. Em instâncias auto-hospedadas, disponibilidade e custos dependem da configuração da instância.

A seção **IA do minddy** das configurações de IA da conta configura os provedores de API usados pelas conversas do Numo, rotinas, automações, voz e feedback. Os agentes de código que você mesmo executa, conectados pelo MCP do minddy, usam a própria assinatura ou conta de API e não consomem o uso de IA do minddy.

## Configurar chaves pessoais de IA e modelos {#ai-keys-and-models}

Nos ajustes de IA da conta, **Provedores conectados** lista o provedor compartilhado da sua instância, quando ela tem um, e os provedores de API que você conectou. No minddy Cloud, o provedor compartilhado é o **minddy Cloud**, incluído no seu plano. Em uma instância self-hosted, é a **IA da instância**, marcada como **Fornecida pelo seu administrador**, quando o administrador compartilha um ou mais provedores com todas as contas ([compartilhar uma IA da instância](/docs/instance-configuration#instance-ai)); ela não exige nenhuma chave sua. Uma instância self-hosted sem ela não tem provedor compartilhado: adicione sua própria chave para usar a IA. Enquanto nenhuma chave estiver confirmada, **Provedores conectados** informa que nenhum provedor de IA está conectado, acima de **Adicionar provedor**, e **Modelos** fica oculto. Escolha **Adicionar provedor**, selecione um provedor, informe a chave de API e a URL base, se exigida, e salve. Você pode conectar vários provedores; adicionar um não remove os outros nem muda o que seus usos utilizam. Nunca cole uma chave em uma conversa ou captura de tela.

Abaixo, **Modelos** escolhe um provedor para cada tipo de modelo: **Modelo de linguagem** para o Numo e todos os recursos de IA que leem ou escrevem texto, **Embeddings** para a busca pelo sentido e os tickets e feedbacks relacionados, e **Voz para texto** para o ditado. Cada um escolhe o provedor compartilhado ou um provedor conectado capaz de atendê-lo: embeddings e voz para texto exigem um provedor com esses modelos. A IA da instância só é oferecida para os tipos que os provedores dela executam. Só com a Anthropic, por exemplo, ela não executa nem embeddings nem voz para texto: esses tipos avisam que a IA da instância não os oferece e mostram os seus provedores conectados que oferecem. Nenhum recurso tem provedor ou modelo próprios; a busca na web usa a sua chave com Anthropic, OpenAI ou OpenRouter, e fica no provedor compartilhado com qualquer outro provedor. Quando **Embeddings** ou **Voz para texto** usa uma das suas chaves, o modelo dele aparece sob o provedor: mantenha o modelo pré-selecionado do provedor ou escolha outro. As listas mostram só os modelos que o minddy consegue chamar nesse provedor, e um modelo de outro tipo é recusado ao salvar. As escolhas valem na hora. Um provedor recém-conectado atende cada tipo que ainda não tem provedor, numa instância sem provedor compartilhado ou para um tipo que a IA da instância não executa. Um tipo que nenhum dos seus provedores consegue atender mostra **Nenhum provedor**, e um tipo sem provedor escolhido pede que você escolha um em **Escolha um provedor**.

Para **Modelo de linguagem**, escolha o provedor. No provedor compartilhado, **minddy Cloud** ou **IA da instância**, ele usa os modelos e os níveis de raciocínio definidos pela administração da instância, então nenhum modelo é oferecido aqui. Cada tarefa usa o modelo definido para a sua dificuldade, e cada pedido ao Numo é classificado como simples, padrão ou complexo antes de rodar. Com uma das suas chaves, seguem três linhas: **Tarefas simples**, **Tarefas padrão** e **Tarefas complexas**. Cada uma mostra um botão com o seu modelo e o seu nível de raciocínio. Ele abre um painel em que você escolhe um modelo desse provedor, ajusta o controle deslizante **Raciocínio** ou escolhe **Usar o modelo e o raciocínio padrão**. Cada tarefa de texto usa o modelo da sua dificuldade, e cada pedido ao Numo é classificado da mesma forma e depois roda no modelo dessa dificuldade, com o seu nível de raciocínio. O seletor mostra o modelo padrão do app pelo próprio nome, marcado enquanto você o segue; escolhê-lo mantém a linha seguindo o padrão do app, então mudanças posteriores nesse padrão continuam valendo. O padrão do app é o modelo que a administração definiu para essa dificuldade e esse provedor; com uma chave do OpenRouter, é o modelo da instância para essa dificuldade. Quando esse modelo não está no catálogo, a lista não o oferece: **Usar o modelo e o raciocínio padrão** volta a ele. Os modelos e os níveis de raciocínio são salvos para a sua conta e separadamente para cada provedor, entre recarregamentos e novas sessões; ao escolher outro provedor, as três linhas dele começam nos padrões. Enquanto você não escolhe um nível, vale o que a administração definiu para esse provedor e essa dificuldade ou, na falta dele, o nível de raciocínio da instância para essa dificuldade. Se você escolher outro modelo, seu nível é mantido e passa para o nível mais próximo que esse modelo oferece. **Embeddings**, **Voz para texto** e **Decisões** não têm nível de raciocínio. O campo de composição do Numo não tem controle de modelo: as conversas seguem estas configurações. Turnos já admitidos mantêm o provedor e o modelo fixados. Um modelo salvo que fica indisponível é recusado: escolha outro modelo ou o modelo padrão do app. A exportação e a importação da conta incluem essas preferências de modelo e de raciocínio, sem as credenciais dos provedores.

**Decisões** escolhe o que responde ao Smart Fill, à atribuição automática, às relações, à análise de eventos e à revisão de feedback. A primeira lista escolhe o tipo de modelo: **Modelo de decisão**, que recorre ao modelo de linguagem quando está em dúvida, ou **Modelo de linguagem**, que as responde com o modelo de **Tarefas simples**. Com um modelo de decisão, o Smart Fill continua preenchendo as propriedades com o modelo de linguagem. O tipo usado pela instância aparece como padrão; escolhê-lo volta a seguir o administrador. Uma IA da instância sem OpenRouter não tem modelo de decisão: o tipo da instância passa a ser **Modelo de linguagem**, e **Modelo de decisão** só é oferecido com a sua própria chave do OpenRouter. Sem ela, o tipo aparece como texto simples. A segunda lista escolhe o provedor: um modelo de decisão precisa do provedor compartilhado ou de uma chave do OpenRouter, o único provedor com modelos de decisão, enquanto um modelo de linguagem aceita qualquer provedor conectado que sirva texto. A lista só oferece os provedores que podem responder e vira texto simples quando só um pode. Enquanto você não escolher, as decisões usam o provedor do seu modelo de linguagem se ele puder respondê-las e, se não, o provedor compartilhado. Em uma das suas chaves, uma terceira lista escolhe o modelo dela: um dos modelos de decisão dela ou qualquer modelo de linguagem. Mudar o tipo ou o provedor volta o modelo ao padrão do provedor.

Enquanto o minddy não consegue contatar o provedor de uma chave para confirmá-la, as chamadas ficam no provedor compartilhado; em uma instância sem um, a chave não é usada até o provedor responder. Seu provedor cobra as chamadas feitas com a chave dele, e o minddy não as registra. Chaves pessoais validadas e trabalho financiado pelo minddy seguem as [regras de orçamento abaixo](#consumption).

![Provedores conectados, um provedor por tipo de modelo e o modelo de linguagem são ajustes separados.](/documentation/pt-BR/ai-providers-and-numo-defaults-flow.svg)

### Sem IA {#without-ai}

A IA é decidida para cada conta. No minddy Cloud, seu plano a inclui. Em uma instância self-hosted com uma IA da instância, todas as contas a têm, exceto as que o administrador coloca em um [plano de uso](#instance-usage-plan) sem acesso. Em outra instância, sua conta tem IA assim que um provedor que você conectou, com uma chave confirmada, executa o **Modelo de linguagem** em **Modelos**; o ditado também precisa de **Voz para texto**.

Sem IA, o minddy oculta seus recursos de IA em vez de mostrá-los desativados: o Numo e seu painel, o Smart Fill, a atribuição automática, as **Rotinas**, o ditado e a revisão e a tradução dos feedbacks. As abas **Smart Fill** e **Numo** das configurações da sua conta, e a aba **Smart Fill** das configurações do projeto, também ficam ocultas. Nenhum modelo de IA é chamado para sua conta, nem em segundo plano: suas rotinas não são executadas, o Numo em segundo plano fica inativo e mencionar o Numo em um comentário não recebe resposta. As importações associam suas colunas sem IA. A **Página inicial** continua mostrando [seu trabalho em andamento](/docs/navigation#home), que não usa nenhum modelo, com uma linha para **Adicionar uma chave**; em uma instância auto-hospedada, a de um administrador também oferece compartilhar uma IA com todas as contas. Adicionar uma chave traz esses recursos de volta só para sua conta.

### Modelos locais {#models}

O minddy chama os modelos de IA pelo próprio servidor, então não consegue usar um modelo executado no seu computador. Provedores locais, como o Ollama ou um endpoint local compatível com OpenAI, não são compatíveis, e **Adicionar provedor** não os oferece. Um endpoint local salvo em uma versão anterior foi removido de **Provedores conectados**. Para usar sua própria chave, conecte um provedor que o minddy consiga acessar pela internet.


## Entender os planos Cloud e o consumo de IA {#plans-and-ai-usage}

O minddy Cloud oferece dois planos, Free e Cloud. Ambos incluem MCP, conversas do Numo, ações contextuais e rotinas. A capacidade, o uso de IA incluído e o armazenamento variam. Abra Uso e faturamento para consultar seu saldo e consumo atuais e compare a página pública de preços antes de escolher um plano; os valores publicados ali são a referência atual.

Use a opção de contratação ou de gerenciamento de assinatura oferecida à sua conta. A Stripe vende o plano Cloud com a marca Link. O preço indicado já inclui os impostos, e a Stripe envia o recibo por e-mail. Confira o valor, o período de cobrança e a confirmação do provedor antes de aceitar. Após o pagamento, o minddy volta para **Uso e faturamento** e mostra **Sua assinatura Cloud está ativa**; **Continuar** fecha a mensagem. Uma mudança de plano bem-sucedida deve aparecer na cobrança da conta; verifique esse estado, em vez de tratar o fechamento da janela de pagamento como uma prova.

### Consumo do orçamento {#consumption}

O uso de IA incluído cobre o raciocínio e as chamadas de ferramentas do Numo, rotinas, automações, ditado de voz e processamento de feedback. O limite mensal de IA incluída se aplica ao trabalho financiado pelo minddy. O teto por execução de uma rotina é um limite separado que pode pausar essa execução; o trabalho concluído continua na conversa. Esses limites não autorizam cobranças automáticas por excedentes. Confira o cartão de limite e a data de redefinição do orçamento quando estiver disponível.

As chaves pessoais compatíveis fazem o provedor cobrar as chamadas aos modelos, em vez de consumir o uso de IA incluído. Famílias ou usos não associados cujas chamadas são financiadas pelo minddy continuam sujeitos à sua franquia minddy. O administrador paga os provedores que a IA da instância usa; por padrão ela não tem orçamento por conta, a menos que o administrador defina um [plano de uso](#instance-usage-plan). O self-hosting tem custos de infraestrutura e de provedores opcionais definidos pela instalação; executar o mesmo núcleo não o transforma em uma assinatura Cloud.

### Planos dos seus agentes de código {#coding-agent-usage}

No app de desktop do minddy, **Uso e faturamento** também mostra quanto do plano os agentes de código conectados no seu computador já usaram: a sessão atual e a semana do Claude Code, as janelas do Codex. Um agente com [várias contas](/docs/code-agent#code-agent-accounts) tem uma linha para cada uma. Cada agente informa esses números por conta própria; eles se atualizam a cada minuto enquanto a janela do minddy está visível, e depois de cada turno de uma conversa de código, então o popover de uso da coluna de ícones abre com números atuais. Não são uso de IA do minddy e não contam no seu orçamento. **Agentes de código** se ajusta por dispositivo: o interruptor dele oculta a seção, e o interruptor ao lado de um agente ou de uma conta o oculta, na página e no popover. Um agente conectado com uma chave de API não tem plano para mostrar.

No navegador e nos apps móveis, esses números vêm dos seus computadores online: os que estão com o app de desktop aberto e os [computadores que você adicionou](/docs/code-runner), a partir do minddy-runner 0.60.3. Eles mudam depois de cada turno, e a cada minuto enquanto você os olha. Quando vários computadores informam planos, cada plano indica o computador dele, e uma assinatura conectada em dois deles aparece uma vez só. Só você os vê, mesmo em um computador que você compartilha. Os apps móveis os mostram no popover de uso.

### Plano de uso de uma instância self-hosted {#instance-usage-plan}

Em uma instância self-hosted, o administrador pode dar à sua conta um [plano de uso](/docs/instance-administration#usage-plans) que limita o que ela gasta com a IA da instância a cada mês. O anel na parte inferior da coluna de ícones mostra então o que resta do limite; a dica dele mostra a porcentagem, e o painel, a porcentagem e o nome do plano; só o administrador vê o valor. O limite renova no dia 1º de cada mês (UTC). Quando ele acaba, a IA da instância recusa suas chamadas até lá. As chamadas feitas com sua própria chave de API continuam funcionando e nunca contam para o plano: **Usar minha própria chave de API**, no painel do indicador, abre suas configurações de IA. Um plano sem acesso deixa a IA para você só com sua própria chave. Sem plano, nada é contado e nenhum indicador aparece.

### Capacidades dos planos {#plan-capacities}

Estes são os valores padrão. Confira a página de preços e a conta reais antes de comprar: os preços configurados no pagamento e as exceções da conta podem ser diferentes. A contagem de convidados exclui o proprietário do projeto e inclui membros, leitores e convites pendentes; não há cobrança por assento. O armazenamento é contabilizado para o proprietário do projeto que recebe os arquivos. Quando a propriedade é transferida, esses limites, o armazenamento e a IA em segundo plano, como a atribuição automática e a análise de feedback, passam a usar o plano do novo proprietário.

| Plano | Projetos | Tickets por projeto | Convidados por projeto | Armazenamento | IA mensal incluída (USD) |
| --- | --- | --- | --- | --- | --- |
| Free | 2 | 300 | 3 | 500 MiB | 0.50 |
| Cloud | Ilimitados | Ilimitadas | Ilimitados | 10 GiB | 15 |

Uso e faturamento mostra o orçamento de IA restante e sua próxima redefinição. **Evolução do orçamento** traça o que você já consumiu em linha contínua e, tracejado, aonde o ritmo atual leva até a renovação; a frase abaixo do título diz se você está no caminho certo ou em que dia o orçamento vai acabar. **O que consome seu orçamento?** divide o consumo entre **Rotinas**, **Numo**, **Ditado por voz**, **Feedback**, **Automações** e **Segurança dos pull requests** como percentual do orçamento incluído. **Automações** também conta a correspondência de colunas de uma importação CSV (**Correspondência de colunas na importação** no histórico de uso) e a divisão de um brief em objetivos e tickets (**Divisão do brief**), cobradas de quem os executa. **Segurança dos pull requests** é a [análise de segurança](/docs/code-work#security-scan) dos seus pull requests, e dos projetos que pertencem a você quando não dá para usar a IA do autor (**Análise de segurança de um pull request** no histórico de uso). Abaixo, **Por tipo de tarefa** divide o mesmo orçamento entre **Tarefas simples**, **Tarefas padrão** e **Tarefas complexas**: tarefas mais difíceis rodam num modelo mais forte e consomem mais. Nenhum modelo é citado, e um tipo que você não usou não aparece. **Uso por dia** mostra o que cada dia consumiu, por tipo de uso; passe o cursor sobre um gráfico para ler os valores de um dia. **Histórico de uso** lista as ações do período atual e sua parcela do orçamento. O Numo lê os mesmos números e a mesma previsão quando você pergunta sobre seu orçamento, e envia uma mensagem para a sua caixa de entrada, uma vez por período de uso, quando o orçamento está a caminho de acabar antes da renovação.

**Armazenamento** mostra quanto do armazenamento incluído no seu plano a conta usa e o que o ocupa: **Anexos de tickets e objetivos**, **Arquivos das páginas**, **Imagens no texto**, **Arquivos do Numo**, **Anexos de pull requests** e **Tickets, páginas, comentários e histórico**, ou seja, os dados dos projetos dos quais você é proprietário. **Abrir a biblioteca** lista esses arquivos e onde cada um é usado; lá você pode abri-los ou baixá-los. **Biblioteca**, no menu da conta, abre a mesma lista. Os arquivos contam pelo tamanho armazenado, e os dados são medidos de novo no máximo a cada dez minutos. Quando o armazenamento está cheio, o minddy recusa novos arquivos até você liberar espaço ou mudar de plano; você ainda pode escrever tickets, páginas e comentários.

## Ditar texto e alterações {#voice-dictation}

Use o microfone ao lado de um campo compatível para ditar um ticket, um objetivo, um comentário, uma mensagem do Numo, um feedback ou uma instrução de rotina. Você precisa de permissão para escrever ali, um microfone funcionando e um navegador compatível com gravação. Permita o acesso ao microfone para o site no navegador e no sistema operacional. Use HTTPS para uma instância remota. No Cloud, deve haver orçamento de IA disponível; instâncias self-hosted também precisam de provedores de transcrição e ditado funcionando. As chaves pessoais de voz e os modelos são configurados [acima](#ai-keys-and-models).

1. Abra o formulário ou o ticket desejado e selecione seu microfone. Em um ticket aberto, Command+Shift+D no macOS ou Ctrl+Shift+D nos outros sistemas inicia ou encerra a edição por voz. Uma barra de ditado se abre na parte inferior da tela, como painel em um celular, com o cronômetro e uma onda que acompanha sua voz. O restante da interface aguarda o fim da gravação.
2. Fale no idioma da interface, que orienta a transcrição. Para editar um ticket, indique a alteração com clareza, por exemplo “Defina a prioridade como alta”. Escolha **Transcrever** (✓), pressione Command+Enter no macOS ou Ctrl+Enter nos outros sistemas (Enter também funciona) ou repita o atalho e espere a transcrição e o processamento do Numo terminarem. Para descartar a gravação, escolha **Descartar gravação** (✕) ou pressione Esc e depois **Descartar**: nada é enviado.
3. Confira o resultado. Mensagens do Numo, comentários e instruções de rotina recebem texto editável; revise antes de enviar ou salvar. Formulários de criação recebem campos de rascunho que ainda precisam de confirmação. No formulário de novo ticket com o Smart Fill ativado, o ditado deixa para o Smart Fill o título (quando o Smart Fill o escreve), a prioridade, o esforço, as categorias e o objetivo, a menos que você peça uma dessas propriedades, por exemplo “coloque o esforço em M”. A edição por voz de um ticket existente aplica as alterações imediatamente: confira os campos depois e corrija erros pelos controles habituais. O ditado não concede permissões adicionais.

### Consumo e limites de gravação {#voice-limits}

O áudio é enviado ao serviço de transcrição configurado e depois pode ser revisado ou interpretado por um modelo de IA. A limpeza corrige pontuação, vícios de linguagem e autocorreções; para inserir as palavras exatamente como foram ouvidas, desative **Limpar ditados** em **Configurações da conta** > **Preferências** > **Ditado por voz**, e nenhum modelo de limpeza é chamado para seus ditados. Com ou sem limpeza, o minddy remove as frases que os modelos de transcrição inventam diante do silêncio, como créditos de legendas ou um “Obrigado por assistir” no final. O feedback público mantém seu próprio processamento. Em **Vocabulário**, logo abaixo, adicione até 50 nomes e termos que o ditado deve escrever do seu jeito; preencha **Ouvido como** para substituir essa palavra em todo ditado, mesmo sem limpeza. O consumo segue as regras do provedor e do orçamento da conta; a gravação e sua interpretação podem gerar consumos separados. O feedback público tem regras próprias de disponibilidade e cobrança, descritas no [guia de feedback](/docs/feedback). A demonstração da página inicial tem um limite separado e não representa uma cota de ditado da conta.

O serviço de transcrição para usuários conectados aceita até 10 MiB de áudio e 30 solicitações por conta por hora. O gravador compartilhado para após 20 minutos como precaução. Prefira gravações curtas para conferir cada resultado. Mantenha o texto existente até verificá-lo; o gravador não é um backup de áudio.

### Retomar após uma falha {#voice-recovery}

Se o acesso for negado, habilite o microfone para o site e para o navegador ou app desktop no sistema operacional. Se nenhum dispositivo for encontrado, conecte ou selecione um microfone; se estiver ocupado, feche o aplicativo que o utiliza. Se a gravação não for compatível, use um navegador compatível ou digite o texto.

Em caso de silêncio ou resultado vazio, confira o dispositivo de entrada e faça uma gravação curta e audível. Divida gravações grandes demais. A mensagem de limite de solicitações informa quanto esperar; aguarde antes de tentar novamente. Para falhas de orçamento ou provedor, confira o consumo de IA, as atribuições de voz e a configuração da instância. Se a revisão falhar, mas a transcrição for devolvida, revise e edite esse texto. Antes de repetir uma edição que falhou, confira os campos atuais para evitar aplicar a mesma alteração duas vezes.