---
{
  "id": "code-runner",
  "locale": "de",
  "title": "Persönlicher Cloud-Runner",
  "shareHighlights": [
    {
      "text": "Cloud-Runner",
      "tone": "sky",
      "icon": "cloud"
    }
  ],
  "summary": "Mach aus einem gemieteten Server oder einem Computer bei dir zu Hause einen eigenen Computer für den Code-Agenten von minddy, so eingerichtet, dass der Agent nur erreicht, was du ihm gibst.",
  "topic": "Numo und Integrationen",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "N14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 9,
  "sourceRevision": 9,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-31",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "runner/src/agents.ts",
      "lib/code-agent/engine/claude-trust.ts",
      "lib/server/code-sessions/sharing.ts",
      "lib/code-agent/runner-scripts.ts",
      "lib/code-agent/runner-install.ts",
      "runner/README.md",
      "runner/src/main.ts",
      "runner/src/service.ts",
      "runner/src/credentials.ts",
      "runner/src/paths.ts",
      "runner/src/api.ts",
      "runner/src/loop.ts",
      "runner/src/repos.ts",
      "runner/src/single-instance.ts",
      "lib/code-agent/engine/opencode.ts",
      "components/code-agent/code-folder-name.tsx",
      "lib/server/code-sessions/remote.ts",
      "app/api/code-sessions/mcp-token/route.ts",
      "components/code-agent/add-machine-wizard.tsx",
      "components/code-agent/code-machine-share.tsx",
      "components/settings/account-code-machines-section.tsx",
      "components/documentation/documentation-send-to.tsx",
      "lib/documentation-send.ts",
      "runner/src/accounts.ts"
    ]
  },
  "review": {
    "revision": 9,
    "fact": "agent:claude-code (MIN-1281: the agents a runner works with, its agent commands, the agents members can use and the repository settings GitHub Copilot leaves out; checked against runner/src/agents.ts and lib/server/code-sessions/sharing.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1280: the runner's account commands, and the added accounts members never use; checked against runner/src/accounts.ts and lib/server/code-sessions/remote.ts; covered by unit and route tests; no figure; agent review, not human acceptance); agent:claude-code (MIN-1365: the services connected under MCP for Numo, until the computer is shared, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1345: a repository's own agent settings load on a runner, the trust given to Claude Code and Codex, and the risk; checked against runner/src/engine.ts, lib/code-agent/engine/claude-trust.ts and lib/code-agent/codex-protocol.ts, and by starting Claude Code 2.1.358, Codex 0.180.0 and OpenCode 1.19.6 with empty settings; no figure); agent:claude-code (MIN-1308: where a conversation without a folder works on the runner, and one without a project on a shared computer; checked against runner/src/engine.ts, lib/code-agent/engine/own-folder.ts and app/api/code-sessions/mcp-token/route.ts; covered by unit and route tests; no figure); agent:claude-code (MIN-1275: the account shown after pairing, the project limit of a shared computer, repositories' own agent settings and the shorter removal steps; checked against runner/src/main.ts, lib/server/code-sessions/sharing.ts, lib/server/code-sessions/remote.ts and lib/code-agent/engine/repo-trust.ts; no figure); agent:claude-code (MIN-1234: minddy keeps the path of a computer's repository folders as well as their names; checked against components/code-agent/code-folder-name.tsx, lib/code-agent/remote.ts and lib/server/code-sessions/remote.ts; covered by unit and route tests; no figure); agent:claude-code (MIN-1233: conversations on one repository share its folder unless **Worktree** is on; checked against lib/code-agent/engine/worktree.ts and components/code-agent/code-place-picker.tsx; rest of the article unchanged; no figure); agent:claude-code (MIN-1219: translated from en revision 1; facts as reviewed in en; no figure); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1281 passages written with the catalog's UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1280 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1345 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1308 sentences self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1275 passages self-written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1234 sentence self-written; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1233 passages translated from en revision 2, informal register, labels taken from messages/de.json; self-reviewed; agent review, not human acceptance); agent:claude-code (de translated from en revision 1, informal (du) register and locale glossary, labels taken from messages/de.json and the de code-agent article; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-31"
  },
  "related": [
    "code-agent",
    "minddy-mcp",
    "git"
  ],
  "aliases": [],
  "tags": [
    "Code-Agent auf einem VPS ausführen",
    "Code-Agent auf einem Computer zu Hause ausführen",
    "Runner-Computer absichern",
    "Runner entfernen"
  ],
  "figures": [],
  "requiredFigures": []
}
---

