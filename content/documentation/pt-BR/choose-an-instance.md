---
{
  "id": "choose-an-instance",
  "locale": "pt-BR",
  "title": "Instâncias Cloud e auto-hospedadas",
  "shareHighlights": [
    {
      "text": "Cloud",
      "tone": "sky",
      "icon": "cloud"
    },
    {
      "text": "auto-hospedadas",
      "tone": "sage",
      "icon": "server"
    }
  ],
  "summary": "Compare o minddy Cloud e o minddy auto-hospedado: quem opera o serviço, para onde vão seus dados, quanto custa cada opção e quais provedores opcionais você configura.",
  "topic": "Primeiros passos",
  "type": "explanation",
  "audiences": [
    "member",
    "operator"
  ],
  "workflows": [
    "S07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-13",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "Cloud",
      "self-hosted"
    ],
    "evidence": [
      "docs/editions.md",
      "content/knowledge/open-source.md",
      "docs/self-hosting-distribution.md",
      "app/(marketing)/self-hosting/install/page.tsx",
      "lib/public-routes.ts",
      "desktop/src/local-installer.ts",
      "desktop/src/local-account.ts",
      "lib/managed-services.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the account paragraph and the next step now point local instances to the desktop app's built-in installer; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: #services sentence on AI for a self-hosted instance (personal keys or the instance AI), replacing the stale local AI endpoints claim, source audit against lib/managed-services.ts; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "installation",
    "transfer-between-instances",
    "architecture-and-data-flows",
    "first-project"
  ],
  "aliases": [
    "open-source"
  ],
  "tags": [
    "Escolher o Cloud ou sua própria instância"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Escolher um modelo de operação {#choose-an-instance}

O minddy Cloud e o minddy auto-hospedado executam o mesmo núcleo público. Escolha o Cloud se quiser que o minddy opere a aplicação, o banco de dados, o Storage e o agendador. Escolha a hospedagem própria se precisar controlar o local de hospedagem, os provedores ou o calendário de atualizações e puder operar esses serviços.

Uma conta Cloud pertence ao Cloud. Em uma instância auto-hospedada, crie uma conta nessa instância; uma conta do minddy Cloud não é necessária. Uma instância local instalada pelo aplicativo desktop cria essa conta para você. Confira o endereço antes de entrar ou convidar alguém. Duas instâncias do minddy não compartilham contas nem credenciais automaticamente.


## Responsabilidades e custos {#responsibilities}

| Responsabilidade | Cloud | Hospedagem própria |
| --- | --- | --- |
| Infraestrutura, atualizações e incidentes | O minddy opera o serviço. | Você mantém os servidores, TLS, monitoramento e atualizações de versões. |
| Backups e recuperação | O minddy opera o serviço Cloud. | Você preserva os dados do banco, os arquivos do Storage, a configuração e as chaves de criptografia, e testa restaurações. |
| Contas de provedores | O minddy mantém as contas dos serviços que opera. | Você escolhe e paga a infraestrutura e os provedores opcionais. |
| Suporte | Aplicam-se os termos de suporte do Cloud. | As ferramentas de versão e a ajuda da comunidade, conforme disponibilidade, cobrem defeitos reproduzíveis do núcleo; não há SLA incluído para operar sua infraestrutura. |

Por exemplo, uma equipe sem capacidade para operar bancos de dados pode usar o Cloud. Um operador com requisitos de residência dos dados pode escolher a hospedagem própria e revisar os destinos de cada provedor habilitado. Hospedar a aplicação não torna local um provedor externo de IA, e-mail ou Git.

## Serviços necessários e opcionais {#services}

Uma instalação compatível precisa da aplicação e do Supabase com PostgreSQL, Auth, Storage e Realtime. Apenas PostgreSQL não é suficiente. Use uma versão com tag e sua matriz de compatibilidade. Variantes derivadas do Supabase sem versão fixada e adaptadores autogerenciados para GitHub Enterprise ou GitLab estão fora do contrato suportado.

IA, e-mail, Git, notificações push e análise de uso dependem da configuração. A hospedagem própria não exige Stripe, PostHog, uma chave de IA gerenciada pelo minddy nem uma conta Cloud. A configuração opcional ausente é informada, sem substituição silenciosa por um provedor. Em uma instância auto-hospedada, cada pessoa adiciona a própria chave de provedor de IA, cobrada por esse provedor, a menos que o administrador compartilhe uma chave do OpenRouter com todas as contas como a [IA da instância](/pt-br/documentacao/instance-configuration#instance-ai). O minddy Cloud inclui a IA nos seus planos.

Revise as permissões e os termos sobre dados antes de habilitar uma integração. As conexões Git podem usar o relay gerenciado para forjas quando você inicia explicitamente a integração; aplicativos próprios do provedor e a desativação do relay também estão disponíveis. A hospedagem própria não é uma categoria reduzida das funções do núcleo.

## Fonte e próximo passo {#next-step}

O repositório oficial é [`mangue-dev/minddy`](https://github.com/mangue-dev/minddy), sob GNU AGPL v3.0 exclusivamente. Respeite a licença e a política de nomes em instalações modificadas ou hospedadas. Para executar o minddy no seu próprio computador, use o aplicativo desktop: **Auto-hospedar o minddy** › **Instalar neste computador** instala e inicia uma [instância local](/pt-br/documentacao/install-locally#install-locally) para você. Para um servidor, comece pelo [assistente de hospedagem própria passo a passo](/pt-br/auto-hospedagem/instalar). Consulte a [referência de instalação](/pt-br/documentacao/installation) para detalhes técnicos e verificações adicionais. Antes de transferir trabalho existente, consulte o guia de transferência entre instâncias: credenciais e assinaturas não são transferidas com os dados da conta.
