---
{
  "id": "feedback",
  "locale": "pt-BR",
  "title": "Feedback",
  "shareHighlights": [
    {
      "text": "Feedback",
      "tone": "lavender",
      "icon": "chat"
    }
  ],
  "summary": "Publique um quadro de feedback, acompanhe solicitações, modere contribuições e vincule o feedback aceito ao trabalho do projeto.",
  "topic": "Feedback e solicitações",
  "type": "guide",
  "audiences": [
    "owner",
    "visitor",
    "member"
  ],
  "workflows": [
    "F01",
    "F02",
    "F03",
    "F04",
    "F05"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 21,
  "sourceRevision": 19,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-24",
  "compatibility": {
    "version": "0.60.1 (release review)",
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
      "content/knowledge/feedback.md",
      "components/project-feedback-settings.tsx",
      "app/api/projects/[id]/feedback/settings/route.ts",
      "lib/server/feedback/posts.ts",
      "app/f/[token]/feedback-auth.tsx",
      "app/f/[token]/actions.ts",
      "app/f/[token]/me/page.tsx",
      "lib/server/feedback/otp.ts",
      "lib/feedback/types.ts",
      "components/feedback/feedback-team-page.tsx",
      "lib/server/feedback/comment-guard.ts",
      "app/api/projects/[id]/feedback/[postId]/comments/route.ts",
      "app/api/projects/[id]/feedback/[postId]/promote/route.ts",
      "app/api/projects/[id]/feedback/[postId]/link/route.ts",
      "lib/server/feedback/merge.ts",
      "lib/server/feedback/status-sync.ts",
      "lib/server/feedback/notify.ts",
      "components/feedback/feedback-settings-shared.tsx",
      "lib/server/feedback/public-nav.ts",
      "app/f/[token]/voice/route.ts",
      "app/f/[token]/feedback-board-client.tsx",
      "lib/server/feedback/voice.ts",
      "lib/server/feedback/voice-limits.ts",
      "supabase/migrations/20270106320000_atomic_public_feedback_and_share_limits.sql",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-integrations.tsx",
      "app/f/[token]/public-comments.tsx",
      "lib/capabilities.ts",
      "components/reachability-note.tsx",
      "components/settings/collaboration-board-group.tsx",
      "components/feedback/feedback-setup-wizard.tsx"
    ]
  },
  "review": {
    "revision": 21,
    "fact": "agent:claude-code (MIN-1297: on a local instance the feedback setup offers the API alone, checked against components/feedback/feedback-setup-wizard.tsx and components/settings/collaboration-board-group.tsx; no figure affected); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 3 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: the settings checklist now greys out a password-protected share with its note and leaves out a disabled link, checked against app/api/projects/[id]/feedback/settings/route.ts, components/feedback/feedback-settings-shared.tsx, lib/server/feedback/public-nav.ts and messages/*.json; the privacy footer left the public pages (components/public-page-shell.tsx), so feedback-pages-and-views-workflow was recaptured on 2026-12-07 from a local candidate against the preview demo account and inspected; the settings checklist was not exercised in a browser); agent:claude-code (MIN-1060 collaboration board: board publication, tabs and visibility sections rewritten against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx, components/share-board-switch.tsx, lib/server/share-board.ts, lib/server/feedback/public-nav.ts and messages/*.json; the Sharing tab, the row and dialog switches, the anonymous board tabs and a protected tab's password prompt were exercised in a browser on a local candidate against the preview database with disposable data; publish-a-feedback-board-workflow recaptured on 2026-12-07 from the Sharing tab with the demo account and inspected in en and fr; SSO and accent color not exercised); agent:claude-code (MIN-1060 optional Feedback tab: the Feedback tab switch, the Feedback on the board switch, visitor identity moved to the Feedback settings, the Copy link button and the single-tab rule, checked against components/settings/collaboration-board-group.tsx, components/project-feedback-settings.tsx, lib/server/feedback/public-nav.ts and messages/*.json, and exercised in a browser on a local candidate against the preview database with disposable data; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales and inspected in en and de); agent:claude-code (MIN-1060: the Feedback tab row of the board card now links to the Feedback settings instead of carrying a switch, checked against components/settings/collaboration-board-group.tsx and messages/*.json; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales and inspected in fr); agent:claude-code (MIN-1060 tab order: the Tab order row of the board card, checked against components/settings/board-tab-order.tsx and lib/server/feedback/public-nav.ts and exercised with mouse and keyboard on a local candidate against the preview database; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales); agent:claude-code (MIN-1060 board chrome: tabs carry an icon and the application's tab style, the content sits in a framed pane on desktop, a tab change shows the target's skeleton, and the email confirmation dialog verifies the code once typed, with Resend code and Change email, checked against components/public-board-tabs.tsx, components/public-page-shell.tsx, components/public-board-content.tsx, app/f/[token]/feedback-auth.tsx and messages/*.json; the email step was exercised in a browser on a local candidate and the code step only with its screen forced, since the candidate sends no email; publish-a-feedback-board-workflow, submit-and-follow-feedback-workflow and feedback-pages-and-views-workflow recaptured on 2026-12-07 in the six locales; no prose correction needed); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-867: the board on an instance only this computer or a private network reaches, checked against lib/capabilities.ts, components/reachability-note.tsx, components/settings/collaboration-board-group.tsx, components/feedback/feedback-setup-wizard.tsx and components/pages/share-choices.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-863: board sign-in without application email (no email-code sign-in, reading stays open, SSO still identifies), checked against app/f/[token]/feedback-auth.tsx, app/f/[token]/header-identity.tsx, app/f/[token]/me/me-client.tsx, lib/server/feedback/otp.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: pt-BR paragraph on protected shares in the tab checklist rewritten with the catalog note; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: pt-BR changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (pt-BR MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "api-and-webhooks"
  ],
  "aliases": [
    "publish-a-feedback-board",
    "submit-and-follow-feedback",
    "moderate-feedback",
    "feedback-to-issue",
    "feedback-pages-and-views"
  ],
  "tags": [
    "Publicar um quadro de feedback",
    "Enviar, votar e acompanhar feedback",
    "Revisar feedback em privado e responder publicamente",
    "Unir feedback e conectar à entrega",
    "Adicionar páginas e visualizações públicas ao quadro"
  ],
  "figures": [
    {
      "id": "publish-a-feedback-board-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/publish-a-feedback-board-workflow.webp",
      "alt": "Cartão Quadro de colaboração ativado, com a URL pública oculta e o botão Copiar link, a linha Aba Feedback com o botão Configurações de feedback, a ordem das abas e o interruptor da cor de destaque.",
      "caption": "Na aba Compartilhamento, o proprietário ativa o quadro de colaboração. A linha Aba Feedback leva às configurações de feedback. A URL deste quadro de demonstração está oculta.",
      "revision": 21,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        948,
        470
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "submit-and-follow-feedback-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/submit-and-follow-feedback-workflow.webp",
      "alt": "Formulário de feedback do visitante com título, descrição e visibilidade pública ativada.",
      "caption": "Um visitante identificado envia uma necessidade e escolhe sua visibilidade. O exemplo foi realmente enviado com a revisão automática desativada.",
      "revision": 21,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        624,
        394
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "feedback-objective-selection",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/feedback-objective-selection.webp",
      "alt": "Prévia dos componentes de seleção de objetivo para um feedback e uma integração, ambos definidos como Docs.",
      "caption": "Seletores de objetivo com dados de demonstração. Novos feedbacks herdam a configuração da integração.",
      "revision": 21,
      "reviewed": true,
      "capturedAt": "2026-10-10",
      "viewport": [
        680,
        301
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "feedback-pages-and-views-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/feedback-pages-and-views-workflow.webp",
      "alt": "Guia de feedback publicado e selecionado na navegação do mural, legível sem entrar na conta.",
      "caption": "Compartilhe uma página e depois ative Incluir no quadro de colaboração no link dela. Esta página de demonstração foi aberta anonimamente; a URL opaca mantém `noindex`.",
      "revision": 21,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1328,
        668
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "publish-a-feedback-board-workflow",
    "submit-and-follow-feedback-workflow",
    "feedback-objective-selection",
    "feedback-pages-and-views-workflow"
  ]
}
---

O feedback conecta as solicitações dos visitantes ao trabalho de revisão e entrega da equipe. O proprietário configura o mural público; os visitantes enviam e acompanham solicitações, enquanto os membros as moderam ou vinculam a tickets. Gerencie separadamente respostas públicas, notas internas e compartilhamentos de páginas ou visualizações.

## Publicar um quadro de feedback {#publish-a-feedback-board}

Como proprietário, abra **Feedback** nas configurações do projeto e conclua a configuração se o projeto ainda não tiver uma. Ela ativa o quadro de colaboração do projeto com a aba **Feedback**, onde os visitantes postam e votam. O quadro em si é gerenciado na [aba **Compartilhamento**](/docs/projects#shared-items): o interruptor, a **URL pública**, a linha **Aba Feedback** e a cor de destaque. Escolha **Copiar link** ao lado da URL pública e abra-a em um navegador sem login para conferir o que um visitante vê. Só o proprietário pode alterar a publicação, renovar os tokens ou gerenciar o segredo de SSO.

O feedback é opcional no quadro. O interruptor do cartão **Feedback no quadro**, em **Feedback**, ativa ou desativa o feedback. Em **Compartilhamento**, a linha **Aba Feedback** mostra o estado, e **Configurações de feedback** abre esse cartão. Com ele desativado, o quadro mantém as outras abas, o endereço abre a primeira delas e as páginas de feedback ficam indisponíveis. O cartão **Feedback no quadro** também define os comentários públicos, a exibição das categorias e se os visitantes se identificam por código enviado por e-mail ou pelo SSO configurado. Revise os dados visíveis antes de divulgar a URL. Os visitantes podem ler sem se identificar; para postar, votar e comentar, precisam de uma identidade no quadro. As representações públicas não mostram o e-mail nem o nome real dos visitantes, mas a equipe pode tratar em particular o feedback identificado.

Em uma instância auto-hospedada que só este computador acessa, como uma [instância local](/docs/install-locally#inbound-reachability), os visitantes não conseguem abrir o quadro. Por isso, a configuração de feedback não oferece um quadro ali, só a API de feedback para o seu próprio aplicativo, e avisa que só código executado neste computador pode chamá-la. Um quadro já ativado continua na aba **Compartilhamento**, onde você pode desativá-lo. Com um endereço de rede privada ou VPN, só os dispositivos conectados a ela podem abrir o quadro.

### Separar publicação e ingestão {#channels}

Desativar o quadro, ou a aba **Feedback** dele, torna as páginas de feedback indisponíveis para os visitantes. A recepção entre servidores usa uma chave de integração de feedback separada e pode continuar sem eles. A escolha de visibilidade de um feedback, seu estado de revisão e seu status de spam também controlam sua exibição; ativar o quadro não publica, por si só, todos os feedbacks.

O proprietário ativa ou desativa a **Revisão do Numo** nas configurações de Feedback do projeto; não existe um interruptor separado na instância. Com a revisão ativa, os envios do quadro público e das integrações aguardam revisão antes da publicação, enquanto os feedbacks criados pela equipe não ficam retidos. O que é marcado como sensível, como uma vulnerabilidade ou dados pessoais, passa a ser privado e aguarda em **Para revisar**. A revisão usa o provedor de IA da instância e o orçamento de IA do proprietário do projeto: quando o orçamento acaba, os feedbacks aguardam, visíveis apenas para a equipe, a menos que o proprietário ative **Publicar sem revisão quando o orçamento de IA acabar**. Com a revisão desativada, os feedbacks são publicados como enviados, sem categorias automáticas, filtro de brincadeiras nem verificação de privacidade. O mesmo acontece quando o proprietário não tem IA, nem a da instância nem uma chave própria: a revisão não é executada. Confira a fila depois de enviar um exemplo de demonstração. O Numo só envia respostas públicas quando solicitado explicitamente.

![Cartão Quadro de colaboração ativado, com a URL pública oculta e o botão Copiar link, a linha Aba Feedback com o botão Configurações de feedback, a ordem das abas e o interruptor da cor de destaque.](/documentation/pt-BR/publish-a-feedback-board-workflow.webp)

## Enviar, votar e acompanhar feedback {#submit-and-follow-feedback}

Abra a URL pública do mural. Você pode ler feedbacks públicos sem uma conta minddy. Para enviar, votar ou comentar, identifique-se pelo código de email do mural ou pelo link SSO do produto. Os códigos por e-mail precisam do e-mail do aplicativo da instância: sem ele, o quadro não oferece login por código, os visitantes continuam podendo lê-lo e só o link SSO do produto os identifica. O código vale por dez minutos e permite cinco tentativas; aguarde ao menos sessenta segundos antes de pedir outro. Nunca compartilhe o código.

Procure solicitações existentes antes de publicar. Escreva um título específico e descreva a necessidade e seu contexto. O título aceita 200 caracteres; o corpo, 10.000. A opção pública vem selecionada por padrão; desmarque-a para enviar a solicitação em privado à equipe. Confira se o texto contém segredos antes de enviar. A moderação opcional pode manter a solicitação pendente antes de sua exibição pública.

Use o microfone no formulário de envio para ditar o título e a descrição. Primeiro, identifique-se no mural e permita o acesso ao microfone; depois, pare a gravação e confira o texto antes de escolher Enviar. O ditado preenche o rascunho; ele não envia a solicitação. A disponibilidade depende do funcionamento dos provedores de transcrição e de IA da instância e do orçamento de IA do proprietário do projeto; não há um interruptor separado da instância para a voz. O microfone só aparece se o proprietário do projeto tiver transcrição e IA disponíveis; a configuração do visitante não conta. O uso é cobrado desse proprietário de acordo com suas configurações de provedores, em vez de ser cobrado da conta do visitante.

As gravações no mural público são limitadas a 10 MiB. A transcrição permite 20 solicitações por visitante identificado e 40 por endereço IP por hora, por mural; a interpretação do rascunho tem um limite separado de 40 solicitações por visitante por hora. Esses limites são separados dos limites de ditado da conta. Se aparecer uma mensagem de limite atingido, aguarde antes de tentar novamente; se a voz estiver indisponível, digite a solicitação.

### Votar, comentar e acompanhar {#follow}

Vote em uma solicitação existente em vez de duplicá-la. Cada identidade tem um voto por feedback, em uma solicitação que você ainda pode ler: pública ou sua. Para comentar, é necessário identificar-se e os comentários públicos precisam estar habilitados; um comentário público aceita 5.000 caracteres. Uma conversa longa abre nos comentários mais recentes; escolha **Mostrar comentários anteriores** para ler o restante. Você pode remover definitivamente seu próprio comentário depois de confirmar, e a equipe pode moderar comentários públicos.

Abra Meu feedback para encontrar suas solicitações e votos, conforme o que sua identidade atual pode acessar. Leia ali, ou na solicitação, o status público e as respostas da equipe. Notas internas da equipe não são respostas públicas. Se o SSO tiver expirado, volte por um novo link do produto; mudar de navegador ou identidade pode alterar a lista pessoal.

![Formulário de feedback do visitante com título, descrição e visibilidade pública ativada.](/documentation/pt-BR/submit-and-follow-feedback-workflow.webp)

## Revisar feedback em privado e responder publicamente {#moderate-feedback}

Os filtros da lista combinam status, objetivo, categorias, autor, origem e estado de revisão; a visibilidade fica disponível quando o quadro público está ativado. Vários valores da mesma propriedade são alternativas; propriedades diferentes são combinadas. Redefina os filtros para voltar à lista inicial. A lista mostra até 500 solicitações que correspondem a esses filtros por vez. Abra o submenu de uma propriedade para selecionar seus valores; o número indica quantos estão selecionados. Digite no campo de busca do menu para encontrar um valor de qualquer propriedade, como um autor, sem abrir o submenu dela. No celular, os filtros abrem em um painel que lista cada propriedade com seus valores.

O proprietário do projeto e os Membros abrem Feedback no projeto e selecionam uma solicitação da fila de revisão ou da lista. Os leitores podem ler as solicitações, mas não moderá-las. Leia o envio original, a escolha pública ou privada, o estado de revisão e as sugestões de moderação ou duplicatas. É possível esclarecer o título e o corpo canônicos sem perder os textos originais enviados. Atribua categorias e um status público adequado; spam nunca aparece no mural público. Uma solicitação privada continua distinta de uma solicitação pública que apenas está pendente.

A tradução opcional aparece ao lado do texto original para a equipe; o mural público mantém o feedback como foi escrito. Confira as classificações de IA antes de confiar nelas. Se um feedback estiver vinculado a um ticket, seu status será controlado por esse ticket e não poderá ser editado de forma independente.

Para agir sobre vários feedbacks de uma vez, mantenha Shift pressionado e clique em cada feedback da lista; os feedbacks selecionados ganham um fundo colorido, e um clique no espaço vazio da lista limpa a seleção. Escolha **Ações** na barra flutuante, ou pressione Command+K no macOS ou Ctrl+K nos outros sistemas, para **Alterar status**, **Alterar objetivo**, **Adicionar uma categoria** ou **Remover uma categoria**, **Alterar visibilidade** quando o quadro está publicado, publicar as análises de IA pendentes ou **Mover para a lixeira** após uma confirmação. **Recusado** e **Spam** pedem a mesma confirmação que em um único feedback, e um feedback cujo status segue um ticket vinculado o mantém. **Pergunte ao Numo** na barra, ou @, abre o Numo com todos os feedbacks selecionados no contexto.

### Notas e respostas públicas {#responses}

Escolha a discussão interna para as notas da equipe. Respostas públicas ficam visíveis aos visitantes; confira a visibilidade antes de enviar. Um leitor com **Pode comentar** pode participar das conversas de discussão interna, mas não pode responder publicamente no mural. As respostas herdam a visibilidade da conversa, por isso escolher o modo interno no campo de composição não torna privada uma resposta em uma conversa pública. Respostas públicas do Numo exigem uma solicitação explícita; mencioná-lo em um comentário público não provoca uma resposta automática.

Os membros podem excluir comentários públicos para moderá-los. Só o autor pode editá-los, e a equipe nunca reescreve as palavras dos visitantes. Comentários internos mantêm as regras que reservam essas ações ao autor. Depois de uma resposta pública ou ação de moderação, consulte o mural sem sessão para confirmar a visibilidade pretendida.

### Escolher um objetivo para um feedback {#feedback-objective}

A lista mostra o objetivo vinculado abaixo do autor e das categorias. Nas propriedades do objetivo, a contagem de feedbacks inclui as solicitações existentes e não mescladas, inclusive as privadas visíveis à equipe. Selecione o número para abrir os feedbacks filtrados por esse objetivo, com todos os status.

Como proprietário ou Membro, escolha **Objetivo** nas propriedades do feedback ou ao criá-lo internamente. Escolha **Nenhum** para remover o vínculo. O objetivo deve pertencer ao mesmo projeto. Essa associação é interna, não expõe objetivos privados no quadro público e não conta para o progresso dos tickets.

O proprietário pode escolher um objetivo opcional ao criar uma integração de feedback em **Configurações do projeto** → **Integrações**, ou alterá-lo depois na linha **Objetivo dos novos feedbacks** abaixo de uma integração de feedback existente. Esse seletor também pode criar um objetivo novo. Novos envios da API herdam esse objetivo, inclusive com `analyze: false`. Alterar a configuração não move feedbacks existentes. Se o objetivo estiver na lixeira, escolha um ativo ou remova a configuração antes de enviar novamente. O Numo nunca escolhe um objetivo durante a revisão de feedbacks. Peça explicitamente para vincular uma solicitação ou remover seu vínculo.

A conversão cria um ticket com o objetivo e as categorias do feedback. Você pode alterá-los no formulário de criação. Sem um objetivo escolhido, o campo fica vazio mesmo com o Smart Fill ativado. Alterar depois o objetivo do feedback não move um ticket já vinculado. Mesclagens exigem que as duas solicitações tenham o mesmo objetivo, inclusive quando ambas não têm nenhum. Alinhe os objetivos primeiro se a equipe decidir que descrevem a mesma necessidade.

Um grupo mesclado compartilha um único objetivo. Alterar o objetivo da solicitação principal também atualiza as solicitações incorporadas, permitindo uma nova mesclagem do grupo.

![Prévia dos componentes de seleção de objetivo para um feedback e uma integração, ambos definidos como Docs.](/documentation/pt-BR/feedback-objective-selection.webp)

## Unir feedback e conectar à entrega {#feedback-to-issue}

Como proprietário ou Membro, abra a solicitação, escolha **Mesclar em…** e selecione na paleta de comandos a solicitação canônica do mesmo projeto. A opção só aparece quando outra solicitação pode recebê-la. Leia as duas necessidades primeiro: uma redação parecida não comprova que ambas busquem o mesmo resultado. A solicitação atual vira a duplicata, os votos são unidos por identidade e a duplicata redireciona para a solicitação canônica. Se a solicitação canônica não for pública, o autor da duplicata continua a abri-la somente para leitura, e os demais visitantes não obtêm nenhuma página. Confira o evento de união na atividade; a ação de desfazer usa esse evento. Rejeite uma sugestão incorreta da IA em vez de aceitá-la apenas para esvaziar a fila.

### Criar ou vincular trabalho {#work}

Transforme a solicitação em um novo ticket quando o trabalho ainda não estiver registrado. Confira os campos de criação antes de confirmar; sem campos fornecidos, a promoção cria por padrão trabalho no `backlog`. Se já existir um ticket, use a ação de vincular. **Vincular a um ticket existente** abre a paleta de comandos nos tickets do projeto, exceto os cancelados e duplicados. Descrever a necessidade também lista tickets encontrados [pelo sentido](/docs/navigation#search-by-meaning) em **Relacionados pelo sentido**, depois das correspondências de texto, o que ajuda quando a solicitação não usa as palavras do ticket. Um feedback já vinculado não pode ser promovido novamente. Desvincular pede confirmação antes; depois mantém o último status público e encerra a relação com o ticket.

O status vinculado acompanha o ticket: `triage`/`backlog`/`duplicate` → `open`; `todo` → `planned`; `in_progress`/`in_review` → `in_progress`; `done` → `shipped`; `canceled` → `declined`. Devolver o trabalho ao `backlog` também reabre o status do feedback. Depois de alterar um estado, confira o ticket vinculado e a solicitação sem sessão.

As notificações à equipe por novo feedback dependem da origem e da transição de revisão. Não prometa ao votante um email automático a cada união ou atualização de ticket; ele pode consultar o status público e as respostas em Meus comentários. O vínculo mostra o progresso sem expor o ticket privado.


## Adicionar páginas, bancos de dados e visualizações ao quadro de colaboração {#feedback-pages-and-views}

O quadro de colaboração reúne os links de compartilhamento que você coloca nele e, quando a aba **Feedback** está ativada, o feedback, cada um em uma aba. Um link deixado fora do quadro continua sendo um link direto: abre pelo próprio endereço e não mostra abas.

Compartilhe primeiro a página, o banco de dados ou a visualização. Depois ative **Incluir no quadro de colaboração** na última etapa do assistente de compartilhamento ou nas configurações do link. O proprietário também pode usar o interruptor **No quadro** em cada linha da [aba **Compartilhamento**](/docs/projects#shared-items). O interruptor só aparece enquanto o quadro está ativado. As abas seguem a linha **Ordem das abas** dessa aba, e um link colocado depois no quadro fica por último.

Um link protegido por senha pode ficar no quadro: a aba mostra o nome dele com um cadeado e, ao abrir, a senha é pedida. Deixe um link fora do quadro quando até o nome dele precisar continuar privado. Um link desativado não tem aba.

### Conferir e remover acesso {#visibility}

Abra o quadro sem fazer login. Percorra as abas e confira os títulos e o conteúdo; uma aba protegida deve pedir a senha. O quadro e os links colocados nele mostram o mesmo cabeçalho e as mesmas abas. Com uma única aba, nenhuma navegação é exibida.

Para remover uma aba, desative **Incluir no quadro de colaboração** nesse link. Isso remove a aba, não o link: pare de compartilhar para remover o acesso direto. Desativar o quadro remove todas as abas e as páginas de feedback; cada link continua abrindo pelo próprio endereço. Depois de uma alteração, confira tanto o quadro quanto o endereço do link.

![Guia de feedback publicado e selecionado na navegação do mural, legível sem entrar na conta.](/documentation/pt-BR/feedback-pages-and-views-workflow.webp)
