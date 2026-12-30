---
{
  "id": "navigation",
  "locale": "pt-BR",
  "title": "Navegação e pesquisa",
  "shareHighlights": [
    {
      "text": "Navegação",
      "tone": "sky",
      "icon": "compass"
    }
  ],
  "summary": "Navegue pelo trabalho pessoal e pelos projetos, use abas e painéis e encontre itens acessíveis com a pesquisa e os atalhos de teclado.",
  "topic": "Primeiros passos",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S04",
    "W15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 44,
  "sourceRevision": 43,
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
      "app/(app)/home/page.tsx",
      "lib/home-work.ts",
      "lib/home-places.ts",
      "components/home/home-newcomer.tsx",
      "components/home/home-assignment-rules-notice.tsx",
      "components/changelog/whats-new-band.tsx",
      "lib/whats-new-announcement.ts",
      "components/app-sidebar.tsx",
      "lib/use-documentation-href.ts",
      "components/secondary-sidebar.tsx",
      "content/knowledge/agents-and-mcp.md",
      "content/knowledge/productivity.md",
      "components/command-palette.tsx",
      "components/keyboard-cheatsheet.tsx",
      "components/issue-field-shortcuts.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/project-context-actions.tsx",
      "lib/sidebar-context-actions.ts",
      "components/routines/routines-panel.tsx",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/use-hidden-projects.ts",
      "lib/project-order.ts",
      "lib/issue-semantic-query.ts",
      "lib/use-semantic-issue-search.ts",
      "lib/server/issue-semantic-search.ts",
      "app/api/issues/semantic-search/route.ts",
      "lib/use-semantic-mentions.ts",
      "lib/issue-search-order.ts",
      "lib/command-palette/search/engine.ts",
      "lib/command-palette/search/usage.ts",
      "lib/command-palette/views/SearchView.tsx",
      "components/app-tab-strip.tsx",
      "lib/app-tab-indicators.ts",
      "lib/settings-sections.ts",
      "lib/settings-section-focus.ts",
      "components/settings-shell.tsx",
      "components/settings/account-smart-fill-section.tsx",
      "components/objective-relations-section.tsx",
      "components/create-issue-dialog.tsx",
      "components/app-shell-chrome.tsx",
      "components/editor/find-bar.tsx",
      "lib/keyboard/find-shortcut.ts",
      "lib/palette-visits.ts",
      "lib/palette-workspace-groups.ts",
      "components/inbox-content.tsx",
      "lib/inbox-launcher.ts",
      "lib/palette-picker.ts",
      "components/palette-picker-rows.tsx",
      "components/mobile-navigation.tsx",
      "components/mobile-sidebar-reveal.tsx",
      "components/mobile-nav-actions.tsx",
      "lib/keyboard/typeahead.ts",
      "components/app-shell.tsx",
      "lib/keyboard-modality.ts",
      "lib/keyboard/hover-keys.ts",
      "components/usage-indicator.tsx",
      "components/project-nav-model.tsx",
      "components/app-rail.tsx",
      "components/secondary-sidebar-dock.tsx",
      "components/app-shell-palette-commands.tsx",
      "lib/assistant-panel-context.tsx",
      "components/issue-card.tsx",
      "components/agent/build-actions.tsx",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/rail-context-actions.tsx",
      "lib/visited-places.ts",
      "lib/use-bulk-selection-actions.ts"
    ]
  },
  "review": {
    "revision": 44,
    "fact": "agent:claude-code (Home quick access: #home rewritten for Quick access and Needs your attention; checked against app/(app)/home/page.tsx, lib/home-places.ts, lib/visited-places.ts, lib/home-work.ts and components/home/home-panel.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (Home cards: #home says that the cards form a list on a phone; checked against app/(app)/home/page.tsx and components/home/home-resume-card.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (MIN-1417: how the command palette ranks results, what its Recent rows list, and issue order split between the palette and the other searches; checked against lib/command-palette/search/engine.ts, lib/command-palette/search/usage.ts, lib/palette-visits.ts, lib/command-palette/views/SearchView.tsx, components/command-palette.tsx and lib/issue-search-order.ts; run against the preview demo account; search figure recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: the phone's bottom bar and its sidebar on the left; checked against components/mobile-navigation.tsx, components/mobile-sidebar-reveal.tsx and components/app-sidebar.tsx; run on a phone viewport against the preview demo account; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1370: the line on Home about missing assignment rules; checked against components/home/home-assignment-rules-notice.tsx and lib/server/smart-assign.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: Home's cards and board card, the rail's right-click menu, shortcuts on a selection and from text fields; checked against lib/home-resume.ts, lib/last-board.ts, components/app-rail.tsx, lib/use-bulk-selection-actions.ts and lib/keyboard/keyboard-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1358: a pull request opens in a side panel with Expand, like a page; checked against components/global-pull-request-panel.tsx and lib/pull-request-panel-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: new section #home on Home, its first steps and the release band; checked against app/(app)/home/page.tsx, lib/home-resume.ts, components/home/home-newcomer.tsx and lib/whats-new-announcement.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (December UI & UX refinements: opening Code review or Agents returns to the tab that shows it; checked against lib/app-tabs-session.ts); agent:claude-code (MIN-1300: the shimmer and dot of the Agents icon in the rail and the dot of its tab; checked against components/app-rail.tsx, lib/app-tab-indicators.ts and lib/code-agent/code-activity.ts and the locale's catalog; no figure shows it); agent:claude-code (UI & UX refinements: #tabs says which tab a pull request or a conversation opens in; the shortcuts gain Shift+@, the two keys of the pull request page and typing on the Agents page; checked against lib/app-tabs-session.ts, lib/ask-numo-context.tsx, components/agent/use-build-shortcuts.ts and components/code-agent/agents-page.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/app-rail.tsx and components/app-shell-chrome.tsx and messages/pt-BR.json); agent:claude-code (MIN-1234: #tabs says an Agents tab takes the open conversation's title; checked against components/app-tab-strip.tsx and lib/use-app-tab-metadata.ts); agent:claude-code (MIN-1234: the rail passage lists **Agents** after **Code review**, and #search-and-shortcuts adds G then C; checked against components/app-rail.tsx, lib/keyboard/shortcuts.ts and messages/pt-BR.json; the figure shows the project sidebar and is unchanged); agent:claude-code (UI refinements branch: pt-BR text updated from English revision 30: #sidebar-menus adds Leave project in the sidebar's project menu; #search-and-shortcuts adds Shift+P and Shift+A on a hovered card, G then A and G then J, and the palette's Code agent entry; quoted labels checked against messages/pt-BR.json; rest of the article unchanged; facts as reviewed in en; no figure recaptured); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-866 on a self-hosted instance the Documentation command, the Help menu and the manual links in settings open the official manual on www.minddy.app in a new tab, relative on Cloud; checked against lib/documentation-core.mjs documentationHref, lib/use-documentation-href.ts, components/app-sidebar.tsx, components/app-shell-palette-commands.tsx and components/git/git-availability.tsx; no figure shows these links, none recaptured); agent:claude-code (MIN-1100 routines moved from the Home level into each project's sidebar, with New routine on that row for the owner; checked against components/project-nav-model.tsx, components/app-shell-chrome.tsx and components/project-context-actions.tsx; not walked through in a browser; no figure shows the Routines row, existing figures kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 phone bottom bar (menu, search, inbox, Numo, New) and navigation sheet: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-907 phone menu sheet: the account, the AI usage percentage and What's new head the sheet on the close button's row, followed by the New issue button and the destinations; checked against components/app-sidebar.tsx SidebarFrame and SidebarFooter, components/mobile-navigation.tsx, components/usage-indicator.tsx and messages/*.json; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-959 flat phone navigation sheet: one level, a project picker over that project's sections as tiles, no project list, the page's own list in a second tab that the sheet opens on, checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx and in a phone viewport; no figure shows the sheet, none recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; 1 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-1022 phone navigation sheet: a Go to destination with its own list keeps the sheet open and turns it to that list, any other destination closes it, and Show pages on the empty Pages screen opens the sheet on the list of pages; checked against components/mobile-navigation.tsx, components/pages/pages-home.tsx and messages/*.json; no browser walkthrough; no figure shows the sheet, none recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR Home quick access passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (pt-BR Home cards sentence self-written in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1417 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1370 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1300 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1234 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR UI refinements passages translated from en revision 30 in the locale's informal register and glossary, with catalog UI labels from messages/pt-BR.json; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-866 sentence on the official manual for self-hosted instances, translated from the English revision with the locale glossary and register, catalog labels checked; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-907 phone bottom bar passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-907 phone menu sheet sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-959 phone menu passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1022 phone menu sentences, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "views",
    "applications"
  ],
  "aliases": [
    "productivity",
    "search-and-shortcuts"
  ],
  "tags": [
    "Encontrar trabalho pessoal e alternar projetos",
    "Encontrar trabalho e usar ações de teclado"
  ],
  "figures": [
    {
      "id": "navigation-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/work-navigation.webp",
      "alt": "Navegação do projeto ao lado do quadro de tickets de demonstração.",
      "caption": "A barra do projeto dá acesso aos tickets, objetivos, páginas e triagem.",
      "revision": 44,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1440,
        1080
      ],
      "theme": "light",
      "padding": 0,
      "deviceScaleFactor": 2
    },
    {
      "id": "search-and-shortcuts-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/work-search.webp",
      "alt": "Resultados de busca do identificador de um ticket de demonstração.",
      "caption": "A paleta encontra o ticket pelo identificador junto às páginas do projeto; abrir um resultado preserva suas regras de acesso.",
      "revision": 44,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        788,
        264
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "navigation-steps",
    "search-and-shortcuts-steps"
  ]
}
---

