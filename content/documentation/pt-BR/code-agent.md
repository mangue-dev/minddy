---
{
  "id": "code-agent",
  "locale": "pt-BR",
  "title": "Agente de código",
  "summary": "Execute Claude Code, Codex ou OpenCode pelo aplicativo de desktop do minddy: inicie uma conversa sobre um ticket, um pull request ou um projeto, acompanhe o trabalho do agente e responda aos pedidos dele.",
  "topic": "Numo e integrações",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N12",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-18",
  "compatibility": {
    "version": "MIN-1132 (unreleased)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "desktop",
      "web",
      "mobile"
    ],
    "evidence": [
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agents-badge.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "desktop/src/code-agent/worktree.ts",
      "docs/desktop-electron.md"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet)",
    "language": "agent:claude-code (pt-BR translated from en revision 1, labels taken from messages/pt-BR.json; agent review, not human acceptance)",
    "date": "2026-12-18"
  },
  "related": [
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Executar um agente de código pelo aplicativo de desktop",
    "Acompanhar ou continuar uma conversa de código"
  ],
  "figures": [],
  "requiredFigures": []
}
---

O aplicativo de desktop do minddy pode executar o agente de código instalado no seu computador, Claude Code, Codex ou OpenCode, e mostrar o trabalho dele como uma conversa. O agente roda como rodaria em um terminal, com a sua conta, as suas configurações e a sua assinatura; o minddy mostra o que ele faz, repassa suas mensagens e respostas e guarda a conversa junto do ticket ou do pull request de que ela trata. Para entregar o trabalho a um agente fora do minddy, consulte [Trabalho de código e pull requests](/docs/code-work#external-coding-agents).

## Configurar o agente no seu computador {#code-agent-setup}

Você precisa do aplicativo de desktop do minddy e de pelo menos um entre Claude Code, Codex e OpenCode instalado no mesmo computador.

1. Abra **Configurações da conta → Código**. Em **Agentes de código**, cada CLI mostra a versão e se está conectada. Clique em **Entrar** ao lado de uma que não esteja: o login dela abre em um terminal. Conclua lá e clique em **Verificar de novo**. O minddy nunca vê suas credenciais. No OpenCode, **Adicionar um provedor** abre o terminal para adicionar um provedor de modelos; os modelos dele aparecem depois no seletor de modelo.
2. Abra **Configurações do projeto → Geral** no projeto. Em **Este computador**, clique em **Escolher pasta** ao lado de **Pasta do repositório** e escolha a pasta em que o repositório do projeto está clonado. A pasta precisa estar em um repositório git. A localização dela fica neste computador e nunca é enviada ao minddy; cada membro escolhe a sua. **Esquecer** desvincula a pasta.

Cada conversa recebe as ferramentas MCP do minddy sem nenhuma configuração, para que o agente possa ler e atualizar o ticket. Elas aparecem em **Configurações da conta → MCP → Aplicativos conectados**, uma entrada por computador e por CLI, e você pode revogá-las ali. Se o agente não conseguir acessar o minddy, a conversa avisa, e o agente trabalha sem essas ferramentas.

## Iniciar uma conversa {#start-code-conversation}

- **Em um ticket**: clique em **Agente** no canto superior direito do painel do ticket, escolha **Iniciar o agente** e depois o tipo de trabalho. O assistente abre no modo **Code**, com o prompt no campo de mensagem: revise-o e depois envie. Se o seu agente já estiver trabalhando nesse ticket, a conversa dele abre no lugar.
- **Em um pull request**: clique em **Iniciar um agente** no topo de um pull request aberto. A primeira mensagem pede ao agente que leia o pull request e faça um relato antes de alterar qualquer coisa. Não é possível fazer checkout de um pull request vindo de um fork; nesse caso, uma mensagem avisa.
- **Pelo assistente**: abra o assistente, selecione **Code** e escreva uma mensagem. O projeto aparece à esquerda, sob o campo de mensagem, e o agente à direita.

Sob o campo de mensagem, o botão do agente abre as opções dele: **Modelo e raciocínio**, o **Harness** (Claude Code, Codex ou OpenCode) e **Permissões**. **Perguntar antes** pede sua autorização para tudo o que vai além da leitura, **Auto** executa as ações de rotina e pergunta sobre as arriscadas, e **Acesso total** executa tudo sem perguntar. Enquanto você não escolher uma opção, o agente usa as suas próprias configurações. **Modo rápido** aparece nos modelos que o oferecem. Você pode mudar o modelo, o raciocínio e as permissões durante uma conversa; a mudança vale a partir da próxima mensagem. O harness fica fixo depois que a conversa começa. Suas escolhas ficam guardadas para a próxima conversa, neste computador e nos outros em que você entrar com a sua conta.

### Onde o agente trabalha {#code-agent-worktrees}

Antes da primeira mensagem, o minddy prepara um worktree git na pasta do repositório, em `.minddy/worktrees/`, que o git ignora. Um ticket ganha um worktree em uma branch com o nome dele, como `min-42-login`, compartilhado por todas as conversas do ticket e dos pull requests dele. Um pull request sem ticket ganha um worktree na branch de origem dele, e uma conversa iniciada pelo assistente ganha uma branch própria. Daí em diante, o agente decide o que fazer com o git; o minddy não faz commit nem push.

## Acompanhar e orientar o agente {#follow-code-turn}

A conversa mostra o texto do agente e cada ação em uma linha, com o nome do comando, do arquivo ou da ferramenta seguido de **executado**, **editado** ou **chamado** (neste caso, com o servidor da ferramenta), e a saída de um comando recolhida abaixo da linha. Um subagente aparece como um bloco com as próprias ações. Quando o agente mantém uma lista de tarefas, **Tarefas do agente** fica acima do campo de mensagem com o progresso dela. Uma porcentagem sob o campo de mensagem mostra o quanto o contexto do agente está cheio; quando o agente resume a conversa para liberar contexto, uma linha avisa. Depois de um turno, os arquivos que ele criou, editou ou excluiu aparecem sob a resposta; clique em um deles para ver o diff.

Use **Parar** para interromper um turno. Enquanto o agente trabalha, você ainda pode escrever: **Enviar quando o agente terminar** coloca a mensagem na fila (**Na fila**, com **Remover da fila**), e o botão de enviar a acrescenta ao turno atual (**Enviar agora**) ou, quando o agente não aceita isso, interrompe o agente antes (**Parar o agente e enviar**). Digite `/` para listar os comandos do próprio agente. Você pode anexar arquivos a uma mensagem; o agente os recebe junto com ela.

Quando a janela não está em primeiro plano, uma notificação do sistema avisa que o agente terminou, parou por causa de um erro ou está esperando por você.

### Responder a perguntas e pedidos de permissão {#code-agent-approvals}

Quando o agente faz uma pergunta ou precisa de permissão para usar uma ferramenta, um cartão substitui o campo de mensagem. Responda à pergunta ou escolha **Permitir** ou **Negar**. Um pedido que o agente deixou de esperar, depois de uma interrupção, aparece como expirado.

## Pull requests {#code-agent-pull-requests}

Quando você estiver pronto, peça ao agente que faça commit, push e abra um pull request; o minddy não faz isso por ele. Assim que o provedor informa o pull request, o minddy o encontra pela branch da conversa, mostra-o na conversa e o vincula ao ticket, como acontece com qualquer branch com o nome de um ticket. Revise e mescle o pull request como descrito em [Revisar um pull request vinculado](/docs/code-work#review-pull-requests).

## Ler ou continuar de outro dispositivo {#code-agent-other-devices}

Todos os membros do projeto podem ler uma conversa ao vivo, com quem a iniciou e o agente, o modelo e as permissões que ela usa. As conversas de um ticket, e as dos pull requests dele, ficam na aba **Code** do painel do ticket. Em um quadro, um cartão mostra o avatar de cada membro cujo agente está trabalhando nele, e a dica informa se esse agente está trabalhando ou esperando uma resposta. Só quem iniciou uma conversa pode escrever nela; os outros veem uma linha que diz isso.

Uma conversa roda no computador que a iniciou. Enquanto o aplicativo de desktop estiver aberto nesse computador, você pode continuá-la pela web ou pelo celular: enviar mensagens, interromper um turno e responder a pedidos. Quando esse computador está offline, a conversa fica somente leitura nos outros dispositivos. Novas conversas só começam no aplicativo de desktop.

## Limpar os worktrees {#code-agent-worktree-cleanup}

O minddy remove um worktree sozinho quando os pull requests dele são mesclados ou fechados, quando o ticket dele é fechado ou depois de 30 dias sem uso. Ele mantém qualquer worktree com alterações não commitadas ou em que um agente esteja trabalhando, e a branch sempre continua existindo. **Configurações da conta → Código → Worktrees** lista os worktrees com o espaço que ocupam em disco: **Limpar agora** executa a limpeza na hora, e o botão de remover apaga um deles depois da confirmação. A próxima mensagem na conversa dele cria o worktree de novo.

**Uso e faturamento** mostra, em **Agentes de código**, o uso do plano que cada agente conectado informa, quando você clica em **Mostrar o uso dos agentes de código**. O trabalho do agente conta no plano dele, não na cota de IA do minddy.

## Quando o agente não inicia {#code-agent-troubleshooting}

- O agente não está instalado ou não está conectado neste computador: abra **Configurações da conta → Código**, instale-o ou entre com a sua conta e clique em **Verificar de novo**.
- **Nenhuma pasta do repositório deste projeto neste computador**: escolha a pasta em **Configurações do projeto → Geral → Este computador**.
- **Não foi possível preparar o worktree.**: a mensagem do próprio git vem em seguida. Verifique a pasta do repositório e envie a mensagem de novo.
- Não foi possível retomar a sessão anterior: a sessão anterior do agente não existe mais, então a conversa continua em uma nova, sem o contexto anterior.
- O agente não oferece mais o modelo da conversa: escolha outro.
