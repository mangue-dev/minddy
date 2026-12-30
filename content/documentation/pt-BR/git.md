---
{
  "id": "git",
  "locale": "pt-BR",
  "title": "Repositórios Git e sincronização de issues",
  "shareHighlights": [
    {
      "text": "Git",
      "tone": "sky",
      "icon": "git"
    },
    {
      "text": "issues",
      "tone": "butter",
      "icon": "issue"
    }
  ],
  "summary": "Conecte uma conta Git pessoal ao minddy, deixe o proprietário do projeto vincular um repositório e sincronize suas issues com o provedor Git.",
  "topic": "Numo e integrações",
  "type": "guide",
  "audiences": [
    "owner",
    "member",
    "integrator"
  ],
  "workflows": [
    "N10",
    "N11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 12,
  "sourceRevision": 11,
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
      "components/settings/pr-security-setting.tsx",
      "lib/server/git/project-repository.ts",
      "content/knowledge/integrations.md",
      "components/settings/account-git-connections-section.tsx",
      "components/settings/project-git-section.tsx",
      "components/pull-requests/pull-requests-home.tsx",
      "components/git/git-connect-wizard.tsx",
      "docs/managed-forge-relay-plan.md",
      "docs/github-issue-sync.md"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1337: a project links several repositories, each with its own synchronization and unlink button; checked against components/settings/project-git-section.tsx and components/git/git-connect-wizard.tsx; covered by tests; forge-issue-sync-workflow recaptured on 2026-12-30 from a local candidate with response-only demonstration data and inspected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan and its switch in the Git tab; checked against components/settings/pr-security-setting.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1309: linking a repository through Numo or an agent, checked against lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1106: connecting a GitHub App installation now requires admin access to one of its repositories, added to #recovery, checked against lib/server/git/github-user-auth.ts githubUserCanAccessInstallation and its tests; not exercised against GitHub; no figure affected); agent:claude-code (MIN-1091: paragraph on linking a repository from Code review added to #git-accounts-and-repositories and the link steps of the project settings updated for the shared wizard, written from components/pull-requests/pull-requests-home.tsx and components/git/git-connect-wizard.tsx; quoted labels checked against messages/*.json; covered by tests, no browser walkthrough; no figure affected; rest of the article unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label and terminology correction: pt-BR labels aligned on the corrected catalog and the ticket term; no behavior change, no new captures); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1337 passages written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1091 paragraph translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-762 terminology edit; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "api-and-webhooks",
    "repository-skills",
    "code-work"
  ],
  "aliases": [
    "git-accounts-and-repositories",
    "integrations",
    "forge-issue-sync"
  ],
  "tags": [
    "Conectar Git e vincular um repositório ao projeto",
    "Sincronizar issues da plataforma Git",
    "Sincronizar tickets da plataforma Git"
  ],
  "figures": [
    {
      "id": "git-accounts-and-repositories-workflow",
      "kind": "diagram",
      "src": "/documentation/pt-BR/git-connection-flow.svg",
      "alt": "Conectar a conta pessoal e vincular um repositório ao projeto são etapas distintas.",
      "caption": "Autorize primeiro a conta e depois vincule um repositório como proprietário do projeto.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-10-09",
      "viewport": [
        720,
        580
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Conectar uma conta e vincular um repositório",
        "items": [
          {
            "title": "Conta pessoal do Git",
            "detail": "Autorize o GitHub ou o GitLab para os repositórios de que você precisa."
          },
          {
            "title": "Proprietário do projeto",
            "detail": "Escolha um repositório disponível nas configurações de Git do projeto."
          },
          {
            "title": "Repositório vinculado",
            "detail": "Aurora → aurora/web. A sincronização de tickets é uma escolha separada."
          }
        ]
      }
    },
    {
      "id": "forge-issue-sync-mapping",
      "kind": "diagram",
      "src": "/documentation/pt-BR/forge-issue-sync-mapping.svg",
      "alt": "Fluxo de sincronização do GitHub com configuração, verificação de eventos, importação e estados.",
      "caption": "Eventos do GitHub preservam alterações recentes e evitam entregas duplicadas. O mapeamento do GitLab exige verificação separada.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        720
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "title": "Sincronização de issues do GitHub",
        "items": [
          {
            "title": "Configuração do proprietário",
            "detail": "Vincular repositório, conceder leitura/escrita de Issues e ativar a sincronização."
          },
          {
            "title": "Eventos recebidos",
            "detail": "Deduplicar IDs de entrega; dados mais antigos não sobrescrevem alterações locais mais recentes."
          },
          {
            "title": "Importação e mapeamento",
            "detail": "Tickets importados entram na triagem. Título/corpo viram título/descrição; rótulos fornecem categorias, prioridade e esforço reconhecidos."
          },
          {
            "title": "Sincronização de estado",
            "detail": "Estados aberto/fechado são espelhados nos dois sentidos. Comparar horários quando alterações concorrem."
          }
        ],
        "note": "Comentários mantêm a identidade remota sem duplicação. O mapeamento do GitLab pode ser diferente."
      }
    },
    {
      "id": "forge-issue-sync-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/forge-issue-sync-workflow.webp",
      "alt": "Repositório de demonstração do GitHub vinculado, com a sincronização de issues desativada e a busca de riscos de segurança nos pull requests ativada.",
      "caption": "O repositório de demonstração está vinculado ao GitHub. A sincronização de issues continua desativada; confira o escopo e o backlog existente antes de ativá-la. Esta captura não comprova uma importação sincronizada.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        288
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "git-accounts-and-repositories-workflow",
    "forge-issue-sync-workflow",
    "forge-issue-sync-mapping"
  ]
}
---

