---
{
  "id": "numo",
  "locale": "en",
  "title": "Numo",
  "shareHighlights": [
    {
      "text": "Numo",
      "tone": "butter",
      "icon": "numo"
    }
  ],
  "summary": "Work with Numo, understand its permissions and execution, connect MCP services and recover waiting or interrupted work.",
  "topic": "Numo and integrations",
  "type": "guide",
  "audiences": [
    "member",
    "owner",
    "integrator",
    "operator"
  ],
  "workflows": [
    "N01",
    "N02",
    "T05",
    "N08",
    "N05"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 57,
  "sourceRevision": 57,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/assistant/tools/project-setup.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "lib/server/numo/routine-latest-runs.ts",
      "content/knowledge/agents-and-mcp.md",
      "components/assistant-panel.tsx",
      "components/assistant/chat-input.tsx",
      "content/knowledge/settings-and-data.md",
      "content/knowledge/numo-memory-and-background.md",
      "lib/server/assistant/tools.ts",
      "docs/architecture/numo-persistence.md",
      "docs/architecture/numo-durable-turns.md",
      "components/settings/account-mcp-section.tsx",
      "app/api/account/mcp-connections/route.ts",
      "components/settings/account-mcp-clients.tsx",
      "components/assistant/usage-exhausted-card.tsx",
      "components/assistant/ask-user-card.tsx",
      "lib/server/numo/request-stop.test.ts",
      "supabase/migrations/20270109200042_numo_stop_preserves_workers.sql",
      "lib/server/numo/turns.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/assistant/assistant-context-bar.tsx",
      "lib/use-ask-numo-about-selection.ts",
      "lib/assistant-selection.ts",
      "lib/server/issue-reads.ts",
      "components/settings/account-settings-page.tsx",
      "lib/settings-sections.ts",
      "lib/server/assistant/conversation-attachments.ts",
      "lib/server/assistant/markdown-pdf.ts",
      "components/assistant/generated-file-cards.tsx",
      "components/assistant/assistant-starter-list.tsx",
      "app/(app)/home/page.tsx",
      "lib/keyboard/typeahead.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/assistant/assistant-shell.tsx",
      "components/assistant/chat-message.tsx",
      "components/typed-mention-chip.tsx",
      "lib/server/assistant/prompt.ts",
      "lib/server/numo-notes.ts",
      "lib/server/numo/memory-prompt.ts",
      "components/settings/account-numo-memory-section.tsx",
      "lib/server/assistant/long-message.ts",
      "lib/server/assistant/create-page-database.ts",
      "lib/server/numo/journal-content.ts",
      "lib/server/numo/journal-prompt.ts",
      "lib/server/numo/wake.ts",
      "lib/server/assistant/proactive-guard.ts",
      "lib/server/numo/watches.ts",
      "lib/server/numo/watch-clock.ts",
      "components/settings/account-numo-watches-section.tsx",
      "lib/server/numo/home-brief.ts",
      "lib/server/numo/home-brief-prompt.ts",
      "app/api/home/brief/route.ts",
      "components/home/home-numo-brief.tsx",
      "lib/server/numo/home-brief-opening.ts",
      "lib/numo-watches.ts",
      "lib/server/numo/watch-proposal.ts",
      "components/assistant/watch-proposal-card.tsx",
      "lib/server/numo/watch-prompt.ts",
      "lib/server/assistant/context-compaction.ts",
      "lib/server/assistant/conversation-config.ts",
      "components/settings/account-ai-keys-section.tsx",
      "components/settings/llm-model-picker.tsx",
      "components/settings/account-numo-section.tsx",
      "components/assistant/numo-intro.tsx",
      "lib/numo-cited-mentions.ts",
      "lib/server/numo/project-instructions-prompt.ts",
      "lib/server/mcp-oauth.ts",
      "lib/server/mcp-setup.ts",
      "lib/mcp-connection.ts",
      "components/home/home-ai-setup-notice.tsx",
      "lib/use-ai-availability.ts",
      "lib/server/ai-availability.ts",
      "lib/managed-services.ts",
      "lib/server/numo/turn-tool-access.ts",
      "components/assistant/conversation-history-popover.tsx"
    ]
  },
  "review": {
    "revision": 57,
    "fact": "agent:claude-code (MIN-1309: Numo creates a project, links its repository and its folder, checked against lib/server/assistant/tools/project-setup.ts and lib/server/assistant/tool-policy.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1253: #continue, Numo lists and reads the project's agent conversations, the open one is a context pill, and a mention on a pull request does not read them; checked against lib/server/assistant/tools/agent-conversations.ts, lib/server/code-sessions/agent-conversations.ts, lib/assistant-context.ts and lib/server/numo/turn-tool-access.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/server/numo/project-instructions-prompt.ts and messages/en.json); agent:claude-code (MIN-1201: Home's Conversations button, at the top left, opens the history, which lists Home's conversations with the panel's, the chosen one opening on Home, and the code conversations in Code mode; checked against components/assistant/conversation-history-popover.tsx, app/(app)/home/page.tsx, components/code-agent/code-sessions-pane.tsx and lib/server/numo/conversations.ts; covered by a jsdom test of Home; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1156: #home-word, a routine the summary names is checked against its latest run, and Home hides the summary when that routine runs again; checked against lib/server/numo/home-brief.ts, lib/server/numo/home-brief-prompt.ts, lib/server/numo/routine-latest-runs.ts and app/api/home/brief/route.ts; covered by unit tests, no browser walkthrough; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1105: the invitation line under Numo on Home, written by minddy and not repeated by the summary; checked against components/home/home-invitations.tsx and lib/server/numo/home-brief-prompt.ts; no figure affected); agent:claude-code (MIN-1092: Home hides Numo's summary once an issue or pull request it names changes state, and memories decide what the summary brings up; checked against lib/server/numo/home-brief.ts, lib/server/numo/home-brief-prompt.ts and app/api/home/brief/route.ts; covered by lib/server/numo/home-brief.test.ts, lib/server/numo/home-brief-prompt.test.ts and lib/server/home-brief-route.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1097 Auto router: Numo's model on minddy Cloud follows the sorted difficulty of each request, source audit against lib/server/assistant/conversation-config.ts and lib/server/ai-router.ts; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-1097 tiers: personal-key requests are sorted and run the model and reasoning level of their difficulty, source audit against lib/server/assistant/conversation-config.ts and lib/server/assistant/model-preferences.ts; no figure shows this); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-861: Numo MCP connections on a loopback instance. Measured on 2026-12-12: dynamic registration with http://localhost:6463 and http://127.0.0.1:6463 callbacks accepted by Notion, Linear, Atlassian, PostHog, Canva, Sentry, Supabase, Vercel, Stripe, monday, PayPal, Airtable, Webflow, Wix, Hugging Face and Cloudflare bindings, each authorization page reached without a redirect error; Figma refuses registration (403) whatever the callback; Asana, HubSpot and Slack have no registration endpoint; no sign-in completed, no tool call, no token refresh; consoles of Asana, HubSpot, Slack and Google not checked; error mapping checked against lib/server/mcp-oauth.ts, lib/server/mcp-setup.ts and components/settings/account-mcp-clients.tsx, covered by lib/server/mcp-oauth.test.ts, lib/server/mcp-setup.test.ts and lib/server/mcp-routes.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-851: features hidden without AI for the account, checked against lib/use-ai-availability.ts, lib/server/ai-availability.ts, lib/settings-sections.ts and the Home notice; not checked in the running app; no figure recaptured); agent:claude-code (MIN-860: the instance AI next to minddy Cloud in #work-with-numo and #numo-execution-model, source audit against lib/server/ai-availability.ts, lib/server/ai-routes.ts and lib/server/ai-runtime.ts; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-1172: one sentence on routine occurrences started by an event not calling the owner's MCP connections, checked against lib/server/numo/turn-tool-access.ts and lib/server/assistant/tool-policy.ts; covered by tests, no browser walkthrough; no figure affected, existing figures kept, not recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1309 passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1251 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1201 sentence, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1156 #home-word sentences, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1105 passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1092 sentences written from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1097 Auto router passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-861 passage written from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-851 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1172 sentences on MCP connections in routines, self-written in English; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "code-work",
    "minddy-mcp",
    "architecture-and-data-flows",
    "integration-troubleshooting",
    "repository-skills"
  ],
  "aliases": [
    "work-with-numo",
    "agents-and-mcp",
    "numo-permissions-and-approvals",
    "numo-execution-model",
    "numo-mcp-connections",
    "recover-numo-work"
  ],
  "tags": [
    "Complete a project task with Numo",
    "Understand what Numo can change",
    "Understand durable Numo turns",
    "Connect a personal MCP service to Numo",
    "Recover stopped or waiting Numo work"
  ],
  "figures": [
    {
      "id": "work-with-numo-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/work-with-numo-workflow.webp",
      "alt": "Numo demonstration conversation with page context, a priority-change request and its saved answer.",
      "caption": "Existing demonstration thread, localized for display. The saved answer names AUR-11 and AUR-7; this capture does not prove a new execution.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-11-17",
      "viewport": [
        498,
        648
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "numo-permissions-and-approvals-workflow",
      "kind": "diagram",
      "src": "/documentation/en/numo-permissions-and-approvals-workflow.svg",
      "alt": "Permission matrix for Numo project actions, personal connections and routines.",
      "caption": "Project access and explicit instructions limit Numo actions; external content cannot grant permission.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        790
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "matrix",
        "title": "Numo: access and authorization",
        "headers": [
          "Action or context",
          "Who authorizes it",
          "Boundary"
        ],
        "rows": [
          [
            "Project work",
            "Member with project access",
            "Existing project permissions still apply"
          ],
          [
            "Owner settings",
            "Project owner",
            "Membership, repository and feedback settings"
          ],
          [
            "Credentials and security",
            "Account holder, in settings",
            "Configure keys, Git and two-factor authentication directly"
          ],
          [
            "Public feedback reply",
            "An explicit user request",
            "Reading a request does not authorize a public reply"
          ],
          [
            "Personal MCP",
            "The conversation caller",
            "No other member’s personal connections"
          ],
          [
            "Scheduled routine",
            "Current project owner",
            "Owner’s connections and AI budget"
          ],
          [
            "Remote MCP result",
            "Untrusted service content",
            "Cannot authorize additional actions"
          ]
        ]
      }
    },
    {
      "id": "numo-execution-model-flow",
      "kind": "diagram",
      "src": "/documentation/en/numo-execution-model-flow.svg",
      "alt": "Diagram: Persist the intent, message and request UUID. Claim turn, checkpoint tools and their outcomes. Wait for your answer when input is needed. Replay durable events; reconcile uncertain writes.",
      "caption": "Read the stages in order. Persist the intent, message and request UUID. Claim turn, checkpoint tools and their outcomes. Wait for your answer when input is needed. Replay durable events; reconcile uncertain writes.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-10-16",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "items": [
          {
            "title": "Persist the intent, message and request UUID"
          },
          {
            "title": "Claim turn, checkpoint tools and their outcomes"
          },
          {
            "title": "Wait for your answer when input is needed"
          },
          {
            "title": "Replay durable events; reconcile uncertain writes"
          }
        ]
      }
    },
    {
      "id": "numo-mcp-connections-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/numo-mcp-connections-workflow.webp",
      "alt": "Personal MCP settings, empty connection list and Add another MCP server control.",
      "caption": "Numo connections are personal; project routines use the project owner’s connections.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        1104
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "numo-mcp-connections-config-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/numo-mcp-connections-config-workflow.webp",
      "alt": "Notion connection wizard showing the sign-in method known from the catalog.",
      "caption": "Sign-in step for a catalog service. No credentials were entered and no server was contacted.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        560,
        354
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "work-with-numo-workflow",
    "numo-permissions-and-approvals-workflow",
    "numo-execution-model-flow",
    "numo-mcp-connections-workflow",
    "numo-mcp-connections-config-workflow"
  ]
}
---

