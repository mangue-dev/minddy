---
{
  "id": "instance-configuration",
  "locale": "pt-BR",
  "title": "Configuração da instância",
  "shareHighlights": [
    {
      "text": "Configuração",
      "tone": "sky",
      "icon": "settings"
    }
  ],
  "summary": "Configure origens, segredos e provedores opcionais, exponha os pontos de acesso de rede previstos e mantenha os trabalhos agendados em execução.",
  "topic": "Operar uma instância",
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
  "revision": 29,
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
    "revision": 29,
    "fact": "agent:claude-code (MIN-1294: instance-alerts job in the job table, checked against lib/scheduled-jobs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-654: translated from English revision 28; see the English fact for sources); agent:claude-code (MIN-1217: PRODUCT_EMAIL_FROM sentence of #optional-providers and the /api/cron/product-emails row of the scheduled jobs table, checked against lib/product-email-config.ts, lib/server/product-email/config.ts, lib/instance-variables.ts, lib/scheduled-jobs.ts and vercel.json; covered by unit tests, not checked on a running server; no figure affected); agent:claude-code (MIN-1178 lot: translated from English revision 26; see the English fact for sources); agent:claude-code (MIN-1157 and MIN-1158: #capabilities sentences on the absent storage quota without billing and on the public site and sign-up terms an instance does not serve, checked against supabase/migrations/20270109200235_instance_storage_policy.sql, lib/server/instance-storage-policy.ts, a rolled-back probe of the quota functions on the preview database, lib/self-hosted-public-routes.ts, proxy.ts and components/auth/auth-chrome.tsx; covered by tests, not checked on a running self-hosted instance; no figure affected); agent:claude-code (MIN-856: #configure Web Push sentence rewritten for the instance's own VAPID pair, the subject defaulting to the HTTPS address, file priority, what the push services see and the apps a self-hosted instance cannot reach, checked against lib/web-push-config.ts, lib/server/push/instance-vapid.ts, lib/server/push/vapid.ts and lib/capabilities.ts; covered by unit tests, not checked on a real HTTPS server; no figure affected); agent:claude-code (MIN-852: #instance-ai rewritten for providers added in Administration → AI (the providers of account AI settings, keys checked and stored encrypted, OPENROUTER_API_KEY still read from the file), one provider per kind of model and the default choice, kinds a provider lacks, the decision model on OpenRouter only, removing a provider, calls priced from tokens; checked against lib/instance-ai-providers.ts, lib/server/instance-ai-credentials.ts, lib/server/model-config.ts, lib/model-catalog-capability.ts, app/api/admin/ai-providers/route.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-854: #git-and-code rewritten around the default relay, what passes through minddy, your own app, the opt-out and instances out of reach of the internet, checked against lib/forge-relay.ts, lib/server/forge-relay/provisioning.ts, lib/server/forge-relay/status.ts, lib/server/forge-relay/fanout.ts, app/api/cron/default-branch-commits/route.ts and lib/instance-variables.ts; covered by tests, not exercised against a running relay; no figure affected); agent:claude-code (MIN-1149: a failed scheduled run is retried after 15 minutes, then at growing intervals, checked against lib/scheduled-jobs.ts isJobDue and its tests; not checked on a running server); agent:claude-code (MIN-865: scheduler asks /api/cron/schedule what is due and catches a missed pass up once, checked against deploy/self-hosted/scheduler.mjs, lib/scheduled-jobs.ts, app/api/cron/schedule/route.ts and their tests; not checked on a running server; diagram kept); agent:claude-code (MIN-1072: full-profile proxy sentence of the network section, checked against deploy/self-hosted/Caddyfile.full, deploy/self-hosted/database-proxy.mjs and the upstream self-hosted/v0.8.4 Envoy routes; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1067: /api/cron/default-branch-commits row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/default-branch-commits/route.ts; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-988: weekly /api/cron/ai-instruction-proposals row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/ai-instruction-proposals/route.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: new #instance-ai section (no shared AI by default, OPENROUTER_API_KEY shared with every account from the file or the Instance AI (optional) variable, no plan or per-account quota, Costs and Models tabs, credit limit at OpenRouter, anonymous calls excluded) and the #optional-providers paragraph, which also drops the stale local AI endpoint claim, source audit against lib/managed-services.ts, lib/capabilities.ts, lib/server/platform-api-key.ts, lib/instance-variables.ts, lib/admin-tabs.ts and messages/*.json; not checked on a running instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-863: new #capability-absence section (what disappears without Git, a scheduler or application email, the notice on the Code review page, the capability_unavailable code), checked against lib/capability-availability.ts, lib/use-capability.ts, components/capability-notice.tsx, components/create-project-wizard.tsx, components/pull-requests/pull-requests-home.tsx, lib/server/routines.ts, lib/server/assistant/tools/reminders.ts, lib/server/mcp/tools.ts, lib/server/agent/pr-access.ts and messages/*.json; covered by tests, not walked through on a running instance; no figure affected); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (pt-BR MIN-654 CDN paragraph, in the locale's informal register; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1217 PRODUCT_EMAIL_FROM sentence and scheduled job row, with catalog UI labels, in the locale's register and glossary; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1157 storage quota and MIN-1158 public site sentences, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-856 Web Push passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-854 #git-and-code passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1149 retry sentence, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1072 proxy sentence; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1067 table row, code only; agent review, not human acceptance); agent:claude-code (pt-BR changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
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
    "Configurar origens, segredos e capacidades da instância",
    "Habilitar provedores opcionais deliberadamente",
    "Expor origens e operar tarefas agendadas"
  ],
  "figures": [
    {
      "id": "optional-providers-flow",
      "kind": "diagram",
      "src": "/documentation/pt-BR/optional-providers-flow.svg",
      "alt": "Diagrama: Operador escolhe capacidade opcional. Credenciais completas e condições. Destino externo explícito dos dados. Verificar comportamento e acompanhar custos.",
      "caption": "Antes de ativar uma integração, confira as credenciais, as condições e o destino dos dados.",
      "revision": 29,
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
            "title": "Operador escolhe capacidade opcional"
          },
          {
            "title": "Credenciais completas e condições"
          },
          {
            "title": "Destino externo explícito dos dados"
          },
          {
            "title": "Verificar comportamento e acompanhar custos"
          }
        ]
      }
    },
    {
      "id": "proxy-network-and-jobs-flow",
      "kind": "diagram",
      "src": "/documentation/pt-BR/proxy-network-and-jobs-flow.svg",
      "alt": "Diagrama: Proxy HTTPS público. Origens app e Supabase públicas. Banco e portas internas privadas. Tarefas autenticadas; paradas em manutenção.",
      "caption": "O proxy expõe as origens públicas e mantém os serviços internos privados; durante a manutenção, pare também as tarefas agendadas.",
      "revision": 29,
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
            "title": "Proxy HTTPS público"
          },
          {
            "title": "Origens app e Supabase públicas"
          },
          {
            "title": "Banco e portas internas privadas"
          },
          {
            "title": "Tarefas autenticadas; paradas em manutenção"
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

A configuração da instância define origens, segredos, provedores opcionais e tarefas agendadas. Este guia é voltado ao operador: preserve os segredos fora do Git, exponha apenas os pontos de acesso previstos e verifique cada serviço habilitado separadamente. Os procedimentos de manutenção exigem parar também tarefas e entradas que possam gravar dados.

## Configurar origens, segredos e capacidades da instância {#instance-configuration}

`MINDDY_PUBLIC_APP_URL` é uma origem absoluta única, sem caminho ou barra final. Serviços públicos usam HTTPS; `localhost` e IPv4 privada confiável podem usar HTTP. `MINDDY_PUBLIC_SUPABASE_URL` e `MINDDY_PUBLIC_SUPABASE_ANON_KEY` precisam pertencer à mesma pilha. Esses valores chegam ao navegador. `SUPABASE_SERVICE_ROLE_KEY` é exclusiva do servidor e obrigatória em produção; nunca use em variável pública ou bundle cliente. A URL de banco serve a ferramentas e não substitui configuração API.

### Preservar os segredos {#secrets}

O instalador cria `GIT_STATE_SECRET`, `GIT_TOKEN_ENCRYPTION_SECRET`, `AI_KEY_ENCRYPTION_SECRET`, `FEEDBACK_SSO_ENCRYPTION_SECRET`, `MINDDY_DATA_ROOT_KEY`, e `CRON_SECRET` ausentes. A raiz de conteúdo tem exatamente 64 caracteres hexadecimais. Preserve fora PostgreSQL com cópia protegida para recuperação. Todo ambiente permanece `0600` e fora Git. Não execute como shell nem imprima. Repetir instalação não gira segredos. Perder chaves pode impedir leitura; rotação deliberada requer o procedimento correspondente.

### Aplicar e conferir uma mudança {#capabilities}

`MINDDY_PUBLIC_SITE_NAME` e `MINDDY_PUBLIC_CONTACT_EMAIL` identificam a instância. `ADMIN_EMAILS` contém administradores separados por vírgulas, também sujeitos a MFA. `MINDDY_PUBLISH_MODEL_CONFIG=1` publica a configuração de modelos de IA da instância em `/api/recommended-models` (veja [a configuração de modelos recomendada](/docs/recommended-models)); deixe-a vazia, a menos que outras instâncias a importem ou a sigam. `MINDDY_CONFIG_OVERRIDES=1` permite que administradores editem algumas variáveis pelo painel de administração, cujos valores passam a substituir os deste arquivo ([editar as variáveis da instância](/docs/instance-administration#instance-variables)); só o arquivo pode defini-la. `OAUTH_ISSUER` normalmente fica vazio, salvo publicação intencional de OAuth em outra origem estável. Desligue IA e cobrança gerenciadas em self-hosted. Sem cobrança, as contas não têm cota de armazenamento: só os limites por arquivo e o disco do servidor limitam os envios. A instância não serve nenhuma página do site do minddy Cloud: o endereço dela abre o login, os links para preços, termos ou changelog abrem www.minddy.app, e o cadastro não pede a ninguém que aceite os termos do minddy, então informe você mesmo quem se cadastra. Cada serviço opcional exige configuração completa. Reinicie ou recrie a aplicação após mudar valores públicos de execução, sem rebuild OCI. doctor distingue capacidades incompletas de falhas do núcleo. Confira links de conta e callbacks na origem correta.

### O que aparece quando um recurso está desativado {#capability-absence}

Quando um recurso opcional está desativado ou incompleto, o minddy remove o que depende dele em vez de oferecer um controle que falha. Sem GitHub nem GitLab, o assistente de criação de projeto pula a etapa do Git e nenhum repositório novo pode ser vinculado; os repositórios vinculados antes mantêm a conexão. Sem scheduler, não é possível criar rotinas nem lembretes do Numo, e uma rotina pausada não pode ser retomada. Sem e-mail do aplicativo, os convites chegam às contas existentes pela **Caixa de entrada** e a todos os outros pelo link de convite, e os visitantes de um quadro de feedback não conseguem entrar com um código por e-mail.

A tela onde o recurso estaria explica o motivo. Na página **Revisão de código** sem GitHub nem GitLab, um membro lê que o recurso não está disponível nesta instância e que um administrador pode ativá-lo; um administrador também recebe links para **Painel de administração** → **Instância**, cujo grupo **Recursos** indica o que falta, e para este artigo. A API responde `503` com o código `capability_unavailable`, e as ferramentas do Numo e do MCP retornam o mesmo código, para que um cliente ou agente informe que o recurso não está disponível em vez de tentar de novo.

### Configurar feedback e relatos sobre a documentação {#product-feedback}

Defina `MINDDY_FEEDBACK_KEY` com uma chave de integração de feedback para habilitar o envio de feedback no aplicativo. Para relatos sobre a documentação, crie uma integração de feedback separada no projeto que receberá os relatos, selecione Documentation como objetivo padrão e salve a chave em `MINDDY_DOCUMENTATION_FEEDBACK_KEY`. As duas chaves ficam no servidor. Os envios usam `/api/v1/feedback` na origem definida por `MINDDY_PUBLIC_APP_URL`. Reinicie o aplicativo após alterar esses valores.

Para relatar um erro em um artigo, é preciso estar conectado a uma conta. Após entrar, o leitor volta ao mesmo artigo com o diálogo de feedback aberto. O título e a descrição começam vazios. Após o envio, o servidor acrescenta o identificador do artigo, o idioma, a revisão e a URL pública; esses dados não são campos editáveis do formulário. A integração da documentação vincula automaticamente o feedback ao objetivo selecionado. Sem `MINDDY_DOCUMENTATION_FEEDBACK_KEY`, o botão para relatar erros fica desabilitado e apresenta uma explicação.

## Habilitar provedores opcionais deliberadamente {#optional-providers}

O núcleo não exige Stripe, PostHog, uma conta Cloud ou uma chave de IA do minddy. Serviços externos acrescentam custos, permissões e destinos de dados: leia suas condições antes de habilitá-los. A ferramenta de diagnóstico informa valores ausentes sem escolher uma alternativa automaticamente. Mantenha `MINDDY_MANAGED_AI` e `MINDDY_MANAGED_BILLING` desativados: eles servem aos planos do minddy Cloud. Para a IA, veja [compartilhar uma IA da instância](#instance-ai).

![Diagrama: Operador escolhe capacidade opcional. Credenciais completas e condições. Destino externo explícito dos dados. Verificar comportamento e acompanhar custos.](/documentation/pt-BR/optional-providers-flow.svg)

### Configurar provedores completos {#configure}

O email da aplicação exige `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `FEEDBACK_EMAIL_FROM` e `INVITATION_EMAIL_FROM`. Os e-mails de primeiros passos, os avisos de uso e os anúncios de [Escolher os e-mails que você recebe](/docs/notifications-and-inbox#product-emails) também exigem `PRODUCT_EMAIL_FROM`; sem ela, a instância não envia nenhum deles e as configurações da conta ocultam seus interruptores. `console` não é permitido em produção; SMTP Auth é configurado separadamente. O Web Push não exige nenhuma variável em uma instância auto-hospedada servida por HTTPS: sem `MINDDY_PUBLIC_VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY`, a instância cria o próprio par na primeira inicialização e o guarda no banco de dados dela, e `VAPID_SUBJECT` usa por padrão o endereço da instância. Um par definido no arquivo tem prioridade; defina as duas metades ou nenhuma. As assinaturas existentes dependem do par em uso. Os navegadores então recebem as notificações direto da instância, pelo serviço de push do fabricante, que vê o endereço da instância e o tamanho de cada mensagem, nunca o conteúdo; os dispositivos precisam de acesso à internet para chegar a esse serviço. Os aplicativos para iOS, macOS e Windows não recebem notificações push de uma instância auto-hospedada. Veja [Verificar as notificações push](/docs/instance-administration#push). Analytics exige chave e host PostHog; rastreamento de erros exige `MINDDY_PUBLIC_ERROR_TRACKING=1`. O instalador oferece `application-email` e `web-push`, mas o operador precisa fornecer as credenciais externas. Não use remetentes minddy ou credenciais das versões nativas em outras instâncias.

### Compartilhar uma IA da instância {#instance-ai}

Uma instância self-hosted não tem IA compartilhada por padrão. Cada pessoa adiciona a própria chave de provedor em **Configurações da conta** → **IA**, e uma conta sem chave não tem os recursos de IA. A instalação não exige nenhuma chave de IA.

Para dar IA a todas as contas, adicione um ou mais provedores na aba **IA** do painel de administração, em **Provedores** ([adicionar os provedores](/docs/instance-administration#ai-providers)). Ela oferece os mesmos provedores que as configurações de IA da conta: OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen e qualquer endpoint compatível com OpenAI. O provedor verifica cada chave antes de ela ser salva, a chave fica guardada com criptografia e vale em até um minuto, sem reiniciar. Uma chave do OpenRouter também pode ser definida em `OPENROUTER_API_KEY` no arquivo de ambiente; reinicie a aplicação depois de editá-lo. Cada conta passa então a ver a **IA da instância** nas suas [configurações de IA](/docs/ai-settings-and-usage#ai-keys-and-models) e ainda pode adicionar as próprias chaves e escolher um provedor para cada uso.

As chamadas vão para cada provedor exatamente como com a chave própria de um membro para esse provedor. A mesma aba escolhe um provedor para os modelos de linguagem, um para os embeddings e um para a transcrição, e depois os modelos deles ([escolher os modelos](/docs/instance-administration#models)). Até você escolher, cada tipo passa pelo OpenRouter quando a instância o tem e, senão, pelo primeiro provedor que oferece esse tipo de modelo. Alguns provedores não têm todos os tipos: a Anthropic não tem modelo de embeddings nem de transcrição, por exemplo. Só com a Anthropic, o ditado, a busca pelo sentido e **Indexar tickets** ficam ocultos para as contas sem chave própria para esse tipo. O modelo de decisão só passa pelo OpenRouter: sem ele, as decisões vão para o modelo de linguagem das **Tarefas simples**.

Um modelo que você não escolhe segue a [configuração recomendada](/docs/recommended-models) do minddy, que a instância lê no minddy Cloud no máximo a cada seis horas, com uma solicitação anônima que não envia nada sobre a instância. É a única solicitação que uma instância auto-hospedada faz ao minddy por conta própria. Defina `MINDDY_RECOMMENDED_MODELS_URL=off` para interrompê-la: valem então os modelos embutidos no minddy. Aponte-a para o `/api/recommended-models` de outra instância para seguir essa instância. Quando um provedor é removido, os tipos que passavam por ele vão para outro provedor, com os modelos padrão dele, e a aba **IA** avisa em cada cartão.

Você paga a cada provedor o que todas as contas usam. Por padrão nenhuma conta tem limite: para definir um, dê às contas um plano em **Planos de uso**, na aba **Custos** ([limitar as contas](/docs/instance-administration#usage-plans)). Acompanhe o gasto na mesma aba e defina um limite de crédito em cada chave, no provedor dela, para limitar o total. Só o OpenRouter devolve o preço de cada chamada, então a aba **Custos** calcula o preço das chamadas dos outros provedores a partir dos tokens, e um modelo que o OpenRouter não lista tem preço desconhecido. As chamadas anônimas (a demonstração de ditado da página inicial e as respostas do FAQ) nunca usam essas chaves. Remover todos os provedores desativa a IA da instância; as contas sem chave própria perdem então os recursos de IA.

### Conectar Git e execução de código {#git-and-code}

GitHub.com e GitLab.com são suportados; GitHub Enterprise Server e GitLab próprio não são.

Sem um app próprio, o GitHub e o GitLab se conectam pelo relay do minddy, que usa o GitHub App e o aplicativo do GitLab do minddy; nenhuma variável é necessária. A instância se registra no relay na primeira conexão ou quando você clica em **Registrar agora** em **Git**, na aba **Instância** do [painel de administração](/docs/instance-administration#git), que também mostra por que um registro falhou. Pelo relay, o minddy recebe o ID e o nome de host da instância, emite tokens de acesso de curta duração, cuida dos logins no GitHub e no GitLab (o token de renovação do GitLab passa por ele), encaminha os eventos dos repositórios vinculados e mantém a lista de repositórios vinculados. Tickets, páginas, comentários e o restante do conteúdo dos projetos ficam na instância.

Para usar seu próprio app, crie um GitHub App ou um aplicativo OAuth do GitLab e defina as variáveis dele (`GITHUB_APP_*`, `GITLAB_OAUTH_*`): as novas conexões com essa forja deixam de passar pelo relay. Para desativar o relay, execute o instalador com `--no-forge-relay` ou defina `MINDDY_FORGE_RELAY=0`; com `MINDDY_CONFIG_OVERRIDES=1`, o interruptor **Relay do minddy** em **Git** faz o mesmo. As conexões feitas pelo relay continuam a usá-lo até serem reconectadas, mesmo depois que você configura seu próprio app. Desativar o relay as interrompe até você reconectá-las pelo seu próprio app. O relay só encaminha eventos para um endereço acessível pela internet: em uma instância local ou em um endereço de rede privada, as pull requests são atualizadas quando você as abre e os commits da branch padrão a cada 15 minutos, mas os tickets sincronizados e as menções ao Numo feitas na forja não chegam.

O Numo não executa código, então o servidor de referência não precisa de runner de código nem de sandbox, e nenhum serviço recebe o socket do Docker. Configurações deixadas por uma release anterior, como `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` e as credenciais do Vercel Sandbox, são ignoradas; remova-as do ambiente protegido.

## Expor origens e operar tarefas agendadas {#proxy-network-and-jobs}

Um serviço público exige proxy TLS e redirect de HTTP para HTTPS. As origens minddy e Supabase, redirects Auth, callbacks OAuth e cabeçalhos precisam concordar. Não exponha PostgreSQL, Studio ou portas internas. No perfil full, o proxy encaminha só as APIs do Supabase (`/auth/v1`, `/rest/v1`, `/realtime/v1`, `/storage/v1`, `/functions/v1`, `/graphql/v1`) e responde 404 no resto; abra o Studio por um túnel SSH para `127.0.0.1:8001` no servidor. No perfil full, o servidor usa `http://api-gw:8000` internamente, enquanto navegador e links preservam a origem pública do Supabase. HTTP privado exige `localhost` ou uma rede IPv4 privada confiável, sem encaminhamento de portas do roteador.

Atrás de uma CDN ou de outro proxy reverso, diga ao Caddy do perfil de referência quais conexões vêm dele: defina `MINDDY_TRUSTED_PROXIES` com as faixas de endereços dele, separadas por espaços, e `MINDDY_CLIENT_IP_HEADER` com o cabeçalho que traz o endereço do visitante. Para a Cloudflare, use as faixas que ela publica e `CF-Connecting-IP`. O Caddy então repassa o endereço do visitante ao minddy, que conta seus limites de requisições por endereço, e ao Supabase; em qualquer outra conexão, ele ignora esse cabeçalho. Sem essas variáveis, todos os visitantes atrás do proxy compartilham o endereço dele e, com isso, os mesmos limites.

![Diagrama: Proxy HTTPS público. Origens app e Supabase públicas. Banco e portas internas privadas. Tarefas autenticadas; paradas em manutenção.](/documentation/pt-BR/proxy-network-and-jobs-flow.svg)

### Fornecer agendamento autenticado {#schedules}

Os perfis Compose de referência iniciam o agendador, e o instalador gera `CRON_SECRET`. Uma implantação personalizada a partir do código precisa fornecer um agendador HTTP equivalente. Cada requisição envia `Authorization: Bearer <CRON_SECRET>`; um valor vazio ou errado retorna 401. Não registre esse cabeçalho. Os horários listados abaixo estão em UTC e pertencem a esta versão. Use as rotas da versão instalada, pois elas podem mudar.

O agendador de referência não tem uma lista própria. A cada minuto, ele pergunta a `/api/cron/schedule` quais tarefas estão devidas, chama cada uma e informa a execução ao app. Uma tarefa está devida quando seu último horário programado é posterior à sua última execução registrada, então uma passagem perdida enquanto o servidor ou o agendador estavam parados roda uma vez quando ele volta a iniciar, nunca uma vez por ocorrência perdida. Uma execução que falhou é tentada de novo 15 minutos depois e, em seguida, em intervalos cada vez maiores, até dar certo ou chegar o próximo horário programado. Um agendador próprio que chama a tabela abaixo a cada minuto continua funcionando, mas não recupera nada e deixa **Tarefas agendadas** vazio no painel de administração. Para ter as duas coisas, rode `deploy/self-hosted/scheduler.mjs` da versão com `CRON_SECRET` e `MINDDY_SCHEDULER_URL`.


Em relação ao agendador da v0.11.0, esta versão acrescenta `numo-turns`, `forge-relay-maintenance`, `page-materialization`, `issue-index` e `smart-fill-reevaluation` e não chama mais `/api/cron/agent-drain` nem `/api/cron/automations`, removidos junto com o trabalho de código do Numo e as automações de projeto. Um agendador personalizado copiado da v0.11.0 precisa ser atualizado conforme esta tabela.

| Endpoint | Horário (UTC) |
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

### Parar tarefas em manutenção {#maintenance}

Antes de backup ou migração, pare agendador, aplicação, workers e API pública. Parar apenas o servidor web ainda permite gravações diretas. Verifique em manutenção com entradas e jobs fechados e reabra somente após conferir banco, Auth, Storage e aplicação. Se um job não iniciar, verifique agendador, origem e segredo em privado. Rotinas e lembretes do Numo exigem o servidor, não um desktop aberto.
