---
{
  "id": "permissions-and-public-links",
  "locale": "en",
  "title": "Permissions and public links",
  "shareHighlights": [
    {
      "text": "Permissions",
      "tone": "lavender",
      "icon": "team"
    },
    {
      "text": "public links",
      "tone": "sky",
      "icon": "share"
    }
  ],
  "summary": "How minddy checks project roles on every operation, what a public link or a shared page exposes, and how to verify that revoking a link works.",
  "topic": "Technical concepts",
  "type": "explanation",
  "audiences": [
    "owner",
    "integrator"
  ],
  "workflows": [
    "T02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 18,
  "sourceRevision": 18,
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
      "desktop",
      "mobile",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/pages.ts",
      "lib/server/page-publication.ts",
      "lib/server/mcp/auth.ts",
      "proxy.ts",
      "content/knowledge/settings-and-data.md",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pages/page-publish-dialog.tsx",
      "lib/server/page-actor.ts",
      "lib/server/share-guests.ts",
      "components/pages/share-shell.tsx",
      "lib/server/share-stats.ts",
      "lib/server/view-shares.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/use-public-reachability.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/workflow-shares.ts"
    ]
  },
  "review": {
    "revision": 18,
    "fact": "agent:claude-code (MIN-1277: the access list of project secrets, checked against lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: what a workflow link shows, checked against lib/server/workflow-shares.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1297: a local instance offers no new shared link, checked against lib/use-public-reachability.ts and components/settings/project-shares-section.tsx; no figure affected); agent:claude-code (MIN-1105: members invite, and the project invite link gives a role only to someone who signs in and joins; checked against lib/server/members.ts and lib/server/invite-link.ts; no figure affected); agent:claude-code (MIN-1079: a link's guest also exports a database as a CSV table, limited to the entries of the link, checked against lib/server/pages-export.ts and its guest test and components/pages/page-document-actions.tsx; exercised in a browser on a local candidate against the preview database; the diagram is unaffected and kept; no screenshot recaptured); agent:claude-code (MIN-1089: paragraph added on inviting into the project (account, role, whole project; the Share panel or Project settings, Members) versus sharing by link (no account, the shared item only; the panel's tab named after the item), and on link guests not seeing the Share button; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/en.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the diagram is unaffected and kept; no screenshot in scope); agent:claude-code (MIN-1065 second follow-up: corrects the earlier statement that a guest only reads a database's table; a guest on a Can edit link editing a shared database, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/en.json; no figure affected); agent:claude-code (MIN-1065 follow-up: prose aligned with the Share page dialog labels of messages/en.json; what a guest sees of members, activity, versions and databases written from the ticket's change description; not exercised in a browser for this review; the diagram and its SVG fallback still say publication and were left unchanged); agent:claude-code (MIN-1065: access levels, share guests, per-day link statistics and the effect of changing or revoking a link on guest sessions, checked against docs/security/project-roles.md section 8, lib/server/page-actor.ts, lib/server/share-guests.ts, lib/server/share-stats.ts and lib/server/view-shares.ts; labels checked against messages/en.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; the diagram is unaffected and kept; no screenshot recaptured); agent:claude-code (published-page mention sentence checked against components/public-page-body.tsx and app/p/[token]/published-page.tsx: a mention of a page in the published set shows its title and opens under the same link, any other page shows the Sub-page not published label, inert; rest of the article unchanged since the previous review; no figure recaptured, existing figures do not show the changed behavior); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 follow-up: the guest of a link keeps Export in Page options, a Markdown file or the print view for a page and an archive for a database, limited to the pages of the link, checked against components/pages/page-document-actions.tsx, app/api/projects/[id]/pages/[pageId]/export/route.ts, lib/server/pages-export.ts and its tests, app/p/[token]/print/[pageId]/page.tsx and messages/*.json; a link that only reads shows no comments button; exercised signed out on a local candidate against the preview database: both downloads, the print view and the absence of a member's comment; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the sentence on links listed on the board checked against lib/server/feedback/public-nav.ts and messages/*.json; a protected link's named tab and password prompt were opened anonymously in a browser on a local candidate; rest of the article unchanged; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1284 passage self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1105 passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1079 CSV export passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1089 share panel passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1065 second follow-up passages on guests editing a database and the mention menu, self-written in English, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1065 follow-up passages on the sharing labels and guests, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1065 access-level, guest, statistics and session-revocation paragraphs, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en changed sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: en label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: en sentence on what a guest reaches rewritten for the export, with catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: en changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "pages",
    "views",
    "encryption-and-data-boundaries"
  ],
  "aliases": [],
  "tags": [
    "Understand permissions and public links"
  ],
  "figures": [
    {
      "id": "permissions-and-public-links-flow",
      "kind": "diagram",
      "src": "/documentation/en/permissions-and-public-links-flow.svg",
      "alt": "Diagram: Account and project permission checks. Private object or explicit publication. Published set only; signed file access. Revoke link; issued file URLs expire later.",
      "caption": "Publication exposes only selected content; previously issued file links can remain valid after revocation until they expire.",
      "revision": 18,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Account and project permission checks"
          },
          {
            "title": "Private object or explicit publication"
          },
          {
            "title": "Published set only; signed file access"
          },
          {
            "title": "Revoke link; issued file URLs expire later"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "permissions-and-public-links-flow"
  ]
}
---

