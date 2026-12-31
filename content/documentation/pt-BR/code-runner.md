---
{
  "id": "code-runner",
  "locale": "pt-BR",
  "title": "Runner pessoal na nuvem",
  "shareHighlights": [
    {
      "text": "Runner",
      "tone": "sky",
      "icon": "cloud"
    }
  ],
  "summary": "Transforme um servidor que você aluga ou um computador em casa em um computador dedicado ao agente de código do minddy, configurado para que o agente acesse só o que você der a ele.",
  "topic": "Numo e integrações",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "runner/src/agents.ts",
      "lib/code-agent/engine/claude-trust.ts",
      "lib/server/code-sessions/sharing.ts",
      "lib/code-agent/runner-scripts.ts",
      "lib/code-agent/runner-install.ts",
      "runner/README.md",
      "runner/src/main.ts",
      "runner/src/service.ts",
      "runner/src/credentials.ts",
      "runner/src/paths.ts",
      "runner/src/api.ts",
      "runner/src/loop.ts",
      "runner/src/repos.ts",
      "runner/src/single-instance.ts",
      "lib/code-agent/engine/opencode.ts",
      "components/code-agent/code-folder-name.tsx",
      "lib/server/code-sessions/remote.ts",
      "app/api/code-sessions/mcp-token/route.ts",
      "components/code-agent/add-machine-wizard.tsx",
      "components/code-agent/code-machine-share.tsx",
      "components/settings/account-code-machines-section.tsx",
      "components/documentation/documentation-send-to.tsx",
      "lib/documentation-send.ts",
      "runner/src/accounts.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:claude-code (MIN-1281: the agents a runner works with, its agent commands, the agents members can use and the repository settings GitHub Copilot leaves out; checked against runner/src/agents.ts and lib/server/code-sessions/sharing.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the runner's account commands, and the added accounts members never use; checked against runner/src/accounts.ts and lib/server/code-sessions/remote.ts; covered by unit and route tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1365: the services connected under MCP for Numo, until the computer is shared, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1345: a repository's own agent settings load on a runner, the trust given to Claude Code and Codex, and the risk; checked against runner/src/engine.ts, lib/code-agent/engine/claude-trust.ts and lib/code-agent/codex-protocol.ts, and by starting Claude Code 2.1.358, Codex 0.180.0 and OpenCode 1.19.6 with empty settings; no figure); agent:claude-code (MIN-1308: where a conversation without a folder works on the runner, and one without a project on a shared computer; checked against runner/src/engine.ts, lib/code-agent/engine/own-folder.ts and app/api/code-sessions/mcp-token/route.ts; covered by unit and route tests; no figure); agent:claude-code (MIN-1275: the account shown after pairing, the project limit of a shared computer, repositories' own agent settings and the shorter removal steps; checked against runner/src/main.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts and lib/code-agent/engine/repo-trust.ts; no figure); agent:claude-code (MIN-1234: minddy keeps the path of a computer's repository folders as well as their names; checked against components/code-agent/code-folder-name.tsx, lib/code-agent/remote.ts and lib/server/code-sessions/remote.ts; covered by unit and route tests; no figure); agent:claude-code (MIN-1233: conversations on one repository share its folder unless **Worktree** is on; checked against lib/code-agent/engine/worktree.ts and components/code-agent/code-place-picker.tsx; rest of the article unchanged; no figure); agent:claude-code (MIN-1219: translated from en revision 1; facts as reviewed in en; no figure); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1281 passages written with the catalog's UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1345 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1308 sentences self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1233 passages translated from en revision 2, informal register, labels taken from messages/pt-BR.json; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR translated from en revision 1, informal (você) register and locale glossary, labels taken from messages/pt-BR.json and the pt-BR code-agent article; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "code-agent",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Rodar o agente de código em uma VPS",
    "Rodar o agente de código em um computador em casa",
    "Proteger o computador de um runner",
    "Remover um runner"
  ],
  "figures": [],
  "requiredFigures": []
}
---

