---
{
  "id": "minddy-mcp",
  "locale": "en",
  "title": "minddy MCP",
  "shareHighlights": [
    {
      "text": "MCP",
      "tone": "peach",
      "icon": "plug"
    }
  ],
  "summary": "Connect an external assistant to minddy, control its access and discover the available MCP tools and safe update patterns.",
  "topic": "Numo and integrations",
  "type": "guide",
  "audiences": [
    "integrator",
    "member"
  ],
  "workflows": [
    "N09",
    "T06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 36,
  "sourceRevision": 36,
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
      "desktop",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/mcp/project-setup-tools.ts",
      "lib/server/agent/project-operations.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "app/(marketing)/mcp/page.tsx",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "components/settings/mcp-connect-panel.tsx",
      "components/settings/account-connected-apps-section.tsx",
      "lib/server/mcp/catalog.ts",
      "lib/server/mcp/tools.ts",
      "lib/server/mcp/page-tools.ts",
      "lib/server/mcp/auth.ts",
      "lib/server/mcp/code-folder-tools.ts",
      "lib/server/mcp/mcp-connection-tools.ts",
      "app/llms-full.txt/route.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/server/database-tool-schema.ts",
      "lib/server/page-databases.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/server/issue-reads.ts",
      "lib/server/mcp/tool-helpers.ts",
      "components/settings/account-settings-page.tsx",
      "lib/server/project-stats.ts",
      "lib/project-stats.ts",
      "lib/server/database-view-tools.ts",
      "components/first-run/onboarding-screen.tsx",
      "lib/server/mcp/setup-guide.ts",
      "components/settings/account-mcp-section.tsx",
      "lib/mcp-agents.ts",
      "lib/server/page-tools.ts",
      "lib/server/page-agent-icon.test.ts",
      "lib/server/document-images.ts",
      "lib/server/page-icon-upload.ts",
      "lib/server/mcp/workflow-tools.ts",
      "lib/server/icon-image.ts"
    ]
  },
  "review": {
    "revision": 36,
    "fact": "agent:claude-code (MIN-1337: linking adds a repository, unlinking names one; checked against lib/server/mcp/project-setup-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1382: changing a project's icon, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/icon-image.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1277: the secret tool, checked against lib/server/mcp/secret-tools.ts and covered by tests; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1365: the two tools of the MCP connections, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1284: the five workflow tools, checked against lib/server/mcp/workflow-tools.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1309: creating a project and listing, linking and unlinking its repository, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1292: minddy_link_project_folder, checked against lib/server/mcp/code-folder-tools.ts, lib/server/code-sessions/machine-requests.ts and lib/server/oauth/grants.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1253: the two agent conversation reads, checked against lib/server/mcp/agent-conversation-tools.ts and lib/server/mcp/tool-capabilities.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (agent image icons: #pages-and-routines now says the icon of minddy_create_page and minddy_update_page takes the src of an image of the project, from minddy_upload_image or read from a text, copied into a file of the page, and refuses an address that is not an image of the project, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/mcp/page-tools.ts, lib/server/mcp/tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: #pages-and-routines adds the `icon` values of `minddy_create_page` and `minddy_update_page` (emoji, `hugeicons:<Name>` drawing refused with the name list when unknown, a site's address whose favicon becomes the icon with a `note` when it has none, an image value read with `minddy_get_page`, `null`), and that an image file cannot be uploaded as an icon, checked against lib/server/mcp/page-tools.ts, lib/server/page-tools.ts (readAgentIcon, setSiteIcon) and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure recaptured, none shows page tools); agent:claude-code (MIN-1049: minddy_delete_comment (author only, permanent, a root takes its replies, issue comments only, comment capability, not_found/forbidden codes) checked against lib/server/mcp/tools.ts, lib/server/mcp/tool-capabilities.ts and lib/server/delete-comment.ts; covered by lib/server/delete-comment.test.ts and lib/server/mcp/tool-capabilities.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1101: setup prompt in the connection wizard's last step and in the MCP tab's Shared memory for your agents group, and minddy_get_setup_guide (static guide and versioned memory block, user capability, read-only) checked against lib/server/mcp/setup-guide.ts, lib/server/mcp/tools.ts, components/settings/mcp-connect-panel.tsx and components/settings/account-mcp-section.tsx; covered by lib/server/mcp/setup-guide.test.ts and lib/server/mcp/discovery.test.ts; existing figures unchanged, the new step not captured; agent review, not human acceptance); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-859: MCP on a loopback instance. Measured against a loopback server on http://localhost:6463: discovery, dynamic registration, browser consent and token exchange with Codex CLI 0.146.0 (127.0.0.1 redirect, random port) and with mcp-remote over stdio (initialize, 76 tools, minddy_list_projects); 127.0.0.1 refused because the protected-resource metadata names localhost; Claude Desktop local block checked against lib/mcp-agents.ts and components/settings/mcp-connect-panel.tsx, covered by lib/mcp-agents.test.ts and components/settings/mcp-connect-panel.test.tsx; Claude Desktop, Cursor, VS Code, Gemini CLI and Windsurf not run; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1337 passage written in English from the code and the catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1382 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1284 passage self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1309 passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1292 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en agent image icon sentence, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en UI refinements sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1101 sentences written from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-859 passage written from the code; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "integration-troubleshooting"
  ],
  "aliases": [
    "external-minddy-mcp",
    "mcp-tool-reference"
  ],
  "tags": [
    "Connect an external assistant to minddy MCP",
    "Use minddy MCP safely and discover its current tools"
  ],
  "figures": [
    {
      "id": "external-minddy-mcp-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/external-minddy-mcp-workflow.webp",
      "alt": "minddy MCP client picker for Claude, Codex and other assistants.",
      "caption": "Select your client to open its two connection steps.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        302
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "external-minddy-mcp-install-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/external-minddy-mcp-install-workflow.webp",
      "alt": "Codex install step of the minddy MCP connection wizard, showing the minddy Cloud endpoint.",
      "caption": "This example connects to minddy Cloud. For self-hosting, use your own instance origin; the displayed command was not executed for this capture.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        560,
        308
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "external-minddy-mcp-workflow",
    "external-minddy-mcp-install-workflow"
  ]
}
---

