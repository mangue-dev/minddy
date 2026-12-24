---
{
  "id": "objectives",
  "locale": "pt-BR",
  "title": "Objetivos",
  "shareHighlights": [
    {
      "text": "Objetivos",
      "tone": "lavender",
      "icon": "objective"
    }
  ],
  "summary": "Agrupe os tickets de um projeto do minddy em torno de um resultado com um objetivo, leia o progresso, as dependências e o ritmo e vincule-o ao feedback.",
  "topic": "Projetos e tickets",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W10",
    "W11"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 28,
  "sourceRevision": 28,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-22",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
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
      "content/knowledge/core-tracker.md",
      "components/objective-dialog.tsx",
      "components/objective-creation-properties.tsx",
      "lib/creation-properties.ts",
      "components/objective-field-shortcuts.ts",
      "components/objective-detail.tsx",
      "components/objective-relations-section.tsx",
      "components/objective-momentum.tsx",
      "lib/relation-constants.ts",
      "lib/server/issue-relations.ts",
      "lib/objective-momentum.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/editor/rich-editor.tsx",
      "components/editor/document-editor.tsx",
      "components/editor/comment-editor.tsx",
      "lib/server/description-collaboration.ts",
      "lib/use-description-collaboration.ts",
      "docs/document-collaboration.md",
      "components/creation-project-select.tsx",
      "lib/use-resource-mentions.ts",
      "lib/keyboard/shortcuts.ts",
      "lib/objective-order.ts",
      "components/objective-label.tsx",
      "components/editor/mobile-editor-toolbar.tsx",
      "lib/palette-picker.ts",
      "components/palette-picker-rows.tsx",
      "app/(app)/projects/[id]/page.tsx",
      "components/objectives/objectives-page.tsx",
      "components/app-sidebar.tsx",
      "lib/objective-forecast.ts",
      "lib/server/objective-forecast.ts",
      "app/api/objectives/[id]/forecast/route.ts",
      "lib/server/smart-fill-objective.ts",
      "lib/server/smart-assign-objective.ts",
      "lib/server/objectives.ts",
      "lib/smart-assign-config.ts",
      "components/settings/account-smart-fill-section.tsx",
      "lib/smart-fill.ts",
      "lib/server/assistant/execute-tool.ts"
    ]
  },
  "review": {
    "revision": 28,
    "fact": "agent:claude-code (MIN-1250: the new-objective form shows set properties as pills, with an Add property menu and a Smart Fill switch; checked against components/objective-dialog.tsx, components/objective-creation-properties.tsx, lib/creation-properties.ts and messages/en.json, and in a browser on desktop and phone sizes); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/objective-dialog.tsx and lib/smart-assign-config.ts and messages/pt-BR.json); agent:claude-code (MIN-977: Numo's get_objective now returns the estimated finish date from the same server forecast as the Momentum panel; one sentence added to the estimated finish date paragraph); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1250 passages written from the English source with catalog UI labels, in the register of docs/localization-and-copy.md); agent:claude-code (pt-BR MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR translation of the changed sentence, reviewed against en revision 25; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "issues",
    "personal-cycle",
    "personal-statistics"
  ],
  "aliases": [
    "objective-dependencies-and-momentum"
  ],
  "tags": [
    "Acompanhar um resultado com um objetivo",
    "Interpretar dependências e ritmo dos objetivos"
  ],
  "figures": [
    {
      "id": "objectives-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/reader-objectives.webp",
      "alt": "Janela de criação de objetivo não enviada no projeto Aurora com um nome de resultado de exemplo e o botão Criar objetivo.",
      "caption": "Defina o resultado antes de escolher responsável, data prevista e status. Essa janela não criou um segundo objetivo.",
      "revision": 28,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        720,
        342
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "objectives-steps"
  ]
}
---

Um objetivo reúne os tickets de um projeto para acompanhar um resultado. Suas dependências mostram os impedimentos, enquanto o progresso e o ritmo ajudam a interpretar o trabalho vinculado. Esses indicadores não substituem a verificação do resultado nem garantem uma data de entrega.

