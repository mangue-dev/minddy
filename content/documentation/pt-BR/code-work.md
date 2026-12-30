---
{
  "id": "code-work",
  "locale": "pt-BR",
  "title": "Trabalho de código e pull requests",
  "shareHighlights": [
    {
      "text": "pull requests",
      "tone": "sky",
      "icon": "git"
    }
  ],
  "summary": "Entregue um ticket ao seu próprio agente de código com o botão Agente e o MCP do minddy, depois revise e mescle o pull request vinculado.",
  "topic": "Numo e integrações",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N03",
    "N04"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 41,
  "sourceRevision": 41,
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
      "lib/pr-code-files.ts",
      "lib/server/agent/pr-security-payer.ts",
      "lib/server/agent/pr-security-scan.ts",
      "components/pull-requests/pr-security-row.tsx",
      "components/agent/build-actions.tsx",
      "components/agent/build-button.tsx",
      "components/agent/use-issue-build.tsx",
      "lib/prompt-delivery.ts",
      "lib/prompt-delivery-context.tsx",
      "components/agent/custom-prompt-dialog.tsx",
      "components/issue-side-panel.tsx",
      "components/comment-follow-up-button.tsx",
      "components/pull-requests/pr-review-comments.tsx",
      "components/settings/account-preferences-section.tsx",
      "components/pull-requests/pr-detail.tsx",
      "lib/pr-review-prompt.ts",
      "components/pull-requests/pr-unresolved-conversations.tsx",
      "lib/server/agent/pr-mention.ts",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/pr-context-menu.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pull-requests/pr-link-issue.tsx",
      "components/pull-requests/pr-link-target-picker.tsx",
      "lib/bulk-pull-request-links.ts",
      "components/settings/account-issues-section.tsx",
      "components/markdown-image.tsx",
      "components/pull-requests/pr-image-diff.tsx",
      "components/image-viewer.tsx",
      "components/issue-card.tsx",
      "lib/palette-picker.ts",
      "components/use-issue-menu-actions.tsx",
      "lib/use-link-issues-to-pull-request.ts",
      "lib/pr-issue-status.ts",
      "lib/pr-merge-intent.ts",
      "components/issue-pr-context.tsx",
      "components/issue-pr-chip.tsx",
      "components/pull-requests/pr-hover-card.tsx",
      "lib/forge-work-status.ts",
      "lib/server/git/commit-ingest.ts",
      "components/issue-code-work-section.tsx",
      "lib/server/git/commit-link.ts",
      "components/link-commit-dialog.tsx",
      "components/pull-requests/pr-readiness.tsx",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/code-agent/code-new-session.tsx",
      "components/issue-pull-requests-section.tsx",
      "lib/server/agent/pr-link.ts",
      "lib/use-pull-request-link.ts",
      "app/api/pull-requests/resolve/route.ts",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/pull-requests/pr-code-sessions.tsx",
      "lib/server/code-sessions/repository.ts"
    ]
  },
  "review": {
    "revision": 41,
    "fact": "agent:claude-code (MIN-1337: the list names the repository when a project links several; checked against app/api/pull-requests/route.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan of pull requests, new #security-scan; checked against lib/server/agent/pr-security-scan.ts, pr-security-payer.ts, pr-security-view.ts and components/pull-requests/pr-security-row.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1318: the code agent conversations a pull request lists and the one that watches it, in #review-pull-requests; checked against components/pull-requests/pr-code-sessions.tsx and lib/server/code-sessions/repository.ts; covered by unit tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1358: pull requests open in a side panel outside Code review, in #review-pull-requests, and View pull request opens it; checked against components/global-pull-request-panel.tsx, components/use-issue-menu-actions.tsx and lib/pr-comment-draft.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry whose window asks for the computer and takes custom instructions; checked against components/agent/build-actions.tsx and components/code-agent/code-launch-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (December UI & UX refinements: a link to a pull request minddy holds shows its state icon and its card; checked against components/markdown-link.tsx, components/editor/pull-request-links.tsx and components/editor/link-preview.tsx); agent:claude-code (December UI refinements: #review-pull-requests says that a link to a pull request opens in minddy, and how to open it on the forge, checked against lib/use-pull-request-link.ts, app/api/pull-requests/resolve/route.ts, components/markdown-link.tsx and components/markdown-link-menu.tsx; figure review-pull-requests-workflow recaptured with the labeled sections of the pull request list); agent:claude-code (MIN-1227: #several-pull-requests added for the **Pull requests** row of the issue panel and the status rule with several pull requests, and #link-work and #commits-without-pull-request no longer limit an issue to one open pull request; checked against components/issue-pull-requests-section.tsx, lib/forge-work-status.ts, lib/server/agent/pr-link.ts, lib/bulk-pull-request-links.ts and the locale's catalog; no figure shows these controls); agent:claude-code (UI refinements branch: pt-BR text updated from English revision 33: #external-coding-agents step 3 says Launch the agent on a computer online sends the prompt at once or keeps it in the message field, and #link-work points to the Agent menus of notebook and page tasks and sections; quoted labels checked against messages/pt-BR.json; rest of the article unchanged; facts as reviewed in en; no figure recaptured); agent:claude-code (MIN-1206 Agent button: the Build button renamed Agent and turned into a menu with no direct action, the issue panel actions menu without its destinations, and the destinations of the pull request right-click menu, written from components/agent/build-button.tsx, components/issue-side-panel.tsx and components/pull-requests/pr-context-actions.tsx); agent:claude-code (MIN-1206 follow-up: the pull request header button of #review-pull-requests, with Review the pull request and Custom…, written from components/pull-requests/pr-detail.tsx, components/agent/build-actions.tsx and lib/pr-review-prompt.ts); agent:claude-code (MIN-1206: Build button paragraphs of #external-coding-agents, #short-prompts-and-sending, #review-pull-requests and #decision written from components/agent/build-actions.tsx, build-button.tsx, use-issue-build.tsx, lib/prompt-delivery.ts, components/issue-side-panel.tsx, components/pull-requests/pr-detail.tsx, pr-unresolved-conversations.tsx, pr-review-comments.tsx and pr-context-actions.tsx; quoted labels checked against messages/en.json; covered by tests, no browser walkthrough; figure review-pull-requests-workflow not recaptured); agent:claude-code (card menu Merge: the merge confirmation now opens over the current page instead of opening the pull request's tab, checked against components/use-issue-menu-actions.tsx, components/pull-requests/pr-card-merge-host.tsx, components/pull-requests/pr-merge-dialog.tsx and lib/issue-menu-actions.test.ts; merged from a board card in a browser on a local candidate against the preview database with the demo forge; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1069: manual commit link paragraph of #commits-without-pull-request written from lib/server/git/commit-link.ts, components/link-commit-dialog.tsx, components/use-issue-menu-actions.tsx, components/issue-code-work-section.tsx and lib/server/mcp/tools.ts; quoted labels checked against messages/pt-BR.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1067: catch-up sentence of #commits-without-pull-request rewritten from app/api/cron/default-branch-commits/route.ts, vercel.json and the push warning of components/settings/project-git-section.tsx; code_work and reopen sentences checked against lib/server/issue-reads.ts, lib/server/agent/issue-status-sync.ts and lib/server/mcp/tools.ts; quoted labels checked against messages/*.json; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1037: commit tracking section #commits-without-pull-request written from lib/server/git/commit-ingest.ts, lib/forge-work-status.ts, lib/server/agent/pr-ingest-core.ts and components/issue-code-work-section.tsx; quoted labels checked against messages/*.json; the receiver was exercised against the preview database; no browser walkthrough; no figure shows this flow; existing figure kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1133: fix-prompt sentence of #review-pull-requests written from components/pull-requests/pr-readiness.tsx and pr-detail.tsx, label checked against messages/pt-BR.json; figure review-pull-requests-workflow recaptured on a local candidate with response-only demo data and inspected: property pills, branch row, merge state without inner chevron); agent:claude-code (merge state: the merging label shown until the forge confirms the merge, checked against components/pull-requests/use-pr-state-change.ts and pr-readiness.tsx, label checked against messages/pt-BR.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1318 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1227 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR UI refinements passages translated from en revision 33 in the locale's informal register and glossary, with catalog UI labels from messages/pt-BR.json; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR Agent button sentences translated from en, labels taken from messages/pt-BR.json; agent review, not human acceptance); agent:claude-code (pt-BR pull request header button sentences of #review-pull-requests translated from en, labels taken from messages/pt-BR.json; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1206 Build button passages translated from the English revision, in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR card menu Merge clause, translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1069 paragraph translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1067 changed sentences; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1037 section translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1133 sentence translated from English; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "minddy-mcp",
    "git"
  ],
  "aliases": [
    "delegate-code-work",
    "plans-and-agents",
    "review-pull-requests"
  ],
  "tags": [
    "Entregar um ticket a um agente de código externo",
    "Revisar um pull request vinculado"
  ],
  "figures": [
    {
      "id": "review-pull-requests-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/review-pull-requests-workflow.webp",
      "alt": "Aba Alterações do PR de demonstração aberto, com a linha Segurança indicando Nada sinalizado, o diff de greeting e um aviso de autorização do GitHub indisponível.",
      "caption": "PR de demonstração que permanece aberto, sem mesclagem. O diff remove os espaços ao redor do nome e usa World quando o valor é vazio. Esta instância não pode solicitar autorização de usuário do GitHub; a indicação de prontidão não concede permissão de mesclagem nem comprova que a CI do provedor passou.",
      "revision": 41,
      "reviewed": true,
      "capturedAt": "2026-12-29",
      "viewport": [
        1528,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "review-pull-requests-workflow"
  ]
}
---

O minddy acompanha o trabalho; seu próprio agente de código, como Claude Code, Codex ou Cursor, altera o código. Entregue o ticket com o botão **Agente**, deixe o agente ler e atualizar o ticket pelo MCP do minddy e depois revise o pull request vinculado no minddy antes da mesclagem. O Numo não escreve código, não abre branches nem executa testes.

## Entregar um ticket a um agente de código externo {#external-coding-agents}

Primeiro, conecte seu agente ao MCP do minddy para que ele possa ler o plano e atualizar suas tarefas; consulte [Conectar um assistente externo ao MCP do minddy](/docs/minddy-mcp#external-minddy-mcp). O agente é executado no seu computador ou no próprio serviço, com assinatura ou custos de API próprios. O minddy não fornece a ele acesso ao repositório.

1. Abra o ticket e descreva o comportamento esperado, as restrições e as verificações de aceitação. Escreva ou revise o plano na aba do plano quando o trabalho tiver várias etapas.
2. Clique no botão **Agente** no canto superior direito do painel do ticket. Ele abre um menu com os destinos do prompt, cada um com as mesmas opções: **Gerar um plano** (ou **Revisar o plano** quando já existir um) para delimitar o trabalho sem programar, **Implementar o ticket** para iniciar a alteração, **Verificar a implementação** para que o agente revise o trabalho concluído com base no plano e nos comentários, ou **Personalizado…** para escrever sua própria instrução. Os mesmos destinos aparecem no menu do clique direito do cartão do ticket.
3. Escolha o destino. **Iniciar um agente** abre uma janela que pede o computador, o agente e o modelo dele, depois uma conversa com o [agente de código](/docs/code-agent#start-code-conversation) do minddy no modo Code do assistente, e envia o prompt na hora. Se o seu agente já estiver trabalhando no ticket, a conversa dele abre no lugar, com o prompt no campo de mensagem. **Abrir em Claude Code**, com o nome de cada aplicativo de agente conectado ao MCP do minddy, abre o prompt nesse aplicativo; consulte [Prompts curtos e abertura no aplicativo do seu agente](#short-prompts-and-sending). **Copiar como prompt** copia o prompt, para você colá-lo no agente, na cópia de trabalho do repositório. Entregar um prompt não executa nenhum modelo de IA do minddy nem consome sua cota de IA.
4. Acompanhe o progresso do plano no ticket enquanto o agente atualiza as tarefas pelo MCP. Responda às perguntas dele no próprio agente ou registre as decisões no ticket para que o próximo prompt as inclua.

Quando seu agente comentou o ticket pelo MCP e chegam comentários depois, incluindo os trazidos de um pull request vinculado, o botão **Tratar N novos comentários** aparece acima do campo de comentário. Ele abre os mesmos destinos que o botão **Agente**. O prompt pede ao agente que leia esses comentários pelo MCP e trate cada um; ele não os copia. Uma resposta sob um comentário do agente continua aguardando até que o agente responda nesse tópico, mesmo que ele comente em outro ponto do ticket nesse meio-tempo; o prompt indica esses tópicos e pede ao agente que responda dentro deles. Em um quadro, o card do ticket mostra quantos comentários estão aguardando, um clique nesse número entrega o mesmo prompt ao primeiro destino, e cada destino do menu do clique direito do card oferece **Tratar os novos comentários**.

O conteúdo do prompt, a sugestão de branch e as regras de idioma estão descritos em [Entregar um ticket ao seu agente de código](/docs/issues#copy-issue-prompt).

### Prompts curtos e abertura no aplicativo do seu agente {#short-prompts-and-sending}

Assim que um agente está conectado ao MCP do minddy na sua conta, os prompts dos tickets ficam curtos: eles nomeiam o ticket e pedem ao agente que o leia com `minddy_get_issue`, passando o brief da tarefa. O resultado começa com esse brief, ou seja, o procedimento que o prompt completo traz nos outros casos: o estado do plano, a branch a continuar e o que salvar e relatar. Sem um agente conectado, o minddy copia o prompt completo. Um prompt para **Iniciar um agente** é sempre curto, já que esse agente trabalha pelo MCP do minddy. Os prompts de pull requests, de tarefas do caderno e dos assistentes de configuração continuam completos.

Quando o Claude Code, o Codex ou o Cursor está conectado ao MCP do minddy, o menu **Agente** oferece **Abrir em Claude Code**, **Abrir em Codex** ou **Abrir em Cursor** para cada um deles. Não há nada para ativar. O prompt abre no aplicativo de desktop do agente como um rascunho que você revisa e envia. Ele também é copiado, caso o aplicativo não abra, e um prompt longo demais para o aplicativo é apenas copiado. No layout móvel, o minddy não oferece nenhum aplicativo e copia o prompt. No aplicativo de desktop do minddy, abrir um aplicativo exige uma versão compatível; uma versão anterior oferece apenas a cópia.

### Manter o trabalho vinculado ao ticket {#link-work}

Quando o repositório estiver vinculado ao projeto, mantenha o identificador do ticket no nome da branch, no título do pull request ou em uma linha `Fixes MIN-42`. Assim o minddy anexa o pull request ao ticket, e os prompts seguintes pedem ao agente que continue o pull request aberto na branch dele. Para anexar um ticket manualmente, use **Vincular um ticket** no pull request: a paleta de comandos abre com os tickets do projeto, e o escolhido é vinculado após a confirmação. A busca aceita um identificador ou palavras do título, e uma descrição também lista tickets do projeto encontrados [pelo sentido](/docs/navigation#search-by-meaning) em **Relacionados pelo sentido**.

Em um quadro, clique com o botão direito em um ticket e escolha **Vincular a um pull request** para escolher na paleta de comandos um dos pull requests abertos do projeto, incluindo rascunhos. A opção só aparece quando esse projeto tem pelo menos um ao qual o ticket ainda não está vinculado. Com vários tickets selecionados, **Ações** oferece a mesma opção para toda a seleção, além de **Vincular os outros tickets a #N** quando alguns já têm o pull request N; o clique direito em um dos tickets selecionados também oferece **Vincular os outros tickets a #N**. **Vincular a um pull request** vincula os tickets selecionados que ainda não têm esse pull request; **Desvincular N tickets dos seus pull requests** remove todos os vínculos da seleção, depois que você confirma. Os vínculos aparecem na hora nos cartões, e cada cartão passa na hora para o status que os pull requests dele implicam, por exemplo **Em revisão** enquanto um estiver aberto; um vínculo recusado some quando o quadro é atualizado. Um cartão com um pull request aberto mostra o número dele, colorido conforme o estado, e sua prontidão para mesclagem, o mesmo indicador da **Revisão de código**; quando a mesclagem automática está ativada, a dica do indicador acrescenta **Mesclagem automática** depois do estado. Passe o ponteiro sobre o número, ou sobre a etiqueta do pull request no topo do painel do ticket, para ver o repositório, o estado e o título do pull request e, enquanto ele estiver aberto ou em rascunho, a situação das verificações. Clique no cartão para abrir o pull request.

Quando um ticket tem um pull request vinculado, o menu do clique direito reúne as ações desse pull request em um submenu **Pull request**. **Ver pull request** abre o pull request em um [painel lateral](#review-pull-requests) sobre o quadro. **Mesclar** aparece quando o pull request está aberto e pode ser mesclado e sua conta no provedor pode escrever no repositório; ele abre a confirmação de mesclagem habitual do pull request sobre a página em que você está, onde você escolhe o método e a mensagem de commit, ou usa **Mesclar com o Numo**. **Ativar mesclagem automática** aparece enquanto o pull request ainda não pode ser mesclado e o repositório permite a mesclagem automática; **Desativar mesclagem automática** a substitui quando a mesclagem automática está ativada. **Vincular a um pull request** vincula o ticket a outro pull request aberto do projeto. **Desvincular do pull request**, à parte e em vermelho no fim do submenu, remove o vínculo depois que você confirma.

Em **Configurações da conta → Tickets → Iniciar um ticket**, **Iniciar o ticket ou tarefa quando eu copiar seu prompt** coloca em andamento um ticket ou uma tarefa do caderno que ainda não foi iniciado quando você entrega o prompt de implementação dele, seja qual for o destino. Deixe essa opção desativada se você copia prompts apenas para lê-los. As tarefas e seções do caderno de tarefas e das páginas oferecem os mesmos destinos nos menus **Agente** delas; consulte os guias do [caderno de tarefas](/docs/task-notebook#task-notebook) e de [Páginas](/docs/pages#page-editor).

### Tickets com vários pull requests {#several-pull-requests}

Um ticket pode ter vários pull requests, em qualquer estado. O painel do ticket lista todos em **Pull requests**, primeiro os abertos e os rascunhos. Clique em um pull request para abri-lo. O ícone de link dessa linha vincula outro pull request aberto do projeto, e **Desvincular o pull request #N**, ao lado de cada um, remove o vínculo depois que você confirma, sem mudar o status do ticket. O cartão, o topo do painel e o submenu **Pull request** mostram só um: o aberto ou em rascunho atualizado por último, ou o último atualizado quando todos estão finalizados.

O status do ticket leva todos em conta. Enquanto um estiver aberto, o ticket fica **Em revisão**; quando só restam rascunhos, fica **Em andamento**. Uma mesclagem o move para **Concluído** quando nenhum dos outros está aberto ou em rascunho, e não reabre um ticket que você já marcou como **Concluído**. Quando o último é fechado sem mesclagem, o ticket passa para **Concluído** se outro foi mesclado nesse meio-tempo. Um pull request aberto depois disso devolve o ticket para revisão.

### Trabalho enviado sem pull request {#commits-without-pull-request}

O minddy também acompanha o trabalho enviado direto para o repositório vinculado, com a mesma convenção de identificador:

- Um commit cuja mensagem cita `MIN-42`, em qualquer branch, é vinculado ao ticket e o move para **Em andamento** se ele ainda não tinha começado. Um mesmo commit pode citar vários tickets.
- Um commit que chega à branch padrão com uma palavra de fechamento antes do identificador, como `Fixes MIN-42`, `Closes MIN-42` ou `Resolves MIN-42`, move o ticket para **Concluído**. Uma simples menção na branch padrão não o conclui.
- Uma branch enviada cujo nome contém o identificador, como `min-42-keyboard-navigation`, move o ticket para **Em andamento**.

O painel do ticket lista esses commits em **Commits**, com título, autores, data e SHA curto, e essas branches em **Branches**; cada linha leva à forja. Um autor que faz parte do projeto e conectou essa conta da forja aparece com o nome e o avatar dele no minddy; qualquer outra pessoa aparece com a conta dela na forja. Um commit assinado por várias pessoas mostra todos os autores. A atividade do ticket registra cada push em uma linha, por exemplo "enviou 3 commits". Para dar a uma branch o nome de um ticket, abra o menu de ações do ticket e escolha **Copiar o nome da branch**.

Um pull request tem prioridade. Os commits enviados para a branch de um pull request aberto ou em rascunho, e o commit que a mesclagem dele produz, pertencem a esse pull request: são listados nele, e o status do ticket segue o pull request. Um commit de fechamento enviado fora dele conclui o ticket assim que nenhum dos seus pull requests estiver aberto ou em rascunho. Isso vale para os tickets vinculados ao pull request: um commit dessa branch que cita outro ticket continua sendo trabalho próprio desse ticket. Um commit nunca faz um ticket retroceder, não o tira de **Cancelado** nem de **Duplicado** e não substitui um status mais avançado. Um pull request fechado não devolve para **A fazer** um ticket que um commit concluiu enquanto o pull request estava aberto.

Quando a mensagem de um commit não cita o ticket, vincule o commit à mão: abra o menu de ações do ticket, escolha **Vincular um commit** e cole o SHA do commit ou a URL dele na forja. Marque **Este commit conclui o ticket** para contá-lo como um commit de fechamento. O vínculo muda o status como um commit enviado, e a atividade o registra, por exemplo "vinculou o commit 8963588". O trabalho que passou por um pull request é vinculado por esse pull request: um commit de um pull request vinculado ao ticket é recusado, e a mensagem cita o pull request. Para desvincular um commit, selecione **Desvincular commit** na linha dele em **Commits** e confirme; o ticket mantém o status. O Numo vincula e desvincula um commit quando você pede, e um agente conectado pelo MCP do minddy usa `minddy_link_commit` e `minddy_unlink_commit`.

O minddy vê um commit depois que ele é enviado; o trabalho que só existe no seu computador não é acompanhado. Se um push passou despercebido, o minddy lê a branch padrão de novo a cada 15 minutos, e também quando abrir **Revisão de código** atualiza os pull requests do repositório. Os commits reescritos por um rebase ou por um push forçado continuam listados. No GitHub, a instalação do minddy precisa aceitar o evento Push; enquanto isso não acontece, as configurações **Git** do projeto mostram um link para aceitar no GitHub as permissões atualizadas do minddy, e os pushes em uma branch não são vistos; no GitLab, o minddy ativa os eventos de push no hook de projeto que ele gerencia. Um agente conectado pelo MCP do minddy lê os commits e as branches que citam um ticket, incluindo os dos pull requests dele, no campo `code_work` de `minddy_get_issue`; mudar o status manualmente mantém o vínculo. Quando um commit de fechamento ou um pull request mesclado concluiu o ticket, um agente que grava outro status com `minddy_update_issues` o mantém concluído, a menos que passe `reopen: true` porque você pediu para reabrir o trabalho.

## Revisar um pull request vinculado {#review-pull-requests}

Abra o pull request vinculado a um ticket ou encontre-o na lista de pull requests. Quando um projeto vincula vários repositórios, cada linha da lista indica o dela. O acesso ao repositório continua necessário; ser membro do projeto não concede permissões na plataforma Git.

Fora de **Revisão de código**, um pull request abre em um painel lateral sobre a página em que você está: a partir de um ticket, uma menção, um link, uma conversa, a Página inicial, a **Caixa de entrada** ou a paleta de comandos. Ali você pode fazer tudo o que a página inteira oferece, depois fechar o painel e continuar de onde estava. O painel é tão estreito quanto o do ticket, então o status do pull request e a mesclagem ficam no menu **Ações do pull request** (`…`). **Expandir** abre a página inteira em **Revisão de código**. Um comentário iniciado é mantido quando você expande ou fecha o painel, até recarregar o minddy. Para abrir a página inteira em uma nova aba, segure ⌘ ou Ctrl ao clicar em um pull request em um ticket.

Quando você abre um link para um pull request em um comentário, uma página ou uma resposta do Numo, o pull request abre no minddy se o repositório dele estiver vinculado a um dos seus projetos. O link mostra o ícone do status dele; passe o ponteiro sobre ele para ver o título e a CI. Para abri-lo na plataforma Git a partir de um comentário ou de uma resposta, segure ⌘ ou Ctrl ao clicar.

Leia a descrição e a atividade, depois os arquivos alterados e os trechos do diff. Abra as conversas não resolvidas e responda no tópico correspondente, em vez de criar um comentário avulso. Para devolver os comentários pendentes ao seu agente, abra **Ver conversas** e use **Corrigir tudo**, ou **Corrigir** em uma conversa. Assim como o botão **Agente**, cada um abre um menu com **Iniciar um agente**, cada aplicativo conectado e **Copiar como prompt**. O botão no topo de um pull request aberto entrega o pull request inteiro: em cada destino do menu dele, **Revisar o pull request** pede ao seu agente para apontar os problemas sem alterar nada, e **Personalizado…** recebe suas próprias instruções. Em **Iniciar um agente**, você as escreve na janela de início. Quando uma verificação falha, uma conversa fica sem resolução ou a branch tem conflitos ou está desatualizada, o botão mostra **Corrigir o pull request**, e cada destino oferece essa correção primeiro: ela pede ao seu agente para corrigir tudo. Caso contrário, o botão mostra **Iniciar um agente** no aplicativo de desktop do minddy e **Agente** nos demais lugares. Marcar arquivos como revisados ajuda a acompanhar sua leitura, mas não equivale à aprovação do provedor. Confira commits, resultados de CI e tickets vinculados para confirmar que a alteração proposta cobre o trabalho solicitado.

Quando o agente de código trabalhou no pull request, a página lista essas conversas em **Conversas de agente**, abaixo dos checks e das revisões; clique em uma para abri-la. A que está com a [**Correção automática**](/docs/code-agent#code-agent-auto-fix) ativada para este pull request vem primeiro e mostra **Monitora este pull request**, até a correção automática parar ou o pull request ser mesclado ou fechado. A lista contém as suas conversas e as que o projeto pode ler: a conversa pessoal de outro membro não aparece.

Em uma descrição, em um comentário ou no diff de uma imagem, clique em uma imagem para abri-la na janela inteira; o diff de uma imagem abre separadamente os lados **Antes** e **Depois**. Use **Fechar** ou Esc para voltar ao pull request.

Mencione `@numo` em um comentário do pull request para pedir ao Numo uma revisão somente leitura em uma conversa. Ele lê o pull request e responde; não faz push de commits. Uma menção escrita na plataforma Git só conta quando o autor está vinculado ao proprietário ou a um Membro (não a um leitor) de um projeto que vincula o repositório, e o uso é cobrado do proprietário desse projeto.

O que é escrito em um pull request ou merge request vinculado também aparece nos comentários de cada ticket ao qual ele está vinculado: os comentários da conversa, a mensagem de uma revisão enviada e os comentários sobre o código com o arquivo, a linha e, no GitHub, o trecho a que se referem, com as respostas agrupadas abaixo. Comentários de bots ficam no pull request, exceto os comentários sobre o código. Uma edição atualiza a cópia, e um comentário excluído no GitHub aparece como excluído; o GitLab não informa exclusões. Sempre que um pull request é vinculado a um ticket, manualmente ou porque a branch, o título ou a descrição dele cita o ticket, os comentários que ele já tem são trazidos com a data em que foram escritos, mesmo que seja anterior à criação do ticket. Responda sob um desses comentários para responder no pull request com sua própria conta do Git, como na visualização do pull request; uma conversa sobre o código também mostra **Resolvida** ou **Desatualizado** e oferece **Resolver** ou **Reabrir**. As cópias em si não podem ser editadas no minddy.

![Aba Alterações do PR de demonstração aberto, com a linha Segurança indicando Nada sinalizado, o diff de greeting e um aviso de autorização do GitHub indisponível.](/documentation/pt-BR/review-pull-requests-workflow.webp)

### Análise de segurança {#security-scan}

Quando um pull request é aberto em um repositório vinculado a um projeto, um modelo de IA pequeno lê o código alterado e procura riscos de segurança, como uma injeção, um controle de acesso ausente, um segredo exposto ou uma criptografia fraca. A cada novo commit, o minddy lê de novo só os arquivos com alterações novas e mantém o resultado dos outros. Ele analisa um rascunho quando ele fica pronto para revisão. O resultado é a linha **Segurança**, a primeira das propriedades do pull request. Ele fica no minddy: nada é publicado no GitHub ou no GitLab, e a análise nunca bloqueia a mesclagem.

A linha mostra **Análise em andamento** e depois **Nada sinalizado** ou quantos arquivos verificar. Clique nela para ler, para cada arquivo sinalizado, o tipo de risco e uma explicação curta, e clique no caminho de um arquivo para abri-lo em **Alterações**. Use **Dispensar** em um aviso que você já verificou: ele continua dispensado enquanto essas linhas não mudarem. Para passar os avisos a um agente, abra no mesmo lugar o menu **Agente** e escolha **Iniciar um agente**, um aplicativo conectado ou **Copiar como prompt**. Enquanto houver um arquivo a verificar, o menu do botão no topo do pull request oferece a mesma coisa: **Corrigir os riscos de segurança**. O prompt diz que eles vêm de um modelo pequeno que às vezes erra: o agente verifica primeiro cada um e não altera nada se for um alarme falso. Em uma conversa com a [**Correção automática**](/docs/code-agent#code-agent-auto-fix) ativada para o pull request, o minddy os envia por conta própria.

**Nada sinalizado** não significa que o código é seguro. O modelo pode sinalizar código correto e deixar passar problemas reais, então continue revisando o pull request como sempre. Ele lê só arquivos de código, sem testes, documentos, imagens, lockfiles, traduções e arquivos gerados. Um pull request grande é lido em várias partes, e o que não coube em uma análise é lido no commit seguinte. Os arquivos que a análise não conseguiu ler são contados abaixo do resultado, e a linha mostra então **Nada sinalizado, análise parcial** se nada apareceu no restante.

A análise usa a IA do autor do pull request quando a conta do GitHub ou do GitLab dele está conectada à conta do minddy de um membro do projeto, exceto leitores. Caso contrário, ou quando a IA do autor não pode fazê-la, ela usa a do proprietário do projeto. É preciso um **Modelo de decisão** em [**Decisões**](/docs/ai-settings-and-usage#ai-keys-and-models), nas configurações de IA dessa pessoa. A IA de quem [ocultou o projeto](/docs/projects#hide-project) nunca é usada. Quando nenhuma das duas pode fazê-la, a linha mostra **Não analisado** e o motivo. O minddy analisa um pull request no máximo 20 vezes por dia.

Para desativar a análise, o proprietário do projeto abre a aba **Git** das configurações do projeto e desativa **Procurar riscos de segurança nos pull requests**. A linha some então dos pull requests do projeto.

### Revisão e mesclagem {#decision}

Use **Solicitar revisão** para escolher um revisor quando precisar de uma segunda revisão. Confira o estado de rascunho ou pronto para revisão, as discussões abertas, as revisões solicitadas e a política de mesclagem do provedor.

Mescle somente depois de satisfazer as verificações e revisões aplicáveis e se sua conta no provedor tiver permissão. **Mesclar com o Numo** deixa o Numo redigir o título e a descrição do commit de mesclagem a partir do pull request e faz a mesclagem assim que eles estiverem prontos. A mensagem conta no seu uso de IA e aparece no seu histórico de uso como **Mensagem de mesclagem de um pull request**. Quando o seu uso de IA acaba, o Numo não escreve nada e o pull request não é mesclado: mescle-o sem o Numo. Enquanto o provedor faz a mesclagem, o estado de mesclagem mostra **Mesclando…**; o pull request só aparece como mesclado quando o provedor confirma. O provedor ainda pode rejeitar uma ação visível. Se o estado exibido estiver desatualizado, atualize e confira no provedor antes de repetir uma ação. Uma prévia vinculada depende de uma implantação real no provedor.

Clique com o botão direito em um pull request da lista para mudar o estado, mesclá-lo ou entregá-lo a um agente sem abri-lo. Um pull request aberto oferece **Converter em rascunho** e **Fechar pull request**, um rascunho oferece **Pronto para revisão** e **Fechar pull request**, e um fechado oferece **Reabrir**; cada mudança pede confirmação. Um pull request mesclado não oferece mudança de estado. As ações de escrita só aparecem quando sua conta no provedor pode escrever no repositório e ficam indisponíveis até o menu ler o pull request novamente. **Mesclar** aparece quando o pull request está aberto, não é rascunho e pode ser mesclado; ele abre o pull request na confirmação de mesclagem habitual. Um pull request aberto também lista os destinos do botão no topo dele, cada um com **Revisar o pull request**, **Personalizado…** e, quando uma verificação falha, uma conversa não está resolvida ou o branch tem conflitos ou está desatualizado, **Corrigir o pull request** primeiro. Nesses casos, **Corrigir com o Numo** também aparece: ele envia um prompt ao Numo com o pull request como contexto. O Numo pode ler o pull request, responder a uma conversa de revisão que não exige alteração no código e resolver as conversas que o branch já atende, mas não altera o código nem faz push de commits; para as alterações de código, use **Corrigir o pull request**. As permissões e a possibilidade de mesclagem são verificadas novamente quando você confirma.
