---
{
  "id": "pages",
  "locale": "it",
  "title": "Pagine",
  "shareHighlights": [
    {
      "text": "Pagine",
      "tone": "sky",
      "icon": "file"
    }
  ],
  "summary": "Organizza e modifica le pagine, gestisci discussioni, file e cronologia, condividi o esporta documenti e importa archivi di database in un database vuoto.",
  "topic": "Pagine e database",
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
  "revision": 49,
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
    "revision": 49,
    "fact": "agent:claude-code (MIN-1425: equations drawn in published comments, messages and answers; checked against components/markdown-math.tsx, components/markdown.tsx, components/assistant/chat-message.tsx and components/ai-elements/message.tsx; covered by unit tests and a browser check; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1422: Mermaid code blocks shown as diagrams; checked against components/mermaid-diagram.tsx, components/code-block-surface.tsx and lib/mermaid-render.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1420: quotes that start with [!type] read as callouts; checked against components/pages/blocks/callout.ts and lib/pages-callout-paste.ts; covered by unit tests and a browser check in a page, an issue description and the notebook; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1421: headings 4 to 6, numbered task lists, superscript and subscript, LaTeX delimiters and YAML headers read from Markdown; checked against components/pages/blocks/heading.ts, components/scratchpad/task-markdown.ts, components/pages/script-marks.ts, components/pages/blocks/math.ts and components/pages/front-matter.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1298: log, code, data, configuration, calendar and contact files open in the plain text reader, TSV as a table; checked against lib/attachment-preview.ts, lib/server/csv-preview.ts and components/file-viewer.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: the save indicator waits before it shows; checked against components/pages/page-view.tsx and lib/use-lasting-flag.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: Enter sends a message or a comment and continues a list, table, quote or code block, long texts need Command/Ctrl+Enter, a touch screen breaks the line; checked against lib/keyboard/send-shortcut.ts, lib/keyboard/use-send-shortcut.ts and components/editor/document-editor.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry, whose settings are confirmed before the page is saved; checked against components/agent/build-actions.tsx and components/agent/use-code-agent-launcher.ts; covered by unit tests; no figure shows it); agent:claude-code (UI & UX refinements: Command/Ctrl with an arrow jumps between the sections of the / and @ menus; checked against lib/suggestion-menu.ts, components/pages/page-slash-command.tsx and components/markdown-mention.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1260: tables in the shared editor, checked against components/pages/blocks/table.ts, components/pages/table-editing.ts, components/pages/table-html.ts, components/editor/table-controls.tsx, components/pages/table-commands.ts, components/pages/table-to-database.ts, lib/database-import/from-table.ts and messages/it.json, and in component tests; rest of the article unchanged; no figure affected); agent:claude-code (December UI refinements: the preview of an external link also opens in editors, on hover only, checked against components/editor/link-preview.tsx and in the issue form; figure page-file-states recaptured: file blocks are gray cards without a border, shown with response-only demonstration files on the Aurora demo; checked against components/pages/blocks/file-view.tsx; text unchanged); agent:claude-code (MIN-1245: Previous file and Next file between the images of one text in the reader opened from an image block, checked against components/pages/blocks/image-view.tsx, components/image-viewer.tsx and messages/it.json; rest of the article unchanged; no figure affected); agent:claude-code (agent image icons: it text updated from the English revision 35: the icon paragraph now says Numo and MCP agents can use an image they uploaded to the project or found in one of its texts, copied into a file of the page and reduced like an uploaded image, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/page-icon-upload.ts, lib/server/document-images.ts, lib/server/assistant/tools/pages.ts, lib/server/mcp/page-tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: it text updated from en revision 34 with the same changes; facts as reviewed in en: #page-editor adds a page task's ⋯ and right-click menu with its **Agent** submenu (offered to launch the code agent only when the person can write to the page's project, pending changes saved first, **Could not save the page.** on failure), Shift+A and Shift+P on a hovered task, and the block menu's **Agent** submenu for one top-level heading, its section running to the next heading of the same or a higher level, checked against components/scratchpad/task-item-view.tsx, components/pages/page-task-surface.tsx, components/pages/block-menu.tsx, components/pages/block-actions.ts (selectedSectionRange, takeSelectedSection) and messages/en.json; the icon paragraph adds that Numo and MCP agents set an emoji, a drawing or a site's favicon, the page keeping its icon when the site has none, and cannot send an image file, checked against lib/server/page-tools.ts, lib/server/assistant/tools/pages.ts, lib/server/mcp/page-tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure recaptured, none shows these menus; quoted labels taken from messages/it.json); agent:claude-code (link preview cards: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1153: the page and database icon picker with its Emoji, Icon and Upload tabs, the icon search, image upload and site icon import, the 256-pixel reduction, Remove, where the icon shows and what a Markdown export keeps, checked against components/pages/page-icon-picker.tsx, components/pages/page-icon-grid.tsx, components/page-icon.tsx, lib/page-icon.ts, lib/server/page-icon-upload.ts, lib/pages-markdown.ts and messages/en.json, with their unit tests; not exercised in a browser; no figure shows the picker, existing figures kept); agent:claude-code (MIN-1152 list item comments: translation of the English revision; facts as reviewed in en); agent:claude-code (favorites order: translation of the English revision; facts as reviewed in en); agent:claude-code (email links in editors: the link menu of a mailto link shows Send an email and Copy address, which copies the address without the mailto: scheme, checked against components/markdown-link-menu.tsx, lib/markdown-link.ts, lib/markdown-link.test.ts and messages/*.json; not exercised in a browser; no figure shows the link menu, existing figures kept); agent:claude-code (MIN-1079: export section and database export limits extended with the CSV (.csv) table of a database, its columns, row order, plain values, formula apostrophe and what it leaves out, checked against lib/server/database-export.ts, lib/server/pages-export.ts and their tests, components/pages/page-document-actions.tsx and messages/*.json; exercised in a browser on a local candidate against the preview database; the export menu figure shows a plain page and is unaffected; no screenshot recaptured); agent:claude-code (MIN-1089: header Share now opens the project share panel; link sharing moved to the panel's second tab, named after the page, reached through Share page; the Share… menu entry is unchanged; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/it.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the link to /docs/projects#share-panel relies on the section added to the projects article by the same change; figure publish-a-page-steps (page-publish.png) still shows the unchanged Share page dialog, not recaptured); agent:claude-code (MIN-1065 second follow-up: corrects two statements of the earlier pass; a guest on a Can edit link editing a shared database, and the link's guests listed among the people of the mention menu for members and guests and mentioned without a notification, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/it.json; no figure affected); agent:claude-code (MIN-1065 follow-up: the Share…, Share page and Stop sharing labels of the page sharing dialog, formerly Publish…, Publish page and Unpublish, checked against messages/it.json; what a guest sees (comments only, never the activity or the versions), member names and avatars, the guest mention menu, the guest's name in notifications, live cursors and the project icon in the shared header written from the ticket's change description, with the two-second catch-up checked against lib/use-page-collaboration.ts; not exercised in a browser for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) still shows the former dialog title and needs recapturing, and its alt text now names the Share page dialog); agent:claude-code (MIN-1065: access levels of a publication link, share guests, the guest list of the publication dialog, the always-included entries of a published database and the pointer to the Shared items tab, checked against docs/security/project-roles.md section 8, components/pages/page-publish-dialog.tsx, components/pages/share-shell.tsx, lib/server/page-actor.ts, lib/server/share-guests.ts and lib/server/view-shares.ts; labels checked against messages/it.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) is stale, it still shows the dialog's previous description sentence and needs recapturing, while its alt text and caption stay accurate; other figures unaffected and kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 3 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 5 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude (MIN-1002: block comment thread rewritten against components/pages/page-comment-thread.tsx, components/pages/block-comments.ts and components/pages/page-comment-layer.tsx, and walked through in a browser on a local build: popover under the passage, badge and passage clicks, unsent text, phone sheet; thread resolution and margin threads then documented against components/pages/page-comment-margin.tsx and components/pages/page-activity.tsx, walked through at a wide and a narrow window; existing figures unaffected and kept); agent:claude (MIN-1031: Numo answering and resolving page threads documented against lib/server/assistant/tools.ts, lib/server/assistant/execute-tool.ts and lib/server/assistant/tool-policy.ts; covered by tests, no browser walkthrough; no figure affected); agent:claude (MIN-1036: the mention sentence on MCP logos extended to the site icon of a server added by hand, against lib/mcp-catalog.ts and components/mcp-service-logo.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: the `@` menu of descriptions, comments, pages and routine instructions now lists the people and pages of every project, documented against lib/use-mention-sources.ts and lib/use-mention-sources.test.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: backlinks from issues, objectives and pages of other projects, written from typed mentions and filtered by the reader's project access, documented against lib/server/page-links.ts, lib/server/page-backlinks.ts, lib/server/page-tools.ts and their tests; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/pages/page-share-wizard.tsx, components/pages/page-publish-dialog.tsx, components/share-board-switch.tsx and messages/*.json; the switch was seen in the link settings of a database in a browser on a local candidate, not on the wizard's last step; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060: Open in the menu of the Copy link button on the wizard's last step, checked against components/pages/share-choices.tsx and messages/*.json and seen in the link settings in a browser on a local candidate; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (it MIN-1425 sentence self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1422 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1420 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1421 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1298 format list written in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (it notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1333 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1260 table paragraph, written from the English revision 38 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it December UI refinements link preview sentence written from the English source in the locale's register and glossary, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1245 sentence, written from the English revision 36 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it agent image icon sentence translated from en revision 35, informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it UI refinements passages translated from en revision 34, informal register, glossary and catalog UI labels from messages/it.json; self-reviewed; agent review, not human acceptance); agent:claude-code (it link preview sentence, translated from the English revision in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1153 paragraph on page icons, written from the English source with the catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1152 list item comment sentence, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it favorites order passage, translated from the English revision in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it email link menu sentence, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1079 CSV export passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1089 share panel passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1065 publication access, guest and guest-list paragraphs, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (it changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude (it comment-thread sentences translated from en revision 25 with catalog UI labels, glossary and register; agent self-review, not human acceptance); agent:claude (it Numo thread sentence translated from en revision 26 with glossary and register; agent self-review, not human acceptance); agent:claude-code (MIN-1060 follow-up: it label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: it changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance)",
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
    "Costruire un wiki di progetto",
    "Scrivere una pagina con blocchi e menzioni",
    "Discutere una pagina e gestire conflitti",
    "Allegare e recuperare file delle pagine",
    "Esaminare e ripristinare una versione di pagina",
    "Condividere una pagina e revocarne il collegamento",
    "Esportare o stampare una pagina",
    "Costruire una wiki di progetto",
    "Importare, esportare o stampare una pagina"
  ],
  "figures": [
    {
      "id": "create-and-organize-pages-steps",
      "kind": "screenshot",
      "src": "/documentation/it/page-create-menu.webp",
      "alt": "Menu di creazione con Nuova pagina e Nuovo database.",
      "caption": "Usa i controlli delle pagine del progetto per scegliere un documento o un database.",
      "revision": 49,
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
      "src": "/documentation/it/page-editor.webp",
      "alt": "Pagina dimostrativa con titoli, paragrafi, caselle delle attività e una menzione a un ticket.",
      "caption": "Titoli, blocchi di attività e la menzione AUR-2 organizzano la pagina. Il contenuto è un esempio dimostrativo.",
      "revision": 49,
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
      "src": "/documentation/it/page-comments.webp",
      "alt": "Attività della pagina ancora senza eventi e campo del commento vuoto.",
      "caption": "Leggi l’attività e scrivi un commento nel campo. In questo esempio non è stato inviato alcun commento.",
      "revision": 49,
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
      "src": "/documentation/it/page-file-states.webp",
      "alt": "Pagina dimostrativa con un caricamento incompleto e un file salvato di 67 byte con il comando Scarica.",
      "caption": "Controlla lo stato effettivo del file: il secondo allegato è disponibile, il primo caricamento incompleto no.",
      "revision": 49,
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
      "src": "/documentation/it/page-history-preview.webp",
      "alt": "Scheda Versioni con uno stato precedente espanso, autore, Ripristina e avviso di conservazione per 30 giorni.",
      "caption": "Esamina l’anteprima di uno stato salvato e confrontalo con la pagina attuale prima di ripristinarlo.",
      "revision": 49,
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
      "src": "/documentation/it/page-publish.webp",
      "alt": "Finestra Condividi pagina con Privato selezionato e opzioni con password o link.",
      "caption": "Privato mantiene la pagina nel progetto. Controlla chi deve leggerla prima di condividere la pagina.",
      "revision": 49,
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
      "src": "/documentation/it/page-export.webp",
      "alt": "Menu di esportazione del documento con Markdown (.md) e Stampa / PDF.",
      "caption": "Scegli Markdown per scaricare il documento oppure Stampa / PDF per aprire la vista di stampa.",
      "revision": 49,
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
      "src": "/documentation/it/file-preview.webp",
      "alt": "Visualizzatore CSV a tutta finestra con attività di esempio, un grande pulsante Chiudi e il menu Azioni del file con Scarica, Rinomina e Rimuovi.",
      "caption": "Il visualizzatore condiviso colloca Chiudi sotto l’anteprima. Il menu Azioni del file offre Scarica e, con i permessi necessari, Rinomina e Rimuovi.",
      "revision": 49,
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

Le pagine formano la wiki del progetto, con documenti, sottopagine, file e discussioni. Puoi organizzare e modificare i contenuti, collaborare, gestire la cronologia, condividere o esportare un ramo. Il menu del documento non offre un’importazione generica: importa un archivio in un database nuovo e vuoto seguendo la [guida ai database](/it/documentazione/databases#import-a-database).

## Costruire un wiki di progetto {#create-and-organize-pages}

Apri Pagine in un progetto come proprietario o come Membro; i lettori possono aprire le pagine ma non crearne. Usa il menu + e scegli una pagina per un documento o un database per un elenco strutturato. Dai alla pagina un titolo utile e scrivi la specifica, decisione o procedura che deve conservare.

Crea sottopagine per documenti correlati e usa i controlli dell’albero per spostarle o riordinarle. Una pagina non può diventare discendente di sé stessa. **Comprimi tutto**, accanto al + in cima all’albero, chiude tutti i rami aperti; è disponibile quando almeno un ramo è aperto. Duplicare una pagina crea nuovi contenuti, non un riferimento aggiornato all’originale. Controlla il ramo duplicato prima di modificarlo o condividerlo. Per creare una sottopagina mentre scrivi, digita `/` e scegli **Sottopagina**: minddy crea la pagina figlia sotto quella corrente, inserisce la sua menzione nel punto del cursore seguita da uno spazio, poi apre la nuova pagina nel pannello laterale, accanto alla pagina in cui stai scrivendo; scegli **Espandi** per aprirla per intero. Puoi continuare a scrivere dopo la menzione sulla stessa riga, come dopo qualsiasi menzione. Una pagina creata dalla barra laterale si apre per intero. Una pagina meno recente può ancora mostrare blocchi di sottopagina: la prima volta che la apre qualcuno che può modificarla, ogni blocco diventa una riga che contiene solo la menzione della figlia, e commenti e link ai blocchi continuano a puntarvi. L’apertura da parte di un lettore non converte nulla. Quando duplichi una pagina con le sue sottopagine, le menzioni delle pagine copiate puntano alle copie, anche all’interno di una frase.

### Preferiti ed eliminazione {#page-tree}

Segna una pagina come preferita per mostrarla in cima all’albero del progetto. Trascina una pagina appena sopra o sotto una preferita per aggiungerla ai preferiti in quel punto, oppure trascina una preferita sopra o sotto un’altra per riordinarle; trascina una preferita nel resto dell’albero per toglierla, e resta dove la rilasci. Questi preferiti sono condivisi nel progetto, diversamente da una nota privata del taccuino. Collega una pagina a un ticket quando il documento attuale è il contesto dell’attività; il titolo della risorsa segue le rinominazioni della pagina. Nel menu `…` della pagina aperta, **Copia** offre **Copia link** e **Copia il contenuto della pagina**, che copia titolo e corpo in Markdown (non disponibile per un database). Comando+Maiusc+L su macOS o Ctrl+Maiusc+L su Windows/Linux copia il collegamento della pagina aperta.

L’eliminazione sposta nel cestino le pagine per cui è previsto il recupero. Da un menu di pagina, lo spostamento nel cestino chiede prima conferma, indicando la pagina e quante sottopagine la seguono; restano ripristinabili dal cestino per 30 giorni. Eliminare una menzione non sposta mai una pagina nel cestino. Spostare nel cestino una pagina figlia dall’albero rimuove dalla pagina madre la riga che contiene solo la sua menzione; ripristinando la pagina, quella riga torna alla fine della madre, a meno che questa non la menzioni ancora altrove. Una menzione all’interno di una frase non viene mai rimossa. Controlla il ramo selezionato prima di eliminare e usa il recupero invece di ricreare una pagina persa quando il contenuto va conservato. Le voci con valori di database memorizzati si possono riordinare nel proprio database, ma non spostare fuori. Se uno spostamento viene rifiutato, esamina gerarchia e tipo di voce invece di forzarlo con tentativi ripetuti.


![Menu di creazione con Nuova pagina e Nuovo database.](/documentation/it/page-create-menu.webp)

Tieni premuto Maiusc e fai clic sulle pagine dell’albero per selezionarne più di una; il clic le seleziona invece di aprirle in una nuova finestra, e un clic nello spazio vuoto dell’albero annulla la selezione. **Azioni** nella barra mobile, o Command+K su macOS o Ctrl+K sugli altri sistemi, le promuove a ticket in un’unica conversazione con Numo, che crea un ticket per pagina, le aggiunge ai preferiti o le rimuove, oppure le sposta nel cestino con le loro sottopagine dopo una conferma. **Chiedi a Numo** apre Numo con tutte le pagine selezionate nel suo contesto.

## Promuovere una pagina a ticket {#promote-page-to-issue}

Quando una pagina descrive lavoro da fare, il proprietario o un Membro può trasformarla in un ticket con Numo. I lettori non vedono questa azione. Servono utilizzo IA disponibile o una chiave personale compatibile.

1. Scegli **Promuovi a ticket** nel menu della pagina nell’albero (`…` o clic destro sulla riga) o nel menu `…` della pagina aperta (**Opzioni di pagina**). La stessa azione compare per una voce di database aperta nel pannello laterale e nel menu della maniglia di una singola voce, come spiega la [guida ai database](/it/documentazione/databases#entry-actions).
2. Se la pagina aperta ha modifiche non salvate, minddy le salva prima. Se il salvataggio non riesce, minddy segnala che non è stato possibile salvare la pagina e Numo non si apre. Ripeti la promozione quando la pagina è salvata.
3. Numo si apre nel progetto della pagina, con la pagina come contesto, e riceve la richiesta di leggerne il titolo, il contenuto e, per una voce di database, le proprietà. Se la pagina non è chiara, o se un database lascia ambiguo l’ambito del ticket, Numo fa delle domande prima di creare qualcosa. Rispondi nella conversazione.
4. Numo crea un solo ticket e vi allega la pagina. Apri il ticket e controlla identificativo, ambito, proprietà e pagina allegata.

A differenza di un’attività del taccuino portata nel progetto, la pagina non viene rimossa: resta al suo posto nell’albero, con contenuto e sottopagine. Se la creazione non riesce o il risultato non è chiaro dopo un errore di rete, cerca il ticket prima di ripetere la promozione.

## Scrivere una pagina con blocchi e menzioni {#page-editor}

Apri la pagina e modifica titolo o corpo come proprietario o come Membro. I lettori possono aprire e leggere le pagine, ma non possono modificarle, importarle, duplicarle, aggiungerle ai preferiti o condividerle, né ripristinarne una versione. Usa il menu dei comandi con barra e i controlli di formattazione per inserire titoli, testo, elenchi puntati, numerati e di attività, citazioni, riquadri informativi, blocchi di codice, equazioni, tabelle, divisori, sezioni espandibili, sottopagine, immagini, video e file. Un riquadro può avere un’icona emoji e un colore della palette; sceglili per distinguere informazioni utili, non come unico modo di comunicare un avviso. Il blocco **Equazione** si scrive in LaTeX e viene visualizzato con KaTeX. Sceglilo nel menu `/` per un’equazione su una riga propria, oppure scrivi il LaTeX tra `$$` in una frase, come `$$x^2$$`, per un’equazione nel testo. Fai clic su un’equazione per modificarne il LaTeX con un’anteprima dal vivo, in un popover sul computer o in un pannello sul telefono. Il LaTeX che non può essere visualizzato appare in rosso con un messaggio, e salvare un’equazione vuota la rimuove. Le equazioni appaiono anche nelle descrizioni, nei commenti, nel taccuino delle attività e nelle conversazioni con Numo.

Un blocco di codice con linguaggio **Mermaid** mostra il diagramma descritto dal suo testo. Usa **Mostra il codice** e **Mostra il diagramma**, in alto nel blocco, per passare dall’uno all’altro; dopo una modifica il codice resta visibile. Se il testo contiene un errore, il blocco mostra il codice e la riga da correggere. I diagrammi appaiono anche nelle descrizioni, nei commenti, nel taccuino delle attività e nelle risposte di Numo. Li disegna il tuo browser, senza inviare il loro testo a un altro servizio.

Scegli **Tabella** nel menu `/` oppure incolla una tabella Markdown. Puoi anche scriverla: una riga di intestazione come `| Nome | Età |`, poi `| --- | --- |` nella riga successiva e Invio. Tab passa alla cella successiva, Invio a quella sotto, ed entrambi aggiungono una riga alla fine della tabella; Invio in un’ultima riga vuota esce dalla tabella. Maiusc+Invio va a capo dentro una cella. Punta una cella per mostrare una linea sottile sopra la sua colonna e accanto alla sua riga. Vicino al bordo della tabella, quella linea diventa una maniglia: trascinala per spostare la colonna o la riga, oppure fai clic per allineare, inserire, spostare, duplicare, cancellare il contenuto o eliminare, con una richiesta di conferma. Su uno schermo tattile le maniglie seguono il cursore, e Alt+F10 le raggiunge da tastiera. Una cella contiene testo, link, menzioni, equazioni nel testo e immagini: un elenco, un titolo o un blocco di codice incollati diventano righe di testo, e una cella unita incollata da un’altra app viene divisa. Le descrizioni dei ticket, i commenti e il taccuino accettano le tabelle allo stesso modo.

Trascina la linea tra due colonne per impostare la larghezza di quella a sinistra e fai doppio clic per tornare alla larghezza predefinita. Una tabella più larga del testo scorre in orizzontale. Vicino al bordo destro o inferiore della tabella compare una barra **+**: fai clic per aggiungere una colonna o una riga, oppure trascinala per aggiungerne diverse. Durante il trascinamento vedi le dimensioni della tabella, per esempio 2 × 4 per due colonne e quattro righe. Tornando indietro, quelle vuote vengono tolte.

**Converti in database**, nel menu della maniglia di una tabella, crea un [database](/it/documentazione/databases) sotto la pagina e mette un link al posto della tabella. La prima riga dà i nomi delle colonne e la prima colonna i titoli delle voci. Una colonna che contiene solo numeri, date o segni di spunta prende quel tipo; le altre contengono testo o, per uno stato o una categoria, una selezione. Annulla ripristina la tabella e lascia il database al suo posto. Una tabella con immagini resta nella pagina, con il link sotto. Gli ospiti di una pagina condivisa non hanno questa azione.

Il menu di un’attività (`…`), che si apre anche con un clic destro sull’attività, ne cambia lo stato, offre **Promuovi a ticket** con Numo e affida l’attività a un agente di programmazione dal suo sottomenu **Agente**: **Avvia un agente**, per eseguire l’[agente di codice](/docs/code-agent#start-code-conversation) di minddy su uno dei tuoi computer, **Apri in** per ogni app di agente collegata all’MCP di minddy, oppure **Copia come prompt**. Il prompt nomina la pagina e contiene l’attività, le sue sottoattività e i titoli sopra di essa. **Avvia un agente** viene proposto quando puoi scrivere nel progetto della pagina e uno dei tuoi computer può eseguire l’agente; quando confermi le sue impostazioni, minddy salva le modifiche in sospeso della pagina e, se il salvataggio non riesce, compare **Impossibile salvare la pagina.** e non parte nulla. Mentre il puntatore è su un’attività, Maiusc+A avvia l’agente di codice su di essa e Maiusc+P la passa alla prima app collegata, o la copia se non ne è collegata nessuna. Per affidare un’intera sezione, seleziona un titolo al livello principale della pagina, non dentro un riquadro o un elenco, e apri il suo menu del blocco: **Agente** offre le stesse destinazioni per il titolo e tutto ciò che sta sotto, fino al titolo successivo dello stesso livello o di un livello superiore. Se **Avvia il ticket o l'attività quando ne copio il prompt** è attivo in **Impostazioni account** → **Ticket**, le attività ancora da fare in ciò che affidi passano in corso.

Fai clic su **Aggiungi icona** sopra il titolo, o sull’icona di una pagina che ne ha già una, per dare a una pagina o a un database la sua icona. Il selettore ha tre schede. **Emoji** elenca le emoji, con una ricerca. **Icona** elenca disegni per categoria, con una ricerca per nome (in inglese) e categoria. **Carica** prende un’immagine che scegli con **Carica un'immagine** o trascini sul pannello, oppure l’icona di un sito di cui scrivi l’indirizzo sotto **Oppure usa l'icona di un sito** prima di scegliere **Importa**. Un’immagine caricata viene ridotta a un quadrato di 256 pixel e salvata con la pagina: chi può aprire la pagina la vede. **Rimuovi** toglie l’icona. L’icona compare ovunque compaia la pagina: albero delle pagine, percorso, schede, menzioni e ricerca. Un’esportazione Markdown conserva un’icona emoji e tralascia un disegno o un’immagine. Numo e gli agenti collegati tramite l’MCP di minddy possono impostare l’icona quando creano o modificano una pagina: un’emoji, un disegno o l’icona di un sito di cui forniscono l’indirizzo. Quando il sito non ha un’icona, la pagina mantiene la propria. Possono anche usare un’immagine che hanno caricato nel progetto o trovato in uno dei suoi testi: diventa un file della pagina, ridotta come un’immagine che carichi tu.

Il menu `/` raggruppa i blocchi in **Blocchi di base**, **Elenchi** e **Blocchi avanzati**, e il menu `@` raggruppa per tipo ciò che puoi menzionare, come **Persone**, **Ticket** o **Pagine**. Finché un menu è aperto, la `/` o la `@` e ciò che digiti dopo appaiono nel testo come un’etichetta evidenziata, con **Digita per cercare** finché non digiti una lettera. Le frecce scorrono tutte le sezioni, e Invio o Tab sceglie. Comando+Freccia su o giù, o Ctrl su Windows/Linux, passa da una sezione all’altra. Premi Esc, digita due spazi di seguito o scegli **Chiudi menu**, in fondo al menu, per chiuderlo: ciò che hai digitato resta testo normale. Uno spazio subito dopo la `/` o la `@` da sola chiude anch’esso il menu. Una volta digitata una ricerca, un singolo spazio ne resta parte, quindi `/elenco puntato` o `@Camille Roy` vengono cercati come li digiti. Il menu si chiude anche quando la ricerca non trova nulla, a meno che una ricerca per significato sia ancora in corso.

Usa le menzioni per collegare ticket, obiettivi, persone o pagine pertinenti. Digita `@` seguito da un identificativo, un nome o un titolo, anche con spazi singoli; il menu si chiude negli stessi modi del menu `/`, e alla scelta di un elemento. Il menu elenca le persone e le pagine di tutti i tuoi progetti, prima quelle del progetto corrente; una pagina di un altro progetto è seguita dal nome del suo progetto. I progetti nascosti non compaiono. Una parola che descrive il lavoro invece di nominarlo mostra anche ticket trovati [per significato](/docs/navigation#search-by-meaning) sotto **Correlati per significato**, dopo le corrispondenze testuali. I rimandi inversi aiutano i lettori a trovare pagine che citano quella attuale. Includono ticket, obiettivi e pagine di altri progetti che menzionano la pagina, visibili solo a chi può aprirli. Un collegamento fornisce contesto, non accesso a un oggetto privato di un altro progetto. La menzione di una pagina che non ha ancora un titolo mostra **Senza titolo**.

Appena digiti `@`, il menu mostra anche il taccuino delle attività e il tuo ciclo corrente e quelli in arrivo sotto **Pianificazione** (i cicli solo se sono attivati), le tue routine, le skill del repository del progetto, i tuoi server MCP collegati e le pull request, prima quelle aperte. Ciò a cui è legato il testo che stai scrivendo compare per primo, ognuno nella propria sezione: in una pagina, le sue sottopagine sotto **Sottopagine**; in un ticket o in un obiettivo, il suo elemento padre, i suoi sottoticket e gli elementi che lo bloccano, che blocca o correlati sotto **Relazioni**, e la sua data di scadenza, o la data obiettivo dell’obiettivo, sotto **Questo ticket** o **Questo obiettivo**. Nella descrizione di un ticket, e solo lì, **Questo ticket** offre anche il **Piano** del ticket: la sua pillola mostra **Piano** seguito dall’identificativo, come `Piano: MIN-42`, e un clic su di essa porta il pannello del ticket alla scheda **Piano**. I server MCP mostrano il logo del loro fornitore, o l’icona del loro sito per un server che hai aggiunto tu, e una menzione il cui nome è più lungo della riga viene accorciata con i puntini di sospensione. Una menzione salva solo ciò a cui punta, mai un nome: ogni lettore vede il nome attuale della destinazione, e una destinazione che non può aprire appare come **Non disponibile**. Digita una data dopo `@`, come `@oggi`, `@domani`, `@lunedì prossimo`, `@tra 3 settimane`, `@15 novembre` o `@domani 9:00`, e sceglila sotto **Date**. La data è fissata quando la scrivi: mostra **Oggi**, **Domani** o **Ieri** finché è così vicina, poi la data completa. Fai clic su una data in un editor per cambiarla o aggiungere un orario. Una menzione di data non invia alcun promemoria. Accenti e parole complete sono facoltativi: `@giovedi tra 2 settimane`, `@dopodomani` o `@15 nov` funzionano anche, come gli orari detti a parole, ad esempio `@domani alle 8 e mezza` o `@venerdì alle 9 meno un quarto`. È tollerato un errore di battitura per parola, due in una parola lunga: `@domnai alle 8 e mezza` viene letto lo stesso. Digita `@data` per aprire il selettore di data sulla data e l'ora attuali. Quando una menzione mostra una data completa, passarci sopra indica quanto è lontana da adesso, come «tra 3 settimane». Il compositore di Numo e l'istruzione delle routine offrono le stesse menzioni, date comprese. Lascia il puntatore su qualsiasi altra menzione per vedere di più senza lasciare ciò che stai leggendo: un ticket mostra la sua scheda completa, un obiettivo il suo stato, i progressi, i ticket e le relazioni, una pagina, una routine, una skill o il taccuino delle attività le prime righe, un database le prime voci, una persona la sua email e il suo ruolo nel progetto, una pull request la stessa scheda di un ticket, con repository, stato, titolo e controlli, un server MCP connesso se l'accesso è effettuato e quanti strumenti offre, un ciclo i suoi progressi, e un progetto i suoi membri e i loro ruoli. Un clic sulla scheda apre ciò che apre la menzione. La menzione di una pull request prende il colore del suo stato: grigia in bozza, verde se aperta, viola una volta unita, rossa se chiusa. Una menzione che non puoi aprire non mostra altro. I rimandi inversi, le pagine allegate a un ticket o a un obiettivo, le relazioni, l'obiettivo di un ticket e le persone dell'attività e delle statistiche mostrano la stessa scheda; un agente MCP nell'attività mostra di chi è la chiave che ha usato.

Un clic sulla menzione di una pagina, su un rimando inverso, su una pagina allegata a un ticket o a un obiettivo, o su un collegamento a una pagina in un commento o in una risposta di Numo apre quella pagina in un pannello laterale sopra ciò che stavi leggendo. Leggila o modificala lì, scegli **Espandi** per aprire la pagina intera oppure chiudi il pannello per tornare indietro. La freccia accanto a **Espandi** offre **Apri in una nuova scheda**, che salva prima le tue modifiche e lascia aperto il pannello. Tra **Espandi** e la chiusura, il menu **Opzioni di pagina** (`…`) del pannello offre le stesse azioni della pagina intera; spostare la pagina nel cestino da lì chiude il pannello e ti lascia sulla pagina sottostante. Anche un database si apre nel pannello, con la barra degli strumenti compatta descritta nella [guida ai database](/docs/databases#database-display); una voce aperta dalla sua tabella ne prende il posto, e **Indietro**, in alto a sinistra nel pannello, torna alla tabella. Lascia il puntatore su un collegamento a un altro sito in una pagina, in una descrizione, nel taccuino delle attività, in un commento o in una risposta di Numo per vedere un’anteprima della pagina, con immagine, titolo, descrizione e sito; in un commento o in una risposta compare anche quando raggiungi il collegamento con il tasto Tab. Su uno schermo touch, un tocco apre direttamente il collegamento.


![Pagina dimostrativa con titoli, paragrafi, caselle delle attività e una menzione a un ticket.](/documentation/it/page-editor.webp)

### Formattare il testo e scrivere sul telefono {#editor-formatting}

Le pagine, le descrizioni, i commenti e il taccuino delle attività condividono lo stesso editor. Seleziona del testo, o blocchi interi come descritto più avanti, per aprire la barra di selezione. La sua prima riga mostra il tipo del blocco: sceglila per aprire **Trasforma in** e cambiare il blocco. Seguono **Colore**, per il testo o lo sfondo, **Grassetto**, **Corsivo**, **Sottolineato**, **Barrato**, **Codice**, **Aggiungi link** (o **Rimuovi link** su un link), **Equazione in linea**, che trasforma il testo selezionato in un’equazione in linea o viceversa, **Cancella formattazione** e **Copia**, che copia la selezione. Sul computer, una riga **Chiedi a Numo** invia il passaggio a Numo, come descritto nella [guida a Numo](/it/documentazione/numo#work-with-numo), e in una pagina una riga **Commento** ancora un commento alla selezione. **Trasforma in** segna solo il tipo del blocco che contiene la selezione. Negli elenchi dei colori, qui e nel menu del blocco, ogni colore compare con il suo nome, scritto in quel colore o su quello sfondo. Un clic fuori dall’editor termina la selezione e nasconde la barra, così come scegliere **Commento**. I suggerimenti mostrano le scorciatoie: Comando+B, Comando+I, Comando+U, Comando+Maiusc+S e Comando+E su macOS, oppure Ctrl con gli stessi tasti su Windows/Linux. In un editor, Comando/Ctrl+B mette il testo in grassetto; altrove continua a mostrare o nascondere la barra laterale. In un blocco di codice, la barra mostra solo il tipo di blocco, **Colore**, **Copia**, **Chiedi a Numo** e **Commento**: un colore del testo sostituisce l’evidenziazione della sintassi del codice, un colore di sfondo la mantiene e il colore predefinito la ripristina. I colori del testo e dello sfondo non vengono conservati in Markdown. La barra segue il passaggio selezionato mentre la pagina scorre e si chiude quando il passaggio esce dalla vista. Un clic su un link in un editor apre un menu con **Modifica link**, **Apri collegamento**, **Copia link** e, per ultimo, **Rimuovi link**, che rimuove il link ma ne conserva il testo; annullare ripristina il link. Su un indirizzo email, il menu mostra **Invia un'email**, che apre la tua app di posta, e **Copia indirizzo**, che copia solo l’indirizzo, al posto di **Apri collegamento** e **Copia link**.

Maiusc+Invio va a capo nello stesso blocco. In un commento, una risposta o un messaggio a Numo o a un agente, Invio invia; in un elenco, una tabella, una citazione o un blocco di codice, continua invece quel blocco. Un testo lungo, come la descrizione in un modulo di creazione, le istruzioni per un agente o la revisione di una pull request, si invia solo con Comando/Ctrl+Invio, che invia anche in tutti gli altri casi e non inserisce mai un’interruzione di riga. Su uno schermo touch, Invio va a capo e il pulsante invia.

Per selezionare blocchi interi, trascina da un blocco a un altro o traccia un rettangolo di selezione dall’esterno del testo: premi nel margine accanto o nello spazio vuoto sotto la pagina, poi trascina sui blocchi. Ogni blocco toccato dal rettangolo viene selezionato; un clic lì senza trascinare continua a mettere il cursore su quella riga, ed Esc annulla il rettangolo. Ogni blocco raggiunto viene evidenziato con angoli arrotondati, nel colore del testo selezionato. Quando è selezionato un solo blocco, la barra di selezione si apre sopra: le sue azioni (**Trasforma in**, **Colore**, **Grassetto** e gli altri formati, **Copia**, **Chiedi a Numo**, **Commento**) si applicano al blocco, e dopo **Trasforma in** resta selezionato per proseguire con un’altra azione. Con più blocchi selezionati la barra resta nascosta: apri il menu della maniglia di un blocco selezionato, che agisce su tutti. Maiusc+clic su un altro blocco, o Maiusc+freccia su e Maiusc+freccia giù al bordo di un blocco, estendono la selezione a blocchi interi. Esc seleziona il blocco in cui stai scrivendo, ed Esc di nuovo annulla la selezione. Comando+A su macOS o Ctrl+A su Windows/Linux seleziona prima il testo del blocco in cui ti trovi, anche in un blocco di codice, e premuto di nuovo tutti i blocchi. Con dei blocchi selezionati, la freccia su e la freccia giù selezionano il blocco sopra o sotto, Maiusc+freccia su e Maiusc+freccia giù aggiungono o tolgono blocchi, Backspace o Canc li elimina, Comando/Ctrl+C li copia, Comando/Ctrl+X li taglia, e Invio su un solo blocco porta il cursore alla sua fine; digitare non ha effetto. Il menu del blocco agisce su tutti i blocchi selezionati. Scrivi nel campo di ricerca del menu del blocco per raggiungere qualsiasi sua azione, tipi di blocco e colori compresi: una voce di un sottomenu mostra il suo percorso, ad esempio **Trasforma in** › **Titolo 1**. Immagini, file, blocchi di codice, equazioni, divisori, menzioni e codice in linea mostrano la stessa evidenziazione quando sono selezionati, da soli o in una selezione. Mentre scrivi o modifichi un commento, Esc continua a chiuderlo o ad annullarlo. Su un touchscreen, la pressione prolungata seleziona ancora il testo, e il trascinamento non seleziona blocchi.

In un elenco puntato, numerato o di attività, ogni voce è un blocco con la propria maniglia, mostrata a sinistra del suo elenco quando passi sulla voce; un elenco non ha più una maniglia propria: seleziona le sue voci per agire su tutte, perché il menu della maniglia agisce sulla voce o su tutte le voci selezionate. Il + della maniglia aggiunge una voce dello stesso tipo sotto, o sopra con Alt/Option-clic, con il menu `/` aperto. Trascinare la maniglia sposta la voce, o le voci selezionate, in qualsiasi elenco che accetti quel tipo di voce, elenchi annidati compresi: una voce puntata può entrare in un elenco numerato, un’attività solo tra attività, e un elenco svuotato così viene rimosso.

Sul telefono, l’editor non mostra maniglie dei blocchi né barra di selezione, e digitare `@` lascia un carattere normale. Mentre un editor ha il focus, una barra fluttuante resta sopra la tastiera e si nasconde quando la tastiera si chiude: **Dettatura vocale** (microfono) scrive ciò che dici nel punto del cursore, in paragrafi, oppure come elenco, passaggi numerati, elenco di attività o titolo quando è questo che detti, e nel taccuino delle attività detta attività; **Inserisci un blocco** (+) elenca i blocchi di questo editor, nelle stesse sezioni del menu `/`, e inserisce quello scelto nel punto del cursore, come `/`; **Menziona** (@) elenca ciò che puoi menzionare, raggruppato per tipo, e le date indicate dalla tua ricerca; seguono **Grassetto**, **Corsivo**, **Barrato**, **Codice**, **Colore** (un pannello per il colore del testo o dello sfondo), **Aggiungi link**, **Riduci rientro** e **Aumenta rientro** in un elenco, **Commento** in una pagina e **Nascondi tastiera**, che resta fisso all’estremità destra. Un pannello inferiore in cui scrivi si allarga a tutta l’altezza dello schermo, e la riga che stai scrivendo resta sopra la tastiera. Una pressione prolungata seleziona il testo in un editor, e la barra e i suoi pannelli funzionano anche nel taccuino delle attività. La navigazione inferiore si nasconde mentre un campo di testo ha il focus, come il titolo di una pagina o un commento. Su uno schermo touch, **Aggiungi icona** è sempre visibile in una pagina.

### Trova e sostituisci in una pagina {#find-and-replace}

Quando una pagina è sullo schermo, Comando+F su macOS o Ctrl+F su Windows/Linux apre una barra di ricerca in alto a destra del documento, ovunque sia il cursore; in una pagina aperta nel pannello laterale, cerca in quella pagina. Il testo che avevi selezionato diventa la ricerca. Ogni risultato è evidenziato, quello corrente in modo più marcato, e la barra ne mostra la posizione, per esempio 2 di 7. Invio passa al risultato successivo e Maiusc+Invio al precedente; premere di nuovo Comando/Ctrl+F seleziona il testo cercato. **Maiuscole/minuscole**, **Parola intera** ed **Espressione regolare** affinano la ricerca; un’espressione non valida viene segnalata e non evidenzia nulla. La ricerca riguarda il corpo della pagina, non il suo titolo.

Se puoi modificare la pagina, **Mostra sostituzione** aggiunge un campo per il testo sostitutivo, con **Sostituisci**, che sostituisce il risultato corrente e passa al successivo, e **Sostituisci tutto**. In un’espressione regolare, i segnaposto da `$1` a `$9` inseriscono i gruppi trovati e `$&` l’intero risultato; una ricerca semplice inserisce il testo esattamente come l’hai digitato. Una sostituzione è una modifica normale: viene salvata e arriva agli altri editor come la digitazione, e Comando/Ctrl+Z la annulla, **Sostituisci tutto** in un solo passaggio. Esc chiude la barra e torna al testo. Il taccuino delle attività ha la stessa barra. Altrove in minddy, e quando un’altra finestra di dialogo è aperta sopra la pagina, Comando/Ctrl+F apre la ricerca del browser.

### Salvataggio e portabilità {#editor-save}

Una pagina si salva mentre scrivi: ogni modifica raggiunge il server in pochi istanti e l’indicatore di salvataggio mostra il salvataggio in corso solo quando il server impiega più di un secondo ad accettarla. Più persone possono modificare la stessa pagina contemporaneamente, anche lo stesso paragrafo o il titolo. Le modifiche di ciascuno compaiono agli altri mentre scrive, così come quelle che Numo o un agente collegato tramite MCP apportano alla pagina.

Se la connessione si interrompe, tieni la pagina aperta. Le modifiche non salvate restano sulla pagina e vengono inviate al ritorno della connessione; nello stesso momento arrivano le modifiche degli altri, che si uniscono alle tue. minddy apre un’altra pagina solo quando le tue modifiche sono salvate: finché non possono essere inviate, ti tiene sulla pagina e segnala che il salvataggio non è riuscito. Chiudere una scheda del browser con modifiche non salvate ti chiede prima una conferma; uscire dall’app desktop non la chiede, e le modifiche non salvate vanno perse. Se perdi l’accesso alla pagina o il permesso di modificarla mentre ci sono modifiche non salvate, minddy le annulla e mostra un messaggio. Quando il server rifiuta una modifica, per esempio un titolo più lungo di 500 caratteri o un link con un protocollo non consentito, minddy annulla quella modifica e mostra un messaggio. La cronologia può aiutare a esaminare versioni salvate precedenti.

Le esportazioni Markdown e le letture delle pagine da parte degli agenti conservano icone e colori dei riquadri nella rappresentazione supportata. Anche un’immagine ridimensionata conserva la sua larghezza, scritta come titolo dell’immagine (`![alt](src "width=60%")`), quindi le modifiche di Numo, degli agenti MCP o del taccuino delle attività non la reimpostano. Un video è un link con il titolo `video`, da solo sulla sua riga: `[demo.mov](src "video")`. Gli agenti leggono una menzione di pagina come `[@Title](mention:page/<id>)` e possono scriverla con o senza il titolo: minddy salva `[@](mention:page/<id>)` e mostra a ogni lettore il titolo attuale della pagina; la forma precedente `[[page:<id>]]` è ancora accettata e letta come la stessa menzione, anche all’interno di una riga. Le equazioni viaggiano come LaTeX: `$E = mc^2$` all’interno di una riga e un blocco tra due righe `$$`. Un importo come `$5` resta testo. Un diagramma Mermaid resta un blocco di codice `mermaid` in Markdown. Il Markdown scritto in un’altra app o da un agente può usare forme che minddy non ha; vengono lette come la più vicina. I titoli da 4 a 6 diventano **Titolo 3**, un elenco numerato di attività diventa un **Elenco attività** senza i numeri, e le proprietà YAML all’inizio di una nota diventano un blocco di codice `yaml`. Il LaTeX tra `\(` e `\)` è un’equazione in linea; tra una riga `\[` e una riga `\]` è un blocco. `<sup>` e `<sub>` appaiono come apice e pedice. Una citazione la cui prima riga inizia con un tipo come `[!warning]`, come la scrivono Obsidian e GitHub, diventa un **Riquadro**: il tipo ne determina l’emoji, e un titolo dopo il tipo diventa un primo paragrafo in grassetto. I formati di esportazione differiscono per fedeltà e gestione degli allegati: controlla il documento ottenuto prima di sostituire una fonte originale. Usa blocchi di codice per comandi letterali e mantieni prerequisiti e avvisi nel testo circostante. Una tabella è una tabella Markdown; quando le sue colonne hanno una larghezza propria, un commento nella riga sopra le elenca in pixel (`<!-- column widths: 160, 240 -->`). Mantieni quella riga se modifichi la tabella altrove.

## Discutere una pagina e gestire conflitti {#page-comments-and-collaboration}

Apri una pagina del progetto e i suoi controlli dei commenti. Seleziona il contenuto pertinente quando crei un commento ancorato, spiega la domanda o modifica proposta e usa le menzioni per coinvolgere un membro. Un lettore può commentare se il proprietario ha attivato **Può commentare** per lui. Rispondi nella discussione per mantenere la decisione con il contesto che riguarda. Quando la domanda di una discussione è risolta, scegli **Risolvi**, accanto al suo campo di risposta o nel menu **Azioni del commento** di uno dei suoi commenti, che si apre anche con un clic destro sul commento: la discussione lascia la pagina e resta nell’attività della pagina, contrassegnata come **Risolta**, dove **Riapri** la rimette al suo posto. Chiunque possa commentare può risolvere o riaprire una discussione. Numo può fare entrambe le cose quando glielo chiedi, con il tuo permesso di commentare: risponde nella discussione, con il proprio nome, e la risolve una volta chiarita la domanda. Eliminando il primo commento di una discussione elimini anche le sue risposte. Sul computer, la discussione di un blocco si apre in un piccolo pannello sotto il passaggio a cui si riferisce, e puoi continuare a leggere e modificare la pagina intorno. Sul telefono si apre in un pannello inferiore che mostra anche il passaggio citato. Quando la finestra lascia abbastanza spazio a destra del testo, le discussioni aperte compaiono lì come schede accanto ai loro blocchi e sostituiscono i badge: fai clic su una scheda o sul suo passaggio per aprirla e rispondere. Il pulsante **Commenti** nell'intestazione della pagina ha allora un menu: **Mostra i commenti accanto al testo** disattiva o riattiva le schede, per tutte le pagine in questo browser. Senza le schede tornano i badge. Puntando un passaggio commentato si evidenzia la sua scheda. Un passaggio commentato è sottolineato e colorato di giallo nella pagina, in modo più marcato finché la sua discussione è aperta o il puntatore è sulla sua scheda. Un commento su un blocco intero ne marca tutto il testo, e un blocco senza testo, come un separatore, un'immagine o un'equazione, riceve un contorno giallo. Fai clic sul passaggio o sul badge dei commenti del blocco per aprire la discussione; fai di nuovo clic sul badge, premi Esc o fai clic altrove per chiuderla. Una discussione con un testo non ancora inviato resta aperta quando fai clic altrove. Per scrivere un commento, scegli **Commento** nella barra di selezione o nel menu del blocco: il campo si apre sotto il passaggio selezionato, che resta evidenziato mentre scrivi. Sul computer, passando il puntatore su un blocco senza commenti compare alla sua destra un pulsante **Commenta questo blocco**, all’altezza della maniglia del blocco; un blocco commentato mostra lì il suo badge dei commenti. In un elenco, ogni attività o punto ha il proprio pulsante, come ha la propria maniglia: il commento cita quella riga, e la voce **Commento** del suo menu del blocco fa lo stesso. Passando il puntatore su quel pulsante, il suo blocco viene evidenziato come una selezione. Questo pulsante non compare sul telefono.

Gli avatar di presenza identificano chi sta guardando la pagina. Mentre qualcuno modifica, il suo cursore e la sua selezione compaiono nel corpo e nel titolo, in un colore proprio e con il suo nome. Il cursore di un lettore non viene mostrato. Un cursore indica dove qualcuno sta lavorando, non che il suo testo sia salvato: l’indicatore di salvataggio riflette solo le tue modifiche.


![Attività della pagina ancora senza eventi e campo del commento vuoto.](/documentation/it/page-comments.webp)

### Recuperare un conflitto di salvataggio {#page-conflict}

Le modifiche simultanee si uniscono automaticamente, carattere per carattere, anche all’interno dello stesso paragrafo. Un avviso di conflitto può comunque comparire quando minddy deve ricaricare la pagina mentre hai modifiche non salvate: dopo una disconnessione durante la quale sono state fatte molte modifiche, oppure dopo una modifica eseguita senza la modifica in tempo reale, come un’importazione in un database. Se le tue modifiche e la versione ricaricata hanno cambiato lo stesso blocco del primo livello, il documento conserva la versione ricaricata di quel blocco e l’avviso propone la tua da esaminare.

Confronta il blocco identificato con il documento attuale. Scegli di ripristinare la tua versione solo se intendi sostituire quel blocco con essa. Se l’azione in conflitto era un’eliminazione, l’opzione per eliminarlo di nuovo applica esplicitamente quella cancellazione. Chiudere l’avviso mantiene il documento adottato e rimuove l’avvertimento; non ripristina la tua versione. Conserva il testo desiderato prima di chiudere e usa la cronologia per esaminare le versioni salvate quando serve un recupero più ampio. Queste scelte riguardano il blocco identificato, senza sostituire alla cieca tutta la pagina.

Un’ancora può mancare dopo modifiche al documento: leggi la discussione prima di spostare o eliminare il blocco citato. Commenti e attività restano interni al progetto, con un’eccezione: un collegamento di condivisione protetto da password e impostato su **Può commentare** o **Può modificare** consente ai suoi ospiti di leggere e scrivere commenti. Gli ospiti non vedono mai l’attività né le versioni della pagina ([che cosa possono fare gli ospiti](#page-guests)). Apri il collegamento condiviso per vedere che cosa ottiene davvero un visitatore.

## Allegare e recuperare file delle pagine {#page-files}

Apri la pagina come membro del progetto e usa i controlli di allegato o caricamento. Seleziona un file non vuoto entro il limite di 20 MB per file. La quota di spazio dell’account o dell’istanza può imporre un limite aggiuntivo. Mantieni l’originale fino alla riuscita del caricamento.

Le immagini possono essere inserite come blocchi immagine, i video MP4, WebM e QuickTime (`.mov`) come blocchi video, e gli altri documenti allegati come blocchi file. Un blocco video si riproduce nella pagina con i controlli del browser e non parte mai da solo; quando il browser non può riprodurre il file, il blocco mostra il suo nome e **Scarica** al suo posto. Il server determina il tipo di contenuto salvato dai byte, senza fidarsi del nome del file o dell’etichetta del browser. L’accettazione del caricamento non garantisce un’anteprima nella pagina per ogni formato; scarica il file quando l’anteprima non è disponibile.

Nell’editor del progetto, fai clic su un’immagine o sul nome di un blocco file supportato per aprire lo stesso visualizzatore a tutta finestra usato dagli allegati dei ticket. Markdown (`.md`), testo semplice (`.txt`, `.text`, `.log`), file di codice, dati e configurazione (come `.ts`, `.sql`, `.yaml`, `.jsonl`), calendari e contatti (`.ics`, `.vcf`), CSV, TSV, PDF e formati audio o video supportati si aprono in contenitori dedicati. Usa Chiudi o Escape per tornare alla pagina. Quando il testo contiene più immagini, File precedente e File successivo, accanto a Chiudi, o i tasti freccia sinistra e destra passano da un’immagine all’altra senza chiudere il visualizzatore; le immagini nelle descrizioni e nei commenti funzionano allo stesso modo. Il menu Azioni del file (`…`) offre Scarica. In una pagina modificabile, un blocco file offre anche Rinomina, che cambia il nome mostrato nella pagina, e immagini e file offrono Rimuovi: chiede conferma, rimuove il blocco dal documento e puoi annullarlo nell’editor. Il blocco file mantiene anche il comando diretto Scarica. I formati non supportati, i collegamenti a file esterni e i blocchi file nelle pagine condivise mantengono il comportamento di download. Le immagini delle pagine condivise usano il visualizzatore senza l’azione di rimozione.

![Visualizzatore CSV a tutta finestra con attività di esempio, un grande pulsante Chiudi e il menu Azioni del file con Scarica, Rinomina e Rimuovi.](/documentation/it/file-preview.webp)

Verifica che il file compaia nella pagina e aprilo o scaricalo. I dati del file risiedono in Storage, mentre i metadati di pagina e file ne determinano l’accesso. Un salvataggio riuscito della pagina non dimostra da solo che i dati del file siano disponibili.

### File condivisi ed errori {#file-access}

Un file citato su una pagina condivisa può essere reso disponibile ai suoi visitatori. I file di pagine fuori dal ramo condiviso non diventano disponibili solo perché un’altra pagina li cita. Controlla la pagina e i discendenti inclusi prima di condividere.

Se il caricamento fallisce, controlla dimensione, quota e messaggio di errore. Un operatore di istanza autonoma deve anche verificare configurazione e policy di Storage. Se manca un file dopo un ripristino, recupera i corrispondenti dati di Storage e metadati; un ripristino del solo database non può ricrearlo. Gli URL dei file di una pagina condivisa vengono firmati per un massimo di 24 ore al momento del rendering della pagina. Revocare una condivisione interrompe le nuove visite autorizzate alla pagina, ma non invalida immediatamente gli URL dei file già forniti; possono restare utilizzabili fino alla scadenza. Le copie scaricate non possono essere ritirate.


![Pagina dimostrativa con un caricamento incompleto e un file salvato di 67 byte con il comando Scarica.](/documentation/it/page-file-states.webp)

## Esaminare e ripristinare una versione di pagina {#page-history}

Apri l’indicatore di salvataggio o cronologia della pagina per vedere le versioni, oppure il controllo di commenti e attività per esaminare le azioni. Le schede rispondono a domande diverse: una versione salvata è uno stato del documento, mentre l’attività può includere rinominazioni, eliminazione o ripristino senza la stessa istantanea del contenuto.

Seleziona una versione per visualizzarla prima di ripristinare. La cronologia identifica autori e attività degli agenti: confronta il contenuto con la modifica da annullare. L’interfaccia annuncia una finestra di 30 giorni; non considerare la cronologia un backup esterno permanente. Una modifica fatta da un ospite di un collegamento di condivisione porta il suo nome seguito da “(ospite)”.

### Ripristinare e verificare {#restore-page-version}

Come membro autorizzato del progetto, ripristina la versione selezionata solo dopo aver esaminato il contenuto attuale che sostituirà. Lo stato precedente al ripristino entra a sua volta nella cronologia, consentendo di recuperarlo più avanti finché è conservato.

Riapri o aggiorna l’editor dopo il ripristino e controlla il corpo effettivo della pagina. Un editor già aperto mantiene una versione superata e non deve sovrascrivere alla cieca lo stato ripristinato. Le versioni di pagina non sono backup completi dell’istanza: dati degli allegati, file eliminati e oggetti correlati possono avere cicli di vita separati. Usa le guide di recupero di file e operatori quando mancano informazioni esterne al corpo salvato.


![Scheda Versioni con uno stato precedente espanso, autore, Ripristina e avviso di conservazione per 30 giorni.](/documentation/it/page-history-preview.webp)

## Condividere una pagina e revocarne il collegamento {#publish-a-page}

Esamina prima il contenuto e gli allegati della pagina del progetto. Poi, come proprietario o come Membro, scegli **Condividi** nell’intestazione della pagina, apri la scheda del pannello che porta il nome della pagina e scegli **Condividi pagina**, oppure scegli **Condividi…** nel menu della pagina. Un collegamento non richiede un account e apre solo questa pagina e le sottopagine che includi; la scheda che porta il nome del progetto invita invece le persone nell’intero progetto, come descritto nel [pannello di condivisione del progetto](/docs/projects#share-panel). Il pannello di un lettore non ha una seconda scheda. Se la pagina non ha ancora un collegamento, una procedura guidata pone una domanda per passaggio:

1. **Chi può aprire il link?** Scegli **Password** o **Chiunque abbia il link**.
2. **Cosa possono fare?** Scegli **Può leggere** o **Può modificare**. Con **Può leggere**, attiva **Può commentare** per consentire ai visitatori anche di commentare.
3. **Scegli una password**: inserisci almeno otto caratteri.
4. **Cosa mostra il link?** Seleziona **Includi le sottopagine** per condividere anche le pagine sotto questa; il passaggio ne indica il numero. Senza la spunta, il loro contenuto resta fuori dal collegamento.
5. **Il link è pronto** mostra il collegamento /p/ con **Copia link**; **Apri** si trova nel menu accanto al pulsante. Su un dispositivo con un menu di condivisione di sistema, il pulsante si chiama **Condividi** e invia il collegamento da lì, mentre **Copia link** raggiunge **Apri** nel menu. Poi scegli **Chiudi**.

Un collegamento aperto a **Chiunque abbia il link** è sempre in sola lettura, quindi salta i passaggi 2 e 3. Il passaggio 4 compare solo se la pagina ha sottopagine. Un database non ha questo passaggio, perché le sue voci vengono sempre condivise insieme a esso. Il pulsante dell’ultima domanda si chiama **Condividi pagina**: prima di sceglierlo non viene condiviso nulla, e chiudere prima la procedura non condivide nulla.

Quando il collegamento esiste già, **Condividi pagina** in quella scheda e **Condividi…** aprono invece le impostazioni del collegamento, in una finestra con due pannelli. Il pannello di sinistra contiene le impostazioni: chi può aprire il collegamento, **Accesso** con **Può commentare** sotto **Può leggere**, la password e **Includi le sottopagine** con il loro numero. Nulla viene applicato finché non scegli **Salva e chiudi**; se chiudi la finestra in un altro modo, con Esc o con un clic all’esterno, il collegamento resta com’era. Il pannello di destra mostra il collegamento, con lo stesso pulsante **Copia link** o **Condividi** della procedura guidata, sopra gli **Ospiti** del collegamento.

Quando la bacheca di collaborazione del progetto è attiva, **Includi nella bacheca di collaborazione** dà al link una scheda sulla bacheca. L’interruttore si trova nell’ultimo passaggio della procedura e nelle impostazioni del link. [Aggiungere pagine, database e viste alla bacheca di collaborazione](/docs/feedback#feedback-pages-and-views) descrive ciò che vedono i visitatori.

Apri il collegamento in una sessione separata del browser senza il tuo account. Prova la password se attiva, il contenuto, le sottopagine previste e i download. Una menzione di una pagina dell’insieme condiviso mostra il suo titolo e la apre con lo stesso link; una menzione di qualsiasi altra pagina mostra **Non disponibile** e non si apre. Questo verifica che cosa ottiene un visitatore, non i tuoi permessi più ampi di membro. Se il collegamento consente commenti o modifiche, inserisci anche un nome e prova un commento o una modifica.

![Finestra Condividi pagina con Privato selezionato e opzioni con password o link.](/documentation/it/page-publish.webp)

### Consentire ai visitatori di commentare o modificare {#page-guests}

I visitatori non hanno mai bisogno di un account minddy. Per leggere servono il collegamento e, se è protetto, la sua password. In un collegamento impostato su **Può commentare** o **Può modificare**, una barra sopra la pagina chiede un nome una sola volta, dopo la password: **Indica il tuo nome per commentare.** oppure **Indica il tuo nome per commentare e modificare.** Il visitatore inserisce un nome di 60 caratteri al massimo e sceglie **Continua**; fino ad allora legge soltanto. Ciò che scrive un ospite è firmato con quel nome seguito da “(ospite)” nei commenti, nell’attività e nelle versioni. Un collegamento accetta fino a 200 ospiti.

Un ospite raggiunge la pagina condivisa e, quando **Includi le sottopagine** è attivo, le pagine sottostanti. Non vede la barra laterale del progetto né i suoi ticket, obiettivi o altre pagine. Dei membri del progetto vede solo il nome e l’avatar, mai l’indirizzo email né il ruolo: nei commenti, nelle modifiche, nelle menzioni e nelle colonne **Persone**. L’intestazione di una pagina condivisa mostra l’icona del progetto quando ne ha una. Gli ospiti non sono membri del progetto e non contano nel limite di ospiti per progetto del piano.

| Accesso | Che cosa può fare il visitatore |
| --- | --- |
| **Può leggere** | Leggere la pagina, le sottopagine condivise con essa e i loro file. |
| **Può commentare** | In più: leggere e scrivere commenti, menzionare un membro del progetto, modificare o eliminare i propri commenti e risolvere una discussione. |
| **Può modificare** | In più: modificare titolo, corpo e icona e caricare file. Quando le sottopagine sono incluse: aggiungere sottopagine e spostare nel cestino le pagine sotto la pagina condivisa. |

Nessun ospite può usare Numo o la ricerca, esportare, duplicare, aggiungere ai preferiti o condividere una pagina, ripristinare una pagina dal cestino, né spostare nel cestino la pagina condivisa stessa. Qualunque sia il livello di accesso, un ospite non vede mai la cronologia delle versioni della pagina né la sua attività, e non può ripristinare una versione: il suo pannello mostra solo i commenti, nelle pagine e nei database. In un database condiviso, un ospite con un link impostato su **Può modificare** modifica i valori delle celle, le voci e le colonne come in una pagina; con **Può leggere** o **Può commentare**, la tabella resta in sola lettura ([che cosa consente la sola lettura](/it/documentazione/databases#entry-actions)).

In una pagina condivisa, il menu delle menzioni elenca gli ospiti del link tra le persone, accanto ai membri del progetto, ciascuno come “Nome (ospite)”. Un membro che modifica o commenta la pagina vi trova gli ospiti dei link alle pagine del progetto. Un ospite vede i membri, gli altri ospiti del proprio link e le pagine del ramo condiviso. Menzionare un ospite ne mostra il nome nel testo ma non gli invia alcuna notifica, perché un ospite non ha né account né Posta in arrivo. Menzionare un membro in un commento gli invia una notifica; la Posta in arrivo e la notifica push di quel membro indicano l’ospite come “Nome (ospite)”. Un ospite che modifica vede i cursori e le selezioni dei membri e degli altri ospiti che modificano la stessa pagina, e loro vedono i suoi, con il suo nome. La pagina che un ospite ha aperta segue le modifiche degli altri entro circa due secondi.

Il pannello di destra delle impostazioni del collegamento elenca i suoi **Ospiti**: tutti coloro che si sono uniti al collegamento con un nome, con la loro ultima attività, a partire dalla più recente. L’elenco è una cronologia. Conserva gli ospiti la cui sessione è terminata, anche dopo un cambio di password o di accesso. Per un collegamento che non ha mai consentito commenti o modifiche, non elenca nessuno, perché chi legge non inserisce un nome. Un ospite la cui sessione funziona ancora ha un pulsante **Rimuovi**. **Rimuovi** chiede conferma, poi termina la sessione di quell’ospite. Chi conosce ancora la password può unirsi di nuovo; cambiala per impedirlo. Se cambi la password o l’accesso, tutti gli ospiti vengono disconnessi: inseriscono di nuovo la password e il loro nome. Una sessione di ospite inutilizzata per 30 giorni termina da sola. Il proprietario del progetto segue tutti i collegamenti del progetto e le loro visite nella [scheda **Condivisione**](/docs/projects#shared-items) delle impostazioni del progetto.

### Revocare e controllare {#revoke-page}

Torna alle impostazioni del collegamento, scegli **Interrompi condivisione** in fondo al pannello di sinistra e conferma: il vecchio collegamento smette di funzionare, la finestra si chiude e, condividendo di nuovo, si riparte dalla procedura guidata e si crea un nuovo collegamento. Dopo la revoca riuscita, apri il vecchio collegamento in modo anonimo e verifica che l’accesso sia negato. Copie o schermate già ricevute non possono essere ritirate. Gli URL di download dei file già forniti da una pagina condivisa vengono firmati per un massimo di 24 ore. La revoca impedisce nuove visite alla pagina, ma quegli URL già emessi possono restare validi fino alla scadenza.

Interrompere la condivisione termina anche le sessioni degli ospiti del collegamento. Il proprietario del progetto può fermare un collegamento senza aprirne la pagina: nelle impostazioni del progetto, la [scheda **Condivisione**](/docs/projects#shared-items) offre **Disattiva link** nel menu **Altre azioni** di ogni riga.

I collegamenti delle pagine degli utenti restano `noindex` e sono separati dal manuale ufficiale indicizzato. Noindex è una politica di scoperta, non una password. Se un discendente o file è leggibile inaspettatamente, revoca prima, controlla il ramo condiviso e riprova prima di inoltrare un collegamento corretto. I file di pagine non condivise non ottengono accesso tramite un riferimento interno.

## Esportare o stampare una pagina {#import-export-and-print-pages}

Apri il menu del documento della pagina e scegli Esporta. Seleziona Markdown per una pagina (.md) o un ramo (.zip), PDF per aprire la vista di stampa oppure, se la pagina è un database, il suo archivio (.zip) o la sua tabella in CSV (.csv). Controlla l’ambito proposto prima di confermare: una pagina, il suo ramo e un archivio di database contengono elementi diversi.

Apri l’esportazione e verifica i titoli, i riquadri di avviso, i collegamenti e gli allegati necessari al lettore. Nell’esportazione, le menzioni mostrano i titoli attuali delle pagine, e le menzioni delle pagine incluse nell’esportazione diventano collegamenti relativi. L’azione PDF apre una vista di stampa leggibile senza tutta la navigazione dell’applicazione. Usa i controlli di stampa del browser per stampare o salvare un PDF. Nel menu del documento non c’è un’azione di importazione generica. Le importazioni supportate si avviano da un database vuoto, come descritto nella [guida all’importazione dei database](/it/documentazione/databases#import-a-database).


![Menu di esportazione del documento con Markdown (.md) e Stampa / PDF.](/documentation/it/page-export.webp)

### Archivi di database e limiti {#export-fidelity}

Un archivio di database (.zip) include il suo ramo: Markdown e CSV, lo schema esatto e i colori delle opzioni, valori, contenuti, date e orari, pagine annidate e contenuti dei file. Importalo in un database nuovo e vuoto per ripristinare questa struttura. Le viste salvate del database non fanno parte dell’archivio: ricreale dopo l’importazione. Duplicare un database ne conserva le viste.

CSV (.csv) scarica solo la tabella del database: una riga di intestazione con la colonna del nome e ogni proprietà, poi una riga per voce, nell’ordine del database. Le celle contengono valori semplici: le persone con il loro nome e le opzioni con la loro etichetta. Il file ignora i filtri e l’ordinamento della vista sullo schermo e non contiene né i contenuti delle voci, né i file, né lo schema. Una cella che inizia con `=`, `+`, `-` o `@` viene preceduta da un apostrofo, così un foglio di calcolo non la esegue come formula. Per spostare un database in un altro progetto, esporta invece l’archivio.

Un’esportazione non trasferisce password, credenziali dei provider di account o abbonamenti. Per spostare il lavoro di un account tra istanze, usa la guida al trasferimento dei dati dell’account. Se un formato importato non può mantenere un blocco o una proprietà esterna, controlla il risultato prima di usarlo come sostituto. Non eliminare l’originale solo perché è stato creato un file da scaricare.


## Routine per nuove voci {#entry-routines}

Il proprietario può scegliere questo database come attivatore in [Routine](/docs/scheduled-routines#conditions). Le condizioni usano le proprietà tipizzate della voce. Una voce vuota può attendere che vengano compilate. Creazione, duplicazione, importazione di database e spostamento consentito nel database contano come arrivi; il ripristino no. Eliminare una proprietà referenziata o cambiarne il tipo richiede la correzione del filtro della routine.
