---
{
  "id": "projects",
  "locale": "pt-BR",
  "title": "Projetos e membros",
  "shareHighlights": [
    {
      "text": "Projetos",
      "tone": "lavender",
      "icon": "folder"
    },
    {
      "text": "membros",
      "tone": "sage",
      "icon": "team"
    }
  ],
  "summary": "Configure um projeto do minddy, convide colaboradores, escolha o que o proprietário, os membros e os leitores podem fazer e transfira a propriedade.",
  "topic": "Primeiros passos",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "S05",
    "S06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 39,
  "sourceRevision": 39,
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
      "components/home/home-invitations.tsx",
      "lib/server/invite-link.ts",
      "components/invite-link-landing.tsx",
      "components/project-welcome-card.tsx"
    ],
    "evidence": [
      "lib/server/view-shares.ts",
      "content/knowledge/settings-and-data.md",
      "components/settings/project-general-section.tsx",
      "components/inbox-content.tsx",
      "components/home/onboarding-join-dialog.tsx",
      "components/project-members.tsx",
      "lib/server/update-project.ts",
      "lib/project-key.ts",
      "components/project-context-actions.tsx",
      "components/projects/project-trash-dialog.tsx",
      "components/settings/project-visibility-section.tsx",
      "components/settings/account-hidden-projects-section.tsx",
      "lib/use-hidden-projects.ts",
      "lib/use-offered-projects.ts",
      "components/global-board.tsx",
      "app/api/me/issues/export/route.ts",
      "lib/server/cycles.ts",
      "lib/server/hidden-projects.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/settings/project-identity-header.tsx",
      "components/settings/inline-edit-field.tsx",
      "components/project-categories.tsx",
      "lib/server/categories.ts",
      "components/settings/project-settings-page.tsx",
      "components/create-project-wizard.tsx",
      "lib/project-draft.ts",
      "lib/members-api.ts",
      "lib/server/collaborators.ts",
      "lib/collaborator-search.ts",
      "components/collaborator-suggestions.tsx",
      "app/api/me/collaborators/route.ts",
      "components/ui/confirm-delete-dialog.tsx",
      "components/stats/project-statistics.tsx",
      "components/stats/issue-graph.tsx",
      "components/stats/issue-graph-canvas.tsx",
      "components/stats/issue-graph-viewer.tsx",
      "lib/project-stats.ts",
      "lib/issue-graph-layout.ts",
      "app/api/projects/[id]/pull-request-stats/route.ts",
      "components/settings/ai-instructions-section.tsx",
      "components/ai-instruction-proposal-card.tsx",
      "lib/ai-instructions.ts",
      "lib/server/ai-instruction-proposals.ts",
      "lib/server/numo/wake-context.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/share-stats.ts",
      "lib/settings-sections.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/project-presence.ts",
      "components/auth/auth-entry.tsx",
      "app/(auth)/login/page.tsx",
      "app/(auth)/signup/page.tsx",
      "lib/server/invitation-token.ts",
      "lib/server/invite-link.ts",
      "proxy.ts"
    ]
  },
  "review": {
    "revision": 39,
    "fact": "agent:claude-code (MIN-1277: the Secrets tab every role sees and what a transfer does to its access, checked against lib/settings-sections.ts and lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: Share is back in a feedback request's header on a phone; checked against components/feedback/feedback-team-page.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: invitations on Home without Numo's message, and the suggested instruction shown in project settings only; checked against components/home/home-invitations.tsx and components/settings/ai-instructions-section.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1321: members and readers also open the Code tab of the project settings; checked against lib/settings-sections.ts and its test; no figure affected); agent:claude-code (December UI refinements: figures project-statistics and project-issue-graph recaptured: statistics cards are gray without a border; browser clock stopped on 2026-11-01, where the Lumen demo history ends; checked against components/stats/project-statistics.tsx; text unchanged); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/settings/project-settings-page.tsx and lib/settings-sections.ts and messages/pt-BR.json); agent:claude-code (UI refinements branch: pt-BR text updated from English revision 32: #project-removal adds Leave project in the sidebar's project menu; #project-members and #invite-link add the invitation card on the sign-in screen; quoted labels checked against messages/pt-BR.json; rest of the article unchanged; facts as reviewed in en; no figure recaptured); agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1106: joining by invite link while an email invitation waits keeps the stronger role and notifies its sender, checked against supabase/migrations/20270109200228_invite_link_join_keeps_invitation_role.sql and lib/server/invite-link.ts, probed on the preview database in a rolled-back transaction; not exercised in a browser; no figure affected); agent:claude-code (MIN-1106: an invitation link opened while signed in with the invited address, or after confirming it, now shows the project with Join instead of accepting at once; checked against app/(app)/invitations/[token]/page.tsx, components/invitation-landing.tsx and messages/*.json (Projects inviteLinkTitle and join); not exercised in a browser; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1089 follow-up: several addresses separated by commas in the invitation field, the viewer's own member line reading You, and the link tab showing an existing link with Copy link and Manage link, checked against components/project-members.tsx, lib/invite-emails.ts, components/project-share-panel.tsx and messages/*.json, and exercised in a browser on a local candidate against the preview database; figure project-members recaptured); agent:claude-code (MIN-1089: new section #share-panel and the first sentence of #project-members: the Share button and panel, presence dots and header avatars, the two tabs named after the project and after the view, page or database on screen, the guest count beside Members, command palette and context-menu entries; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment, desktop and phone layouts, with two accounts; labels checked against messages/pt-BR.json; not exercised by this reviewer; no figure affected, existing figures kept); agent:claude-code (MIN-1065 follow-up: role table and guest-limit sentence reworded from publication links to share links to match the Share page dialog labels of messages/pt-BR.json; no behavior change documented; no figure affected); agent:claude-code (MIN-1065: the owner-only Shared items tab, its rows, 30-day counts and Disable link action, the public-link visitor row and the guest-limit sentence, checked against components/settings/project-shares-section.tsx, lib/server/share-stats.ts, lib/settings-sections.ts and components/settings/project-settings-page.tsx; labels checked against messages/pt-BR.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no figure shows the tab, existing figures kept; no screenshot recaptured); agent:claude-code (MIN-962: #project-settings, Categories and AI instructions paragraphs, source audit against components/settings/project-settings-page.tsx, lib/settings-sections.ts and components/project-members.tsx; tab labels checked against messages/*.json; no browser walkthrough; no figure shows a member's settings; existing figures kept, not recaptured); agent:claude-code (MIN-1016: Numo sentence of #hide-project, source audit against lib/server/hidden-projects.ts, lib/server/assistant/execute-tool.ts, lib/server/numo/journal-prompt.ts, memory-prompt.ts, home-brief.ts and wake-context.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-988: AI instructions tab in the tab list, new sections #ai-instructions and #ai-instruction-suggestions, source audit against components/settings/ai-instructions-section.tsx, components/ai-instruction-proposal-card.tsx, lib/ai-instructions.ts, lib/server/update-project.ts, lib/server/ai-instruction-proposals.ts and messages/*.json; no browser walkthrough; no figure shows this tab; existing figures kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 collaboration board: Sharing tab and Shared items rewritten against components/settings/project-shares-section.tsx, components/settings/collaboration-board-group.tsx, lib/settings-sections.ts and messages/*.json; the tab, its board card and the row switch were exercised in a browser on a local candidate against the preview database; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060 optional Feedback tab: the board card rows, the On the board switch and the More actions menu with Copy link, checked against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx and messages/*.json, and exercised in a browser on a local candidate; no figure affected); agent:claude-code (MIN-1060: the Feedback tab row of the board card links to the Feedback settings, checked against components/settings/collaboration-board-group.tsx; no figure affected); agent:claude-code (MIN-1060 tab order: the Tab order row, checked against components/settings/board-tab-order.tsx; no figure affected); agent:claude-code (invite suggestions: people from your other projects now appear in a menu under the field, picked with the pointer or the arrows and Enter, checked against components/collaborator-suggestions.tsx and components/project-members.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: sentence on inviting without application email (Invite people card note, Inbox, invite link, Extend invitation), checked against components/project-members.tsx, lib/server/members.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1321 sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR UI refinements passages translated from en revision 32 in the locale's informal register and glossary, with catalog UI labels from messages/pt-BR.json; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1105 passages translated from en with catalog UI labels from messages/pt-BR.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1089 follow-up sentences, translated from the English revision 28 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1089 Share panel section and opening sentence, translated from the English revision 27 with catalog UI labels, in the locale's register and glossary; reviewed sentence by sentence against the English; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1065 Shared items section, visitor row and guest-limit sentence, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-962 passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1016 sentence written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: pt-BR changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (pt-BR sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "git",
    "trash-and-recovery",
    "notifications-and-inbox",
    "permissions-and-public-links",
    "glossary-and-data-model"
  ],
  "aliases": [
    "project-settings",
    "project-members"
  ],
  "tags": [
    "Configurar um projeto",
    "Convidar pessoas para um projeto"
  ],
  "figures": [
    {
      "id": "project-settings-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/project-general.webp",
      "alt": "Cabeçalho do projeto com o ícone e seu selo de edição, o nome, a chave e os números Tickets, Membros, Objetivos, Categorias e Criado em.",
      "caption": "Selecione o ícone, o nome ou a chave para alterá-los no lugar; mover o projeto para a lixeira continua sendo uma ação separada, mais abaixo.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        359
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-members-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/project-members.webp",
      "alt": "Cartão “Convidar pessoas”, depois o cartão “Link de convite” com “Entra como Membro” e o botão “Copiar link”, acima do cartão Membros, que lista três membros de demonstração com o proprietário identificado.",
      "caption": "Convide por email ou compartilhe o link de convite, e identifique o proprietário antes de remover o acesso de um membro.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-09",
      "viewport": [
        948,
        584
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-statistics-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/project-statistics.webp",
      "alt": "Seções Ritmo, Situação atual e Colaboradores de um projeto com cerca de mil tickets: barras semanais de tickets criados e concluídos, uma barra de status, indicadores de saúde e uma barra de status por pessoa.",
      "caption": "O ritmo compara as últimas quatro semanas com as quatro anteriores; os tickets atrasados e parados apontam o trabalho a observar.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        906
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-issue-graph",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/project-issue-graph.webp",
      "alt": "Grafo dos tickets abertos agrupados em bolhas coloridas por objetivo em torno de âncoras quadradas, com setas cinza do ticket pai para o subticket, setas vermelhas de bloqueio, ligações Relacionado tracejadas, linhas cinza entre objetivos, a legenda, o interruptor Incluir tickets e objetivos fechados e o botão Ampliar o grafo no canto superior direito.",
      "caption": "Passe o cursor sobre um ponto para ler o ticket e destacar suas ligações; selecione-o para abrir o ticket no painel lateral.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        862
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-settings-steps",
    "project-members-steps",
    "project-statistics-steps",
    "project-issue-graph"
  ]
}
---

Um projeto reúne tickets, objetivos, páginas e as pessoas que trabalham neles. Seu único proprietário gerencia as configurações administrativas e os papéis. Os membros trabalham no conteúdo e convidam pessoas, e os leitores acompanham o projeto; ambos podem sair dele. Use as seções abaixo para configurar o projeto, escolher quem pode fazer o quê, transferir a propriedade ou resolver um problema de convite.

## Configurar um projeto {#project-settings}

Abra o projeto e depois suas configurações. As configurações do projeto pertencem ao proprietário. Os membros e os leitores, qualquer que seja o papel, veem só quatro abas: **Geral**, onde consultam a identidade e as estatísticas do projeto, ocultam o projeto para si ou saem dele, **Membros**, que lista as pessoas do projeto, e **Código**, onde escolhem [a pasta do projeto nos próprios computadores](/docs/code-agent#code-agent-setup). A quarta, **Segredos**, contém [as senhas, os tokens e os arquivos do projeto](/docs/secrets): quem não tem acesso a eles vê apenas a quem pedir.

A aba **Geral** abre com a identidade do projeto: o ícone, o nome e a chave, e depois cinco números: **Tickets**, **Membros**, **Objetivos**, **Categorias** e **Criado em**. Como proprietário, você altera o ícone, o nome e a chave onde eles aparecem; não há mais botão Salvar. Selecione o ícone e escolha **Novo orbe** (oferecido só enquanto nenhuma imagem cobre o orbe), **Enviar uma imagem**, **Importar de um site…**, que pede o endereço do site e importa o ícone dele quando você escolhe **Importar**, ou, se houver uma imagem, **Remover a imagem**, que pede confirmação antes porque a imagem é excluída. Selecione o nome ou a chave para editá-los: no computador eles viram um campo em que Enter ou sair do campo salva e Esc cancela; no celular abre um painel com **Salvar**. O nome não pode ficar vazio. A chave é normalizada para maiúsculas e precisa ter de 2 a 5 letras (A–Z); caso contrário, aparece um erro e a chave não é salva. Revise os identificadores resultantes depois de alterá-la. O ícone só distingue o projeto na navegação; ele não muda a participação no projeto. Membros e leitores veem o mesmo cabeçalho sem esses controles.

Abaixo do cabeçalho vêm as estatísticas do projeto, calculadas a partir dos próprios dados e visíveis para todas as pessoas do projeto. **Ritmo** compara os tickets concluídos nas últimas quatro semanas com as quatro semanas anteriores, mostra se o backlog cresceu ou diminuiu nesse período e informa o prazo mediano entre a criação e **Concluído** nos últimos 90 dias; o gráfico mostra os tickets criados e concluídos a cada semana ao longo de doze semanas. **Situação atual** divide todos os tickets por status e conta os tickets abertos atrasados, sem responsável ou parados, ou seja, em andamento ou em revisão sem alterações há 14 dias. Quando há pull requests vinculados aos tickets do projeto, **Pull requests** mostra quantos foram mesclados, o tempo mediano até mesclar, a proporção de tickets concluídos entregues por um pull request mesclado e as mesclagens por semana. **Colaboradores** lista quem concluiu mais tickets nos últimos 90 dias e divide os tickets de cada pessoa por status: os abertos como estão agora, os fechados nesses 90 dias. **Grafo de tickets** desenha os tickets abertos ligados por uma relação ou por um ticket pai, coloridos pelo status, com setas do ticket pai para o subticket e do ticket que bloqueia para o bloqueado. Os tickets se agrupam em uma bolha colorida por objetivo, em torno de um quadrado que representa o objetivo e carrega suas próprias relações; uma linha cinza entre dois objetivos resume as ligações entre os tickets deles, que aparecem ao passar o cursor sobre um deles. Quando há muitos tickets, ficam os mais conectados de cada objetivo, e a bolha indica quantos foram ocultados. Selecione um ticket para abri-lo no painel lateral, ou o quadrado de um objetivo para abrir o objetivo; **Incluir tickets e objetivos fechados** adiciona o trabalho concluído. **Ampliar o grafo**, no canto superior direito do grafo, abre-o em tela cheia e desenha mais tickets quando o cartão oculta alguns: use a roda do mouse, um gesto de pinça ou os botões para dar zoom, e arraste para se mover. Passe o ponteiro sobre um ticket para ver seu cartão completo e os identificadores dos tickets ligados a ele, ou sobre o quadrado de um objetivo para ver o cartão do objetivo. Tickets cancelados e duplicados nunca contam como concluídos. Passe o cursor sobre uma barra ou coloque o foco nela para ler os valores exatos. O Numo e os clientes do minddy MCP leem os mesmos números, com os próprios tickets atrasados e parados.

![Seções Ritmo, Situação atual e Colaboradores de um projeto com cerca de mil tickets: barras semanais de tickets criados e concluídos, uma barra de status, indicadores de saúde e uma barra de status por pessoa.](/documentation/pt-BR/project-statistics.webp)

![Grafo dos tickets abertos agrupados em bolhas coloridas por objetivo em torno de âncoras quadradas, com setas cinza do ticket pai para o subticket, setas vermelhas de bloqueio, ligações Relacionado tracejadas, linhas cinza entre objetivos, a legenda, o interruptor Incluir tickets e objetivos fechados e o botão Ampliar o grafo no canto superior direito.](/documentation/pt-BR/project-issue-graph.webp)

As outras abas são **Categorias**, **Membros**, **Recorrências**, **Smart Fill**, **Feedback**, **Git**, **Importar**, **Integrações** e **Compartilhamento**; só o proprietário as vê, exceto **Membros**. Siga o guia correspondente antes de habilitar um provedor ou trabalho automático. As preferências da conta, como o idioma da interface, são separadas da configuração do projeto.

Em **Categorias**, o proprietário gerencia as categorias que classificam os tickets. Escolha **Nova categoria** na linha de título do cartão: uma linha com um ponto de cor e um campo de nome aparece no topo da lista. Pressione Enter ou escolha **Adicionar** para criar a categoria; Esc fecha a linha sem criá-la. Selecione o ponto de cor de uma categoria para abrir a lista de cores, onde você pode digitar o nome de uma cor para encontrá-la; a cor escolhida é aplicada na hora (no celular a lista abre em um painel), ou selecione o nome dela para renomeá-la ali mesmo. O botão de excluir pede confirmação e depois remove a categoria de todos os tickets. Assim que o projeto tem duas categorias ou mais, cada linha mostra uma alça à esquerda: arraste-a para subir ou descer a categoria. Pelo teclado, coloque o foco na alça, pressione Espaço, mova a categoria com as setas para cima e para baixo e pressione Espaço de novo para soltá-la; Esc cancela. Essa ordem é a que todos os menus e filtros de categorias mostram para todo o projeto. O Numo e os clientes MCP do minddy também podem lê-la e alterá-la, por exemplo quando você pede ao Numo para colocar uma categoria em primeiro lugar.


![Cabeçalho do projeto com o ícone e seu selo de edição, o nome, a chave e os números Tickets, Membros, Objetivos, Categorias e Criado em.](/documentation/pt-BR/project-general.webp)

### Orientar o Smart Fill {#ai-instructions}

A aba **Smart Fill** tem duas partes, que só o proprietário vê e altera. **Atribuição** deixa o Smart Fill escolher quem fica com um ticket, a partir de uma regra que você escreve para cada membro ([como ele escolhe](/docs/issues#create-an-issue)). **Instruções da IA** contém o que o Smart Fill segue neste projeto, seja quem for que crie o ticket e de que forma: pelo formulário, pelo Numo, por uma integração ou por um cliente MCP.

**Idioma de trabalho** define o idioma em que o Smart Fill escreve os títulos dos tickets e os nomes dos objetivos, qualquer que seja o idioma da descrição. O feedback também é traduzido para ele quando o projeto não tem um idioma da equipe. **Automático**, o padrão, mantém cada título no idioma da sua descrição.

As instruções são opcionais: o Smart Fill funciona sem nenhuma. Adicione uma quando sua equipe, ou um dos membros, trabalhar de um jeito que a IA deva seguir. Escolha **Nova instrução** e depois o assunto: **Títulos dos tickets**, **Prioridade, esforço e categorias**, **Objetivos** ou **Atribuição**. Escreva com palavras simples, em até 500 caracteres, por exemplo "tudo o que envolve pagamentos tem pelo menos prioridade alta", e escolha **Salvar**. Cada um dos quatro assuntos recebe uma instrução; o X na linha dela a remove no próximo **Salvar**. A instrução **Atribuição** se soma às regras por membro da parte anterior e não as substitui; com ela, o Smart Fill escolhe entre vários membros mesmo quando nenhum tem uma regra. Uma instrução orienta uma escolha entre as categorias, os objetivos e os membros que já existem no projeto. Ela não pode adicionar nenhum e não remove um limite de uso. Você também pode pedir ao Numo que defina o idioma ou uma instrução ([guia do Numo](/docs/numo#project-instructions)).
### Instruções sugeridas {#ai-instruction-suggestions}

Uma vez por semana, o minddy conta os valores definidos pelo Smart Fill que alguém alterou manualmente em até sete dias. Quando a mesma propriedade foi corrigida em pelo menos cinco tickets de um projeto em trinta dias, o minddy procura o que essas correções têm em comum e, se encontra um padrão, sugere uma instrução ao proprietário. As alterações feitas pelo Numo, por uma integração, por um cliente MCP, por uma rotina ou pela sincronização de um repositório não são contadas.

A sugestão aparece no topo de **Instruções da IA**, na aba **Smart Fill**, com a instrução em um campo que você pode editar. **Adicionar instrução** salva esse texto como a instrução do campo; ele já inclui o que o campo dizia antes. **Dispensar** deixa a sugestão de lado. Nada muda até você escolher uma das duas opções. Depois de uma sugestão, o minddy não faz outra para o mesmo campo por trinta dias, e um projeto tem uma sugestão por vez. Redigir uma sugestão usa IA e conta na parcela **Automações** do proprietário; isso é ignorado enquanto esse orçamento estiver esgotado.

### Acompanhar os links compartilhados do projeto {#shared-items}

A aba **Compartilhamento** reúne o que o projeto mostra para fora; só o proprietário a vê. **Quadro de colaboração** vem primeiro. O interruptor dele ativa um endereço público para o [feedback](/docs/feedback#publish-a-feedback-board) e para os links colocados nele; o cartão mostra então a **URL pública**, a linha **Aba Feedback** e a cor de destaque. Ao lado do endereço, **Copiar link** o copia, e **Abrir** fica no menu ao lado do botão. **Ordem das abas** mostra as abas do quadro quando há mais de uma: arraste uma aba para movê-la. A linha **Aba Feedback** indica se o quadro inclui o feedback. **Configurações de feedback** abre a aba em que o proprietário ativa ou desativa o feedback e define a [identidade dos visitantes](/docs/feedback#publish-a-feedback-board).

**Itens compartilhados** lista cada página, banco de dados e visualização do projeto que tem um link. Enquanto o quadro está ativado, o interruptor **No quadro** de uma linha coloca esse link no quadro ou o retira ([o que os visitantes veem então](/docs/feedback#feedback-pages-and-views)). Cada linha indica o item, o tipo, a proteção (**Senha** ou **Qualquer pessoa com o link**) e o acesso (**Pode ler**, **Pode comentar** ou **Pode editar**). **Estatísticas** mostra abaixo da linha os números do link nos últimos 30 dias: **Visitas**, **Visitantes** e **Última visita**, além de **Comentários** e **Convidados** se o link permite comentar ou editar, e **Edições** se permite editar. Clique de novo para ocultá-los. Um link que ninguém abriu ainda mostra **Nenhuma visita** como última visita. Em um computador, uma pequena linha mostra as visitas por dia assim que o link recebe visitas. A visualização pessoal de outro membro não aparece aqui.

O nome de um item o abre no projeto. O menu **Mais ações** contém **Abrir**, **Copiar link**, **Editar** e, abaixo de um separador, **Desativar link**. Em uma página ou um banco de dados, **Editar** abre as configurações do link, com os convidados dele, sem sair das configurações do projeto; a linha de uma visualização não tem **Editar**. **Desativar link** pede confirmação e depois para o link imediatamente: os convidados perdem o acesso, e compartilhar o item de novo cria um novo link. Um link desativado continua na lista com os números dele, esmaecido e marcado como **Desativado**; o menu dele mantém apenas **Abrir**. As visitas são contadas por dia, e nenhum endereço IP ou navegador é armazenado. Consulte [o que uma publicação expõe](/docs/permissions-and-public-links#publication).

### Ocultar um projeto para você {#hide-project}

Oculte um projeto que você não acompanha mais no dia a dia para tirá-lo da sua barra lateral e do seu início sem sair dele. Nas configurações gerais do projeto, escolha **Ocultar** na **Zona de perigo**, ou clique com o botão direito no projeto na barra lateral e escolha **Ocultar projeto** e confirme. Nos dois casos, uma caixa de diálogo com o nome do projeto pede confirmação porque ele sai da sua navegação; mostrá-lo de novo não pede confirmação. Qualquer pessoa no projeto pode ocultá-lo, inclusive o proprietário e os leitores.

Ocultar muda apenas a sua própria navegação. Fora do próprio projeto, o minddy deixa de oferecê-lo, assim como seus tickets, objetivos e páginas, em todo lugar onde você escolhe algo: a paleta de comandos, as sugestões de menção após @, o contexto do Numo e a escolha do projeto ao criar um ticket, um objetivo ou uma rotina. Menções e links já escritos mantêm o nome e continuam abrindo. O Numo também o deixa de fora: a menos que você pergunte sobre o projeto ou abra o Numo de dentro dele, o Numo não menciona o projeto nem nada do que ele contém, seja nas respostas, no diário ou no trabalho em segundo plano. Os tickets dele também saem do quadro **Meus tickets** e dos seus filtros, da exportação CSV de todos os seus projetos e do preenchimento automático do seu ciclo; escolher o projeto explicitamente na exportação ainda o inclui. A preferência é salva na sua conta, então continua valendo depois de entrar novamente e nos seus outros dispositivos. Você mantém seu acesso e ainda pode abrir e editar o projeto por um link direto ou na aba **Projetos ocultos** das **Configurações da conta**. Os outros membros continuam vendo o projeto, e as rotinas, integrações e notificações dele continuam funcionando. Abrir um projeto oculto não o traz de volta para a sua barra lateral.

Para trazê-lo de volta, escolha **Mostrar** em **Projetos ocultos** ou nas configurações gerais do projeto, ou escolha **Mostrar projeto** no menu dele na barra lateral. Se a alteração não puder ser salva, aparece um erro e o projeto volta ao estado anterior; tente novamente. Diferentemente de sair do projeto ou movê-lo para a lixeira, ocultar nunca remove acesso nem conteúdo.

### Sair e excluir {#project-removal}

Um membro ou leitor pode usar a ação de sair na zona de perigo, ou clicar com o botão direito no projeto na barra lateral e escolher **Sair do projeto**, para remover seu próprio acesso; antes, uma caixa de diálogo com o nome do projeto pede confirmação. Peça a alguém do projeto um novo convite se precisar dele mais tarde. Sair não exclui o projeto para todos. O proprietário não pode sair: primeiro [transfira a propriedade](#transfer-ownership) para um membro.

Remover o projeto é uma ação do proprietário: na zona de perigo, escolha **Mover para a lixeira** ao lado de **Mover projeto para a lixeira**. A confirmação nomeia o projeto e informa que seus tickets, objetivos e feedback vão junto; o projeto pode ser restaurado da [lixeira](/pt-br/documentacao/trash-and-recovery) por 30 dias, e sua chave é liberada na hora. Leia a confirmação antes de usá-la, especialmente se o projeto contiver tickets, páginas, arquivos ou integrações. Se um salvamento normal falhar, preserve os valores desejados, leia o erro e atualize o projeto antes de tentar novamente. Evite repetir uma ação destrutiva enquanto o primeiro resultado for incerto.

O proprietário também pode clicar com o botão direito no projeto na barra lateral e escolher **Mover para a lixeira**. A mesma confirmação aparece, e apenas o projeto em que você clicou é afetado.

## Convidar pessoas para um projeto {#project-members}

O proprietário e os membros convidam pessoas em **Configurações do projeto** → **Membros**, ou pelo botão **Compartilhar** no cabeçalho de qualquer tela do projeto ([painel Compartilhar](#share-panel)); os leitores não podem convidar. No cartão **Convidar pessoas**, busque um nome ou digite o e-mail que a pessoa usa nesta instância. Enquanto você digita, **Dos seus projetos** sugere as pessoas que já entraram em algum dos seus outros projetos, como proprietário, membro ou leitor, com um e-mail verificado; quem foi apenas convidado nunca é sugerido, assim como os membros atuais e os convites pendentes. Elas aparecem em um menu abaixo do campo: escolha uma pessoa, ou navegue com as setas para cima e para baixo e pressione Enter, para colocá-la no campo com o avatar e o nome dela. Qualquer outra pessoa é convidada por e-mail. Para convidar várias pessoas de uma vez, digite os endereços separados por vírgulas: cada uma recebe o próprio convite, e um endereço recusado fica no campo. Depois escolha o papel dela e **Convidar**. Uma pessoa escolhida dos seus projetos é convidada pela conta: o minddy confere de novo que ela entrou em algum dos seus projetos e, caso contrário, recusa com “Esta pessoa não faz parte dos seus projetos.” O convite aparece no cartão **Convites pendentes** até ser aceito; os membros atuais ficam listados no cartão **Membros**, cujo título mostra quantos são. Na sua própria linha aparece **Você**. Escolha **Membro** para alguém que trabalha no projeto, ou **Leitor** para alguém que só o acompanha. Para um leitor, ative **Pode comentar** se ele deve participar das discussões. Um membro também convida como **Membro** ou **Leitor**, e o convite conta para o limite do plano do proprietário como qualquer outro. Enquanto o convite estiver pendente, o proprietário pode alterar o papel e a opção de comentário. Cada linha pendente mostra quando o convite foi enviado e quando expira, 30 dias depois. **Reenviar convite** envia o e-mail de novo e adia a expiração para 30 dias a partir de agora; o proprietário pode reenviar ou cancelar qualquer convite, e um membro apenas os que ele enviou. Em uma instância sem e-mail do aplicativo, nada é enviado por e-mail: o cartão **Convidar pessoas** avisa, quem tem conta encontra o convite na **Caixa de entrada**, os outros precisam do [link de convite](#invite-link), e **Prorrogar convite** substitui **Reenviar convite** para adiar a expiração. O mesmo e-mail em outra instância não concede acesso aqui.

A pessoa convidada recebe um e-mail cujo link abre o minddy. Desconectada, ela chega à tela de entrada, onde um cartão mostra o ícone do projeto, quem a convidou e o endereço com que deve entrar. Sem conta, ela se cadastra com o endereço convidado e o confirma. Conectada com esse endereço, a página mostra o nome do projeto com um botão **Participar**, que aceita o convite e abre o projeto. Se estiver conectada com outro endereço, a página informa para qual endereço é o convite e oferece sair da conta. Ela também pode responder pela caixa de entrada, ou pela linha no topo da **Página inicial**: **Participar** abre o projeto, **Recusar** recusa o convite. Quem enviou o convite recebe uma notificação na caixa de entrada quando ele é aceito ou recusado. O diálogo inicial de entrada ajuda a compartilhar seu e-mail com alguém do projeto; ele não permite entrar em projetos sem convite.

Na primeira visita, quem entrou encontra um cartão de boas-vindas no quadro do projeto, durante os 14 dias seguintes à entrada. Ele cita quem convidou a pessoa, quando há alguém a citar, diz o que o papel dela permite e oferece **Ler as páginas** e **Perguntar ao Numo por onde começar**. Feche-o pelo X: ele não volta.

Um convite pendente fica registrado, o que não garante que o e-mail tenha sido entregue.

### Convidar com um link {#invite-link}

A seção **Link de convite** fica entre o formulário de convite e a lista de membros, para o proprietário e os membros. Copie o link e envie-o por qualquer canal: qualquer pessoa que o abra e entre com a própria conta pode participar do projeto. Ela vê **Entrar em {project}** com o papel que vai receber e escolhe participar; nada acontece antes dessa escolha. Se ainda houver um convite por e-mail esperando por ela, ela entra com o papel que dá mais acesso entre os dois, e quem enviou o convite é avisado de que ele foi aceito. Quem está desconectado chega à tela de entrada, onde um cartão mostra o ícone do projeto e **Você tem um convite para entrar em {project}**. Quem não tem conta se cadastra primeiro, e o link aguarda a confirmação do e-mail. Entrar pelo link conta para o limite de convidados do proprietário; quando o limite é atingido, a página informa que o projeto está cheio em vez de fazer a pessoa entrar.

**Entra como** define o papel que o link dá, **Membro** por padrão ou **Leitor**; para um leitor, **Pode comentar** decide se ele pode comentar. A alteração vale para as próximas pessoas que entrarem, não para as que já estão no projeto. O link não expira. Se ele chegar às pessoas erradas, abra o menu ao lado dele e escolha **Redefinir link**: depois de uma confirmação, o link antigo para de funcionar e um novo o substitui na hora. As pessoas que já entraram continuam no projeto.


![Cartão “Convidar pessoas” acima do cartão Membros, que lista três membros de demonstração com o proprietário identificado.](/documentation/pt-BR/project-members.webp)

### Convidar e gerenciar membros em qualquer tela do projeto {#share-panel}

Na primeira vez que alguém que pode convidar abre um projeto em que ainda está sozinho, um tutorial curto aponta para o botão **Compartilhar**. Toda tela de um projeto tem um botão **Compartilhar** no cabeçalho: o quadro, a triagem, um objetivo, uma página ou um banco de dados, uma solicitação de feedback. É um botão de ícone, chamado **Compartilhar** na dica que aparece ao passar o cursor, colocado logo antes do menu da tela, quando há um. As telas que abrangem vários projetos, como **Página inicial**, **Meus tickets** ou **Caixa de entrada**, não têm esse botão. **Compartilhar** abre um painel lateral cujo título é **Compartilhar** seguido do projeto; no celular, o painel sobe da parte inferior da tela. Ele traz o mesmo gerenciamento de membros de **Configurações do projeto** → **Membros**. Como proprietário ou membro, você encontra ali **Convidar para o projeto**, com o mesmo campo, as mesmas sugestões de **Dos seus projetos**, a escolha do papel e o botão **Convidar**, e depois o [**Link de convite**](#invite-link). Abaixo ficam a lista **Membros**, onde o proprietário altera um papel ou remove alguém, e **Convites pendentes**, onde cada linha traz o endereço, o papel, as datas e os botões que reenviam ou cancelam o convite. Quando seu plano limita os convidados, o número deles aparece ao lado do título **Membros** como dois números, por exemplo “2 de 3”; passe o cursor sobre eles para ler a frase completa. Atingido o limite, uma frase abaixo do formulário de convite avisa, com o link **Ver planos**. Um leitor vê apenas a lista de membros. Como proprietário ou membro, você também pode abrir o painel escolhendo **Convidar para o projeto** na paleta de comandos enquanto está em um projeto, ou clicando com o botão direito no projeto na barra lateral.

Nesse painel, um ponto no avatar de cada membro indica se a pessoa está com o projeto aberto neste momento: verde se estiver (**Online**), cinza caso contrário (**Offline**). Quem está online aparece primeiro. A aba **Membros** das configurações não mostra pontos. Ao lado de **Compartilhar**, o cabeçalho mostra os avatares dos outros membros que estão com o projeto aberto: até três e, depois, o número dos demais; no celular, um avatar e esse número. Nenhum avatar aparece quando você está sozinho no projeto, e uma aba do navegador oculta não conta como aberta. Em uma página, o cabeçalho mostra, em vez disso, quem está naquela página; por isso os avatares do projeto não se repetem ali.

Quando a tela mostra algo que pode ser compartilhado por link, o painel tem duas abas e sempre abre na primeira. É o caso de uma visualização do quadro do projeto que pode ser compartilhada, e de uma página ou um banco de dados quando você é proprietário ou Membro. A primeira aba leva o nome do projeto e traz o gerenciamento de membros descrito acima. A segunda leva o nome da visualização, da página ou do banco de dados na tela. Sob o título **Compartilhar só esta visualização**, **Compartilhar só esta página** ou **Compartilhar só este banco de dados**, ela informa que o link abre esse item sem conta e que o resto do projeto continua privado. Enquanto esse elemento não tem link, o único botão da aba, **Compartilhar visualização** ou **Compartilhar página**, abre o compartilhamento por link dessa [visualização](/docs/views#share-a-view) ou [página](/docs/pages#publish-a-page). Quando já existe um link, a aba informa isso (**Esta visualização está compartilhada por link**, ou o equivalente para uma página ou um banco de dados), diz quem pode abri-lo e mostra o link com **Copiar link**; **Gerenciar link** abre esse mesmo compartilhamento, onde você o altera ou encerra. A triagem, os objetivos e o feedback não têm abas. Um convidado que chegou por um link de compartilhamento não vê nem o botão **Compartilhar** nem os avatares.

### Papéis de proprietário, membro e leitor {#member-permissions}

| Papel | Acesso ao projeto |
| --- | --- |
| Proprietário | Um por projeto. Tudo o que um membro pode fazer, mais as configurações do projeto, os papéis, todos os convites pendentes, as integrações, o vínculo com o Git, as rotinas, a transferência da propriedade e a exclusão do projeto. |
| Membro | Todo o trabalho com o conteúdo: tickets, planos, objetivos, feedback, páginas e bancos de dados, comentários, arquivos, visualizações compartilhadas e links de compartilhamento, ações de Git e de pull request, Numo e MCP. Convida pessoas por e-mail ou com o link de convite, e reenvia ou cancela os convites que enviou. Pode sair do projeto. |
| Leitor | Lê o conteúdo, os membros e as rotinas do projeto. Pode ocultar o projeto, aparecer entre as pessoas que estão vendo uma página, usar visualizações pessoais e notificações, e sair. Não pode editar conteúdo, ser atribuído, liderar um objetivo nem criar links de compartilhamento, e não vê as integrações nem os tokens de compartilhamento e de mural. |
| Leitor com **Pode comentar** | O acesso de leitor, mais comentários em tickets, objetivos, conversas internas de feedback e páginas: respostas, menções, arquivos anexados aos próprios comentários e edição ou exclusão dos próprios comentários. As respostas públicas no quadro de feedback e os comentários ou reações em pull requests continuam indisponíveis. |
| Visitante de link público | Somente o conteúdo compartilhado explicitamente pelo link; sem participação no projeto. Em um link protegido por senha para uma página ou um banco de dados que permita isso, um visitante que informa um nome pode comentar ou editar como [convidado desse link](/docs/pages#page-guests). |

Os leitores contam para o limite de convidados por projeto do plano, assim como os membros e os convites pendentes. Não há cobrança por assento. Os convidados de um link de compartilhamento não são membros e não contam para esse limite.

Revise a lista de membros antes de remover alguém. A linha do proprietário não oferece uma ação de remoção; só uma [transferência](#transfer-ownership) muda o proprietário. O proprietário, ou o membro que o enviou, pode cancelar um convite pendente antes da aceitação, depois de confirmar em uma caixa de diálogo com o endereço convidado; o link do e-mail deixa então de funcionar, e a pessoa pode ser convidada novamente depois. O estado pendente não revela se aquele endereço já tem uma conta. A remoção encerra o acesso como membro; ela não recupera exportações, capturas de tela ou cópias já recebidas. Os links de compartilhamento do projeto também continuam abertos: [altere a senha deles ou desative-os](/docs/permissions-and-public-links#revocation) se a pessoa os conhece. As credenciais pessoais de Git, IA e MCP continuam pertencendo à conta e não são transferidas apenas porque a propriedade do projeto mudou.

### Alterar o papel de um membro {#change-role}

Como proprietário, abra **Configurações do projeto** → **Membros** e escolha o novo papel da pessoa: **Membro** ou **Leitor**. Para um leitor, escolha se **Pode comentar** fica ativado. Essa opção vem desativada por padrão e é desativada sempre que alguém se torna leitor, então confira-a depois de mudar um membro para Leitor. Seu próprio papel de proprietário só muda por meio de uma transferência.

Mudar um membro para Leitor também remove a atribuição dos tickets abertos dele e o tira da liderança dos objetivos dele, o que retira esses tickets do seu ciclo pessoal. Reatribua esse trabalho se ele deve continuar.

Uma mudança de papel vale a partir da próxima solicitação da pessoa, no aplicativo, no Numo e pelo MCP. O conteúdo que ela já carregou ou baixou não é recuperado, e um link de arquivo assinado que ela já abriu pode continuar válido por alguns minutos.

### Resolver a falta de acesso {#invitation-recovery}

Se um convite não aparecer, compare o e-mail convidado com a conta conectada e verifique a URL da instância. Peça à pessoa que convidou você que confira os convites pendentes, ou que envie o link de convite do projeto, em vez de criar contas repetidamente. Um link de convite que não funciona mais foi redefinido: peça o link atual a alguém do projeto. Se o seu papel mudar durante uma sessão aberta, recarregue o destino e confira seu papel antes de repetir uma gravação. Um leitor que precisa editar pede ao proprietário que mude seu papel para Membro. Não compartilhe a sessão de outra pessoa para contornar um erro de acesso.

## Transferir a propriedade {#transfer-ownership}

Um projeto tem exatamente um proprietário. Para passá-lo adiante, abra **Configurações do projeto** → **Membros** como proprietário, escolha **Transferir a propriedade do projeto** para um membro existente e confirme. Só um Membro pode receber a propriedade; convide a pessoa ou mude um leitor para Membro antes. Depois da transferência, você continua no projeto como Membro.

### O que muda com a propriedade {#transfer-effects}

- Suas rotinas neste projeto são pausadas e não podem iniciar novo trabalho. O novo proprietário cria as rotinas que devem continuar com o próprio orçamento.
- Os limites do plano para tickets e convidados por projeto, o armazenamento e a IA em segundo plano, como a atribuição automática e a análise de feedback, passam a usar o plano e o orçamento do novo proprietário. Os tickets e os membros existentes são mantidos.
- As assinaturas, os métodos de pagamento e as chaves e conexões pessoais continuam com cada conta.
- Os convites pendentes continuam válidos.
- O novo proprietário tem acesso aos [segredos](/docs/secrets#secret-access) do projeto. Você perde o seu até que ele o devolva.

A transferência falha sem alterar nada se o armazenamento do novo proprietário não comportar os arquivos do projeto, ou se ele já for proprietário de um projeto com a mesma chave. Libere armazenamento ou altere a chave do projeto e tente novamente.
