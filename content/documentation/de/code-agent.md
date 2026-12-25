---
{
  "id": "code-agent",
  "locale": "de",
  "title": "Code-Agent",
  "shareHighlights": [
    {
      "text": "Agent",
      "tone": "peach",
      "icon": "agent"
    }
  ],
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
  "revision": 22,
  "sourceRevision": 22,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-25",
  "compatibility": {
    "version": "0.60.1 (release review)",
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
      "lib/code-agent/engine/repo-trust.ts",
      "lib/code-agent/approval-summary.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "components/code-agent/agents-page.tsx",
      "components/code-agent/agents-session-list.tsx",
      "components/code-agent/code-session-actions.tsx",
      "components/code-agent/code-start-intro.tsx",
      "components/code-agent/code-chat.tsx",
      "components/code-agent/code-new-session.tsx",
      "components/code-agent/code-no-machine.tsx",
      "lib/code-agent/use-code-machine-choice.ts",
      "components/code-agent/code-model-picker.tsx",
      "components/code-agent/code-approval-card.tsx",
      "components/code-agent/code-file-changes.tsx",
      "components/code-agent/code-next-replies.tsx",
      "lib/code-agent/next-replies.ts",
      "components/code-agent/code-todo-list.tsx",
      "components/code-agent/code-context-meter.tsx",
      "components/code-agent/issue-code-sessions.tsx",
      "components/code-agent/code-sessions-pane.tsx",
      "components/code-agent/running-agent-pill.tsx",
      "components/code-agent/code-session-keeper.tsx",
      "lib/code-agent/code-activity.ts",
      "components/agent/use-issue-build.tsx",
      "components/settings/account-desktop-section.tsx",
      "lib/settings-sections.ts",
      "lib/code-agent/worktree-cleanup.ts",
      "lib/code-agent/remote.ts",
      "lib/code-agent/live-text.ts",
      "lib/code-agent/engine/worktree.ts",
      "lib/code-agent/engine/own-folder.ts",
      "components/settings/account-code-machines-section.tsx",
      "components/code-agent/add-machine-wizard.tsx",
      "components/code-agent/code-place-picker.tsx",
      "components/code-agent/code-folder-browser.tsx",
      "lib/code-agent/engine/folders.ts",
      "lib/code-agent/runner-install.ts",
      "lib/code-agent/runner-scripts.ts",
      "runner/src/main.ts",
      "runner/src/repos.ts",
      "runner/src/service.ts",
      "components/code-agent/code-machine-share.tsx",
      "lib/code-agent/use-code-machines.ts",
      "lib/server/code-sessions/sharing.ts",
      "runner/src/loop.ts",
      "docs/desktop-electron.md",
      "components/code-agent/wizard-code-folders.tsx",
      "components/create-project-wizard.tsx",
      "components/agent/use-code-agent-launcher.ts",
      "components/agent/use-scratchpad-build.tsx",
      "components/pages/page-task-surface.tsx",
      "lib/code-agent/page-context.ts",
      "lib/code-agent/code-draft.ts",
      "lib/use-my-code-sessions.ts",
      "components/agent/build-actions.tsx",
      "components/code-agent/code-pull-request-button.tsx",
      "components/code-agent/code-pull-requests-button.tsx",
      "components/code-agent/code-pull-request-options.tsx",
      "lib/server/code-sessions/auto-fix.ts"
    ]
  },
  "review": {
    "revision": 22,
    "fact": "agent:claude-code (MIN-1307: #agents-page, #code-agent-pull-requests and #code-agent-auto-fix, several pull requests in one conversation, how they are found, their order and each one's own options; checked against lib/code-agent/worked-branches.ts, lib/server/code-sessions/repository.ts, components/code-agent/code-pull-requests-button.tsx and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1308: #code-agent-without-folder, #start-code-conversation, #code-agent-share, #agents-page and #code-agent-troubleshooting, a conversation without the project's folder or without a project; checked against lib/code-agent/engine/own-folder.ts, components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, app/api/code-sessions/mcp-token/route.ts and the locale's catalog; covered by unit and route tests; no figure); agent:claude-code (MIN-1302: #follow-code-turn, the replies the agent suggests after its last message, how one is sent and who sees them; checked against lib/code-agent/next-replies.ts, components/code-agent/code-next-replies.tsx and components/code-agent/code-chat.tsx; covered by unit tests; no figure); agent:claude-code (MIN-1300: #agents-page, unread conversations under the waiting group, the blue dot, and the shimmer and dot of the Agents icon; checked against lib/code-agent/code-activity.ts, lib/code-agent/session-groups.ts, components/code-agent/code-session-row.tsx and components/app-rail.tsx and the locale's catalog; the article has no figure); agent:claude-code (MIN-1291: #code-agent-setup, #start-code-conversation, #code-agent-worktrees and #code-agent-troubleshooting, the project's folder can be any folder, in git or not, and what a folder without git changes; checked against lib/code-agent/engine/repo-store.ts, lib/code-agent/engine/worktree.ts, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (UI & UX refinements: what the changed files, a message sent mid-turn, the CI icon of the pull request and the worktree icon show; checked against components/code-agent/code-file-changes.tsx, components/code-agent/code-chat.tsx, components/code-agent/code-pull-request-button.tsx and components/code-agent/code-place-picker.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1290: #start-code-conversation says what the context pills of a new conversation send to the agent, how to leave one out and where they stay; checked against lib/code-agent/page-context.ts, components/code-agent/code-new-session.tsx, components/assistant/assistant-context-bar.tsx and the locale's catalog; covered by unit tests; no figure); agent:claude-code (MIN-1299: #code-agent-setup, the desktop app no longer asks about a repository's own agent settings, which load as in a terminal, and a runner still leaves them out; checked against lib/code-agent/engine/repo-trust.ts, desktop/src/main.ts and runner/src/engine.ts; no figure shows it); agent:claude-code (MIN-1275: #code-agent-setup says what the app does with a repository's own agent settings, that folders belong to their server and that a server over plain HTTP on the network runs no agent; #code-agent-runner and #code-agent-share say what removing and sharing a computer end and limit; #code-agent-approvals, #code-agent-auto-fix and #code-agent-worktree-cleanup each gain a sentence; checked against lib/code-agent/engine/repo-trust.ts, lib/desktop/ipc-main.ts, lib/server/code-sessions/sharing.ts, lib/code-agent/approval-summary.ts and lib/code-agent/engine/worktree.ts; no figure); agent:claude-code (December UI refinements: #agents-page says how to pin a conversation, checked against components/code-agent/code-session-actions.tsx, components/code-agent/agents-session-list.tsx and the locale's catalog; the section with the coding agents of the other computers is removed from Usage & billing; checked against app/(app)/billing/page.tsx and components/billing/code-cli-usage.tsx; no figure shows it); agent:claude-code (MIN-1253: #code-agent-other-devices, Numo and minddy MCP read the conversations, checked against lib/server/assistant/tools/agent-conversations.ts and lib/server/mcp/agent-conversation-tools.ts; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1252: #code-agent-auto-fix added for the pull request's **Auto-merge** and **Auto-fix** options, linked from #agents-page; checked against components/code-agent/code-pull-request-button.tsx, lib/server/code-sessions/auto-fix.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page adds **Group by** with date and project, kept on the account, and the six conversations a group shows before the rest; checked against components/code-agent/agents-page.tsx, lib/code-agent/session-groups.ts and the locale's catalog); agent:claude-code (MIN-1234: #agents-page added for the Agents page, with its groups, filter, conversation menu and shortcut, and its entry in #start-code-conversation; #code-agent-setup and #code-agent-share say that a folder's full path shows on hover, for the members a computer is shared with too; #start-code-conversation says the model list has no default entry; #follow-code-turn shows the context as a bar; checked against components/code-agent/code-context-meter.tsx, lib/code-agent/model-options.ts, components/code-agent/code-model-picker.tsx, components/code-agent/code-folder-name.tsx, lib/server/code-sessions/remote.ts, components/code-agent/agents-page.tsx, components/code-agent/agents-session-list.tsx, components/code-agent/code-session-actions.tsx, components/code-agent/code-start-intro.tsx, lib/keyboard/shortcuts.ts and messages/de.json; walked through in the browser on the preview database with simulated computers; no figure); agent:claude-code (MIN-1233: the agent works in the repository folder unless **Worktree** is on: #code-agent-worktrees rewritten, with the matching sentences of #code-agent-share, #start-code-conversation and the pull request section; checked against components/code-agent/code-place-picker.tsx, components/code-agent/code-new-session.tsx, lib/code-agent/cli-preference.ts, lib/code-agent/engine/worktree.ts, lib/code-agent/engine/session-manager.ts, lib/code-agent/agent-context.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (UI refinements branch: de text updated from the English revision 7, same changed passages and sources; labels checked against messages/de.json; facts as reviewed in en); agent:claude-code (MIN-1215: #code-agent-share added for sharing a computer you added with the members who can edit chosen projects (menu item, the wizard's last step, desktop apps and old runners excluded, several conversations at once), what those members can and cannot do there, the agent reaching minddy with the member's own access in that project only and none of the computer's own MCP servers or connectors, OpenCode refusing those conversations, and unsharing; #start-code-conversation lists the computers shared with the project, #code-agent-other-devices points to it, and #code-agent-troubleshooting gains the unshared line; checked against components/code-agent/code-machine-share.tsx, components/code-agent/add-machine-wizard.tsx, components/settings/account-code-machines-section.tsx, components/code-agent/code-place-picker.tsx, lib/code-agent/use-code-machines.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts, app/api/code-sessions/mcp-token/route.ts, lib/server/mcp/tool-capabilities.ts, lib/code-agent/claude-protocol.ts, lib/code-agent/engine/opencode.ts, runner/src/loop.ts, runner/src/engine.ts and messages/en.json; covered by unit and route tests; not checked with a real shared runner; no figure); agent:claude-code (MIN-1216: the board sentence of #code-agent-other-devices now describes the pill that replaces the card's plan, pull request and new-comment chips while an agent works: the agent's logo, the starter's avatar only when it is someone else, and the turn's label; checked against components/code-agent/running-agent-pill.tsx, components/issue-card-face.tsx, lib/code-agent/turn-kind.ts and messages/de.json; covered by unit tests; no figure shows it); agent:claude-code (MIN-1214: #start-code-conversation says the Code mode shows for anyone with a project to write to, what it shows in place of the message field with no computer connected, online or with a CLI ready, and the order in which the computer of a new conversation is chosen; checked against components/code-agent/code-no-machine.tsx, components/code-agent/code-new-session.tsx, lib/use-my-code-sessions.ts, lib/code-agent/use-code-machine-choice.ts and messages/en.json; covered by unit tests; no figure); agent:claude-code (MIN-1213: #code-agent-other-devices says the agent's reply shows as it is written on the owner's other devices, and other members see each message once saved; checked against lib/code-agent/live-text.ts, lib/code-agent/use-code-live-text.ts, lib/use-code-session.ts and app/api/code-sessions/[id]/live/route.ts; covered by unit tests; not checked in the running app; no figure shows it); agent:claude-code (MIN-1212: #code-agent-runner added for the runner on another computer (pairing wizard, service at start or sign-in, clones in ~/minddy, repo add, Computers list, update and removal), the computer menu under the message field and per computer in Agent, conversations started from the web or phone, the other computers' usage and the clone and busy failures; checked against components/settings/account-code-machines-section.tsx, components/code-agent/add-machine-wizard.tsx, components/code-agent/code-place-picker.tsx, components/code-agent/code-folder-browser.tsx, components/code-agent/code-new-session.tsx, components/agent/build-actions.tsx, lib/code-agent/runner-scripts.ts, runner/src/ and messages/en.json; covered by unit tests and the runner bundle run unpaired on macOS; no walkthrough with a paired runner yet; no figure); agent:claude-code (MIN-1132: written from the code agent's components, settings and desktop runtime listed in compatibility.evidence and from docs/desktop-electron.md; quoted labels checked against messages/en.json; covered by tests and earlier walkthroughs with a simulated desktop bridge, no walkthrough with a real CLI for this article; no figure yet); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1308 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1302 paragraph written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1300 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1290 paragraph self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1299 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de December UI refinements passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de MIN-1252 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1234 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1233 passages translated from en revision 9, informal register, labels taken from messages/de.json; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1219 sentence translated from en revision 8, informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de UI refinements passages translated from the English revision 7 in the informal register and glossary, labels taken from messages/de.json; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1215 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1216 sentence translated from en revision 5, informal register, labels taken from messages/de.json; agent review, not human acceptance); agent:claude-code (de MIN-1214 paragraph translated from en revision 4, informal register, labels taken from messages/de.json; agent review, not human acceptance); agent:claude-code (de MIN-1213 sentence translated from en revision 3, informal register; agent review, not human acceptance); agent:claude-code (de MIN-1212 runner passages translated from en revision 2, labels taken from messages/de.json, informal register; agent review, not human acceptance); agent:claude-code (de translated from en revision 1, labels taken from messages/de.json; agent review, not human acceptance)",
    "date": "2026-12-25"
  },
  "related": [
    "code-runner",
    "code-work",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Einen Coding-Agenten aus der Desktop-App ausführen",
    "Eine Code-Unterhaltung verfolgen oder fortsetzen",
    "Den Agenten auf einem anderen Computer ausführen",
    "Einen Computer mit dem Team eines Projekts teilen",
    "Deine Code-Unterhaltungen auf einer Seite finden",
    "Eine fehlgeschlagene CI vom Agenten korrigieren lassen"
  ],
  "figures": [],
  "requiredFigures": []
}
---