## Apply the object’s access boundary {#permissions-and-public-links}

The server checks project access and your project role on every scoped operation. Each project has one owner, who manages owner-only settings, roles and integrations. Members work on project content and can invite people. Readers can read it and, when the owner turns on **Can comment** for them, comment; they cannot edit content or create share links, and they do not see integrations or share and board tokens. A project's [secrets](/docs/secrets#secret-access) follow a list of their own, which the owner manages. The [project roles](/docs/projects#member-permissions) table lists each role's access. A client hiding a control is not authorization. Personal account settings, notebook and owner-only Numo chats do not become shared when a project is attached as context. MCP acts as its authorized account and follows that account's current role in each project on every call; it does not turn an agent into an instance administrator. Project integrations with `mdy_` keys are not people: they keep the fixed permissions of their kind and receive no role.

A role change or removal applies to the next request. Content already delivered is not recalled, and a signed URL already issued for a private file stays valid until it expires, at most 10 minutes later.


![Diagram: Account and project permission checks. Private object or explicit publication. Published set only; signed file access. Revoke link; issued file URLs expire later.](/documentation/en/permissions-and-public-links-flow.svg)

## Understand what a publication exposes {#publication}

A shared page, database or view uses an opaque bearer link, optionally protected by a password. The owner and members can create and revoke these links; readers cannot. Anyone with the link and, when required, its password can access the shared content. Revoke the link when no longer needed. On a shared page, a mention of a page in the shared set shows its title and opens that page under the same link; a mention of any other page shows **Unavailable** and does not open, so excluded titles are not exposed. Attachments are signed only for shared pages while the private bucket and authenticated application routes remain closed. Mentions may remain text without private profile links. A shared database always includes its entries. A [local instance](/docs/install-locally#inbound-reachability) opens on one computer only, so it offers no new link; you can still open or turn off the links created before.

A shared view and a link open to anyone are read-only. A password-protected link to a page or a database also carries an access level: **Can read**, **Can comment** or **Can edit**. With the last two, a visitor enters a name after the password and becomes a guest of that link, without a minddy account; what they write is signed with that name followed by “(guest)”. A guest is not a project member and does not count toward the plan's guests-per-project limit. They reach the shared page and, when sub-pages are included, the pages below it, and nothing else in the project: no sidebar, issues, objectives, other pages, Numo or search. **Page options** › **Export** still gives them what they read as a file: Markdown or a PDF for a page, an archive or a CSV table for a database, limited to the pages of the link. Of the project's members, a guest sees names and avatars only, never email addresses or roles. Whatever the access level, a guest never sees a page's activity or version history. A guest on a **Can edit** link edits a shared database like a page; on the other levels the table is read-only. The [Pages guide](/docs/pages#page-guests) lists what each level allows.

An invitation gives an account a role on the whole project: the owner or a member sends it from the **Share** panel, which opens from the header of every project screen, or from **Project settings** → **Members**. The project's [invite link](/docs/projects#invite-link) also gives a role on the whole project, but only to someone who signs in and chooses to join; reset it if it spreads beyond the people you meant. A link needs no account and opens the shared item only: on a page, a database or a saved view that can be shared, the owner and members create it from the tab of that panel that carries the item's name. A guest who arrived through a link does not see the **Share** button.

For the owner's [**Sharing** tab](/docs/projects#shared-items), minddy counts visits, visitors, comments, edits and guests per link and per day. It stores no IP address, browser or account with these counts. To count a visitor once a day, it keeps a keyed digest of their address for two days at most, which cannot be matched across days or links.

A link placed on the project's [collaboration board](/docs/feedback#feedback-pages-and-views) is listed there by name, a protected link included; its password is still needed to open it.

The link of a [workflow](/docs/workflows#share-workflow) is open to anyone and read-only. It shows the workflow's full text and the name of the person who shared it, and never the project, its conversations or its results. The owner and members create and disable it.

## Check sharing and revocation anonymously {#revocation}

Open the result in a separate signed-out session, inspect the intended content and files and verify excluded objects remain inaccessible. Revoke the link and test it again. Already copied data cannot be recalled, and a previously issued signed file URL can remain valid until expiry; file URLs issued for a shared page last 24 hours. User secret links remain `noindex`, separate from this indexable official documentation. Noindex is a crawler instruction, not an access control. Never paste private bearer links into public reports or documentation examples.

Changing a link's password or access, or switching it between password and public, ends the sessions opened under the previous settings at their next request: visitors enter the password again, and guests their name too. Removing one guest in the **Share page** dialog ends that guest's session only, and they can join again while they know the password. Revoking or disabling the link ends every session.

Removing a member, or making them a Reader, closes none of the project's page, database and project view links, including the ones they created. They can still open a link they know like any other visitor, with its password if it has one, and edit through it when it grants **Can edit**. Before or after the change, review the links under [**Shared items**](/docs/projects#shared-items), then change the password of the ones to keep or choose **Disable link**. The link of a personal view does close when its owner leaves the project or becomes a Reader.
