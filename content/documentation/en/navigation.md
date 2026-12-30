---
{
  "id": "navigation",
  "locale": "en",
  "title": "Navigation and search",
  "shareHighlights": [
    {
      "text": "Navigation",
      "tone": "sky",
      "icon": "compass"
    }
  ],
  "summary": "Navigate personal and project work, use tabs and panels, and find accessible items with search and keyboard shortcuts.",
  "topic": "Get started",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S04",
    "W15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 43,
  "sourceRevision": 43,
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
      "app/(app)/home/page.tsx",
      "lib/home-work.ts",
      "lib/home-places.ts",
      "components/home/home-newcomer.tsx",
      "components/home/home-assignment-rules-notice.tsx",
      "components/changelog/whats-new-band.tsx",
      "lib/whats-new-announcement.ts",
      "components/app-sidebar.tsx",
      "lib/use-documentation-href.ts",
      "components/secondary-sidebar.tsx",
      "content/knowledge/agents-and-mcp.md",
      "content/knowledge/productivity.md",
      "components/command-palette.tsx",
      "components/keyboard-cheatsheet.tsx",
      "components/issue-field-shortcuts.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/project-context-actions.tsx",
      "lib/sidebar-context-actions.ts",
      "components/routines/routines-panel.tsx",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/use-hidden-projects.ts",
      "lib/project-order.ts",
      "lib/issue-semantic-query.ts",
      "lib/use-semantic-issue-search.ts",
      "lib/server/issue-semantic-search.ts",
      "app/api/issues/semantic-search/route.ts",
      "lib/use-semantic-mentions.ts",
      "lib/issue-search-order.ts",
      "lib/command-palette/search/engine.ts",
      "lib/command-palette/search/usage.ts",
      "lib/command-palette/views/SearchView.tsx",
      "components/app-tab-strip.tsx",
      "lib/app-tab-indicators.ts",
      "lib/settings-sections.ts",
      "lib/settings-section-focus.ts",
      "components/settings-shell.tsx",
      "components/settings/account-smart-fill-section.tsx",
      "components/objective-relations-section.tsx",
      "components/create-issue-dialog.tsx",
      "components/app-shell-chrome.tsx",
      "components/editor/find-bar.tsx",
      "lib/keyboard/find-shortcut.ts",
      "lib/palette-visits.ts",
      "lib/palette-workspace-groups.ts",
      "components/inbox-content.tsx",
      "lib/inbox-launcher.ts",
      "lib/palette-picker.ts",
      "components/palette-picker-rows.tsx",
      "components/mobile-navigation.tsx",
      "components/mobile-sidebar-reveal.tsx",
      "components/mobile-nav-actions.tsx",
      "lib/keyboard/typeahead.ts",
      "components/app-shell.tsx",
      "lib/keyboard-modality.ts",
      "lib/keyboard/hover-keys.ts",
      "components/usage-indicator.tsx",
      "components/project-nav-model.tsx",
      "components/app-rail.tsx",
      "components/secondary-sidebar-dock.tsx",
      "components/app-shell-palette-commands.tsx",
      "lib/assistant-panel-context.tsx",
      "components/issue-card.tsx",
      "components/agent/build-actions.tsx",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/rail-context-actions.tsx",
      "lib/visited-places.ts",
      "lib/use-bulk-selection-actions.ts"
    ]
  },
  "review": {
    "revision": 43,
    "fact": "agent:claude-code (Home quick access: #home rewritten for Quick access and Needs your attention; checked against app/(app)/home/page.tsx, lib/home-places.ts, lib/visited-places.ts, lib/home-work.ts and components/home/home-panel.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (Home cards: #home says that the cards form a list on a phone; checked against app/(app)/home/page.tsx and components/home/home-resume-card.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (MIN-1417: how the command palette ranks results, what its Recent rows list, and issue order split between the palette and the other searches; checked against lib/command-palette/search/engine.ts, lib/command-palette/search/usage.ts, lib/palette-visits.ts, lib/command-palette/views/SearchView.tsx, components/command-palette.tsx and lib/issue-search-order.ts; run against the preview demo account; search figure recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: the phone's bottom bar and its sidebar on the left; checked against components/mobile-navigation.tsx, components/mobile-sidebar-reveal.tsx and components/app-sidebar.tsx; run on a phone viewport against the preview demo account; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1370: the line on Home about missing assignment rules; checked against components/home/home-assignment-rules-notice.tsx and lib/server/smart-assign.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: Home's cards and board card, the rail's right-click menu, shortcuts on a selection and from text fields; checked against lib/home-resume.ts, lib/last-board.ts, components/app-rail.tsx, lib/use-bulk-selection-actions.ts and lib/keyboard/keyboard-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1358: a pull request opens in a side panel with Expand, like a page; checked against components/global-pull-request-panel.tsx and lib/pull-request-panel-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: new section #home on Home, its first steps and the release band; checked against app/(app)/home/page.tsx, lib/home-resume.ts, components/home/home-newcomer.tsx and lib/whats-new-announcement.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (December UI & UX refinements: opening Code review or Agents returns to the tab that shows it; checked against lib/app-tabs-session.ts); agent:claude-code (MIN-1300: the shimmer and dot of the Agents icon in the rail and the dot of its tab; checked against components/app-rail.tsx, lib/app-tab-indicators.ts and lib/code-agent/code-activity.ts and the locale's catalog; no figure shows it); agent:claude-code (UI & UX refinements: #tabs says which tab a pull request or a conversation opens in; the shortcuts gain Shift+@, the two keys of the pull request page and typing on the Agents page; checked against lib/app-tabs-session.ts, lib/ask-numo-context.tsx, components/agent/use-build-shortcuts.ts and components/code-agent/agents-page.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/app-rail.tsx and components/app-shell-chrome.tsx and messages/en.json); agent:claude-code (MIN-1234: #tabs says an Agents tab takes the open conversation's title; checked against components/app-tab-strip.tsx and lib/use-app-tab-metadata.ts); agent:claude-code (MIN-1234: the rail passage lists **Agents** after **Code review**, and #search-and-shortcuts adds G then C; checked against components/app-rail.tsx, lib/keyboard/shortcuts.ts and messages/en.json; the figure shows the project sidebar and is unchanged); agent:claude-code (UI refinements branch: #search-and-shortcuts adds Shift+P on a hovered card (first app connected to minddy MCP, else the clipboard) and Shift+A (minddy's code agent at once, this computer first, else the first computer online, an error message when none can) checked against components/issue-card.tsx and components/agent/build-actions.tsx (handOff, launchAgent) and messages/en.json; G then A for Numo and G then J for the code agent in Code mode, with the palette's **Code agent** entry where Code mode can run, checked against lib/keyboard/keyboard-context.tsx, lib/keyboard/shortcuts.ts, lib/assistant-panel-context.tsx (toggleCode) and components/app-shell-palette-commands.tsx; #sidebar-menus adds **Leave project** for a member or reader, with its confirmation, checked against components/project-context-actions.tsx and its test; rest of the article unchanged; no figure recaptured, the existing figures show neither shortcut nor that menu); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1154: the cross-project board renamed My issues; it keeps the My issues view and the Cycle tab, and views are created on project boards only, checked against components/global-board.tsx, components/board-toolbar.tsx, lib/server/views.ts and messages/en.json; covered by unit tests and exercised in a browser on a local candidate against the preview database (sidebar, tab strip and palette labels, G M and G B, no New view or Save as view on this board, both kept on a project board); no figure in this article shows the cross-project board, none recaptured); agent:claude-code (MIN-866 on a self-hosted instance the Documentation command, the Help menu and the manual links in settings open the official manual on www.minddy.app in a new tab, relative on Cloud; checked against lib/documentation-core.mjs documentationHref, lib/use-documentation-href.ts, components/app-sidebar.tsx, components/app-shell-palette-commands.tsx and components/git/git-availability.tsx; no figure shows these links, none recaptured); agent:claude-code (MIN-1100 routines moved from the Home level into each project's sidebar, with New routine on that row for the owner; checked against components/project-nav-model.tsx, components/app-shell-chrome.tsx and components/project-context-actions.tsx; not walked through in a browser; no figure shows the Routines row, existing figures kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 phone bottom bar (menu, search, inbox, Numo, New) and navigation sheet: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-907 phone menu sheet: the account, the AI usage percentage and What's new head the sheet on the close button's row, followed by the New issue button and the destinations; checked against components/app-sidebar.tsx SidebarFrame and SidebarFooter, components/mobile-navigation.tsx, components/usage-indicator.tsx and messages/*.json; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-959 flat phone navigation sheet: one level, a project picker over that project's sections as tiles, no project list, the page's own list in a second tab that the sheet opens on, checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx and in a phone viewport; no figure shows the sheet, none recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; 1 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-1022 phone navigation sheet: a Go to destination with its own list keeps the sheet open and turns it to that list, any other destination closes it, and Show pages on the empty Pages screen opens the sheet on the list of pages; checked against components/mobile-navigation.tsx, components/pages/pages-home.tsx and messages/*.json; no browser walkthrough; no figure shows the sheet, none recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en Home quick access passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (en Home cards sentence self-written in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (en MIN-1417 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (en MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (en MIN-1370 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1354 passages written in English with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1300 passages self-written in English with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1251 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1234 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en UI refinements sentences self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1207 rail and sidebar passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1154 My issues passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-866 sentence on the official manual for self-hosted instances, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1100 sentences on routines living in each project, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-907 phone bottom bar passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-907 phone menu sheet sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-959 phone menu passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1022 phone menu sentences, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "views",
    "applications"
  ],
  "aliases": [
    "productivity",
    "search-and-shortcuts"
  ],
  "tags": [
    "Find personal work and switch projects",
    "Find work and use keyboard actions"
  ],
  "figures": [
    {
      "id": "navigation-steps",
      "kind": "screenshot",
      "src": "/documentation/en/work-navigation.webp",
      "alt": "Project navigation beside the demonstration issue board.",
      "caption": "Use the project sidebar to switch between issues, objectives, pages and triage.",
      "revision": 43,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1440,
        1080
      ],
      "theme": "light",
      "padding": 0,
      "deviceScaleFactor": 2
    },
    {
      "id": "search-and-shortcuts-steps",
      "kind": "screenshot",
      "src": "/documentation/en/work-search.webp",
      "alt": "Search results for a demonstration issue identifier.",
      "caption": "The palette finds the issue by identifier alongside project pages; opening a result preserves its access rules.",
      "revision": 43,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        788,
        264
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "navigation-steps",
    "search-and-shortcuts-steps"
  ]
}
---

