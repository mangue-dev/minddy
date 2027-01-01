---
id: agents-and-mcp
title: Numo and MCP
summary: Work with Numo in minddy and connect external agents or personal MCP tools.
category: automation
audience: both
tags: [agent, mcp, oauth, codex, claude, cursor]
lastReviewed: 2026-12-30
---

Numo is minddy's built-in conversation for understanding and acting on project work. The floating Numo button is the one place conversations live: it opens the Numo panel, adds the current page as context, and keeps every conversation reachable from its conversation list. Contextual actions such as **Ask Numo** enter this same conversation instead of opening a separate agent destination, and links to the retired dedicated Numo page open the panel too.

On minddy Cloud, Numo runs the model and reasoning level the instance's administrator configured for the assistant, and users cannot change them; with a personal API key for Numo, the user chooses the conversation's model and reasoning level in the composer. When a conversation grows past about 90,000 tokens (or three quarters of the model's context window when that is smaller), Numo compacts it before its next call: it summarizes older messages and tool results, keeps the latest message and exchanges verbatim, stores the summary on the conversation, and shows the step as "Compacting the context…" then "Context compacted". Numo organizes and tracks work: it reads and updates issues, plans, pages, objectives (including their comment threads), feedback, cycles and routines, and it can read, comment on, update and merge linked pull requests. Numo does not write code, push branches, run tests or open pull requests. To have code written, copy an issue's prompt for your own coding agent and connect that agent to minddy through MCP.

Numo can write a file to download (PDF, CSV, Markdown, text, HTML, JSON, XML, SVG or calendar), built from the conversation and the files added to it. The file shows as a card under its answer with **Download**, **Preview** and **Copy contents**, and selecting the card opens the preview; it stays in the user's private conversation storage until Numo is asked to attach it to an issue, an objective or a comment. PDFs use standard fonts, so characters outside Western European alphabets and emoji are left out.

Stopping Numo stops its turn. An external action already sent may still complete. Conversations that were waiting on code work from an earlier version are stopped automatically and return to idle.

Routines are scheduled Numo requests, or a code agent on a schedule (below). Each occurrence starts a new Numo conversation with the saved instruction and project context. Numo uses Minddy tools and, in an occurrence that runs on schedule or that the owner starts with Run now, the owner's MCP connections; an occurrence started by an event or a new database entry cannot call them. Numo does not change repository code. When a step cannot be done, such as a connection that fails, the occurrence names the checks it did not make and leaves the owner a message. The conversation records the result and any request for user input.

A routine can run a code agent instead (Claude Code, Codex, OpenCode, Google Antigravity, GitHub Copilot, Kimi Code or an agent the owner added): in Start from scratch, from an example under Code or a workflow under Workflows on the project's Routines page, or on the routine's page next to What runs this routine. Its owner chooses Code, then one of their own computers, the folder, the agent, its account when it has several, its model and its reasoning. It runs on a schedule only, on the owner's subscription to that agent, with full access to the computer and without ever asking a question or a permission. The computer must be on, with minddy 0.60.3 or later (desktop app open or runner running). Otherwise the run waits and the latest missed one starts when the computer is back, within 7 days, unless Catch up on a missed run is off. Each run's conversation shows only in the routine's history, to its owner. Numo and MCP connections cannot create such a routine or change its instruction or trigger: the person does it.

Numo can read the conversations a project's members hold with their code agents on the Agents page: the one open there becomes a context pill, and on an issue Numo finds its conversations and those of its pull requests. When the user asks Numo in a conversation to launch an agent, or to write or fix code, with or without an issue, Numo starts one without asking for a confirmation, with the agent, model, permissions and worktree setting they last chose, and gives the link to its conversation. For a code review, when the user names no agent, Numo offers to start one. It never starts one on its own, nor from an `@Numo` mention, a routine, a reminder or background work. It cannot write to the agent once the conversation has started, and when mentioned in a pull request comment, in minddy or on the forge, it does not read these conversations, because its answer is posted on the forge. External tools read them through MCP with `minddy_list_agent_conversations` and `minddy_get_agent_conversation`.

Numo can create a project, owned by the user who asks, only when they ask for one. It agrees on the name and the key (2 to 5 letters) first; a key already used by another of the user's projects is refused and nothing is created. The same request can link a GitHub or GitLab repository, take the icon of a website and import issues from a CSV file added to the conversation. In a project the user owns, Numo can link or unlink repositories (a project can have several), among those the Git accounts connected in Account settings → Git give access to; only the user connects an account. Numo can also link the project's folder on one of the user's own computers when they give its full path and minddy is open there. External agents do the same through MCP with `minddy_create_project`, `minddy_list_repositories`, `minddy_link_repository`, `minddy_unlink_repository` and, for an agent minddy started on the computer, `minddy_link_project_folder`. Numo does all of this only in a conversation with the user, never from an `@Numo` comment, a routine, a reminder or the background.

Numo and external agents can also change the icon of a project the user owns (`set_project_icon` for Numo, `minddy_set_project_icon` through MCP), at the user's request: from an image of the project, from a website whose icon is taken, or back to the generated icon. For Numo, the user adds the image to the conversation; an external agent sends a file from its computer with `minddy_upload_image` first. The previous image is not kept, and a refused image or website leaves the current icon in place.

minddy also exposes an OAuth-based MCP server for external tools. This is how coding agents such as Claude Code, Codex or Cursor work with minddy: they can read issues and their context, update status and properties, write plans and comments, create linked issues and objectives, and work with project pages, feedback posts, cycles, routines, and the task notebook. The MCP setup page provides the endpoint and setup instructions for supported clients. When an MCP client or Numo searches a project's issues (`minddy_list_issues` with `query`, or Numo's issue search), text matches and exact identifiers come first; a descriptive query can then add issues of the same project found by meaning, marked `match: "semantic"`, which should be read before being relied on. That search by meaning is billed to the connected account as "Issue search" and is skipped when the account turned off "Index issues". The MCP server and Numo are available on every plan; available AI usage and model choices depend on the account plan or an optional personal API key.

