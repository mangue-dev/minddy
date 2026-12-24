---
{
  "id": "views",
  "locale": "de",
  "title": "Ansichten und Filter",
  "shareHighlights": [
    {
      "text": "Filter",
      "tone": "lavender",
      "icon": "filter"
    }
  ],
  "summary": "Speichere eine gefilterte Ansicht deiner zugänglichen minddy-Tickets, teile eine Projektansicht per schreibgeschütztem öffentlichem Link und widerrufe ihn bei Bedarf.",
  "topic": "Arbeit planen und finden",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W13",
    "W14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 16,
  "sourceRevision": 15,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-07",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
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
      "components/board-toolbar.tsx",
      "components/sidebar-filter-field.tsx",
      "app/api/views/[id]/share/route.ts",
      "app/share/[token]/page.tsx",
      "content/knowledge/feedback.md",
      "lib/server/view-shares.ts",
      "lib/server/view-share-board.ts",
      "components/share-board-shell.tsx",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/view-share-flow.tsx",
      "components/settings/project-shares-section.tsx",
      "components/filter-menu.tsx",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx"
    ]
  },
  "review": {
    "revision": 16,
    "fact": "agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1089: Share view left the active view's menu on a project board; the share procedure and the revocation step now go through the header's Share panel, in the tab named after the view, or through a right-click on a view's tab; written from the implementing agent's change description and the source files components/board-toolbar.tsx, components/project-share-panel.tsx and components/project-share-button.tsx; labels checked against messages/de.json; not exercised by this reviewer; figures not recaptured, share-a-view-steps still shows the unchanged first step of the wizard); agent:claude-code (MIN-1060 read-only scope: the share procedure, the visitor paragraph, the revocation step and the share figure; checked against components/view-share-flow.tsx (creation steps, link settings, Stop sharing), components/settings/project-shares-section.tsx (Edit on a view), lib/server/view-share-board.ts (issues kept by the view filters, never triage, assignee and author served, plan and internal fields withheld, the closed list of activity events) and components/share-board-shell.tsx (15-second refresh); exercised by this agent on a local candidate against the preview database, signed in for the share flow and signed out for the link; labels checked against the catalog; figure share-a-view-steps recaptured with captures/shots/documentation-work); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the Include on the collaboration board paragraph checked against components/view-share-flow.tsx, components/share-board-switch.tsx and messages/*.json; the view switch itself was not exercised in a browser, the resulting board tab was; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1089 share path and revocation sentences, translated from the English revision 15 with catalog UI labels, in the locale's register and glossary; reviewed sentence by sentence against the English; agent review, not human acceptance); agent:claude-code (de MIN-1060 share procedure, visitor paragraph, revocation step, figure alt and caption; self-reviewed key by key against the English source and the catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: de changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "navigation",
    "pages",
    "permissions-and-public-links"
  ],
  "aliases": [
    "views-and-filters",
    "share-a-view"
  ],
  "tags": [
    "Eine Ansicht deiner Arbeit speichern",
    "Eine schreibgeschützte Ansicht teilen und widerrufen"
  ],
  "figures": [
    {
      "id": "views-and-filters-steps",
      "kind": "screenshot",
      "src": "/documentation/de/work-view-filters.webp",
      "alt": "Menü Filter mit Suchfeld, Mit Numo erstellen, den Untermenüs der Eigenschaften und Reihenfolge.",
      "caption": "Suche einen Filterwert, öffne das Untermenü einer Eigenschaft oder wähle eine Reihenfolge. Mit „Mit Numo erstellen“ beschreibst du stattdessen die gewünschten Filter.",
      "revision": 16,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        323,
        448
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "share-a-view-steps",
      "kind": "screenshot",
      "src": "/documentation/de/work-share-view.webp",
      "alt": "Erster Schritt beim Teilen einer Ansicht: die Wahl zwischen Passwort und Jeder mit dem Link.",
      "caption": "Das Teilen einer Ansicht beginnt mit der Wahl, wer den Link öffnen kann. Geteilte Ansichten sind immer schreibgeschützt.",
      "revision": 16,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1156,
        1048
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "views-and-filters-steps",
    "share-a-view-steps"
  ]
}
---

Eine Ansicht speichert Filter und Darstellung von Tickets, ohne diese zu kopieren oder zu ändern. Richte zuerst die Ansicht für deine Arbeit ein. Das Teilen einer geeigneten Projektansicht ist ein separater Schritt und gibt Besuchern nur lesenden Zugriff auf die veröffentlichten Inhalte. Das Board **Meine Tickets** lässt sich nicht teilen.

