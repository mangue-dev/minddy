---
{
  "id": "projects",
  "locale": "de",
  "title": "Projekte und Mitglieder",
  "shareHighlights": [
    {
      "text": "Projekte",
      "tone": "lavender",
      "icon": "folder"
    },
    {
      "text": "Mitglieder",
      "tone": "sage",
      "icon": "team"
    }
  ],
  "summary": "Richte ein minddy-Projekt ein, lade andere Personen ein, lege fest, was Eigentümer, Mitglieder und Leser tun können, und übertrage das Eigentum.",
  "topic": "Erste Schritte",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "S05",
    "S06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 40,
  "sourceRevision": 39,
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
      "desktop",
      "components/home/home-invitations.tsx",
      "lib/server/invite-link.ts",
      "components/invite-link-landing.tsx",
      "components/project-welcome-card.tsx"
    ],
    "evidence": [
      "lib/server/view-shares.ts",
      "content/knowledge/settings-and-data.md",
      "components/settings/project-general-section.tsx",
      "components/inbox-content.tsx",
      "components/home/onboarding-join-dialog.tsx",
      "components/project-members.tsx",
      "lib/server/update-project.ts",
      "lib/project-key.ts",
      "components/project-context-actions.tsx",
      "components/projects/project-trash-dialog.tsx",
      "components/settings/project-visibility-section.tsx",
      "components/settings/account-hidden-projects-section.tsx",
      "lib/use-hidden-projects.ts",
      "lib/use-offered-projects.ts",
      "components/global-board.tsx",
      "app/api/me/issues/export/route.ts",
      "lib/server/cycles.ts",
      "lib/server/hidden-projects.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/settings/project-identity-header.tsx",
      "components/settings/inline-edit-field.tsx",
      "components/project-categories.tsx",
      "lib/server/categories.ts",
      "components/settings/project-settings-page.tsx",
      "components/create-project-wizard.tsx",
      "lib/project-draft.ts",
      "lib/members-api.ts",
      "lib/server/collaborators.ts",
      "lib/collaborator-search.ts",
      "components/collaborator-suggestions.tsx",
      "app/api/me/collaborators/route.ts",
      "components/ui/confirm-delete-dialog.tsx",
      "components/stats/project-statistics.tsx",
      "components/stats/issue-graph.tsx",
      "components/stats/issue-graph-canvas.tsx",
      "components/stats/issue-graph-viewer.tsx",
      "lib/project-stats.ts",
      "lib/issue-graph-layout.ts",
      "app/api/projects/[id]/pull-request-stats/route.ts",
      "components/settings/ai-instructions-section.tsx",
      "components/ai-instruction-proposal-card.tsx",
      "lib/ai-instructions.ts",
      "lib/server/ai-instruction-proposals.ts",
      "lib/server/numo/wake-context.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/share-stats.ts",
      "lib/settings-sections.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/project-presence.ts",
      "components/auth/auth-entry.tsx",
      "app/(auth)/login/page.tsx",
      "app/(auth)/signup/page.tsx",
      "lib/server/invitation-token.ts",
      "lib/server/invite-link.ts",
      "proxy.ts"
    ]
  },
  "review": {
    "revision": 40,
    "fact": "agent:claude-code (MIN-1277: the Secrets tab every role sees and what a transfer does to its access, checked against lib/settings-sections.ts and lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: Share is back in a feedback request's header on a phone; checked against components/feedback/feedback-team-page.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1354: invitations on Home without Numo's message, and the suggested instruction shown in project settings only; checked against components/home/home-invitations.tsx and components/settings/ai-instructions-section.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1321: members and readers also open the Code tab of the project settings; checked against lib/settings-sections.ts and its test; no figure affected); agent:claude-code (December UI refinements: figures project-statistics and project-issue-graph recaptured: statistics cards are gray without a border; browser clock stopped on 2026-11-01, where the Lumen demo history ends; checked against components/stats/project-statistics.tsx; text unchanged); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/settings/project-settings-page.tsx and lib/settings-sections.ts and messages/de.json); agent:claude-code (UI refinements branch: de text updated from the English revision 32, same changed passages and sources; labels checked against messages/de.json; facts as reviewed in en); agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1106: joining by invite link while an email invitation waits keeps the stronger role and notifies its sender, checked against supabase/migrations/20270109200228_invite_link_join_keeps_invitation_role.sql and lib/server/invite-link.ts, probed on the preview database in a rolled-back transaction; not exercised in a browser; no figure affected); agent:claude-code (MIN-1106: an invitation link opened while signed in with the invited address, or after confirming it, now shows the project with Join instead of accepting at once; checked against app/(app)/invitations/[token]/page.tsx, components/invitation-landing.tsx and messages/*.json (Projects inviteLinkTitle and join); not exercised in a browser; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1089 follow-up: several addresses separated by commas in the invitation field, the viewer's own member line reading You, and the link tab showing an existing link with Copy link and Manage link, checked against components/project-members.tsx, lib/invite-emails.ts, components/project-share-panel.tsx and messages/*.json, and exercised in a browser on a local candidate against the preview database; figure project-members recaptured); agent:claude-code (MIN-1089: new section #share-panel and the first sentence of #project-members: the Share button and panel, presence dots and header avatars, the two tabs named after the project and after the view, page or database on screen, the guest count beside Members, command palette and context-menu entries; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment, desktop and phone layouts, with two accounts; labels checked against messages/de.json; not exercised by this reviewer; no figure affected, existing figures kept); agent:claude-code (MIN-1065 follow-up: role table and guest-limit sentence reworded from publication links to share links to match the Share page dialog labels of messages/de.json; no behavior change documented; no figure affected); agent:claude-code (MIN-1065: the owner-only Shared items tab, its rows, 30-day counts and Disable link action, the public-link visitor row and the guest-limit sentence, checked against components/settings/project-shares-section.tsx, lib/server/share-stats.ts, lib/settings-sections.ts and components/settings/project-settings-page.tsx; labels checked against messages/de.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; no figure shows the tab, existing figures kept; no screenshot recaptured); agent:claude-code (MIN-962: #project-settings, Categories and AI instructions paragraphs, source audit against components/settings/project-settings-page.tsx, lib/settings-sections.ts and components/project-members.tsx; tab labels checked against messages/*.json; no browser walkthrough; no figure shows a member's settings; existing figures kept, not recaptured); agent:claude-code (MIN-1016: Numo sentence of #hide-project, source audit against lib/server/hidden-projects.ts, lib/server/assistant/execute-tool.ts, lib/server/numo/journal-prompt.ts, memory-prompt.ts, home-brief.ts and wake-context.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-988: AI instructions tab in the tab list, new sections #ai-instructions and #ai-instruction-suggestions, source audit against components/settings/ai-instructions-section.tsx, components/ai-instruction-proposal-card.tsx, lib/ai-instructions.ts, lib/server/update-project.ts, lib/server/ai-instruction-proposals.ts and messages/*.json; no browser walkthrough; no figure shows this tab; existing figures kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 collaboration board: Sharing tab and Shared items rewritten against components/settings/project-shares-section.tsx, components/settings/collaboration-board-group.tsx, lib/settings-sections.ts and messages/*.json; the tab, its board card and the row switch were exercised in a browser on a local candidate against the preview database; rest of the article unchanged; no figure affected); agent:claude-code (MIN-1060 optional Feedback tab: the board card rows, the On the board switch and the More actions menu with Copy link, checked against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx and messages/*.json, and exercised in a browser on a local candidate; no figure affected); agent:claude-code (MIN-1060: the Feedback tab row of the board card links to the Feedback settings, checked against components/settings/collaboration-board-group.tsx; no figure affected); agent:claude-code (MIN-1060 tab order: the Tab order row, checked against components/settings/board-tab-order.tsx; no figure affected); agent:claude-code (invite suggestions: people from your other projects now appear in a menu under the field, picked with the pointer or the arrows and Enter, checked against components/collaborator-suggestions.tsx and components/project-members.tsx; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: sentence on inviting without application email (Invite people card note, Inbox, invite link, Extend invitation), checked against components/project-members.tsx, lib/server/members.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (de MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1321 sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de UI refinements passages translated from the English revision 32 in the informal register and glossary, labels taken from messages/de.json; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1105 passages translated from en with catalog UI labels from messages/de.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (de MIN-1089 follow-up sentences, translated from the English revision 28 with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1089 Share panel section and opening sentence, translated from the English revision 27 with catalog UI labels, in the locale's register and glossary; reviewed sentence by sentence against the English; agent review, not human acceptance); agent:claude-code (de MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1065 Shared items section, visitor row and guest-limit sentence, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-962 passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1016 sentence written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: de changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (de sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "git",
    "trash-and-recovery",
    "notifications-and-inbox",
    "permissions-and-public-links",
    "glossary-and-data-model"
  ],
  "aliases": [
    "project-settings",
    "project-members"
  ],
  "tags": [
    "Ein Projekt einrichten",
    "Personen zu einem Projekt einladen"
  ],
  "figures": [
    {
      "id": "project-settings-steps",
      "kind": "screenshot",
      "src": "/documentation/de/project-general.webp",
      "alt": "Projektkopf mit Symbol und Bearbeitungssymbol, Name, Schlüssel sowie den Kennzahlen Tickets, Mitglieder, Ziele, Kategorien und Erstellt.",
      "caption": "Wähle Symbol, Namen oder Schlüssel, um sie direkt zu ändern; das Verschieben in den Papierkorb bleibt eine eigene Aktion weiter unten.",
      "revision": 40,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        359
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-members-steps",
      "kind": "screenshot",
      "src": "/documentation/de/project-members.webp",
      "alt": "Karte „Personen einladen“, darunter die Karte „Einladungslink“ mit „Beitritt als Mitglied“ und der Schaltfläche „Link kopieren“, über der Karte Mitglieder mit drei Demo-Mitgliedern, der Eigentümer ist gekennzeichnet.",
      "caption": "Lade per E-Mail ein oder teile den Einladungslink, und prüfe den Eigentümer, bevor du einen Zugang entfernst.",
      "revision": 40,
      "reviewed": true,
      "capturedAt": "2026-12-09",
      "viewport": [
        948,
        584
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-statistics-steps",
      "kind": "screenshot",
      "src": "/documentation/de/project-statistics.webp",
      "alt": "Abschnitte Dynamik, Aktueller Stand und Mitwirkende eines Projekts mit rund tausend Tickets: wöchentliche Balken für erstellte und erledigte Tickets, ein Statusbalken, Kennzahlen und ein Statusbalken pro Person.",
      "caption": "Die Dynamik vergleicht die letzten vier Wochen mit den vier davor; überfällige und stockende Tickets zeigen, wo du hinschauen solltest.",
      "revision": 40,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        906
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "project-issue-graph",
      "kind": "screenshot",
      "src": "/documentation/de/project-issue-graph.webp",
      "alt": "Ticket-Graph der offenen Tickets, in farbigen Blasen pro Ziel um quadratische Anker gruppiert, mit grauen Pfeilen vom übergeordneten Ticket zum Unterticket, roten Blockierpfeilen, gestrichelten Verwandt-Linien, grauen Verbindungslinien zwischen Zielen, der Legende, dem Schalter Abgeschlossene Tickets und Ziele einbeziehen und der Schaltfläche Graph vergrößern oben rechts.",
      "caption": "Fahre über einen Punkt, um sein Ticket zu lesen und seine Verknüpfungen hervorzuheben; wähle ihn aus, um das Ticket im Seitenbereich zu öffnen.",
      "revision": 40,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        948,
        862
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-settings-steps",
    "project-members-steps",
    "project-statistics-steps",
    "project-issue-graph"
  ]
}
---

Ein Projekt verbindet Tickets, Ziele, Seiten und die Personen, die daran arbeiten. Sein einziger Eigentümer verwaltet Einstellungen und Rollen. Mitglieder bearbeiten Inhalte und laden Personen ein, Leser verfolgen sie; beide können das Projekt verlassen. Wähle den passenden Abschnitt, um das Projekt einzurichten, festzulegen, wer was tun darf, das Eigentum zu übertragen oder ein Einladungsproblem zu lösen.

## Ein Projekt einrichten {#project-settings}

Öffne das Projekt und anschließend seine Einstellungen. Die Projekteinstellungen gehören dem Eigentümer. Mitglieder und Leser sehen unabhängig von ihrer Rolle nur vier Tabs: **Allgemein**, wo sie Identität und Statistiken des Projekts ansehen, das Projekt für sich ausblenden oder verlassen, **Mitglieder**, der die Personen im Projekt auflistet, und **Code**, wo sie [den Projektordner auf ihren eigenen Computern](/docs/code-agent#code-agent-setup) auswählen. Der vierte, **Secrets**, enthält [Passwörter, Tokens und Dateien des Projekts](/docs/secrets): Wer keinen Zugriff darauf hat, sieht nur, wen er darum bitten kann.

Der Tab **Allgemein** beginnt mit der Identität des Projekts: seinem Symbol, seinem Namen und Schlüssel und darunter fünf Kennzahlen: **Tickets**, **Mitglieder**, **Ziele**, **Kategorien** und **Erstellt**. Als Eigentümer änderst du Symbol, Name und Schlüssel direkt dort, wo sie angezeigt werden; eine Speichern-Schaltfläche gibt es nicht mehr. Wähle das Symbol und dann **Neue Kugel** (nur angeboten, solange kein Bild die Kugel verdeckt), **Bild hochladen**, **Von einer Website importieren…**, das nach der Adresse der Website fragt und ihr Symbol übernimmt, sobald du **Importieren** wählst, oder, wenn ein Bild gesetzt ist, **Bild entfernen**, das zuerst nachfragt, weil das Bild gelöscht wird. Wähle den Namen oder den Schlüssel, um ihn zu bearbeiten: Am Computer wird daraus ein Feld, in dem Enter oder das Verlassen des Felds speichert und Escape abbricht; auf dem Telefon öffnet sich ein Blatt mit **Speichern**. Der Name darf nicht leer sein. Der Schlüssel wird in Großbuchstaben umgewandelt und muss aus 2 bis 5 Buchstaben (A–Z) bestehen; andernfalls erscheint ein Fehler und der Schlüssel wird nicht gespeichert. Prüfe nach einer Änderung die entstandenen Kennungen. Das Symbol unterscheidet das Projekt nur in der Navigation; die Mitgliedschaft ändert es nicht. Mitglieder und Leser sehen denselben Kopfbereich ohne diese Bedienelemente.

Unter der Kopfzeile folgen die Statistiken des Projekts, berechnet aus seinen eigenen Daten und für alle im Projekt sichtbar. **Dynamik** vergleicht die in den letzten vier Wochen erledigten Tickets mit den vier Wochen davor, zeigt, ob der Backlog in diesem Zeitraum gewachsen oder geschrumpft ist, und nennt die mediane Durchlaufzeit von der Erstellung bis **Erledigt** in den letzten 90 Tagen; das Diagramm zeigt die pro Woche erstellten und erledigten Tickets über zwölf Wochen. **Aktueller Stand** teilt alle Tickets nach Status auf und zählt die offenen Tickets, die überfällig, nicht zugewiesen oder stockend sind, also in Bearbeitung oder in Prüfung und seit 14 Tagen ohne Änderung. Sind Pull Requests mit den Tickets des Projekts verknüpft, zeigt **Pull Requests**, wie viele zusammengeführt wurden, die mediane Zeit bis zur Zusammenführung, den Anteil der erledigten Tickets, die über einen zusammengeführten Pull Request geliefert wurden, und die Zusammenführungen pro Woche. **Mitwirkende** listet, wer in den letzten 90 Tagen die meisten Tickets erledigt hat, und teilt die Tickets jeder Person nach Status auf: offene im aktuellen Stand, abgeschlossene aus diesen 90 Tagen. **Ticket-Graph** zeichnet die offenen Tickets, die über eine Beziehung oder ein übergeordnetes Ticket verknüpft sind, nach Status eingefärbt, mit Pfeilen vom übergeordneten Ticket zum Unterticket und vom blockierenden zum blockierten Ticket. Die Tickets sammeln sich in einer farbigen Blase pro Ziel, um ein Quadrat, das für das Ziel steht und seine eigenen Beziehungen trägt; eine graue Linie zwischen zwei Zielen fasst die Verknüpfungen zwischen ihren Tickets zusammen, die erscheinen, wenn du mit der Maus über eines davon fährst. Bei sehr vielen Tickets bleiben die am stärksten vernetzten jedes Ziels, und die Blase zeigt, wie viele ausgeblendet sind. Wähle ein Ticket aus, um es im Seitenbereich zu öffnen, oder das Quadrat eines Ziels, um das Ziel zu öffnen; **Abgeschlossene Tickets und Ziele einbeziehen** fügt erledigte Arbeit hinzu. **Graph vergrößern** oben rechts im Graphen öffnet ihn im Vollbild und zeigt mehr Tickets, wenn die Karte welche ausblendet: Zoome mit dem Mausrad, einer Zwei-Finger-Geste oder den Schaltflächen und ziehe, um den Ausschnitt zu verschieben. Bewege den Mauszeiger auf ein Ticket, um seine vollständige Karte und die Kennungen der verknüpften Tickets zu sehen, oder auf das Quadrat eines Ziels, um die Karte des Ziels zu sehen. Abgebrochene Tickets und Duplikate zählen nie als erledigt. Fahre mit der Maus über einen Balken oder fokussiere ihn, um seine genauen Werte zu lesen. Numo und minddy-MCP-Clients lesen dieselben Zahlen, mit den überfälligen und stockenden Tickets selbst.

![Abschnitte Dynamik, Aktueller Stand und Mitwirkende eines Projekts mit rund tausend Tickets: wöchentliche Balken für erstellte und erledigte Tickets, ein Statusbalken, Kennzahlen und ein Statusbalken pro Person.](/documentation/de/project-statistics.webp)

![Ticket-Graph der offenen Tickets, in farbigen Blasen pro Ziel um quadratische Anker gruppiert, mit grauen Pfeilen vom übergeordneten Ticket zum Unterticket, roten Blockierpfeilen, gestrichelten Verwandt-Linien, grauen Verbindungslinien zwischen Zielen, der Legende, dem Schalter Abgeschlossene Tickets und Ziele einbeziehen und der Schaltfläche Graph vergrößern oben rechts.](/documentation/de/project-issue-graph.webp)

Die weiteren Tabs sind **Kategorien**, **Mitglieder**, **Wiederholungen**, **Smart Fill**, **Feedback**, **Git**, **Importieren**, **Integrationen** und **Teilen**; außer **Mitglieder** sieht sie nur der Eigentümer. Lies die jeweilige Aufgabenanleitung, bevor du einen Anbieter oder automatische Arbeit aktivierst. Kontoeinstellungen wie deine Oberflächensprache sind von der Projektkonfiguration getrennt.

Unter **Kategorien** verwaltet der Eigentümer die Kategorien, mit denen Tickets eingeordnet werden. Wähle **Neue Kategorie** in der Titelzeile der Karte: Oben in der Liste erscheint eine Zeile mit einem Farbpunkt und einem Namensfeld. Drücke Enter oder wähle **Hinzufügen**, um die Kategorie anzulegen; Escape schließt die Zeile, ohne sie anzulegen. Wähle den Farbpunkt einer Kategorie, um die Liste der Farben zu öffnen, in der du den Namen einer Farbe eintippen kannst, um sie zu finden; die gewählte Farbe gilt sofort (auf dem Telefon öffnet sich die Liste in einem Blatt), oder wähle ihren Namen, um sie direkt umzubenennen. Die Löschschaltfläche fragt nach einer Bestätigung und entfernt die Kategorie dann aus allen Tickets. Sobald das Projekt mindestens zwei Kategorien hat, trägt jede Zeile links einen Ziehgriff: Ziehe ihn, um die Kategorie nach oben oder unten zu verschieben. Mit der Tastatur setzt du den Fokus auf den Griff, drückst die Leertaste, verschiebst die Kategorie mit den Pfeiltasten nach oben und unten und drückst erneut die Leertaste, um sie abzulegen; Escape bricht ab. Diese Reihenfolge zeigen alle Kategoriemenüs und -filter für alle im Projekt. Numo und minddy-MCP-Clients können sie ebenfalls lesen und ändern, etwa wenn du Numo bittest, eine Kategorie an den Anfang zu stellen.


![Projektkopf mit Symbol und Bearbeitungssymbol, Name, Schlüssel sowie den Kennzahlen Tickets, Mitglieder, Ziele, Kategorien und Erstellt.](/documentation/de/project-general.webp)

### Smart Fill anleiten {#ai-instructions}

Der Tab **Smart Fill** hat zwei Teile, die nur der Eigentümer sieht und ändert. Mit **Zuweisung** wählt Smart Fill, wer ein Ticket übernimmt, nach einer Regel, die du für jedes Mitglied schreibst ([so wählt es](/docs/issues#create-an-issue)). **KI-Anweisungen** enthält, woran sich Smart Fill in diesem Projekt hält, egal wer das Ticket erstellt und auf welchem Weg: über das Formular, Numo, eine Integration oder einen MCP-Client.

**Arbeitssprache** legt fest, in welcher Sprache Smart Fill Tickettitel und Zielnamen schreibt, unabhängig von der Sprache der Beschreibung. Feedback wird ebenfalls in sie übersetzt, wenn das Projekt keine Teamsprache hat. **Automatisch**, die Voreinstellung, belässt jeden Titel in der Sprache seiner Beschreibung.

Anweisungen sind optional: Smart Fill funktioniert ohne sie. Füge eine hinzu, wenn dein Team oder eines seiner Mitglieder auf eine Weise arbeitet, der die KI folgen soll. Wähle **Neue Anweisung** und dann, worum es geht: **Tickettitel**, **Priorität, Aufwand und Kategorien**, **Ziele** oder **Zuweisung**. Schreibe sie in einfachen Worten, mit höchstens 500 Zeichen, zum Beispiel „alles rund um Zahlungen hat mindestens hohe Priorität“, und wähle dann **Speichern**. Jedes der vier Themen nimmt eine Anweisung auf; das Kreuz in ihrer Zeile entfernt sie beim nächsten **Speichern**. Die Anweisung **Zuweisung** ergänzt die Regeln pro Mitglied aus dem Teil darüber und ersetzt sie nicht; damit wählt Smart Fill zwischen mehreren Mitgliedern, auch wenn keines eine Regel hat. Eine Anweisung lenkt eine Wahl zwischen den vorhandenen Kategorien, Zielen und Mitgliedern des Projekts. Sie kann keine hinzufügen und hebt kein Nutzungslimit auf. Du kannst auch Numo bitten, die Sprache oder eine Anweisung festzulegen ([Numo-Anleitung](/docs/numo#project-instructions)).
### Vorgeschlagene Anweisungen {#ai-instruction-suggestions}

Einmal pro Woche zählt minddy die Werte, die Smart Fill gesetzt hat und die jemand innerhalb von sieben Tagen von Hand geändert hat. Wurde dieselbe Eigenschaft in dreißig Tagen bei mindestens fünf Tickets eines Projekts korrigiert, sucht minddy, was diese Korrekturen gemeinsam haben, und schlägt dem Owner eine Anweisung vor, wenn es ein Muster findet. Änderungen durch Numo, eine Integration, einen MCP-Client, eine Routine oder die Synchronisierung eines Repositorys werden nicht gezählt.

Der Vorschlag erscheint oben unter **KI-Anweisungen** im Tab **Smart Fill**, mit der Anweisung in einem Feld, das du bearbeiten kannst. **Anweisung hinzufügen** speichert diesen Text als Anweisung seines Feldes; er enthält bereits, was dort vorher stand. **Verwerfen** legt den Vorschlag beiseite. Nichts ändert sich, bevor du eines von beiden wählst. Nach einem Vorschlag macht minddy dreißig Tage lang keinen weiteren für dasselbe Feld, und ein Projekt hat immer nur einen Vorschlag. Das Formulieren eines Vorschlags nutzt KI und zählt zum Anteil **Automatisierungen** des Owners; es wird übersprungen, solange dieses Budget aufgebraucht ist.

### Geteilte Links des Projekts im Blick behalten {#shared-items}

Der Tab **Teilen** vereint, was das Projekt nach außen zeigt; nur der Eigentümer sieht ihn. **Kollaborations-Board** steht an erster Stelle. Sein Schalter aktiviert eine öffentliche Adresse für [Feedback](/docs/feedback#publish-a-feedback-board) und für die dort abgelegten Links; die Karte nennt dann die **Öffentliche URL**, die Zeile **Tab Feedback** und die Akzentfarbe. Neben der Adresse kopiert **Link kopieren** sie, und **Öffnen** steht im Menü neben der Schaltfläche. **Reihenfolge der Tabs** zeigt die Tabs des Boards, sobald es mehrere gibt: Ziehe einen Tab, um ihn zu verschieben. Die Zeile **Tab Feedback** zeigt, ob das Board Feedback enthält. **Feedback-Einstellungen** öffnet den Tab, in dem der Eigentümer es ein- oder ausschaltet und die [Besucheridentität](/docs/feedback#publish-a-feedback-board) festlegt.

**Geteilte Elemente** listet jede Seite, Datenbank und Ansicht des Projekts auf, die einen Link hat. Solange das Board aktiviert ist, legt der Schalter **Auf dem Board** einer Zeile diesen Link auf das Board oder nimmt ihn herunter ([was Besucher dann sehen](/docs/feedback#feedback-pages-and-views)). Jede Zeile nennt das Element, seinen Typ, seinen Schutz (**Passwort** oder **Jeder mit dem Link**) und seinen Zugriff (**Darf lesen**, **Darf kommentieren** oder **Darf bearbeiten**). **Statistiken** blendet unter der Zeile die Zahlen des Links für die letzten 30 Tage ein: **Besuche**, **Besucher** und **Letzter Besuch**, dazu **Kommentare** und **Gäste**, wenn der Link Kommentare oder Bearbeitungen erlaubt, und **Bearbeitungen**, wenn er Bearbeitungen erlaubt. Ein weiterer Klick blendet sie wieder aus. Bei einem Link, den noch niemand geöffnet hat, steht als letzter Besuch **Noch kein Besuch**. Auf einem Computer zeigt eine kleine Linie die Besuche pro Tag, sobald der Link Besuche hat. Die persönliche Ansicht eines anderen Mitglieds erscheint hier nicht.

Der Name eines Elements öffnet es im Projekt. Das Menü **Weitere Aktionen** enthält **Öffnen**, **Link kopieren**, **Bearbeiten** und, unter einer Trennlinie, **Link deaktivieren**. Bei einer Seite oder Datenbank öffnet **Bearbeiten** die Einstellungen des Links samt seinen Gästen, ohne die Projekteinstellungen zu verlassen; die Zeile einer Ansicht hat kein **Bearbeiten**. **Link deaktivieren** fragt nach einer Bestätigung und stoppt den Link dann sofort: Seine Gäste verlieren den Zugriff, und erneutes Teilen des Elements erstellt einen neuen Link. Ein deaktivierter Link bleibt mit seinen Zahlen in der Liste, ausgegraut und mit **Deaktiviert** gekennzeichnet; sein Menü enthält nur noch **Öffnen**. Besuche werden pro Tag gezählt, und weder IP-Adresse noch Browser werden gespeichert. Lies dazu, [was eine Veröffentlichung offenlegt](/docs/permissions-and-public-links#publication).

### Ein Projekt für dich ausblenden {#hide-project}

Blende ein Projekt aus, das du nicht mehr täglich verfolgst, damit es aus deiner Seitenleiste und deiner Startseite verschwindet, ohne dass du es verlässt. Wähle in den allgemeinen Projekteinstellungen in der **Gefahrenzone** die Option **Ausblenden**, oder klicke das Projekt in der Seitenleiste mit der rechten Maustaste an und wähle **Projekt ausblenden** und bestätige. In beiden Fällen fragt zuerst ein Dialog mit dem Projektnamen nach, weil das Projekt aus deiner Navigation verschwindet; das Wiedereinblenden braucht keine Bestätigung. Alle Personen im Projekt können es ausblenden, auch der Eigentümer und Leser.

Das Ausblenden ändert nur deine eigene Navigation. Außerhalb des Projekts selbst bietet minddy weder das Projekt noch seine Tickets, Ziele und Seiten mehr an, wo du etwas auswählst: in der Befehlspalette, in den Erwähnungsvorschlägen nach @, im Numo-Kontext und bei der Projektwahl beim Erstellen eines Tickets, Ziels oder einer Routine. Bereits geschriebene Erwähnungen und Links zeigen weiterhin ihren Namen und lassen sich öffnen. Auch Numo lässt das Projekt außen vor: Außer du fragst danach oder öffnest Numo im Projekt selbst, nennt Numo weder das Projekt noch etwas daraus, weder in seinen Antworten noch in seinem Journal oder seiner Arbeit im Hintergrund. Seine Tickets verschwinden außerdem aus der Ansicht **Meine Tickets** und ihren Filtern, aus dem CSV-Export aller deiner Projekte und aus dem automatischen Befüllen deines Zyklus; wählst du das Projekt im Export ausdrücklich aus, wird es weiterhin exportiert. Die Einstellung wird in deinem Konto gespeichert und gilt daher auch nach einer erneuten Anmeldung und auf deinen anderen Geräten. Du behältst deinen Zugriff und kannst das Projekt weiterhin über einen direkten Link oder über den Tab **Ausgeblendete Projekte** der **Kontoeinstellungen** öffnen und bearbeiten. Andere Mitglieder sehen das Projekt weiterhin, und seine Routinen, Integrationen und Benachrichtigungen laufen weiter. Das Öffnen eines ausgeblendeten Projekts bringt es nicht in deine Seitenleiste zurück.

Um es wieder anzuzeigen, wähle **Einblenden** unter **Ausgeblendete Projekte** oder in den allgemeinen Projekteinstellungen, oder wähle **Projekt einblenden** im Menü der Seitenleiste. Kann die Änderung nicht gespeichert werden, erscheint ein Fehler und das Projekt kehrt in seinen vorherigen Zustand zurück; versuche es erneut. Anders als Verlassen oder In den Papierkorb verschieben entfernt das Ausblenden nie Zugriff oder Inhalte.

### Verlassen und löschen {#project-removal}

Ein Mitglied oder Leser kann in der Gefahrenzone **Verlassen** wählen oder in der Seitenleiste mit der rechten Maustaste auf das Projekt klicken und **Projekt verlassen** wählen, um seinen eigenen Zugriff zu entfernen; zuerst fragt ein Dialog mit dem Projektnamen nach. Bitte jemanden im Projekt um eine erneute Einladung, wenn du später wieder Zugriff brauchst. Das Verlassen löscht das Projekt nicht für alle. Der Eigentümer kann das Projekt nicht verlassen: [Übertrage das Eigentum](#transfer-ownership) zuerst an ein Mitglied.

Das Entfernen eines Projekts ist eine Eigentümeraktion: Wähle in der Gefahrenzone **In den Papierkorb verschieben** neben **Projekt in den Papierkorb verschieben**. Die Bestätigung nennt das Projekt und sagt, dass seine Tickets, Ziele und Feedbacks mit verschoben werden; das Projekt bleibt 30 Tage lang im [Papierkorb](/de/dokumentation/trash-and-recovery) wiederherstellbar, und sein Schlüssel wird sofort frei. Lies die Bestätigung, bevor du die Aktion ausführst, besonders wenn das Projekt Tickets, Seiten, Dateien oder Integrationen enthält. Schlägt ein normales Speichern fehl, bewahre die gewünschten Werte auf, lies die Fehlermeldung und aktualisiere das Projekt vor einem neuen Versuch. Sende eine destruktive Aktion nicht wiederholt ab, solange ihr erstes Ergebnis unklar ist.

Der Eigentümer kann das Projekt auch in der Seitenleiste mit der rechten Maustaste anklicken und **In den Papierkorb verschieben** wählen. Es erscheint dieselbe Bestätigung, und nur das angeklickte Projekt ist betroffen.

## Personen zu einem Projekt einladen {#project-members}

Der Eigentümer und die Mitglieder laden Personen unter **Projekteinstellungen** → **Mitglieder** ein oder über die Schaltfläche **Teilen** in der Kopfzeile jedes Bildschirms des Projekts ([Bereich „Teilen“](#share-panel)); Leser können niemanden einladen. Suche in der Karte **Personen einladen** nach einem Namen oder gib die E-Mail-Adresse ein, die die Person auf dieser Instanz verwendet. Beim Tippen schlägt **Aus deinen Projekten** Personen vor, die bereits einem deiner anderen Projekte beigetreten sind, als Eigentümer, Mitglied oder Leser, und eine bestätigte E-Mail-Adresse haben; wer nur eingeladen wurde, wird nie vorgeschlagen, ebenso wenig aktuelle Mitglieder und ausstehende Einladungen. Sie erscheinen in einem Menü unter dem Feld: Wähle eine Person oder bewege dich mit den Pfeiltasten nach oben und unten und drücke Enter, um sie mit Avatar und Namen ins Feld zu übernehmen. Alle anderen werden per E-Mail eingeladen. Um mehrere Personen auf einmal einzuladen, gib ihre Adressen durch Kommas getrennt ein: Jede erhält ihre eigene Einladung, und eine abgelehnte Adresse bleibt im Feld stehen. Wähle dann ihre Rolle und **Einladen**. Eine aus deinen Projekten gewählte Person wird über ihr Konto eingeladen: minddy prüft erneut, dass sie einem deiner Projekte beigetreten ist, und lehnt sonst mit „Diese Person gehört zu keinem deiner Projekte.“ ab. Die Einladung steht in der Karte **Ausstehende Einladungen**, bis sie angenommen wird; die aktuellen Mitglieder stehen in der Karte **Mitglieder**, deren Titel ihre Anzahl zeigt. In deiner eigenen Zeile steht **Du**. Wähle **Mitglied** für jemanden, der am Projekt arbeitet, oder **Leser** für jemanden, der es nur verfolgt. Aktiviere bei einem Leser **Darf kommentieren**, wenn er sich an Diskussionen beteiligen soll. Auch ein Mitglied lädt als **Mitglied** oder **Leser** ein, und die Einladung zählt wie jede andere zum Limit im Plan des Eigentümers. Solange die Einladung aussteht, kann der Eigentümer ihre Rolle und die Kommentaroption ändern. Jede ausstehende Zeile zeigt, wann die Einladung gesendet wurde und wann sie abläuft, nämlich 30 Tage später. **Einladung erneut senden** verschickt die E-Mail noch einmal und setzt den Ablauf auf 30 Tage ab jetzt; der Eigentümer kann jede Einladung erneut senden oder zurückziehen, ein Mitglied nur die, die es selbst gesendet hat. Auf einer Instanz ohne Anwendungs-E-Mail wird nichts per E-Mail verschickt: Die Karte **Personen einladen** sagt das, wer ein Konto hat, findet die Einladung im **Posteingang**, alle anderen brauchen den [Einladungslink](#invite-link), und **Einladung verlängern** ersetzt **Einladung erneut senden**, um den Ablauf hinauszuschieben. Dieselbe E-Mail-Adresse auf einer anderen Instanz gewährt hier keinen Zugriff.

Die eingeladene Person erhält eine E-Mail, deren Link minddy öffnet. Ist sie abgemeldet, landet sie auf dem Anmeldebildschirm, wo eine Karte das Symbol des Projekts, die einladende Person und die Adresse zeigt, mit der sie sich anmelden soll. Ohne Konto registriert sie sich mit der eingeladenen Adresse und bestätigt sie. Ist sie mit dieser Adresse angemeldet, nennt die Seite das Projekt mit der Schaltfläche **Beitreten**, die die Einladung annimmt und das Projekt öffnet. Ist sie mit einer anderen Adresse angemeldet, nennt die Seite die Adresse, für die die Einladung gilt, und bietet an, sich abzumelden. Sie kann auch im Posteingang antworten oder in der Zeile oben auf der **Startseite**: **Beitreten** öffnet das Projekt, **Ablehnen** lehnt die Einladung ab. Wer die Einladung gesendet hat, erhält im Posteingang eine Benachrichtigung, sobald sie angenommen oder abgelehnt wird. Der Beitrittsdialog beim ersten Einstieg hilft, deine E-Mail-Adresse an jemanden im Projekt weiterzugeben; ohne Einladung kannst du damit keinem Projekt beitreten.

Beim ersten Besuch findet eine Person, die beigetreten ist, auf dem Board des Projekts eine Willkommenskarte, 14 Tage lang ab ihrem Beitritt. Sie nennt, wer sie eingeladen hat, wenn es jemanden zu nennen gibt, sagt, was ihre Rolle erlaubt, und bietet **Seiten lesen** und **Numo fragen, wo du anfängst** an. Schließe sie mit ihrem Kreuz: Sie kommt nicht wieder.

Eine ausstehende Einladung ist gespeichert; das beweist nicht, dass ihre E-Mail zugestellt wurde.

### Mit einem Link einladen {#invite-link}

Der Abschnitt **Einladungslink** steht zwischen dem Einladungsformular und der Mitgliederliste, für den Eigentümer und die Mitglieder. Kopiere den Link und schicke ihn über einen beliebigen Kanal: Wer ihn öffnet und sich anmeldet, kann dem Projekt beitreten. Die Person sieht **{project} beitreten** mit der Rolle, die sie erhalten wird, und entscheidet selbst über den Beitritt; vorher passiert nichts. Wartet noch eine E-Mail-Einladung auf sie, tritt sie mit der Rolle bei, die mehr Zugriff gibt, und wer die Einladung gesendet hat, erfährt, dass sie angenommen wurde. Wer abgemeldet ist, landet auf dem Anmeldebildschirm, wo eine Karte das Symbol des Projekts und **Du bist eingeladen, {project} beizutreten** zeigt. Wer kein Konto hat, registriert sich zuerst, und der Link bleibt bis zur Bestätigung der E-Mail-Adresse erhalten. Ein Beitritt über den Link zählt zum Gästelimit des Eigentümers; ist das Limit erreicht, sagt die Seite, dass das Projekt voll ist, statt die Person beitreten zu lassen.

**Beitritt als** legt die Rolle fest, die der Link vergibt, standardmäßig **Mitglied**, sonst **Leser**; bei einem Leser entscheidet **Darf kommentieren**, ob er kommentieren darf. Die Änderung gilt für die nächsten Personen, die beitreten, nicht für die, die schon dabei sind. Der Link läuft nicht ab. Erreicht er die falschen Personen, öffne das Menü daneben und wähle **Link zurücksetzen**: Nach einer Bestätigung funktioniert der alte Link nicht mehr, und ein neuer ersetzt ihn sofort. Wer bereits beigetreten ist, bleibt im Projekt.


![Karte „Personen einladen“ über der Karte Mitglieder mit drei Demo-Mitgliedern, der Eigentümer ist gekennzeichnet.](/documentation/de/project-members.webp)

### Mitglieder von jedem Projektbildschirm aus einladen und verwalten {#share-panel}

Wenn jemand, der einladen darf, zum ersten Mal ein Projekt öffnet, in dem er noch allein ist, zeigt ein kurzes Tutorial auf die Schaltfläche **Teilen**. Jeder Bildschirm innerhalb eines Projekts hat in seiner Kopfzeile die Schaltfläche **Teilen**: das Board, die Triage, ein Ziel, eine Seite oder Datenbank, eine Feedback-Anfrage. Sie ist eine Symbolschaltfläche, die im Tooltip **Teilen** heißt, und steht direkt vor dem Menü des Bildschirms, sofern es eines gibt. Bildschirme, die mehrere Projekte umfassen, etwa **Startseite**, **Meine Tickets** oder **Posteingang**, haben sie nicht. **Teilen** öffnet einen Seitenbereich, dessen Titel das Projekt nennt, gefolgt von „teilen“; auf dem Telefon fährt er vom unteren Bildschirmrand herauf. Er enthält dieselbe Mitgliederverwaltung wie **Projekteinstellungen** → **Mitglieder**. Als Eigentümer oder Mitglied findest du dort **In das Projekt einladen** mit demselben Feld, denselben Vorschlägen unter **Aus deinen Projekten**, der Rollenauswahl und der Schaltfläche **Einladen**, danach den [**Einladungslink**](#invite-link). Darunter folgen die Liste **Mitglieder**, in der der Eigentümer eine Rolle ändert oder jemanden entfernt, und **Ausstehende Einladungen**, wo jede Zeile die Adresse, ihre Rolle, Versand- und Ablaufdatum und die Schaltflächen zum erneuten Senden oder Zurückziehen der Einladung enthält. Begrenzt dein Plan die Gäste, steht ihre Anzahl als zwei Zahlen neben dem Titel **Mitglieder**, etwa „2 von 3“; fahre mit dem Mauszeiger darüber, um den ganzen Satz zu lesen. Ist das Limit erreicht, sagt das ein Satz unter dem Einladungsformular, mit dem Link **Pläne anzeigen**. Ein Leser sieht nur die Mitgliederliste. Als Eigentümer oder Mitglied kannst du den Bereich auch öffnen, indem du innerhalb eines Projekts in der Befehlspalette **In das Projekt einladen** wählst oder das Projekt in der Seitenleiste mit der rechten Maustaste anklickst.

In diesem Bereich zeigt ein Punkt am Avatar jedes Mitglieds, ob die Person das Projekt gerade geöffnet hat: grün, wenn ja (**Online**), sonst grau (**Offline**). Wer online ist, steht zuerst in der Liste. Der Tab **Mitglieder** der Einstellungen zeigt keine Punkte. Neben **Teilen** zeigt die Kopfzeile die Avatare der anderen Mitglieder, die das Projekt geöffnet haben: bis zu drei, danach die Anzahl der übrigen; auf dem Telefon einen Avatar und diese Anzahl. Bist du allein im Projekt, erscheint kein Avatar, und ein ausgeblendeter Browser-Tab zählt nicht als geöffnet. Auf einer Seite zeigt die Kopfzeile stattdessen, wer sich auf dieser Seite befindet; die Avatare des Projekts werden dort deshalb nicht wiederholt.

Zeigt der Bildschirm etwas, das sich per Link teilen lässt, hat der Bereich zwei Tabs und öffnet sich immer mit dem ersten. Das gilt für eine Ansicht des Projektboards, die geteilt werden kann, und für eine Seite oder Datenbank, wenn du Eigentümer oder Mitglied bist. Der erste Tab trägt den Namen des Projekts und enthält die oben beschriebene Mitgliederverwaltung. Der zweite trägt den Namen der Ansicht, Seite oder Datenbank auf dem Bildschirm. Unter dem Titel **Nur diese Ansicht teilen**, **Nur diese Seite teilen** oder **Nur diese Datenbank teilen** steht dort, dass der Link dieses Element ohne Konto öffnet und der Rest des Projekts privat bleibt. Solange dieses Element keinen Link hat, öffnet die einzige Schaltfläche des Tabs, **Ansicht teilen** oder **Seite teilen**, das Teilen per Link für diese [Ansicht](/docs/views#share-a-view) oder [Seite](/docs/pages#publish-a-page). Sobald ein Link besteht, sagt der Tab das (**Diese Ansicht ist per Link geteilt**, entsprechend für eine Seite oder eine Datenbank), nennt, wer ihn öffnen kann, und zeigt den Link mit **Link kopieren**; **Link verwalten** öffnet dasselbe Teilen, in dem du es änderst oder beendest. Triage, Ziele und Feedback haben keine Tabs. Ein Gast, der über einen Freigabelink gekommen ist, sieht weder die Schaltfläche **Teilen** noch die Avatare.

### Rollen Eigentümer, Mitglied und Leser {#member-permissions}

| Rolle | Projektzugriff |
| --- | --- |
| Eigentümer | Genau einer pro Projekt. Alles, was ein Mitglied tun kann, dazu Projekteinstellungen, Rollen, alle ausstehenden Einladungen, Integrationen, die Git-Verknüpfung, Routinen, die Übertragung des Eigentums und das Löschen des Projekts. |
| Mitglied | Die gesamte Arbeit an Inhalten: Tickets, Pläne, Ziele, Feedback, Seiten und Datenbanken, Kommentare, Dateien, geteilte Ansichten und Freigabelinks, Git- und Pull-Request-Aktionen, Numo und MCP. Lädt Personen per E-Mail oder mit dem Einladungslink ein und sendet die eigenen Einladungen erneut oder zieht sie zurück. Kann das Projekt verlassen. |
| Leser | Liest die Inhalte, Mitglieder und Routinen des Projekts. Kann das Projekt ausblenden, unter den Betrachtern einer Seite erscheinen, persönliche Ansichten und Benachrichtigungen nutzen und das Projekt verlassen. Kann keine Inhalte bearbeiten, keine Zuweisungen erhalten, kein Ziel verantworten und keine Freigabelinks erstellen; sieht weder Integrationen noch Freigabe- und Board-Tokens. |
| Leser mit **Darf kommentieren** | Lesezugriff sowie Kommentare zu Tickets, Zielen, internen Feedback-Threads und Seiten: Antworten, Erwähnungen, Dateien an eigenen Kommentaren sowie das Bearbeiten und Löschen eigener Kommentare. Öffentliche Antworten auf dem Feedback-Board sowie Kommentare oder Reaktionen in Pull Requests bleiben nicht verfügbar. |
| Besucher über einen öffentlichen Link | Nur die ausdrücklich über diesen Link geteilten Inhalte; keine Projektmitgliedschaft. Bei einem passwortgeschützten Link zu einer Seite oder Datenbank, der es erlaubt, kann ein Besucher, der einen Namen angibt, als [Gast dieses Links](/docs/pages#page-guests) kommentieren oder bearbeiten. |

Leser zählen wie Mitglieder zum Limit des Plans für Gäste pro Projekt, ebenso ausstehende Einladungen. Eine Abrechnung pro Platz gibt es nicht. Gäste eines Freigabelinks sind keine Mitglieder und zählen nicht zu diesem Limit.

Prüfe die Mitgliederliste, bevor du jemanden entfernst. Die Eigentümerzeile bietet keine Entfernung an; nur eine [Übertragung](#transfer-ownership) ändert den Eigentümer. Der Eigentümer oder das Mitglied, das sie gesendet hat, kann eine ausstehende Einladung vor ihrer Annahme zurückziehen, nach einer Bestätigung in einem Dialog mit der eingeladenen Adresse; der Link in der E-Mail funktioniert dann nicht mehr, und die Person kann später erneut eingeladen werden. Der ausstehende Zustand verrät nicht, ob diese Adresse bereits ein Konto hat. Das Entfernen beendet den Zugriff über die Mitgliedschaft; bereits empfangene Exporte, Bildschirmaufnahmen oder Kopien lassen sich damit nicht zurückholen. Auch die Freigabelinks des Projekts bleiben offen: [Ändere ihr Passwort oder deaktiviere sie](/docs/permissions-and-public-links#revocation), wenn die Person sie kennt. Persönliche Git-, KI- und MCP-Zugangsdaten gehören weiterhin zum Konto und werden durch einen Eigentümerwechsel nicht übertragen.

### Die Rolle eines Mitglieds ändern {#change-role}

Öffne als Eigentümer **Projekteinstellungen** → **Mitglieder** und wähle die neue Rolle der Person: **Mitglied** oder **Leser**. Lege bei einem Leser fest, ob **Darf kommentieren** aktiviert ist. Diese Option ist standardmäßig deaktiviert und wird jedes Mal ausgeschaltet, wenn jemand zum Leser wird. Prüfe sie daher, nachdem du ein Mitglied zum Leser gemacht hast. Deine eigene Rolle als Eigentümer ändert sich nur durch eine Übertragung.

Wird ein Mitglied zum Leser, verliert es außerdem die Zuweisung seiner offenen Tickets und die Verantwortung für seine Ziele; diese Tickets verschwinden damit aus seinem persönlichen Zyklus. Weise diese Arbeit neu zu, wenn sie weitergehen soll.

Eine Rollenänderung gilt ab der nächsten Anfrage der Person, in der Anwendung, in Numo und über MCP. Bereits geladene oder heruntergeladene Inhalte werden nicht zurückgeholt, und ein bereits geöffneter signierter Dateilink kann noch einige Minuten gültig bleiben.

### Fehlenden Zugriff klären {#invitation-recovery}

Fehlt eine Einladung, vergleiche die eingeladene E-Mail-Adresse mit dem angemeldeten Konto und prüfe die Instanz-URL. Bitte die Person, die dich eingeladen hat, ausstehende Einladungen zu prüfen oder dir den Einladungslink des Projekts zu schicken, statt wiederholt Konten anzulegen. Ein Einladungslink, der nicht mehr funktioniert, wurde zurückgesetzt: Bitte jemanden im Projekt um den aktuellen. Ändert sich deine Rolle während einer geöffneten Sitzung, lade das Ziel neu und prüfe deine Rolle, bevor du Schreibaktionen wiederholst. Ein Leser, der Inhalte bearbeiten muss, bittet den Eigentümer, seine Rolle auf Mitglied zu ändern. Nutze nicht die Sitzung einer anderen Person, um einen Zugriffsfehler zu umgehen.

## Eigentum übertragen {#transfer-ownership}

Ein Projekt hat genau einen Eigentümer. Um es abzugeben, öffne als Eigentümer **Projekteinstellungen** → **Mitglieder**, wähle bei einem bestehenden Mitglied **Projekteigentum übertragen** und bestätige. Nur ein Mitglied kann das Eigentum erhalten; lade die Person zuerst ein oder ändere die Rolle eines Lesers auf Mitglied. Nach der Übertragung bleibst du als Mitglied im Projekt.

### Was mit dem Eigentum übergeht {#transfer-effects}

- Deine Routinen in diesem Projekt werden pausiert und können keine neue Arbeit starten. Der neue Eigentümer legt die Routinen an, die mit seinem eigenen Budget weiterlaufen sollen.
- Die Planlimits für Tickets und Gäste pro Projekt, der Speicher und Hintergrund-KI wie die automatische Zuweisung und die Feedback-Prüfung richten sich nun nach Plan und Budget des neuen Eigentümers. Bestehende Tickets und Mitglieder bleiben erhalten.
- Abonnements, Zahlungsmethoden sowie persönliche Schlüssel und Verbindungen bleiben beim jeweiligen Konto.
- Ausstehende Einladungen bleiben gültig.
- Der neue Eigentümer hat Zugriff auf die [Secrets](/docs/secrets#secret-access) des Projekts. Du verlierst deinen, bis er ihn dir wieder gibt.

Die Übertragung schlägt fehl, ohne etwas zu ändern, wenn der Speicher des neuen Eigentümers die Dateien des Projekts nicht aufnehmen kann oder wenn er bereits ein Projekt mit demselben Schlüssel besitzt. Gib Speicher frei oder ändere den Projektschlüssel und versuche es dann erneut.
