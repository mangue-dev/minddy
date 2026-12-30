---
{
  "id": "pages",
  "locale": "en",
  "title": "Pages",
  "shareHighlights": [
    {
      "text": "Pages",
      "tone": "sky",
      "icon": "file"
    }
  ],
  "summary": "Build a project wiki, edit and discuss pages, manage files and history, share or export content, and find the supported database import workflow.",
  "topic": "Pages and databases",
  "type": "guide",
  "audiences": [
    "member",
    "visitor"
  ],
  "workflows": [
    "P01",
    "P02",
    "P03",
    "P04",
    "P05",
    "P06",
    "P07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 47,
  "sourceRevision": 47,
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
      "lib/keyboard/send-shortcut.ts",
      "components/pages/blocks/image-view.tsx",
      "lib/page-icon.ts",
      "components/pages/page-icon-picker.tsx",
      "content/knowledge/pages.md",
      "components/pages/page-create-menu.tsx",
      "components/pages/page-tree.tsx",
      "components/pages/page-editor.tsx",
      "components/pages/page-slash-command.tsx",
      "components/pages/page-presence.tsx",
      "components/pages/page-conflict-banner.tsx",
      "lib/pages-merge.ts",
      "components/pages/page-view.tsx",
      "components/pages/page-uploads.tsx",
      "lib/server/page-files.ts",
      "lib/server/page-publication.ts",
      "components/pages/page-history.tsx",
      "lib/server/page-versions.ts",
      "components/pages/page-publish-dialog.tsx",
      "app/p/[token]/page.tsx",
      "components/pages/page-document-actions.tsx",
      "lib/server/pages-export.ts",
      "components/pages/page-print-view.tsx",
      "components/file-viewer.tsx",
      "lib/attachment-preview.ts",
      "components/image-viewer.tsx",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/use-semantic-mentions.ts",
      "components/markdown-mention.tsx",
      "components/editor/comment-editor.tsx",
      "docs/page-collaboration.md",
      "lib/use-page-collaboration.ts",
      "lib/page-collaboration-stream.ts",
      "components/pages/page-promotion-context.tsx",
      "components/pages/page-promotion-context.test.tsx",
      "components/pages/page-database-view.tsx",
      "lib/server/page-database-views.ts",
      "components/pages/page-comment-bubble.tsx",
      "components/editor/mobile-editor-toolbar.tsx",
      "components/editor/rich-editor.tsx",
      "components/pages/page-extensions.ts",
      "components/pages/blocks/image.ts",
      "lib/pages-markdown.ts",
      "components/pages/blocks/subpage.ts",
      "lib/server/pages.ts",
      "lib/pages-subpage.ts",
      "lib/pages-export.ts",
      "components/pages/page-comment-thread.tsx",
      "components/pages/page-comment-margin.tsx",
      "lib/server/assistant/execute-tool.ts",
      "lib/server/assistant/tools.ts",
      "lib/keyboard/shortcuts.ts",
      "components/editor/find-bar.tsx",
      "components/editor/find-replace.ts",
      "lib/keyboard/find-shortcut.ts",
      "components/pages/blocks/math.ts",
      "components/markdown-math.tsx",
      "lib/math-syntax.ts",
      "components/mermaid-diagram.tsx",
      "lib/mermaid-render.ts",
      "components/pages/blocks/table.ts",
      "components/pages/table-editing.ts",
      "components/pages/table-html.ts",
      "components/editor/table-controls.tsx",
      "components/editor/table-drag.ts",
      "lib/table-column-widths.ts",
      "components/pages/table-commands.ts",
      "components/pages/table-to-database.ts",
      "lib/database-import/from-table.ts",
      "components/editor/math-edit-menu.tsx",
      "components/code-block-lowlight.ts",
      "app/globals.css",
      "components/pages/page-peek-panel.tsx",
      "components/global-page-panel.tsx",
      "components/pages/pages-shell.tsx",
      "components/pages/block-gutter.tsx",
      "components/editor/suggestion-menu.tsx",
      "components/editor/suggestion-chip.ts",
      "components/editor/suggestion-menu.test.tsx",
      "components/editor/block-selection.ts",
      "components/editor/document-editor.tsx",
      "app/tokens.css",
      "components/pages/block-actions.ts",
      "lib/selection-menu-visibility.test.ts",
      "lib/mention-menu.ts",
      "components/pages/block-menu.tsx",
      "lib/action-menu-search.ts",
      "components/pages/block-drag.ts",
      "components/mention-hover-card.tsx",
      "lib/server/mention-preview.ts",
      "components/pages/page-backlinks.tsx",
      "lib/use-context-mentions.ts",
      "components/markdown-link-menu.tsx",
      "components/link-preview-card.tsx",
      "components/editor/link-preview.tsx",
      "app/api/link-preview/route.ts",
      "lib/server/page-actor.ts",
      "lib/server/share-guests.ts",
      "components/pages/share-shell.tsx",
      "components/settings/project-shares-section.tsx",
      "lib/server/share-stats.ts",
      "lib/server/view-shares.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/server/database-export.ts",
      "components/scratchpad/task-item-view.tsx",
      "components/pages/page-task-surface.tsx",
      "components/agent/build-actions.tsx",
      "components/agent/use-code-agent-launcher.ts",
      "lib/server/page-tools.ts",
      "lib/server/assistant/tools/pages.ts",
      "lib/server/mcp/page-tools.ts",
      "lib/server/page-agent-icon.test.ts",
      "lib/server/document-images.ts",
      "lib/server/page-icon-upload.ts",
      "lib/use-lasting-flag.ts"
    ]
  },
  "review": {
    "revision": 47,
    "fact": "agent:claude-code (MIN-1425: equations drawn in published comments, messages and answers; checked against components/markdown-math.tsx, components/markdown.tsx, components/assistant/chat-message.tsx and components/ai-elements/message.tsx; covered by unit tests and a browser check; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1422: Mermaid code blocks shown as diagrams; checked against components/mermaid-diagram.tsx, components/code-block-surface.tsx and lib/mermaid-render.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1420: quotes that start with [!type] read as callouts; checked against components/pages/blocks/callout.ts and lib/pages-callout-paste.ts; covered by unit tests and a browser check in a page, an issue description and the notebook; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1421: headings 4 to 6, numbered task lists, superscript and subscript, LaTeX delimiters and YAML headers read from Markdown; checked against components/pages/blocks/heading.ts, components/scratchpad/task-markdown.ts, components/pages/script-marks.ts, components/pages/blocks/math.ts and components/pages/front-matter.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1298: log, code, data, configuration, calendar and contact files open in the plain text reader, TSV as a table; checked against lib/attachment-preview.ts, lib/server/csv-preview.ts and components/file-viewer.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: the save indicator waits before it shows; checked against components/pages/page-view.tsx and lib/use-lasting-flag.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: Enter sends a message or a comment and continues a list, table, quote or code block, long texts need Command/Ctrl+Enter, a touch screen breaks the line; checked against lib/keyboard/send-shortcut.ts, lib/keyboard/use-send-shortcut.ts and components/editor/document-editor.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry, whose settings are confirmed before the page is saved; checked against components/agent/build-actions.tsx and components/agent/use-code-agent-launcher.ts; covered by unit tests; no figure shows it); agent:claude-code (UI & UX refinements: Command/Ctrl with an arrow jumps between the sections of the / and @ menus; checked against lib/suggestion-menu.ts, components/pages/page-slash-command.tsx and components/markdown-mention.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1260: tables in the shared editor, checked against components/pages/blocks/table.ts, components/pages/table-editing.ts, components/pages/table-html.ts, components/editor/table-controls.tsx, components/pages/table-commands.ts, components/pages/table-to-database.ts, lib/database-import/from-table.ts and messages/en.json, and in component tests; rest of the article unchanged; no figure affected); agent:claude-code (December UI refinements: the preview of an external link also opens in editors, on hover only, checked against components/editor/link-preview.tsx and in the issue form; figure page-file-states recaptured: file blocks are gray cards without a border, shown with response-only demonstration files on the Aurora demo; checked against components/pages/blocks/file-view.tsx; text unchanged); agent:claude-code (MIN-1245: Previous file and Next file between the images of one text in the reader opened from an image block, checked against components/pages/blocks/image-view.tsx, components/image-viewer.tsx and messages/en.json; rest of the article unchanged; no figure affected); agent:claude-code (agent image icons: the icon paragraph now says Numo and MCP agents can use an image they uploaded to the project or found in one of its texts, copied into a file of the page and reduced like an uploaded image, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/page-icon-upload.ts, lib/server/document-images.ts, lib/server/assistant/tools/pages.ts, lib/server/mcp/page-tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: #page-editor adds a page task's ⋯ and right-click menu with its **Agent** submenu (offered to launch the code agent only when the person can write to the page's project, pending changes saved first, **Could not save the page.** on failure), Shift+A and Shift+P on a hovered task, and the block menu's **Agent** submenu for one top-level heading, its section running to the next heading of the same or a higher level, checked against components/scratchpad/task-item-view.tsx, components/pages/page-task-surface.tsx, components/pages/block-menu.tsx, components/pages/block-actions.ts (selectedSectionRange, takeSelectedSection) and messages/en.json; the icon paragraph adds that Numo and MCP agents set an emoji, a drawing or a site's favicon, the page keeping its icon when the site has none, and cannot send an image file, checked against lib/server/page-tools.ts, lib/server/assistant/tools/pages.ts, lib/server/mcp/page-tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure recaptured, none shows these menus); agent:claude-code (link preview cards: resting the pointer on, or tabbing to, a link to another website in rendered Markdown (comments, Numo answers) shows the page's image, title, description and site, in the signed-in app only, and a tap on touch opens the link, checked against components/link-preview-card.tsx, components/markdown-link.tsx, components/ui/hover-card.tsx, app/api/link-preview/route.ts, lib/server/link-card.ts and their tests; covered by unit tests, not exercised in a browser; no figure affected); agent:claude-code (MIN-1153: the page and database icon picker with its Emoji, Icon and Upload tabs, the icon search, image upload and site icon import, the 256-pixel reduction, Remove, where the icon shows and what a Markdown export keeps, checked against components/pages/page-icon-picker.tsx, components/pages/page-icon-grid.tsx, components/page-icon.tsx, lib/page-icon.ts, lib/server/page-icon-upload.ts, lib/pages-markdown.ts and messages/en.json, with their unit tests; not exercised in a browser; no figure shows the picker, existing figures kept); agent:claude-code (MIN-1152: a list item's own comment button and the Comment entry of its block menu quote the item's line and anchor to its list, checked against components/pages/block-gutter.tsx, components/pages/block-actions.ts and components/pages/block-menu.tsx; covered by unit tests, not exercised in a browser; no figure affected); agent:claude-code (favorites order: a page dropped above or below a favorite joins the favorites at that spot and favorites reorder by dragging, checked against lib/pages-move.ts, lib/pages.ts, components/pages/page-tree.tsx, components/pages/pages-shell.tsx and lib/server/pages.ts; covered by unit tests, not exercised in a browser; no figure affected); agent:claude-code (email links in editors: the link menu of a mailto link shows Send an email and Copy address, which copies the address without the mailto: scheme, checked against components/markdown-link-menu.tsx, lib/markdown-link.ts, lib/markdown-link.test.ts and messages/*.json; not exercised in a browser; no figure shows the link menu, existing figures kept); agent:claude-code (MIN-1079: export section and database export limits extended with the CSV (.csv) table of a database, its columns, row order, plain values, formula apostrophe and what it leaves out, checked against lib/server/database-export.ts, lib/server/pages-export.ts and their tests, components/pages/page-document-actions.tsx and messages/*.json; exercised in a browser on a local candidate against the preview database; the export menu figure shows a plain page and is unaffected; no screenshot recaptured); agent:claude-code (MIN-1089: header Share now opens the project share panel; link sharing moved to the panel's second tab, named after the page, reached through Share page; the Share… menu entry is unchanged; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/en.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the link to /docs/projects#share-panel relies on the section added to the projects article by the same change; figure publish-a-page-steps (page-publish.png) still shows the unchanged Share page dialog, not recaptured); agent:claude-code (MIN-1065 second follow-up: corrects two statements of the earlier pass; a guest on a Can edit link editing a shared database, and the link's guests listed among the people of the mention menu for members and guests and mentioned without a notification, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/en.json; no figure affected); agent:claude-code (MIN-1065 follow-up: the Share…, Share page and Stop sharing labels of the page sharing dialog, formerly Publish…, Publish page and Unpublish, checked against messages/en.json; what a guest sees (comments only, never the activity or the versions), member names and avatars, the guest mention menu, the guest's name in notifications, live cursors and the project icon in the shared header written from the ticket's change description, with the two-second catch-up checked against lib/use-page-collaboration.ts; not exercised in a browser for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) still shows the former dialog title and needs recapturing, and its alt text now names the Share page dialog); agent:claude-code (MIN-1065: access levels of a publication link, share guests, the guest list of the publication dialog, the always-included entries of a published database and the pointer to the Shared items tab, checked against docs/security/project-roles.md section 8, components/pages/page-publish-dialog.tsx, components/pages/share-shell.tsx, lib/server/page-actor.ts, lib/server/share-guests.ts and lib/server/view-shares.ts; labels checked against messages/en.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) is stale, it still shows the dialog's previous description sentence and needs recapturing, while its alt text and caption stay accurate; other figures unaffected and kept); agent:claude (MIN-879: mention hover cards per type and the backlink and page resource cards checked against components/mention-hover-card.tsx, lib/server/mention-preview.ts, app/api/mentions/preview/route.ts and components/pages/page-backlinks.tsx; existing figures unaffected and kept; no capture taken); agent:claude (context mentions and the link menu: source review of lib/use-context-mentions.ts, components/mention-chip.tsx, components/mention-suggest.tsx and components/markdown-link-menu.tsx; sentences added on the contextual sections of the @ menu, the issue plan mention, truncated mentions, MCP logos and the link menu; no browser walkthrough, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 4 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 4 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude (MIN-1002: block comment thread rewritten against components/pages/page-comment-thread.tsx, components/pages/block-comments.ts and components/pages/page-comment-layer.tsx, and walked through in a browser on a local build: popover under the passage, badge and passage clicks, unsent text, phone sheet; thread resolution and margin threads then documented against components/pages/page-comment-margin.tsx and components/pages/page-activity.tsx, walked through at a wide and a narrow window; existing figures unaffected and kept); agent:claude (MIN-1031: Numo answering and resolving page threads documented against lib/server/assistant/tools.ts, lib/server/assistant/execute-tool.ts and lib/server/assistant/tool-policy.ts; covered by tests, no browser walkthrough; no figure affected); agent:claude (MIN-1036: the mention sentence on MCP logos extended to the site icon of a server added by hand, against lib/mcp-catalog.ts and components/mcp-service-logo.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: the `@` menu of descriptions, comments, pages and routine instructions now lists the people and pages of every project, documented against lib/use-mention-sources.ts and lib/use-mention-sources.test.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: backlinks from issues, objectives and pages of other projects, written from typed mentions and filtered by the reader's project access, documented against lib/server/page-links.ts, lib/server/page-backlinks.ts, lib/server/page-tools.ts and their tests; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/pages/page-share-wizard.tsx, components/pages/page-publish-dialog.tsx, components/share-board-switch.tsx and messages/*.json; the switch was seen in the link settings of a database in a browser on a local candidate, not on the wizard's last step; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060: Open in the menu of the Copy link button on the wizard's last step, checked against components/pages/share-choices.tsx and messages/*.json and seen in the link settings in a browser on a local candidate; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1425 sentence self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1422 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1420 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1421 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1298 format list written in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (en notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1333 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1331 wording self-reviewed; agent review, not human acceptance); agent:claude-code (en UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1260 table paragraph, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en December UI refinements link preview sentence self-written in English, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1245 sentence, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en agent image icon sentence, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en UI refinements passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en link preview sentence, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1153 paragraph on page icons, written from the English source with the catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1152 list item comment sentence, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en favorites order passage, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en email link menu sentence, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1079 CSV export passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1089 share panel passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1065 second follow-up passages on guests editing a database and the mention menu, self-written in English, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1065 follow-up passages on the sharing labels and guests, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1065 publication access, guest and guest-list paragraphs, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude (en sentences added with catalog UI labels; agent self-review, not human acceptance); agent:claude (en context-mention and link-menu sentences with catalog UI labels; agent self-review, not human acceptance); agent:claude (en comment-thread sentences with catalog UI labels; agent self-review, not human acceptance); agent:claude (en Numo thread sentence; agent self-review, not human acceptance); agent:claude-code (MIN-1060 follow-up: en label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: en changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "notifications-and-inbox",
    "storage-and-attachments",
    "trash-and-recovery",
    "views",
    "permissions-and-public-links",
    "databases"
  ],
  "aliases": [
    "create-and-organize-pages",
    "page-editor",
    "page-comments-and-collaboration",
    "page-files",
    "page-history",
    "publish-a-page",
    "import-export-and-print-pages"
  ],
  "tags": [
    "Build a project wiki",
    "Write a page with blocks and mentions",
    "Discuss a page and handle conflicts",
    "Attach and retrieve page files",
    "Inspect and restore a page version",
    "Share a page and revoke its link",
    "Export or print a page"
  ],
  "figures": [
    {
      "id": "create-and-organize-pages-steps",
      "kind": "screenshot",
      "src": "/documentation/en/page-create-menu.webp",
      "alt": "Page creation menu offering New page and New database.",
      "caption": "Use the project page controls to choose a document or a database.",
      "revision": 47,
      "reviewed": true,
      "capturedAt": "2026-10-20",
      "viewport": [
        240,
        129
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "page-editor-steps",
      "kind": "screenshot",
      "src": "/documentation/en/page-editor.webp",
      "alt": "Demonstration page with headings, paragraphs, task checkboxes and an issue mention.",
      "caption": "Headings, task blocks and the AUR-2 mention keep the page structured. This is demonstration content.",
      "revision": 47,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1154,
        1046
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "page-comments-and-collaboration-steps",
      "kind": "screenshot",
      "src": "/documentation/en/page-comments.webp",
      "alt": "Page activity dialog with a demonstration edit event and an empty comment composer.",
      "caption": "Read page activity and write a comment in the composer. No comment has been submitted in this example.",
      "revision": 47,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        608,
        616
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "page-files-steps",
      "kind": "screenshot",
      "src": "/documentation/en/page-file-states.webp",
      "alt": "Demo page with an unfinished upload and a saved 67-byte file offering Download.",
      "caption": "Check the actual file state: the second attachment is available, while the first unfinished upload is not.",
      "revision": 47,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        938,
        586
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "page-history-steps",
      "kind": "screenshot",
      "src": "/documentation/en/page-history-preview.webp",
      "alt": "Versions tab with an expanded earlier state, its author, Restore and the 30-day retention notice.",
      "caption": "Preview a saved state and compare it with the current page before restoring.",
      "revision": 47,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        632,
        538
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "publish-a-page-steps",
      "kind": "screenshot",
      "src": "/documentation/en/page-publish.webp",
      "alt": "Share page dialog with Private selected and password or bearer-link alternatives.",
      "caption": "Private keeps the page within the project. Review the intended audience before sharing the page.",
      "revision": 47,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        496,
        234
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "import-export-and-print-pages-steps",
      "kind": "screenshot",
      "src": "/documentation/en/page-export.webp",
      "alt": "Document export menu with Markdown (.md) and Print / PDF.",
      "caption": "Choose Markdown to download the document, or Print / PDF to open the printable view.",
      "revision": 47,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        211,
        128
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "page-file-preview",
      "kind": "screenshot",
      "src": "/documentation/en/file-preview.webp",
      "alt": "Full-window CSV reader with sample project tasks, a large Close button and a File actions menu offering Download, Rename and Remove.",
      "caption": "The shared file reader keeps Close below the preview. The File actions menu offers Download and, when permitted, Rename and Remove.",
      "revision": 47,
      "reviewed": true,
      "capturedAt": "2026-10-12",
      "viewport": [
        1168,
        808
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "create-and-organize-pages-steps",
    "page-editor-steps",
    "page-comments-and-collaboration-steps",
    "page-files-steps",
    "page-history-steps",
    "publish-a-page-steps",
    "import-export-and-print-pages-steps",
    "page-file-preview"
  ]
}
---

Pages hold a project’s wiki, with documents, nested pages and database entries. Use the sections below to organize and edit content, collaborate, manage files and versions, share a branch or export it. Imports start from an empty database, as explained in the [Databases guide](/docs/databases#import-a-database).

## Build a project wiki {#create-and-organize-pages}

Open Pages in a project as its owner or a Member; readers can open pages but cannot create them. Use the + menu and choose a page for a document or a database for a structured list. Give the page a useful title and write the specification, decision or procedure it should preserve.

Create subpages for related documents and use the tree controls to move or reorder them. A page cannot become a descendant of itself. **Collapse all**, next to the + at the top of the tree, folds every open branch; it is available while at least one branch is open. Duplicating a page creates new content rather than a live reference to the original. Review the duplicate's branch before editing or sharing it. To create a subpage while writing, type `/` and choose **Sub-page**: minddy creates the child page under the current one, inserts its mention at the cursor followed by a space, then opens the new page in the side panel beside the page you are writing in; choose **Expand** to open it in full. You can keep typing after the mention on the same line, like after any mention. A page created from the sidebar opens in full. An older page can still show subpage blocks: the first time someone who can edit opens it, each block becomes a line holding only the child's mention, and comments and block links keep pointing at it. Opening the page as a reader converts nothing. When you duplicate a page with its subpages, mentions of the copied pages point to the copies, including mentions inside sentences.

### Favorites and deletion {#page-tree}

Favorite a page to surface it at the top of the project's page tree. Drag a page just above or below a favorite to add it to favorites at that spot, or drag a favorite above or below another to reorder them; drag a favorite down into the rest of the tree to remove it, and it stays where you drop it. These favorites are shared within the project, unlike a private notebook note. Link a page to an issue when the current document is task context; the resource's title follows page renaming. From the open page's `…` menu, **Copy** offers **Copy link** and **Copy page content**, which copies the title and body as Markdown (not offered on a database). Command+Shift+L on macOS or Ctrl+Shift+L on Windows/Linux copies the open page's link.

Deletion sends supported page work to trash. From a page menu, **Move to trash** first asks for confirmation, naming the page and how many sub-pages go with it; they stay restorable from the trash for 30 days. Deleting a mention never moves a page to the trash. Moving a child page to the trash from the tree removes the parent's line that holds only its mention; restoring the page adds that line back at the end of the parent, unless the parent still mentions it elsewhere. A mention inside a sentence is never removed. Check the selected branch before deleting and use recovery rather than recreating a lost page when its content should be retained. Entries with stored database values can be reordered within their database but cannot be moved outside it. If a move is rejected, inspect the hierarchy and entry type instead of forcing it through repeated attempts.


![Page creation menu offering New page and New database.](/documentation/en/page-create-menu.webp)

Hold Shift and click pages in the tree to select several; the click selects them instead of opening them in a new window, and a click on the tree's empty space clears the selection. **Actions** in the floating bar, or Command+K on macOS or Ctrl+K on Windows/Linux, promotes them to issues in one Numo conversation that creates one issue per page, adds them to or removes them from favorites, or moves them to the trash with their subpages after a confirmation. **Ask Numo** opens Numo with every selected page in its context.

## Promote a page to an issue {#promote-page-to-issue}

When a page describes work to do, the owner or a Member can turn it into an issue with Numo. Readers do not see this action. Promotion needs available AI usage or a compatible personal key.

1. Choose **Promote to issue** from the page’s menu in the page tree (`…` or a right-click on the row) or from the `…` menu of the open page (**Page options**). The same action is offered for a database entry opened in the side panel, and in the handle menu of a single entry, as described in the [Databases guide](/docs/databases#entry-actions).
2. If the open page has unsaved changes, minddy saves them first. If that save fails, minddy reports that the page could not be saved and Numo does not open. Promote the page again once it has saved.
3. Numo opens in the page’s project with the page as context and receives a request to read its title, its content and, for a database entry, its properties. When the page is unclear, or when a database leaves the issue’s scope ambiguous, Numo asks questions before creating anything. Answer them in the conversation.
4. Numo creates one issue and attaches the page to it. Open the issue and check its identifier, scope, properties and the attached page.

Unlike a promoted notebook task, the page is not removed: it stays in its place in the tree, with its content and subpages. If creation fails or the result is unclear after a network error, search for the issue before promoting the page again.

## Write a page with blocks and mentions {#page-editor}

Open the page and edit its title or body as the owner or a Member. Readers can open and read pages, but cannot edit, import, duplicate, favorite or share them, or restore a version. Use the slash-command menu and formatting controls to insert headings, text, bullet, numbered and task lists, quotes, callouts, code blocks, equations, tables, dividers, toggles (collapsible sections), sub-pages, images, videos and files. A callout can have an emoji icon and palette color; choose them to distinguish useful information rather than as the only way to communicate a warning. An **Equation** is written in LaTeX and rendered with KaTeX. Choose it in the `/` menu for an equation on its own line, or type LaTeX between `$$` in a sentence, as in `$$x^2$$`, for one inside the text. Click an equation to edit its LaTeX with a live preview, in a popover on a computer or a sheet on a phone. LaTeX that cannot be rendered shows in red with a message, and saving an equation empty removes it. Equations also appear in descriptions, comments, the task notebook and conversations with Numo.

A code block whose language is **Mermaid** shows the diagram its text describes. Use **Show code** and **Show diagram** at the top of the block to switch between the two; the code stays shown after you edit it. When the text has an error, the block shows the code and the line to correct. Diagrams also appear in descriptions, comments, the task notebook and Numo's answers. Your browser draws them, without sending their text to another service.

Choose **Table** in the `/` menu, or paste a Markdown table. You can also type one: a header row such as `| Name | Age |`, then `| --- | --- |` on the next line and Enter. Tab moves to the next cell, Enter to the cell below, and both add a row at the end of the table; Enter in an empty last row leaves the table. Shift+Enter breaks the line inside a cell. Point at a cell to show a thin line above its column and beside its row. Near the edge of the table, that line becomes a handle: drag it to move the column or the row, or click it to align, insert, move, duplicate, clear or delete, which asks for confirmation. On a touch screen the handles follow the cursor, and Alt+F10 reaches them from the keyboard. A cell holds text, links, mentions, inline equations and images: a list, heading or code block pasted into it becomes lines of text, and a merged cell pasted from another app is split. Issue descriptions, comments and the notebook take tables in the same way.

Drag the line between two columns to set the width of the one on its left, and double-click it to go back to the default width. A table wider than the text scrolls sideways. Near the right or bottom edge of the table, a **+** bar appears: click it to add a column or a row, or drag it to add several, with the size of the table shown as you go, such as 2 × 4 for two columns and four rows. Dragging back removes the empty ones.

**Convert to database**, in the handle menu of a table, creates a [database](/docs/databases) under the page and puts a link to it in place of the table. The first row gives the column names and the first column the entry titles. A column that holds only numbers, dates or check marks takes that type, and the others hold text or, for a status or a category, a selection. Undo brings the table back and leaves the database in place. A table that contains images stays on the page, with the link below it. Guests of a shared page do not have this action.

A task's menu (`…`), also opened by a right-click on the task, changes its state, offers **Promote to issue** with Numo, and hands the task to a coding agent from its **Agent** submenu: **Launch an agent**, to run minddy's [code agent](/docs/code-agent#start-code-conversation) on one of your computers, **Open in** each agent app connected to minddy MCP, or **Copy as prompt**. The prompt names the page and carries the task, its subtasks and the headings above it. **Launch an agent** is offered when you can write to the page's project and one of your computers can run the agent; once you confirm its settings, minddy saves the page's pending changes, and if that save fails, **Could not save the page.** appears and nothing starts. While the pointer rests on a task, Shift+A launches the code agent on it and Shift+P hands it to the first connected app, or copies it when none is connected. To hand over a whole section, select a heading at the top level of the page, not inside a callout or a list, and open its block menu: **Agent** offers the same destinations for the heading and everything below it, down to the next heading of the same or a higher level. If **Start the issue or task when I copy its prompt** is enabled in **Account settings** → **Issues**, the tasks still to do in what you hand over move to in progress.

Click **Add icon** above the title, or the icon of a page that has one, to give a page or a database its own icon. The picker has three tabs. **Emoji** lists emoji, with a search. **Icon** lists drawings by category, with a search on their names and categories. **Upload** takes an image you choose with **Upload an image** or drop on the panel, or the icon of a site whose address you type under **Or use a site's icon** before choosing **Import**. An uploaded image is reduced to a 256-pixel square and stored with the page, so whoever can open the page sees it. **Remove** clears the icon. The icon shows wherever the page does: the page tree, breadcrumbs, tabs, mentions and search. A Markdown export keeps an emoji icon and leaves a drawing or an image out. Numo and agents connected through minddy MCP can set the icon when they create or change a page: an emoji, a drawing, or the icon of a site whose address they give. When the site has no icon, the page keeps its own. They can also use an image they uploaded to the project or found in one of its texts: it becomes a file of the page, reduced like an image you upload.

The `/` menu lists blocks under **Basic blocks**, **Lists** and **Advanced blocks**, and the `@` menu groups what you can mention by type, such as **People**, **Issues** or **Pages**. While a menu is open, the `/` or `@` and what you type after it show as a highlighted chip in the text, with **Type to search** until you type a letter. The arrow keys move through every section, and Enter or Tab chooses. Command+Up or Down Arrow, or Ctrl on Windows/Linux, jumps from one section to the next. Press Escape, type two spaces in a row or choose **Close menu**, at the bottom of the menu, to close it: what you typed stays as plain text. A space right after the `/` or `@` alone also closes the menu. Once you have typed a search, a single space stays part of it, so `/bullet list` or `@Camille Roy` searches as typed. The menu also closes when the search matches nothing, unless a search by meaning is still running.

Use mentions to link relevant issues, objectives, people or pages. Type `@` followed by an identifier, a name or a title, which may contain single spaces; the menu closes in the same ways as the `/` menu, and when you choose an item. The menu lists the people and pages of all your projects, those of the current project first; a page from another project is followed by its project's name. Hidden projects are left out. A word that describes the work rather than naming it also lists issues found [by meaning](/docs/navigation#search-by-meaning) under **Related by meaning**, after the text matches. Backlinks help readers find pages that reference the current one. They include issues, objectives and pages from other projects that mention the page, shown only to readers who can open them. A link supplies context rather than granting a reader access to another project's private object. A mention of a page that has no title yet reads **Untitled**.

Once you type `@`, the menu also lists the task notebook and your current and upcoming cycles under **Planning** (cycles only when they are turned on), your routines, the project's repository skills, your connected MCP servers, and pull requests, open ones first. What the text you are writing is tied to comes first, each under its own section: in a page, its sub-pages under **Sub-pages**; in an issue or an objective, its parent, sub-issues and blocking, blocked and related items under **Relations**, and its due date, or the objective's target date, under **This issue** or **This objective**. In an issue's description, and nowhere else, **This issue** also offers the issue's own **Plan**: its pill reads **Plan** followed by the identifier, such as `Plan: MIN-42`, and clicking it switches the issue panel to the **Plan** tab. MCP servers show their provider's logo, or their site's icon for a server you added yourself, and a mention whose name is longer than the line is shortened with an ellipsis. A mention stores only what it points at, never a name: each reader sees the target's current name, and a target they cannot open shows as **Unavailable**. Type a date after `@`, such as `@today`, `@tomorrow`, `@next monday`, `@in 3 weeks`, `@15 november` or `@tomorrow 9am`, and choose it under **Dates**. The date is fixed when you write it: it reads **Today**, **Tomorrow** or **Yesterday** while it is that close, then the full date. Click a date in an editor to change it or add a time. A date mention sends no reminder. Accents and full words are optional: `@thursday in 2 weeks`, `@day after tomorrow`, `@tmrw` or `@15 nov` work too, and so do times said in words, such as `@tomorrow at half past 8` or `@friday at a quarter to 9`. A typo per word is forgiven, two in a long word: `@tomorow at half past 8` still reads. Type `@date` to open the date picker on the current date and time. When a pill shows a full date, hovering it tells how far it is from now, such as “in 3 weeks”. The Numo composer and routine instructions offer the same mentions, dates included. Rest the pointer on any other mention to see more without leaving what you are reading: an issue shows its full card, an objective its status, progress, issues and relations, a page, a routine, a skill or the task notebook its first lines, a database its first rows, a person their email and their role in the project, a pull request the same card as on an issue, with its repository, state, title and checks, a connected MCP server whether it is signed in and how many tools it offers, a cycle its progress, and a project its members and their roles. Clicking the card opens what the mention opens. A pull request's pill takes the color of its state: gray for a draft, green when open, purple once merged, red when closed. A mention you cannot open shows nothing more. Backlinks, pages attached to an issue or objective, relations, an issue's objective and the people in activity and statistics show the same card; an MCP agent in the activity shows whose key it used.

Clicking a page mention, a backlink, a page attached to an issue or objective, or a link to a page in a comment or a Numo answer opens that page in a side panel above what you were reading. Read or edit it there, choose **Expand** to open the full page, or close the panel to return. The arrow next to **Expand** offers **Open in a new tab**, which saves your edits first and keeps the panel open. Between **Expand** and close, the panel's **Page options** menu (`…`) offers the same actions as on the full page; moving the page to the trash from there closes the panel and leaves you on the page underneath. A database opens in the panel too, with the compact toolbar described in the [Databases guide](/docs/databases#database-display); an entry opened from its table takes its place, and **Back**, at the top left of the panel, returns to the table. Rest the pointer on a link to another website in a page, a description, the task notebook, a comment or a Numo answer to see a preview of the page, with its image, title, description and site; in a comment or an answer, moving to the link with Tab shows it too. On a touch screen, a tap opens the link directly.


![Demonstration page with headings, paragraphs, task checkboxes and an issue mention.](/documentation/en/page-editor.webp)

### Format text and write on a phone {#editor-formatting}

Pages, descriptions, comments and the task notebook share the same editor. Select text, or whole blocks as described below, to open the selection toolbar. Its first row shows the current block type: choose it to open **Turn into** and change the block. Then come **Color**, for the text or background, **Bold**, **Italic**, **Underline**, **Strikethrough**, **Code**, **Add link** (or **Remove link** on a link), **Inline equation**, which turns the selected text into an inline equation or back, **Clear formatting** and **Copy**, which copies the selection. On a computer, an **Ask Numo** row sends the passage to Numo, as described in the [Numo guide](/docs/numo#work-with-numo), and on a page a **Comment** row anchors a comment on the selection. **Turn into** marks only the type of the block the selection is in. In the color lists, here and in the block menu, each color appears by its name, written in that color or on that background. Clicking outside the editor ends the selection and hides the toolbar, and so does choosing **Comment**. Tooltips show the shortcuts: Command+B, Command+I, Command+U, Command+Shift+S and Command+E on macOS, or Ctrl with the same keys on Windows/Linux. In an editor, Command/Ctrl+B makes text bold; elsewhere it still shows or hides the sidebar. In a code block, the toolbar shows only the block type, **Color**, **Copy**, **Ask Numo** and **Comment**: a text color overrides the code's syntax highlighting, a background color keeps it, and the default color restores it. Text and background colors are not kept in Markdown. The toolbar follows the selected passage while the page scrolls and closes once the passage scrolls out of view. Clicking a link in an editor opens a menu with **Edit link**, **Open link**, **Copy link** and, last, **Remove link**, which removes the link but keeps its text; undo restores the link. On an email address, the menu shows **Send an email**, which opens your mail app, and **Copy address**, which copies the address alone, in place of **Open link** and **Copy link**.

Shift+Enter starts a new line inside the same block. In a comment, a reply or a message to Numo or an agent, Enter sends; inside a list, a table, a quote or a code block, it continues that block instead. A long text, such as the description in a creation form, an agent's instructions or a pull request review, is only sent with Command/Ctrl+Enter, which also sends everywhere else and never inserts a line break. On a touch screen, Enter breaks the line and the button sends.

To select whole blocks, drag from one block into another, or draw a selection rectangle from outside the text: press in the margin beside it or in the empty space below the page, then drag over the blocks. Every block the rectangle touches is selected; a click there without dragging still puts the cursor on that line, and Escape cancels the rectangle. Every block the drag reaches is highlighted with rounded corners, in the color of selected text. When a single block is selected, the selection toolbar opens above it: its actions (**Turn into**, **Color**, **Bold** and the other formats, **Copy**, **Ask Numo**, **Comment**) apply to the block, and after **Turn into** it stays selected so another action can follow. With several blocks selected, the toolbar stays hidden: open the menu of a selected block's handle, which acts on all of them. Shift-click another block, or press Shift+Up or Shift+Down at the edge of a block, to extend the selection by whole blocks. Escape selects the block you are writing in, and Escape again clears the selection. Command+A on macOS or Ctrl+A on Windows/Linux first selects the text of the block you are in, a code block included, and pressed again selects every block. With blocks selected, the Up and Down arrows select the block above or below, Shift+Up and Shift+Down add or remove blocks, Backspace or Delete deletes them, Command/Ctrl+C copies them, Command/Ctrl+X cuts them, and Enter on a single block puts the cursor at its end; typing does nothing. The block menu acts on every selected block. Type in the block menu's search field to reach any of its actions, block types and colors included: an entry from a submenu shows its path, such as **Turn into** › **Heading 1**. Images, files, code blocks, equations, dividers, mentions and inline code show the same highlight when they are selected, on their own or within a selection. While you write or edit a comment, Escape keeps closing or canceling it. On a touch screen, long-press still selects text, and a drag does not select blocks.

In a bulleted, numbered or task list, each item is a block with its own handle, shown left of its list when you hover the item; a list has no handle of its own, so select its items to act on all of them, and the handle menu acts on the item or on every selected item. The handle's + adds an item of the same kind below, or above with Alt/Option-click, with the `/` menu open. Dragging the handle moves the item, or the selected items, into any list that takes that kind of item, nested lists included: a bulleted item can go into a numbered list, a task only among tasks, and a list emptied this way is removed.

On a phone, the editor shows no block handles or selection toolbar, and typing `@` leaves a plain character. While an editor has focus, a floating toolbar sits above the keyboard and hides when the keyboard closes: **Voice dictation** (microphone) writes what you say at the cursor, as paragraphs, or as a list, numbered steps, a checklist or a heading when that is what you dictate, and in the task notebook it dictates tasks; **Insert a block** (+) lists this editor's blocks, in the same sections as the `/` menu, and inserts the chosen one at the cursor, like `/`; **Mention** (@) lists what you can mention, grouped by type, and the dates your search reads as; then come **Bold**, **Italic**, **Strikethrough**, **Code**, **Color** (a sheet for the text or background color), **Add link**, **Outdent** and **Indent** in a list, **Comment** on a page, and **Hide keyboard**, which stays pinned at the right end. A bottom sheet you type in grows to the full screen height, and the line you are typing stays above the keyboard. Long-press selects text in an editor, and the toolbar and its sheets also work in the task notebook. The bottom navigation hides while any text field has focus, such as a page title or a comment. On a touch screen, **Add icon** is always visible on a page.

### Find and replace in a page {#find-and-replace}

While a page is on screen, Command+F on macOS or Ctrl+F on Windows/Linux opens a find bar at the top right of the document, wherever the cursor is; on a page open in the side panel, it searches that page. Text you had selected becomes the search. Every match is highlighted, the current one more strongly, and the bar shows its position, such as 2 of 7. Enter goes to the next match and Shift+Enter to the previous one; Command/Ctrl+F again selects the search text. **Match case**, **Whole word** and **Regular expression** refine the search; an invalid expression is flagged and highlights nothing. The search covers the page body, not its title.

If you can edit the page, **Show replace** adds a field for the replacement text, with **Replace**, which replaces the current match and moves to the next one, and **Replace all**. In a regular expression, `$1` to `$9` insert the matching groups and `$&` the whole match; a plain search inserts the text exactly as typed. A replacement is an ordinary edit: it saves and reaches the other editors like typing, and Command/Ctrl+Z undoes it, a **Replace all** in one step. Escape closes the bar and returns to the text. The task notebook has the same bar. Elsewhere in minddy, and when another dialog is open over the page, Command/Ctrl+F opens the browser's find.

### Saving and portability {#editor-save}

A page saves as you type: each change reaches the server within a moment, and the save indicator shows saving only when the server takes more than a second to accept it. Several people can edit the same page at the same time, including the same paragraph or the title. Each person's changes appear for the others as they type, and so do the edits Numo or an MCP-connected agent makes to the page.

If the connection drops, keep the page open. Unsaved changes stay on the page and are sent when the connection returns; changes from others arrive at the same time and merge with yours. minddy opens another page only once your changes are saved: while they cannot be sent, it keeps you on the page and says the save failed. Closing a browser tab with unsaved changes asks you to confirm first; quitting the desktop app does not ask, and unsaved changes are lost. If you lose access to the page or your edit rights while changes are unsaved, minddy undoes them and shows a message. When the server refuses a change, for example a title longer than 500 characters or a link whose protocol is not allowed, minddy undoes that change and shows a message. Page history can help inspect earlier saved versions.

Markdown exports and agent page reads preserve callout icons and colors in their supported representation. A resized image keeps its width too, written as the image title (`![alt](src "width=60%")`), so edits by Numo, MCP agents or the task notebook do not reset it. A video is a link titled `video`, alone on its line: `[demo.mov](src "video")`. Agents read a page mention as `[@Title](mention:page/<id>)` and may write it with or without the title: minddy stores `[@](mention:page/<id>)` and shows each reader the page's current title; the older `[[page:<id>]]` form is still accepted and read as the same mention, inline too. Equations travel as LaTeX: `$E = mc^2$` inside a line, and a block between two `$$` lines. A dollar amount such as `$5` stays text. A Mermaid diagram stays a `mermaid` code block in Markdown. Markdown written in another app or by an agent may use forms minddy does not have; they are read as the closest one. Headings 4 to 6 become **Heading 3**, a numbered list of tasks becomes a **Task list** without its numbers, and the YAML properties at the top of a note become a `yaml` code block. LaTeX between `\(` and `\)` is an inline equation, and between a `\[` line and a `\]` line it is a block. `<sup>` and `<sub>` show superscript and subscript. A quote whose first line starts with a type such as `[!warning]`, as Obsidian and GitHub write it, becomes a **Callout**: the type sets its emoji, and a title after the type becomes a first paragraph in bold. Export formats have different fidelity and attachment handling, so check the resulting document before replacing an original source. Use code blocks for literal commands and retain their prerequisites and warnings in the surrounding text. A table is a Markdown table; when its columns have their own widths, a comment on the line above it lists them in pixels (`<!-- column widths: 160, 240 -->`). Keep that line when you edit the table elsewhere.

## Discuss a page and handle conflicts {#page-comments-and-collaboration}

Open a project page and its comment controls. Select relevant content when creating an anchored comment, explain the question or proposed change, and use mentions to involve a project member. A reader can comment when the owner turned on **Can comment** for them. Reply in the thread to keep the decision with the context it concerns. Once a thread's question is settled, choose **Resolve**, beside its reply field or in the **Comment actions** menu of one of its comments, which a right-click on the comment also opens: the thread leaves the page and stays in the page's activity, marked **Resolved**, where **Reopen** puts it back. Anyone who can comment can resolve or reopen a thread. Numo can do both when you ask it, with your right to comment: it answers a thread inside it, under its own name, and resolves the thread once its question is settled. Deleting the first comment of a thread deletes its replies. On a computer, a block's thread opens in a small panel under the passage it is about, and you can keep reading and editing the page around it. On a phone, it opens in a bottom sheet that also shows the quoted passage. When the window leaves enough room to the right of the text, open threads appear there as cards beside their blocks and replace the badges: click a card or its passage to open it and reply. The **Comments** button of the page header then has a menu: **Show comments beside the text** turns the cards off or back on, for every page in this browser. With the cards off, the badges return. Pointing at a commented passage highlights its card. A commented passage is underlined and tinted in yellow on the page, more strongly while its thread is open or the pointer is over its card. A comment on a whole block marks all of its text, and a block with no text, such as a divider, an image or an equation, gets a yellow outline. Click the passage or the block's comment badge to open the thread; click the badge again, press Escape or click elsewhere to close it. A thread holding text you have not sent stays open when you click elsewhere. To write a comment, choose **Comment** in the selection toolbar or the block menu: the field opens under the selected passage, which is highlighted while you write. On a computer, hovering a block without comments shows a **Comment on this block** button at its right, at the height of the block handle; a commented block shows its comment badge there instead. In a list, each task or bullet has its own button, as it has its own handle: the comment quotes that line, and the **Comment** entry of its block menu does the same. Hovering that button highlights its block like a selection. This button is not shown on a phone.

Presence `avatars` identify people viewing the page. While someone edits, their caret and selection appear in the body and in the title, in a color of their own and labeled with their name. A reader's caret is not shown. A caret shows where someone is working, not that their text is saved: the save indicator reflects your own changes only.


![Page activity dialog with a demonstration edit event and an empty comment composer.](/documentation/en/page-comments.webp)

### Recover a save conflict {#page-conflict}

Simultaneous edits merge automatically, character by character, including inside the same paragraph. A conflict banner can still appear when minddy has to reload the page while you have unsaved changes: after a disconnection during which many changes were made, or after a change made without live editing, such as an import into a database. If your changes and the reloaded version altered the same top-level block, the document keeps the reloaded version of that block and the banner offers yours for review.

Compare the named block with the current document. Choose Restore mine only when replacing that block with your version is intended. If your conflicting action was a deletion, Delete it again applies that deletion explicitly. Dismiss keeps the adopted document and closes the warning; it does not restore your version. Preserve any wanted text before dismissing, and use history to inspect saved versions when a broader recovery is needed. These choices affect the identified block rather than blindly replacing the whole page.

A missing thread anchor can follow document edits; read the discussion before moving or deleting the referenced block. Comments and activity stay internal to the project, with one exception: a password-protected share link set to **Can comment** or **Can edit** lets its guests read and write comments. Guests never see the page's activity or versions ([what guests can do](#page-guests)). Open the shared link to see what a visitor actually gets.

## Attach and retrieve page files {#page-files}

Open the page as a project member and use its attachment or upload controls. Select a nonempty file within the 20 MB per-file limit. Your account or instance storage quota can impose an additional limit. Keep the original until the upload succeeds.

Images can be inserted as image blocks, MP4, WebM and QuickTime (`.mov`) videos as video blocks, and other documents can be attached as file blocks. A video block plays in the page with the browser's controls and never starts on its own; when the browser cannot play the file, the block shows its name and **Download** instead. The server determines the stored media type from the bytes rather than trusting the filename or browser label. Upload acceptance does not guarantee that every format has an inline preview; use the file download when a preview is unavailable.

In the project editor, click an image or the name of a supported file block to open the same full-window reader used by issue attachments. Markdown (`.md`), plain text (`.txt`, `.text`, `.log`), code, data and configuration files (such as `.ts`, `.sql`, `.yaml`, `.jsonl`), calendars and contacts (`.ics`, `.vcf`), CSV, TSV, PDF and supported audio or video open in dedicated containers. Use Close or Escape to return to the page. When the text holds several images, Previous file and Next file beside Close, or the Left and Right arrow keys, move from one image to the next without closing the reader; images in descriptions and comments work the same way. The File actions (`…`) menu offers Download. In an editable page, a file block also offers Rename, which changes the name shown in the page, and images and files offer Remove: it asks for confirmation, then removes the block from the document, and you can undo it in the editor. The file block also keeps its direct Download control. Unsupported formats, external file links and file blocks on shared pages retain their download behavior. Images on shared pages use the reader without a removal action.

![Full-window CSV reader with sample project tasks, a large Close button and a File actions menu offering Download, Rename and Remove.](/documentation/en/file-preview.webp)

Check that the file appears in the page and open or download it. File bytes live in Storage, while the page and file metadata determine access. A successful page save alone does not prove the file bytes are available.

### Shared files and failures {#file-access}

A file referenced on a shared page can be made available to that page's visitors. Files from pages outside the shared branch are not made available merely because another page contains a reference. Review the page and the sub-pages included before sharing.

If upload fails, check the size, quota and error message. A self-hosted operator should also verify Storage configuration and policies. For a missing file after restoration, recover the matching raw Storage bytes and metadata; a database-only restore cannot recreate the file. The file URLs of a shared page are signed for up to 24 hours when the page is rendered. Revoking a share stops new authorized page visits but does not immediately invalidate file URLs already delivered; those can remain usable until their expiry. Downloaded copies cannot be recalled.


![Demo page with an unfinished upload and a saved 67-byte file offering Download.](/documentation/en/page-file-states.webp)

## Inspect and restore a page version {#page-history}

Open the page's save/history indicator to view versions, or its comments/activity control to inspect actions. These tabs answer different questions: a saved version is a document state, while activity can include renaming, deletion or restoration without the same content snapshot.

Select a version to preview it before restoring. The history identifies authors and agent activity, so compare the content with the change you intend to undo. The interface announces a 30-day history window; do not treat history as a permanent external backup. A change made by a guest of a share link carries the guest's name followed by “(guest)”.

### Restore and verify {#restore-page-version}

As an authorized project member, restore the selected version only after reviewing the current content it will replace. The pre-restore state itself enters history, which supports recovering that state later while it is retained.

Reopen or refresh the page editor after restoration and check its actual body. A previously open editor holds an outdated version and must not blindly overwrite the restored state. Page versions are not complete instance backups: attachment bytes, deleted files or related objects can have separate lifecycles. Use the [page-file section](#page-files) and [instance restoration procedure](/docs/backups-and-restoration#restore-and-roll-back) when the missing information is outside the saved document body.


![Versions tab with an expanded earlier state, its author, Restore and the 30-day retention notice.](/documentation/en/page-history-preview.webp)

## Share a page and revoke its link {#publish-a-page}

Review the content and attachments of a project page first. Then, as the owner or a Member, choose **Share** in the page's header, open the tab of the panel that carries the page's name and choose **Share page**, or choose **Share…** in the page's menu. A link needs no account and opens only this page and the sub-pages you include; the tab that carries the project's name invites people into the whole project instead, as described in [the project's share panel](/docs/projects#share-panel). A reader's panel has no second tab. On a page that has no link yet, a wizard asks one question per step:

1. **Who can open the link?** Choose **Password** or **Anyone with the link**.
2. **What can they do?** Choose **Can read** or **Can edit**. With **Can read**, turn on **Can comment** to let visitors comment as well.
3. **Choose a password**: enter at least eight characters.
4. **What does the link show?** Check **Include sub-pages** to share the pages below this one as well; the step gives their number. Left unchecked, their content stays outside the link.
5. **The link is ready** shows the /p/ link with **Copy link**; **Open** is in the menu next to the button. On a device that has a system share sheet, the button reads **Share** and sends the link through it, and **Copy link** joins **Open** in the menu. Then choose **Close**.

A link open to **Anyone with the link** is always read-only, so it skips steps 2 and 3. Step 4 appears only when the page has sub-pages. A database has no such step, because its entries are always shared with it. The button of the last question reads **Share page**: nothing is shared before you choose it, and closing the wizard earlier shares nothing.

Once the link exists, **Share page** in that tab and **Share…** open the link's settings instead, in a window with two panes. The left pane holds the settings: who can open the link, **Access** with **Can comment** under **Can read**, the password and **Include sub-pages** with the count. Nothing applies before you choose **Save and close**; closing the window another way, with Escape or a click outside, keeps the link as it was. The right pane shows the link, with the same **Copy link** or **Share** button as the wizard, above the link's **Guests**.

While the project's collaboration board is on, **Include on the collaboration board** gives the link a tab on the board. The switch is on the last step of the wizard and in the link's settings. [Add pages, databases and views to the collaboration board](/docs/feedback#feedback-pages-and-views) describes what visitors see.

Open the link in a separate browser session without your account. Test the password if enabled, page content, intended subpages and file downloads. A mention of a page in the shared set shows its title and opens it under the same link; a mention of any other page shows **Unavailable** and does not open. This verifies what a visitor gets rather than your broader member permissions. If the link allows comments or edits, also enter a name and try a comment or an edit.

![Share page dialog with Private selected and password or bearer-link alternatives.](/documentation/en/page-publish.webp)

### Let visitors comment or edit {#page-guests}

Visitors never need a minddy account. To read, they need the link and, when it is protected, its password. On a link set to **Can comment** or **Can edit**, a bar above the page asks for a name once, after the password: **Add your name to comment.** or **Add your name to comment and edit.** The visitor enters a name of 60 characters at most and chooses **Continue**; until then, they only read. What a guest writes is signed with that name followed by “(guest)” in comments, activity and versions. One link accepts up to 200 guests.

A guest reaches the shared page and, when **Include sub-pages** is on, the pages below it. They do not see the project's sidebar, issues, objectives or other pages. Of the project's members, they see names and avatars only, never email addresses or roles: on comments, edits, mentions and **People** columns. The header of a shared page shows the project's own icon when it has one. Guests are not project members and do not count toward the plan's guests-per-project limit.

| Access | What the visitor can do |
| --- | --- |
| **Can read** | Read the page, the sub-pages shared with it and their files. |
| **Can comment** | The same, plus read and write comments, mention a project member, edit or delete their own comments, and resolve a thread. |
| **Can edit** | The same, plus edit the title, body and icon, and upload files. When sub-pages are included: add sub-pages and move pages below the shared page to the trash. |

No guest can use Numo or search, export, duplicate, add to favorites or share a page, restore a page from the trash, or move the shared page itself to the trash. A guest never sees the page's version history or its activity, whatever the access level, and cannot restore a version: their panel shows the comments only, on pages and on databases. On a shared database, a guest on a **Can edit** link edits cell values, entries and columns as on a page; on **Can read** or **Can comment**, the table is read-only ([what read-only allows](/docs/databases#entry-actions)).

On a shared page, the mention menu lists the link's guests among the people, next to the project's members, each shown as “Name (guest)”. A member who edits or comments on the page sees the guests of the project's page links there. A guest sees the members, the other guests of their own link and the pages of the shared branch. Mentioning a guest shows their name in the text but sends no notification, because a guest has no account or inbox. Mentioning a member in a comment notifies that member, and the member's inbox and push notification name the guest, as “Name (guest)”. A guest who edits sees the cursors and selections of the members and other guests editing the same page, and they see the guest's, labelled with the guest's name. The page a guest has open follows other people's edits within about two seconds.

The right pane of the link's settings lists its **Guests**: everyone who joined the link with a name, with their last activity, most recent first. The list is a history. It keeps the guests whose session has ended, including after a change of password or access. On a link that never allowed comments or edits, it lists no one, because readers do not enter a name. A guest whose session still works has a **Remove** button. **Remove** asks for confirmation, then ends that guest's session. Someone who still has the password can join again; change the password to keep them out. Changing the password or the access signs every guest out: they enter the password and their name again. A guest session left unused for 30 days ends on its own. The project owner follows every link of the project and its visits in the [**Sharing** tab](/docs/projects#shared-items) of the project settings.

### Revoke and check {#revoke-page}

Return to the link's settings, choose **Stop sharing** at the bottom of the left pane and confirm: the old link stops working, the window closes, and sharing again starts from the wizard and creates a new link. After successful revocation, open the old link anonymously and check that access is denied. Copies or screenshots already received cannot be recalled. File download URLs already delivered by a shared page are signed for up to 24 hours. Revocation prevents new page visits but those previously issued file URLs can remain valid until they expire.

Stopping the share also ends the sessions of the link's guests. The project owner can stop a link without opening its page: in the project settings, the [**Sharing** tab](/docs/projects#shared-items) offers **Disable link** in each row's **More actions** menu.

User page links remain `noindex` and are separate from the indexed official manual. Noindex is a discovery policy, not an access password. If a child or file is unexpectedly readable, revoke first, inspect the shared branch and retest before forwarding a corrected link. Files belonging to pages that are not shared do not gain access merely through an internal reference.

## Export or print a page {#import-export-and-print-pages}

Open the page’s document menu, then Export. Choose Markdown for a page (.md) or a branch (.zip), PDF to open the print view, or, when the page is a database, its archive (.zip) or its table as CSV (.csv). Review the offered scope before confirming; a page, its branch and a database archive have different contents.

Open the resulting export and verify headings, callouts, links and attachments needed by its reader. In the export, mentions show the pages' current titles, and mentions of pages included in the export become relative links. The PDF action opens a readable print view rather than the entire application navigation. Use the browser’s print controls to print or save a PDF. There is no general import action in the document menu; supported imports are started from an empty database, as described in the [database import section](/docs/databases#import-a-database).


![Document export menu with Markdown (.md) and Print / PDF.](/documentation/en/page-export.webp)

### Database archives and limits {#export-fidelity}

A database archive (.zip) includes its branch: Markdown and CSV, exact schema and option colors, values, bodies, timestamps, nested pages and file bytes. Import it into a new empty database to restore that structure. Saved database views are not part of the archive: recreate them after the import. Duplicating a database keeps its views.

CSV (.csv) downloads only the database's table: a header row with the name column and each property, then one row per entry, in the database's order. Cells hold plain values: people by name and options by their label. The file ignores the filters and sort of the view on screen and holds no entry bodies, files or schema. A cell that starts with `=`, `+`, `-` or `@` begins with an apostrophe so that a spreadsheet does not run it as a formula. To move a database to another project, export the archive instead.

An export is not a transfer of passwords, account provider credentials or subscriptions. For moving account work between instances, use the [account-data transfer guide](/docs/transfer-between-instances). If an imported format cannot preserve a block or external property, inspect the result before relying on it as a replacement. Do not delete the original merely because a download file was created.


## Routines for new entries {#entry-routines}

The project owner can choose this database as a routine trigger in [Routines](/docs/scheduled-routines#conditions). Conditions use the entry’s typed properties. An empty entry can stay waiting until its properties are filled. Creation, duplication, database import and an allowed move into the database count as arrivals; restoration does not. Removing a referenced property or changing its type requires correcting the routine filter.
