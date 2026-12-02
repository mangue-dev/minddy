---
{
  "id": "discord",
  "locale": "pt-BR",
  "title": "Discord",
  "summary": "Publique os novos tickets e as mudanças de status de um projeto em um canal de um servidor do Discord, escolha o que é enviado e configure o aplicativo do Discord de uma instância auto-hospedada.",
  "topic": "Numo e integrações",
  "type": "guide",
  "audiences": [
    "owner",
    "operator"
  ],
  "workflows": [
    "N12",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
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
      "lib/capabilities.ts"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-948: new article written from the evidence files; quoted labels checked against messages/pt-BR.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (pt-BR MIN-948 new article; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Publicar a atividade dos tickets em um canal do Discord",
    "Configurar o Discord em uma instância auto-hospedada"
  ],
  "figures": [],
  "requiredFigures": []
}
---

O minddy pode publicar os novos tickets e as mudanças de status de um projeto em um canal de um servidor do Discord. O proprietário do projeto conecta o servidor nas configurações do projeto. Uma instância auto-hospedada precisa antes do seu próprio aplicativo do Discord.

## Publicar a atividade dos tickets em um canal do Discord {#discord}

Como proprietário do projeto, abra **Configurações do projeto** e depois **Integrações**. No cartão **Discord**, selecione **Conectar Discord**. O Discord pergunta qual servidor recebe o bot do minddy; você precisa da permissão para gerenciar esse servidor. O bot pode ver canais, enviar mensagens e inserir links, nada mais. De volta ao minddy, escolha o **Canal**: nada é publicado antes disso. Depois ative ou desative **Novos tickets** e **Mudanças de status**.

O cartão não aparece quando a instância não tem um aplicativo do Discord. Um canal privado só aparece na lista depois que você dá ao cargo do minddy acesso a ele no Discord.

### O que o canal recebe {#channel-messages}

Uma mensagem traz o identificador e o título do ticket, a indicação **Novo ticket** ou o status anterior e o novo, e um botão **Abrir no minddy**. Descrições, comentários e outras alterações de campo não são enviados. As mensagens usam o idioma de interface do proprietário que conectou o servidor e nunca notificam os membros do servidor do Discord.

O minddy criptografa os títulos dos tickets em repouso, mas um título publicado pode ser lido por qualquer pessoa que leia o canal e fica armazenado no Discord. Escolha um canal cujos leitores possam ver os títulos do projeto. Abrir o link continua exigindo acesso ao projeto.

### Trocar de canal ou desconectar {#disconnect}

Escolha outro **Canal** a qualquer momento. O cartão mostra quando a última mensagem foi enviada ou que não foi possível enviá-la. Se o Discord recusar uma mensagem, por exemplo porque o canal foi excluído ou o bot perdeu o acesso a ele, o minddy para de publicar até você escolher um canal novamente. Se o bot foi removido do servidor, o cartão informa que o minddy não tem mais acesso a ele: selecione **Conectar Discord** novamente.

**Desconectar** interrompe as publicações e remove o servidor do projeto. O bot sai do servidor, a menos que outro projeto ainda publique nele. As mensagens já publicadas permanecem no Discord.

## Configurar o Discord em uma instância auto-hospedada {#discord-instance}

Como operador, crie um aplicativo no Discord Developer Portal e adicione um bot a ele. Nas configurações de OAuth2, registre o redirecionamento `https://<public-origin>/api/discord/callback` com a origem pública da sua instância. Defina `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` e `DISCORD_CLIENT_SECRET` no ambiente protegido e reinicie. `GIT_STATE_SECRET`, gerado pelo instalador, assina o percurso de conexão. O bot não precisa de nenhum intent privilegiado do gateway.

Com um conjunto incompleto, o recurso é informado como desativado e o cartão permanece oculto. O Discord pede a verificação de um aplicativo antes que ele entre em mais de 100 servidores.
