---
{
  "id": "pages",
  "locale": "fr",
  "title": "Pages",
  "shareHighlights": [
    {
      "text": "Pages",
      "tone": "sky",
      "icon": "file"
    }
  ],
  "summary": "Créez un wiki de projet, rédigez et commentez les pages, gérez les fichiers et l’historique, partagez ou exportez le contenu et retrouvez le parcours d’import des bases.",
  "topic": "Pages et bases de données",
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
    "fact": "agent:claude-code (MIN-1425: equations drawn in published comments, messages and answers; checked against components/markdown-math.tsx, components/markdown.tsx, components/assistant/chat-message.tsx and components/ai-elements/message.tsx; covered by unit tests and a browser check; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1422: Mermaid code blocks shown as diagrams; checked against components/mermaid-diagram.tsx, components/code-block-surface.tsx and lib/mermaid-render.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1420: quotes that start with [!type] read as callouts; checked against components/pages/blocks/callout.ts and lib/pages-callout-paste.ts; covered by unit tests and a browser check in a page, an issue description and the notebook; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1421: headings 4 to 6, numbered task lists, superscript and subscript, LaTeX delimiters and YAML headers read from Markdown; checked against components/pages/blocks/heading.ts, components/scratchpad/task-markdown.ts, components/pages/script-marks.ts, components/pages/blocks/math.ts and components/pages/front-matter.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1298: log, code, data, configuration, calendar and contact files open in the plain text reader, TSV as a table; checked against lib/attachment-preview.ts, lib/server/csv-preview.ts and components/file-viewer.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: the save indicator waits before it shows; checked against components/pages/page-view.tsx and lib/use-lasting-flag.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: Enter sends a message or a comment and continues a list, table, quote or code block, long texts need Command/Ctrl+Enter, a touch screen breaks the line; checked against lib/keyboard/send-shortcut.ts, lib/keyboard/use-send-shortcut.ts and components/editor/document-editor.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry, whose settings are confirmed before the page is saved; checked against components/agent/build-actions.tsx and components/agent/use-code-agent-launcher.ts; covered by unit tests; no figure shows it); agent:claude-code (UI & UX refinements: Command/Ctrl with an arrow jumps between the sections of the / and @ menus; checked against lib/suggestion-menu.ts, components/pages/page-slash-command.tsx and components/markdown-mention.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1260: tables in the shared editor, checked against components/pages/blocks/table.ts, components/pages/table-editing.ts, components/pages/table-html.ts, components/editor/table-controls.tsx, components/pages/table-commands.ts, components/pages/table-to-database.ts, lib/database-import/from-table.ts and messages/fr.json, and in component tests; rest of the article unchanged; no figure affected); agent:claude-code (December UI refinements: the preview of an external link also opens in editors, on hover only, checked against components/editor/link-preview.tsx and in the issue form; figure page-file-states recaptured: file blocks are gray cards without a border, shown with response-only demonstration files on the Aurora demo; checked against components/pages/blocks/file-view.tsx; text unchanged); agent:claude-code (MIN-1245: Previous file and Next file between the images of one text in the reader opened from an image block, checked against components/pages/blocks/image-view.tsx, components/image-viewer.tsx and messages/fr.json; rest of the article unchanged; no figure affected); agent:claude-code (agent image icons: fr text updated from the English revision 35: the icon paragraph now says Numo and MCP agents can use an image they uploaded to the project or found in one of its texts, copied into a file of the page and reduced like an uploaded image, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/page-icon-upload.ts, lib/server/document-images.ts, lib/server/assistant/tools/pages.ts, lib/server/mcp/page-tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: fr text updated from the English revision 34: #page-editor: the task menu's Agent submenu, Shift+A and Shift+P on a hovered task, the Agent entry of a top-level heading's block menu, and page icons set by Numo and MCP agents; facts as reviewed in en; rest of the article unchanged; no figure recaptured); agent:claude-code (link preview cards: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1153: the page and database icon picker with its Emoji, Icon and Upload tabs, the icon search, image upload and site icon import, the 256-pixel reduction, Remove, where the icon shows and what a Markdown export keeps, checked against components/pages/page-icon-picker.tsx, components/pages/page-icon-grid.tsx, components/page-icon.tsx, lib/page-icon.ts, lib/server/page-icon-upload.ts, lib/pages-markdown.ts and messages/en.json, with their unit tests; not exercised in a browser; no figure shows the picker, existing figures kept); agent:claude-code (MIN-1152 list item comments: translation of the English revision; facts as reviewed in en); agent:claude-code (favorites order: translation of the English revision; facts as reviewed in en); agent:claude-code (email links in editors: the link menu of a mailto link shows Send an email and Copy address, which copies the address without the mailto: scheme, checked against components/markdown-link-menu.tsx, lib/markdown-link.ts, lib/markdown-link.test.ts and messages/*.json; not exercised in a browser; no figure shows the link menu, existing figures kept); agent:claude-code (MIN-1079: export section and database export limits extended with the CSV (.csv) table of a database, its columns, row order, plain values, formula apostrophe and what it leaves out, checked against lib/server/database-export.ts, lib/server/pages-export.ts and their tests, components/pages/page-document-actions.tsx and messages/*.json; exercised in a browser on a local candidate against the preview database; the export menu figure shows a plain page and is unaffected; no screenshot recaptured); agent:claude-code (MIN-1089: header Share now opens the project share panel; link sharing moved to the panel's second tab, named after the page, reached through Share page; the Share… menu entry is unchanged; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/fr.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the link to /docs/projects#share-panel relies on the section added to the projects article by the same change; figure publish-a-page-steps (page-publish.png) still shows the unchanged Share page dialog, not recaptured); agent:claude-code (MIN-1065 second follow-up: corrects two statements of the earlier pass; a guest on a Can edit link editing a shared database, and the link's guests listed among the people of the mention menu for members and guests and mentioned without a notification, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/fr.json; no figure affected); agent:claude-code (MIN-1065 follow-up: the Share…, Share page and Stop sharing labels of the page sharing dialog, formerly Publish…, Publish page and Unpublish, checked against messages/fr.json; what a guest sees (comments only, never the activity or the versions), member names and avatars, the guest mention menu, the guest's name in notifications, live cursors and the project icon in the shared header written from the ticket's change description, with the two-second catch-up checked against lib/use-page-collaboration.ts; not exercised in a browser for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) still shows the former dialog title and needs recapturing, and its alt text now names the Share page dialog); agent:claude-code (MIN-1065: access levels of a publication link, share guests, the guest list of the publication dialog, the always-included entries of a published database and the pointer to the Shared items tab, checked against docs/security/project-roles.md section 8, components/pages/page-publish-dialog.tsx, components/pages/share-shell.tsx, lib/server/page-actor.ts, lib/server/share-guests.ts and lib/server/view-shares.ts; labels checked against messages/fr.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no screenshot recaptured: figure publish-a-page-steps (page-publish.png) is stale, it still shows the dialog's previous description sentence and needs recapturing, while its alt text and caption stay accurate; other figures unaffected and kept); agent:claude (MIN-879: mention hover cards per type and the backlink and page resource cards checked against components/mention-hover-card.tsx, lib/server/mention-preview.ts, app/api/mentions/preview/route.ts and components/pages/page-backlinks.tsx; existing figures unaffected and kept; no capture taken); agent:claude (context mentions and the link menu: source review of lib/use-context-mentions.ts, components/mention-chip.tsx, components/mention-suggest.tsx and components/markdown-link-menu.tsx; sentences added on the contextual sections of the @ menu, the issue plan mention, truncated mentions, MCP logos and the link menu; no browser walkthrough, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 3 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 5 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude (MIN-1002: block comment thread rewritten against components/pages/page-comment-thread.tsx, components/pages/block-comments.ts and components/pages/page-comment-layer.tsx, and walked through in a browser on a local build: popover under the passage, badge and passage clicks, unsent text, phone sheet; thread resolution and margin threads then documented against components/pages/page-comment-margin.tsx and components/pages/page-activity.tsx, walked through at a wide and a narrow window; existing figures unaffected and kept); agent:claude (MIN-1031: Numo answering and resolving page threads documented against lib/server/assistant/tools.ts, lib/server/assistant/execute-tool.ts and lib/server/assistant/tool-policy.ts; covered by tests, no browser walkthrough; no figure affected); agent:claude (MIN-1036: the mention sentence on MCP logos extended to the site icon of a server added by hand, against lib/mcp-catalog.ts and components/mcp-service-logo.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: the `@` menu of descriptions, comments, pages and routine instructions now lists the people and pages of every project, documented against lib/use-mention-sources.ts and lib/use-mention-sources.test.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1041: backlinks from issues, objectives and pages of other projects, written from typed mentions and filtered by the reader's project access, documented against lib/server/page-links.ts, lib/server/page-backlinks.ts, lib/server/page-tools.ts and their tests; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/pages/page-share-wizard.tsx, components/pages/page-publish-dialog.tsx, components/share-board-switch.tsx and messages/*.json; the switch was seen in the link settings of a database in a browser on a local candidate, not on the wizard's last step; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060: Open in the menu of the Copy link button on the wizard's last step, checked against components/pages/share-choices.tsx and messages/*.json and seen in the link settings in a browser on a local candidate; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1425 sentence self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1422 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1420 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1421 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1298 format list written in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1333 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1260 table paragraph, written from the English revision 38 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr December UI refinements link preview sentence written from the English source in the locale's register and glossary, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1245 sentence, written from the English revision 36 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr agent image icon sentence translated from en revision 35, formal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr UI refinements passages translated from en revision 34, formal register and glossary, labels taken from messages/fr.json; self-reviewed; agent review, not human acceptance); agent:claude-code (fr link preview sentence, translated from the English revision in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1153 paragraph on page icons, written from the English source with the catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1152 list item comment sentence, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr favorites order passage, translated from the English revision in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr email link menu sentence, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1079 CSV export passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1089 share panel passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1065 publication access, guest and guest-list paragraphs, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude (fr sentences translated from en revision 23 with the glossary register; agent self-review, not human acceptance); agent:claude (fr context-mention and link-menu sentences translated from en revision 24 with catalog UI labels, glossary and register; agent self-review, not human acceptance); agent:claude (fr comment-thread sentences translated from en revision 25 with catalog UI labels, glossary and register; agent self-review, not human acceptance); agent:claude (fr Numo thread sentence translated from en revision 26 with glossary and register; agent self-review, not human acceptance); agent:claude-code (MIN-1060 follow-up: fr label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: fr changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance)",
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
    "Construire un wiki de projet",
    "Écrire une page avec blocs et mentions",
    "Discuter d’une page et gérer les conflits",
    "Joindre et récupérer des fichiers de page",
    "Inspecter et restaurer une version de page",
    "Partager une page et révoquer son lien",
    "Exporter ou imprimer une page"
  ],
  "figures": [
    {
      "id": "create-and-organize-pages-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/page-create-menu.webp",
      "alt": "Menu de création proposant Nouvelle page et Nouvelle base de données.",
      "caption": "Les contrôles des pages du projet permettent de choisir un document ou une base de données.",
      "revision": 47,
      "reviewed": true,
      "capturedAt": "2026-10-20",
      "viewport": [
        278,
        129
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "page-editor-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/page-editor.webp",
      "alt": "Page de démonstration avec titres, paragraphes, cases de tâches et mention d’un ticket.",
      "caption": "Les titres, blocs de tâches et la mention AUR-2 structurent la page. Ce contenu est un exemple de démonstration.",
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
      "src": "/documentation/fr/page-comments.webp",
      "alt": "Fenêtre d’activité de la page avec modification de démonstration et champ de commentaire vide.",
      "caption": "Lisez l’activité et rédigez un commentaire dans le champ. Aucun commentaire n’a été envoyé dans cet exemple.",
      "revision": 47,
      "reviewed": true,
      "capturedAt": "2026-10-20",
      "viewport": [
        608,
        616
      ],
      "theme": "light",
      "padding": 24
    },
    {
      "id": "page-files-steps",
      "kind": "screenshot",
      "src": "/documentation/fr/page-file-states.webp",
      "alt": "Page de démonstration avec un envoi inachevé et un fichier enregistré de 67 octets proposant Télécharger.",
      "caption": "Vérifiez l’état réel du fichier : la seconde pièce jointe est disponible, contrairement au premier envoi inachevé.",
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
      "src": "/documentation/fr/page-history-preview.webp",
      "alt": "Onglet Versions avec un état antérieur déplié, son auteur, Restaurer et l’indication de conservation pendant 30 jours.",
      "caption": "Prévisualisez un état enregistré et comparez-le à la page actuelle avant de le restaurer.",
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
      "src": "/documentation/fr/page-publish.webp",
      "alt": "Fenêtre Partager la page avec Privée sélectionné et options par mot de passe ou lien.",
      "caption": "Privée conserve la page dans le projet. Vérifiez le public souhaité avant de partager la page.",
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
      "src": "/documentation/fr/page-export.webp",
      "alt": "Menu d’export du document avec Markdown (.md) et Imprimer / PDF.",
      "caption": "Choisissez Markdown pour télécharger le document, ou Imprimer / PDF pour ouvrir la vue imprimable.",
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
      "src": "/documentation/fr/file-preview.webp",
      "alt": "Lecteur CSV sur toute la fenêtre avec des tâches de projet d’exemple, un grand bouton Fermer et le menu Actions du fichier proposant Télécharger, Renommer et Retirer.",
      "caption": "Le lecteur commun place Fermer sous l’aperçu. Le menu Actions du fichier propose Télécharger et, si les droits le permettent, Renommer et Retirer.",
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

Les pages constituent le wiki d’un projet, avec ses documents, ses sous-pages et ses entrées de bases de données. Retrouvez l’organisation et la rédaction du contenu, la collaboration, les fichiers, les versions, le partage et l’export dans les sections suivantes. Les imports commencent depuis une base vide, selon le [guide des bases de données](/fr/documentation/databases#import-a-database).

## Construire un wiki de projet {#create-and-organize-pages}

Ouvrez les pages d’un projet en tant que propriétaire ou Membre ; les lecteurs peuvent ouvrir les pages mais pas en créer. Le menu + propose une page pour un document ou une base pour une liste structurée. Donnez un titre utile et écrivez la spécification, décision ou procédure à conserver.

Créez des sous-pages pour les documents associés et déplacez-les ou réordonnez-les dans l’arbre. Une page ne peut pas devenir sa propre descendante. **Tout replier**, à côté du + en haut de l’arbre, referme toutes les branches ouvertes ; il est disponible dès qu’une branche est ouverte. Une duplication crée un nouveau contenu plutôt qu’une référence vivante. Examinez la branche dupliquée avant modification ou partage. Pour créer une sous-page en écrivant, tapez `/` et choisissez **Sous-page** : minddy crée la page enfant sous la page courante, insère sa mention au curseur suivie d’une espace, puis ouvre la nouvelle page dans le panneau latéral, à côté de la page que vous rédigez ; choisissez **Agrandir** pour l’ouvrir en entier. Vous pouvez continuer d’écrire après la mention sur la même ligne, comme après toute mention. Une page créée depuis la barre latérale s’ouvre en entier. Une page plus ancienne peut encore afficher des blocs de sous-page : la première fois qu’une personne autorisée à la modifier l’ouvre, chaque bloc devient une ligne contenant seulement la mention de l’enfant, et les commentaires et liens de bloc continuent de pointer vers elle. L’ouverture par un lecteur ne convertit rien. Lorsque vous dupliquez une page avec ses sous-pages, les mentions des pages copiées pointent vers les copies, y compris dans une phrase.

### Favoris et suppression {#page-tree}

Ajoutez une page aux favoris pour la faire apparaître en haut de l’arbre du projet. Faites glisser une page juste au-dessus ou au-dessous d’un favori pour l’ajouter aux favoris à cet endroit, ou un favori au-dessus ou au-dessous d’un autre pour les réordonner ; faites glisser un favori vers le reste de l’arbre pour l’en retirer : il reste là où vous le déposez. Ces favoris sont partagés dans le projet, contrairement à une note du carnet privé. Liez une page au ticket qui a besoin de son contenu actuel ; le titre de la ressource suit les renommages. Depuis le menu `…` de la page ouverte, **Copier** propose **Copier le lien** et **Copier le contenu de la page**, qui copie le titre et le corps en Markdown (non proposé pour une base). Commande+Maj+L sur macOS ou Ctrl+Maj+L sur Windows/Linux copie le lien de la page ouverte.

La suppression envoie les pages prises en charge à la corbeille. Depuis un menu de page, **Déplacer vers la corbeille** demande d’abord une confirmation qui nomme la page et le nombre de sous-pages emportées ; elles restent restaurables depuis la corbeille pendant 30 jours. Supprimer une mention ne déplace jamais une page vers la corbeille. Déplacer une page enfant vers la corbeille depuis l’arbre retire de la page parente la ligne qui ne contient que sa mention ; restaurer la page rajoute cette ligne à la fin de la parente, sauf si celle-ci la mentionne encore ailleurs. Une mention au sein d’une phrase n’est jamais retirée. Vérifiez la branche avant de supprimer, puis utilisez la récupération lorsque le contenu doit être conservé. Une entrée avec des valeurs de colonnes peut être réordonnée dans sa base, mais pas déplacée à l’extérieur. Si un déplacement est refusé, vérifiez hiérarchie et type d’entrée plutôt que de le forcer.


![Menu de création proposant Nouvelle page et Nouvelle base de données.](/documentation/fr/page-create-menu.webp)

Maintenez Maj et cliquez sur des pages de l’arborescence pour en sélectionner plusieurs ; le clic les sélectionne au lieu de les ouvrir dans une nouvelle fenêtre, et un clic dans l’espace vide de l’arborescence vide la sélection. **Actions** dans la barre flottante, ou Command+K sur macOS ou Ctrl+K ailleurs, les promeut en tickets dans une seule conversation avec Numo, qui crée un ticket par page, les ajoute aux favoris ou les en retire, ou les déplace vers la corbeille avec leurs sous-pages après confirmation. **Demander à Numo** ouvre Numo avec toutes les pages sélectionnées dans son contexte.

## Promouvoir une page en ticket {#promote-page-to-issue}

Quand une page décrit du travail à faire, le propriétaire ou un Membre peut la transformer en ticket avec Numo. Les lecteurs ne voient pas cette action. La promotion nécessite un budget IA disponible ou une clé personnelle compatible.

1. Choisissez **Promouvoir en ticket** dans le menu de la page dans l’arbre (`…` ou clic droit sur la ligne) ou dans le menu `…` de la page ouverte (**Options de la page**). La même action est proposée pour une entrée de base ouverte dans le panneau latéral, ainsi que dans le menu de la poignée d’une seule entrée, comme l’explique le [guide des bases de données](/fr/documentation/databases#entry-actions).
2. Si la page ouverte contient des modifications non enregistrées, minddy les enregistre d’abord. Si cet enregistrement échoue, minddy indique que la page n’a pas pu être enregistrée et Numo ne s’ouvre pas. Relancez la promotion une fois la page enregistrée.
3. Numo s’ouvre dans le projet de la page, avec la page en contexte, et reçoit une demande : lire son titre, son contenu et, pour une entrée de base, ses propriétés. Si la page manque de clarté, ou si une base laisse le périmètre du ticket ambigu, Numo pose ses questions avant de créer quoi que ce soit. Répondez-y dans la conversation.
4. Numo crée un seul ticket et y joint la page. Ouvrez le ticket et vérifiez son identifiant, son périmètre, ses propriétés et la page jointe.

Contrairement à une tâche promue depuis le carnet, la page n’est pas retirée : elle reste à sa place dans l’arbre, avec son contenu et ses sous-pages. Si la création échoue ou que le résultat reste incertain après une erreur réseau, cherchez le ticket avant de relancer la promotion.

## Écrire une page avec blocs et mentions {#page-editor}

Ouvrez la page et modifiez son titre ou son corps en tant que propriétaire ou Membre. Les lecteurs peuvent ouvrir et lire les pages, mais ne peuvent ni les modifier, ni les importer, ni les dupliquer, ni les ajouter aux favoris, ni les partager, ni restaurer une version. Le menu slash et les commandes de mise en forme insèrent titres, texte, listes à puces, numérotées et de tâches, citations, encadrés, blocs de code, équations, tableaux, séparateurs, dépliants (sections repliables), sous-pages, images, vidéos et fichiers. Un encadré peut porter une icône emoji et une couleur de palette ; utilisez-les pour distinguer une information, sans faire de la couleur l’unique moyen de comprendre un avertissement. Une **Équation** s’écrit en LaTeX et s’affiche avec KaTeX. Choisissez-la dans le menu `/` pour une équation sur sa propre ligne, ou saisissez du LaTeX entre `$$` dans une phrase, comme `$$x^2$$`, pour une équation dans le texte. Cliquez sur une équation pour modifier son LaTeX avec un aperçu en direct, dans une fenêtre contextuelle sur ordinateur ou un panneau sur téléphone. Un LaTeX impossible à afficher apparaît en rouge avec un message, et enregistrer une équation vide la supprime. Les équations s’affichent aussi dans les descriptions, les commentaires, le carnet de tâches et les conversations avec Numo.

Un bloc de code dont le langage est **Mermaid** affiche le diagramme que décrit son texte. Les boutons **Afficher le code** et **Afficher le diagramme**, en haut du bloc, passent de l’un à l’autre ; le code reste affiché après une modification. Si le texte contient une erreur, le bloc montre le code et la ligne à corriger. Les diagrammes s’affichent aussi dans les descriptions, les commentaires, le carnet de tâches et les réponses de Numo. Votre navigateur les dessine, sans envoyer leur texte à un autre service.

Choisissez **Tableau** dans le menu `/`, ou collez un tableau Markdown. Vous pouvez aussi le saisir : une ligne d’en-tête comme `| Nom | Âge |`, puis `| --- | --- |` à la ligne suivante et Entrée. Tab passe à la cellule suivante, Entrée à celle du dessous, et les deux ajoutent une ligne à la fin du tableau ; Entrée dans une dernière ligne vide sort du tableau. Maj+Entrée va à la ligne dans une cellule. Pointez une cellule pour afficher un trait fin au-dessus de sa colonne et à côté de sa ligne. Près du bord du tableau, ce trait devient une poignée : faites-la glisser pour déplacer la colonne ou la ligne, ou cliquez dessus pour aligner, insérer, déplacer, dupliquer, effacer ou supprimer, avec une confirmation pour la suppression. Sur un écran tactile, les poignées suivent le curseur, et Alt+F10 les atteint au clavier. Une cellule contient du texte, des liens, des mentions, des équations dans le texte et des images : une liste, un titre ou un bloc de code collés y deviennent des lignes de texte, et une cellule fusionnée collée depuis une autre application est divisée. Les descriptions de tickets, les commentaires et le carnet acceptent les tableaux de la même façon.

Faites glisser la ligne entre deux colonnes pour régler la largeur de celle de gauche, et double-cliquez dessus pour revenir à la largeur par défaut. Un tableau plus large que le texte défile horizontalement. Près du bord droit ou du bas du tableau, une barre **+** apparaît : cliquez dessus pour ajouter une colonne ou une ligne, ou faites-la glisser pour en ajouter plusieurs. La taille du tableau s’affiche pendant le geste, par exemple 2 × 4 pour deux colonnes et quatre lignes. Revenir en arrière retire celles qui sont vides.

**Convertir en base de données**, dans le menu de la poignée d’un tableau, crée une [base de données](/fr/documentation/databases) sous la page et met un lien vers elle à la place du tableau. La première ligne donne le nom des colonnes et la première colonne le titre des entrées. Une colonne qui ne contient que des nombres, des dates ou des coches prend ce type ; les autres contiennent du texte ou, pour un statut ou une catégorie, une sélection. Annuler rétablit le tableau et laisse la base de données en place. Un tableau qui contient des images reste dans la page, avec le lien en dessous. Les invités d’une page partagée n’ont pas cette action.

Le menu d’une tâche (`…`), qui s’ouvre aussi d’un clic droit sur la tâche, change son état, propose **Promouvoir en ticket** avec Numo, et confie la tâche à un agent de code depuis son sous-menu **Agent** : **Lancer un agent**, pour faire tourner l’[agent de code](/docs/code-agent#start-code-conversation) de minddy sur l’un de vos ordinateurs, **Ouvrir dans** chaque application d’agent connectée au MCP de minddy, ou **Copier le prompt**. Le prompt nomme la page et contient la tâche, ses sous-tâches et les titres au-dessus d’elle. **Lancer un agent** est proposé quand vous pouvez écrire dans le projet de la page et que l’un de vos ordinateurs peut faire tourner l’agent ; une fois ses réglages confirmés, minddy enregistre les modifications de la page en attente et, si cet enregistrement échoue, **Impossible d'enregistrer la page.** s’affiche et rien ne démarre. Tant que le pointeur est posé sur une tâche, Maj+A y lance l’agent de code et Maj+P la transmet à la première application connectée, ou la copie si aucune ne l’est. Pour confier une section entière, sélectionnez un titre au premier niveau de la page, pas dans un encadré ni dans une liste, et ouvrez son menu de bloc : **Agent** propose les mêmes destinations pour le titre et tout ce qui le suit, jusqu’au titre suivant de même niveau ou de niveau supérieur. Si **Démarrer le ticket ou la tâche quand je copie son prompt** est activé dans **Paramètres du compte** → **Tickets**, les tâches encore à faire dans ce que vous confiez passent en cours.

Cliquez sur **Ajouter une icône** au-dessus du titre, ou sur l’icône d’une page qui en a une, pour donner à une page ou à une base de données sa propre icône. Le sélecteur a trois onglets. **Emoji** liste les emoji, avec une recherche. **Icône** liste des dessins par catégorie, avec une recherche sur leur nom (en anglais) et leur catégorie. **Charger** prend une image que vous choisissez avec **Importer une image** ou déposez sur le panneau, ou l’icône d’un site dont vous saisissez l’adresse sous **Ou utiliser l'icône d'un site** avant de choisir **Importer**. Une image chargée est réduite à un carré de 256 pixels et enregistrée avec la page : toute personne qui peut ouvrir la page la voit. **Retirer** supprime l’icône. L’icône apparaît partout où la page apparaît : arborescence, fil d’Ariane, onglets, mentions et recherche. Un export Markdown garde une icône emoji et laisse de côté un dessin ou une image. Numo et les agents connectés par le MCP de minddy peuvent définir l’icône quand ils créent ou modifient une page : un emoji, un dessin, ou l’icône d’un site dont ils donnent l’adresse. Si le site n’a pas d’icône, la page garde la sienne. Ils peuvent aussi utiliser une image qu’ils ont envoyée dans le projet ou trouvée dans l’un de ses textes : elle devient un fichier de la page, réduite comme une image que vous envoyez.

Le menu `/` range les blocs sous **Blocs de base**, **Listes** et **Blocs avancés**, et le menu `@` regroupe par type ce que vous pouvez mentionner, comme **Personnes**, **Tickets** ou **Pages**. Tant qu’un menu est ouvert, le `/` ou le `@` et ce que vous tapez ensuite s’affichent dans le texte sous forme de pastille, avec **Saisissez du texte pour chercher** jusqu’à la première lettre. Les flèches parcourent toutes les sections, et Entrée ou Tab valide le choix. Commande+Flèche haut ou bas, ou Ctrl sur Windows/Linux, passe d’une section à l’autre. Appuyez sur Échap, tapez deux espaces de suite ou choisissez **Fermer le menu**, en bas du menu, pour le fermer : ce que vous avez tapé reste du texte simple. Une espace tapée juste après le `/` ou le `@` seul ferme aussi le menu. Une fois une recherche saisie, une espace seule en fait partie : `/liste à puces` ou `@Camille Roy` cherche tel que tapé. Le menu se ferme également lorsque la recherche ne donne aucun résultat, sauf si une recherche par le sens est encore en cours.

Les mentions relient tickets, objectifs, personnes ou pages. Tapez `@` suivi d’un identifiant, d’un nom ou d’un titre, qui peut contenir des espaces simples ; le menu se ferme de la même façon que le menu `/`, ainsi qu’au choix d’un élément. Le menu liste les personnes et les pages de tous vos projets, celles du projet en cours en premier ; une page d’un autre projet est suivie du nom de son projet. Les projets masqués n’y figurent pas. Un mot qui décrit le travail plutôt qu’il ne le nomme liste aussi des tickets trouvés [par le sens](/docs/navigation#search-by-meaning) sous **Liés par le sens**, après les correspondances textuelles. Les liens retour aident à retrouver les pages qui citent celle-ci. Ils incluent les tickets, objectifs et pages d’autres projets qui mentionnent la page, visibles seulement des lecteurs qui peuvent les ouvrir. Un lien apporte du contexte, sans ouvrir les objets privés d’un autre projet. La mention d’une page qui n’a pas encore de titre affiche **Sans titre**.

Dès que vous tapez `@`, le menu présente aussi le carnet de tâches et vos cycles en cours et à venir sous **Planification** (les cycles seulement s’ils sont activés), vos routines, les skills du dépôt du projet, vos serveurs MCP connectés et les pull requests, ouvertes en premier. Ce à quoi le texte que vous écrivez est rattaché vient en tête, chacun dans sa section : dans une page, ses sous-pages sous **Sous-pages** ; dans un ticket ou un objectif, son parent, ses sous-tickets et les éléments qui le bloquent, qu’il bloque ou qui lui sont liés sous **Relations**, et son échéance, ou la date cible de l’objectif, sous **Ce ticket** ou **Cet objectif**. Dans la description d’un ticket, et nulle part ailleurs, **Ce ticket** propose aussi le **Plan** du ticket : sa pastille affiche **Plan** suivi de l’identifiant, comme `Plan : MIN-42`, et un clic dessus fait passer le panneau du ticket à l’onglet **Plan**. Les serveurs MCP affichent le logo de leur fournisseur, ou l’icône de leur site pour un serveur que vous avez ajouté vous-même, et une mention dont le nom dépasse la ligne est raccourcie par des points de suspension. Une mention n’enregistre que ce qu’elle désigne, jamais un nom : chaque lecteur voit le nom actuel de la cible, et une cible qu’il ne peut pas ouvrir s’affiche **Indisponible**. Tapez une date après `@`, comme `@aujourd’hui`, `@demain`, `@lundi prochain`, `@dans 3 semaines`, `@15 novembre` ou `@demain 9h`, puis choisissez-la sous **Dates**. La date est fixée au moment où vous l’écrivez : elle s’affiche **Aujourd’hui**, **Demain** ou **Hier** tant qu’elle est aussi proche, puis en entier. Cliquez sur une date dans un éditeur pour la modifier ou ajouter une heure. Une mention de date n’envoie aucun rappel. Les accents et les mots complets sont facultatifs : `@jeudi dans 2 semaines`, `@apres demain`, `@dem` ou `@15 nov` fonctionnent aussi, comme les heures dites en toutes lettres, par exemple `@demain à 8 heures et demie` ou `@vendredi à 9 heures moins le quart`. Une faute par mot est tolérée, deux dans un mot long : `@demian à 8 heyre et demi` se lit quand même. Tapez `@date` pour ouvrir le sélecteur de date sur la date et l’heure actuelles. Quand une puce affiche une date complète, la survoler indique à quelle distance elle se trouve de maintenant, comme « dans 3 semaines ». Le compositeur de Numo et l’instruction des routines proposent les mêmes mentions, dates comprises. Laissez le pointeur sur toute autre mention pour en voir davantage sans quitter votre lecture : un ticket montre sa carte complète, un objectif son statut, sa progression, ses tickets et ses relations, une page, une routine, un skill ou le carnet de tâches ses premières lignes, une base de données ses premières entrées, une personne son adresse e-mail et son rôle dans le projet, une pull request la même carte que sur un ticket, avec son dépôt, son état, son titre et ses checks, un serveur MCP connecté s’il est authentifié et combien d’outils il propose, un cycle sa progression, et un projet ses membres et leurs rôles. Cliquer sur la carte ouvre ce qu’ouvre la mention. La pastille d’une pull request prend la couleur de son état : grise en brouillon, verte ouverte, violette une fois fusionnée, rouge fermée. Une mention que vous ne pouvez pas ouvrir n’en montre pas davantage. Les liens retour, les pages jointes à un ticket ou à un objectif, les relations, l’objectif d’un ticket et les personnes de l’activité et des statistiques montrent la même carte ; un agent MCP dans l’activité indique à qui appartient la clé qu’il a utilisée.

Un clic sur la mention d’une page, un lien retour, une page jointe à un ticket ou à un objectif, ou un lien vers une page dans un commentaire ou une réponse de Numo ouvre cette page dans un panneau latéral, au-dessus de ce que vous lisiez. Lisez-la ou modifiez-la sur place, choisissez **Agrandir** pour ouvrir la page entière, ou fermez le panneau pour revenir. La flèche à côté d’**Agrandir** propose **Ouvrir dans un nouvel onglet**, qui enregistre d’abord vos modifications et laisse le panneau ouvert. Entre **Agrandir** et la fermeture, le menu **Options de la page** (`…`) du panneau propose les mêmes actions que sur la page entière ; déplacer la page vers la corbeille depuis ce menu ferme le panneau et vous laisse sur la page située dessous. Une base de données s’ouvre aussi dans le panneau, avec la barre d’outils compacte décrite dans le [guide des bases de données](/docs/databases#database-display) ; une entrée ouverte depuis son tableau prend sa place, et **Retour**, en haut à gauche du panneau, ramène au tableau. Laissez le pointeur sur un lien vers un autre site dans une page, une description, le carnet de tâches, un commentaire ou une réponse de Numo pour afficher un aperçu de la page, avec son image, son titre, sa description et son site ; dans un commentaire ou une réponse, atteindre le lien avec la touche Tab l’affiche aussi. Sur un écran tactile, un appui ouvre directement le lien.


![Page de démonstration avec titres, paragraphes, cases de tâches et mention d’un ticket.](/documentation/fr/page-editor.webp)

### Mettre en forme et écrire sur un téléphone {#editor-formatting}

Les pages, les descriptions, les commentaires et le carnet de tâches partagent le même éditeur. Sélectionnez du texte, ou des blocs entiers comme décrit plus bas, pour ouvrir la barre de sélection. Sa première ligne indique le type du bloc : choisissez-la pour ouvrir **Transformer en** et changer le bloc. Viennent ensuite **Couleur**, pour le texte ou le fond, **Gras**, **Italique**, **Souligné**, **Barré**, **Code**, **Ajouter un lien** (ou **Retirer le lien** sur un lien), **Équation en ligne**, qui transforme le texte sélectionné en équation en ligne ou inversement, **Effacer la mise en forme** et **Copier**, qui copie la sélection. Sur ordinateur, une ligne **Demander à Numo** envoie le passage à Numo, comme le décrit le [guide de Numo](/fr/documentation/numo#work-with-numo), et sur une page une ligne **Commenter** ancre un commentaire sur la sélection. **Transformer en** ne coche que le type du bloc qui contient la sélection. Dans les listes de couleurs, ici comme dans le menu du bloc, chaque couleur apparaît sous son nom, écrit dans cette couleur ou sur ce fond. Cliquer hors de l’éditeur termine la sélection et masque la barre, tout comme choisir **Commenter**. Les infobulles indiquent les raccourcis : Commande+B, Commande+I, Commande+U, Commande+Maj+S et Commande+E sur macOS, ou Ctrl avec les mêmes touches sur Windows/Linux. Dans un éditeur, Commande/Ctrl+B met le texte en gras ; ailleurs, ce raccourci affiche ou masque toujours la barre latérale. Dans un bloc de code, la barre n’affiche que le type du bloc, **Couleur**, **Copier**, **Demander à Numo** et **Commenter** : une couleur de texte remplace la coloration syntaxique du code, une couleur de fond la conserve, et la couleur par défaut la rétablit. Les couleurs de texte et de fond ne sont pas conservées en Markdown. La barre suit le passage sélectionné pendant le défilement de la page et se ferme dès que ce passage sort de l’écran. Un clic sur un lien dans un éditeur ouvre un menu avec **Modifier le lien**, **Ouvrir le lien**, **Copier le lien** et, en dernier, **Retirer le lien**, qui retire le lien mais garde son texte ; l’annulation rétablit le lien. Sur une adresse e-mail, le menu affiche **Envoyer un e-mail**, qui ouvre votre messagerie, et **Copier l'adresse**, qui copie l’adresse seule, à la place de **Ouvrir le lien** et **Copier le lien**.

Maj+Entrée passe à la ligne dans le même bloc. Dans un commentaire, une réponse ou un message à Numo ou à un agent, Entrée envoie ; dans une liste, un tableau, une citation ou un bloc de code, elle poursuit ce bloc. Un texte long, comme la description d’un formulaire de création, les instructions d’un agent ou la revue d’une pull request, ne part qu’avec Commande/Ctrl+Entrée, qui envoie aussi partout ailleurs et n’insère jamais de saut de ligne. Sur un écran tactile, Entrée passe à la ligne et le bouton envoie.

Pour sélectionner des blocs entiers, faites glisser la souris d’un bloc à un autre, ou tracez un rectangle de sélection depuis l’extérieur du texte : appuyez dans la marge à côté de celui-ci ou dans l’espace vide sous la page, puis faites glisser sur les blocs. Chaque bloc touché par le rectangle est sélectionné ; un clic à cet endroit sans glisser place toujours le curseur sur la ligne, et Échap annule le rectangle. Chaque bloc atteint est surligné, aux coins arrondis, de la couleur du texte sélectionné. Lorsqu’un seul bloc est sélectionné, la barre de sélection s’ouvre au-dessus : ses actions (**Transformer en**, **Couleur**, **Gras** et les autres mises en forme, **Copier**, **Demander à Numo**, **Commenter**) s’appliquent au bloc, et après **Transformer en** il reste sélectionné pour enchaîner une autre action. Lorsque plusieurs blocs sont sélectionnés, la barre reste masquée : ouvrez le menu de la poignée d’un bloc sélectionné, qui agit sur tous. Maj+clic sur un autre bloc, ou Maj+flèche haut et Maj+flèche bas au bord d’un bloc, étendent la sélection par blocs entiers. Échap sélectionne le bloc dans lequel vous écrivez, et Échap à nouveau efface la sélection. Commande+A sur macOS ou Ctrl+A sur Windows/Linux sélectionne d’abord le texte du bloc où vous êtes, bloc de code compris, et, pressé à nouveau, tous les blocs. Lorsque des blocs sont sélectionnés, les flèches haut et bas sélectionnent le bloc au-dessus ou au-dessous, Maj+flèche haut et Maj+flèche bas ajoutent ou retirent des blocs, Retour arrière ou Suppr les supprime, Commande/Ctrl+C les copie, Commande/Ctrl+X les coupe, et Entrée sur un seul bloc place le curseur à sa fin ; la saisie n’a aucun effet. Le menu du bloc agit sur tous les blocs sélectionnés. Saisissez du texte dans le champ de recherche du menu du bloc pour atteindre n’importe laquelle de ses actions, types de bloc et couleurs compris : une entrée d’un sous-menu affiche son chemin, par exemple **Transformer en** › **Titre 1**. Les images, fichiers, blocs de code, équations, séparateurs, mentions et le code en ligne affichent le même surlignage lorsqu’ils sont sélectionnés, seuls ou dans une sélection. Lorsque vous rédigez ou modifiez un commentaire, Échap continue de le fermer ou de l’annuler. Sur un écran tactile, l’appui long sélectionne toujours du texte, et le glissement ne sélectionne pas de blocs.

Dans une liste à puces, numérotée ou de tâches, chaque élément est un bloc avec sa propre poignée, affichée à gauche de sa liste quand vous survolez l’élément ; une liste n’a plus de poignée à elle : sélectionnez ses éléments pour agir sur tous, le menu de la poignée agissant sur l’élément ou sur tous les éléments sélectionnés. Le + de la poignée ajoute un élément du même type en dessous, ou au-dessus avec Alt/Option-clic, avec le menu `/` ouvert. Glisser la poignée déplace l’élément, ou les éléments sélectionnés, dans toute liste qui accepte ce type d’élément, listes imbriquées comprises : un élément à puce peut rejoindre une liste numérotée, une tâche seulement d’autres tâches, et une liste ainsi vidée est supprimée.

Sur un téléphone, l’éditeur n’affiche ni poignées de bloc ni barre de sélection, et la saisie de `@` reste un simple caractère. Lorsqu’un éditeur a le focus, une barre flottante se place au-dessus du clavier et se masque quand le clavier se ferme : **Dictée vocale** (micro) écrit ce que vous dites au curseur, en paragraphes, ou en liste, en étapes numérotées, en liste de tâches ou en titre lorsque c’est ce que vous dictez, et dicte des tâches dans le carnet de tâches ; **Insérer un bloc** (+) liste les blocs de cet éditeur, dans les mêmes sections que le menu `/`, et insère celui choisi au curseur, comme `/` ; **Mentionner** (@) liste ce que vous pouvez mentionner, regroupé par type, ainsi que les dates que votre recherche désigne ; viennent ensuite **Gras**, **Italique**, **Barré**, **Code**, **Couleur** (une feuille pour la couleur du texte ou du fond), **Ajouter un lien**, **Diminuer le retrait** et **Augmenter le retrait** dans une liste, **Commenter** sur une page, et **Masquer le clavier**, qui reste fixé à son extrémité droite. Une feuille inférieure dans laquelle vous écrivez s’agrandit sur toute la hauteur de l’écran, et la ligne en cours de saisie reste au-dessus du clavier. Un appui long sélectionne du texte dans un éditeur, et la barre et ses feuilles fonctionnent aussi dans le carnet de tâches. La navigation inférieure se masque tant qu’un champ de texte a le focus, par exemple un titre de page ou un commentaire. Sur un écran tactile, **Ajouter une icône** reste toujours visible sur une page.

### Rechercher et remplacer dans une page {#find-and-replace}

Lorsqu’une page est à l’écran, Commande+F sur macOS ou Ctrl+F sur Windows/Linux ouvre une barre de recherche en haut à droite du document, où que se trouve le curseur ; sur une page ouverte dans le panneau latéral, elle recherche dans cette page. Le texte que vous aviez sélectionné devient la recherche. Chaque résultat est surligné, le résultat courant plus fortement, et la barre indique sa position, par exemple 2 sur 7. Entrée passe au résultat suivant et Maj+Entrée au précédent ; Commande/Ctrl+F à nouveau sélectionne le texte recherché. **Respecter la casse**, **Mot entier** et **Expression régulière** affinent la recherche ; une expression non valide est signalée et ne surligne rien. La recherche porte sur le corps de la page, pas sur son titre.

Si vous pouvez modifier la page, **Afficher le remplacement** ajoute un champ pour le texte de remplacement, avec **Remplacer**, qui remplace le résultat courant et passe au suivant, et **Tout remplacer**. Dans une expression régulière, `$1` à `$9` insèrent les groupes trouvés et `$&` le résultat entier ; une recherche simple insère le texte tel que vous l’avez tapé. Un remplacement est une modification ordinaire : il s’enregistre et parvient aux autres éditeurs comme une saisie, et Commande/Ctrl+Z l’annule, en une seule fois pour **Tout remplacer**. Échap ferme la barre et revient au texte. Le carnet de tâches a la même barre. Ailleurs dans minddy, et lorsqu’une autre boîte de dialogue est ouverte au-dessus de la page, Commande/Ctrl+F ouvre la recherche du navigateur.

### Enregistrement et portabilité {#editor-save}

Une page s’enregistre pendant la saisie : chaque modification parvient au serveur en quelques instants, et l’indicateur d’enregistrement n’affiche l’enregistrement en cours que si le serveur met plus d’une seconde à l’accepter. Plusieurs personnes peuvent modifier la même page en même temps, y compris le même paragraphe ou le titre. Les modifications de chacun apparaissent chez les autres au fil de la saisie, tout comme celles que Numo ou un agent connecté par MCP apporte à la page.

Si la connexion est coupée, gardez la page ouverte. Les modifications non enregistrées restent sur la page et sont envoyées au retour de la connexion ; celles des autres arrivent en même temps et fusionnent avec les vôtres. minddy n’ouvre une autre page qu’une fois vos modifications enregistrées : tant qu’elles ne peuvent pas être envoyées, il vous garde sur la page et signale l’échec de l’enregistrement. Fermer un onglet du navigateur avec des modifications non enregistrées vous demande d’abord de confirmer ; quitter l’application de bureau ne le demande pas, et ces modifications sont perdues. Si vous perdez l’accès à la page ou le droit de la modifier alors que des modifications ne sont pas enregistrées, minddy les annule et affiche un message. Lorsque le serveur refuse une modification, par exemple un titre de plus de 500 caractères ou un lien dont le protocole n’est pas autorisé, minddy annule cette modification et affiche un message. L’historique aide à inspecter les versions enregistrées.

Les exports Markdown et les lectures par des agents préservent les icônes et couleurs des encadrés dans leur représentation prise en charge. Une image redimensionnée garde aussi sa largeur, écrite comme titre de l’image (`![alt](src "width=60%")`) : les modifications de Numo, des agents MCP ou du carnet de tâches ne la réinitialisent pas. Une vidéo est un lien de titre `video`, seul sur sa ligne : `[demo.mov](src "video")`. Les agents lisent une mention de page sous la forme `[@Title](mention:page/<id>)` et peuvent l’écrire avec ou sans le titre : minddy enregistre `[@](mention:page/<id>)` et montre à chaque lecteur le titre actuel de la page ; l’ancienne forme `[[page:<id>]]` reste acceptée et lue comme la même mention, y compris au sein d’une ligne. Les équations circulent en LaTeX : `$E = mc^2$` au sein d’une ligne, et un bloc entre deux lignes `$$`. Un montant comme `$5` reste du texte. Un diagramme Mermaid reste un bloc de code `mermaid` en Markdown. Le Markdown écrit dans une autre application ou par un agent peut employer des formes que minddy n’a pas ; elles sont lues comme la plus proche. Les titres 4 à 6 deviennent des **Titre 3**, une liste numérotée de tâches devient une **Liste de tâches** sans ses numéros, et les propriétés YAML en tête d’une note deviennent un bloc de code `yaml`. Du LaTeX entre `\(` et `\)` est une équation en ligne ; entre une ligne `\[` et une ligne `\]`, c’est un bloc. `<sup>` et `<sub>` s’affichent en exposant et en indice. Une citation dont la première ligne commence par un type comme `[!warning]`, à la manière d’Obsidian et de GitHub, devient un **Encadré** : le type détermine son emoji, et un titre placé après le type devient un premier paragraphe en gras. La fidélité du contenu et le traitement des pièces jointes varient selon le format ; vérifiez le résultat avant de remplacer la source. Utilisez des blocs de code pour les commandes littérales et gardez les prérequis et les avertissements autour d’elles. Un tableau est un tableau Markdown ; quand ses colonnes ont leur propre largeur, un commentaire sur la ligne du dessus les donne en pixels (`<!-- column widths: 160, 240 -->`). Gardez cette ligne si vous modifiez le tableau ailleurs.

## Discuter d’une page et gérer les conflits {#page-comments-and-collaboration}

Ouvrez une page du projet et ses commentaires. Sélectionnez le contenu concerné pour créer un commentaire ancré, expliquez votre question ou votre proposition et mentionnez le membre à solliciter. Un lecteur peut commenter lorsque le propriétaire a activé **Peut commenter** pour lui. Répondez dans le fil pour garder la décision près du contexte. Une fois la question d’un fil réglée, choisissez **Résoudre**, à côté de son champ de réponse ou dans le menu **Actions du commentaire** de l’un de ses commentaires, qu’un clic droit sur le commentaire ouvre aussi : le fil quitte la page et reste dans l’activité de la page, marqué **Résolu**, où **Rouvrir** le remet en place. Toute personne qui peut commenter peut résoudre ou rouvrir un fil. Numo peut faire les deux quand vous le lui demandez, avec votre droit de commenter : il répond dans le fil, sous son propre nom, et résout le fil une fois sa question réglée. Supprimer le premier commentaire d’un fil supprime ses réponses. Sur ordinateur, le fil d’un bloc s’ouvre dans un petit panneau sous le passage concerné, et vous pouvez continuer à lire et à modifier la page autour. Sur téléphone, il s’ouvre dans une feuille inférieure qui affiche aussi le passage cité. Lorsque la fenêtre laisse assez de place à droite du texte, les fils ouverts y apparaissent sous forme de cartes à côté de leurs blocs et remplacent les badges : cliquez sur une carte ou sur son passage pour l’ouvrir et répondre. Le bouton **Commentaires** de l’en-tête de la page propose alors un menu : **Afficher les commentaires à côté du texte** désactive ou réactive les cartes, pour toutes les pages dans ce navigateur. Sans les cartes, les badges reviennent. Pointer un passage commenté met sa carte en évidence. Un passage commenté est souligné et teinté de jaune dans la page, plus fortement tant que son fil est ouvert ou que le pointeur survole sa carte. Un commentaire sur un bloc entier marque tout son texte, et un bloc sans texte, comme un séparateur, une image ou une équation, reçoit un contour jaune. Cliquez sur le passage ou sur le badge de commentaire du bloc pour ouvrir le fil ; cliquez de nouveau sur le badge, appuyez sur Échap ou cliquez ailleurs pour le fermer. Un fil qui contient un texte non envoyé reste ouvert lorsque vous cliquez ailleurs. Pour écrire un commentaire, choisissez **Commenter** dans la barre de sélection ou dans le menu du bloc : le champ s’ouvre sous le passage sélectionné, qui reste surligné pendant que vous écrivez. Sur ordinateur, le survol d’un bloc sans commentaire affiche à sa droite un bouton **Commenter ce bloc**, à la hauteur de la poignée du bloc ; un bloc commenté y affiche son badge de commentaire à la place. Dans une liste, chaque tâche ou puce a son propre bouton, comme elle a sa propre poignée : le commentaire cite cette ligne, et l’entrée **Commenter** de son menu de bloc fait de même. Le survol de ce bouton met en évidence son bloc comme une sélection. Ce bouton n’apparaît pas sur un téléphone.

Les `avatars` de présence indiquent les personnes qui consultent la page. Pendant qu’une personne modifie la page, son curseur et sa sélection apparaissent dans le corps et dans le titre, dans une couleur qui lui est propre et accompagnés de son nom. Le curseur d’un lecteur n’est pas affiché. Un curseur montre où quelqu’un travaille, pas que son texte est enregistré : l’indicateur d’enregistrement ne reflète que vos propres modifications.


![Fenêtre d’activité de la page avec modification de démonstration et champ de commentaire vide.](/documentation/fr/page-comments.webp)

### Résoudre un conflit d’enregistrement {#page-conflict}

Les modifications simultanées fusionnent automatiquement, caractère par caractère, y compris à l’intérieur d’un même paragraphe. Une bannière de conflit peut toutefois apparaître lorsque minddy doit recharger la page alors que vous avez des modifications non enregistrées : après une déconnexion pendant laquelle de nombreuses modifications ont eu lieu, ou après une modification faite sans édition en direct, comme un import dans une base de données. Si vos modifications et la version rechargée ont changé le même bloc de premier niveau, le document garde la version rechargée de ce bloc et la bannière vous propose la vôtre pour examen.

Comparez le bloc désigné avec le document actuel. Choisissez Restaurer la mienne seulement si vous voulez le remplacer par votre version. Si votre action en conflit était une suppression, Le supprimer à nouveau applique explicitement cette suppression. Fermer conserve le document adopté et ferme l’avertissement ; cette action ne restaure pas votre version. Conservez le texte à garder avant de fermer et consultez l’historique si une récupération plus large est nécessaire. Ces choix ciblent le bloc identifié plutôt que de remplacer aveuglément toute la page.

Une modification du document peut détacher une ancre ; lisez la discussion avant de déplacer ou supprimer le bloc. Commentaires et activité restent internes au projet, à une exception près : un lien de partage protégé par mot de passe et réglé sur **Peut commenter** ou **Peut modifier** permet à ses invités de lire et d’écrire des commentaires. Les invités ne voient jamais l’activité ni les versions de la page ([ce que peuvent faire les invités](#page-guests)). Ouvrez le lien partagé pour voir ce qu’un visiteur obtient réellement.

## Joindre et récupérer des fichiers de page {#page-files}

Ouvrez la page comme membre et utilisez ses commandes de pièce jointe ou d’envoi. Choisissez un fichier non vide de 20 Mo maximum. Le quota du compte ou de l’instance peut ajouter une limite. Gardez l’original jusqu’au succès.

Les images peuvent être insérées en blocs d’image, les vidéos MP4, WebM et QuickTime (`.mov`) en blocs vidéo, et les autres documents en blocs de fichier. Un bloc vidéo se lit dans la page avec les commandes du navigateur et ne démarre jamais seul ; quand le navigateur ne peut pas lire le fichier, le bloc affiche son nom et **Télécharger** à la place. Le serveur détermine le type stocké à partir des octets, sans se fier au nom du fichier ou au libellé du navigateur. L’envoi réussi ne garantit pas un aperçu intégré pour tous les formats ; téléchargez le fichier si l’aperçu est indisponible.

Dans l’éditeur du projet, cliquez sur une image ou sur le nom d’un bloc fichier pris en charge pour ouvrir le même lecteur sur toute la fenêtre que pour les pièces jointes des tickets. Markdown (`.md`), texte brut (`.txt`, `.text`, `.log`), fichiers de code, de données et de configuration (comme `.ts`, `.sql`, `.yaml`, `.jsonl`), calendriers et contacts (`.ics`, `.vcf`), CSV, TSV, PDF et formats audio ou vidéo compatibles s’ouvrent dans des conteneurs dédiés. Utilisez Fermer ou Échap pour revenir à la page. Quand le texte contient plusieurs images, Fichier précédent et Fichier suivant, de part et d’autre de Fermer, ou les flèches gauche et droite du clavier, passent d’une image à l’autre sans fermer le lecteur ; les images des descriptions et des commentaires fonctionnent de la même façon. Le menu Actions du fichier (`…`) propose Télécharger. Dans une page modifiable, un bloc fichier propose aussi Renommer, qui change le nom affiché dans la page, et les images comme les fichiers proposent Retirer : après confirmation, le bloc est retiré du document, et vous pouvez l’annuler dans l’éditeur. Le bloc fichier conserve aussi sa commande Télécharger directe. Les formats non pris en charge, les liens de fichiers externes et les blocs fichiers des pages partagées conservent leur téléchargement. Les images des pages partagées utilisent le lecteur sans action de retrait.

![Lecteur CSV sur toute la fenêtre avec des tâches de projet d’exemple, un grand bouton Fermer et le menu Actions du fichier proposant Télécharger, Renommer et Retirer.](/documentation/fr/file-preview.webp)

Vérifiez l’apparition du fichier, puis ouvrez-le ou téléchargez-le. Les octets sont dans Storage ; page et métadonnées déterminent l’accès. Une page enregistrée ne prouve pas à elle seule que les octets sont disponibles.

### Fichiers partagés et échecs {#file-access}

Un fichier référencé sur une page partagée peut être accessible à ses visiteurs. Un fichier d’une page hors de la branche partagée ne devient pas accessible par une simple référence ailleurs. Examinez page et enfants inclus avant partage.

Si l’envoi échoue, vérifiez taille, quota et erreur. En auto-hébergement, l’opérateur doit aussi vérifier configuration et règles Storage. Après restauration, un fichier absent nécessite les octets Storage et métadonnées correspondants ; restaurer uniquement la base ne recrée pas le fichier. Les adresses de fichiers d’une page partagée sont signées pour une durée allant jusqu’à 24 heures lors de l’affichage de la page. Révoquer un partage arrête les nouvelles visites autorisées de la page, sans invalider immédiatement les adresses déjà transmises : elles peuvent rester utilisables jusqu’à expiration. Les copies téléchargées ne peuvent pas être rappelées.


![Page de démonstration avec un envoi inachevé et un fichier enregistré de 67 octets proposant Télécharger.](/documentation/fr/page-file-states.webp)

## Inspecter et restaurer une version de page {#page-history}

Ouvrez l’indicateur d’enregistrement ou d’historique pour les versions, ou les commentaires et l’activité pour les actions. Ces onglets répondent à des questions différentes : une version est un état du document, tandis que l’activité comprend aussi renommage, suppression ou restauration sans le même instantané.

Choisissez une version et prévisualisez-la. L’historique identifie les auteurs et les agents ; comparez le contenu avec la modification à annuler. L’interface annonce une fenêtre de 30 jours ; ce n’est pas une sauvegarde externe permanente. Une modification faite par l’invité d’un lien de partage porte son nom suivi de « (invité) ».

### Restaurer et vérifier {#restore-page-version}

En tant que membre autorisé, restaurez uniquement après avoir examiné le contenu actuel qui sera remplacé. L’état juste avant restauration entre lui-même dans l’historique et peut être récupéré tant qu’il est conservé.

Rouvrez ou actualisez l’éditeur et vérifiez le corps réel. Un éditeur resté ouvert contient une version périmée et ne doit pas écraser aveuglément la restauration. Les versions ne sont pas des sauvegardes d’instance : les octets des pièces jointes, les fichiers supprimés et les objets liés peuvent suivre d’autres cycles. Consultez la [section des fichiers de page](#page-files) et la [procédure de restauration d’instance](/fr/documentation/backups-and-restoration#restore-and-roll-back) lorsque l’information manque hors du corps du document.


![Onglet Versions avec un état antérieur déplié, son auteur, Restaurer et l’indication de conservation pendant 30 jours.](/documentation/fr/page-history-preview.webp)

## Partager une page et révoquer son lien {#publish-a-page}

Relisez d’abord le contenu et les pièces jointes de la page. Puis, en tant que propriétaire ou Membre, choisissez **Partager** dans l’en-tête de la page, ouvrez l’onglet du panneau qui porte le nom de la page et choisissez **Partager la page**, ou choisissez **Partager…** dans le menu de la page. Un lien ne demande pas de compte et n’ouvre que cette page et les sous-pages que vous incluez ; l’onglet qui porte le nom du projet invite, lui, des personnes dans tout le projet, comme le décrit [le panneau de partage du projet](/docs/projects#share-panel). Le panneau d’un lecteur n’a pas de second onglet. Tant que la page n’a pas de lien, un assistant pose une question par étape :

1. **Qui peut ouvrir le lien ?** Choisissez **Mot de passe** ou **Toute personne ayant le lien**.
2. **Que peuvent-elles faire ?** Choisissez **Peut lire** ou **Peut modifier**. Avec **Peut lire**, activez **Peut commenter** pour que les visiteurs puissent aussi commenter.
3. **Choisissez un mot de passe** : saisissez au moins huit caractères.
4. **Que montre le lien ?** Cochez **Inclure les sous-pages** pour partager aussi les pages situées sous celle-ci ; l’étape indique leur nombre. Si la case reste décochée, leur contenu reste hors du lien.
5. **Le lien est prêt** affiche le lien /p/ avec **Copier le lien** ; **Ouvrir** se trouve dans le menu voisin du bouton. Sur un appareil doté d’une feuille de partage système, le bouton s’intitule **Partager** et envoie le lien par celle-ci, et **Copier le lien** rejoint **Ouvrir** dans le menu. Choisissez ensuite **Fermer**.

Un lien ouvert à **Toute personne ayant le lien** reste toujours en lecture seule ; il saute donc les étapes 2 et 3. L’étape 4 n’apparaît que si la page a des sous-pages. Une base de données n’a pas cette étape, car ses entrées sont toujours partagées avec elle. Le bouton de la dernière question s’intitule **Partager la page** : rien n’est partagé avant que vous le choisissiez, et fermer l’assistant plus tôt ne partage rien.

Une fois le lien créé, **Partager la page** dans cet onglet et **Partager…** ouvrent à la place les réglages du lien, dans une fenêtre à deux volets. Le volet de gauche contient les réglages : les personnes qui peuvent ouvrir le lien, **Accès** avec **Peut commenter** sous **Peut lire**, le mot de passe et **Inclure les sous-pages** avec leur nombre. Rien ne s’applique tant que vous n’avez pas choisi **Enregistrer et fermer** ; fermer la fenêtre autrement, avec Échap ou d’un clic à l’extérieur, laisse le lien tel qu’il était. Le volet de droite affiche le lien, avec le même bouton **Copier le lien** ou **Partager** que dans l’assistant, au-dessus des **Invités** du lien.

Quand le tableau de collaboration du projet est activé, **Inclure sur le tableau de collaboration** donne au lien un onglet sur le tableau. L’interrupteur se trouve à la dernière étape de l’assistant et dans les réglages du lien. [Ajouter des pages, des bases de données et des vues au tableau de collaboration](/docs/feedback#feedback-pages-and-views) décrit ce que voient les visiteurs.

Ouvrez le lien dans une session sans votre compte. Testez mot de passe éventuel, contenu, sous-pages souhaitées et téléchargements. Une mention d’une page de l’ensemble partagé affiche son titre et l’ouvre sous le même lien ; une mention de toute autre page affiche **Indisponible** et ne s’ouvre pas. Vous vérifiez ainsi ce qu’obtient un visiteur plutôt que vos permissions de membre plus larges. Si le lien autorise les commentaires ou les modifications, saisissez aussi un nom, puis essayez de commenter ou de modifier.

![Fenêtre Partager la page avec Privée sélectionné et options par mot de passe ou lien.](/documentation/fr/page-publish.webp)

### Laisser des visiteurs commenter ou modifier {#page-guests}

Les visiteurs n’ont jamais besoin d’un compte minddy. Pour lire, il leur faut le lien et, s’il est protégé, son mot de passe. Sur un lien réglé sur **Peut commenter** ou **Peut modifier**, une barre au-dessus de la page demande un nom une seule fois, après le mot de passe : **Indiquez votre nom pour commenter.** ou **Indiquez votre nom pour commenter et modifier.** Le visiteur saisit un nom de 60 caractères au plus et choisit **Continuer** ; d’ici là, il ne fait que lire. Ce qu’écrit un invité est signé de ce nom suivi de « (invité) » dans les commentaires, l’activité et les versions. Un lien accepte jusqu’à 200 invités.

Un invité accède à la page partagée et, lorsque **Inclure les sous-pages** est coché, aux pages situées en dessous. Il ne voit ni la barre latérale du projet, ni ses tickets, ses objectifs ou ses autres pages. Des membres du projet, il ne voit que le nom et l’avatar, jamais l’adresse e-mail ni le rôle : sur les commentaires, les modifications, les mentions et les colonnes **Personnes**. L’en-tête d’une page partagée affiche l’icône du projet lorsqu’il en a une. Les invités ne sont pas membres du projet et ne comptent pas dans la limite d’invités par projet de l’offre.

| Accès | Ce que le visiteur peut faire |
| --- | --- |
| **Peut lire** | Lire la page, les sous-pages partagées avec elle et leurs fichiers. |
| **Peut commenter** | En plus : lire et écrire des commentaires, mentionner un membre du projet, modifier ou supprimer ses propres commentaires et résoudre un fil. |
| **Peut modifier** | En plus : modifier le titre, le corps et l’icône et importer des fichiers. Lorsque les sous-pages sont incluses : ajouter des sous-pages et déplacer vers la corbeille les pages situées sous la page partagée. |

Aucun invité ne peut utiliser Numo ou la recherche, exporter, dupliquer, ajouter aux favoris ou partager une page, restaurer une page de la corbeille, ni déplacer vers la corbeille la page partagée elle-même. Quel que soit le niveau d’accès, un invité ne voit jamais l’historique des versions de la page ni son activité, et ne peut pas restaurer une version : son panneau n’affiche que les commentaires, sur les pages comme sur les bases de données. Sur une base de données partagée, un invité dont le lien est réglé sur **Peut modifier** modifie les valeurs des cellules, les entrées et les colonnes comme sur une page ; avec **Peut lire** ou **Peut commenter**, le tableau reste en lecture seule ([ce que permet la lecture seule](/fr/documentation/databases#entry-actions)).

Sur une page partagée, le menu des mentions liste les invités du lien parmi les personnes, à côté des membres du projet, chacun sous la forme « Nom (invité) ». Un membre qui modifie ou commente la page y voit les invités des liens de pages du projet. Un invité y voit les membres, les autres invités de son propre lien et les pages de la branche partagée. Mentionner un invité affiche son nom dans le texte mais n’envoie aucune notification, car un invité n’a ni compte ni Inbox. Mentionner un membre dans un commentaire le notifie ; l’Inbox et la notification push de ce membre nomment l’invité, sous la forme « Nom (invité) ». Un invité qui modifie la page voit les curseurs et les sélections des membres et des autres invités qui modifient la même page, et ceux-ci voient les siens, accompagnés de son nom. La page qu’un invité a ouverte suit les modifications des autres en deux secondes environ.

Le volet de droite des réglages du lien liste ses **Invités** : toutes les personnes qui ont rejoint le lien en donnant un nom, avec leur dernière activité, la plus récente en premier. Cette liste est un historique. Elle conserve les invités dont la session a pris fin, y compris après un changement de mot de passe ou d’accès. Pour un lien qui n’a jamais autorisé les commentaires ni les modifications, elle ne liste personne, car les lecteurs ne saisissent pas de nom. Un invité dont la session fonctionne encore dispose d’un bouton **Retirer**. **Retirer** demande confirmation, puis met fin à la session de cet invité. Une personne qui connaît encore le mot de passe peut revenir ; changez-le pour l’en empêcher. Changer le mot de passe ou l’accès déconnecte tous les invités : ils saisissent de nouveau le mot de passe et leur nom. Une session d’invité inutilisée pendant 30 jours prend fin d’elle-même. Le propriétaire du projet suit tous les liens du projet et leurs visites dans l’[onglet **Partage**](/docs/projects#shared-items) des paramètres du projet.

### Révoquer et contrôler {#revoke-page}

Revenez aux réglages du lien, choisissez **Arrêter le partage** en bas du volet de gauche et confirmez : l’ancien lien cesse de fonctionner, la fenêtre se ferme, et partager à nouveau repart de l’assistant et crée un nouveau lien. Après succès, ouvrez l’ancien lien anonymement pour vérifier le refus d’accès. Les copies ou captures déjà reçues ne peuvent pas être rappelées. Les adresses de téléchargement déjà transmises par une page partagée sont signées pour une durée allant jusqu’à 24 heures. La révocation bloque les nouvelles visites de la page, mais ces adresses peuvent rester valides jusqu’à leur expiration.

Arrêter le partage met aussi fin aux sessions des invités du lien. Le propriétaire du projet peut arrêter un lien sans ouvrir sa page : dans les paramètres du projet, l’[onglet **Partage**](/docs/projects#shared-items) propose **Désactiver le lien** dans le menu **Plus d’actions** de chaque ligne.

Les liens des utilisateurs restent `noindex` et distincts du manuel officiel indexé. Noindex limite la découverte, ce n’est pas un mot de passe. Si un enfant ou fichier est visible à tort, révoquez d’abord, inspectez la branche partagée et retestez avant d’envoyer un lien corrigé. Une référence interne ne donne pas accès aux fichiers d’une page non partagée.

## Exporter ou imprimer une page {#import-export-and-print-pages}

Ouvrez le menu du document, puis Exporter. Choisissez Markdown pour une page (.md) ou une branche (.zip), PDF pour ouvrir la vue d’impression, ou, lorsque la page est une base de données, son archive (.zip) ou son tableau en CSV (.csv). Vérifiez le périmètre proposé avant de confirmer : page, branche et archive de base n’ont pas le même contenu.

Ouvrez l’export pour vérifier titres, encadrés, liens et pièces jointes nécessaires au lecteur. Dans l’export, les mentions affichent les titres actuels des pages, et les mentions des pages incluses dans l’export deviennent des liens relatifs. L’action PDF ouvre une vue documentaire lisible. Utilisez les commandes d’impression du navigateur pour imprimer ou enregistrer un PDF. Le menu du document ne propose pas d’importation générale ; les imports pris en charge commencent depuis une base vide, selon la [section d’import des bases](/fr/documentation/databases#import-a-database).


![Menu d’export du document avec Markdown (.md) et Imprimer / PDF.](/documentation/fr/page-export.webp)

### Archives de bases et limites {#export-fidelity}

L’archive de base (.zip) comprend la branche : Markdown et CSV, schéma exact et couleurs des options, valeurs, corps, dates de création, sous-pages et octets des fichiers. Importez-la dans une nouvelle base vide pour restaurer la structure. Les vues enregistrées de la base ne font pas partie de l’archive : recréez-les après l’import. Dupliquer une base conserve ses vues.

Le CSV (.csv) ne contient que le tableau de la base : une ligne d’en-tête avec la colonne de nom et chaque propriété, puis une ligne par entrée, dans l’ordre de la base. Les cellules contiennent des valeurs simples : les personnes par leur nom, les options par leur libellé. Le fichier ignore les filtres et le tri de la vue affichée, et ne contient ni corps d’entrée, ni fichiers, ni schéma. Une cellule qui commence par `=`, `+`, `-` ou `@` est précédée d’une apostrophe, pour qu’un tableur ne l’exécute pas comme une formule. Pour déplacer une base vers un autre projet, exportez plutôt l’archive.

L’export ne transfère ni mots de passe, ni identifiants fournisseurs, ni abonnements. Pour déplacer le travail du compte entre instances, consultez le [guide du transfert des données](/fr/documentation/transfer-between-instances). Si un format importé ne conserve pas un bloc ou une propriété externe, vérifiez le résultat avant de remplacer l’original. Ne supprimez pas la source simplement parce qu’un téléchargement existe.


## Routines pour les nouvelles entrées {#entry-routines}

Le propriétaire du projet peut choisir cette base comme déclencheur dans [Routines](/docs/scheduled-routines#conditions). Les conditions utilisent les propriétés typées de l’entrée. Une entrée vide peut attendre que ses propriétés soient remplies. Création, duplication, import de base et déplacement autorisé vers la base comptent comme arrivées ; une restauration n’en crée pas. Supprimer une propriété référencée ou changer son type nécessite de corriger le filtre de la routine.
