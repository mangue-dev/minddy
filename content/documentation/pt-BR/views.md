---
{
  "id": "views",
  "locale": "pt-BR",
  "title": "Visualizações e filtros",
  "shareHighlights": [
    {
      "text": "filtros",
      "tone": "lavender",
      "icon": "filter"
    }
  ],
  "summary": "Salve uma visualização filtrada dos tickets que você acessa no minddy, compartilhe uma visualização de projeto por um link público somente leitura e revogue-o se precisar.",
  "topic": "Planejar e encontrar trabalho",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W13",
    "W14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 16,
  "sourceRevision": 15,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-07",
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
      "components/board-toolbar.tsx",
      "components/sidebar-filter-field.tsx",
      "app/api/views/[id]/share/route.ts",
      "app/share/[token]/page.tsx",
      "content/knowledge/feedback.md",
      "lib/server/view-shares.ts",
      "lib/server/view-share-board.ts",
      "components/share-board-shell.tsx",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/view-share-flow.tsx",
      "components/settings/project-shares-section.tsx",
      "components/filter-menu.tsx",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx"
    ]
  },
  "review": {
    "revision": 16,
    "fact": "agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1089: Share view left the active view's menu on a project board; the share procedure and the revocation step now go through the header's Share panel, in the tab named after the view, or through a right-click on a view's tab; written from the implementing agent's change description and the source files components/board-toolbar.tsx, components/project-share-panel.tsx and components/project-share-button.tsx; labels checked against messages/pt-BR.json; not exercised by this reviewer; figures not recaptured, share-a-view-steps still shows the unchanged first step of the wizard); agent:claude-code (MIN-1060 read-only scope: the share procedure, the visitor paragraph, the revocation step and the share figure; checked against components/view-share-flow.tsx (creation steps, link settings, Stop sharing), components/settings/project-shares-section.tsx (Edit on a view), lib/server/view-share-board.ts (issues kept by the view filters, never triage, assignee and author served, plan and internal fields withheld, the closed list of activity events) and components/share-board-shell.tsx (15-second refresh); exercised by this agent on a local candidate against the preview database, signed in for the share flow and signed out for the link; labels checked against the catalog; figure share-a-view-steps recaptured with captures/shots/documentation-work); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/view-share-flow.tsx, components/share-board-switch.tsx and messages/*.json; the view switch itself was not exercised in a browser, the resulting board tab was; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1089 share path and revocation sentences, translated from the English revision 15 with catalog UI labels, in the locale's register and glossary; reviewed sentence by sentence against the English; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1060 share procedure, visitor paragraph, revocation step, figure alt and caption; self-reviewed key by key against the English source and the catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: pt-BR changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "navigation",
    "pages",
    "permissions-and-public-links"
  ],
  "aliases": [
    "views-and-filters",
    "share-a-view"
  ],
  "tags": [
    "Salvar uma visualização do seu trabalho",
    "Compartilhar e revogar uma visualização em modo somente leitura",
    "Compartilhar e revogar uma visualização somente leitura"
  ],
  "figures": [
    {
      "id": "views-and-filters-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/work-view-filters.webp",
      "alt": "Menu Filtros com o campo de pesquisa, Criar com o Numo, os submenus das propriedades e Classificar.",
      "caption": "Pesquise qualquer valor de filtro, abra o submenu de uma propriedade ou escolha uma ordem. Com Criar com o Numo, você descreve os filtros que quer.",
      "revision": 16,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        304,
        448
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "share-a-view-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/work-share-view.webp",
      "alt": "Primeira etapa do compartilhamento de uma visualização: a escolha entre Senha e Qualquer pessoa com o link.",
      "caption": "O compartilhamento de uma visualização começa pela escolha de quem pode abrir o link. Visualizações compartilhadas são sempre somente leitura.",
      "revision": 16,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1156,
        1048
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "views-and-filters-steps",
    "share-a-view-steps"
  ]
}
---

Uma visualização salva filtros e ordenação do trabalho ao qual você tem acesso, sem criar uma cópia dos tickets. Compartilhá-la é uma ação separada, e o quadro **Meus tickets** não pode ser compartilhado. Para uma visualização elegível do projeto, confira o conteúdo visível ao visitante antes de distribuir o link.

## Salvar uma visualização do seu trabalho {#views-and-filters}

Comece no quadro de um projeto. Use filtros, ordenação e controles de exibição para escolher o trabalho necessário. Confira o escopo antes de salvar: uma visualização pessoal e uma de projeto não representam o mesmo limite de acesso. **Meus tickets**, o quadro que reúne seus tickets de todos os projetos, tem uma única visualização: altere ali seus filtros e escolha **Salvar** para mantê-los. As visualizações que você cria pertencem ao quadro de um projeto.

Filtre por propriedades disponíveis, como estado, responsável, prioridade, categorias ou objetivo. Ordene o resultado para deixar clara a próxima ação. No kanban, os tickets continuam agrupados por estado; mudar uma visualização não altera estado nem atribuição. Sem um filtro de estado próprio, um quadro mostra apenas **Backlog**, **A fazer**, **Em andamento** e **Em revisão**. Selecione **Concluído** ou **Cancelado** no filtro **Status** para mostrar essas colunas; uma visualização mantém o filtro de estado salvo com ela.

Com a ordenação **Manual**, arraste um cartão dentro da coluna para mudar a posição dele. Pelo teclado, coloque o foco no cartão e pressione Shift+F10, ou clique nele com o botão direito: **Reordenar** oferece **Mover para cima**, **Mover para baixo** e **Mover para o topo**. **Meus tickets** oferece a mesma entrada, exceto na aba **Ciclo**, cuja ordem é calculada para você.

