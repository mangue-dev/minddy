---
{
  "id": "discord",
  "locale": "pt-BR",
  "title": "Discord",
  "summary": "Publique os novos tickets e as mudanças de status de um projeto em um canal do Discord, pergunte ao Numo a partir desse servidor e configure o aplicativo do Discord de uma instância auto-hospedada.",
  "topic": "Numo e integrações",
  "type": "guide",
  "audiences": [
    "owner",
    "member",
    "operator"
  ],
  "workflows": [
    "N12",
    "N14",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 2,
  "sourceRevision": 2,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-03",
  "compatibility": {
    "version": "0.40.0 (MIN-948)",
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
      "components/settings/project-discord-section.tsx",
      "app/api/projects/[id]/discord/route.ts",
      "app/api/discord/callback/route.ts",
      "lib/server/discord/feed.ts",
      "lib/server/discord/message.ts",
      "lib/server/discord/api.ts",
      "lib/capabilities.ts",
      "components/settings/account-discord-section.tsx",
      "lib/server/discord/numo-mention.ts",
      "lib/server/discord/numo-reply.ts",
      "app/api/discord/events/route.ts",
      "app/api/discord/interactions/route.ts",
      "app/api/discord/link/route.ts",
      "deploy/self-hosted/discord-gateway.mjs",
      "scripts/discord-register-commands.mjs"
    ]
  },
  "review": {
    "revision": 2,
    "fact": "agent:claude-code (MIN-948: revision 2 adds Numo in Discord, written from the evidence files; quoted labels checked against messages/pt-BR.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (pt-BR MIN-948 revision 2; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "numo",
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Publicar a atividade dos tickets em um canal do Discord",
    "Perguntar ao Numo a partir de um servidor do Discord",
    "Configurar o Discord em uma instância auto-hospedada"
  ],
  "figures": [],
  "requiredFigures": []
}
---

O minddy pode publicar os novos tickets e as mudanças de status de um projeto em um canal de um servidor do Discord, e o Numo pode responder ali aos membros do projeto. O proprietário do projeto conecta o servidor nas configurações do projeto. Uma instância auto-hospedada precisa antes do seu próprio aplicativo do Discord.

## Publicar a atividade dos tickets em um canal do Discord {#discord}

Como proprietário do projeto, abra **Configurações do projeto** e depois **Integrações**. No cartão **Discord**, selecione **Conectar Discord**. O Discord pergunta qual servidor recebe o bot do minddy; você precisa da permissão para gerenciar esse servidor. O bot pode ver canais, ler o histórico de mensagens deles, enviar mensagens em canais e tópicos e inserir links, nada mais. De volta ao minddy, escolha o **Canal**: nada é publicado antes disso. Depois ative ou desative **Novos tickets** e **Mudanças de status**.

O cartão não aparece quando a instância não tem um aplicativo do Discord. Um canal privado só aparece na lista depois que você dá ao cargo do minddy acesso a ele no Discord.

### O que o canal recebe {#channel-messages}

Uma mensagem traz o identificador e o título do ticket, a indicação **Novo ticket** ou o status anterior e o novo, e um botão **Abrir no minddy**. Descrições, comentários e outras alterações de campo não são enviados. As mensagens usam o idioma de interface do proprietário que conectou o servidor e nunca notificam os membros do servidor do Discord.

O minddy criptografa os títulos dos tickets em repouso, mas um título publicado pode ser lido por qualquer pessoa que leia o canal e fica armazenado no Discord. Escolha um canal cujos leitores possam ver os títulos do projeto. Abrir o link continua exigindo acesso ao projeto.

### Trocar de canal ou desconectar {#disconnect}

Escolha outro **Canal** a qualquer momento. O cartão mostra quando a última mensagem foi enviada ou que não foi possível enviá-la. Se o Discord recusar uma mensagem, por exemplo porque o canal foi excluído ou o bot perdeu o acesso a ele, o minddy para de publicar até você escolher um canal novamente. Se o bot foi removido do servidor, o cartão informa que o minddy não tem mais acesso a ele: selecione **Conectar Discord** novamente.

**Desconectar** interrompe as publicações e remove o servidor do projeto. O bot sai do servidor, a menos que outro projeto ainda publique nele. As mensagens já publicadas permanecem no Discord.

## Perguntar ao Numo a partir de um servidor do Discord {#numo-discord}

