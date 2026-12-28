---
{
  "id": "install-locally",
  "locale": "pt-BR",
  "title": "Instâncias locais",
  "shareHighlights": [
    {
      "text": "locais",
      "tone": "sage",
      "icon": "computer"
    }
  ],
  "summary": "Instale uma instância local privada que o aplicativo desktop roda no Docker, atualiza e faz backup, ou abra um clone que você preparou.",
  "topic": "Operar uma instância",
  "type": "tutorial",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 39,
  "sourceRevision": 39,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-28",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "self-hosted"
    ],
    "profiles": [
      "full",
      "managed",
      "source",
      "local"
    ],
    "evidence": [
      "docs/self-hosting.md",
      "scripts/self-hosting-local.mjs",
      "content/knowledge/self-hosting.md",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/desktop/local-installer.ts",
      "desktop/src/local-installer.ts",
      "lib/desktop/local-toolchain.ts",
      "desktop/src/local-toolchain.ts",
      "components/desktop/server-choice.tsx",
      "components/desktop/server-choice-entry.tsx",
      "lib/desktop/server-choice.ts",
      "desktop/src/main.ts",
      "desktop/src/menu.ts",
      "components/auth/auth-chrome.tsx",
      "lib/desktop/local-account.ts",
      "desktop/src/local-account.ts",
      "lib/desktop/local-encryption.ts",
      "desktop/src/local-encryption.ts",
      "components/auth/auth-entry.tsx",
      "lib/local-owner-admin.ts",
      "lib/desktop/local-reauth.ts",
      "components/settings/local-account-password.tsx",
      "scripts/bootstrap-supabase.mjs",
      "scripts/local-supabase-secrets.mjs",
      "desktop/src/local-stack-secrets.ts",
      "deploy/self-hosted/scheduler.mjs",
      "lib/scheduled-jobs.ts",
      "lib/desktop/local-instance.ts",
      "lib/desktop/local-docker.ts",
      "desktop/src/local-runtime.ts",
      "desktop/src/local-backend.ts",
      "desktop/src/local-instance-store.ts",
      "scripts/desktop-self-host-kit.mjs",
      "scripts/local-instance.mjs",
      "lib/mcp-agents.ts",
      "components/settings/mcp-connect-panel.tsx",
      "lib/capabilities.ts",
      "components/reachability-note.tsx",
      "lib/managed-services.ts",
      "lib/instance-variables.ts",
      "app/api/account/mfa/route.ts",
      "components/settings/account-security-section.tsx",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts",
      "components/auth/desktop-local-sign-in.tsx",
      "lib/desktop/local-sign-out.ts",
      "app/api/auth/signup/route.ts",
      "components/desktop/install-progress.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/desktop/recovery-copy.ts",
      "lib/use-public-reachability.ts",
      "components/settings/project-shares-section.tsx"
    ]
  },
  "review": {
    "revision": 39,
    "fact": "agent:claude-code (MIN-1368: the app asks before it updates a local instance, which can stay on its release; the menu item and the restore note; checked against desktop/src/local-runtime.ts, desktop/src/main.ts, desktop/src/menu.ts, components/desktop/server-choice.tsx and messages/*.json; covered by unit tests and a browser run of the question screen; no real instance updated; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.2 release review: the example clone names v0.60.2, whose pnpm version is unchanged; procedure not replayed; figures carried forward unchanged); agent:claude-code (MIN-1297: local installation in four stages, the windows the system opens, canceled permissions, deletion of the instance, sharing removed on a local instance and the closing screen, checked against lib/desktop/local-installer.ts, desktop/src/local-toolchain.ts, desktop/src/local-runtime.ts, components/desktop/install-progress.tsx, components/desktop/server-choice.tsx and messages/*.json; no installation run; no figure affected); agent:claude-code (0.60.1 release review: translated from English revision 36; see the English fact for sources); agent:claude-code (MIN-1242: translated from English revision 35; see the English fact for sources); agent:claude-code (MIN-1246: the public installation guide has a new layout, checked against components/marketing/self-hosting-install-wizard.tsx; figure recaptured); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/scheduled-jobs.ts and messages/pt-BR.json); agent:claude-code (MIN-1178 lot: translated from English revision 32; see the English fact for sources); agent:claude-code (MIN-852: instance AI sentence pointing to Providers in the AI tab, checked against components/admin/admin-ai-providers.tsx and messages/*.json; no figure recaptured); agent:claude-code (MIN-865: scheduled work on a local instance, checked against scripts/self-hosting-local.mjs, deploy/self-hosted/scheduler.mjs and their tests; not walked through in the desktop app; diagram kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 desktop app first launch on the single sign-in and sign-up screen: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx and desktop/src/main.ts; no installation run; existing figures kept); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1141 local instance encryption: checked against lib/desktop/local-encryption.ts, desktop/src/local-encryption.ts, desktop/src/local-installer.ts and scripts/self-hosting-encryption.mjs; no installation run; existing figures kept); agent:claude-code (MIN-857: local owner admin access without a second factor, Set my password and the TOTP restart at start, checked against lib/local-owner-admin.ts, desktop/src/local-runtime.ts, desktop/src/local-account.ts, components/settings/local-account-password.tsx and scripts/bootstrap-supabase.mjs; no installation run; existing figures kept); agent:claude-code (MIN-1142: per-installation Supabase keys, the loopback Docker network and the restart of existing instances, checked against scripts/local-supabase-secrets.mjs, scripts/bootstrap-supabase.mjs, desktop/src/local-stack-secrets.ts and the Supabase CLI 2.115.0 source; no installation run; existing figures kept); agent:claude-code (MIN-1147: the desktop app runs the local instance from the release's server image in Docker, with its own Supabase project, ports and sealed keys under instances/default, updates with a backup and rollback, the Local Instance menu and plain Docker messages; checked against lib/desktop/local-instance.ts, lib/desktop/local-docker.ts, desktop/src/local-installer.ts, desktop/src/local-runtime.ts, desktop/src/local-backend.ts, desktop/src/menu.ts and desktop/src/main.ts and their tests; no installation run on a real machine; diagram item 1 and its SVG fallback updated, screenshot kept); agent:claude-code (MIN-859: MCP clients on the local instance, checked against lib/mcp-agents.ts, components/settings/mcp-connect-panel.tsx and app/api/mcp/route.ts, with Codex CLI and mcp-remote run against a loopback server; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-858: a named second instance from a clone, checked against scripts/self-hosting-local.mjs, scripts/local-instance.mjs and their tests; no instance started on a real machine; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-867: what a loopback instance cannot receive, inbound integrations, the collaboration board and shared links, checked against lib/capabilities.ts (resolvePublicReachability), lib/runtime-config.ts, components/reachability-note.tsx, components/pages/share-choices.tsx, components/integrations/create-integration-wizard.tsx and lib/feedback/integration-contract.ts; covered by lib/capabilities.test.ts and the component tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-860: paragraph in #install-locally on the local instance having no shared AI until a personal key or the Instance AI (optional) variable is set, source audit against lib/managed-services.ts and lib/instance-variables.ts; not checked on a local instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-1161: Docker detection (a slow or installed Docker is started and waited for, never reinstalled), the update notice before Docker restarts, the license accepted by Docker's own installer and Docker Desktop kept without its dashboard, checked against lib/desktop/local-docker.ts, lib/desktop/local-toolchain.ts, desktop/src/local-toolchain.ts, desktop/src/local-installer.ts, components/desktop/server-choice.tsx, messages/*.json and Docker Desktop 4.102.0's own logs and install --help; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1162: the local Supabase ports published on 127.0.0.1 by a docker wrapper on macOS and Linux, the stack stopped when Docker still publishes them beyond this computer, the Windows firewall advice, and View log opening the instance's logs folder, checked against scripts/bootstrap-supabase.mjs, scripts/local-supabase-secrets.mjs, desktop/src/local-runtime.ts, desktop/src/main.ts, components/desktop/server-choice.tsx, messages/*.json, the Supabase CLI 2.115.0 source and a Docker engine 29.10 port-publishing probe; no installation run; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1174: the local Supabase ports published on 127.0.0.1 on Windows too, through a Docker API proxy the Supabase CLI reaches with DOCKER_HOST, and the Windows firewall advice removed, checked against scripts/docker-loopback-proxy.mjs, scripts/bootstrap-supabase.mjs, their tests and the Supabase CLI 2.115.0 source; the proxy exercised against Docker engine 29.10 on macOS; not run on Windows; existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1166: on a local instance nobody can be invited and no project can be joined: no invite step in the getting-started steps, no join entry, Share kept only where the screen has a link to share, invitations and the invite link refused by the server; checked against lib/capabilities.ts (invitationsReachPeople), lib/use-public-reachability.ts, lib/onboarding.ts, components/project-members.tsx, components/project-share-button.tsx, components/project-share-panel.tsx, lib/server/members.ts, lib/server/invite-link.ts and their tests; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1164: Security offers no two-factor authentication on the local instance, checked against components/settings/account-security-section.tsx, app/api/account/mfa/route.ts and lib/runtime-config.ts; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1167: the local instance's getting-started steps open on Set up your instance, checked against components/first-run/instance-setup-step.tsx, lib/onboarding.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1163: Sign out on the local instance leads to the signed-out screen with Sign in as, Change server, the 30-second failure screen with Try again and View log, closed sign-ups, and Open local minddy from Self-host minddy; checked against components/auth/desktop-local-sign-in.tsx, lib/desktop/local-sign-out.ts, lib/auth-context.tsx, lib/desktop/local-instance.ts, app/api/auth/signup/route.ts, components/desktop/server-choice.tsx, desktop/src/main.ts and messages/*.json; not walked through on a local instance; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1173: Docker Desktop for Linux started without the system prompt, checked against desktop/src/local-toolchain.ts and linuxDockerRoute in lib/desktop/local-toolchain.ts; the Linux Docker Engine install, upgrade from 26.1 and service states run live in a systemd Ubuntu 24.04 container; not walked through in the desktop app; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1368 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (pt-BR 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1246 figure text reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-907 desktop first-launch step, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1141 encryption passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-857 local admin and password passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1142 Supabase keys and loopback passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1147 passages on the desktop-managed instance, updates, the Local Instance menu and recovery, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-859 passage translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-858 second-instance passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-867 passage translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1161 passages on Docker detection, the update notice and the hidden Docker Desktop, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1162 passages on the loopback ports and View log, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1174 loopback sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1166 invitations passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1164 two-factor sentence translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1167 instance setup sentence translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1163 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1173 sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-28"
  },
  "related": [
    "workspace-encryption",
    "self-hosted-diagnostics",
    "first-project"
  ],
  "aliases": [],
  "tags": [
    "Executar uma instância local pelo aplicativo desktop"
  ],
  "figures": [
    {
      "id": "install-locally-flow",
      "kind": "diagram",
      "src": "/documentation/pt-BR/install-locally-flow.svg",
      "alt": "Diagrama: O app instala e atualiza o minddy. Aplicação loopback: porta 6463. Supabase mínimo e dados duráveis. Sair encerra o aplicativo e o backend.",
      "caption": "O aplicativo desktop instala, inicia, atualiza e para a instância local; os dados dela ficam em volumes do Docker.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-10-10",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "O app instala e atualiza o minddy"
          },
          {
            "title": "Aplicação loopback: porta 6463"
          },
          {
            "title": "Supabase mínimo e dados duráveis"
          },
          {
            "title": "Sair encerra o aplicativo e o backend"
          }
        ]
      }
    },
    {
      "id": "install-locally-wizard",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/install-locally-wizard.webp",
      "alt": "Assistente público de instalação com o perfil deste computador selecionado.",
      "caption": "Escolha a instalação pessoal quando o aplicativo de desktop for gerenciar os serviços locais.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-23",
      "viewport": [
        1288,
        660
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "install-locally-flow"
  ]
}
---