Use navigation to choose your personal work or a project, and the command palette to find a specific issue or action. Panels, mobile navigation and desktop tabs provide different ways to reach that work; check the selected project and instance before making changes.

## Find personal work and switch projects {#navigation}

The main navigation gives access to personal work and your projects. Select a project to see its own issues and secondary destinations, including triage, objectives, pages, routines and project settings. The back row moves up one navigation level; it can change the sidebar's contents while the main page remains open. On a computer, a project's secondary pages place the project's name beside the back row: choose another project there to open the same page in it, such as its objectives or its feedback. Command/Ctrl+Shift+P opens that list, where typing filters the projects by name; it is the same shortcut as **Create in** when creating an issue or objective. Select a destination to navigate there. In a list such as triage, objectives, feedback, code review or routines, the filter field at the top searches every item, whatever the filters narrowing the list; its placeholder gives their total.

On a computer, a narrow rail of icons runs along the left edge of the window. Its top button hides or shows the sidebar (Command+B on macOS, Ctrl+B on Windows/Linux); **Home**, **Inbox**, **Code review**, **Agents** and **Search** follow, and at its foot sit **Help**, a ring showing what is left of your AI budget when minddy provides your AI, and your account menu. The sidebar beside it, inside the page, lists **Home**, **My issues** and, under **Projects**, your projects. With the sidebar hidden, the page takes its full width; rest the pointer on the rail to show the sidebar over the page until the pointer leaves both.

