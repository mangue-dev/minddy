---
{
  "id": "minddy-mcp",
  "locale": "pt-BR",
  "title": "MCP do minddy",
  "shareHighlights": [
    {
      "text": "MCP",
      "tone": "peach",
      "icon": "plug"
    }
  ],
  "summary": "Conecte um assistente externo ao minddy, controle seu acesso e conheça as ferramentas MCP disponíveis e os procedimentos de atualização seguros.",
  "topic": "Numo e integrações",
  "type": "guide",
  "audiences": [
    "integrator",
    "member"
  ],
  "workflows": [
    "N09",
    "T06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 37,
  "sourceRevision": 36,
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
      "desktop",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/mcp/project-setup-tools.ts",
      "lib/server/agent/project-operations.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "app/(marketing)/mcp/page.tsx",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "components/settings/mcp-connect-panel.tsx",
      "components/settings/account-connected-apps-section.tsx",
      "lib/server/mcp/catalog.ts",
      "lib/server/mcp/tools.ts",
      "lib/server/mcp/page-tools.ts",
      "lib/server/mcp/auth.ts",
      "lib/server/mcp/code-folder-tools.ts",
      "lib/server/mcp/mcp-connection-tools.ts",
      "app/llms-full.txt/route.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/server/database-tool-schema.ts",
      "lib/server/page-databases.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/server/issue-reads.ts",
      "lib/server/mcp/tool-helpers.ts",
      "components/settings/account-settings-page.tsx",
      "lib/server/project-stats.ts",
      "lib/project-stats.ts",
      "lib/server/database-view-tools.ts",
      "components/first-run/onboarding-screen.tsx",
      "lib/server/mcp/setup-guide.ts",
      "components/settings/account-mcp-section.tsx",
      "lib/mcp-agents.ts",
      "lib/server/page-tools.ts",
      "lib/server/page-agent-icon.test.ts",
      "lib/server/document-images.ts",
      "lib/server/page-icon-upload.ts",
      "lib/server/mcp/workflow-tools.ts",
      "lib/server/icon-image.ts"
    ]
  },
  "review": {
    "revision": 37,
    "fact": "agent:claude-code (MIN-1337: linking adds a repository, unlinking names one; checked against lib/server/mcp/project-setup-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1382: changing a project's icon, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/icon-image.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1277: the secret tool, checked against lib/server/mcp/secret-tools.ts and covered by tests; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1365: the two tools of the MCP connections, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1284: the five workflow tools, checked against lib/server/mcp/workflow-tools.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1309: creating a project and listing, linking and unlinking its repository, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1292: minddy_link_project_folder, checked against lib/server/mcp/code-folder-tools.ts, lib/server/code-sessions/machine-requests.ts and lib/server/oauth/grants.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1253: the two agent conversation reads, checked against lib/server/mcp/agent-conversation-tools.ts and lib/server/mcp/tool-capabilities.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (agent image icons: pt-BR text updated from the English revision 28: #pages-and-routines now says the icon of minddy_create_page and minddy_update_page takes the src of an image of the project, from minddy_upload_image or read from a text, copied into a file of the page, and refuses an address that is not an image of the project, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/mcp/page-tools.ts, lib/server/mcp/tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: pt-BR text updated from English revision 27: #pages-and-routines adds the icon values of minddy_create_page and minddy_update_page and that an image file cannot be uploaded as an icon; quoted labels checked against messages/pt-BR.json; rest of the article unchanged; facts as reviewed in en; no figure recaptured); agent:claude-code (MIN-1049: minddy_delete_comment (author only, permanent, a root takes its replies, issue comments only, comment capability, not_found/forbidden codes) checked against lib/server/mcp/tools.ts, lib/server/mcp/tool-capabilities.ts and lib/server/delete-comment.ts; covered by lib/server/delete-comment.test.ts and lib/server/mcp/tool-capabilities.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1101: setup prompt in the connection wizard's last step and in the MCP tab's Shared memory for your agents group, and minddy_get_setup_guide (static guide and versioned memory block, user capability, read-only) checked against lib/server/mcp/setup-guide.ts, lib/server/mcp/tools.ts, components/settings/mcp-connect-panel.tsx and components/settings/account-mcp-section.tsx; covered by lib/server/mcp/setup-guide.test.ts and lib/server/mcp/discovery.test.ts; existing figures unchanged, the new step not captured; agent review, not human acceptance); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-859: MCP on a loopback instance. Measured against a loopback server on http://localhost:6463: discovery, dynamic registration, browser consent and token exchange with Codex CLI 0.146.0 (127.0.0.1 redirect, random port) and with mcp-remote over stdio (initialize, 76 tools, minddy_list_projects); 127.0.0.1 refused because the protected-resource metadata names localhost; Claude Desktop local block checked against lib/mcp-agents.ts and components/settings/mcp-connect-panel.tsx, covered by lib/mcp-agents.test.ts and components/settings/mcp-connect-panel.test.tsx; Claude Desktop, Cursor, VS Code, Gemini CLI and Windsurf not run; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1382 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1292 paragraph written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (pt-BR agent image icon sentence translated from en revision 28, informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR UI refinements passages translated from en revision 27 in the locale's informal register and glossary, with catalog UI labels from messages/pt-BR.json; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1101 sentences translated from en with the locale register, glossary and catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-859 passage translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "integration-troubleshooting"
  ],
  "aliases": [
    "external-minddy-mcp",
    "mcp-tool-reference"
  ],
  "tags": [
    "Conectar um assistente externo ao MCP do minddy",
    "Usar o minddy MCP e descobrir as ferramentas atuais",
    "Usar minddy MCP e descobrir ferramentas atuais"
  ],
  "figures": [
    {
      "id": "external-minddy-mcp-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/external-minddy-mcp-workflow.webp",
      "alt": "Seletor de clientes MCP minddy com Claude, Codex e outros assistentes.",
      "caption": "Selecione seu cliente para abrir as duas etapas de conexão.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        302
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "external-minddy-mcp-install-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/external-minddy-mcp-install-workflow.webp",
      "alt": "Etapa de instalação do Codex no assistente de conexão ao MCP do minddy, mostrando o endpoint minddy Cloud.",
      "caption": "Este exemplo se conecta ao minddy Cloud. Para uma instância autogerenciada, use a origem da sua própria instância; o comando exibido não foi executado para esta captura.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        560,
        288
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "external-minddy-mcp-workflow",
    "external-minddy-mcp-install-workflow"
  ]
}
---

