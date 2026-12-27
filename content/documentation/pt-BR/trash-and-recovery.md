---
{
  "id": "trash-and-recovery",
  "locale": "pt-BR",
  "title": "Lixeira e recuperação",
  "shareHighlights": [
    {
      "text": "Lixeira",
      "tone": "peach",
      "icon": "trash"
    }
  ],
  "summary": "Encontre um ticket, um objetivo, uma página ou um projeto excluído na lixeira do minddy, restaure-o com suas dependências e saiba quando uma exclusão é permanente.",
  "topic": "Planejar e encontrar trabalho",
  "type": "guide",
  "audiences": [
    "member",
    "owner"
  ],
  "workflows": [
    "W19"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 12,
  "sourceRevision": 11,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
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
      "components/ui/confirm-delete-dialog.tsx",
      "lib/repeat-deletions.ts",
      "app/(app)/trash/page.tsx",
      "content/knowledge/productivity.md",
      "lib/server/trash.ts",
      "components/app-sidebar.tsx"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1284: workflows in the list of recoverable items, checked against lib/server/trash.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1266: Don't ask again for 5 minutes in the confirmation of a recoverable deletion, checked against components/ui/confirm-delete-dialog.tsx, lib/repeat-deletions.ts, its call sites and messages/en.json, with a component test; no figure shows a confirmation); agent:claude-code (December UI refinements: figure reader-trash recaptured: trash rows are gray cards without a border, shown with the seeded issue as response-only data; checked against app/(app)/trash/page.tsx; text unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label and terminology correction: pt-BR labels aligned on the corrected catalog and the ticket term; no behavior change, no new captures); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1266 paragraph, written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-762 terminology edit; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "pages",
    "accounts",
    "projects"
  ],
  "aliases": [],
  "tags": [
    "Restaurar trabalho excluído"
  ],
  "figures": [
    {
      "id": "trash-and-recovery-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/reader-trash.webp",
      "alt": "Ticket AUR-20 recuperável na lixeira, com projeto, autor da exclusão e retenção restante.",
      "caption": "As ações da linha permitem restaurá-lo. Esvaziar a lixeira é uma operação permanente separada.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        938,
        526
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "trash-and-recovery-steps"
  ]
}
---

## Encontrar e restaurar um item {#trash-and-recovery}

Abra a lixeira pelo menu da conta. Ela contém trabalho excluído recuperável, incluindo tickets, objetivos, feedback, rotinas, workflows, projetos e páginas compatíveis. Confira tipo do item, momento da exclusão e retenção restante exibida antes de escolher restaurar.

Restaure primeiro o pai ou contêiner necessário quando o item depender dele. Por exemplo, restaure um banco de dados excluído antes de uma entrada excluída separadamente. Reabra o destino restaurado e inspecione conteúdo e propriedades. Itens excluídos permanecem recuperáveis por 30 dias antes de a retenção removê-los permanentemente. Somente o proprietário pode restaurar ou remover permanentemente um projeto ou uma rotina. O proprietário e os Membros podem restaurar ou remover os outros objetos compatíveis do projeto enquanto mantiverem acesso. Um Leitor não pode alterar um projeto, então os itens de um projeto que você apenas lê não aparecem na sua lixeira.

Ao excluir vários itens em sequência, marque **Não perguntar de novo por 5 minutos** na confirmação. Durante esse tempo, ou até você recarregar o minddy, os próximos itens do mesmo tipo são excluídos sem perguntar. A opção existe para um ticket, um objetivo, uma página, uma entrada de banco de dados e um feedback, que vão para a lixeira, e para uma linha ou coluna de tabela e uma coluna de banco de dados, que desfazer traz de volta. O minddy continua perguntando para uma seleção de vários itens, uma página ou entrada com subpáginas, a última linha ou coluna de uma tabela e tudo o que não pode ser recuperado.

![Ticket AUR-20 recuperável na lixeira, com projeto, autor da exclusão e retenção restante.](/documentation/pt-BR/reader-trash.webp)

## Exclusão permanente e recuperação com falha {#permanent-removal}

A remoção permanente e o esvaziamento da lixeira não podem ser desfeitos. Leia a confirmação e a quantidade de itens antes de continuar; esses controles não são formas comuns de ocultar trabalho terminado. Um item além da retenção disponível pode deixar de ser recuperável pela interface.

Se a restauração falhar, leia o erro e confira se o projeto ou pai existe e se você ainda tem acesso. Não remova permanentemente nem recrie objetos repetidamente para resolver um conflito de restauração. Exporte dados importantes antes de excluir a conta; a exclusão da conta tem consequências diferentes de colocar um objeto na lixeira recuperável.