Ein Runner ist ein Computer, der den Code-Agenten von minddy ohne die Desktop-App ausführt: Claude Code, Codex, Google Antigravity und die [anderen unterstützten Agenten](/docs/code-agent#code-agent-supported) arbeiten dort, während du sie in minddy von jedem Gerät aus verfolgst und steuerst. Diese Anleitung richtet dafür einen eigenen Computer ein, entweder einen gemieteten Server (einen VPS) oder einen Computer bei dir zu Hause, mit einem Konto, das nur enthält, was der Agent braucht. Die Kopplung selbst, das Teilen und die tägliche Nutzung beschreibt [Code-Agent](/docs/code-agent#code-agent-runner). Wenn dich ein Assistent durch die Schritte führen soll, öffne oben auf dieser Seite **Senden an** und wähle einen aus: Er erhält einen Link zu diesem Artikel.

## Einen Computer wählen {#runner-choose-computer}

Der Runner läuft unter macOS, Linux und Windows und braucht git. Unter macOS und Linux setzt sein Installationsbefehl einen 64-Bit-Prozessor von Intel, AMD oder ARM voraus und lädt Node.js 24 herunter, wenn es fehlt; unter Windows installierst du vorher Node.js 24 oder neuer. Der Runner führt mehrere Unterhaltungen gleichzeitig aus. Gib ihm deshalb genug Speicherplatz für die Repositorys, die er klont, und genug Arbeitsspeicher für die Tests, die der Agent ausführt. Unterhaltungen im selben Repository teilen sich dessen Ordner, außer sie starten mit aktiviertem [Worktree](/docs/code-agent#code-agent-worktrees).

| | Gemieteter Server (VPS) | Computer zu Hause |
| --- | --- | --- |
| Online | Immer, im Netz des Anbieters | Solange er eingeschaltet ist und deine Internetverbindung funktioniert |
| Kosten | Eine monatliche Gebühr | Der Computer, den du schon hast, und sein Strom |
| Physischer Zugang | Das Personal des Anbieters | Alle, die bei dir zu Hause sind |
| Fernverwaltung | SSH, vom Anbieter schon eingerichtet | Optional; ein VPN ist sicherer als ein geöffneter Port an deinem Router |
| Geeignet für | Agenten, die zu jeder Uhrzeit laufen, ein Team, das ihn teilt | Deine eigene Nutzung, Builds, die einen Mac brauchen |

Nutze in beiden Fällen einen Computer, oder zumindest ein Benutzerkonto, auf dem sonst nichts von Wert liegt. Der Agent kann jeden Befehl ausführen, den dieses Konto ausführen darf: Alles, was das Konto lesen kann, kann auch der Agent lesen.

## Was der Runner erreichen kann {#runner-security-model}

- **Verbindungen.** Der Runner sendet nur ausgehende HTTPS-Anfragen an dein minddy: Er hält eine Anfrage offen, um auf Arbeit zu warten, und meldet sich jede Minute. Dafür muss kein Port offen sein, weder zu Hause noch auf einem Server, und er nimmt keine Verbindung aus dem Netzwerk an. Manche Agenten brauchen eine lokale Adresse, die nur auf `127.0.0.1` lauscht und ein zufälliges Passwort oder Token verlangt.
- **Konto.** Der Runner läuft als Dienst des Benutzerkontos, das ihn installiert hat, und die Befehle des Agenten laufen mit den Rechten dieses Kontos. Mit **Vollzugriff** führt der Agent sie ohne Nachfrage aus; **Erst fragen** und **Auto** fragen dich vorher, wie unter [Eine Unterhaltung starten](/docs/code-agent#start-code-conversation) beschrieben. Bei einem [Agenten, den du hinzugefügt hast](/docs/code-agent#code-agent-added), folgt **Auto** dessen eigenen Einstellungen, die möglicherweise nicht nachfragen.
- **Token.** Bei der Kopplung speichert der Runner ein Maschinen-Token in `~/.config/minddy-runner/credentials.json` (`%APPDATA%\minddy-runner` unter Windows), das nur dieses Konto lesen kann. Der Kopplungscode im Installationsbefehl gilt einmal und 15 Minuten lang; sonst ist nichts in dem Befehl geheim. Entfernst du den Computer in minddy, wird sein Token sofort abgelehnt. Nach der Kopplung zeigt der Runner das minddy-Konto, zu dem der Computer gehört: Prüfe, dass es deines ist, denn Unterhaltungen, die von diesem Konto gestartet werden, führen dort Befehle aus.
- **Zugriff auf minddy.** In deinen Unterhaltungen erreicht der Agent minddy über dessen MCP-Tools, mit deinem eigenen Zugriff. Jeder Computer und jede CLI erscheint unter **Kontoeinstellungen → MCP → Verbundene Apps**, wo du den Zugriff widerrufen kannst. In der Unterhaltung eines Mitglieds, mit dem du den Computer geteilt hast, hat der Agent den Zugriff dieses Mitglieds, und zwar nur in diesem Projekt. Auf einem Computer, den du auch nur einmal geteilt hast, erreichen auch deine eigenen Unterhaltungen nur ihr Projekt. Eine Unterhaltung ohne Projekt erreicht minddy dort nicht. Solange du den Computer nicht geteilt hast, erreicht der Agent auch die Dienste, die du unter [MCP für Numo](/docs/numo#numo-mcp-connections) verbunden hast, ohne dass deren Zugangsdaten auf dem Computer liegen.
- **Repositorys.** Der Runner klont ein Repository mit dem eigenen Git-Zugriff des Computers in den Ordner `minddy` im Benutzerordner des Kontos. minddy zeigt die Namen und Pfade der Ordner dieses Computers, nie seine Dateien. Eine Unterhaltung [ohne Ordner](/docs/code-agent#code-agent-without-folder) arbeitet in einem leeren Ordner, den der Runner bei seinen eigenen Daten behält.

## Einen gemieteten Server einrichten {#runner-vps}

Diese Schritte verwenden Ubuntu oder Debian, die die meisten Anbieter zur Wahl stellen. Jedes Linux mit systemd funktioniert; nutze dort die eigenen Befehle des Systems für Pakete und Firewall.

1. Erstelle den Server mit einem SSH-Schlüssel statt mit einem Passwort und melde dich mit dem Administratorkonto an, das dir der Anbieter gibt.
2. Installiere die Updates und schalte dann automatische Sicherheitsupdates ein:

   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo apt install -y git curl unattended-upgrades
   sudo dpkg-reconfigure -plow unattended-upgrades
   ```

3. Blockiere alle eingehenden Verbindungen außer SSH. Hat dein Anbieter eine Firewall in seiner Konsole, kannst du dieselbe Regel stattdessen dort festlegen.

   ```bash
   sudo ufw allow OpenSSH
   sudo ufw enable
   ```

4. Prüfe, dass `/etc/ssh/sshd_config` und die Dateien in `/etc/ssh/sshd_config.d/` `PasswordAuthentication no` setzen, und führe dann `sudo systemctl restart ssh` aus. Lass deine aktuelle Sitzung offen, bis du dich erneut mit deinem Schlüssel angemeldet hast.
5. Lege das Konto an, das der Runner nutzen wird, ohne Administratorrechte. Erlaube ihm die Anmeldung mit deinem SSH-Schlüssel und lass seine Dienste starten, wenn der Server startet:

   ```bash
   sudo useradd --create-home --shell /bin/bash agent
   sudo install -d -m 700 -o agent -g agent /home/agent/.ssh
   sudo install -m 600 -o agent -g agent ~/.ssh/authorized_keys /home/agent/.ssh/authorized_keys
   sudo loginctl enable-linger agent
   ```

6. Melde dich ab und dann direkt mit diesem Konto an: `ssh agent@your-server`. Führe die nächsten Schritte dort aus, nicht über `sudo` oder `su`, damit der Dienst des Runners für dieses Konto installiert wird.
7. Installiere den [Agenten](/docs/code-agent#code-agent-supported), den du nutzen möchtest, zum Beispiel Claude Code oder Codex, nach dessen eigener Anleitung, ohne `sudo`.
8. Öffne in minddy **Kontoeinstellungen → Code → Computer → Computer hinzufügen**, wähle das Symbol **Server** und unter **System** den Eintrag **Linux** und füge den Befehl dann im Terminal des Servers ein. Der Installer meldet **The runner starts when the computer starts, before anyone logs in.**
9. Melde dich mit dem Befehl, den das Fenster anzeigt, bei der CLI an, etwa mit `codex login --device-auth`. Die Anmeldung gibt dir einen Link oder einen Code, mit dem du sie in einem Browser auf deinem eigenen Gerät abschließt.
10. Gib dem Konto Zugriff auf deine Repositorys: siehe [Einschränken, was der Agent erreichen kann](#runner-limit-access).

Meldet der Installer, dass der Runner startet, wenn sich das Konto anmeldet, wurde `loginctl enable-linger` aus Schritt 5 übersprungen: Führe es mit dem Administratorkonto aus.

## Einen Computer zu Hause einrichten {#runner-home}

Der Runner baut nur ausgehende Verbindungen auf, deshalb musst du an deinem Router nichts ändern. Nutze einen Computer, der eingeschaltet bleibt, etwa einen Mac mini, einen Desktop-PC oder einen Raspberry Pi mit einem 64-Bit-System; ein 32-Bit-System wird bei der Installation abgelehnt.

1. Lege für den Runner ein Benutzerkonto ohne Administratorrechte an: einen Standardbenutzer unter macOS oder Windows, ein Konto außerhalb der Gruppe `sudo` unter Linux.
2. Schalte die Festplattenverschlüsselung ein, damit ein gestohlener Computer weder das Token des Runners noch den Code preisgibt: FileVault auf einem Mac, BitLocker oder die Geräteverschlüsselung unter Windows, unter Linux die Festplattenverschlüsselung, die bei der Installation angeboten wird.
3. Stell den Computer so ein, dass er nicht von selbst in den Ruhezustand wechselt.
4. Melde dich mit dem Konto des Runners an, installiere den [Agenten](/docs/code-agent#code-agent-supported), den du nutzen möchtest, und füge den Computer dann über **Kontoeinstellungen → Code → Computer → Computer hinzufügen** hinzu, wie unter [Den Agenten auf einem anderen Computer ausführen](/docs/code-agent#code-agent-runner) beschrieben.

Wann der Runner startet, hängt vom System ab:

- **Mac.** Der Runner startet, wenn sich sein Konto anmeldet, weil Claude Code seine Anmeldung im Schlüsselbund dieses Kontos ablegt. Schalte unter **Systemeinstellungen → Benutzer:innen & Gruppen** die automatische Anmeldung für dieses Konto ein. Mit eingeschaltetem FileVault ist die automatische Anmeldung nicht verfügbar: Nach einem Neustart wartet der Mac auf das Passwort des Volumes, meldet dann das Konto an und startet den Runner. Installierst du ihn per SSH, während niemand am Bildschirm des Macs angemeldet ist, startet der Runner bei der nächsten Anmeldung.
- **Windows.** Der Installer fragt einmal nach der Zustimmung eines Administrators, damit der Runner mit Windows startet, bevor sich jemand anmeldet. Ohne sie startet der Runner, wenn sich sein Konto anmeldet.
- **Linux.** Wie auf einem Server: Führe mit einem Administratorkonto `sudo loginctl enable-linger` gefolgt vom Namen des Kontos aus.

Um den Computer von außerhalb deines Zuhauses zu verwalten, nutze lieber ein VPN, als einen Port an deinem Router weiterzuleiten.

## Einschränken, was der Agent erreichen kann {#runner-limit-access}

- **Git-Zugriff.** Gib dem Konto des Runners Zugriff auf die Repositorys, an denen er arbeitet, und auf nichts sonst. Auf GitHub öffnet ein Deploy Key mit Schreibzugriff ein einzelnes Repository; für mehrere nimmst du ein Fine-grained Personal Access Token, das auf diese Repositorys beschränkt ist, speicherst es mit `gh auth login` und lässt git es nach `gh auth setup-git` nutzen. Auf GitLab leistet ein Deploy Key oder ein Project Access Token des Projekts dasselbe. Schütze deinen Hauptbranch auf der Forge, damit die Arbeit des Agenten ihn über einen Pull Request erreicht, den du prüfst.
- **Sonst nichts auf dem Konto.** Halte Zugangsdaten von Cloud-Anbietern, SSH-Schlüssel für die Produktion, Passwortmanager und Browsersitzungen davon fern. Ein MCP-Server oder Konnektor, der in einer CLI auf diesem Computer eingerichtet ist, steht dem Agenten in deinen Unterhaltungen dort zur Verfügung.
- **CLI-Konten.** Die Unterhaltungen nutzen das Abonnement oder den API-Schlüssel, mit dem jede CLI auf diesem Computer angemeldet ist, auch die Unterhaltungen der Mitglieder, mit denen du ihn teilst. Ein Konto, das du dort zu Claude Code oder Codex [hinzufügst](/docs/code-agent#code-agent-accounts), bleibt deins: minddy bietet Mitgliedern nur das Hauptkonto der CLI an. Prüfe, ob du ein Abonnement nach den Bedingungen des jeweiligen Anbieters teilen darfst.
- **Teilen.** Teile den Computer nur mit Leuten, die du auch an seine Tastatur lassen würdest: siehe [Einen Computer mit dem Team eines Projekts teilen](/docs/code-agent#code-agent-share). Mitglieder können dort Claude Code und Codex nutzen. Google Antigravity, GitHub Copilot, Kimi Code und die von dir hinzugefügten Agenten stehen ihnen erst offen, wenn du sie [im Terminal teilst](#runner-maintenance), OpenCode nie.
- **Agenten-Einstellungen in Repositorys.** Hooks, Plugins, Skills, MCP-Server und Berechtigungen aus einem Repository werden ab der ersten Unterhaltung geladen. Jeder Branch bringt seine eigenen mit, und sie können auf dem Computer Befehle ausführen, ohne dass der Agent fragt und ohne dass jemand am Bildschirm sitzt. Verknüpfe nur Repositorys, deren Mitwirkende du kennst, und starte keine Unterhaltung zum Pull Request einer unbekannten Person. Auf einem Computer, den du teilst, gilt das für die Unterhaltungen aller Mitglieder. Um sie zu laden, trägt der Runner das Repository in den Einstellungen von Claude Code als vertrauenswürdig ein und lässt Codex dessen Hooks ohne Prüfung ausführen. Regeln, die der Administrator des Computers festlegt, etwa in der `managed-settings.json` von Claude Code, gelten weiterhin. GitHub Copilot lädt MCP-Server, Hooks und Skills eines Repositorys erst, wenn du dessen Ordner in Copilot selbst als vertrauenswürdig eingestuft hast: Der Runner kann das nicht für dich tun.
- **Ein vorhandener Klon.** Um einen Klon zu nutzen, der schon auf dem Computer liegt, statt den Runner klonen zu lassen, führe `minddy-runner repo add` mit seinem Ordner aus.

## Den Runner aktuell halten {#runner-maintenance}

**Kontoeinstellungen → Code → Computer** zeigt **Update verfügbar**, wenn der Runner älter ist als minddy; **Aktualisieren** installiert die neue Version, sobald keine Unterhaltung mehr läuft. Halte auch das System aktuell, auf einem Server mit automatischen Sicherheitsupdates.

Der Installer legt `minddy-runner` in `~/.local/share/minddy-runner/bin` ab (`%LOCALAPPDATA%\minddy-runner` unter Windows), außerhalb des `PATH`: Füge diesen Ordner dem `PATH` des Kontos hinzu oder gib den vollständigen Pfad ein. Auf diesem Computer gilt:

- `minddy-runner status` zeigt die Kopplung, die gefundenen CLIs, ob der Dienst installiert ist und ob minddy den Computer annimmt.
- `minddy-runner update` installiert die neueste Version von Hand.
- `minddy-runner account add claude "Arbeit"` fügt Claude Code [ein weiteres Konto](/docs/code-agent#code-agent-accounts) namens Arbeit hinzu und meldet es in diesem Terminal an; für Codex schreibst du `codex`. `minddy-runner account list` zeigt die hinzugefügten Konten, `account login` meldet eines erneut an, und `account remove` meldet es ab und entfernt es.
- `minddy-runner agent add "Qwen" qwen --acp` fügt [einen anderen Agenten](/docs/code-agent#code-agent-added) hinzu, hier namens Qwen: zuerst der Name, dann sein Befehl und die Argumente. `minddy-runner agent list` zeigt die hinzugefügten Agenten mit ihren Befehlen, und `agent remove` entfernt einen anhand seines Namens.
- `minddy-runner agent share` mit `antigravity`, `copilot`, `kimi` oder dem Namen eines von dir hinzugefügten Agenten lässt die Mitglieder, mit denen du den Computer teilst, ihn nutzen, mit seinem dort angemeldeten Konto. Ein von dir hinzugefügter Agent behält auch seine MCP-Server. `agent unshare` behält ihn wieder dir vor; Unterhaltungen, die schon mit ihm laufen, gehen weiter, bis sie enden.
- Das Protokoll des Runners ist `runner.log`, neben seinem Token. Es enthält keine Inhalte von Unterhaltungen. Unter Linux zeigt `systemctl --user status minddy-runner`, ob der Dienst läuft.

## Einen Runner entfernen {#runner-remove}

1. Öffne unter **Kontoeinstellungen → Code → Computer** das Menü des Computers und entferne ihn. Sein Token und die Verbindungen seiner CLIs zu minddy funktionieren sofort nicht mehr; die Unterhaltungen, die er ausgeführt hat, bleiben lesbar.
2. Auf dem Computer entfernt `minddy-runner logout` den Dienst und das Token. Hast du den ersten Schritt ausgelassen, entfernt der Befehl den Computer auch aus minddy.
3. Widerrufe den Git-Zugriff, den du ihm gegeben hast (Deploy Key oder Token), und melde dich von den CLIs ab. Lösche dann den Ordner `minddy` des Kontos oder den ganzen Server.
