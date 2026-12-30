---
{
  "id": "notifications-and-inbox",
  "locale": "pt-BR",
  "title": "Caixa de entrada e notificações",
  "shareHighlights": [
    {
      "text": "entrada",
      "tone": "sky",
      "icon": "inbox"
    },
    {
      "text": "notificações",
      "tone": "peach",
      "icon": "notification"
    }
  ],
  "summary": "Leia a atividade não lida, as menções e os convites na sua caixa de entrada do minddy e escolha quais categorias de notificação receber e por quais canais.",
  "topic": "Planejar e encontrar trabalho",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W16"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 23,
  "sourceRevision": 23,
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
      "lib/server/agent/pr-notify.ts",
      "content/knowledge/productivity.md",
      "components/inbox-popover.tsx",
      "components/inbox-content.tsx",
      "components/settings/account-notifications-section.tsx",
      "components/notification-badge.tsx",
      "components/settings/account-settings-page.tsx",
      "lib/server/notifications.ts",
      "lib/server/numo-notes.ts",
      "lib/notification-prefs.ts",
      "components/mobile-navigation.tsx",
      "components/inbox-row.tsx",
      "lib/notification-line.ts",
      "mobile/README.md",
      "components/app-rail.tsx",
      "lib/product-email-prefs.ts",
      "components/settings/account-email-section.tsx",
      "lib/server/product-email/onboarding.ts",
      "lib/server/product-email/alerts.ts",
      "app/email/unsubscribe/page.tsx",
      "app/api/email/unsubscribe/route.ts",
      "lib/instance-alerts.ts",
      "lib/server/push/routing.ts",
      "components/device-presence.tsx",
      "lib/push/dismiss.ts",
      "lib/server/push/inbox-seen.ts"
    ]
  },
  "review": {
    "revision": 23,
    "fact": "agent:claude-code (MIN-1424: opening Inbox clears its notifications from the device and from the others, checked against lib/push/dismiss.ts, lib/push/inbox-seen.ts and lib/server/push/inbox-seen.ts; covered by unit tests and a run with two browsers, not run on an iPhone or a Mac; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: one device per notification, the desktop app, then the phone, then the browser among those in use, checked against lib/server/push/routing.ts and components/device-presence.tsx; covered by unit tests and a run against the preview database with a simulated desktop app and phone; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: pull request notifications, the three groups of switches, one switch per pull request event, and Code agents, checked against lib/server/agent/pr-notify.ts, lib/notification-prefs.ts and components/settings/account-notifications-section.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1294: alerts about the server for administrators, checked against lib/notification-prefs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/notification-line.ts and messages/pt-BR.json; work-inbox recaptured on a local candidate reading the preview database and inspected); agent:claude-code (MIN-1217: new #product-emails section (Getting started, Usage alerts and Announcements switches under Email on the Notifications tab, one onboarding email about an hour after sign-up, usage alert at most once per period and never in the first week, confirmed address only, Unsubscribe page that changes nothing until confirmed, one-click unsubscribe, section hidden without product email), written from lib/product-email-prefs.ts, components/settings/account-email-section.tsx, lib/server/product-email/onboarding.ts, lib/server/product-email/alerts.ts, app/email/unsubscribe/page.tsx, app/api/email/unsubscribe/route.ts and messages/*.json; covered by unit tests, no email sent through a real provider; no figure affected); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-973: the iOS app among the push delivery channels; checked against components/settings/account-push-devices-section.tsx and mobile/README.md; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 1 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label and terminology correction: pt-BR labels aligned on the corrected catalog and the ticket term; no behavior change, no new captures); agent:claude-code (MIN-762 recapture of notifications-and-inbox-steps on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the Inbox entry points to include notification search in the command palette, and the preferences section to state that administrators of a self-hosted instance get an unmutable Instance variables notification; no browser walkthrough; figures not reviewed in this pass); agent:claude-code (MIN-914: Numo messages in Inbox, their link targets, recipient rule and Messages from Numo switch, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-924: which routine runs notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-907 inbox button in the phone bottom bar with its dot: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figure kept); agent:claude-code (MIN-975: inbox redesign — view picker and More actions menu, actor/sentence/context rows with mention pills, no date groups, invitation buttons with confirmation, swipe actions on phones; source audit against the change; no browser walkthrough; work-inbox.png recaptured on 2026-11-13 from the local candidate (light, six locales, response-only demo notifications, no writes) and inspected); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1424 paragraphs, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1341 one-device passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1341 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1217 #product-emails section, with catalog UI labels, in the locale's register and glossary; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1105 passages translated from en with catalog UI labels from messages/pt-BR.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (pt-BR MIN-973 iOS app sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-762 terminology edit; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-914 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-907 phone inbox entry point, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-975 passages, figure alt and caption with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "applications",
    "accounts"
  ],
  "aliases": [],
  "tags": [
    "Acompanhar notificações e convites na caixa de entrada"
  ],
  "figures": [
    {
      "id": "notifications-and-inbox-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/work-inbox.webp",
      "alt": "Caixa de entrada na visualização Todas com menções, atribuições e comentários de demonstração: cada linha diz quem agiu, o ticket como pílula e o título dele.",
      "caption": "Cada linha mostra quem agiu, o que aconteceu com o ticket e o título dele. Linhas lidas ficam esmaecidas; Todas lista as notificações lidas e não lidas.",
      "revision": 23,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        528,
        648
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "notifications-and-inbox-steps"
  ]
}
---