On a computer, drag a project up or down the main navigation to put your projects in the order you want, or focus its row and press Alt+Shift+Up or Down Arrow. The order is yours alone and follows your account to every device; the project list beside the back row uses it too. A project you join later is added at the end.

Counters and warnings follow you between levels. **Home** in the rail and the control that leads back to it show the total waiting to be triaged across the projects **Home** lists, the current one included, and a warning when one of your projects is missing assignment rules. A back row shows the counter of the level it returns to as a badge on its arrow, amber while that warning applies. Inside a project, **Triage** and **Feedback** keep that project's own counts. **Agents** shimmers in the rail while one of your code agents works, then shows a dot until you open the conversation: blue when it ended, orange when the agent is waiting for your answer. Desktop tabs carry the same badge as their entry in the rail or the sidebar: the warning on **Home**, the dot on **Agents**, and the counts on **Inbox**, **Code review** and a project's **Triage** and **Feedback**, updated even when the tab is in the background.

Personal cycles and the **My issues** board span projects you can access. Project objectives, pages and feedback belong to one project. Check the active project before creating work or changing settings.

![Project navigation beside the demonstration issue board.](/documentation/en/work-navigation.webp)

### Pick up your work on Home {#home}

**Home** opens on the places you go back to. Under the greeting, **Quick access** shows up to six of them: the boards, pages, databases, objectives and project screens you visit most, such as **Triage** or **Feedback**. A visit counts for less as the weeks pass, so the list follows what you work on now. While there is room, the pages you edited last and your projects' boards complete it, which is also what you find on a new device: your visits stay on the device where you made them and are erased when you sign out. **Code review** and **Agents** are always in the rail, so they join the tiles only once you open them often. On a phone, the tiles are two to a row. In an app with tabs, a tile opens in the tab that already shows it, or in a new one, so **Home** stays open. If you use cycles, the line beside the greeting shows how far the current one is and opens it.

