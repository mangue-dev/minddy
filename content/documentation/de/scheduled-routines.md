---
{
  "id": "scheduled-routines",
  "locale": "de",
  "title": "Routinen",
  "shareHighlights": [
    {
      "text": "Routinen",
      "tone": "lavender",
      "icon": "routine"
    }
  ],
  "summary": "Starte Numo per Zeitplan, Ticketereignis, Feedback oder neuem Datenbankeintrag: Erstelle eine Routine, füge Bedingungen hinzu und prüfe ihre Ausführungen.",
  "topic": "Numo und Integrationen",
  "type": "guide",
  "audiences": [
    "owner"
  ],
  "workflows": [
    "N06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 24,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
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
      "content/knowledge/productivity.md",
      "components/routines/create-routine-wizard.tsx",
      "components/routines/routine-detail.tsx",
      "components/routines/routines-panel.tsx",
      "components/routines/routines-home.tsx",
      "components/routines/use-routine-actions.tsx",
      "lib/server/numo/routine-history-prompt.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-nav-model.tsx",
      "lib/routine-schedule.ts",
      "components/routines/routine-schedule-fields.tsx",
      "components/project-context-actions.tsx",
      "lib/server/numo/turn-tool-access.ts",
      "lib/server/code-sessions/routine-runs.ts",
      "lib/code-agent/routine-settings.ts",
      "components/routines/routine-code-fields.tsx",
      "components/workflows/routine-workflow.tsx"
    ]
  },
  "review": {
    "revision": 24,
    "fact": "agent:claude-code (MIN-1281: the agents a routine can start; checked against components/routines/routine-code-fields.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the account a routine's agent runs with; checked against components/routines/routine-code-fields.tsx and lib/code-agent/routine-settings.ts; covered by unit and route tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1381: a board column that becomes empty as a trigger, in #scheduled-routines, checked against lib/server/routine-event-processing.ts, supabase/migrations/20270109200277_routine_column_emptied.sql, components/routines/routine-trigger-fields.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the editor on another event, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1377: code examples and workflows on the Routines page, checked against components/routines/routine-examples.ts, components/routines/routines-home.tsx and messages/*.json; covered by tests, not walked through in a browser; the figure shows the trigger editor, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: the workflow a code agent routine can follow, checked against components/workflows/routine-workflow.tsx; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1362: routines run by a code agent, in #code-agent-routines, and the Chat or Code choice in #scheduled-routines; checked against lib/server/code-sessions/routine-runs.ts, lib/code-agent/routine-settings.ts and components/routines/routine-code-fields.tsx, and walked through on a local build with a simulated computer; the figure shows the trigger editor of a Chat routine, unchanged, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-865: late scheduled runs and the local-instance note, checked against app/api/routines/[id]/runs/route.ts, lib/routine-schedule.ts, components/routines/routine-schedule-fields.tsx and messages/*.json; not walked through in a browser; figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-1100 routines moved into each project: Routines is a row of a project's sidebar, its list shows that project's routines and a new routine is created in it, without choosing a project; checked against components/project-nav-model.tsx, components/routines/routines-panel.tsx, app/(app)/projects/[id]/routines/page.tsx and messages/*.json; not walked through in a browser; the figure shows the trigger editor, which did not change, kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-924: routine runs never ask questions, and when they notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-983: routines home with the Numo composer, examples and Start from scratch; source audit against the change and catalogs; no browser walkthrough of the procedures; existing figure shows the trigger editor, unchanged, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1068: one sentence in the notifications paragraph on occurrences reading the last five earlier occurrences and the messages they sent, source audit against lib/server/numo/routine-history-prompt.ts, lib/server/routine-runs.ts and lib/server/numo/turns.ts; covered by tests, no browser walkthrough; no figure affected; existing figures kept, not recaptured); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-863: without a scheduler no New routine and no resume, checked against lib/server/routines.ts, components/project-context-actions.tsx, components/routines/routines-panel.tsx and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-1172: MCP connections in routines by trigger and the note on steps an occurrence could not do, checked against lib/server/numo/turn-tool-access.ts, lib/server/assistant/tool-policy.ts and lib/server/numo/turn-input.ts; covered by tests, no browser walkthrough; no figure affected, existing figures kept, not recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1281 passages written with the catalog's UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1381 passage self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1377 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1362 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-983 passages, UI labels checked against messages/de.json; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1068 sentence translated from en with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1172 sentences on MCP connections in routines, translated from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "repository-skills",
    "automation-settings"
  ],
  "aliases": [],
  "tags": [
    "Eine Numo-Routine planen und prüfen"
  ],
  "figures": [
    {
      "id": "scheduled-routines-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/scheduled-routines-workflow.webp",
      "alt": "Modi „Geplant“ und „Ereignis“, eine Bedingungsgruppe, App-Symbole und dezente Informationsschaltflächen.",
      "caption": "Lokale Demonstration des tatsächlichen Auslösereditors. Keine Routine wurde gespeichert oder ausgeführt.",
      "revision": 24,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        788,
        910
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "scheduled-routines-workflow"
  ]
}
---