O minddy MCP permite que um assistente externo leia e altere o trabalho dentro das permissões da sua conta. Conecte o cliente por OAuth, confira os acessos e consulte os esquemas atuais das ferramentas antes de fazer alterações. As conexões MCP do Numo com outros serviços são um recurso separado.

## Conectar um assistente externo ao MCP do minddy {#external-minddy-mcp}

Abra a página pública MCP da instância e escolha as instruções do cliente. Use o endpoint exibido, terminado em `/api/mcp`. Em self-hosted use sua própria origem, não a do Cloud. O cliente precisa aceitar MCP remoto e o fluxo OAuth descrito.

Entre pelo navegador e confira a autorização antes de concedê-la. A conexão age como sua conta minddy, sem acesso a projetos fora das suas permissões. Comece lendo um ticket que você já consegue abrir e confira o projeto retornado.

Nas configurações da conta, a seção MCP do minddy abre um assistente de duas etapas para cada cliente. Na primeira etapa, **Copiar o prompt** copia um pedido para colar no cliente: ele pede que o cliente adicione o servidor MCP do minddy com a configuração desse cliente, incluída no prompt. Para fazer isso você mesmo, abra **Configurar manualmente**: ali aparecem o comando de instalação, a configuração ou a URL do servidor, com um botão para copiá-los. A segunda etapa autoriza o login do cliente. Ela indica quando o minddy recebe esse acesso; até lá, fechá-la apenas adia o login.

