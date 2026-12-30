---
{
  "id": "pages",
  "locale": "de",
  "title": "Seiten",
  "shareHighlights": [
    {
      "text": "Seiten",
      "tone": "sky",
      "icon": "file"
    }
  ],
  "summary": "Erstelle und bearbeite Projektseiten, verwalte Zusammenarbeit, Dateien und Verlauf und teile, exportiere oder drucke Dokumente.",
  "topic": "Seiten und Datenbanken",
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
  "revision": 50,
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
    "revision": 50,
    "fact": "agent:claude-code (MIN-1425: equations drawn in published comments, messages and answers; checked against components/markdown-math.tsx, components/markdown.tsx, components/assistant/chat-message.tsx and components/ai-elements/message.tsx; covered by unit tests and a browser check; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1422: Mermaid code blocks shown as diagrams; checked against components/mermaid-diagram.tsx, components/code-block-surface.tsx and lib/mermaid-render.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1420: quotes that start with [!type] read as callouts; checked against components/pages/blocks/callout.ts and lib/pages-callout-paste.ts; covered by unit tests and a browser check in a page, an issue description and the notebook; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1421: headings 4 to 6, numbered task lists, superscript and subscript, LaTeX delimiters and YAML headers read from Markdown; checked against components/pages/blocks/heading.ts, components/scratchpad/task-markdown.ts, components/pages/script-marks.ts, components/pages/blocks/math.ts and components/pages/front-matter.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1298: log, code, data, configuration, calendar and contact files open in the plain text reader, TSV as a table; checked against lib/attachment-preview.ts, lib/server/csv-preview.ts and components/file-viewer.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: the save indicator waits before it shows; checked against components/pages/page-view.tsx and lib/use-lasting-flag.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: Enter sends a message or a comment and continues a list, table, quote or code block, long texts need Command/Ctrl+Enter, a touch screen breaks the line; checked against lib/keyboard/send-shortcut.ts, lib/keyboard/use-send-shortcut.ts and components/editor/document-editor.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry, whose settings are confirmed before the page is saved; checked against components/agent/build-actions.tsx and components/agent/use-code-agent-launcher.ts; covered by unit tests; no figure shows it); agent:claude-code (UI & UX refinements: Command/Ctrl with an arrow jumps between the sections of the / and @ menus; checked against lib/suggestion-menu.ts, components/pages/page-slash-command.tsx and components/markdown-mention.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1260: tables in the shared editor, checked against components/pages/blocks/table.ts, components/pages/table-editing.ts, components/pages/table-html.ts, components/editor/table-controls.tsx, components/pages/table-commands.ts, components/pages/table-to-database.ts, lib/database-import/from-table.ts and messages/de.json, and in component tests; rest of the article unchanged; no figure affected); agent:claude-code (December UI refinements: the preview of an external link also opens in editors, on hover only, checked against components/editor/link-preview.tsx and in the issue form; figure page-file-states recaptured: file blocks are gray cards without a border, shown with response-only demonstration files on the Aurora demo; checked against components/pages/blocks/file-view.tsx; text unchanged); agent:claude-code (MIN-1245: Previous file and Next file between the images of one text in the reader opened from an image block, checked against components/pages/blocks/image-view.tsx, components/image-viewer.tsx and messages/de.json; rest of the article unchanged; no figure affected); agent:claude-code (agent image icons: de text updated from the English revision 35: the icon paragraph now says Numo and MCP agents can use an image they uploaded to the project or found in one of its texts, copied into a file of the page and reduced like an uploaded image, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/page-icon-upload.ts, lib/server/document-images.ts, lib/server/assistant/tools/pages.ts, lib/server/mcp/page-tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: de text updated from the English revision 34, same changed passages and sources; labels checked against messages/de.json; facts as reviewed in en); agent:claude-code (link preview cards: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1153: the page and database icon picker with its Emoji, Icon and Upload tabs, the icon search, image upload and site icon import, the 256-pixel reduction, Remove, where the icon shows and what a Markdown export keeps, checked against components/pages/page-icon-picker.tsx, components/pages/page-icon-grid.tsx, components/page-icon.tsx, lib/page-icon.ts, lib/server/page-icon-upload.ts, lib/pages-markdown.ts and messages/en.json, with their unit tests; not exercised in a browser; no figure shows the picker, existing figures kept); agent:claude-code (MIN-1152 list item comments: translation of the English revision; facts as reviewed in en); agent:claude-code (favorites order: translation of the English revision; facts as reviewed in en); agent:claude-code (email links in editors: the link menu of a mailto link shows Send an email and Copy address, which copies the address without the mailto: scheme, checked against components/markdown-link-menu.tsx, lib/markdown-link.ts, lib/markdown-link.test.ts and messages/*.json; not exercised in a browser; no figure shows the link menu, existing figures kept); agent:claude-code (MIN-1079: export section and database export limits extended with the CSV (.csv) table of a database, its columns, row order, plain values, formula apostrophe and what it leaves out, checked against lib/server/database-export.ts, lib/server/pages-export.ts and their tests, components/pages/page-document-actions.tsx and messages/*.json; exercised in a browser on a local candidate against the preview database; the export menu figure shows a plain page and is unaffected; no screenshot recaptured); agent:claude-code (MIN-1089: header Share now opens the project share panel; link sharing moved to the panel's second tab, named after the page, reached through Share page; the Share… menu entry is unchanged; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/de.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the link to /docs/projects#share-panel relies on the section added to the projects article by the same change; figure publish-a-page-steps (page-publish.png) still shows the unchanged Share page dialog, not recaptured); agent:claude-code (MIN-1065 second follow-up: corrects two statements of the earlier pass; a guest on a Can edit link editing a shared database, and the link's guests listed among the people of the mention menu for members and guests and mentioned without a notification, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/de.json; no figure affected); agent:claude-code (MIN-1065 follow-up: the Share…, Share page and Stop sharing labels of the page sharing dialog, formerly Publish…, Publish page and Unpublish, checked against messages/de.json; what a guest sees (comments only, never the activity or the versions), member names and avatars, the guest mention menu, the guest's name in notifications, live cursors and the project icon in the shared header written from the ticket's change description, with the two-second catch-up checked against lib/use-page-collaboration.ts; not exercised in a browser for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) still shows the former dialog title and needs recapturing, and its alt text now names the Share page dialog); agent:claude-code (MIN-1065: access levels of a publication link, share guests, the guest list of the publication dialog, the always-included entries of a published database and the pointer to the Shared items tab, checked against docs/security/project-roles.md section 8, components/pages/page-publish-dialog.tsx, components/pages/share-shell.tsx, lib/server/page-actor.ts, lib/server/share-guests.ts and lib/server/view-shares.ts; labels checked against messages/de.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) is stale, it still shows the dialog's previous description sentence and needs recapturing, while its alt text and caption stay accurate; other figures unaffected and kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 3 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 5 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude (MIN-1002: block comment thread rewritten against components/pages/page-comment-thread.tsx, components/pages/block-comments.ts and components/pages/page-comment-layer.tsx, and walked through in a browser on a local build: popover under the passage, badge and passage clicks, unsent text, phone sheet; thread resolution and margin threads then documented against components/pages/page-comment-margin.tsx and components/pages/page-activity.tsx, walked through at a wide and a narrow window; existing figures unaffected and kept); agent:claude (MIN-1031: Numo answering and resolving page threads documented against lib/server/assistant/tools.ts, lib/server/assistant/execute-tool.ts and lib/server/assistant/tool-policy.ts; covered by tests, no browser walkthrough; no figure affected); agent:claude (MIN-1036: the mention sentence on MCP logos extended to the site icon of a server added by hand, against lib/mcp-catalog.ts and components/mcp-service-logo.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: the `@` menu of descriptions, comments, pages and routine instructions now lists the people and pages of every project, documented against lib/use-mention-sources.ts and lib/use-mention-sources.test.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: backlinks from issues, objectives and pages of other projects, written from typed mentions and filtered by the reader's project access, documented against lib/server/page-links.ts, lib/server/page-backlinks.ts, lib/server/page-tools.ts and their tests; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/pages/page-share-wizard.tsx, components/pages/page-publish-dialog.tsx, components/share-board-switch.tsx and messages/*.json; the switch was seen in the link settings of a database in a browser on a local candidate, not on the wizard's last step; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060: Open in the menu of the Copy link button on the wizard's last step, checked against components/pages/share-choices.tsx and messages/*.json and seen in the link settings in a browser on a local candidate; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1425 sentence self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1422 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1420 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1421 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1298 format list written in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (de notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1333 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1260 table paragraph, written from the English revision 38 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de December UI refinements link preview sentence written from the English source in the locale's register and glossary, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1245 sentence, written from the English revision 36 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de agent image icon sentence translated from en revision 35, informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de UI refinements passages translated from the English revision 34 in the informal register and glossary, labels taken from messages/de.json; self-reviewed; agent review, not human acceptance); agent:claude-code (de link preview sentence, translated from the English revision in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1153 paragraph on page icons, written from the English source with the catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1152 list item comment sentence, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de favorites order passage, translated from the English revision in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de email link menu sentence, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1079 CSV export passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1089 share panel passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1065 publication access, guest and guest-list paragraphs, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude (de comment-thread sentences translated from en revision 25 with catalog UI labels, glossary and register; agent self-review, not human acceptance); agent:claude (de Numo thread sentence translated from en revision 26 with glossary and register; agent self-review, not human acceptance); agent:claude-code (MIN-1060 follow-up: de label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: de changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance)",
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
    "Ein Projektwiki aufbauen",
    "Eine Seite mit Blöcken und Erwähnungen schreiben",
    "Eine Seite besprechen und Konflikte lösen",
    "Seitendateien anhängen und abrufen",
    "Eine Seitenversion prüfen und wiederherstellen",
    "Eine Seite teilen und ihren Link widerrufen",
    "Eine Seite exportieren oder drucken"
  ],
  "figures": [
    {
      "id": "create-and-organize-pages-steps",
      "kind": "screenshot",
      "src": "/documentation/de/page-create-menu.webp",
      "alt": "Erstellungsmenü mit Neue Seite und Neue Datenbank.",
      "caption": "Wähle über die Seitenfunktionen des Projekts ein Dokument oder eine Datenbank.",
      "revision": 50,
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
      "src": "/documentation/de/page-editor.webp",
      "alt": "Demoseite mit Überschriften, Absätzen, Aufgaben mit Kontrollkästchen und einer Ticketreferenz.",
      "caption": "Überschriften, Aufgabenblöcke und die Referenz AUR-2 gliedern die Seite. Der Inhalt dient als Demobeispiel.",
      "revision": 50,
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
      "src": "/documentation/de/page-comments.webp",
      "alt": "Seitenaktivität ohne bisherige Einträge und ein leeres Kommentarfeld.",
      "caption": "Lies die Seitenaktivität und verfasse einen Kommentar im Eingabefeld. In diesem Beispiel wurde keiner abgesendet.",
      "revision": 50,
      "reviewed": true,
      "capturedAt": "2026-10-22",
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
      "src": "/documentation/de/page-file-states.webp",
      "alt": "Demoseite mit einem unvollständigen Upload und einer gespeicherten Datei von 67 Byte mit Downloadfunktion.",
      "caption": "Prüfe den tatsächlichen Dateizustand: Der zweite Anhang ist verfügbar, der erste unvollständige Upload nicht.",
      "revision": 50,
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
      "src": "/documentation/de/page-history-preview.webp",
      "alt": "Versionen-Tab mit aufgeklapptem früherem Zustand, Autor, Wiederherstellen und Hinweis auf 30 Tage Aufbewahrung.",
      "caption": "Prüfe einen gespeicherten Zustand in der Vorschau und vergleiche ihn vor dem Wiederherstellen mit der aktuellen Seite.",
      "revision": 50,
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
      "src": "/documentation/de/page-publish.webp",
      "alt": "Dialog „Seite teilen“ mit ausgewähltem Privat und Alternativen für Passwort oder Link.",
      "caption": "Privat hält die Seite im Projekt. Prüfe die vorgesehene Zielgruppe vor einer Änderung der Freigabe.",
      "revision": 50,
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
      "src": "/documentation/de/page-export.webp",
      "alt": "Exportmenü des Dokuments mit Markdown (.md) und Drucken / PDF.",
      "caption": "Wähle Markdown zum Herunterladen oder Drucken / PDF für die Druckansicht.",
      "revision": 50,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        212,
        128
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "page-file-preview",
      "kind": "screenshot",
      "src": "/documentation/de/file-preview.webp",
      "alt": "Fensterfüllender CSV-Betrachter mit Beispielaufgaben, großer Schaltfläche Schließen und dem Menü Dateiaktionen mit Herunterladen, Umbenennen und Entfernen.",
      "caption": "Der gemeinsame Dateibetrachter zeigt Schließen unter der Vorschau. Das Menü Dateiaktionen bietet Herunterladen und bei entsprechender Berechtigung Umbenennen und Entfernen.",
      "revision": 50,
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

Seiten bilden das Wiki eines Projekts mit Dokumenten, Unterseiten und Datenbankeinträgen. Du kannst Inhalte organisieren und bearbeiten, zusammenarbeiten, Dateien und Versionen verwalten und einen Zweig teilen oder exportieren. Importe beginnen in einer leeren Datenbank; folge dafür der [Datenbankanleitung](/de/dokumentation/databases#import-a-database).

## Ein Projektwiki aufbauen {#create-and-organize-pages}

Öffne den Seitenbereich eines Projekts als Eigentümer oder Mitglied; Leser können Seiten öffnen, aber keine erstellen. Wähle im +-Menü eine Seite für ein Dokument oder eine Datenbank für eine strukturierte Liste. Gib der Seite einen hilfreichen Titel und schreibe die Spezifikation, Entscheidung oder Vorgehensweise, die sie bewahren soll.

Erstelle Unterseiten für zusammengehörige Dokumente und verschiebe oder ordne sie mit den Baumfunktionen. Eine Seite darf nicht unter sich selbst eingeordnet werden. **Alle einklappen** neben dem + oben im Baum klappt alle offenen Zweige zu; es ist verfügbar, solange mindestens ein Zweig offen ist. Das Duplizieren erzeugt neue Inhalte statt eines aktuellen Verweises auf das Original. Prüfe den Zweig der Kopie vor Bearbeitung oder Freigabe. Um beim Schreiben eine Unterseite zu erstellen, tippe `/` und wähle **Unterseite**: minddy erstellt die untergeordnete Seite unter der aktuellen, fügt ihre Erwähnung an der Cursorposition mit einem folgenden Leerzeichen ein und öffnet die neue Seite dann im Seitenpanel neben der Seite, an der du schreibst; mit **Vergrößern** öffnest du sie vollständig. Du kannst in derselben Zeile nach der Erwähnung weiterschreiben, wie nach jeder Erwähnung. Eine in der Seitenleiste erstellte Seite öffnet sich vollständig. Eine ältere Seite kann noch Unterseitenblöcke zeigen: Wenn sie zum ersten Mal von jemandem mit Bearbeitungsrecht geöffnet wird, wird jeder Block zu einer Zeile, die nur die Erwähnung der Unterseite enthält, und Kommentare und Blocklinks verweisen weiterhin darauf. Das Öffnen durch Leser wandelt nichts um. Wenn du eine Seite mit ihren Unterseiten duplizierst, verweisen Erwähnungen der kopierten Seiten auf die Kopien, auch innerhalb von Sätzen.

### Favoriten und Löschen {#page-tree}

Markiere eine Seite als Favorit, damit sie oben im Seitenbaum des Projekts erscheint. Ziehe eine Seite direkt über oder unter einen Favoriten, um sie an dieser Stelle zu den Favoriten hinzuzufügen, oder ziehe einen Favoriten über oder unter einen anderen, um die Reihenfolge zu ändern; ziehe einen Favoriten nach unten in den übrigen Baum, um ihn zu entfernen, und er bleibt dort, wo du ihn ablegst. Diese Favoriten werden im Projekt geteilt, anders als eine private Notiz im Aufgabennotizbuch. Verknüpfe eine Seite mit einem Ticket, wenn das aktuelle Dokument den Aufgabenkontext liefert; der Ressourcentitel folgt einer Umbenennung der Seite. Im `…`-Menü der geöffneten Seite bietet **Kopieren** die Einträge **Link kopieren** und **Seiteninhalt kopieren**; Letzteres kopiert Titel und Inhalt als Markdown (bei einer Datenbank nicht angeboten). Command+Umschalt+L unter macOS oder Strg+Umschalt+L unter Windows/Linux kopiert den Link der geöffneten Seite.

Das Löschen verschiebt Seiten, für die eine Wiederherstellung vorgesehen ist, in den Papierkorb. In einem Seitenmenü fragt **In den Papierkorb verschieben** zuerst nach und nennt die Seite und wie viele Unterseiten mitgehen; sie lassen sich 30 Tage lang aus dem Papierkorb wiederherstellen. Das Löschen einer Erwähnung verschiebt nie eine Seite in den Papierkorb. Wenn du eine Unterseite im Seitenbaum in den Papierkorb verschiebst, wird die Zeile der übergeordneten Seite entfernt, die nur ihre Erwähnung enthält; beim Wiederherstellen wird diese Zeile am Ende der übergeordneten Seite wieder angefügt, außer die übergeordnete Seite erwähnt sie noch an anderer Stelle. Eine Erwähnung innerhalb eines Satzes wird nie entfernt. Prüfe den ausgewählten Zweig vor dem Löschen und verwende die Wiederherstellung statt einer Neuerstellung, wenn der Inhalt einer verlorenen Seite erhalten bleiben soll. Einträge mit gespeicherten Datenbankwerten lassen sich innerhalb ihrer Datenbank umordnen, aber nicht aus ihr heraus verschieben. Prüfe bei einem abgewiesenen Verschieben Hierarchie und Eintragstyp, statt es wiederholt zu erzwingen.


![Erstellungsmenü mit Neue Seite und Neue Datenbank.](/documentation/de/page-create-menu.webp)

Halte die Umschalttaste gedrückt und klicke auf Seiten im Baum, um mehrere auszuwählen; der Klick wählt sie aus, statt sie in einem neuen Fenster zu öffnen, und ein Klick auf eine leere Stelle des Baums hebt die Auswahl auf. **Aktionen** in der schwebenden Leiste oder Command+K unter macOS bzw. Strg+K auf anderen Systemen stuft sie in einer einzigen Numo-Konversation zu Tickets hoch, die ein Ticket pro Seite erstellt, fügt sie den Favoriten hinzu, entfernt sie daraus oder verschiebt sie nach einer Bestätigung samt Unterseiten in den Papierkorb. **Numo fragen** öffnet Numo mit allen ausgewählten Seiten im Kontext.

## Eine Seite zum Ticket hochstufen {#promote-page-to-issue}

Wenn eine Seite anstehende Arbeit beschreibt, kann der Eigentümer oder ein Mitglied sie mit Numo in ein Ticket umwandeln. Leser sehen diese Aktion nicht. Dafür benötigst du verfügbares KI-Kontingent oder einen kompatiblen persönlichen Schlüssel.

1. Wähle **In ein Ticket umwandeln** im Menü der Seite im Seitenbaum (`…` oder Rechtsklick auf die Zeile) oder im `…`-Menü der geöffneten Seite (**Seitenoptionen**). Dieselbe Aktion gibt es für einen Datenbankeintrag, der im Seitenpanel geöffnet ist, und im Griffmenü eines einzelnen Eintrags, wie in der [Datenbankanleitung](/de/dokumentation/databases#entry-actions) beschrieben.
2. Hat die geöffnete Seite ungespeicherte Änderungen, speichert minddy sie zuerst. Schlägt das Speichern fehl, meldet minddy, dass die Seite nicht gespeichert werden konnte, und Numo öffnet sich nicht. Stufe die Seite erneut hoch, sobald sie gespeichert ist.
3. Numo öffnet sich im Projekt der Seite mit der Seite als Kontext und erhält die Anfrage, ihren Titel, ihren Inhalt und bei einem Datenbankeintrag dessen Eigenschaften zu lesen. Ist die Seite unklar oder lässt eine Datenbank offen, was das Ticket umfassen soll, stellt Numo zuerst Fragen. Beantworte sie im Gespräch.
4. Numo erstellt ein einziges Ticket und hängt die Seite daran an. Öffne das Ticket und prüfe Kennung, Umfang, Eigenschaften und die angehängte Seite.

Anders als eine übernommene Aufgabe aus dem Aufgabennotizbuch wird die Seite nicht entfernt: Sie bleibt mit Inhalt und Unterseiten an ihrem Platz im Baum. Wenn die Erstellung fehlschlägt oder das Ergebnis nach einem Netzwerkfehler unklar bleibt, suche nach dem Ticket, bevor du die Seite erneut hochstufst.

## Eine Seite mit Blöcken und Erwähnungen schreiben {#page-editor}

Öffne die Seite und bearbeite als Eigentümer oder Mitglied Titel oder Inhalt. Leser können Seiten öffnen und lesen, sie aber weder bearbeiten, importieren, duplizieren, zu Favoriten hinzufügen oder teilen noch eine Version wiederherstellen. Verwende das Slash-Befehlsmenü und die Formatierungsfunktionen für Überschriften, Text, Aufzählungs-, nummerierte und Aufgabenlisten, Zitate, Hinweisblöcke, Codeblöcke, Gleichungen, Tabellen, Teiler, Umschalter (aufklappbare Abschnitte), Unterseiten, Bilder, Videos und Dateien. Ein Hinweisblock kann ein Emoji-Symbol und eine Palettenfarbe haben. Unterscheide damit hilfreiche Informationen, ohne eine Warnung allein durch Symbol oder Farbe auszudrücken. Eine **Gleichung** wird in LaTeX geschrieben und mit KaTeX dargestellt. Wähle sie im `/`-Menü für eine Gleichung in eigener Zeile, oder tippe LaTeX in einem Satz zwischen `$$`, etwa `$$x^2$$`, für eine Gleichung im Text. Klicke auf eine Gleichung, um ihr LaTeX mit Live-Vorschau zu bearbeiten, am Computer in einem Popover, auf dem Telefon in einem Bereich am unteren Rand. LaTeX, das nicht dargestellt werden kann, erscheint rot mit einem Hinweis, und eine leer gespeicherte Gleichung wird entfernt. Gleichungen erscheinen auch in Beschreibungen, Kommentaren, im Aufgabennotizbuch und in Unterhaltungen mit Numo.

Ein Codeblock mit der Sprache **Mermaid** zeigt das Diagramm, das sein Text beschreibt. Mit **Code anzeigen** und **Diagramm anzeigen** oben im Block wechselst du zwischen beiden; nach einer Bearbeitung bleibt der Code sichtbar. Enthält der Text einen Fehler, zeigt der Block den Code und die Zeile, die du korrigieren musst. Diagramme erscheinen auch in Beschreibungen, Kommentaren, im Aufgabennotizbuch und in den Antworten von Numo. Dein Browser zeichnet sie, ohne ihren Text an einen anderen Dienst zu senden.

Wähle **Tabelle** im `/`-Menü oder füge eine Markdown-Tabelle ein. Du kannst sie auch tippen: eine Kopfzeile wie `| Name | Alter |`, in der nächsten Zeile `| --- | --- |`, dann die Eingabetaste. Tab springt zur nächsten Zelle, die Eingabetaste zur Zelle darunter, und beide fügen am Ende der Tabelle eine Zeile hinzu; in einer leeren letzten Zeile verlässt die Eingabetaste die Tabelle. Umschalt+Eingabetaste bricht die Zeile in einer Zelle um. Zeige auf eine Zelle, um einen dünnen Strich über ihrer Spalte und neben ihrer Zeile einzublenden. Nahe am Tabellenrand wird daraus ein Griff: Ziehe ihn, um die Spalte oder Zeile zu verschieben, oder klicke darauf, um auszurichten, einzufügen, zu verschieben, zu duplizieren, zu leeren oder zu löschen; das Löschen musst du bestätigen. Auf einem Touchscreen folgen die Griffe dem Cursor, und mit Alt+F10 erreichst du sie über die Tastatur. Eine Zelle enthält Text, Links, Erwähnungen, Gleichungen im Text und Bilder: Eine eingefügte Liste, Überschrift oder ein Codeblock wird dort zu Textzeilen, und eine verbundene Zelle aus einer anderen App wird geteilt. Ticketbeschreibungen, Kommentare und das Notizbuch nehmen Tabellen auf dieselbe Weise auf.

Ziehe die Linie zwischen zwei Spalten, um die Breite der linken Spalte festzulegen, und doppelklicke darauf, um zur Standardbreite zurückzukehren. Eine Tabelle, die breiter als der Text ist, lässt sich seitlich scrollen. Nahe am rechten oder unteren Rand der Tabelle erscheint eine **+**-Leiste: Klicke darauf, um eine Spalte oder Zeile hinzuzufügen, oder ziehe sie, um mehrere hinzuzufügen. Dabei wird die Größe der Tabelle angezeigt, zum Beispiel 2 × 4 für zwei Spalten und vier Zeilen. Ziehst du zurück, werden die leeren wieder entfernt.

**In Datenbank umwandeln** im Griffmenü einer Tabelle erstellt eine [Datenbank](/de/dokumentation/databases) unter der Seite und setzt einen Link dorthin an die Stelle der Tabelle. Die erste Zeile liefert die Spaltennamen, die erste Spalte die Titel der Einträge. Eine Spalte, die nur Zahlen, Daten oder Häkchen enthält, erhält diesen Typ; die anderen enthalten Text oder, bei einem Status oder einer Kategorie, eine Auswahl. Rückgängig bringt die Tabelle zurück und lässt die Datenbank bestehen. Eine Tabelle mit Bildern bleibt auf der Seite, mit dem Link darunter. Gäste einer geteilten Seite haben diese Aktion nicht.

Das Menü einer Aufgabe (`…`), das sich auch per Rechtsklick auf die Aufgabe öffnet, ändert ihren Zustand, bietet **In ein Ticket umwandeln** mit Numo und übergibt die Aufgabe über sein Untermenü **Agent** an einen Coding-Agenten: **Agent starten**, um den [Code-Agenten](/docs/code-agent#start-code-conversation) von minddy auf einem deiner Computer auszuführen, **In … öffnen** für jede mit minddy MCP verbundene Agenten-App oder **Als Prompt kopieren**. Der Prompt nennt die Seite und enthält die Aufgabe, ihre Unteraufgaben und die Überschriften darüber. **Agent starten** wird angeboten, wenn du in das Projekt der Seite schreiben darfst und einer deiner Computer den Agenten ausführen kann; sobald du die Einstellungen bestätigst, speichert minddy die ausstehenden Änderungen der Seite, und schlägt das fehl, erscheint **Die Seite konnte nicht gespeichert werden.** und nichts startet. Solange der Mauszeiger auf einer Aufgabe ruht, startet Umschalt+A den Code-Agenten dafür, und Umschalt+P übergibt sie an die erste verbundene App oder kopiert sie, wenn keine verbunden ist. Um einen ganzen Abschnitt zu übergeben, wähle eine Überschrift auf der obersten Ebene der Seite aus, nicht in einem Hinweisblock oder einer Liste, und öffne ihr Blockmenü: **Agent** bietet dieselben Übergabewege für die Überschrift und alles darunter, bis zur nächsten Überschrift derselben oder einer höheren Ebene. Ist **Ticket oder Aufgabe starten, wenn ich den Prompt kopiere** unter **Kontoeinstellungen** → **Tickets** aktiviert, werden die offenen Aufgaben in dem, was du übergibst, auf „In Bearbeitung“ gesetzt.

Klicke über dem Titel auf **Symbol hinzufügen** oder auf das Symbol einer Seite, die schon eines hat, um einer Seite oder Datenbank ein eigenes Symbol zu geben. Die Auswahl hat drei Tabs. **Emoji** listet Emojis mit einer Suche. **Symbol** listet Zeichnungen nach Kategorie, mit einer Suche nach ihrem (englischen) Namen und ihrer Kategorie. **Hochladen** übernimmt ein Bild, das du mit **Bild hochladen** auswählst oder auf das Feld ziehst, oder das Symbol einer Website, deren Adresse du unter **Oder das Symbol einer Website verwenden** eingibst, bevor du **Importieren** wählst. Ein hochgeladenes Bild wird auf ein Quadrat von 256 Pixeln verkleinert und mit der Seite gespeichert: Wer die Seite öffnen kann, sieht es. **Entfernen** löscht das Symbol. Das Symbol erscheint überall, wo die Seite erscheint: im Seitenbaum, in der Pfadnavigation, in Tabs, Erwähnungen und der Suche. Ein Markdown-Export behält ein Emoji-Symbol und lässt eine Zeichnung oder ein Bild weg. Numo und über minddy MCP verbundene Agenten können das Symbol setzen, wenn sie eine Seite erstellen oder ändern: ein Emoji, eine Zeichnung oder das Symbol einer Website, deren Adresse sie angeben. Hat die Website kein Symbol, behält die Seite ihr eigenes. Sie können auch ein Bild verwenden, das sie in das Projekt hochgeladen oder in einem seiner Texte gefunden haben: Es wird zu einer Datei der Seite und wie ein Bild verkleinert, das du hochlädst.

Das Menü `/` ordnet die Blöcke unter **Grundblöcke**, **Listen** und **Erweiterte Blöcke** an, und das Menü `@` gruppiert nach Typ, was du erwähnen kannst, etwa **Personen**, **Tickets** oder **Seiten**. Solange ein Menü offen ist, erscheinen `/` oder `@` und das, was du danach tippst, als hervorgehobener Chip im Text, mit **Tippe, um zu suchen**, bis du einen Buchstaben eingibst. Mit den Pfeiltasten gehst du durch alle Abschnitte, mit Enter oder Tab wählst du aus. Command+Pfeil nach oben oder unten, unter Windows/Linux Strg, springt von einem Abschnitt zum nächsten. Drücke Escape, tippe zwei Leerzeichen hintereinander oder wähle **Menü schließen** unten im Menü, um es zu schließen: Was du getippt hast, bleibt normaler Text. Ein Leerzeichen direkt nach dem alleinstehenden `/` oder `@` schließt das Menü ebenfalls. Sobald du einen Suchbegriff getippt hast, bleibt ein einzelnes Leerzeichen Teil der Suche, sodass `/Nummerierte Liste` oder `@Camille Roy` so gesucht wird, wie du es tippst. Das Menü schließt sich auch, wenn die Suche nichts findet, außer eine inhaltliche Suche läuft noch.

Verwende Erwähnungen, um passende Tickets, Ziele, Personen oder Seiten zu verknüpfen. Tippe `@` gefolgt von einer Kennung, einem Namen oder einem Titel, auch mit einzelnen Leerzeichen; das Menü schließt sich auf dieselben Weisen wie das Menü `/` und bei der Wahl eines Eintrags. Das Menü listet die Personen und Seiten aller deiner Projekte, die des aktuellen Projekts zuerst; eine Seite aus einem anderen Projekt steht mit dem Namen ihres Projekts. Ausgeblendete Projekte fehlen darin. Ein Wort, das die Arbeit beschreibt, statt sie zu benennen, listet nach den Textübereinstimmungen auch [inhaltlich gefundene](/docs/navigation#search-by-meaning) Tickets unter **Inhaltlich verwandt** auf. Rückverweise helfen Lesern, Seiten zu finden, die auf die aktuelle Seite verweisen. Dazu gehören auch Tickets, Ziele und Seiten aus anderen Projekten, die die Seite erwähnen, sichtbar nur für Leser, die sie öffnen können. Ein Link liefert Kontext, gewährt aber keinen Zugriff auf private Objekte eines anderen Projekts. Die Erwähnung einer Seite, die noch keinen Titel hat, lautet **Ohne Titel**.

Sobald du `@` tippst, zeigt das Menü auch das Aufgabennotizbuch und deinen aktuellen und kommende Zyklen unter **Planung** (Zyklen nur, wenn sie aktiviert sind), deine Routinen, die Repository-Skills des Projekts, deine verbundenen MCP-Server und Pull Requests, offene zuerst. Was mit dem Text, den du schreibst, verbunden ist, steht oben, jeweils in einem eigenen Abschnitt: auf einer Seite ihre Unterseiten unter **Unterseiten**; in einem Ticket oder Ziel sein übergeordnetes Element, seine Untertickets sowie blockierende, blockierte und verwandte Einträge unter **Beziehungen** und sein Fälligkeitsdatum, beim Ziel das Zieldatum, unter **Dieses Ticket** oder **Dieses Ziel**. In der Beschreibung eines Tickets, und nur dort, bietet **Dieses Ticket** auch den **Plan** des Tickets an: Sein Pill zeigt **Plan** gefolgt von der Kennung, etwa `Plan: MIN-42`, und ein Klick darauf wechselt im Ticketbereich zum Tab **Plan**. MCP-Server zeigen das Logo ihres Anbieters oder, bei einem selbst hinzugefügten Server, das Symbol seiner Website, und eine Erwähnung, deren Name länger als die Zeile ist, wird mit Auslassungspunkten gekürzt. Eine Erwähnung speichert nur, worauf sie zeigt, nie einen Namen: Alle Lesenden sehen den aktuellen Namen des Ziels, und ein Ziel, das sie nicht öffnen können, erscheint als **Nicht verfügbar**. Tippe nach `@` ein Datum, etwa `@heute`, `@morgen`, `@nächster Montag`, `@in 3 Wochen`, `@15 November` oder `@morgen 9:00`, und wähle es unter **Daten**. Das Datum steht fest, sobald du es schreibst: Es lautet **Heute**, **Morgen** oder **Gestern**, solange es so nah ist, danach das vollständige Datum. Klicke in einem Editor auf ein Datum, um es zu ändern oder eine Uhrzeit hinzuzufügen. Eine Datumserwähnung sendet keine Erinnerung. Akzente und ausgeschriebene Wörter sind optional: `@Donnerstag in 2 Wochen`, `@übermorgen`, `@naechsten montag` oder `@15 Nov` funktionieren auch, ebenso ausgeschriebene Uhrzeiten wie `@morgen um halb 9` oder `@Freitag um viertel vor 9`. Ein Tippfehler pro Wort wird verziehen, zwei in einem langen Wort: `@morgn um halb 9` wird trotzdem gelesen. Tippe `@datum`, um die Datumsauswahl mit dem aktuellen Datum und der aktuellen Uhrzeit zu öffnen. Zeigt eine Erwähnung ein vollständiges Datum, verrät das Darüberfahren, wie weit es von jetzt entfernt ist, etwa „in 3 Wochen“. Der Numo-Composer und die Anweisung einer Routine bieten dieselben Erwähnungen an, Daten eingeschlossen. Lass den Mauszeiger auf einer anderen Erwähnung ruhen, um mehr zu sehen, ohne das Gelesene zu verlassen: Ein Ticket zeigt seine vollständige Karte, ein Ziel seinen Status, seinen Fortschritt, seine Tickets und Beziehungen, eine Seite, eine Routine, ein Skill oder das Aufgabennotizbuch die ersten Zeilen, eine Datenbank ihre ersten Einträge, eine Person ihre E-Mail-Adresse und ihre Rolle im Projekt, ein Pull Request dieselbe Karte wie an einem Ticket, mit Repository, Status, Titel und Prüfungen, ein verbundener MCP-Server, ob er angemeldet ist und wie viele Tools er anbietet, ein Zyklus seinen Fortschritt und ein Projekt seine Mitglieder und ihre Rollen. Ein Klick auf die Karte öffnet, was die Erwähnung öffnet. Die Erwähnung eines Pull Requests trägt die Farbe seines Status: grau als Entwurf, grün wenn offen, violett nach dem Zusammenführen, rot wenn geschlossen. Eine Erwähnung, die du nicht öffnen kannst, zeigt nichts weiter. Rückverweise, an ein Ticket oder Ziel angehängte Seiten, Beziehungen, das Ziel eines Tickets und die Personen in Aktivität und Statistiken zeigen dieselbe Karte; ein MCP-Agent in der Aktivität zeigt, wessen Schlüssel er verwendet hat.

Ein Klick auf die Erwähnung einer Seite, einen Rückverweis, eine an ein Ticket oder Ziel angehängte Seite oder einen Link auf eine Seite in einem Kommentar oder einer Antwort von Numo öffnet diese Seite in einem Seitenpanel über dem, was du gerade gelesen hast. Lies oder bearbeite sie dort, wähle **Vergrößern**, um die ganze Seite zu öffnen, oder schließe das Panel, um zurückzukehren. Der Pfeil neben **Vergrößern** bietet **In neuem Tab öffnen**: Deine Änderungen werden zuerst gespeichert, und das Panel bleibt offen. Zwischen **Vergrößern** und Schließen bietet das Menü **Seitenoptionen** (`…`) des Panels dieselben Aktionen wie auf der ganzen Seite; wenn du die Seite dort in den Papierkorb verschiebst, schließt sich das Panel und du bleibst auf der Seite darunter. Auch eine Datenbank öffnet sich im Panel, mit der kompakten Symbolleiste, die der [Leitfaden zu Datenbanken](/docs/databases#database-display) beschreibt; ein aus ihrer Tabelle geöffneter Eintrag tritt an ihre Stelle, und **Zurück** oben links im Panel führt zur Tabelle zurück. Lässt du den Zeiger auf einem Link zu einer anderen Website auf einer Seite, in einer Beschreibung, im Aufgabennotizbuch, in einem Kommentar oder in einer Antwort von Numo ruhen, erscheint eine Vorschau der Seite mit Bild, Titel, Beschreibung und Website; in einem Kommentar oder einer Antwort erscheint sie auch, wenn du den Link mit der Tabulatortaste erreichst. Auf einem Touchscreen öffnet ein Tippen den Link direkt.


![Demoseite mit Überschriften, Absätzen, Aufgaben mit Kontrollkästchen und einer Ticketreferenz.](/documentation/de/page-editor.webp)

### Text formatieren und auf dem Smartphone schreiben {#editor-formatting}

Seiten, Beschreibungen, Kommentare und das Aufgabennotizbuch verwenden denselben Editor. Markiere Text oder, wie weiter unten beschrieben, ganze Blöcke, um die Auswahlleiste zu öffnen. Ihre erste Zeile zeigt den aktuellen Blocktyp: Wähle sie, um **Umwandeln in** zu öffnen und den Block zu ändern. Danach folgen **Farbe** für Text oder Hintergrund, **Fett**, **Kursiv**, **Unterstrichen**, **Durchgestrichen**, **Code**, **Link hinzufügen** (oder **Link entfernen** auf einem Link), **Inline-Gleichung**, das den markierten Text in eine Inline-Gleichung umwandelt oder zurück, **Formatierung entfernen** und **Kopieren**, das die Auswahl kopiert. Am Computer sendet eine Zeile **Numo fragen** die Passage an Numo, wie in der [Numo-Anleitung](/de/dokumentation/numo#work-with-numo) beschrieben, und auf einer Seite verankert eine Zeile **Kommentieren** einen Kommentar an der Auswahl. **Umwandeln in** markiert nur den Typ des Blocks, in dem die Auswahl liegt. In den Farblisten, hier und im Blockmenü, erscheint jede Farbe mit ihrem Namen, in dieser Farbe oder auf diesem Hintergrund geschrieben. Ein Klick außerhalb des Editors beendet die Auswahl und blendet die Leiste aus, ebenso die Wahl von **Kommentieren**. Die Tooltips zeigen die Tastenkürzel: Command+B, Command+I, Command+U, Command+Umschalt+S und Command+E unter macOS oder Strg mit denselben Tasten unter Windows/Linux. In einem Editor formatiert Command/Strg+B den Text fett; außerhalb blendet das Kürzel weiterhin die Seitenleiste ein oder aus. In einem Codeblock zeigt die Leiste nur den Blocktyp, **Farbe**, **Kopieren**, **Numo fragen** und **Kommentieren**: Eine Textfarbe ersetzt die Syntaxhervorhebung des Codes, eine Hintergrundfarbe behält sie bei, und die Standardfarbe stellt sie wieder her. Text- und Hintergrundfarben bleiben in Markdown nicht erhalten. Die Leiste folgt der markierten Passage, während die Seite scrollt, und schließt sich, sobald die Passage aus dem sichtbaren Bereich scrollt. Ein Klick auf einen Link in einem Editor öffnet ein Menü mit **Link bearbeiten**, **Link öffnen**, **Link kopieren** und zuletzt **Link entfernen**, das den Link entfernt, seinen Text aber behält; Rückgängig stellt den Link wieder her. Bei einer E-Mail-Adresse zeigt das Menü statt **Link öffnen** und **Link kopieren** die Einträge **E-Mail schreiben**, das dein Mailprogramm öffnet, und **Adresse kopieren**, das nur die Adresse kopiert.

Umschalt+Eingabetaste beginnt eine neue Zeile im selben Block. In einem Kommentar, einer Antwort oder einer Nachricht an Numo oder einen Agenten sendet die Eingabetaste; in einer Liste, einer Tabelle, einem Zitat oder einem Codeblock setzt sie stattdessen diesen Block fort. Ein langer Text, etwa die Beschreibung in einem Erstellungsformular, die Anweisungen für einen Agenten oder das Review eines Pull Requests, wird nur mit Command/Strg+Eingabetaste gesendet. Diese Kombination sendet auch überall sonst und fügt nie einen Zeilenumbruch ein. Auf einem Touchscreen fügt die Eingabetaste einen Zeilenumbruch ein, und die Schaltfläche sendet.

Um ganze Blöcke auszuwählen, ziehe von einem Block in einen anderen oder ziehe ein Auswahlrechteck von außerhalb des Textes auf: Drücke im Rand daneben oder im leeren Bereich unter der Seite und ziehe dann über die Blöcke. Jeder Block, den das Rechteck berührt, wird ausgewählt; ein Klick dort ohne Ziehen setzt den Cursor weiterhin auf diese Zeile, und Escape bricht das Rechteck ab. Jeder erreichte Block wird mit abgerundeten Ecken in der Farbe von markiertem Text hervorgehoben. Ist nur ein Block ausgewählt, öffnet sich die Auswahlleiste darüber: Ihre Aktionen (**Umwandeln in**, **Farbe**, **Fett** und die anderen Formate, **Kopieren**, **Numo fragen**, **Kommentieren**) gelten für den Block, und nach **Umwandeln in** bleibt er ausgewählt, damit eine weitere Aktion folgen kann. Sind mehrere Blöcke ausgewählt, bleibt die Leiste ausgeblendet: Öffne das Menü am Griff eines ausgewählten Blocks, das auf alle wirkt. Umschalt+Klick auf einen anderen Block oder Umschalt+Aufwärtspfeil und Umschalt+Abwärtspfeil am Rand eines Blocks erweitern die Auswahl um ganze Blöcke. Escape wählt den Block aus, in dem du schreibst, und ein weiteres Escape hebt die Auswahl auf. Command+A unter macOS oder Strg+A unter Windows/Linux markiert zuerst den Text des Blocks, in dem du bist, auch in einem Codeblock, und beim zweiten Drücken alle Blöcke. Sind Blöcke ausgewählt, wählen die Aufwärts- und die Abwärtspfeiltaste den Block darüber oder darunter, Umschalt+Aufwärtspfeil und Umschalt+Abwärtspfeil fügen Blöcke hinzu oder entfernen sie, die Rücktaste oder Entf löscht sie, Command/Strg+C kopiert sie, Command/Strg+X schneidet sie aus, und die Eingabetaste auf einem einzelnen Block setzt den Cursor an sein Ende; Tippen bewirkt nichts. Das Blockmenü wirkt auf alle ausgewählten Blöcke. Tippe in das Suchfeld des Blockmenüs, um jede seiner Aktionen zu erreichen, auch Blocktypen und Farben: Ein Eintrag aus einem Untermenü zeigt seinen Pfad, etwa **Umwandeln in** › **Überschrift 1**. Bilder, Dateien, Codeblöcke, Gleichungen, Teiler, Erwähnungen und Inline-Code zeigen dieselbe Hervorhebung, wenn sie ausgewählt sind, allein oder innerhalb einer Auswahl. Während du einen Kommentar schreibst oder bearbeitest, schließt oder verwirft Escape ihn weiterhin. Auf einem Touchscreen markiert langes Drücken weiterhin Text, und Ziehen wählt keine Blöcke aus.

In einer Aufzählung, nummerierten Liste oder Aufgabenliste ist jeder Eintrag ein Block mit eigenem Griff, der links neben seiner Liste erscheint, wenn du über den Eintrag fährst; eine Liste hat keinen eigenen Griff mehr, also wähle ihre Einträge aus, um auf alle zu wirken, denn das Menü am Griff wirkt auf den Eintrag oder auf alle ausgewählten Einträge. Das + am Griff fügt darunter einen Eintrag derselben Art ein, mit Alt/Option-Klick darüber, und öffnet dabei das `/`-Menü. Ziehen am Griff verschiebt den Eintrag oder die ausgewählten Einträge in jede Liste, die diese Art von Eintrag aufnimmt, verschachtelte Listen eingeschlossen: Ein Aufzählungspunkt kann in eine nummerierte Liste wandern, eine Aufgabe nur zwischen Aufgaben, und eine so geleerte Liste wird entfernt.

Auf dem Smartphone zeigt der Editor weder Blockgriffe noch Auswahlleiste, und ein getipptes `@` bleibt ein normales Zeichen. Solange ein Editor den Fokus hat, schwebt eine Leiste über der Tastatur, die sich beim Schließen der Tastatur ausblendet: **Sprachdiktat** (Mikrofon) schreibt, was du sagst, an die Cursorposition, als Absätze oder als Liste, nummerierte Schritte, Checkliste oder Überschrift, wenn du genau das diktierst, und im Aufgabennotizbuch diktiert es Aufgaben; **Block einfügen** (+) listet die Blöcke dieses Editors in denselben Abschnitten wie das Menü `/` auf und fügt den gewählten an der Cursorposition ein, wie `/`; **Erwähnen** (@) listet nach Typ gruppiert auf, was du erwähnen kannst, dazu die Daten, die deine Suche meint; danach folgen **Fett**, **Kursiv**, **Durchgestrichen**, **Code**, **Farbe** (ein Blatt für Text- oder Hintergrundfarbe), **Link hinzufügen**, **Ausrücken** und **Einrücken** in einer Liste, **Kommentieren** auf einer Seite sowie **Tastatur ausblenden**, das fest am rechten Ende bleibt. Ein unteres Blatt, in dem du schreibst, wächst auf die volle Bildschirmhöhe, und die Zeile, die du gerade tippst, bleibt über der Tastatur. Langes Drücken markiert Text in einem Editor, und die Leiste mit ihren Blättern funktioniert auch im Aufgabennotizbuch. Die untere Navigation wird ausgeblendet, solange ein Textfeld den Fokus hat, etwa ein Seitentitel oder ein Kommentar. Auf einem Touchscreen ist **Symbol hinzufügen** auf einer Seite immer sichtbar.

### Auf einer Seite suchen und ersetzen {#find-and-replace}

Solange eine Seite auf dem Bildschirm ist, öffnet Command+F unter macOS oder Strg+F unter Windows/Linux oben rechts im Dokument eine Suchleiste, egal wo der Cursor steht; bei einer Seite im Seitenpanel durchsucht sie diese Seite. Markierter Text wird zum Suchbegriff. Jeder Treffer wird hervorgehoben, der aktuelle stärker, und die Leiste zeigt seine Position, etwa 2 von 7. Die Eingabetaste springt zum nächsten Treffer, Umschalt+Eingabetaste zum vorherigen; ein erneutes Command/Strg+F markiert den Suchtext. **Groß-/Kleinschreibung beachten**, **Ganzes Wort** und **Regulärer Ausdruck** verfeinern die Suche; ein ungültiger Ausdruck wird gemeldet und hebt nichts hervor. Gesucht wird im Text der Seite, nicht in ihrem Titel.

Wenn du die Seite bearbeiten darfst, fügt **Ersetzen einblenden** ein Feld für den Ersatztext hinzu, mit **Ersetzen**, das den aktuellen Treffer ersetzt und zum nächsten springt, und **Alle ersetzen**. In einem regulären Ausdruck fügen `$1` bis `$9` die gefundenen Gruppen ein und `$&` den ganzen Treffer; eine einfache Suche fügt den Text genau so ein, wie du ihn getippt hast. Ein Ersetzen ist eine normale Bearbeitung: Es wird gespeichert und erreicht die anderen Bearbeitenden wie Tippen, und Command/Strg+Z macht es rückgängig, **Alle ersetzen** in einem Schritt. Escape schließt die Leiste und kehrt zum Text zurück. Das Aufgabennotizbuch hat dieselbe Leiste. Anderswo in minddy und wenn ein anderer Dialog über der Seite geöffnet ist, öffnet Command/Strg+F die Suche des Browsers.

### Speichern und Übertragbarkeit {#editor-save}

Eine Seite speichert, während du tippst: Jede Änderung erreicht den Server nach einem kurzen Moment, und die Speicheranzeige zeigt das Speichern nur an, wenn der Server länger als eine Sekunde braucht, um sie anzunehmen. Mehrere Personen können dieselbe Seite gleichzeitig bearbeiten, auch denselben Absatz oder den Titel. Die Änderungen jeder Person erscheinen bei den anderen schon beim Tippen, ebenso die Bearbeitungen, die Numo oder ein über MCP verbundener Agent an der Seite vornimmt.

Bricht die Verbindung ab, lass die Seite geöffnet. Ungespeicherte Änderungen bleiben auf der Seite und werden gesendet, sobald die Verbindung zurückkehrt; Änderungen anderer treffen gleichzeitig ein und werden mit deinen zusammengeführt. minddy öffnet eine andere Seite erst, wenn deine Änderungen gespeichert sind: Solange sie nicht gesendet werden können, bleibst du auf der Seite und minddy meldet, dass das Speichern fehlgeschlagen ist. Schließt du einen Browser-Tab mit ungespeicherten Änderungen, bittet dich der Browser vorher um Bestätigung; beim Beenden der Desktop-App gibt es keine Rückfrage, und ungespeicherte Änderungen gehen verloren. Verlierst du den Zugriff auf die Seite oder das Recht, sie zu bearbeiten, während Änderungen ungespeichert sind, macht minddy sie rückgängig und zeigt eine Meldung an. Lehnt der Server eine Änderung ab, etwa einen Titel mit mehr als 500 Zeichen oder einen Link mit einem nicht zulässigen Protokoll, macht minddy diese Änderung rückgängig und zeigt eine Meldung an. Der Seitenverlauf hilft, früher gespeicherte Versionen zu prüfen.

Markdown-Exporte und Seitenzugriffe durch Agenten erhalten Symbole und Farben von Hinweisblöcken in der unterstützten Darstellung. Auch ein in der Größe angepasstes Bild behält seine Breite, die als Bildtitel geschrieben wird (`![alt](src "width=60%")`), sodass Änderungen durch Numo, MCP-Agenten oder das Aufgabennotizbuch sie nicht zurücksetzen. Ein Video ist ein Link mit dem Titel `video`, allein in seiner Zeile: `[demo.mov](src "video")`. Agenten lesen eine Seitenerwähnung als `[@Title](mention:page/<id>)` und können sie mit oder ohne Titel schreiben: minddy speichert `[@](mention:page/<id>)` und zeigt allen Lesenden den aktuellen Titel der Seite; die ältere Form `[[page:<id>]]` wird weiterhin akzeptiert und als dieselbe Erwähnung gelesen, auch innerhalb einer Zeile. Gleichungen werden als LaTeX übertragen: `$E = mc^2$` innerhalb einer Zeile und ein Block zwischen zwei Zeilen `$$`. Ein Betrag wie `$5` bleibt Text. Ein Mermaid-Diagramm bleibt in Markdown ein Codeblock `mermaid`. Markdown aus einer anderen App oder von einem Agenten kann Formen enthalten, die minddy nicht hat; sie werden als die nächstliegende gelesen. Überschriften der Ebenen 4 bis 6 werden zu **Überschrift 3**, eine nummerierte Liste mit Aufgaben wird zur **Aufgabenliste** ohne Nummern, und die YAML-Eigenschaften am Anfang einer Notiz werden zu einem Codeblock `yaml`. LaTeX zwischen `\(` und `\)` ist eine Gleichung im Text, zwischen einer Zeile `\[` und einer Zeile `\]` ein Block. `<sup>` und `<sub>` erscheinen hoch- und tiefgestellt. Ein Zitat, dessen erste Zeile wie in Obsidian und GitHub mit einem Typ wie `[!warning]` beginnt, wird zu einem **Hinweis**: Der Typ bestimmt das Emoji, und ein Titel nach dem Typ wird zum ersten Absatz in Fettschrift. Exportformate unterscheiden sich in Wiedergabetreue und Anhangsbehandlung. Prüfe das entstandene Dokument, bevor du eine Originalquelle ersetzt. Verwende Codeblöcke für wörtliche Befehle und bewahre Voraussetzungen und Warnungen im umgebenden Text. Eine Tabelle ist eine Markdown-Tabelle; haben ihre Spalten eigene Breiten, stehen sie in Pixeln in einem Kommentar in der Zeile darüber (`<!-- column widths: 160, 240 -->`). Behalte diese Zeile, wenn du die Tabelle anderswo bearbeitest.

## Eine Seite besprechen und Konflikte lösen {#page-comments-and-collaboration}

Öffne eine Projektseite und ihre Kommentarfunktionen. Wähle passende Inhalte aus, wenn du einen verankerten Kommentar erstellst, erkläre die Frage oder Änderung und erwähne bei Bedarf ein Projektmitglied. Ein Leser kann kommentieren, wenn der Eigentümer **Darf kommentieren** für ihn aktiviert hat. Antworte im Verlauf, damit die Entscheidung bei ihrem Kontext bleibt. Ist die Frage eines Verlaufs geklärt, wähle **Als gelöst markieren** neben seinem Antwortfeld oder im Menü **Kommentaraktionen** eines seiner Kommentare, das sich auch mit einem Rechtsklick auf den Kommentar öffnet: Der Verlauf verschwindet von der Seite und bleibt in der Aktivität der Seite, mit **Gelöst** gekennzeichnet; **Erneut öffnen** holt ihn dort zurück. Jeder, der kommentieren darf, kann einen Verlauf als gelöst markieren oder erneut öffnen. Numo kann beides, wenn du ihn darum bittest, mit deinem Recht zu kommentieren: Er antwortet im Verlauf unter seinem eigenen Namen und markiert ihn als gelöst, sobald die Frage geklärt ist. Wenn du den ersten Kommentar eines Verlaufs löschst, werden auch seine Antworten gelöscht. Am Computer öffnet sich der Verlauf eines Blocks in einem Popover unter der Passage, um die es geht, und du kannst die Seite darum herum weiter lesen und bearbeiten. Auf dem Smartphone öffnet er sich in einem unteren Blatt, das auch die zitierte Passage zeigt. Lässt das Fenster rechts neben dem Text genug Platz, erscheinen offene Verläufe dort als Karten neben ihren Blöcken und ersetzen die Abzeichen: Klicke auf eine Karte oder ihre Passage, um sie zu öffnen und zu antworten. Die Schaltfläche **Kommentare** in der Kopfzeile der Seite hat dann ein Menü: **Kommentare neben dem Text anzeigen** schaltet die Karten aus oder wieder ein, für alle Seiten in diesem Browser. Ohne die Karten kehren die Abzeichen zurück. Zeigst du auf eine kommentierte Passage, wird ihre Karte hervorgehoben. Eine kommentierte Passage ist auf der Seite unterstrichen und gelb hinterlegt, stärker, solange ihr Verlauf geöffnet ist oder der Mauszeiger auf ihrer Karte steht. Ein Kommentar zu einem ganzen Block markiert seinen gesamten Text, und ein Block ohne Text, etwa eine Trennlinie, ein Bild oder eine Gleichung, erhält einen gelben Rahmen. Klicke auf die Passage oder auf das Kommentar-Abzeichen des Blocks, um den Verlauf zu öffnen; klicke erneut auf das Abzeichen, drücke Escape oder klicke an eine andere Stelle, um ihn zu schließen. Ein Verlauf mit Text, den du noch nicht gesendet hast, bleibt geöffnet, wenn du an eine andere Stelle klickst. Um einen Kommentar zu schreiben, wähle **Kommentieren** in der Auswahlleiste oder im Blockmenü: Das Feld öffnet sich unter der ausgewählten Passage, die hervorgehoben bleibt, während du schreibst. Am Computer zeigt ein Block ohne Kommentare beim Darüberfahren rechts eine Schaltfläche **Diesen Block kommentieren** auf Höhe des Blockgriffs; ein kommentierter Block zeigt dort stattdessen sein Kommentar-Abzeichen. In einer Liste hat jede Aufgabe und jeder Aufzählungspunkt eine eigene Schaltfläche, so wie einen eigenen Griff: Der Kommentar zitiert diese Zeile, und der Eintrag **Kommentieren** im Blockmenü tut dasselbe. Fährst du mit dem Zeiger über diese Schaltfläche, wird ihr Block wie eine Auswahl hervorgehoben. Auf dem Smartphone erscheint diese Schaltfläche nicht.

Anwesenheitsavatare zeigen Personen, die die Seite ansehen. Während jemand bearbeitet, erscheinen sein Cursor und seine Auswahl im Inhalt und im Titel, in einer eigenen Farbe und mit seinem Namen beschriftet. Der Cursor eines Lesers wird nicht angezeigt. Ein Cursor zeigt, wo jemand arbeitet, nicht dass sein Text gespeichert ist: Die Speicheranzeige spiegelt nur deine eigenen Änderungen wider.


![Seitenaktivität ohne bisherige Einträge und ein leeres Kommentarfeld.](/documentation/de/page-comments.webp)

### Einen Speicherkonflikt lösen {#page-conflict}

Gleichzeitige Bearbeitungen werden automatisch Zeichen für Zeichen zusammengeführt, auch innerhalb desselben Absatzes. Ein Konflikthinweis kann dennoch erscheinen, wenn minddy die Seite neu laden muss, während du ungespeicherte Änderungen hast: nach einem Verbindungsabbruch, während dessen viele Änderungen vorgenommen wurden, oder nach einer Änderung ohne Live-Bearbeitung, etwa einem Import in eine Datenbank. Haben deine Änderungen und die neu geladene Version denselben Block auf der obersten Dokumentebene verändert, behält das Dokument die neu geladene Fassung dieses Blocks und der Hinweis bietet deine zur Prüfung an.

Vergleiche den genannten Block mit dem aktuellen Dokument. Wähle die Aktion zum Wiederherstellen deiner Fassung nur dann, wenn du diesen Block wirklich durch deine Version ersetzen möchtest. War deine kollidierende Aktion eine Löschung, wendet die Aktion zum erneuten Löschen sie ausdrücklich an. Das Verwerfen des Hinweises behält das übernommene Dokument bei und schließt die Warnung; es stellt deine Fassung nicht wieder her. Sichere gewünschten Text vor dem Schließen und prüfe gespeicherte Versionen im Verlauf, wenn du mehr wiederherstellen musst. Diese Entscheidungen betreffen den bezeichneten Block, statt ungeprüft die ganze Seite zu ersetzen.

Ein fehlender Kommentaranker kann durch Dokumentänderungen entstehen. Lies die Diskussion vor dem Verschieben oder Löschen des referenzierten Blocks. Kommentare und Aktivität bleiben projektintern, mit einer Ausnahme: Ein passwortgeschützter Freigabelink mit **Darf kommentieren** oder **Darf bearbeiten** lässt seine Gäste Kommentare lesen und schreiben. Gäste sehen nie die Aktivität oder die Versionen der Seite ([was Gäste tun können](#page-guests)). Öffne den geteilten Link, um zu sehen, was ein Besucher tatsächlich erhält.

## Seitendateien anhängen und abrufen {#page-files}

Öffne die Seite als Projektmitglied und verwende die Anhangs- oder Uploadfunktionen. Wähle eine nicht leere Datei innerhalb der Grenze von 20 MB je Datei. Die Speicherquote deines Kontos oder deiner Instanz kann zusätzlich begrenzen. Bewahre das Original auf, bis das Hochladen erfolgreich ist.

Bilder lassen sich als Bildblöcke einfügen, MP4-, WebM- und QuickTime-Videos (`.mov`) als Videoblöcke, andere Dokumente als Dateiblöcke anhängen. Ein Videoblock wird direkt auf der Seite mit den Steuerelementen des Browsers abgespielt und startet nie von selbst; kann der Browser die Datei nicht abspielen, zeigt der Block stattdessen ihren Namen und **Herunterladen**. Der Server ermittelt den gespeicherten Medientyp aus den Dateibytes, statt dem Dateinamen oder der Browserangabe zu vertrauen. Eine akzeptierte Datei hat nicht zwingend eine Vorschau innerhalb der Seite. Lade sie herunter, wenn keine Vorschau verfügbar ist.

Klicke im Projekteditor auf ein Bild oder den Namen eines unterstützten Dateiblocks. Es öffnet sich derselbe fensterfüllende Betrachter wie für Ticketanhänge. Markdown (`.md`), Klartext (`.txt`, `.text`, `.log`), Code-, Daten- und Konfigurationsdateien (etwa `.ts`, `.sql`, `.yaml`, `.jsonl`), Kalender und Kontakte (`.ics`, `.vcf`), CSV, TSV, PDF sowie unterstützte Audio- und Videoformate werden in eigenen Bereichen angezeigt. Mit Schließen oder Escape kehrst du zur Seite zurück. Enthält der Text mehrere Bilder, wechselst du mit Vorherige Datei und Nächste Datei neben Schließen oder mit den Pfeiltasten links und rechts von einem Bild zum nächsten, ohne den Betrachter zu schließen; bei Bildern in Beschreibungen und Kommentaren geht es genauso. Das Menü Dateiaktionen (`…`) bietet Herunterladen. Auf einer bearbeitbaren Seite bietet ein Dateiblock außerdem Umbenennen, das den auf der Seite angezeigten Namen ändert, und Bilder wie Dateien bieten Entfernen: Nach einer Bestätigung wird der Block aus dem Dokument entfernt, und du kannst das im Editor rückgängig machen. Der Dateiblock behält außerdem seine direkte Schaltfläche Herunterladen. Nicht unterstützte Formate, externe Dateilinks und Dateiblöcke auf geteilten Seiten behalten ihr Download-Verhalten. Bilder auf geteilten Seiten verwenden den Betrachter ohne Entfernen-Aktion.

![Fensterfüllender CSV-Betrachter mit Beispielaufgaben, großer Schaltfläche Schließen und dem Menü Dateiaktionen mit Herunterladen, Umbenennen und Entfernen.](/documentation/de/file-preview.webp)

Prüfe, ob die Datei auf der Seite erscheint, und öffne sie oder lade sie herunter. Die Dateidaten liegen in Storage; Seiten- und Dateimetadaten bestimmen den Zugriff. Ein erfolgreiches Speichern der Seite beweist allein nicht, dass die Dateidaten verfügbar sind.

### Geteilte Dateien und Fehler {#file-access}

Eine auf einer geteilten Seite referenzierte Datei kann deren Besuchern zugänglich gemacht werden. Dateien von Seiten außerhalb des geteilten Zweigs werden nicht allein durch einen Verweis auf einer anderen Seite verfügbar. Prüfe vor der Freigabe die enthaltene Seite und ihre Unterseiten.

Schlägt Hochladen fehl, prüfe Größe, Speicherquote und Fehlermeldung. Bei Selbsthosting sollte der Betreiber außerdem Storage-Konfiguration und Richtlinien prüfen. Fehlt eine Datei nach einer Wiederherstellung, stelle die passenden Storage-Dateidaten und Metadaten wieder her; eine reine Datenbankwiederherstellung kann die Datei nicht rekonstruieren. Die Datei-URLs einer geteilten Seite werden beim Rendern der Seite für bis zu 24 Stunden signiert. Der Widerruf einer Freigabe beendet neue autorisierte Seitenbesuche, macht aber bereits ausgegebene Datei-URLs nicht sofort ungültig. Sie können bis zu ihrem Ablauf weiterhin nutzbar sein. Bereits heruntergeladene Kopien lassen sich nicht zurückholen.


![Demoseite mit einem unvollständigen Upload und einer gespeicherten Datei von 67 Byte mit Downloadfunktion.](/documentation/de/page-file-states.webp)

## Eine Seitenversion prüfen und wiederherstellen {#page-history}

Öffne die Speicher- oder Verlaufsanzeige der Seite, um Versionen anzusehen, oder ihre Kommentar- beziehungsweise Aktivitätsfunktion, um Aktionen zu prüfen. Die Tabs beantworten verschiedene Fragen: Eine gespeicherte Version ist ein Dokumentzustand; Aktivität kann Umbenennungen, Löschungen oder Wiederherstellungen ohne dieselbe Inhaltsaufnahme enthalten.

Wähle eine Version zur Vorschau vor der Wiederherstellung. Der Verlauf zeigt Autoren und Agentenaktivität. Vergleiche den Inhalt daher mit der Änderung, die du rückgängig machen möchtest. Die Oberfläche nennt ein Verlaufsfenster von 30 Tagen; betrachte den Verlauf nicht als dauerhafte externe Sicherung. Eine Änderung durch den Gast eines Freigabelinks trägt dessen Namen mit dem Zusatz „(Gast)“.

### Wiederherstellen und prüfen {#restore-page-version}

Stelle als berechtigtes Projektmitglied die gewählte Version erst wieder her, nachdem du den aktuellen Inhalt geprüft hast, den sie ersetzen wird. Der Zustand vor der Wiederherstellung geht selbst in den Verlauf ein und kann später wiederhergestellt werden, solange er aufbewahrt wird.

Öffne oder aktualisiere nach der Wiederherstellung den Seiteneditor und prüfe den tatsächlichen Inhalt. Ein zuvor offener Editor hält eine veraltete Version und darf den wiederhergestellten Zustand nicht blind überschreiben. Seitenversionen sind keine vollständigen Instanzsicherungen: Dateidaten von Anhängen, gelöschte Dateien oder verbundene Objekte können eigene Lebenszyklen haben. Verwende die Datei- und Betreiber-Wiederherstellungsanleitungen, wenn Informationen außerhalb des gespeicherten Dokumentinhalts fehlen.


![Versionen-Tab mit aufgeklapptem früherem Zustand, Autor, Wiederherstellen und Hinweis auf 30 Tage Aufbewahrung.](/documentation/de/page-history-preview.webp)

## Eine Seite teilen und ihren Link widerrufen {#publish-a-page}

Prüfe zuerst Inhalte und Anhänge der Projektseite. Wähle dann als Eigentümer oder Mitglied **Teilen** in der Kopfzeile der Seite, öffne im Seitenpanel den Tab, der den Namen der Seite trägt, und wähle **Seite teilen**, oder wähle **Teilen…** im Menü der Seite. Ein Link braucht kein Konto und öffnet nur diese Seite und die Unterseiten, die du einschließt; der Tab, der den Namen des Projekts trägt, lädt dagegen Personen in das ganze Projekt ein, wie unter [Teilen-Panel des Projekts](/docs/projects#share-panel) beschrieben. Im Panel eines Lesers fehlt der zweite Tab. Hat die Seite noch keinen Link, stellt ein Assistent pro Schritt eine Frage:

1. **Wer kann den Link öffnen?** Wähle **Passwort** oder **Jeder mit dem Link**.
2. **Was können sie tun?** Wähle **Darf lesen** oder **Darf bearbeiten**. Bei **Darf lesen** kannst du **Darf kommentieren** einschalten, damit Besucher auch kommentieren können.
3. **Wähle ein Passwort**: Gib mindestens acht Zeichen ein.
4. **Was zeigt der Link?** Aktiviere **Unterseiten einschließen**, um auch die Seiten unter dieser Seite zu teilen; der Schritt nennt ihre Anzahl. Ohne das Häkchen bleiben ihre Inhalte außerhalb des Links.
5. **Der Link ist bereit** zeigt den /p/-Link mit **Link kopieren**; **Öffnen** steht im Menü neben der Schaltfläche. Auf einem Gerät mit einem Teilen-Menü des Systems heißt die Schaltfläche **Teilen** und sendet den Link darüber, und **Link kopieren** steht dann neben **Öffnen** im Menü. Wähle anschließend **Schließen**.

Ein Link für **Jeder mit dem Link** ist immer schreibgeschützt und überspringt deshalb die Schritte 2 und 3. Schritt 4 erscheint nur, wenn die Seite Unterseiten hat. Bei einer Datenbank gibt es diesen Schritt nicht, weil ihre Einträge immer mit ihr geteilt werden. Die Schaltfläche der letzten Frage heißt **Seite teilen**: Vorher wird nichts geteilt, und wer den Assistenten früher schließt, teilt nichts.

Sobald der Link existiert, öffnen **Seite teilen** in diesem Tab und **Teilen…** stattdessen die Einstellungen des Links, in einem Fenster mit zwei Bereichen. Der linke Bereich enthält die Einstellungen: wer den Link öffnen kann, **Zugriff** mit **Darf kommentieren** unter **Darf lesen**, das Passwort und **Unterseiten einschließen** mit der Anzahl. Nichts wird übernommen, bevor du **Speichern und schließen** wählst; schließt du das Fenster auf andere Weise, mit Escape oder einem Klick außerhalb, bleibt der Link, wie er war. Der rechte Bereich zeigt den Link mit derselben Schaltfläche **Link kopieren** oder **Teilen** wie im Assistenten und darunter die **Gäste** des Links.

Solange das Kollaborations-Board des Projekts aktiviert ist, gibt **Auf dem Kollaborations-Board anzeigen** dem Link einen Tab auf dem Board. Der Schalter steht im letzten Schritt des Assistenten und in den Link-Einstellungen. [Seiten, Datenbanken und Ansichten zum Kollaborations-Board hinzufügen](/docs/feedback#feedback-pages-and-views) beschreibt, was Besucher sehen.

Öffne den Link in einer gesonderten Browsersitzung ohne dein Konto. Prüfe ein aktiviertes Passwort, Seiteninhalt, vorgesehene Unterseiten und Dateidownloads. Eine Erwähnung einer Seite aus dem geteilten Satz zeigt ihren Titel und öffnet sie unter demselben Link; eine Erwähnung jeder anderen Seite zeigt **Nicht verfügbar** und lässt sich nicht öffnen. So prüfst du, was ein Besucher erhält, statt deiner weitergehenden Mitgliedsrechte. Erlaubt der Link Kommentare oder Bearbeitungen, gib außerdem einen Namen ein und probiere einen Kommentar oder eine Bearbeitung aus.

![Dialog „Seite teilen“ mit ausgewähltem Privat und Alternativen für Passwort oder Link.](/documentation/de/page-publish.webp)

### Besucher kommentieren oder bearbeiten lassen {#page-guests}

Besucher brauchen nie ein minddy-Konto. Zum Lesen benötigen sie den Link und, wenn er geschützt ist, sein Passwort. Bei einem Link mit **Darf kommentieren** oder **Darf bearbeiten** fragt eine Leiste über der Seite einmal nach einem Namen, nach dem Passwort: **Gib deinen Namen an, um zu kommentieren.** oder **Gib deinen Namen an, um zu kommentieren und zu bearbeiten.** Der Besucher gibt einen Namen mit höchstens 60 Zeichen ein und wählt **Weiter**; bis dahin liest er nur. Was ein Gast schreibt, wird in Kommentaren, Aktivität und Versionen mit diesem Namen und dem Zusatz „(Gast)“ gekennzeichnet. Ein Link nimmt bis zu 200 Gäste auf.

Ein Gast erreicht die geteilte Seite und, wenn **Unterseiten einschließen** aktiviert ist, die Seiten darunter. Die Seitenleiste des Projekts, seine Tickets, Ziele und anderen Seiten sieht er nicht. Von den Projektmitgliedern sieht er nur Namen und Avatare, nie E-Mail-Adressen oder Rollen: bei Kommentaren, Bearbeitungen, Erwähnungen und in **Personen**-Spalten. Die Kopfzeile einer geteilten Seite zeigt das Symbol des Projekts, wenn es eines hat. Gäste sind keine Projektmitglieder und zählen nicht zum Limit des Plans für Gäste pro Projekt.

| Zugriff | Was der Besucher tun kann |
| --- | --- |
| **Darf lesen** | Die Seite, die mit ihr geteilten Unterseiten und deren Dateien lesen. |
| **Darf kommentieren** | Zusätzlich: Kommentare lesen und schreiben, ein Projektmitglied erwähnen, eigene Kommentare bearbeiten oder löschen und einen Verlauf als gelöst markieren. |
| **Darf bearbeiten** | Zusätzlich: Titel, Inhalt und Symbol bearbeiten und Dateien hochladen. Wenn Unterseiten eingeschlossen sind: Unterseiten hinzufügen und Seiten unterhalb der geteilten Seite in den Papierkorb verschieben. |

Kein Gast kann Numo oder die Suche verwenden, eine Seite exportieren, duplizieren, zu den Favoriten hinzufügen oder teilen, eine Seite aus dem Papierkorb wiederherstellen oder die geteilte Seite selbst in den Papierkorb verschieben. Ein Gast sieht unabhängig von der Zugriffsstufe nie den Versionsverlauf der Seite oder ihre Aktivität und kann keine Version wiederherstellen: Sein Panel zeigt nur die Kommentare, bei Seiten wie bei Datenbanken. In einer geteilten Datenbank bearbeitet ein Gast mit einem Link auf **Darf bearbeiten** Zellwerte, Einträge und Spalten wie auf einer Seite; bei **Darf lesen** oder **Darf kommentieren** bleibt die Tabelle schreibgeschützt ([was der Schreibschutz erlaubt](/de/dokumentation/databases#entry-actions)).

Auf einer geteilten Seite führt das Erwähnungsmenü die Gäste des Links unter den Personen auf, neben den Projektmitgliedern, jeweils als „Name (Gast)“. Ein Mitglied, das die Seite bearbeitet oder kommentiert, sieht dort die Gäste der Seitenlinks des Projekts. Ein Gast sieht die Mitglieder, die anderen Gäste seines eigenen Links und die Seiten des geteilten Zweigs. Wird ein Gast erwähnt, erscheint sein Name im Text, aber es wird keine Benachrichtigung gesendet, weil ein Gast weder Konto noch Posteingang hat. Erwähnt ein Gast ein Mitglied in einem Kommentar, wird dieses Mitglied benachrichtigt; dessen Posteingang und Push-Benachrichtigung nennen den Gast als „Name (Gast)“. Ein Gast, der bearbeitet, sieht die Cursor und Auswahlen der Mitglieder und anderen Gäste, die dieselbe Seite bearbeiten, und sie sehen seine, mit seinem Namen beschriftet. Die geöffnete Seite eines Gasts folgt den Änderungen anderer innerhalb von etwa zwei Sekunden.

Der rechte Bereich der Link-Einstellungen listet seine **Gäste** auf: alle, die dem Link mit einem Namen beigetreten sind, mit ihrer letzten Aktivität, die neueste zuerst. Die Liste ist ein Verlauf. Sie behält die Gäste, deren Sitzung beendet ist, auch nach einer Änderung des Passworts oder des Zugriffs. Bei einem Link, der nie Kommentare oder Bearbeitungen erlaubt hat, listet sie niemanden auf, weil Lesende keinen Namen eingeben. Ein Gast, dessen Sitzung noch funktioniert, hat die Schaltfläche **Entfernen**. **Entfernen** fragt nach einer Bestätigung und beendet dann die Sitzung dieses Gasts. Wer das Passwort noch kennt, kann wieder beitreten; ändere es, um das zu verhindern. Wenn du das Passwort oder den Zugriff änderst, werden alle Gäste abgemeldet: Sie geben das Passwort und ihren Namen erneut ein. Eine Gastsitzung, die 30 Tage ungenutzt bleibt, endet von selbst. Der Projekteigentümer verfolgt alle Links des Projekts und ihre Besuche im [Tab **Teilen**](/docs/projects#shared-items) der Projekteinstellungen.

### Widerrufen und prüfen {#revoke-page}

Kehre zu den Einstellungen des Links zurück, wähle unten im linken Bereich **Freigabe beenden** und bestätige: Der alte Link funktioniert nicht mehr, das Fenster schließt sich, und erneutes Teilen beginnt wieder mit dem Assistenten und erzeugt einen neuen Link. Öffne nach erfolgreichem Widerruf den alten Link anonym und prüfe die Zugriffsverweigerung. Bereits empfangene Kopien oder Bildschirmaufnahmen lassen sich nicht zurückholen. Dateidownload-URLs, die eine geteilte Seite bereits ausgegeben hat, werden für bis zu 24 Stunden signiert. Ein Widerruf verhindert neue Seitenbesuche, doch diese schon ausgegebenen Datei-URLs können bis zu ihrem Ablauf gültig bleiben.

Das Beenden der Freigabe beendet auch die Sitzungen der Gäste des Links. Der Projekteigentümer kann einen Link stoppen, ohne dessen Seite zu öffnen: In den Projekteinstellungen bietet der [Tab **Teilen**](/docs/projects#shared-items) im Menü **Weitere Aktionen** jeder Zeile **Link deaktivieren** an.

Benutzerseitenlinks bleiben auf `noindex` und sind von der indexierten offiziellen Anleitung getrennt. Noindex ist eine Auffindbarkeitsregel, kein Zugriffspasswort. Ist eine Unterseite oder Datei unerwartet lesbar, widerrufe zuerst, prüfe den geteilten Zweig und teste erneut, bevor du einen korrigierten Link weiterleitest. Dateien nicht geteilter Seiten erhalten durch einen internen Verweis keinen Zugriff.

## Eine Seite exportieren oder drucken {#import-export-and-print-pages}

Öffne das Dokumentmenü der Seite und wähle Exportieren. Wähle Markdown für eine Seite (.md) oder einen Zweig (.zip), PDF für die Druckansicht oder, wenn die Seite eine Datenbank ist, ihr Archiv (.zip) oder ihre Tabelle als CSV (.csv). Prüfe vor dem Bestätigen den angebotenen Umfang: Eine einzelne Seite, ihr Zweig und ein Datenbankarchiv enthalten unterschiedliche Inhalte.

Öffne den Export und prüfe die Überschriften, Hinweisblöcke, Links und Anhänge, die die Leser benötigen. Im Export zeigen Erwähnungen die aktuellen Seitentitel, und Erwähnungen von Seiten, die im Export enthalten sind, werden zu relativen Links. Die PDF-Aktion öffnet eine lesbare Druckansicht ohne die gesamte Anwendungsnavigation. Verwende die Druckfunktionen deines Browsers zum Drucken oder Speichern als PDF. Im Dokumentmenü gibt es keine allgemeine Importaktion. Unterstützte Importe starten von einer leeren Datenbank aus, wie im Leitfaden zum Datenbankimport beschrieben.


![Exportmenü des Dokuments mit Markdown (.md) und Drucken / PDF.](/documentation/de/page-export.webp)

### Datenbankarchive und Grenzen {#export-fidelity}

Ein Datenbankarchiv (.zip) enthält den zugehörigen Zweig: Markdown und CSV, das genaue Schema und die Optionsfarben, Werte, Inhalte, Zeitstempel, verschachtelte Seiten und die Dateiinhalte. Importiere es in eine neue, leere Datenbank, um diese Struktur wiederherzustellen. Gespeicherte Datenbankansichten gehören nicht zum Archiv: Lege sie nach dem Import neu an. Beim Duplizieren einer Datenbank bleiben ihre Ansichten erhalten.

CSV (.csv) lädt nur die Tabelle der Datenbank herunter: eine Kopfzeile mit der Namensspalte und jeder Eigenschaft, dann eine Zeile pro Eintrag, in der Reihenfolge der Datenbank. Die Zellen enthalten einfache Werte: Personen mit ihrem Namen, Optionen mit ihrer Bezeichnung. Die Datei berücksichtigt weder Filter noch Sortierung der angezeigten Ansicht und enthält weder Eintragsinhalte noch Dateien oder das Schema. Beginnt eine Zelle mit `=`, `+`, `-` oder `@`, wird ihr ein Apostroph vorangestellt, damit eine Tabellenkalkulation sie nicht als Formel ausführt. Um eine Datenbank in ein anderes Projekt zu übertragen, exportiere stattdessen das Archiv.

Ein Export überträgt keine Passwörter, Zugangsdaten von Kontoanbietern oder Abonnements. Zum Übertragen deiner Arbeit zwischen Instanzen verwende den Leitfaden zum Kontodatentransfer. Kann ein importiertes Format einen Block oder eine externe Eigenschaft nicht erhalten, prüfe das Ergebnis, bevor du es als Ersatz verwendest. Lösche das Original nicht allein deshalb, weil eine Datei heruntergeladen wurde.


## Routinen für neue Einträge {#entry-routines}

Der Projekteigentümer kann diese Datenbank in [Routinen](/docs/scheduled-routines#conditions) als Auslöser wählen. Bedingungen verwenden die typisierten Eigenschaften des Eintrags. Ein leerer Eintrag kann bis zum Ausfüllen seiner Eigenschaften warten. Erstellung, Duplizierung, Datenbankimport und erlaubtes Verschieben in die Datenbank gelten als Eingänge; Wiederherstellung nicht. Bei Entfernung einer referenzierten Eigenschaft oder Änderung ihres Typs muss der Routinenfilter korrigiert werden.