No menu **Filtros**, cada propriedade abre um submenu. Digite no campo de busca do menu para encontrar um valor de qualquer propriedade; cada resultado indica a propriedade a que pertence, como **Prioridade › Alta**. Em um quadro onde o Numo está disponível, **Criar com o Numo** aparece primeiro no menu e passa para o fim da lista assim que você digita: escolha essa opção para enviar o que você digitou ao Numo, que atualiza os filtros da visualização atual. Escolhida sem nada digitado, ela abre o campo de mensagem do Numo.

Salve a visualização com um nome que descreva seu propósito, selecione-a novamente na barra de visualizações no topo do quadro (um menu em uma tela estreita) e verifique os filtros. Edite ou remova a visualização salva quando o propósito mudar. **Excluir visualização** pede confirmação, e um quadro sempre mantém pelo menos uma visualização própria. Compartilhá-la é uma operação de publicação separada com regras próprias de permissão e revogação.

![Menu Filtros com o campo de pesquisa, Criar com o Numo, os submenus das propriedades e Classificar.](/documentation/pt-BR/work-view-filters.webp)

### Resolver resultados vazios ou inesperados {#view-recovery}

Confira todos os filtros, o projeto ativo e sua participação quando tickets esperados não aparecerem. Limpe filtros restritivos antes de supor que dados foram excluídos. Após uma edição, um ticket pode legitimamente sair de uma visualização filtrada. Pesquise seu identificador, ou selecione **Concluído** e **Cancelado** no filtro **Status** de um quadro de projeto sem outros filtros, para inspecionar os valores salvos.

Uma visualização salva não é uma cópia de seus tickets. Excluir a visualização remove sua configuração, enquanto excluir tickets selecionados muda o trabalho subjacente do projeto.

## Compartilhar e revogar uma visualização em modo somente leitura {#share-a-view}

Para compartilhar a visualização na tela, escolha **Compartilhar** no cabeçalho de um quadro de projeto elegível, abra a aba que leva o nome da visualização e escolha **Compartilhar visualização**; [o painel de compartilhamento do projeto](/docs/projects#share-panel) descreve esse painel. Você também pode clicar com o botão direito na aba de qualquer visualização na barra de visualizações e escolher **Compartilhar visualização**. Você precisa ser o proprietário ou um Membro; os leitores mantêm suas visualizações pessoais, mas não podem compartilhar visualizações. Uma visualização pessoal dentro do projeto só pode ser compartilhada pelo próprio usuário. O quadro **Meus tickets** não pode ser compartilhado. Confira filtros e conteúdo visível antes de publicar. Escolha um link público secreto ou proteção por senha, quando disponíveis; a senha exige pelo menos oito caracteres. Copie o link gerado somente depois que a alteração for salva com sucesso. Quando o link já existe, Compartilhar visualização abre as configurações dele: quem pode abrir, o próprio link e as visitas dos últimos 30 dias.

Abra o link em outra sessão do navegador, sem sua conta. Confira o subconjunto de tickets, os campos e os conteúdos vinculados que um visitante pode ver. O link público concede acesso somente leitura à visualização, não participação nem permissão de edição no projeto.

Quem visita o link recebe o quadro do projeto em modo somente leitura, limitado aos tickets que os filtros da visualização mantêm. Tickets em **Triagem** nunca aparecem. A pessoa pode abrir um ticket e ler a descrição junto com as propriedades do cartão: categorias, nomes dos objetivos, prazos, recorrência e eventuais links para plataformas Git remotas. Ela também vê quem criou um ticket, a quem ele está atribuído e a atividade dele: quem mudou o status, a prioridade, o esforço, o responsável, as categorias, o prazo ou a recorrência, e quando. Uma alteração de título ou de descrição aparece sem o texto. Planos de implementação, comentários, recursos, pull requests e e-mails dos membros ficam no projeto. Um link aberto acompanha o quadro: recarrega os tickets, as colunas e a ordem da visualização a cada 15 segundos. Um ticket pai ou uma relação só aparece quando os dois tickets estão na visualização. Leia as descrições dos tickets mantidos pela visualização antes de compartilhá-la; ocultar uma propriedade do cartão não remove esse conteúdo do link.

![Primeira etapa do compartilhamento de uma visualização: a escolha entre Senha e Qualquer pessoa com o link.](/documentation/pt-BR/work-share-view.webp)

### Revogar e conferir {#revoke-view}

Enquanto o quadro de colaboração do projeto está ativado, **Incluir no quadro de colaboração** dá ao link uma aba no quadro. O interruptor fica na última etapa do assistente e nas configurações do link. [Adicionar páginas, bancos de dados e visualizações ao quadro de colaboração](/docs/feedback#feedback-pages-and-views) descreve o que os visitantes veem.

Abra de novo **Compartilhar visualização**, pelo painel **Compartilhar** ou clicando com o botão direito na aba da visualização, selecione **Parar de compartilhar** e confirme. Nas Configurações do projeto, a aba **Compartilhamento** lista todos os links do projeto; o menu de uma visualização abre ali as mesmas configurações do link com **Editar** e permite desativar o link. Compartilhar de novo cria um novo link. Abra o link antigo novamente sem autenticação e confira se o acesso foi negado. A revogação não recupera cópias nem capturas já salvas pelo visitante.

Links secretos de visualizações usam o caminho de publicação de links privados e mantêm `noindex`. Essa política limita a descoberta por mecanismos de busca, mas não equivale a uma senha. Mantenha o link privado se houver conteúdo sensível e use proteção por senha quando apropriado. Não confunda a visualização compartilhada de um usuário com a documentação oficial indexada.

Se o resultado anônimo for diferente do esperado, confira a visualização salva e a configuração antes de encaminhar o link. Verifique o escopo novamente após alterar filtros ou conteúdo vinculado.
