---
{
  "id": "pages",
  "locale": "pt-BR",
  "title": "Páginas",
  "shareHighlights": [
    {
      "text": "Páginas",
      "tone": "sky",
      "icon": "file"
    }
  ],
  "summary": "Organize e edite páginas, gerencie discussões, arquivos e histórico, compartilhe ou exporte documentos e importe arquivos de banco de dados em um banco vazio.",
  "topic": "Páginas e bancos de dados",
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
    "fact": "agent:claude-code (MIN-1425: equations drawn in published comments, messages and answers; checked against components/markdown-math.tsx, components/markdown.tsx, components/assistant/chat-message.tsx and components/ai-elements/message.tsx; covered by unit tests and a browser check; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1422: Mermaid code blocks shown as diagrams; checked against components/mermaid-diagram.tsx, components/code-block-surface.tsx and lib/mermaid-render.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1420: quotes that start with [!type] read as callouts; checked against components/pages/blocks/callout.ts and lib/pages-callout-paste.ts; covered by unit tests and a browser check in a page, an issue description and the notebook; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1421: headings 4 to 6, numbered task lists, superscript and subscript, LaTeX delimiters and YAML headers read from Markdown; checked against components/pages/blocks/heading.ts, components/scratchpad/task-markdown.ts, components/pages/script-marks.ts, components/pages/blocks/math.ts and components/pages/front-matter.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1298: log, code, data, configuration, calendar and contact files open in the plain text reader, TSV as a table; checked against lib/attachment-preview.ts, lib/server/csv-preview.ts and components/file-viewer.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: the save indicator waits before it shows; checked against components/pages/page-view.tsx and lib/use-lasting-flag.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: Enter sends a message or a comment and continues a list, table, quote or code block, long texts need Command/Ctrl+Enter, a touch screen breaks the line; checked against lib/keyboard/send-shortcut.ts, lib/keyboard/use-send-shortcut.ts and components/editor/document-editor.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry, whose settings are confirmed before the page is saved; checked against components/agent/build-actions.tsx and components/agent/use-code-agent-launcher.ts; covered by unit tests; no figure shows it); agent:claude-code (UI & UX refinements: Command/Ctrl with an arrow jumps between the sections of the / and @ menus; checked against lib/suggestion-menu.ts, components/pages/page-slash-command.tsx and components/markdown-mention.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1260: tables in the shared editor, checked against components/pages/blocks/table.ts, components/pages/table-editing.ts, components/pages/table-html.ts, components/editor/table-controls.tsx, components/pages/table-commands.ts, components/pages/table-to-database.ts, lib/database-import/from-table.ts and messages/pt-BR.json, and in component tests; rest of the article unchanged; no figure affected); agent:claude-code (December UI refinements: the preview of an external link also opens in editors, on hover only, checked against components/editor/link-preview.tsx and in the issue form; figure page-file-states recaptured: file blocks are gray cards without a border, shown with response-only demonstration files on the Aurora demo; checked against components/pages/blocks/file-view.tsx; text unchanged); agent:claude-code (MIN-1245: Previous file and Next file between the images of one text in the reader opened from an image block, checked against components/pages/blocks/image-view.tsx, components/image-viewer.tsx and messages/pt-BR.json; rest of the article unchanged; no figure affected); agent:claude-code (agent image icons: pt-BR text updated from the English revision 35: the icon paragraph now says Numo and MCP agents can use an image they uploaded to the project or found in one of its texts, copied into a file of the page and reduced like an uploaded image, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/page-icon-upload.ts, lib/server/document-images.ts, lib/server/assistant/tools/pages.ts, lib/server/mcp/page-tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: pt-BR text updated from English revision 34: #page-editor adds a page task's menu with its Agent submenu, Shift+A and Shift+P on a hovered task, the block menu's Agent submenu for a top-level heading, and the icons Numo and MCP agents can set; quoted labels checked against messages/pt-BR.json; rest of the article unchanged; facts as reviewed in en; no figure recaptured); agent:claude-code (link preview cards: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1153: the page and database icon picker with its Emoji, Icon and Upload tabs, the icon search, image upload and site icon import, the 256-pixel reduction, Remove, where the icon shows and what a Markdown export keeps, checked against components/pages/page-icon-picker.tsx, components/pages/page-icon-grid.tsx, components/page-icon.tsx, lib/page-icon.ts, lib/server/page-icon-upload.ts, lib/pages-markdown.ts and messages/en.json, with their unit tests; not exercised in a browser; no figure shows the picker, existing figures kept); agent:claude-code (MIN-1152 list item comments: translation of the English revision; facts as reviewed in en); agent:claude-code (favorites order: translation of the English revision; facts as reviewed in en); agent:claude-code (email links in editors: the link menu of a mailto link shows Send an email and Copy address, which copies the address without the mailto: scheme, checked against components/markdown-link-menu.tsx, lib/markdown-link.ts, lib/markdown-link.test.ts and messages/*.json; not exercised in a browser; no figure shows the link menu, existing figures kept); agent:claude-code (MIN-1079: export section and database export limits extended with the CSV (.csv) table of a database, its columns, row order, plain values, formula apostrophe and what it leaves out, checked against lib/server/database-export.ts, lib/server/pages-export.ts and their tests, components/pages/page-document-actions.tsx and messages/*.json; exercised in a browser on a local candidate against the preview database; the export menu figure shows a plain page and is unaffected; no screenshot recaptured); agent:claude-code (MIN-1089: header Share now opens the project share panel; link sharing moved to the panel's second tab, named after the page, reached through Share page; the Share… menu entry is unchanged; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/pt-BR.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the link to /docs/projects#share-panel relies on the section added to the projects article by the same change; figure publish-a-page-steps (page-publish.png) still shows the unchanged Share page dialog, not recaptured); agent:claude-code (MIN-1065 second follow-up: corrects two statements of the earlier pass; a guest on a Can edit link editing a shared database, and the link's guests listed among the people of the mention menu for members and guests and mentioned without a notification, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/pt-BR.json; no figure affected); agent:claude-code (MIN-1065 follow-up: the Share…, Share page and Stop sharing labels of the page sharing dialog, formerly Publish…, Publish page and Unpublish, checked against messages/pt-BR.json; what a guest sees (comments only, never the activity or the versions), member names and avatars, the guest mention menu, the guest's name in notifications, live cursors and the project icon in the shared header written from the ticket's change description, with the two-second catch-up checked against lib/use-page-collaboration.ts; not exercised in a browser for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) still shows the former dialog title and needs recapturing, and its alt text now names the Share page dialog); agent:claude-code (MIN-1065: access levels of a publication link, share guests, the guest list of the publication dialog, the always-included entries of a published database and the pointer to the Shared items tab, checked against docs/security/project-roles.md section 8, components/pages/page-publish-dialog.tsx, components/pages/share-shell.tsx, lib/server/page-actor.ts, lib/server/share-guests.ts and lib/server/view-shares.ts; labels checked against messages/pt-BR.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) is stale, it still shows the dialog's previous description sentence and needs recapturing, while its alt text and caption stay accurate; other figures unaffected and kept); agent:claude (MIN-879: mention hover cards per type and the backlink and page resource cards checked against components/mention-hover-card.tsx, lib/server/mention-preview.ts, app/api/mentions/preview/route.ts and components/pages/page-backlinks.tsx; existing figures unaffected and kept; no capture taken); agent:claude (context mentions and the link menu: source review of lib/use-context-mentions.ts, components/mention-chip.tsx, components/mention-suggest.tsx and components/markdown-link-menu.tsx; sentences added on the contextual sections of the @ menu, the issue plan mention, truncated mentions, MCP logos and the link menu; no browser walkthrough, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 3 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 5 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude (MIN-1002: block comment thread rewritten against components/pages/page-comment-thread.tsx, components/pages/block-comments.ts and components/pages/page-comment-layer.tsx, and walked through in a browser on a local build: popover under the passage, badge and passage clicks, unsent text, phone sheet; thread resolution and margin threads then documented against components/pages/page-comment-margin.tsx and components/pages/page-activity.tsx, walked through at a wide and a narrow window; existing figures unaffected and kept); agent:claude (MIN-1031: Numo answering and resolving page threads documented against lib/server/assistant/tools.ts, lib/server/assistant/execute-tool.ts and lib/server/assistant/tool-policy.ts; covered by tests, no browser walkthrough; no figure affected); agent:claude (MIN-1036: the mention sentence on MCP logos extended to the site icon of a server added by hand, against lib/mcp-catalog.ts and components/mcp-service-logo.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: the `@` menu of descriptions, comments, pages and routine instructions now lists the people and pages of every project, documented against lib/use-mention-sources.ts and lib/use-mention-sources.test.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: backlinks from issues, objectives and pages of other projects, written from typed mentions and filtered by the reader's project access, documented against lib/server/page-links.ts, lib/server/page-backlinks.ts, lib/server/page-tools.ts and their tests; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/pages/page-share-wizard.tsx, components/pages/page-publish-dialog.tsx, components/share-board-switch.tsx and messages/*.json; the switch was seen in the link settings of a database in a browser on a local candidate, not on the wizard's last step; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060: Open in the menu of the Copy link button on the wizard's last step, checked against components/pages/share-choices.tsx and messages/*.json and seen in the link settings in a browser on a local candidate; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1425 sentence self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1422 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1420 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1421 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1298 format list written in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1333 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1260 table paragraph, written from the English revision 38 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR December UI refinements link preview sentence written from the English source in the locale's register and glossary, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1245 sentence, written from the English revision 36 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR agent image icon sentence translated from en revision 35, informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR UI refinements passages translated from en revision 34 in the locale's informal register and glossary, with catalog UI labels from messages/pt-BR.json; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR link preview sentence, translated from the English revision in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1153 paragraph on page icons, written from the English source with the catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1152 list item comment sentence, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR favorites order passage, translated from the English revision in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR email link menu sentence, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1079 CSV export passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1089 share panel passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1065 publication access, guest and guest-list paragraphs, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude (pt-BR sentences translated from en revision 23 with the glossary register; agent self-review, not human acceptance); agent:claude (pt-BR context-mention and link-menu sentences translated from en revision 24 with catalog UI labels, glossary and register; agent self-review, not human acceptance); agent:claude (pt-BR comment-thread sentences translated from en revision 25 with catalog UI labels, glossary and register; agent self-review, not human acceptance); agent:claude (pt-BR Numo thread sentence translated from en revision 26 with glossary and register; agent self-review, not human acceptance); agent:claude-code (MIN-1060 follow-up: pt-BR label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: pt-BR changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance)",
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
    "Criar uma wiki do projeto",
    "Escrever uma página com blocos e menções",
    "Discutir uma página e lidar com conflitos",
    "Anexar e recuperar arquivos de páginas",
    "Inspecionar e restaurar uma versão de página",
    "Compartilhar uma página e revogar seu link",
    "Exportar ou imprimir uma página",
    "Importar, exportar ou imprimir uma página"
  ],
  "figures": [
    {
      "id": "create-and-organize-pages-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/page-create-menu.webp",
      "alt": "Menu de criação com Nova página e Novo banco de dados.",
      "caption": "Use os controles de páginas do projeto para escolher um documento ou um banco de dados.",
      "revision": 49,
      "reviewed": true,
      "capturedAt": "2026-10-20",
      "viewport": [
        248,
        129
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "page-editor-steps",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/page-editor.webp",
      "alt": "Página de demonstração com títulos, parágrafos, caixas de tarefas e menção a um ticket.",
      "caption": "Os títulos, os blocos de tarefas e a menção AUR-2 organizam a página. O conteúdo é um exemplo de demonstração.",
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
      "src": "/documentation/pt-BR/page-comments.webp",
      "alt": "Atividade da página ainda sem eventos e campo de comentário vazio.",
      "caption": "Leia a atividade e escreva um comentário no campo. Nenhum comentário foi enviado neste exemplo.",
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
      "src": "/documentation/pt-BR/page-file-states.webp",
      "alt": "Página de demonstração com um upload incompleto e um arquivo salvo de 67 bytes com a opção Baixar.",
      "caption": "Confira o estado real do arquivo: o segundo anexo está disponível, mas o primeiro upload incompleto não.",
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
      "src": "/documentation/pt-BR/page-history-preview.webp",
      "alt": "Aba Versões com um estado anterior expandido, autor, Restaurar e aviso de retenção por 30 dias.",
      "caption": "Confira a prévia de um estado salvo e compare com a página atual antes de restaurá-lo.",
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
      "src": "/documentation/pt-BR/page-publish.webp",
      "alt": "Janela Compartilhar página com Privado selecionado e opções de senha ou link.",
      "caption": "Privado mantém a página no projeto. Confira quem deve ler o conteúdo antes de compartilhar a página.",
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
      "src": "/documentation/pt-BR/page-export.webp",
      "alt": "Menu de exportação do documento com Markdown (.md) e Imprimir / PDF.",
      "caption": "Escolha Markdown para baixar o documento ou Imprimir / PDF para abrir a visualização de impressão.",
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
      "src": "/documentation/pt-BR/file-preview.webp",
      "alt": "Visualizador CSV de janela inteira com tarefas de exemplo, um botão Fechar grande e o menu Ações do arquivo com Baixar, Renomear e Remover.",
      "caption": "O visualizador compartilhado mantém Fechar abaixo da prévia. O menu Ações do arquivo oferece Baixar e, quando permitido, Renomear e Remover.",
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

As páginas formam a wiki do projeto, com documentos, subpáginas, arquivos e discussões. Você pode organizar e editar conteúdo, colaborar, gerenciar o histórico, compartilhar ou exportar um ramo. O menu do documento não oferece importação genérica: importe um arquivo em um banco novo e vazio seguindo o [guia de bancos de dados](/pt-br/documentacao/databases#import-a-database).

## Criar uma wiki do projeto {#create-and-organize-pages}

Abra Páginas em um projeto como proprietário ou Membro; os leitores podem abrir páginas, mas não criá-las. Use o menu + e escolha uma página para um documento ou um banco de dados para uma lista estruturada. Dê um título útil e escreva a especificação, decisão ou procedimento que a página precisa preservar.

Crie subpáginas para documentos relacionados e use os controles da árvore para mover ou reordenar. Uma página não pode se tornar descendente de si mesma. **Recolher tudo**, ao lado do + no topo da árvore, fecha todos os ramos abertos; fica disponível enquanto houver pelo menos um ramo aberto. Duplicar uma página cria conteúdo novo, não uma referência atualizada ao original. Revise a ramificação duplicada antes de editar ou compartilhar. Para criar uma subpágina enquanto escreve, digite `/` e escolha **Subpágina**: o minddy cria a página filha sob a atual, insere a menção dela no cursor seguida de um espaço e abre a nova página no painel lateral, ao lado da página em que você está escrevendo; escolha **Expandir** para abri-la por inteiro. Você pode continuar digitando depois da menção na mesma linha, como depois de qualquer menção. Uma página criada pela barra lateral abre por inteiro. Uma página mais antiga ainda pode mostrar blocos de subpágina: na primeira vez que alguém que pode editá-la a abre, cada bloco vira uma linha que contém apenas a menção da filha, e comentários e links de bloco continuam apontando para ela. Abrir a página como leitor não converte nada. Ao duplicar uma página com suas subpáginas, as menções das páginas copiadas apontam para as cópias, inclusive menções dentro de uma frase.

### Favoritos e exclusão {#page-tree}

Marque uma página como favorita para destacá-la no topo da árvore do projeto. Arraste uma página logo acima ou abaixo de uma favorita para adicioná-la aos favoritos nesse lugar, ou arraste uma favorita acima ou abaixo de outra para reordená-las; arraste uma favorita para o resto da árvore para removê-la, e ela fica onde você a soltar. Esses favoritos são compartilhados no projeto, ao contrário de uma nota privada do caderno. Vincule uma página a um ticket quando o documento atual for contexto do ticket; o título do recurso acompanha renomeações da página. No menu `…` da página aberta, **Copiar** oferece **Copiar link** e **Copiar o conteúdo da página**, que copia o título e o corpo em Markdown (não disponível em um banco de dados). Command+Shift+L no macOS ou Ctrl+Shift+L no Windows/Linux copia o link da página aberta.

A exclusão envia para a lixeira as páginas que permitem recuperação. Em um menu de página, **Mover para a lixeira** pede confirmação antes, com o nome da página e quantas subpáginas vão junto; elas podem ser restauradas da lixeira por 30 dias. Apagar uma menção nunca move uma página para a lixeira. Mover uma página filha para a lixeira pela árvore remove da página principal a linha que contém apenas a menção dela; restaurar a página adiciona essa linha de volta ao final da página principal, a menos que ela ainda mencione a página em outro lugar. Uma menção dentro de uma frase nunca é removida. Confira a ramificação selecionada antes de excluir e use a recuperação em vez de recriar uma página perdida quando o conteúdo precisa ser mantido. Entradas com valores de banco de dados armazenados podem ser reordenadas dentro do banco, mas não movidas para fora. Se um movimento for rejeitado, inspecione hierarquia e tipo de entrada em vez de forçar por tentativas repetidas.


![Menu de criação com Nova página e Novo banco de dados.](/documentation/pt-BR/page-create-menu.webp)

Mantenha Shift pressionado e clique em páginas da árvore para selecionar várias; o clique as seleciona em vez de abri-las em uma nova janela, e um clique no espaço vazio da árvore limpa a seleção. **Ações** na barra flutuante, ou Command+K no macOS ou Ctrl+K nos outros sistemas, as promove a tickets em uma única conversa com o Numo, que cria um ticket por página, as adiciona aos favoritos ou as remove deles, ou as move para a lixeira com suas subpáginas após uma confirmação. **Pergunte ao Numo** abre o Numo com todas as páginas selecionadas no contexto.

## Promover uma página a ticket {#promote-page-to-issue}

Quando uma página descreve trabalho a fazer, o proprietário ou um Membro pode transformá-la em um ticket com o Numo. Os leitores não veem essa ação. É necessário ter uso de IA disponível ou uma chave pessoal compatível.

1. Escolha **Promover a ticket** no menu da página na árvore (`…` ou clique com o botão direito na linha) ou no menu `…` da página aberta (**Opções de página**). A mesma ação aparece para uma entrada de banco de dados aberta no painel lateral e no menu da alça de uma única entrada, como explica o [guia de bancos de dados](/pt-br/documentacao/databases#entry-actions).
2. Se a página aberta tiver alterações não salvas, o minddy as salva primeiro. Se esse salvamento falhar, o minddy informa que não foi possível salvar a página e o Numo não abre. Promova a página novamente depois que ela for salva.
3. O Numo abre no projeto da página, com a página como contexto, e recebe uma solicitação para ler o título, o conteúdo e, no caso de uma entrada de banco de dados, as propriedades dela. Se a página não estiver clara, ou se um banco de dados deixar ambíguo o escopo do ticket, o Numo faz perguntas antes de criar qualquer coisa. Responda na conversa.
4. O Numo cria um único ticket e anexa a página a ele. Abra o ticket e confira o identificador, o escopo, as propriedades e a página anexada.

Diferentemente de uma tarefa do caderno levada para o projeto, a página não é removida: ela continua no mesmo lugar da árvore, com o conteúdo e as subpáginas. Se a criação falhar ou o resultado ficar incerto após um erro de rede, procure o ticket antes de promover a página novamente.

## Escrever uma página com blocos e menções {#page-editor}

Abra a página e edite título ou corpo como proprietário ou Membro. Os leitores podem abrir e ler páginas, mas não podem editá-las, importá-las, duplicá-las, marcá-las como favoritas nem compartilhá-las, nem restaurar uma versão. Use o menu de comandos de barra e os controles de formatação para inserir títulos, texto, listas de marcadores, numeradas e de tarefas, citações, avisos, blocos de código, equações, tabelas, divisores, seções recolhíveis, subpáginas, imagens, vídeos e arquivos. Um aviso pode ter ícone emoji e cor da paleta; escolha-os para distinguir informação útil, não como a única forma de comunicar uma advertência. Uma **Equação** é escrita em LaTeX e exibida com o KaTeX. Escolha-a no menu `/` para uma equação em linha própria, ou digite LaTeX entre `$$` em uma frase, como `$$x^2$$`, para uma equação no texto. Clique em uma equação para editar o LaTeX com visualização ao vivo, em um popover no computador ou em um painel no celular. LaTeX que não pode ser renderizado aparece em vermelho com uma mensagem, e salvar uma equação vazia a remove. As equações também aparecem nas descrições, nos comentários, no caderno de tarefas e nas conversas com o Numo.

Um bloco de código cuja linguagem é **Mermaid** mostra o diagrama descrito no texto. Use **Mostrar código** e **Mostrar diagrama**, na parte superior do bloco, para alternar entre os dois; o código continua visível depois de uma edição. Se o texto tiver um erro, o bloco mostra o código e a linha a corrigir. Os diagramas também aparecem nas descrições, nos comentários, no caderno de tarefas e nas respostas do Numo. Seu navegador os desenha, sem enviar o texto a outro serviço.

Escolha **Tabela** no menu `/` ou cole uma tabela Markdown. Você também pode digitá-la: uma linha de cabeçalho como `| Nome | Idade |`, depois `| --- | --- |` na linha seguinte e Enter. Tab passa para a próxima célula, Enter para a de baixo, e as duas teclas adicionam uma linha no fim da tabela; Enter em uma última linha vazia sai da tabela. Shift+Enter quebra a linha dentro de uma célula. Aponte para uma célula para mostrar um traço fino acima da coluna e ao lado da linha dela. Perto da borda da tabela, esse traço vira uma alça: arraste-a para mover a coluna ou a linha, ou clique nela para alinhar, inserir, mover, duplicar, limpar ou excluir, o que pede confirmação. Em uma tela sensível ao toque, as alças seguem o cursor, e Alt+F10 chega a elas pelo teclado. Uma célula contém texto, links, menções, equações no texto e imagens: uma lista, um título ou um bloco de código colados viram linhas de texto, e uma célula mesclada colada de outro aplicativo é dividida. As descrições de tickets, os comentários e o caderno aceitam tabelas da mesma forma.

Arraste a linha entre duas colunas para ajustar a largura da que está à esquerda e clique duas vezes nela para voltar à largura padrão. Uma tabela mais larga que o texto rola na horizontal. Perto da borda direita ou inferior da tabela aparece uma barra **+**: clique nela para adicionar uma coluna ou uma linha, ou arraste-a para adicionar várias. O tamanho da tabela aparece durante o gesto, por exemplo 2 × 4 para duas colunas e quatro linhas. Ao arrastar de volta, as vazias são removidas.

**Converter em banco de dados**, no menu da alça de uma tabela, cria um [banco de dados](/pt-br/documentacao/databases) sob a página e coloca um link para ele no lugar da tabela. A primeira linha dá os nomes das colunas e a primeira coluna os títulos das entradas. Uma coluna que contém só números, datas ou marcas de seleção recebe esse tipo; as outras contêm texto ou, para um status ou uma categoria, uma seleção. Desfazer traz a tabela de volta e mantém o banco de dados. Uma tabela com imagens continua na página, com o link abaixo dela. Convidados de uma página compartilhada não têm essa ação.

O menu de uma tarefa (`…`), que também abre com um clique direito na tarefa, muda o estado dela, oferece **Promover a ticket** com o Numo e entrega a tarefa a um agente de código pelo submenu **Agente**: **Iniciar um agente**, para executar o [agente de código](/docs/code-agent#start-code-conversation) do minddy em um dos seus computadores, **Abrir em** cada aplicativo de agente conectado ao MCP do minddy, ou **Copiar como prompt**. O prompt indica a página e traz a tarefa, as subtarefas dela e os títulos acima dela. **Iniciar um agente** é oferecido quando você pode escrever no projeto da página e um dos seus computadores pode executar o agente; quando você confirma as configurações dele, o minddy salva as alterações pendentes da página e, se esse salvamento falhar, **Não foi possível salvar a página.** aparece e nada começa. Enquanto o ponteiro está sobre uma tarefa, Shift+A inicia o agente de código nela e Shift+P a entrega ao primeiro aplicativo conectado, ou a copia quando nenhum está conectado. Para entregar uma seção inteira, selecione um título no nível principal da página, fora de um aviso ou de uma lista, e abra o menu do bloco: **Agente** oferece os mesmos destinos para o título e tudo o que vem abaixo dele, até o próximo título de nível igual ou superior. Se **Iniciar o ticket ou tarefa quando eu copiar seu prompt** estiver ativado em **Configurações da conta** → **Tickets**, as tarefas ainda a fazer no que você entrega passam para em andamento.

Clique em **Adicionar ícone** acima do título, ou no ícone de uma página que já tem um, para dar a uma página ou a um banco de dados um ícone próprio. O seletor tem três abas. **Emoji** lista os emojis, com uma busca. **Ícone** lista desenhos por categoria, com uma busca pelo nome (em inglês) e pela categoria. **Enviar** usa uma imagem que você escolhe com **Enviar uma imagem** ou solta no painel, ou o ícone de um site cujo endereço você digita em **Ou use o ícone de um site** antes de escolher **Importar**. Uma imagem enviada é reduzida a um quadrado de 256 pixels e salva com a página: quem pode abrir a página a vê. **Remover** tira o ícone. O ícone aparece onde quer que a página apareça: árvore de páginas, trilha de navegação, abas, menções e busca. Uma exportação em Markdown mantém um ícone emoji e deixa de fora um desenho ou uma imagem. O Numo e os agentes conectados pelo MCP do minddy podem definir o ícone quando criam ou alteram uma página: um emoji, um desenho ou o ícone de um site cujo endereço eles informam. Quando o site não tem ícone, a página mantém o dela. Eles também podem usar uma imagem que enviaram ao projeto ou encontraram em um de seus textos: ela vira um arquivo da página, reduzida como uma imagem que você envia.

O menu `/` agrupa os blocos em **Blocos básicos**, **Listas** e **Blocos avançados**, e o menu `@` agrupa por tipo o que você pode mencionar, como **Pessoas**, **Tickets** ou **Páginas**. Enquanto um menu está aberto, a `/` ou o `@` e o que você digita depois aparecem no texto como uma etiqueta destacada, com **Digite para pesquisar** até você digitar uma letra. As setas percorrem todas as seções, e Enter ou Tab escolhe. Command+Seta para cima ou para baixo, ou Ctrl no Windows/Linux, pula de uma seção para a outra. Pressione Esc, digite dois espaços seguidos ou escolha **Fechar menu**, no fim do menu, para fechá-lo: o que você digitou continua como texto simples. Um espaço logo depois da `/` ou do `@` sozinho também fecha o menu. Depois que você digita uma busca, um espaço sozinho faz parte dela, então `/lista com marcadores` ou `@Camille Roy` é buscado como digitado. O menu também fecha quando a busca não encontra nada, a menos que uma busca pelo sentido ainda esteja em andamento.

Use menções para vincular tickets, objetivos, pessoas ou páginas relevantes. Digite `@` seguido de um identificador, um nome ou um título, que pode conter espaços simples; o menu fecha das mesmas formas que o menu `/`, e ao escolher um item. O menu lista as pessoas e as páginas de todos os seus projetos, primeiro as do projeto atual; uma página de outro projeto vem seguida do nome do projeto. Projetos ocultos ficam de fora. Uma palavra que descreve o trabalho em vez de nomeá-lo também lista tickets encontrados [pelo sentido](/docs/navigation#search-by-meaning) em **Relacionados pelo sentido**, depois das correspondências de texto. Referências inversas ajudam leitores a encontrar páginas que apontam para a atual. Elas incluem tickets, objetivos e páginas de outros projetos que mencionam a página, visíveis apenas para quem pode abri-los. Um link fornece contexto, não acesso a um objeto privado de outro projeto. A menção de uma página que ainda não tem título mostra **Sem título**.

Assim que você digita `@`, o menu também lista o caderno de tarefas e seus ciclos atual e próximos em **Planejamento** (os ciclos só quando estão ativados), suas rotinas, as skills do repositório do projeto, seus servidores MCP conectados e as pull requests, as abertas primeiro. O que está ligado ao texto que você escreve vem primeiro, cada item na sua seção: em uma página, as subpáginas dela em **Subpáginas**; em um ticket ou objetivo, o item pai, os subtickets e os itens que o bloqueiam, que ele bloqueia ou relacionados em **Relações**, e a data de vencimento, ou a data-alvo do objetivo, em **Este ticket** ou **Este objetivo**. Na descrição de um ticket, e só nela, **Este ticket** também oferece o **Plano** do ticket: a pílula mostra **Plano** seguido do identificador, como `Plano: MIN-42`, e clicar nela leva o painel do ticket para a aba **Plano**. Servidores MCP mostram o logotipo do provedor, ou o ícone do site se for um servidor que você mesmo adicionou, e uma menção cujo nome é mais longo que a linha é encurtada com reticências. Uma menção guarda apenas o que ela aponta, nunca um nome: cada leitor vê o nome atual do destino, e um destino que ele não pode abrir aparece como **Indisponível**. Digite uma data depois de `@`, como `@hoje`, `@amanhã`, `@próxima segunda`, `@em 3 semanas`, `@15 novembro` ou `@amanhã 9h`, e escolha-a em **Datas**. A data fica fixa quando você a escreve: mostra **Hoje**, **Amanhã** ou **Ontem** enquanto está tão perto, depois a data completa. Clique em uma data em um editor para alterá-la ou adicionar um horário. Uma menção de data não envia nenhum lembrete. Acentos e palavras completas são opcionais: `@quinta em 2 semanas`, `@depois de amanha` ou `@15 nov` também funcionam, assim como horários ditos por extenso, como `@amanhã às 8 e meia` ou `@sexta quinze para as 9`. Um erro de digitação por palavra é tolerado, dois numa palavra longa: `@amanah às 8 e meia` é lido mesmo assim. Digite `@data` para abrir o seletor de data na data e hora atuais. Quando uma menção mostra uma data completa, passar o cursor sobre ela indica quanto falta ou quanto passou, como “em 3 semanas”. O compositor do Numo e a instrução das rotinas oferecem as mesmas menções, incluindo datas. Deixe o ponteiro sobre qualquer outra menção para ver mais sem sair do que está lendo: um ticket mostra seu cartão completo, um objetivo seu status, progresso, tickets e relações, uma página, uma rotina, uma skill ou o caderno de tarefas as primeiras linhas, um banco de dados as primeiras entradas, uma pessoa seu e-mail e sua função no projeto, um pull request o mesmo cartão de um ticket, com repositório, estado, título e verificações, um servidor MCP conectado se está autenticado e quantas ferramentas oferece, um ciclo seu progresso, e um projeto seus membros e suas funções. Clicar no cartão abre o mesmo que a menção. A menção de um pull request assume a cor do seu estado: cinza para rascunho, verde para aberto, roxa para mesclado, vermelha para fechado. Uma menção que você não pode abrir não mostra nada além. Referências inversas, páginas anexadas a um ticket ou objetivo, relações, o objetivo de um ticket e as pessoas da atividade e das estatísticas mostram o mesmo cartão; um agente MCP na atividade mostra de quem é a chave que ele usou.

Clicar na menção de uma página, em uma referência inversa, em uma página anexada a um ticket ou objetivo, ou em um link para uma página em um comentário ou resposta do Numo abre essa página em um painel lateral sobre o que você estava lendo. Leia ou edite ali, escolha **Expandir** para abrir a página inteira ou feche o painel para voltar. A seta ao lado de **Expandir** oferece **Abrir em uma nova aba**, que salva suas alterações antes e mantém o painel aberto. Entre **Expandir** e fechar, o menu **Opções de página** (`…`) do painel oferece as mesmas ações da página inteira; mover a página para a lixeira por ali fecha o painel e deixa você na página que está por baixo. Um banco de dados também abre no painel, com a barra de ferramentas compacta descrita no [guia de bancos de dados](/docs/databases#database-display); um registro aberto da tabela dele toma o seu lugar, e **Voltar**, no canto superior esquerdo do painel, retorna à tabela. Deixe o ponteiro sobre um link para outro site em uma página, em uma descrição, no caderno de tarefas, em um comentário ou em uma resposta do Numo para ver uma prévia da página, com imagem, título, descrição e site; em um comentário ou uma resposta, chegar ao link com a tecla Tab também a mostra. Em uma tela sensível ao toque, tocar no link o abre diretamente.


![Página de demonstração com títulos, parágrafos, caixas de tarefas e menção a um ticket.](/documentation/pt-BR/page-editor.webp)

### Formatar texto e escrever no celular {#editor-formatting}

Páginas, descrições, comentários e o caderno de tarefas compartilham o mesmo editor. Selecione um texto, ou blocos inteiros como descrito abaixo, para abrir a barra de seleção. A primeira linha mostra o tipo do bloco atual: escolha-a para abrir **Transformar em** e mudar o bloco. Em seguida vêm **Cor**, para o texto ou o plano de fundo, **Negrito**, **Itálico**, **Sublinhado**, **Tachado**, **Código**, **Adicionar link** (ou **Remover link** sobre um link), **Equação em linha**, que transforma o texto selecionado em uma equação em linha ou o contrário, **Limpar formatação** e **Copiar**, que copia a seleção. No computador, uma linha **Pergunte ao Numo** envia o trecho ao Numo, como descreve o [guia do Numo](/pt-br/documentacao/numo#work-with-numo), e em uma página uma linha **Comentário** ancora um comentário na seleção. **Transformar em** marca apenas o tipo do bloco em que a seleção está. Nas listas de cores, aqui e no menu do bloco, cada cor aparece pelo nome, escrita nessa cor ou sobre esse fundo. Clicar fora do editor encerra a seleção e oculta a barra, assim como escolher **Comentário**. As dicas mostram os atalhos: Command+B, Command+I, Command+U, Command+Shift+S e Command+E no macOS, ou Ctrl com as mesmas teclas no Windows/Linux. Em um editor, Command/Ctrl+B aplica negrito; fora dele, o atalho continua mostrando ou ocultando a barra lateral. Em um bloco de código, a barra mostra apenas o tipo do bloco, **Cor**, **Copiar**, **Pergunte ao Numo** e **Comentário**: uma cor de texto substitui o realce de sintaxe do código, uma cor de fundo o mantém e a cor padrão o restaura. As cores de texto e de fundo não são mantidas em Markdown. A barra acompanha o trecho selecionado enquanto a página rola e fecha quando o trecho sai da tela. Clicar em um link em um editor abre um menu com **Editar link**, **Abrir link**, **Copiar link** e, por último, **Remover link**, que remove o link mas mantém o texto; desfazer restaura o link. Em um endereço de e-mail, o menu mostra **Enviar um e-mail**, que abre seu app de e-mail, e **Copiar endereço**, que copia só o endereço, no lugar de **Abrir link** e **Copiar link**.

Shift+Enter começa uma nova linha dentro do mesmo bloco. Em um comentário, uma resposta ou uma mensagem ao Numo ou a um agente, Enter envia; em uma lista, uma tabela, uma citação ou um bloco de código, ele continua esse bloco. Um texto longo, como a descrição de um formulário de criação, as instruções de um agente ou a revisão de um pull request, só é enviado com Command/Ctrl+Enter, que também envia nos outros casos e nunca insere uma quebra de linha. Em uma tela sensível ao toque, Enter quebra a linha e o botão envia.

Para selecionar blocos inteiros, arraste de um bloco para outro ou desenhe um retângulo de seleção de fora do texto: pressione na margem ao lado dele ou no espaço vazio abaixo da página e arraste sobre os blocos. Cada bloco que o retângulo toca é selecionado; um clique ali sem arrastar continua colocando o cursor nessa linha, e Esc cancela o retângulo. Cada bloco alcançado é destacado com cantos arredondados, na cor do texto selecionado. Quando um único bloco está selecionado, a barra de seleção abre acima dele: suas ações (**Transformar em**, **Cor**, **Negrito** e os outros formatos, **Copiar**, **Pergunte ao Numo**, **Comentário**) se aplicam ao bloco, e depois de **Transformar em** ele continua selecionado para que outra ação possa vir em seguida. Com vários blocos selecionados, a barra fica oculta: abra o menu da alça de um bloco selecionado, que age sobre todos. Shift+clique em outro bloco, ou Shift+seta para cima e Shift+seta para baixo na borda de um bloco, ampliam a seleção em blocos inteiros. Esc seleciona o bloco em que você está escrevendo, e Esc de novo limpa a seleção. Command+A no macOS ou Ctrl+A no Windows/Linux seleciona primeiro o texto do bloco em que você está, inclusive em um bloco de código, e, pressionado de novo, todos os blocos. Com blocos selecionados, a seta para cima e a seta para baixo selecionam o bloco acima ou abaixo, Shift+seta para cima e Shift+seta para baixo adicionam ou removem blocos, Backspace ou Delete os exclui, Command/Ctrl+C os copia, Command/Ctrl+X os recorta, e Enter em um único bloco coloca o cursor no fim dele; digitar não faz nada. O menu do bloco age sobre todos os blocos selecionados. Digite no campo de busca do menu do bloco para chegar a qualquer uma das suas ações, incluindo tipos de bloco e cores: uma entrada de um submenu mostra o caminho, por exemplo **Transformar em** › **Título 1**. Imagens, arquivos, blocos de código, equações, divisores, menções e código em linha mostram o mesmo destaque quando estão selecionados, sozinhos ou dentro de uma seleção. Enquanto você escreve ou edita um comentário, Esc continua fechando ou cancelando o comentário. Em uma tela sensível ao toque, o toque longo continua selecionando texto, e arrastar não seleciona blocos.

Em uma lista com marcadores, numerada ou de tarefas, cada item é um bloco com a própria alça, mostrada à esquerda da lista quando você passa o cursor sobre o item; uma lista não tem mais alça própria: selecione os itens dela para agir sobre todos, já que o menu da alça age sobre o item ou sobre todos os itens selecionados. O + da alça adiciona um item do mesmo tipo abaixo, ou acima com Alt/Option-clique, com o menu `/` aberto. Arrastar a alça move o item, ou os itens selecionados, para qualquer lista que aceite esse tipo de item, incluindo listas aninhadas: um item com marcador pode ir para uma lista numerada, uma tarefa só entre tarefas, e uma lista esvaziada assim é removida.

No celular, o editor não mostra alças de bloco nem barra de seleção, e digitar `@` deixa um caractere comum. Enquanto um editor está em foco, uma barra flutuante fica acima do teclado e se oculta quando o teclado fecha: **Ditado por voz** (microfone) escreve o que você diz no cursor, em parágrafos, ou como lista, passos numerados, lista de tarefas ou título quando é isso que você dita, e no caderno de tarefas dita tarefas; **Inserir um bloco** (+) lista os blocos deste editor, nas mesmas seções do menu `/`, e insere o escolhido no cursor, como `/`; **Mencionar** (@) lista o que você pode mencionar, agrupado por tipo, e as datas que sua busca indica; depois vêm **Negrito**, **Itálico**, **Tachado**, **Código**, **Cor** (uma folha para a cor do texto ou do fundo), **Adicionar link**, **Diminuir recuo** e **Aumentar recuo** em uma lista, **Comentário** em uma página e **Ocultar teclado**, que fica fixo na extremidade direita. Uma folha inferior em que você escreve cresce até a altura total da tela, e a linha que você está digitando fica acima do teclado. Um toque longo seleciona texto em um editor, e a barra e suas folhas também funcionam no caderno de tarefas. A navegação inferior se oculta enquanto um campo de texto está em foco, como o título de uma página ou um comentário. Em uma tela sensível ao toque, **Adicionar ícone** fica sempre visível em uma página.

### Localizar e substituir em uma página {#find-and-replace}

Enquanto uma página está na tela, Command+F no macOS ou Ctrl+F no Windows/Linux abre uma barra de busca no canto superior direito do documento, esteja o cursor onde estiver; em uma página aberta no painel lateral, ela busca nessa página. O texto que você tinha selecionado vira a busca. Cada resultado é destacado, o atual com mais força, e a barra mostra a posição dele, por exemplo 2 de 7. Enter vai para o próximo resultado e Shift+Enter para o anterior; pressionar Command/Ctrl+F de novo seleciona o texto buscado. **Diferenciar maiúsculas e minúsculas**, **Palavra inteira** e **Expressão regular** refinam a busca; uma expressão inválida é sinalizada e não destaca nada. A busca abrange o corpo da página, não o título.

Se você pode editar a página, **Mostrar substituição** adiciona um campo para o texto de substituição, com **Substituir**, que substitui o resultado atual e passa ao próximo, e **Substituir tudo**. Em uma expressão regular, `$1` a `$9` inserem os grupos encontrados e `$&` o resultado inteiro; uma busca simples insere o texto exatamente como você digitou. Uma substituição é uma edição comum: ela é salva e chega aos outros editores como a digitação, e Command/Ctrl+Z a desfaz, **Substituir tudo** de uma só vez. Esc fecha a barra e volta ao texto. O caderno de tarefas tem a mesma barra. No restante do minddy, e quando outra caixa de diálogo está aberta sobre a página, Command/Ctrl+F abre a busca do navegador.

### Salvamento e portabilidade {#editor-save}

A página é salva enquanto você digita: cada alteração chega ao servidor em instantes, e o indicador de salvamento só mostra o salvamento em andamento quando o servidor leva mais de um segundo para aceitá-la. Várias pessoas podem editar a mesma página ao mesmo tempo, inclusive o mesmo parágrafo ou o título. As alterações de cada pessoa aparecem para as outras enquanto ela digita, assim como as edições que o Numo ou um agente conectado por MCP fazem na página.

Se a conexão cair, mantenha a página aberta. As alterações não salvas permanecem na página e são enviadas quando a conexão volta; as alterações dos outros chegam ao mesmo tempo e se mesclam com as suas. O minddy só abre outra página depois que suas alterações são salvas: enquanto elas não podem ser enviadas, ele mantém você na página e informa que o salvamento falhou. Fechar uma aba do navegador com alterações não salvas pede uma confirmação antes; sair do aplicativo para desktop não pede, e as alterações não salvas são perdidas. Se você perder o acesso à página ou a permissão para editá-la enquanto houver alterações não salvas, o minddy as desfaz e exibe uma mensagem. Quando o servidor recusa uma alteração, por exemplo um título com mais de 500 caracteres ou um link cujo protocolo não é permitido, o minddy desfaz essa alteração e exibe uma mensagem. O histórico pode ajudar a inspecionar versões salvas anteriormente.

Exportações Markdown e leituras de páginas por agentes preservam ícones e cores dos avisos na representação compatível. Uma imagem redimensionada também mantém sua largura, escrita como título da imagem (`![alt](src "width=60%")`), então edições do Numo, de agentes MCP ou do caderno de tarefas não a redefinem. Um vídeo é um link com o título `video`, sozinho na sua linha: `[demo.mov](src "video")`. Agentes leem uma menção de página como `[@Title](mention:page/<id>)` e podem escrevê-la com ou sem o título: o minddy salva `[@](mention:page/<id>)` e mostra a cada leitor o título atual da página; a forma antiga `[[page:<id>]]` continua aceita e é lida como a mesma menção, inclusive dentro de uma linha. As equações trafegam como LaTeX: `$E = mc^2$` dentro de uma linha e um bloco entre duas linhas `$$`. Um valor como `$5` continua sendo texto. Um diagrama Mermaid continua sendo um bloco de código `mermaid` em Markdown. O Markdown escrito em outro app ou por um agente pode usar formas que o minddy não tem; elas são lidas como a mais próxima. Os títulos 4 a 6 viram **Título 3**, uma lista numerada de tarefas vira uma **Lista de tarefas** sem os números, e as propriedades YAML no início de uma nota viram um bloco de código `yaml`. LaTeX entre `\(` e `\)` é uma equação na linha; entre uma linha `\[` e uma linha `\]`, é um bloco. `<sup>` e `<sub>` aparecem como sobrescrito e subscrito. Uma citação cuja primeira linha começa com um tipo como `[!warning]`, como o Obsidian e o GitHub escrevem, vira um **Destaque**: o tipo define o emoji, e um título depois do tipo vira um primeiro parágrafo em negrito. Os formatos de exportação diferem na fidelidade e no tratamento de anexos, então confira o documento resultante antes de substituir uma fonte original. Use blocos de código para comandos literais e preserve os pré-requisitos e avisos no texto ao redor. Uma tabela é uma tabela Markdown; quando as colunas têm largura própria, um comentário na linha acima as informa em pixels (`<!-- column widths: 160, 240 -->`). Mantenha essa linha se você editar a tabela em outro lugar.

## Discutir uma página e lidar com conflitos {#page-comments-and-collaboration}

Abra uma página do projeto e os controles de comentários. Selecione o conteúdo relevante ao criar um comentário ancorado, explique a pergunta ou mudança proposta e use menções para envolver um membro. Um leitor pode comentar quando o proprietário ativou **Pode comentar** para ele. Responda na discussão para manter a decisão junto ao contexto. Quando a pergunta de uma discussão estiver resolvida, escolha **Resolver**, ao lado do campo de resposta ou no menu **Ações do comentário** de um dos comentários dela, que um clique com o botão direito no comentário também abre: a discussão sai da página e fica na atividade da página, marcada como **Resolvida**, onde **Reabrir** a coloca de volta. Qualquer pessoa que possa comentar pode resolver ou reabrir uma discussão. O Numo pode fazer as duas coisas quando você pede, com a sua permissão para comentar: ele responde dentro da discussão, com o próprio nome, e a marca como resolvida quando a pergunta tiver resposta. Excluir o primeiro comentário de uma discussão exclui as respostas dela. No computador, a discussão de um bloco abre em um pequeno painel abaixo do trecho a que se refere, e você pode continuar lendo e editando a página ao redor. No celular, ela abre em uma folha inferior que também mostra o trecho citado. Quando a janela deixa espaço suficiente à direita do texto, as discussões abertas aparecem ali como cartões ao lado dos blocos e substituem os selos: clique em um cartão ou no trecho dele para abri-lo e responder. O botão **Comentários** do cabeçalho da página passa a ter um menu: **Mostrar os comentários ao lado do texto** desativa ou reativa os cartões, para todas as páginas neste navegador. Sem os cartões, os selos voltam. Apontar para um trecho comentado destaca o cartão dele. Um trecho comentado fica sublinhado e tingido de amarelo na página, com mais intensidade enquanto a discussão dele está aberta ou o ponteiro está sobre o cartão dela. Um comentário sobre um bloco inteiro marca todo o texto dele, e um bloco sem texto, como um divisor, uma imagem ou uma equação, recebe um contorno amarelo. Clique no trecho ou no selo de comentários do bloco para abrir a discussão; clique de novo no selo, pressione Esc ou clique em outro lugar para fechá-la. Uma discussão com texto que você ainda não enviou continua aberta quando você clica em outro lugar. Para escrever um comentário, escolha **Comentário** na barra de seleção ou no menu do bloco: o campo abre abaixo do trecho selecionado, que fica destacado enquanto você escreve. No computador, passar o ponteiro sobre um bloco sem comentários mostra à direita um botão **Comentar este bloco**, na altura da alça do bloco; um bloco comentado mostra ali seu selo de comentários. Em uma lista, cada tarefa ou marcador tem seu próprio botão, assim como tem sua própria alça: o comentário cita essa linha, e a entrada **Comentário** do menu do bloco faz o mesmo. Passar o ponteiro sobre esse botão destaca o bloco dele como uma seleção. Esse botão não aparece no celular.

Avatares de presença identificam quem está vendo a página. Enquanto alguém edita, o cursor e a seleção dessa pessoa aparecem no corpo e no título, em uma cor própria e identificados com o nome dela. O cursor de um leitor não é exibido. Um cursor mostra onde alguém está trabalhando, não que o texto dessa pessoa esteja salvo: o indicador de salvamento reflete apenas as suas alterações.


![Atividade da página ainda sem eventos e campo de comentário vazio.](/documentation/pt-BR/page-comments.webp)

### Recuperar um conflito de salvamento {#page-conflict}

Edições simultâneas são mescladas automaticamente, caractere por caractere, inclusive dentro do mesmo parágrafo. Um aviso de conflito ainda pode aparecer quando o minddy precisa recarregar a página enquanto você tem alterações não salvas: depois de uma desconexão durante a qual muitas alterações foram feitas, ou depois de uma alteração feita sem edição ao vivo, como uma importação em um banco de dados. Se as suas alterações e a versão recarregada modificaram o mesmo bloco de primeiro nível, o documento mantém a versão recarregada desse bloco e o aviso oferece a sua para análise.

Compare o bloco identificado com o documento atual. Escolha restaurar sua versão apenas quando realmente quiser substituir esse bloco por ela. Se sua ação em conflito foi uma exclusão, a opção de excluí-lo novamente aplica essa exclusão de forma explícita. Dispensar o aviso mantém o documento adotado e fecha o alerta; não restaura sua versão. Preserve o texto que deseja recuperar antes de dispensar e use o histórico para examinar versões salvas quando precisar de uma recuperação mais ampla. Essas escolhas afetam o bloco identificado, sem substituir toda a página às cegas.

Uma âncora pode desaparecer após edições do documento; leia a discussão antes de mover ou excluir o bloco referido. Comentários e atividade são internos ao projeto, com uma exceção: um link de compartilhamento protegido por senha e definido como **Pode comentar** ou **Pode editar** permite que os convidados leiam e escrevam comentários. Os convidados nunca veem a atividade nem as versões da página ([o que os convidados podem fazer](#page-guests)). Abra o link compartilhado para ver o que um visitante realmente recebe.

## Anexar e recuperar arquivos de páginas {#page-files}

Abra a página como membro do projeto e use os controles de anexo ou upload. Selecione um arquivo não vazio dentro do limite de 20 MB por arquivo. A cota de armazenamento da conta ou instância pode impor um limite adicional. Preserve o original até o upload ter êxito.

Imagens podem ser inseridas como blocos de imagem, vídeos MP4, WebM e QuickTime (`.mov`) como blocos de vídeo, e outros documentos podem ser anexados como blocos de arquivo. Um bloco de vídeo é reproduzido na página com os controles do navegador e nunca começa sozinho; quando o navegador não consegue reproduzir o arquivo, o bloco mostra o nome dele e **Baixar** no lugar. O servidor determina o tipo de mídia armazenado pelos bytes, sem confiar no nome do arquivo ou no rótulo do navegador. A aceitação do upload não garante uma prévia na página para todos os formatos; baixe o arquivo quando não houver prévia.

No editor do projeto, clique em uma imagem ou no nome de um bloco de arquivo compatível para abrir o mesmo visualizador de janela inteira usado pelos anexos dos tickets. Markdown (`.md`), texto simples (`.txt`, `.text`, `.log`), arquivos de código, dados e configuração (como `.ts`, `.sql`, `.yaml`, `.jsonl`), calendários e contatos (`.ics`, `.vcf`), CSV, TSV, PDF e formatos de áudio ou vídeo compatíveis abrem em contêineres próprios. Use Fechar ou Escape para voltar à página. Quando o texto tem várias imagens, Arquivo anterior e Próximo arquivo, ao lado de Fechar, ou as setas esquerda e direita do teclado passam de uma imagem para outra sem fechar o visualizador; as imagens de descrições e comentários funcionam da mesma forma. O menu Ações do arquivo (`…`) oferece Baixar. Em uma página editável, um bloco de arquivo oferece também Renomear, que muda o nome exibido na página, e imagens e arquivos oferecem Remover: pede confirmação, remove o bloco do documento e você pode desfazer isso no editor. O bloco de arquivo também mantém o controle direto Baixar. Os formatos não compatíveis, os links para arquivos externos e os blocos de arquivo em páginas compartilhadas mantêm o comportamento de download. As imagens de páginas compartilhadas usam o visualizador sem a ação de remoção.

![Visualizador CSV de janela inteira com tarefas de exemplo, um botão Fechar grande e o menu Ações do arquivo com Baixar, Renomear e Remover.](/documentation/pt-BR/file-preview.webp)

Confira se o arquivo aparece na página e abra ou baixe. Os bytes ficam no Storage, enquanto os metadados da página e do arquivo determinam o acesso. Salvar a página com sucesso não prova, por si só, que os bytes do arquivo estejam disponíveis.

### Arquivos compartilhados e falhas {#file-access}

Um arquivo referenciado em uma página compartilhada pode ficar disponível para seus visitantes. Arquivos de páginas fora da ramificação compartilhada não ganham acesso apenas porque outra página contém uma referência. Revise a página e os descendentes incluídos antes de compartilhar.

Se o upload falhar, confira tamanho, cota e mensagem de erro. Um operador de instância auto-hospedada também deve verificar configuração e políticas do Storage. Para um arquivo ausente após restauração, recupere os bytes brutos do Storage e os metadados correspondentes; restaurar apenas o banco de dados não recria o arquivo. As URLs de arquivos de uma página compartilhada são assinadas por até 24 horas quando a página é renderizada. Revogar um compartilhamento impede novas visitas autorizadas à página, mas não invalida imediatamente URLs de arquivos já entregues; elas podem continuar utilizáveis até expirar. Você não pode retirar cópias já baixadas pelos visitantes.


![Página de demonstração com um upload incompleto e um arquivo salvo de 67 bytes com a opção Baixar.](/documentation/pt-BR/page-file-states.webp)

## Inspecionar e restaurar uma versão de página {#page-history}

Abra o indicador de salvamento ou histórico da página para ver versões, ou o controle de comentários e atividade para inspecionar ações. Essas abas respondem a perguntas diferentes: uma versão salva é um estado do documento, enquanto a atividade pode incluir renomeação, exclusão ou restauração sem a mesma cópia de conteúdo.

Selecione uma versão para visualizar antes de restaurar. O histórico identifica autores e atividade de agentes, então compare o conteúdo com a mudança que quer desfazer. A interface anuncia uma janela de histórico de 30 dias; não trate o histórico como backup externo permanente. Uma alteração feita por um convidado de um link de compartilhamento leva o nome dele seguido de “(convidado)”.

### Restaurar e verificar {#restore-page-version}

Como membro autorizado do projeto, restaure a versão selecionada somente depois de revisar o conteúdo atual que será substituído. O estado anterior à restauração também entra no histórico, permitindo recuperá-lo depois enquanto for mantido.

Reabra ou atualize o editor depois da restauração e confira o corpo real da página. Um editor já aberto mantém uma versão desatualizada e não deve sobrescrever cegamente o estado restaurado. Versões de página não são backups completos da instância: bytes de anexos, arquivos excluídos e objetos relacionados podem ter ciclos de vida separados. Use os guias de recuperação de arquivos e do operador quando a informação ausente estiver fora do corpo salvo.


![Aba Versões com um estado anterior expandido, autor, Restaurar e aviso de retenção por 30 dias.](/documentation/pt-BR/page-history-preview.webp)

## Compartilhar uma página e revogar seu link {#publish-a-page}

Revise primeiro o conteúdo e os anexos da página do projeto. Depois, como proprietário ou Membro, escolha **Compartilhar** no cabeçalho da página, abra a aba do painel que leva o nome da página e escolha **Compartilhar página**, ou escolha **Compartilhar…** no menu da página. Um link não precisa de conta e abre só esta página e as subpáginas que você incluir; já a aba que leva o nome do projeto convida pessoas para o projeto inteiro, como descrito em [painel de compartilhamento do projeto](/docs/projects#share-panel). O painel de um leitor não tem segunda aba. Se a página ainda não tem link, um assistente faz uma pergunta por etapa:

1. **Quem pode abrir o link?** Escolha **Senha** ou **Qualquer pessoa com o link**.
2. **O que elas podem fazer?** Escolha **Pode ler** ou **Pode editar**. Com **Pode ler**, ative **Pode comentar** para que os visitantes também possam comentar.
3. **Escolha uma senha**: digite pelo menos oito caracteres.
4. **O que o link mostra?** Marque **Incluir subpáginas** para compartilhar também as páginas abaixo desta; a etapa informa quantas são. Sem marcar, o conteúdo delas fica fora do link.
5. **O link está pronto** mostra o link /p/ com **Copiar link**; **Abrir** fica no menu ao lado do botão. Em um dispositivo com menu de compartilhamento do sistema, o botão se chama **Compartilhar** e envia o link por ele, e **Copiar link** se junta a **Abrir** no menu. Depois escolha **Fechar**.

Um link aberto a **Qualquer pessoa com o link** é sempre somente leitura, por isso pula as etapas 2 e 3. A etapa 4 só aparece se a página tiver subpáginas. Um banco de dados não tem essa etapa, porque as entradas dele são sempre compartilhadas com ele. O botão da última pergunta se chama **Compartilhar página**: nada é compartilhado antes de você escolhê-lo, e fechar o assistente antes disso não compartilha nada.

Quando o link já existe, **Compartilhar página** nessa aba e **Compartilhar…** abrem as configurações do link, em uma janela com dois painéis. O painel da esquerda reúne as configurações: quem pode abrir o link, **Acesso** com **Pode comentar** abaixo de **Pode ler**, a senha e **Incluir subpáginas** com a quantidade. Nada se aplica antes de você escolher **Salvar e fechar**; fechar a janela de outro jeito, com Esc ou com um clique fora, mantém o link como estava. O painel da direita mostra o link, com o mesmo botão **Copiar link** ou **Compartilhar** do assistente, acima dos **Convidados** do link.

Enquanto o quadro de colaboração do projeto está ativado, **Incluir no quadro de colaboração** dá ao link uma aba no quadro. O interruptor fica na última etapa do assistente e nas configurações do link. [Adicionar páginas, bancos de dados e visualizações ao quadro de colaboração](/docs/feedback#feedback-pages-and-views) descreve o que os visitantes veem.

Abra o link em uma sessão separada do navegador sem sua conta. Teste a senha se habilitada, conteúdo da página, subpáginas desejadas e downloads. Uma menção de uma página do conjunto compartilhado mostra o título dela e a abre pelo mesmo link; uma menção de qualquer outra página mostra **Indisponível** e não abre. Isso verifica o que um visitante recebe, não suas permissões mais amplas de membro. Se o link permitir comentários ou edições, digite também um nome e teste um comentário ou uma edição.

![Janela Compartilhar página com Privado selecionado e opções de senha ou link.](/documentation/pt-BR/page-publish.webp)

### Permitir que visitantes comentem ou editem {#page-guests}

Os visitantes nunca precisam de uma conta do minddy. Para ler, precisam do link e, se ele for protegido, da senha. Em um link definido como **Pode comentar** ou **Pode editar**, uma barra acima da página pede um nome uma única vez, depois da senha: **Informe seu nome para comentar.** ou **Informe seu nome para comentar e editar.** O visitante digita um nome de até 60 caracteres e escolhe **Continuar**; até lá, ele só lê. O que um convidado escreve é assinado com esse nome seguido de “(convidado)” nos comentários, na atividade e nas versões. Um link aceita até 200 convidados.

Um convidado acessa a página compartilhada e, quando **Incluir subpáginas** está marcado, as páginas abaixo dela. Ele não vê a barra lateral do projeto nem os tickets, objetivos ou outras páginas. Dos membros do projeto, ele vê apenas o nome e o avatar, nunca o endereço de e-mail nem o papel: nos comentários, nas edições, nas menções e nas colunas **Pessoas**. O cabeçalho de uma página compartilhada mostra o ícone do projeto quando ele tem um. Os convidados não são membros do projeto e não contam para o limite de convidados por projeto do plano.

| Acesso | O que o visitante pode fazer |
| --- | --- |
| **Pode ler** | Ler a página, as subpáginas compartilhadas com ela e os arquivos delas. |
| **Pode comentar** | Além disso: ler e escrever comentários, mencionar um membro do projeto, editar ou excluir os próprios comentários e resolver uma discussão. |
| **Pode editar** | Além disso: editar o título, o corpo e o ícone e enviar arquivos. Quando as subpáginas estão incluídas: adicionar subpáginas e mover para a lixeira as páginas abaixo da página compartilhada. |

Nenhum convidado pode usar o Numo ou a busca, exportar, duplicar, adicionar aos favoritos ou compartilhar uma página, restaurar uma página da lixeira, nem mover para a lixeira a própria página compartilhada. Seja qual for o nível de acesso, um convidado nunca vê o histórico de versões da página nem a atividade dela, e não pode restaurar uma versão: o painel dele mostra apenas os comentários, nas páginas e nos bancos de dados. Em um banco de dados compartilhado, um convidado com um link em **Pode editar** edita os valores das células, as entradas e as colunas como em uma página; com **Pode ler** ou **Pode comentar**, a tabela é somente leitura ([o que a somente leitura permite](/pt-br/documentacao/databases#entry-actions)).

Em uma página compartilhada, o menu de menções lista os convidados do link entre as pessoas, ao lado dos membros do projeto, cada um como “Nome (convidado)”. Um membro que edita ou comenta a página vê ali os convidados dos links de páginas do projeto. Um convidado vê os membros, os outros convidados do próprio link e as páginas da ramificação compartilhada. Mencionar um convidado mostra o nome dele no texto, mas não envia nenhuma notificação, porque um convidado não tem conta nem caixa de entrada. Mencionar um membro em um comentário notifica esse membro; a caixa de entrada e a notificação push dele identificam o convidado como “Nome (convidado)”. Um convidado que edita vê os cursores e as seleções dos membros e dos outros convidados que editam a mesma página, e eles veem os dele, com o nome dele. A página que um convidado tem aberta acompanha as edições dos outros em cerca de dois segundos.

O painel da direita das configurações do link lista os **Convidados**: todos os que entraram no link com um nome, com a última atividade, da mais recente para a mais antiga. A lista é um histórico. Ela mantém os convidados cuja sessão terminou, inclusive depois de uma alteração de senha ou de acesso. Em um link que nunca permitiu comentários nem edições, ela não lista ninguém, porque quem lê não informa um nome. Um convidado cuja sessão ainda funciona tem um botão **Remover**. **Remover** pede confirmação e depois encerra a sessão desse convidado. Quem ainda tiver a senha pode entrar de novo; altere a senha para impedir. Alterar a senha ou o acesso desconecta todos os convidados: eles digitam de novo a senha e o nome. Uma sessão de convidado sem uso por 30 dias termina sozinha. O proprietário do projeto acompanha todos os links do projeto e as visitas deles na [aba **Compartilhamento**](/docs/projects#shared-items) das configurações do projeto.

### Revogar e verificar {#revoke-page}

Volte às configurações do link, escolha **Parar de compartilhar** na parte de baixo do painel da esquerda e confirme: o link antigo para de funcionar, a janela se fecha, e compartilhar de novo recomeça pelo assistente e cria um novo link. Depois da revogação bem-sucedida, abra o link antigo anonimamente e confira se o acesso é negado. Você não pode retirar cópias ou capturas já recebidas pelos visitantes. As URLs de download de arquivos já entregues por uma página compartilhada são assinadas por até 24 horas. A revogação impede novas visitas à página, mas essas URLs de arquivos já emitidas podem permanecer válidas até expirar.

Parar de compartilhar também encerra as sessões dos convidados do link. O proprietário do projeto pode parar um link sem abrir a página dele: nas configurações do projeto, a [aba **Compartilhamento**](/docs/projects#shared-items) oferece **Desativar link** no menu **Mais ações** de cada linha.

Links de páginas de usuários continuam `noindex` e são separados do manual oficial indexado. Noindex é uma política de descoberta, não uma senha de acesso. Se um descendente ou arquivo puder ser lido inesperadamente, revogue primeiro, inspecione a ramificação compartilhada e teste novamente antes de encaminhar um link corrigido. Arquivos de páginas não compartilhadas não ganham acesso por uma referência interna.

## Exportar ou imprimir uma página {#import-export-and-print-pages}

Abra o menu do documento da página e escolha Exportar. Selecione Markdown para uma página (.md) ou um ramo (.zip), PDF para abrir a visualização de impressão ou, quando a página for um banco de dados, o arquivo dele (.zip) ou a tabela em CSV (.csv). Confira o escopo oferecido antes de confirmar: uma página, seu ramo e um arquivo de banco de dados contêm elementos diferentes.

Abra a exportação e confira os títulos, os blocos de aviso, os links e os anexos necessários para quem vai ler. Na exportação, as menções mostram os títulos atuais das páginas, e as menções de páginas incluídas na exportação viram links relativos. A ação PDF abre uma visualização de impressão legível sem toda a navegação do aplicativo. Use os controles de impressão do navegador para imprimir ou salvar um PDF. O menu do documento não oferece uma ação de importação geral. As importações aceitas começam em um banco vazio, conforme o [guia de importação de bancos de dados](/pt-br/documentacao/databases#import-a-database).


![Menu de exportação do documento com Markdown (.md) e Imprimir / PDF.](/documentation/pt-BR/page-export.webp)

### Arquivos de banco de dados e limites {#export-fidelity}

Um arquivo de banco de dados (.zip) inclui seu ramo: Markdown e CSV, o esquema exato e as cores das opções, valores, conteúdos, datas e horários, páginas aninhadas e os dados dos arquivos. Importe-o em um banco novo e vazio para restaurar essa estrutura. As visualizações salvas do banco de dados não fazem parte do arquivo: recrie-as depois da importação. Duplicar um banco de dados mantém suas visualizações.

CSV (.csv) baixa só a tabela do banco de dados: uma linha de cabeçalho com a coluna de nome e cada propriedade, depois uma linha por entrada, na ordem do banco. As células trazem valores simples: as pessoas pelo nome e as opções pelo rótulo. O arquivo ignora os filtros e a ordenação da visualização na tela e não inclui o conteúdo das entradas, os anexos nem o esquema. Uma célula que começa com `=`, `+`, `-` ou `@` recebe um apóstrofo na frente, para que uma planilha não a execute como fórmula. Para levar um banco de dados a outro projeto, exporte o arquivo (.zip).

Uma exportação não transfere senhas, credenciais de provedores de conta nem assinaturas. Para mover o trabalho de uma conta entre instâncias, use o guia de transferência de dados da conta. Se um formato importado não conseguir preservar um bloco ou uma propriedade externa, confira o resultado antes de usá-lo como substituto. Não exclua o original só porque foi criado um arquivo para download.


## Rotinas para novas entradas {#entry-routines}

O proprietário pode escolher este banco como gatilho em [Rotinas](/docs/scheduled-routines#conditions). As condições usam as propriedades tipadas da entrada. Uma entrada vazia pode aguardar o preenchimento das propriedades. Criação, duplicação, importação de banco e movimentação permitida para o banco contam como chegadas; restauração não. Remover uma propriedade referenciada ou mudar seu tipo exige corrigir o filtro da rotina.