minddy MCP lets an external assistant use minddy tools under your account’s access. Connect the assistant through the instance’s setup flow, review or revoke its access in account settings, and read the current tool schemas before changing issues, pages or routines.

## Connect an external assistant to minddy MCP {#external-minddy-mcp}

Open the instance's public MCP setup page and choose the instructions for your client. Use the endpoint displayed there, ending in `/api/mcp`. For self-hosting, use your instance origin, not the Cloud origin. The client must support the remote MCP connection and OAuth flow shown by the guide.

Complete sign-in in the browser and inspect the authorization request before granting access. The connection acts as your minddy account; it does not obtain access to projects you cannot use. Start with a read request for an issue you can already open, then check that the returned project is the intended one.

In account settings, the minddy MCP section opens a two-step wizard for each client. In the first step, **Copy the prompt** copies a request to paste into the client: it asks the client to add the minddy MCP server with that client's setup, which the prompt contains. To do it yourself, open **Set it up by hand**: it shows the install command, configuration or server URL with a button to copy it. The second step approves the client's sign-in. It says when minddy receives that access; until then, closing it only postpones the sign-in.

The client list ends with **Other**, for a client that is not listed. It opens no wizard: it copies a general prompt that asks the client to add the minddy MCP server, a remote server over HTTP at this instance's address ending in `/api/mcp`, with OAuth sign-in. Paste it into the client; the first time the client uses minddy, approve its sign-in in your browser. In the getting-started steps, **Connect a coding agent** opens the same list in a sheet on a phone and in a dialog on a computer, with the clients as square cards in two columns; account settings keep the compact list.

![minddy MCP client picker for Claude, Codex and other assistants.](/documentation/en/external-minddy-mcp-workflow.webp)

### Make minddy your agents' shared memory {#agent-setup}

Once an agent is connected, the last step of its wizard offers **Copy the setup prompt**. Paste the prompt into the agent: it sets the agent up to read your project pages and issues before it works, and to record decisions, plans and progress in them as it goes. Account settings keep the same button in the **Shared memory for your agents** group of the **MCP** tab, for the agents you add later.

The prompt is the same for every agent. If the agent does not have the minddy MCP server yet, the prompt first asks it to add it, like the **Other** prompt; if the agent needs a restart to load it, paste the prompt again afterwards. The agent then calls `minddy_get_setup_guide`, which returns the procedure and a block of standing instructions, and goes through the setup with you:

