---
{
  "id": "discord",
  "locale": "en",
  "title": "Discord",
  "summary": "Post a project's new issues and status changes to a Discord channel, ask Numo from that server, and configure the Discord application of a self-hosted instance.",
  "topic": "Numo and integrations",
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
    "fact": "agent:claude-code (MIN-948: revision 2 adds Numo in Discord, written from the evidence files; quoted labels checked against messages/en.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (en MIN-948 revision 2; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "numo",
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Post issue activity to a Discord channel",
    "Ask Numo from a Discord server",
    "Configure Discord on a self-hosted instance"
  ],
  "figures": [],
  "requiredFigures": []
}
---

minddy can post a project's new issues and status changes to one channel of a Discord server, and Numo can answer the project's members there. The project owner connects the server from the project settings. A self-hosted instance first needs its own Discord application.

## Post issue activity to a Discord channel {#discord}

As project owner, open **Project settings**, then **Integrations**. In the **Discord** card, select **Connect Discord**. Discord asks which server receives minddy's bot; you need the permission to manage that server. The bot can see channels, read their message history, send messages in channels and threads, and embed links, and nothing else. Back in minddy, choose the **Channel**: nothing is posted before that. Then turn **New issues** and **Status changes** on or off.

The card is absent when the instance has no Discord application. A private channel appears in the list only after you give minddy's role access to it in Discord.

### What the channel receives {#channel-messages}

A message carries the issue identifier and title, either **New issue** or the previous and new status, and an **Open in minddy** button. Descriptions, comments and other field changes are not sent. Messages use the interface language of the owner who connected the server, and they never notify Discord members.

minddy encrypts issue titles at rest, but a posted title is readable by everyone who can read the channel and is kept by Discord. Choose a channel whose readers may see the project's titles. Opening the link still requires access to the project.

### Change the channel or disconnect {#disconnect}

Choose another **Channel** at any time. The card shows when the last message was sent, or that it could not be sent. If Discord refuses a message, for example because the channel was deleted or the bot lost access to it, minddy stops posting until you choose a channel again. If the bot was removed from the server, the card says that minddy no longer has access to it: select **Connect Discord** again.

**Disconnect** stops the posts and removes the server from the project. The bot leaves the server unless another project still posts to it. Messages already posted stay in Discord.

## Ask Numo from a Discord server {#numo-discord}

In a server connected to a project, mention the bot in a message or use the `/numo` command, and write your request. Numo works as it does in minddy, with the same tools, in the project connected to the server, and with your minddy account's rights. It can for example list what is left in a cycle, create an issue or change a status.

### Link your Discord account {#link-account}

Numo answers a Discord account only once it is linked to a minddy account. In minddy, open **Account settings**, then **Numo**. In the **Discord** card, select **Link Discord**, then sign in to Discord and authorize the request. minddy reads the identifier of your Discord account and nothing else. A minddy account has one Discord account at a time.

If you ask Numo before linking, it replies with the address of this step instead of an answer. **Unlink**, in the same card, makes Numo stop answering that Discord account.

### What Numo can reach and where it answers {#numo-answers}

Each request is checked against your current access. If your minddy account is not a member of a project connected to the server, Numo refuses. When several of your projects are connected to the same server, ask in the channel chosen for the project you mean, or in one of its threads.

Numo replies to your message in the same channel or thread, and `/numo` shows its answer in place of the command. A long answer is split into several messages, and it never notifies Discord members. Requests use your AI usage budget, like a conversation in minddy. Numo keeps one conversation per channel and per person, so it remembers what you asked it there earlier. It does not read the other messages of the channel.

Everyone who can read the channel sees Numo's answer, including people who are not members of the project, and Discord keeps it. Ask in a channel whose readers may see what you ask about.

## Configure Discord on a self-hosted instance {#discord-instance}

As operator, create an application in the Discord Developer Portal and add a bot to it. The bot's name is the one people mention in a channel. In its OAuth2 settings, register the redirect `https://<public-origin>/api/discord/callback`, using your instance's public origin. Set `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` and `DISCORD_CLIENT_SECRET` in the protected environment, then restart. `GIT_STATE_SECRET`, which the installer generates, signs the connection round trip.

With an incomplete set, the capability is reported as disabled and the cards stay hidden. Discord asks you to verify an application before it joins more than 100 servers.

### Enable Numo in Discord {#numo-discord-instance}

The `/numo` command reaches minddy over HTTP. Copy the application's public key into `DISCORD_PUBLIC_KEY`, restart, then set `https://<public-origin>/api/discord/interactions` as the application's Interactions Endpoint URL; Discord checks the address when you save it. Register the command once with `node scripts/discord-register-commands.mjs`, run with `DISCORD_APPLICATION_ID` and `DISCORD_BOT_TOKEN` in its environment.

A message that mentions the bot reaches an application only through Discord's Gateway, a connection that stays open. The `discord-gateway` service of the reference Compose files holds it and forwards these messages to minddy. Set `DISCORD_GATEWAY_SECRET` to a random value of at least 32 characters, restart minddy, then start the service:

```bash
docker compose --profile discord up -d discord-gateway
```

The service asks Discord for server messages only. Discord delivers the text of a message that mentions the bot without the privileged Message Content intent, so the intent stays off. If mentions arrive without their text, enable **Message Content Intent** on the application's Bot page and set `DISCORD_GATEWAY_MESSAGE_CONTENT=1` for the service.

A server that added the bot before this version did not grant it the permissions to read message history and to send messages in threads. Until its owner selects **Connect Discord** again, Numo's answers there are not shown as replies and are missing in threads.
