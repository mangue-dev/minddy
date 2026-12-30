---
{
  "id": "pages",
  "locale": "es",
  "title": "Páginas",
  "shareHighlights": [
    {
      "text": "Páginas",
      "tone": "sky",
      "icon": "file"
    }
  ],
  "summary": "Crea y edita páginas de proyecto, gestiona la colaboración, los archivos y el historial, y comparte, exporta o imprime documentos.",
  "topic": "Páginas y bases de datos",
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
  "revision": 48,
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
    "revision": 48,
    "fact": "agent:claude-code (MIN-1425: equations drawn in published comments, messages and answers; checked against components/markdown-math.tsx, components/markdown.tsx, components/assistant/chat-message.tsx and components/ai-elements/message.tsx; covered by unit tests and a browser check; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1422: Mermaid code blocks shown as diagrams; checked against components/mermaid-diagram.tsx, components/code-block-surface.tsx and lib/mermaid-render.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1420: quotes that start with [!type] read as callouts; checked against components/pages/blocks/callout.ts and lib/pages-callout-paste.ts; covered by unit tests and a browser check in a page, an issue description and the notebook; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1421: headings 4 to 6, numbered task lists, superscript and subscript, LaTeX delimiters and YAML headers read from Markdown; checked against components/pages/blocks/heading.ts, components/scratchpad/task-markdown.ts, components/pages/script-marks.ts, components/pages/blocks/math.ts and components/pages/front-matter.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1298: log, code, data, configuration, calendar and contact files open in the plain text reader, TSV as a table; checked against lib/attachment-preview.ts, lib/server/csv-preview.ts and components/file-viewer.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: the save indicator waits before it shows; checked against components/pages/page-view.tsx and lib/use-lasting-flag.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: Enter sends a message or a comment and continues a list, table, quote or code block, long texts need Command/Ctrl+Enter, a touch screen breaks the line; checked against lib/keyboard/send-shortcut.ts, lib/keyboard/use-send-shortcut.ts and components/editor/document-editor.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry, whose settings are confirmed before the page is saved; checked against components/agent/build-actions.tsx and components/agent/use-code-agent-launcher.ts; covered by unit tests; no figure shows it); agent:claude-code (UI & UX refinements: Command/Ctrl with an arrow jumps between the sections of the / and @ menus; checked against lib/suggestion-menu.ts, components/pages/page-slash-command.tsx and components/markdown-mention.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1260: tables in the shared editor, checked against components/pages/blocks/table.ts, components/pages/table-editing.ts, components/pages/table-html.ts, components/editor/table-controls.tsx, components/pages/table-commands.ts, components/pages/table-to-database.ts, lib/database-import/from-table.ts and messages/es.json, and in component tests; rest of the article unchanged; no figure affected); agent:claude-code (December UI refinements: the preview of an external link also opens in editors, on hover only, checked against components/editor/link-preview.tsx and in the issue form; figure page-file-states recaptured: file blocks are gray cards without a border, shown with response-only demonstration files on the Aurora demo; checked against components/pages/blocks/file-view.tsx; text unchanged); agent:claude-code (MIN-1245: Previous file and Next file between the images of one text in the reader opened from an image block, checked against components/pages/blocks/image-view.tsx, components/image-viewer.tsx and messages/es.json; rest of the article unchanged; no figure affected); agent:claude-code (agent image icons: es text updated from the English revision 35: the icon paragraph now says Numo and MCP agents can use an image they uploaded to the project or found in one of its texts, copied into a file of the page and reduced like an uploaded image, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/page-icon-upload.ts, lib/server/document-images.ts, lib/server/assistant/tools/pages.ts, lib/server/mcp/page-tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: es text updated from the English revision 34 (the task menu's Agent submenu, Shift+A and Shift+P, the section Agent entry of the block menu, page icons set by Numo and minddy MCP agents); facts as reviewed in en); agent:claude-code (link preview cards: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1153: the page and database icon picker with its Emoji, Icon and Upload tabs, the icon search, image upload and site icon import, the 256-pixel reduction, Remove, where the icon shows and what a Markdown export keeps, checked against components/pages/page-icon-picker.tsx, components/pages/page-icon-grid.tsx, components/page-icon.tsx, lib/page-icon.ts, lib/server/page-icon-upload.ts, lib/pages-markdown.ts and messages/en.json, with their unit tests; not exercised in a browser; no figure shows the picker, existing figures kept); agent:claude-code (MIN-1152 list item comments: translation of the English revision; facts as reviewed in en); agent:claude-code (favorites order: translation of the English revision; facts as reviewed in en); agent:claude-code (email links in editors: the link menu of a mailto link shows Send an email and Copy address, which copies the address without the mailto: scheme, checked against components/markdown-link-menu.tsx, lib/markdown-link.ts, lib/markdown-link.test.ts and messages/*.json; not exercised in a browser; no figure shows the link menu, existing figures kept); agent:claude-code (MIN-1079: export section and database export limits extended with the CSV (.csv) table of a database, its columns, row order, plain values, formula apostrophe and what it leaves out, checked against lib/server/database-export.ts, lib/server/pages-export.ts and their tests, components/pages/page-document-actions.tsx and messages/*.json; exercised in a browser on a local candidate against the preview database; the export menu figure shows a plain page and is unaffected; no screenshot recaptured); agent:claude-code (MIN-1089: header Share now opens the project share panel; link sharing moved to the panel's second tab, named after the page, reached through Share page; the Share… menu entry is unchanged; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/es.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the link to /docs/projects#share-panel relies on the section added to the projects article by the same change; figure publish-a-page-steps (page-publish.png) still shows the unchanged Share page dialog, not recaptured); agent:claude-code (MIN-1065 second follow-up: corrects two statements of the earlier pass; a guest on a Can edit link editing a shared database, and the link's guests listed among the people of the mention menu for members and guests and mentioned without a notification, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/es.json; no figure affected); agent:claude-code (MIN-1065 follow-up: the Share…, Share page and Stop sharing labels of the page sharing dialog, formerly Publish…, Publish page and Unpublish, checked against messages/es.json; what a guest sees (comments only, never the activity or the versions), member names and avatars, the guest mention menu, the guest's name in notifications, live cursors and the project icon in the shared header written from the ticket's change description, with the two-second catch-up checked against lib/use-page-collaboration.ts; not exercised in a browser for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) still shows the former dialog title and needs recapturing, and its alt text now names the Share page dialog); agent:claude-code (MIN-1065: access levels of a publication link, share guests, the guest list of the publication dialog, the always-included entries of a published database and the pointer to the Shared items tab, checked against docs/security/project-roles.md section 8, components/pages/page-publish-dialog.tsx, components/pages/share-shell.tsx, lib/server/page-actor.ts, lib/server/share-guests.ts and lib/server/view-shares.ts; labels checked against messages/es.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) is stale, it still shows the dialog's previous description sentence and needs recapturing, while its alt text and caption stay accurate; other figures unaffected and kept); agent:claude (MIN-879: mention hover cards per type and the backlink and page resource cards checked against components/mention-hover-card.tsx, lib/server/mention-preview.ts, app/api/mentions/preview/route.ts and components/pages/page-backlinks.tsx; existing figures unaffected and kept; no capture taken); agent:claude (context mentions and the link menu: source review of lib/use-context-mentions.ts, components/mention-chip.tsx, components/mention-suggest.tsx and components/markdown-link-menu.tsx; sentences added on the contextual sections of the @ menu, the issue plan mention, truncated mentions, MCP logos and the link menu; no browser walkthrough, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 3 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 5 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude (MIN-1002: block comment thread rewritten against components/pages/page-comment-thread.tsx, components/pages/block-comments.ts and components/pages/page-comment-layer.tsx, and walked through in a browser on a local build: popover under the passage, badge and passage clicks, unsent text, phone sheet; thread resolution and margin threads then documented against components/pages/page-comment-margin.tsx and components/pages/page-activity.tsx, walked through at a wide and a narrow window; existing figures unaffected and kept); agent:claude (MIN-1031: Numo answering and resolving page threads documented against lib/server/assistant/tools.ts, lib/server/assistant/execute-tool.ts and lib/server/assistant/tool-policy.ts; covered by tests, no browser walkthrough; no figure affected); agent:claude (MIN-1036: the mention sentence on MCP logos extended to the site icon of a server added by hand, against lib/mcp-catalog.ts and components/mcp-service-logo.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: the `@` menu of descriptions, comments, pages and routine instructions now lists the people and pages of every project, documented against lib/use-mention-sources.ts and lib/use-mention-sources.test.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: backlinks from issues, objectives and pages of other projects, written from typed mentions and filtered by the reader's project access, documented against lib/server/page-links.ts, lib/server/page-backlinks.ts, lib/server/page-tools.ts and their tests; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/pages/page-share-wizard.tsx, components/pages/page-publish-dialog.tsx, components/share-board-switch.tsx and messages/*.json; the switch was seen in the link settings of a database in a browser on a local candidate, not on the wizard's last step; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060: Open in the menu of the Copy link button on the wizard's last step, checked against components/pages/share-choices.tsx and messages/*.json and seen in the link settings in a browser on a local candidate; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (es MIN-1425 sentence self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1422 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1420 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1421 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1298 format list written in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (es notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1333 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1260 table paragraph, written from the English revision 38 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es December UI refinements link preview sentence written from the English source in the locale's register and glossary, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1245 sentence, written from the English revision 36 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es agent image icon sentence translated from en revision 35, informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es UI refinements passages translated from en revision 34, informal register and locale glossary, labels taken from messages/es.json; self-reviewed; agent review, not human acceptance); agent:claude-code (es link preview sentence, translated from the English revision in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1153 paragraph on page icons, written from the English source with the catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1152 list item comment sentence, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es favorites order passage, translated from the English revision in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es email link menu sentence, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1079 CSV export passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1089 share panel passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1065 publication access, guest and guest-list paragraphs, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude (es sentences translated from en revision 23 with the glossary register; agent self-review, not human acceptance); agent:claude (es context-mention and link-menu sentences translated from en revision 24 with catalog UI labels, glossary and register; agent self-review, not human acceptance); agent:claude (es comment-thread sentences translated from en revision 25 with catalog UI labels, glossary and register; agent self-review, not human acceptance); agent:claude (es Numo thread sentence translated from en revision 26 with glossary and register; agent self-review, not human acceptance); agent:claude-code (MIN-1060 follow-up: es label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: es changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance)",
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
    "Crear una wiki del proyecto",
    "Escribir una página con bloques y menciones",
    "Discutir una página y resolver conflictos",
    "Adjuntar y recuperar archivos de páginas",
    "Examinar y restaurar una versión de página",
    "Compartir una página y revocar su enlace",
    "Exportar o imprimir una página"
  ],
  "figures": [
    {
      "id": "create-and-organize-pages-steps",
      "kind": "screenshot",
      "src": "/documentation/es/page-create-menu.webp",
      "alt": "Menú de creación con Nueva página y Nueva base de datos.",
      "caption": "Utiliza los controles de páginas del proyecto para elegir un documento o una base de datos.",
      "revision": 48,
      "reviewed": true,
      "capturedAt": "2026-10-20",
      "viewport": [
        243,
        129
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "page-editor-steps",
      "kind": "screenshot",
      "src": "/documentation/es/page-editor.webp",
      "alt": "Página de demostración con títulos, párrafos, casillas de tareas y una mención a un ticket.",
      "caption": "Los títulos, las tareas y la mención AUR-2 estructuran la página. El contenido es un ejemplo de demostración.",
      "revision": 48,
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
      "src": "/documentation/es/page-comments.webp",
      "alt": "Actividad de la página todavía sin eventos y el campo de comentario vacío.",
      "caption": "Consulta la actividad y escribe un comentario en el campo. En este ejemplo no se ha enviado ninguno.",
      "revision": 48,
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
      "src": "/documentation/es/page-file-states.webp",
      "alt": "Página de demostración con una carga incompleta y un archivo guardado de 67 bytes que ofrece Descargar.",
      "caption": "Comprueba el estado real del archivo: el segundo adjunto está disponible y la primera carga incompleta no.",
      "revision": 48,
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
      "src": "/documentation/es/page-history-preview.webp",
      "alt": "Pestaña Versiones con un estado anterior desplegado, su autor, Restaurar y el aviso de conservación durante 30 días.",
      "caption": "Previsualiza un estado guardado y compáralo con la página actual antes de restaurarlo.",
      "revision": 48,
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
      "src": "/documentation/es/page-publish.webp",
      "alt": "Diálogo Compartir página con Privado seleccionado y opciones de contraseña o enlace.",
      "caption": "Privado mantiene la página dentro del proyecto. Revisa quién debe verla antes de compartir la página.",
      "revision": 48,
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
      "src": "/documentation/es/page-export.webp",
      "alt": "Menú de exportación del documento con Markdown (.md) e Imprimir / PDF.",
      "caption": "Elige Markdown para descargar el documento o Imprimir / PDF para abrir la vista de impresión.",
      "revision": 48,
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
      "src": "/documentation/es/file-preview.webp",
      "alt": "Visor CSV a toda ventana con tareas de ejemplo, un botón Cerrar grande y el menú Acciones del archivo con Descargar, Cambiar nombre y Eliminar.",
      "caption": "El visor compartido coloca Cerrar debajo de la vista previa. El menú Acciones del archivo ofrece Descargar y, con los permisos necesarios, Cambiar nombre y Eliminar.",
      "revision": 48,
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

Las páginas forman el wiki de un proyecto, con documentos, subpáginas y entradas de bases de datos. Puedes organizar y editar el contenido, colaborar, gestionar archivos y versiones, compartir una rama o exportarla. Las importaciones comienzan en una base de datos vacía; sigue la [guía de bases de datos](/es/documentacion/databases#import-a-database).

## Crear una wiki del proyecto {#create-and-organize-pages}

Abre Páginas en un proyecto como propietario o como Miembro; los lectores pueden abrir las páginas, pero no crearlas. Usa el menú + y elige una página para un documento o una base de datos para una lista estructurada. Pon un título útil y escribe la especificación, decisión o procedimiento que deba conservar.

Crea subpáginas para documentos relacionados y utiliza los controles del árbol para moverlas o reordenarlas. Una página no puede ser descendiente de sí misma. **Contraer todo**, junto al + en la parte superior del árbol, cierra todas las ramas abiertas; está disponible mientras haya al menos una rama abierta. Duplicar una página crea contenido nuevo, no una referencia actualizada al original. Revisa la rama duplicada antes de editarla o compartirla. Para crear una subpágina mientras escribes, teclea `/` y elige **Subpágina**: minddy crea la página hija bajo la actual, inserta su mención en el cursor seguida de un espacio y abre la nueva página en el panel lateral, junto a la página en la que escribes; elige **Ampliar** para abrirla completa. Puedes seguir escribiendo después de la mención en la misma línea, como después de cualquier mención. Una página creada desde la barra lateral se abre completa. Una página más antigua puede mostrar todavía bloques de subpágina: la primera vez que la abre alguien que puede editarla, cada bloque se convierte en una línea que solo contiene la mención de la hija, y los comentarios y enlaces de bloque siguen apuntando a ella. Abrirla como lector no convierte nada. Al duplicar una página con sus subpáginas, las menciones de las páginas copiadas apuntan a las copias, incluidas las menciones dentro de una frase.

### Favoritos y eliminación {#page-tree}

Marca una página como favorita para mostrarla al principio del árbol del proyecto. Arrastra una página justo encima o debajo de una favorita para añadirla a favoritos en ese lugar, o arrastra una favorita encima o debajo de otra para reordenarlas; arrastra una favorita hacia el resto del árbol para quitarla, y se queda donde la sueltes. Estos favoritos se comparten dentro del proyecto, a diferencia de una nota privada del cuaderno. Enlaza una página a una incidencia cuando el documento actual sea contexto de la tarea; el título del recurso sigue los cambios de nombre de la página. En el menú `…` de la página abierta, **Copiar** ofrece **Copiar enlace** y **Copiar el contenido de la página**, que copia el título y el cuerpo en Markdown (no se ofrece en una base de datos). Comando+Mayús+L en macOS o Ctrl+Mayús+L en Windows/Linux copia el enlace de la página abierta.

La eliminación envía a la papelera las páginas para las que se admite la recuperación. Desde un menú de página, **Mover a la papelera** pide confirmación antes, nombrando la página y cuántas subpáginas se van con ella; se pueden restaurar desde la papelera durante 30 días. Borrar una mención nunca mueve una página a la papelera. Mover una página hija a la papelera desde el árbol quita de la página principal la línea que solo contiene su mención; al restaurar la página, esa línea vuelve al final de la página principal, salvo que esta aún la mencione en otro lugar. Una mención dentro de una frase nunca se quita. Comprueba la rama seleccionada antes de eliminar y recupera una página perdida en lugar de recrearla cuando quieras conservar su contenido. Las entradas con valores de base de datos guardados se pueden reordenar dentro de su base, pero no mover fuera de ella. Si se rechaza un movimiento, examina jerarquía y tipo de entrada en lugar de forzarlo con intentos repetidos.


![Menú de creación con Nueva página y Nueva base de datos.](/documentation/es/page-create-menu.webp)

Mantén pulsada Mayús y haz clic en páginas del árbol para seleccionar varias; el clic las selecciona en lugar de abrirlas en una ventana nueva, y un clic en el espacio vacío del árbol borra la selección. **Acciones** en la barra flotante, o Command+K en macOS o Ctrl+K en otros sistemas, las convierte en incidencias en una sola conversación con Numo, que crea una incidencia por página, las añade a favoritos o las quita, o las mueve a la papelera con sus subpáginas tras una confirmación. **Pregúntale a Numo** abre Numo con todas las páginas seleccionadas en su contexto.

## Convertir una página en incidencia {#promote-page-to-issue}

Cuando una página describe trabajo pendiente, el propietario o un Miembro puede convertirla en una incidencia con Numo. Los lectores no ven esta acción. Necesitas tener uso de IA disponible o una clave personal compatible.

1. Elige **Convertir en incidencia** en el menú de la página en el árbol (`…` o clic derecho en la fila) o en el menú `…` de la página abierta (**Opciones de la página**). La misma acción aparece para una entrada de base de datos abierta en el panel lateral y en el menú del tirador de una sola entrada, como explica la [guía de bases de datos](/es/documentacion/databases#entry-actions).
2. Si la página abierta tiene cambios sin guardar, minddy los guarda primero. Si ese guardado falla, minddy indica que no se pudo guardar la página y Numo no se abre. Vuelve a convertir la página cuando se haya guardado.
3. Numo se abre en el proyecto de la página, con la página como contexto, y recibe una solicitud para leer su título, su contenido y, en una entrada de base de datos, sus propiedades. Si la página no es clara, o si una base de datos deja ambiguo el alcance de la incidencia, Numo hace preguntas antes de crear nada. Respóndelas en la conversación.
4. Numo crea una sola incidencia y le adjunta la página. Abre la incidencia y comprueba su identificador, su alcance, sus propiedades y la página adjunta.

A diferencia de una tarea del cuaderno llevada al proyecto, la página no se elimina: sigue en su lugar en el árbol, con su contenido y sus subpáginas. Si la creación falla o el resultado queda ambiguo tras un error de red, busca la incidencia antes de volver a convertir la página.

## Escribir una página con bloques y menciones {#page-editor}

Abre la página y edita su título o cuerpo como propietario o como Miembro. Los lectores pueden abrir y leer las páginas, pero no pueden editarlas, importarlas, duplicarlas, añadirlas a favoritos ni compartirlas, ni restaurar una versión. Usa el menú de comandos de barra y los controles de formato para insertar encabezados, texto, listas con viñetas, numeradas y de tareas, citas, avisos, bloques de código, ecuaciones, tablas, divisores, desplegables (secciones plegables), subpáginas, imágenes, vídeos y archivos. Un aviso puede tener un icono emoji y un color de la paleta; elígelos para distinguir información útil, no como única forma de comunicar una advertencia. Una **Ecuación** se escribe en LaTeX y se muestra con KaTeX. Elígela en el menú `/` para una ecuación en su propia línea, o escribe LaTeX entre `$$` dentro de una frase, como `$$x^2$$`, para una ecuación en el texto. Haz clic en una ecuación para editar su LaTeX con una vista previa en directo, en una ventana emergente en el ordenador o en un panel inferior en el teléfono. El LaTeX que no se puede mostrar aparece en rojo con un mensaje, y guardar una ecuación vacía la elimina. Las ecuaciones también aparecen en las descripciones, los comentarios, el cuaderno de tareas y las conversaciones con Numo.

Un bloque de código cuyo lenguaje es **Mermaid** muestra el diagrama que describe su texto. Usa **Mostrar el código** y **Mostrar el diagrama**, en la parte superior del bloque, para pasar de uno a otro; el código sigue visible después de editarlo. Si el texto tiene un error, el bloque muestra el código y la línea que hay que corregir. Los diagramas también aparecen en las descripciones, los comentarios, el cuaderno de tareas y las respuestas de Numo. Tu navegador los dibuja sin enviar su texto a otro servicio.

Elige **Tabla** en el menú `/` o pega una tabla Markdown. También puedes escribirla: una fila de encabezado como `| Nombre | Edad |`, luego `| --- | --- |` en la línea siguiente e Intro. Tab pasa a la celda siguiente, Intro a la de abajo, y ambas añaden una fila al final de la tabla; Intro en una última fila vacía sale de la tabla. Mayús+Intro salta de línea dentro de una celda. Señala una celda para mostrar una línea fina encima de su columna y junto a su fila. Cerca del borde de la tabla, esa línea se convierte en un tirador: arrástralo para mover la columna o la fila, o haz clic en él para alinear, insertar, mover, duplicar, borrar el contenido o eliminar, lo que pide confirmación. En una pantalla táctil los tiradores siguen al cursor, y Alt+F10 llega a ellos con el teclado. Una celda contiene texto, enlaces, menciones, ecuaciones en el texto e imágenes: una lista, un encabezado o un bloque de código pegados se convierten en líneas de texto, y una celda combinada pegada desde otra aplicación se divide. Las descripciones de incidencias, los comentarios y el cuaderno admiten tablas de la misma forma.

Arrastra la línea entre dos columnas para ajustar el ancho de la que está a su izquierda y haz doble clic en ella para volver al ancho predeterminado. Una tabla más ancha que el texto se desplaza en horizontal. Cerca del borde derecho o inferior de la tabla aparece una barra **+**: haz clic en ella para añadir una columna o una fila, o arrástrala para añadir varias. Mientras arrastras se muestra el tamaño de la tabla, por ejemplo 2 × 4 para dos columnas y cuatro filas. Si arrastras hacia atrás, se quitan las que están vacías.

**Convertir en base de datos**, en el menú del tirador de una tabla, crea una [base de datos](/es/documentacion/databases) bajo la página y pone un enlace a ella en lugar de la tabla. La primera fila da los nombres de las columnas y la primera columna los títulos de las entradas. Una columna que solo contiene números, fechas o marcas de verificación toma ese tipo; las demás contienen texto o, para un estado o una categoría, una selección. Deshacer recupera la tabla y deja la base de datos en su sitio. Una tabla con imágenes se queda en la página, con el enlace debajo. Los invitados de una página compartida no tienen esta acción.

El menú de una tarea (`…`), que también abre un clic derecho sobre la tarea, cambia su estado, ofrece **Convertir en incidencia** con Numo y entrega la tarea a un agente de código desde su submenú **Agente**: **Iniciar un agente**, para ejecutar el [agente de código](/docs/code-agent#start-code-conversation) de minddy en uno de tus ordenadores, **Abrir en** cada aplicación de agente conectada al MCP de minddy, o **Copiar como prompt**. El prompt nombra la página e incluye la tarea, sus subtareas y los encabezados que tiene encima. **Iniciar un agente** se ofrece cuando puedes escribir en el proyecto de la página y uno de tus ordenadores puede ejecutar el agente; cuando confirmas sus ajustes, minddy guarda los cambios pendientes de la página y, si ese guardado falla, aparece **No se pudo guardar la página.** y no empieza nada. Mientras el puntero está sobre una tarea, Mayús+A inicia en ella el agente de código y Mayús+P la entrega a la primera aplicación conectada, o la copia si no hay ninguna conectada. Para entregar una sección completa, selecciona un encabezado del nivel superior de la página, no dentro de un aviso ni de una lista, y abre su menú de bloque: **Agente** ofrece los mismos destinos para el encabezado y todo lo que hay debajo, hasta el siguiente encabezado del mismo nivel o de uno superior. Si **Iniciar la incidencia o la tarea cuando copio su prompt** está activado en **Ajustes de la cuenta** → **Incidencias**, las tareas pendientes de lo que entregas pasan a en curso.

Haz clic en **Añadir icono** encima del título, o en el icono de una página que ya tiene uno, para darle a una página o a una base de datos su propio icono. El selector tiene tres pestañas. **Emoji** muestra los emoji, con un buscador. **Icono** muestra dibujos por categoría, con un buscador por su nombre (en inglés) y su categoría. **Subir** toma una imagen que eliges con **Subir una imagen** o sueltas sobre el panel, o el icono de un sitio cuya dirección escribes bajo **O usa el icono de un sitio** antes de elegir **Importar**. Una imagen subida se reduce a un cuadrado de 256 píxeles y se guarda con la página: quien puede abrir la página la ve. **Eliminar** quita el icono. El icono aparece dondequiera que aparezca la página: el árbol de páginas, la ruta de navegación, las pestañas, las menciones y la búsqueda. Una exportación en Markdown conserva un icono emoji y deja fuera un dibujo o una imagen. Numo y los agentes conectados mediante el MCP de minddy pueden poner el icono al crear o modificar una página: un emoji, un dibujo o el icono de un sitio cuya dirección indiquen. Si el sitio no tiene icono, la página conserva el suyo. También pueden usar una imagen que hayan subido al proyecto o encontrado en uno de sus textos: se convierte en un archivo de la página, reducida como una imagen que subes tú.

El menú `/` agrupa los bloques en **Bloques básicos**, **Listas** y **Bloques avanzados**, y el menú `@` agrupa por tipo lo que puedes mencionar, como **Personas**, **Incidencias** o **Páginas**. Mientras un menú está abierto, la `/` o la `@` y lo que escribes después se muestran en el texto como una etiqueta resaltada, con **Escribe para buscar** hasta que escribes una letra. Las flechas recorren todas las secciones, e Intro o Tab elige. Comando+Flecha arriba o abajo, o Ctrl en Windows/Linux, salta de una sección a otra. Pulsa Escape, escribe dos espacios seguidos o elige **Cerrar menú**, al final del menú, para cerrarlo: lo que escribiste queda como texto normal. Un espacio justo después de la `/` o la `@` sola también cierra el menú. Una vez que escribes una búsqueda, un solo espacio forma parte de ella, así que `/lista con viñetas` o `@Camille Roy` se buscan tal como los escribes. El menú también se cierra cuando la búsqueda no encuentra nada, salvo que una búsqueda por el sentido siga en curso.

Utiliza menciones para enlazar incidencias, objetivos, personas o páginas relevantes. Escribe `@` seguido de un identificador, un nombre o un título, que puede contener espacios sueltos; el menú se cierra de las mismas formas que el menú `/`, y al elegir un elemento. El menú lista las personas y las páginas de todos tus proyectos, primero las del proyecto actual; una página de otro proyecto va seguida del nombre de su proyecto. Los proyectos ocultos no aparecen. Una palabra que describe el trabajo en lugar de nombrarlo también muestra incidencias encontradas [por el sentido](/docs/navigation#search-by-meaning) bajo **Relacionadas por significado**, después de las coincidencias de texto. Los enlaces inversos ayudan a encontrar páginas que hacen referencia a la actual. Incluyen incidencias, objetivos y páginas de otros proyectos que mencionan la página, visibles solo para quien puede abrirlos. Un enlace aporta contexto, no acceso a un objeto privado de otro proyecto. La mención de una página que aún no tiene título muestra **Sin título**.

En cuanto escribes `@`, el menú también muestra el cuaderno de tareas y tus ciclos actual y próximos en **Planificación** (los ciclos solo si están activados), tus rutinas, las skills del repositorio del proyecto, tus servidores MCP conectados y las pull requests, primero las abiertas. Lo que está vinculado al texto que escribes aparece primero, cada cosa en su sección: en una página, sus subpáginas en **Subpáginas**; en una incidencia o un objetivo, su elemento padre, sus subincidencias y los elementos que lo bloquean, que bloquea o relacionados en **Relaciones**, y su fecha límite, o la fecha objetivo del objetivo, en **Esta incidencia** o **Este objetivo**. En la descripción de una incidencia, y solo ahí, **Esta incidencia** también ofrece el **Plan** de la incidencia: su píldora muestra **Plan** seguido del identificador, como `Plan: MIN-42`, y al hacer clic en ella el panel de la incidencia pasa a la pestaña **Plan**. Los servidores MCP muestran el logotipo de su proveedor, o el icono de su sitio si es un servidor que añadiste tú, y una mención cuyo nombre es más largo que la línea se acorta con puntos suspensivos. Una mención solo guarda aquello a lo que apunta, nunca un nombre: cada lector ve el nombre actual del destino, y un destino que no puede abrir aparece como **No disponible**. Escribe una fecha después de `@`, como `@hoy`, `@mañana`, `@próximo lunes`, `@en 3 semanas`, `@15 noviembre` o `@mañana 9h`, y elígela en **Fechas**. La fecha queda fijada al escribirla: muestra **Hoy**, **Mañana** o **Ayer** mientras está así de cerca, y después la fecha completa. Haz clic en una fecha en un editor para cambiarla o añadir una hora. Una mención de fecha no envía ningún recordatorio. Las tildes y las palabras completas son opcionales: `@jueves en 2 semanas`, `@pasado manana` o `@15 nov` también funcionan, igual que las horas dichas con palabras, como `@mañana a las 8 y media` o `@viernes a las 9 menos cuarto`. Se tolera una errata por palabra, dos en una palabra larga: `@mañna a las 8 y media` se lee igual. Escribe `@fecha` para abrir el selector de fecha en la fecha y la hora actuales. Cuando una mención muestra una fecha completa, al pasar el puntero indica cuánto falta o cuánto ha pasado, como «dentro de 3 semanas». El compositor de Numo y la instrucción de las rutinas ofrecen las mismas menciones, fechas incluidas. Deja el puntero sobre cualquier otra mención para ver más sin salir de lo que lees: una incidencia muestra su tarjeta completa, un objetivo su estado, su progreso, sus incidencias y sus relaciones, una página, una rutina, un skill o el cuaderno de tareas sus primeras líneas, una base de datos sus primeras filas, una persona su correo y su rol en el proyecto, una pull request la misma tarjeta que en un ticket, con su repositorio, su estado, su título y sus comprobaciones, un servidor MCP conectado si tiene la sesión iniciada y cuántas herramientas ofrece, un ciclo su progreso, y un proyecto sus miembros y sus roles. Al hacer clic en la tarjeta se abre lo mismo que con la mención. La mención de una pull request toma el color de su estado: gris en borrador, verde abierta, morada una vez fusionada, roja cerrada. Una mención que no puedes abrir no muestra nada más. Los enlaces inversos, las páginas adjuntas a una incidencia o a un objetivo, las relaciones, el objetivo de una incidencia y las personas de la actividad y las estadísticas muestran la misma tarjeta; un agente MCP en la actividad muestra de quién es la clave que usó.

Al hacer clic en la mención de una página, un enlace inverso, una página adjunta a una incidencia o a un objetivo, o un enlace a una página en un comentario o una respuesta de Numo, esa página se abre en un panel lateral sobre lo que estabas leyendo. Léela o edítala ahí, elige **Ampliar** para abrir la página completa o cierra el panel para volver. La flecha junto a **Ampliar** ofrece **Abrir en una pestaña nueva**, que guarda primero tus cambios y deja el panel abierto. Entre **Ampliar** y cerrar, el menú **Opciones de la página** (`…`) del panel ofrece las mismas acciones que en la página completa; mover la página a la papelera desde ahí cierra el panel y te deja en la página de debajo. Una base de datos también se abre en el panel, con la barra de herramientas compacta que describe la [guía de bases de datos](/docs/databases#database-display); una entrada abierta desde su tabla ocupa su lugar, y **Volver**, arriba a la izquierda del panel, regresa a la tabla. Deja el puntero sobre un enlace a otro sitio web en una página, una descripción, el cuaderno de tareas, un comentario o una respuesta de Numo para ver una vista previa de la página, con su imagen, título, descripción y sitio; en un comentario o una respuesta, llegar al enlace con la tecla Tab también la muestra. En una pantalla táctil, un toque abre el enlace directamente.


![Página de demostración con títulos, párrafos, casillas de tareas y una mención a un ticket.](/documentation/es/page-editor.webp)

### Dar formato al texto y escribir en el teléfono {#editor-formatting}

Las páginas, las descripciones, los comentarios y el cuaderno de tareas comparten el mismo editor. Selecciona texto, o bloques enteros como se describe más abajo, para abrir la barra de selección. Su primera fila muestra el tipo de bloque actual: elígela para abrir **Convertir en** y cambiar el bloque. Después vienen **Color**, para el texto o el fondo, **Negrita**, **Cursiva**, **Subrayado**, **Tachado**, **Código**, **Añadir enlace** (o **Quitar enlace** sobre un enlace), **Ecuación en línea**, que convierte el texto seleccionado en una ecuación en línea o lo devuelve a texto, **Borrar formato** y **Copiar**, que copia la selección. En un ordenador, una fila **Pregúntale a Numo** envía el pasaje a Numo, como se describe en la [guía de Numo](/es/documentacion/numo#work-with-numo), y en una página una fila **Comentar** ancla un comentario a la selección. **Convertir en** marca solo el tipo del bloque que contiene la selección. En las listas de colores, aquí y en el menú del bloque, cada color aparece con su nombre, escrito en ese color o sobre ese fondo. Hacer clic fuera del editor termina la selección y oculta la barra, igual que elegir **Comentar**. Las descripciones emergentes muestran los atajos: Comando+B, Comando+I, Comando+U, Comando+Mayús+S y Comando+E en macOS, o Ctrl con las mismas teclas en Windows/Linux. En un editor, Comando/Ctrl+B pone el texto en negrita; fuera de él, sigue mostrando u ocultando la barra lateral. En un bloque de código, la barra solo muestra el tipo de bloque, **Color**, **Copiar**, **Pregúntale a Numo** y **Comentar**: un color de texto sustituye el resaltado de sintaxis del código, un color de fondo lo conserva y el color predeterminado lo restablece. Los colores de texto y de fondo no se conservan en Markdown. La barra sigue el pasaje seleccionado mientras la página se desplaza y se cierra en cuanto el pasaje sale de la vista. Al hacer clic en un enlace en un editor se abre un menú con **Editar enlace**, **Abrir enlace**, **Copiar enlace** y, al final, **Quitar enlace**, que quita el enlace pero conserva su texto; deshacer restaura el enlace. En una dirección de correo, el menú muestra **Enviar un correo**, que abre tu aplicación de correo, y **Copiar dirección**, que copia solo la dirección, en lugar de **Abrir enlace** y **Copiar enlace**.

Mayús+Intro empieza una línea nueva dentro del mismo bloque. En un comentario, una respuesta o un mensaje a Numo o a un agente, Intro envía; dentro de una lista, una tabla, una cita o un bloque de código, continúa ese bloque. Un texto largo, como la descripción de un formulario de creación, las instrucciones de un agente o la revisión de una pull request, solo se envía con Comando/Ctrl+Intro, que también envía en los demás casos y nunca inserta un salto de línea. En una pantalla táctil, Intro inserta un salto de línea y el botón envía.

Para seleccionar bloques enteros, arrastra de un bloque a otro o traza un rectángulo de selección desde fuera del texto: pulsa en el margen junto a él o en el espacio vacío bajo la página y arrastra sobre los bloques. Se selecciona cada bloque que toca el rectángulo; un clic ahí sin arrastrar sigue colocando el cursor en esa línea, y Escape cancela el rectángulo. Cada bloque al que llegas se resalta con esquinas redondeadas, en el color del texto seleccionado. Cuando hay un solo bloque seleccionado, la barra de selección se abre encima: sus acciones (**Convertir en**, **Color**, **Negrita** y los demás formatos, **Copiar**, **Pregúntale a Numo**, **Comentar**) se aplican al bloque, y después de **Convertir en** sigue seleccionado para que puedas encadenar otra acción. Con varios bloques seleccionados, la barra no aparece: abre el menú del control de un bloque seleccionado, que actúa sobre todos. Mayús+clic en otro bloque, o Mayús+flecha arriba y Mayús+flecha abajo en el borde de un bloque, amplían la selección por bloques enteros. Escape selecciona el bloque en el que escribes, y Escape otra vez borra la selección. Comando+A en macOS o Ctrl+A en Windows/Linux selecciona primero el texto del bloque en el que estás, también en un bloque de código, y al pulsarlo otra vez, todos los bloques. Con bloques seleccionados, la flecha arriba y la flecha abajo seleccionan el bloque de encima o de debajo, Mayús+flecha arriba y Mayús+flecha abajo añaden o quitan bloques, Retroceso o Supr los elimina, Comando/Ctrl+C los copia, Comando/Ctrl+X los corta, e Intro en un solo bloque pone el cursor al final; escribir no hace nada. El menú del bloque actúa sobre todos los bloques seleccionados. Escribe en el campo de búsqueda del menú del bloque para llegar a cualquiera de sus acciones, incluidos los tipos de bloque y los colores: una entrada de un submenú muestra su ruta, por ejemplo **Convertir en** › **Encabezado 1**. Las imágenes, los archivos, los bloques de código, las ecuaciones, los divisores, las menciones y el código en línea muestran el mismo resaltado cuando están seleccionados, solos o dentro de una selección. Mientras escribes o editas un comentario, Escape sigue cerrándolo o cancelándolo. En una pantalla táctil, la pulsación larga sigue seleccionando texto, y arrastrar no selecciona bloques.

En una lista con viñetas, numerada o de tareas, cada elemento es un bloque con su propio control, que aparece a la izquierda de su lista al pasar el cursor por el elemento; una lista ya no tiene control propio: selecciona sus elementos para actuar sobre todos, ya que el menú del control actúa sobre el elemento o sobre todos los elementos seleccionados. El + del control añade un elemento del mismo tipo debajo, o encima con Alt/Opción-clic, con el menú `/` abierto. Arrastrar el control mueve el elemento, o los elementos seleccionados, a cualquier lista que admita ese tipo de elemento, listas anidadas incluidas: un elemento con viñeta puede ir a una lista numerada, una tarea solo entre tareas, y una lista que se queda vacía así se elimina.

En un teléfono, el editor no muestra tiradores de bloque ni barra de selección, y escribir `@` deja un carácter normal. Mientras un editor tiene el foco, una barra flotante se sitúa encima del teclado y se oculta cuando el teclado se cierra: **Dictado por voz** (micrófono) escribe lo que dices en el cursor, en párrafos, o como lista, pasos numerados, lista de tareas o título cuando eso es lo que dictas, y en el cuaderno de tareas dicta tareas; **Insertar un bloque** (+) lista los bloques de este editor, en las mismas secciones que el menú `/`, e inserta el elegido en el cursor, como `/`; **Mencionar** (@) lista lo que puedes mencionar, agrupado por tipo, y las fechas que indica tu búsqueda; después vienen **Negrita**, **Cursiva**, **Tachado**, **Código**, **Color** (una hoja para el color del texto o del fondo), **Añadir enlace**, **Reducir sangría** y **Aumentar sangría** en una lista, **Comentar** en una página y **Ocultar teclado**, que se mantiene fijo en el extremo derecho. Una hoja inferior en la que escribes crece hasta ocupar toda la altura de la pantalla, y la línea que escribes se mantiene encima del teclado. Una pulsación larga selecciona texto en un editor, y la barra y sus hojas también funcionan en el cuaderno de tareas. La navegación inferior se oculta mientras un campo de texto tiene el foco, como el título de una página o un comentario. En una pantalla táctil, **Añadir icono** siempre está visible en una página.

### Buscar y reemplazar en una página {#find-and-replace}

Mientras una página está en pantalla, Comando+F en macOS o Ctrl+F en Windows/Linux abre una barra de búsqueda arriba a la derecha del documento, esté donde esté el cursor; en una página abierta en el panel lateral, busca en esa página. El texto que tenías seleccionado pasa a ser la búsqueda. Cada resultado se resalta, el actual con más intensidad, y la barra muestra su posición, por ejemplo 2 de 7. Intro va al resultado siguiente y Mayús+Intro al anterior; volver a pulsar Comando/Ctrl+F selecciona el texto buscado. **Distinguir mayúsculas y minúsculas**, **Palabra completa** y **Expresión regular** afinan la búsqueda; una expresión no válida se señala y no resalta nada. La búsqueda abarca el cuerpo de la página, no su título.

Si puedes editar la página, **Mostrar reemplazo** añade un campo para el texto de reemplazo, con **Reemplazar**, que reemplaza el resultado actual y pasa al siguiente, y **Reemplazar todo**. En una expresión regular, `$1` a `$9` insertan los grupos encontrados y `$&` el resultado completo; una búsqueda simple inserta el texto tal como lo escribiste. Un reemplazo es una edición normal: se guarda y llega a los demás editores como lo que escribes, y Comando/Ctrl+Z lo deshace, **Reemplazar todo** en un solo paso. Escape cierra la barra y vuelve al texto. El cuaderno de tareas tiene la misma barra. En el resto de minddy, y cuando hay otro cuadro de diálogo abierto sobre la página, Comando/Ctrl+F abre la búsqueda del navegador.

### Guardado y portabilidad {#editor-save}

Una página se guarda a medida que escribes: cada cambio llega al servidor en un instante y el indicador de guardado solo muestra Guardando… cuando el servidor tarda más de un segundo en aceptarlo. Varias personas pueden editar la misma página a la vez, incluso el mismo párrafo o el título. Los cambios de cada persona aparecen para las demás mientras escribe, al igual que las ediciones que Numo o un agente conectado por MCP hacen en la página.

Si se corta la conexión, mantén la página abierta. Los cambios sin guardar permanecen en la página y se envían cuando vuelve la conexión; los cambios de los demás llegan al mismo tiempo y se fusionan con los tuyos. minddy solo abre otra página cuando tus cambios están guardados: mientras no se pueden enviar, te mantiene en la página e indica que el guardado falló. Cerrar una pestaña del navegador con cambios sin guardar te pide confirmación antes; salir de la aplicación de escritorio no la pide, y los cambios sin guardar se pierden. Si pierdes el acceso a la página o el permiso para editarla mientras hay cambios sin guardar, minddy los deshace y muestra un mensaje. Cuando el servidor rechaza un cambio, por ejemplo un título de más de 500 caracteres o un enlace cuyo protocolo no está permitido, minddy deshace ese cambio y muestra un mensaje. El historial puede ayudar a examinar versiones guardadas anteriormente.

Las exportaciones Markdown y las lecturas de páginas por agentes conservan iconos y colores de avisos en su representación admitida. Una imagen redimensionada también conserva su ancho, escrito como título de la imagen (`![alt](src "width=60%")`), así que las ediciones de Numo, de los agentes MCP o del cuaderno de tareas no lo restablecen. Un vídeo es un enlace con el título `video`, solo en su línea: `[demo.mov](src "video")`. Los agentes leen una mención de página como `[@Title](mention:page/<id>)` y pueden escribirla con o sin el título: minddy guarda `[@](mention:page/<id>)` y muestra a cada lector el título actual de la página; la forma antigua `[[page:<id>]]` sigue aceptándose y se lee como la misma mención, también dentro de una línea. Las ecuaciones viajan como LaTeX: `$E = mc^2$` dentro de una línea y un bloque entre dos líneas `$$`. Un importe como `$5` sigue siendo texto. Un diagrama Mermaid sigue siendo un bloque de código `mermaid` en Markdown. El Markdown escrito en otra aplicación o por un agente puede usar formas que minddy no tiene; se leen como la más cercana. Los encabezados 4 a 6 pasan a ser **Encabezado 3**, una lista numerada de tareas pasa a ser una **Lista de tareas** sin sus números, y las propiedades YAML al principio de una nota pasan a ser un bloque de código `yaml`. El LaTeX entre `\(` y `\)` es una ecuación en línea; entre una línea `\[` y una línea `\]`, es un bloque. `<sup>` y `<sub>` se muestran como superíndice y subíndice. Una cita cuya primera línea empieza por un tipo como `[!warning]`, como la escriben Obsidian y GitHub, pasa a ser un **Destacado**: el tipo determina su emoji, y un título después del tipo pasa a ser un primer párrafo en negrita. Los formatos difieren en fidelidad y tratamiento de adjuntos, así que comprueba el documento resultante antes de sustituir una fuente original. Usa bloques de código para comandos literales y conserva sus requisitos y advertencias en el texto que los rodea. Una tabla es una tabla Markdown; cuando sus columnas tienen un ancho propio, un comentario en la línea de encima los indica en píxeles (`<!-- column widths: 160, 240 -->`). Conserva esa línea si editas la tabla en otro lugar.

## Discutir una página y resolver conflictos {#page-comments-and-collaboration}

Abre una página del proyecto y sus controles de comentarios. Selecciona el contenido relevante al crear un comentario anclado, explica la pregunta o cambio propuesto y utiliza menciones para involucrar a un miembro. Un lector puede comentar si el propietario le ha activado **Puede comentar**. Responde en el hilo para mantener la decisión junto a su contexto. Cuando la pregunta de un hilo esté resuelta, elige **Resolver**, junto a su campo de respuesta o en el menú **Acciones del comentario** de uno de sus comentarios, que también se abre con un clic derecho sobre el comentario: el hilo sale de la página y se queda en la actividad de la página, marcado como **Resuelto**, donde **Reabrir** lo devuelve a su sitio. Cualquier persona que pueda comentar puede resolver o reabrir un hilo. Numo puede hacer ambas cosas cuando se lo pides, con tu permiso para comentar: responde dentro del hilo, con su propio nombre, y lo resuelve cuando su pregunta queda zanjada. Al eliminar el primer comentario de un hilo se eliminan sus respuestas. En un ordenador, el hilo de un bloque se abre en un panel flotante bajo el pasaje al que se refiere, y puedes seguir leyendo y editando la página a su alrededor. En un teléfono se abre en una hoja inferior que también muestra el pasaje citado. Cuando la ventana deja suficiente espacio a la derecha del texto, los hilos abiertos aparecen allí como tarjetas junto a sus bloques y sustituyen a las insignias: haz clic en una tarjeta o en su pasaje para abrirla y responder. El botón **Comentarios** de la cabecera de la página tiene entonces un menú: **Mostrar los comentarios junto al texto** desactiva o vuelve a activar las tarjetas, para todas las páginas en este navegador. Sin las tarjetas, vuelven las insignias. Al señalar un pasaje comentado se resalta su tarjeta. Un pasaje comentado aparece subrayado y teñido de amarillo en la página, con más intensidad mientras su hilo está abierto o el puntero está sobre su tarjeta. Un comentario sobre un bloque entero marca todo su texto, y un bloque sin texto, como un divisor, una imagen o una ecuación, recibe un contorno amarillo. Haz clic en el pasaje o en la insignia de comentarios del bloque para abrir el hilo; haz clic de nuevo en la insignia, pulsa Escape o haz clic en otro lugar para cerrarlo. Un hilo con texto que aún no has enviado sigue abierto cuando haces clic en otro lugar. Para escribir un comentario, elige **Comentar** en la barra de selección o en el menú del bloque: el campo se abre bajo el pasaje seleccionado, que sigue resaltado mientras escribes. En un ordenador, al pasar el puntero sobre un bloque sin comentarios aparece a su derecha un botón **Comentar este bloque**, a la altura del tirador del bloque; un bloque comentado muestra ahí su insignia de comentarios. En una lista, cada tarea o viñeta tiene su propio botón, igual que tiene su propio tirador: el comentario cita esa línea, y la entrada **Comentar** de su menú de bloque hace lo mismo. Al pasar el puntero sobre ese botón, su bloque se resalta como una selección. Este botón no aparece en un teléfono.

Los avatares de presencia identifican a las personas que ven la página. Mientras alguien edita, su cursor y su selección aparecen en el cuerpo y en el título, con un color propio y una etiqueta con su nombre. El cursor de un lector no se muestra. Un cursor indica dónde está trabajando alguien, no que su texto esté guardado: el indicador de guardado solo refleja tus propios cambios.


![Actividad de la página todavía sin eventos y el campo de comentario vacío.](/documentation/es/page-comments.webp)

### Recuperarte de un conflicto de guardado {#page-conflict}

Las ediciones simultáneas se fusionan automáticamente, carácter por carácter, incluso dentro del mismo párrafo. Aun así, puede aparecer un aviso de conflicto cuando minddy tiene que recargar la página mientras tienes cambios sin guardar: tras una desconexión durante la que se hicieron muchos cambios, o tras un cambio realizado sin edición en directo, como una importación en una base de datos. Si tus cambios y la versión recargada modificaron el mismo bloque de primer nivel, el documento conserva la versión recargada de ese bloque y el aviso ofrece la tuya para revisarla.

Compara el bloque identificado con el documento actual. Elige restaurar tu versión solo si quieres reemplazar ese bloque por ella. Si tu acción en conflicto fue una eliminación, la opción de eliminarlo de nuevo aplica esa eliminación expresamente. Descartar el aviso conserva el documento adoptado y cierra la advertencia; no restaura tu versión. Conserva el texto que quieras recuperar antes de descartar el aviso y utiliza el historial para examinar versiones guardadas si necesitas una recuperación más amplia. Estas opciones afectan al bloque identificado, sin reemplazar a ciegas toda la página.

Un anclaje puede desaparecer tras editar el documento; lee la discusión antes de mover o eliminar el bloque referido. Los comentarios y la actividad son internos al proyecto, con una excepción: un enlace compartido protegido por contraseña y configurado en **Puede comentar** o **Puede editar** permite a sus invitados leer y escribir comentarios. Los invitados nunca ven la actividad ni las versiones de la página ([qué pueden hacer los invitados](#page-guests)). Abre el enlace compartido para ver lo que obtiene realmente un visitante.

## Adjuntar y recuperar archivos de páginas {#page-files}

Abre la página como miembro del proyecto y utiliza los controles de adjuntos o carga. Selecciona un archivo no vacío dentro del límite de 20 MB por archivo. La cuota de almacenamiento de la cuenta o instancia puede imponer otro límite. Conserva el original hasta que la carga tenga éxito.

Las imágenes pueden insertarse como bloques de imagen, los vídeos MP4, WebM y QuickTime (`.mov`) como bloques de vídeo, y los demás documentos como bloques de archivo. Un bloque de vídeo se reproduce en la página con los controles del navegador y nunca empieza solo; cuando el navegador no puede reproducir el archivo, el bloque muestra su nombre y **Descargar** en su lugar. El servidor determina el tipo de medio almacenado a partir de los bytes, sin confiar en el nombre del archivo ni en la etiqueta del navegador. Aceptar una carga no garantiza que todos los formatos tengan una vista previa en la página; descarga el archivo si no hay vista previa.

En el editor del proyecto, haz clic en una imagen o en el nombre de un bloque de archivo compatible para abrir el mismo visor a toda ventana que usan los adjuntos de los tickets. Markdown (`.md`), texto sin formato (`.txt`, `.text`, `.log`), archivos de código, datos y configuración (como `.ts`, `.sql`, `.yaml`, `.jsonl`), calendarios y contactos (`.ics`, `.vcf`), CSV, TSV, PDF y los formatos de audio o vídeo compatibles se abren en contenedores específicos. Usa Cerrar o Escape para volver a la página. Cuando el texto contiene varias imágenes, Archivo anterior y Archivo siguiente, junto a Cerrar, o las flechas izquierda y derecha del teclado pasan de una imagen a otra sin cerrar el visor; las imágenes de las descripciones y los comentarios funcionan igual. El menú Acciones del archivo (`…`) ofrece Descargar. En una página editable, un bloque de archivo ofrece también Cambiar nombre, que cambia el nombre mostrado en la página, y las imágenes y los archivos ofrecen Eliminar: pide confirmación, quita el bloque del documento y puedes deshacerlo en el editor. El bloque de archivo conserva también su control directo Descargar. Los formatos no compatibles, los enlaces a archivos externos y los bloques de archivo de páginas compartidas conservan su comportamiento de descarga. Las imágenes de páginas compartidas usan el visor sin la acción de eliminación.

![Visor CSV a toda ventana con tareas de ejemplo, un botón Cerrar grande y el menú Acciones del archivo con Descargar, Cambiar nombre y Eliminar.](/documentation/es/file-preview.webp)

Comprueba que aparezca en la página y ábrelo o descárgalo. Los bytes están en Storage, mientras que los metadatos de página y archivo determinan el acceso. Que la página se guarde correctamente no demuestra por sí solo que estén disponibles los bytes.

### Archivos compartidos y fallos {#file-access}

Un archivo referenciado en una página compartida puede quedar disponible para sus visitantes. Los archivos de páginas fuera de la rama compartida no se hacen accesibles solo porque otra página los referencie. Revisa la página y los descendientes incluidos antes de compartir.

Si falla la carga, comprueba tamaño, cuota y mensaje de error. Un operador autoalojado también debe verificar configuración y políticas de Storage. Si falta un archivo después de restaurar, recupera sus bytes de Storage y metadatos correspondientes; una restauración solo de la base de datos no puede recrearlo. Las URL de archivos de una página compartida se firman por un máximo de 24 horas al renderizar la página. Revocar un enlace compartido detiene las nuevas visitas autorizadas a la página, pero no invalida inmediatamente las URL de archivos ya entregadas; pueden seguir utilizándose hasta que caduquen. Las copias descargadas no se pueden recuperar.


![Página de demostración con una carga incompleta y un archivo guardado de 67 bytes que ofrece Descargar.](/documentation/es/page-file-states.webp)

## Examinar y restaurar una versión de página {#page-history}

Abre el indicador de guardado o historial de la página para ver versiones, o el control de comentarios y actividad para examinar acciones. Estas pestañas responden a preguntas distintas: una versión guardada es un estado del documento, mientras que la actividad puede incluir cambios de nombre, eliminación o restauración sin la misma instantánea de contenido.

Selecciona una versión para previsualizarla antes de restaurar. El historial identifica autores y actividad de agentes, así que compara el contenido con el cambio que quieres deshacer. La interfaz anuncia un historial de 30 días; no lo trates como una copia externa permanente. Un cambio hecho por un invitado de un enlace compartido lleva su nombre seguido de «(invitado)».

### Restaurar y comprobar {#restore-page-version}

Como miembro autorizado, restaura la versión seleccionada solo después de revisar el contenido actual que sustituirá. El estado previo a la restauración también entra en el historial y puede recuperarse más adelante mientras se conserve.

Vuelve a abrir o actualiza el editor después de restaurar y comprueba el cuerpo real de la página. Un editor ya abierto mantiene una versión anticuada y no debe sobrescribir a ciegas el estado restaurado. Las versiones de página no son copias completas de la instancia: los bytes de adjuntos, archivos eliminados u objetos relacionados pueden tener ciclos de vida separados. Usa las guías de archivos y recuperación del operador cuando falte información fuera del cuerpo guardado.


![Pestaña Versiones con un estado anterior desplegado, su autor, Restaurar y el aviso de conservación durante 30 días.](/documentation/es/page-history-preview.webp)

## Compartir una página y revocar su enlace {#publish-a-page}

Revisa primero el contenido y los adjuntos de la página del proyecto. Después, como propietario o como Miembro, elige **Compartir** en el encabezado de la página, abre la pestaña del panel que lleva el nombre de la página y elige **Compartir página**, o elige **Compartir…** en el menú de la página. Un enlace no necesita cuenta y solo abre esta página y las subpáginas que incluyas; la pestaña que lleva el nombre del proyecto, en cambio, invita a personas a todo el proyecto, como se describe en [el panel para compartir del proyecto](/docs/projects#share-panel). El panel de un lector no tiene segunda pestaña. Si la página aún no tiene enlace, un asistente hace una pregunta por paso:

1. **¿Quién puede abrir el enlace?** Elige **Contraseña** o **Cualquiera con el enlace**.
2. **¿Qué pueden hacer?** Elige **Puede leer** o **Puede editar**. Con **Puede leer**, activa **Puede comentar** para que los visitantes también puedan comentar.
3. **Elige una contraseña**: escribe al menos ocho caracteres.
4. **¿Qué muestra el enlace?** Marca **Incluir subpáginas** para compartir también las páginas que cuelgan de esta; el paso indica cuántas son. Si no la marcas, su contenido queda fuera del enlace.
5. **El enlace está listo** muestra el enlace /p/ con **Copiar enlace**; **Abrir** está en el menú situado junto al botón. En un dispositivo con menú de compartir del sistema, el botón se llama **Compartir** y envía el enlace a través de él, y **Copiar enlace** se suma a **Abrir** en el menú. Después elige **Cerrar**.

Un enlace abierto a **Cualquiera con el enlace** es siempre de solo lectura, así que se salta los pasos 2 y 3. El paso 4 solo aparece si la página tiene subpáginas. Una base de datos no tiene ese paso, porque sus entradas siempre se comparten con ella. El botón de la última pregunta se llama **Compartir página**: nada se comparte antes de que lo elijas, y cerrar el asistente antes no comparte nada.

Cuando el enlace ya existe, **Compartir página** en esa pestaña y **Compartir…** abren en su lugar los ajustes del enlace, en una ventana con dos paneles. El panel izquierdo contiene los ajustes: quién puede abrir el enlace, **Acceso** con **Puede comentar** debajo de **Puede leer**, la contraseña e **Incluir subpáginas** con su número. Nada se aplica hasta que eliges **Guardar y cerrar**; si cierras la ventana de otro modo, con Escape o con un clic fuera, el enlace queda como estaba. El panel derecho muestra el enlace, con el mismo botón **Copiar enlace** o **Compartir** que el asistente, encima de los **Invitados** del enlace.

Mientras el tablero de colaboración del proyecto está activado, **Incluir en el tablero de colaboración** da al enlace una pestaña en el tablero. El interruptor está en el último paso del asistente y en los ajustes del enlace. [Añadir páginas, bases de datos y vistas al tablero de colaboración](/docs/feedback#feedback-pages-and-views) describe lo que ven los visitantes.

Abre el enlace en una sesión separada del navegador sin tu cuenta. Prueba la contraseña si está activada, el contenido, las subpáginas previstas y las descargas. Una mención de una página del conjunto compartido muestra su título y la abre con el mismo enlace; una mención de cualquier otra página muestra **No disponible** y no se abre. Esto verifica lo que obtiene un visitante, no tus permisos más amplios de miembro. Si el enlace permite comentarios o ediciones, escribe también un nombre y prueba un comentario o una edición.

![Diálogo Compartir página con Privado seleccionado y opciones de contraseña o enlace.](/documentation/es/page-publish.webp)

### Permitir que los visitantes comenten o editen {#page-guests}

Los visitantes nunca necesitan una cuenta de minddy. Para leer necesitan el enlace y, si está protegido, su contraseña. En un enlace configurado en **Puede comentar** o **Puede editar**, una barra sobre la página pide un nombre una sola vez, después de la contraseña: **Indica tu nombre para comentar.** o **Indica tu nombre para comentar y editar.** El visitante escribe un nombre de 60 caracteres como máximo y elige **Continuar**; hasta entonces solo lee. Lo que escribe un invitado se firma con ese nombre seguido de «(invitado)» en los comentarios, la actividad y las versiones. Un enlace admite hasta 200 invitados.

Un invitado accede a la página compartida y, cuando **Incluir subpáginas** está activado, a las páginas que hay debajo. No ve la barra lateral del proyecto ni sus incidencias, objetivos u otras páginas. De los miembros del proyecto solo ve el nombre y el avatar, nunca la dirección de correo ni el rol: en los comentarios, las ediciones, las menciones y las columnas **Personas**. La cabecera de una página compartida muestra el icono del proyecto cuando tiene uno. Los invitados no son miembros del proyecto y no cuentan para el límite de invitados por proyecto del plan.

| Acceso | Qué puede hacer el visitante |
| --- | --- |
| **Puede leer** | Leer la página, las subpáginas compartidas con ella y sus archivos. |
| **Puede comentar** | Además: leer y escribir comentarios, mencionar a un miembro del proyecto, editar o eliminar sus propios comentarios y resolver un hilo. |
| **Puede editar** | Además: editar el título, el cuerpo y el icono y subir archivos. Cuando se incluyen las subpáginas: añadir subpáginas y mover a la papelera las páginas situadas bajo la página compartida. |

Ningún invitado puede usar Numo ni la búsqueda, exportar, duplicar, añadir a favoritos o compartir una página, restaurar una página de la papelera, ni mover a la papelera la propia página compartida. Sea cual sea el nivel de acceso, un invitado nunca ve el historial de versiones de la página ni su actividad, y no puede restaurar una versión: su panel solo muestra los comentarios, en las páginas y en las bases de datos. En una base de datos compartida, un invitado con un enlace en **Puede editar** edita los valores de las celdas, las entradas y las columnas como en una página; con **Puede leer** o **Puede comentar**, la tabla es de solo lectura ([qué permite la solo lectura](/es/documentacion/databases#entry-actions)).

En una página compartida, el menú de menciones muestra a los invitados del enlace entre las personas, junto a los miembros del proyecto, cada uno como «Nombre (invitado)». Un miembro que edita o comenta la página ve ahí a los invitados de los enlaces de páginas del proyecto. Un invitado ve a los miembros, a los demás invitados de su propio enlace y las páginas de la rama compartida. Mencionar a un invitado muestra su nombre en el texto, pero no le envía ninguna notificación, porque un invitado no tiene cuenta ni bandeja de entrada. Mencionar a un miembro en un comentario le envía una notificación; la bandeja de entrada y la notificación push de ese miembro nombran al invitado como «Nombre (invitado)». Un invitado que edita ve los cursores y las selecciones de los miembros y de los demás invitados que editan la misma página, y ellos ven los suyos, con una etiqueta con su nombre. La página que un invitado tiene abierta sigue los cambios de los demás en unos dos segundos.

El panel derecho de los ajustes del enlace muestra sus **Invitados**: todas las personas que se unieron al enlace con un nombre, con su última actividad, de la más reciente a la más antigua. La lista es un historial. Conserva a los invitados cuya sesión ha terminado, también tras un cambio de contraseña o de acceso. En un enlace que nunca permitió comentarios ni ediciones, no muestra a nadie, porque los lectores no escriben ningún nombre. Un invitado cuya sesión sigue activa tiene un botón **Eliminar**. **Eliminar** pide confirmación y después termina la sesión de ese invitado. Quien aún tenga la contraseña puede volver a unirse; cámbiala para impedirlo. Si cambias la contraseña o el acceso, se cierra la sesión de todos los invitados: vuelven a escribir la contraseña y su nombre. Una sesión de invitado sin usar durante 30 días termina por sí sola. El propietario del proyecto sigue todos los enlaces del proyecto y sus visitas en la [pestaña **Compartir**](/docs/projects#shared-items) de los ajustes del proyecto.

### Revocar y comprobar {#revoke-page}

Vuelve a los ajustes del enlace, elige **Dejar de compartir** en la parte inferior del panel izquierdo y confirma: el enlace antiguo deja de funcionar, la ventana se cierra, y volver a compartir empieza de nuevo por el asistente y crea un enlace nuevo. Tras revocar correctamente, abre el enlace antiguo de forma anónima y comprueba que se deniega el acceso. No se pueden recuperar copias o capturas ya recibidas. Las URL de descarga de archivos ya entregadas por una página compartida se firman por un máximo de 24 horas. La revocación impide nuevas visitas a la página, pero esas URL de archivos pueden seguir siendo válidas hasta que caduquen.

Dejar de compartir también termina las sesiones de los invitados del enlace. El propietario del proyecto puede detener un enlace sin abrir su página: en los ajustes del proyecto, la [pestaña **Compartir**](/docs/projects#shared-items) ofrece **Desactivar enlace** en el menú **Más acciones** de cada fila.

Los enlaces de páginas de usuarios mantienen `noindex` y son distintos del manual oficial indexado. Noindex es una política de descubrimiento, no una contraseña. Si un descendiente o archivo resulta legible inesperadamente, revoca primero, revisa la rama compartida y prueba de nuevo antes de reenviar un enlace corregido. Los archivos de páginas sin compartir no obtienen acceso por una referencia interna.

## Exportar o imprimir una página {#import-export-and-print-pages}

Abre el menú del documento de la página y elige Exportar. Selecciona Markdown para una página (.md) o una rama (.zip), PDF para abrir la vista de impresión o, si la página es una base de datos, su archivo (.zip) o su tabla en CSV (.csv). Revisa el alcance ofrecido antes de confirmar: una página, su rama y un archivo de base de datos contienen elementos diferentes.

Abre la exportación y comprueba los encabezados, avisos, enlaces y adjuntos que necesite el lector. En la exportación, las menciones muestran los títulos actuales de las páginas, y las menciones de páginas incluidas en la exportación se convierten en enlaces relativos. La acción PDF abre una vista de impresión legible sin toda la navegación de la aplicación. Usa los controles de impresión del navegador para imprimir o guardar un PDF. El menú del documento no ofrece una acción de importación general. Las importaciones compatibles se inician desde una base vacía, como explica la guía de importación de bases de datos.


![Menú de exportación del documento con Markdown (.md) e Imprimir / PDF.](/documentation/es/page-export.webp)

### Archivos de base de datos y límites {#export-fidelity}

Un archivo de base de datos (.zip) incluye su rama: Markdown y CSV, el esquema exacto y los colores de las opciones, valores, contenidos, marcas de tiempo, páginas anidadas y los datos de los archivos. Impórtalo en una base nueva y vacía para restaurar esa estructura. Las vistas guardadas de la base de datos no forman parte del archivo: vuelve a crearlas después de la importación. Duplicar una base de datos conserva sus vistas.

CSV (.csv) descarga solo la tabla de la base de datos: una fila de encabezado con la columna de nombre y cada propiedad, y después una fila por entrada, en el orden de la base. Las celdas contienen valores simples: las personas por su nombre y las opciones por su etiqueta. El archivo no tiene en cuenta los filtros ni el orden de la vista en pantalla, y no incluye el contenido de las entradas, los archivos adjuntos ni el esquema. Una celda que empieza por `=`, `+`, `-` o `@` lleva delante un apóstrofo para que una hoja de cálculo no la ejecute como fórmula. Para trasladar una base de datos a otro proyecto, exporta su archivo (.zip).

Una exportación no transfiere contraseñas, credenciales de proveedores de cuentas ni suscripciones. Para trasladar el trabajo de una cuenta entre instancias, utiliza la guía de transferencia de datos de la cuenta. Si un formato importado no puede conservar un bloque o una propiedad externa, revisa el resultado antes de utilizarlo como sustituto. No elimines el original solo porque se haya creado un archivo descargable.


## Rutinas para nuevas entradas {#entry-routines}

El propietario del proyecto puede elegir esta base como desencadenante en [Rutinas](/docs/scheduled-routines#conditions). Las condiciones usan las propiedades tipadas de la entrada. Una entrada vacía puede esperar a que se rellenen. Creación, duplicación, importación de base y traslado permitido hacia la base cuentan como llegadas; restaurar no. Eliminar una propiedad referenciada o cambiar su tipo requiere corregir el filtro de la rutina.