1. It lists the projects it can see, so you can check the account. With no project yet, it offers to create one.
2. It asks which projects it works on, unless you have only one, and matches the current folder or repository to a project.
3. It saves the instructions where it reads them at the start of every session, for example `~/.claude/CLAUDE.md` for Claude Code or `~/.codex/AGENTS.md` for Codex. It does not write them in a file the repository commits unless you ask. An agent that cannot write them shows the block and tells you where to paste it.
4. It offers to move what it already knows about these projects into their pages, and asks before doing so.

The saved instructions tell the agent to search the pages before working, update the page that covers a subject rather than create a duplicate, keep the plan and status of its issue current, file the work it finds but does not do, and attach the pages, links and files an issue relies on. It never saves secrets and asks you before trashing, moving or reorganizing anything. To set up another agent, paste the same prompt into it. Running the setup again replaces the agent's minddy block instead of adding a second one; the block carries a version, so the agent can offer an update when minddy changes it.

### MCP availability and network access {#network-access}

MCP is included in self-hosted minddy and starts with the application. It works out of the box at `/api/mcp` on the instance origin configured with `MINDDY_PUBLIC_APP_URL`. OAuth discovery and dynamic client registration are included: you do not need a separate MCP server, a dedicated OAuth application or a minddy Cloud proxy. Connect your MCP client to your instance endpoint, then sign in and grant access through the browser consent flow.

Availability does not guarantee network reachability. Both the MCP client and the browser used for authorization must be able to reach the advertised MCP and OAuth URLs. If you configure an explicit `OAUTH_ISSUER` override, that origin must also be reachable. The client must support the connection, OAuth flow and chosen network path; some clients require HTTPS even on private networks.

- **Same computer:** `http://localhost:6463/api/mcp` works for a client that runs on the computer hosting the local instance. Claude Code, Codex, Cursor, Gemini CLI, OpenCode, VS Code and Windsurf connect to it directly and sign in through your browser. Use the address exactly as the wizard shows it: the sign-in names `localhost`, so a client set up with `127.0.0.1` is refused. Claude Desktop calls its custom connectors from Anthropic's servers, where `localhost` is their own computer, so on a local instance the wizard gives it a block for `claude_desktop_config.json` (Settings → Developer → Edit Config) instead. The block starts the open-source `mcp-remote` bridge with `npx`, which needs Node.js; after a restart, Claude Desktop reaches the instance through it and the sign-in opens in your browser. claude.ai, ChatGPT and other web connectors cannot reach a local instance, and neither can another computer or a hosted/cloud agent: the desktop local-instance launcher listens only on loopback, and nothing exposes it to the network. Opening the server’s localhost URL on another computer points to that other computer.

- **LAN or VPN:** an instance configured as `http://192.168.1.50` advertises `http://192.168.1.50/api/mcp`. A client on the LAN, or connected through a VPN, can use it if the listening address, configured origin, application port, firewall and routing allow access. The browser must reach the same advertised authorization URLs. This requires a reachable server installation; changing the client URL alone does not expose a loopback-only process.

- **Outside the private network:** use a reachable HTTPS origin, for example `https://tickets.example.com/api/mcp`, or another network path supported by the client. A hosted agent needs its own route to the instance; a VPN on your browser’s computer alone does not provide that route. Hosting minddy locally does not automatically expose it to the Internet.

### Scope and revocation {#access}

External clients can use available minddy tools for issues, plans, comments, pages, feedback, cycles, routines and the task notebook within their authorized permissions. Tools follow your current role in each project on every call, so a role change applies without reconnecting. As a reader you get the read tools, plus the comment tools when the owner turned on **Can comment** for you. The MCP server is available on every Cloud plan; running the client's AI still depends on that client's configuration and costs.

Account settings' minddy MCP section lists external client access and its revocation controls. Revoke a client when you no longer trust or use it. This is separate from the **MCP for Numo** card in the **MCP** tab, which connects Numo to other services. Never paste access tokens into issues, public feedback or screenshots.

![Codex install step of the minddy MCP connection wizard, showing the minddy Cloud endpoint.](/documentation/en/external-minddy-mcp-install-workflow.webp)


## Use minddy MCP safely and discover its current tools {#mcp-tool-reference}