**Needs your attention** then lists up to five things that wait for you: a code agent's question, a conversation that ended or stopped on an error since you last opened it, a review that asks for changes on your pull request, and up to three of your issues whose deadline is close or past. A piece of work appears once: the conversation of an agent stands for its issue and its pull request. The panel leaves when nothing waits for you.

Below, **Code review** lists the reviews asked of you and your pull requests that are ready to merge, and **Inbox** lists your unread notifications, three at most in each; **See all** opens the full list. A project invitation shows above your work, with **Join** and **Decline**. If Smart Fill assigns issues in a project you own while a member has no assignment rule, a line above your work names the project; **Add rules** opens its **Smart Fill** settings. Projects you hid are left out. No AI model writes this page, so it works the same without AI.

A new account finds its first steps on **Home** instead, even after skipping the onboarding: create a project or join one, then create a first issue or import your issues. The cards below them present what else your account can use, such as pages, coding agents and Numo.

For seven days after a version of minddy comes out with illustrated changes, a lavender band at the bottom of **Home** announces it. **See what's new** opens the changelog. Once you have opened it from the band, or closed the band with its cross, it doesn't come back for that version on any of your devices.

### Act from a sidebar row {#sidebar-menus}

Right-click a row in the sidebar to act on what it represents without opening it first. Link rows also offer **Open in a new tab** and **Copy link**, as do **Home**, **Inbox**, **Code review** and **Agents** in the rail. An action that moves something to the trash always comes last, after a separator.