A navegação separa o trabalho pessoal do conteúdo de cada projeto. Pesquisa, painéis e atalhos ajudam você a encontrar os itens acessíveis; no celular, use os controles visíveis, e o app desktop acrescenta abas nativas.

## Encontrar trabalho pessoal e alternar projetos {#navigation}

A navegação principal dá acesso ao seu trabalho pessoal e aos seus projetos. Selecione um projeto para ver seus tickets e destinos secundários, como triagem, objetivos, páginas, rotinas e configurações do projeto. A linha de retorno sobe um nível de navegação; ela pode mudar o conteúdo da barra lateral enquanto a página principal permanece aberta. No computador, os destinos secundários de um projeto mostram o nome dele ao lado da linha de retorno: escolha ali outro projeto para abrir o mesmo destino nele, como os objetivos ou o feedback. Command/Ctrl+Shift+P abre essa lista, onde você pode digitar para filtrar os projetos pelo nome; é o mesmo atalho de **Criar em** ao criar um ticket ou objetivo. Selecione um destino para navegar até ele. Em uma lista como triagem, objetivos, feedback, revisão de código ou rotinas, o campo de filtro no topo da barra lateral busca em todos os itens, quaisquer que sejam os filtros que restringem a lista; o texto de exemplo dele indica o total.