## Eine Ansicht deiner Arbeit speichern {#views-and-filters}

Beginne in einem Projektboard. Wähle die benötigte Arbeit mit Filtern, Sortierung und Darstellungsfunktionen aus. Prüfe vor dem Speichern den Umfang: Eine persönliche Ansicht und eine Projektansicht haben nicht dieselbe Zugriffsgrenze. **Meine Tickets**, das Board mit deinen Tickets aus allen Projekten, hat nur eine Ansicht: Ändere dort die Filter und wähle **Speichern**, um sie zu behalten. Neue Ansichten erstellst du im Board eines Projekts.

Filtere nach unterstützten Eigenschaften wie Status, zuständiger Person, Priorität, Kategorien oder Ziel. Sortiere die Ergebnisse so, dass die nächste Aktion klar wird. Im Kanban bleiben Tickets nach Status gruppiert; eine geänderte Ansicht bearbeitet weder Status noch Zuweisung. Ohne eigenen Statusfilter zeigt ein Board nur **Backlog**, **Zu erledigen**, **In Bearbeitung** und **In Prüfung**. Wähle **Erledigt** oder **Abgebrochen** im Filter **Status**, um diese Spalten anzuzeigen; eine Ansicht behält den Statusfilter, den du mit ihr speicherst.

Mit der Sortierung **Manuell** ziehst du eine Karte innerhalb ihrer Spalte an einen anderen Platz. Mit der Tastatur fokussierst du die Karte und drückst Umschalt+F10, oder du klickst sie mit der rechten Maustaste an: **Neu anordnen** bietet **Nach oben**, **Nach unten** und **Ganz nach oben**. **Meine Tickets** bietet denselben Eintrag, außer im Tab **Zyklus**, dessen Reihenfolge vorgegeben ist.

Im Menü **Filter** öffnet jede Eigenschaft ein Untermenü. Tippe in das Suchfeld des Menüs, um einen Wert in einer beliebigen Eigenschaft zu finden; ein Treffer zeigt die Eigenschaft, zu der er gehört, etwa **Priorität › Hoch**. Auf einem Board, auf dem Numo verfügbar ist, steht **Mit Numo erstellen** oben im Menü und rückt ans Ende der Liste, sobald du tippst: Wähle es, um deine Eingabe an Numo zu senden, das die Filter der aktuellen Ansicht anpasst. Ohne Eingabe gewählt, öffnet es das Eingabefeld von Numo.

Speichere die Ansicht unter einem Namen, der ihren Zweck beschreibt, wähle sie erneut in der Ansichtsleiste oben auf dem Board (auf einem schmalen Bildschirm in einem Menü) und prüfe ihre Filter. Bearbeite oder entferne die gespeicherte Ansicht, wenn sich ihr Zweck ändert. **Ansicht löschen** verlangt eine Bestätigung, und ein Board behält immer mindestens eine eigene Ansicht. Das Teilen ist eine gesonderte Veröffentlichung mit eigenen Berechtigungen und Widerrufsregeln.

![Menü Filter mit Suchfeld, Mit Numo erstellen, den Untermenüs der Eigenschaften und Reihenfolge.](/documentation/de/work-view-filters.webp)

### Leere oder unerwartete Ergebnisse klären {#view-recovery}

Prüfe alle Filter, das aktive Projekt und deine Mitgliedschaft, wenn erwartete Tickets fehlen. Entferne einschränkende Filter, bevor du von gelöschten Daten ausgehst. Nach der Bearbeitung kann ein Ticket berechtigterweise aus einer gefilterten Ansicht verschwinden. Suche seine Kennung oder wähle auf einem sonst ungefilterten Projektboard **Erledigt** und **Abgebrochen** im Filter **Status**, um die gespeicherten Werte zu prüfen.

Eine gespeicherte Ansicht ist keine Kopie ihrer Tickets. Das Löschen der Ansicht entfernt ihre Konfiguration; das Löschen ausgewählter Tickets verändert dagegen die zugrunde liegende Projektarbeit.

## Eine schreibgeschützte Ansicht teilen und widerrufen {#share-a-view}