A project keeps its passwords, tokens and small files such as `.env` in its settings, under **Secrets**, encrypted. The owner and the people the owner chooses can open all of them; the other members see only whom to ask. An external agent can add one with `minddy_create_secret` when the user asks and has access: the tool returns an address that the agent's shell sends the value to, so the value is never in the conversation. No agent can list or read secrets, and Numo has no access to them: when asked for a password or a token, Numo points to that tab, and never asks for the value in a conversation.

## Connect Numo to an MCP server

In **Account settings → MCP for Numo**, choose a service or
select **Add another MCP server**. The catalog is a shortcut, not an allowlist:
unlisted public HTTPS servers work through the same connection flow, and the same
search also reaches servers in the public MCP registry. The catalog includes
Notion, Linear, GitHub, GitLab, Atlassian, Slack, Asana, Canva, Sentry, Supabase,
Vercel, Stripe, HubSpot, Dropbox, Box, ClickUp, Airtable, Webflow, and many more.
Services open a connection dialog with their configuration already filled in.
Provider prerequisites and setup links appear when needed.

minddy does not offer Gmail and the other Google Workspace services (Drive,
Calendar, Docs, Sheets, Slides, Chat, Contacts), or Figma: their provider must
validate minddy as a client before a connection can succeed. Neither the catalog
nor the registry search lists them, and Numo says so when asked. A connection
that already exists keeps working, and you can still add one of these servers
with **Add another MCP server** and its address if you have your own OAuth app
with that provider.

Numo can do this setup for you in a conversation: ask it to configure a service
("configure the Notion MCP") and it resolves the service in the catalog, checks
the provider's current prerequisites online first (an OAuth app to register, a
developer-preview or approval program, per-service restrictions), then creates
the connection enabled and waiting for authentication. It answers with the exact
remaining step — usually the provider's OAuth authorization link to open right
away, or where to enter credentials such as a bearer token or an OAuth app's
client id and secret. Connections created this way appear in Account settings →
MCP for Numo like any other, where they can be edited, tested, disabled or
removed. An unattended routine cannot create connections: this setup only runs
in a conversation with you.