Um runner é um computador que roda o agente de código do minddy sem o aplicativo de desktop: o Claude Code, o Codex, o Google Antigravity e os [outros agentes compatíveis](/docs/code-agent#code-agent-supported) trabalham nele enquanto você os acompanha e orienta pelo minddy em qualquer dispositivo. Este guia prepara um computador só para isso, seja um servidor que você aluga (uma VPS), seja um computador que você mantém em casa, com uma conta que tem só o que o agente precisa. O pareamento em si, o compartilhamento e o uso no dia a dia estão em [Agente de código](/docs/code-agent#code-agent-runner). Para que um assistente guie você pelas etapas, abra **Enviar para** no topo desta página e escolha um: ele recebe um link para este artigo.

## Escolher um computador {#runner-choose-computer}

O runner funciona no macOS, no Linux e no Windows e precisa do git. No macOS e no Linux, o comando de instalação exige um processador Intel, AMD ou ARM de 64 bits e baixa o Node.js 24 se ele estiver faltando; no Windows, instale antes o Node.js 24 ou mais recente. O runner roda várias conversas ao mesmo tempo, então reserve para ele o espaço em disco dos repositórios que ele clona e a memória dos testes que o agente vai executar. As conversas de um mesmo repositório compartilham a pasta dele, a menos que comecem com [Worktree](/docs/code-agent#code-agent-worktrees) ativado.

| | Servidor alugado (VPS) | Computador em casa |
| --- | --- | --- |
| Online | O tempo todo, na rede do provedor | Enquanto estiver ligado e a sua conexão funcionar |
| Custo | Uma mensalidade | O computador que você já tem e a energia elétrica dele |
| Acesso físico | A equipe do provedor | Qualquer pessoa da sua casa |
| Administração remota | SSH, já configurado pelo provedor | Opcional; uma VPN é mais segura do que abrir uma porta no roteador |
| Indicado para | Agentes rodando a qualquer hora, uma equipe que o compartilha | Seu próprio uso, builds que precisam de um Mac |

Em qualquer caso, use um computador, ou pelo menos uma conta de usuário, que não guarde mais nada de valor. O agente pode executar qualquer comando que essa conta pode executar, então tudo o que essa conta consegue ler o agente também consegue.

## O que o runner pode acessar {#runner-security-model}

- **Conexões.** O runner só faz requisições HTTPS de saída para o seu minddy: ele mantém uma requisição aberta para esperar trabalho e dá sinal a cada minuto. Nenhuma porta precisa estar aberta para ele, nem em casa nem em um servidor, e ele não aceita nenhuma conexão vinda da rede. Alguns agentes precisam de um endereço local, que escuta só em `127.0.0.1` e exige uma senha ou um token aleatório.
- **Conta.** Ele roda como um serviço da conta de usuário que o instalou, e os comandos do agente rodam com os direitos dessa conta. Em **Acesso total**, o agente os executa sem perguntar; **Perguntar antes** e **Auto** perguntam a você primeiro, como descrito em [Iniciar uma conversa](/docs/code-agent#start-code-conversation). Com um [agente adicionado por você](/docs/code-agent#code-agent-added), **Auto** segue as configurações desse agente, que podem não perguntar.
- **Token.** O pareamento guarda um token de máquina em `~/.config/minddy-runner/credentials.json` (`%APPDATA%\minddy-runner` no Windows), que só essa conta pode ler. O código de pareamento do comando de instalação vale uma vez, por 15 minutos; nada mais no comando é secreto. Remover o computador no minddy recusa o token dele na hora. Depois do pareamento, o runner mostra a conta do minddy à qual o computador pertence: confira se é a sua, pois as conversas iniciadas por ela executam comandos nele.
- **Acesso ao minddy.** Nas suas conversas, o agente acessa o minddy pelas ferramentas MCP do minddy, com o seu próprio acesso. Cada computador e cada CLI aparece em **Configurações da conta → MCP → Aplicativos conectados**, onde você pode revogá-los. Na conversa de um membro com quem você compartilhou o computador, o agente tem o acesso desse membro, só nesse projeto. Em um computador que você compartilhou, mesmo que uma única vez, as suas próprias conversas também acessam só o projeto delas. Uma conversa sem projeto não acessa o minddy nele. Enquanto você não compartilhar o computador, o agente também acessa os serviços que você conectou em [MCP para o Numo](/docs/numo#numo-mcp-connections), sem que as credenciais deles fiquem nele.
- **Repositórios.** O runner clona um repositório com o próprio acesso git do computador, na pasta `minddy` da pasta pessoal da conta. O minddy mostra os nomes e os caminhos das pastas desse computador, nunca os arquivos dele. Uma conversa [sem pasta](/docs/code-agent#code-agent-without-folder) trabalha em uma pasta vazia que o runner guarda com os próprios dados.

## Configurar um servidor alugado {#runner-vps}

Estas etapas usam Ubuntu ou Debian, que a maioria dos provedores oferece. Qualquer Linux com systemd funciona; use os comandos de pacotes e de firewall dele.

1. Crie o servidor com uma chave SSH, não com uma senha, e entre com a conta de administrador que o provedor fornece.
2. Instale as atualizações e depois ative as atualizações de segurança automáticas:

   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo apt install -y git curl unattended-upgrades
   sudo dpkg-reconfigure -plow unattended-upgrades
   ```

3. Bloqueie todas as conexões de entrada, exceto o SSH. Se o seu provedor tiver um firewall no painel dele, você pode definir a mesma regra lá.

   ```bash
   sudo ufw allow OpenSSH
   sudo ufw enable
   ```

4. Verifique se `/etc/ssh/sshd_config` e os arquivos em `/etc/ssh/sshd_config.d/` definem `PasswordAuthentication no` e depois execute `sudo systemctl restart ssh`. Mantenha a sessão atual aberta até entrar de novo com a sua chave.
5. Crie a conta que o runner vai usar, sem direitos de administrador, permita que ela entre com a sua chave SSH e que os serviços dela iniciem junto com o servidor:

   ```bash
   sudo useradd --create-home --shell /bin/bash agent
   sudo install -d -m 700 -o agent -g agent /home/agent/.ssh
   sudo install -m 600 -o agent -g agent ~/.ssh/authorized_keys /home/agent/.ssh/authorized_keys
   sudo loginctl enable-linger agent
   ```

6. Saia e entre diretamente com essa conta: `ssh agent@your-server`. Execute as próximas etapas ali, não por `sudo` ou `su`, para que o serviço do runner seja instalado para essa conta.
7. Instale o [agente](/docs/code-agent#code-agent-supported) que você quer usar, como o Claude Code ou o Codex, seguindo as instruções dele, sem `sudo`.
8. No minddy, abra **Configurações da conta → Código → Computadores → Adicionar um computador**, escolha o ícone **Servidor** e **Linux** em **Sistema** e depois cole o comando no terminal do servidor. O instalador diz **The runner starts when the computer starts, before anyone logs in.**
9. Entre na CLI com o comando que a janela mostra, como `codex login --device-auth`. O login fornece um link ou um código para concluir em um navegador no seu próprio dispositivo.
10. Dê à conta acesso aos seus repositórios: veja [Limitar o que o agente pode acessar](#runner-limit-access).

Se o instalador disser que o runner inicia quando a conta faz login, o `loginctl enable-linger` da etapa 5 foi pulado: execute-o pela conta de administrador.

## Configurar um computador em casa {#runner-home}

O runner só faz conexões de saída, então o seu roteador não precisa de nenhuma mudança. Use um computador que fique ligado, como um Mac mini, um PC de mesa ou um Raspberry Pi com um sistema de 64 bits; um sistema de 32 bits é recusado na instalação.

1. Crie uma conta de usuário para o runner, sem direitos de administrador: um usuário padrão no macOS ou no Windows, uma conta fora do grupo `sudo` no Linux.
2. Ative a criptografia de disco, para que um computador roubado não entregue nem o token do runner nem o código: FileVault em um Mac, BitLocker ou Criptografia de dispositivo no Windows, a criptografia de disco oferecida na instalação no Linux.
3. Configure o computador para não entrar em repouso sozinho.
4. Entre com a conta do runner, instale o [agente](/docs/code-agent#code-agent-supported) que você quer usar e depois adicione o computador em **Configurações da conta → Código → Computadores → Adicionar um computador**, como em [Rodar o agente em outro computador](/docs/code-agent#code-agent-runner).

O momento em que o runner inicia depende do sistema:

- **Mac.** O runner inicia quando a conta dele faz login, já que o Claude Code guarda o login dele nas chaves do macOS dessa conta. Ative o login automático dessa conta em **Ajustes do Sistema → Usuários e Grupos**. Com o FileVault ativado, o login automático não fica disponível: depois de uma reinicialização, o Mac espera a senha do disco, depois faz login na conta e inicia o runner. Se você o instalar por SSH, sem ninguém com sessão aberta na tela do Mac, o runner inicia no próximo login.
- **Windows.** O instalador pede uma vez a aprovação de um administrador, para que o runner inicie junto com o Windows, antes de qualquer login. Sem ela, o runner inicia quando a conta dele faz login.
- **Linux.** Como em um servidor: execute `sudo loginctl enable-linger` seguido do nome da conta a partir de uma conta de administrador.

Para administrar o computador de fora de casa, prefira uma VPN a redirecionar uma porta no roteador.

## Limitar o que o agente pode acessar {#runner-limit-access}

- **Acesso git.** Dê à conta do runner acesso aos repositórios em que ele trabalha, e nada além disso. No GitHub, uma deploy key com acesso de escrita abre um único repositório; para vários, use um fine-grained personal access token limitado a esses repositórios, salvo com `gh auth login` e usado pelo git depois de `gh auth setup-git`. No GitLab, uma deploy key de projeto ou um project access token fazem o mesmo. Proteja a branch principal no provedor, para que o trabalho do agente chegue a ela por um pull request que você revisa.
- **Nada mais na conta.** Mantenha fora dela credenciais de provedores de nuvem, chaves SSH de produção, gerenciadores de senhas e sessões de navegador. Um servidor MCP ou conector configurado em uma CLI nesse computador fica disponível para o agente nas suas conversas ali.
- **Contas das CLIs.** As conversas usam a assinatura ou a chave de API conectada em cada CLI nesse computador, inclusive as conversas dos membros com quem você o compartilha. Uma [conta adicionada](/docs/code-agent#code-agent-accounts) ao Claude Code ou ao Codex nele continua sendo sua: o minddy oferece aos membros só a conta principal da CLI. Verifique se os termos de cada provedor permitem que você compartilhe uma assinatura.
- **Compartilhamento.** Compartilhe o computador só com pessoas a quem você entregaria o teclado dele: veja [Compartilhar um computador com a equipe de um projeto](/docs/code-agent#code-agent-share). Os membros podem usar nele o Claude Code e o Codex. O Google Antigravity, o GitHub Copilot, o Kimi Code e os agentes adicionados por você só ficam disponíveis para eles depois que você os [compartilha pelo terminal](#runner-maintenance), e o OpenCode nunca fica.
- **Configurações de agente nos repositórios.** Hooks, plugins, skills, servidores MCP e permissões guardados em um repositório são carregados desde a primeira conversa. Cada branch traz os seus, e eles podem executar comandos no computador sem que o agente pergunte e sem ninguém diante da tela. Vincule apenas repositórios cujos colaboradores você conhece e não inicie uma conversa sobre a pull request de um desconhecido. Em um computador que você compartilha, isso vale para as conversas de todos os membros. Para carregá-los, o runner registra o repositório como confiável nas configurações do Claude Code e faz o Codex executar os hooks dele sem revisão. As regras definidas pelo administrador do computador, como o arquivo `managed-settings.json` do Claude Code, continuam valendo. O GitHub Copilot só carrega os servidores MCP, hooks e skills de um repositório depois que você marca a pasta dele como confiável no próprio Copilot: o runner não pode fazer isso por você.
- **Um clone existente.** Para usar um clone que já está no computador em vez de deixar o runner clonar, execute `minddy-runner repo add` seguido da pasta dele.

## Manter o runner atualizado {#runner-maintenance}

**Configurações da conta → Código → Computadores** mostra **Atualização disponível** quando o runner é mais antigo que o minddy; **Atualizar** instala a nova versão assim que nenhuma conversa estiver rodando. Mantenha também o sistema atualizado, com atualizações de segurança automáticas em um servidor.

O instalador coloca o `minddy-runner` em `~/.local/share/minddy-runner/bin` (`%LOCALAPPDATA%\minddy-runner` no Windows), fora do `PATH`: adicione essa pasta ao `PATH` da conta ou digite o caminho completo. Nesse computador:

- `minddy-runner status` mostra o pareamento, as CLIs que ele encontra, se o serviço dele está instalado e se o minddy aceita o computador.
- `minddy-runner update` instala a versão mais recente manualmente.
- `minddy-runner account add claude "Trabalho"` adiciona [outra conta](/docs/code-agent#code-agent-accounts) ao Claude Code, chamada Trabalho, e a conecta por este terminal; use `codex` para o Codex. `minddy-runner account list` mostra as contas adicionadas, `account login` conecta uma delas de novo e `account remove` a desconecta e remove.
- `minddy-runner agent add "Qwen" qwen --acp` adiciona [outro agente](/docs/code-agent#code-agent-added), chamado aqui de Qwen: primeiro o nome, depois o comando e os argumentos dele. `minddy-runner agent list` mostra os agentes adicionados com os comandos deles, e `agent remove` remove um pelo nome.
- `minddy-runner agent share` seguido de `antigravity`, `copilot`, `kimi` ou do nome de um agente adicionado por você permite que os membros com quem você compartilha o computador o usem, com a conta conectada nele. Um agente adicionado por você mantém também os servidores MCP dele. `agent unshare` volta a reservá-lo para você; as conversas já em andamento com ele continuam até parar.
- O log do runner é o `runner.log`, ao lado do token dele. Ele não contém nenhum conteúdo das conversas. No Linux, `systemctl --user status minddy-runner` mostra se o serviço está rodando.

## Remover um runner {#runner-remove}

1. Em **Configurações da conta → Código → Computadores**, abra o menu do computador e remova-o. O token dele e as conexões das CLIs dele com o minddy param de funcionar na hora; as conversas que ele rodou continuam legíveis.
2. No computador, `minddy-runner logout` remove o serviço e o token. Se você pulou a primeira etapa, ele também remove o computador do minddy.
3. Revogue o acesso git que você deu a ele (deploy key ou token) e saia das CLIs; depois exclua a pasta `minddy` da conta, ou o servidor inteiro.
