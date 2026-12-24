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
  "revision": 18,
  "sourceRevision": 18,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-15",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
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
      "lib/server/numo/turn-tool-access.ts"
    ]
  },
  "review": {
    "revision": 18,
    "fact": "agent:claude-code (MIN-865: late scheduled runs and the local-instance note, checked against app/api/routines/[id]/runs/route.ts, lib/routine-schedule.ts, components/routines/routine-schedule-fields.tsx and messages/*.json; not walked through in a browser; figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-1100 routines moved into each project: Routines is a row of a project's sidebar, its list shows that project's routines and a new routine is created in it, without choosing a project; checked against components/project-nav-model.tsx, components/routines/routines-panel.tsx, app/(app)/projects/[id]/routines/page.tsx and messages/*.json; not walked through in a browser; the figure shows the trigger editor, which did not change, kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-924: routine runs never ask questions, and when they notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-983: routines home with the Numo composer, examples and Start from scratch; source audit against the change and catalogs; no browser walkthrough of the procedures; existing figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1068: one sentence in the notifications paragraph on occurrences reading the last five earlier occurrences and the messages they sent, source audit against lib/server/numo/routine-history-prompt.ts, lib/server/routine-runs.ts and lib/server/numo/turns.ts; covered by tests, no browser walkthrough; no figure affected; existing figures kept, not recaptured); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: without a scheduler no New routine and no resume, checked against lib/server/routines.ts, components/project-context-actions.tsx, components/routines/routines-panel.tsx and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-1172: MCP connections in routines by trigger and the note on steps an occurrence could not do, checked against lib/server/numo/turn-tool-access.ts, lib/server/assistant/tool-policy.ts and lib/server/numo/turn-input.ts; covered by tests, no browser walkthrough; no figure affected, existing figures kept, not recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-983 passages, UI labels checked against messages/pt-BR.json; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1068 sentence translated from en with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1172 sentences on MCP connections in routines, translated from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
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
      "revision": 18,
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

Somente o proprietário do projeto pode criar, editar ou ativar uma rotina. As rotinas pertencem a um projeto: abra o projeto e depois **Rotinas** na barra lateral dele. Sem nenhuma rotina selecionada, a página mostra o campo de texto do Numo e rotinas de exemplo; o **+** no topo da lista também leva até ela. Descreva a rotina no campo de texto, o que o Numo deve fazer e quando, e envie: a conversa com o Numo ocupa a página, o Numo pergunta o que falta e configura a rotina nesse projeto. Um exemplo em **Destaques**, **Triagem**, **Acompanhamento**, **Relatórios** ou **Planejamento** preenche o campo com as instruções dele, que você pode ajustar antes de enviar. Para configurar você mesmo, escolha **Começar do zero** e escreva as instruções para Numo. Mencione tickets, páginas ou objetivos relevantes. Sem um provedor de IA, a página não tem campo de texto e um exemplo abre **Começar do zero** com as instruções dele. Cada execução tem uma conversa privada com Numo, histórico e ferramentas minddy. As rotinas organizam e acompanham o trabalho, por exemplo uma triagem semanal, uma revisão de tickets parados ou um resumo semanal; elas não alteram o código do repositório.

Em **Começar do zero**, escolha **Agendado** ou **Evento**. As chegadas a um banco são uma opção da lista de eventos.

- **Agendado:** frequência diária, semanal ou mensal, horário e seu fuso. Confira a prévia da primeira execução.
- **Evento:** criação de ticket, entrada em um status específico, atribuição, comentário em um ticket acompanhado, recebimento de feedback ou uma nova entrada em um banco. Selecione status, pessoa ou ticket quando solicitado. O gatilho de status inclui tickets criados diretamente nesse status. Uma atribuição exige uma mudança real da pessoa responsável. Um comentário escrito por um leitor não inicia uma rotina de comentário.

Para uma chegada a um banco, escolha **Nova entrada no banco de dados** na lista de eventos e depois um banco de páginas do projeto. Criação, duplicação, importação de banco ou movimentação para esse banco contam como chegada. Restaurar uma entrada não gera outra chegada.

As **Condições** são opcionais: sem filtros, cada evento correspondente pode iniciar a rotina. Defina o atraso separadamente em **Momento de início**. Os pequenos botões de informação explicam a espera e o atraso. Os seletores usam os mesmos indicadores de status, prioridade, categoria e pessoa do minddy. Use as setas e Enter; as listas longas incluem uma busca.

Se necessário, defina uma espera após o evento de 0 a 120 minutos. Mantenha seu fuso no contexto de Numo. Rotinas de evento e banco aguardam chegadas futuras sem próxima data agendada. O processamento automático precisa do scheduler da instância; a execução manual continua disponível. Sem scheduler, o projeto não oferece **Nova rotina** e uma rotina pausada não pode ser retomada.

## Criar condições que podem aguardar {#conditions}

Use **Adicionar condição** para criar um único grupo de até 16 condições. Escolha **Todas as condições** (E) ou **Qualquer condição** (OU) para todo o grupo. Selecione status, pessoa responsável, categoria, prioridade ou esforço; para um banco, sua propriedade tipada. Escolha um operador compatível e um valor. Pessoas, categorias e bancos devem pertencer ao projeto. Não é possível adicionar grupos aninhados. As regras aninhadas salvas mantêm sua lógica; se não puderem ser exibidas como um único grupo equivalente, **Substituir condições** as apaga para criar um grupo novo.

Exemplo: entrada em Triage, com todas as condições exigindo a categoria Backend e a prioridade Alta. Um ticket que chega sem categoria fica aguardando. Adicionar Backend depois pode iniciar a execução. Uma espera consumida não pode iniciar outra execução. Sair do status escolhido cancela a espera; entrar novamente cria outra. Uma reatribuição também substitui a espera anterior.

Uma entrada sem a propriedade exigida aguarda uma edição que satisfaça o filtro. Remover uma propriedade referenciada ou mudar seu tipo mostra um erro de filtro: corrija as condições antes de continuar. A espera configurada também é respeitada quando o filtro é satisfeito mais tarde. O recebimento de feedback inclui conteúdo privado e pendente; Numo não o publica nem contorna a moderação.

![Modos Agendado e Evento, um grupo de condições, ícones do aplicativo e botões de informação discretos.](/documentation/pt-BR/scheduled-routines-workflow.webp)

## Gerenciar e verificar execuções {#runs}

Abra a rotina para consultar as esperas, mudar instruções ou gatilho, pausar ou ler as execuções. Na página dela, o proprietário escreve a instrução diretamente (ela é salva enquanto você digita e continua igual nas suas abas e dispositivos abertos, mesmo quando Numo a reescreve), expande **Gatilho** para mudá-lo, escolhe o **Limite de gastos** e alterna entre **Ativa** e **Pausada** pelo selo de estado no topo. Pausar, excluir ou mudar a configuração invalida as esperas. Retomar passa a ouvir eventos futuros sem repetir chegadas antigas. A execução manual funciona com qualquer gatilho sem aguardar seu evento e também consome orçamento.

Clique com o botão direito em uma rotina da lista para abrir a última execução sem selecioná-la primeiro; **Abrir a última execução** fica indisponível até a rotina ter sido executada. O proprietário do projeto também pode escolher **Executar agora**, **Pausar** ou **Retomar**, **Editar** ou **Mover para a lixeira** no mesmo menu. **Retomar** fica indisponível quando a instância não pode agendar rotinas. Os outros membros só veem entradas que não alteram a rotina. Para criar uma rotina, clique com o botão direito em **Rotinas** na barra lateral do projeto e escolha **Nova rotina**: a página abre no campo de texto.

Mantenha Shift pressionado e clique em rotinas da lista para selecionar várias; um clique no espaço vazio da lista limpa a seleção. **Ações** na barra flutuante, ou Command+K no macOS ou Ctrl+K nos outros sistemas, executa agora as rotinas selecionadas das quais você é proprietário, as pausa ou retoma, ou as move para a lixeira após uma confirmação; rotinas de projetos que não são seus ficam inalteradas, e cada execução consome uso. **Pergunte ao Numo** abre o Numo com todas as rotinas selecionadas no contexto.

Cada execução usa o orçamento de IA do proprietário com limite padrão de 15 % do orçamento mensal, incluindo todas as chamadas ao Numo dessa execução. Abra a conversa para ver origem e resultado. Uma execução roda sem você e nunca faz perguntas: quando uma decisão não cabe ao Numo, como mover para a lixeira ou fazer merge, ela deixa a decisão para você em uma mensagem. Escreva instruções que não esperem sua resposta. Uma execução agendada ou iniciada com **Executar agora** pode chamar suas [conexões MCP](/docs/numo#numo-mcp-connections); uma iniciada por um evento ou por uma nova entrada de banco de dados não pode, porque qualquer ação no projeto pode dispará-la. Quando uma etapa não pode ser feita, por exemplo porque uma conexão falha, a execução diz quais verificações não fez e deixa uma mensagem para você. Consulte os resultados salvos antes de mudar o limite ou tentar novamente. Quando a propriedade é [transferida](/docs/projects#transfer-ownership), as rotinas do antigo proprietário no projeto são pausadas e não podem iniciar novo trabalho; o novo proprietário cria as rotinas que devem continuar.

Uma execução que termina normalmente não envia notificação. Quando encontra algo que exige sua ação, o Numo deixa para você uma [mensagem](/docs/notifications-and-inbox#notifications-and-inbox) que abre o item em questão. Cada execução lê o que as cinco execuções anteriores da rotina encontraram e as mensagens que deixaram para você, então a mesma descoberta chega até você uma única vez, e de novo só se mudar. Você recebe uma notificação automática quando uma execução falha, é interrompida ou esgota o orçamento, e quando uma execução agendada ou disparada por um evento não consegue iniciar. O interruptor **Rotinas** nas [configurações de notificação](/docs/notifications-and-inbox#notification-preferences) controla essas notificações, e **Mensagens do Numo** controla as mensagens.

Uma ocorrência agendada só começa enquanto o agendador da instância está rodando. Se a instância estava parada no horário previsto, ou o computador de uma instância local estava em repouso, a ocorrência roda uma vez quando a instância volta, e sua execução mostra **Executada com atraso: a instância não estava rodando no horário previsto**. Várias ocorrências perdidas geram uma única execução atrasada, não uma para cada. Em uma instância que roda no seu próprio computador, os campos de cadência de uma rotina avisam isso.

As automações de projeto de versões anteriores não são mais executadas e não são convertidas em rotinas. Leia o [guia de transição](/docs/automation-settings) para recriar um fluxo como rotina.

O limite vale quando há orçamento mensal incluído; o modo sem limite com chave pessoal não recebe um orçamento mensal artificial. Uma instância auto-hospedada não tem orçamento incluído, então as rotinas dela não mostram o **Limite de gastos**.