## Ler a caixa de entrada {#notifications-and-inbox}

Abra a caixa de entrada pelo ícone na coluna de ícones da borda esquerda da janela, pelo botão dela na barra na parte inferior da tela no celular ou pressionando G e depois I fora de um campo de texto. Um contador vermelho no ícone soma as notificações não lidas e os convites pendentes, e no celular um ponto marca o botão dela; um PWA instalado mostra o mesmo número no ícone do aplicativo. A caixa de entrada abre em um popover, ou em uma folha no celular, e lista as notificações da mais recente para a mais antiga, cada uma com seu horário. Assim que você digita na paleta de comandos, ela também encontra notificações: escolher uma abre a caixa de entrada na visualização que a lista, Não lidas ou Todas, e a destaca sem marcá-la como lida.

Ela abre na visualização Não lidas. As abas no topo (um seletor no celular) mudam para Todas, que mostra também as notificações lidas, ou para Menções, que mantém apenas as menções em comentários e páginas. Cada linha diz quem agiu (um membro, o Numo, o Smart Fill, um agente MCP, o quadro de feedback ou a forja), o que aconteceu com o ticket, a página, o pull request ou o projeto mostrado como pílula, e acrescenta contexto quando há, como o trecho do comentário ou o título do ticket. Selecione uma linha para abrir o ticket, a página ou o pull request dela. Abrir uma notificação marca-a como lida. No celular, deslize uma linha para a direita para marcá-la como lida ou não lida, ou para a esquerda para excluí-la. No computador, apontar para uma linha mostra Marcar como lida ou Marcar como não lida, e Marcar tudo como lido, no menu Mais ações ao lado do seletor, remove todos os indicadores de não lido. Marcar como não lida muda apenas o indicador: não desfaz a alteração no ticket ou na página. Abra o conteúdo vinculado para consultar seu estado atual.

O Numo também pode deixar uma mensagem para você: um título curto que cita o item em questão, com uma ou duas frases de contexto quando necessário, sobre algo que precisa da sua atenção, escrita por uma das suas rotinas ou em uma conversa em que você pediu um aviso para depois. Ela traz o ícone do Numo e, ao selecioná-la, abre o ticket, o objetivo, a página, a pull request ou a rotina de que trata, ou o projeto quando não cita nenhum. O Numo escreve essas mensagens só para você, nunca para outros membros, e envia a mesma mensagem sobre o mesmo item no máximo uma vez por dia.

