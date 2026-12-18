---
{
  "id": "code-agent",
  "locale": "de",
  "title": "Code-Agent",
  "summary": "Führe Claude Code, Codex oder OpenCode aus der minddy-Desktop-App aus: Starte eine Unterhaltung zu einem Ticket, einem Pull Request oder einem Projekt, verfolge die Arbeit des Agenten und beantworte seine Anfragen.",
  "topic": "Numo und Integrationen",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N12",
    "N13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-18",
  "compatibility": {
    "version": "MIN-1132 (unreleased)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "desktop",
      "web",
      "mobile"
    ],
    "evidence": [
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agents-badge.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "desktop/src/code-agent/worktree.ts",
      "docs/desktop-electron.md"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet)",
    "language": "agent:claude-code (de translated from en revision 1, labels taken from messages/de.json; agent review, not human acceptance)",
    "date": "2026-12-18"
  },
  "related": [
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Einen Coding-Agenten aus der Desktop-App ausführen",
    "Eine Code-Unterhaltung verfolgen oder fortsetzen"
  ],
  "figures": [],
  "requiredFigures": []
}
---

Die minddy-Desktop-App kann den Coding-Agenten ausführen, der auf deinem Computer installiert ist, also Claude Code, Codex oder OpenCode, und seine Arbeit als Unterhaltung anzeigen. Der Agent läuft wie im Terminal, mit deinem eigenen Konto, deinen Einstellungen und deinem Abonnement. minddy zeigt, was er tut, gibt deine Nachrichten und Antworten an ihn weiter und hält die Unterhaltung bei dem Ticket oder Pull Request, um den es geht. Wenn du die Arbeit stattdessen an einen Agenten außerhalb von minddy übergeben willst, siehe [Code-Arbeit und Pull Requests](/docs/code-work#external-coding-agents).

## Den Agenten auf deinem Computer einrichten {#code-agent-setup}

Du brauchst die minddy-Desktop-App und mindestens einen der Agenten Claude Code, Codex oder OpenCode, installiert auf demselben Computer.

1. Öffne **Kontoeinstellungen → Code**. Unter **Code-Agents** zeigt jede CLI ihre Version und ob sie angemeldet ist. Klicke neben einer nicht angemeldeten CLI auf **Anmelden**: Ihre eigene Anmeldung öffnet sich in einem Terminal. Schließe sie dort ab und klicke dann auf **Erneut prüfen**. minddy sieht deine Zugangsdaten nie. Bei OpenCode öffnet **Anbieter hinzufügen** das Terminal, um einen Modellanbieter hinzuzufügen; dessen Modelle erscheinen danach in der Modellauswahl.
2. Öffne im Projekt **Projekteinstellungen → Allgemein**. Klicke unter **Dieser Computer** neben **Repository-Ordner** auf **Ordner auswählen** und wähle den Ordner, in den das Repository des Projekts geklont ist. Der Ordner muss in einem Git-Repository liegen. Sein Pfad bleibt auf diesem Computer und wird nie an minddy gesendet; jedes Mitglied wählt seinen eigenen. **Vergessen** hebt die Verknüpfung auf.

Jede Unterhaltung erhält die MCP-Tools von minddy ohne Einrichtung, damit der Agent das Ticket lesen und aktualisieren kann. Sie erscheinen unter **Kontoeinstellungen → MCP → Verbundene Apps**, je eines pro Computer und CLI, und du kannst sie dort widerrufen. Wenn der Agent minddy nicht erreicht, sagt die Unterhaltung das, und der Agent arbeitet ohne diese Tools.

## Eine Unterhaltung starten {#start-code-conversation}

- **Bei einem Ticket**: Klicke oben rechts im Ticket-Panel auf **Agent**, wähle **Agent starten** und dann die Art der Arbeit. Der Assistent öffnet sich im Modus **Code**, mit dem Prompt im Eingabefeld: Prüfe ihn und sende ihn dann ab. Arbeitet dein Agent bereits an diesem Ticket, öffnet sich stattdessen seine Unterhaltung.
- **Bei einem Pull Request**: Klicke oben in einem offenen Pull Request auf **Agent starten**. Die erste Nachricht bittet den Agenten, den Pull Request zu lesen und zu berichten, bevor er etwas ändert. Ein Pull Request aus einem Fork lässt sich nicht auschecken und zeigt eine entsprechende Meldung.
- **Aus dem Assistenten**: Öffne den Assistenten, wähle **Code** und schreibe eine Nachricht. Das Projekt steht links unter dem Eingabefeld, der Agent rechts.

Unter dem Eingabefeld öffnet die Schaltfläche des Agenten seine Optionen: **Modell und Reasoning**, die **Harness** (Claude Code, Codex oder OpenCode) und **Berechtigungen**. **Erst fragen** fragt vor allem nach, was über das Lesen hinausgeht, **Auto** führt Routineaktionen aus und fragt bei riskanten nach, und **Vollzugriff** führt alles ohne Nachfrage aus. Solange du nichts wählst, nutzt der Agent deine eigenen Einstellungen. **Schnellmodus** erscheint bei Modellen, die ihn anbieten. Modell, Reasoning und Berechtigungen kannst du während einer Unterhaltung ändern; sie gelten ab der nächsten Nachricht. Die Harness steht fest, sobald die Unterhaltung begonnen hat. Deine Auswahl bleibt für die nächste Unterhaltung erhalten, auf diesem Computer und auf den anderen, an denen du dich anmeldest.

### Wo der Agent arbeitet {#code-agent-worktrees}

Vor der ersten Nachricht legt minddy im Repository-Ordner einen Git-Worktree an, unter `.minddy/worktrees/`, das Git ignoriert. Ein Ticket erhält einen Worktree auf einem nach ihm benannten Branch, etwa `min-42-login`, den alle seine Unterhaltungen und die seiner Pull Requests teilen. Ein Pull Request ohne Ticket erhält einen auf seinem Head-Branch, und eine Unterhaltung aus dem Assistenten bekommt einen eigenen Branch. Danach entscheidet der Agent, was er mit Git macht; minddy committet und pusht nicht.

## Den Agenten verfolgen und steuern {#follow-code-turn}

Die Unterhaltung zeigt den Text des Agenten und jede Aktion als Zeile, die etwa mit **ausgeführt**, **bearbeitet** oder, bei einem Tool auf einem Server, mit **aufgerufen** endet; die Ausgabe eines Befehls ist darunter eingeklappt. Ein Sub-Agent erscheint als Block mit eigenen Aktionen. Führt der Agent eine Aufgabenliste, bleibt **Aufgaben des Agenten** mit dem Fortschritt über dem Eingabefeld stehen. Ein Prozentwert unter dem Eingabefeld zeigt, wie voll der Kontext des Agenten ist; fasst der Agent seine Unterhaltung zusammen, um Kontext freizugeben, weist eine Zeile darauf hin. Nach einem Durchgang erscheinen unter seiner Antwort die Dateien, die er angelegt, bearbeitet oder gelöscht hat; klicke auf eine, um ihren Diff zu sehen.

Mit **Stopp** unterbrichst du einen Durchgang. Während der Agent arbeitet, kannst du weiter schreiben: **Senden, wenn der Agent fertig ist** stellt die Nachricht in die Warteschlange (**Wartet**, mit **Aus der Warteschlange entfernen**), und die Senden-Schaltfläche fügt sie entweder dem laufenden Durchgang hinzu (**Jetzt senden**) oder stoppt ihn zuerst, wenn der Agent das nicht annimmt (**Agent stoppen und senden**). Tippe `/`, um die eigenen Befehle des Agenten aufzulisten. Du kannst einer Nachricht Dateien anhängen; der Agent erhält sie mit ihr.

Ist das Fenster nicht im Vordergrund, sagt dir eine Systembenachrichtigung, dass der Agent fertig ist, mit einem Fehler angehalten hat oder auf dich wartet.

### Fragen und Berechtigungsanfragen beantworten {#code-agent-approvals}

Stellt der Agent eine Frage oder braucht er die Erlaubnis, ein Tool zu verwenden, ersetzt eine Karte das Eingabefeld. Beantworte die Frage oder wähle **Erlauben** oder **Ablehnen**. Eine Anfrage, auf die der Agent nach einer Unterbrechung nicht mehr wartet, wird als abgelaufen angezeigt.

## Pull Requests {#code-agent-pull-requests}

Bitte den Agenten, zu committen, zu pushen und einen Pull Request zu öffnen, wenn du so weit bist; minddy nimmt ihm das nicht ab. Sobald die Forge den Pull Request meldet, findet minddy ihn über den Branch der Unterhaltung, zeigt ihn in der Unterhaltung an und verknüpft ihn mit dem Ticket, wie bei jedem nach einem Ticket benannten Branch. Prüfe und merge ihn wie unter [Einen verknüpften Pull Request prüfen](/docs/code-work#review-pull-requests) beschrieben.

## Auf einem anderen Gerät lesen oder fortsetzen {#code-agent-other-devices}

Jedes Mitglied des Projekts kann eine Unterhaltung live mitlesen, mit der Person, die sie gestartet hat, sowie dem Agenten, dem Modell und den Berechtigungen, die sie nutzt. Die Unterhaltungen eines Tickets und die seiner Pull Requests stehen im Tab **Code** des Ticket-Panels. Auf einem Board zeigt eine Karte den Avatar jedes Mitglieds, dessen Agent daran arbeitet, und ihr Tooltip sagt, ob dieser Agent arbeitet oder auf eine Antwort wartet. Nur wer eine Unterhaltung gestartet hat, kann darin schreiben; alle anderen sehen eine Zeile, die das sagt.

Eine Unterhaltung läuft auf dem Computer, der sie gestartet hat. Solange die Desktop-App auf diesem Computer geöffnet ist, kannst du sie im Web oder auf deinem Smartphone fortsetzen: Nachrichten senden, einen Durchgang stoppen und Anfragen beantworten. Ist dieser Computer offline, ist die Unterhaltung anderswo nur lesbar. Neue Unterhaltungen starten nur in der Desktop-App.

## Worktrees aufräumen {#code-agent-worktree-cleanup}

minddy entfernt einen Worktree von selbst, sobald seine Pull Requests gemergt oder geschlossen sind, sein Ticket geschlossen ist oder er 30 Tage lang nicht genutzt wurde. Worktrees mit nicht committeten Änderungen oder in denen ein Agent arbeitet, bleiben erhalten, und der Branch bleibt immer bestehen. **Kontoeinstellungen → Code → Worktrees** listet sie mit dem Speicherplatz auf, den sie belegen: **Jetzt aufräumen** startet die Bereinigung sofort, und die Schaltfläche zum Entfernen löscht einen einzelnen nach einer Bestätigung. Die nächste Nachricht in seiner Unterhaltung legt den Worktree wieder an.

**Nutzung & Abrechnung** zeigt unter **Coding-Agenten** die Plannutzung, die jeder angemeldete Agent meldet, wenn du auf **Nutzung der Coding-Agenten anzeigen** klickst. Die Arbeit des Agenten zählt gegen seinen eigenen Plan, nicht gegen das KI-Kontingent von minddy.

## Wenn der Agent nicht startet {#code-agent-troubleshooting}

- Der Agent ist auf diesem Computer nicht installiert oder nicht angemeldet: Öffne **Kontoeinstellungen → Code**, installiere ihn oder melde dich an und klicke dann auf **Erneut prüfen**.
- **Kein Repository-Ordner für dieses Projekt auf diesem Computer**: Wähle den Ordner unter **Projekteinstellungen → Allgemein → Dieser Computer**.
- **Der Worktree konnte nicht vorbereitet werden.**: Danach folgt die Meldung von Git. Prüfe den Repository-Ordner und sende die Nachricht erneut.
- Die vorherige Sitzung konnte nicht fortgesetzt werden: Die frühere Sitzung des Agenten existiert nicht mehr, deshalb geht die Unterhaltung in einer neuen weiter, ohne den früheren Kontext.
- Der Agent bietet das Modell der Unterhaltung nicht mehr an: Wähle ein anderes.
