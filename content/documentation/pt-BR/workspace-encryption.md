---
{
  "id": "workspace-encryption",
  "locale": "pt-BR",
  "title": "Criptografia do espaço de trabalho",
  "shareHighlights": [
    {
      "text": "Criptografia",
      "tone": "sage",
      "icon": "lock"
    }
  ],
  "summary": "Escolha a configuração de criptografia em repouso de uma instância auto-hospedada do minddy, trate os dados existentes e preserve as chaves para recuperar o conteúdo.",
  "topic": "Operar uma instância",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H10"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 10,
  "sourceRevision": 10,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-30",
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
      "scripts/self-hosting-encryption.mjs",
      "lib/server/encryption/data-policy.json",
      "desktop/src/local-installer.ts"
    ]
  },
  "review": {
    "revision": 10,
    "fact": "agent:claude-code (MIN-1277: project secrets are encrypted whatever the setting, checked against lib/server/project-secret-content.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the local paragraph now distinguishes the desktop app's built-in installer, which keeps the default, from a clone you prepare yourself; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "encryption-and-data-boundaries",
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Configurar criptografia e preservar chaves"
  ],
  "figures": [
    {
      "id": "workspace-encryption-flow",
      "kind": "diagram",
      "src": "/documentation/pt-BR/workspace-encryption-flow.svg",
      "alt": "Diagrama: Raiz dedicada fora de PostgreSQL. Chaves projeto, usuário e sistema empacotadas. Decifragem autorizada no servidor. Restaurar banco + Storage + mesmas chaves.",
      "caption": "Guarde as chaves raiz fora do banco de dados e restaure dados e arquivos com as chaves correspondentes.",
      "revision": 10,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Raiz dedicada fora de PostgreSQL"
          },
          {
            "title": "Chaves projeto, usuário e sistema empacotadas"
          },
          {
            "title": "Decifragem autorizada no servidor"
          },
          {
            "title": "Restaurar banco + Storage + mesmas chaves"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "workspace-encryption-flow"
  ]
}
---

## Configurar criptografia e preservar chaves {#workspace-encryption}

As opções `--encryption` do instalador e do bootstrap descritas aqui acompanham as ferramentas desta versão. O instalador e o bootstrap da v0.11.0 não as aceitam.

O runtime dessa versão reconhece `MINDDY_CONTENT_ENCRYPTION_ENABLED`; o serviço Compose de referência carrega o arquivo protegido por meio de `env_file`. Uma alteração explícita da flag exige, portanto, recriar o serviço da aplicação com o mesmo ambiente e verificar o esquema e o comportamento real. Uma chave `MINDDY_DATA_ROOT_KEY` gerada não comprova que o conteúdo do espaço está criptografado. Use ferramentas e configuração correspondentes, verificadas explicitamente para a versão escolhida, antes de receber usuários ou alterar uma instância existente.

Instalações locais e de servidor novas ativam criptografia por padrão e geram uma `MINDDY_DATA_ROOT_KEY` dedicada. Um servidor novo pode escolher `--encryption enabled` ou `--encryption disabled`. Ambas as escolhas preservam a criptografia de credenciais e geram uma raiz independente: a opção se refere ao conteúdo. O instalador local integrado ao aplicativo desktop mantém o padrão. Para um clone que você mesmo prepara, registre a configuração escolhida com o comando abaixo antes de abrir o clone no aplicativo. A raiz aleatória de 32 bytes é representada por exatamente 64 caracteres hexadecimais e fica fora do PostgreSQL.

```bash
pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled
```


![Diagrama: Raiz dedicada fora de PostgreSQL. Chaves projeto, usuário e sistema empacotadas. Decifragem autorizada no servidor. Restaurar banco + Storage + mesmas chaves.](/documentation/pt-BR/workspace-encryption-flow.svg)

## Tratar dados existentes e repetições {#existing-data}

Uma configuração existente sem a flag permanece desativada até uma escolha deliberada. Repetir o instalador preserva flag e raiz; uma escolha contraditória é recusada. Não gere outra chave para reparar uma instância cifrada: recupere a original. Aplique o esquema e a verificação antes de importar dados. A manutenção em lotes converte conteúdos históricos e gira as chaves; a flag não comprova conversão de todas as cópias. Desativá-la não decifra os dados nem permite novas gravações em texto aberto nos escopos protegidos.

Os [segredos](/docs/secrets#secret-protection) de um projeto são sempre criptografados, mesmo com a criptografia de conteúdo desativada: sem `MINDDY_DATA_ROOT_KEY`, uma instância não pode guardar nenhum, e perder a chave os torna ilegíveis.

## Preservar a recuperação {#recovery}

O servidor decifra para usuários e IA autorizados: é proteção em repouso, sem excluir o operador por criptografia ponta a ponta. Email de login e metadados continuam legíveis; exportações e provedores exigem proteção própria. Preserve as raízes atuais e históricas necessárias aos backups. Cifre e limite o acesso às cópias com ambiente e dados. Teste a restauração de banco e Storage com as chaves correspondentes. Trocar a raiz exige reencapsular chaves offline com as aplicações paradas; apenas substituí-la torna os dados ilegíveis.
