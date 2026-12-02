---
{
  "id": "discord",
  "locale": "en",
  "title": "Discord",
  "summary": "Post a project's new issues and status changes to a channel of a Discord server, choose what is sent, and configure the Discord application of a self-hosted instance.",
  "topic": "Numo and integrations",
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
    "fact": "agent:claude-code (MIN-948: new article written from the evidence files; quoted labels checked against messages/en.json; no screenshot in scope; procedures not exercised against a live Discord server, which needs a Discord application the instance does not have yet)",
    "language": "agent:claude-code (en MIN-948 new article; self-reviewed against the English source and the locale register; agent review, not human acceptance)",
    "date": "2026-12-03"
  },
  "related": [
    "api-and-webhooks",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Post issue activity to a Discord channel",
    "Configure Discord on a self-hosted instance"
  ],
  "figures": [],
  "requiredFigures": []
}
---

minddy can post a project's new issues and status changes to one channel of a Discord server. The project owner connects the server from the project settings. A self-hosted instance first needs its own Discord application.

## Post issue activity to a Discord channel {#discord}

As project owner, open **Project settings**, then **Integrations**. In the **Discord** card, select **Connect Discord**. Discord asks which server receives minddy's bot; you need the permission to manage that server. The bot can see channels, send messages and embed links, and nothing else. Back in minddy, choose the **Channel**: nothing is posted before that. Then turn **New issues** and **Status changes** on or off.

The card is absent when the instance has no Discord application. A private channel appears in the list only after you give minddy's role access to it in Discord.

### What the channel receives {#channel-messages}

A message carries the issue identifier and title, either **New issue** or the previous and new status, and an **Open in minddy** button. Descriptions, comments and other field changes are not sent. Messages use the interface language of the owner who connected the server, and they never notify Discord members.

minddy encrypts issue titles at rest, but a posted title is readable by everyone who can read the channel and is kept by Discord. Choose a channel whose readers may see the project's titles. Opening the link still requires access to the project.

### Change the channel or disconnect {#disconnect}

Choose another **Channel** at any time. The card shows when the last message was sent, or that it could not be sent. If Discord refuses a message, for example because the channel was deleted or the bot lost access to it, minddy stops posting until you choose a channel again. If the bot was removed from the server, the card says that minddy no longer has access to it: select **Connect Discord** again.

**Disconnect** stops the posts and removes the server from the project. The bot leaves the server unless another project still posts to it. Messages already posted stay in Discord.

## Configure Discord on a self-hosted instance {#discord-instance}

As operator, create an application in the Discord Developer Portal and add a bot to it. In its OAuth2 settings, register the redirect `https://<public-origin>/api/discord/callback`, using your instance's public origin. Set `DISCORD_APPLICATION_ID`, `DISCORD_BOT_TOKEN` and `DISCORD_CLIENT_SECRET` in the protected environment, then restart. `GIT_STATE_SECRET`, which the installer generates, signs the connection round trip. The bot needs no privileged gateway intent.

With an incomplete set, the capability is reported as disabled and the card stays hidden. Discord asks you to verify an application before it joins more than 100 servers.