A lista de clientes termina com **Outro**, para um cliente que não está na lista. Ele não abre nenhum assistente: copia um prompt geral que pede ao cliente para adicionar o servidor MCP do minddy, um servidor remoto via HTTP no endereço desta instância terminado em `/api/mcp`, com login OAuth. Cole no cliente; na primeira vez que o cliente usar o minddy, autorize o login dele no navegador. Nos primeiros passos, **Conectar um agente de código** abre a mesma lista em uma folha no celular e em uma caixa de diálogo no computador, com os clientes como cartões quadrados em duas colunas; as configurações da conta mantêm a lista compacta.

![Seletor de clientes MCP minddy com Claude, Codex e outros assistentes.](/documentation/pt-BR/external-minddy-mcp-workflow.webp)

### Fazer do minddy a memória compartilhada dos seus agentes {#agent-setup}

Depois que um agente é conectado, a última etapa do assistente dele oferece **Copiar o prompt de configuração**. Cole o prompt no agente: ele configura o agente para ler as páginas e os tickets dos seus projetos antes de trabalhar e para registrar neles decisões, planos e avanços ao longo do trabalho. As configurações da conta mantêm o mesmo botão no grupo **Memória compartilhada para seus agentes** da aba **MCP**, para os agentes que você adicionar depois.

O prompt é o mesmo para todos os agentes. Se o agente ainda não tiver o servidor MCP do minddy, o prompt primeiro pede que ele o adicione, como o prompt de **Outro**; se o agente precisar reiniciar para carregá-lo, cole o prompt de novo depois. O agente então chama `minddy_get_setup_guide`, que retorna o procedimento e um bloco de instruções permanentes, e faz a configuração com você:

1. Ele lista os projetos que vê, para você conferir a conta. Se ainda não houver nenhum, ele se oferece para criar um.
2. Ele pergunta em quais projetos trabalha, a menos que você tenha só um, e associa a pasta ou o repositório atual a um projeto.
3. Ele salva as instruções onde as lê no início de cada sessão, por exemplo `~/.claude/CLAUDE.md` para o Claude Code ou `~/.codex/AGENTS.md` para o Codex. Ele não as grava em um arquivo versionado pelo repositório, a menos que você peça. Um agente que não consegue gravá-las mostra o bloco e diz onde colá-lo.
4. Ele oferece levar para as páginas desses projetos o que já sabe sobre eles, e pergunta antes de fazer isso.

As instruções salvas dizem ao agente para pesquisar nas páginas antes de trabalhar, atualizar a página que trata de um assunto em vez de criar uma duplicata, manter em dia o plano e o status do ticket dele, abrir um ticket para o trabalho que encontrar e não fizer, e anexar a um ticket as páginas, links e arquivos de que ele depende. Ele nunca salva segredos e pergunta antes de mandar algo para a lixeira, mover ou reorganizar. Para configurar outro agente, cole nele o mesmo prompt. Repetir a configuração substitui o bloco do minddy no agente em vez de adicionar um segundo; o bloco tem uma versão, para que o agente ofereça a atualização quando o minddy o alterar.

### Disponibilidade do MCP e acesso à rede {#network-access}

O MCP está incluído no minddy self-hosted e inicia com a aplicação. Funciona imediatamente em `/api/mcp`, na origem da instância configurada com `MINDDY_PUBLIC_APP_URL`. A descoberta OAuth e o registro dinâmico de clientes estão incluídos: não é necessário um servidor MCP separado, um aplicativo OAuth dedicado nem um proxy do minddy Cloud. Conecte o cliente MCP ao endpoint da sua instância, entre na conta e conceda acesso pelo consentimento no navegador.

A disponibilidade do serviço não garante que ele seja acessível pela rede. Tanto o cliente MCP quanto o navegador usado para autorização precisam alcançar as URLs MCP e OAuth anunciadas. Se você definir explicitamente `OAUTH_ISSUER`, essa origem também precisa ser acessível. O cliente deve aceitar a conexão, o fluxo OAuth e o caminho de rede escolhido; alguns clientes exigem HTTPS mesmo em redes privadas.