Choose **Sign in** to add the service and open the provider's OAuth flow. In the desktop app, only the provider's sign-in page opens in the system browser, which needs no minddy session; the app finishes the connection when the provider sends the user back. An
installed OAuth connection that is not authenticated shows an orange triangle;
hover or focus it to see its status, then use **Reconnect** to try again. Minddy
supports discovery, dynamic registration, PKCE, and refresh tokens. Providers that
require an existing OAuth application can use the client ID and secret under
**Advanced settings → OAuth app settings**; register the callback URL shown there with the provider.
For a Google server added this way, the account needs developer-preview
access and an OAuth app: in Google Auth Platform, create a **Web application** client
with the callback URL, select **Use this client for an AI-powered agent**, and
add the scopes Google's guide lists for that service to the consent screen.
minddy requests those scopes and offline access, so the connection keeps
working after the first hour. Without a client ID and secret, signing in stops
with a message asking for the OAuth app. Slack requires an internal or Marketplace app, and Asana requires a
registered MCP app. An entry in the catalog does not bypass these provider
restrictions. Vercel needs no setup: minddy identifies itself with a Client ID
Metadata Document, and Vercel's consent screen shows minddy's name, logo and
domain before you approve the connection.

Alternatively, choose **Bearer token** or **No authentication** in advanced settings. These settings
accept encrypted custom headers, such as `X-API-Key`, and legacy **SSE** transport;
**Streamable HTTP** is the default. URLs can include non-secret configuration
parameters such as Supabase's project scope. Put credentials in authentication or
custom headers, never in the URL. Local commands and private network endpoints
are not supported by this server-side connection flow.

On an instance that runs on the user's computer (the desktop app's local
instance or `pnpm self-host:local`), connections work the same way: minddy calls
the MCP servers over the Internet, and none of them needs to reach the instance.
The OAuth callback URL is then a `http://localhost` address. Every catalog
service that registers minddy by itself accepts it; Vercel uses that
registration too, since a metadata document needs an HTTPS address. An OAuth
app the user registers (Asana, HubSpot, Slack, Google) must accept the
`localhost` callback. When a provider refuses it, signing in from that instance
cannot work, and retrying does not help: use an access token where the provider
offers one. An MCP server on the user's computer or local network cannot be
connected, even from a local instance.

Use the connection's menu to edit, test, disable or remove it. **Minddy MCP** is
the separate account tab for connecting external assistants such as Claude or
Codex to Minddy. Connections for Numo belong to your account and work across
projects in Numo conversations and scheduled requests. The code agents
that minddy runs on your own computers (Claude Code, Codex, OpenCode, Google
Antigravity, GitHub Copilot, Kimi Code and those you add) can use them too,
through minddy: ask for the service, or mention the connection with `@`. A
computer that has been shared, a teammate's agent and external MCP clients do
not get them. Disabling a connection turns it off for Numo and the code agents.
Only connect servers you trust with the information and actions you ask Numo to
send. Remote descriptions and results cannot authorize additional actions.

Project routines use the project owner's connections, including saved OAuth
refresh tokens, in occurrences that run on schedule or that the owner starts
by hand; an occurrence started by an event or a new database entry cannot call
them. A conversation continued by another member cannot use the
original owner's personal connections. A routine whose project ownership has
changed cannot use the previous owner's connections; start a new occurrence
under the current owner.

Edit, disable, or remove a connection at any time. Disabling or removing stops
new calls; a request already sent may still finish. Secrets are encrypted with
`AI_KEY_ENCRYPTION_SECRET` and never returned to the browser.
Blank credential fields preserve existing values. Changing the URL clears saved
credentials and headers. Use **Remove saved token** to clear a bearer token, or
enter `{}` in custom headers to remove them. Reconnect if OAuth access expires or
is revoked. Concurrent OAuth operations on the same connection are serialized by
a database lease to protect rotating refresh tokens.

Calls have a 30-second deadline, a 1 MiB transport limit, and a 64 KB tool-result
limit. Discovery is paginated. If a remote write times out, verify its outcome on
the server before retrying: it may already have completed.
