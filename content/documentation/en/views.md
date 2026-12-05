---
{
  "id": "views",
  "locale": "en",
  "title": "Views and filters",
  "summary": "Save a filtered view of the issues you can access in minddy, share a project view through a read-only public link, and revoke it when needed.",
  "topic": "Plan and find work",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W13",
    "W14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-11-17",
  "compatibility": {
    "version": "0.45.1 (MIN-1074 release review)",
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
      "content/knowledge/productivity.md",
      "components/board-toolbar.tsx",
      "components/sidebar-filter-field.tsx",
      "app/api/views/[id]/share/route.ts",
      "app/share/[token]/page.tsx",
      "content/knowledge/feedback.md",
      "lib/server/view-shares.ts",
      "lib/public-board-projection.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/share-view-dialog.tsx",
      "components/filter-menu.tsx"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude (searchable filter menus: views-and-filters-steps recaptured on 2026-11-01 from the local candidate against the preview demo account (Aurora) with documentation-work, API writes blocked, image inspected for labels, margins and clipping; filter-menu paragraph checked against components/board-toolbar.tsx and components/filter-menu.tsx; no browser walkthrough of the procedures); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude (en figure alt text and caption with catalog UI labels; agent self-review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-05"
  },
  "related": [
    "navigation",
    "pages",
    "permissions-and-public-links"
  ],
  "aliases": [
    "views-and-filters",
    "share-a-view"
  ],
  "tags": [
    "Save a view of your work",
    "Share and revoke a read-only view"
  ],
  "figures": [
    {
      "id": "views-and-filters-steps",
      "kind": "screenshot",
      "src": "/documentation/en/work-view-filters.png",
      "alt": "Filters menu with its search field, Create with Numo, the property submenus and Sort.",
      "caption": "Search any filter value, open a property's submenu or choose a sort order. Create with Numo lets you describe the filters you want instead.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        304,
        448
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "share-a-view-steps",
      "kind": "screenshot",
      "src": "/documentation/en/work-share-view.png",
      "alt": "View-sharing dialog with private access selected.",
      "caption": "Private, password-protected and public access are distinct choices. This capture keeps the view private.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        496,
        234
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "views-and-filters-steps",
    "share-a-view-steps"
  ]
}
---

A view saves how you filter and display issues without copying or changing them. Configure the view for your work first; sharing an eligible project view is a separate step that gives visitors read-only access to the published content.

## Save a view of your work {#views-and-filters}

Start from a project board or a personal cross-project issue surface. Use its filters, sort and display controls to choose the work you need. Check the scope before saving: a personal view and a project view do not represent the same access boundary.

Filter on supported properties such as status, assignee, priority, categories or objective. Sort the result to make the next action clear. In kanban, issues remain grouped by status; changing a view does not edit their status or assignment. Without a status filter of its own, a board shows only **Backlog**, **Todo**, **In progress** and **In review**. Select **Done** or **Canceled** in the **Status** filter to show those columns; a view keeps the status filter you save with it.

With the **Manual** sort, drag a card within its column to change its place. From the keyboard, focus the card and press Shift+F10, or right-click it: **Reorder** offers **Move up**, **Move down** and **Move to top**. **All issues** offers the same entry, except on the **Cycle** tab, whose order is set for you.

In the **Filters** menu, each property opens a submenu. Type in the menu's search field to find a value in any property; a match shows the property it belongs to, such as **Priority › High**. On a board where Numo is available, **Create with Numo** comes first in the menu, then moves to the end of the list while you type: choose it to send what you typed to Numo, which updates the current view's filters. Chosen with nothing typed, it opens the Numo composer.

Save the view with a name describing its purpose, then select it again in the view bar at the top of the board (a menu on a narrow screen) and verify its filters. Edit or remove it when its purpose changes. **Delete view** asks for confirmation, and a board always keeps at least one view of its own. For publication permissions and revocation, see [sharing a view](#share-a-view).

![Filters menu with its search field, Create with Numo, the property submenus and Sort.](/documentation/en/work-view-filters.png)

### Empty or unexpected results {#view-recovery}

Check every filter, the active project and your membership when expected issues are absent. Clear restrictive filters before assuming data was deleted. After editing an issue, it can legitimately leave a filtered view. Search its identifier, or select **Done** and **Canceled** in the **Status** filter of an otherwise unfiltered project board, to inspect the saved values.

A saved view is not a copy of its issues. Deleting the view removes that view configuration, while deleting selected issues changes the underlying project work.

## Share and revoke a read-only view {#share-a-view}

Open the view menu on an eligible project board and choose Share view. You need to be the owner or a Member; readers keep their personal views but cannot share views. A personal view within the project can be shared only by its own user. Global cross-project views cannot be shared. Review its filters and visible content before publication. Choose a public secret link or password protection where offered; passwords require at least eight characters. Copy the generated link only after the sharing change succeeds.

Open the link in a separate browser session without your account. Inspect the issue subset, fields and any linked content a visitor can see. A public link grants the view's read-only access rather than membership or edit permission in the project.

Shared cards expose their titles and displayed properties, including assignee names, categories, objective names, due dates, recurrence and any remote forge links. The projection excludes issue descriptions, implementation-plan bodies and member email addresses. Parent and relation chips can show identifiers of project issues outside the view filter. Review those names and identifiers as well as the visible columns; hiding a card property is not a general content-redaction tool.

![View-sharing dialog with private access selected.](/documentation/en/work-share-view.png)

### Revoke and verify {#revoke-view}

Return to the view's share controls and make it private to revoke publication, then confirm with **Stop sharing**. Sharing again creates a new link. Open the old link anonymously again to check that access is denied. Revocation cannot recall copies or screenshots a visitor already saved.

Secret view links use the private-link publication path and remain `noindex`. That indexing policy limits search-engine discovery but is not a password. Keep the link private if its contents are sensitive, and use password protection when appropriate. Do not confuse a user's shared view with the indexed official documentation.

If the anonymous result differs from your expectation, inspect the saved view and sharing configuration before forwarding its link. Verify the scope again after changing filters or linked content.