## Acompanhar um resultado com um objetivo {#objectives}

Abra o destino de objetivos do projeto e crie um objetivo. Ao criá-lo em outro lugar do aplicativo, escolha o projeto em **Criar em**, no canto superior esquerdo do formulário (ao lado do título **Novo objetivo** no celular); trocar de projeto remove o responsável e as relações escolhidos para o anterior. No computador, Command/Ctrl+Shift+P abre esse menu mesmo enquanto você digita o nome ou a descrição; ao escolher um projeto ou fechar o menu, o cursor volta exatamente para onde estava. A pílula mostra esse atalho, que só existe quando mais de um projeto pode ser escolhido; no celular, nenhum atalho é indicado. Dê um nome ao resultado desejado e acrescente contexto útil. Como no formulário de um novo ticket, a linha abaixo da descrição mostra o **Status** e as propriedades que você definiu, cada uma em uma pílula em que você clica para mudar ou limpar o valor; **Adicionar propriedade** lista as outras: **Responsável**, **Relações**, **Data prevista** e **Cor**. No computador, Command/Ctrl+Shift+F abre esse menu mesmo enquanto você digita, e as mesmas teclas dos campos de um ticket abrem cada seletor assim que o cursor sai do nome e da descrição: S o status, A o responsável, D a data prevista, R uma relação e C a cor; a dica de cada seletor mostra sua tecla. Um objetivo pertence a um projeto e é diferente de um ciclo pessoal que abrange vários projetos. A pessoa responsável acompanha o resultado; escolhê-la não transfere a propriedade do projeto. Só o proprietário ou um Membro pode ser responsável por um objetivo, e um responsável cujo papel muda para Leitor é removido dele.

