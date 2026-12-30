---
{
  "id": "secrets",
  "locale": "pt-BR",
  "title": "Segredos",
  "summary": "Guarde as senhas, os tokens e os arquivos de que um projeto precisa, escolha quem pode abri-los e peça a um agente que guarde um.",
  "topic": "Projetos e tickets",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "W20"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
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
      "components/settings/project-secrets-section.tsx",
      "components/settings/secret-dialogs.tsx",
      "lib/project-secrets.ts",
      "lib/server/project-secrets.ts",
      "lib/server/project-secret-content.ts",
      "lib/server/secret-uploads.ts",
      "lib/server/mcp/secret-tools.ts",
      "lib/server/mention-access.ts",
      "lib/server/code-sessions/secret-redaction.ts"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1277: new article, checked against the listed evidence and walked through on a local build against the preview database: adding, showing, copying and downloading a secret, history, access given and removed, a mention with and without access, creation by an agent through minddy_create_secret; replacing, deleting, the ownership transfer and what other members read of an agent conversation covered by tests; figure captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (pt-BR MIN-1277 article translated from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "minddy-mcp",
    "workspace-encryption"
  ],
  "aliases": [],
  "tags": [
    "Compartilhar senhas e arquivos .env"
  ],
  "figures": [
    {
      "id": "project-secrets",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/project-secrets.webp",
      "alt": "Aba Segredos do projeto Aurora: um arquivo, uma chave e um token ainda sem valor, depois a lista de pessoas, com o proprietário e um botão de ativação para cada uma das outras duas.",
      "caption": "A aba Segredos como o proprietário a vê, com dados de exemplo.",
      "revision": 1,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        496
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-secrets"
  ]
}
---

Os segredos de um projeto são as senhas, os tokens e os arquivos pequenos, como `.env`, de que o trabalho precisa. O minddy os guarda criptografados nas configurações do projeto, para o proprietário e as pessoas que ele escolher. Ele não os preenche em sites nem os grava nos seus computadores: você copia ou baixa quando precisa.

## Adicionar um segredo {#secrets}

Abra o projeto, depois as configurações e então **Segredos**. Escolha **Novo segredo**, dê um nome a ele e cole o valor ou selecione **Escolher um arquivo**. A nota é opcional: use-a para dizer onde o segredo é usado ou como renová-lo. Todas as pessoas com acesso leem o nome e a nota, então nunca escreva o valor neles.

Um segredo contém no máximo 256 KB, e um projeto, 100 segredos.

Se a aba disser que a instância não pode guardar segredos, o administrador precisa antes definir `MINDDY_DATA_ROOT_KEY`. Consulte [Criptografia do espaço de trabalho](/docs/workspace-encryption).

## Abrir um segredo {#open-secret}

O botão na linha de um segredo copia o valor, ou o baixa quando é um arquivo. O menu ao lado oferece **Mostrar** para um texto, **Editar** para o nome e a nota, e **Histórico**.

**Histórico** mostra quem adicionou o segredo, substituiu o valor e o abriu, com as datas. Mostrar, copiar e baixar contam como abrir.

## Escolher quem tem acesso {#secret-access}

Em **Quem tem acesso**, o proprietário ativa ou remove o acesso de cada pessoa do projeto. Ele vale para todos os segredos do projeto, inclusive os adicionados depois ou por outra pessoa. Não é possível compartilhar um único segredo.

![Aba Segredos do projeto Aurora: um arquivo, uma chave e um token ainda sem valor, depois a lista de pessoas, com o proprietário e um botão de ativação para cada uma das outras duas.](/documentation/pt-BR/project-secrets.webp)

| Pessoa | O que pode fazer |
| --- | --- |
| Proprietário | Abrir, adicionar, editar, substituir e excluir segredos, e escolher quem tem acesso |
| Membro com acesso | Abrir, adicionar, editar, substituir e excluir segredos |
| Leitor com acesso | Abrir os segredos e ler o histórico deles |
| Qualquer outra pessoa do projeto | Ver a quem pedir acesso, mas não os nomes nem a quantidade de segredos |

O acesso termina quando a pessoa sai do projeto ou é removida dele, e não volta se ela entrar de novo. Depois de uma [transferência de propriedade](/docs/projects#transfer-ownership), o novo proprietário tem acesso e pode devolvê-lo ao anterior, se necessário.

Remover o acesso de uma pessoa não recupera o que ela já copiou ou baixou. Troque as senhas e os tokens importantes no serviço que os emitiu e depois substitua o valor deles no minddy.

## Pedir a um agente que guarde um segredo {#agent-secrets}

Um agente conectado ao [MCP do minddy](/docs/minddy-mcp) pode guardar um segredo quando você pede, por exemplo “Guarde o `.env` deste projeto nos segredos do minddy”. Você precisa ter acesso aos segredos e um papel diferente de Leitor.

O agente chama `minddy_create_secret`, que cria o segredo sem o valor e retorna um endereço. O terminal dele envia então o arquivo a esse endereço, que funciona uma única vez e por 10 minutos. Assim, o valor não está nem na chamada da ferramenta nem na resposta. Mas, se o agente abrir ou exibir o arquivo, o provedor de IA dele recebe o conteúdo: peça que o envie sem ler.

Em uma conversa vinculada a um ticket, os outros membros do projeto não veem nem o nome nem o endereço nas chamadas do agente. Mas leem o que você e o agente escrevem nela.

Até o valor chegar, o segredo mostra **Ainda sem valor**. Se o agente não o enviou, escolha **Adicionar o valor** ou peça a ele um novo endereço.

Um agente não pode listar, ler, substituir nem excluir segredos. O que roda em [um computador compartilhado com um projeto](/docs/code-agent#code-agent-share) não pode adicionar nenhum. O Numo não tem acesso aos segredos.

## Mencionar um segredo {#mention-secret}

Em um ticket, um comentário ou uma página do projeto, digite `@` e escolha o segredo. A menção abre a aba **Segredos**. Ela não contém o valor e não dá acesso a ninguém.

As pessoas com acesso veem o nome do segredo. As outras veem **Indisponível**. Agentes, exportações e notificações leem a palavra “Secret” no lugar do nome.

## Substituir ou excluir um segredo {#replace-secret}

**Substituir o valor** exclui o valor atual e mantém o nome, o histórico e as menções do segredo. **Excluir** remove o segredo, o valor e o histórico. O minddy não guarda nenhum valor anterior, e um segredo excluído não vai para a lixeira: nenhuma das duas ações pode ser desfeita.

## O que a criptografia protege {#secret-protection}

O nome, a nota, o nome do arquivo e o valor são criptografados com a chave do projeto antes de chegar ao banco de dados, mesmo em uma instância com a criptografia de conteúdo desativada. Uma cópia apenas do banco de dados não revela nenhum deles. O tamanho de um valor, as datas e quem tem acesso continuam legíveis.

O servidor descriptografa um segredo para as pessoas com acesso. A criptografia não protege contra quem controla o servidor e a chave raiz, nem contra quem usa uma sessão que você deixou aberta.

Os segredos não entram na exportação da conta nem em uma [transferência entre instâncias](/docs/transfer-between-instances): copie-os você mesmo antes de deixar uma instância. Em uma instância auto-hospedada, eles não podem ser lidos sem a chave raiz: guarde-a com os seus backups.
