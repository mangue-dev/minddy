---
{
  "id": "trash-and-recovery",
  "locale": "de",
  "title": "Papierkorb und Wiederherstellung",
  "shareHighlights": [
    {
      "text": "Papierkorb",
      "tone": "peach",
      "icon": "trash"
    }
  ],
  "summary": "Finde gelöschte Tickets, Ziele, Seiten oder Projekte im minddy-Papierkorb, stelle sie mit ihren Abhängigkeiten wieder her und erkenne, wann eine Löschung endgültig ist.",
  "topic": "Arbeit planen und finden",
  "type": "guide",
  "audiences": [
    "member",
    "owner"
  ],
  "workflows": [
    "W19"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 12,
  "sourceRevision": 11,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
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
      "components/ui/confirm-delete-dialog.tsx",
      "lib/repeat-deletions.ts",
      "app/(app)/trash/page.tsx",
      "content/knowledge/productivity.md",
      "lib/server/trash.ts",
      "components/app-sidebar.tsx"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1284: workflows in the list of recoverable items, checked against lib/server/trash.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1266: Don't ask again for 5 minutes in the confirmation of a recoverable deletion, checked against components/ui/confirm-delete-dialog.tsx, lib/repeat-deletions.ts, its call sites and messages/en.json, with a component test; no figure shows a confirmation); agent:claude-code (December UI refinements: figure reader-trash recaptured: trash rows are gray cards without a border, shown with the seeded issue as response-only data; checked against app/(app)/trash/page.tsx; text unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; 1 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label and terminology correction: de labels aligned on the corrected catalog and the Ticket term; no behavior change, no new captures); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1266 paragraph, written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de December UI refinements text unchanged, figure labels read in the captured locale; self-reviewed; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-762 terminology edit; self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "pages",
    "accounts",
    "projects"
  ],
  "aliases": [],
  "tags": [
    "Gelöschte Arbeit wiederherstellen"
  ],
  "figures": [
    {
      "id": "trash-and-recovery-steps",
      "kind": "screenshot",
      "src": "/documentation/de/reader-trash.webp",
      "alt": "Wiederherstellbares Ticket AUR-20 im Papierkorb mit Projekt, löschender Person und verbleibender Aufbewahrungsdauer.",
      "caption": "Über die Zeilenaktionen stellst du das Ticket wieder her. Das Leeren des Papierkorbs ist ein eigener endgültiger Vorgang.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        938,
        526
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "trash-and-recovery-steps"
  ]
}
---

## Einen Eintrag finden und wiederherstellen {#trash-and-recovery}

Öffne den Papierkorb über das Kontomenü. Er enthält wiederherstellbare gelöschte Arbeit, darunter unterstützte Tickets, Ziele, Feedback, Routinen, Workflows, Projekte und Seiten. Prüfe Objekttyp, Löschzeitpunkt und angezeigte verbleibende Aufbewahrungsdauer, bevor du die Wiederherstellung wählst.

Stelle zuerst das erforderliche übergeordnete Objekt oder den Container wieder her, falls der Eintrag davon abhängt. Stelle beispielsweise eine gelöschte Datenbank vor einem separat gelöschten Eintrag wieder her. Öffne das wiederhergestellte Ziel und prüfe Inhalt und Eigenschaften. Gelöschte Einträge bleiben 30 Tage wiederherstellbar, bevor die Aufbewahrungsroutine sie endgültig entfernt. Nur der Projekteigentümer darf ein Projekt oder eine Routine wiederherstellen oder endgültig löschen. Der Eigentümer und Mitglieder können andere unterstützte Projektobjekte wiederherstellen oder entfernen, solange sie Zugriff haben. Ein Leser kann ein Projekt nicht ändern, daher erscheinen Einträge aus einem Projekt, das du nur liest, nicht in deinem Papierkorb.

Wenn du mehrere Objekte nacheinander löschst, setze in der Bestätigung das Häkchen bei **5 Minuten lang nicht mehr fragen**. In dieser Zeit, oder bis du minddy neu lädst, werden weitere Objekte derselben Art ohne Rückfrage gelöscht. Die Option gibt es für ein Ticket, ein Ziel, eine Seite, einen Datenbankeintrag und einen Feedback-Beitrag, die in den Papierkorb kommen, sowie für eine Tabellenzeile oder -spalte und eine Datenbankspalte, die du mit Rückgängig zurückholst. minddy fragt weiterhin bei einer Auswahl mehrerer Objekte, einer Seite oder einem Eintrag mit Unterseiten, der letzten Zeile oder Spalte einer Tabelle und allem, was sich nicht wiederherstellen lässt.

![Wiederherstellbares Ticket AUR-20 im Papierkorb mit Projekt, löschender Person und verbleibender Aufbewahrungsdauer.](/documentation/de/reader-trash.webp)

## Endgültiges Löschen und fehlgeschlagene Wiederherstellung {#permanent-removal}

Endgültiges Entfernen und Leeren des Papierkorbs lassen sich nicht rückgängig machen. Lies Bestätigung und Objektanzahl, bevor du fortfährst; diese Funktionen sind keine gewöhnlichen Möglichkeiten, erledigte Arbeit auszublenden. Nach Ablauf der Aufbewahrung ist ein Eintrag möglicherweise nicht mehr über die Oberfläche wiederherstellbar.

Schlägt die Wiederherstellung fehl, lies die Fehlermeldung und prüfe, ob das zugehörige Projekt oder übergeordnete Objekt existiert und du noch Zugriff hast. Lösche Objekte nicht wiederholt endgültig und lege sie nicht neu an, um einen Wiederherstellungskonflikt zu lösen. Exportiere wichtige Daten vor dem Löschen des Kontos; eine Kontolöschung hat andere Folgen als das Verschieben eines einzelnen Objekts in den wiederherstellbaren Papierkorb.
