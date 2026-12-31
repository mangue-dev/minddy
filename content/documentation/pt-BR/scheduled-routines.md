---
{
  "id": "scheduled-routines",
  "locale": "pt-BR",
  "title": "Rotinas",
  "shareHighlights": [
    {
      "text": "Rotinas",
      "tone": "lavender",
      "icon": "routine"
    }
  ],
  "summary": "Inicie o Numo por agenda, evento de ticket, feedback ou nova entrada de banco de dados: crie uma rotina, adicione condições e revise as execuções.",
  "topic": "Numo e integrações",
  "type": "guide",
  "audiences": [
    "owner"
  ],
  "workflows": [
    "N06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 24,
  "sourceRevision": 24,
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
      "content/knowledge/productivity.md",
      "components/routines/create-routine-wizard.tsx",
      "components/routines/routine-detail.tsx",
      "components/routines/routines-panel.tsx",
      "components/routines/routines-home.tsx",
      "components/routines/use-routine-actions.tsx",
      "lib/server/numo/routine-history-prompt.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-nav-model.tsx",
      "lib/routine-schedule.ts",
      "components/routines/routine-schedule-fields.tsx",
      "components/project-context-actions.tsx",
      "lib/server/numo/turn-tool-access.ts",
      "lib/server/code-sessions/routine-runs.ts",
      "lib/code-agent/routine-settings.ts",
      "components/routines/routine-code-fields.tsx",
      "components/workflows/routine-workflow.tsx"
    ]
  },
  "review": {
    "revision": 24,
    "fact": "agent:claude-code (MIN-1281: the agents a routine can start; checked against components/routines/routine-code-fields.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the account a routine's agent runs with; checked against components/routines/routine-code-fields.tsx and lib/code-agent/routine-settings.ts; covered by unit and route tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1381: a board column that becomes empty as a trigger, in #scheduled-routines, checked against lib/server/routine-event-processing.ts, supabase/migrations/20270109200277_routine_column_emptied.sql, components/routines/routine-trigger-fields.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the editor on another event, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1377: code examples and workflows on the Routines page, checked against components/routines/routine-examples.ts, components/routines/routines-home.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the trigger editor, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: the workflow a code agent routine can follow, checked against components/workflows/routine-workflow.tsx; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1362: routines run by a code agent, in #code-agent-routines, and the Chat or Code choice in #scheduled-routines; checked against lib/server/code-sessions/routine-runs.ts, lib/code-agent/routine-settings.ts and components/routines/routine-code-fields.tsx, and walked through on a local build with a simulated computer; the figure shows the trigger editor of a Chat routine, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-865: late scheduled runs and the local-instance note, checked against app/api/routines/[id]/runs/route.ts, lib/routine-schedule.ts, components/routines/routine-schedule-fields.tsx and messages/*.json; not walked through in a browser; figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-1100 routines moved into each project: Routines is a row of a project's sidebar, its list shows that project's routines and a new routine is created in it, without choosing a project; checked against components/project-nav-model.tsx, components/routines/routines-panel.tsx, app/(app)/projects/[id]/routines/page.tsx and messages/*.json; not walked through in a browser; the figure shows the trigger editor, which did not change, kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-924: routine runs never ask questions, and when they notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-983: routines home with the Numo composer, examples and Start from scratch; source audit against the change and catalogs; no browser walkthrough of the procedures; existing figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1068: one sentence in the notifications paragraph on occurrences reading the last five earlier occurrences and the messages they sent, source audit against lib/server/numo/routine-history-prompt.ts, lib/server/routine-runs.ts and lib/server/numo/turns.ts; covered by tests, no browser walkthrough; no figure affected; existing figures kept, not recaptured); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: without a scheduler no New routine and no resume, checked against lib/server/routines.ts, components/project-context-actions.tsx, components/routines/routines-panel.tsx and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-1172: MCP connections in routines by trigger and the note on steps an occurrence could not do, checked against lib/server/numo/turn-tool-access.ts, lib/server/assistant/tool-policy.ts and lib/server/numo/turn-input.ts; covered by tests, no browser walkthrough; no figure affected, existing figures kept, not recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1281 passages written with the catalog's UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1381 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1377 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1362 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-983 passages, UI labels checked against messages/pt-BR.json; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1068 sentence translated from en with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1172 sentences on MCP connections in routines, translated from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "repository-skills",
    "automation-settings"
  ],
  "aliases": [],
  "tags": [
    "Agendar e acompanhar uma rotina do Numo"
  ],
  "figures": [
    {
      "id": "scheduled-routines-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/scheduled-routines-workflow.webp",
      "alt": "Modos Agendado e Evento, um grupo de condições, ícones do aplicativo e botões de informação discretos.",
      "caption": "Demonstração local do editor real de gatilhos. Nenhuma rotina foi salva ou executada.",
      "revision": 24,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        788,
        910
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "scheduled-routines-workflow"
  ]
}
---

