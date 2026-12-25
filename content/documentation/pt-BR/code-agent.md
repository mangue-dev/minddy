---
{
  "id": "code-agent",
  "locale": "pt-BR",
  "title": "Agente de código",
  "shareHighlights": [
    {
      "text": "Agente",
      "tone": "peach",
      "icon": "agent"
    }
  ],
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
  "revision": 27,
  "sourceRevision": 27,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-25",
  "compatibility": {
    "version": "0.60.1 (release review)",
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
      "lib/code-agent/engine/repo-trust.ts",
      "lib/code-agent/approval-summary.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "components/code-agent/agents-page.tsx",
      "components/code-agent/agents-session-list.tsx",
      "components/code-agent/code-session-actions.tsx",
      "components/code-agent/code-start-intro.tsx",
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-no-machine.tsx",
      "lib/code-agent/use-code-machine-choice.ts",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-next-replies.tsx",
      "lib/code-agent/next-replies.ts",
      "lib/code-agent/agent-context.ts",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agent-pill.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "lib/code-agent/code-activity.ts",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "lib/code-agent/live-text.ts",
      "lib/code-agent/engine/worktree.ts",
      "lib/code-agent/engine/own-folder.ts",
      "components/settings/account-code-machines-section.tsx",
      "components/code-agent/add-machine-wizard.tsx",
      "components/code-agent/code-place-picker.tsx",
      "components/code-agent/code-folder-browser.tsx",
      "lib/code-agent/engine/folders.ts",
      "lib/code-agent/runner-install.ts",
      "lib/code-agent/runner-scripts.ts",
      "runner/src/main.ts",
      "runner/src/repos.ts",
      "runner/src/service.ts",
      "components/code-agent/code-machine-share.tsx",
      "lib/code-agent/use-code-machines.ts",
      "lib/server/code-sessions/sharing.ts",
      "runner/src/loop.ts",
      "docs/desktop-electron.md",
      "components/code-agent/wizard-code-folders.tsx",
      "components/create-project-wizard.tsx",
      "components/agent/use-code-agent-launcher.ts",
      "components/agent/use-scratchpad-build.tsx",
      "components/pages/page-task-surface.tsx",
      "lib/code-agent/page-context.ts",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/agent/build-actions.tsx",
      "components/code-agent/code-pull-request-button.tsx",
      "components/code-agent/code-pull-requests-button.tsx",
      "components/code-agent/code-create-pull-request.tsx",
      "components/code-agent/code-pull-request-options.tsx",
      "lib/server/code-sessions/auto-fix.ts",
      "lib/server/code-sessions/pull-request-defaults.ts",
      "components/settings/account-code-pull-requests-section.tsx"
    ]
  },
  "review": {
    "revision": 27,
    "fact": "agent:claude-code (MIN-1327: the context bar in #follow-code-turn; checked against lib/code-agent/context-usage.ts, components/code-agent/code-context-meter.tsx and Claude Code 2.1.354; covered by unit tests; no figure); agent:claude-code (MIN-1315: #code-agent-auto-fix, the account preferences for auto-merge and auto-fix and what the agent is told about them; checked against lib/server/code-sessions/pull-request-defaults.ts, lib/code-agent/agent-context.ts, components/settings/account-code-pull-requests-section.tsx and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (December UI & UX refinements: the CI icon stands before the pull request's number, the settings under the message field stay readable once the conversation started, and a notification opens the Agents page; checked against components/code-agent/code-pull-request-button.tsx, components/code-agent/code-place-picker.tsx and lib/code-agent/session-notifications.ts); agent:claude-code (MIN-1325: #follow-code-turn, the mentions in the agent's messages and when it writes plain text instead; checked against lib/code-agent/agent-context.ts and components/assistant/chat-message.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1319: #agents-page and #code-agent-pull-requests, the button that asks the agent for a pull request, where it shows and when it is hidden; checked against components/code-agent/code-create-pull-request.tsx, components/code-agent/code-session-header.tsx, components/code-agent/code-chat.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (MIN-1307: #agents-page, #code-agent-pull-requests and #code-agent-auto-fix, several pull requests in one conversation, how they are found, their order and each one's own options; checked against lib/code-agent/worked-branches.ts, lib/server/code-sessions/repository.ts, components/code-agent/code-pull-requests-button.tsx and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1308: #code-agent-without-folder, #start-code-conversation, #code-agent-share, #agents-page and #code-agent-troubleshooting, a conversation without the project's folder or without a project; checked against lib/code-agent/engine/own-folder.ts, components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, app/api/code-sessions/mcp-token/route.ts and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1302: #follow-code-turn, the replies the agent suggests after its last message, how one is sent and who sees them; checked against lib/code-agent/next-replies.ts, components/code-agent/code-next-replies.tsx and components/code-agent/code-chat.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1300: #agents-page, unread conversations under the waiting group, the blue dot, and the shimmer and dot of the Agents icon; checked against lib/code-agent/code-activity.ts, lib/code-agent/session-groups.ts, components/code-agent/code-session-row.tsx and components/app-rail.tsx and the locale's catalog; the article has no figure); agent:claude-code (MIN-1291: #code-agent-setup, #start-code-conversation, #code-agent-worktrees and #code-agent-troubleshooting, the project's folder can be any folder, in git or not, and what a folder without git changes; checked against lib/code-agent/engine/repo-store.ts, lib/code-agent/engine/worktree.ts, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (UI & UX refinements: what the changed files, a message sent mid-turn, the CI icon of the pull request and the worktree icon show; checked against components/code-agent/code-file-changes.tsx, components/code-agent/code-chat.tsx, components/code-agent/code-pull-request-button.tsx and components/code-agent/code-place-picker.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1290: #start-code-conversation says what the context pills of a new conversation send to the agent, how to leave one out and where they stay; checked against lib/code-agent/page-context.ts, components/code-agent/code-new-session.tsx, components/assistant/assistant-context-bar.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (MIN-1299: #code-agent-setup, the desktop app no longer asks about a repository's own agent settings, which load as in a terminal, and a runner still leaves them out; checked against lib/code-agent/engine/repo-trust.ts, desktop/src/main.ts and runner/src/engine.ts; no figure shows it); agent:claude-code (MIN-1275: #code-agent-setup says what the app does with a repository's own agent settings, that folders belong to their server and that a server over plain HTTP on the network runs no agent; #code-agent-runner and #code-agent-share say what removing and sharing a computer end and limit; #code-agent-approvals, #code-agent-auto-fix and #code-agent-worktree-cleanup each gain a sentence; checked against lib/code-agent/engine/repo-trust.ts, lib/desktop/ipc-main.ts, lib/server/code-sessions/sharing.ts, lib/code-agent/approval-summary.ts and lib/code-agent/engine/worktree.ts; no figure); agent:claude-code (December UI refinements: #agents-page says how to pin a conversation, checked against components/code-agent/code-session-actions.tsx, components/code-agent/agents-session-list.tsx and the locale's catalog; the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1253: #code-agent-other-devices, Numo and minddy MCP read the conversations, checked against lib/server/assistant/tools/agent-conversations.ts and lib/server/mcp/agent-conversation-tools.ts; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1252: #code-agent-auto-fix added for the pull request's **Auto-merge** and **Auto-fix** options, linked from #agents-page; checked against components/code-agent/code-pull-request-button.tsx, lib/server/code-sessions/auto-fix.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page adds **Group by** with date and project, kept on the account, and the six conversations a group shows before the rest; checked against components/code-agent/agents-page.tsx, lib/code-agent/session-groups.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page added for the Agents page, with its groups, filter, conversation menu and shortcut, and its entry in #start-code-conversation; #code-agent-setup and #code-agent-share say that a folder's full path shows on hover, for the members a computer is shared with too; #start-code-conversation says the model list has no default entry; #follow-code-turn shows the context as a bar; checked against components/code-agent/code-context-meter.tsx, lib/code-agent/model-options.ts, components/code-agent/code-model-picker.tsx, components/code-agent/code-folder-name.tsx, lib/server/code-sessions/remote.ts, components/code-agent/agents-page.tsx, components/code-agent/agents-session-list.tsx, components/code-agent/code-session-actions.tsx, components/code-agent/code-start-intro.tsx, lib/keyboard/shortcuts.ts and messages/pt-BR.json; walked through in the browser on the preview database with simulated computers; no figure); agent:claude-code (MIN-1233: the agent works in the repository folder unless **Worktree** is on: #code-agent-worktrees rewritten, with the matching sentences of #code-agent-share, #start-code-conversation and the pull request section; checked against components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, lib/code-agent/cli-preference.ts, lib/code-agent/engine/worktree.ts, lib/code-agent/engine/session-manager.ts, lib/code-agent/agent-context.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (UI refinements branch: pt-BR text updated from English revision 7: #code-agent-setup adds the project wizard's Folder on your computers; #start-code-conversation says an issue's prompt is sent at once and adds Shift+A and the notebook and page entry points; quoted labels checked against messages/pt-BR.json; rest of the article unchanged; facts as reviewed in en; no figure recaptured); agent:claude-code (MIN-1215: #code-agent-share added for sharing a computer you added with the members who can edit chosen projects (menu item, the wizard's last step, desktop apps and old runners excluded, several conversations at once), what those members can and cannot do there, the agent reaching minddy with the member's own access in that project only and none of the computer's own MCP servers or connectors, OpenCode refusing those conversations, and unsharing; #start-code-conversation lists the computers shared with the project, #code-agent-other-devices points to it, and #code-agent-troubleshooting gains the unshared line; checked against components/code-agent/code-machine-share.tsx, components/code-agent/add-machine-wizard.tsx, components/settings/account-code-machines-section.tsx, components/code-agent/code-place-picker.tsx, lib/code-agent/use-code-machines.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts, app/api/code-sessions/mcp-token/route.ts, lib/server/mcp/tool-capabilities.ts, lib/code-agent/claude-protocol.ts, lib/code-agent/engine/opencode.ts, runner/src/loop.ts, runner/src/engine.ts and messages/en.json; covered by unit and route tests; not checked with a real shared runner; no figure); agent:claude-code (MIN-1216: the board sentence of #code-agent-other-devices now describes the pill that replaces the card's plan, pull request and new-comment chips while an agent works: the agent's logo, the starter's avatar only when it is someone else, and the turn's label; checked against components/code-agent/running-agent-pill.tsx, components/issue-card-face.tsx, lib/code-agent/turn-kind.ts and messages/pt-BR.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1214: #start-code-conversation says the Code mode shows for anyone with a project to write to, what it shows in place of the message field with no computer connected, online or with a CLI ready, and the order in which the computer of a new conversation is chosen; checked against components/code-agent/code-no-machine.tsx, components/code-agent/code-new-session.tsx, lib/use-my-code-sessions.ts, lib/code-agent/use-code-machine-choice.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (MIN-1213: #code-agent-other-devices says the agent's reply shows as it is written on the owner's other devices, and other members see each message once saved; checked against lib/code-agent/live-text.ts, lib/code-agent/use-code-live-text.ts, lib/use-code-session.ts and app/api/code-sessions/[id]/live/route.ts; covered by unit tests; not checked in the running app; no figure shows it); agent:claude-code (MIN-1212: #code-agent-runner added for the runner on another computer (pairing wizard, service at start or sign-in, clones in ~/minddy, repo add, Computers list, update and removal), the computer menu under the message field and per computer in Agent, conversations started from the web or phone, the other computers' usage and the clone and busy failures; checked against components/settings/account-code-machines-section.tsx, components/code-agent/add-machine-wizard.tsx, components/code-agent/code-place-picker.tsx, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx, components/agent/build-actions.tsx, lib/code-agent/runner-scripts.ts, runner/src/ and messages/en.json; covered by unit tests and the runner bundle run unpaired on macOS; no walkthrough with a paired runner yet; no figure); agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1327 sentences self-written in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1315 paragraphs written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1325 paragraph written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1319 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1308 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1302 paragraph written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1300 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1290 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1299 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1252 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1234 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1233 passages translated from en revision 9, informal register, labels taken from messages/pt-BR.json; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1219 sentence translated from en revision 8, informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR UI refinements passages translated from en revision 7 in the locale's informal register and glossary, with catalog UI labels from messages/pt-BR.json; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1215 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1216 sentence translated from en revision 5, informal register, labels taken from messages/pt-BR.json; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1214 paragraph translated from en revision 4, informal register, labels taken from messages/pt-BR.json; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1213 sentence translated from en revision 3, informal register; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1212 runner passages translated from en revision 2, labels taken from messages/pt-BR.json, informal register; agent review, not human acceptance); agent:claude-code (pt-BR translated from en revision 1, labels taken from messages/pt-BR.json; agent review, not human acceptance)",
    "date": "2026-12-25"
  },
  "related": [
    "code-runner",
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Executar um agente de código pelo aplicativo de desktop",
    "Acompanhar ou continuar uma conversa de código",
    "Rodar o agente em outro computador",
    "Compartilhar um computador com a equipe de um projeto",
    "Encontrar suas conversas de código em uma página",
    "Fazer o agente corrigir uma CI com falha"
  ],
  "figures": [],
  "requiredFigures": []
}
---