Em um servidor conectado a um projeto, mencione o bot em uma mensagem ou use o comando `/numo` e escreva seu pedido. O Numo funciona como no minddy, com as mesmas ferramentas, no projeto conectado ao servidor e com os direitos da sua conta do minddy. Ele pode, por exemplo, listar o que falta em um ciclo, criar um ticket ou mudar um status.

### Vincular sua conta do Discord {#link-account}

O Numo só responde a uma conta do Discord depois que ela é vinculada a uma conta do minddy. No minddy, abra **Configurações da conta** e depois **Numo**. No cartão **Discord**, selecione **Vincular Discord**, depois entre no Discord e autorize a solicitação. O minddy lê o identificador da sua conta do Discord e nada mais. Uma conta do minddy tem uma conta do Discord por vez.

Se você perguntar ao Numo antes de vincular, ele envia o endereço desta etapa em vez de uma resposta. **Desvincular**, no mesmo cartão, faz o Numo parar de responder a essa conta do Discord.

### O que o Numo pode acessar e onde ele responde {#numo-answers}

Cada pedido é verificado em relação ao seu acesso atual. Se a sua conta do minddy não for membro de um projeto conectado ao servidor, o Numo recusa. Quando vários dos seus projetos estão conectados ao mesmo servidor, pergunte no canal escolhido para o projeto em questão ou em um dos tópicos dele.

O Numo responde à sua mensagem no mesmo canal ou tópico, e `/numo` mostra a resposta no lugar do comando. Uma resposta longa é dividida em várias mensagens e nunca notifica os membros do servidor do Discord. Os pedidos usam seu orçamento de IA, como uma conversa no minddy. O Numo mantém uma conversa por canal e por pessoa, então ele se lembra do que você perguntou ali antes. Ele não lê as outras mensagens do canal.

Qualquer pessoa que possa ler o canal vê a resposta do Numo, inclusive quem não é membro do projeto, e o Discord a mantém armazenada. Pergunte em um canal cujos leitores possam ver aquilo sobre o que você pergunta.

## Configurar o Discord em uma instância auto-hospedada {#discord-instance}

Como operador, crie um aplicativo no Discord Developer Portal e adicione um bot a ele. O nome do bot é o que as pessoas mencionam em um canal. Nas configurações de OAuth2, registre o redirecionamento `https://<public-origin>/api/discord/callback` com a origem pública da sua instância. Defina `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` e `DISCORD_CLIENT_SECRET` no ambiente protegido e reinicie. `GIT_STATE_SECRET`, gerado pelo instalador, assina o percurso de conexão.

Com um conjunto incompleto, o recurso é informado como desativado e os cartões permanecem ocultos. O Discord pede a verificação de um aplicativo antes que ele entre em mais de 100 servidores.

### Ativar o Numo no Discord {#numo-discord-instance}

O comando `/numo` chega ao minddy por HTTP. Copie a chave pública do aplicativo para `DISCORD_PUBLIC_KEY`, reinicie e depois defina `https://<public-origin>/api/discord/interactions` como Interactions Endpoint URL do aplicativo; o Discord verifica o endereço quando você o salva. Registre o comando uma única vez com `node scripts/discord-register-commands.mjs`, executado com `DISCORD_APPLICATION_ID` e `DISCORD_BOT_TOKEN` no ambiente dele.

Uma mensagem que menciona o bot só chega a um aplicativo pelo Gateway do Discord, uma conexão que permanece aberta. O serviço `discord-gateway` dos arquivos Compose de referência mantém essa conexão e encaminha essas mensagens ao minddy. Defina `DISCORD_GATEWAY_SECRET` com um valor aleatório de pelo menos 32 caracteres, reinicie o minddy e depois inicie o serviço:

```bash
docker compose --profile discord up -d discord-gateway
```

O serviço pede ao Discord apenas mensagens de servidores. O Discord entrega o texto de uma mensagem que menciona o bot sem o intent privilegiado Message Content, então o intent fica desativado. Se as menções chegarem sem o texto, ative **Message Content Intent** na página Bot do aplicativo e defina `DISCORD_GATEWAY_MESSAGE_CONTENT=1` para o serviço.

Um servidor que adicionou o bot antes desta versão não concedeu a ele as permissões para ler o histórico de mensagens e enviar mensagens em tópicos. Até que o proprietário do servidor selecione **Conectar Discord** novamente, as respostas do Numo ali não aparecem como respostas e ficam ausentes nos tópicos.