Uma rotina avisa você por conta própria quando uma execução falha, esgota o orçamento ou não consegue iniciar. Uma execução que termina normalmente só chega a você como mensagem do Numo. Veja [Rotinas](/docs/scheduled-routines#runs).

A caixa de entrada também acompanha os pull requests dos repositórios vinculados aos seus projetos. Quando um é aberto, todos os membros do projeto são avisados, exceto quem o abriu; um pull request aberto por um bot do GitHub não é anunciado. Você também recebe um aviso quando alguém solicita sua revisão e quando um pull request seu é aprovado, recebe um pedido de alterações no GitHub, é mesclado ou falha na CI. Um pull request é seu quando foi aberto pela conta do GitHub ou do GitLab [conectada à sua conta do minddy](/docs/git#git-accounts-and-repositories), ou pelo [agente de código](/docs/code-agent#code-agent-pull-requests) em uma das suas conversas. O que você mesmo faz nunca gera uma notificação, ao contrário de um pull request aberto pelo seu agente ou de uma mesclagem automática. Enquanto a **Correção automática** trabalha em uma CI com falha, você não recebe nada, a menos que ela desista. Cada pull request mantém uma única linha não lida, com a última novidade.

Quando o Numo responde a uma menção `@Numo` em um comentário com uma pergunta, ele a publica na conversa e você recebe na caixa de entrada uma notificação de que ele aguarda sua resposta, com a pergunta como contexto. Responda na mesma conversa e o Numo continua.

Excluir, que aparece ao apontar para uma linha no computador, remove essa notificação após uma confirmação, e Excluir lidas, no menu Mais ações, remove todas as notificações lidas após uma confirmação. As duas exclusões são definitivas; as notificações não lidas permanecem, e o ticket, a página ou o pull request para o qual uma notificação aponta não é afetado.

Convites pendentes para projetos aparecem no topo das visualizações Não lidas e Todas, com os botões Recusar e Participar. Cada um pede uma confirmação: confira o projeto e quem convidou você antes de responder; ao participar, o projeto se abre. Quando alguém aceita ou recusa um convite que você enviou, a caixa de entrada avisa você; nenhuma opção de categoria oculta essas respostas. Links antigos abrem o ponto de acesso atual, não uma página separada.

![Caixa de entrada na visualização Todas com menções, atribuições e comentários de demonstração: cada linha diz quem agiu, o ticket como pílula e o título dele.](/documentation/pt-BR/work-inbox.webp)

## Escolher canais de notificação {#notification-preferences}

Escolha Configurações da caixa de entrada no menu Mais ações da caixa de entrada, ou abra Configurações da conta e a aba Notificações. Três grupos de interruptores decidem o que notifica você. Notificações dos projetos reúne Atribuições, Menções, Comentários, Páginas e Feedback. Notificações dos pull requests tem um interruptor por evento: Novos pull requests, Pedidos de revisão, Aprovações, Pedidos de alterações, Mesclagens e Falhas de CI. Notificações dos agentes reúne Agentes de código, Perguntas do Numo, Mensagens do Numo e Rotinas. Desativar um interruptor interrompe as próximas notificações desse tipo, na caixa de entrada e nos seus dispositivos; isso não remove as notificações já recebidas. Agentes de código age só nos seus dispositivos: desativa o alerta que você recebe quando [um agente terminou, parou por causa de um erro ou está esperando por você](/docs/code-agent#follow-code-turn), que nunca aparece na caixa de entrada. Em uma instância self-hosted, os administradores também recebem uma notificação Variáveis da instância quando outro administrador altera uma variável da instância; nenhum interruptor a desativa. Eles também recebem os [alertas sobre o servidor](/pt-br/documentacao/self-hosted-diagnostics#alerts), que têm um interruptor próprio no painel de administração. Veja [Editar as variáveis da instância](/docs/instance-administration#instance-variables).

A seção Notificações push na mesma aba lista os dispositivos que recebem alertas. A entrega pelo navegador, PWA, app para iOS ou desktop também exige registro do dispositivo e permissão do sistema operacional. Desativar ou remover um dispositivo interrompe os alertas apenas nesse dispositivo; sua caixa de entrada e suas categorias não mudam.

Cada notificação chega a um só dispositivo, o que você mais provavelmente está usando. Entre os dispositivos usados nos últimos minutos, o app para desktop vem primeiro, depois o celular ou tablet, depois o navegador. O app para desktop conta como em uso enquanto você usa o computador, em qualquer app, até bloqueá-lo ou suspendê-lo. Um navegador conta enquanto você trabalha na aba do minddy. Quando você não está usando nenhum deles, a notificação vai para o celular; se você não tiver um, para o app para desktop e depois para o navegador. Quando não é possível alcançar um dispositivo, o próximo recebe a notificação. Ela não é reenviada mais tarde para outro dispositivo, mas continua na sua caixa de entrada. Um app para desktop que não foi atualizado conta como em uso enquanto está aberto, mesmo com o computador bloqueado.

Quando você abre a caixa de entrada, as notificações dela somem da central de notificações do dispositivo que você está usando, onde o sistema guarda os alertas anteriores. Elas continuam não lidas na caixa de entrada até você abri-las ou marcá-las como lidas. Os alertas dos agentes de código permanecem na central de notificações, porque a caixa de entrada não os lista. Nos apps para iOS e macOS, é preciso ter a versão mais recente do app.

Seus outros dispositivos removem as mesmas notificações, mas mantêm as enviadas depois que você abriu a caixa de entrada. Um dispositivo com o minddy aberto faz isso na hora. Em um iPhone ou iPad, o iOS decide quando, às vezes alguns minutos depois. Um dispositivo com o minddy fechado faz isso na próxima vez que você abrir o minddy nele; isso inclui um iPhone em que você fechou o app deslizando-o.

Se uma notificação levar a conteúdo indisponível, verifique se a participação no projeto mudou ou se o objeto foi excluído. Se notificações push não chegarem, confira permissão e registro na [seção sobre notificações do dispositivo](/pt-br/documentacao/applications#devices-and-notifications); a caixa de entrada continua útil para consultar a atividade. Nunca envie cookies de sessão ou conteúdo privado de notificações em capturas de tela para diagnóstico.

## Escolher os e-mails que você recebe {#product-emails}

Além de convites e links de login, o minddy pode enviar a você três tipos de e-mail, cada um com seu interruptor em E-mail, na aba Notificações das Configurações da conta:

- Primeiros passos: um único e-mail cerca de uma hora depois do cadastro, com o próximo passo adequado à sua conta: criar um primeiro projeto, adicionar um primeiro ticket ou conectar um agente de código e instalar os apps para desktop e iOS.
- Avisos de uso: um e-mail quando a sua conta atinge o limite mensal de uso de IA, com a data em que os recursos de IA voltam. Você o recebe no máximo uma vez por período de uso, e nunca na primeira semana.
- Anúncios: novos recursos importantes e versões beta.

Os três ficam ativados até você desativá-los, e só vão para um endereço confirmado. Cada um desses e-mails termina com o link Cancelar inscrição, que abre uma página onde Cancelar inscrição desativa apenas esse tipo de e-mail; abrir o link, por si só, não muda nada. Um app de e-mail que mostra o próprio botão de cancelar inscrição o desativa em um passo. Convites, links de login e a sua caixa de entrada não mudam. A seção E-mail só aparece quando a instância envia esses e-mails; veja [Habilitar provedores opcionais deliberadamente](/docs/instance-configuration#optional-providers).