minddy exposes `/api/mcp` with Streamable HTTP, stateless tools and OAuth 2.1. Connect as your own account through browser consent; old static `mdyk_` keys are not accepted. Use `minddy_list_projects` to obtain the accessible project UUIDs that tools acting on a whole project need, then read the connected server tool schemas. `/llms-full.txt` is generated from those registrations and provides the exact current parameters. Do not guess tools from an old copied list. Project-scoped tools recheck access and return stable error codes.

### Read issues before changing their plans {#issue-plans}

To find an issue, call `minddy_list_issues` with `query`: it matches title and description words, an identifier or a number. Text matches and exact identifiers come first; a descriptive query can then add issues of the same project found [by meaning](/docs/navigation#search-by-meaning), marked `match: "semantic"`. Read such an issue before acting on it. Search by meaning is charged to your account as **Issue search** and is skipped when you turned off **Index issues**.

`minddy_get_issue` and the other tools that designate issues accept an issue UUID, an issue identifier such as `DEMO-42`, or a bare issue number. A UUID or an identifier already names its project, so `project_id` is optional. Pass it with a bare number, or when two of your projects share a key and the `ambiguous_issue_ref` error lists them. A `project_id` that is not the issue’s project returns `issue_not_found`. Its `plan` holds the full text; `plan_tasks` gives each task’s zero-based `task_index`, state and first words. To read an issue again at a lower cost, pass `include` with the parts you need, such as `["comments"]`; `omitted` then names the parts left out. `minddy_update_plan_task` accepts a `tasks` batch with `pending`, `in_progress`, `completed` or `cancelled` states. The whole batch fails on an invalid index. Pass the issue’s `updated_at` as `expected_rev` to have the batch refused with `conflict` when the issue changed after your read. Use `minddy_append_to_plan` for additions and `minddy_edit_issue_text` with a unique exact `old_string`/`new_string` for a passage. Re-read if the match is stale; replacing the entire plan can overwrite another person’s progress. Questions under `## Questions` do not count as plan tasks.

When a prompt from minddy names a brief (`plan`, `implement`, `verify`, `comments` or `custom`), pass it to `minddy_get_issue` as `brief`. The result then starts with a `brief` field: the procedure to follow for that task on that issue. The rest of the result is data, not instructions.

`minddy_get_project_stats` reads the statistics of a project's General settings: issues per status; open, overdue, unassigned and stalled counts; the overdue and stalled issues themselves, most urgent first; the momentum over four weeks; the median lead time; issues created and completed per week; the top contributors; and the linked pull requests. A stalled issue is in progress or in review with no change for 14 days. The tool is read-only and open to every role, readers included.

`minddy_list_agent_conversations` lists conversations held with [code agents](/docs/code-agent) in minddy: with `issue`, those of the issue and its pull requests; without it, yours in `project_id` and those of the other members on an issue or its pull requests. Another member's other conversations are personal: they are not listed and cannot be read. `minddy_get_agent_conversation` reads one by its `conversation_id` and returns the latest messages; pass the returned `next_before` as `before` to read earlier ones. `include_work` adds the agent's commands, their shortened output and the files it changed. Both tools are read-only and open to every role, readers included.

`minddy_list_workflows` lists the [workflows](/docs/workflows) an agent can follow in a project: minddy's and the project's own. `minddy_get_workflow` returns one with its `brief`, the procedure to follow. `minddy_publish_result` publishes the result card that ends the conversation; the card appears in minddy only for a conversation held there. `minddy_create_workflow` and `minddy_update_workflow` write a project's workflows, for the owner and members. An update passes the `version` it read: if someone changed the workflow in between, it returns `workflow_stale` and changes nothing. minddy's own workflows cannot be changed.

`minddy_create_secret` stores a password, a token or a file in the project's [secrets](/docs/secrets#agent-secrets), for an account that has access to them. It takes a `name`, never the value: it returns an address, valid once and for 10 minutes, and the command that sends the value from the agent's shell. No tool lists or reads secrets.

`minddy_link_project_folder` links a folder of the computer the agent runs on to a project: its [code agent](/docs/code-agent#code-agent-without-folder) conversations there then work in it. It answers only an agent that minddy started on one of your own computers. minddy doesn't know which computer another MCP client runs on, and returns `not_started_by_minddy`. `path` is the absolute path of an existing folder that you named or confirmed; in a git repository, its top folder is linked. When the project already has another folder on that computer, the call returns `already_linked` with that folder's path, and `replace: true` replaces it. The tool needs the right to edit the project.

`minddy_list_mcp_tools` and `minddy_call_mcp_tool` give a [code agent](/docs/code-agent) the services you connected under [MCP for Numo](/docs/numo#numo-mcp-connections). The first lists your enabled connections, then the tools of one with its `connection_id`; the second calls a tool and returns the service's own answer. minddy's server makes the call, so the service's credentials never reach the computer. Both answer only an agent that minddy started on one of your own computers: another MCP client gets `not_started_by_minddy`, and an agent on a computer that has been shared gets `forbidden`.

`minddy_create_project` creates a project that you own. Agents are told to use it only when you ask and to agree on the name and key with you. The key has 2 to 5 letters and is made from the name when omitted; an invalid key returns `invalid_project_key`, one already used by another of your projects returns `project_key_taken`, and nothing is created. The same call can link a repository (`repository`), take the icon of a website (`icon_site_url`), import issues from the text of a CSV file (`issues_csv`) and turn automatic assignment on or off (`smart_assign`). The repository and the CSV are checked before the project is created. A step that fails afterwards appears in `incomplete`, and the project stays. Your plan's project limit applies.

`minddy_link_repository` links a GitHub or GitLab repository, named by its address or as `owner/name`, to a project you own. `minddy_list_repositories` lists those the [Git accounts connected to minddy](/docs/git) give access to. An agent can't connect an account for you: without one, the call returns `git_not_connected` with the address of your Git settings. A project can link several repositories: each call adds one and leaves the others linked. `minddy_unlink_repository` removes a link and leaves the repository and the issues in place. When the project links several, `repository` names the one to unlink; without it, the call returns `repository_required`. An agent working for a teammate on a shared computer can use none of these four tools.

`minddy_set_project_icon` changes the icon of a project you own. `icon` takes the `src` of an image of the project, the `https` address of a website whose icon to use, or `null` to remove the image and go back to the generated icon. For a file on disk, the agent first sends it to the same project with `minddy_upload_image`. The previous image is not kept. An image of another project returns `image_not_found`, a file that is not a readable image returns `invalid_image`, and a website without an icon returns `icon_not_found`; the project then keeps its current icon.

To change several issues, send one `minddy_update_issues` call: `issues` with `fields` applies the same change to every issue, and `updates` adds issues that each get their own fields. One call takes up to 50 issues, each listed once, and reports `updated` and `failed` per issue, so one failure does not stop the others. Other repeated writes take a list of further items next to their usual fields: `links` for `minddy_link_issues`, `edits` for `minddy_edit_issue_text` and `minddy_edit_page_text` (applied in order; if one does not match, nothing is written), `pages` for `minddy_create_page` (pages under the same parent, such as database entries) and `feedback_post_ids` for `minddy_update_feedback`. `minddy_update_page` with `parent_page_id` moves a page in the tree, or to the root with `null`. The task notebook and objective descriptions are patched the same way: `minddy_edit_scratchpad_text` rewrites or removes passages of the notebook, and `minddy_update_objective` accepts `description_edits` instead of a whole `description`. `minddy_append_to_plan` with `field: "description"` adds a block at the end of an issue's description, and `description_append` does the same for an objective; an objective patch is refused, not applied, if the objective changed since it was read.

Reads that return text with images (`minddy_get_issue`, `minddy_get_objective`, `minddy_get_page`, `minddy_get_feedback`, `minddy_get_scratchpad`) list them under `images`, each with its `src` and alt text. Pass that `src` exactly to `minddy_get_image`: it checks your access to the image's project, or that a notebook image is yours, and returns the image inline up to 10 MB with a signed `download_url` valid about ten minutes. An image hosted outside minddy comes back as its URL only.

To show an image or a video in a text, call `minddy_upload_image`. It takes PNG, JPEG, GIF, WebP or AVIF images up to 10 MB and MP4, WebM or QuickTime videos up to 20 MB, recognized from their bytes, from one source: a file sent from the agent's shell, a small file as base64 (`content_base64`), or the `resource_id` of a file resource to copy. For a file on disk, call it with `request_upload_url: true`: it returns an address, valid 15 minutes, that the shell sends the file to with `curl -X PUT`, in parts of up to 4 MB; a second call with the returned `upload_id` stores the file. With `sha256`, a file whose bytes differ is refused and nothing is stored; the result always gives the stored file's `sha256`. The tool returns `markdown`, the line to put in the comment, description, plan or page you write next: `![alt](src)` for an image, `[name](src "video")` for a video, which plays in place. A file that no text cites is removed after a few days. The tool needs the right to comment in the project. It does not attach a resource: `minddy_add_resource` does, and a resource can be cited in a text as a mention, `[@name](mention:resource/<id>)`.

`minddy_delete_comment` deletes one of your own comments on an issue, named by its `issue` and `comment_id`. As in the app, only the author can delete a comment, the deletion is permanent, and deleting a thread's first comment also deletes its replies. The tool needs the right to comment in the project. A comment that no longer exists returns `not_found`, another person's comment returns `forbidden`, and objective or feedback comments can't be deleted through the MCP.

### Use revision guards and owner scope {#pages-and-routines}

`minddy_list_pages` maps hierarchy; `minddy_search_pages` finds title/body excerpts and `minddy_get_page` reads the full Markdown, comments and database values. Use append/edit tools for partial changes and current version guards for full replacement. Preserve file/image URLs exactly. The `icon` of `minddy_create_page` and `minddy_update_page` takes an emoji, a drawing named `hugeicons:<Name>` (an unknown name is refused with the list of names), or a site's address, whose favicon becomes the icon (when the site has none, the page keeps its icon and the result says so in `note`); `minddy_update_page` also accepts an image value read with `minddy_get_page`, and `null` clears the icon. An image file becomes an icon too: upload it with `minddy_upload_image` and pass the `src` it returns, or the `src` of an image read from a text of the project; minddy copies it into a file of the page, and an address that is not an image of the project is refused. `minddy_create_page` with `database=true` creates a database; `minddy_update_page_database` requires the database revision for schema edits and the previous value for cell edits. To fill a database in fewer calls, pass `values` to `minddy_create_page` to create an entry with its properties, or use `operation=values` to change several properties of one entry at once: every cell is written together or none is.

Saved database views are read with `minddy_list_page_database_views` and created, changed, deleted or reordered with `minddy_update_page_database_views`. Filters use the property and option ids from `minddy_get_page`, never an option name; `filters`, `hidden_property_ids` and `calculations` each replace the whole current value, and `operation=reorder` lists every view once. `calculations` maps a Number property id to `sum`, `average`, `min`, `max` or `count`, the figure the table shows under that column; `operation=update` without `view_id` changes the view the table shows first, or saves the default view when the database has none.

For a type conversion, use `operation=convert` with `propertyId`, `targetType`, `revision` and `preview=true`. Inspect `incompatibleCount`, then submit the same settings with `preview=false` and the returned `token`. Set `confirmLoss=true` only after the user explicitly authorizes clearing incompatible values.

Owner-only routine tools create, change, pause or remove routines with a schedule, an event or a new database entry as their trigger. Read existing routines first to avoid duplicates. Resource uploads through `minddy_add_resource` are capped at 10 MB; page tools do not invent file URLs.

`minddy_trash_page` moves a page and its subpages to the trash; confirm with the user first. `minddy_list_trash` lists what was deleted from your projects, and `minddy_restore_from_trash` brings an item back as it was, with the `type` and `id` the list returns. Only the project's owner can restore a project or a routine.

### Verify the returned state {#example}

The sanitized example updates the first task of an already-read plan. Replace the issue with one from discovery; `task_index` must come from the latest read. The result lists only the tasks changed: confirm `plan_tasks` and `plan_progress`, and use the returned `updated_at` as the next `expected_rev`. On access errors, check the account/project authorization; on stale conflicts, read again and apply only the intended change. Do not retry an uncertain external mutation before checking its result.

```json
{
  "issue": "DEMO-42",
  "tasks": [{"task_index": 0, "state": "in_progress"}]
}
```


## Choose an objective for feedback {#feedback-objectives}

Feedback reads include `objective_id`; `minddy_list_feedback` accepts an optional objective filter (`null` selects requests without an objective). Use `minddy_link_feedback_objective` with `project_id`, `feedback_post_id` and `objective_id` only when the user explicitly requests the association; `null` clears it. The objective must be active and in the same project. Objective detail reads include `linked_feedback`. The owner can supply `objective_id` to `minddy_create_integration` for a feedback key, or change the default with `minddy_update_integration_objective`. Existing feedback keeps its choice. Promotion inherits the objective and categories, and Numo review never assigns an objective.