No computador, uma coluna de ícones acompanha a borda esquerda da janela. O botão do topo oculta ou mostra a barra lateral (Command+B no macOS, Ctrl+B no Windows/Linux); em seguida vêm **Página inicial**, **Caixa de entrada**, **Revisão de código**, **Agentes** e **Pesquisar**, e, na parte inferior, **Ajuda**, um anel com o que resta do seu orçamento de IA quando o minddy fornece a sua IA, e o menu da sua conta. A barra lateral ao lado, dentro da página, lista **Página inicial**, **Meus tickets** e, em **Projetos**, os seus projetos. Com a barra lateral oculta, a página ocupa toda a largura; passe o ponteiro pela coluna de ícones para mostrar a barra lateral sobre a página até o ponteiro sair das duas.

No computador, arraste um projeto para cima ou para baixo na navegação principal para colocar seus projetos na ordem que quiser, ou coloque o foco na linha dele e pressione Alt+Shift+Seta para cima ou para baixo. A ordem é só sua e acompanha sua conta em todos os dispositivos; a lista de projetos ao lado da linha de retorno também a usa. Um projeto em que você entrar depois é adicionado ao final.

Contadores e alertas acompanham você entre os níveis. **Página inicial**, na coluna de ícones, e o controle que volta para ela mostram o total para triagem nos projetos listados na **Página inicial**, incluindo o atual, e um alerta quando faltam regras de atribuição em um dos seus projetos. Uma linha de retorno mostra o contador do nível para onde ela volta como selo sobre a seta, em âmbar enquanto esse alerta se aplica. Dentro de um projeto, **Triagem** e **Feedback** mantêm os contadores desse projeto. Na coluna de ícones, um brilho percorre **Agentes** enquanto um dos seus agentes de código trabalha; depois, um ponto fica nele até você abrir a conversa: azul quando ela terminou, laranja quando o agente aguarda sua resposta. As abas do app para desktop exibem o mesmo selo da entrada correspondente na coluna de ícones ou na barra lateral: o alerta na **Página inicial**, o ponto em **Agentes** e os contadores em **Caixa de entrada**, **Revisão de código** e em **Triagem** e **Feedback** de um projeto, atualizados mesmo quando a aba está em segundo plano.

Os ciclos pessoais e o quadro **Meus tickets** abrangem os projetos aos quais você tem acesso. Objetivos, páginas e feedback de um projeto pertencem a um único projeto. Confira o projeto ativo antes de criar trabalho ou alterar configurações.

![Navegação do projeto ao lado do quadro de tickets de demonstração.](/documentation/pt-BR/work-navigation.webp)

### Retomar seu trabalho na Página inicial {#home}

