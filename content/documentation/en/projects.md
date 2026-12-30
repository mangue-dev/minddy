---
{
  "id": "projects",
  "locale": "en",
  "title": "Projects and members",
  "shareHighlights": [
    {
      "text": "Projects",
      "tone": "lavender",
      "icon": "folder"
    },
    {
      "text": "members",
      "tone": "sage",
      "icon": "team"
    }
  ],
  "summary": "Configure a minddy project, invite collaborators, choose what its owner, members and readers can do, and transfer its ownership.",
  "topic": "Get started",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "S05",
    "S06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 39,
  "sourceRevision": 39,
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
      "components/home/home-invitations.tsx",
      "lib/server/invite-link.ts",
      "components/invite-link-landing.tsx",
      "components/project-welcome-card.tsx"
    ],
    "evidence": [
      "lib/server/view-shares.ts",
      "content/knowledge/settings-and-data.md",
      "components/settings/project-general-section.tsx",
      "components/inbox-content.tsx",
      "components/home/onboarding-join-dialog.tsx",
      "components/project-members.tsx",
      "lib/server/update-project.ts",
      "lib/project-key.ts",
      "components/project-context-actions.tsx",
      "components/projects/project-trash-dialog.tsx",
      "components/settings/project-visibility-section.tsx",
      "components/settings/account-hidden-projects-section.tsx",
      "lib/use-hidden-projects.ts",
      "lib/use-offered-projects.ts",
      "components/global-board.tsx",
      "app/api/me/issues/export/route.ts",
      "lib/server/cycles.ts",
      "lib/server/hidden-projects.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/settings/project-identity-header.tsx",
      "components/settings/inline-edit-field.tsx",
      "components/project-categories.tsx",
      "lib/server/categories.ts",
      "components/settings/project-settings-page.tsx",
      "components/create-project-wizard.tsx",
      "lib/project-draft.ts",
      "lib/members-api.ts",
      "lib/server/collaborators.ts",
      "lib/collaborator-search.ts",
      "components/collaborator-suggestions.tsx",
      "app/api/me/collaborators/route.ts",
      "components/ui/confirm-delete-dialog.tsx",
      "components/stats/project-statistics.tsx",
      "components/stats/issue-graph.tsx",
      "components/stats/issue-graph-canvas.tsx",
      "components/stats/issue-graph-viewer.tsx",
      "lib/project-stats.ts",
      "lib/issue-graph-layout.ts",
      "app/api/projects/[id]/pull-request-stats/route.ts",
      "components/settings/ai-instructions-section.tsx",
      "components/ai-instruction-proposal-card.tsx",
      "lib/ai-instructions.ts",
      "lib/server/ai-instruction-proposals.ts",
      "lib/server/numo/wake-context.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/share-stats.ts",
      "lib/settings-sections.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/project-presence.ts",
      "components/auth/auth-entry.tsx",
      "app/(auth)/login/page.tsx",
      "app/(auth)/signup/page.tsx",
      "lib/server/invitation-token.ts",
      "lib/server/invite-link.ts",
      "proxy.ts"
    ]
  },
  "review": {
    "revision": 39,
    "fact": "agent:claude-code (MIN-1277: the Secrets tab every role sees and what a transfer does to its access, checked against lib/settings-sections.ts and lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: Share is back in a feedback request's header on a phone; checked against components/feedback/feedback-team-page.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: invitations on Home without Numo's message, and the suggested instruction shown in project settings only; checked against components/home/home-invitations.tsx and components/settings/ai-instructions-section.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1321: members and readers also open the Code tab of the project settings; checked against lib/settings-sections.ts and its test; no figure affected); agent:claude-code (December UI refinements: figures project-statistics and project-issue-graph recaptured: statistics cards are gray without a border; browser clock stopped on 2026-11-01, where the Lumen demo history ends; checked against components/stats/project-statistics.tsx; text unchanged); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/settings/project-settings-page.tsx and lib/settings-sections.ts and messages/en.json); agent:claude-code (UI refinements branch: #project-removal adds **Leave project** in the sidebar's project menu checked against components/project-context-actions.tsx and components/project-context-actions.test.tsx; #project-members and #invite-link add the card on the sign-in screen with the project's icon, the inviter and address for an email invitation, and **You're invited to join {project}** for an invite link opened signed out, checked against components/auth/auth-entry.tsx, app/(auth)/login/page.tsx, app/(auth)/signup/page.tsx, lib/server/invitation-token.ts, lib/server/invite-link.ts, proxy.ts and messages/en.json; rest of the article unchanged; no figure recaptured, none shows the sign-in screen or the sidebar menu); agent:claude-code (MIN-1154: the cross-project board renamed My issues; it keeps the My issues view and the Cycle tab, and views are created on project boards only, checked against components/global-board.tsx, components/board-toolbar.tsx, lib/server/views.ts and messages/en.json; covered by unit tests and exercised in a browser on a local candidate against the preview database (sidebar, tab strip and palette labels, G M and G B, no New view or Save as view on this board, both kept on a project board); no figure in this article shows the cross-project board, none recaptured); agent:claude-code (MIN-1106: joining by invite link while an email invitation waits keeps the stronger role and notifies its sender, checked against supabase/migrations/20270109200228_invite_link_join_keeps_invitation_role.sql and lib/server/invite-link.ts, probed on the preview database in a rolled-back transaction; not exercised in a browser; no figure affected); agent:claude-code (MIN-1106: an invitation link opened while signed in with the invited address, or after confirming it, now shows the project with Join instead of accepting at once; checked against app/(app)/invitations/[token]/page.tsx, components/invitation-landing.tsx and messages/*.json (Projects inviteLinkTitle and join); not exercised in a browser; no figure affected); agent:claude-code (MIN-1105: members invite, resend and cancel their own invitations, the invite link with its role and reset, the invitee arrival by email link, the answer notifications and the welcome card; the wizard has no invitation step any more; checked against lib/server/members.ts, lib/server/invite-link.ts, components/project-members.tsx, components/invite-link-landing.tsx, components/project-welcome-card.tsx and messages/*.json; not walked through in a browser; project-members figure not recaptured); agent:claude-code (MIN-1089 follow-up: several addresses separated by commas in the invitation field, the viewer's own member line reading You, and the link tab showing an existing link with Copy link and Manage link, checked against components/project-members.tsx, lib/invite-emails.ts, components/project-share-panel.tsx and messages/*.json, and exercised in a browser on a local candidate against the preview database; figure project-members recaptured); agent:claude-code (MIN-1089: new section #share-panel and the first sentence of #project-members: the Share button and panel, presence dots and header avatars, the two tabs named after the project and after the view, page or database on screen, the guest count beside Members, command palette and context-menu entries; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment, desktop and phone layouts, with two accounts; labels checked against messages/en.json; not exercised by this reviewer; no figure affected, existing figures kept); agent:claude-code (MIN-1065 follow-up: role table and guest-limit sentence reworded from publication links to share links to match the Share page dialog labels of messages/en.json; no behavior change documented; no figure affected); agent:claude-code (MIN-1065: the owner-only Shared items tab, its rows, 30-day counts and Disable link action, the public-link visitor row and the guest-limit sentence, checked against components/settings/project-shares-section.tsx, lib/server/share-stats.ts, lib/settings-sections.ts and components/settings/project-settings-page.tsx; labels checked against messages/en.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no figure shows the tab, existing figures kept; no screenshot recaptured); agent:claude-code (MIN-962: #project-settings, Categories and AI instructions paragraphs, source audit against components/settings/project-settings-page.tsx, lib/settings-sections.ts and components/project-members.tsx; tab labels checked against messages/*.json; no browser walkthrough; no figure shows a member's settings; existing figures kept, not recaptured); agent:claude-code (MIN-1016: Numo sentence of #hide-project, source audit against lib/server/hidden-projects.ts, lib/server/assistant/execute-tool.ts, lib/server/numo/journal-prompt.ts, memory-prompt.ts, home-brief.ts and wake-context.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-988: AI instructions tab in the tab list, new sections #ai-instructions and #ai-instruction-suggestions, source audit against components/settings/ai-instructions-section.tsx, components/ai-instruction-proposal-card.tsx, lib/ai-instructions.ts, lib/server/update-project.ts, lib/server/ai-instruction-proposals.ts and messages/*.json; no browser walkthrough; no figure shows this tab; existing figures kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 collaboration board: Sharing tab and Shared items rewritten against components/settings/project-shares-section.tsx, components/settings/collaboration-board-group.tsx, lib/settings-sections.ts and messages/*.json; the tab, its board card and the row switch were exercised in a browser on a local candidate against the preview database; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060 optional Feedback tab: the board card rows, the On the board switch and the More actions menu with Copy link, checked against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx and messages/*.json, and exercised in a browser on a local candidate; no figure affected); agent:claude-code (MIN-1060: the Feedback tab row of the board card links to the Feedback settings, checked against components/settings/collaboration-board-group.tsx; no figure affected); agent:claude-code (MIN-1060 tab order: the Tab order row, checked against components/settings/board-tab-order.tsx; no figure affected); agent:claude-code (invite suggestions: people from your other projects now appear in a menu under the field, picked with the pointer or the arrows and Enter, checked against components/collaborator-suggestions.tsx and components/project-members.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: sentence on inviting without application email (Invite people card note, Inbox, invite link, Extend invitation), checked against components/project-members.tsx, lib/server/members.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (en MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1354 passages written in English with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1321 sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1251 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en UI refinements sentences self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1154 My issues passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1105 passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1089 follow-up sentences, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1089 Share panel section and opening sentence, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1065 follow-up passages on the sharing labels and guests, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1065 Shared items section, visitor row and guest-limit sentence, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-962 passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1016 sentence written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: en changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (en sentence written from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-863 passage written from the code with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "git",
    "trash-and-recovery",
    "notifications-and-inbox",
    "permissions-and-public-links",
    "glossary-and-data-model"
  ],
  "aliases": [
    "project-settings",
    "project-members"
  ],
  "tags": [
    "Configure a project",
    "Invite people to a project"
  ],
  "figures": [
    {
      "id": "project-settings-steps",
      "kind": "screenshot",
      "src": "/documentation/en/project-general.webp",
      "alt": "Project header with the icon and its edit badge, the name, the key and the Issues, Members, Objectives, Categories and Created figures.",
      "caption": "Select the icon, the name or the key to change it in place; moving the project to trash stays a separate action below.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        359
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-members-steps",
      "kind": "screenshot",
      "src": "/documentation/en/project-members.webp",
      "alt": "Invite people card, then the Invite link card set to join as Member with its Copy link button, above the Members card, which lists three demonstration members with the owner identified.",
      "caption": "Invite by email or share the invite link, and check who owns the project before removing another member’s access.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-09",
      "viewport": [
        948,
        584
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-statistics-steps",
      "kind": "screenshot",
      "src": "/documentation/en/project-statistics.webp",
      "alt": "Momentum, Where things stand and Contributors sections of a project with about a thousand issues: weekly created and completed bars, a status bar, health counts and one status bar per person.",
      "caption": "The momentum compares the last four weeks with the four before; overdue and stalled counts flag the work to look at.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        906
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-issue-graph",
      "kind": "screenshot",
      "src": "/documentation/en/project-issue-graph.webp",
      "alt": "Issue graph of the open issues gathered in colored bubbles per objective around square anchors, with gray arrows from parent to sub-issue, red blocking arrows, dashed related links, gray summary lines between objectives, the legend, the Include closed issues and objectives switch and the Enlarge the graph button at the top right.",
      "caption": "Hover over a dot to read its issue and highlight its links; select it to open the issue in the side panel.",
      "revision": 39,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        862
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-settings-steps",
    "project-members-steps",
    "project-statistics-steps",
    "project-issue-graph"
  ]
}
---

A project brings together issues, objectives, pages and the people who work on them. Its single owner manages administrative settings and roles. Members work with its content and invite people, and readers follow it; both can leave the project. Use the sections below to configure the project, choose who can do what, transfer ownership or resolve an invitation problem.

## Configure a project {#project-settings}

Open the project, then its settings. Project settings belong to the owner. Members and readers, whatever their role, see four tabs only: **General**, where they read the project's identity and statistics, hide the project for themselves or leave it, **Members**, which lists the people in the project, and **Code**, where they choose [the project's folder on their own computers](/docs/code-agent#code-agent-setup). The fourth, **Secrets**, holds [the project's passwords, tokens and files](/docs/secrets): someone without access to them sees only whom to ask.

The **General** tab opens with the project's identity: its icon, its name and key, then five figures: **Issues**, **Members**, **Objectives**, **Categories** and **Created**. As owner, you change the icon, name and key where they are shown; there is no Save button. Select the icon and choose **New orb** (offered only while no image covers the orb), **Upload an image**, **Import from a website…**, which asks for the website address and imports its icon when you choose **Import**, or, when an image is set, **Remove the image**, which asks first because the image is deleted. Select the name or the key to edit it: on a computer it becomes a field, where Enter or leaving the field saves and Escape cancels; on a phone it opens a sheet with **Save**. The name cannot be empty. The key is normalized to uppercase and must have 2 to 5 letters (A–Z); otherwise an error appears and the key is not saved. Review the resulting identifiers after changing it. The icon only distinguishes the project in navigation; it does not change membership. Members and readers see the same header without these controls.

Below the header come the project's statistics, built from its own data and visible to everyone in the project. **Momentum** compares the issues completed over the last four weeks with the four weeks before, shows whether the backlog grew or shrank over that span, and gives the median lead time from creation to **Done** over the last 90 days; its chart shows the issues created and completed each week over twelve weeks. **Where things stand** splits every issue by status and counts the open issues that are overdue, unassigned or stalled, that is in progress or in review with no change for 14 days. When pull requests are linked to the project's issues, **Pull requests** shows how many were merged, the median time to merge, the share of completed issues shipped through a merged pull request and the merges per week. **Contributors** lists who completed the most issues over the last 90 days and splits each person's issues by status: the open ones as they stand, the closed ones over those 90 days. **Issue graph** draws the open issues linked by a relation or a parent, colored by status, with arrows from parent to sub-issue and from blocker to blocked. Issues gather in a colored bubble per objective, around a square that stands for the objective and carries its own relations; a gray line between two objectives sums up the links between their issues, which show when you hover one of them. When there are many issues, the most connected ones of each objective are kept, and the bubble shows how many were left out. Select an issue to open it in the side panel, or an objective's square to open the objective; **Include closed issues and objectives** adds finished work. **Enlarge the graph**, at the top right of the graph, opens it full screen and draws more issues when the card leaves some out: zoom with the wheel, a pinch or the buttons, and drag to move around. Hover an issue to see its full card and the identifiers of the issues linked to it, or an objective's square to see the objective's card. Canceled and duplicate issues never count as completed. Hover over or focus a bar to read its exact figures. Numo and minddy MCP clients read the same numbers, with the overdue and stalled issues themselves.

![Momentum, Where things stand and Contributors sections of a project with about a thousand issues: weekly created and completed bars, a status bar, health counts and one status bar per person.](/documentation/en/project-statistics.webp)

![Issue graph of the open issues gathered in colored bubbles per objective around square anchors, with gray arrows from parent to sub-issue, red blocking arrows, dashed related links, gray summary lines between objectives, the legend, the Include closed issues and objectives switch and the Enlarge the graph button at the top right.](/documentation/en/project-issue-graph.webp)

The other tabs are **Categories**, **Members**, **Recurrences**, **Smart Fill**, **Feedback**, **Git**, **Import**, **Integrations** and **Sharing**; only the owner sees them, except **Members**. Follow the corresponding task guide before enabling a provider or automatic work. Account preferences such as your interface language are separate from project configuration.

In **Categories**, the owner manages the categories used to label issues. Choose **New category** on the card's title line: a row with a color dot and a name field appears at the top of the list. Press Enter or choose **Add** to create the category; Escape leaves without creating it. Select a category's color dot to open the list of colors, where you can type a color's name to find it; the color you choose applies at once (on a phone the list opens in a sheet), or select its name to rename it in place. The delete button asks for confirmation, then removes the category from every issue. Once the project has two categories or more, each row has a handle on its left: drag it to move the category up or down. From the keyboard, focus the handle, press Space, move the category with the Up and Down arrows and press Space again to drop it; Escape cancels. This order is the one every category menu and filter shows to everyone in the project. Numo and minddy MCP clients can read and change it too, for example when you ask Numo to put a category first.


![Project header with the icon and its edit badge, the name, the key and the Issues, Members, Objectives, Categories and Created figures.](/documentation/en/project-general.webp)

### Guide Smart Fill {#ai-instructions}

The **Smart Fill** tab has two parts, and only the owner sees and changes them. **Assignment** lets Smart Fill pick who takes an issue, from a rule you write for each member ([how it chooses](/docs/issues#create-an-issue)). **AI instructions** holds what Smart Fill follows in this project, whoever creates the issue and however it is created: the form, Numo, an integration or an MCP client.

**Working language** sets the language Smart Fill writes issue titles and objective names in, whatever language the description uses. Feedback is also translated into it when the project has no team language. **Automatic**, the default, keeps each title in the language of its description.

Instructions are optional: Smart Fill works without any. Add one when your team, or one of its members, works in a way the AI should follow. Choose **New instruction**, then what it is about: **Issue titles**, **Priority, effort and categories**, **Objectives** or **Assignment**. Write it in plain words, in 500 characters at most, for example "anything about payments is at least high priority", then choose **Save**. Each of the four can hold one instruction; the cross on its line removes it at the next **Save**. The **Assignment** instruction adds to the per-member rules of the part above and does not replace them; with it, Smart Fill chooses between several members even when none has a rule. An instruction guides a choice among the project's existing categories, objectives and members. It cannot add one, and it does not lift a usage limit. You can also ask Numo to set the language or an instruction ([Numo guide](/docs/numo#project-instructions)).
### Suggested instructions {#ai-instruction-suggestions}

Once a week, minddy counts the values Smart Fill set that someone changed by hand within seven days. When the same property was corrected on at least five issues of a project in thirty days, minddy looks for what these corrections have in common and, if it finds a pattern, suggests an instruction to the owner. Changes made by Numo, an integration, an MCP client, a routine or a repository sync are not counted.

The suggestion appears at the top of **AI instructions** in the **Smart Fill** tab, with the instruction in a field you can edit. **Add instruction** saves that text as the instruction of its field; it already includes what the field said before. **Dismiss** sets the suggestion aside. Nothing changes until you choose one of them. After a suggestion, minddy makes no other for the same field for thirty days, and a project has one suggestion at a time. Drafting a suggestion uses AI and counts toward the owner's **Automations** share; it is skipped while that budget is exhausted.

### Follow the project's shared links {#shared-items}

The **Sharing** tab gathers what the project shows outside; only the owner sees it. **Collaboration board** comes first. Its switch turns on one public address for [feedback](/docs/feedback#publish-a-feedback-board) and for the links placed on it; the card then gives the **Public URL**, the **Feedback tab** row and the accent color. Beside the address, **Copy link** copies it, and **Open** is in the menu next to the button. **Tab order** shows the board's tabs once there are several: drag a tab to move it. The **Feedback tab** row says whether the board carries feedback. **Feedback settings** opens the tab where the owner turns it on or off and sets [visitor identity](/docs/feedback#publish-a-feedback-board).

**Shared items** lists every page, database and view of the project that has a link. While the board is on, the **On the board** switch on a row puts that link on the board or takes it off ([what visitors then see](/docs/feedback#feedback-pages-and-views)). Each row names the item, its type, its protection (**Password** or **Anyone with the link**) and its access (**Can read**, **Can comment** or **Can edit**). **Statistics** opens the link's figures for the last 30 days under the row: **Visits**, **Visitors** and **Last visit**, plus **Comments** and **Guests** when the link allows comments or edits, and **Edits** when it allows edits. Select it again to close them. A link nobody has opened yet shows **No visit yet** as its last visit. On a computer, a small line shows the visits per day once the link has visits. Another member's personal view does not appear here.

An item's name opens it in the project. The **More actions** menu holds **Open**, **Copy link**, **Edit** and, below a separator, **Disable link**. On a page or a database, **Edit** opens the link's settings, with its guests, without leaving the project settings; a view's row has no **Edit**. **Disable link** asks for confirmation, then stops the link immediately: its guests lose access, and sharing the item again creates a new link. A disabled link stays in the list with its figures, greyed and marked **Disabled**; its menu keeps only **Open**. Visits are counted per day, and no IP address or browser is stored. See [what a publication exposes](/docs/permissions-and-public-links#publication).

### Hide a project for yourself {#hide-project}

Hide a project you no longer follow day to day to keep it out of your sidebar and home without leaving it. In the project's general settings, choose **Hide** in the **Danger zone**, or right-click the project in the sidebar and choose **Hide project**, then confirm. Both ask first, in a dialog that names the project, because it leaves your navigation; showing it again needs no confirmation. Everyone in the project can hide it, including the owner and readers.

Hiding changes only your own navigation. Outside the project itself, minddy no longer offers it or its issues, objectives and pages anywhere you choose something: the command palette, mention suggestions after @, Numo context, and the project choice when you create an issue, an objective or a routine. Mentions and links already written still show their name and open. Numo leaves the project out as well: unless you ask about it or open Numo from inside it, Numo doesn't list or mention the project or anything in it, whether in its replies, its journal or its work in the background. Its issues also leave the **My issues** board and its filters, the CSV export of all your projects and the automatic filling of your cycle; choosing the project explicitly in the export still includes it. The preference is saved on your account, so it follows you after signing in again and on your other devices. You keep your access and can still open and edit the project from a direct link or from the **Hidden projects** tab of **Account settings**. Other members still see the project, and its routines, integrations and notifications keep running. Opening a hidden project does not bring it back to your sidebar.

To bring it back, choose **Show** in **Hidden projects** or in the project's general settings, or choose **Show project** from its sidebar menu. If the change cannot be saved, an error appears and the project returns to its previous state; try again. Unlike leaving or moving to trash, hiding never removes access or content.

### Leaving and deleting {#project-removal}

A member or reader can choose **Leave** in the danger zone, or right-click the project in the sidebar and choose **Leave project**, to remove their own access; a dialog that names the project asks them to confirm first. Ask someone in the project to invite you again if you later need it. Leaving is not deleting the project for everyone. The owner cannot leave: [transfer ownership](#transfer-ownership) to a member first.

Removing the project is an owner action: in the danger zone, choose **Move to trash** beside **Move project to trash**. The confirmation names the project and says that its issues, objectives and feedback go with it; the project stays restorable from [Trash](/docs/trash-and-recovery) for 30 days, and its key is freed at once. Read the confirmation before using it, especially when the project contains issues, pages, files or integrations. If a normal save fails, keep your intended values, read the error and refresh the project before retrying; avoid repeatedly submitting a destructive action because its first result is uncertain.

The owner can also right-click the project in the sidebar and choose **Move to trash**. The same confirmation appears, and only the project you clicked is affected.

## Invite people to a project {#project-members}

The owner and members invite people in **Project settings** → **Members**, or from the **Share** button in the header of any screen of the project ([Share panel](#share-panel)); readers cannot invite. In the **Invite people** card, search by name or enter the email the collaborator uses on this instance. As you type, **From your projects** proposes people who have already joined one of your other projects, as owner, member or reader, with a verified email; someone who was only invited is never proposed, nor are current members and pending invitations. They appear in a menu under the field: choose a person, or move with the Up and Down arrows and press Enter, to place them in the field with their avatar and name. Anyone else is invited by email. To invite several people at once, enter their addresses separated by commas: each one receives its own invitation, and an address that is refused stays in the field. Then choose their role and choose **Invite**. A person chosen from your projects is invited by account: minddy checks again that they joined one of your projects and otherwise refuses with “This person is not part of your projects.” The invitation appears in the **Pending invitations** card until it is accepted; current members are listed in the **Members** card, whose title shows their number. Your own line reads **You**. Choose **Member** for someone who works on the project, or **Reader** for someone who only follows it. For a reader, turn on **Can comment** if they should take part in discussions. A member invites as **Member** or **Reader** too, and the invitation counts toward the owner's plan limit like any other. While the invitation is pending, the owner can change its role and comment option. Each pending line shows when it was sent and when it expires, 30 days later. **Resend invitation** emails it again and moves its expiry to 30 days from now; the owner can resend or cancel any invitation, a member only the ones they sent. On an instance without application email, nothing is emailed: the **Invite people** card says so, people with an account find the invitation in **Inbox**, everyone else needs the [invite link](#invite-link), and **Extend invitation** takes the place of **Resend invitation** to push its expiry back. The same email on another instance does not grant access here.

The invited person receives an email whose link opens minddy. Signed out, they land on the sign-in screen, where a card shows the project's icon, who invited them and the address to sign in with. Without an account, they sign up with the invited address and confirm it. Signed in with that address, the page names the project with a **Join** button, which accepts the invitation and opens the project. Signed in with another address, the page says which address the invitation is for and offers to sign out. They can also answer from Inbox, or from the line at the top of **Home**: **Join** opens the project, **Decline** turns the invitation down. Whoever sent the invitation gets a notification in Inbox when it is accepted or declined. The first-use join dialog helps share your email with someone in the project; it does not let you join projects without an invitation.

On their first visit, a person who joined finds a welcome card on the project's board, for 14 days after joining. It names who invited them when there is someone to name, says what their role allows, and offers **Read the pages** and **Ask Numo where to start**. Close it with its cross: it does not come back.

A pending invitation is recorded, which does not prove that its email was delivered.

### Invite with a link {#invite-link}

The **Invite link** section sits between the invitation form and the member list, for the owner and members. Copy the link and send it by any channel: anyone who opens it and signs in can join the project. They see **Join {project}** with the role they will get, and choose to join; nothing happens before that choice. If an email invitation to them is still waiting, they join with whichever of the two roles gives more access, and the person who sent the invitation is told it was accepted. Someone signed out lands on the sign-in screen, where a card shows the project's icon and **You're invited to join {project}**. Someone without an account signs up first, and the link waits through the email confirmation. Joining through the link counts toward the owner's guest limit; when the limit is reached, the page says the project is full instead of joining.

**Joins as** sets the role the link gives, **Member** by default or **Reader**; for a reader, **Can comment** decides whether they may comment. The change applies to the next people who join, not to those already in. The link has no expiry. If it reaches the wrong people, open the menu beside it and choose **Reset link**: after a confirmation, the old link stops working and a new one replaces it at once. People who already joined stay in the project.


![Invite people card above the Members card, which lists three demonstration members with the owner identified.](/documentation/en/project-members.webp)

### Invite and manage members from any project screen {#share-panel}

The first time someone who may invite opens a project where they are still alone, a short tutorial points at the **Share** button. Every screen inside a project has a **Share** button in its header: the board, triage, an objective, a page or database, a feedback request. It is an icon button, named **Share** in its tooltip, placed just before the screen's own menu where there is one. Screens that span several projects, such as **Home**, **My issues** or **Inbox**, do not have it. **Share** opens a side panel whose title is **Share** followed by the project; on a phone, the panel rises from the bottom of the screen. It holds the same member management as **Project settings** → **Members**. As owner or member, you find **Invite to the project** there, with the same field, the same **From your projects** suggestions, the role choice and the **Invite** button, then the [**Invite link**](#invite-link). Below come the **Members** list, where the owner changes a role or removes someone, and **Pending invitations**, where each line holds the address, its role, its dates and the buttons that resend or cancel the invitation. When your plan limits guests, their count stands beside the **Members** title as two numbers, such as “2 of 3”; hover over them to read the full sentence. Once the limit is reached, a sentence under the invitation form says so, with the **View plans** link. A reader sees the member list only. As owner or member, you can also open the panel by choosing **Invite to the project** in the command palette while you are in a project, or by right-clicking the project in the sidebar.

In this panel, a dot on each member's avatar tells whether that person has the project open right now: green if so (**Online**), gray otherwise (**Offline**). People who are online are listed first. The **Members** tab of the settings shows no dots. Next to **Share**, the header shows the avatars of the other members who have the project open: up to three, then the number of the others; on a phone, one avatar and that number. No avatar appears when you are alone in the project, and a hidden browser tab does not count as open. On a page, the header shows who is on that page instead, so the project's avatars are not repeated there.

When the screen shows something that can be shared by link, the panel has two tabs and always opens on the first. That is the case for a view of the project board that can be shared, and for a page or a database when you are the owner or a Member. The first tab carries the project's name and holds the member management described above. The second carries the name of the view, page or database on screen. Under the title **Share this view only**, **Share this page only** or **Share this database only**, it says that the link opens that element without an account and that the rest of the project stays private. While that element has no link, the tab's one button, **Share view** or **Share page**, opens the link sharing of that [view](/docs/views#share-a-view) or [page](/docs/pages#publish-a-page). Once it has a link, the tab says so (**This view is shared by link**, or the same for a page or a database), states who can open the link and shows it with **Copy link**; **Manage link** opens the same link sharing, where you change or stop it. Triage, objectives and feedback have no tabs. A guest who came through a share link sees neither the **Share** button nor the avatars.

### Owner, member and reader roles {#member-permissions}

| Role | Project access |
| --- | --- |
| Owner | One per project. Everything a member can do, plus project settings, roles, every pending invitation, integrations, the Git link, routines, ownership transfer and project deletion. |
| Member | All content work: issues, plans, objectives, feedback, pages and databases, comments, files, shared views and share links, Git and pull request actions, Numo and MCP. Invites people by email or with the invite link, and resends or cancels the invitations they sent. Can leave the project. |
| Reader | Reads the project's content, members and routines. Can hide the project, appear among a page's viewers, use personal views and notifications, and leave. Cannot edit content, be assigned, lead an objective or create share links, and does not see integrations or share and board tokens. |
| Reader with **Can comment** | Reader access plus comments on issues, objectives, internal feedback threads and pages: replies, mentions, files attached to their own comments, and editing or deleting their own comments. Public replies on the feedback board and pull request comments or reactions stay unavailable. |
| Public-link visitor | Only the content explicitly shared through that link; no project membership. On a password-protected page or database link that allows it, a visitor who gives a name can comment or edit as a [guest of that link](/docs/pages#page-guests). |

Readers count toward the plan's guests-per-project limit like members, and so do pending invitations. There is no per-seat billing. Guests of a share link are not members and do not count toward that limit.

Review the member list before removing someone. The owner row has no removal action; only a [transfer](#transfer-ownership) changes the owner. The owner, or the member who sent it, can cancel a pending invitation before it is accepted, after confirming in a dialog that names the invited address; the link in their email then stops working, and they can be invited again later. Pending state does not disclose whether that address already has an account. Removal stops their membership access; it does not recall exports, screenshots or copies already received. The project's share links stay open too: [change their password or disable them](/docs/permissions-and-public-links#revocation) if the person knows them. Personal Git, AI and MCP credentials remain account-owned and do not transfer merely because project ownership changes.

### Change a member's role {#change-role}

As owner, open **Project settings** → **Members** and choose the person's new role: **Member** or **Reader**. For a reader, choose whether **Can comment** is on. This option is off by default and is turned off whenever someone becomes a reader, so check it after changing a member to Reader. Your own role as owner changes only through a transfer.

Changing a member to Reader also unassigns their open issues and removes them as lead of their objectives, which takes those issues out of their personal cycle. Reassign that work if it should continue.

A role change applies to the person's next request, in the application, in Numo and through MCP. Content they already loaded or downloaded is not recalled, and a signed file link they already opened can stay valid for a few minutes.

### Missing access {#invitation-recovery}

If an invitation is absent, compare the invited email with the signed-in account and verify the instance URL. Ask the person who invited you to check pending invitations, or to send you the project's invite link, rather than repeatedly creating accounts. An invite link that no longer works was reset: ask someone in the project for the current one. If your role changes during an open session, reload the destination and check your role before retrying writes. A reader who needs to edit asks the owner to change their role to Member. Do not share another person's session to work around an access error.

## Transfer ownership {#transfer-ownership}

A project has exactly one owner. To hand it over, open **Project settings** → **Members** as owner, choose **Transfer project ownership** for an existing member and confirm. Only a Member can receive ownership; invite the person or change a reader to Member first. After the transfer, you stay in the project as a Member.

### What moves with ownership {#transfer-effects}

- Your routines in this project are paused and cannot start new work. The new owner creates the routines that should continue under their own budget.
- The plan limits for issues and guests per project, storage, and background AI such as automatic assignment and feedback review now use the new owner's plan and budget. Existing issues and members are kept.
- Subscriptions, payment methods and personal keys and connections stay with each account.
- Pending invitations stay valid.
- The new owner has access to the project's [secrets](/docs/secrets#secret-access). You lose yours until they give it back.

The transfer fails without changing anything if the new owner's storage cannot hold the project's files, or if they already own a project with the same key. Free storage or change the project key, then try again.
