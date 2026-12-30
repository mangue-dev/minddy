---
{
  "id": "secrets",
  "locale": "en",
  "title": "Secrets",
  "summary": "Keep the passwords, tokens and files a project needs, choose who can open them, and have an agent store one.",
  "topic": "Projects and issues",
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
    "language": "agent:claude-code (en MIN-1277 article self-written in English; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "minddy-mcp",
    "workspace-encryption"
  ],
  "aliases": [],
  "tags": [
    "Share passwords and .env files"
  ],
  "figures": [
    {
      "id": "project-secrets",
      "kind": "screenshot",
      "src": "/documentation/en/project-secrets.webp",
      "alt": "Secrets tab of the Aurora project: a file, a key and a token without a value yet, then the list of people, with the owner and a switch for each of the two others.",
      "caption": "The Secrets tab as the owner sees it, with example data.",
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

A project's secrets are the passwords, tokens and small files, such as `.env`, that its work needs. minddy keeps them encrypted in the project's settings, for the owner and the people they choose. It does not fill them in on websites or write them to your computers: you copy or download them when you need them.

## Add a secret {#secrets}

Open the project, then its settings, then **Secrets**. Choose **New secret**, give it a name, then paste its value or select **Choose a file**. The note is optional: use it to say where the secret is used or how to renew it. Everyone with access reads the name and the note, so never write the value in them.

A secret holds 256 KB at most, and a project 100 secrets.

If the tab says that the instance can't store secrets, its administrator needs to set `MINDDY_DATA_ROOT_KEY` first. See [workspace encryption](/docs/workspace-encryption).

## Open a secret {#open-secret}

The button on a secret's row copies its value, or downloads it when it is a file. The menu next to it offers **Show** for a text, **Edit** for the name and the note, and **History**.

**History** lists who added the secret, replaced its value and opened it, with the dates. Showing, copying and downloading all count as opening.

## Choose who has access {#secret-access}

Under **Who has access**, the owner turns the access on or off for each person in the project. It covers every secret of the project, including those added later or by someone else. A single secret cannot be shared on its own.

![Secrets tab of the Aurora project: a file, a key and a token without a value yet, then the list of people, with the owner and a switch for each of the two others.](/documentation/en/project-secrets.webp)

| Person | What they can do |
| --- | --- |
| Owner | Open, add, edit, replace and delete secrets, and choose who has access |
| Member with access | Open, add, edit, replace and delete secrets |
| Reader with access | Open secrets and read their history |
| Anyone else in the project | See whom to ask for access, but neither the names nor the number of secrets |

The access ends when the person leaves the project or is removed from it, and does not come back if they join again. After an [ownership transfer](/docs/projects#transfer-ownership), the new owner has access, and gives it back to the former owner if needed.

Removing someone's access does not take back what they already copied or downloaded. Change the passwords and tokens that matter at the service that issued them, then replace their value in minddy.

## Have an agent store a secret {#agent-secrets}

An agent connected to [minddy MCP](/docs/minddy-mcp) can store a secret when you ask, for example "Store this project's `.env` in its minddy secrets". You need access to the secrets, and a role other than Reader.

The agent calls `minddy_create_secret`, which creates the secret without its value and returns an address. The agent's shell then sends the file to that address, which works once and for 10 minutes. The value is therefore in neither the tool call nor its answer. If the agent opens or prints the file, though, its AI provider receives the content: ask it to send the file without reading it.

In a conversation attached to an issue, the other members of the project see neither the name nor the address in the agent's calls. They do read what you and the agent write there.

Until the value arrives, the secret shows **No value yet**. If the agent did not send it, choose **Add the value** or ask the agent for a new address.

An agent cannot list, read, replace or delete secrets. One that runs on [a computer shared with a project](/docs/code-agent#code-agent-share) cannot add any. Numo has no access to secrets.

## Mention a secret {#mention-secret}

In an issue, a comment or a page of the project, type `@` and choose the secret. The mention opens the **Secrets** tab. It does not hold the value and gives no access to anyone.

People with access see the secret's name. The others see **Unavailable**. Agents, exports and notifications read the word "Secret" in place of the name.

## Replace or delete a secret {#replace-secret}

**Replace the value** deletes the current value and keeps the secret's name, history and mentions. **Delete** removes the secret, its value and its history. minddy keeps no earlier value, and a deleted secret does not go to the trash: neither action can be undone.

## What the encryption protects {#secret-protection}

The name, the note, the file name and the value are encrypted with the project's key before they reach the database, even on an instance where content encryption is off. A copy of the database alone reveals none of them. The size of a value, the dates and who has access stay readable.

The server decrypts a secret for the people with access. The encryption does not protect against someone who controls the server and its root key, or who uses a session you left open.

Secrets are left out of the account export and of a [transfer between instances](/docs/transfer-between-instances): copy them yourself before you leave an instance. On a self-hosted instance, they cannot be read without the root key: keep it with your backups.
