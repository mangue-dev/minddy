---
{
  "id": "workflows",
  "locale": "de",
  "title": "Workflows",
  "summary": "Lass deinen Code-Agenten einer Methode bis zu einem Ergebnis folgen: Workflow wählen, Ergebniskarte lesen, eigene schreiben, teilen, importieren oder nach Zeitplan ausführen.",
  "topic": "Numo und Integrationen",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 3,
  "sourceRevision": 3,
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
      "components/workflows/workflow-collection.tsx",
      "components/workflows/workflow-dialog.tsx",
      "components/workflows/result-card.tsx",
      "components/workflows/workflow-share.tsx",
      "components/workflows/import-workflow-dialog.tsx",
      "components/workflows/routine-workflow.tsx",
      "lib/workflows/result-actions.ts",
      "lib/workflows/instructions.ts",
      "lib/server/project-workflows.ts",
      "lib/server/workflow-import.ts",
      "lib/server/workflow-shares.ts",
      "lib/server/routine-workflows.ts"
    ]
  },
  "review": {
    "revision": 3,
    "fact": "agent:claude-code (MIN-1423: the Convert skills workflow, checked against lib/workflows/instructions.ts, lib/workflows/catalog.ts and lib/server/project-workflows.ts; covered by tests, a full conversion with a code agent not walked through; collection figure recaptured on 2026-12-30 from a local build against the preview demo account and inspected, result card kept; agent review, not human acceptance); agent:claude-code (MIN-1377: workflows offered on the Routines page, checked against components/routines/routines-home.tsx; covered by tests, not walked through in a browser; figures unaffected, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: new article, checked against the listed evidence and walked through on a local build against the preview database: use, result cards, creation by Claude Code, undo, share, import, revocation, routine and its new version; both figures captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (de MIN-1423 row and section self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1377 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1284 article written with the locale glossary and register, UI labels taken from messages/de.json; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "code-agent",
    "scheduled-routines",
    "repository-skills"
  ],
  "aliases": [],
  "tags": [
    "Mit dem Code-Agenten einer Methode folgen"
  ],
  "figures": [
    {
      "id": "workflows-collection",
      "kind": "screenshot",
      "src": "/documentation/de/workflows-collection.webp",
      "alt": "Workflow-Sammlung des Projekts Aurora: zuerst sein eigener Workflow, dann die zehn von minddy.",
      "caption": "Die Sammlung mit Beispieldaten.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        958
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "workflows-result",
      "kind": "screenshot",
      "src": "/documentation/de/workflows-result.webp",
      "alt": "Ergebniskarte eines Workflows: eine Einschätzung, zwei Argumente dafür, eines dagegen, ein Vorschlag und die Schaltflächen für ein Ticket oder eine Seite.",
      "caption": "Eine Ergebniskarte mit Beispieldaten.",
      "revision": 3,
      "reviewed": true,
      "capturedAt": "2026-12-27",
      "viewport": [
        948,
        435
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "workflows-collection",
    "workflows-result"
  ]
}
---

Ein Workflow ist eine Methode, der der [Code-Agent](/docs/code-agent) mit dir Schritt für Schritt bis zu einem Ergebnis folgt: einer Meinung zu einer Idee, einem Sicherheitsbericht, einem Pull Request. minddy stellt zehn bereit, und jedes Projekt kann eigene haben. Der Agent läuft wie in jeder anderen Unterhaltung, auf deinem Computer und mit deinem eigenen Abo.

## Einen Workflow verwenden {#workflows}

Öffne auf der Seite **Agenten** oben in der Seitenleiste **Workflows**, über deinen Unterhaltungen. Zuerst kommen die Workflows des Projekts, dann die von minddy. Du kannst sie nach **Nachdenken**, **Prüfen**, **Verbessern** und **Verstehen** filtern.

Eine Karte öffnet das Fenster des Workflows: seine Schritte, was du bekommst und ob er den Code ändert. Wähle **Verwenden**, um ihn an deine Nachricht anzuhängen, schreibe, was sich der Agent ansehen soll, und sende sie. Die Nachricht kann leer bleiben, wenn der Workflow genügt. In einer laufenden Unterhaltung tippst du `/` und wählst den Workflow.

minddy stellt diese Workflows bereit:

| Workflow | Was der Agent tut | Ändert den Code |
| --- | --- | --- |
| **Eine Idee hinterfragen** | Liest das Projekt, stellt bis zu drei Fragen, vertritt die Gegenposition und kommt zu einem Schluss: umsetzen, verkleinern oder verwerfen. | Nein |
| **Sicherheitsprüfung** | Sucht Schwachstellen, versucht jede zu widerlegen und behebt die, deren Korrektur sicher ist. | Ja |
| **Oberfläche verbessern** | Findet, was auf einem Bildschirm stört, und behebt es. | Ja |
| **Belastungsprobe** | Probiert die Fälle aus, an die niemand gedacht hat, und meldet die Fehler, die er reproduzieren konnte. | Nein |
| **Umbau erkunden** | Vergleicht mehrere Ansätze, bevor der Code angefasst wird. | Nein |
| **Das Projekt erklären** | Erklärt Neulingen, wie der Code aufgebaut ist. | Nein |
| **Langsame Stellen finden** | Misst zuerst, behebt dann, was am meisten kostet, und misst erneut. | Ja |
| **Testen, was zählt** | Ergänzt Tests für die riskantesten Teile und prüft, dass jeder einen Fehler erkennt. | Ja |
| **Texte überarbeiten** | Macht die Texte der Oberfläche klarer und kürzer, in allen Sprachen des Projekts. | Ja |
| **Skills umwandeln** | Macht aus den Skills deiner Repositorys, die du auswählst, Workflows. | Nein |

Ein Workflow, der den Code ändert, liefert seine Arbeit in einem Pull Request ab.

![Workflow-Sammlung des Projekts Aurora: zuerst sein eigener Workflow, dann die zehn von minddy.](/documentation/de/workflows-collection.webp)

## Das Ergebnis lesen {#workflow-result}

Die Unterhaltung endet mit einer Ergebniskarte: ein Satz mit dem Fazit, danach das, was es stützt, etwa Argumente, Befunde, Optionen im Vergleich oder Messwerte. Die Tickets, Seiten und Pull Requests, die der Agent erstellt oder geändert hat, stehen darin mit ihrem aktuellen Stand.

Die Schaltflächen unter der Karte hängen davon ab, was noch zu tun ist. **Ticket erstellen** und **Als Seite speichern** halten das Ergebnis im Projekt fest, **Pull Request prüfen** öffnet die vorgeschlagenen Änderungen, und **Jeden Monat wiederholen** macht aus einem Workflow, der sich zu wiederholen lohnt, eine Routine. Nach der Karte kannst du dem Agenten weiter schreiben.

![Ergebniskarte eines Workflows: eine Einschätzung, zwei Argumente dafür, eines dagegen, ein Vorschlag und die Schaltflächen für ein Ticket oder eine Seite.](/documentation/de/workflows-result.webp)

## Einen Workflow erstellen oder ändern {#create-workflow}

Eigentümer und Mitglieder des Projekts können seine Workflows schreiben; Leser können sie nur verwenden. Wähle in der Sammlung **Neuer Workflow** und beschreibe die Methode mit deinen Worten. Der Agent sieht sich das Projekt an, fragt nach, was fehlt, und speichert dann den Workflow. Ein Formular gibt es nicht. Du kannst auch in jeder Unterhaltung mit einem Agenten, der mit dem [MCP-Server von minddy](/docs/minddy-mcp) verbunden ist, nach einem Workflow fragen, ohne die Sammlung zu öffnen.

Um einen zu ändern, öffne sein Fenster, wähle im Menü **…** **Bearbeiten** und sage, was anders werden soll. Die Ergebniskarte listet auf, was der Agent hinzugefügt, geändert oder entfernt hat. **Änderungen rückgängig machen** stellt die vorherige Version wieder her, solange niemand den Workflow seitdem geändert hat. **Ausprobieren** startet eine Unterhaltung mit ihm. Von minddy bereitgestellte Workflows lassen sich nicht ändern.

Ein Workflow kann Dateien und Befehle des Projekts nennen. Schreibe keine Geheimnisse hinein: Jedes Mitglied kann ihn lesen, und er kann geteilt werden.

## Die Skills deiner Repositorys umwandeln {#convert-skills}

Wenn deine Repositorys schon [Skills](/docs/repository-skills) enthalten, verwende **Skills umwandeln**. Der Agent fragt, um welche Projekte es geht, liest ihre Skills und empfiehlt die, bei denen sich die Umwandlung lohnt. Sobald du gewählt hast, schreibt er jeden als Workflow im Projekt seines Repositorys neu. Dafür musst du Eigentümer oder Mitglied dieses Projekts sein.

Regeln, die ein Agent bei anderer Arbeit anwenden muss, etwa Code-Konventionen, bleiben besser ein Skill. Die Skills bleiben unverändert im Repository, und spätere Änderungen daran erreichen den Workflow nicht. Verwende **Skills umwandeln** erneut, um ihn zu aktualisieren.

## Einen Workflow teilen und importieren {#share-workflow}

Wähle im Fenster eines Projekt-Workflows **Teilen** und dann **Link erstellen**. Alle mit dem Link können die ganze Methode und deinen Namen ohne minddy-Konto lesen und eine Kopie zu ihrem Projekt hinzufügen. Deine Unterhaltungen, deine Ergebnisse und der Name des Projekts werden nicht angezeigt. **Link deaktivieren** schließt die Seite endgültig; bereits angelegte Kopien bleiben, wo sie sind. **Datei herunterladen** gibt dir dieselbe Methode als `SKILL.md`, das Format der [Repository-Skills](/docs/repository-skills).

Um einen zu importieren, wähle in der Sammlung **Importieren** und füge einen minddy-Link oder die Adresse einer `SKILL.md` in einem öffentlichen GitHub-Repository ein, oder ziehe die Datei hinein. Wähle das Projekt und dann **Workflow ansehen**. minddy zeigt den vollständigen Text unter **Was der Agent befolgen wird** und die darin genannten Skills, die im Repository des Projekts fehlen. Hinzugefügt wird erst etwas, wenn du bestätigst.

Ein importierter Workflow gibt einem Agenten Anweisungen, der auf deinem Computer handelt, mit den Berechtigungen, die du ihm gibst. Lies den vollständigen Text, bevor du ihn hinzufügst, und importiere nur von Personen, denen du vertraust. Die Kopie gehört zu deinem Projekt: Spätere Änderungen am Original erreichen sie nicht.

## Einem Workflow in einer Routine folgen {#workflow-routine}

Der Eigentümer eines Projekts kann einen Workflow nach Zeitplan ausführen lassen: Öffne das Menü neben **Verwenden** und wähle **Als Routine einrichten**. Der Rest wird eingerichtet wie jede [Routine, die einen Coding-Agenten ausführt](/docs/scheduled-routines#code-agent-routines). Die Workflows, die sich zu wiederholen lohnen, findest du auch auf der Seite **Routinen** des Projekts unter **Workflows**.

Während einer Ausführung ist niemand da, um zu antworten. Der Agent stellt deshalb nie Fragen: Er nimmt die vorsichtigste Möglichkeit und hält in der Karte fest, was du noch entscheiden musst.

Eine Routine behält ihre eigene Kopie eines Projekt-Workflows. Ändert jemand den Workflow, zeigt die Seite der Routine **Eine neue Version wartet auf deine Zustimmung**, und die Ausführungen nutzen weiter die Kopie, bis der Eigentümer **Prüfen** und dann **Diese Version verwenden** wählt. Von minddy bereitgestellten Workflows folgt sie immer in der aktuellen Version.

## Einen Workflow löschen {#delete-workflow}

Öffne im Fenster eines Projekt-Workflows das Menü **…** und wähle **Löschen**. Der Workflow wandert in den [Papierkorb](/docs/trash-and-recovery), und sein Link funktioniert nicht mehr. Routinen, die ihm folgen, laufen mit ihrer Kopie weiter.