A **Página inicial** abre com os lugares aos quais você volta. Sob a saudação, **Acesso rápido** mostra até seis deles: os quadros, as páginas, os bancos de dados, os objetivos e as telas de projeto que você mais visita, como **Triagem** ou **Feedback**. Uma visita conta menos com o passar das semanas, então a lista acompanha o que você faz agora. Enquanto houver espaço, ela é completada pelas últimas páginas que você editou e pelos quadros dos seus projetos. É também o que você encontra em um dispositivo novo: suas visitas ficam no dispositivo em que foram feitas e são apagadas quando você sai da conta. **Revisão de código** e **Agentes** estão sempre na barra de ícones, então só entram nos blocos quando você os abre com frequência. No celular, os blocos ficam de dois em dois. Em um aplicativo com abas, um bloco abre na aba que já o mostra, ou em uma nova, então a **Página inicial** continua aberta. Se você usa ciclos, a linha ao lado da saudação mostra como está o atual e o abre.

**Precisa da sua atenção** lista em seguida até cinco coisas que esperam por você: a pergunta de um agente de código, uma conversa que terminou ou parou em um erro desde a última vez que você a abriu, uma revisão que pede alterações no seu pull request e, no máximo, três dos seus tickets com prazo próximo ou vencido. Um mesmo trabalho aparece uma só vez: a conversa de um agente representa o ticket e o pull request dela. O painel some quando nada espera por você.

Mais abaixo, **Revisão de código** lista as revisões pedidas a você e seus pull requests prontos para merge, e **Caixa de entrada**, suas notificações não lidas, no máximo três em cada painel; **Ver tudo** abre a lista completa. Um convite para um projeto aparece acima do seu trabalho, com **Participar** e **Recusar**. Se o Smart Fill atribui tickets em um projeto seu e algum membro não tem regra de atribuição, uma linha acima do seu trabalho indica o projeto; **Adicionar regras** abre as configurações de **Smart Fill** dele. Os projetos que você ocultou não aparecem. Nenhum modelo de IA escreve esta página, então ela funciona do mesmo jeito sem IA.

Uma conta nova encontra na **Página inicial** seus primeiros passos, mesmo depois de pular a introdução: criar um projeto ou entrar em um, depois criar um primeiro ticket ou importar os seus. Os cartões abaixo apresentam o que mais sua conta pode usar, como as páginas, os agentes de código e o Numo.

Durante os sete dias seguintes ao lançamento de uma versão do minddy com novidades ilustradas, uma faixa lavanda na parte de baixo da **Página inicial** a anuncia. **Ver as novidades** abre o registro de mudanças. Assim que você o abre pela faixa, ou fecha a faixa no X, ela não volta para essa versão em nenhum dos seus dispositivos.

### Agir a partir de uma linha da barra lateral {#sidebar-menus}

Clique com o botão direito em uma linha da barra lateral para agir sobre o que ela representa sem abri-la primeiro. As linhas de link também oferecem **Abrir em uma nova aba** e **Copiar link**, assim como **Página inicial**, **Caixa de entrada**, **Revisão de código** e **Agentes** na barra de ícones. Uma ação que move algo para a lixeira sempre aparece por último, depois de um separador.