- In the rail, **Home** offers **New issue**, **New project** and **My issues**; **Inbox** offers **Mark all as read** and **Inbox settings**; **Code review** offers **Git settings**; **Agents** offers **New conversation** and **Code agent settings**.
- The **My issues** row offers **New issue**, and a project's **Routines** row offers **New routine** when you own that project.
- A project row, or the project name at the top of its panel, offers **New** (an issue, objective or page in that project) and **Project settings**. The project owner also sees **Move to trash**, which asks for the same confirmation as the project settings; a member or reader sees **Leave project** instead, which asks you to confirm before removing your access ([leaving a project](/docs/projects#project-removal)). The same menu also offers **Hide project**, or **Show project** for a project you hid; see [Hide a project for yourself](/docs/projects#hide-project).
- A project tab offers its own creation entry: **New issue** on Issues, **New objective** on Objectives, **New page** on Pages and **New feedback** on Feedback, which opens the internal feedback composer.
- A triage row offers **Accept**, **Decline** and **Mark as duplicate…**, which ask for the same confirmation or picker as the triage pane, then its **Priority**, **Effort**, **Assignee**, **Categories** and **Objective**, the copy of its identifier and **Move to trash**. A reader can copy the identifier only. See [Review incoming work in triage](/docs/issues#triage-incoming-work).
- An objective row offers **Status**, **Lead** and **Color**, **New issue** in that objective, **View issues** on the project board and **Move to trash**. A reader sees **View issues** only.
- A feedback row offers **Status**, unless a linked issue sets it, **Objective**, **Categories**, **Visibility** when the public board is on, **Publish** while the AI review holds it, **Link to an existing issue**, **Merge into…** when another request can take it, and **Move to trash**. Properties change from the row; the other actions open the request and ask for the same confirmation as its pane.
- A routine row offers **Open latest run** and, to the project owner, **Run now**, **Pause** or **Resume**, **Edit** and **Move to trash**. See [Manage and verify runs](/docs/scheduled-routines#runs).
- A pull request row offers the state changes its current state allows, **Merge** when it is ready, and fix actions when something blocks it. See [Review and merge](/docs/code-work#decision).

The action applies to the row you clicked, even when another project or item is open.

### Panels and mobile navigation {#panels}

An issue opens in a detail panel so the underlying board remains available. A page or a [pull request](/docs/code-work#review-pull-requests) opened from a mention or a link opens the same way, in a side panel with **Expand** to reach the full page. Numo opens from its floating button in a shared conversation panel. Inbox opens as a navigation popover with notifications and invitations. Older dedicated Inbox and Numo links lead to the current entry points; they do not establish separate current screens.

On a phone, the bar at the bottom of the screen holds, from left to right, **Home**, search, the inbox, Numo and **New** (+). A dot on the inbox shows an unread notification or a waiting invitation; a dot on **Home** means that assignment rules are missing.

The sidebar sits to the left of the page. Open it with the menu button at the top left of any page, or by swiping the page to the right: the page slides aside and uncovers it. Swipe back to the left, or tap the page, to close it. When a board or a wide table is scrolled to the right, the swipe first scrolls it back; start from the left edge of the screen to open the sidebar directly.

The sidebar has a single level, without back rows. A project picker comes first, set to the page's project or to the one you last created an issue in, with that project's sections as tiles (**Issues**, **Objectives**, **Triage**, **Feedback**, **Pages**, **Routines**) and a gear for its settings beside its name. Picking another project changes the tiles, not the page. Your other destinations follow, and the bottom of the sidebar holds your account (avatar and name), the AI usage percentage when minddy provides your AI, and **Help**. Create a project with **New project** (+) beside the picker's search field, or from **New** (+) in the bottom bar. When the page has its own list, such as objectives or settings, a second tab at the top of the sidebar shows it, and the sidebar opens on that tab; **Go to** leads everywhere else. A destination with its own list, such as **Pages** or **Triage**, keeps the sidebar open and turns it to that list, so you pick what the page shows; any other destination closes it. When no page is open in **Pages**, **Show pages** opens the sidebar on the list of pages.

A loading bar at the top indicates that navigation is in progress, including while pending page saves finish. Panels use the available screen width, so close or return from the current panel to see the list again. Use visible buttons when a keyboard shortcut is unavailable.

### Desktop tabs {#tabs}

The desktop app adds native tabs and a server picker around the application. A tab is a navigation surface, not a different project membership or account. On the Agents page, a tab takes the title of the open conversation. Expanding a pull request to its full page, or opening a code conversation from elsewhere, uses the first **Code review** or **Agents** tab you already have, whatever it shows, and opening either page returns to that tab; **Open in a new tab** gives it its own. **New tab** (+), right after the tabs, opens a new tab. Tabs that no longer fit the bar move to the **More tabs** menu just before it; close one there with the cross on its row, or with Delete on the selected row. Verify the selected instance when switching servers. Use the [desktop app section](/docs/applications#desktop-app) for installation, native shortcuts and update behavior; the product's page and issue permissions still apply.

## Find work and use keyboard actions {#search-and-shortcuts}

Open the command palette from **Search** in the rail, or from the search button of the bar at the bottom of the screen on a phone. Search for a distinctive title or issue identifier and choose a result. Results are limited to work your account can access; a known identifier does not grant access to another project. The Documentation command opens the public manual in your current language. On a self-hosted instance, this command and the Help menu open the official manual on `www.minddy.app` in a new tab, as do the manual links in settings.

Before you type, **Recent** lists the last five issues, objectives, pages, pull requests and routines you opened, latest first, whether you opened them from the palette or anywhere else in minddy. The one already on screen is left out, so `Enter` takes you back to the previous one. This list stays in your browser: another device has its own, and signing out clears it.

What you type gives a single list, best match first, whatever the type of each result. The name of a project, a setting, a page or an objective is followed by its type at the right of the row. A match in the title counts most, then other search terms such as synonyms, then text inside a page. Among results that match equally well, commands come first, and the project you are in, what you often open and what changed recently move up. All your words must match, but one of them can name the project or the type: `aurora settings` finds the settings of the Aurora project. The initials of a command work too, such as `ni` for **New issue**, and small typos in words of four letters or more are corrected.

Once you type, the palette also finds routines, pull requests, views and inbox notifications; they stay out of the list shown before typing, except the pull requests and routines under **Recent**. Routines and pull requests appear when your plan includes them, and pull requests cover the 100 most recently updated in your linked repositories. Views cover **My issues** and the project you are in. Choosing a routine, a pull request or a view opens it. Choosing a notification opens the **Inbox** on the tab that lists it, **Unread** or **All**, scrolls to it and highlights it briefly; it stays unread until you open it. Projects you hid stay out of these results.

Choosing what to link also happens in the palette. Adding a relation, linking an issue to a pull request or a pull request to an issue, and attaching a page as a resource open it on the items you can choose only, and its search field says what you are picking. For a relation, choose its type in the menu first; the palette then lists the issues and objectives that can take it. Choosing an item links it; Escape closes the palette without linking anything.

Press Command+K on macOS or Ctrl+K on Windows/Linux to open the command palette; Command/Ctrl+P is an alternative application binding. Outside editable text, ? opens shortcut help and C opens issue creation. On a hovered issue card or its supported detail controls, S opens status, P priority, E effort, A assignee, L categories, D due date and O objective. R adds a relation from the same places, on an objective page and in the new-issue form: choose the relation type, then the other issue or objective. When the card is part of a selection, these keys change every selected issue; assignee, objective, categories and relations only reach the selected issues of that card's project. On a hovered card, Shift+P hands the issue's implementation prompt to the first agent app connected to minddy MCP, or copies it when none is connected, and Shift+A starts minddy's [code agent](/docs/code-agent) on the issue at once: on this computer when it can run the agent, otherwise on the first of your computers online. When none of your computers can run it, a message says so. On a pull request's page, the same two keys hand over its fix when something blocks it, otherwise its review. On a hovered card, Shift+@ opens the assistant in its **Code** mode on that issue, with the message field empty and ready for typing; where typing @ already takes Shift or Option, press Option+Shift+2 on macOS or Alt+Shift+2 on Windows/Linux. With several issues selected, Shift+A and Shift+@ take them all. Shift+C goes to a comment field, ready for typing, with the thread scrolled to its latest message: that of a hovered issue card or of a hovered row in the objectives, feedback, pull requests, pages or triage list, or, with nothing hovered, that of the issue, objective, feedback, pull request or page on screen. A page opens its **Activity** panel for it. Shift+C acts on that one item, even when the card is part of a selection. On an objective page and in the new-objective form, S opens its status, A its lead, D its target date and C its color; there, C does not create an issue. These single-key actions do not intercept typing in an input, textarea or content editor. Command/Ctrl+Shift+K, for the task notebook, works while you type; so does Command/Ctrl+Shift with an arrow key, which changes tab or sidebar option, except in a page, the task notebook or a description, where it selects text. Navigation sequences such as G then H (Home) and G then I (Inbox) use two successive keys; G then W reaches Pages only in a project context. G then A opens Numo's panel, G then J opens the code agent, the assistant in its **Code** mode, and G then C opens the [Agents page](/docs/code-agent#agents-page); the command palette lists it as **Code agent** in the desktop app or once you have a project you can write to. In the expanded Numo panel, a quick burst of keys is typed into Numo's composer instead (on the Agents page, into the conversation's message field), and a single key runs its shortcut after a short pause ([type into Numo](/docs/numo#work-with-numo)).

To reach a setting, type its name in the command palette or in the filter field at the top of the settings sidebar. Both find every settings card and individual settings such as the language, the theme, each palette, transparency and the two **Starting an issue** switches. Choosing a result opens the right settings tab, scrolls to the card or row and highlights it. Command+T on macOS or Ctrl+T on Windows/Linux opens the new-tab palette; a setting chosen there opens in a new app tab. Inside a project, it also offers **New page**, which creates a page in that project and opens it in a new tab. English and French keywords work whatever the interface language.

Command+F on macOS or Ctrl+F on Windows/Linux searches the page or the task notebook on screen with minddy's [find and replace bar](/docs/pages#find-and-replace). On other screens, and when another dialog is open over the page, it opens the browser's find.

Use the keyboard shortcuts help to inspect the commands available on your platform. Open it with `?`, from the command palette or with **Keyboard shortcuts** in the **Help** menu at the foot of the rail. minddy distinguishes application shortcuts, issue-property actions and native desktop tab or window shortcuts. Check where focus is before using a command: typing inside an editor and acting on the surrounding issue are different contexts.

![Search results for a demonstration issue identifier.](/documentation/en/work-search.webp)

### Order of issues in search {#issue-search-order}

In the command palette, including when it opens to choose an issue for a relation, a duplicate, a pull request or a feedback post, issues are ranked by how well they match what you type. Their status decides between close matches: **In progress** and **In review** move an issue up slightly, while **Triage**, **Done**, **Canceled** and **Duplicate** move it down, so such an issue only passes an open one when it matches clearly better. Before you type, issues are listed by status, as below.

`@` mentions, Numo's **Add context** → **Issue** menu and the search used by Numo and MCP agents list **In progress** and **In review** issues first, then **Backlog** and **Todo** issues. **Triage**, **Done**, **Canceled** and **Duplicate** issues always come last and stay selectable. Within each group, the best text match comes first.

Everywhere, an identifier typed in full, such as `MIN-42`, puts that issue first, whatever its status.

### Search issues by meaning {#search-by-meaning}

When a query describes the work instead of naming it, issue search also finds issues with a close meaning, even when they use other words. For example, “login fails after a password reset” can find an issue titled “Session lost when the password changes”. This applies to the command palette, `@` mentions in descriptions, pages, comments and the Numo composer, the relation pickers, **Mark as duplicate…** in triage, **Link an issue** on a pull request, Numo's **Add context** → **Issue** menu and **Link to an existing issue** on feedback.

Text matches and exact identifiers always come first and keep their order. Shortly after you stop typing, at most five issues found by meaning are added after them under **Related by meaning**. Until they arrive, a **Searching by meaning…** line shows that the search is still running (in the command palette, only when no text result matches). If none is found, it reads **No issue related by meaning**; an `@` menu with no text match closes instead. An issue already listed is not repeated, and the highlighted row does not move. Each picker keeps its own rules, so only issues it could already offer appear: a relation picker, for example, still offers only issues of the same project that are not linked yet. The command palette searches the projects you can read, up to the 25 most recently updated; its bulk-selection actions do not use search by meaning.

Search by meaning has these limits:

- The query needs at least two words, or one word of at least six letters. Identifiers such as `MIN-42`, `#42` or `42`, and very short queries, use text search only.
- It relies on the index that Smart Fill builds from issue titles and descriptions. An issue not indexed yet, or whose author turned off [**Index issues**](/docs/issues#smart-fill-preferences), is found by its words only. Issues in the trash never appear.
- If you turned off **Index issues** in **Account settings** → **Smart Fill** → **Issue indexing**, your searches compare words only. The same applies when your AI budget is exhausted or when the provider does not answer within a few seconds. The text results remain and no error is shown.
- An `@` query whose text already matches a person, a project or a page is not searched by meaning. In a project with more than 3,000 indexed issues, only the 3,000 most recently indexed are compared; the others are found by their words.

Each new query uses one AI call, counted in your **Automations** share and listed in usage history as **Issue search**. A query repeated within about 15 minutes is normally not charged again.

### Move around with the keyboard {#keyboard-navigation}

The first Tab on a page shows **Skip to content**: press Enter to move past the sidebar to the page itself. While you move with Tab, the focused control has an outline in the accent color; it disappears when you click. On a board, Tab reaches each issue card: Enter opens the issue, and the single-key field actions above (S, P, E…) act on the focused card as they do on a hovered one.

### Use an equivalent visible control {#shortcut-alternatives}

Issue fields have visible property pickers as well as keyboard actions. Use those pickers on mobile or when a shortcut is intercepted by the browser or operating system. Close an overlay or return focus to the intended surface before trying another action.

Search can find an issue absent from the current filtered view. If a result is missing, confirm the project, account and instance, then use a more distinctive query. Do not create a duplicate merely because the current board hides the task. The public documentation has its own localized text search, independent of Numo and provider configuration.
