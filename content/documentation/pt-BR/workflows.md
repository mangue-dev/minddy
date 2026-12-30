---
{
  "id": "workflows",
  "locale": "pt-BR",
  "title": "Workflows",
  "summary": "Faça seu agente de código seguir um método até um resultado: escolha um workflow, leia o cartão de resultado, escreva os seus, compartilhe, importe ou programe.",
  "topic": "Numo e integrações",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 3,
  "sourceRevision": 3,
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
      "components/workflows/workflow-collection.tsx",
      "components/workflows/workflow-dialog.tsx",
      "components/workflows/result-card.tsx",
      "components/workflows/workflow-share.tsx",
      "components/workflows/import-workflow-dialog.tsx",
      "components/workflows/routine-workflow.tsx",
      "lib/workflows/result-actions.ts",
      "lib/workflows/instructions.ts",
      "lib/server/project-workflows.ts",
      "lib/server/workflow-import.ts",
      "lib/server/workflow-shares.ts",
      "lib/server/routine-workflows.ts"
    ]
  },
  "review": {
    "revision": 3,
    "fact": "agent:claude-code (MIN-1423: the Convert skills workflow, checked against lib/workflows/instructions.ts, lib/workflows/catalog.ts and lib/server/project-workflows.ts; covered by tests, a full conversion with a code agent not walked through; collection figure recaptured on 2026-12-30 from a local build against the preview demo account and inspected, result card kept; agent review, not human acceptance); agent:claude-code (MIN-1377: workflows offered on the Routines page, checked against components/routines/routines-home.tsx; covered by tests, not walked through in a browser; figures unaffected, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: new article, checked against the listed evidence and walked through on a local build against the preview database: use, result cards, creation by Claude Code, undo, share, import, revocation, routine and its new version; both figures captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (pt-BR MIN-1423 row and section self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1377 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1284 article written with the locale glossary and register, UI labels taken from messages/pt-BR.json; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "code-agent",
    "scheduled-routines",
    "repository-skills"
  ],
  "aliases": [],
  "tags": [
    "Seguir um método com o agente de código"
  ],
  "figures": [
    {
      "id": "workflows-collection",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/workflows-collection.webp",
      "alt": "Coleção de workflows do projeto Aurora: primeiro o dele, depois os dez fornecidos pelo minddy.",
      "caption": "A coleção, com dados de exemplo.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        937
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "workflows-result",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/workflows-result.webp",
      "alt": "Cartão de resultado de um workflow: uma opinião, dois argumentos a favor, um contra, uma proposta e os botões para criar um ticket ou salvar uma página.",
      "caption": "Um cartão de resultado, com dados de exemplo.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-27",
      "viewport": [
        948,
        435
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "workflows-collection",
    "workflows-result"
  ]
}
---

Um workflow é um método que o [agente de código](/docs/code-agent) segue com você, etapa por etapa, até um resultado: uma opinião sobre uma ideia, um relatório de segurança, um pull request. O minddy fornece dez, e cada projeto pode ter os seus. O agente é executado como em qualquer outra conversa, no seu computador e com a sua própria assinatura.

## Usar um workflow {#workflows}

Na página **Agentes**, abra **Workflows** no topo da barra lateral, acima das suas conversas. Os workflows do projeto vêm primeiro, depois os fornecidos pelo minddy. Você pode filtrá-los por **Pensar**, **Verificar**, **Melhorar** e **Entender**.

Um cartão abre a janela do workflow: as etapas, o que você recebe e se ele altera o código. Escolha **Usar** para anexá-lo à sua mensagem, escreva o que o agente deve olhar e envie. A mensagem pode ficar vazia se o workflow for suficiente. Em uma conversa já iniciada, digite `/` e escolha o workflow.

O minddy fornece estes workflows:

| Workflow | O que o agente faz | Altera o código |
| --- | --- | --- |
| **Questionar uma ideia** | Lê o projeto, faz até três perguntas, defende a posição contrária e conclui: seguir em frente, reduzir ou desistir. | Não |
| **Revisão de segurança** | Procura falhas, tenta refutar cada uma e corrige aquelas cuja correção é segura. | Sim |
| **Revisão da interface** | Encontra o que atrapalha em uma tela e corrige. | Sim |
| **Tentar quebrar** | Testa os casos que ninguém previu e relata os bugs que conseguiu reproduzir. | Não |
| **Explorar uma reformulação** | Compara várias abordagens antes de mexer no código. | Não |
| **Explicar o projeto** | Conta a quem acabou de chegar como o código está organizado. | Não |
| **Encontrar lentidões** | Primeiro mede, depois corrige o que custa mais e mede de novo. | Sim |
| **Testar o que importa** | Adiciona testes das partes mais arriscadas e verifica que cada um detecta uma falha. | Sim |
| **Revisar os textos** | Deixa os textos da interface mais claros e mais curtos, em todos os idiomas do projeto. | Sim |
| **Converter skills** | Transforma em workflows as skills dos seus repositórios que você escolher. | Não |

Um workflow que altera o código entrega o trabalho em um pull request.

![Coleção de workflows do projeto Aurora: primeiro o dele, depois os dez fornecidos pelo minddy.](/documentation/pt-BR/workflows-collection.webp)

## Ler o resultado {#workflow-result}

A conversa termina com um cartão de resultado: uma frase com a conclusão e, depois, o que a sustenta, como argumentos, achados, opções para comparar ou medições. Os tickets, as páginas e os pull requests que o agente criou ou alterou aparecem nele com o estado atual.

Os botões abaixo do cartão dependem do que ainda falta fazer. **Criar o ticket** e **Salvar como página** guardam o resultado no projeto, **Revisar o pull request** abre as alterações propostas e **Repetir todo mês** transforma em rotina um workflow que vale a pena repetir. Você pode continuar escrevendo ao agente depois do cartão.

![Cartão de resultado de um workflow: uma opinião, dois argumentos a favor, um contra, uma proposta e os botões para criar um ticket ou salvar uma página.](/documentation/pt-BR/workflows-result.webp)

## Criar ou alterar um workflow {#create-workflow}

O proprietário e os membros do projeto podem escrever os workflows dele; os leitores só podem usá-los. Escolha **Novo workflow** na coleção e descreva o método com as suas palavras. O agente olha o projeto, pergunta o que falta e salva o workflow. Não há formulário para preencher. Você também pode pedir um workflow em qualquer conversa com um agente conectado ao [servidor MCP do minddy](/docs/minddy-mcp), sem abrir a coleção.

Para alterar um, abra a janela dele, escolha **Editar** no menu **…** e diga o que deve ser diferente. O cartão de resultado lista o que o agente adicionou, alterou ou removeu. **Desfazer as alterações** traz de volta a versão anterior, desde que ninguém tenha alterado o workflow depois. **Experimentar** inicia uma conversa com ele. Os workflows fornecidos pelo minddy não podem ser alterados.

Um workflow pode citar os arquivos e os comandos do projeto. Não coloque segredos nele: todos os membros podem lê-lo, e ele pode ser compartilhado.

## Converter as skills dos seus repositórios {#convert-skills}

Se os seus repositórios já têm [skills](/docs/repository-skills), use **Converter skills**. O agente pergunta quais projetos incluir, lê as skills deles e recomenda as que vale a pena converter. Depois da sua escolha, ele reescreve cada uma como workflow no projeto do repositório dela. Para isso, você precisa ser proprietário ou membro desse projeto.

Regras que um agente precisa aplicar durante outro trabalho, como convenções de código, ficam melhor em uma skill. As skills continuam iguais no repositório, e mudanças feitas nelas depois não chegam ao workflow. Use **Converter skills** de novo para atualizá-lo.

## Compartilhar e importar um workflow {#share-workflow}

Na janela de um workflow do projeto, escolha **Compartilhar** e depois **Criar um link**. Qualquer pessoa com o link pode ler o método inteiro e o seu nome, sem conta no minddy, e adicionar uma cópia ao próprio projeto. Suas conversas, seus resultados e o nome do projeto não são exibidos. **Desativar o link** fecha a página de vez; as cópias já feitas ficam onde estão. **Baixar o arquivo** entrega o mesmo método em um `SKILL.md`, o formato das [skills do repositório](/docs/repository-skills).

Para importar um, escolha **Importar** na coleção e cole um link do minddy ou o endereço de um `SKILL.md` em um repositório público do GitHub, ou solte o arquivo. Escolha o projeto e depois **Ver o workflow**. O minddy mostra o texto completo em **O que o agente vai seguir** e as skills que ele cita e que o repositório do projeto não tem. Nada é adicionado até você confirmar.

Um workflow importado dá instruções a um agente que age no seu computador, com as permissões que você concede. Leia o texto completo antes de adicioná-lo e importe apenas de pessoas em quem confia. A cópia pertence ao seu projeto: alterações posteriores no original não chegam a ela.

## Seguir um workflow em uma rotina {#workflow-routine}

O proprietário de um projeto pode fazer um workflow ser seguido em horários definidos: abra o menu ao lado de **Usar** e escolha **Transformar em rotina**. O resto é configurado como qualquer [rotina que executa um agente de código](/docs/scheduled-routines#code-agent-routines). Os workflows que vale a pena repetir também aparecem na página **Rotinas** do projeto, em **Workflows**.

Ninguém está lá para responder durante uma execução, então o agente nunca faz perguntas: escolhe a opção mais prudente e anota no cartão o que falta você decidir.

Uma rotina mantém a própria cópia de um workflow do projeto. Quando alguém altera o workflow, a página da rotina mostra **Uma nova versão aguarda sua aprovação**, e as execuções continuam com a cópia até o proprietário escolher **Revisar** e depois **Usar esta versão**. Os workflows fornecidos pelo minddy são sempre seguidos na versão atual.

## Excluir um workflow {#delete-workflow}

Na janela de um workflow do projeto, abra o menu **…** e escolha **Excluir**. O workflow vai para a [lixeira](/docs/trash-and-recovery) e o link dele deixa de funcionar. As rotinas que o seguem continuam com a cópia delas.