- Na barra de ícones, **Página inicial** oferece **Novo ticket**, **Novo projeto** e **Meus tickets**; **Caixa de entrada** oferece **Marcar tudo como lido** e **Configurações da caixa de entrada**; **Revisão de código** oferece **Configurações do Git**; **Agentes** oferece **Nova conversa** e **Configurações do agente de código**.
- A linha **Meus tickets** oferece **Novo ticket**, e a linha **Rotinas** de um projeto oferece **Nova rotina** quando você é proprietário dele.
- Uma linha de projeto, ou o nome do projeto no topo do painel dele, oferece **Novo** (um ticket, objetivo ou página nesse projeto) e **Configurações do projeto**. O proprietário do projeto também vê **Mover para a lixeira**, que pede a mesma confirmação das configurações do projeto; um membro ou leitor vê **Sair do projeto** no lugar, que pede sua confirmação antes de remover seu acesso ([sair de um projeto](/docs/projects#project-removal)). O mesmo menu também oferece **Ocultar projeto**, ou **Mostrar projeto** para um projeto que você ocultou; consulte [Ocultar um projeto para você](/docs/projects#hide-project).
- Uma aba de projeto oferece sua própria criação: **Novo ticket** em Tickets, **Novo objetivo** em Objetivos, **Nova página** em Páginas e **Novo feedback** em Feedback, que abre o formulário interno de feedback.
- Uma linha de triagem oferece **Aceitar**, **Recusar** e **Marcar como duplicado…**, que pedem a mesma confirmação ou o mesmo seletor do painel de triagem, depois **Prioridade**, **Esforço**, **Responsável**, **Categorias** e **Objetivo**, a cópia do identificador e **Mover para a lixeira**. Um leitor só pode copiar o identificador. Veja [Analisar trabalho recebido na triagem](/docs/issues#triage-incoming-work).
- Uma linha de objetivo oferece **Status**, **Responsável** e **Cor**, **Novo ticket** nesse objetivo, **Visualizar tickets** no quadro do projeto e **Mover para a lixeira**. Um leitor vê apenas **Visualizar tickets**.
- Uma linha de feedback oferece **Status**, a menos que um ticket vinculado o defina, **Objetivo**, **Categorias**, **Visibilidade** quando o quadro público está ativado, **Publicar** enquanto a revisão da IA a retém, **Vincular a um ticket existente**, **Mesclar em…** quando outra solicitação pode recebê-la, e **Mover para a lixeira**. As propriedades mudam pela própria linha; as outras ações abrem a solicitação e pedem a mesma confirmação do painel dela.
- Uma linha de rotina oferece **Abrir a última execução** e, ao proprietário do projeto, **Executar agora**, **Pausar** ou **Retomar**, **Editar** e **Mover para a lixeira**. Veja [Gerenciar e verificar execuções](/pt-br/documentacao/scheduled-routines#runs).
- Uma linha de pull request oferece as mudanças que o estado atual permite, **Mesclar** quando ela está pronta e ações de correção quando algo a bloqueia. Veja [Revisão e mesclagem](/pt-br/documentacao/code-work#decision).

A ação se aplica à linha em que você clicou, mesmo quando outro projeto ou item está aberto.

### Painéis e navegação no celular {#panels}

Um ticket abre em um painel de detalhes para manter o quadro disponível ao fundo. Uma página ou um [pull request](/pt-br/documentacao/code-work#review-pull-requests) que você abre por uma menção ou um link aparece da mesma forma, em um painel lateral com **Expandir** para chegar à página inteira. O Numo abre pelo botão flutuante em um painel de conversa compartilhado. A caixa de entrada abre como um painel popover da navegação com notificações e convites. Os antigos links para telas da caixa de entrada e do Numo levam aos pontos de acesso atuais; essas telas separadas não existem mais.

No celular, a barra na parte inferior da tela reúne, da esquerda para a direita, a **Página inicial**, a pesquisa, a caixa de entrada, o Numo e **Novo** (+). Um ponto na caixa de entrada indica uma notificação não lida ou um convite pendente; um ponto na **Página inicial** indica que faltam regras de atribuição.

A barra lateral fica à esquerda da página. Abra-a com o botão de menu no canto superior esquerdo de qualquer página, ou deslize a página para a direita: a página se afasta e revela a barra. Deslize de volta para a esquerda ou toque na página para fechá-la. Quando um quadro ou uma tabela larga está rolado para a direita, o gesto primeiro volta ao início; comece pela borda esquerda da tela para abrir a barra lateral diretamente.

A barra lateral tem um único nível, sem linhas de voltar. Primeiro vem um seletor de projeto, definido no projeto da página ou no último em que você criou um ticket, com as seções desse projeto como blocos (**Tickets**, **Objetivos**, **Triagem**, **Feedback**, **Páginas**, **Rotinas**) e, ao lado do nome dele, uma engrenagem que abre as configurações. Escolher outro projeto muda os blocos, não a página. Depois vêm seus outros destinos, e a parte inferior da barra reúne sua conta (avatar e nome), a porcentagem de uso da IA quando o minddy fornece sua IA, e **Ajuda**. Crie um projeto com **Novo projeto** (+), ao lado do campo de pesquisa do seletor, ou em **Novo** (+) na barra inferior. Quando a página tem uma lista própria, como os objetivos ou as configurações, uma segunda aba no topo da barra mostra essa lista, e a barra abre nessa aba; **Ir para** leva a todo o resto. Um destino com lista própria, como **Páginas** ou **Triagem**, mantém a barra aberta e a leva para essa lista, para você escolher o que a página mostra; qualquer outro destino a fecha. Quando nenhuma página está aberta em **Páginas**, **Ver páginas** abre a barra na lista de páginas.

Uma barra de carregamento na parte superior indica que a navegação está em andamento, inclusive enquanto os salvamentos pendentes da página são concluídos. Os painéis usam a largura disponível, então feche ou volte do painel atual para ver a lista novamente. Use os botões visíveis quando um atalho de teclado não estiver disponível.

### Abas do desktop {#tabs}

O aplicativo desktop acrescenta abas nativas e um seletor de servidor ao redor da aplicação. Uma aba permite navegar na aplicação; ela não cria outra conta nem muda sua participação em um projeto. Na página Agentes, a aba recebe o título da conversa aberta. Um pull request que você expande para a página inteira, ou uma conversa de código aberta de outro lugar, aparece na primeira aba **Revisão de código** ou **Agentes** que você já tem, seja qual for o conteúdo dela, e abrir uma dessas páginas leva de volta a essa aba; **Abrir em uma nova aba** dá a ela uma aba própria. **Nova aba** (+), logo depois das abas, abre uma nova aba. As abas que não cabem mais na barra vão para o menu **Mais abas**, logo antes; feche uma com o X da linha dela ou com a tecla Delete na linha selecionada. Verifique a instância selecionada ao trocar de servidor. Consulte o guia do desktop para instalação, atalhos nativos e atualizações; as permissões de páginas e tickets continuam valendo.

## Encontrar trabalho e usar ações de teclado {#search-and-shortcuts}

Abra a paleta de comandos por **Pesquisar** na coluna de ícones ou, no celular, pelo botão de pesquisa da barra na parte inferior da tela. Pesquise um título distintivo ou um identificador de ticket e escolha um resultado. Os resultados se limitam ao trabalho que sua conta pode acessar; saber um identificador não concede acesso a outro projeto. O comando Documentação abre o manual público no seu idioma atual. Em uma instância auto-hospedada, este comando e o menu Ajuda abrem o manual oficial em `www.minddy.app` em uma nova aba, assim como os links para o manual nas configurações.

Antes de digitar, **Recentes** lista os últimos cinco tickets, objetivos, páginas, pull requests e rotinas que você abriu, do mais recente ao mais antigo, pela paleta ou por qualquer outro lugar do minddy. O que já está na tela fica de fora, então `Enter` leva você de volta ao anterior. Essa lista fica no seu navegador: outro dispositivo tem a dele, e sair da conta a apaga.

O que você digita gera uma única lista, com a melhor correspondência primeiro, seja qual for o tipo de cada resultado. O nome de um projeto, de uma configuração, de uma página ou de um objetivo é seguido do tipo à direita da linha. Uma correspondência no título conta mais, depois outros termos de busca, como sinônimos, e depois o texto de uma página. Entre resultados que correspondem igualmente bem, os comandos vêm primeiro, e sobem o projeto em que você está, o que você abre com frequência e o que mudou há pouco. Todas as suas palavras precisam corresponder, mas uma delas pode indicar o projeto ou o tipo: `aurora configurações` encontra as configurações do projeto Aurora. As iniciais de um comando também funcionam, como `nt` para **Novo ticket**, e pequenos erros de digitação em palavras de quatro letras ou mais são corrigidos.

Assim que você digita, a paleta também encontra rotinas, pull requests, visualizações e notificações da **Caixa de entrada**; elas não aparecem na lista exibida antes da digitação, exceto os pull requests e as rotinas em **Recentes**. Rotinas e pull requests aparecem quando seu plano os inclui, e os pull requests abrangem os 100 atualizados mais recentemente nos seus repositórios vinculados. As visualizações abrangem **Meus tickets** e o projeto em que você está. Escolher uma rotina, um pull request ou uma visualização o abre. Escolher uma notificação abre a **Caixa de entrada** na aba que a lista, **Não lidas** ou **Todas**, rola até ela e a destaca por um instante; ela continua não lida até você abri-la. Os projetos que você ocultou ficam fora desses resultados.

O que você vincula também é escolhido na paleta. Adicionar uma relação, vincular um ticket a um pull request ou um pull request a um ticket e anexar uma página como recurso a abrem apenas com os itens que você pode escolher, e o campo de busca diz o que você está escolhendo. Para uma relação, escolha primeiro o tipo no menu; a paleta lista depois os tickets e objetivos que podem recebê-la. Escolher um item o vincula; Esc fecha a paleta sem vincular nada.

Pressione Command+K no macOS ou Ctrl+K no Windows/Linux para abrir a paleta de comandos; Command/Ctrl+P é um atalho alternativo do aplicativo. Fora de texto editável, ? abre a ajuda de atalhos e C abre a criação de tickets. Em um cartão de ticket sob o ponteiro ou nos controles de detalhe compatíveis, S abre o estado, P a prioridade, E o esforço, A o responsável, L as categorias, D o prazo e O o objetivo. R adiciona uma relação nos mesmos lugares, na página de um objetivo e no formulário de novo ticket: escolha o tipo de relação e depois o outro ticket ou objetivo. Se o cartão fizer parte de uma seleção, essas teclas alteram todos os tickets selecionados; responsável, objetivo, categorias e relações só se aplicam aos tickets selecionados do projeto desse cartão. Em um cartão sob o ponteiro, Shift+P entrega o prompt de implementação do ticket ao primeiro aplicativo de agente conectado ao MCP do minddy, ou o copia quando nenhum está conectado, e Shift+A inicia na hora o [agente de código](/docs/code-agent) do minddy no ticket: neste computador quando ele pode executar o agente, senão no primeiro dos seus computadores online. Quando nenhum dos seus computadores pode executá-lo, uma mensagem avisa. Na página de um pull request, essas duas teclas entregam a correção dele quando algo o bloqueia; caso contrário, a revisão. Em um cartão sob o ponteiro, Shift+@ abre o assistente no modo **Code** nesse ticket, com o campo de mensagem vazio e pronto para digitar; se o seu teclado já usa Shift ou Option para digitar @, pressione Option+Shift+2 no macOS ou Alt+Shift+2 no Windows/Linux. Com vários tickets selecionados, Shift+A e Shift+@ valem para todos. Shift+C leva a um campo de comentário pronto para digitar, com a conversa rolada até a mensagem mais recente: o de um cartão de ticket sob o ponteiro ou de uma linha sob o ponteiro na lista de objetivos, feedback, pull requests, páginas ou triagem, ou, sem nada sob o ponteiro, o do ticket, objetivo, feedback, pull request ou página na tela. Uma página abre para isso o painel **Atividade**. Shift+C age só nesse item, mesmo que o cartão faça parte de uma seleção. Na página de um objetivo e no formulário de novo objetivo, S abre o estado, A o responsável, D a data prevista e C a cor; ali, C não cria um ticket. Essas ações de uma tecla não interceptam a digitação em campos, áreas de texto ou editores de conteúdo. Command/Ctrl+Shift+K, para o caderno de tarefas, funciona enquanto você digita; Command/Ctrl+Shift com uma seta, que muda de aba ou de opção da barra lateral, também, exceto em uma página, no caderno de tarefas ou em uma descrição, onde seleciona texto. Sequências de navegação como G e depois H (Início) ou G e depois I (Caixa de entrada) usam duas teclas sucessivas. G e depois W leva a Páginas apenas no contexto de um projeto. G e depois A abre o painel do Numo, G e depois J abre o agente de código, o assistente no modo **Code**, e G e depois C abre a [página Agentes](/docs/code-agent#agents-page); a paleta de comandos o mostra como **Agente de código** no aplicativo de desktop ou assim que você tem um projeto em que pode escrever. No painel do Numo ampliado, uma sequência rápida de teclas vai para o campo de mensagem do Numo (na página Agentes, para o campo de mensagem da conversa), e uma tecla sozinha executa seu atalho após uma breve pausa ([escrever para o Numo](/docs/numo#work-with-numo)).

Para chegar a uma configuração, digite o nome dela na paleta de comandos ou no campo de filtro no topo da barra lateral das configurações. Os dois encontram cada cartão de configurações e as configurações individuais, como o idioma, o tema, cada paleta, a transparência e os dois interruptores de **Iniciar um ticket**. Escolher um resultado abre a aba de configurações certa, rola até o cartão ou a linha e o destaca. Command+T no macOS ou Ctrl+T no Windows/Linux abre a paleta de nova aba; uma configuração escolhida nela abre em uma nova aba do app. Dentro de um projeto, ela também oferece **Nova página**, que cria uma página nesse projeto e a abre em uma nova aba. Palavras-chave em inglês e em francês funcionam qualquer que seja o idioma da interface.

Command+F no macOS ou Ctrl+F no Windows/Linux busca na página ou no caderno de tarefas na tela com a [barra de localizar e substituir](/pt-br/documentacao/pages#find-and-replace) do minddy. Em outras telas, e quando outra caixa de diálogo está aberta sobre a página, ele abre a busca do navegador.

Use a ajuda de atalhos de teclado para consultar os comandos disponíveis na sua plataforma. Abra-a com `?`, pela paleta de comandos ou com **Atalhos de teclado** no menu **Ajuda**, na parte inferior da coluna de ícones. O minddy distingue atalhos da aplicação, ações de propriedades de tickets e atalhos nativos de abas ou janelas do desktop. Confira onde está o foco antes de usar um comando: digitar em um editor e agir no ticket ao redor são contextos diferentes.

![Resultados de busca do identificador de um ticket de demonstração.](/documentation/pt-BR/work-search.webp)

### Ordem dos tickets na busca {#issue-search-order}

Na paleta de comandos, inclusive quando ela se abre para escolher o ticket de uma relação, de um duplicado, de um pull request ou de um feedback, os tickets são ordenados pelo quanto correspondem ao que você digita. O status decide entre correspondências parecidas: **Em andamento** e **Em revisão** sobem um pouco o ticket, enquanto **Triagem**, **Concluído**, **Cancelado** e **Duplicado** o descem, então um ticket assim só passa à frente de um aberto quando corresponde claramente melhor. Antes de você digitar, os tickets são listados por status, como descrito abaixo.

As menções `@`, o menu **Adicionar contexto** → **Ticket** do Numo e a busca usada pelo Numo e pelos agentes MCP listam primeiro os tickets **Em andamento** e **Em revisão**, depois os de **Backlog** e **A fazer**. Tickets em **Triagem**, **Concluído**, **Cancelado** e **Duplicado** sempre vêm por último e continuam selecionáveis. Dentro de cada grupo, a melhor correspondência de texto vem primeiro.

Em qualquer lugar, um identificador digitado por inteiro, como `MIN-42`, coloca esse ticket no topo, seja qual for o status.

### Buscar tickets pelo sentido {#search-by-meaning}

Quando uma busca descreve o trabalho em vez de nomeá-lo, a busca de tickets também encontra tickets de sentido próximo, mesmo que usem outras palavras. Por exemplo, “o login falha depois de redefinir a senha” pode encontrar um ticket intitulado “Sessão perdida ao trocar a senha”. Isso vale para a paleta de comandos, as menções `@` em descrições, páginas, comentários e no compositor do Numo, os seletores de relação, **Marcar como duplicado…** na triagem, **Vincular um ticket** em um pull request, o menu **Adicionar contexto** → **Ticket** do Numo e **Vincular a um ticket existente** no feedback.

Correspondências de texto e identificadores exatos sempre vêm primeiro e mantêm a ordem. Pouco depois que você para de digitar, no máximo cinco tickets encontrados pelo sentido são adicionados depois deles, em **Relacionados pelo sentido**. Enquanto eles não chegam, uma linha **Buscando pelo sentido…** indica que a busca ainda está em andamento (na paleta de comandos, só quando nenhum resultado de texto corresponde). Se nenhum for encontrado, ela mostra **Nenhum ticket relacionado pelo sentido**; um menu `@` sem correspondência de texto fecha em vez disso. Um ticket já listado não se repete, e a linha destacada não se move. Cada seletor mantém as próprias regras, então só aparecem tickets que ele já podia oferecer: um seletor de relação, por exemplo, continua oferecendo apenas tickets do mesmo projeto que ainda não estão vinculados. A paleta de comandos busca nos projetos que você pode ler, até os 25 atualizados mais recentemente; as ações de seleção em massa dela não usam a busca pelo sentido.

A busca pelo sentido tem estes limites:

- A busca precisa de pelo menos duas palavras, ou de uma palavra com pelo menos seis letras. Identificadores como `MIN-42`, `#42` ou `42`, e buscas muito curtas, usam apenas a busca por texto.
- Ela se apoia no índice que o Smart Fill monta a partir do título e da descrição dos tickets. Um ticket ainda não indexado, ou cujo autor desligou [**Indexar tickets**](/docs/issues#smart-fill-preferences), só é encontrado pelas palavras. Tickets na lixeira nunca aparecem.
- Se você desligou **Indexar tickets** em **Configurações da conta** → **Smart Fill** → **Indexação de tickets**, suas buscas comparam apenas palavras. O mesmo acontece quando seu orçamento de IA acabou ou quando o provedor não responde em poucos segundos. Os resultados de texto permanecem e nenhum erro é exibido.
- Uma busca `@` cujo texto já corresponde a uma pessoa, um projeto ou uma página não é buscada pelo sentido. Em um projeto com mais de 3.000 tickets indexados, só os 3.000 indexados mais recentemente são comparados; os outros são encontrados pelas palavras.

Cada busca nova usa uma chamada de IA, contada na sua parcela **Automações** e exibida no histórico de uso como **Busca de tickets**. Uma busca repetida em cerca de 15 minutos normalmente não é cobrada de novo.

### Navegar com o teclado {#keyboard-navigation}

O primeiro Tab em uma página mostra **Pular para o conteúdo**: pressione Enter para passar a barra lateral e chegar à página. Enquanto você navega com Tab, o controle em foco tem um contorno na cor de destaque, que some quando você clica. Em um quadro, Tab chega a cada cartão de ticket: Enter abre o ticket, e as ações de uma tecla descritas acima (S, P, E…) agem sobre o cartão em foco como sobre um cartão sob o ponteiro.

### Usar um controle visível equivalente {#shortcut-alternatives}

Os campos dos tickets têm seletores de propriedades visíveis além das ações de teclado. Use os seletores no celular ou quando o navegador ou sistema operacional interceptar um atalho. Feche uma sobreposição ou devolva o foco à superfície desejada antes de tentar outra ação.

A pesquisa pode encontrar um ticket ausente da visualização filtrada atual. Se um resultado não aparecer, confirme projeto, conta e instância e use uma consulta mais distintiva. Não crie uma duplicata apenas porque o quadro atual oculta o ticket. A documentação pública tem sua própria pesquisa textual localizada, independente do Numo e da configuração de provedores.