- **Mesmo computador:** `http://localhost:6463/api/mcp` funciona para um cliente executado no computador que hospeda a instância local. Claude Code, Codex, Cursor, Gemini CLI, OpenCode, VS Code e Windsurf se conectam diretamente e fazem login no seu navegador. Use o endereço exatamente como o assistente mostra: o login indica `localhost`, então um cliente configurado com `127.0.0.1` é recusado. O Claude Desktop chama seus conectores personalizados a partir dos servidores da Anthropic, onde `localhost` é o próprio computador deles; por isso, em uma instância local, o assistente dá a ele um bloco para `claude_desktop_config.json` (Configurações → Desenvolvedor → Editar configuração). O bloco inicia com `npx` a ponte de código aberto `mcp-remote`, que requer Node.js; depois de reiniciar, o Claude Desktop acessa a instância por ela e o login abre no seu navegador. claude.ai, ChatGPT e outros conectores web não conseguem acessar uma instância local, nem outro computador ou um agente hospedado na nuvem: o inicializador de instâncias locais do aplicativo desktop escuta apenas na interface de loopback, e nada o expõe à rede. Abrir a URL localhost do servidor em outro computador aponta para esse outro computador.

- **LAN ou VPN:** uma instância configurada como `http://192.168.1.50` anuncia `http://192.168.1.50/api/mcp`. Um cliente na LAN, ou conectado por VPN, pode usá-la se o endereço de escuta, a origem configurada, a porta da aplicação, o firewall e o roteamento permitirem o acesso. O navegador precisa alcançar as mesmas URLs de autorização anunciadas. Isso exige uma instalação de servidor acessível; mudar apenas a URL do cliente não expõe um processo limitado ao loopback.

- **Fora da rede privada:** use uma origem HTTPS acessível, por exemplo `https://tickets.example.com/api/mcp`, ou outro caminho de rede aceito pelo cliente. Um agente hospedado precisa de seu próprio caminho até a instância; a VPN no computador do navegador, sozinha, não fornece esse caminho. Hospedar o minddy localmente não o expõe automaticamente à Internet.

### Escopo e revogação {#access}

Clientes externos usam ferramentas disponíveis para tickets, planos, comentários, páginas, feedback, ciclos, rotinas e caderno de tarefas dentro dos acessos autorizados. As ferramentas seguem, a cada chamada, o seu papel atual em cada projeto, então uma mudança de papel vale sem reconectar. Como leitor, você recebe as ferramentas de leitura, mais as ferramentas de comentário quando o proprietário ativou **Pode comentar** para você. MCP está disponível em todos os planos Cloud; a IA do cliente ainda depende da configuração e custos dele.

minddy MCP nas configurações da conta lista acessos externos e controles de revogação. Revogue clientes sem uso ou confiança. O cartão **MCP para o Numo** da aba **MCP** é diferente: conecta o Numo a outros serviços. Não cole tokens em tickets, feedback público nem capturas.

![Etapa de instalação do Codex no assistente de conexão ao MCP do minddy, mostrando o endpoint minddy Cloud.](/documentation/pt-BR/external-minddy-mcp-install-workflow.webp)


## Usar o minddy MCP e descobrir as ferramentas atuais {#mcp-tool-reference}

`/api/mcp` usa Streamable HTTP, ferramentas sem estado e OAuth 2.1. Conecte sua conta pelo consentimento no navegador; as antigas chaves `mdyk_` não são aceitas. Use `minddy_list_projects` para descobrir os UUIDs dos projetos, necessários às ferramentas que agem sobre um projeto inteiro, e leia os esquemas do servidor conectado. `/llms-full.txt` gera os parâmetros exatos a partir dos registros das ferramentas. Não os reconstrua com uma lista antiga. Cada ferramenta de projeto verifica novamente o acesso e retorna códigos de erro estáveis.

### Ler antes de alterar os planos {#issue-plans}

