---
{
  "id": "first-project",
  "locale": "de",
  "title": "Erste Schritte",
  "shareHighlights": [
    {
      "text": "Erste Schritte",
      "tone": "peach",
      "icon": "rocket"
    }
  ],
  "summary": "Starte mit minddy: Erstelle ein Projekt oder tritt einem bei, erfasse ein erstes Ticket, schließe es nach Prüfung des Ergebnisses ab und löse unerwartete Ergebnisse.",
  "topic": "Erste Schritte",
  "type": "tutorial",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S01"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 21,
  "sourceRevision": 20,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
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
      "content/knowledge/core-tracker.md",
      "components/home/home-newcomer.tsx",
      "app/(app)/home/page.tsx",
      "components/create-project-wizard.tsx",
      "lib/project-draft.ts",
      "lib/project-key.ts",
      "components/create-issue-dialog.tsx",
      "components/creation-properties.tsx",
      "lib/smart-fill.ts",
      "components/first-run/first-run-gate.tsx",
      "components/first-run/onboarding-screen.tsx",
      "lib/use-onboarding.ts",
      "components/wizard/wizard-dialog.tsx",
      "components/import/import-guide.tsx",
      "lib/import-guides.ts",
      "lib/project-seed-handoff.ts",
      "components/first-run/two-factor-step.tsx",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts",
      "components/project-icon-picker.tsx"
    ]
  },
  "review": {
    "revision": 21,
    "fact": "agent:claude-code (MIN-1354: Home's own button creates the first project; checked against components/home/home-newcomer.tsx; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1297: the Project icon step offers a generated icon, the icon of a website and an upload, checked against components/project-icon-picker.tsx and components/create-project-wizard.tsx; no figure affected); agent:claude-code (MIN-1250: the creation form shows set properties as pills, with an Add property menu and a Smart Fill switch; checked against components/creation-properties.tsx, components/create-issue-dialog.tsx, lib/creation-properties.ts and messages/de.json, and in a browser on desktop and phone sizes); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/create-project-wizard.tsx and messages/de.json); agent:claude-code (MIN-1223: an administrator's getting-started steps start with the two-factor step when it is off, checked against lib/onboarding.ts and messages/*.json and in a browser on a self-hosted development server; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 first-run profile page and phone getting-started tour before Home: checked against components/first-run/first-run-gate.tsx, components/first-run/onboarding-screen.tsx and lib/first-run.ts; no browser walkthrough; existing figure kept); agent:claude-code (MIN-907 tour follow-up: skip confirmation, final screen with confetti, Home after the tour and the issue step completed on creation, checked against components/first-run/onboarding-screen.tsx, lib/use-onboarding.ts and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-907 project wizard: the origin question, the brief step and the name suggestion are gone; the wizard opens on the name and key, with I want to join a project between Continue and Back; steps in order name, icon, repository, Invite your team, Bring your issues over, Finishing touches; Back is a full button from the second step; the import step offers a tool list, a folded How to export from section and Choose the CSV file, and the import dialog opens on the new project; checked against components/create-project-wizard.tsx, lib/project-draft.ts PROJECT_WIZARD_STEPS, components/wizard/wizard-dialog.tsx, components/import/import-guide.tsx, lib/project-seed-handoff.ts, app/(app)/projects/[id]/page.tsx and messages/*.json; no browser walkthrough; the existing figure shows an issue, not the wizard, and was kept); agent:claude-code (MIN-964 tour on every platform: the new-account paragraph no longer limits the getting-started steps to a phone, and components/sidebar-onboarding.tsx left the evidence; checked against components/first-run/first-run-gate.tsx and components/first-run/onboarding-screen.tsx; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1167: an administrator's getting-started steps on a self-hosted instance start with Set up your instance, checked against lib/onboarding.ts, components/first-run/onboarding-screen.tsx and messages/*.json; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1250 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1223 getting-started sentence translated from en with catalog UI labels from messages/de.json, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1105 passages translated from en with catalog UI labels from messages/de.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (de changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 new-account paragraph, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 tour follow-up skip sentence with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 wizard steps, join sentence and import paragraph rewritten, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-964 changed passages on the tour on every platform, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1167 instance setup sentence translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "accounts",
    "projects",
    "issues",
    "glossary-and-data-model"
  ],
  "aliases": [
    "core-tracker"
  ],
  "tags": [
    "Dein erstes Ticket abschließen"
  ],
  "figures": [
    {
      "id": "first-project-steps",
      "kind": "screenshot",
      "src": "/documentation/de/reader-first-project.webp",
      "alt": "Ticket AUR-3 in Bearbeitung mit Beschreibung, zugewiesener Person, Aufwand und Kategorie.",
      "caption": "Das Ticket zeigt Kennung, Status und Eigenschaften. Setze es erst auf erledigt, wenn das erwartete Ergebnis geprüft ist.",
      "revision": 21,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        508,
        1096
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "first-project-steps"
  ]
}
---

## Vom Projekt zum abgeschlossenen Ticket {#first-project}

Verwende ein Konto auf der vorgesehenen Instanz. In diesem Beispiel erstellst du ein Demonstrationsprojekt für eine Website und ein Ticket zur Prüfung ihres Kontaktlinks. Der Ablauf funktioniert in Cloud und auf einer eingerichteten selbst gehosteten Instanz; KI ist dafür nicht erforderlich.

Hat dein Team bereits ein Projekt, bitte jemanden darin um den Einladungslink oder gib ihm deine Konto-E-Mail und nimm die Einladung im Posteingang an, statt ein zweites Projekt zu erstellen. Im ersten Schritt des Assistenten erklärt **Ich möchte einem Projekt beitreten**, wie der Beitritt funktioniert.

