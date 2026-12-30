---
{
  "id": "code-work",
  "locale": "de",
  "title": "Code-Arbeit und Pull Requests",
  "shareHighlights": [
    {
      "text": "Pull Requests",
      "tone": "sky",
      "icon": "git"
    }
  ],
  "summary": "Übergib ein Ticket mit der Schaltfläche „Agent“ und minddy MCP an deinen eigenen Coding-Agenten, prüfe und merge dann den verknüpften Pull Request.",
  "topic": "Numo und Integrationen",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N03",
    "N04"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 41,
  "sourceRevision": 41,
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
      "lib/pr-code-files.ts",
      "lib/server/agent/pr-security-payer.ts",
      "lib/server/agent/pr-security-scan.ts",
      "components/pull-requests/pr-security-row.tsx",
      "components/agent/build-actions.tsx",
      "components/agent/build-button.tsx",
      "components/agent/use-issue-build.tsx",
      "lib/prompt-delivery.ts",
      "lib/prompt-delivery-context.tsx",
      "components/agent/custom-prompt-dialog.tsx",
      "components/issue-side-panel.tsx",
      "components/comment-follow-up-button.tsx",
      "components/pull-requests/pr-review-comments.tsx",
      "components/settings/account-preferences-section.tsx",
      "components/pull-requests/pr-detail.tsx",
      "lib/pr-review-prompt.ts",
      "components/pull-requests/pr-unresolved-conversations.tsx",
      "lib/server/agent/pr-mention.ts",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/pr-context-menu.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pull-requests/pr-link-issue.tsx",
      "components/pull-requests/pr-link-target-picker.tsx",
      "lib/bulk-pull-request-links.ts",
      "components/settings/account-issues-section.tsx",
      "components/markdown-image.tsx",
      "components/pull-requests/pr-image-diff.tsx",
      "components/image-viewer.tsx",
      "components/issue-card.tsx",
      "lib/palette-picker.ts",
      "components/use-issue-menu-actions.tsx",
      "lib/use-link-issues-to-pull-request.ts",
      "lib/pr-issue-status.ts",
      "lib/pr-merge-intent.ts",
      "components/issue-pr-context.tsx",
      "components/issue-pr-chip.tsx",
      "components/pull-requests/pr-hover-card.tsx",
      "lib/forge-work-status.ts",
      "lib/server/git/commit-ingest.ts",
      "components/issue-code-work-section.tsx",
      "lib/server/git/commit-link.ts",
      "components/link-commit-dialog.tsx",
      "components/pull-requests/pr-readiness.tsx",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/code-agent/code-new-session.tsx",
      "components/issue-pull-requests-section.tsx",
      "lib/server/agent/pr-link.ts",
      "lib/use-pull-request-link.ts",
      "app/api/pull-requests/resolve/route.ts",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/pull-requests/pr-code-sessions.tsx",
      "lib/server/code-sessions/repository.ts"
    ]
  },
  "review": {
    "revision": 41,
    "fact": "agent:claude-code (MIN-1337: the list names the repository when a project links several; checked against app/api/pull-requests/route.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1329: the security scan of pull requests, new #security-scan; checked against lib/server/agent/pr-security-scan.ts, pr-security-payer.ts, pr-security-view.ts and components/pull-requests/pr-security-row.tsx; covered by unit tests; agent review, not human acceptance); agent:claude-code (MIN-1318: the code agent conversations a pull request lists and the one that watches it, in #review-pull-requests; checked against components/pull-requests/pr-code-sessions.tsx and lib/server/code-sessions/repository.ts; covered by unit tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1358: pull requests open in a side panel outside Code review, in #review-pull-requests, and View pull request opens it; checked against components/global-pull-request-panel.tsx, components/use-issue-menu-actions.tsx and lib/pr-comment-draft.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1331: one **Launch an agent** entry whose window asks for the computer and takes custom instructions; checked against components/agent/build-actions.tsx and components/code-agent/code-launch-dialog.tsx; covered by unit tests; no figure shows it); agent:claude-code (December UI & UX refinements: a link to a pull request minddy holds shows its state icon and its card; checked against components/markdown-link.tsx, components/editor/pull-request-links.tsx and components/editor/link-preview.tsx); agent:claude-code (December UI refinements: #review-pull-requests says that a link to a pull request opens in minddy, and how to open it on the forge, checked against lib/use-pull-request-link.ts, app/api/pull-requests/resolve/route.ts, components/markdown-link.tsx and components/markdown-link-menu.tsx; figure review-pull-requests-workflow recaptured with the labeled sections of the pull request list); agent:claude-code (MIN-1227: #several-pull-requests added for the **Pull requests** row of the issue panel and the status rule with several pull requests, and #link-work and #commits-without-pull-request no longer limit an issue to one open pull request; checked against components/issue-pull-requests-section.tsx, lib/forge-work-status.ts, lib/server/agent/pr-link.ts, lib/bulk-pull-request-links.ts and the locale's catalog; no figure shows these controls); agent:claude-code (UI refinements branch: de text updated from the English revision 33, same changed passages and sources; labels checked against messages/de.json; facts as reviewed in en); agent:claude-code (MIN-1206 Agent button: the Build button renamed Agent and turned into a menu with no direct action, the issue panel actions menu without its destinations, and the destinations of the pull request right-click menu, written from components/agent/build-button.tsx, components/issue-side-panel.tsx and components/pull-requests/pr-context-actions.tsx); agent:claude-code (MIN-1206 follow-up: the pull request header button of #review-pull-requests, with Review the pull request and Custom…, written from components/pull-requests/pr-detail.tsx, components/agent/build-actions.tsx and lib/pr-review-prompt.ts); agent:claude-code (MIN-1206: Build button paragraphs of #external-coding-agents, #short-prompts-and-sending, #review-pull-requests and #decision written from components/agent/build-actions.tsx, build-button.tsx, use-issue-build.tsx, lib/prompt-delivery.ts, components/issue-side-panel.tsx, components/pull-requests/pr-detail.tsx, pr-unresolved-conversations.tsx, pr-review-comments.tsx and pr-context-actions.tsx; quoted labels checked against messages/en.json; covered by tests, no browser walkthrough; figure review-pull-requests-workflow not recaptured); agent:claude-code (card menu Merge: the merge confirmation now opens over the current page instead of opening the pull request's tab, checked against components/use-issue-menu-actions.tsx, components/pull-requests/pr-card-merge-host.tsx, components/pull-requests/pr-merge-dialog.tsx and lib/issue-menu-actions.test.ts; merged from a board card in a browser on a local candidate against the preview database with the demo forge; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1069: manual commit link paragraph of #commits-without-pull-request written from lib/server/git/commit-link.ts, components/link-commit-dialog.tsx, components/use-issue-menu-actions.tsx, components/issue-code-work-section.tsx and lib/server/mcp/tools.ts; quoted labels checked against messages/de.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-1067: catch-up sentence of #commits-without-pull-request rewritten from app/api/cron/default-branch-commits/route.ts, vercel.json and the push warning of components/settings/project-git-section.tsx; code_work and reopen sentences checked against lib/server/issue-reads.ts, lib/server/agent/issue-status-sync.ts and lib/server/mcp/tools.ts; quoted labels checked against messages/*.json; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1037: commit tracking section #commits-without-pull-request written from lib/server/git/commit-ingest.ts, lib/forge-work-status.ts, lib/server/agent/pr-ingest-core.ts and components/issue-code-work-section.tsx; quoted labels checked against messages/*.json; the receiver was exercised against the preview database; no browser walkthrough; no figure shows this flow; existing figure kept, not recaptured; rest of the article unchanged since the previous review); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1133: fix-prompt sentence of #review-pull-requests written from components/pull-requests/pr-readiness.tsx and pr-detail.tsx, label checked against messages/de.json; figure review-pull-requests-workflow recaptured on a local candidate with response-only demo data and inspected: property pills, branch row, merge state without inner chevron); agent:claude-code (merge state: the merging label shown until the forge confirms the merge, checked against components/pull-requests/use-pr-state-change.ts and pr-readiness.tsx, label checked against messages/de.json; covered by tests, no browser walkthrough; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1329 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1318 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1331 wording written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1227 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de UI refinements passages translated from the English revision 33 in the informal register and glossary, labels taken from messages/de.json; self-reviewed; agent review, not human acceptance); agent:claude-code (de Agent button sentences translated from en, labels taken from messages/de.json; agent review, not human acceptance); agent:claude-code (de pull request header button sentences of #review-pull-requests translated from en, labels taken from messages/de.json; agent review, not human acceptance); agent:claude-code (de MIN-1206 Build button passages translated from the English revision, in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de card menu Merge clause, translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1069 paragraph translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1067 changed sentences; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1037 section translated from en with the locale register, glossary and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1133 sentence translated from English; self-reviewed; agent review, not human acceptance); agent:claude-code (de sentence translated from en with the locale register and catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "issues",
    "minddy-mcp",
    "git"
  ],
  "aliases": [
    "delegate-code-work",
    "plans-and-agents",
    "review-pull-requests"
  ],
  "tags": [
    "Ein Ticket an einen externen Coding-Agenten übergeben",
    "Einen verknüpften Pull Request prüfen"
  ],
  "figures": [
    {
      "id": "review-pull-requests-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/review-pull-requests-workflow.webp",
      "alt": "Änderungsansicht des offenen Demonstrations-PR mit der Zeile Sicherheit und dem Status Nichts gemeldet, Diff der Funktion greeting und Hinweis auf fehlende GitHub-Autorisierung.",
      "caption": "Demonstrations-PR, der offen bleibt und nicht gemergt wurde. Der Diff entfernt Leerzeichen um den Namen und verwendet World bei leerem Wert. Diese Instanz kann keine GitHub-Benutzerautorisierung anfordern; der Bereitschaftsstatus verleiht keine Merge-Rechte und belegt keine erfolgreiche Anbieter-CI.",
      "revision": 41,
      "reviewed": true,
      "capturedAt": "2026-12-29",
      "viewport": [
        1528,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "review-pull-requests-workflow"
  ]
}
---

minddy verfolgt die Arbeit; dein eigener Coding-Agent, etwa Claude Code, Codex oder Cursor, ändert den Code. Übergib das Ticket mit seiner Schaltfläche **Agent**, lass den Agenten das Ticket über minddy MCP lesen und aktualisieren, und prüfe den verknüpften Pull Request anschließend in minddy, bevor du ihn mergst. Numo schreibt keinen Code, legt keine Branches an und führt keine Tests aus.

## Ein Ticket an einen externen Coding-Agenten übergeben {#external-coding-agents}

Verbinde deinen Agenten zuerst mit minddy MCP, damit er den Plan lesen und dessen Aufgaben aktualisieren kann; siehe [Einen externen Assistenten mit minddy MCP verbinden](/docs/minddy-mcp#external-minddy-mcp). Der Agent läuft auf deinem Computer oder in seinem eigenen Dienst, mit eigenem Abonnement oder eigenen API-Kosten. minddy stellt ihm keinen Repository-Zugriff bereit.

1. Öffne das Ticket und beschreibe erwartetes Verhalten, Einschränkungen und Abnahmekriterien. Schreibe oder prüfe den Plan im Tab „Plan“, wenn die Arbeit mehrere Schritte umfasst.
2. Klicke oben rechts im Ticket-Panel auf die Schaltfläche **Agent**. Sie öffnet ein Menü, das auflistet, wohin der Prompt gehen kann, jeweils mit denselben Auswahlmöglichkeiten: **Plan erstellen** (oder **Plan überprüfen**, wenn bereits einer existiert), um den Umfang ohne Programmierung festzulegen, **Ticket umsetzen**, um die Änderung zu beginnen, **Implementierung überprüfen**, damit der Agent abgeschlossene Arbeit mit Plan und Kommentaren abgleicht, oder **Benutzerdefiniert…** für eine eigene Anweisung. Dieselben Übergabewege erscheinen im Rechtsklickmenü der Karte des Tickets.
3. Wähle den Übergabeweg. **Agent starten** öffnet ein Fenster, das nach dem Computer, dem Agenten und seinem Modell fragt, danach eine Unterhaltung mit dem [Code-Agenten](/docs/code-agent#start-code-conversation) von minddy im Code-Modus des Assistenten, und sendet den Prompt sofort. Arbeitet dein Agent bereits an dem Ticket, öffnet sich stattdessen seine Unterhaltung, mit dem Prompt in ihrem Nachrichtenfeld. **In Claude Code öffnen**, mit dem Namen jeder Agenten-App, die mit minddy MCP verbunden ist, öffnet den Prompt in dieser App; siehe [Kurze Prompts und Öffnen in der App deines Agenten](#short-prompts-and-sending). **Als Prompt kopieren** kopiert ihn, damit du ihn in der Arbeitskopie des Repositorys in deinen Agenten einfügst. Das Übergeben eines Prompts führt kein KI-Modell von minddy aus und verbraucht kein KI-Kontingent.
4. Verfolge den Planfortschritt im Ticket, während der Agent dessen Aufgaben über MCP aktualisiert. Beantworte seine Fragen im Agenten, oder halte Entscheidungen im Ticket fest, damit der nächste Prompt sie enthält.

Wenn dein Agent das Ticket über MCP kommentiert hat und danach weitere Kommentare eingehen, auch solche aus einem verknüpften Pull Request, erscheint über dem Kommentarfeld die Schaltfläche **N neue Kommentare bearbeiten**. Sie öffnet dieselben Übergabewege wie die Schaltfläche **Agent**. Der Prompt bittet den Agenten, diese Kommentare über MCP zu lesen und jeden davon zu bearbeiten; er kopiert sie nicht. Eine Antwort unter einem Kommentar des Agenten wartet, bis der Agent in diesem Thread antwortet, auch wenn er zwischendurch an anderer Stelle im Ticket kommentiert; der Prompt nennt diese Threads und bittet den Agenten, darin zu antworten. Auf einem Board zeigt die Karte des Tickets, wie viele Kommentare warten. Ein Klick auf diese Zahl übergibt denselben Prompt an den ersten Übergabeweg, und jeder Übergabeweg im Rechtsklickmenü der Karte bietet **Neue Kommentare bearbeiten**.

Inhalt des Prompts, Branch-Vorschlag und Sprachregeln beschreibt [Ein Ticket an deinen Coding-Agenten übergeben](/docs/issues#copy-issue-prompt).

### Kurze Prompts und Öffnen in der App deines Agenten {#short-prompts-and-sending}

Sobald ein Agent in deinem Konto mit dem minddy-MCP verbunden ist, werden die Prompts für Tickets kurz: Sie nennen das Ticket und weisen den Agenten an, es mit `minddy_get_issue` zu lesen und dabei den Brief der Aufgabe zu übergeben. Das Ergebnis beginnt mit diesem Brief, also dem Vorgehen, das sonst der vollständige Prompt enthält: Stand des Plans, fortzusetzender Branch, was zu speichern und zu berichten ist. Ohne verbundenen Agenten kopiert minddy den vollständigen Prompt. Ein Prompt für **Agent starten** ist immer kurz, da dieser Agent über minddy MCP arbeitet. Prompts für Pull Requests, Notizbuchaufgaben und Einrichtungsassistenten bleiben vollständig.

Wenn Claude Code, Codex oder Cursor mit dem minddy-MCP verbunden ist, bietet das Menü von **Agent** für jede dieser Apps **In Claude Code öffnen**, **In Codex öffnen** oder **In Cursor öffnen** an. Es gibt nichts einzuschalten. Der Prompt öffnet sich in der Desktop-App des Agenten als Entwurf, den du prüfst und selbst abschickst. Er wird außerdem kopiert, falls sich die App nicht öffnet, und ein für die App zu langer Prompt wird nur kopiert. Im mobilen Layout bietet minddy keine App an und kopiert. In der minddy-Desktop-App braucht das Öffnen einer App eine Version, die es unterstützt; eine ältere bietet nur das Kopieren an.

### Die Arbeit mit dem Ticket verknüpft halten {#link-work}

Wenn das Repository mit dem Projekt verknüpft ist, behalte die Ticketkennung im Branch-Namen, im Titel des Pull Requests oder in einer Zeile `Fixes MIN-42`. minddy hängt den Pull Request dann an das Ticket, und spätere Prompts weisen den Agenten an, den offenen Pull Request auf seinem Branch fortzusetzen. Um ein Ticket von Hand anzuhängen, verwende **Ein Ticket verknüpfen** am Pull Request: Die Befehlspalette öffnet sich mit den Tickets des Projekts, und das gewählte Ticket wird nach einer Bestätigung verknüpft. Die Suche akzeptiert eine Kennung oder Wörter aus dem Titel, und eine Beschreibung listet auch [inhaltlich gefundene](/docs/navigation#search-by-meaning) Tickets des Projekts unter **Inhaltlich verwandt** auf.

Klicke auf einem Board mit der rechten Maustaste auf ein Ticket und wähle **Mit einem Pull Request verknüpfen**, um in der Befehlspalette einen der offenen Pull Requests seines Projekts auszuwählen, Entwürfe eingeschlossen. Der Eintrag erscheint nur, wenn dieses Projekt mindestens einen solchen Pull Request hat, mit dem das Ticket noch nicht verknüpft ist. Bei mehreren ausgewählten Tickets bietet **Aktionen** dieselbe Auswahl für die gesamte Auswahl an, sowie **Die anderen Tickets mit #N verknüpfen**, wenn einige davon bereits Pull Request N haben; ein Rechtsklick auf eines der ausgewählten Tickets bietet **Die anderen Tickets mit #N verknüpfen** ebenfalls an. **Mit einem Pull Request verknüpfen** verknüpft die ausgewählten Tickets, die diesen Pull Request noch nicht haben; **Verknüpfung von N Tickets mit ihren Pull Requests lösen** entfernt nach deiner Bestätigung alle Verknüpfungen der Auswahl. Verknüpfungen erscheinen sofort auf den Karten, und jede Karte wechselt sofort in den Status, den ihre Pull Requests vorgeben, etwa **In Prüfung**, solange einer offen ist; eine abgelehnte Verknüpfung verschwindet, wenn das Board aktualisiert wird. Eine Karte mit offenem Pull Request zeigt dessen Nummer, nach Status eingefärbt, und seine Merge-Bereitschaft, denselben Indikator wie in **Code-Review**; ist Auto-Merge aktiv, ergänzt sein Tooltip den Status um **Auto-Merge**. Fahre mit der Maus über die Nummer oder über den Pull-Request-Chip oben im Detailpanel des Tickets, um Repository, Status und Titel des Pull Requests zu sehen und, solange er offen oder ein Entwurf ist, den Stand seiner Prüfungen. Klicke auf die Karte, um den Pull Request zu öffnen.

Hat ein Ticket einen verknüpften Pull Request, fasst sein Rechtsklickmenü dessen Aktionen im Untermenü **Pull Request** zusammen. **Pull Request anzeigen** öffnet den Pull Request in einem [Seitenpanel](#review-pull-requests) über dem Board. **Zusammenführen** erscheint, wenn der Pull Request offen und zum Merge bereit ist und dein Anbieterkonto in das Repository schreiben kann; es öffnet die übliche Merge-Bestätigung des Pull Requests über der aktuellen Seite, in der du die Methode und die Commit-Nachricht wählst oder **Mit Numo zusammenführen** nutzt. **Auto-Merge aktivieren** erscheint, solange der Pull Request noch nicht zusammengeführt werden kann und das Repository Auto-Merge erlaubt; **Auto-Merge deaktivieren** ersetzt es, sobald Auto-Merge aktiv ist. **Mit einem Pull Request verknüpfen** verknüpft das Ticket mit einem anderen offenen Pull Request des Projekts. **Vom Pull Request lösen** steht abgesetzt und rot ganz unten und entfernt die Verknüpfung nach deiner Bestätigung.

Unter **Kontoeinstellungen → Tickets → Ticket starten** setzt **Ticket oder Aufgabe starten, wenn ich den Prompt kopiere** ein noch nicht begonnenes Ticket oder eine Notizbuchaufgabe auf „In Bearbeitung“, sobald du deren Umsetzungs-Prompt übergibst, gleich über welchen Übergabeweg. Lass die Option deaktiviert, wenn du Prompts nur zum Lesen kopierst. Aufgaben und Abschnitte im Aufgabennotizbuch und in Seiten bieten dieselben Übergabewege in ihren **Agent**-Menüs; siehe die Anleitungen zum [Aufgabennotizbuch](/docs/task-notebook#task-notebook) und zu [Seiten](/docs/pages#page-editor).

### Tickets mit mehreren Pull Requests {#several-pull-requests}

Ein Ticket kann mehrere Pull Requests in beliebigem Status haben. Das Ticket-Panel listet sie alle unter **Pull Requests**, offene und Entwürfe zuerst. Klicke auf einen Pull Request, um ihn zu öffnen. Das Link-Symbol in dieser Zeile verknüpft einen weiteren offenen Pull Request des Projekts, und **Pull Request #N lösen** neben jedem Eintrag entfernt dessen Verknüpfung nach deiner Bestätigung, ohne den Status des Tickets zu ändern. Die Karte, der obere Rand des Panels und das Untermenü **Pull Request** zeigen nur einen: den zuletzt aktualisierten offenen Pull Request oder Entwurf, oder den zuletzt aktualisierten, wenn alle abgeschlossen sind.

Der Status des Tickets berücksichtigt alle. Solange einer offen ist, steht das Ticket auf **In Prüfung**; sind nur noch Entwürfe übrig, auf **In Bearbeitung**. Ein Merge setzt es auf **Erledigt**, wenn keiner der anderen offen oder ein Entwurf ist, und öffnet kein Ticket wieder, das du bereits auf **Erledigt** gesetzt hast. Wird der letzte ohne Merge geschlossen, wechselt das Ticket auf **Erledigt**, falls in der Zwischenzeit ein anderer zusammengeführt wurde. Ein danach geöffneter Pull Request setzt das Ticket wieder auf **In Prüfung**.

### Arbeit ohne Pull Request gepusht {#commits-without-pull-request}

minddy verfolgt auch Arbeit, die direkt in das verknüpfte Repository gepusht wird, mit derselben Kennungskonvention:

- Ein Commit, dessen Nachricht `MIN-42` nennt, wird auf jedem Branch an das Ticket gehängt und setzt es auf **In Bearbeitung**, wenn es noch nicht begonnen war. Ein Commit kann mehrere Tickets nennen.
- Ein Commit, der mit einem Schlüsselwort zum Schließen vor der Kennung auf dem Standard-Branch ankommt, etwa `Fixes MIN-42`, `Closes MIN-42` oder `Resolves MIN-42`, setzt das Ticket auf **Erledigt**. Eine bloße Erwähnung auf dem Standard-Branch schließt es nicht ab.
- Ein gepushter Branch, dessen Name die Kennung enthält, etwa `min-42-keyboard-navigation`, setzt das Ticket auf **In Bearbeitung**.

Das Ticket-Panel listet diese Commits unter **Commits** mit Titel, Autoren, Datum und kurzem SHA und diese Branches unter **Branches**; jede Zeile führt zur Forge. Ein Autor, der zum Projekt gehört und dieses Forge-Konto verbunden hat, erscheint mit seinem minddy-Namen und -Avatar; alle anderen erscheinen mit ihrem Forge-Konto. Ein gemeinsam signierter Commit zeigt alle Autoren. Die Aktivität des Tickets hält jeden Push in einer Zeile fest, etwa „hat 3 Commits gepusht“. Um einen Branch nach einem Ticket zu benennen, öffne das Aktionsmenü des Tickets und wähle **Branch-Namen kopieren**.

Ein Pull Request hat Vorrang. Commits, die auf den Branch eines offenen Pull Requests oder eines Entwurfs gepusht werden, und der Commit, den sein Zusammenführen erzeugt, gehören zu diesem Pull Request: Sie werden dort gelistet, und der Status des Tickets folgt dem Pull Request. Ein außerhalb davon gepushter abschließender Commit schließt das Ticket ab, sobald keiner seiner Pull Requests mehr offen oder ein Entwurf ist. Das gilt für die Tickets, die mit dem Pull Request verknüpft sind: Ein Commit dort, der ein anderes Ticket nennt, bleibt eigene Arbeit dieses Tickets. Ein Commit setzt ein Ticket nie zurück, holt es nicht aus **Abgebrochen** oder **Duplikat** und ersetzt keinen weiter fortgeschrittenen Status. Ein geschlossener Pull Request setzt ein Ticket nicht auf **Zu erledigen** zurück, das ein Commit abgeschlossen hat, während der Pull Request offen war.

Wenn die Nachricht eines Commits das Ticket nicht nennt, verknüpfe den Commit von Hand: Öffne das Aktionsmenü des Tickets, wähle **Commit verknüpfen** und füge den SHA des Commits oder seine URL auf der Forge ein. Wähle **Dieser Commit schließt das Ticket ab**, damit er als schließender Commit zählt. Die Verknüpfung ändert den Status wie ein gepushter Commit, und die Aktivität vermerkt sie, etwa als „hat Commit 8963588 verknüpft“. Arbeit, die über einen Pull Request lief, wird über diesen Pull Request verknüpft: Ein Commit eines mit dem Ticket verknüpften Pull Requests wird abgelehnt, und die Meldung nennt den Pull Request. Um einen Commit zu lösen, wähle **Commit lösen** in seiner Zeile unter **Commits** und bestätige; das Ticket behält seinen Status. Numo verknüpft und löst einen Commit, wenn du darum bittest, und ein über minddy MCP verbundener Agent nutzt `minddy_link_commit` und `minddy_unlink_commit`.

minddy sieht einen Commit, sobald er gepusht ist; Arbeit, die nur auf deinem Computer liegt, wird nicht verfolgt. Ist ein Push unbemerkt geblieben, liest minddy den Standard-Branch alle 15 Minuten erneut, und außerdem, wenn das Öffnen von **Code-Review** die Pull Requests des Repositorys aktualisiert. Commits, die ein Rebase oder ein Force-Push umgeschrieben hat, bleiben gelistet. Bei GitHub muss die Installation von minddy das Push-Ereignis akzeptieren; solange das nicht geschehen ist, zeigen die **Git**-Einstellungen des Projekts einen Link, um auf GitHub die aktualisierten Berechtigungen von minddy zu akzeptieren, und Pushes auf einen Branch werden nicht gesehen; bei GitLab schaltet minddy Push-Ereignisse am Projekt-Hook ein, den es verwaltet. Ein über das MCP von minddy verbundener Agent liest die Commits und Branches, die ein Ticket nennen, auch die seiner Pull Requests, im Feld `code_work` von `minddy_get_issue`; ändert jemand den Status von Hand, bleiben sie verknüpft. Hat ein schließender Commit oder ein gemergter Pull Request das Ticket erledigt, bleibt es erledigt, wenn ein Agent über `minddy_update_issues` einen anderen Status schreibt, außer er übergibt `reopen: true`, weil du die Arbeit wieder öffnen wolltest.

## Einen verknüpften Pull Request prüfen {#review-pull-requests}

Öffne den mit einem Ticket verknüpften Pull Request oder suche ihn in der Pull-Request-Liste. Verknüpft ein Projekt mehrere Repositorys, nennt jede Zeile der Liste ihr Repository. Repository-Zugriff bleibt erforderlich; Projektmitgliedschaft verleiht keine Forge-Rechte.

Außerhalb von **Code-Review** öffnet sich ein Pull Request in einem Seitenpanel über der aktuellen Seite: aus einem Ticket, einer Erwähnung, einem Link, einer Unterhaltung, der Startseite, dem **Posteingang** oder der Befehlspalette. Dort kannst du alles tun, was seine ganze Seite bietet, dann das Panel schließen und weitermachen, wo du warst. Das Panel ist so schmal wie das des Tickets, deshalb stehen der Status des Pull Requests und sein Merge im Menü **Pull-Request-Aktionen** (`…`). **Vergrößern** öffnet die ganze Seite in **Code-Review**. Ein angefangener Kommentar bleibt erhalten, wenn du das Panel vergrößerst oder schließt, bis du minddy neu lädst. Um stattdessen die ganze Seite in einem neuen Tab zu öffnen, halte ⌘ oder Strg gedrückt, während du in einem Ticket auf einen Pull Request klickst.

Wenn du einen Link zu einem Pull Request aus einem Kommentar, einer Seite oder einer Antwort von Numo öffnest, öffnet sich der Pull Request in minddy, sofern sein Repository mit einem deiner Projekte verknüpft ist. Der Link trägt das Symbol seines Status; zeige darauf, um Titel und CI zu sehen. Um ihn aus einem Kommentar oder einer Antwort in der Forge zu öffnen, halte beim Klicken ⌘ oder Strg gedrückt.

Lies Beschreibung und Aktivität, danach geänderte Dateien und Diff-Blöcke. Öffne ungelöste Diskussionen und antworte im betreffenden Thread, statt einen unabhängigen Kommentar anzulegen. Um das verbleibende Feedback an deinen Agenten zurückzugeben, öffne **Unterhaltungen anzeigen** und verwende **Alle beheben** oder **Beheben** unter einer einzelnen Unterhaltung. Wie die Schaltfläche **Agent** öffnet jede davon ein Menü mit **Agent starten**, jeder verbundenen App und **Als Prompt kopieren**. Die Schaltfläche oben in einem offenen Pull Request übergibt den ganzen Pull Request: In jedem Übergabeweg ihres Menüs bittet **Pull Request überprüfen** deinen Agenten, Probleme zu melden, ohne etwas zu ändern, und **Benutzerdefiniert…** nimmt deine eigenen Anweisungen auf. Unter **Agent starten** schreibst du sie in das Startfenster. Wenn eine Prüfung fehlschlägt, eine Unterhaltung ungelöst ist oder der Branch Konflikte hat oder veraltet ist, lautet die Schaltfläche **Pull Request korrigieren**, und jeder Übergabeweg bietet diese Korrektur an erster Stelle an: Sie bittet deinen Agenten, alles zu beheben. Sonst lautet die Schaltfläche in der minddy-Desktop-App **Agent starten** und anderswo **Agent**. Markierungen gelesener Dateien dokumentieren deinen Fortschritt, gelten aber nicht als Anbieterfreigabe. Prüfe Commits, CI-Ergebnisse und verknüpfte Tickets, um sicherzustellen, dass die vorgeschlagene Änderung den geforderten Umfang abdeckt.

Hat der Code-Agent am Pull Request gearbeitet, listet die Seite diese Unterhaltungen unter **Agent-Unterhaltungen** auf, unter den Checks und Reviews; klicke auf eine, um sie zu öffnen. Die Unterhaltung, in der die [**Automatische Korrektur**](/docs/code-agent#code-agent-auto-fix) für diesen Pull Request eingeschaltet ist, steht zuerst und zeigt **Überwacht diesen Pull Request**, bis die automatische Korrektur anhält oder der Pull Request gemergt oder geschlossen ist. Die Liste enthält deine eigenen Unterhaltungen und die, die das Projekt lesen kann: Die persönliche Unterhaltung eines anderen Mitglieds steht nicht darin.

Klicke in einer Beschreibung, einem Kommentar oder dem Diff eines Bildes auf ein Bild, um es im ganzen Fenster zu öffnen; der Diff eines Bildes öffnet die Seiten **Vorher** und **Nachher** einzeln. Mit **Schließen** oder Esc kehrst du zum Pull Request zurück.

Erwähne `@numo` in einem Pull-Request-Kommentar, um Numo in einer Unterhaltung um ein Review ohne Schreibzugriff zu bitten. Numo liest den Pull Request und antwortet; es pusht keine Commits. Eine auf der Forge geschriebene Erwähnung zählt nur, wenn ihr Autor mit dem Eigentümer oder einem Mitglied (nicht einem Leser) eines Projekts verknüpft ist, das das Repository verknüpft; die Nutzung wird dem Eigentümer dieses Projekts angerechnet.

Was auf einem verknüpften Pull Request oder Merge Request geschrieben wird, erscheint auch in den Kommentaren jedes Tickets, mit dem er verknüpft ist: Kommentare der Unterhaltung, die Nachricht eines eingereichten Reviews und Kommentare zum Code mit Datei, Zeile und, auf GitHub, dem Ausschnitt, auf den sie sich beziehen, die Antworten darunter gruppiert. Kommentare von Bots bleiben auf dem Pull Request, außer Kommentare zum Code. Eine Änderung aktualisiert die Kopie, und ein auf GitHub gelöschter Kommentar wird als gelöscht angezeigt; GitLab meldet keine Löschungen. Jedes Mal, wenn ein Pull Request mit einem Ticket verknüpft wird, von Hand oder weil sein Branch, Titel oder seine Beschreibung das Ticket nennt, werden seine bisherigen Kommentare mit dem Datum übernommen, an dem sie geschrieben wurden, auch wenn das vor der Erstellung des Tickets liegt. Antworte unter einem dieser Kommentare, um mit deinem eigenen Git-Konto auf dem Pull Request zu antworten, wie in der Pull-Request-Ansicht; eine Unterhaltung zum Code zeigt außerdem **Gelöst** oder **Veraltet** und bietet **Als gelöst markieren** oder **Erneut öffnen** an. Die Kopien selbst lassen sich in minddy nicht bearbeiten.

![Änderungsansicht des offenen Demonstrations-PR mit der Zeile Sicherheit und dem Status Nichts gemeldet, Diff der Funktion greeting und Hinweis auf fehlende GitHub-Autorisierung.](/documentation/de/review-pull-requests-workflow.webp)

### Sicherheitsanalyse {#security-scan}

Wird in einem Repository, das mit einem Projekt verknüpft ist, ein Pull Request geöffnet, liest ein kleines KI-Modell den geänderten Code und sucht nach Sicherheitsrisiken, etwa einer Injection, einer fehlenden Zugriffsprüfung, einem offengelegten Geheimnis oder schwacher Verschlüsselung. Bei jedem neuen Commit liest minddy nur die Dateien erneut, deren Änderungen neu sind, und behält sein Ergebnis für die anderen. Einen Entwurf analysiert es, sobald er bereit zum Review ist. Das Ergebnis ist die Zeile **Sicherheit**, die erste der Eigenschaften des Pull Requests. Es bleibt in minddy: Auf GitHub oder GitLab wird nichts veröffentlicht, und die Analyse blockiert nie das Zusammenführen.

Die Zeile zeigt **Analyse läuft**, danach **Nichts gemeldet** oder die Anzahl der zu prüfenden Dateien. Klicke darauf, um für jede gemeldete Datei die Art des Risikos und eine kurze Erklärung zu lesen, und klicke auf den Pfad einer Datei, um sie unter **Änderungen** zu öffnen. Mit **Verwerfen** legst du eine Meldung ab, die du geprüft hast: Sie bleibt verworfen, bis sich diese Zeilen ändern. Um die Meldungen einem Agenten zu übergeben, öffne an derselben Stelle das Menü **Agent** und wähle **Agent starten**, eine verbundene App oder **Als Prompt kopieren**. Solange eine Datei zu prüfen ist, bietet das Menü der Schaltfläche oben im Pull Request dasselbe an: **Sicherheitsrisiken beheben**. Der Prompt weist darauf hin, dass sie von einem kleinen Modell stammen, das sich manchmal irrt: Der Agent prüft zuerst jede einzelne und ändert bei einem Fehlalarm nichts. In einer Unterhaltung, in der die [**Automatische Korrektur**](/docs/code-agent#code-agent-auto-fix) für den Pull Request eingeschaltet ist, schickt minddy sie von selbst.

**Nichts gemeldet** bedeutet nicht, dass der Code sicher ist. Das Modell kann einwandfreien Code melden und echte Probleme übersehen, also prüfe den Pull Request weiter wie gewohnt. Es liest nur Codedateien und lässt Tests, Dokumente, Bilder, Lockfiles, Übersetzungen und generierte Dateien aus. Ein großer Pull Request wird in mehreren Teilen gelesen, und was in einer Analyse keinen Platz hatte, wird beim nächsten Commit gelesen. Dateien, die die Analyse nicht lesen konnte, werden unter dem Ergebnis gezählt; die Zeile zeigt dann **Nichts gemeldet, teilweise analysiert**, wenn im Rest nichts auffiel.

Die Analyse nutzt die KI der Person, die den Pull Request erstellt hat, wenn deren GitHub- oder GitLab-Konto mit dem minddy-Konto eines Projektmitglieds verbunden ist, Leser ausgenommen. Sonst, oder wenn diese KI die Analyse nicht ausführen kann, nutzt sie die der Person, der das Projekt gehört. Dafür muss in den KI-Einstellungen dieser Person unter [**Entscheidungen**](/docs/ai-settings-and-usage#ai-keys-and-models) ein **Entscheidungsmodell** gewählt sein. Die KI einer Person, die [das Projekt ausgeblendet hat](/docs/projects#hide-project), wird nie verwendet. Wenn keine von beiden möglich ist, zeigt die Zeile **Nicht analysiert** und den Grund. minddy analysiert einen Pull Request höchstens 20-mal am Tag.

Um die Analyse auszuschalten, öffnet die Person, der das Projekt gehört, den Tab **Git** der Projekteinstellungen und schaltet **Pull Requests auf Sicherheitsrisiken analysieren** aus. Die Zeile verschwindet dann aus den Pull Requests des Projekts.

### Review und Merge {#decision}

Wähle mit **Review anfordern** einen Reviewer, wenn ein zweites Review nötig ist. Prüfe Entwurfs- oder Review-Status, offene Diskussionen, angeforderte Reviews und die Merge-Regeln des Anbieters.

Führe den Merge erst nach den erforderlichen Prüfungen und Reviews mit einem berechtigten Anbieterkonto aus. Mit **Mit Numo zusammenführen** schreibt Numo Titel und Beschreibung des Merge-Commits anhand des Pull Requests und führt den Merge aus, sobald beides fertig ist. Die Nachricht zählt zu deiner KI-Nutzung und erscheint in deinem Nutzungsverlauf als **Merge-Nachricht eines Pull Requests**. Ist deine KI-Nutzung aufgebraucht, schreibt Numo nichts und der Pull Request wird nicht zusammengeführt: Führe ihn ohne Numo zusammen. Solange die Forge zusammenführt, zeigt der Merge-Status **Wird zusammengeführt…**; als zusammengeführt erscheint der Pull Request erst, wenn die Forge es bestätigt. Eine sichtbare Aktion kann von der Forge dennoch abgelehnt werden. Bei veraltetem Status aktualisiere die Ansicht und prüfe den Anbieter vor einer Wiederholung. Eine verknüpfte Vorschau setzt ein tatsächliches Deployment beim Anbieter voraus.

Klicke mit der rechten Maustaste auf einen Pull Request in der Liste, um seinen Status zu ändern, ihn zusammenzuführen oder an einen Agenten zu übergeben, ohne ihn zu öffnen. Ein offener Pull Request bietet **In Entwurf umwandeln** und **Pull Request schließen**, ein Entwurf bietet **Bereit zum Review** und **Pull Request schließen**, und ein geschlossener bietet **Erneut öffnen**; jede Änderung verlangt eine Bestätigung. Ein zusammengeführter Pull Request bietet keine Statusänderung. Schreibaktionen erscheinen nur, wenn dein Anbieterkonto in das Repository schreiben kann, und bleiben nicht verfügbar, bis das Menü den Pull Request neu gelesen hat. **Zusammenführen** erscheint, wenn der Pull Request offen, kein Entwurf und zum Merge bereit ist; es öffnet den Pull Request mit seiner üblichen Merge-Bestätigung. Ein offener Pull Request listet außerdem die Übergabewege der Schaltfläche oben in ihm auf, jeweils mit **Pull Request überprüfen**, **Benutzerdefiniert…** und, wenn eine Prüfung fehlschlägt, eine Unterhaltung ungelöst ist oder der Branch Konflikte hat oder veraltet ist, an erster Stelle **Pull Request korrigieren**. In diesen Fällen erscheint auch **Mit Numo beheben**: Es sendet einen Prompt mit dem Pull Request als Kontext an Numo. Numo kann den Pull Request lesen, eine Review-Unterhaltung beantworten, die keine Codeänderung erfordert, und Unterhaltungen auflösen, die der Branch bereits erledigt, ändert aber keinen Code und pusht keine Commits. Für Codeänderungen verwende **Pull Request korrigieren**. Berechtigungen und Merge-Fähigkeit werden beim Bestätigen erneut geprüft.