A conexão Git pessoal autoriza o acesso ao provedor; o vínculo dos repositórios e a sincronização de issues são configurações do projeto. O proprietário as configura para GitHub.com ou GitLab.com. Confira separadamente acesso, direção da sincronização e conflitos.

## Conectar Git e vincular um repositório ao projeto {#git-accounts-and-repositories}

Conecte GitHub ou GitLab nas configurações Git da conta e conclua a autorização pelo navegador. Conceda somente repositórios necessários. No desktop retorne ao app depois. A conexão pode ser reutilizada em projetos, sem vincular todos os repositórios automaticamente.

O proprietário abre Git nas configurações do projeto e seleciona **Vincular um repositório**: escolha GitHub ou GitLab, depois um repositório disponível, e confirme com **Vincular repositório**. Confira provedor, nome completo e conta que atuará. Só o proprietário pode vincular ou desvincular um repositório. O vínculo permite o contexto do repositório, o acompanhamento de pull requests e as skills do repositório; a sincronização de issues é um botão separado. A partir daí, os pull requests também são [analisados em busca de riscos de segurança](/docs/code-work#security-scan); **Procurar riscos de segurança nos pull requests**, na mesma aba, desativa essa análise para todos os repositórios do projeto.

Um projeto pode vincular vários repositórios, do GitHub e do GitLab ao mesmo tempo. Selecione **Vincular um repositório** de novo para adicionar outro: a lista marca com **Vinculado** os que já estão vinculados. Cada repositório mantém sua própria sincronização de issues e seu próprio botão **Desvincular**, e desvincular um deixa os outros no lugar. **Revisão de código** reúne os pull requests de todos eles, e o Numo lê as skills de todos.

O proprietário também pode vincular um repositório em **Revisão de código**: enquanto nenhum pull request estiver aberto ali, **Vincular um repositório** abre as mesmas etapas, começando pela escolha de um dos projetos dele. Escolha o projeto, o provedor e depois o repositório. Uma primeira conexão com o GitHub ou o GitLab continua passando pela autorização do provedor e volta para as configurações de Git do projeto.

Depois de conectar uma conta, você também pode pedir ao Numo, ou a um agente conectado ao [MCP do minddy](/docs/minddy-mcp), que vincule ou desvincule os repositórios de um projeto que pertence a você. Eles escolhem entre os repositórios a que as suas contas conectadas dão acesso e não podem conectar uma conta por você.

![Conectar a conta pessoal e vincular um repositório ao projeto são etapas distintas.](/documentation/pt-BR/git-connection-flow.svg)

### Repositório ausente ou acesso expirado {#recovery}

Se a lista estiver vazia, confira permissões e autorização da organização ou repositório. Reconecte contas expiradas em vez de colar tokens no texto dos tickets. Desvincular exige o proprietário; leia a confirmação. Para conectar uma instalação do app do GitHub à sua conta, você precisa ter acesso de administrador a pelo menos um dos repositórios dela; caso contrário, peça a quem a instalou para conectá-la.

Self-hosted pode usar um relay gerenciado configurado ou apps próprios do operador. A conexão com o relay é explícita e não torna a plataforma Git local. Disponibilidade depende da configuração. Confira a política do operador antes de autorizar.


## Sincronizar issues da plataforma Git {#forge-issue-sync}

Como proprietário, abra Git após vincular o repositório. Quando o projeto vincula vários repositórios, cada um tem seu próprio botão. Ative a sincronização de issues somente com as permissões de escrita necessárias. As issues importadas chegam à triagem como tickets. Confira a carga inicial informada e o título, a descrição e o status de uma issue remota conhecida.

Aberto e fechado são espelhados nos dois sentidos. No GitHub, título e corpo viram título e descrição; labels fornecem categorias e prioridade ou esforço reconhecidos; usa-se o primeiro responsável vinculado e a data do milestone como prazo. Comentários preservam autor, identidade, URL e datas remotos. Bloqueios exigem que as duas issues estejam no mesmo projeto importado. URLs de anexos permanecem; bytes e campos GitHub Projects não têm equivalente nativo.

### Permissões, conflitos e desativação {#forge-issue-sync-recovery}

A GitHub App exige leitura/escrita de Issues e assinaturas Issues, Issue comments e Issue dependencies. Instalações existentes precisam aceitar permissões novas. Esses mapeamentos não garantem todos os campos GitLab.

Eventos GitHub antigos com data não substituem alterações locais recentes. Identidades de entrega e comentário evitam duplicações. Compare datas e consulte eventos do provedor e logs do operador se faltar carga inicial. Desative no mesmo controle exclusivo do proprietário; examine o trabalho já importado separadamente.

![Fluxo de sincronização do GitHub com configuração, verificação de eventos, importação e estados.](/documentation/pt-BR/forge-issue-sync-mapping.svg)

![Repositório de demonstração do GitHub vinculado, com a sincronização de issues desativada e a busca de riscos de segurança nos pull requests ativada.](/documentation/pt-BR/forge-issue-sync-workflow.webp)
