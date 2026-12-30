---
{
  "id": "transfer-between-instances",
  "locale": "pt-BR",
  "title": "Transferência de dados da conta",
  "shareHighlights": [
    {
      "text": "Transferência",
      "tone": "sky",
      "icon": "share"
    }
  ],
  "summary": "Mova os dados da sua conta entre instâncias do minddy: exporte um arquivo JSON privado, importe-o de forma aditiva, confira os conflitos e reconecte os serviços.",
  "topic": "Conta e aplicativos",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "A07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 12,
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
      "content/knowledge/settings-and-data.md",
      "components/settings/account-data-section.tsx",
      "lib/server/account-import.ts",
      "components/settings/account-settings-page.tsx",
      "lib/account-transfer.ts"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-1277: secrets stay out of the export, checked against lib/server/account-export.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: project workflows are exported but not brought back by import, checked against lib/account-transfer.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: the export no longer holds home briefs; checked against lib/account-data-manifest.ts; no figure affected; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label and terminology correction: pt-BR labels aligned on the corrected catalog and the ticket term; no behavior change, no new captures); agent:claude-code (MIN-762 recapture of transfer-between-instances-workflow, transfer-between-instances-export-workflow on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-762 terminology edit; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "choose-an-instance",
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Transferir dados entre instâncias"
  ],
  "figures": [
    {
      "id": "transfer-between-instances-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/transfer-between-instances-workflow.webp",
      "alt": "Configurações de transferência com botão para importar um arquivo.",
      "caption": "Escolha o JSON íntegro exportado da conta de origem; confira o resultado antes de fechar.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        146
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "transfer-between-instances-export-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/transfer-between-instances-export-workflow.webp",
      "alt": "Controle de exportação da conta.",
      "caption": "Controle de exportação da conta. O arquivo exclui chaves e tokens; a captura mostra o botão antes do download.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        146
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "transfer-between-instances-workflow",
    "transfer-between-instances-export-workflow"
  ]
}
---

## Exportar e importar {#transfer-between-instances}

Entre na instância de origem e abra a aba **Privacidade e dados** nas configurações da conta. Escolha **Baixar meus dados** e guarde o arquivo JSON de forma privada: ele contém dados da conta e dos projetos, incluindo os bytes dos arquivos. Crie sua conta na instância de destino ou entre na conta existente, confira o endereço, abra a mesma aba e escolha **Importar um arquivo de transferência**. Selecione o arquivo exportado sem modificá-lo e aguarde o resultado antes de fechar a página.

A importação acrescenta dados sem substituir os que já existem no destino. Os identificadores são mantidos quando podem ser reutilizados com segurança; os conflitos recebem novos identificadores. O resultado informa os identificadores remapeados e as associações a projetos ignoradas. Uma associação do arquivo só é mantida quando você já é membro desse projeto no destino; a importação nunca adiciona você a um projeto. Após o recarregamento da página, confira projetos, tickets, páginas e dados pessoais.

A importação restaura as configurações da sua conta, seus projetos com os tickets, páginas, objetivos, categorias, visualizações, rotinas e ciclos, seus comentários e arquivos, suas conversas, a memória e as preferências do Numo, seu caderno de tarefas, as notificações e as estatísticas, e os projetos que você tinha ocultado da barra lateral. Os projetos ocultos só voltam se existirem no destino e você puder abri-los; as demais entradas são descartadas. O arquivo também guarda dados que servem apenas para ler e conservar e que a importação não restaura: o diário do Numo e suas vigilâncias, os [workflows](/docs/workflows) dos seus projetos (compartilhe ou baixe cada um para adicioná-lo de novo no destino), suas associações a projetos (o proprietário do projeto concede o acesso de novo no destino), dispositivos push, chaves de API, aplicativos conectados, conexões e identidades Git, chaves de provedores de IA, o estado da sua assinatura e o registro de uso de IA. Seus dados de login e seu e-mail ficam com a conta de destino.

![Configurações de transferência com botão para importar um arquivo.](/documentation/pt-BR/transfer-between-instances-workflow.webp)

## Reconectar serviços {#exclusions}

Senhas, chaves de API, tokens OAuth, credenciais de repositórios, [segredos](/docs/secrets) dos projetos e assinaturas não são transferidos. Configure e autorize novamente os serviços necessários no destino; um projeto exportado não comprova que o acesso ao provedor funciona. Examine os recursos de arquivo e sua disponibilidade, sem tratar o JSON como um backup operacional do banco de dados e dos bytes do Storage. Uma exportação criada pela v0.11.0 ou anterior pode conter visualizações salvas da paleta de comandos e conversas do agente de código; esta release não tem mais esses recursos e as ignora na importação. O leia-me no início do arquivo informa, para cada seção, se a importação a restaura.

Mantenha a instância de origem até verificar o trabalho transferido. Se a importação falhar, guarde a mensagem de erro e confira o estado do destino antes de repetir a operação. Exclua ou proteja os arquivos de transferência quando não forem mais necessários; nunca os anexe a um relato público de erro.

![Controle de exportação da conta.](/documentation/pt-BR/transfer-between-instances-export-workflow.webp)

O resultado permanece aberto até você selecionar Recarregar a conta ou fechar a janela. Ambas as ações recarregam a conta depois que você conferir as contagens.