## Instalar o minddy neste computador {#install-locally}

Uma instância local roda o minddy no Docker em um único computador, com o próprio banco de dados, para avaliação ou uso pessoal. Os dados dela ficam nesse computador. O aplicativo desktop a instala, inicia e para, atualiza e faz o backup dela: você não instala nenhuma ferramenta à mão nem digita nenhum comando do Docker. Ela precisa do Docker e do Supabase CLI, que o aplicativo instala ou atualiza quando faltam ou estão antigos demais. Reserve pelo menos 4 GB de RAM livre, dois núcleos de CPU e 10 GB livres em SSD; recomendam-se 8 GB, quatro núcleos e 20 GB. Instale primeiro o aplicativo desktop assinado pela página de download. O Windows usa a Microsoft Store; macOS e Linux usam os downloads da plataforma.

1. Abra o aplicativo desktop. Ele inicia no minddy Cloud: a primeira inicialização abre a tela **Entre ou crie sua conta** dele. Clique em **Auto-hospedar o minddy**, na parte inferior dessa tela. Depois de entrar, abra a mesma tela com **Connect to a Server…** no menu nativo minddy (o menu nativo é em inglês; no Windows e no Linux, pressione Alt para mostrar a barra de menus) ou em **Configurações da conta** → **Preferências** → **Aplicativo de desktop** → **Servidor conectado** → **Alterar…**.
2. Em **Auto-hospedar o minddy**, escolha **Instalar neste computador**.
3. Em **Requisitos**, o aplicativo verifica o Supabase CLI e o Docker. Uma ferramenta ausente mostra **Não encontrado, será instalado**. Um Supabase CLI diferente da versão 2.115.0 mostra **Versão … encontrada, será atualizada**. Um Docker Engine anterior à 27.0.0 mostra **Versão … encontrada, é preciso a 27.0.0 ou mais recente**, e a nota sob a lista diz que a atualização reinicia o Docker, o que para seus outros contêineres até ele voltar; **Instalar** então o atualiza. Um Docker instalado mas parado mostra **Instalado, mas parado, será iniciado**, e um que ainda está iniciando mostra **Instalado, mas ainda não responde, o minddy vai aguardar**. Um Docker já instalado nunca é instalado de novo. No Linux, um Docker que sua conta ainda não pode usar mostra **Sua conta ainda não pode usá-lo, receberá acesso**. Você não precisa instalar nada antes: **Instalar** cuida disso. **Verificar novamente** repete a verificação. Quando é preciso instalar ou atualizar o Docker, **O que seu computador vai pedir**, abaixo da lista, avisa quais janelas vão esperar sua resposta.
4. Clique em **Instalar**. Não há pasta para escolher nem e-mail para informar: uma nota explica que o minddy cria sua conta neste computador e faz o seu login sozinho.
5. Mantenha a janela aberta durante as quatro fases. A fase em andamento mostra suas etapas. **Preparar o Docker** baixa, instala, atualiza ou inicia o Docker, conforme o que este computador precisa, e é marcada na hora quando o Docker está pronto. **Baixar o minddy**, seguido do número da versão, baixa a imagem do servidor do minddy da versão com que o aplicativo foi compilado. O aplicativo conhece essa imagem pelo digest dela, então o Docker não aceita nenhuma outra. **Preparar o banco de dados** instala o Supabase CLI se ele faltar, baixa o banco de dados, torna sua conta local a administradora da instância, inicia o Supabase no Docker e aplica as migrações e a configuração do Storage da versão. **Abrir o minddy** inicia o servidor e o agendador dele, espera até o servidor responder e cria sua conta na instância. Uma etapa em andamento mostra o tempo decorrido, e um download, quanto já chegou. Depois de um minuto sem novidades, a etapa avisa que ainda está em andamento. **Sua vez** significa que uma janela do sistema espera sua resposta; se você não a vê, procure atrás das outras janelas. A primeira instalação pode levar vários minutos enquanto o Docker baixa as imagens.
6. Quando o minddy está rodando, o aplicativo o abre já conectado à sua conta local.