A descrição do objetivo e seus comentários usam o mesmo editor das páginas do projeto, sem as alças de bloco: digite `/` para inserir blocos e `@` para mencionar uma pessoa, um ticket, um objetivo ou uma página. O menu `@` também lista os recursos anexados ao que você está escrevendo: o ticket ou objetivo para a descrição e o plano, um comentário para os próprios arquivos ou uma janela de criação para os arquivos adicionados nela. Uma menção a um recurso anexado em outro lugar aparece como **Indisponível**. Várias pessoas podem editar a descrição ao mesmo tempo, com o cursor de cada uma exibido com seu nome e sua cor. Selecione um texto para formatá-lo ou adicionar um link. Cole ou solte uma imagem ou um vídeo, ou escolha **Imagem** ou **Vídeo** no menu `/`, para inseri-lo na descrição. No celular, a barra acima do teclado substitui a barra de seleção e o menu `@` digitado; o [guia de páginas](/pt-br/documentacao/pages#editor-formatting) a descreve.

Abra cada ticket relevante e escolha o objetivo nas propriedades, ou use os controles de tickets do objetivo. O seletor de objetivos mostra os objetivos abertos antes dos concluídos e cancelados; em cada grupo, aparecem primeiro os que receberam mais tickets nos últimos 30 dias. Cada um mostra seu status e seu nome na sua cor. Confira se o trabalho desejado aparece sob o objetivo. Use a discussão e os recursos para decisões e páginas de referência que se apliquem ao resultado inteiro.

![Janela de criação de objetivo não enviada no projeto Aurora com um nome de resultado de exemplo e o botão Criar objetivo.](/documentation/pt-BR/reader-objectives.webp)

Na página de objetivos, mantenha Shift pressionado e clique em objetivos para selecionar vários; um clique no espaço vazio da lista limpa a seleção. **Ações** na barra flutuante, ou Command+K no macOS ou Ctrl+K nos outros sistemas, oferece **Alterar status**, **Alterar responsável**, **Alterar cor** e **Mover para a lixeira**, que pede uma confirmação antes. **Pergunte ao Numo** abre o Numo com todos os objetivos selecionados no contexto.

### Deixar o Smart Fill completar um objetivo {#objective-smart-fill}

Com o Smart Fill ativado na sua conta, o formulário **Novo objetivo** mostra uma chave **Smart Fill**, como a de um novo ticket; **Preencher objetivos criados**, em **Configurações da conta** → **Smart Fill**, decide se ela começa ativada. Enquanto ela está ativada, descreva o objetivo: o Smart Fill escolhe a cor pelo significado das cores, define a data prevista quando o nome ou a descrição indicam uma, como "entrega no fim de janeiro", com o horário quando o texto indica um, como "30 de novembro às 19h30", e, com **Escrever nomes ausentes** ativado, escreve um nome curto se você deixar o nome vazio, mantendo o que identifica o objetivo, como um nome de versão ou um identificador técnico. **Adicionar propriedade** lista então a data prevista e a cor em **Smart Fill, a menos que você as defina**: se você definir uma ali, o Smart Fill mantém o seu valor. **Título**, no mesmo grupo, traz de volta o campo do nome. O Smart Fill só preenche o que você deixou vazio, nunca define uma data que o texto não indica e deixa o status com você. O objetivo aparece depois de preenchido, e a atividade dele cita o Smart Fill. A passagem conta na sua parcela **Automações**. Se o seu orçamento acabar ou o provedor falhar, o objetivo é criado como você escreveu, com a primeira linha da descrição como nome se você deixou o nome vazio. Desativar o Smart Fill para o objetivo traz de volta o campo do nome e deixa todas as propriedades com você. Objetivos criados a partir de um brief não são preenchidos.

Quando o projeto atribui automaticamente, os seletores de responsável mostram **Smart Fill** no lugar de um responsável vazio: no formulário de criação, no painel do objetivo, no menu do objetivo na lista e em **Alterar responsável**. Um objetivo criado sem responsável recebe um: o membro cujos tickets atribuídos estão mais próximos do nome e da descrição dele, ou o dono do projeto quando não há nenhum. Escolher **Smart Fill** em um objetivo existente remove o responsável e deixa o Smart Fill escolher de novo. Objetivos **Concluído** e **Cancelado** mantêm **Nenhum responsável**. A atividade cita o Smart Fill. A busca pelos tickets mais próximos conta na parcela **Automações** do dono do projeto e usa o índice de tickets quando o dono permite; caso contrário, compara palavras, sem custo.

### Ler o progresso antes de encerrar {#objective-progress}

Revise tickets concluídos e ativos junto com o progresso do objetivo. Um indicador resume o trabalho vinculado; ele não determina se um resultado de produto é aceitável. Inspecione tarefas ausentes e trabalho cancelado ou duplicado antes de marcar o objetivo como concluído. O quadro do objetivo mostra primeiro o trabalho aberto: selecione **Concluído** e **Cancelado** no filtro **Status** dele para revisar ali os tickets fechados. Em um computador, enquanto o quadro mostra os tickets de um objetivo, a barra lateral continua na lista de objetivos, sob a linha de voltar **Objetivos**, com esse objetivo destacado; escolha outro objetivo nessa lista para mudar o quadro para ele.

Use o ciclo de vida do objetivo para distinguir resultados planejados, em andamento, concluídos e cancelados. Uma data-alvo é uma meta, enquanto uma previsão é uma estimativa baseada na atividade. Se o objetivo parecer vazio, confira a associação dos tickets e os filtros da visualização em vez de recriá-lo. A exclusão de um objetivo usa a lixeira recuperável e não é uma mudança de estado comum.

## Interpretar dependências e ritmo dos objetivos {#objective-dependencies-and-momentum}

Abra o objetivo e suas relações. Na página do objetivo, fora de um campo de texto, R abre a escolha do tipo de relação. Escolhido o tipo, o ticket ou objetivo é escolhido na paleta de comandos, como em um ticket. Confira qual resultado depende de outro e leia as relações de bloqueio entre tickets quando explicarem a restrição. A organização entre pai e filho, um vínculo relacionado e uma dependência de bloqueio respondem a perguntas diferentes; confira a direção antes de mudar uma relação.

Uma relação de bloqueio pode conectar um ticket ou outro objetivo a este objetivo, dentro do mesmo projeto. Seus tickets abertos herdam o bloqueio não resolvido: a relação exibida identifica tanto o pré-requisito real quanto o objetivo que o transmite. Não é salva uma nova relação direta em cada ticket. Encerrar o pré-requisito ou o objetivo bloqueado, ou retirar um ticket desse objetivo, elimina o bloqueio herdado correspondente. Resolva o pré-requisito real ou corrija uma relação obsoleta. Mudar apenas a data-alvo de um objetivo não conclui os tickets que o bloqueiam.

### Interpretar o sinal de ritmo {#momentum}

O painel Ritmo aparece apenas quando o objetivo tem uma data-alvo. Ao remover essa data, o painel fica oculto, incluindo o histórico, as estatísticas de ritmo e a data estimada de conclusão. Adicione uma data-alvo para exibi-lo novamente; o indicador de progresso geral continua disponível sem ela.

O ritmo resume trabalho concluído recentemente. Ele pode estar acelerando, estável, desacelerando ou parado, com estados separados para objetivos não iniciados, concluídos e cancelados. Use-o para identificar um resultado que precisa de atenção, depois leia os tickets e a atividade subjacentes.

A data estimada de conclusão parte das pessoas que fazem o trabalho. Para cada pessoa responsável por tickets vinculados, o minddy deduz seus horários habituais de atividade a partir dos momentos em que ela conclui tickets, mede o esforço que entrega em todos os seus projetos e estima a parcela desse esforço dedicada a este objetivo com base nas conclusões recentes e no trabalho em aberto. A estimativa só avança durante esses horários de atividade: noites e fins de semana não somam progresso, e o trabalho sem responsável é dividido entre quem contribui. O cálculo é feito no servidor: os tickets de outros projetos e os números de cada pessoa nunca são exibidos, apenas a data resultante. O Numo lê a mesma data quando abre o objetivo, então você pode perguntar a ele se o objetivo vai cumprir a data-alvo.

Uma pessoa passa a contar assim que concluiu pelo menos dois tickets nas últimas seis semanas. Sem nenhuma pessoa nessa situação, a estimativa volta ao ritmo próprio do objetivo, que exige pelo menos duas conclusões, uma semana inteira observada, esforço entregue positivo e trabalho restante. Apenas os tickets atualmente vinculados contribuem para o ritmo; uma conclusão anterior à criação do objetivo não produz um ritmo recente artificial.

Com uma data-alvo válida, o histórico vai da criação até essa data e o ritmo de entrega usa o tempo observado desde a criação, incluindo o período depois de um prazo não cumprido. Se uma data-alvo estiver definida, mas não determinar um período válido após a criação, o cálculo usa um histórico móvel de oito semanas e uma janela de previsão de 28 dias.

Histórico escasso ou mudança recente de escopo reduzem sua utilidade. A estimativa não é um prazo prometido e não inclui trabalho invisível que você não vinculou. Compare a data-alvo, o trabalho restante e as restrições reais antes de mudar compromissos.


## Escolher um objetivo para um feedback {#objective-feedback}

Nas propriedades do objetivo, a contagem de feedbacks abre a seção Feedback do projeto filtrada por esse objetivo, incluindo solicitações resolvidas. A linha fica oculta enquanto nenhuma solicitação pertence ao objetivo. As solicitações continuam separadas do progresso dos tickets e do ritmo.

Um feedback pode pertencer a um objetivo sem virar um ticket. Nos feedbacks do projeto, escolha o objetivo nas propriedades da solicitação. Elas não contribuem para o progresso ou o ritmo dos tickets. A conversão herda o objetivo e as categorias, respeitando as alterações no formulário de criação.