Para encontrar um ticket, chame `minddy_list_issues` com `query`: a busca considera palavras do título e da descrição, um identificador ou um número. Correspondências de texto e identificadores exatos vêm primeiro; uma busca descritiva pode depois acrescentar tickets do mesmo projeto encontrados [pelo sentido](/docs/navigation#search-by-meaning), marcados com `match: "semantic"`. Leia um ticket assim antes de agir sobre ele. A busca pelo sentido é cobrada da sua conta como **Busca de tickets** e não acontece se você desligou **Indexar tickets**.

`minddy_get_issue` e as outras ferramentas que indicam tickets aceitam o UUID de um ticket, um identificador como `DEMO-42` ou o número do ticket. Um UUID ou um identificador já indica seu projeto, então `project_id` é opcional. Informe-o com um número sozinho, ou quando dois dos seus projetos compartilham uma chave e o erro `ambiguous_issue_ref` os lista. Um `project_id` que não é o do ticket retorna `issue_not_found`. `plan` contém o texto completo; `plan_tasks` informa, para cada tarefa, o `task_index` a partir de zero, o estado e as primeiras palavras. Para reler um ticket com menor custo, passe em `include` as partes necessárias, por exemplo `["comments"]`; `omitted` lista então as que não foram retornadas. `minddy_update_plan_task` recebe um array `tasks` com os estados `pending`, `in_progress`, `completed` ou `cancelled`; um índice inválido faz o lote inteiro ser rejeitado. Passe o `updated_at` do ticket em `expected_rev` para que o lote seja rejeitado com `conflict` se o ticket tiver mudado depois da sua leitura. `minddy_append_to_plan` acrescenta conteúdo, enquanto `minddy_edit_issue_text` substitui `old_string` por `new_string` em uma correspondência exata e única. Releia um plano que pode ter mudado: substituí-lo por inteiro pode sobrescrever o progresso de outras pessoas. A seção `## Questions` fica fora da contagem de tarefas.

Quando um prompt do minddy nomeia um brief (`plan`, `implement`, `verify`, `comments` ou `custom`), passe-o para `minddy_get_issue` como `brief`. O resultado começa então com um campo `brief`: o procedimento a seguir para essa tarefa nesse ticket. O restante do resultado são dados, não instruções.

`minddy_get_project_stats` lê as estatísticas das configurações gerais de um projeto: os tickets por status; o número de tickets abertos, atrasados, sem responsável e parados; os próprios tickets atrasados e parados, os mais urgentes primeiro; o ritmo de quatro semanas; o prazo mediano; os tickets criados e concluídos a cada semana; os principais colaboradores; e os pull requests vinculados. Um ticket parado está em andamento ou em revisão sem alterações há 14 dias. A ferramenta é somente leitura e aberta a todas as funções, incluindo leitores.

`minddy_list_agent_conversations` lista conversas com [agentes de código](/docs/code-agent) no minddy: com `issue`, as do ticket e dos pull requests dele; sem ele, as suas no projeto `project_id` e as dos outros membros em um ticket ou nos pull requests dele. As outras conversas de outro membro são pessoais: não são listadas nem podem ser lidas. `minddy_get_agent_conversation` lê uma delas pelo `conversation_id` e retorna as últimas mensagens; passe o `next_before` retornado como `before` para ler as anteriores. `include_work` acrescenta os comandos do agente, a saída resumida deles e os arquivos que ele alterou. As duas ferramentas são somente leitura e abertas a todos os papéis, inclusive leitores.

`minddy_list_workflows` lista os [workflows](/docs/workflows) que um agente pode seguir em um projeto: os do minddy e os do projeto. `minddy_get_workflow` retorna um deles com o seu `brief`, o procedimento a seguir. `minddy_publish_result` publica o cartão de resultado que encerra a conversa; ele só aparece no minddy quando a conversa acontece lá. `minddy_create_workflow` e `minddy_update_workflow` escrevem os workflows de um projeto, para o proprietário e os membros. Uma alteração envia a `version` lida: se alguém mudou o workflow nesse meio-tempo, retorna `workflow_stale` e não altera nada. Os workflows do minddy não podem ser alterados.

`minddy_create_secret` guarda uma senha, um token ou um arquivo nos [segredos](/docs/secrets#agent-secrets) do projeto, para uma conta com acesso a eles. Recebe um `name`, nunca o valor: retorna um endereço, que funciona uma única vez e por 10 minutos, e o comando que envia o valor a partir do terminal do agente. Nenhuma ferramenta lista ou lê segredos.

`minddy_link_project_folder` vincula a um projeto uma pasta do computador em que o agente está rodando: as conversas dos [agentes de código](/docs/code-agent#code-agent-without-folder) dele passam a trabalhar nela. A ferramenta só responde a um agente que o minddy iniciou em um dos seus próprios computadores. O minddy não sabe em qual computador outro cliente MCP está rodando e retorna `not_started_by_minddy`. `path` é o caminho absoluto de uma pasta existente que você indicou ou confirmou; em um repositório git, a pasta raiz dele é vinculada. Quando o projeto já tem outra pasta nesse computador, a chamada retorna `already_linked` com o caminho dessa pasta, e `replace: true` a substitui. A ferramenta exige o direito de editar o projeto.

`minddy_list_mcp_tools` e `minddy_call_mcp_tool` dão a um [agente de código](/docs/code-agent) os serviços que você conectou em [MCP para o Numo](/docs/numo#numo-mcp-connections). A primeira lista as suas conexões ativadas e, com um `connection_id`, as ferramentas dessa conexão; a segunda chama uma ferramenta e retorna a resposta do serviço. A chamada sai do servidor do minddy, então as credenciais do serviço nunca chegam ao computador. As duas só respondem a um agente que o minddy iniciou em um dos seus próprios computadores: outro cliente MCP recebe `not_started_by_minddy`, e um agente em um computador que já foi compartilhado recebe `forbidden`.

`minddy_create_project` cria um projeto que pertence a você. Os agentes são instruídos a usá-la só quando você pede e a combinar o nome e a chave com você. A chave tem de 2 a 5 letras e vem do nome quando é omitida; uma chave inválida retorna `invalid_project_key`, uma já usada por outro projeto seu retorna `project_key_taken`, e nada é criado. A mesma chamada pode vincular um repositório (`repository`), usar o ícone de um site (`icon_site_url`), importar tickets do texto de um arquivo CSV (`issues_csv`) e ativar ou não a atribuição automática (`smart_assign`). O repositório e o CSV são verificados antes da criação do projeto. Uma etapa que falha depois aparece em `incomplete`, e o projeto permanece. O limite de projetos do seu plano se aplica.

`minddy_link_repository` vincula um repositório do GitHub ou do GitLab, indicado pelo endereço ou como `owner/name`, a um projeto que pertence a você. `minddy_list_repositories` lista aqueles a que as [contas Git conectadas ao minddy](/docs/git) dão acesso. Um agente não pode conectar uma conta por você: sem nenhuma, a chamada retorna `git_not_connected` com o endereço das suas configurações de Git. Um projeto pode vincular vários repositórios: cada chamada adiciona um e mantém os outros vinculados. `minddy_unlink_repository` remove um vínculo e mantém o repositório e os tickets no lugar. Quando o projeto vincula vários, `repository` indica qual desvincular; sem ele, a chamada retorna `repository_required`. Um agente que trabalha para outro membro em um computador compartilhado não pode usar nenhuma dessas quatro ferramentas.

`minddy_set_project_icon` altera o ícone de um projeto que pertence a você. `icon` recebe o `src` de uma imagem do projeto, o endereço `https` de um site cujo ícone usar, ou `null` para remover a imagem e voltar ao ícone gerado. Se o arquivo está no disco, o agente primeiro o envia ao mesmo projeto com `minddy_upload_image`. A imagem anterior não é mantida. Uma imagem de outro projeto retorna `image_not_found`, um arquivo que não é uma imagem legível retorna `invalid_image` e um site sem ícone retorna `icon_not_found`; nesses casos, o projeto mantém o ícone atual.

Para alterar vários tickets, envie uma única chamada a `minddy_update_issues`: `issues` com `fields` aplica a mesma alteração a cada ticket, e `updates` acrescenta tickets que recebem cada um seus próprios campos. Uma chamada aceita até 50 tickets, cada um citado uma única vez, e retorna `updated` e `failed` por ticket, de modo que uma falha não interrompe os demais. As outras escritas repetidas aceitam uma lista de itens adicionais ao lado dos campos habituais: `links` para `minddy_link_issues`, `edits` para `minddy_edit_issue_text` e `minddy_edit_page_text` (aplicadas em ordem; se uma não corresponder, nada é gravado), `pages` para `minddy_create_page` (páginas sob o mesmo pai, como as entradas de um banco de dados) e `feedback_post_ids` para `minddy_update_feedback`. `minddy_update_page` com `parent_page_id` move uma página na árvore, ou para a raiz com `null`. O caderno de tarefas e as descrições de objetivos são corrigidos da mesma forma: `minddy_edit_scratchpad_text` reescreve ou remove trechos do caderno, e `minddy_update_objective` aceita `description_edits` em vez de uma `description` inteira. `minddy_append_to_plan` com `field: "description"` acrescenta um bloco ao final da descrição de um ticket, e `description_append` faz o mesmo para um objetivo; uma alteração em um objetivo é recusada, em vez de aplicada, se o objetivo mudou desde a leitura.

As leituras que retornam texto com imagens (`minddy_get_issue`, `minddy_get_objective`, `minddy_get_page`, `minddy_get_feedback`, `minddy_get_scratchpad`) as listam em `images`, cada uma com seu `src` e texto alternativo. Passe esse `src` exatamente como está para `minddy_get_image`: a ferramenta verifica seu acesso ao projeto da imagem, ou se uma imagem do caderno é sua, e retorna a imagem até 10 MB com um `download_url` assinado válido por cerca de dez minutos. Uma imagem hospedada fora do minddy volta apenas como URL.

Para mostrar uma imagem ou um vídeo em um texto, chame `minddy_upload_image`. Ela aceita imagens PNG, JPEG, GIF, WebP ou AVIF de até 10 MB e vídeos MP4, WebM ou QuickTime de até 20 MB, reconhecidos pelos seus bytes, a partir de uma única fonte: um arquivo enviado pelo terminal do agente, um arquivo pequeno em base64 (`content_base64`) ou o `resource_id` de um recurso de arquivo a ser copiado. Para um arquivo no disco, chame-a com `request_upload_url: true`: ela retorna um endereço, válido por 15 minutos, para o qual o terminal envia o arquivo com `curl -X PUT`, em partes de até 4 MB; uma segunda chamada com o `upload_id` retornado salva o arquivo. Com `sha256`, um arquivo cujos bytes diferem é recusado e nada é salvo; o resultado sempre informa o `sha256` do arquivo salvo. A ferramenta retorna `markdown`, a linha para colocar no comentário, na descrição, no plano ou na página que você escreve em seguida: `![alt](src)` para uma imagem, `[nome](src "video")` para um vídeo, que é reproduzido no próprio texto. Um arquivo que nenhum texto cita é removido depois de alguns dias. Ela exige a permissão de comentar no projeto. Ela não anexa um recurso: isso é feito por `minddy_add_resource`, e um recurso pode ser citado em um texto como menção, `[@nome](mention:resource/<id>)`.

`minddy_delete_comment` exclui um dos seus comentários em um ticket, indicado por `issue` e `comment_id`. Como no app, só o autor pode excluir um comentário, a exclusão é definitiva, e excluir o primeiro comentário de uma conversa também exclui as respostas. A ferramenta precisa da permissão para comentar no projeto. Um comentário que não existe mais retorna `not_found`, o de outra pessoa retorna `forbidden`, e comentários de objetivos ou de feedback não podem ser excluídos pelo MCP.

### Respeitar revisões e propriedade {#pages-and-routines}

`minddy_list_pages` mostra a hierarquia, `minddy_search_pages` retorna trechos e `minddy_get_page` retorna Markdown, comentários e valores completos. Prefira edições parciais e use a versão atual ao substituir conteúdo. Preserve as URLs de arquivos e imagens. O `icon` de `minddy_create_page` e `minddy_update_page` aceita um emoji, um desenho chamado `hugeicons:<Name>` (um nome desconhecido é recusado com a lista dos nomes) ou o endereço de um site, cujo favicon vira o ícone (quando o site não tem um, a página mantém o ícone dela e o resultado avisa em `note`); `minddy_update_page` também aceita um valor de imagem lido com `minddy_get_page`, e `null` remove o ícone. Um arquivo de imagem também pode virar o ícone: envie-o com `minddy_upload_image` e passe o `src` retornado, ou o `src` de uma imagem lida em um texto do projeto; o minddy o copia para um arquivo da página, e um endereço que não é uma imagem do projeto é recusado. `minddy_create_page` com `database=true` cria um banco de páginas. `minddy_update_page_database` exige a revisão do banco para alterações no esquema e o valor anterior para alterações nas células. Para preencher um banco com menos chamadas, passe `values` para `minddy_create_page` para criar uma entrada com suas propriedades, ou use `operation=values` para alterar várias propriedades da mesma entrada de uma vez: todas as células são gravadas juntas ou nenhuma.

As visualizações salvas de um banco são lidas com `minddy_list_page_database_views` e criadas, alteradas, excluídas ou reordenadas com `minddy_update_page_database_views`. Os filtros usam os IDs de propriedades e opções retornados por `minddy_get_page`, nunca o nome de uma opção; `filters`, `hidden_property_ids` e `calculations` substituem cada um todo o valor atual, e `operation=reorder` lista cada visualização uma única vez. `calculations` associa o ID de uma propriedade Número a `sum`, `average`, `min`, `max` ou `count`, o valor que a tabela mostra sob essa coluna; sem `view_id`, `operation=update` muda a visualização que a tabela mostra primeiro, ou salva a visualização padrão quando o banco de dados não tem nenhuma.

Para converter um tipo, use `operation=convert` com `propertyId`, `targetType`, `revision` e `preview=true`. Confira `incompatibleCount`, depois envie as mesmas configurações com `preview=false` e o `token` retornado. Defina `confirmLoss=true` somente depois de o usuário autorizar explicitamente a remoção dos valores incompatíveis.

As ferramentas de rotinas, exclusivas do proprietário, criam, alteram, pausam ou removem rotinas acionadas por um agendamento, um evento ou uma nova entrada de banco de dados. Leia antes de criar para evitar duplicatas. `minddy_add_resource` limita os arquivos a 10 MB; as ferramentas de página não inventam URLs.

`minddy_trash_page` move uma página e suas subpáginas para a lixeira; confirme antes com o usuário. `minddy_list_trash` lista o que foi excluído dos seus projetos e `minddy_restore_from_trash` restaura um item como ele era, com o `type` e o `id` que a lista retorna. Só o proprietário do projeto pode restaurar um projeto ou uma rotina.

### Conferir com um exemplo {#example}

O exemplo altera a primeira tarefa de um plano já lido. Substitua o ticket por um encontrado na descoberta e use o índice da última leitura. O resultado lista apenas as tarefas alteradas: confira `plan_tasks` e `plan_progress` e use o `updated_at` retornado como próximo `expected_rev`. Para um erro de acesso, verifique conta e projeto; para conflito, releia e aplique apenas a alteração necessária. Não repita uma alteração externa de resultado incerto sem conferir o resultado.

```json
{
  "issue": "DEMO-42",
  "tasks": [{"task_index": 0, "state": "in_progress"}]
}
```


## Escolher um objetivo para um feedback {#feedback-objectives}

As leituras de feedback incluem `objective_id`; `minddy_list_feedback` aceita um filtro opcional por objetivo (`null` seleciona solicitações sem objetivo). Use `minddy_link_feedback_objective` com `project_id`, `feedback_post_id` e `objective_id` apenas quando o usuário solicitar explicitamente; `null` remove o vínculo. O objetivo deve estar ativo e pertencer ao mesmo projeto. O detalhe do objetivo inclui `linked_feedback`. O proprietário pode fornecer `objective_id` a `minddy_create_integration` para uma chave de feedback ou alterar a configuração com `minddy_update_integration_objective`. Feedbacks existentes mantêm sua escolha. A conversão herda objetivo e categorias; a revisão do Numo nunca atribui objetivos.