## Eine Routine erstellen {#scheduled-routines}

Nur der Projekteigentümer kann Routinen erstellen, bearbeiten oder aktivieren. Routinen gehören zu einem Projekt: Öffne das Projekt und dann **Routinen** in seiner Seitenleiste. Ist keine Routine ausgewählt, zeigt die Seite das Eingabefeld von Numo und Beispielroutinen; das **+** oben in der Liste führt ebenfalls dorthin. Beschreib die Routine im Eingabefeld, was Numo tun soll und wann, und sende sie ab: Die Konversation mit Numo füllt die Seite, Numo fragt nach dem, was fehlt, und richtet die Routine in diesem Projekt ein. Ein Beispiel unter **Empfohlen**, **Triage**, **Nachfassen**, **Berichte** oder **Planung** füllt das Eingabefeld mit seiner Anweisung, die du vor dem Senden anpassen kannst. Die Beispiele, die am Code arbeiten, unter **Code** und teils unter **Empfohlen**, sowie die unter **Workflows** [starten stattdessen einen Coding-Agenten](#code-agent-routines). Um sie selbst einzurichten, wähle **Ohne Vorlage starten** und formuliere die Anweisung für Numo. Erwähne relevante Tickets, Seiten oder Ziele. Ohne KI-Anbieter hat die Seite kein Eingabefeld, und ein Beispiel öffnet **Ohne Vorlage starten** mit seiner Anweisung. Jede Ausführung besitzt eine private Numo-Konversation, einen Verlauf und minddy-Werkzeuge. Routinen organisieren und verfolgen Arbeit, etwa eine wöchentliche Triage, eine Prüfung liegengebliebener Tickets oder eine Wochenzusammenfassung. Numo ändert keinen Repository-Code: Dafür kannst du [einen Coding-Agenten ausführen](#code-agent-routines).

Lass in **Ohne Vorlage starten** **Chat** ausgewählt, wenn Numo die Routine ausführen soll, und wähle dann **Geplant** oder **Ereignis**. Datenbankeingänge sind eine Option in der Ereignisliste.

- **Geplant:** täglich, wöchentlich oder monatlich mit Uhrzeit und deiner Zeitzone. Prüfe die Vorschau des ersten Starts.
- **Ereignis:** Ticketerstellung, Eintritt in einen Zielstatus, eine leer gewordene Board-Spalte, Zuweisung, Kommentar zu einem verfolgten Ticket, eingegangenes Feedback oder ein neuer Datenbankeintrag. Wähle den erforderlichen Status, die Person oder das Ticket. Der Statusauslöser umfasst direkt in diesem Status erstellte Tickets. Eine Zuweisung erfordert einen tatsächlichen Wechsel der zuständigen Person. Ein Kommentar eines Lesers startet keine Kommentarroutine.

Damit etwas passiert, sobald in einer Spalte keine Tickets mehr liegen, wähle **Spalte wird leer** und dann die **Spalte**, etwa Zu erledigen, mit einer Anweisung, die fünf Tickets aus dem Backlog nachzieht. Die Routine startet, wenn das letzte Ticket des Projekts diesen Status verlässt, auch in den Papierkorb. Sie zählt alle Tickets des Projekts, unabhängig von den Filtern deines Boards. Verschiebst du mehrere Tickets zusammen, startet sie nur einmal. Ein Ticket in der Spalte zu erstellen oder wieder zu öffnen oder ein Ticket einer anderen Spalte zu ändern, startet sie nicht, ebenso wenig eine Spalte, die beim Erstellen der Routine schon leer war. Die Bedingungen gelten für das letzte Ticket, das die Spalte verlassen hat. Kommt während der Verzögerung oder während die Bedingungen warten ein Ticket in die Spalte, endet das Warten.

Wähle für einen Datenbankeingang **Neuer Datenbankeintrag** in der Ereignisliste und dann eine Seitendatenbank dieses Projekts. Erstellung, Duplizierung, Datenbankimport oder Verschieben in diese Datenbank gelten als Eingang. Die Wiederherstellung eines Eintrags erzeugt keinen neuen Eingang.

**Bedingungen** sind optional: Ohne Filter kann jedes passende Ereignis die Routine starten. Stelle die Verzögerung separat unter **Startzeitpunkt** ein. Die kleinen Informationsschaltflächen erklären das Warten und die Verzögerung. Auswahlfelder verwenden dieselben Status-, Prioritäts-, Kategorie- und Personenanzeigen wie minddy. Verwende Pfeiltasten und Eingabe; längere Listen haben eine Suche.

Stelle bei Bedarf eine Verzögerung nach dem Ereignis zwischen 0 und 120 Minuten ein. Deine Zeitzone bleibt Teil des Numo-Kontexts. Ereignis- und Datenbankroutinen warten auf künftige Eingänge und haben keinen nächsten geplanten Termin. Die automatische Verarbeitung benötigt den Scheduler der Instanz; ein manueller Start bleibt möglich. Ohne Scheduler bietet das Projekt keine **Neue Routine** an, und eine pausierte Routine lässt sich nicht fortsetzen.

## Bedingungen mit Wartezustand erstellen {#conditions}

Erstelle mit **Bedingung hinzufügen** eine einzelne Gruppe mit bis zu 16 Bedingungen. Wähle **Alle Bedingungen** (UND) oder **Eine beliebige Bedingung** (ODER) für die gesamte Gruppe. Wähle Ticketstatus, zuständige Person, Kategorie, Priorität oder Aufwand; bei einer Datenbank deren typisierte Eigenschaft. Wähle einen passenden Operator und Wert. Personen, Kategorien und Datenbanken müssen zu diesem Projekt gehören. Verschachtelte Gruppen können nicht hinzugefügt werden. Gespeicherte verschachtelte Regeln behalten ihre Bedeutung. Wenn sie nicht als gleichwertige einzelne Gruppe angezeigt werden können, löscht **Bedingungen ersetzen** diese Regeln, damit du eine neue Gruppe erstellen kannst.

Beispiel: Eintritt in Triage, wobei alle Bedingungen die Kategorie Backend und die Priorität Hoch verlangen. Ein Ticket ohne Kategorie bleibt wartend. Die spätere Ergänzung von Backend kann die Ausführung starten. Ein verbrauchter Wartezustand startet keine zweite Ausführung. Das Verlassen des Zielstatus beendet ihn; ein erneuter Eintritt erzeugt einen neuen. Eine Neuzuweisung ersetzt ebenfalls den vorherigen Wartezustand.

Ein Eintrag ohne erforderliche Eigenschaft wartet auf eine passende Bearbeitung. Wird eine referenzierte Eigenschaft entfernt oder ihr Typ geändert, erscheint ein Filterfehler: korrigiere die Bedingungen vor dem Fortsetzen. Die Verzögerung gilt auch, wenn ein Filter später erfüllt wird. Feedbackeingänge umfassen private und noch nicht geprüfte Rückmeldungen; Numo veröffentlicht sie nicht und umgeht keine Moderation.

![Modi „Geplant“ und „Ereignis“, eine Bedingungsgruppe, App-Symbole und dezente Informationsschaltflächen.](/documentation/de/scheduled-routines-workflow.webp)

## Einen Coding-Agenten nach Zeitplan ausführen {#code-agent-routines}

Eine Routine kann statt Numo [Claude Code, Codex, Antigravity oder einen anderen Coding-Agenten](/docs/code-agent) auf einem deiner Computer starten, um am Code selbst zu arbeiten: zum Beispiel jeden Montag die Abhängigkeiten aktualisieren oder die Tests reparieren, die in der Woche fehlgeschlagen sind. Wähle in **Ohne Vorlage starten** **Code** und schreibe die Anweisung. Wähle danach den Computer, den Ordner, den Agenten, sein [Konto](/docs/code-agent#code-agent-accounts), wenn er mehrere hat, sein Modell und seine Denktiefe. **Worktree** ist anfangs eingeschaltet, damit eine Ausführung nicht anrührt, woran du im Projektordner gerade arbeitest. Bei einer bestehenden Routine wechselt der Eigentümer neben **Was diese Routine ausführt** zwischen **Chat** und **Code** und ändert diese Auswahl unter **Agent und Computer**.

Um mit einem Beispiel zu beginnen, wähle **Code** auf der Seite **Routinen** des Projekts: Eine Karte öffnet **Ohne Vorlage starten** mit ausgefüllter Anweisung, Tag und Uhrzeit, und du kannst alles ändern. **Workflows** zeigt die Workflows, die sich zu wiederholen lohnen, die des Projekts und die von minddy. Öffne einen, um seine Schritte zu lesen, und wähle dann **Als Routine einrichten**.

- **Auslöser:** Ein Coding-Agent läuft nur nach Zeitplan. Wenn du bei einer ereignisgesteuerten Routine **Code** wählst, ersetzt ihr Zeitplan diesen Auslöser.
- **Computer:** einer deiner eigenen, mit minddy oder dem Runner in Version 0.60.3 oder neuer. Ein Computer, den ein Mitglied mit dir teilt, kann deine Routinen nicht ausführen.
- **Verwendeter Workflow:** optional. Der Agent folgt dann bei jeder Ausführung [einem deiner Workflows](/docs/workflows#workflow-routine), und die Anweisung kann leer bleiben.
- **Nutzung:** Jede Ausführung nutzt dein eigenes Abo des Agenten, nicht die KI von minddy. Deshalb gibt es keine **Ausgabenobergrenze**.
- **Einrichtung:** Du nimmst sie selbst vor. Numo und MCP-Verbindungen können eine solche Routine weder erstellen noch ihre Anweisung oder ihren Auslöser ändern.

Der Agent hat Vollzugriff auf den Computer, und niemand ist da, um ihm zu antworten. Er wartet nie auf eine Erlaubnis oder eine Antwort: Er nimmt die vernünftigste Möglichkeit und sagt es am Ende. Plane nur Anweisungen, die du unbeaufsichtigt laufen lassen würdest, in einem Repository, dem du vertraust. Siehe [Einschränken, was der Agent erreichen kann](/docs/code-runner#runner-limit-access).

Eine Ausführung startet nur, wenn der Computer an ist und die Desktop-App geöffnet ist oder der Runner läuft. Sonst zeigt sie **Wartet auf den Computer** und startet, sobald der Computer wieder da ist. Wurden mehrere verpasst, läuft nur die letzte. Nach 7 Tagen, oder sofort, wenn **Verpasste Ausführung nachholen** ausgeschaltet ist, zeigt sie **Verpasst: Der Computer war aus**. Für **Jetzt ausführen** muss der Computer online sein.

Öffne eine Ausführung im Verlauf der Routine, um ihre Unterhaltung zu lesen und fortzusetzen. Nur du kannst sie öffnen, und sie erscheint weder auf der Seite **Agenten** noch im Assistenten. Andere Mitglieder sehen, wann die Routine lief und wie es ausging. Du wirst nur benachrichtigt, wenn eine Ausführung fehlschlägt: Um von den anderen zu erfahren, bitte den Agenten, einen Pull Request zu öffnen oder ein Ticket zu kommentieren.

## Ausführungen verwalten und prüfen {#runs}

Öffne die Routine, um wartende Bedingungen zu prüfen, Anweisung oder Auslöser zu ändern, zu pausieren oder Ausführungen zu lesen. Auf ihrer Seite schreibt der Eigentümer die Anweisung direkt (sie wird beim Tippen gespeichert und bleibt in deinen offenen Tabs und auf deinen Geräten gleich, auch wenn Numo sie umschreibt), klappt **Auslöser** zum Ändern auf, wählt die **Ausgabenobergrenze** und wechselt über das Statusabzeichen oben zwischen **Aktiv** und **Pausiert**. Pausieren, Löschen und Konfigurationsänderungen verwerfen wartende Einträge. Eine erneute Aktivierung wartet auf künftige Ereignisse ohne alte Eingänge zu wiederholen. Ein manueller Start funktioniert mit jedem Auslöser ohne dessen Ereignis und verbraucht ebenfalls Budget.

Klicke mit der rechten Maustaste auf eine Routine in der Liste, um ihre letzte Ausführung zu öffnen, ohne sie zuerst auszuwählen; **Letzte Ausführung öffnen** bleibt nicht verfügbar, solange die Routine noch nie gelaufen ist. Der Projekteigentümer kann im selben Menü außerdem **Jetzt ausführen**, **Pausieren** oder **Fortsetzen**, **Bearbeiten** oder **In den Papierkorb verschieben** wählen. **Fortsetzen** ist nicht verfügbar, wenn die Instanz keine Routinen planen kann. Andere Mitglieder sehen nur Einträge, die die Routine nicht verändern. Um eine Routine zu erstellen, klicke in der Seitenleiste des Projekts mit der rechten Maustaste auf **Routinen** und wähle **Neue Routine**: Die Seite öffnet sich mit dem Eingabefeld.

Halte die Umschalttaste gedrückt und klicke auf Routinen in der Liste, um mehrere auszuwählen; ein Klick auf eine leere Stelle der Liste hebt die Auswahl auf. **Aktionen** in der schwebenden Leiste oder Command+K unter macOS bzw. Strg+K auf anderen Systemen führt die ausgewählten Routinen, deren Eigentümer du bist, jetzt aus, pausiert sie, setzt sie fort oder verschiebt sie nach einer Bestätigung in den Papierkorb; Routinen aus Projekten, die dir nicht gehören, bleiben unverändert, und jede Ausführung verbraucht Nutzung. **Numo fragen** öffnet Numo mit allen ausgewählten Routinen im Kontext.

Jede Ausführung verwendet das KI-Budget des Eigentümers, standardmäßig mit einer Obergrenze von 15 % des Monatsbudgets einschließlich aller Numo-Aufrufe dieser Ausführung. Öffne ihre Konversation für Quelle und Ergebnis. Eine Ausführung läuft ohne dich und stellt nie Fragen: Steht eine Entscheidung nicht Numo zu, etwa in den Papierkorb verschieben oder mergen, überlässt sie sie dir in einer Nachricht. Schreibe Anweisungen, die nicht auf deine Antwort warten. Eine Ausführung nach Zeitplan oder über **Jetzt ausführen** kann deine [MCP-Verbindungen](/docs/numo#numo-mcp-connections) aufrufen; eine Ausführung, die ein Ereignis oder ein neuer Datenbankeintrag startet, kann das nicht, weil jede Aktion im Projekt sie auslösen kann. Lässt sich ein Schritt nicht erledigen, etwa weil eine Verbindung fehlschlägt, nennt die Ausführung die Prüfungen, die sie nicht gemacht hat, und hinterlässt dir eine Nachricht. Prüfe gespeicherte Ergebnisse, bevor du ein Limit änderst oder erneut starten. Wird das Eigentum [übertragen](/docs/projects#transfer-ownership), werden die Routinen des früheren Eigentümers im Projekt pausiert und können keine neue Arbeit starten; der neue Eigentümer erstellt die Routinen, die weiterlaufen sollen.

Eine Ausführung, die normal endet, benachrichtigt dich nicht. Findet sie etwas, um das du dich kümmern musst, hinterlässt Numo dir eine [Nachricht](/docs/notifications-and-inbox#notifications-and-inbox), die das betreffende Element öffnet. Jede Ausführung liest, was die letzten fünf Ausführungen der Routine gefunden und dir als Nachricht hinterlassen haben: Dasselbe Ergebnis erreicht dich nur einmal und erst wieder, wenn es sich ändert. Automatisch benachrichtigt wirst du, wenn eine Ausführung fehlschlägt, gestoppt wird oder ihr Budget aufbraucht, und wenn eine geplante oder durch ein Ereignis ausgelöste Ausführung nicht starten kann. Der Schalter **Routinen** in deinen [Benachrichtigungseinstellungen](/docs/notifications-and-inbox#notification-preferences) steuert diese Benachrichtigungen, **Nachrichten von Numo** die Nachrichten.

Ein geplanter Termin startet nur, solange der Scheduler der Instanz läuft. War die Instanz zur geplanten Zeit gestoppt oder schlief der Computer einer lokalen Instanz, läuft der Termin einmal, sobald die Instanz zurück ist, und seine Ausführung zeigt **Verspätet ausgeführt: Die Instanz lief zur geplanten Zeit nicht**. Mehrere verpasste Termine ergeben eine verspätete Ausführung, nicht eine pro Termin. Auf einer Instanz, die auf deinem eigenen Computer läuft, weisen die Zeitplanfelder einer Routine darauf hin.

Projektautomatisierungen aus früheren Versionen laufen nicht mehr und werden nicht in Routinen umgewandelt. Im [Übergangsleitfaden](/docs/automation-settings) liest du, wie du einen Workflow als Routine neu erstellst.

Das Limit gilt bei verfügbarem enthaltenem Monatsbudget; ein unbeschränkter Modus mit persönlichem Schlüssel erhält kein künstliches Monatsbudget. Eine selbstgehostete Instanz hat kein enthaltenes Budget, daher zeigen ihre Routinen keine **Ausgabenobergrenze**.
