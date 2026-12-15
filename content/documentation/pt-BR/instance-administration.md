---
{
  "id": "instance-administration",
  "locale": "pt-BR",
  "title": "Administração da instância",
  "summary": "Administre uma instância do minddy: acesso de administrador com MFA, suporte às contas, acompanhamento de custos, modelos de IA e estado da instância, backup, reinício e variáveis da instância.",
  "topic": "Operar uma instância",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H16"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 39,
  "sourceRevision": 39,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-15",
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
      "components/admin/admin-variables-dashboard.tsx",
      "lib/server/recommended-models-remote.ts",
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
      "lib/server/push/instance-vapid.ts",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts"
    ]
  },
  "review": {
    "revision": 39,
    "fact": "agent:claude-code (MIN-1178 lot: translated from English revision 39; see the English fact for sources); agent:claude-code (MIN-1160: #instance-health, the Server image row of the local instance's Updates section, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/view.ts, desktop/src/local-backend.ts and messages/*.json; covered by unit tests, no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-1159: instance-administration-instance recaptured on 2026-12-13 in the six locales from a disposable local self-hosted instance (pnpm self-host:local --instance, MINDDY_CONFIG_OVERRIDES=1, an administrator with two-factor authentication, a sample Resend key saved in the tab), framed on the Instance variables section; en, fr and de inspected; alt rewritten without the OpenRouter key, which moved to AI > Providers; article text unchanged); agent:claude-code (MIN-856: #push added for the Push notifications section of the Instance tab, written from components/admin/admin-push-section.tsx, app/api/admin/push/route.ts, lib/server/push/instance-vapid.ts and lib/web-push-config.ts, quoted labels checked against messages/*.json; covered by route and unit tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #usage-plans added for the usage plans of a self-hosted instance, #accounts usage plan row, #costs usage plan filter and the per-account limit sentence, #numo usage plan tools, checked against components/admin/admin-usage-plans.tsx, components/admin/admin-costs-dashboard.tsx, components/admin/admin-accounts-dashboard.tsx, lib/server/instance-usage-plans.ts, lib/server/usage.ts, lib/server/assistant/admin-tools.ts and messages/*.json; covered by unit and route tests; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-852: #panels tab renamed AI; new #ai-providers section (providers of account AI settings, key check, unconfirmed keys, second factor, notification, encrypted storage, file key); #costs provider filter, Top providers ranking, computed and unknown-cost notes and CSV columns; #models Provider row per kind of model, kinds no provider offers, removed provider and decision model on OpenRouter only; #models-file provider fields; #instance-variables without the AI keys; #decision-model and #smart-fill-relations under AI; checked against components/admin/admin-ai-providers.tsx, components/settings/provider-credentials-panel.tsx, app/api/admin/ai-providers/route.ts, components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts, components/admin/admin-models-rows.tsx, components/admin/admin-models-shared.tsx, lib/ai-model-config-file.ts, lib/admin-tabs.ts and messages/*.json; not checked in a browser on a self-hosted instance; instance-administration-flow and instance-administration-models recaptured on 2026-12-13 in the six locales from a local candidate against the preview capture admin (Cloud edition, so no Providers card), en and fr inspected; instance-administration-instance not recaptured and still shows the former OpenRouter key row); agent:claude-code (MIN-854: #git added for the Git section of the Instance tab, written from components/admin/admin-git-section.tsx, app/api/admin/git/route.ts and components/git/git-availability.tsx, quoted labels checked against messages/*.json; covered by component tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-853: #instance-health moves the version to the new Updates section with Update available, the Update operation and the local instance's update check, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/ and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-865: Scheduled jobs paragraph, checked against components/admin/admin-instance-status.tsx, lib/server/scheduled-job-runs.ts and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-1076: added the CSV export sentence to Costs, checked against components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts and messages/*.json; not checked in the running app; figures show other tabs and were not recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-928: event screening added to the Assistant category of Models, checked against lib/ai-model-config.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-929: Background turns per day added to the Assistant card of Models, checked against lib/ai-model-config.ts and lib/ai-model-config-file.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-930: home summary added to the Assistant category of Models, checked against lib/ai-model-config.ts); agent:claude-code (MIN-954: sentence on Numo's model on minddy Cloud in #models, source audit against lib/server/assistant/conversation-config.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954 model roles: #models, #models-file, #decision-model and #smart-fill-relations rewritten for one model per role, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot still shows the former category cards and needs a recapture); agent:claude-code (MIN-954: recommended models and routing shortcuts removed from #models and #models-file, checked against components/admin/admin-models-dashboard.tsx and lib/ai-model-config-file.ts); agent:claude-code (MIN-980: decision engine switch in #decision-model, per-member decision model and the models file's decision engine in #models-file, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot does not show the new switch and was not recaptured); agent:claude-code (MIN-1001: Smart Fill leaves the decision model out of #decision-model, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: Models figure text rewritten for one card per kind of model, checked against components/admin/admin-models-dashboard.tsx; 2 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (Accounts tab reworded, mirrored from en revision 23: article text unchanged, labels checked against messages/pt-BR.json; instance-administration-flow recaptured in pt-BR and reviewed; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: #models, #costs and #models-file rewritten for one language model per task difficulty, Numo request sorting and the Model routing card, source audit against lib/ai-router.ts, lib/server/ai-router.ts, lib/ai-model-config.ts, lib/ai-model-config-file.ts and components/admin/admin-costs-dashboard.tsx; instance-administration-models recaptured in six locales on 2026-12-08 from a local candidate against the preview database and inspected; figure alt updated; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 tiers: #models reasoning level per language model, personal-key default models and reasoning levels per task difficulty, earlier-version values, the models file and the language-model decisions toggle, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and lib/server/decisions/engine.ts); agent:claude-code (MIN-1131 Auto router calibration: #costs Model routing counts requests next to calls, and #models describes how a hesitant decision model and the fixed rules pick a difficulty, source audit against lib/ai-router.ts, lib/server/ai-router.ts, components/admin/admin-costs-dashboard.tsx and supabase/migrations/20270109200231_ai_router_calibration.sql; no figure shows these passages; existing figures kept, not recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: two-factor prompt screen, desktop local owner access without a second factor, local re-sign-in for instance variables, and the Admin role controls of Accounts, source audit against lib/server/admin.ts, lib/local-owner-admin.ts, app/(app)/admin/layout.tsx, lib/server/admin-users.ts, app/api/admin/users/role/route.ts and components/admin/admin-accounts-dashboard.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1148: the Admin role controls of #accounts ask for a recent two-factor code, source audit against app/api/admin/users/role/route.ts, lib/server/admin.ts and components/admin/admin-guarded-write.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1146: #instance-health added for the Instance tab's health, features, backups, scheduled jobs, maintenance and recent operations, #panels and #instance-variables updated, source audit against components/admin/admin-instance-status.tsx, components/admin/admin-instance-dashboard.tsx, lib/server/instance-ops/ and deploy/self-hosted/minddyctl; the tab was checked in a local dev server with a fake agent state, not on a real server; the instance-administration-instance figure still shows the variables alone and was not recaptured); agent:claude-code (MIN-860: Costs shown whenever the instance shares AI, the instance AI in #costs and #models, the Instance AI (optional) label in #instance-variables, and the platform catalog available with an instance AI in #decision-model and #smart-fill-relations, source audit against lib/admin-tabs.ts, lib/use-admin-capabilities.ts, lib/server/agent/models-catalog.ts, lib/instance-variables.ts and messages/*.json; no browser walkthrough; the instance-administration-instance screenshot still shows the former OpenRouter key label and was not recaptured, its alt text stays accurate); agent:claude-code (MIN-1167: the Set up your instance step of an administrator's getting-started steps, its AI, Git and Email items, the dialogs it opens, the local list, the two-factor note and Later closing it for the whole instance, checked against components/first-run/instance-setup-step.tsx, components/first-run/onboarding-screen.tsx, lib/onboarding.ts, lib/server/instance-setup.ts, app/api/me/instance-setup/route.ts, messages/*.json and their tests; not walked through on a fresh instance; no figure affected; agent review, not human acceptance)",
    "language": "agent:claude-code (pt-BR MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1159 figure alt with catalog UI labels, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-856 #push section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-854 #git section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1076 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-928 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-929 passage translated from en with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1001 Smart Fill decision passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR text unchanged; figure alt and caption reread against the new capture; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1131 routing passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-857 admin access and role passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1148 role passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR trechos MIN-1146 sobre o estado da instância com rótulos do catálogo; revisado pelo agente; revisão de agente, não aceitação humana); agent:claude-code (pt-BR MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1167 instance setup section translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-15"
  },
  "related": [
    "authentication-and-email",
    "instance-configuration",
    "recommended-models"
  ],
  "aliases": [],
  "tags": [
    "Usar a administração da instância"
  ],
  "figures": [
    {
      "id": "instance-administration-flow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/instance-administration-overview.webp",
      "alt": "Aba Contas com o número de contas e a busca de uma conta pelo e-mail exato.",
      "caption": "Contas mostra o número de contas e a busca de suporte; a captura vem de uma instância de demonstração.",
      "revision": 39,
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
      "src": "/documentation/pt-BR/instance-administration-models.webp",
      "alt": "Aba IA com um cartão por tipo de modelo: modelos de linguagem para tarefas simples, padrão e complexas, embeddings, voz e decisões.",
      "caption": "IA mostra os modelos de cada tipo para toda a instância, com um modelo de linguagem e um nível de raciocínio por dificuldade de tarefa. Nenhuma configuração de modelo ou provedor foi alterada para esta captura.",
      "revision": 39,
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
      "src": "/documentation/pt-BR/instance-administration-instance.webp",
      "alt": "Aba Variáveis com as variáveis agrupadas por recurso, os e-mails de notificação incompletos e as variáveis que faltam a eles, e a origem de cada variável.",
      "caption": "Variáveis agrupa as variáveis por recurso e mostra de onde vem cada valor; os segredos mostram só os últimos caracteres. Esta captura mostra valores de exemplo.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-15",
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

## Usar a administração da instância {#instance-administration}

Administrar a instância é diferente de ser proprietário de um projeto. `ADMIN_EMAILS` lista as contas confirmadas autorizadas no servidor; `app_metadata.role=admin` assinado também é uma fonte válida. São exigidos `aal2`, MFA verificada e verificações atuais de conta e sessão. Se elas falham, o acesso é negado. Entre, complete TOTP e abra `/admin`. Não altere papéis no banco para contornar MFA. O console e as APIs privadas continuam `noindex`.

Um administrador sem autenticação de dois fatores que abre `/admin` vê **Ative a autenticação de dois fatores para administrar esta instância** no lugar do console; **Abrir configurações de segurança** leva à [configuração](/docs/accounts#account-security). Enquanto isso, o item do menu continua visível. Uma exceção: na instância que o app para desktop instala no seu computador, o app grava `MINDDY_LOCAL_OWNER_ADMIN=1` em `.env.local`, e os administradores dela abrem o console sem segundo fator. O servidor só considera esse valor na edição auto-hospedada e quando `MINDDY_PUBLIC_APP_URL` é um endereço local como `http://localhost:6463`; fora disso, ele o ignora e registra um aviso nos logs. A aba **Variáveis** não pode alterar esse valor.


![Aba Contas com o número de contas e a busca de uma conta pelo e-mail exato.](/documentation/pt-BR/instance-administration-overview.webp)

![Aba IA com um cartão por tipo de modelo: modelos de linguagem para tarefas simples, padrão e complexas, embeddings, voz e decisões.](/documentation/pt-BR/instance-administration-models.webp)

## Configurar a instância pelos primeiros passos {#instance-setup}

Em uma instância auto-hospedada, os primeiros passos de um administrador abrem em **Configure sua instância**, depois da página de perfil e antes do primeiro projeto. A etapa lista a IA, o Git e o e-mail, com uma marca ao lado do que já funciona. **Configurar**, ou **Alterar** quando a IA já funciona, abre sobre a etapa os provedores da IA da instância ([adicionar os provedores](/pt-br/documentacao/instance-administration#ai-providers)). Na linha do Git, o interruptor **Relay do minddy** conecta o GitHub e o GitLab pelo minddy; desligado, ele mostra os campos do app do GitHub e do aplicativo do GitLab próprios da instância ([escolher como o Git se conecta](/pt-br/documentacao/instance-administration#git)). Desligá-lo pede confirmação assim que a instância se registrou no relay. **Configurar** ao lado do e-mail mostra a chave do Resend e os dois remetentes; **Salvar** grava os valores e escolhe o Resend. Um campo deixado vazio mantém seu valor. Uma IA adicionada aqui atende na hora todas as contas: a etapa **Conhecer o Numo** vem então nos mesmos primeiros passos. O Git e o e-mail só podem ser alterados aqui se o arquivo de ambiente definir `MINDDY_CONFIG_OVERRIDES=1` ([editar as variáveis da instância](/pt-br/documentacao/instance-administration#instance-variables)); caso contrário, as linhas deles só dizem se funcionam. Em uma instância que só o próprio computador abre, como a que o app para desktop instala, a lista traz apenas a IA e o Git. Um administrador que não ativou a autenticação de dois fatores vê a lista sem nenhum controle, com o que falta marcado como **Não configurado** e uma nota pedindo que a ative primeiro.

**Mais tarde** passa para a próxima etapa; quando todos os itens estão prontos, o botão passa a ser **Continuar**. Nos dois casos, a etapa se fecha para toda a instância e não volta, nem para esse administrador nem para outro. As mesmas configurações continuam no painel de administração, nas abas **IA**, **Instância** e **Variáveis**. As contas que não são administradoras, e todas as contas do minddy Cloud, nunca veem esta etapa.

## Usar os controles disponíveis {#panels}

O console tem cinco abas: **Contas**, **Custos**, **IA**, **Instância** e **Variáveis**. **Variáveis** só existe em uma instância auto-hospedada, e um link para as variáveis da antiga aba **Instância** abre essa aba. **Custos** fica oculta quando a instância não compartilha nenhuma IA com as contas: ela aparece no minddy Cloud e em uma instância auto-hospedada com uma [IA da instância](/docs/instance-configuration#instance-ai). Links para as antigas abas Visão geral, Usuários, Finanças e Modelos abrem **Contas**, **Custos** ou **IA**. Oferecer um plano depende de uma cobrança configurada ou de uma substituição existente. Uma instância auto-hospedada sem provedores comerciais não ganha a cobrança Cloud ao abrir o console. As mudanças administrativas afetam a instância inteira, não um projeto; verifique-as com contas de demonstração.

## Atender uma conta {#accounts}

**Contas** mostra quantas contas a instância tem. Abaixo, encontre uma conta apenas pelo endereço de e-mail exato com **Buscar conta**. Abra-a para ver o status de confirmação do e-mail, conferir ou **Redefinir** o orçamento de uso de IA, ou **Oferecer um plano** na condição acima. Em uma instância auto-hospedada com uma IA da instância, a conta também mostra seu **Plano de uso**, que você pode mudar ali, e quanto ela gastou neste mês em relação ao limite do plano. A aba não mostra atividade, cadastros, onboarding, número de projetos nem conteúdo pessoal; abra uma conta apenas para uma tarefa de suporte ou cobrança.

**Função de administrador**, numa conta aberta, dá a ela a função de administrador com **Tornar administrador** ou a retira com **Remover função**, depois de uma confirmação. A instância sempre mantém um administrador: remover a função do último é recusado. Mudar uma função pede o seu código de dois fatores se você não o digitou nos últimos minutos; na instância local do app para desktop, o app entra de novo por você quando a sua conta não tem autenticação de dois fatores. Uma conta cujo endereço está em `ADMIN_EMAILS` administra a instância seja qual for a função; altere essa lista no arquivo ou na aba **Variáveis**. Um novo administrador também precisa da autenticação de dois fatores, exceto na instância local do app para desktop.

## Acompanhar os custos da instância {#costs}

**Custos** mostra quanto os provedores de IA custam à instância, em dólares, como eles cobram, e se atualiza sozinha enquanto fica aberta. Escolha o período no menu no canto superior direito do painel e restrinja tudo com o botão **Filtros** ao lado, por recurso, modelo ou provedor, quando a instância usa mais de um, ou por **Plano de uso** quando a instância tem planos. Chamadas feitas com as chaves pessoais dos membros nunca são registradas, então não aparecem aqui. Em uma instância auto-hospedada, esta aba acompanha o que a IA da instância gasta; os [planos de uso](#usage-plans) limitam o que cada conta gasta, e um limite de crédito em cada chave, no seu provedor, limita a instância inteira. Seguem quatro números, cada um com sua tendência e sua variação em relação ao período anterior: gasto total, requisições, tokens e custo por milhão de tokens. O OpenRouter devolve o preço de cada chamada; os outros provedores não, então o minddy calcula o preço das chamadas deles a partir dos tokens, pelas tarifas que o OpenRouter publica para o mesmo modelo. Um modelo que o OpenRouter não lista, por exemplo o de um endpoint compatível com OpenAI, tem preço desconhecido. Abaixo dos números, uma nota conta as chamadas calculadas assim e as de preço desconhecido, que o gasto deixa de fora. Com mais de um provedor, **Provedores mais caros** os ordena ao lado dos recursos e dos modelos. Depois vêm os recursos e os modelos mais caros, em seguida o gasto por dia por modelo e por família de recursos, as requisições por dia por modelo, **Distribuição entre modelos** e as execuções recentes, que se abrem nas suas chamadas. **Distribuição entre modelos** mostra, para as tarefas simples, padrão e complexas, sua parcela das chamadas de texto, seus pedidos, suas chamadas e seu gasto, e os modelos que cada uma usou; depois, como a dificuldade de cada pedido foi escolhida (pelo tipo de tarefa, pelo modelo de decisão ou pelas regras fixas), como se dividem os pedidos ao Numo classificados e quanto custou classificá-los, cobrado no recurso **Classificação de tarefas**. Ela cobre sempre o período inteiro, sejam quais forem os filtros. **Exporte os custos como CSV**, o botão ao lado de **Filtros**, baixa o gasto por dia e depois por recurso, por modelo e por provedor, com requisições, tokens, custo e as requisições de preço desconhecido, para o período e os filtros na tela. Receitas, assinaturas e margens não são mostradas: a cobrança do Stripe é gerenciada no Stripe. Chaves do OpenRouter por conta que nenhuma conta usa mais são excluídas toda noite.

## Limitar as contas com planos de uso {#usage-plans}

Em uma instância auto-hospedada com uma IA da instância, **Planos de uso**, no fim de **Custos**, limita o que cada conta gasta com a IA da instância. Por padrão não há nenhum, e todas as contas usam a IA da instância sem limite. **Novo plano** pede um nome e um **Limite mensal (USD)**; desative **Acesso à IA da instância** para um plano que não dá nenhum. Dê um plano a uma conta pela ficha dela em [Contas](#accounts), em **Plano de uso**; **Ilimitado** o retira. **Plano para novas contas** dá um plano a cada conta criada a partir de então, e as contas existentes mantêm o seu. Excluir um plano deixa as contas dele ilimitadas. O minddy Cloud não tem planos de uso: os planos dele limitam a IA dele.

Um plano conta o que a conta gastou com a IA da instância desde o dia 1º do mês (UTC), ou desde a última vez que você redefiniu o orçamento dela em **Contas**. Um plano trocado no meio do mês mantém o gasto do mês, então um limite menor pode parar a conta na hora. Quando o limite é atingido, a IA da instância recusa as chamadas da conta até o mês seguinte, em conversas, rotinas e automações e também no Numo em segundo plano. Um plano sem acesso recusa todas elas. As chamadas feitas com a própria chave da conta continuam funcionando: o minddy nunca as registra, então elas nunca contam. Chamadas de preço desconhecido também não contam, então um plano não pode limitar um provedor que não publica seus preços.

Uma conta limitada vê o que resta do limite em porcentagem na barra lateral, com o nome do plano e **Usar minha própria chave de API**, nunca o valor. Uma conta ilimitada não vê nenhum indicador. Em **Custos**, o filtro **Plano de uso** restringe os números às contas de um plano, ou às ilimitadas, pelo plano que cada conta tem agora; **Distribuição entre modelos** e as execuções recentes continuam cobrindo a instância inteira.

## Adicionar os provedores da IA da instância {#ai-providers}

Em uma instância auto-hospedada, **IA** abre em **Provedores**: os provedores em que a [IA da instância](/docs/instance-configuration#instance-ai) funciona, para todas as contas que não têm chave própria. **Adicionar provedor** oferece os mesmos provedores que os ajustes de IA da conta: OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen e **Genérico (compatível com OpenAI)**, que também pede o endereço do endpoint. O provedor verifica a chave antes de ela ser salva: uma chave recusada não é salva, e uma chave salva informa a quantos modelos de linguagem, de embeddings e de transcrição ela dá acesso. Quando o provedor não responde, a chave é salva e a lista avisa que ela ainda não foi confirmada. **Editar** substitui uma chave e **Remover** retira o provedor depois de uma confirmação. Cada mudança pede o seu código de dois fatores se você não o digitou nos últimos minutos; na instância local do app para desktop, o app entra de novo por você quando a sua conta não tem autenticação de dois fatores. Os outros administradores são avisados de cada mudança, como numa mudança de [variável da instância](#instance-variables).

As chaves ficam guardadas com criptografia, e a lista mostra só os primeiros caracteres. Uma chave do OpenRouter definida no arquivo de ambiente (`OPENROUTER_API_KEY`) aparece como **Definido no arquivo de configuração**: **Editar** a substitui por uma chave guardada aqui, e ela só pode ser removida do arquivo. As mudanças valem em até um minuto, sem reiniciar. O minddy Cloud não tem o cartão **Provedores**.

## Escolher os modelos {#models}

**IA** tem um cartão por tipo de modelo. **Modelos de linguagem** contém três modelos, um por dificuldade de tarefa, e cada tarefa de texto usa um deles. **Tarefas simples** atende os títulos de conversa, o Smart Fill e seus títulos, o Smart Assign, as decisões de relação, a análise de eventos, o resumo da página inicial, as mensagens de commit de merge e a limpeza de ditados. **Tarefas padrão** atende a busca na web, o mapeamento de importações CSV, a revisão de feedback e a caixa de perguntas do FAQ. **Tarefas complexas** atende a divisão de briefs. Cada pedido ao Numo, numa conversa, num comentário ou numa rotina, é classificado antes de rodar: o [modelo de decisão](#decision-model) o lê e escolhe simples, padrão ou complexo. Quando não tem certeza, vale a mais exigente das duas dificuldades que considera mais prováveis. Um pedido só é classificado como complexo se o modelo de decisão lhe der pelo menos 35 % de chance e, para o Numo em segundo plano, só se tiver certeza. Quando o modelo de decisão não responde em 2,5 segundos ou as decisões passam por um modelo de linguagem, regras fixas decidem pelo tamanho do pedido, pelos anexos, pelas skills escolhidas e pela redação, e em segundo plano sempre escolhem padrão; um pedido de poucas palavras vai direto para essas regras. Cada um dos três seletores também define o nível de raciocínio do seu modelo, entre os níveis que esse modelo oferece; um pedido ao Numo roda no nível da sua dificuldade. O mesmo cartão contém **Turnos em segundo plano por dia**, que limita os turnos que o [Numo em segundo plano](/docs/numo#background) faz para um membro em 24 horas: 20 quando vazio, 0 para desativar o Numo em segundo plano para todos; o arquivo de modelos não o inclui nem o redefine. **Embeddings** define o único modelo de embeddings para tickets e feedbacks, **Voz** o modelo de fala para texto e **Decisões** o [modelo de decisão](#decision-model). Nenhuma tarefa tem modelo próprio. Uma instância que tinha definido um único modelo de linguagem, ou um modelo padrão de categoria, numa versão anterior continua a usá-lo nas tarefas simples: **Tarefas simples** o mostra, e salvar esse campo o substitui. **Tarefas padrão** e **Tarefas complexas** começam no seu modelo padrão. Um nível de raciocínio definido numa versão anterior vale para os três; salvar um muda só esse. **Chaves pessoais** fica recolhido no fim: para cada provedor, contém os modelos que a chave de um membro usa quando o membro não escolheu nenhum, com três modelos de linguagem, um por dificuldade de tarefa. Para OpenAI, Anthropic e Google, cada um desses três também tem um nível de raciocínio; **Nível da instância** segue o nível deste cartão para essa dificuldade. O único modelo de linguagem de um provedor definido numa versão anterior preenche os três; salvar um muda só esse.

No minddy Cloud e na IA da instância de uma instância auto-hospedada, cada membro usa os modelos e os níveis de raciocínio do cartão **Modelos de linguagem**, que os membros não podem mudar. Uma chave pessoal dá a um membro a escolha de três modelos de linguagem, um por dificuldade de tarefa, cada um com o seu nível de raciocínio; eles atendem o Numo e todas as tarefas de texto desse membro, classificadas da mesma forma. Uma dificuldade deixada no padrão do app usa o modelo do provedor em **Chaves pessoais**; com uma chave do OpenRouter, usa o modelo deste cartão para essa dificuldade, como o minddy Cloud. Enquanto o membro não escolher um nível, vale o do provedor em **Chaves pessoais** e, na falta dele, o deste cartão para essa dificuldade.

Em uma instância auto-hospedada, **Modelos de linguagem**, **Embeddings** e **Voz** começam com **Provedor**, como nos ajustes de IA da conta: um provedor para os três modelos de linguagem, um para o modelo de embeddings e um para o modelo de transcrição. Ele lista os [provedores](#ai-providers) da instância que oferecem esse tipo de modelo, e os seletores abaixo listam os modelos desse provedor. Escolher outro provedor volta os modelos do cartão para os padrões desse provedor. Quando nenhum provedor da instância oferece esse tipo de modelo, por exemplo embeddings só com a Anthropic, o cartão avisa e não mostra nenhum modelo para escolher. Quando o provedor escolhido é removido, o cartão avisa, e os modelos dele passam por outro provedor, com os padrões desse provedor, até você escolher de novo. O modelo de decisão sempre passa pelo OpenRouter: sem o OpenRouter, **Decisões** avisa, as decisões vão para o modelo de linguagem das **Tarefas simples** e as regras fixas classificam os pedidos ao Numo ([escolher o modelo de decisão](#decision-model)).

Um modelo que você nunca escolheu usa o que o minddy recomenda: uma instância auto-hospedada lê a [configuração recomendada](/docs/recommended-models) que o minddy Cloud publica, e cada seletor mostra o modelo dela como **Recomendado pelo minddy**. Os modelos que você escolheu sempre prevalecem. Quando o arquivo não pode ser lido, ou quando `MINDDY_RECOMMENDED_MODELS_URL` está vazia ou vale `off`, valem os padrões embutidos no minddy, e os seletores mostram **Modelo padrão**. A instância lê o arquivo no máximo a cada seis horas, com uma solicitação anônima que não envia nada sobre a instância.

## Exportar e importar a configuração de modelos {#models-file}

No canto superior direito do painel **IA**, **Exportar** baixa a configuração de modelos como um arquivo JSON versionado (formato `minddy.instance-models`): o modelo de cada tipo, o nível de raciocínio de cada modelo de linguagem, o mecanismo das decisões e os modelos padrão das chaves pessoais. Ele não contém chave de API nem conta. **Importar** lê um arquivo assim e lista cada mudança antes de gravar qualquer coisa; **Aplicar** grava todas, ou nenhuma quando um valor é recusado, por exemplo um modelo que não é de decisão. Uma importação substitui a configuração: os ajustes que o arquivo omite voltam ao padrão. Um arquivo de uma versão anterior do minddy é atualizado para o formato atual: o único modelo de linguagem, ou o modelo padrão da categoria Assistente, preenche **Tarefas simples**, o nível de raciocínio preenche os três modelos de linguagem, o modelo de linguagem de cada provedor das chaves pessoais preenche os três desse provedor, o modelo padrão da categoria Embeddings preenche o de embeddings, e os modelos por tarefa, atalhos de roteamento e modelos recomendados são listados e ignorados. Um arquivo de uma versão mais nova é recusado até a instância ser atualizada. O arquivo registra o provedor dos modelos de linguagem, do modelo de embeddings e do modelo de transcrição. Importada em uma instância que não tem esse provedor, a escolha é mantida, e os modelos passam por outro provedor, com os padrões dele, até o provedor ser adicionado.

## Administrar a instância com o Numo {#numo}

Em uma conversa do Numo iniciada a partir de uma sessão de administrador, o Numo pode ler os custos de IA da instância, com os mesmos números e filtros de **Custos**, ler e alterar a configuração de modelos, pré-visualizar e aplicar uma importação, inclusive de um arquivo de configuração anexado à conversa, encontrar uma conta pelo endereço de e-mail exato, ler o plano e o orçamento de uso de IA dela, oferecer ou retirar um plano e, em uma instância auto-hospedada, ler os [planos de uso](#usage-plans) e dar um a uma conta. A sessão de administrador é verificada de novo antes de cada uma dessas ações, e o Numo pede que você confirme cada mudança antes de fazê-la. Essas ferramentas não retornam atividade, projetos nem conteúdo de outra conta. O [Numo em segundo plano](/docs/numo#background) também as recebe enquanto sua conta for de administrador com a autenticação de dois fatores ativada: ele lê por conta própria a configuração de modelos, os custos e os planos de uso, e qualquer outra ação precisa de uma das suas lembranças, que substitui a sua confirmação. Menções ao @Numo, rotinas e a ajuda pública da documentação nunca as recebem.

## Verificar a instância e executar operações {#instance-health}

A aba **Instância** abre no estado da instância. **Estado** mostra os serviços parados ou com erro e o espaço livre em disco, com um aviso abaixo de 10%. **Atualizações** mostra a versão instalada e, quando sai uma release, **Atualização disponível** com as notas da versão e o botão **Atualizar**, descritos em [Atualizações da instância](/pt-br/documentacao/update-an-instance#minddyctl). Na instância local do app para desktop, mostra a versão do app, **Imagem do servidor**, a imagem com que a instância roda e o identificador dela quando foi compilada neste computador, e **Verificar atualizações…**: a instância local é atualizada junto com o app. **Recursos** nomeia cada recurso incompleto com as variáveis que faltam a ele, e **Configurar** abre o lugar onde você o configura: o grupo dele na aba **Variáveis**, a aba **IA** ou o manual. Os recursos que funcionam vêm em seguida, numa linha, e depois os desativados, cada um com um link para onde você o ativa. **Backups** mostra o último backup e o último teste de restauração, **Tarefas agendadas** a última execução de cada tarefa, e **Operações recentes** quem pediu cada operação pela aba e como ela terminou.

Em um servidor instalado com `minddyctl`, um agente do servidor grava esse estado a cada minuto e executa as operações que a aba pede: **Atualizar** em **Atualizações**, **Fazer backup agora**, **Reiniciar** em **Manutenção** e **Executar** ao lado de **Diagnóstico**, que roda as verificações do `minddyctl doctor`. Cada uma pede seu código de autenticação em dois fatores se você não o digitou nos últimos minutos, **Atualizar** e **Reiniciar** pedem uma confirmação antes, e só uma operação roda por vez. O agente aceita só essas quatro operações, e o app nunca tem acesso ao Docker. Em um servidor instalado antes desta versão, execute `sudo minddyctl agent install`. Até lá, ou quando o agente não dá notícia há cinco minutos, cada seção mostra o comando para executar no servidor no lugar do botão. Para saber se saiu uma versão mais recente, o agente consulta o GitHub no máximo a cada seis horas; `MINDDY_UPDATE_CHECK=0` em `/etc/minddy/minddyctl.conf` desativa isso.

Na instância local do app para desktop, **Reiniciar** a reinicia pelo app; backup e diagnóstico ainda não estão disponíveis ali. O minddy Cloud mostra só **Recursos**.

**Tarefas agendadas** lista cada tarefa com a última execução, a próxima e, depois de um sucesso mais recente, a última falha. O agendador informa cada execução ao app, então a seção funciona do mesmo jeito em um servidor e na instância local do app desktop. Quando nenhuma execução é informada por 15 minutos, ela mostra **Nenhum agendador está em execução**; em um servidor, mostra o comando que exibe o log do agendador. As execuções perdidas nesse meio-tempo são recuperadas uma vez quando o agendador volta a iniciar.

## Escolher como o Git se conecta {#git}

**Git**, na aba **Instância** de uma instância auto-hospedada, mostra para o GitHub e para o GitLab se as novas conexões usam seu próprio app, o relay do minddy ou nada. A linha **Relay do minddy** lista o que passa pelo minddy e o que fica na instância. Enquanto o relay é usado, **Registro no relay** mostra se a instância está registrada: **Registrar agora** a registra antes da primeira conexão e, depois de uma falha, a linha mostra a causa, por exemplo um relay que não responde, com **Tentar novamente**. Em uma instância que não pode ser acessada pela internet, **Eventos ao vivo** avisa que os tickets sincronizados e as menções ao Numo feitas na forja não chegam. Com `MINDDY_CONFIG_OVERRIDES=1`, o interruptor **Relay do minddy** desativa o relay após uma confirmação, ou o reativa; sem essa variável, a linha mostra a linha do arquivo de ambiente que faz isso. As configurações estão descritas em [Conectar Git e execução de código](/docs/instance-configuration#git-and-code); o minddy Cloud não tem a seção **Git**.

Quando o GitHub e o GitLab não podem ser conectados, as telas de conexão levam um administrador a esta seção e pedem a um membro que fale com o administrador da instância.

## Verificar as notificações push {#push}

**Notificações push**, na aba **Instância** de uma instância auto-hospedada, mostra se os navegadores podem receber notificações da instância. Os navegadores as recebem direto da instância: sem chaves VAPID no arquivo de ambiente, a instância cria as próprias na primeira inicialização e as guarda no banco de dados dela. **Navegadores** informa quais chaves assinam as notificações, ou por que nenhuma pode sair, por exemplo um endereço que não é HTTPS. **Contato informado aos serviços de push** mostra o que os serviços de push dos fabricantes de navegadores veem: `VAPID_SUBJECT` ou, na falta dele, o endereço da instância. **Gerar de novo** substitui as chaves da instância depois de uma confirmação e de um código recente de dois fatores: os navegadores deixam de receber notificações até o minddy ser aberto neles de novo, e os outros administradores são avisados na caixa de entrada. As chaves definidas no arquivo de ambiente só podem ser alteradas lá. **Aplicativos para iOS, macOS e Windows** lembra que esses aplicativos não recebem notificações de uma instância auto-hospedada. As configurações estão descritas em [Configurar provedores completos](/docs/instance-configuration#configure); o minddy Cloud não tem a seção **Notificações push**.

## Editar as variáveis da instância {#instance-variables}

Em uma instância auto-hospedada cujo arquivo de ambiente define `MINDDY_CONFIG_OVERRIDES=1`, a aba **Variáveis** altera algumas das variáveis sem editar o arquivo: os endereços dos administradores, o provedor e os remetentes de e-mail, seus próprios apps do GitHub e do GitLab, a origem dos [modelos recomendados](#models) e a publicação da configuração de modelos, a análise, e o nome e o endereço de contato da instância. O guia de instalação pergunta se isso deve ser permitido, e o app para desktop ativa para a instância que ele instala no seu computador. Só o arquivo ativa ou desativa; o minddy Cloud não tem a aba **Variáveis**. As chaves da IA da instância não são variáveis da instância: adicione-as na aba **IA** ([adicionar os provedores](#ai-providers)), com a edição ativada ou não.

As variáveis são agrupadas pelo recurso que configuram. O cabeçalho de um grupo nomeia os recursos dele que estão desativados ou incompletos, e um recurso incompleto lista primeiro as variáveis que faltam, cada uma ligada à sua linha. Sem `MINDDY_CONFIG_OVERRIDES=1`, a aba explica como ativar a edição e depois lista, grupo por grupo, os recursos incompletos com as variáveis a definir no arquivo, e os desativados com um link para saber como ativá-los.

![Aba Variáveis com as variáveis agrupadas por recurso, os e-mails de notificação incompletos e as variáveis que faltam a eles, e a origem de cada variável.](/documentation/pt-BR/instance-administration-instance.webp)

O campo de busca acima da lista encontra uma variável pelo nome, pelo rótulo ou pela descrição. Um valor salvo na aba substitui o do arquivo, e **Remover** traz de volta o valor do arquivo. Cada variável mostra de onde vem o valor; os segredos mostram só os últimos caracteres. A maioria das mudanças vale em até um minuto; a aba indica as que valem depois que a instância reinicia, e um aviso acima da lista oferece então **Reiniciar**, ou o comando para executar no servidor. O acesso ao banco de dados, as chaves de criptografia, o endereço do app e os valores fixados no build só podem ser definidos no arquivo, então um valor errado na aba nunca bloqueia você: remova-o, ou defina `MINDDY_CONFIG_OVERRIDES=0` no arquivo para voltar aos valores dele.

Salvar um segredo ou os endereços dos administradores pede o seu código de dois fatores se você não o digitou nos últimos minutos, e você não pode remover o seu próprio endereço. Na instância local do app para desktop, o app entra de novo por você quando a sua conta não tem autenticação de dois fatores. Cada mudança aparece na caixa de entrada dos outros administradores, inclusive os definidos por função, e por e-mail para todos os administradores, você incluído, quando a instância envia e-mails. Salvar um valor sem mudança não registra nada. Cada variável guarda as últimas versões, com quem a alterou e quando; **Restaurar** traz uma de volta. Os valores ficam no banco de dados, criptografados quando a criptografia do espaço de trabalho está ativada.

## Escolher o modelo de decisão de IA {#decision-model}

Em **IA**, **Decisões**, **Modelo de decisão** define o único modelo de decisão que responde a todas as decisões de IA da instância: Smart Assign, decisões de relação, análise de eventos e revisão de feedback. O Smart Fill o ignora e consulta direto o modelo de linguagem: ao escolher categorias, o modelo de decisão ficava em dúvida na maioria dos tickets, e consultá-lo antes só acrescentava uma chamada e uma espera. Não há escolha por projeto ou recurso; um membro pode escolher outro modelo de decisão para a própria chave do OpenRouter nos ajustes de IA. O seletor lista só modelos do OpenRouter que publicam a capacidade de decisão; modelos de chat, embeddings e transcrição nunca aparecem. Ao salvar, o candidato é testado com uma decisão representativa. Um modelo que não é de decisão, recusa a solicitação, devolve uma resposta inválida ou leva mais de 5 segundos é recusado, e o modelo atual continua em uso. Quando o catálogo não pode ser carregado, toda mudança é recusada. Em uma instância auto-hospedada cuja IA da instância não tem o OpenRouter como provedor, nenhum provedor executa um modelo de decisão: **Usar um modelo de linguagem para as decisões** fica ativado e não pode ser desativado, o cartão explica o motivo, e **Modelo de decisão** fica oculto até o OpenRouter ser adicionado.

**Usar um modelo de linguagem para as decisões**, no mesmo cartão, envia cada decisão ao modelo de linguagem de **Tarefas simples** e oculta **Modelo de decisão**. É o padrão de cada membro, que pode escolher outra opção nos [ajustes de IA](/docs/ai-settings-and-usage#ai-keys-and-models). Ative quando sua instância não tiver nenhum modelo de decisão disponível, por exemplo uma instância auto-hospedada sem uma IA da instância cujos membros usam as próprias chaves.

Novas decisões usam o modelo salvo em cerca de um minuto em cada processo do servidor. Quando o modelo falha ou responde abaixo do limite de confiança, a decisão recorre ao modelo de linguagem. O limite foi calibrado no Jev e outros modelos de decisão distribuem a confiança de outro jeito, então confira a concordância por modelo na view `ai_decision_evaluations_weekly` do banco após uma mudança. As linhas de uso registram o modelo que respondeu.

## Configurar as relações do Smart Fill {#smart-fill-relations}

Depois que um ticket é salvo, o Smart Fill pode indexá-lo e ligá-lo a tickets relacionados. **Modelo de embeddings**, em **IA**, **Embeddings**, transforma título e descrição dos tickets, e os feedbacks, em vetores. O padrão é `openai/text-embedding-3-small`. Trocá-lo inicia uma nova versão do índice: vetores antigos e novos nunca são comparados. O job horário `/api/cron/issue-index` então indexa os tickets existentes, 100 por execução, e cobra o proprietário de cada projeto; ele nunca cria relações. O mesmo modelo transforma cada consulta da busca pelo sentido em vetor, com os ajustes de provedor de IA do membro que busca, e as consultas só são comparadas com vetores da versão atual do índice. Até um ticket ser indexado de novo, a busca de tickets relacionados e a busca pelo sentido só o encontram pelas palavras. O mesmo job criptografa os vetores guardados em claro assim que o projeto deles é criptografado. As decisões de relação usam o [modelo de decisão](#decision-model) e recorrem ao modelo de linguagem quando ele falha ou fica em dúvida.

Os campos de embedding e de transcrição recusam ao salvar um modelo da família errada, por exemplo um modelo de chat em um campo de embeddings, e o modelo atual continua em uso. Essa verificação precisa do catálogo da plataforma: quando ele não pode ser carregado, como em uma instância auto-hospedada sem uma IA da instância, a escolha não pode ser verificada e é aceita. Para membros que executam automações com a própria chave, os padrões por provedor incluem `issue_embedding_model`: `text-embedding-3-small` para OpenAI e `gemini-embedding-001` para Google.

## Manter responsabilidades operacionais {#responsibilities}

Privilégios mínimos, recuperação MFA, segredos, backup, retenção, incidentes e custos continuam sob sua responsabilidade. O console não substitui a restauração de banco e Storage nem a configuração SMTP. Se o acesso for recusado, confira email confirmado, allowlist, MFA e sessão antes de mudar a configuração. Uma sessão revogada ou conta bloqueada não conserva privilégios por ainda ter um JWT válido. Evite capturas com dados privados de outras pessoas, fatores MFA ou detalhes financeiros.