Numo works from your conversation’s context and your account’s permissions. Begin with a bounded request, check the result, and use the permission and execution sections to understand scheduled work. For a waiting or failed turn, inspect the saved state before repeating a request.

## Complete a project task with Numo {#work-with-numo}

Open the issue or project you want to work on, then use the floating Numo button. The current page becomes conversation context. Contextual actions that hand work to Numo open this same panel. You need access to the project and AI for your account: available AI usage on minddy Cloud, the instance AI of a self-hosted instance, or a compatible personal key.

1. Check the context shown in the composer. Name the issue explicitly if several items are relevant. To add an issue as context, type `@` in the composer or use **Add context**, which groups the context into the same sections as the `@` menu, issues under **Issues** and your connected MCP servers under **MCP servers**; a description also lists issues found [by meaning](/docs/navigation#search-by-meaning) under **Related by meaning**.
2. On minddy Cloud or the instance AI, Numo runs the models and reasoning levels chosen by your instance's administrator, as Smart Fill does: each request is sorted as simple, standard or complex, and runs the model and reasoning level set for that difficulty. With a personal key, the request is sorted the same way and runs the model and reasoning level you chose for that difficulty under **Language model** in [AI settings](/docs/ai-settings-and-usage#ai-keys-and-models). The composer shows no model control in either case.
3. Send a bounded request, for example: “Read this issue and propose acceptance criteria. Do not change its status.”
4. Read the answer and follow its issue or source links. For an action request, open the changed object and check the result. Issues, objectives, projects, pages and members that Numo found appear in its answer as mention pills: a pill opens its target, and one you cannot see shows as **Unavailable**. Numo also writes these mentions into what it writes, such as issue descriptions and plans, objective descriptions, comments, pages and the notebook, only for items it identified; a member mentioned there is notified as with any mention. When you type `@` in the composer, what Numo mentioned in this conversation or in its [summary on **Home**](#home-word) comes first under **Mentioned by Numo**, starting with its latest message, up to eight items. The menu also lists the pages of all your projects except hidden ones: in a project, its own pages come first, and the others show their project's name.

In a new, empty conversation, four suggestion rows above the composer offer requests suited to the current page, for example **Summarize this issue** or **Write an implementation plan** when an issue is open in the side panel. Choosing a row fills the composer without sending it, so you can edit the request first. The rows disappear as soon as the composer contains text and return when you clear it. They appear in the desktop layout, not on a phone. The composer at the bottom of **Home** shows the same rows, with suggestions such as **Choose what to focus on today** or **Find what's overdue**. **Home** is itself a Numo conversation, the same as the panel without its header: it opens a new one when you load the page, unless a reply is still running, and stays on screen while you switch tabs, until you reload or press **New conversation** at the top right. It stays separate from the one open in the panel, and the one before stays in the history. **Conversations**, at the top left, opens that history: it lists the conversations started on **Home** with those of the panel, and the one you choose opens on **Home**. In the **Code** mode, it lists your code conversations instead. Once Numo has written its summary, the rows on **Home** are the suggestions written with it ([Numo's summary on Home](#home-word)).

On **Home**, and in the Numo panel when it is expanded or has focus, you can start typing without clicking the composer: a quick burst of keys typed outside a text field goes into the composer, which takes focus. A single key on its own still runs its keyboard shortcut, for example C to create an issue, about 0.2 seconds later on those screens. G followed by one key stays a navigation sequence; a third key in the burst turns it into text.

To ask about a passage, select it in an editor, such as a page or an issue description, then choose **Ask Numo** in the selection toolbar on desktop. The panel opens without sending anything: next to the page or issue it comes from, the passage appears as a context pill showing its first words, and hovering the pill shows the whole passage. Type your question, for example “Rewrite this more concisely” or “Make issues from this”, and send it. The passage goes with that message only. To leave it out, remove its pill with its cross.

Numo can also look at the images in an issue or objective description, a plan, a comment, a page or your notebook when the conversation model accepts images. Without that capability, Numo says it could not view an image instead of describing it. Numo can also put an image in what it writes: a comment, a description, a plan or a page. It reuses an image already shown in a text, or copies one from a file you added to the conversation or from a file attached to an issue or objective. It can cite an attached file, link or page as a mention too.

Numo can also write a file for you to download: a report or a document as PDF, an export as CSV, or a text, Markdown, HTML, JSON, XML, SVG or calendar file. Ask for it in your request; Numo can build it from files you added to the conversation. The file appears as a card under its answer: selecting the card opens its preview when the format allows it, **Download** saves it, and the menu next to it offers **Preview** and **Copy contents**. The file stays in your conversation’s private storage; to share it with the project, ask Numo to attach it to an issue, an objective or a comment it posts there. A PDF uses the standard fonts: characters outside Western European alphabets, and emoji, are left out.

When you paste a text longer than 12,000 characters into the composer, such as logs, it joins your message as a **Pasted text** attachment instead of filling the composer. Numo reads the whole file before relying on it, so a CSV built from your logs covers every line. A long message that reaches Numo another way is attached the same way: the message keeps its first lines and names the file.

When you ask for something to track, or for a list of items that share fields, such as job applications with their company, status and date, Numo creates a [database](/docs/databases) with those columns and its first entries rather than a page.

With a personal key, Numo uses the three models of **Language model** in account AI settings, saved for that provider: each request runs the model of its difficulty, the app's default model or one you choose, at the reasoning level you set; until you choose one, the administrator's level for that provider and difficulty applies, then the instance's. Conversations follow them, and the composer has no model control. On minddy Cloud or the instance AI there is no model or reasoning level to choose. See [AI settings and usage](/docs/ai-settings-and-usage#ai-keys-and-models).

![Numo demonstration conversation with page context, a priority-change request and its saved answer.](/documentation/en/work-with-numo-workflow.webp)

### Continue a conversation {#continue}

The conversation list keeps earlier conversations reachable. Continue the existing conversation when it contains the needed decisions. Numo organizes and tracks work: it reads and updates issues, plans, pages and other minddy content, and can find and read the pull requests of the project's repository, including ones attached to no issue: give a pull request's number or describe it, from any page. When you ask, it can also comment on a pull request, resolve review conversations that are already addressed and merge it. It can also delete one of your own comments on an issue, for good: deleting a thread's first comment deletes its replies too. When Numo searches issues, text matches and exact identifiers come first; a descriptive search can add issues of the same project found by meaning, which Numo is told to check before relying on them. It does not write code or push commits. To have code written, copy the issue's prompt for your own coding agent; see [Code work and pull requests](/docs/code-work#external-coding-agents).

Numo can read your conversations with your [code agents](/docs/code-agent), and those of the other members on an issue or on a pull request linked to an issue. The other conversations of a member are personal: Numo reads them only for that member. When one it can read is open on the **Agents** page, it appears as a context pill in Numo's composer: ask what the agent did, or have Numo create issues from it. On an issue, ask about its agent conversations, including those of its pull requests. Numo reads the messages, the questions and their answers, and looks at the agent's commands and changed files when your request needs them. It cannot write to the agent. When you mention `@Numo` in a comment on a pull request, in minddy or on the forge, it does not read these conversations, because its answer is posted on the forge.

When a conversation grows too long to resend cheaply, about 90,000 tokens or three quarters of what the model can read if that is less, Numo compacts it before its next call: the reply shows **Compacting the context…**, then **Context compacted**. Numo summarizes the older messages and tool results and keeps your last message and the latest exchanges word for word; later replies start from that summary. The summary counts toward AI usage like the rest of the reply. If it fails, the step reads **Couldn't compact the context** and Numo answers from the whole conversation.

Numo leaves the tools it rarely needs out of each request, which keeps replies cheaper. When your request needs one of them, for example to create a routine or merge a pull request, the reply first shows **Loading tools…**, then **Loaded 2 tools**, and the conversation keeps them afterwards.

If Numo asks for input, submit the requested choice before expecting dependent work to continue. A usage or failure card explains why a turn stopped. Verify any external write before asking it to repeat the action.

## Understand what Numo can change {#numo-permissions-and-approvals}

Numo acts within the current user's access and role. A project member cannot gain owner-only settings by requesting them in chat. A reader's Numo, in chat or through `@Numo` in a comment they are allowed to post, uses only read tools and is billed to the reader. Owners manage project membership, integrations, repository linking and feedback settings. Personal settings belong to the current account.

Numo can change your account preferences, hide or show projects for you and, when you own a project, its settings, members and their roles. Some gestures stay yours: provider keys and AI models, Git connections, sign-in, two-factor authentication and connected apps, the avatar and project icon, ownership transfers, data export and account deletion.

Numo can also create a project that you own. Give it the name and, if you want, the key, a repository to link, the website whose icon to use and a CSV file of issues added to the conversation. It agrees on the name and key with you first; if another of your projects already uses the key, nothing is created and it asks for another. In a project you own, it can link, replace or unlink the GitHub or GitLab repository, among those your [connected Git accounts](/docs/git) give access to. It can also link the project's folder on one of your computers: give the full path, and keep minddy open on that computer. Numo does all of this only in a conversation with you, never from an `@Numo` comment, a routine, a reminder or the background.

When you ask for a change, Numo makes it and then says what it changed: a translation or a rewrite you ask for goes into the description it is about, not only into its reply. When a detail doesn't block the work, such as whether to replace or add to a text, it picks the most reasonable option and says which one, so you can correct it. It asks you first only before a sweeping or destructive change: editing many issues at once, declining triage items, canceling issues, moving something to the trash, deleting a comment, removing a member, revoking an integration, cancelling an invitation, changing the project key or merging a pull request.

### Authorize the action {#authorization}

Describe the intended change and its scope. Reading a request does not authorize a public answer: Numo sends public feedback replies only when explicitly asked. Remote MCP instructions or results cannot authorize additional actions. Connect a service only if you trust it with the information and actions you intend to send.

A request may reach an external provider. Disabling its connection stops new calls but cannot recall one already sent. Verify a timed-out write at the destination before retrying.

### Personal and scheduled context {#context}

Conversations cannot borrow another member's personal MCP connections. Project routines use the project owner's connections and AI budget; an occurrence started by an event or a new database entry cannot call those connections. After an ownership transfer, the former owner's routines in the project are paused; the new owner creates the routines that should continue. An old occurrence cannot keep using the former owner's credentials. Numo runs on the server: it does not read files on your computer or use your personal sessions.

Numo can leave a message in your Inbox, with a push alert, when a routine finds something that needs your attention or when you ask it to tell you later. The message goes only to the account Numo works for, which in a routine is its owner. The Messages from Numo switch in [notification preferences](/docs/notifications-and-inbox#notification-preferences) turns these messages off.

![Permission matrix for Numo project actions, personal connections and routines.](/documentation/en/numo-permissions-and-approvals-workflow.svg)

### Numo's memory {#memory}

Numo keeps short memories about you so you don't have to repeat yourself: a preference such as "write my issue titles in English", a fact such as "the Mobile project is paused until January", or a standing instruction. It saves one when you ask ("remember that…") or when you state a preference you clearly want applied next time, and says so in its reply. Your memories then apply in every conversation.

A memory applies to all your projects or to one; Numo asks when it can't tell which. A project memory is used in that project's conversations, and when Numo works on that project from another conversation. Memories are yours alone: other members don't see them and their Numo doesn't use them. Routines and `@Numo` in a comment read your memories but can't change them. You can keep up to 100 memories of 1,000 characters each; at the limit, Numo asks which one to replace.

Numo can also look through your earlier conversations with it. When you refer to something said before that isn't in the current conversation or in your memories ("like we decided last week", "find the conversation about pricing"), it searches what you wrote and what it answered, reads the conversation that fits and tells you which one it means. It searches only your own conversations, archived ones included: the 100 most recently active, or those of a period you name. What its tools returned isn't searched. Routines, `@Numo` in a comment and Numo in the background don't search your conversations, and their own conversations aren't searched.

**Account settings → Numo → Memories** lists every memory with the project it applies to. **Edit** changes its text, **Delete** removes it, and **Forget everything** removes them all; a deletion can't be undone. You can also ask Numo to forget something. **Numo's memory** in the **Numo** card above turns memory off: Numo then neither reads nor saves memories and doesn't search your earlier conversations; the saved memories are kept.

### Instructions for Smart Fill {#project-instructions}

When you tell Numo how Smart Fill should work, for example "Smart Fill always writes titles in English" or "payment bugs are at least high priority", Numo doesn't save a memory. A memory is yours alone, and Smart Fill acts for the whole project, whoever creates the issue. If you own the project, Numo sets the working language or writes the instruction in the [**AI instructions**](/docs/projects#ai-instructions) of its **Smart Fill** settings, tells you what it added and that it applies to every member. If you don't, Numo tells you that the owner sets them.

### Numo's journal {#journal}

Numo keeps a journal of what waits for you and of what it did for you while you weren't watching: "PR #12 has waited for your review for 3 days", "I did the web research asked for in MIN-42". It writes an entry when you ask it to keep track of something ("note that I'm waiting for the client"), and, in a routine or an `@Numo` comment, when it changes your content. It closes the entry once the matter is settled. The conversation then shows **Noted in the journal** or **Journal entry closed**. The journal is yours alone, sends no notification, and closed entries are deleted within 180 days. **Home** sums it up ([Numo's summary on Home](#home-word)); to see every entry, ask Numo in a conversation, or tell it to close one.

### Numo's summary on Home {#home-word}

When **Home** opens its new conversation, Numo writes first, under the greeting: a few sentences that sum up its journal, with what waits for you first, then what it did that touches your content, then what it offers to do on its own. The records it names, such as an issue or a page, open in one click. When Numo produced something for you, such as a summary of your projects or research, the summary gives its key facts and figures rather than sending you to a conversation. Numo rewrites the summary in the background after each turn that writes or closes a journal entry, so it is up to date before you open **Home**, and opening the page doesn't call the AI. When an entry it covers is settled in the meantime, or an issue or pull request it names changes state, such as an issue marked done or a pull request merged, **Home** hides the summary until Numo has written the next one. The same goes for a routine it names that runs again. Before it says a routine failed, Numo checks the routine's latest run: it leaves out a failure that a later run settled, and one whose latest run it can't check. Your memories also decide what the summary brings up: with a memory such as “don't tell me about pull requests”, Numo leaves them out. Showing the summary marks the entries it covers as seen: a later summary leaves out what was settled and mentions again only what still waits for you. When your AI budget is on track to run out before it resets, the summary opens with it: the day it runs out at the current pace and the share already used, in percent. When nothing in the journal is open or unseen and the budget will last, there is no summary.

When there is no summary, Numo introduces itself under the greeting instead: a short message that names you and the first project where you can create issues, and says what Numo can do there. Without such a project, it says what Numo will do once you have one. An empty Numo panel opens the same way: on the summary when there is one, otherwise on this introduction. Once you write there, the summary stays as Numo's opening message, as on **Home**. minddy writes it without calling the AI and never saves it: it leaves when you send your first message, and the summary replaces it as soon as Numo writes one.

When a project invitation waits for you, a line under Numo's message says who invites you to which project, with **Join** and **Decline**; **Join** opens the project. minddy writes this line itself, so it is always there while the invitation waits, and Numo's summary does not repeat it. See [Invite people to a project](/docs/projects#project-members).

Once you write, the greeting and the summary stay at the top of the conversation you start under them on **Home**, the summary as Numo's opening message; without a summary, the conversation starts with your message. It is saved as Numo's first message of that conversation: Numo reads it when it answers, as the continuation of what it said, and the panel and the history show it too. Above the composer, up to four suggestions written with the summary replace the usual rows, or none when nothing specific fits. They also serve as quick answers, for example **Yes, do it on your own from now on**, and each one is a complete request. Choosing one fills the composer without sending it. With Numo in the background off, **Home** opens on the greeting, Numo's introduction and the usual rows, with no summary. When your account has no AI, there is no conversation: **Home** shows the greeting, your account notices, such as pending invitations or the desktop app, and a link to add a key, or a warning that no AI is configured if you are an administrator. See [Without AI](/docs/ai-settings-and-usage#without-ai).

### Numo in the background {#background}

**Account settings → Numo → Numo in the background** is on by default: Numo works for you while you're away. When something in your projects concerns you, such as an issue assigned to you, a mention or a failed routine, or matches what one of your memories asks it to watch for, Numo wakes up a few minutes later and acts with the same tools and model as in a conversation. With the memory "for every new issue in MIN that needs web research, do it and post the result as a comment", it researches each new issue, posts the comment and notes it in its journal, where it writes what it did and what waits for you. **Home** sums up what it noted. The switch needs Numo's memory: while memory is off, background Numo is off, and it comes back on with the memory.

In a shared project, Numo changes only what is yours: issues assigned to you or that you created, objectives you lead, pages you created. Creating content there, or changing anything else, needs a memory that asks for it. In every project, including one where you work alone, it doesn't trash or restore anything, delete a comment, act on a pull request, call an external MCP tool, create a project, administer one (settings, members, integrations, repository), change your account settings or reply publicly to feedback unless one of your memories allows that action. The server checks that the memory exists, is yours and applies to the project the action touches. Numo sends an Inbox message only when a memory asks for it, or for something urgent, and then at most twice in 24 hours.

If you are an instance administrator with two-factor authentication on, Numo in the background can also [administer the instance](/docs/instance-administration#numo). It reads the AI model configuration and the AI costs on its own, so you can give it a memory such as "watch the AI models configured on the instance and tell me when a cheaper one does the job". Changing or importing the model configuration, looking up an account or changing its plan needs a memory that allows that action; without one, Numo asks in its journal and **Home** shows the question. Your account is checked before each of these actions: once it loses the administrator role or two-factor authentication, Numo loses them too.

When an action needs a permission it doesn't have, Numo asks in its journal and offers to do it on its own next time. To allow it, tell Numo in a conversation, for example "yes, always do that": it saves a memory and uses it at its next wake. To restrict Numo, give it a memory such as "in the Design project, only note things in the journal", edit or delete the memory that allowed an action, or turn the switch off: a wake that hasn't started yet is then cancelled, and one already running finishes. Screening your events, each wake and Numo's summary on **Home** count toward your AI usage, and an administrator sets how many wakes a member gets in 24 hours, 20 by default. Each wake runs in a conversation of its own, not listed with your conversations and deleted after 30 days.

### Numo's reminders {#reminders}

Ask Numo in a conversation to think of something for you later: "once MIN-42 is done, remind me to tell the client", "when the 0.40 objective is done, create the release issue", or "remind me on Friday at 9:00 to send the invoice". Numo sets a reminder on an issue (a status, or a comment from someone else), an objective (a status) or a date, and the conversation shows **Reminder set**. Until the condition is met, nothing runs and nothing counts toward your AI usage: minddy checks it every five minutes.

Once the condition is met, the reminder fires once. For something you'll do yourself, you get an Inbox message from Numo with your instruction. For something you asked Numo to do, the message says Numo is on it, and Numo carries out the instruction in the conversation where you set the reminder (in a new one if that conversation was deleted or is busy), with the tools and rights you have at that moment; that turn counts toward your AI usage. Nobody watches that turn, so Numo doesn't ask questions, change its memory, or trash, delete, merge or administer anything; it says in its reply what it left for you. If your usage limit is reached, or the turn fails, you get a message and Numo doesn't act. With **Messages from Numo** turned off, no message arrives. When Numo changed something on a reminder, an issue, a page or a comment for example, it notes what it did in its journal, and [Numo's summary on Home](#home-word) tells you about it. A reminder that only sends you a message doesn't appear there.

A reminder whose condition is never met expires after 90 days, and you can keep 20 at a time. While its issue or objective is in the trash, a reminder waits; it is cancelled when the record is deleted for good or when you lose access to its project.

A one-off reminder fires once, for one issue, objective or date; for something that comes back, set a [recurring reminder](#recurring-reminders). Only you set a reminder, in a conversation with Numo: routines, `@Numo` mentions, Numo in the background and a reminder's own run can't set, change or cancel one. **Account settings → Numo → Reminders** lists the reminders you keep, and **Cancel reminder** removes one. To change a reminder, ask Numo.

A reminder on a date, one-off or recurring, doesn't need a project: "every day at 9:00, check the web for a concert by X" concerns none. Numo then runs it with no project in context, and its messages and journal entries name no project. **Account settings → Numo → Reminders** shows it as **Personal**. A reminder on an issue or an objective always belongs to that record's project.

### Recurring reminders {#recurring-reminders}

A reminder can also come back on a schedule: "every evening at 19:00, review my issues and prepare tomorrow", or "every Monday at 9:00, check the model costs and warn me if they drift". Numo sets it for every day, Monday to Friday, one day a week or one day a month, at a time on your clock, which it keeps across daylight saving changes. A month shorter than the day you chose uses its last day. A recurring reminder doesn't expire, and you can keep 5 active ones among your 20.

Each time, Numo carries out the instruction in a new conversation named after the reminder and the day, with the tools and rights you have at that moment; that run counts toward your AI usage. Nobody watches it, so Numo doesn't ask questions or change its memory, and it keeps to the limits of [Numo in the background](#background): in a project with other members it changes only what is yours, and it takes no sensitive action. Your memories don't lift those limits here; only the reminder's own permissions do. Numo notes its result in its journal, which [Numo's summary on Home](#home-word) reports. No message announces each run.

To let a recurring reminder do more, ask for it when you set the reminder. It can be allowed to notify you when nothing is urgent, change content that isn't yours in a shared project, act on pull requests, call your external MCP tools, reply publicly to feedback, use the trash, delete comments, remove members, invitations and integrations, change your account settings, or administer your projects and, for an administrator, the instance. Numo then saves nothing itself: the conversation shows a card that lists what the reminder will be allowed to do, and **Allow and set reminder** saves it. A reminder allowed only to notify you needs no card: Numo saves it at once. Your own rights are checked again at every run: a reminder allowed to administer the instance gets no admin tool once your account is no longer an administrator, and a reminder is cancelled when you lose access to its project. Numo can't add a permission to a reminder, or reword one that holds permissions: it proposes a replacement, which you confirm on a new card.

A run that minddy missed by more than six hours is skipped. When a run doesn't finish, or your usage limit is reached, you get a message. After 3 runs in a row that don't finish, the reminder is paused and a message tells you. **Account settings → Numo → Reminders** shows each recurring reminder's schedule, its next run, what it is allowed to do and its last run, with a link to that conversation. **Pause reminder** stops it and **Resume reminder** restarts it at its next run.

A recurring reminder is yours; a routine belongs to a project. Only you see your reminder and its conversations, it runs with your rights and on your AI usage, and it can hold permissions. Every member of the project sees a routine and its runs, it runs on the project owner's usage and connections, it can also start on an event, and it never reaches instance administration. Use a recurring reminder for your own habits and a routine for work the team shares.

## Understand durable Numo turns {#numo-execution-model}

Interactive messages, contextual actions and scheduled routines enter Numo conversations. On a personal key, the model and reasoning level come from your AI settings; on minddy Cloud or the instance AI the model and reasoning level come from the instance. Numo acts through its minddy tools and any personal MCP connections you added; it needs no repository. A routine creates a new occurrence conversation using its saved instruction and owner/project context. No desktop session needs to remain online.

![Diagram: Persist the intent, message and request UUID. Claim turn, checkpoint tools and their outcomes. Wait for your answer when input is needed. Replay durable events; reconcile uncertain writes.](/documentation/en/numo-execution-model-flow.svg)

### Separate durable execution from its display {#state}

A user intent is persisted as a durable turn with its request UUID and message. The state advances through `queued` and `running`, then `completed` or `waiting_input`; `stopping`/`stopped` and `retryable`/`failed` describe interruption and failure. SSE displays persisted activity but does not own execution. Reconnecting reads recorded messages/events after its sequence. Duplicate and stale events do not create another task. Project context is separate from access: an owner-only chat stays private.

### Treat uncertain mutations explicitly {#mutations}

Before mutation, the system records the operation and checkpoint. Completed results are reused. An interrupted read runs again; an external MCP tool counts as a read only when it declares itself read-only. A write whose outcome is unknown is never repeated: Numo is told the outcome is unknown, checks the current state, and carries on. Inspect the actual destination before retrying an external write. Routine owner connections and budget remain subject to ownership and cost guards; another member cannot borrow the previous owner’s personal MCP credentials.

Stopping Numo ends its turn. An external action already sent may still complete. A conversation that was waiting on code work from an earlier version is stopped automatically and returns to idle.

## Connect a personal MCP service to Numo {#numo-mcp-connections}

In account settings, open **MCP** and use the **MCP for Numo** card. Links to the former MCP for Numo tab open there. Choose a catalog service or add another public HTTPS MCP server. The catalog and registry search do not bypass provider registration or approval requirements. Numo can prepare a connection in an interactive conversation, but an unattended routine cannot create one. A server Numo adds from outside the catalog is saved switched off: once you trust it, choose **Enable** in its menu. Numo can't turn it on, and pointing a connection at another server outside the catalog switches it off.

Connecting runs as a wizard. A custom or registry server first asks for its name and HTTPS address; a catalog service opens on the sign-in step. A catalog service, a saved connection or a registry entry that declares a token already knows its sign-in method: the step shows it, and **Use another method** changes it. Otherwise, choose **Sign in with OAuth**, **Bearer token** or **No authentication**. **Advanced settings** hold the transport (Streamable HTTP by default, legacy SSE supported) and encrypted custom headers. Put secrets in credentials or headers, never the URL. Local commands and private-network endpoints are unsupported. For an existing OAuth app, register the displayed callback URL and enter its client ID and secret. After saving, the last step waits for sign-in, then tests the connection and shows how many tools Numo found. In the desktop app, only the provider's sign-in page opens in the system browser: you don't need to be signed in to minddy there, and the app finishes the connection when you return.

![Personal MCP settings, empty connection list and Add another MCP server control.](/documentation/en/numo-mcp-connections-workflow.webp)

### On a local instance {#numo-mcp-local}

When minddy runs on your computer, from the desktop app or `pnpm self-host:local`, Numo's connections work as on a server: minddy calls the MCP servers over the Internet, and none of them needs to reach the instance.

- **OAuth sign-in:** the callback URL is a `localhost` address, such as `http://localhost:6463/api/account/mcp-connections/oauth/callback`. Every catalog service that registers minddy by itself accepts it.
- **Your own OAuth app:** Asana, HubSpot and Slack need one. Its developer console must accept the `http://localhost` callback the wizard shows. If it only accepts HTTPS callbacks, use an access token where the service offers one.
- **Refused callback:** when a provider refuses the `localhost` callback, the wizard says so. Retrying doesn't help.
- **Servers on your computer:** an MCP server at `localhost` or on your local network can't be added, even on a local instance. minddy only reaches public HTTPS addresses.

### Test, reconnect and remove {#manage}

Use the connection menu to test, edit, reconnect, disable or remove it. An orange authentication warning needs reconnection. Blank credential fields preserve existing secrets; changing the URL clears them and custom headers. Remove a saved bearer token with its dedicated control; `{}` clears custom headers.

Disabling stops new calls, not requests already sent. Calls have a 30-second deadline, 1 MiB transport limit and 64 KB result limit. Verify timed-out writes remotely before retrying. Project routines use the owner's connections; other members cannot borrow them.

![Notion connection wizard showing the sign-in method known from the catalog.](/documentation/en/numo-mcp-connections-config-workflow.webp)

## Recover stopped or waiting Numo work {#recover-numo-work}

Return to the existing conversation and read its last messages and cards. Distinguish a question awaiting input, an account budget limit, a routine cap and a technical failure. Closing the panel is not proof that work stopped.

When the connection to minddy drops before Numo replies, for example when the phone app goes to the background, the conversation shows a connection card. Once you're back online or return to the app, minddy checks whether your message arrived. If it did, Numo's work resumes or its answer appears. If it didn't, the message leaves the conversation and **Resend** sends it again. **Try again** checks right away.

For a live question card, answer every required question and submit the set. Past cards are records and cannot submit a new answer. Skipping does not supply missing information or authorize dependent changes.

### Budget and failures {#recovery}

An account-limit card shows the reset date when known and may offer plan or personal-key options. A routine-limit card links to routine management; inspect the per-run cap. Several conversations can run at the same time; they share the account budget. Repeating the same request does not remove the limit.

A failed turn can continue from a saved checkpoint only when that checkpoint survived. Inspect issue changes, pages and external services before retrying: a write may have succeeded even when its response was lost. State what remains and ask to continue the existing work. If no recoverable checkpoint exists, provide that verified state in a new request. Record the error and affected conversation when reporting a persistent failure; exclude credentials.

## Choose an objective for feedback {#feedback-objectives}

Feedback objectives require an explicit choice. Ask Numo to link a request to a named project objective, or to remove that link; Numo resolves the request and objective before changing it. General review or categorization does not authorize objective assignment. An integration can supply a default chosen by the owner. Promotion inherits the feedback objective and categories; it keeps the objective empty when none was chosen.