Um die angezeigte Ansicht zu teilen, wähle **Teilen** in der Kopfzeile eines geeigneten Projektboards, öffne den Tab, der den Namen der Ansicht trägt, und wähle **Ansicht teilen**; [das Teilen-Panel des Projekts](/docs/projects#share-panel) beschreibt dieses Panel. Du kannst auch den Tab einer beliebigen Ansicht in der Ansichtsleiste mit der rechten Maustaste anklicken und **Ansicht teilen** wählen. Du musst Eigentümer oder Mitglied sein; Leser behalten ihre persönlichen Ansichten, können aber keine Ansichten teilen. Eine persönliche Ansicht innerhalb des Projekts kann nur ihr eigener Benutzer teilen. Das Board **Meine Tickets** lässt sich nicht teilen. Prüfe Filter und sichtbare Inhalte vor der Veröffentlichung. Wähle einen öffentlichen geheimen Link oder einen Passwortschutz, sofern angeboten. Passwörter benötigen mindestens acht Zeichen. Kopiere den erzeugten Link erst, wenn die Änderung erfolgreich gespeichert wurde. Sobald ein Link besteht, öffnet Ansicht teilen seine Einstellungen: wer ihn öffnen kann, den Link selbst und seine Besuche der letzten 30 Tage.

Öffne den Link in einer separaten Browsersitzung ohne dein Konto. Prüfe die Ticketauswahl, Felder und verknüpften Inhalte, die Besucher sehen können. Der öffentliche Link gewährt schreibgeschützten Zugriff auf die Ansicht, keine Mitgliedschaft oder Bearbeitungsrechte im Projekt.

Besucher erhalten das Board des Projekts im Lesemodus, beschränkt auf die Tickets, die die Filter der Ansicht behalten. Tickets in **Triage** erscheinen nie. Sie können ein Ticket öffnen und seine Beschreibung sowie die Eigenschaften seiner Karte lesen: Kategorien, Zielnamen, Fälligkeitstermine, Wiederholung und vorhandene Links zur entfernten Git-Plattform. Sie sehen auch, wer ein Ticket erstellt hat, wem es zugewiesen ist und seine Aktivität: wer Status, Priorität, Aufwand, Zuweisung, Kategorien, Fälligkeitstermin oder Wiederholung geändert hat und wann. Eine Änderung von Titel oder Beschreibung wird ohne den Text aufgeführt. Umsetzungspläne, Kommentare, Ressourcen, Pull Requests und E-Mail-Adressen der Mitglieder bleiben im Projekt. Ein geöffneter Link folgt dem Board: Er lädt die Tickets sowie die Spalten und die Reihenfolge der Ansicht alle 15 Sekunden neu. Ein übergeordnetes Ticket oder eine Beziehung erscheint nur, wenn beide Tickets in der Ansicht liegen. Lies die Beschreibungen der Tickets der Ansicht, bevor du sie teilst. Das Ausblenden einer Karteneigenschaft entfernt diesen Inhalt nicht aus dem Link.

![Erster Schritt beim Teilen einer Ansicht: die Wahl zwischen Passwort und Jeder mit dem Link.](/documentation/de/work-share-view.webp)

### Widerrufen und prüfen {#revoke-view}

Solange das Kollaborations-Board des Projekts aktiviert ist, gibt **Auf dem Kollaborations-Board anzeigen** dem Link einen Tab auf dem Board. Der Schalter steht im letzten Schritt des Assistenten und in den Link-Einstellungen. [Seiten, Datenbanken und Ansichten zum Kollaborations-Board hinzufügen](/docs/feedback#feedback-pages-and-views) beschreibt, was Besucher sehen.

Öffne erneut **Ansicht teilen**, über das Panel **Teilen** oder per Rechtsklick auf den Tab der Ansicht, wähle **Freigabe beenden** und bestätige. In den Projekteinstellungen listet der Tab **Teilen** alle Links des Projekts auf; das Menü einer Ansicht öffnet dort mit **Bearbeiten** dieselben Link-Einstellungen und kann den Link deaktivieren. Erneutes Teilen erzeugt einen neuen Link. Öffne den alten Link erneut anonym und prüfe, ob der Zugriff verweigert wird. Der Widerruf kann gespeicherte Kopien oder Screenshots der Besucher nicht zurückholen.

Geheime Ansichtslinks verwenden den Veröffentlichungsweg für private Links und bleiben `noindex`. Diese Indexierungsregel begrenzt die Auffindbarkeit durch Suchmaschinen, ersetzt aber kein Passwort. Halte den Link bei sensiblen Inhalten privat und verwende gegebenenfalls Passwortschutz. Verwechsle die geteilte Ansicht eines Benutzers nicht mit der indexierten offiziellen Dokumentation.

Weicht das anonyme Ergebnis von deiner Erwartung ab, prüfe die gespeicherte Ansicht und Freigabekonfiguration, bevor du den Link weitergibst. Kontrolliere den Umfang nach Änderungen an Filtern oder verknüpften Inhalten erneut.