Ein neues Konto fragt zuerst auf **Wie sollen wir dich nennen?** nach deinem Namen und Bild. Danach folgen die ersten Schritte, eine Seite nach der anderen: Erstelle das Projekt im ersten Schritt oder wähle **Onboarding überspringen**, bestätige und folge diesem Beispiel ab der Startseite. Siehe [Ein Konto erstellen und anmelden](/de/dokumentation/accounts#account-access). Auf einer selbst gehosteten Instanz beginnen die ersten Schritte eines Administrators mit **Aktiviere die Zwei-Faktor-Authentifizierung**, falls sie nicht aktiv ist, und danach **Richte deine Instanz ein** ([die Instanz einrichten](/de/dokumentation/instance-administration#instance-setup)).

1. Öffne nach der Anmeldung die Startseite und wähle **Projekt erstellen** oder, wenn du schon eines hast, **Neues Projekt** in der Navigation. Der Assistent beginnt mit **Wie heißt dein Projekt?**: Gib einen Namen und einen Schlüssel aus zwei bis fünf Buchstaben ein und wähle **Weiter**.
2. Lass auf **Projektsymbol** das generierte Symbol stehen und wähle **Weiter**. Du kannst auch das Symbol deiner Website verwenden, das **Weiter** von der eingegebenen Adresse importiert, oder ein Bild hochladen. Wähle auf **Ein Repository verknüpfen** für dieses manuelle Beispiel **Überspringen**. Ab dem zweiten Schritt führt **Zurück** unter **Weiter** zum vorherigen Schritt.
3. Wähle auf **Tickets übernehmen** die Option **Überspringen**: Dieses Beispiel beginnt ohne Tickets. Wie du stattdessen aus einem anderen Tool startest, beschreibt der Absatz nach diesen Schritten.
4. Prüfe auf **Der letzte Schliff** die Option **Tickets automatisch zuweisen**. Wähle **Fertigstellen**, warte auf die Erstellung und öffne das neue Projekt. Um mit anderen zu arbeiten, lade sie danach über **Teilen** in der Kopfzeile des Projekts ein ([Personen einladen](/docs/projects#project-members)).
5. Öffne das Projekt und erstelle ein Ticket. Gib ihm einen konkreten Titel, etwa „Kontaktlink der Website prüfen“. Beschreibe die Seite, das erwartete Ziel und die Prüfung des Ergebnisses. Wenn der Schalter Smart Fill angezeigt wird und eingeschaltet ist, schalte ihn für dieses manuelle Beispiel vor der Erstellung aus. Er steuert das Ausfüllen dieses Tickets und ändert weder die automatische Zuweisung des Projekts noch seine Routinen.
6. Wähle eine zuständige Person, Priorität und Aufwand, wenn diese Angaben bei der Planung helfen. Bestätige die Erstellung, öffne das entstandene Ticket und prüfe Projekt und Kennung.
7. Wähle den Status „In Bearbeitung“, wenn die Arbeit beginnt. Prüfe den Link und halte das Ergebnis in einem Kommentar fest. Verwende „In Prüfung“, wenn jemand das Ergebnis noch prüfen muss.
8. Wähle „Erledigt“, sobald das erwartete Ergebnis überprüft ist. Boards blenden die Spalte **Erledigt** standardmäßig aus: Wähle **Erledigt** im Filter **Status** des Boards oder suche die Kennung des Tickets, um die Änderung zu bestätigen.

Um Tickets aus einem anderen Tool zu übernehmen, wähle dieses Tool in der Liste auf **Tickets übernehmen**: Linear, Jira, Notion, GitHub, Trello oder minddy. **So exportierst du aus …** klappt die Exportschritte des gewählten Tools auf. Exportiere dort die CSV-Datei und wähle dann **CSV-Datei auswählen**. Die gewählte Datei erscheint mit einer Schaltfläche zum Entfernen. Importiert wird sie, sobald das Projekt existiert: Das Projekt öffnet sich mit einem Importdialog, der die Datei enthält. Dort ordnest du die Spalten zu und bestätigst den Import. Ein gespeicherter Entwurf des Assistenten behält die Datei nicht; setzt du die Erstellung später fort, wähle sie erneut aus.

![Ticket AUR-3 in Bearbeitung mit Beschreibung, zugewiesener Person, Aufwand und Kategorie.](/documentation/de/reader-first-project.webp)

## Unerwartete Ergebnisse klären {#first-use-recovery}

Eine Einladung gilt für ein bestimmtes Konto und eine bestimmte Instanz. Fehlt sie, prüfe die E-Mail-Adresse, die du angegeben hast, und öffne den Posteingang auf derselben Instanz. Der Name eines Projekts allein berechtigt dich nicht zum Beitritt; ein Einladungslink funktioniert nur, solange ihn niemand zurückgesetzt hat. Verschwindet ein Ticket nach einem Statuswechsel aus dem aktuellen Board, entferne Ansichtsfilter oder suche nach seiner Kennung, bevor du eine weitere Kopie erstellst. Erledigte und abgebrochene Tickets verlassen das Board standardmäßig; wähle **Erledigt** oder **Abgebrochen** im Filter **Status**, um sie anzuzeigen.

Öffne auf dem Smartphone das Navigationsmenü, wähle das Projekt und verwende dessen Ticket-Steuerelemente. Status- und Eigenschaftsauswahl ermöglichen denselben Ablauf ohne Desktop-Tastenkürzel. Speichere projektspezifische Entscheidungen auf einer Seite und verknüpfe sie mit dem Ticket, wenn die Aufgabe dauerhaft verfügbaren Kontext braucht.
