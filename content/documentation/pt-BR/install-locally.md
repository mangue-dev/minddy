---
{
  "id": "install-locally",
  "locale": "pt-BR",
  "title": "Instâncias locais",
  "summary": "Instale uma instância local privada pelo aplicativo desktop ou abra um clone preparado, com Node.js 24.22.3 ou uma 24.x posterior, pnpm 10.28.0, Git, Supabase CLI e Docker em execução.",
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
  "revision": 19,
  "sourceRevision": 17,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-12",
  "compatibility": {
    "version": "0.50.0 (MIN-1096 release review)",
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
      "lib/scheduled-jobs.ts"
    ]
  },
  "review": {
    "revision": 19,
    "fact": "agent:claude-code (MIN-865: scheduled work on a local instance, checked against scripts/self-hosting-local.mjs, deploy/self-hosted/scheduler.mjs and their tests; not walked through in the desktop app; diagram kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 desktop app first launch on the single sign-in and sign-up screen: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx and desktop/src/main.ts; no installation run; existing figures kept); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1141 local instance encryption: checked against lib/desktop/local-encryption.ts, desktop/src/local-encryption.ts, desktop/src/local-installer.ts and scripts/self-hosting-encryption.mjs; no installation run; existing figures kept); agent:claude-code (MIN-857: local owner admin access without a second factor, Set my password and the TOTP restart at start, checked against lib/local-owner-admin.ts, desktop/src/local-runtime.ts, desktop/src/local-account.ts, components/settings/local-account-password.tsx and scripts/bootstrap-supabase.mjs; no installation run; existing figures kept); agent:claude-code (MIN-1142: per-installation Supabase keys, the loopback Docker network and the restart of existing instances, checked against scripts/local-supabase-secrets.mjs, scripts/bootstrap-supabase.mjs, desktop/src/local-stack-secrets.ts and the Supabase CLI 2.115.0 source; no installation run; existing figures kept)",
    "language": "agent:claude-code (pt-BR MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-907 desktop first-launch step, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1141 encryption passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-857 local admin and password passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1142 Supabase keys and loopback passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-12"
  },
  "related": [
    "workspace-encryption",
    "self-hosted-diagnostics"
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
      "alt": "Diagrama: Aplicativo desktop seleciona clone. Aplicação loopback: porta 6463. Supabase mínimo e dados duráveis. Sair encerra o aplicativo e o backend.",
      "caption": "O aplicativo desktop controla o início e o encerramento da instância local; os dados precisam ser preservados entre as execuções.",
      "revision": 19,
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
            "title": "Aplicativo desktop seleciona clone"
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
      "revision": 19,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        944,
        711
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

Uma instância local roda o minddy com um Supabase mínimo no Docker em um único computador, para avaliação ou uso pessoal. Os dados ficam nesse computador, e o aplicativo desktop inicia e encerra os serviços. Ela usa Git, Node.js 24.22.3 ou uma versão 24.x posterior, `pnpm` 10.28.0, Supabase CLI e Docker em execução. O aplicativo desktop instala o que estiver faltando; um clone que você mesmo prepara precisa deles instalados antes. Reserve ao menos 4 GB de RAM livre, dois núcleos e 10 GB livres de SSD; recomendamos 8 GB, quatro núcleos e 20 GB. Instale primeiro o aplicativo desktop assinado pela página de downloads. Windows usa Microsoft Store; macOS e Linux têm downloads próprios.

O aplicativo desktop inclui um instalador que executa todo o procedimento para você:

1. Abra o aplicativo desktop. Ele inicia no minddy Cloud: a primeira inicialização abre a tela **Entre ou crie sua conta** dele. Clique em **Auto-hospedar o minddy**, na parte inferior dessa tela. Depois de entrar, abra a mesma tela com **Connect to a Server…** no menu nativo minddy (o menu nativo é em inglês; no Windows e no Linux, pressione Alt para mostrar a barra de menus) ou em **Configurações da conta** → **Preferências** → **Aplicativo de desktop** → **Servidor conectado** → **Alterar…**.
2. Em **Auto-hospedar o minddy**, escolha **Instalar neste computador**.
3. Em **Requisitos**, o aplicativo verifica Git, Node.js 24, pnpm, Supabase CLI e Docker. Uma ferramenta ausente mostra **Não encontrado, será instalado**, e um Node.js mais antigo, **Versão … encontrada; o Node.js 24 será instalado para o minddy**. Um Docker instalado, mas parado, mostra **Instalado, mas parado, será iniciado**. Você não precisa instalar nada antes: **Instalar** cuida disso. **Verificar novamente** repete a verificação.
4. Confira a **Pasta de instalação**. O padrão é uma pasta `minddy` na sua pasta pessoal; **Escolher…** seleciona outra. Se a pasta escolhida já tiver outros arquivos, o aplicativo instala o minddy em uma pasta `minddy` dentro dela.
5. Clique em **Instalar**. O aplicativo não pede nenhum e-mail: uma nota explica que o minddy cria a sua conta neste computador e faz o login por você.
6. Mantenha a janela aberta enquanto as etapas são executadas. As ferramentas ausentes vêm primeiro, cada uma em sua própria etapa: **Instalar o Git**, **Instalar o Node.js 24**, **Instalar o pnpm**, **Instalar o Supabase CLI** e depois **Instalar o Docker** ou **Iniciar o Docker**. **Baixar o minddy**, seguido do número da versão, faz um `git clone` raso da versão que o guia público de instalação também usa. **Instalar dependências** executa `pnpm install --frozen-lockfile`, **Configurar a instância** torna a sua conta local administradora da instância, **Preparar o Supabase e compilar o app** executa `pnpm self-host:local -- --no-open --prepare-only` **Iniciar o minddy** inicia o runtime local e **Criar sua conta local** cria a sua conta na instância. A primeira instalação pode levar alguns minutos enquanto o Docker baixa as imagens do Supabase e o app é compilado.
7. Quando o minddy estiver em execução, o aplicativo o abre com o login já feito na sua conta local.

A conta local é uma conta comum, com o nome da sua conta de usuário do computador e o endereço `owner@local.minddy.app`. Ela administra a instância, e as configurações e a propriedade dos projetos funcionam normalmente. O aplicativo gera a senha dela e a guarda criptografada no chaveiro do sistema: você nunca a digita, e a página recebe apenas uma sessão. Sempre que a janela mostra esta instância, o aplicativo faz o login da conta sozinho, por trás de uma breve tela **Abrindo o seu minddy…**. Se você reinstalar em uma pasta cujos dados do Supabase foram mantidos, o aplicativo encontra a mesma conta e dá a ela uma nova senha; seus dados continuam lá. Isso vale apenas para uma instância instalada pelo aplicativo: uma pasta aberta com **Usar uma instalação existente** › **Neste computador** mantém as próprias contas e o login habitual, e servidores remotos sempre usam o login habitual. O app também grava `MINDDY_CONFIG_OVERRIDES=1` no arquivo `.env.local` da pasta, para que a aba **Instância** do painel de administração edite as variáveis da instância; veja [editar as variáveis da instância](/docs/instance-administration#instance-variables).

O app também grava ali `MINDDY_LOCAL_OWNER_ADMIN=1`, para que a conta local abra o painel de administração sem autenticação de dois fatores; uma instância instalada por uma versão anterior do app recebe esse valor na próxima inicialização. Veja [o console de administração](/docs/instance-administration#instance-administration). Para entrar nesta instância por um navegador no mesmo computador, dê uma senha à conta com **Definir minha senha** nas suas configurações de segurança; depois disso, o app entra com essa senha.

O Node.js, o pnpm e o Supabase CLI são instalados sem direitos de administrador em uma pasta `toolchain` dentro da pasta de dados do usuário do aplicativo. O Node.js vem do arquivo oficial de nodejs.org, conferido com as somas SHA-256 publicadas; o pnpm 10.28.0 e o Supabase CLI 2.115.0 são instalados com o npm. Esse Node.js não substitui o que já estiver no sistema: o aplicativo o coloca primeiro no `PATH` apenas para o próprio instalador e o runtime local.

O Git e o Docker passam pela confirmação do seu sistema. No macOS, confirme as ferramentas de desenvolvimento de linha de comando na janela da Apple para obter o Git. No Windows, o aplicativo adiciona o MinGit, a versão portátil do Git for Windows, à mesma pasta depois de conferir o digest dele. No macOS e no Windows, o aplicativo baixa o Docker Desktop, confere se a Docker Inc o assinou, instala e abre o programa. O macOS pode pedir uma senha de administrador; o Windows pede permissão pelo Controle de Conta de Usuário e mostra o instalador do próprio Docker. Depois, aceite a licença e os pedidos de permissão do Docker Desktop. No Linux, um único pedido de senha do sistema instala o Git com o gerenciador de pacotes da sua distribuição e o Docker Engine com o script oficial `get.docker.com` do Docker, inicia o serviço do Docker e adiciona você ao grupo `docker`. Saia e entre de novo na sessão para que sua conta possa usar o Docker e clique em **Tentar novamente**.

Depois disso, o aplicativo lembra a pasta e controla a inicialização e o encerramento dos serviços locais, como descrito em [Usar um clone preparado](#launch). Como em uma instalação manual, a nova instância criptografa o conteúdo do espaço de trabalho por padrão. O aplicativo guarda uma cópia da chave raiz da instância no chaveiro do sistema e a reutiliza se você reinstalar sobre dados do Supabase mantidos, então o conteúdo criptografado antes continua legível. Uma instância instalada com uma versão anterior do aplicativo pode ter iniciado sem criptografia: o aplicativo a ativa na próxima inicialização, criptografa o conteúdo existente em segundo plano enquanto você trabalha e mostra uma notificação quando termina. Consulte a [criptografia do espaço de trabalho](/pt-br/documentacao/workspace-encryption#workspace-encryption).

![Diagrama: Aplicativo desktop seleciona clone. Aplicação loopback: porta 6463. Supabase mínimo e dados duráveis. Sair encerra o aplicativo e o backend.](/documentation/pt-BR/install-locally-flow.svg)

## Usar um clone preparado {#launch}

Prepare o clone você mesmo quando quiser escolher a versão ou inspecionar o repositório antes de executá-lo. Use um clone dedicado e selecione nele a versão a avaliar antes de instalar as dependências.

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
git checkout v0.20.0
corepack enable
corepack prepare pnpm@10.28.0 --activate
pnpm install --frozen-lockfile
```

As novas instalações locais criptografam o conteúdo do espaço de trabalho por padrão. Para registrar uma escolha explícita, execute `pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled` (ou `--encryption disabled`) no clone antes de abri-lo no aplicativo; as inicializações seguintes preservam a escolha salva.

Abra a etapa **Auto-hospedar o minddy** como no primeiro passo acima, escolha **Usar uma instalação existente**, depois **Neste computador**, e selecione a raiz do clone. O aplicativo executa `self-host:local --no-open`, prepara Supabase mínimo, aplica migrações e Storage, compila quando necessário e aguarda `/api/health` antes de abrir o cadastro. Ele escuta apenas em loopback na porta 6463, lembra a pasta e controla inicialização e encerramento. O guia público de instalação descreve a mesma instalação pessoal.

A cada inicialização, se o Supabase local ainda estiver rodando com a autenticação de dois fatores desativada enquanto a configuração do clone a ativa, como depois de atualizar de uma versão antiga, o minddy reinicia o Supabase uma vez para aplicar a configuração. Seus dados são mantidos.

Cada instalação tem suas próprias chaves do Supabase. A primeira inicialização gera um segredo JWT, as chaves `anon` e `service_role` assinadas com ele e as chaves `sb_publishable_` e `sb_secret_`, e as grava no `.env.local` do clone, de onde a CLI do Supabase as lê. O Supabase roda na rede Docker `minddy_local`, que publica suas portas só em `127.0.0.1`: a API na porta 54321 e o PostgreSQL na porta 54322 respondem a este computador, não à sua rede. O banco de dados mantém a senha da CLI do Supabase, `postgres`, que a CLI não permite trocar, então os programas deste computador ainda podem acessá-lo. Uma instância iniciada por uma versão anterior usava as chaves públicas da CLI do Supabase, em todas as interfaces de rede. A primeira inicialização com esta versão dá a ela chaves próprias e reinicia o Supabase uma vez; seus dados são mantidos. Em uma instância que instalou, o aplicativo de desktop faz isso na próxima inicialização, mesmo que o clone seja mais antigo, e mostra uma notificação. As contas conectadas à instância precisam entrar de novo, exceto a conta do próprio aplicativo, que entra sozinha.

![Assistente público de instalação com o perfil deste computador selecionado.](/documentation/pt-BR/install-locally-wizard.webp)

## Tarefas agendadas de uma instância local {#scheduled-work}

Uma instância local só executa suas tarefas agendadas enquanto o minddy está rodando neste computador: rotinas, o trabalho do Numo em segundo plano, a reescrita de páginas, Smart Fill, Smart Assign, o índice de busca e a limpeza de arquivos órfãos. Quando o computador está em repouso ou desligado, ou quando você fecha o app desktop, nada roda. Quando o minddy volta a iniciar, cada tarefa que perdeu seu horário roda uma vez: a limpeza noturna perdida com o computador desligado roda na inicialização, e uma rotina perdida às 9:00 roda na hora, marcada como atrasada nas suas execuções. As ocorrências perdidas nunca são repetidas uma a uma. `pnpm self-host:local` inicia o agendador com o app e o para junto com ele; ele gera em `.env.local` o `CRON_SECRET` que o agendador usa. **Tarefas agendadas**, na aba **Instância** do painel de administração, mostra a última e a próxima execução de cada tarefa. Para rotinas que precisam rodar em um horário fixo, use uma instância em um servidor que fica ligado.

## Disponibilidade do MCP e acesso à rede {#mcp-network-access}

O MCP está incluído no minddy self-hosted e inicia com a aplicação. Funciona imediatamente em `/api/mcp`, na origem da instância configurada com `MINDDY_PUBLIC_APP_URL`. A descoberta OAuth e o registro dinâmico de clientes estão incluídos: não é necessário um servidor MCP separado, um aplicativo OAuth dedicado nem um proxy do minddy Cloud. Conecte o cliente MCP ao endpoint da sua instância, entre na conta e conceda acesso pelo consentimento no navegador.

A disponibilidade do serviço não garante que ele seja acessível pela rede. Tanto o cliente MCP quanto o navegador usado para autorização precisam alcançar as URLs MCP e OAuth anunciadas. Se você definir explicitamente `OAUTH_ISSUER`, essa origem também precisa ser acessível. O cliente deve aceitar a conexão, o fluxo OAuth e o caminho de rede escolhido; alguns clientes exigem HTTPS mesmo em redes privadas.

Este perfil gerenciado pelo aplicativo desktop escuta apenas na interface de loopback. Um cliente MCP compatível no mesmo computador pode usar `http://localhost:6463/api/mcp`; `localhost` e `127.0.0.1` identificam o computador que inicia a conexão. Outro computador ou um agente hospedado na nuvem não pode acessar diretamente este perfil. Para acesso por LAN/VPN, use uma instalação de servidor com uma origem configurada acessível, por exemplo `http://192.168.1.50`, e permita o acesso à porta da aplicação pelo endereço de escuta, firewall e roteamento. Fora dessa rede, o cliente precisa de uma origem HTTPS acessível como `https://tickets.example.com`, ou de outro caminho de rede aceito. A instalação local não oferece automaticamente acesso pela Internet.

[Leia a orientação de acesso à rede do MCP antes de conectar um cliente remoto](/docs/minddy-mcp#network-access).

## Recuperar após uma falha {#recover}

A tela de escolha do servidor faz parte do app para desktop: ela abre sem conexão com a Internet, então você sempre pode escolher ou trocar uma instância local offline.

Se uma etapa da instalação falhar, a tela de instalação a marca e mostra a última linha impressa pelo comando. Uma etapa de ferramenta com falha também oferece **Instalar manualmente**, que abre a página de download dessa ferramenta. Corrija a causa, por exemplo aceitando os pedidos do Docker Desktop, instalando a ferramenta você mesmo ou liberando espaço em disco, e clique em **Tentar novamente**. A instalação continua na mesma pasta; ferramentas já instaladas e uma versão já baixada não são obtidas de novo. **Voltar** retorna ao campo de pasta. **Cancelar**, abaixo das etapas, interrompe uma instalação em andamento, assim como sair desta tela; fechar a janela apenas a oculta. Para ler a saída completa da etapa de preparação, execute `pnpm self-host:local -- --no-open --prepare-only` na pasta de instalação: o comando prepara o Supabase e compila o app, depois termina e deixa o Supabase em execução.

Fechar uma janela mantém o aplicativo desktop ativo; use o comando para sair do aplicativo para parar também os serviços locais. Confira Docker, CLI, espaço e outros processos na 6463.

`pnpm self-host:local` é uma alternativa de diagnóstico no terminal. Pare com Ctrl+C antes de devolver o controle ao aplicativo, que não assume processos alheios. Sair do aplicativo normalmente também para Supabase; `--keep-backend` muda isso explicitamente.

Nunca use `supabase db reset --local` para recuperar dados: ele apaga os dados de avaliação. Teste conta nova, projeto, ticket e anexo antes de confiar na instância.
