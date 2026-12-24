---
{
  "id": "views",
  "locale": "en",
  "title": "Views and filters",
  "shareHighlights": [
    {
      "text": "filters",
      "tone": "lavender",
      "icon": "filter"
    }
  ],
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
  "revision": 15,
  "sourceRevision": 15,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-07",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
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
      "lib/server/view-share-board.ts",
      "components/share-board-shell.tsx",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/view-share-flow.tsx",
      "components/settings/project-shares-section.tsx",
      "components/filter-menu.tsx",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx"
    ]
  },
  "review": {
    "revision": 15,
    "fact": "agent:claude-code (MIN-1154: the cross-project board renamed My issues; it keeps the My issues view and the Cycle tab, and views are created on project boards only, checked against components/global-board.tsx, components/board-toolbar.tsx, lib/server/views.ts and messages/en.json; covered by unit tests and exercised in a browser on a local candidate against the preview database (sidebar, tab strip and palette labels, G M and G B, no New view or Save as view on this board, both kept on a project board); no figure in this article shows the cross-project board, none recaptured); agent:claude-code (MIN-1089: Share view left the active view's menu on a project board; the share procedure and the revocation step now go through the header's Share panel, in the tab named after the view, or through a right-click on a view's tab; written from the implementing agent's change description and the source files components/board-toolbar.tsx, components/project-share-panel.tsx and components/project-share-button.tsx; labels checked against messages/en.json; not exercised by this reviewer; figures not recaptured, share-a-view-steps still shows the unchanged first step of the wizard); agent:claude-code (MIN-1060 read-only scope: the share procedure, the visitor paragraph, the revocation step and the share figure; checked against components/view-share-flow.tsx (creation steps, link settings, Stop sharing), components/settings/project-shares-section.tsx (Edit on a view), lib/server/view-share-board.ts (issues kept by the view filters, never triage, assignee and author served, plan and internal fields withheld, the closed list of activity events) and components/share-board-shell.tsx (15-second refresh); exercised by this agent on a local candidate against the preview database, signed in for the share flow and signed out for the link; labels checked against the catalog; figure share-a-view-steps recaptured with captures/shots/documentation-work); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/view-share-flow.tsx, components/share-board-switch.tsx and messages/*.json; the view switch itself was not exercised in a browser, the resulting board tab was; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1154 My issues passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1089 share path and revocation sentences, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1060 share procedure, visitor paragraph, revocation step, figure alt and caption; self-reviewed key by key against the English source and the catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: en changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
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
      "src": "/documentation/en/work-view-filters.webp",
      "alt": "Filters menu with its search field, Create with Numo, the property submenus and Sort.",
      "caption": "Search any filter value, open a property's submenu or choose a sort order. Create with Numo lets you describe the filters you want instead.",
      "revision": 15,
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
      "src": "/documentation/en/work-share-view.webp",
      "alt": "First step of sharing a view: a choice between Password and Anyone with the link.",
      "caption": "Sharing a view starts by choosing who can open the link. Shared views are always read-only.",
      "revision": 15,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1156,
        1048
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

Start from a project board. Use its filters, sort and display controls to choose the work you need. Check the scope before saving: a personal view and a project view do not represent the same access boundary. **My issues**, the board that gathers your issues from every project, has a single view: change its filters there and choose **Save** to keep them. The views you create belong to a project board.

Filter on supported properties such as status, assignee, priority, categories or objective. Sort the result to make the next action clear. In kanban, issues remain grouped by status; changing a view does not edit their status or assignment. Without a status filter of its own, a board shows only **Backlog**, **Todo**, **In progress** and **In review**. Select **Done** or **Canceled** in the **Status** filter to show those columns; a view keeps the status filter you save with it.

With the **Manual** sort, drag a card within its column to change its place. From the keyboard, focus the card and press Shift+F10, or right-click it: **Reorder** offers **Move up**, **Move down** and **Move to top**. **My issues** offers the same entry, except on the **Cycle** tab, whose order is set for you.

In the **Filters** menu, each property opens a submenu. Type in the menu's search field to find a value in any property; a match shows the property it belongs to, such as **Priority › High**. On a board where Numo is available, **Create with Numo** comes first in the menu, then moves to the end of the list while you type: choose it to send what you typed to Numo, which updates the current view's filters. Chosen with nothing typed, it opens the Numo composer.

Save the view with a name describing its purpose, then select it again in the view bar at the top of the board (a menu on a narrow screen) and verify its filters. Edit or remove it when its purpose changes. **Delete view** asks for confirmation, and a board always keeps at least one view of its own. For publication permissions and revocation, see [sharing a view](#share-a-view).

![Filters menu with its search field, Create with Numo, the property submenus and Sort.](/documentation/en/work-view-filters.webp)

### Empty or unexpected results {#view-recovery}

Check every filter, the active project and your membership when expected issues are absent. Clear restrictive filters before assuming data was deleted. After editing an issue, it can legitimately leave a filtered view. Search its identifier, or select **Done** and **Canceled** in the **Status** filter of an otherwise unfiltered project board, to inspect the saved values.

A saved view is not a copy of its issues. Deleting the view removes that view configuration, while deleting selected issues changes the underlying project work.

## Share and revoke a read-only view {#share-a-view}

To share the view on screen, choose **Share** in the header of an eligible project board, open the tab that carries the view's name and choose **Share view**; [the project's share panel](/docs/projects#share-panel) describes that panel. You can also right-click the tab of any view in the view bar and choose **Share view**. You need to be the owner or a Member; readers keep their personal views but cannot share views. A personal view within the project can be shared only by its own user. **My issues** cannot be shared. Review its filters and visible content before publication. Choose a public secret link or password protection where offered; passwords require at least eight characters. Copy the generated link only after the sharing change succeeds. Once a link exists, Share view opens its settings: who can open it, the link itself and its visits over the last 30 days.

Open the link in a separate browser session without your account. Inspect the issue subset, fields and any linked content a visitor can see. A public link grants the view's read-only access rather than membership or edit permission in the project.

A visitor gets the project board in read-only mode, limited to the issues the view's filters keep. Issues in **Triage** never appear. They can open an issue and read its description along with the properties on its card: categories, objective names, due dates, recurrence and any remote forge links. They also see who created an issue, who it is assigned to and its activity: who changed its status, priority, effort, assignee, categories, due date or recurrence, and when. A title or description edit is listed without the text. Implementation plans, comments, resources, pull requests and member email addresses stay inside the project. An open link follows the board: it reloads the issues and the view's columns and order every 15 seconds. A parent or a relation appears only when both issues are in the view. Read the descriptions of the issues the view keeps before you share it; hiding a card property does not remove that content from the link.

![First step of sharing a view: a choice between Password and Anyone with the link.](/documentation/en/work-share-view.webp)

### Revoke and verify {#revoke-view}

While the project's collaboration board is on, **Include on the collaboration board** gives the link a tab on the board. The switch is on the last step of the wizard and in the link's settings. [Add pages, databases and views to the collaboration board](/docs/feedback#feedback-pages-and-views) describes what visitors see.

Open **Share view** again, from the **Share** panel or by right-clicking the view's tab, select **Stop sharing** and confirm. In Project settings, the **Sharing** tab lists every link of the project; a view's menu there opens the same link settings with **Edit** and can turn the link off. Sharing again creates a new link. Open the old link anonymously again to check that access is denied. Revocation cannot recall copies or screenshots a visitor already saved.

Secret view links use the private-link publication path and remain `noindex`. That indexing policy limits search-engine discovery but is not a password. Keep the link private if its contents are sensitive, and use password protection when appropriate. Do not confuse a user's shared view with the indexed official documentation.

If the anonymous result differs from your expectation, inspect the saved view and sharing configuration before forwarding its link. Verify the scope again after changing filters or linked content.
