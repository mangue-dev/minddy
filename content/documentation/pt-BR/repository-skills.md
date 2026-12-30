---
{
  "id": "repository-skills",
  "locale": "pt-BR",
  "title": "Skills do repositório",
  "shareHighlights": [
    {
      "text": "Skills",
      "tone": "peach",
      "icon": "code"
    }
  ],
  "summary": "Publique instruções reutilizáveis como arquivos SKILL.md no repositório vinculado e selecione até cinco skills para o Numo em uma conversa ou em uma rotina.",
  "topic": "Numo e integrações",
  "type": "guide",
  "audiences": [
    "member",
    "integrator"
  ],
  "workflows": [
    "N07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 11,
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
      "content/knowledge/repository-skills.md",
      "components/assistant/skill-preview-dialog.tsx",
      "lib/workflows/schema.ts"
    ]
  },
  "review": {
    "revision": 11,
    "fact": "agent:claude-code (MIN-1337: skills of every linked repository, the first linked one wins on the same path; checked against lib/server/repository-skills.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1423: pointer to the Convert skills workflow, checked against lib/workflows/instructions.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: how a workflow differs from a skill, checked against lib/workflows/schema.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1423 sentence self-written with the catalog label; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "scheduled-routines",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Usar skills do repositório"
  ],
  "figures": [
    {
      "id": "repository-skills-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/repository-skills-workflow.webp",
      "alt": "Prévia de uma skill do repositório com nome estável, caminho e instruções completas.",
      "caption": "Leia a skill antes de anexá-la a uma mensagem. Esta skill real de demonstração solicita `npm test` e proíbe a mesclagem do pull request; a prévia não executa nenhuma dessas ações.",
      "revision": 11,
      "reviewed": true,
      "capturedAt": "2026-10-22",
      "viewport": [
        916,
        868
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "repository-skills-workflow"
  ]
}
---

## Disponibilizar a skill {#repository-skills}

O Numo lê `SKILL.md` nas subpastas de `.agents/skills`, `.claude/skills`, `.github/skills`, `.cursor/skills`, `.codex/skills` e `.gemini/skills`, nessa ordem de prioridade. Nome e descrição do frontmatter identificam a skill; scripts e referências podem ficar ao lado.

Faça commit e push dos arquivos no branch padrão do repositório GitHub ou GitLab vinculado; o Numo lê as skills desse branch. Quando o projeto vincula vários repositórios, o Numo lê as skills de cada um, no branch padrão dele; se dois têm uma skill no mesmo caminho, vale a do primeiro repositório vinculado. Arquivos que existem só no seu computador ou em outro branch não estão disponíveis. A lista atualiza ao abrir a conversa ou mudar seu projeto.

## Selecionar e conferir {#selection}

Use `/`, `@` ou o menu `+` e leia a prévia antes de enviar. Selecione até cinco skills; os selos verdes mostram a seleção. `@` lista as skills em **Skills**, entre o que você pode mencionar, enquanto `/` lista apenas skills. Na instrução de uma rotina, digite `@` e escolha uma skill em **Skills**: ela continua uma menção de skill na instrução, e o Numo a lê pelo nome. `/` abre o menu de blocos do editor. Uma skill pode ser mencionada em qualquer texto do seu projeto, como a descrição de um ticket ou uma página, e em nenhum outro lugar.

A seleção vale para esse turno do usuário. Em rotinas vale para cada execução. Skills são arquivos do repositório, não instalações globais da conta, e não substituem instruções de sistema ou segurança. Para criar ou editar uma, altere os arquivos do repositório você mesmo ou com seu próprio agente de código. Faça push antes de selecionar a nova versão.

Um [workflow](/docs/workflows) é outra coisa: um método com um resultado esperado, guardado no minddy e seguido pelo agente de código. Ele pode citar skills do repositório. O workflow **Converter skills** cria um a partir de uma skill existente.

![Prévia de uma skill do repositório com nome estável, caminho e instruções completas.](/documentation/pt-BR/repository-skills-workflow.webp)
