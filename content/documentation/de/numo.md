---
{
  "id": "numo",
  "locale": "de",
  "title": "Numo",
  "shareHighlights": [
    {
      "text": "Numo",
      "tone": "butter",
      "icon": "numo"
    }
  ],
  "summary": "Arbeite mit Numo, verstehe Berechtigungen und Ausführung, verbinde MCP-Dienste und setze wartende oder unterbrochene Arbeit fort.",
  "topic": "Numo und Integrationen",
  "type": "guide",
  "audiences": [
    "member",
    "owner",
    "integrator",
    "operator"
  ],
  "workflows": [
    "N01",
    "N02",
    "T05",
    "N08",
    "N05"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 57,
  "sourceRevision": 57,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
  "compatibility": {
    "version": "0.60.1 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/assistant/tools/project-setup.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "lib/server/numo/routine-latest-runs.ts",
      "content/knowledge/agents-and-mcp.md",
      "components/assistant-panel.tsx",
      "components/assistant/chat-input.tsx",
      "content/knowledge/settings-and-data.md",
      "content/knowledge/numo-memory-and-background.md",
      "lib/server/assistant/tools.ts",
      "docs/architecture/numo-persistence.md",
      "docs/architecture/numo-durable-turns.md",
      "components/settings/account-mcp-section.tsx",
      "app/api/account/mcp-connections/route.ts",
      "components/settings/account-mcp-clients.tsx",
      "components/assistant/usage-exhausted-card.tsx",
      "components/assistant/ask-user-card.tsx",
      "lib/server/numo/request-stop.test.ts",
      "supabase/migrations/20270109200042_numo_stop_preserves_workers.sql",
      "lib/server/numo/turns.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/assistant/assistant-context-bar.tsx",
      "lib/use-ask-numo-about-selection.ts",
      "lib/assistant-selection.ts",
      "lib/server/issue-reads.ts",
      "components/settings/account-settings-page.tsx",
      "lib/settings-sections.ts",
      "lib/server/assistant/conversation-attachments.ts",
      "lib/server/assistant/markdown-pdf.ts",
      "components/assistant/generated-file-cards.tsx",
      "components/assistant/assistant-starter-list.tsx",
      "app/(app)/home/page.tsx",
      "lib/keyboard/typeahead.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/assistant/assistant-shell.tsx",
      "components/assistant/chat-message.tsx",
      "components/typed-mention-chip.tsx",
      "lib/server/assistant/prompt.ts",
      "lib/server/numo-notes.ts",
      "lib/server/numo/memory-prompt.ts",
      "components/settings/account-numo-memory-section.tsx",
      "lib/server/assistant/long-message.ts",
      "lib/server/assistant/create-page-database.ts",
      "lib/server/numo/journal-content.ts",
      "lib/server/numo/journal-prompt.ts",
      "lib/server/numo/wake.ts",
      "lib/server/assistant/proactive-guard.ts",
      "lib/server/numo/watches.ts",
      "lib/server/numo/watch-clock.ts",
      "components/settings/account-numo-watches-section.tsx",
      "lib/server/numo/home-brief.ts",
      "lib/server/numo/home-brief-prompt.ts",
      "app/api/home/brief/route.ts",
      "components/home/home-numo-brief.tsx",
      "lib/server/numo/home-brief-opening.ts",
      "lib/numo-watches.ts",
      "lib/server/numo/watch-proposal.ts",
      "components/assistant/watch-proposal-card.tsx",
      "lib/server/numo/watch-prompt.ts",
      "lib/server/assistant/context-compaction.ts",
      "lib/server/assistant/conversation-config.ts",
      "components/settings/account-ai-keys-section.tsx",
      "components/settings/llm-model-picker.tsx",
      "components/settings/account-numo-section.tsx",
      "components/assistant/numo-intro.tsx",
      "lib/numo-cited-mentions.ts",
      "lib/server/numo/project-instructions-prompt.ts",
      "lib/server/mcp-oauth.ts",
      "lib/server/mcp-setup.ts",
      "lib/mcp-connection.ts",
      "components/home/home-ai-setup-notice.tsx",
      "lib/use-ai-availability.ts",
      "lib/server/ai-availability.ts",
      "lib/managed-services.ts",
      "lib/server/numo/turn-tool-access.ts",
      "components/assistant/conversation-history-popover.tsx"
    ]
  },
  "review": {
    "revision": 57,
    "fact": "agent:claude-code (MIN-1309: Numo creates a project, links its repository and its folder, checked against lib/server/assistant/tools/project-setup.ts and lib/server/assistant/tool-policy.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1253: #continue, Numo lists and reads the project's agent conversations, the open one is a context pill, and a mention on a pull request does not read them; checked against lib/server/assistant/tools/agent-conversations.ts, lib/server/code-sessions/agent-conversations.ts, lib/assistant-context.ts and lib/server/numo/turn-tool-access.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/server/numo/project-instructions-prompt.ts and messages/de.json); agent:claude-code (MIN-1201 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1156: #home-word, a routine the summary names is checked against its latest run, and Home hides the summary when that routine runs again; checked against lib/server/numo/home-brief.ts, lib/server/numo/home-brief-prompt.ts, lib/server/numo/routine-latest-runs.ts and app/api/home/brief/route.ts; covered by unit tests, no browser walkthrough; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1092: Home hides Numo's summary once an issue or pull request it names changes state, and memories decide what the summary brings up; checked against lib/server/numo/home-brief.ts, lib/server/numo/home-brief-prompt.ts and app/api/home/brief/route.ts; covered by lib/server/numo/home-brief.test.ts, lib/server/numo/home-brief-prompt.test.ts and lib/server/home-brief-route.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1097 Auto router: Numo's model on minddy Cloud follows the sorted difficulty of each request, source audit against lib/server/assistant/conversation-config.ts and lib/server/ai-router.ts; no figure shows this; existing figures kept, not recaptured); agent:claude-code (MIN-1097 tiers: personal-key requests are sorted and run the model and reasoning level of their difficulty, source audit against lib/server/assistant/conversation-config.ts and lib/server/assistant/model-preferences.ts; no figure shows this); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-861: Numo MCP connections on a loopback instance. Measured on 2026-12-12: dynamic registration with http://localhost:6463 and http://127.0.0.1:6463 callbacks accepted by Notion, Linear, Atlassian, PostHog, Canva, Sentry, Supabase, Vercel, Stripe, monday, PayPal, Airtable, Webflow, Wix, Hugging Face and Cloudflare bindings, each authorization page reached without a redirect error; Figma refuses registration (403) whatever the callback; Asana, HubSpot and Slack have no registration endpoint; no sign-in completed, no tool call, no token refresh; consoles of Asana, HubSpot, Slack and Google not checked; error mapping checked against lib/server/mcp-oauth.ts, lib/server/mcp-setup.ts and components/settings/account-mcp-clients.tsx, covered by lib/server/mcp-oauth.test.ts, lib/server/mcp-setup.test.ts and lib/server/mcp-routes.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-851: features hidden without AI for the account, checked against lib/use-ai-availability.ts, lib/server/ai-availability.ts, lib/settings-sections.ts and the Home notice; not checked in the running app; no figure recaptured); agent:claude-code (MIN-860: the instance AI next to minddy Cloud in #work-with-numo and #numo-execution-model, source audit against lib/server/ai-availability.ts, lib/server/ai-routes.ts and lib/server/ai-runtime.ts; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-1172: one sentence on routine occurrences started by an event not calling the owner's MCP connections, checked against lib/server/numo/turn-tool-access.ts and lib/server/assistant/tool-policy.ts; covered by tests, no browser walkthrough; no figure affected, existing figures kept, not recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1201 sentence translated from en with catalog UI labels from messages/de.json, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1156 #home-word sentences, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de MIN-1105 passages translated from en with catalog UI labels from messages/de.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (de MIN-1092 sentences translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-861 passage written from the code; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-851 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1172 sentences on MCP connections in routines, translated from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "code-work",
    "minddy-mcp",
    "architecture-and-data-flows",
    "integration-troubleshooting",
    "repository-skills"
  ],
  "aliases": [
    "work-with-numo",
    "agents-and-mcp",
    "numo-permissions-and-approvals",
    "numo-execution-model",
    "numo-mcp-connections",
    "recover-numo-work"
  ],
  "tags": [
    "Eine Projektaufgabe mit Numo erledigen",
    "Numos Berechtigungen verstehen",
    "Dauerhafte Numo-Turns verstehen",
    "Einen persönlichen MCP-Dienst mit Numo verbinden",
    "Gestoppte oder wartende Numo-Arbeit fortsetzen"
  ],
  "figures": [
    {
      "id": "work-with-numo-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/work-with-numo-workflow.webp",
      "alt": "Numo-Demonstrationsgespräch mit Seitenkontext, Prioritätsänderung und gespeicherter Antwort.",
      "caption": "Vorhandener Demonstrationsverlauf, für die Anzeige übersetzt. Die gespeicherte Antwort nennt AUR-11 und AUR-7. Die Aufnahme belegt keine neue Ausführung.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-11-17",
      "viewport": [
        498,
        648
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "numo-permissions-and-approvals-workflow",
      "kind": "diagram",
      "src": "/documentation/de/numo-permissions-and-approvals-workflow.svg",
      "alt": "Numo-Berechtigungsmatrix für Projektaktionen, persönliche Verbindungen und Routinen.",
      "caption": "Projektzugriff und ausdrückliche Aufträge begrenzen Numo-Aktionen. Externe Inhalte können keine Berechtigung erteilen.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        790
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "matrix",
        "title": "Numo: Zugriff und Autorisierung",
        "headers": [
          "Aktion oder Kontext",
          "Wer autorisiert",
          "Grenze"
        ],
        "rows": [
          [
            "Projektarbeit",
            "Mitglied mit Projektzugriff",
            "Die bestehenden Projektberechtigungen gelten weiterhin"
          ],
          [
            "Inhabereinstellungen",
            "Projektinhaber",
            "Mitglieder, Repository und Feedback-Einstellungen"
          ],
          [
            "Zugangsdaten und Sicherheit",
            "Kontoinhaber, in den Einstellungen",
            "Schlüssel, Git und Zwei-Faktor-Authentifizierung direkt einrichten"
          ],
          [
            "Öffentliche Feedback-Antwort",
            "Ausdrücklicher Benutzerauftrag",
            "Lesen einer Anfrage erlaubt keine öffentliche Antwort"
          ],
          [
            "Persönliches MCP",
            "Auftraggeber des Gesprächs",
            "Keine persönlichen Verbindungen anderer Mitglieder"
          ],
          [
            "Geplante Routine",
            "Aktueller Projektinhaber",
            "Verbindungen und KI-Budget des Inhabers"
          ],
          [
            "Entferntes MCP-Ergebnis",
            "Nicht vertrauenswürdiger Dienstinhalt",
            "Kann keine weiteren Aktionen autorisieren"
          ]
        ]
      }
    },
    {
      "id": "numo-execution-model-flow",
      "kind": "diagram",
      "src": "/documentation/de/numo-execution-model-flow.svg",
      "alt": "Diagramm: Absicht, Nachricht und UUID speichern. Turn beanspruchen, Werkzeuge und Ergebnisse sichern. Auf deine Antwort warten, wenn eine Eingabe nötig ist. Ereignisse wiedergeben; unklare Writes klären.",
      "caption": "Lies die Schritte in dieser Reihenfolge. Absicht, Nachricht und UUID speichern. Turn beanspruchen, Werkzeuge und Ergebnisse sichern. Auf deine Antwort warten, wenn eine Eingabe nötig ist. Ereignisse wiedergeben; unklare Writes klären.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-10-16",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "items": [
          {
            "title": "Absicht, Nachricht und UUID speichern"
          },
          {
            "title": "Turn beanspruchen, Werkzeuge und Ergebnisse sichern"
          },
          {
            "title": "Auf deine Antwort warten, wenn eine Eingabe nötig ist"
          },
          {
            "title": "Ereignisse wiedergeben; unklare Writes klären"
          }
        ]
      }
    },
    {
      "id": "numo-mcp-connections-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/numo-mcp-connections-workflow.webp",
      "alt": "Persönliche MCP-Einstellungen mit leerer Liste und Schaltfläche zum Hinzufügen eines Servers.",
      "caption": "Numo-Verbindungen sind persönlich. Projektroutinen verwenden die Verbindungen des Projektinhabers.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        1104
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "numo-mcp-connections-config-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/numo-mcp-connections-config-workflow.webp",
      "alt": "Notion-Verbindungsassistent mit der aus dem Katalog bekannten Anmeldemethode.",
      "caption": "Anmeldeschritt eines Katalogdienstes. Es wurden keine Zugangsdaten eingegeben und kein Server kontaktiert.",
      "revision": 57,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        560,
        374
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "work-with-numo-workflow",
    "numo-permissions-and-approvals-workflow",
    "numo-execution-model-flow",
    "numo-mcp-connections-workflow",
    "numo-mcp-connections-config-workflow"
  ]
}
---