## Criar uma rotina {#scheduled-routines}

Somente o proprietário do projeto pode criar, editar ou ativar uma rotina. As rotinas pertencem a um projeto: abra o projeto e depois **Rotinas** na barra lateral dele. Sem nenhuma rotina selecionada, a página mostra o campo de texto do Numo e rotinas de exemplo; o **+** no topo da lista também leva até ela. Descreva a rotina no campo de texto, o que o Numo deve fazer e quando, e envie: a conversa com o Numo ocupa a página, o Numo pergunta o que falta e configura a rotina nesse projeto. Um exemplo em **Destaques**, **Triagem**, **Acompanhamento**, **Relatórios** ou **Planejamento** preenche o campo com as instruções dele, que você pode ajustar antes de enviar. Os exemplos que trabalham no código, em **Code** e alguns em **Destaques**, e os de **Workflows** [iniciam um agente de código](#code-agent-routines) no lugar do Numo. Para configurar você mesmo, escolha **Começar do zero** e escreva as instruções para Numo. Mencione tickets, páginas ou objetivos relevantes. Sem um provedor de IA, a página não tem campo de texto e um exemplo abre **Começar do zero** com as instruções dele. Cada execução tem uma conversa privada com Numo, histórico e ferramentas minddy. As rotinas organizam e acompanham o trabalho, por exemplo uma triagem semanal, uma revisão de tickets parados ou um resumo semanal. Numo não altera o código do repositório: para isso, [execute um agente de código](#code-agent-routines).

Em **Começar do zero**, mantenha **Chat** para uma rotina executada pelo Numo e escolha **Agendado** ou **Evento**. As chegadas a um banco são uma opção da lista de eventos.

- **Agendado:** frequência diária, semanal ou mensal, horário e seu fuso. Confira a prévia da primeira execução.
- **Evento:** criação de ticket, entrada em um status específico, uma coluna do quadro que fica vazia, atribuição, comentário em um ticket acompanhado, recebimento de feedback ou uma nova entrada em um banco. Selecione status, pessoa ou ticket quando solicitado. O gatilho de status inclui tickets criados diretamente nesse status. Uma atribuição exige uma mudança real da pessoa responsável. Um comentário escrito por um leitor não inicia uma rotina de comentário.

Para agir quando uma coluna fica sem tickets, escolha **Coluna fica vazia** e depois a **Coluna** a acompanhar: por exemplo, A fazer, com uma instrução que traz cinco tickets do backlog. A rotina começa quando o último ticket do projeto sai desse status, inclusive para a lixeira. Ela conta todos os tickets do projeto, sejam quais forem os filtros do seu quadro. Tirar vários tickets juntos inicia a rotina uma única vez. Criar ou reabrir um ticket na coluna, ou alterar um ticket de outra coluna, não a inicia; uma coluna que já estava vazia quando você criou a rotina também não. As condições se aplicam ao último ticket que saiu. Se um ticket entrar na coluna durante o atraso ou enquanto as condições aguardam, a espera é cancelada.

Para uma chegada a um banco, escolha **Nova entrada no banco de dados** na lista de eventos e depois um banco de páginas do projeto. Criação, duplicação, importação de banco ou movimentação para esse banco contam como chegada. Restaurar uma entrada não gera outra chegada.

As **Condições** são opcionais: sem filtros, cada evento correspondente pode iniciar a rotina. Defina o atraso separadamente em **Momento de início**. Os pequenos botões de informação explicam a espera e o atraso. Os seletores usam os mesmos indicadores de status, prioridade, categoria e pessoa do minddy. Use as setas e Enter; as listas longas incluem uma busca.

Se necessário, defina uma espera após o evento de 0 a 120 minutos. Mantenha seu fuso no contexto de Numo. Rotinas de evento e banco aguardam chegadas futuras sem próxima data agendada. O processamento automático precisa do scheduler da instância; a execução manual continua disponível. Sem scheduler, o projeto não oferece **Nova rotina** e uma rotina pausada não pode ser retomada.

## Criar condições que podem aguardar {#conditions}

Use **Adicionar condição** para criar um único grupo de até 16 condições. Escolha **Todas as condições** (E) ou **Qualquer condição** (OU) para todo o grupo. Selecione status, pessoa responsável, categoria, prioridade ou esforço; para um banco, sua propriedade tipada. Escolha um operador compatível e um valor. Pessoas, categorias e bancos devem pertencer ao projeto. Não é possível adicionar grupos aninhados. As regras aninhadas salvas mantêm sua lógica; se não puderem ser exibidas como um único grupo equivalente, **Substituir condições** as apaga para criar um grupo novo.

Exemplo: entrada em Triage, com todas as condições exigindo a categoria Backend e a prioridade Alta. Um ticket que chega sem categoria fica aguardando. Adicionar Backend depois pode iniciar a execução. Uma espera consumida não pode iniciar outra execução. Sair do status escolhido cancela a espera; entrar novamente cria outra. Uma reatribuição também substitui a espera anterior.

Uma entrada sem a propriedade exigida aguarda uma edição que satisfaça o filtro. Remover uma propriedade referenciada ou mudar seu tipo mostra um erro de filtro: corrija as condições antes de continuar. A espera configurada também é respeitada quando o filtro é satisfeito mais tarde. O recebimento de feedback inclui conteúdo privado e pendente; Numo não o publica nem contorna a moderação.

![Modos Agendado e Evento, um grupo de condições, ícones do aplicativo e botões de informação discretos.](/documentation/pt-BR/scheduled-routines-workflow.webp)

## Executar um agente de código em horários definidos {#code-agent-routines}

Uma rotina pode iniciar [Claude Code, Codex, Antigravity ou outro agente de código](/docs/code-agent) em um dos seus computadores no lugar do Numo, para trabalhar no próprio código: por exemplo, atualizar as dependências toda segunda-feira ou corrigir os testes que falharam na semana. Em **Começar do zero**, escolha **Code** e escreva a instrução. Depois escolha o computador, a pasta, o agente, a [conta](/docs/code-agent#code-agent-accounts) dele se houver várias, o modelo e o raciocínio dele. **Worktree** vem ativado, então uma execução não mexe no que você está fazendo na pasta do projeto. Em uma rotina existente, o proprietário alterna entre **Chat** e **Code** ao lado de **O que executa esta rotina** e muda essas opções em **Agente e computador**.

Para partir de um exemplo, escolha **Code** na página **Rotinas** do projeto: um cartão abre **Começar do zero** com a instrução, o dia e a hora já preenchidos, e você pode mudar tudo. **Workflows** mostra os workflows que vale a pena repetir, os do projeto e os do minddy. Abra um para ler as etapas e escolha **Transformar em rotina**.

- **Gatilho:** um agente de código só é executado em horários definidos. Ao escolher **Code** em uma rotina iniciada por um evento, o horário dela substitui esse gatilho.
- **Computador:** um dos seus, com o minddy ou o runner na versão 0.60.3 ou posterior. Um computador que um membro compartilha com você não pode executar suas rotinas.
- **Workflow seguido:** opcional. O agente segue então [um dos seus workflows](/docs/workflows#workflow-routine) em cada execução, e a instrução pode ficar vazia.
- **Uso:** cada execução usa a sua própria assinatura do agente, não a IA do minddy, então não há **Limite de gastos**.
- **Configuração:** você mesmo faz. O Numo e as conexões MCP não podem criar uma rotina assim, nem mudar a instrução ou o gatilho dela.

O agente tem acesso total ao computador e não há ninguém para responder a ele. Ele nunca espera uma permissão nem uma resposta: escolhe a opção mais razoável e diz isso no final. Agende apenas instruções que você deixaria rodar sem supervisão, em um repositório em que confia. Veja [Limitar o que o agente pode acessar](/docs/code-runner#runner-limit-access).

Uma execução só começa com o computador ligado e o app para desktop aberto ou o runner em execução. Caso contrário, ela mostra **Aguardando o computador** e começa quando o computador volta. Se várias foram perdidas, só a última é executada. Depois de 7 dias, ou na hora se **Recuperar uma execução perdida** estiver desativado, ela mostra **Perdida: o computador estava desligado**. **Executar agora** exige que o computador esteja online.

Abra uma execução no histórico da rotina para ler a conversa dela e continuá-la. Só você pode abri-la, e ela não aparece na página **Agentes** nem no assistente. Os outros membros veem quando a rotina foi executada e como terminou. Você só recebe um aviso quando uma execução falha: para saber das outras, peça ao agente que abra um pull request ou comente em um ticket.

## Gerenciar e verificar execuções {#runs}

Abra a rotina para consultar as esperas, mudar instruções ou gatilho, pausar ou ler as execuções. Na página dela, o proprietário escreve a instrução diretamente (ela é salva enquanto você digita e continua igual nas suas abas e dispositivos abertos, mesmo quando Numo a reescreve), expande **Gatilho** para mudá-lo, escolhe o **Limite de gastos** e alterna entre **Ativa** e **Pausada** pelo selo de estado no topo. Pausar, excluir ou mudar a configuração invalida as esperas. Retomar passa a ouvir eventos futuros sem repetir chegadas antigas. A execução manual funciona com qualquer gatilho sem aguardar seu evento e também consome orçamento.

Clique com o botão direito em uma rotina da lista para abrir a última execução sem selecioná-la primeiro; **Abrir a última execução** fica indisponível até a rotina ter sido executada. O proprietário do projeto também pode escolher **Executar agora**, **Pausar** ou **Retomar**, **Editar** ou **Mover para a lixeira** no mesmo menu. **Retomar** fica indisponível quando a instância não pode agendar rotinas. Os outros membros só veem entradas que não alteram a rotina. Para criar uma rotina, clique com o botão direito em **Rotinas** na barra lateral do projeto e escolha **Nova rotina**: a página abre no campo de texto.

Mantenha Shift pressionado e clique em rotinas da lista para selecionar várias; um clique no espaço vazio da lista limpa a seleção. **Ações** na barra flutuante, ou Command+K no macOS ou Ctrl+K nos outros sistemas, executa agora as rotinas selecionadas das quais você é proprietário, as pausa ou retoma, ou as move para a lixeira após uma confirmação; rotinas de projetos que não são seus ficam inalteradas, e cada execução consome uso. **Pergunte ao Numo** abre o Numo com todas as rotinas selecionadas no contexto.

Cada execução usa o orçamento de IA do proprietário com limite padrão de 15 % do orçamento mensal, incluindo todas as chamadas ao Numo dessa execução. Abra a conversa para ver origem e resultado. Uma execução roda sem você e nunca faz perguntas: quando uma decisão não cabe ao Numo, como mover para a lixeira ou fazer merge, ela deixa a decisão para você em uma mensagem. Escreva instruções que não esperem sua resposta. Uma execução agendada ou iniciada com **Executar agora** pode chamar suas [conexões MCP](/docs/numo#numo-mcp-connections); uma iniciada por um evento ou por uma nova entrada de banco de dados não pode, porque qualquer ação no projeto pode dispará-la. Quando uma etapa não pode ser feita, por exemplo porque uma conexão falha, a execução diz quais verificações não fez e deixa uma mensagem para você. Consulte os resultados salvos antes de mudar o limite ou tentar novamente. Quando a propriedade é [transferida](/docs/projects#transfer-ownership), as rotinas do antigo proprietário no projeto são pausadas e não podem iniciar novo trabalho; o novo proprietário cria as rotinas que devem continuar.

Uma execução que termina normalmente não envia notificação. Quando encontra algo que exige sua ação, o Numo deixa para você uma [mensagem](/docs/notifications-and-inbox#notifications-and-inbox) que abre o item em questão. Cada execução lê o que as cinco execuções anteriores da rotina encontraram e as mensagens que deixaram para você, então a mesma descoberta chega até você uma única vez, e de novo só se mudar. Você recebe uma notificação automática quando uma execução falha, é interrompida ou esgota o orçamento, e quando uma execução agendada ou disparada por um evento não consegue iniciar. O interruptor **Rotinas** nas [configurações de notificação](/docs/notifications-and-inbox#notification-preferences) controla essas notificações, e **Mensagens do Numo** controla as mensagens.

Uma ocorrência agendada só começa enquanto o agendador da instância está rodando. Se a instância estava parada no horário previsto, ou o computador de uma instância local estava em repouso, a ocorrência roda uma vez quando a instância volta, e sua execução mostra **Executada com atraso: a instância não estava rodando no horário previsto**. Várias ocorrências perdidas geram uma única execução atrasada, não uma para cada. Em uma instância que roda no seu próprio computador, os campos de cadência de uma rotina avisam isso.

As automações de projeto de versões anteriores não são mais executadas e não são convertidas em rotinas. Leia o [guia de transição](/docs/automation-settings) para recriar um fluxo como rotina.

O limite vale quando há orçamento mensal incluído; o modo sem limite com chave pessoal não recebe um orçamento mensal artificial. Uma instância auto-hospedada não tem orçamento incluído, então as rotinas dela não mostram o **Limite de gastos**.