O aplicativo de desktop do minddy pode executar o agente de código instalado no seu computador, Claude Code, Codex ou OpenCode, e mostrar o trabalho dele como uma conversa. O agente roda como rodaria em um terminal, com a sua conta, as suas configurações e a sua assinatura; o minddy mostra o que ele faz, repassa suas mensagens e respostas e guarda a conversa junto do ticket ou do pull request de que ela trata. O agente também pode rodar em outro computador que você reserva para ele, como um Mac mini, um servidor ou um PC, sem o aplicativo de desktop: consulte [Rodar o agente em outro computador](#code-agent-runner). Para entregar o trabalho a um agente fora do minddy, consulte [Trabalho de código e pull requests](/docs/code-work#external-coding-agents).

## Configurar o agente no seu computador {#code-agent-setup}

Você precisa do aplicativo de desktop do minddy e de pelo menos um entre Claude Code, Codex e OpenCode instalado no mesmo computador.

1. Abra **Configurações da conta → Código**. Em **Agentes de código**, cada CLI mostra a versão e se está conectada. Clique em **Entrar** ao lado de uma que não esteja: o login dela abre em um terminal. Conclua lá e clique em **Verificar de novo**. O minddy nunca vê suas credenciais. No OpenCode, **Adicionar um provedor** abre o terminal para adicionar um provedor de modelos; os modelos dele aparecem depois no seletor de modelo.
2. Abra **Configurações do projeto → Geral** no projeto. Em **Este computador**, clique em **Escolher pasta** ao lado de **Pasta do projeto** e abra a pasta em que o agente deve trabalhar; depois clique em **Usar esta pasta**. Qualquer pasta serve: o clone do repositório do projeto ou [uma pasta sem git](#code-agent-worktrees). Se a pasta estiver dentro de um repositório git, o minddy usa a raiz do repositório. Cada membro escolhe a sua. O minddy guarda o nome e o caminho da pasta: passe o mouse sobre o nome dela, aqui ou em **Pasta** em qualquer dispositivo, para ver o caminho completo. **Esquecer** desvincula a pasta. Quando você cria um projeto, a etapa **Vincular um repositório** também oferece **Pasta nos seus computadores**: este computador no aplicativo de desktop e cada computador que você adicionou e está online. **Escolher pasta** escolhe a pasta do projeto em cada um, e o minddy as vincula assim que o projeto existe. Uma pasta que não pode ser vinculada nesse momento, por exemplo porque o computador dela ficou offline, mostra um erro; escolha-a de novo em **Pasta**, como descrito em [Iniciar uma conversa](#start-code-conversation).

Cada conversa recebe as ferramentas MCP do minddy sem nenhuma configuração, para que o agente possa ler e atualizar o ticket. Elas aparecem em **Configurações da conta → MCP → Aplicativos conectados**, uma entrada por computador e por CLI, e você pode revogá-las ali. Se o agente não conseguir acessar o minddy, a conversa avisa, e o agente trabalha sem essas ferramentas.

Um repositório, ou qualquer outra pasta, pode ter configurações próprias para agentes de código, como hooks, plugins, skills ou servidores MCP. No app para desktop, elas carregam como em um terminal e podem executar comandos no seu computador antes que o agente pergunte algo a você: escolha apenas uma pasta em cujo conteúdo você confia e, no caso de um repositório, também nos colaboradores dele. Em um computador que você adicionou, elas ficam de fora até você permitir: veja [Limitar o que o agente pode acessar](/docs/code-runner#runner-limit-access).

As pastas de projeto pertencem ao servidor em que você as escolheu: se conectar o app a outro servidor do minddy, você as escolhe de novo nele. O app não executa o agente para um servidor auto-hospedado cujo endereço na sua rede começa com `http://`, porque qualquer pessoa nessa rede poderia enviar comandos a ele: use HTTPS nesse servidor. Uma instância local neste computador não é afetada.

## Rodar o agente em outro computador {#code-agent-runner}

O runner do minddy roda o agente em um computador sem o aplicativo de desktop, com macOS, Linux ou Windows. Ele roda como um serviço da sua conta de usuário nesse computador, com as CLIs conectadas lá, e inicia junto com o computador. Ele precisa do git e do Node.js 24 ou mais recente, que o comando de instalação baixa no macOS e no Linux se estiver faltando. No Windows, instale o Node.js antes. Para preparar um servidor ou um computador em casa para isso, com uma conta que tenha só o que o agente precisa, veja [Runner pessoal na nuvem](/docs/code-runner).

1. Abra **Configurações da conta → Código → Computadores** e clique em **Adicionar um computador**.
2. Dê um nome e um ícone ao computador.
3. Escolha o **Sistema** dele, copie o comando e execute-o em um terminal nesse computador ou por SSH. No Windows, execute-o no PowerShell, sem direitos de administrador. Com **Forma de instalar** em **Prompt para um agente**, você cola um prompt em um agente de código que já roda lá. O comando traz um código de pareamento, válido uma vez por 15 minutos; **Gerar novamente**, ao lado do prazo de validade, gera outro.
4. A janela avança assim que o computador dá sinal. Entre em pelo menos uma CLI nesse computador com o comando mostrado; a lista se atualiza sozinha.

No Linux e no Windows, o runner inicia junto com o computador, antes de qualquer login. No Windows, a instalação pede uma vez a aprovação de um administrador; sem ela, o runner inicia quando a sua conta faz login, e `minddy-runner service install` executado em um PowerShell aberto como administrador faz com que ele inicie junto com o Windows. Em um Mac, ele inicia quando a sua conta faz login: em um Mac reservado para ele, ative o login automático. Com o FileVault ativado, o login automático não fica disponível: o Mac pede a senha do disco ao iniciar, depois faz login na sua conta e inicia o runner.

O runner clona o repositório de um projeto na primeira vez que uma conversa precisa dele, na pasta `minddy` da sua pasta pessoal, com o acesso desse computador ao repositório: uma chave SSH, a CLI do GitHub ou do GitLab ou um credential helper. Para usar um clone que já está nesse computador, execute lá `minddy-runner repo add` seguido da pasta dele. Você também pode escolher a pasta em qualquer um dos seus dispositivos: veja [Iniciar uma conversa](#start-code-conversation). O minddy mostra os nomes das pastas desse computador, nunca os arquivos dele.

**Computadores** lista os aplicativos de desktop em que você entrou e os computadores que você adicionou, com um ponto verde nos que estão online. **Atualização disponível** aparece quando o runner de um computador é mais antigo que o minddy: **Atualizar** instala a nova versão assim que nenhuma conversa estiver rodando nele. O menu de um computador permite renomeá-lo, trocar o ícone ou removê-lo. Remover um computador que você adicionou encerra na hora o acesso dele à sua conta; as conversas dele continuam legíveis. As conexões das CLIs dele também somem de **Configurações da conta → MCP → Aplicativos conectados**.

### Compartilhar um computador com a equipe de um projeto {#code-agent-share}

Um computador que você adicionou roda várias conversas ao mesmo tempo; quantas depende da potência dele. Só você pode usá-lo até compartilhá-lo. **Compartilhar com projetos**, no menu dele, lista os projetos que você pode editar: marque aqueles cujos membros podem usá-lo e clique em **Salvar**. A janela que adiciona um computador oferece a mesma escolha na última etapa, **Compartilhar com sua equipe**. Um aplicativo de desktop não pode ser compartilhado, e um computador com um runner antigo demais mostra **Atualize este computador para compartilhá-lo.**

Os membros que podem editar um projeto marcado passam a encontrar esse computador, com o seu nome depois do dele, no menu de computadores desse projeto e só nele. As conversas deles usam as CLIs do computador e as contas conectadas nele, e o agente pode executar ali qualquer comando com a conta de usuário desse computador: compartilhe-o só com pessoas a quem você entregaria o teclado dele. **Pasta** mostra a eles **Escolhida por** e o seu nome, e passar o mouse sobre isso mostra o caminho completo da pasta desse projeto. Eles não veem as outras pastas nem o uso dele, e não podem escolher as pastas, renomeá-lo, atualizá-lo ou removê-lo. Nas conversas deles, o agente usa o minddy com o acesso deles, só nesse projeto, e não pode ler as [conversas pessoais](#code-agent-other-devices) deles. Os servidores MCP e conectores configurados nesse computador ficam fora das conversas deles, e o OpenCode não pode executá-las: ali eles usam o Claude Code ou o Codex. Desmarcar um projeto recusa na hora as novas mensagens dos membros dele; as conversas deles continuam legíveis. Se o agente estava trabalhando nele para esses membros, ele para.

O agente pode ler tudo o que a conta de usuário do computador pode ler, inclusive a conexão do runner com o minddy. Por isso, depois que você compartilha um computador, o agente dele acessa o minddy só no projeto da conversa, também nas suas próprias conversas, e sem as ferramentas reservadas ao proprietário do projeto. Um agente que trabalha nele [sem projeto](#code-agent-without-folder) não acessa o minddy de forma alguma. Para retirar esse limite, ou se você não confia mais em alguém que usou o computador, remova-o e adicione-o de novo. Um compartilhamento termina sozinho quando você não pode mais editar o projeto.

## Iniciar uma conversa {#start-code-conversation}

- **Em um ticket**: clique em **Agente** no canto superior direito do painel do ticket, escolha **Iniciar o agente em** um dos seus computadores online e depois o tipo de trabalho. O assistente abre no modo **Code** e envia o prompt na hora. O prompt fica no campo de mensagem quando esse computador ainda não pode iniciar o agente, por exemplo quando a CLI está desconectada ou falta a pasta do repositório nele. Se o seu agente já estiver trabalhando nesse ticket, a conversa dele abre no lugar, com o prompt no campo de mensagem. Em um quadro, Shift+A em um cartão sob o ponteiro faz o mesmo para a implementação dele, neste computador quando ele pode executar o agente, senão no primeiro dos seus computadores online.
- **No caderno de tarefas ou em uma página**: abra o menu **Agente** do cabeçalho do caderno, de uma tarefa ou de uma seção e escolha **Iniciar o agente em** um dos seus computadores; Shift+A em uma tarefa sob o ponteiro faz o mesmo. A conversa começa com o prompt. A partir do caderno, ela roda no projeto na tela quando você pode escrever nele, senão no primeiro projeto em que você pode; o caderno fecha antes. A partir de uma página, ela roda no projeto da página, oferecido apenas quando você pode escrever nele; as alterações pendentes da página são salvas antes e, se isso falhar, **Não foi possível salvar a página.** aparece e nada começa. Consulte os guias do [caderno de tarefas](/docs/task-notebook#task-notebook) e de [Páginas](/docs/pages#page-editor).
- **Em um pull request**: clique em **Iniciar um agente** no topo de um pull request aberto. A primeira mensagem pede ao agente que leia o pull request e faça um relato antes de alterar qualquer coisa. A branch de um pull request vindo de um fork não está no repositório, então a conversa dele não pode começar com **Worktree** ativado; uma mensagem avisa.
- **Pela página Agentes**: abra **Agentes** na coluna de ícones e escreva uma mensagem. A frase acima do campo de mensagem indica o modelo, o computador e o projeto; clique em um deles para trocá-lo. Veja [A página Agentes](#agents-page).
- **Pelo assistente**: abra o assistente, selecione **Code** e escreva uma mensagem. À esquerda, sob o campo de mensagem, um botão mostra o ícone do projeto e o computador; o agente fica à direita. O botão abre o **Computador**, o **Projeto** e a **Pasta** dele nesse computador. Os computadores listados são os seus, este primeiro, depois os que outros membros compartilham com o projeto e, por fim, **Adicionar um computador**; um que esteja offline não pode ser escolhido; os modelos e as permissões oferecidos são os da CLI do computador escolhido. **Pasta** mostra o nome da pasta do projeto nele, e a lista também oferece [**Nenhuma pasta**](#code-agent-without-folder). Neste computador e em um que você adicionou, **Escolher pasta**, na mesma lista, abre as pastas do computador: abra aquela em que o agente deve trabalhar e clique em **Usar esta pasta**. Em outro computador com o app de desktop, escolha a pasta nesse computador. **Worktree**, abaixo da pasta, dá à conversa [uma cópia própria do repositório](#code-agent-worktrees). Um ícone depois do nome do computador indica uma conversa que trabalha em um worktree ou sem pasta.

Em uma nova conversa, as pílulas de contexto acima da sua mensagem mostram o que o minddy informa ao agente sobre o que você tem aberto: o projeto e depois o ticket, o pull request, a página ou outro item na tela, os tickets ou o trecho que você selecionou. Clique no olho de uma pílula, **Ignorar este contexto**, para deixar esse item de fora, e de novo para incluí-lo; um trecho selecionado tem um X que o remove. As pílulas acompanham a sua primeira mensagem e continuam visíveis nela; as mensagens seguintes não acrescentam nenhuma. Quando você inicia o agente a partir de um ticket ou de um pull request, esse item e o projeto dele aparecem do mesmo jeito na primeira mensagem. Itens de um projeto diferente do da conversa não são adicionados.

Sob o campo de mensagem, o botão do agente abre as opções dele: **Modelo e raciocínio**, o **Harness** (Claude Code, Codex ou OpenCode) e **Permissões**. A lista mostra apenas modelos com o próprio nome: uma nova conversa começa com o que o harness usa por padrão e, quando ele não informa qual, **Escolher um modelo** pede que você escolha um antes de enviar. **Perguntar antes** pede sua autorização para tudo o que vai além da leitura, **Auto** executa as ações de rotina e pergunta sobre as arriscadas, e **Acesso total** executa tudo sem perguntar. Enquanto você não escolher uma opção, o agente usa as suas próprias configurações. **Modo rápido** aparece nos modelos que o oferecem. Você pode mudar o modelo, o raciocínio e as permissões durante uma conversa; o modelo e o raciocínio valem a partir da próxima mensagem, e as permissões também podem mudar [enquanto o agente trabalha](#code-agent-approvals). O harness fica fixo depois que a conversa começa. Suas escolhas ficam guardadas para a próxima conversa, neste computador e nos outros em que você entrar com a sua conta.

O modo **Code** está sempre disponível, mesmo sem projeto e mesmo quando nenhum dos seus computadores pode executar o agente. No lugar do campo de mensagem, ele diz então **Nenhum computador está conectado**, que seus computadores não estão online, com a última vez em que cada um foi visto, ou que nenhuma CLI está pronta neles; **Adicionar um computador** abre as etapas acima. O campo de mensagem volta sozinho assim que um dos seus computadores fica online. Uma nova conversa começa no computador escolhido por último para o projeto, se ele estiver online; senão, neste computador no app de desktop; senão, em um computador online que tenha o repositório do projeto.

### Onde o agente trabalha {#code-agent-worktrees}

O agente trabalha direto na pasta do projeto, do jeito que ela está: em um repositório git, na branch ativa ali, junto das suas alterações não commitadas, que ele é instruído a deixar fora dos commits dele. As conversas de um mesmo projeto compartilham essa pasta e a branch dela.

Para separar uma conversa, ative **Worktree** abaixo da pasta antes da primeira mensagem. A opção começa desativada e depois mantém sua última escolha, neste computador e nos outros em que você entrar com a sua conta. O minddy prepara então um worktree git na pasta do repositório, em `.minddy/worktrees/`, que o git ignora. Um ticket ganha um worktree em uma branch com o nome dele, como `min-42-login`, compartilhado pelas conversas do ticket iniciadas com a opção ativada e pelas dos pull requests dele. Um pull request sem ticket ganha um worktree na branch de origem dele, e uma conversa iniciada pelo assistente ganha uma branch própria. Uma conversa continua onde começou: o botão abaixo do campo de mensagem ainda abre essas configurações, que não podem mais ser alteradas.

Uma pasta sem git não tem branch nem worktree: todas as conversas trabalham direto nela. Neste computador, **Worktree** não aparece para uma pasta assim; em outro, ativá-lo não muda nada. Os arquivos alterados no fim de uma conversa são então os que o agente informou, sem o diff, e o git não guarda nenhuma versão anterior para a qual voltar.

Nos dois casos, o agente decide o que fazer com o git; o minddy não faz commit nem push.

### Sem projeto ou sem pasta {#code-agent-without-folder}

Uma conversa pode dispensar a pasta do projeto, para uma pergunta, uma pesquisa ou uma tarefa pessoal. Em **Pasta**, escolha **Nenhuma pasta**: o agente trabalha em uma pasta vazia que o minddy guarda para essa conversa no computador, sem repositório nem worktree. A conversa continua pertencendo ao projeto dela. Uma nova conversa começa assim por conta própria quando o computador escolhido não tem pasta para o projeto. Um ticket ou um pull request trata do código do projeto, então o minddy pergunta antes: escolha a pasta ou clique em **Continuar sem pasta**.

Em **Projeto**, **Nenhum projeto** inicia uma conversa que é só sua: ela roda em um dos seus próprios computadores, sem pasta, e ninguém mais pode abri-la. O Numo pode lê-la quando ela está aberta na página **Agentes**. O agente continua acessando os seus projetos pelas ferramentas MCP do minddy, exceto em um computador que você compartilhou. Uma conversa mantém o projeto com que começou, ou nenhum.

Os arquivos que o agente escreve sem pasta ficam nesse computador, mesmo depois que você exclui a conversa. Peça ao agente o caminho deles, ou peça que ele os salve onde você quiser.

## A página Agentes {#agents-page}

**Agentes**, abaixo de **Revisão de código** na coluna de ícones da borda esquerda da janela, abre uma página para as suas conversas de código; G e depois C faz o mesmo. No celular, abra-a pelo menu da barra na parte inferior da tela.

A lista à esquerda reúne as suas conversas de todos os seus projetos em três grupos: **Aguardando você**, quando o agente faz uma pergunta ou precisa de permissão, ou quando uma conversa terminou e você ainda não a abriu desde então, **Em andamento** e **Inativo**. Um ponto azul marca essas conversas não lidas. **Agrupar por**, no topo da lista, organiza as conversas por data ou por projeto, com as que não têm nenhum em **Nenhum projeto**; a escolha fica salva na sua conta e vale em todos os seus dispositivos. Um grupo mostra as seis primeiras conversas; **Mostrar mais** exibe as demais. Uma conversa que você fixa com **Fixar conversa**, no menu dela, sai do grupo e vai para **Fixadas**, no topo da lista, até você desafixá-la; o que você fixa fica salvo na sua conta e só você vê. Cada conversa mostra o título, a CLI, o pull request ou o ticket, e o modelo e o raciocínio. O campo no topo filtra por título, projeto, CLI, ticket ou pull request, e **Nova conversa**, ao lado, inicia outra.

Enquanto um dos seus agentes trabalha, neste computador ou em outro, um brilho percorre o ícone **Agentes** na coluna de ícones. Depois, um ponto fica nele até você abrir a conversa: azul quando o agente terminou ou parou por causa de um erro, laranja quando ele aguarda sua resposta. Abrir a conversa em um dispositivo remove o ponto nos outros. No celular, **Agentes** mostra os mesmos sinais no menu.

Uma conversa aberta mostra o título no topo, com um link para o pull request assim que houver um. Até lá, assim que o agente tiver alterado arquivos, **Criar PR** ocupa esse lugar em uma conversa que você iniciou, exceto se ela não tiver pasta: clique nele para [pedir um pull request ao agente](#code-agent-pull-requests). Enquanto esse pull request está aberto, um ícone antes do número mostra em que ponto estão a CI e o merge. A seta ao lado do link abre as [opções automáticas](#code-agent-auto-fix) para quem iniciou a conversa. Quando a conversa tem vários pull requests, um botão como **3 pull requests** ocupa o lugar do link e os lista com número, branch e status; o botão **⋯** ao lado de um pull request aberto abre as opções dele. **Ações da conversa**, no canto superior direito, fixa ou renomeia a conversa, abre-a em uma nova aba, copia o link, abre o ticket ou a exclui; clique com o botão direito em uma conversa da lista para ver as mesmas ações. Só quem iniciou uma conversa pode fixá-la, renomeá-la ou excluí-la, e ela não pode ser excluída enquanto o agente trabalha ou aguarda uma resposta. Uma conversa excluída não pode ser recuperada; o código que o agente escreveu permanece.

O modo **Code** do assistente lista as mesmas conversas, então você pode acompanhar uma delas de qualquer outra página.

## Acompanhar e orientar o agente {#follow-code-turn}

A conversa mostra o texto do agente e cada ação em uma linha, com o nome do comando, do arquivo ou da ferramenta seguido de **executado**, **editado** ou **chamado** (neste caso, com o servidor da ferramenta), e a saída de um comando recolhida abaixo da linha. Um subagente tem uma linha própria no ponto em que o agente o iniciou, como **Subagente em andamento** com a tarefa dele. Clique nela para abrir a conversa dele em um painel lateral: o que o agente pediu, as ações, a resposta e, quando o agente informa, o modelo e o raciocínio. Você pode ler a conversa, mas não escrever nela. Se o agente terminar o turno enquanto um subagente ainda trabalha, a linha fica acima da resposta do agente até o subagente terminar. Quando o agente mantém uma lista de tarefas, **Tarefas do agente** fica acima do campo de mensagem com o progresso dela. Uma pequena barra à direita do modelo, sob o campo de mensagem, mostra o quanto o contexto do agente está cheio; passe o cursor sobre ela para ver a porcentagem e os tokens. Ela avança enquanto o agente trabalha. Quando o agente não informa o tamanho do contexto, aparece no lugar dela o número de tokens usados. Quando o agente resume a conversa para liberar contexto, uma linha avisa. Quando o agente termina, os arquivos que ele criou, editou ou excluiu aparecem no fim da conversa, cinco no início; **Mostrar mais** exibe os outros. Clique em um deles para ver o diff.

Quando o agente cita algo do minddy, como um ticket, um pull request, uma página ou um objetivo, o item aparece como uma menção com o nome atual, como nas respostas do Numo: clique nela para abri-lo. Para isso, o agente precisa das ferramentas do minddy; sem elas, ou quando não encontra o item no minddy, ele escreve texto simples ou um link.

Depois da última mensagem, o agente pode sugerir até três respostas acima do campo de mensagem, como abrir um pull request, executar os testes ou responder à pergunta com que ele terminou. Clique em uma delas para enviá-la exatamente como está escrita; o que você já tinha começado a escrever continua no campo de mensagem. As sugestões desaparecem assim que você envia uma mensagem, e só quem pode escrever na conversa as vê. O próprio agente as escreve e não sugere nada quando nenhuma resposta se destaca.

Use **Parar** para interromper um turno. Enquanto o agente trabalha, você ainda pode escrever: **Enviar quando o agente terminar** coloca a mensagem na fila (**Na fila**, com **Remover da fila**), e o botão de enviar a acrescenta ao turno atual (**Enviar agora**) ou, quando o agente não aceita isso, interrompe o agente antes (**Parar o agente e enviar**). Uma mensagem acrescentada ao turno atual aparece entre as etapas dele, no ponto em que você a enviou. Digite `/` para listar os comandos do próprio agente. Você pode anexar arquivos a uma mensagem; o agente os recebe junto com ela.

Quando a janela não está em primeiro plano, uma notificação do sistema avisa que o agente terminou, parou por causa de um erro ou está esperando por você. Clique nela para abrir a conversa na página Agentes.

### Abrir uma conversa paralela {#code-side-chat}

Uma conversa paralela é uma segunda conversa ao lado da que você está usando: faça uma pergunta sobre o trabalho ou teste uma ideia sem interromper o agente nem alongar a conversa dele. Ela funciona com Claude Code, Codex e OpenCode. Clique em ⋯ no alto da conversa e depois em **Conversa paralela**. Um painel abre por cima da conversa: ele lista as conversas paralelas dela, e sua primeira mensagem no campo de baixo inicia outra.

O agente dela conhece a conversa principal até aquele momento e trabalha na mesma pasta, então pode ler e editar os mesmos arquivos. Ela continua a conversa principal: usa o mesmo modelo, o mesmo raciocínio e as mesmas permissões, e os acompanha quando você os muda lá. O que você escreve na conversa paralela não entra na principal.

Os dois agentes podem enviar notas curtas um ao outro, por exemplo quando um arquivo que o outro usa mudou. Uma nota aparece nas duas conversas: como **Enviado para a conversa principal** em uma e **De uma conversa paralela** na outra. Um agente em atividade a lê durante o turno se a CLI dele aceitar mensagens nesse momento; caso contrário, ele a lê com a sua próxima mensagem. Uma nota nunca inicia um turno, e um agente envia no máximo três entre duas mensagens suas.

As conversas paralelas aparecem só neste painel, não entre as suas conversas. Quando uma termina ou pergunta algo enquanto está fechada, a conversa principal dela é marcada como não lida e um ponto aparece em ⋯. Em uma conversa paralela aberta, a seta leva de volta à lista, e o menu ⋯ dela permite renomeá-la ou excluí-la. Uma conversa paralela não pode ter as próprias, e excluir a conversa principal exclui as que ela tem.

### Responder a perguntas e pedidos de permissão {#code-agent-approvals}

Quando o agente faz uma pergunta ou precisa de permissão para usar uma ferramenta, um cartão substitui o campo de mensagem. Responda à pergunta ou escolha **Permitir** ou **Negar**. Um pedido que o agente deixou de esperar, depois de uma interrupção, aparece como expirado. Um pedido longo demais para ser mostrado por inteiro só pode ser negado.

Você pode mudar as **Permissões** enquanto o agente trabalha, mesmo com um pedido aberto. Com o Claude Code e o OpenCode 2, a mudança vale a partir da próxima ação do agente; um pedido já exibido continua esperando sua resposta. Com o Codex, o turno atual mantém as permissões e a mudança vale a partir do próximo: o seletor mostra então **Vale quando o agente terminar este turno**. Para restringir o Codex na hora, use **Parar**.

## Pull requests {#code-agent-pull-requests}

Quando você estiver pronto, peça ao agente que faça commit, push e abra um pull request; o minddy não faz isso por ele. Na página **Agentes**, **Criar PR**, no topo de uma conversa sem pull request em que o agente alterou arquivos, envia esse pedido por você como uma mensagem na conversa. O botão fica oculto enquanto o agente trabalha ou aguarda uma resposta. Assim que o provedor informa o pull request, o minddy o encontra pela branch em que o agente trabalhou, mostra-o na conversa e o vincula ao ticket, como acontece com qualquer branch com o nome de um ticket. Na pasta do projeto, essa branch é aquela para a qual o agente mudou, em que fez um commit ou de que fez push. Revise e mescle o pull request como descrito em [Revisar um pull request vinculado](/docs/code-work#review-pull-requests).

Uma conversa pode ter vários pull requests: o agente corrige algo depois de um merge ou divide o trabalho em duas branches. No fim de cada turno, o minddy anota cada branch em que o agente fez um commit e mostra o pull request de cada uma assim que ele existe. Isso inclui as branches dos worktrees que o próprio agente criou. Uma branch sem pull request não aparece na lista. Um pull request mesclado ou fechado continua visível, depois dos que ainda estão abertos. Cada pull request aberto tem as próprias [opções automáticas](#code-agent-auto-fix).

### Mesclar e corrigir a CI automaticamente {#code-agent-auto-fix}

Na página **Agentes**, uma conversa que você iniciou mostra o pull request no topo. Enquanto ele está aberto, a seta ao lado do link abre duas opções. Quando a conversa tem vários pull requests, abra a lista deles e use o botão **⋯** ao lado de um: cada pull request é configurado separadamente.

- **Mesclagem automática** faz o provedor mesclar o pull request assim que ele estiver pronto, como a opção da página do pull request. Ela não está disponível para um rascunho, para um pull request que já pode ser mesclado nem em um repositório que não a permite.
- **Correção automática** envia uma mensagem ao agente quando a CI do pull request termina com um check com falha. O agente procura a causa, corrige e faz push para a branch do pull request. Funciona com Claude Code, Codex e OpenCode, no computador da conversa, com o modelo e as permissões dela: com **Perguntar antes**, o agente continua esperando a sua aprovação. Não está disponível para um pull request de um fork, cujo código vem de fora do repositório. O agente pode executar código que outras pessoas enviaram para essa branch sem você estar acompanhando: mantenha a opção ativada só se você confia em todos que podem fazer push para ela.

O minddy espera todos os checks terminarem e então pede uma única correção por commit. Se o agente estiver trabalhando, a mensagem espera o fim do turno dele. Se o computador estiver offline, o minddy verifica a CI de novo quando ele voltar a ficar online. Checks cancelados não pedem correção. Após três correções seguidas sem que a CI passe, a **Correção automática** para; ative-a de novo para continuar. Só uma conversa corrige um pull request: ativar a **Correção automática** em outra a desativa na primeira.

Por padrão, a **Correção automática** fica ativada e a **Mesclagem automática** desativada para os pull requests abertos durante as suas conversas. Para mudar isso, abra **Configurações da conta → Código → Pull requests**: a sua escolha vale para cada pull request aberto a partir daí durante as suas conversas, e o menu de cada um ainda permite mudá-la. A **Mesclagem automática** espera então que um rascunho seja marcado como pronto e, no GitLab, que um pipeline comece; ela só vale para pull requests abertos com a conta do GitHub ou GitLab que você conectou ao minddy, e para de esperar se um novo commit for enviado. Um pull request aberto antes da conversa, ou vindo de um fork, mantém as duas opções desativadas.

O minddy informa ao agente que essas opções decidem, mesmo quando as instruções do repositório dizem o contrário: ele não acompanha a CI nem ativa a mesclagem automática por conta própria, a menos que você peça isso na conversa.

## Ler ou continuar de outro dispositivo {#code-agent-other-devices}

Todos os membros do projeto podem ler ao vivo as conversas de um ticket, e as dos pull requests dele, com quem as iniciou e o agente, o modelo e as permissões que elas usam. Elas ficam na aba **Code** do painel do ticket. Uma conversa iniciada fora de um ticket, ou em um pull request sem ticket vinculado, é pessoal: só quem a iniciou pode abri-la, mesmo com o link dela. Em um quadro, o cartão de um ticket em que um agente está trabalhando mostra uma etiqueta no lugar do plano, do pull request e dos comentários novos: o logo do agente, o avatar do membro que o iniciou, se não for você, e o que foi pedido a ele: **Planeja**, **Verifica** ou **Trabalha**. A dica nomeia cada agente trabalhando no ticket e informa se ele está trabalhando ou esperando uma resposta. Só quem iniciou uma conversa pode escrever nela; para os outros, o campo de mensagem fica desativado e informa isso.

O [Numo](/docs/numo#continue) também pode ler as suas conversas, e as dos outros membros em um ticket ou em um pull request vinculado a um ticket. Um assistente conectado pelo [MCP do minddy](/docs/minddy-mcp) lê as mesmas com `minddy_list_agent_conversations` e `minddy_get_agent_conversation`. Nenhum dos dois pode listar ou ler uma conversa que outro membro iniciou fora de um ticket.

Uma conversa roda no computador escolhido quando ela começou. Enquanto esse computador estiver online, com o aplicativo de desktop aberto ou o runner rodando, você pode continuá-la pela web ou pelo celular: enviar mensagens, interromper um turno e responder a pedidos. A resposta do agente aparece ali enquanto ele escreve; os outros membros veem cada mensagem alguns segundos depois, quando ela é salva. Quando esse computador está offline, a conversa fica somente leitura nos outros dispositivos. Pela web ou pelo celular, você também pode iniciar uma conversa em qualquer um dos seus computadores online, ou em um compartilhado com o projeto: veja [Compartilhar um computador com a equipe de um projeto](#code-agent-share).

## Limpar os worktrees {#code-agent-worktree-cleanup}

O minddy remove um worktree sozinho quando os pull requests dele são mesclados ou fechados, quando o ticket dele é fechado ou depois de 30 dias sem uso. Ele mantém qualquer worktree com alterações não commitadas ou em que um agente esteja trabalhando, e a branch sempre continua existindo. **Configurações da conta → Código → Worktrees** lista os worktrees com o espaço que ocupam em disco: **Limpar agora** executa a limpeza na hora, e o botão de remover apaga um deles depois da confirmação. A próxima mensagem na conversa dele cria o worktree de novo. Arquivos que o git ignora, como um arquivo `.env` ou o resultado de um build, não contam como alterações e são apagados com o worktree.

**Uso e faturamento** mostra, em **Agentes de código**, o uso do plano que cada agente conectado informa, quando você clica em **Mostrar o uso dos agentes de código**. O trabalho do agente conta no plano dele, não na cota de IA do minddy.

## Quando o agente não inicia {#code-agent-troubleshooting}

- O agente não está instalado ou não está conectado neste computador: abra **Configurações da conta → Código**, instale-o ou entre com a sua conta e clique em **Verificar de novo**.
- **Nenhuma pasta para este projeto neste computador**: escolha a pasta em **Configurações do projeto → Geral → Este computador**, ou, em uma nova conversa, clique em **Continuar sem pasta**.
- **Escolha a pasta deste projeto no computador que executa esta conversa.**: em um computador que você adicionou, clique em **Escolher pasta** e abra nele a pasta do projeto. Em um computador com o app de desktop, escolha a pasta lá mesmo.
- **Não foi possível preparar o worktree.**: a mensagem do próprio git vem em seguida. Verifique a pasta do projeto e envie a mensagem de novo.
- **A versão do minddy neste computador só aceita repositórios git. Atualize-a para usar esta pasta.**: atualize o app de desktop ou o runner desse computador e escolha a pasta de novo.
- **Atualize o minddy no computador escolhido para trabalhar sem pasta.**: atualize o app de desktop ou o runner nesse computador, ou escolha a pasta do projeto.
- Não foi possível retomar a sessão anterior: a sessão anterior do agente não existe mais, então a conversa continua em uma nova, sem o contexto anterior.
- O agente não oferece mais o modelo da conversa: escolha outro.
- **O computador não conseguiu clonar o repositório deste projeto. Verifique o acesso dele ao repositório.**: nesse computador, verifique se o git consegue clonar o repositório com a chave SSH ou as credenciais dele, ou execute `minddy-runner repo add` com um clone existente.
- **O computador está ocupado. Tente de novo em instantes.**: o runner está esperando para se atualizar e não inicia nenhuma conversa nova até lá.
- Um computador que você adicionou continua offline: nesse computador, `minddy-runner status` mostra o pareamento, as CLIs que ele encontra e se o serviço dele está instalado.
- **Este computador não está mais compartilhado com este projeto. Nada foi enviado.**: o dono dele desmarcou o projeto. Inicie a conversa em outro computador.