Numo arbeitet mit dem Kontext deiner Unterhaltung und den Berechtigungen deines Kontos. Formuliere einen begrenzten Auftrag und prüfe das Ergebnis. Die Abschnitte zu Freigaben und Ausführung erklären geplante Arbeit. Prüfe bei wartenden oder fehlgeschlagenen Schritten den gespeicherten Zustand, bevor du einen Auftrag wiederholst.

## Eine Projektaufgabe mit Numo erledigen {#work-with-numo}

Öffne das betreffende Ticket oder Projekt und klicke auf die schwebende Numo-Schaltfläche. Die aktuelle Seite wird zum Gesprächskontext. Kontextaktionen, die Arbeit an Numo übergeben, öffnen dasselbe Panel. Du benötigst Projektzugriff und KI für dein Konto: verfügbares KI-Budget in minddy Cloud, die Instanz-KI einer selbst gehosteten Instanz oder einen kompatiblen eigenen Schlüssel.

1. Prüfe den Kontext im Eingabebereich. Nenne das Ticket ausdrücklich, wenn mehrere Einträge relevant sind. Um ein Ticket als Kontext hinzuzufügen, tippe `@` im Eingabebereich oder verwende **Kontext hinzufügen**, das den Kontext in dieselben Abschnitte wie das Menü `@` gliedert, Tickets unter **Tickets** und deine verbundenen MCP-Server unter **MCP-Server**; eine Beschreibung listet auch [inhaltlich gefundene](/docs/navigation#search-by-meaning) Tickets unter **Inhaltlich verwandt** auf.
2. Auf minddy Cloud oder mit der Instanz-KI nutzt Numo die Modelle und Reasoning-Stufen, die die Administration deiner Instanz gewählt hat, wie bei Smart Fill: Jede Anfrage wird als einfach, standard oder komplex eingeordnet und läuft auf dem Modell und mit der Reasoning-Stufe für diese Schwierigkeit. Mit einem persönlichen Schlüssel wird die Anfrage genauso eingeordnet und läuft auf dem Modell und mit der Reasoning-Stufe, die du für diese Schwierigkeit unter **Sprachmodell** in den [KI-Einstellungen](/docs/ai-settings-and-usage#ai-keys-and-models) gewählt hast. In beiden Fällen zeigt das Eingabefeld keine Modellauswahl.
3. Sende einen begrenzten Auftrag, etwa: „Lies dieses Ticket und schlage Abnahmekriterien vor. Ändere seinen Status nicht.“
4. Lies die Antwort und öffne Ticket- oder Quellenlinks. Prüfe nach einer Änderung das betroffene Objekt. Tickets, Ziele, Projekte, Seiten und Mitglieder, die Numo gefunden hat, erscheinen in der Antwort als Erwähnungs-Chips: Ein Chip öffnet, worauf er verweist, und was du nicht sehen kannst, erscheint als **Nicht verfügbar**. Numo setzt diese Erwähnungen auch in das, was es schreibt, etwa Ticketbeschreibungen und Pläne, Zielbeschreibungen, Kommentare, Seiten und das Notizbuch, nur für Elemente, die es eindeutig ermittelt hat; ein dort erwähntes Mitglied wird wie bei jeder Erwähnung benachrichtigt. Wenn du im Eingabebereich `@` tippst, steht oben unter **Von Numo erwähnt**, was Numo in dieser Unterhaltung oder in seiner [Zusammenfassung auf der **Startseite**](#home-word) erwähnt hat, beginnend mit seiner letzten Nachricht, höchstens acht Einträge. Das Menü bietet außerdem die Seiten aller deiner Projekte an, außer ausgeblendeten: In einem Projekt stehen seine eigenen Seiten zuerst, die anderen zeigen den Namen ihres Projekts.

In einem neuen, leeren Gespräch schlagen vier Zeilen über dem Eingabefeld Aufträge vor, die zur aktuellen Seite passen, etwa **Dieses Ticket zusammenfassen** oder **Einen Umsetzungsplan schreiben**, wenn ein Ticket im Seitenpanel geöffnet ist. Eine Zeile füllt das Eingabefeld, ohne es abzusenden, sodass du den Auftrag zuerst anpassen kannst. Die Zeilen verschwinden, sobald das Eingabefeld Text enthält, und erscheinen wieder, wenn du es leerst. Sie werden im Desktop-Layout angezeigt, nicht auf einem Telefon. Das Eingabefeld unten auf der **Startseite** zeigt dieselben Zeilen, mit Vorschlägen wie **Den Fokus für heute wählen** oder **Überfälliges finden**. Die **Startseite** ist selbst eine Unterhaltung mit Numo, wie das Panel ohne seine Kopfzeile: Beim Laden der Seite öffnet sie eine neue, außer eine Antwort läuft noch, und behält sie, während du die Tabs wechselst, bis du neu lädst oder oben rechts **Neue Unterhaltung** wählst. Sie bleibt von der im Panel geöffneten getrennt, und die vorherige bleibt im Verlauf. **Unterhaltungen** oben links öffnet diesen Verlauf: Er listet die auf der **Startseite** begonnenen Unterhaltungen zusammen mit denen des Panels, und die gewählte öffnet sich auf der **Startseite**. Im Modus **Code** listet er stattdessen deine Code-Unterhaltungen. Sobald Numo seine Zusammenfassung geschrieben hat, sind die Zeilen der **Startseite** die Vorschläge, die es dazu geschrieben hat ([Numos Zusammenfassung auf der Startseite](#home-word)).

Auf der **Startseite** und im Numo-Panel, wenn es vergrößert ist oder den Fokus hat, kannst du lostippen, ohne ins Eingabefeld zu klicken: Eine schnelle Folge von Tasten außerhalb eines Textfelds landet im Eingabefeld, das den Fokus übernimmt. Eine einzelne Taste löst weiterhin ihr Tastenkürzel aus, etwa C für ein neues Ticket, auf diesen Bildschirmen rund 0,2 Sekunden später. G gefolgt von einer Taste bleibt eine Navigationsfolge; eine dritte Taste in der Folge macht daraus Text.

Um Numo zu einer Textstelle zu fragen, markiere sie in einem Editor, etwa auf einer Seite oder in einer Ticketbeschreibung, und wähle am Computer **Numo fragen** in der Auswahlleiste. Das Panel öffnet sich, ohne etwas zu senden: Neben der Seite oder dem Ticket, aus dem sie stammt, erscheint die Textstelle als Kontext-Pill mit ihren ersten Wörtern; fährst du mit der Maus über die Pill, siehst du die ganze Stelle. Tippe deine Frage, etwa „Formuliere das knapper“ oder „Mach daraus Tickets“, und sende sie ab. Die Textstelle geht nur mit dieser Nachricht mit. Um sie wegzulassen, entferne ihre Pill mit dem Kreuz.

Numo kann sich außerdem die Bilder in einer Ticket- oder Zielbeschreibung, einem Plan, einem Kommentar, einer Seite oder deinem Notizbuch ansehen, wenn das Modell der Unterhaltung Bilder annimmt. Ohne diese Fähigkeit sagt Numo, dass es ein Bild nicht ansehen konnte, statt es zu beschreiben. Numo kann auch ein Bild in das setzen, was es schreibt: einen Kommentar, eine Beschreibung, einen Plan oder eine Seite. Dafür übernimmt es ein Bild, das schon in einem Text steht, oder kopiert eines aus einer Datei, die du der Unterhaltung hinzugefügt hast oder die an einem Ticket oder Ziel hängt. Eine angehängte Datei, einen Link oder eine Seite kann es außerdem als Erwähnung zitieren.

Numo kann auch eine Datei zum Herunterladen schreiben: einen Bericht oder ein Dokument als PDF, einen Export als CSV oder eine Text-, Markdown-, HTML-, JSON-, XML-, SVG- oder Kalenderdatei. Bitte in deiner Anfrage darum; Numo kann sie aus Dateien erstellen, die du der Unterhaltung hinzugefügt hast. Die Datei erscheint als Karte unter seiner Antwort: Ein Klick auf die Karte öffnet ihre Vorschau, wenn das Format es erlaubt, **Herunterladen** speichert sie, und das Menü daneben bietet **Vorschau** und **Inhalt kopieren**. Die Datei bleibt im privaten Speicher deiner Unterhaltung; um sie mit dem Projekt zu teilen, bitte Numo, sie an ein Ticket, ein Ziel oder einen Kommentar anzuhängen, den es dort schreibt. Ein PDF verwendet die Standardschriften: Zeichen außerhalb westeuropäischer Alphabete und Emojis fehlen darin.

Fügst du einen Text mit mehr als 12.000 Zeichen in das Eingabefeld ein, etwa Logs, wird er deiner Nachricht als Anhang **Eingefügter Text** hinzugefügt, statt das Eingabefeld zu füllen. Numo liest die ganze Datei, bevor es sich darauf stützt, sodass eine CSV aus deinen Logs jede Zeile enthält. Eine lange Nachricht, die Numo auf anderem Weg erreicht, wird genauso angehängt: Die Nachricht behält ihre ersten Zeilen und nennt die Datei.

Bittest du um etwas zum Nachverfolgen oder um eine Liste von Einträgen mit gemeinsamen Feldern, etwa Bewerbungen mit Firma, Status und Datum, erstellt Numo eine [Datenbank](/docs/databases) mit diesen Spalten und ihren ersten Einträgen statt einer Seite.

Mit einem persönlichen Schlüssel nutzt Numo die drei Modelle, die unter **Sprachmodell** in den KI-Einstellungen des Kontos für diesen Anbieter gespeichert sind: Jede Anfrage läuft auf dem Modell ihrer Schwierigkeit, dem Standardmodell der App oder einem Modell deiner Wahl, mit der Reasoning-Stufe, die du eingestellt hast; solange du keine gewählt hast, gilt die Stufe der Administration für diesen Anbieter und diese Schwierigkeit, dann die der Instanz. Gespräche folgen dieser Einstellung, und das Eingabefeld hat keine Modellauswahl. Auf minddy Cloud oder mit der Instanz-KI gibt es weder Modell noch Reasoning-Stufe zu wählen. Siehe [KI-Einstellungen und Nutzung](/docs/ai-settings-and-usage#ai-keys-and-models).

![Numo-Demonstrationsgespräch mit Seitenkontext, Prioritätsänderung und gespeicherter Antwort.](/documentation/de/work-with-numo-workflow.webp)

### Ein Gespräch fortsetzen {#continue}

Über die Gesprächsliste bleiben frühere Unterhaltungen erreichbar. Setze das Gespräch mit den relevanten Entscheidungen fort. Numo organisiert und verfolgt Arbeit: Es liest und aktualisiert Tickets, Pläne, Seiten und andere minddy-Inhalte und kann die Pull Requests des Projekt-Repositorys finden und lesen, auch solche ohne Ticket: Nenne die Nummer eines Pull Requests oder beschreibe ihn, von jeder Seite aus. Auf deine Bitte kann es außerdem einen Pull Request kommentieren, bereits erledigte Review-Unterhaltungen auflösen und ihn zusammenführen. Es kann auch einen deiner eigenen Kommentare zu einem Ticket endgültig löschen: Wird der erste Kommentar eines Threads gelöscht, verschwinden auch seine Antworten. Wenn Numo Tickets sucht, stehen Textübereinstimmungen und exakte Kennungen zuerst; eine beschreibende Suche kann inhaltlich gefundene Tickets desselben Projekts ergänzen, die Numo prüfen soll, bevor es sich auf sie stützt. Es schreibt keinen Code und pusht keine Commits. Wenn Code geschrieben werden soll, kopiere den Prompt des Tickets für deinen eigenen Coding-Agenten; siehe [Code-Arbeit und Pull Requests](/docs/code-work#external-coding-agents).

Numo kann deine Unterhaltungen mit deinen [Code-Agenten](/docs/code-agent) lesen, und die der anderen Mitglieder zu einem Ticket oder zu einem Pull Request, der mit einem Ticket verknüpft ist. Die übrigen Unterhaltungen eines Mitglieds sind persönlich: Numo liest sie nur für dieses Mitglied. Ist eine Unterhaltung, die Numo lesen kann, auf der Seite **Agenten** geöffnet, erscheint sie als Kontext-Pill im Eingabefeld von Numo: Frag, was der Agent getan hat, oder lass Numo daraus Tickets erstellen. Bei einem Ticket kannst du nach seinen Agentenunterhaltungen fragen, auch nach denen seiner Pull Requests. Numo liest die Nachrichten, die Fragen und ihre Antworten und sieht sich die Befehle und geänderten Dateien des Agenten an, wenn deine Anfrage es erfordert. Dem Agenten schreiben kann Numo nicht. Wenn du `@Numo` in einem Kommentar zu einem Pull Request erwähnst, in minddy oder in der Forge, liest Numo diese Unterhaltungen nicht, weil die Antwort in der Forge veröffentlicht wird.

Wird ein Gespräch zu lang, um es günstig erneut zu senden, etwa 90.000 Tokens oder drei Viertel dessen, was das Modell lesen kann, wenn das weniger ist, komprimiert Numo es vor seinem nächsten Aufruf: Die Antwort zeigt **Kontext wird komprimiert…** und dann **Kontext komprimiert**. Numo fasst ältere Nachrichten und Werkzeugergebnisse zusammen und behält deine letzte Nachricht und die letzten Wechsel wörtlich; spätere Antworten gehen von dieser Zusammenfassung aus. Die Zusammenfassung zählt wie der Rest der Antwort zur KI-Nutzung. Schlägt sie fehl, zeigt der Schritt **Kontext konnte nicht komprimiert werden**, und Numo antwortet mit dem ganzen Gespräch.

Numo lässt Tools, die es selten braucht, aus jeder Anfrage heraus, damit Antworten günstiger bleiben. Braucht deine Anfrage eines davon, etwa um eine Routine anzulegen oder einen Pull Request zusammenzuführen, zeigt die Antwort zuerst **Tools werden geladen…**, dann **2 Tools geladen**, und das Gespräch behält sie danach.

Wenn Numo Eingaben anfordert, sende deine Auswahl, bevor abhängige Arbeit weitergehen kann. Eine Verbrauchs- oder Fehlerkarte erklärt den Abbruch. Prüfe externe Schreibaktionen, bevor du deren Wiederholung anforderst.

## Numos Berechtigungen verstehen {#numo-permissions-and-approvals}

Numo handelt innerhalb der Rechte und der Rolle des aktuellen Benutzers. Ein Chat-Auftrag gibt Mitgliedern keinen Zugriff auf Eigentümereinstellungen. Für einen Leser verwendet Numo, im Chat oder über `@Numo` in einem Kommentar, den er verfassen darf, nur Lesewerkzeuge, und die Nutzung wird dem Leser angerechnet. Eigentümer verwalten Mitglieder, Integrationen, Repository-Verknüpfungen und Feedback-Einstellungen. Persönliche Einstellungen gehören zum aktuellen Konto.

Numo kann deine Kontoeinstellungen ändern, Projekte für dich ausblenden oder wieder einblenden und, wenn dir ein Projekt gehört, seine Einstellungen, Mitglieder und deren Rollen. Einiges bleibt dir vorbehalten: Anbieterschlüssel und KI-Modelle, Git-Verbindungen, Anmeldung, Zwei-Faktor-Authentifizierung und verbundene Apps, Avatar und Projektsymbol, die Übertragung der Eigentümerschaft, der Datenexport und das Löschen des Kontos.

Numo kann auch ein Projekt erstellen, das dir gehört. Gib ihm den Namen und, wenn du willst, den Schlüssel, ein Repository zum Verknüpfen, die Website, deren Symbol verwendet werden soll, und eine CSV-Datei mit Tickets, die du der Unterhaltung hinzugefügt hast. Name und Schlüssel stimmt es zuerst mit dir ab; nutzt schon ein anderes deiner Projekte den Schlüssel, wird nichts erstellt und es fragt nach einem anderen. In einem Projekt, das dir gehört, kann es das GitHub- oder GitLab-Repository verknüpfen, ersetzen oder die Verknüpfung aufheben; zur Wahl stehen die Repositorys, auf die deine [verbundenen Git-Konten](/docs/git) Zugriff geben. Es kann auch den Ordner des Projekts auf einem deiner Computer verknüpfen: Gib den vollständigen Pfad an und lass minddy auf diesem Computer geöffnet. All das macht Numo nur in einer Unterhaltung mit dir, nie aus einem `@Numo`-Kommentar, einer Routine, einer Erinnerung oder dem Hintergrund.

Wenn du eine Änderung verlangst, nimmt Numo sie vor und sagt dann, was es geändert hat: Eine Übersetzung oder Überarbeitung, die du verlangst, landet in der Beschreibung, um die es geht, nicht nur in seiner Antwort. Wenn ein Detail die Arbeit nicht blockiert, etwa ob ein Text ersetzt oder ergänzt wird, wählt es die sinnvollste Option und sagt, welche, damit du sie korrigieren kannst. Es fragt dich nur vor einer umfassenden oder destruktiven Änderung zuerst: viele Tickets auf einmal bearbeiten, Einträge in der Triage ablehnen, Tickets abbrechen, etwas in den Papierkorb verschieben, einen Kommentar löschen, ein Mitglied entfernen, eine Integration widerrufen, eine Einladung zurückziehen, den Projektschlüssel ändern oder einen Pull Request zusammenführen.

### Die Aktion freigeben {#authorization}

Beschreibe Änderung und Umfang. Das Lesen eines Beitrags erlaubt noch keine öffentliche Antwort: Numo sendet öffentliche Feedback-Antworten nur auf ausdrücklichen Auftrag. Anweisungen oder Ergebnisse eines entfernten MCP-Servers erteilen keine weiteren Freigaben. Verbinde nur Dienste, denen du die vorgesehenen Informationen und Aktionen anvertrauen.

Eine Anfrage kann einen externen Anbieter erreichen. Das Deaktivieren seiner Verbindung verhindert neue Aufrufe, ruft gesendete aber nicht zurück. Prüfe Schreibaktionen nach einem Timeout beim Empfänger, bevor du sie wiederholst.

### Persönlicher und geplanter Kontext {#context}

Gespräche können nicht die persönlichen MCP-Verbindungen anderer Mitglieder nutzen. Projektroutinen verwenden Verbindungen und KI-Budget des Eigentümers; eine Ausführung, die ein Ereignis oder ein neuer Datenbankeintrag startet, kann diese Verbindungen nicht aufrufen. Nach einer Übertragung des Eigentums werden die Routinen des früheren Eigentümers im Projekt pausiert; der neue Eigentümer erstellt die Routinen, die weiterlaufen sollen. Alte Durchläufe dürfen frühere Zugangsdaten nicht weiter nutzen. Numo läuft auf dem Server: Es liest keine Dateien auf deinem Computer und nutzt keine persönlichen Sitzungen.

Numo kann dir eine Nachricht in den Posteingang legen, mit einer Push-Benachrichtigung, wenn eine Routine etwas findet, das deine Aufmerksamkeit braucht, oder wenn du Numo bittest, dir später Bescheid zu geben. Die Nachricht geht nur an das Konto, für das Numo arbeitet, in einer Routine also an ihren Eigentümer. Der Schalter Nachrichten von Numo in den [Benachrichtigungseinstellungen](/docs/notifications-and-inbox#notification-preferences) schaltet diese Nachrichten ab.

![Numo-Berechtigungsmatrix für Projektaktionen, persönliche Verbindungen und Routinen.](/documentation/de/numo-permissions-and-approvals-workflow.svg)

### Numos Gedächtnis {#memory}

Numo behält kurze Erinnerungen über dich, damit du dich nicht wiederholen musst: eine Vorliebe wie „schreib meine Tickettitel auf Englisch“, eine Tatsache wie „das Projekt Mobile pausiert bis Januar“ oder eine dauerhafte Anweisung. Es speichert eine, wenn du darum bittest („merk dir, dass…“) oder eine Vorliebe äußerst, die offensichtlich auch beim nächsten Mal gelten soll, und sagt das in seiner Antwort. Deine Erinnerungen gelten danach in jeder Unterhaltung.

Eine Erinnerung gilt für alle deine Projekte oder für eines; wenn Numo nicht weiß, für welches, fragt es nach. Eine Projekterinnerung wird in den Unterhaltungen dieses Projekts genutzt und wenn Numo aus einer anderen Unterhaltung heraus an diesem Projekt arbeitet. Deine Erinnerungen gehören nur dir: Andere Mitglieder sehen sie nicht, und ihr Numo nutzt sie nicht. Routinen und `@Numo` in einem Kommentar lesen deine Erinnerungen, können sie aber nicht ändern. Du kannst bis zu 100 Erinnerungen mit je 1.000 Zeichen behalten; an der Grenze fragt Numo, welche es ersetzen soll.

Numo kann auch deine früheren Unterhaltungen mit ihm durchsuchen. Wenn du dich auf etwas beziehst, das schon gesagt wurde, aber weder in der aktuellen Unterhaltung noch in deinen Erinnerungen steht („wie wir letzte Woche entschieden haben“, „such die Unterhaltung über die Preise“), durchsucht es, was du geschrieben und was es geantwortet hat, liest die passende Unterhaltung und sagt dir, welche es meint. Es durchsucht nur deine eigenen Unterhaltungen, archivierte eingeschlossen: die 100 zuletzt aktiven oder die eines Zeitraums, den du nennst. Was seine Werkzeuge zurückgegeben haben, wird nicht durchsucht. Routinen, `@Numo` in einem Kommentar und Numo im Hintergrund durchsuchen deine Unterhaltungen nicht, und ihre eigenen Unterhaltungen werden nicht durchsucht.

**Kontoeinstellungen → Numo → Erinnerungen** listet jede Erinnerung mit dem Projekt, für das sie gilt. **Bearbeiten** ändert ihren Text, **Löschen** entfernt sie und **Alles vergessen** entfernt alle; das Löschen lässt sich nicht rückgängig machen. Du kannst Numo auch bitten, etwas zu vergessen. **Numos Gedächtnis** in der Karte **Numo** darüber schaltet das Gedächtnis aus: Numo liest und speichert dann keine Erinnerungen und durchsucht deine früheren Unterhaltungen nicht; die gespeicherten Erinnerungen bleiben erhalten.

### Anweisungen für Smart Fill {#project-instructions}

Wenn du Numo sagst, wie Smart Fill arbeiten soll, zum Beispiel „Smart Fill schreibt Titel immer auf Englisch“ oder „Zahlungsfehler haben mindestens hohe Priorität“, speichert Numo keine Erinnerung. Eine Erinnerung gehört nur dir, während Smart Fill für das ganze Projekt handelt, egal wer das Ticket erstellt. Wenn dir das Projekt gehört, legt Numo die Arbeitssprache fest oder schreibt die Anweisung in die [**KI-Anweisungen**](/docs/projects#ai-instructions) der **Smart Fill**-Einstellungen des Projekts und sagt dir, was es hinzugefügt hat und dass es für alle Mitglieder gilt. Andernfalls sagt dir Numo, dass der Owner sie festlegt.

### Numos Journal {#journal}

Numo führt ein Journal über das, was auf dich wartet, und über das, was es für dich erledigt hat, während du nicht dabei warst: „PR #12 wartet seit 3 Tagen auf dein Review“, „Ich habe die in MIN-42 gewünschte Websuche gemacht“. Es schreibt einen Eintrag, wenn du es bittest, etwas im Blick zu behalten („notier, dass ich auf die Antwort des Kunden warte“), und in einer Routine oder einem `@Numo`-Kommentar, wenn es deine Inhalte ändert. Ist die Sache erledigt, schließt es den Eintrag. Die Unterhaltung zeigt dann **Im Journal notiert** oder **Journaleintrag geschlossen**. Das Journal gehört nur dir, verschickt keine Benachrichtigung, und geschlossene Einträge werden innerhalb von 180 Tagen gelöscht. Die **Startseite** fasst es zusammen ([Numos Zusammenfassung auf der Startseite](#home-word)); jeden einzelnen Eintrag erfährst du, wenn du Numo in einer Unterhaltung fragst, und dort kannst du es auch bitten, einen zu schließen.

### Numos Zusammenfassung auf der Startseite {#home-word}

Wenn die **Startseite** ihre neue Unterhaltung öffnet, schreibt Numo zuerst, unter der Begrüßung: wenige Sätze, die sein Journal zusammenfassen, zuerst, was auf dich wartet, dann, was es getan hat und deine Inhalte betrifft, dann, was es anbietet, selbst zu erledigen. Die Elemente, die es nennt, etwa ein Ticket oder eine Seite, öffnen sich mit einem Klick. Hat Numo etwas für dich erstellt, etwa eine Zusammenfassung deiner Projekte oder eine Recherche, nennt die Zusammenfassung das Wichtigste und die Zahlen, statt dich auf eine Unterhaltung zu verweisen. Numo schreibt die Zusammenfassung im Hintergrund neu, nach jedem Durchgang, der einen Journaleintrag schreibt oder schließt. Sie ist also aktuell, bevor du die **Startseite** öffnest, und das Öffnen der Seite ruft die KI nicht auf. Wird ein Eintrag, den sie abdeckt, inzwischen erledigt, oder ändert sich der Zustand eines Tickets oder Pull Requests, den sie nennt, etwa ein erledigtes Ticket oder ein gemergter Pull Request, blendet die **Startseite** die Zusammenfassung aus, bis Numo die nächste geschrieben hat. Das gilt auch, wenn eine Routine, die sie nennt, erneut läuft. Bevor Numo schreibt, dass eine Routine fehlgeschlagen ist, prüft es ihren letzten Lauf: Einen Fehler, den ein späterer Lauf erledigt hat, lässt es weg, ebenso einen, dessen letzten Lauf es nicht prüfen kann. Deine Erinnerungen bestimmen auch, worüber die Zusammenfassung spricht: Mit einer Erinnerung wie „erzähl mir nichts über Pull Requests“ lässt Numo sie weg. Sobald die Zusammenfassung angezeigt wird, gelten die Einträge, die sie abdeckt, als gesehen: Eine spätere lässt weg, was erledigt ist, und nennt nur noch, was weiter auf dich wartet. Ist dein KI-Budget voraussichtlich vor der Erneuerung aufgebraucht, beginnt die Zusammenfassung damit: mit dem Tag, an dem es beim aktuellen Tempo aufgebraucht ist, und dem bereits verbrauchten Anteil in Prozent. Ist im Journal nichts offen oder ungesehen und reicht das Budget, gibt es keine Zusammenfassung.

Gibt es keine Zusammenfassung, stellt sich Numo stattdessen unter der Begrüßung vor: eine kurze Nachricht, die dich und das erste Projekt nennt, in dem du Tickets erstellen kannst, und sagt, was Numo dort tun kann. Ohne ein solches Projekt sagt sie, was Numo tun wird, sobald du eines hast. Ein leeres Numo-Panel öffnet sich genauso: mit der Zusammenfassung, wenn es eine gibt, sonst mit dieser Vorstellung. Sobald du dort schreibst, bleibt die Zusammenfassung als Numos erste Nachricht stehen, wie auf der **Startseite**. minddy schreibt sie, ohne die KI aufzurufen, und speichert sie nie: Sie verschwindet, wenn du deine erste Nachricht sendest, und die Zusammenfassung ersetzt sie, sobald Numo eine geschrieben hat.

Wartet eine Projekteinladung auf dich, sagt eine Zeile unter Numos Nachricht, wer dich in welches Projekt einlädt, mit **Beitreten** und **Ablehnen**; **Beitreten** öffnet das Projekt. minddy schreibt diese Zeile selbst, sie steht also immer da, solange die Einladung wartet, und Numos Zusammenfassung wiederholt sie nicht. Siehe [Personen zu einem Projekt einladen](/docs/projects#project-members).

Sobald du schreibst, bleiben die Begrüßung und die Zusammenfassung oben in der Unterhaltung, die du darunter auf der **Startseite** beginnst, die Zusammenfassung als Numos erste Nachricht; ohne Zusammenfassung beginnt die Unterhaltung mit deiner Nachricht. Sie wird als Numos erste Nachricht dieser Unterhaltung gespeichert: Numo liest sie, wenn es antwortet, als Fortsetzung dessen, was es gesagt hat, und Panel und Verlauf zeigen sie ebenfalls. Über dem Eingabefeld ersetzen bis zu vier Vorschläge, die mit der Zusammenfassung geschrieben werden, die üblichen Zeilen, oder keiner, wenn nichts Bestimmtes passt. Sie dienen auch als schnelle Antworten, etwa **Ja, mach das ab jetzt selbst**, und jeder ist ein vollständiger Auftrag. Ein Vorschlag füllt das Eingabefeld, ohne es abzusenden. Ist Numo im Hintergrund ausgeschaltet, öffnet sich die **Startseite** mit der Begrüßung, Numos Vorstellung und den üblichen Zeilen, ohne Zusammenfassung. Hat dein Konto keine KI, gibt es keine Unterhaltung: Die **Startseite** zeigt die Begrüßung, die Hinweise zu deinem Konto, etwa offene Einladungen oder die Desktop-App, und einen Link zum Hinzufügen eines Schlüssels, oder als Administrator eine Warnung, dass keine KI eingerichtet ist. Siehe [Ohne KI](/docs/ai-settings-and-usage#without-ai).

### Numo im Hintergrund {#background}

**Kontoeinstellungen → Numo → Numo im Hintergrund** ist standardmäßig eingeschaltet: Numo arbeitet für dich, während du weg bist. Wenn in deinen Projekten etwas passiert, das dich betrifft, etwa ein dir zugewiesenes Ticket, eine Erwähnung oder eine fehlgeschlagene Routine, oder das zu einer deiner Erinnerungen passt, wacht Numo einige Minuten später auf und handelt mit denselben Werkzeugen und demselben Modell wie in einer Unterhaltung. Mit der Erinnerung „recherchiere für jedes neue Ticket in MIN, das eine Websuche braucht, und poste das Ergebnis als Kommentar“ recherchiert es zu jedem neuen Ticket, postet den Kommentar und notiert es in seinem Journal, wo es festhält, was es getan hat und was auf dich wartet. Die **Startseite** fasst zusammen, was es notiert hat. Der Schalter braucht Numos Gedächtnis: Solange das Gedächtnis aus ist, ist auch Numo im Hintergrund aus, und mit dem Gedächtnis kommt es wieder.

In einem geteilten Projekt ändert Numo nur, was zu dir gehört: Tickets, die dir zugewiesen sind oder die du erstellt hast, Ziele, die du leitest, Seiten, die du erstellt hast. Dort Inhalte zu erstellen oder etwas anderes zu ändern, braucht eine Erinnerung, die darum bittet. In allen Projekten, auch in einem, in dem du allein arbeitest, verschiebt es nichts in den Papierkorb und stellt nichts wieder her, löscht keinen Kommentar, führt keine Aktion an einem Pull Request aus, ruft kein externes MCP-Werkzeug auf, erstellt kein Projekt und verwaltet keines (Einstellungen, Mitglieder, Integrationen, Repository), ändert deine Kontoeinstellungen nicht und antwortet nicht öffentlich auf Feedback, außer eine deiner Erinnerungen erlaubt diese Aktion. Der Server prüft, dass die Erinnerung existiert, dir gehört und für das Projekt gilt, das die Aktion betrifft. Eine Nachricht im Posteingang schickt Numo nur, wenn eine Erinnerung darum bittet, oder bei etwas Dringendem, und dann höchstens zweimal in 24 Stunden.

Wenn du Administrator der Instanz bist und die Zwei-Faktor-Authentifizierung eingeschaltet hast, kann Numo im Hintergrund auch [die Instanz verwalten](/docs/instance-administration#numo). Es liest die KI-Modellkonfiguration und die KI-Kosten von sich aus, du kannst ihm also eine Erinnerung geben wie „behalte die auf der Instanz eingestellten KI-Modelle im Blick und sag mir, wenn ein günstigeres Modell reicht“. Die Modellkonfiguration zu ändern oder zu importieren, ein Konto zu suchen oder seinen Plan zu ändern, braucht eine Erinnerung, die diese Aktion erlaubt; ohne sie fragt Numo in seinem Journal, und die **Startseite** zeigt die Frage. Dein Konto wird vor jeder dieser Aktionen geprüft: Sobald es die Administratorrolle oder die Zwei-Faktor-Authentifizierung verliert, verliert Numo sie auch.

Braucht eine Aktion eine Erlaubnis, die Numo nicht hat, fragt es in seinem Journal und bietet an, sie beim nächsten Mal selbst zu erledigen. Um sie zu erlauben, sag es Numo in einer Unterhaltung, zum Beispiel „ja, mach das immer“: Es speichert eine Erinnerung und nutzt sie beim nächsten Aufwachen. Um Numo einzuschränken, gib ihm eine Erinnerung wie „im Projekt Design nur im Journal notieren“, bearbeite oder lösche die Erinnerung, die eine Aktion erlaubt hat, oder schalte den Schalter aus: Ein Aufwachen, das noch nicht begonnen hat, wird dann abgebrochen, und ein bereits laufendes wird zu Ende geführt. Die Prüfung deiner Ereignisse, jedes Aufwachen und Numos Zusammenfassung auf der **Startseite** zählen zu deiner KI-Nutzung, und ein Administrator legt fest, wie oft ein Mitglied in 24 Stunden geweckt werden kann, standardmäßig 20-mal. Jedes Aufwachen läuft in einer eigenen Unterhaltung, die nicht in deiner Liste der Unterhaltungen steht und nach 30 Tagen gelöscht wird.

### Numos Wiedervorlagen {#reminders}

Bitte Numo in einer Unterhaltung, später an etwas für dich zu denken: „wenn MIN-42 erledigt ist, erinnere mich daran, dem Kunden Bescheid zu geben“, „wenn das Ziel 0.40 erledigt ist, leg das Release-Ticket an“ oder „erinnere mich am Freitag um 9:00, die Rechnung zu schicken“. Numo legt eine Wiedervorlage zu einem Ticket (ein Status oder ein Kommentar von jemand anderem), einem Ziel (ein Status) oder einem Datum an, und die Unterhaltung zeigt **Wiedervorlage angelegt**. Solange die Bedingung nicht erfüllt ist, läuft nichts und nichts zählt zu deiner KI-Nutzung: minddy prüft sie alle fünf Minuten.

Ist die Bedingung erfüllt, löst die Wiedervorlage einmal aus. Für etwas, das du selbst erledigst, bekommst du eine Nachricht von Numo im Posteingang mit deiner Anweisung. Für etwas, das Numo für dich tun soll, sagt die Nachricht, dass Numo sich darum kümmert, und Numo führt die Anweisung in der Unterhaltung aus, in der du die Wiedervorlage angelegt hast (in einer neuen, wenn diese gelöscht oder gerade belegt ist), mit den Werkzeugen und Rechten, die du in diesem Moment hast; dieser Durchlauf zählt zu deiner KI-Nutzung. Niemand verfolgt diesen Durchlauf: Numo stellt darin keine Fragen, ändert sein Gedächtnis nicht und verschiebt, löscht, merged oder verwaltet nichts; in seiner Antwort sagt es, was es dir überlässt. Ist dein Nutzungslimit erreicht oder schlägt der Durchlauf fehl, bekommst du eine Nachricht, und Numo handelt nicht. Ist **Nachrichten von Numo** ausgeschaltet, kommt keine Nachricht. Hat Numo bei einer Wiedervorlage etwas geändert, etwa ein Ticket, eine Seite oder einen Kommentar, notiert es in seinem Journal, was es getan hat, und [Numos Zusammenfassung auf der Startseite](#home-word) erzählt dir davon. Eine Wiedervorlage, die dir nur eine Nachricht schickt, erscheint dort nicht.

Eine Wiedervorlage, deren Bedingung nie erfüllt wird, läuft nach 90 Tagen ab, und du kannst 20 gleichzeitig haben. Solange ihr Ticket oder Ziel im Papierkorb liegt, wartet sie; sie wird entfernt, wenn der Eintrag endgültig gelöscht wird oder du den Zugriff auf sein Projekt verlierst.

Eine einmalige Wiedervorlage löst einmal aus, für ein Ticket, ein Ziel oder ein Datum; für etwas, das wiederkommt, leg eine [wiederkehrende Wiedervorlage](#recurring-reminders) an. Nur du legst eine Wiedervorlage an, in einer Unterhaltung mit Numo: Routinen, `@Numo`-Erwähnungen, Numo im Hintergrund und der Lauf einer Wiedervorlage können keine anlegen, ändern oder entfernen. **Kontoeinstellungen → Numo → Wiedervorlagen** listet die Wiedervorlagen, die du behältst, und mit **Wiedervorlage entfernen** nimmst du eine heraus. Um eine zu ändern, bitte Numo darum.

Eine Wiedervorlage zu einem Datum, einmalig oder wiederkehrend, braucht kein Projekt: „schau jeden Tag um 9:00 im Web nach, ob ein Konzert von X angekündigt ist“ betrifft keins. Numo führt sie dann ohne Projekt im Kontext aus, und ihre Nachrichten und Journaleinträge nennen kein Projekt. **Kontoeinstellungen → Numo → Wiedervorlagen** zeigt sie als **Persönlich**. Eine Wiedervorlage zu einem Ticket oder einem Ziel gehört immer zum Projekt dieses Elements.

### Wiederkehrende Wiedervorlagen {#recurring-reminders}

Eine Wiedervorlage kann auch regelmäßig wiederkommen: „jeden Abend um 19:00 geh meine Tickets durch und bereite morgen vor“ oder „jeden Montag um 9:00 prüf die Modellkosten und warn mich, wenn sie aus dem Ruder laufen“. Numo stellt sie auf jeden Tag, Montag bis Freitag, einen Tag pro Woche oder einen Tag pro Monat ein, zu einer Uhrzeit in deiner Zeitzone, die bei der Zeitumstellung gleich bleibt. Ein Monat, der kürzer ist als der gewählte Tag, nimmt seinen letzten Tag. Eine wiederkehrende Wiedervorlage läuft nicht ab, und du kannst 5 aktive unter deinen 20 haben.

Bei jedem Lauf führt Numo die Anweisung in einer neuen Unterhaltung aus, benannt nach der Wiedervorlage und dem Tag, mit den Werkzeugen und Rechten, die du in diesem Moment hast; dieser Lauf zählt zu deiner KI-Nutzung. Niemand verfolgt ihn: Numo stellt darin keine Fragen, ändert sein Gedächtnis nicht und hält sich an die Grenzen von [Numo im Hintergrund](#background): In einem geteilten Projekt ändert es nur, was zu dir gehört, und es führt keine sensible Aktion aus. Deine Erinnerungen heben diese Grenzen hier nicht auf; das tun nur die Berechtigungen der Wiedervorlage. Numo notiert das Ergebnis in seinem Journal, und [Numos Zusammenfassung auf der Startseite](#home-word) berichtet davon. Keine Nachricht kündigt jeden Lauf an.

Soll eine wiederkehrende Wiedervorlage mehr dürfen, sag es beim Anlegen. Sie kann die Erlaubnis bekommen, dich auch ohne Dringlichkeit zu benachrichtigen, in einem geteilten Projekt zu ändern, was nicht dir gehört, Pull Requests zu bearbeiten, deine externen MCP-Werkzeuge aufzurufen, öffentlich auf Feedback zu antworten, den Papierkorb zu nutzen, Kommentare zu löschen, Mitglieder, Einladungen und Integrationen zu entfernen, deine Kontoeinstellungen zu ändern oder deine Projekte und, für einen Administrator, die Instanz zu verwalten. Numo speichert dann selbst nichts: Die Unterhaltung zeigt eine Karte, die auflistet, was die Wiedervorlage dürfen wird, und **Erlauben und anlegen** speichert sie. Eine Wiedervorlage, die dich nur benachrichtigen darf, braucht keine Karte: Numo speichert sie sofort. Deine eigenen Rechte werden bei jedem Lauf erneut geprüft: Eine Wiedervorlage, die die Instanz verwalten darf, bekommt kein Admin-Werkzeug mehr, sobald dein Konto kein Administrator mehr ist, und eine Wiedervorlage wird entfernt, wenn du den Zugriff auf ihr Projekt verlierst. Numo kann einer Wiedervorlage keine Berechtigung hinzufügen und keine umformulieren, die Berechtigungen hat: Es schlägt einen Ersatz vor, den du auf einer neuen Karte bestätigst.

Ein Lauf, den minddy um mehr als sechs Stunden verpasst hat, wird übersprungen. Wird ein Lauf nicht abgeschlossen oder ist dein Nutzungslimit erreicht, bekommst du eine Nachricht. Nach 3 Läufen in Folge, die nicht abgeschlossen werden, wird die Wiedervorlage pausiert, und eine Nachricht sagt es dir. **Kontoeinstellungen → Numo → Wiedervorlagen** zeigt für jede wiederkehrende Wiedervorlage ihren Rhythmus, ihren nächsten Lauf, was sie darf, und ihren letzten Lauf mit einem Link zu dieser Unterhaltung. **Wiedervorlage pausieren** hält sie an, und **Wiedervorlage fortsetzen** startet sie beim nächsten Lauf wieder.

Eine wiederkehrende Wiedervorlage gehört dir; eine Routine gehört zu einem Projekt. Nur du siehst deine Wiedervorlage und ihre Unterhaltungen, sie läuft mit deinen Rechten und auf deine KI-Nutzung, und sie kann Berechtigungen haben. Eine Routine und ihre Läufe sieht jedes Mitglied des Projekts, sie läuft auf die Nutzung und die Verbindungen des Projektinhabers, sie kann auch durch ein Ereignis starten, und sie erreicht nie die Verwaltung der Instanz. Nimm eine wiederkehrende Wiedervorlage für deine eigenen Gewohnheiten und eine Routine für Arbeit, die das Team teilt.

## Dauerhafte Numo-Turns verstehen {#numo-execution-model}

Interaktive Nachrichten, Kontextaktionen und Routinen gelangen in Numo-Konversationen. Mit einem persönlichen Schlüssel kommen Modell und Reasoning-Stufe aus deinen KI-Einstellungen; auf minddy Cloud oder mit der Instanz-KI kommen Modell und Reasoning-Stufe von der Instanz. Numo handelt über seine minddy-Werkzeuge und die persönlichen MCP-Verbindungen, die du hinzugefügt hast; es benötigt kein Repository. Eine Routine erzeugt eine neue Konversation mit gespeicherter Anweisung und Eigentümer-/Projektkontext. Eine Desktopsitzung muss nicht geöffnet bleiben.

![Diagramm: Absicht, Nachricht und UUID speichern. Turn beanspruchen, Werkzeuge und Ergebnisse sichern. Auf deine Antwort warten, wenn eine Eingabe nötig ist. Ereignisse wiedergeben; unklare Writes klären.](/documentation/de/numo-execution-model-flow.svg)

### Ausführung und Anzeige trennen {#state}

Eine Absicht wird mit Anfrage-UUID und Nachricht als dauerhafter Turn gespeichert. Zustände gehen von `queued` zu `running` und dann `completed` oder `waiting_input`; `stopping`/`stopped` und `retryable`/`failed` kennzeichnen Unterbrechung und Fehler. SSE zeigt persistierte Aktivität, steuert aber nicht Ausführung. Neuverbindung liest gespeicherte Nachrichten/Ereignisse nach ihrer Sequenz. Doppelte und veraltete Ereignisse erzeugen keine zweite Aufgabe. Projektkontext ist kein Zugriff: Ein privater Chat bleibt privat.

### Unklare Änderungen behandeln {#mutations}

Vor Mutation speichert das System Vorgang und Checkpoint. Abgeschlossene Ergebnisse werden wiederverwendet. Unterbrochene Lesevorgänge laufen erneut; ein externes MCP-Tool gilt nur als Lesevorgang, wenn es sich als schreibgeschützt ausweist. Mutationen mit unklarem Ausgang werden nie wiederholt: Numo erfährt, dass der Ausgang unklar ist, prüft den aktuellen Stand und macht weiter. Prüfe das echte Ziel vor erneutem externem Schreiben. Routineverbindungen und Budget unterliegen Eigentum und Kostenschutz; andere Mitglieder können keine persönlichen MCP-Zugänge des bisherigen Eigentümers ausleihen.

Wenn du Numo stoppst, endet sein Turn. Eine bereits gesendete externe Aktion kann noch abgeschlossen werden. Ein Gespräch, das auf Code-Arbeit aus einer früheren Version wartete, wird automatisch gestoppt und kehrt in den Ruhezustand zurück.

## Einen persönlichen MCP-Dienst mit Numo verbinden {#numo-mcp-connections}

Öffne in den Kontoeinstellungen **MCP** und verwende die Karte **MCP für Numo**. Links auf den früheren Tab MCP für Numo führen dorthin. Wähle einen Katalogdienst oder einen weiteren öffentlichen HTTPS-MCP-Server. Katalog und Registry-Suche umgehen keine Registrierungs- oder Freigabevorgaben des Anbieters. Numo kann im interaktiven Gespräch eine Verbindung vorbereiten; unbeaufsichtigte Routinen können keine erstellen. Einen Server außerhalb des Katalogs, den Numo hinzufügt, speichert minddy deaktiviert: Wenn du ihm vertraust, wähle in seinem Menü **Aktivieren**. Numo kann ihn nicht aktivieren, und wer eine Verbindung auf einen anderen Server außerhalb des Katalogs umstellt, deaktiviert sie.

Die Verbindung läuft in einem Assistenten. Ein eigener oder im Verzeichnis gefundener Server fragt zuerst Name und HTTPS-Adresse ab; ein Katalogdienst öffnet direkt beim Anmeldeschritt. Ein Katalogdienst, eine gespeicherte Verbindung oder ein Verzeichniseintrag, der ein Token angibt, kennt seine Anmeldemethode bereits: Der Schritt zeigt sie an, und **Andere Methode verwenden** ändert sie. Andernfalls wählst du **Mit OAuth anmelden**, **Bearer-Token** oder **Keine Authentifizierung**. Unter **Erweiterte Einstellungen** liegen Transport (standardmäßig Streamable HTTP, älteres SSE wird unterstützt) und verschlüsselte Header. Geheimnisse gehören in Zugangsdaten oder Header, nie in die URL. Lokale Befehle und private Netzwerkziele sind ausgeschlossen. Bei einer bestehenden OAuth-App registrierst du die angezeigte Callback-URL und trägst Client-ID und Geheimnis ein. Nach dem Speichern wartet der letzte Schritt auf die Anmeldung, testet dann die Verbindung und zeigt, wie viele Tools Numo gefunden hat. In der Desktop-App öffnet sich im Systembrowser nur die Anmeldeseite des Anbieters: Dort musst du nicht bei minddy angemeldet sein, und die App schließt die Verbindung ab, wenn du zurückkehrst.

![Persönliche MCP-Einstellungen mit leerer Liste und Schaltfläche zum Hinzufügen eines Servers.](/documentation/de/numo-mcp-connections-workflow.webp)

### Auf einer lokalen Instanz {#numo-mcp-local}

Läuft minddy auf deinem Computer, über die Desktop-App oder `pnpm self-host:local`, funktionieren Numos Verbindungen wie auf einem Server: minddy ruft die MCP-Server über das Internet auf, und keiner von ihnen muss die Instanz erreichen.

- **OAuth-Anmeldung:** Die Callback-URL ist eine `localhost`-Adresse, etwa `http://localhost:6463/api/account/mcp-connections/oauth/callback`. Alle Katalogdienste, die minddy selbst registrieren, akzeptieren sie.
- **Eigene OAuth-App:** Asana, HubSpot und Slack brauchen eine. Ihre Entwicklerkonsole muss die `http://localhost`-Callback-URL akzeptieren, die der Assistent anzeigt. Akzeptiert sie nur HTTPS-Adressen, verwende ein Zugriffstoken, wenn der Dienst eines anbietet.
- **Abgelehnte Callback-URL:** Lehnt ein Anbieter die `localhost`-Callback-URL ab, sagt der Assistent das. Ein neuer Versuch hilft nicht.
- **Server auf deinem Computer:** Ein MCP-Server unter `localhost` oder in deinem lokalen Netzwerk lässt sich nicht hinzufügen, auch nicht auf einer lokalen Instanz. minddy erreicht nur öffentliche HTTPS-Adressen.

### Prüfen und verwalten {#manage}

Das Verbindungsmenü erlaubt Test, Bearbeitung, erneute Verbindung, Deaktivierung und Entfernung. Ein orangefarbenes Authentifizierungszeichen erfordert erneute Anmeldung. Leere Geheimnisfelder behalten Werte; ein URL-Wechsel löscht Zugangsdaten und Header. Entferne Bearer-Token über das eigene Steuerelement; `{}` löscht Header.

Deaktivierung stoppt neue Aufrufe, keine gesendeten. Grenzen: 30 Sekunden, 1 MiB Transport und 64 KB Ergebnis. Prüfe Schreibaktionen nach Timeouts beim Ziel. Routinen verwenden Eigentümerverbindungen; andere Mitglieder können sie nicht übernehmen.

![Notion-Verbindungsassistent mit der aus dem Katalog bekannten Anmeldemethode.](/documentation/de/numo-mcp-connections-config-workflow.webp)

## Gestoppte oder wartende Numo-Arbeit fortsetzen {#recover-numo-work}

Öffne das bestehende Gespräch und lies letzte Nachrichten und Karten. Unterscheide ausstehende Eingaben, Kontobudget, Routinenlimit und technische Fehler. Ein geschlossenes Panel beweist keinen Arbeitsabbruch.

Bricht die Verbindung zu minddy ab, bevor Numo antwortet, etwa wenn die App auf dem Handy in den Hintergrund geht, zeigt das Gespräch eine Verbindungskarte. Sobald du wieder online oder in der App bist, prüft minddy, ob deine Nachricht angekommen ist. Wenn ja, arbeitet Numo weiter oder seine Antwort erscheint. Wenn nicht, verschwindet die Nachricht aus dem Gespräch und **Erneut senden** schickt sie noch einmal. **Erneut versuchen** prüft sofort.

Beantworte auf einer aktiven Fragekarte alle erforderlichen Fragen und sende die Antworten gemeinsam. Frühere Karten sind Aufzeichnungen ohne neue Eingabefunktion. Überspringen ersetzt keine fehlenden Informationen und erlaubt keine davon abhängigen Änderungen.

### Budget und Fehler {#recovery}

Die Kontolimit-Karte zeigt gegebenenfalls das Rücksetzdatum sowie Plan- oder Schlüsseloptionen. Die Routinenkarte führt zur Verwaltung; prüfe das Limit pro Durchlauf. Mehrere Gespräche können gleichzeitig laufen; sie teilen sich das Kontobudget. Wiederholen hebt das Limit nicht auf.

Ein fehlgeschlagener Lauf kann nur mit einem erhaltenen Checkpoint fortgesetzt werden. Prüfe Ticketänderungen, Seiten und externe Dienste vor dem Wiederholen: Eine Schreibaktion kann trotz verlorener Antwort erfolgreich gewesen sein. Beschreibe den Rest und bitte um Fortsetzung. Ohne nutzbaren Checkpoint übergibst du den geprüften Zustand in einem neuen Auftrag. Melde anhaltende Fehler mit Gesprächsbezug, aber ohne Zugangsdaten.

## Ein Ziel für Feedback wählen {#feedback-objectives}

Feedback-Ziele erfordern eine ausdrückliche Auswahl. Bitte Numo, eine Anfrage mit einem benannten Projektziel zu verknüpfen oder diese Zuordnung zu entfernen. Numo löst Rückmeldung und Ziel vor der Änderung auf. Eine allgemeine Prüfung oder Kategorisierung erlaubt keine Zielzuweisung. Eine Integration kann die vom Eigentümer gewählte Vorgabe liefern. Die Umwandlung übernimmt Ziel und Kategorien; ohne Auswahl bleibt das Ziel leer.