A instância fica na pasta `instances/default` da pasta de dados do usuário do aplicativo: as configurações (`.env.local`), a configuração do Supabase, os logs e os backups dela. O banco de dados e os arquivos ficam em volumes do Docker com o nome do projeto do Supabase próprio da instância (`minddy_desktop_` seguido de oito caracteres), então um projeto do Supabase que você desenvolve no mesmo computador nunca é tocado. O servidor responde na porta 6463. O Supabase usa as portas 54321 e 54322, ou o próximo par livre (54421 e 54422, e assim por diante) se outro programa as ocupar; o aplicativo registra as portas escolhidas e as mantém. As chaves que abrem os dados, como a chave raiz de criptografia, também ficam guardadas criptografadas no chaveiro do sistema, então uma reinstalação as encontra de novo.

A conta local é uma conta comum, com o nome da sua conta de usuário do computador e o endereço `owner@local.minddy.app`. Ela administra a instância, e as configurações e a propriedade dos projetos funcionam normalmente. O aplicativo gera a senha dela e a guarda criptografada no chaveiro do sistema: você nunca a digita, e a página recebe apenas uma sessão. Sempre que a janela mostra esta instância, o aplicativo faz o login da conta sozinho, por trás de uma breve tela **Abrindo o seu minddy…**. Se você instalar de novo depois de uma desinstalação que manteve os dados, o aplicativo retoma esses dados, encontra a mesma conta e dá a ela uma nova senha. Isso vale apenas para uma instância instalada pelo aplicativo: uma pasta aberta com **Usar uma instalação existente** › **Neste computador** mantém as próprias contas e o login habitual, e servidores remotos sempre usam o login habitual. O aplicativo também grava `MINDDY_CONFIG_OVERRIDES=1` no arquivo `.env.local` da instância, para que a aba **Variáveis** do painel de administração edite as variáveis da instância; veja [editar as variáveis da instância](/docs/instance-administration#instance-variables).

O aplicativo também grava ali `MINDDY_LOCAL_OWNER_ADMIN=1`, para que a conta local abra o painel de administração sem autenticação de dois fatores. A seção Segurança não oferece a autenticação de dois fatores nesta instância. Veja [o console de administração](/docs/instance-administration#instance-administration). Para entrar nesta instância por um navegador no mesmo computador, dê uma senha à conta com **Definir minha senha** nas suas configurações de segurança; depois disso, o aplicativo entra com essa senha.

**Sair** deixa esta instância em **Você saiu da conta**, e o aplicativo não entra mais sozinho até você clicar em **Entrar como** seguido do seu nome, ou até abrir o aplicativo de novo. Nenhum endereço nem senha é pedido, e os cadastros estão fechados: a instância tem uma única conta, a sua. **Trocar de servidor** abre **Auto-hospedar o minddy**, onde o cartão **minddy Cloud** volta para o Cloud; a partir do Cloud, **Abrir o minddy local** em **Auto-hospedar o minddy** inicia esta instância de novo e faz seu login. Se o aplicativo não responder em 30 segundos, **O minddy não conseguiu conectar você** oferece **Tentar novamente** e **Ver log**, que abre a pasta de logs da instância. Você também pode ir para o Cloud com **Usar o minddy Cloud**, em **Configurações da conta** → **Preferências** → **Aplicativo de desktop**.

O Supabase CLI é instalado sem direitos de administrador em uma pasta `toolchain` dentro da pasta de dados do usuário do aplicativo. Ele vem da release do GitHub do próprio Supabase CLI, verificada com o digest SHA-256 que o aplicativo carrega, e não substitui um Supabase CLI que já esteja no sistema: o aplicativo o coloca primeiro no `PATH` apenas para os próprios processos.

O Docker passa pela confirmação do seu sistema. No macOS e no Windows, o aplicativo baixa o Docker Desktop, verifica que a Docker Inc o assinou, instala e o inicia em segundo plano. Instalar o Docker Desktop aceita o Docker Subscription Service Agreement, como diz a nota dos requisitos, então o Docker Desktop não o pede de novo. Mesmo assim, ele pode fazer perguntas próprias na primeira vez que inicia. O macOS pede uma senha de administrador em uma janela que diz “O minddy precisa da sua senha para instalar o Docker.”; o Windows pede pelo Controle de Conta de Usuário. Um Docker Desktop antigo demais é atualizado da mesma forma: ele para, é substituído e inicia de novo. No Linux, um único pedido de senha do sistema instala ou atualiza o Docker Engine com o script oficial `get.docker.com` do Docker, inicia o serviço do Docker e adiciona você ao grupo `docker`. Saia da sessão e entre de novo para que sua conta possa usar o Docker e, em seguida, clique em **Tentar novamente**. Se o Docker Desktop para Linux estiver instalado, o aplicativo o inicia sem esse pedido.

Sempre que o aplicativo precisa do Docker e o encontra parado, ele o inicia em segundo plano e espera por ele. Um Docker que já está iniciando só é aguardado. O Docker Desktop não abre o painel dele: o aplicativo desativa a configuração que abre o painel ao iniciar, a menos que você mesmo a tenha mudado, e nunca abre o Docker Desktop uma segunda vez enquanto ele roda. O log de execução do aplicativo, incluído em **Export Diagnostic…**, registra o que o Docker respondeu e o que o aplicativo fez. Sair do aplicativo para o minddy e a pilha do Supabase dele, mas deixa o Docker rodando para os seus outros programas. Enquanto o aplicativo está aberto, o Docker reinicia sozinho os contêineres do minddy depois de uma falha ou de um reinício do Docker.

Como uma instalação manual, a nova instância criptografa o conteúdo do espaço de trabalho por padrão. Veja a [criptografia do espaço de trabalho](/pt-br/documentacao/workspace-encryption#workspace-encryption).

A nova instância não tem IA compartilhada. Adicione sua própria chave de provedor em **Configurações da conta** → **IA**, ou adicione um provedor em **Provedores**, na aba **IA** do painel de administração, para compartilhá-lo com todas as contas desta instância ([compartilhar uma IA da instância](/docs/instance-configuration#instance-ai)). Depois do seu perfil, os primeiros passos abrem em **Configure sua instância**, onde **Configurar** ao lado da IA adiciona esse provedor sem sair deles ([configurar a instância pelos primeiros passos](/pt-br/documentacao/instance-administration#instance-setup)).

![Diagrama: O app instala e atualiza o minddy. Aplicação loopback: porta 6463. Supabase mínimo e dados duráveis. Sair encerra o aplicativo e o backend.](/documentation/pt-BR/install-locally-flow.svg)

## Atualizações de uma instância local {#local-updates}

Cada versão do aplicativo desktop traz a versão do minddy que ele instala. Quando uma instância usa uma versão mais antiga do que a que o aplicativo traz, ele pergunta antes de iniciá-la, em uma tela que mostra as duas versões:

- **Atualizar** instala a nova versão e depois abre sua instância.
- **Mais tarde** inicia a instância na versão atual. O aplicativo pergunta de novo na próxima vez que você o abrir.
- **Pular esta versão** também inicia a instância na versão atual. O aplicativo pergunta de novo quando trouxer uma versão mais recente.

Uma instância que você mantém na versão dela funciona como antes. Para atualizá-la depois, escolha **Local Instance** › **Update to minddy**, seguido do número da versão, no menu nativo minddy.

A atualização acontece por trás de uma tela **Atualizando sua instância** com as etapas:

1. **Fazer backup dos seus dados** grava um arquivo de backup do banco de dados e dos arquivos na pasta `backups` da instância. Se o backup falhar, nada mais acontece: a instância continua na versão anterior.
2. **Baixar o minddy**, seguido do novo número de versão, baixa a nova imagem do servidor.
3. **Atualizar o banco de dados** aplica as migrações da nova versão. A versão principal do PostgreSQL de uma instância existente nunca muda em uma atualização.
4. **Iniciar o minddy** inicia o novo servidor, e **Verificar se o minddy responde** espera a verificação de saúde dele.

Se a nova versão não responder, o aplicativo inicia a anterior de novo e avisa você: seus dados tiveram backup antes da atualização, e as migrações continuam compatíveis com a versão anterior. O aplicativo pergunta de novo na próxima inicialização.

Uma instância que uma versão anterior do aplicativo instalou em uma pasta da sua escolha é assumida na primeira inicialização com esta versão: o aplicativo copia as configurações dela para `instances/default` e mantém o projeto do Supabase, as portas e as chaves dela, então os dados ficam onde estão. Essa primeira inicialização passa pelas etapas de atualização acima, incluindo o backup, sem perguntar: o aplicativo não tem uma imagem da versão antiga para continuar usando. A pasta fica como estava; quando a instância estiver rodando, você pode apagá-la.

Enquanto a instância roda, o aplicativo verifica a cada minuto se o minddy responde. Depois de duas verificações sem resposta, ele reinicia o servidor, esperando um pouco mais antes de cada tentativa, até cinco vezes seguidas. Depois disso, deixa a instância como está até que você a reinicie.

## O menu Local Instance {#local-instance-menu}

Enquanto o aplicativo desktop mostra uma instância que ele instalou, o menu nativo minddy tem o submenu **Local Instance**. Os rótulos dele são em inglês.

- **Update to minddy**, seguido de um número de versão, aparece enquanto há uma atualização da instância pendente. Depois de uma confirmação, ele inicia a [atualização](#local-updates).
- **Restart** para a instância e a inicia de novo.
- **Back Up Now** grava um arquivo de backup na pasta `backups` da instância, no mesmo formato dos backups de uma instalação em servidor; veja [backups e restauração](/docs/backups-and-restoration#minddyctl). **Show Backups** abre essa pasta.
- **Restore a Backup…** substitui os dados da instância por um arquivo, depois de uma confirmação. Um arquivo de outra instalação do minddy também pede o arquivo de frase secreta desse servidor, `backup.passphrase`. Os dados atuais não são apagados: ficam nos volumes do Docker deles, ao lado dos restaurados. Se a restauração falhar, a instância volta a iniciar com os dados atuais. Quando há uma atualização da instância pendente, restaurar um backup também a instala, e a confirmação avisa.
- **Export Diagnostic…** salva um arquivo de texto com o estado da instância, a versão do Docker, os contêineres e os logs recentes dela, sem chaves nem senhas. Anexe-o quando relatar um problema.
- **Uninstall…** para a instância e exclui os contêineres dela e as imagens baixadas. **Excluir e manter meus dados** mantém o banco de dados, os arquivos e as chaves, para que uma instalação posterior os retome. **Excluir tudo** também exclui o banco de dados, os arquivos e os backups deste computador, e não pode ser desfeito. Nos dois casos, o Docker e o Supabase CLI continuam instalados. Você também pode começar por **Excluir a instância local**, em **Configurações da conta** → **Preferências** → **Aplicativo de desktop** ou abaixo das opções de **Auto-hospedar o minddy**. Se o Docker não conseguir excluir tudo, o aplicativo avisa e mantém a instância, para você tentar de novo.

## Usar um clone preparado {#launch}

Prepare o clone você mesmo quando quiser escolher a versão ou inspecionar o repositório antes de executá-lo. Use um clone dedicado e selecione nele a versão a avaliar antes de instalar as dependências.

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
git checkout v0.60.2
corepack enable
corepack prepare pnpm@10.34.10 --activate
pnpm install --frozen-lockfile
```

As novas instalações locais criptografam o conteúdo do espaço de trabalho por padrão. Para registrar uma escolha explícita, execute `pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled` (ou `--encryption disabled`) no clone antes de abri-lo no aplicativo; as inicializações seguintes preservam a escolha salva.

Abra a etapa **Auto-hospedar o minddy** como no primeiro passo acima, escolha **Usar uma instalação existente**, depois **Neste computador**, e selecione a raiz do clone. O aplicativo executa `self-host:local --no-open`, prepara Supabase mínimo, aplica migrações e Storage, compila quando necessário e aguarda `/api/health` antes de abrir o cadastro. Ele escuta apenas em loopback na porta 6463, lembra a pasta e controla inicialização e encerramento. O guia público de instalação descreve a mesma instalação pessoal.

A cada inicialização, se o Supabase local ainda estiver rodando com a autenticação de dois fatores desativada enquanto a configuração do clone a ativa, como depois de atualizar de uma versão antiga, o minddy reinicia o Supabase uma vez para aplicar a configuração. Seus dados são mantidos.

Cada instalação tem suas próprias chaves do Supabase. A primeira inicialização gera um segredo JWT, as chaves `anon` e `service_role` assinadas com ele e as chaves `sb_publishable_` e `sb_secret_`, e as grava no `.env.local` do clone, de onde a CLI do Supabase as lê. O Supabase roda na rede Docker `minddy_local`, e suas portas são publicadas só em `127.0.0.1`: a API na porta 54321 e o PostgreSQL na porta 54322 respondem a este computador, não à sua rede. O Docker Desktop ignora a configuração de loopback da própria rede, então o minddy dá esse endereço a cada porta quando a CLI do Supabase cria os contêineres. Se o Docker ainda publicar uma porta além deste computador, o minddy para o Supabase e explica o motivo em vez de deixar o banco de dados na sua rede. O banco de dados mantém a senha da CLI do Supabase, `postgres`, que a CLI não permite trocar, então os programas deste computador ainda podem acessá-lo. Uma instância iniciada por uma versão anterior usava as chaves públicas da CLI do Supabase, em todas as interfaces de rede. A primeira inicialização com esta versão dá a ela chaves próprias e reinicia o Supabase uma vez; seus dados são mantidos. Em uma instância que instalou, o aplicativo de desktop faz isso na próxima inicialização, mesmo que o clone seja mais antigo, e mostra uma notificação. As contas conectadas à instância precisam entrar de novo, exceto a conta do próprio aplicativo, que entra sozinha.

![Assistente público de instalação com o perfil deste computador selecionado.](/documentation/pt-BR/install-locally-wizard.webp)

## Executar uma segunda instância ao lado da primeira {#second-instance}

Para testar uma versão ou um branch sem mexer na instância que você usa todo dia, inicie uma segunda a partir de um clone que você preparou e dê um nome a ela:

```bash
pnpm self-host:local -- --instance test
```

Ela tem o próprio projeto do Supabase (`minddy-test`), portanto as próprias contas e dados, e as próprias portas, escolhidas no primeiro início e mantidas depois. O terminal mostra o endereço dela, por exemplo `http://localhost:6481`; `--port` o altera. As configurações e o `.env.local` dela ficam na pasta `.minddy/instances/test/` do clone; o `supabase/config.toml` e o `.env.local` do clone não são alterados. A instância que o aplicativo desktop executa continua funcionando ao lado.

Ctrl+C para a instância e o Supabase dela; os dados ficam para o próximo início. Se você a iniciou com `--keep-backend`, `pnpm self-host:local -- --instance test --stop` para o Supabase dela. Para excluir a instância com as contas, os dados e a pasta dela, execute `pnpm self-host:local -- --instance test --destroy` e digite o nome dela para confirmar.

## Tarefas agendadas de uma instância local {#scheduled-work}

Uma instância local só executa suas tarefas agendadas enquanto o minddy está rodando neste computador: rotinas, o trabalho do Numo em segundo plano, a reescrita de páginas, Smart Fill, a atribuição automática, o índice de busca e a limpeza de arquivos órfãos. Quando o computador está em repouso ou desligado, ou quando você fecha o app desktop, nada roda. Quando o minddy volta a iniciar, cada tarefa que perdeu seu horário roda uma vez: a limpeza noturna perdida com o computador desligado roda na inicialização, e uma rotina perdida às 9:00 roda na hora, marcada como atrasada nas suas execuções. As ocorrências perdidas nunca são repetidas uma a uma. Em uma instância instalada pelo aplicativo, um contêiner de agendamento inicia e para junto com o servidor; `pnpm self-host:local` faz o mesmo para um clone. Os dois usam o `CRON_SECRET` gravado em `.env.local`. **Tarefas agendadas**, na aba **Instância** do painel de administração, mostra a última e a próxima execução de cada tarefa. Para rotinas que precisam rodar em um horário fixo, use uma instância em um servidor que fica ligado.

## Disponibilidade do MCP e acesso à rede {#mcp-network-access}

O MCP está incluído no minddy self-hosted e inicia com a aplicação. Funciona imediatamente em `/api/mcp`, na origem da instância configurada com `MINDDY_PUBLIC_APP_URL`. A descoberta OAuth e o registro dinâmico de clientes estão incluídos: não é necessário um servidor MCP separado, um aplicativo OAuth dedicado nem um proxy do minddy Cloud. Conecte o cliente MCP ao endpoint da sua instância, entre na conta e conceda acesso pelo consentimento no navegador.

A disponibilidade do serviço não garante que ele seja acessível pela rede. Tanto o cliente MCP quanto o navegador usado para autorização precisam alcançar as URLs MCP e OAuth anunciadas. Se você definir explicitamente `OAUTH_ISSUER`, essa origem também precisa ser acessível. O cliente deve aceitar a conexão, o fluxo OAuth e o caminho de rede escolhido; alguns clientes exigem HTTPS mesmo em redes privadas.

Este perfil gerenciado pelo aplicativo desktop escuta apenas na interface de loopback. Clientes executados no mesmo computador, como Claude Code, Codex ou Cursor, se conectam a `http://localhost:6463/api/mcp`, escrito exatamente assim: o login indica `localhost` e recusa `127.0.0.1`. O Claude Desktop se conecta pela ponte local que o assistente de conexão configura. Outro computador, um agente hospedado na nuvem e conectores web como claude.ai ou ChatGPT não conseguem acessar este perfil. Para acesso por LAN/VPN, use uma instalação de servidor com uma origem configurada acessível, por exemplo `http://192.168.1.50`, e permita o acesso à porta da aplicação pelo endereço de escuta, firewall e roteamento. Fora dessa rede, o cliente precisa de uma origem HTTPS acessível como `https://tickets.example.com`, ou de outro caminho de rede aceito. A instalação local não oferece automaticamente acesso pela Internet.

[Leia a orientação de acesso à rede do MCP antes de conectar um cliente remoto](/docs/minddy-mcp#network-access).

## O que uma instância local não pode receber {#inbound-reachability}

Uma instância local só responde neste computador, em `http://localhost:6463`. Tudo o que precisa chegar ao minddy de outro lugar para ali:

- **Integrações.** Código rodando neste computador, como seu aplicativo em desenvolvimento, pode chamar a API de integração. Um aplicativo publicado, um navegador em outro dispositivo ou um serviço online não podem. O assistente **Nova integração** avisa disso já na primeira etapa, e as notas de uso da chave e o prompt gerado avisam o seu agente de código.
- **Convites.** Ninguém mais consegue abrir a instância, então o minddy não oferece como convidar alguém nem entrar em um projeto. Os primeiros passos não têm a etapa **Convidar alguém**, o assistente de projeto não mostra **Quero participar de um projeto** e nenhuma tela mostra **Compartilhar**.
- **O quadro de colaboração e os links compartilhados.** Um link para uma página, banco de dados ou visualização só abriria neste computador, então o minddy não oferece criar novos, nem um quadro de colaboração. O que já estava compartilhado continua listado em **Configurações do projeto** → **Compartilhamento**, onde você pode abrir ou desativar. Essa aba desaparece quando não há mais nada compartilhado. Um link de redefinição de senha também só abre neste computador.

O que sai da instância continua funcionando: os webhooks de saída para um endereço que seu aplicativo expõe e as conexões do Numo com serviços online.

Para receber integrações ou abrir o quadro em outros dispositivos, instale o minddy em um servidor e defina em `MINDDY_PUBLIC_APP_URL` um endereço que eles consigam acessar. Com um endereço de rede privada ou VPN como `http://192.168.1.50`, o minddy avisa que só os dispositivos conectados a ela podem abrir seus links. Atrás de um endereço HTTPS público, como um proxy reverso na frente do servidor, esses avisos desaparecem. O aplicativo de desktop não abre túnel para uma instância local.

## Recuperar após uma falha {#recover}

A tela de escolha do servidor faz parte do app para desktop: ela abre sem conexão com a Internet, então você sempre pode escolher ou trocar uma instância local offline.

Se uma etapa da instalação falhar, a tela de instalação a marca e explica a causa em palavras simples quando a reconhece: Docker parado, disco cheio, WSL 2 ausente no Windows, uma porta usada por outro programa, uma conta sem permissão para usar o Docker no Linux, um Docker antigo demais ou uma imagem que não pôde ser baixada. Caso contrário, informa que o minddy não conseguiu iniciar, e **Ver log** abre os detalhes. Se você cancelar ou recusar uma janela do sistema, a tela mostra **Instalação não concluída** e nada se perde: **Tentar novamente** pergunta de novo. Uma etapa de ferramenta com falha também oferece **Instalar manualmente**, que abre a página de download dessa ferramenta. Corrija a causa, por exemplo aceitando os pedidos do Docker Desktop ou liberando espaço em disco, e clique em **Tentar novamente**. A instalação continua: ferramentas já instaladas e imagens já baixadas não são buscadas de novo. **Voltar** retorna aos requisitos. **Cancelar**, abaixo das etapas, interrompe uma instalação em andamento, assim como sair desta tela; fechar a janela apenas a oculta.

Se a instância não iniciar, o aplicativo mostra **Não foi possível iniciar o minddy** com a causa e, quando tem um, o botão que a corrige, como **Iniciar o Docker**, ou **Tentar novamente**. Abaixo de uma etapa de instalação que falhou e nesta tela, **Ver log** abre a pasta de logs da instância, com o que cada comando exibiu. **Outras opções** leva à escolha do servidor, por exemplo para usar o minddy Cloud enquanto isso. Para relatar o problema, escolha **Local Instance** › **Export Diagnostic…** e anexe o arquivo.

Fechar uma janela deixa o aplicativo desktop rodando; use o comando Sair do aplicativo para pará-lo junto com a instância local. A janela mostra então **Fechando o minddy** e fecha sozinha quando a instância para. Para um clone que você preparou, `pnpm self-host:local` é uma alternativa de diagnóstico no terminal. Pare-o com Ctrl+C antes de devolver o controle ao aplicativo, que não assume outro processo. Sair do aplicativo normalmente também para o Supabase; `--keep-backend` muda esse comportamento de forma explícita. Nunca use `supabase db reset --local` para recuperar dados: ele apaga os dados de avaliação. Teste conta nova, projeto, ticket e anexo antes de confiar na instância.