Die minddy-Desktop-App kann den Coding-Agenten ausführen, der auf deinem Computer installiert ist, also Claude Code, Codex oder OpenCode, und seine Arbeit als Unterhaltung anzeigen. Der Agent läuft wie im Terminal, mit deinem eigenen Konto, deinen Einstellungen und deinem Abonnement. minddy zeigt, was er tut, gibt deine Nachrichten und Antworten an ihn weiter und hält die Unterhaltung bei dem Ticket oder Pull Request, um den es geht. Der Agent kann auch auf einem anderen Computer laufen, den du dafür bereithältst, etwa einem Mac mini, einem Server oder einem PC, ohne die Desktop-App: siehe [Den Agenten auf einem anderen Computer ausführen](#code-agent-runner). Wenn du die Arbeit stattdessen an einen Agenten außerhalb von minddy übergeben willst, siehe [Code-Arbeit und Pull Requests](/docs/code-work#external-coding-agents).

## Den Agenten auf deinem Computer einrichten {#code-agent-setup}

Du brauchst die minddy-Desktop-App und mindestens einen der Agenten Claude Code, Codex oder OpenCode, installiert auf demselben Computer.

1. Öffne **Kontoeinstellungen → Code**. Unter **Code-Agents** zeigt jede CLI ihre Version und ob sie angemeldet ist. Klicke neben einer nicht angemeldeten CLI auf **Anmelden**: Ihre eigene Anmeldung öffnet sich in einem Terminal. Schließe sie dort ab und klicke dann auf **Erneut prüfen**. minddy sieht deine Zugangsdaten nie. Bei OpenCode öffnet **Anbieter hinzufügen** das Terminal, um einen Modellanbieter hinzuzufügen; dessen Modelle erscheinen danach in der Modellauswahl.
2. Öffne im Projekt **Projekteinstellungen → Allgemein**. Klicke unter **Dieser Computer** neben **Projektordner** auf **Ordner auswählen** und öffne den Ordner, in dem der Agent arbeiten soll; klicke dann auf **Diesen Ordner verwenden**. Jeder Ordner ist möglich: der Klon des Projekt-Repositorys oder [ein Ordner ohne Git](#code-agent-worktrees). Bei einem Ordner innerhalb eines Git-Repositorys nimmt minddy dessen oberste Ebene. Jedes Mitglied wählt seinen eigenen. minddy speichert Namen und Pfad des Ordners: Fahre hier oder auf einem beliebigen Gerät unter **Ordner** mit der Maus über den Namen, um den vollständigen Pfad zu sehen. **Vergessen** hebt die Verknüpfung auf. Beim Erstellen eines Projekts bietet sein Schritt **Ein Repository verknüpfen** außerdem **Ordner auf deinen Computern**: diesen Computer in der Desktop-App und jeden Computer, den du hinzugefügt hast und der online ist. **Ordner auswählen** wählt den Projektordner auf jedem davon, und minddy verknüpft sie, sobald das Projekt existiert. Ein Ordner, der dann nicht verknüpft werden kann, etwa weil sein Computer offline gegangen ist, zeigt einen Fehler; wähle ihn erneut über **Ordner** aus, wie unter [Eine Unterhaltung starten](#start-code-conversation) beschrieben.

Jede Unterhaltung erhält die MCP-Tools von minddy ohne Einrichtung, damit der Agent das Ticket lesen und aktualisieren kann. Sie erscheinen unter **Kontoeinstellungen → MCP → Verbundene Apps**, je eines pro Computer und CLI, und du kannst sie dort widerrufen. Wenn der Agent minddy nicht erreicht, sagt die Unterhaltung das, und der Agent arbeitet ohne diese Tools.

Ein Repository oder jeder andere Ordner kann eigene Einstellungen für Coding-Agenten enthalten, etwa Hooks, Plugins, Skills oder MCP-Server. In der Desktop-App werden sie wie in einem Terminal geladen und können Befehle auf deinem Computer ausführen, bevor der Agent dich etwas fragt: Wähle nur einen Ordner, dessen Inhalt du vertraust, und bei einem Repository auch dessen Mitwirkenden. Auf einem Computer, den du hinzugefügt hast, bleiben sie außen vor, bis du sie erlaubst: siehe [Einschränken, was der Agent erreichen kann](/docs/code-runner#runner-limit-access).

Projektordner gehören zu dem Server, für den du sie gewählt hast: Verbindest du die App mit einem anderen minddy-Server, wählst du sie dort neu. Für einen selbst gehosteten Server, dessen Adresse in deinem Netzwerk mit `http://` beginnt, führt die App den Agenten nicht aus, weil jeder in diesem Netzwerk ihm Befehle schicken könnte: Stelle den Server über HTTPS bereit. Eine lokale Instanz auf diesem Computer ist davon nicht betroffen.

## Den Agenten auf einem anderen Computer ausführen {#code-agent-runner}

Der minddy-Runner führt den Agenten auf einem Computer ohne Desktop-App aus, unter macOS, Linux oder Windows. Er läuft dort als Dienst deines Benutzerkontos, mit den dort angemeldeten CLIs, und startet mit dem Computer. Er braucht git und Node.js 24 oder neuer, das sein Installationsbefehl unter macOS und Linux herunterlädt, wenn es fehlt. Unter Windows installierst du Node.js vorher selbst. Wie du dafür einen Server oder einen Computer zu Hause einrichtest, mit einem Konto, das nur enthält, was der Agent braucht, steht unter [Persönlicher Cloud-Runner](/docs/code-runner).

1. Öffne **Kontoeinstellungen → Code → Computer** und klicke auf **Computer hinzufügen**.
2. Gib dem Computer einen Namen und ein Symbol.
3. Wähle sein **System**, kopiere den Befehl und führe ihn in einem Terminal auf diesem Computer oder per SSH aus. Unter Windows führst du ihn in PowerShell aus, ohne Administratorrechte. Mit **Installationsart** auf **Prompt für einen Agenten** fügst du stattdessen einen Prompt in einen Coding-Agenten ein, der dort schon läuft. Der Befehl enthält einen Kopplungscode, einmal und 15 Minuten lang gültig; **Neu erzeugen** neben seiner Gültigkeit erstellt einen neuen.
4. Das Fenster geht weiter, sobald sich der Computer meldet. Melde dich auf diesem Computer mit dem angezeigten Befehl bei mindestens einer CLI an; die Liste aktualisiert sich von selbst.

Unter Linux und Windows startet der Runner mit dem Computer, bevor sich jemand anmeldet. Unter Windows fragt die Installation einmal nach der Zustimmung eines Administrators; ohne sie startet der Runner, wenn sich dein Konto anmeldet, und `minddy-runner service install` in einer als Administrator geöffneten PowerShell lässt ihn mit Windows starten. Auf einem Mac startet er, wenn sich dein Konto anmeldet: Schalte auf einem Mac, der dafür bereitsteht, die automatische Anmeldung ein. Mit FileVault ist die automatische Anmeldung nicht verfügbar: Der Mac fragt beim Start nach dem Passwort des Volumes, meldet dann dein Konto an und startet den Runner.

Der Runner klont das Repository eines Projekts, sobald eine Unterhaltung es zum ersten Mal braucht, in den Ordner `minddy` deines Benutzerordners, mit dem Zugriff dieses Computers auf das Repository: einem SSH-Schlüssel, der GitHub- oder GitLab-CLI oder einem Credential Helper. Um einen Klon zu nutzen, der schon auf diesem Computer liegt, führe dort `minddy-runner repo add` mit seinem Ordner aus. Du kannst den Ordner auch von jedem deiner Geräte aus wählen: siehe [Eine Unterhaltung starten](#start-code-conversation). minddy zeigt die Ordnernamen dieses Computers, nie seine Dateien.

**Computer** listet die Desktop-Apps, bei denen du angemeldet bist, und die Computer, die du hinzugefügt hast, mit einem grünen Punkt bei denen, die online sind. **Update verfügbar** erscheint, wenn der Runner eines Computers älter ist als minddy: **Aktualisieren** installiert die neue Version, sobald dort keine Unterhaltung mehr läuft. Über das Menü eines Computers benennst du ihn um, änderst sein Symbol oder entfernst ihn. Entfernst du einen Computer, den du hinzugefügt hast, endet sein Zugriff auf dein Konto sofort; seine Unterhaltungen bleiben lesbar. Auch die Verbindungen seiner CLIs verschwinden aus **Kontoeinstellungen → MCP → Verbundene Apps**.

### Einen Computer mit dem Team eines Projekts teilen {#code-agent-share}

Ein Computer, den du hinzugefügt hast, führt mehrere Unterhaltungen gleichzeitig aus; wie viele, hängt von seiner Leistung ab. Bis du ihn teilst, kannst nur du ihn nutzen. **Mit Projekten teilen** in seinem Menü listet die Projekte, die du bearbeiten kannst: Markiere die, deren Mitglieder ihn nutzen dürfen, und klicke auf **Speichern**. Das Fenster, das einen Computer hinzufügt, bietet dieselbe Wahl im letzten Schritt an, **Mit deinem Team teilen**. Eine Desktop-App lässt sich nicht teilen, und bei einem Computer mit zu altem Runner steht **Aktualisiere diesen Computer, um ihn zu teilen.**

Mitglieder, die ein markiertes Projekt bearbeiten können, finden diesen Computer dann mit deinem Namen hinter seinem eigenen im Computer-Menü dieses Projekts, und nur dort. Ihre Unterhaltungen nutzen seine CLIs und die dort angemeldeten Konten, und der Agent kann dort jeden Befehl mit dem Benutzerkonto dieses Computers ausführen: Teile ihn nur mit Leuten, die du auch an seine Tastatur lassen würdest. **Ordner** zeigt ihnen, dass du ihn gewählt hast, und beim Darüberfahren den vollständigen Pfad des Ordners dieses Projekts. Sie sehen weder seine anderen Ordner noch seine Nutzung, und sie können weder seine Ordner wählen noch ihn umbenennen, aktualisieren oder entfernen. In ihren Unterhaltungen nutzt der Agent minddy mit ihrem eigenen Zugriff, nur in diesem Projekt, und kann ihre [persönlichen Unterhaltungen](#code-agent-other-devices) nicht lesen. Die auf diesem Computer eingerichteten MCP-Server und Konnektoren bleiben aus ihren Unterhaltungen heraus, und OpenCode kann sie nicht ausführen: Sie nutzen dort Claude Code oder Codex. Entfernst du die Markierung eines Projekts, werden neue Nachrichten seiner Mitglieder sofort abgelehnt; ihre Unterhaltungen bleiben lesbar. Arbeitet der Agent dort gerade für sie, wird er gestoppt.

Der Agent kann alles lesen, was das Benutzerkonto des Computers lesen kann, auch die Verbindung des Runners zu minddy. Sobald du einen Computer geteilt hast, erreicht sein Agent minddy deshalb nur im Projekt der Unterhaltung, auch in deinen eigenen Unterhaltungen, und ohne die Tools, die dem Eigentümer des Projekts vorbehalten sind. Ein Agent, der dort [ohne Projekt](#code-agent-without-folder) arbeitet, erreicht minddy gar nicht. Um diese Grenze aufzuheben oder wenn du jemandem, der den Computer genutzt hat, nicht mehr vertraust, entferne ihn und füge ihn erneut hinzu. Eine Freigabe endet von selbst, wenn du das Projekt nicht mehr bearbeiten kannst.

## Eine Unterhaltung starten {#start-code-conversation}

- **Bei einem Ticket**: Klicke oben rechts im Ticket-Panel auf **Agent**, wähle **Agent auf** … **starten** für einen deiner Computer, die online sind, und dann die Art der Arbeit. Der Assistent öffnet sich im Modus **Code** und sendet den Prompt sofort. Der Prompt bleibt im Eingabefeld, wenn dieser Computer den Agenten noch nicht starten kann, etwa wenn die CLI abgemeldet ist oder dort der Repository-Ordner fehlt. Arbeitet dein Agent bereits an diesem Ticket, öffnet sich stattdessen seine Unterhaltung, mit dem Prompt in ihrem Eingabefeld. Auf einem Board macht Umschalt+A auf einer Karte unter dem Mauszeiger dasselbe für ihre Umsetzung: auf diesem Computer, wenn er den Agenten ausführen kann, sonst auf dem ersten deiner Computer, der online ist.
- **Aus dem Aufgabennotizbuch oder einer Seite**: Öffne das Menü **Agent** in der Kopfzeile des Notizbuchs, an einer Aufgabe oder an einem Abschnitt und wähle **Agent auf** … **starten** für einen deiner Computer; Umschalt+A auf einer Aufgabe unter dem Mauszeiger macht dasselbe. Die Unterhaltung startet mit dem Prompt. Aus dem Notizbuch läuft sie im angezeigten Projekt, wenn du darin schreiben darfst, sonst im ersten Projekt, in dem du es darfst; das Notizbuch schließt sich vorher. Aus einer Seite läuft sie im Projekt der Seite und wird nur angeboten, wenn du darin schreiben darfst; die ausstehenden Änderungen der Seite werden vorher gespeichert, und schlägt das fehl, erscheint **Die Seite konnte nicht gespeichert werden.** und nichts startet. Siehe die Anleitungen zum [Aufgabennotizbuch](/docs/task-notebook#task-notebook) und zu [Seiten](/docs/pages#page-editor).
- **Bei einem Pull Request**: Klicke oben in einem offenen Pull Request auf **Agent starten**. Die erste Nachricht bittet den Agenten, den Pull Request zu lesen und zu berichten, bevor er etwas ändert. Der Branch eines Pull Requests aus einem Fork liegt nicht im Repository. Seine Unterhaltung kann deshalb nicht mit aktiviertem **Worktree** starten, und eine Meldung weist darauf hin.
- **Auf der Seite „Agenten“**: Öffne **Agenten** in der Symbolleiste und schreibe eine Nachricht. Der Satz über dem Eingabefeld nennt das Modell, den Computer und das Projekt; klicke auf eines davon, um es zu ändern. Siehe [Die Seite „Agenten“](#agents-page).
- **Aus dem Assistenten**: Öffne den Assistenten, wähle **Code** und schreibe eine Nachricht. Links unter dem Eingabefeld zeigt eine Schaltfläche das Symbol des Projekts und den Computer; der Agent steht rechts. Die Schaltfläche öffnet **Computer**, **Projekt** und dessen **Ordner** auf diesem Computer. Aufgelistet sind deine Computer, dieser zuerst, dann die, die andere Mitglieder mit dem Projekt teilen, dann **Computer hinzufügen**; einer, der offline ist, lässt sich nicht wählen; Modelle und Berechtigungen kommen von der CLI des gewählten Computers. **Ordner** zeigt den Namen des Projektordners dort, und die Liste bietet auch [**Kein Ordner**](#code-agent-without-folder) an. Auf diesem Computer und auf einem, den du hinzugefügt hast, öffnet **Ordner auswählen** in derselben Liste die Ordner des Computers: Öffne den, in dem der Agent arbeiten soll, und klicke auf **Diesen Ordner verwenden**. Auf einem anderen Computer mit der Desktop-App wählst du den Ordner auf diesem Computer. **Worktree** unter dem Ordner gibt der Unterhaltung [eine eigene Kopie des Repositorys](#code-agent-worktrees). Ein Symbol nach dem Namen des Computers kennzeichnet eine Unterhaltung, die in einem Worktree oder ohne Ordner arbeitet.

In einer neuen Unterhaltung zeigen Kontext-Pills über deiner Nachricht, was minddy dem Agenten über das mitteilt, was du geöffnet hast: das Projekt, dann das Ticket, den Pull Request, die Seite oder das andere angezeigte Element, die ausgewählten Tickets oder die markierte Textstelle. Klicke auf das Auge einer Pill, **Diesen Kontext ignorieren**, um dieses Element wegzulassen, und noch einmal, um es wieder aufzunehmen; eine markierte Textstelle entfernst du mit ihrem Kreuz. Die Pills gehen mit deiner ersten Nachricht mit und bleiben an ihr sichtbar; die folgenden Nachrichten fügen keine hinzu. Startest du den Agenten aus einem Ticket oder einem Pull Request, erscheinen dieses Element und sein Projekt genauso an der ersten Nachricht. Elemente aus einem anderen Projekt als dem der Unterhaltung werden nicht hinzugefügt.

Unter dem Eingabefeld öffnet die Schaltfläche des Agenten seine Optionen: **Modell und Reasoning**, die **Harness** (Claude Code, Codex oder OpenCode) und **Berechtigungen**. Die Modellliste nennt nur konkrete Modelle: Eine neue Unterhaltung startet mit dem, das die Harness standardmäßig nutzt. Gibt sie keines an, fordert dich **Modell auswählen** auf, vor dem Senden eines zu wählen. **Erst fragen** fragt vor allem nach, was über das Lesen hinausgeht, **Auto** führt Routineaktionen aus und fragt bei riskanten nach, und **Vollzugriff** führt alles ohne Nachfrage aus. Solange du nichts wählst, nutzt der Agent deine eigenen Einstellungen. **Schnellmodus** erscheint bei Modellen, die ihn anbieten. Modell, Reasoning und Berechtigungen kannst du während einer Unterhaltung ändern; Modell und Reasoning gelten ab der nächsten Nachricht, die Berechtigungen kannst du auch ändern, [während der Agent arbeitet](#code-agent-approvals). Die Harness steht fest, sobald die Unterhaltung begonnen hat. Deine Auswahl bleibt für die nächste Unterhaltung erhalten, auf diesem Computer und auf den anderen, an denen du dich anmeldest.

Der Modus **Code** ist immer da, auch ohne Projekt und auch wenn keiner deiner Computer den Agenten ausführen kann. Statt des Eingabefelds zeigt er dann **Kein Computer ist verbunden**, dass deine Computer nicht online sind, mit dem Zeitpunkt, zu dem jeder zuletzt gesehen wurde, oder dass auf ihnen keine CLI bereit ist; **Computer hinzufügen** öffnet die Schritte oben. Das Eingabefeld kommt von selbst zurück, sobald einer deiner Computer online ist. Eine neue Unterhaltung startet auf dem Computer, der zuletzt für das Projekt gewählt wurde, solange er online ist, sonst in der Desktop-App auf diesem Computer, sonst auf einem Computer, der online ist und das Repository des Projekts hat.

### Wo der Agent arbeitet {#code-agent-worktrees}

Der Agent arbeitet direkt im Projektordner, so wie er ist: in einem Git-Repository auf dem dort ausgecheckten Branch, neben deinen nicht committeten Änderungen, die er laut Anweisung aus seinen Commits heraushält. Unterhaltungen im selben Projekt teilen sich diesen Ordner und seinen Branch.

Um eine Unterhaltung davon zu trennen, aktiviere vor ihrer ersten Nachricht **Worktree** unter dem Ordner. Die Option ist anfangs deaktiviert und behält danach deine letzte Wahl, auf diesem Computer und auf den anderen, an denen du dich anmeldest. minddy legt dann im Repository-Ordner einen Git-Worktree an, unter `.minddy/worktrees/`, das Git ignoriert. Ein Ticket erhält einen Worktree auf einem nach ihm benannten Branch, etwa `min-42-login`, den sich seine mit aktivierter Option gestarteten Unterhaltungen und die seiner Pull Requests teilen. Ein Pull Request ohne Ticket erhält einen auf seinem Head-Branch, und eine Unterhaltung aus dem Assistenten bekommt einen eigenen Branch. Eine Unterhaltung bleibt dort, wo sie begonnen hat.

Ein Ordner ohne Git hat weder Branch noch Worktree: Alle Unterhaltungen arbeiten direkt darin. Auf diesem Computer wird **Worktree** für einen solchen Ordner nicht angezeigt; auf einem anderen ändert das Aktivieren nichts. Die geänderten Dateien am Ende einer Unterhaltung sind dann die, die der Agent gemeldet hat, ohne ihren Diff, und Git bewahrt keine frühere Version auf, zu der du zurückkehren könntest.

In beiden Fällen entscheidet der Agent, was er mit Git macht; minddy committet und pusht nicht.

### Ohne Projekt oder ohne Ordner {#code-agent-without-folder}

Eine Unterhaltung kommt auch ohne den Projektordner aus, etwa für eine Frage, eine Recherche oder eine persönliche Aufgabe. Wähle unter **Ordner** die Option **Kein Ordner**: Der Agent arbeitet in einem leeren Ordner, den minddy für diese Unterhaltung auf dem Computer behält, ohne Repository und ohne Worktree. Die Unterhaltung gehört weiterhin zu ihrem Projekt. Eine neue Unterhaltung startet von selbst so, wenn der gewählte Computer keinen Ordner für das Projekt hat. Bei einem Ticket oder einem Pull Request geht es um den Code des Projekts, deshalb fragt minddy zuerst: Wähle den Ordner oder klicke auf **Ohne Ordner fortfahren**.

Unter **Projekt** startet **Kein Projekt** eine Unterhaltung, die nur dir gehört: Sie läuft auf einem deiner eigenen Computer, ohne Ordner, und niemand sonst kann sie öffnen. Numo kann sie lesen, wenn sie auf der Seite **Agenten** geöffnet ist. Der Agent erreicht deine Projekte weiterhin über die MCP-Tools von minddy, außer auf einem Computer, den du geteilt hast. Eine Unterhaltung behält das Projekt, mit dem sie begonnen hat, oder keines.

Die Dateien, die der Agent ohne Ordner schreibt, bleiben auf diesem Computer, auch nachdem du die Unterhaltung gelöscht hast. Frage den Agenten nach ihrem Pfad oder bitte ihn, sie dort zu speichern, wo du sie haben willst.

## Die Seite „Agenten“ {#agents-page}

**Agenten**, unter **Code-Review** in der Symbolleiste am linken Fensterrand, öffnet eine Seite für deine Code-Unterhaltungen; G, dann C bewirkt dasselbe. Auf einem Smartphone öffnest du sie über das Menü in der Leiste am unteren Bildschirmrand.

Die Liste links enthält deine Unterhaltungen aus allen deinen Projekten in drei Gruppen: **Wartet auf dich**, wenn der Agent eine Frage stellt oder eine Berechtigung braucht oder wenn eine Unterhaltung beendet ist und du sie seitdem nicht geöffnet hast, **Läuft** und **Inaktiv**. Ein blauer Punkt markiert diese ungelesenen Unterhaltungen. **Gruppieren nach** oben in der Liste ordnet sie stattdessen nach Datum oder Projekt, die ohne Projekt unter **Kein Projekt**; die Auswahl wird in deinem Konto gespeichert und gilt auf allen deinen Geräten. Eine Gruppe zeigt ihre ersten sechs Unterhaltungen; **Mehr anzeigen** blendet die übrigen ein. Eine Unterhaltung, die du über **Unterhaltung anheften** in ihrem Menü anheftest, wechselt aus ihrer Gruppe in **Angeheftet** oben in der Liste, bis du sie wieder löst; was du anheftest, wird in deinem Konto gespeichert und ist nur für dich sichtbar. Jede Unterhaltung zeigt ihren Titel, ihre CLI, ihren Pull Request oder ihr Ticket sowie Modell und Reasoning. Das Feld oben filtert sie nach Titel, Projekt, CLI, Ticket oder Pull Request, und **Neue Unterhaltung** daneben startet eine weitere.

Solange einer deiner Agenten arbeitet, auf diesem oder einem anderen Computer, schimmert das Symbol **Agenten** in der Symbolleiste. Danach bleibt dort ein Punkt, bis du die Unterhaltung öffnest: blau, wenn der Agent fertig ist oder wegen eines Fehlers angehalten hat, orange, wenn er auf deine Antwort wartet. Öffnest du die Unterhaltung auf einem Gerät, verschwindet der Punkt auch auf den anderen. Auf dem Smartphone zeigt **Agenten** im Menü dieselben Signale.

Eine geöffnete Unterhaltung zeigt oben ihren Titel und, sobald es einen gibt, einen Link zu ihrem Pull Request. Solange dieser Pull Request offen ist, zeigt ein Symbol nach seiner Nummer den Stand von CI und Merge. Der Pfeil neben dem Link öffnet seine [automatischen Optionen](#code-agent-auto-fix) für die Person, die die Unterhaltung gestartet hat. Hat die Unterhaltung mehrere Pull Requests, steht an der Stelle des Links eine Schaltfläche wie **3 Pull Requests**, die sie mit Nummer, Branch und Status auflistet; die Schaltfläche **⋯** neben einem offenen Pull Request öffnet dessen eigene Optionen. **Unterhaltungsaktionen** oben rechts heftet die Unterhaltung an, benennt sie um, öffnet sie in einem neuen Tab, kopiert ihren Link, öffnet ihr Ticket oder löscht sie; ein Rechtsklick auf eine Unterhaltung in der Liste bietet dieselben Aktionen. Nur die Person, die eine Unterhaltung gestartet hat, kann sie anheften, umbenennen oder löschen, und solange ihr Agent arbeitet oder auf eine Antwort wartet, lässt sie sich nicht löschen. Eine gelöschte Unterhaltung lässt sich nicht wiederherstellen; der vom Agenten geschriebene Code bleibt erhalten.

Der Modus **Code** des Assistenten listet dieselben Unterhaltungen auf, sodass du eine davon auf jeder anderen Seite verfolgen kannst.

## Den Agenten verfolgen und steuern {#follow-code-turn}

Die Unterhaltung zeigt den Text des Agenten und jede Aktion als Zeile, die etwa mit **ausgeführt**, **bearbeitet** oder, bei einem Tool auf einem Server, mit **aufgerufen** endet; die Ausgabe eines Befehls ist darunter eingeklappt. Ein Sub-Agent erscheint als Block mit eigenen Aktionen. Führt der Agent eine Aufgabenliste, bleibt **Aufgaben des Agenten** mit dem Fortschritt über dem Eingabefeld stehen. Ein kleiner Balken rechts neben dem Modell unter dem Eingabefeld zeigt, wie voll der Kontext des Agenten ist; bewege den Mauszeiger darauf, um Prozentwert und Token zu sehen. Fasst der Agent seine Unterhaltung zusammen, um Kontext freizugeben, weist eine Zeile darauf hin. Ist der Agent fertig, erscheinen am Ende der Unterhaltung die Dateien, die er angelegt, bearbeitet oder gelöscht hat, zunächst fünf; **Mehr anzeigen** zeigt die übrigen. Klicke auf eine, um ihren Diff zu sehen.

Nach seiner letzten Nachricht kann der Agent über dem Eingabefeld bis zu drei Antworten vorschlagen, etwa einen Pull Request zu öffnen, die Tests auszuführen oder die Frage zu beantworten, mit der er endet. Klicke auf eine, um sie genau so zu senden, wie sie dasteht; was du schon geschrieben hattest, bleibt im Eingabefeld. Die Vorschläge verschwinden, sobald du eine Nachricht sendest, und nur wer in der Unterhaltung schreiben kann, sieht sie. Der Agent schreibt sie selbst und lässt sie weg, wenn sich keine anbietet.

Mit **Stopp** unterbrichst du einen Durchgang. Während der Agent arbeitet, kannst du weiter schreiben: **Senden, wenn der Agent fertig ist** stellt die Nachricht in die Warteschlange (**Wartet**, mit **Aus der Warteschlange entfernen**), und die Senden-Schaltfläche fügt sie entweder dem laufenden Durchgang hinzu (**Jetzt senden**) oder stoppt ihn zuerst, wenn der Agent das nicht annimmt (**Agent stoppen und senden**). Eine Nachricht, die dem laufenden Durchgang hinzugefügt wurde, steht zwischen seinen Schritten, dort, wo du sie gesendet hast. Tippe `/`, um die eigenen Befehle des Agenten aufzulisten. Du kannst einer Nachricht Dateien anhängen; der Agent erhält sie mit ihr.

Ist das Fenster nicht im Vordergrund, sagt dir eine Systembenachrichtigung, dass der Agent fertig ist, mit einem Fehler angehalten hat oder auf dich wartet.

### Fragen und Berechtigungsanfragen beantworten {#code-agent-approvals}

Stellt der Agent eine Frage oder braucht er die Erlaubnis, ein Tool zu verwenden, ersetzt eine Karte das Eingabefeld. Beantworte die Frage oder wähle **Erlauben** oder **Ablehnen**. Eine Anfrage, auf die der Agent nach einer Unterbrechung nicht mehr wartet, wird als abgelaufen angezeigt. Eine Anfrage, die zu lang ist, um sie vollständig anzuzeigen, kannst du nur ablehnen.

Die **Berechtigungen** kannst du ändern, während der Agent arbeitet, auch wenn eine Anfrage offen ist. Bei Claude Code und OpenCode 2 gilt die Änderung ab der nächsten Aktion des Agenten; eine bereits angezeigte Anfrage wartet weiter auf deine Antwort. Bei Codex behält der laufende Durchgang seine Berechtigungen, und die Änderung gilt ab dem nächsten: Die Auswahl zeigt dann **Gilt, sobald der Agent diesen Durchgang beendet hat**. Um Codex sofort einzuschränken, verwende **Stopp**.

## Pull Requests {#code-agent-pull-requests}

Bitte den Agenten, zu committen, zu pushen und einen Pull Request zu öffnen, wenn du so weit bist; minddy nimmt ihm das nicht ab. Sobald die Forge den Pull Request meldet, findet minddy ihn über den Branch, auf dem der Agent gearbeitet hat, zeigt ihn in der Unterhaltung an und verknüpft ihn mit dem Ticket, wie bei jedem nach einem Ticket benannten Branch. Im Projektordner ist das der Branch, auf den der Agent gewechselt ist, auf dem er committet hat oder den er gepusht hat. Prüfe und merge ihn wie unter [Einen verknüpften Pull Request prüfen](/docs/code-work#review-pull-requests) beschrieben.

Eine Unterhaltung kann mehrere Pull Requests haben: Der Agent behebt nach einem Merge noch etwas oder verteilt seine Arbeit auf zwei Branches. Am Ende jedes Durchgangs merkt sich minddy jeden Branch, auf dem der Agent committet hat, und zeigt den Pull Request zu jedem an, sobald es ihn gibt. Das gilt auch für die Branches der Worktrees, die der Agent selbst angelegt hat. Ein Branch ohne Pull Request wird nicht aufgeführt. Ein gemergter oder geschlossener Pull Request bleibt sichtbar, nach den noch offenen. Jeder offene Pull Request hat seine eigenen [automatischen Optionen](#code-agent-auto-fix).

### Automatisch zusammenführen und die CI korrigieren {#code-agent-auto-fix}

Auf der Seite **Agenten** zeigt eine Unterhaltung, die du gestartet hast, oben ihren Pull Request. Solange dieser offen ist, öffnet der Pfeil neben dem Link zwei Optionen, die zunächst ausgeschaltet sind. Hat die Unterhaltung mehrere Pull Requests, öffne ihre Liste und nutze die Schaltfläche **⋯** neben einem davon: Jeder Pull Request wird einzeln eingestellt.

- **Auto-Merge** lässt die Forge den Pull Request zusammenführen, sobald er bereit ist, wie die Option auf der Seite des Pull Requests. Für einen Entwurf, für einen Pull Request, der schon jetzt zusammengeführt werden kann, und in einem Repository, das es nicht erlaubt, ist die Option nicht verfügbar.
- **Automatische Korrektur** schickt dem Agenten eine Nachricht, wenn die CI des Pull Requests mit einem fehlgeschlagenen Check endet. Der Agent sucht die Ursache, behebt sie und pusht auf den Branch des Pull Requests. Das funktioniert mit Claude Code, Codex und OpenCode, auf dem Computer der Unterhaltung und mit ihrem Modell und ihren Berechtigungen: Bei **Erst fragen** wartet der Agent weiterhin auf deine Zustimmung. Für einen Pull Request aus einem Fork ist die Option nicht verfügbar, weil dessen Code von außerhalb des Repositorys kommt. Der Agent führt dabei unter Umständen Code aus, den andere auf diesen Branch gepusht haben, ohne dass du zusiehst: Schalte die Option nur ein, wenn du allen vertraust, die dorthin pushen können.

minddy wartet, bis alle Checks beendet sind, und bittet dann um eine Korrektur pro Commit. Arbeitet der Agent gerade, wartet die Nachricht auf das Ende seines Durchgangs. Ist der Computer offline, sieht minddy sich die CI erneut an, sobald er wieder online ist. Abgebrochene Checks lösen keine Korrektur aus. Nach drei Korrekturen in Folge ohne erfolgreiche CI hält **Automatische Korrektur** an; schalte sie wieder ein, um fortzufahren. Nur eine Unterhaltung korrigiert einen Pull Request: Schaltest du **Automatische Korrektur** in einer anderen ein, wird sie in der ersten ausgeschaltet.

## Auf einem anderen Gerät lesen oder fortsetzen {#code-agent-other-devices}

Jedes Mitglied des Projekts kann die Unterhaltungen eines Tickets und die seiner Pull Requests live mitlesen, mit der Person, die sie gestartet hat, sowie dem Agenten, dem Modell und den Berechtigungen, die sie nutzen. Sie stehen im Tab **Code** des Ticket-Panels. Eine Unterhaltung, die außerhalb eines Tickets oder zu einem Pull Request ohne verknüpftes Ticket gestartet wurde, ist persönlich: Nur wer sie gestartet hat, kann sie öffnen, auch mit ihrem Link. Auf einem Board zeigt die Karte eines Tickets, an dem ein Agent arbeitet, statt Plan, Pull Request und neuen Kommentaren ein Badge: das Logo des Agenten, den Avatar des Mitglieds, das ihn gestartet hat, wenn das nicht du bist, und was er tun soll: **Plant**, **Überprüft** oder **Arbeitet**. Sein Tooltip nennt jeden Agenten, der an dem Ticket arbeitet, und sagt, ob er arbeitet oder auf eine Antwort wartet. Nur wer eine Unterhaltung gestartet hat, kann darin schreiben; für alle anderen ist das Nachrichtenfeld deaktiviert und weist darauf hin.

Auch [Numo](/docs/numo#continue) kann deine Unterhaltungen lesen, und die der anderen Mitglieder zu einem Ticket oder zu einem Pull Request, der mit einem Ticket verknüpft ist. Ein über [minddy MCP](/docs/minddy-mcp) verbundener Assistent liest dieselben mit `minddy_list_agent_conversations` und `minddy_get_agent_conversation`. Eine Unterhaltung, die ein anderes Mitglied außerhalb eines Tickets gestartet hat, können beide weder auflisten noch lesen.

Eine Unterhaltung läuft auf dem Computer, der beim Start gewählt wurde. Solange dieser Computer online ist, mit geöffneter Desktop-App oder laufendem Runner, kannst du sie im Web oder auf deinem Smartphone fortsetzen: Nachrichten senden, einen Durchgang stoppen und Anfragen beantworten. Die Antwort des Agenten erscheint dort, während er schreibt; andere Mitglieder sehen jede Nachricht einige Sekunden später, sobald sie gespeichert ist. Ist dieser Computer offline, ist die Unterhaltung anderswo nur lesbar. Im Web oder auf deinem Smartphone kannst du auch eine Unterhaltung auf einem deiner Computer starten, die online sind, oder auf einem, der mit dem Projekt geteilt ist: siehe [Einen Computer mit dem Team eines Projekts teilen](#code-agent-share).

## Worktrees aufräumen {#code-agent-worktree-cleanup}

minddy entfernt einen Worktree von selbst, sobald seine Pull Requests gemergt oder geschlossen sind, sein Ticket geschlossen ist oder er 30 Tage lang nicht genutzt wurde. Worktrees mit nicht committeten Änderungen oder in denen ein Agent arbeitet, bleiben erhalten, und der Branch bleibt immer bestehen. **Kontoeinstellungen → Code → Worktrees** listet sie mit dem Speicherplatz auf, den sie belegen: **Jetzt aufräumen** startet die Bereinigung sofort, und die Schaltfläche zum Entfernen löscht einen einzelnen nach einer Bestätigung. Die nächste Nachricht in seiner Unterhaltung legt den Worktree wieder an. Dateien, die git ignoriert, etwa eine `.env`-Datei oder Build-Ergebnisse, zählen nicht als Änderungen und werden mit dem Worktree gelöscht.

**Nutzung & Abrechnung** zeigt unter **Coding-Agenten** die Plannutzung, die jeder angemeldete Agent meldet, wenn du auf **Nutzung der Coding-Agenten anzeigen** klickst. Die Arbeit des Agenten zählt gegen seinen eigenen Plan, nicht gegen das KI-Kontingent von minddy.

## Wenn der Agent nicht startet {#code-agent-troubleshooting}

- Der Agent ist auf diesem Computer nicht installiert oder nicht angemeldet: Öffne **Kontoeinstellungen → Code**, installiere ihn oder melde dich an und klicke dann auf **Erneut prüfen**.
- **Kein Ordner für dieses Projekt auf diesem Computer**: Wähle den Ordner unter **Projekteinstellungen → Allgemein → Dieser Computer**, oder klicke bei einer neuen Unterhaltung auf **Ohne Ordner fortfahren**.
- **Wähle den Ordner dieses Projekts auf dem Computer, auf dem diese Unterhaltung läuft.**: Klicke auf einem Computer, den du hinzugefügt hast, auf **Ordner auswählen** und öffne dort den Projektordner. Auf einem Computer mit der Desktop-App wählst du den Ordner direkt dort.
- **Der Worktree konnte nicht vorbereitet werden.**: Danach folgt die Meldung von Git. Prüfe den Projektordner und sende die Nachricht erneut.
- **Die minddy-Version auf diesem Computer akzeptiert nur Git-Repositorys. Aktualisiere sie, um diesen Ordner zu verwenden.**: Aktualisiere die Desktop-App oder den Runner auf diesem Computer und wähle den Ordner dann erneut.
- Die vorherige Sitzung konnte nicht fortgesetzt werden: Die frühere Sitzung des Agenten existiert nicht mehr, deshalb geht die Unterhaltung in einer neuen weiter, ohne den früheren Kontext.
- Der Agent bietet das Modell der Unterhaltung nicht mehr an: Wähle ein anderes.
- **Der Computer konnte das Repository dieses Projekts nicht klonen. Prüfe seinen Zugriff auf das Repository.**: Prüfe auf diesem Computer, dass git das Repository mit seinem SSH-Schlüssel oder seinen Zugangsdaten klonen kann, oder führe `minddy-runner repo add` mit einem vorhandenen Klon aus.
- **Aktualisiere minddy auf dem gewählten Computer, um ohne Ordner zu arbeiten.**: Aktualisiere die Desktop-App oder den Runner auf diesem Computer oder wähle den Projektordner.
- **Der Computer ist beschäftigt. Versuche es gleich noch einmal.**: Der Runner wartet auf sein Update und startet bis dahin keine neue Unterhaltung.
- Ein Computer, den du hinzugefügt hast, bleibt offline: Auf diesem Computer zeigt `minddy-runner status` seine Kopplung, die gefundenen CLIs und ob sein Dienst installiert ist.
- **Dieser Computer ist nicht mehr mit diesem Projekt geteilt. Es wurde nichts gesendet.**: Sein Besitzer hat die Markierung des Projekts entfernt. Starte die Unterhaltung auf einem anderen Computer.
