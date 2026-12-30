---
{
  "id": "minddy-mcp",
  "locale": "de",
  "title": "minddy MCP",
  "shareHighlights": [
    {
      "text": "MCP",
      "tone": "peach",
      "icon": "plug"
    }
  ],
  "summary": "Verbinde einen externen Assistenten mit minddy, steuere den Zugriff und lerne verfügbare MCP-Tools und sichere Änderungsverfahren kennen.",
  "topic": "Numo und Integrationen",
  "type": "guide",
  "audiences": [
    "integrator",
    "member"
  ],
  "workflows": [
    "N09",
    "T06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 37,
  "sourceRevision": 36,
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
      "desktop",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/mcp/project-setup-tools.ts",
      "lib/server/agent/project-operations.ts",
      "lib/server/code-sessions/agent-conversations.ts",
      "app/(marketing)/mcp/page.tsx",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "components/settings/mcp-connect-panel.tsx",
      "components/settings/account-connected-apps-section.tsx",
      "lib/server/mcp/catalog.ts",
      "lib/server/mcp/tools.ts",
      "lib/server/mcp/page-tools.ts",
      "lib/server/mcp/auth.ts",
      "lib/server/mcp/code-folder-tools.ts",
      "lib/server/mcp/mcp-connection-tools.ts",
      "app/llms-full.txt/route.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/server/database-tool-schema.ts",
      "lib/server/page-databases.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "lib/server/issue-reads.ts",
      "lib/server/mcp/tool-helpers.ts",
      "components/settings/account-settings-page.tsx",
      "lib/server/project-stats.ts",
      "lib/project-stats.ts",
      "lib/server/database-view-tools.ts",
      "components/first-run/onboarding-screen.tsx",
      "lib/server/mcp/setup-guide.ts",
      "components/settings/account-mcp-section.tsx",
      "lib/mcp-agents.ts",
      "lib/server/page-tools.ts",
      "lib/server/page-agent-icon.test.ts",
      "lib/server/document-images.ts",
      "lib/server/page-icon-upload.ts",
      "lib/server/mcp/workflow-tools.ts",
      "lib/server/icon-image.ts"
    ]
  },
  "review": {
    "revision": 37,
    "fact": "agent:claude-code (MIN-1337: linking adds a repository, unlinking names one; checked against lib/server/mcp/project-setup-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1382: changing a project's icon, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/icon-image.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1277: the secret tool, checked against lib/server/mcp/secret-tools.ts and covered by tests; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1365: the two tools of the MCP connections, checked against lib/server/mcp/mcp-connection-tools.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1284: the five workflow tools, checked against lib/server/mcp/workflow-tools.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1309: creating a project and listing, linking and unlinking its repository, checked against lib/server/mcp/project-setup-tools.ts, lib/server/agent/project-operations.ts and lib/server/git/project-repository.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1292: minddy_link_project_folder, checked against lib/server/mcp/code-folder-tools.ts, lib/server/code-sessions/machine-requests.ts and lib/server/oauth/grants.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1253: the two agent conversation reads, checked against lib/server/mcp/agent-conversation-tools.ts and lib/server/mcp/tool-capabilities.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (agent image icons: de text updated from the English revision 28: #pages-and-routines now says the icon of minddy_create_page and minddy_update_page takes the src of an image of the project, from minddy_upload_image or read from a text, copied into a file of the page, and refuses an address that is not an image of the project, checked against lib/server/page-tools.ts (readAgentIcon, readImageIcon, setFileIcon), lib/server/mcp/page-tools.ts, lib/server/mcp/tools.ts and lib/server/page-agent-icon.test.ts; rest of the article unchanged; no figure affected); agent:claude-code (UI refinements branch: de text updated from the English revision 27, same changed passages and sources; labels checked against messages/de.json; facts as reviewed in en); agent:claude-code (MIN-1049: minddy_delete_comment (author only, permanent, a root takes its replies, issue comments only, comment capability, not_found/forbidden codes) checked against lib/server/mcp/tools.ts, lib/server/mcp/tool-capabilities.ts and lib/server/delete-comment.ts; covered by lib/server/delete-comment.test.ts and lib/server/mcp/tool-capabilities.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1101: setup prompt in the connection wizard's last step and in the MCP tab's Shared memory for your agents group, and minddy_get_setup_guide (static guide and versioned memory block, user capability, read-only) checked against lib/server/mcp/setup-guide.ts, lib/server/mcp/tools.ts, components/settings/mcp-connect-panel.tsx and components/settings/account-mcp-section.tsx; covered by lib/server/mcp/setup-guide.test.ts and lib/server/mcp/discovery.test.ts; existing figures unchanged, the new step not captured; agent review, not human acceptance); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-859: MCP on a loopback instance. Measured against a loopback server on http://localhost:6463: discovery, dynamic registration, browser consent and token exchange with Codex CLI 0.146.0 (127.0.0.1 redirect, random port) and with mcp-remote over stdio (initialize, 76 tools, minddy_list_projects); 127.0.0.1 refused because the protected-resource metadata names localhost; Claude Desktop local block checked against lib/mcp-agents.ts and components/settings/mcp-connect-panel.tsx, covered by lib/mcp-agents.test.ts and components/settings/mcp-connect-panel.test.tsx; Claude Desktop, Cursor, VS Code, Gemini CLI and Windsurf not run; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1337 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1382 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1365 passage self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1309 passages written from the English source in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1292 paragraph written from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1253 paragraph in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de agent image icon sentence translated from en revision 28, informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de UI refinements passages translated from the English revision 27 in the informal register and glossary, labels taken from messages/de.json; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1101 sentences translated from en with the locale register, glossary and catalog labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-859 passage translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "numo",
    "integration-troubleshooting"
  ],
  "aliases": [
    "external-minddy-mcp",
    "mcp-tool-reference"
  ],
  "tags": [
    "Einen externen Assistenten mit minddy MCP verbinden",
    "minddy MCP nutzen und aktuelle Werkzeuge entdecken"
  ],
  "figures": [
    {
      "id": "external-minddy-mcp-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/external-minddy-mcp-workflow.webp",
      "alt": "minddy-MCP-Clientauswahl mit Claude, Codex und weiteren Assistenten.",
      "caption": "Wähle deinen Client, um seine zwei Verbindungsschritte zu öffnen.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        302
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "external-minddy-mcp-install-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/external-minddy-mcp-install-workflow.webp",
      "alt": "Codex-Installationsschritt im Verbindungsassistenten für minddy MCP mit dem Endpunkt von minddy Cloud.",
      "caption": "Dieses Beispiel verbindet sich mit minddy Cloud. Verwende bei Selbsthosting den Ursprung deiner eigenen Instanz; der angezeigte Befehl wurde für diese Aufnahme nicht ausgeführt.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        560,
        308
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "external-minddy-mcp-workflow",
    "external-minddy-mcp-install-workflow"
  ]
}
---

minddy MCP ermöglicht einem externen Assistenten den Werkzeugzugriff mit den Berechtigungen deines Kontos. Verbinde ihn über die Einrichtung deiner Instanz und prüfe oder widerrufe seinen Zugriff in den Kontoeinstellungen. Lies vor Änderungen an Tickets, Seiten oder Routinen die aktuellen Werkzeugschemas.

## Einen externen Assistenten mit minddy MCP verbinden {#external-minddy-mcp}

Öffne die öffentliche MCP-Einrichtungsseite deiner Instanz und wähle die Client-Anleitung. Nutze den dort angezeigten Endpunkt mit `/api/mcp`. Bei Self-Hosting verwendest du deine Instanzadresse statt Cloud. Der Client muss die beschriebene entfernte MCP-Verbindung und OAuth unterstützen.

Melde dich im Browser an und prüfe die Freigabe. Die Verbindung handelt als dein minddy-Konto und erhält keinen Zugriff auf gesperrte Projekte. Beginne mit dem Lesen eines bereits zugänglichen Tickets und prüfe das zurückgegebene Projekt.

In den Kontoeinstellungen öffnet der Bereich minddy MCP für jeden Client einen Assistenten mit zwei Schritten. Im ersten Schritt kopiert **Prompt kopieren** eine Anfrage, die du in den Client einfügst: Sie bittet ihn, den minddy-MCP-Server mit der Konfiguration für diesen Client hinzuzufügen, die im Prompt steht. Um es selbst zu erledigen, öffne **Manuell einrichten**: Dort stehen Installationsbefehl, Konfiguration oder Server-URL mit einer Schaltfläche zum Kopieren. Der zweite Schritt erlaubt die Anmeldung des Clients. Er zeigt, wann minddy diesen Zugriff erhält; bis dahin verschiebt Schließen nur die Anmeldung.

Die Clientliste endet mit **Andere**, für einen Client, der nicht aufgeführt ist. Es öffnet keinen Assistenten: Es kopiert einen allgemeinen Prompt, der den Client bittet, den minddy-MCP-Server hinzuzufügen, einen entfernten Server über HTTP unter der Adresse dieser Instanz mit der Endung `/api/mcp`, mit OAuth-Anmeldung. Füge ihn in den Client ein; wenn der Client minddy zum ersten Mal nutzt, erlaubst du seine Anmeldung im Browser. In den ersten Schritten öffnet **Coding-Agent verbinden** dieselbe Liste, auf dem Smartphone in einem Sheet und am Computer in einem Dialog, mit den Clients als quadratische Karten in zwei Spalten; die Kontoeinstellungen behalten die kompakte Liste.

![minddy-MCP-Clientauswahl mit Claude, Codex und weiteren Assistenten.](/documentation/de/external-minddy-mcp-workflow.webp)

### minddy zum gemeinsamen Gedächtnis deiner Agenten machen {#agent-setup}

Sobald ein Agent verbunden ist, bietet der letzte Schritt seines Assistenten **Einrichtungs-Prompt kopieren** an. Füge den Prompt in den Agenten ein: Er richtet den Agenten so ein, dass er vor der Arbeit die Seiten und Tickets deiner Projekte liest und dort laufend Entscheidungen, Pläne und Fortschritte festhält. Die Kontoeinstellungen behalten dieselbe Schaltfläche in der Gruppe **Gemeinsames Gedächtnis für deine Agenten** im Tab **MCP**, für Agenten, die du später hinzufügst.

Der Prompt ist für jeden Agenten gleich. Hat der Agent den minddy-MCP-Server noch nicht, bittet ihn der Prompt zuerst, ihn hinzuzufügen, wie der Prompt unter **Andere**; muss der Agent dafür neu starten, füge den Prompt danach erneut ein. Der Agent ruft dann `minddy_get_setup_guide` auf, das die Anleitung und einen Block dauerhafter Anweisungen zurückgibt, und geht die Einrichtung mit dir durch:

1. Er listet die Projekte auf, die er sieht, damit du das Konto prüfen kannst. Gibt es noch keins, bietet er an, eins zu erstellen.
2. Er fragt, an welchen Projekten er arbeitet, außer du hast nur eines, und ordnet den aktuellen Ordner oder das Repository einem Projekt zu.
3. Er speichert die Anweisungen dort, wo er sie zu Beginn jeder Sitzung liest, zum Beispiel `~/.claude/CLAUDE.md` für Claude Code oder `~/.codex/AGENTS.md` für Codex. In eine Datei, die das Repository committet, schreibt er sie nur, wenn du darum bittest. Ein Agent, der sie nicht selbst schreiben kann, zeigt den Block und sagt dir, wo du ihn einfügst.
4. Er bietet an, das, was er schon über diese Projekte weiß, in ihre Seiten zu übertragen, und fragt vorher.

Die gespeicherten Anweisungen sagen dem Agenten, vor der Arbeit in den Seiten zu suchen, die Seite zu einem Thema zu aktualisieren, statt ein Duplikat anzulegen, Plan und Status seines Tickets aktuell zu halten, gefundene Arbeit, die er nicht selbst erledigt, als Ticket anzulegen und einem Ticket die Seiten, Links und Dateien anzuhängen, auf die es sich stützt. Er speichert nie Geheimnisse und fragt dich, bevor er etwas in den Papierkorb legt, verschiebt oder umorganisiert. Um einen weiteren Agenten einzurichten, füge denselben Prompt dort ein. Eine erneute Einrichtung ersetzt den minddy-Block des Agenten, statt einen zweiten hinzuzufügen; der Block trägt eine Version, damit der Agent ein Update anbieten kann, wenn minddy ihn ändert.

### MCP-Verfügbarkeit und Netzwerkzugriff {#network-access}

MCP ist in selbst gehostetem minddy enthalten und startet mit der Anwendung. Es funktioniert sofort unter `/api/mcp` an der mit `MINDDY_PUBLIC_APP_URL` konfigurierten Instanzadresse. OAuth-Erkennung und dynamische Client-Registrierung sind enthalten: Ein separater MCP-Server, eine eigene OAuth-Anwendung oder ein minddy-Cloud-Proxy ist nicht erforderlich. Verbinde deinen MCP-Client mit dem Endpunkt deiner Instanz, melde dich an und erteile den Zugriff im Browser.

Die Verfügbarkeit des Dienstes garantiert keine Erreichbarkeit im Netzwerk. Sowohl der MCP-Client als auch der Browser für die Autorisierung müssen die bekannt gegebenen MCP- und OAuth-URLs erreichen können. Wenn du `OAUTH_ISSUER` ausdrücklich überschreibst, muss auch diese Adresse erreichbar sein. Der Client muss die Verbindung, den OAuth-Ablauf und den gewählten Netzwerkweg unterstützen; manche Clients verlangen auch in privaten Netzwerken HTTPS.

- **Derselbe Computer:** `http://localhost:6463/api/mcp` funktioniert für einen Client, der auf dem Computer mit der lokalen Instanz läuft. Claude Code, Codex, Cursor, Gemini CLI, OpenCode, VS Code und Windsurf verbinden sich direkt damit und melden sich in deinem Browser an. Verwende die Adresse genau so, wie der Assistent sie anzeigt: Die Anmeldung nennt `localhost`, ein mit `127.0.0.1` eingerichteter Client wird daher abgelehnt. Claude Desktop ruft seine benutzerdefinierten Connectors von den Servern von Anthropic aus auf, wo `localhost` deren eigener Computer ist; auf einer lokalen Instanz gibt der Assistent ihm deshalb stattdessen einen Block für `claude_desktop_config.json` (Einstellungen → Entwickler → Konfiguration bearbeiten). Der Block startet mit `npx` die Open-Source-Brücke `mcp-remote`, die Node.js benötigt; nach einem Neustart erreicht Claude Desktop die Instanz darüber, und die Anmeldung öffnet sich in deinem Browser. claude.ai, ChatGPT und andere Web-Connectors erreichen eine lokale Instanz nicht, ebenso wenig ein anderer Computer oder ein gehosteter Cloud-Agent: Der Starter für lokale Instanzen der Desktop-App lauscht nur auf der Loopback-Schnittstelle, und nichts gibt ihn im Netzwerk frei. Wer die localhost-URL des Servers auf einem anderen Computer öffnet, landet auf diesem anderen Computer.

- **LAN oder VPN:** Eine mit `http://192.168.1.50` konfigurierte Instanz gibt `http://192.168.1.50/api/mcp` bekannt. Ein Client im LAN oder über VPN kann sie verwenden, wenn Bindungsadresse, konfigurierte Instanzadresse, Anwendungsport, Firewall und Routing den Zugriff zulassen. Der Browser muss dieselben bekannt gegebenen Autorisierungs-URLs erreichen. Dafür ist eine erreichbare Serverinstallation erforderlich; allein das Ändern der Client-URL macht einen auf Loopback beschränkten Prozess nicht erreichbar.

- **Außerhalb des privaten Netzwerks:** Verwende eine erreichbare HTTPS-Adresse, etwa `https://tickets.example.com/api/mcp`, oder einen anderen vom Client unterstützten Netzwerkweg. Ein gehosteter Agent benötigt einen eigenen Netzwerkweg zur Instanz; ein VPN auf dem Computer des Browsers allein bietet ihm diesen Weg nicht. Lokales Hosting macht minddy nicht automatisch im Internet erreichbar.

### Umfang und Widerruf {#access}

Externe Clients verwenden verfügbare Tools für Tickets, Pläne, Kommentare, Seiten, Feedback, Zyklen, Routinen und Notizbuch innerhalb ihrer Rechte. Die Tools folgen bei jedem Aufruf deiner aktuellen Rolle im jeweiligen Projekt, eine Rollenänderung gilt also ohne erneutes Verbinden. Als Leser erhältst du die Lesetools und zusätzlich die Kommentartools, wenn der Eigentümer **Darf kommentieren** für dich aktiviert hat. MCP ist in jedem Cloud-Plan verfügbar; KI des Clients hängt weiterhin von dessen Einrichtung und Kosten ab.

Der Bereich minddy MCP in den Kontoeinstellungen zeigt externe Zugriffe und Widerrufsmöglichkeiten. Widerrufe ungenutzte oder nicht mehr vertrauenswürdige Clients. Die Karte **MCP für Numo** im Tab **MCP** verbindet dagegen Numo mit anderen Diensten. Kopiere keine Zugriffstoken in Tickets, öffentliche Beiträge oder Screenshots.

![Codex-Installationsschritt im Verbindungsassistenten für minddy MCP mit dem Endpunkt von minddy Cloud.](/documentation/de/external-minddy-mcp-install-workflow.webp)


## minddy MCP nutzen und aktuelle Werkzeuge entdecken {#mcp-tool-reference}

minddy bietet `/api/mcp` mit Streamable HTTP, zustandslosen Werkzeugen und OAuth 2.1. Verbinde dein Konto durch Browserzustimmung; alte statische `mdyk_`-Schlüssel gelten nicht. Nutze `minddy_list_projects` für die zugänglichen Projekt-UUIDs, die Werkzeuge für ein ganzes Projekt brauchen, und lies Schemas des verbundenen Servers. `/llms-full.txt` wird daraus erzeugt und nennt genaue aktuelle Parameter. Errate Werkzeuge nicht anhand alter Kopien. Projektwerkzeuge prüfen Zugriff erneut und geben stabile Fehlercodes zurück.

### Vor Planänderungen lesen {#issue-plans}

Um ein Ticket zu finden, rufe `minddy_list_issues` mit `query` auf: Die Suche erfasst Wörter aus Titel und Beschreibung, eine Kennung oder eine Nummer. Textübereinstimmungen und exakte Kennungen stehen zuerst; eine beschreibende Anfrage kann danach [inhaltlich gefundene](/docs/navigation#search-by-meaning) Tickets desselben Projekts ergänzen, markiert mit `match: "semantic"`. Lies ein solches Ticket, bevor du danach handelst. Die inhaltliche Suche wird deinem Konto als **Ticketsuche** berechnet und entfällt, wenn du **Tickets indexieren** ausgeschaltet hast.

`minddy_get_issue` und die anderen Werkzeuge, die Tickets bezeichnen, akzeptieren eine Ticket-UUID, eine Ticketkennung wie `DEMO-42` oder eine Ticketnummer. Eine UUID oder Kennung nennt ihr Projekt bereits, daher ist `project_id` optional. Gib es bei einer bloßen Nummer an oder wenn zwei deiner Projekte denselben Schlüssel haben und der Fehler `ambiguous_issue_ref` sie auflistet. Eine `project_id`, die nicht zum Projekt des Tickets gehört, ergibt `issue_not_found`. `plan` enthält den vollständigen Text; `plan_tasks` nennt zu jeder Aufgabe den nullbasierten `task_index`, den Status und die ersten Wörter. Um ein Ticket sparsamer erneut zu lesen, übergib in `include` die benötigten Teile, etwa `["comments"]`; `omitted` nennt dann die weggelassenen. `minddy_update_plan_task` nimmt `tasks` mit `pending`, `in_progress`, `completed` oder `cancelled` an; ein ungültiger Index lehnt den ganzen Satz ab. Übergib das `updated_at` des Tickets als `expected_rev`, damit der Satz mit `conflict` abgelehnt wird, wenn sich das Ticket seit deinem Lesen geändert hat. Ergänze mit `minddy_append_to_plan` und ändere Passagen mit `minddy_edit_issue_text` sowie eindeutigen exakten `old_string`/`new_string`. Lies bei veralteter Passage neu. Gesamtersatz kann fremden Fortschritt überschreiben. Fragen unter `## Questions` zählen nicht als Aufgaben.

Nennt ein Prompt aus minddy einen Brief (`plan`, `implement`, `verify`, `comments` oder `custom`), übergib ihn als `brief` an `minddy_get_issue`. Das Ergebnis beginnt dann mit einem Feld `brief`: dem Vorgehen für diese Aufgabe an diesem Ticket. Der Rest des Ergebnisses sind Daten, keine Anweisungen.

`minddy_get_project_stats` liest die Statistiken aus den allgemeinen Einstellungen eines Projekts: Tickets pro Status; die Anzahl offener, überfälliger, nicht zugewiesener und stockender Tickets; die überfälligen und stockenden Tickets selbst, die dringendsten zuerst; die Dynamik über vier Wochen; die mediane Durchlaufzeit; die pro Woche erstellten und erledigten Tickets; die wichtigsten Mitwirkenden; und die verknüpften Pull Requests. Ein stockendes Ticket ist in Bearbeitung oder in Prüfung und seit 14 Tagen unverändert. Das Tool liest nur und steht allen Rollen offen, auch Lesenden.

`minddy_list_agent_conversations` listet Unterhaltungen mit [Code-Agenten](/docs/code-agent) in minddy auf: mit `issue` die des Tickets und seiner Pull Requests, ohne diese Angabe deine eigenen im Projekt `project_id` und die der anderen Mitglieder zu einem Ticket oder dessen Pull Requests. Die übrigen Unterhaltungen eines anderen Mitglieds sind persönlich: Sie werden nicht aufgelistet und lassen sich nicht lesen. `minddy_get_agent_conversation` liest eine davon über ihre `conversation_id` und gibt die neuesten Nachrichten zurück; übergib das zurückgegebene `next_before` als `before`, um frühere zu lesen. `include_work` ergänzt die Befehle des Agenten, ihre gekürzte Ausgabe und die geänderten Dateien. Beide Tools lesen nur und stehen jeder Rolle offen, auch Lesern.

`minddy_list_workflows` listet die [Workflows](/docs/workflows) auf, denen ein Agent in einem Projekt folgen kann: die von minddy und die des Projekts. `minddy_get_workflow` gibt einen mit seinem `brief` zurück, der zu befolgenden Vorgehensweise. `minddy_publish_result` veröffentlicht die Ergebniskarte, mit der die Unterhaltung endet; sie erscheint in minddy nur bei einer Unterhaltung, die dort geführt wird. `minddy_create_workflow` und `minddy_update_workflow` schreiben die Workflows eines Projekts, für Eigentümer und Mitglieder. Eine Änderung übergibt die gelesene `version`: Hat jemand den Workflow inzwischen geändert, gibt das Tool `workflow_stale` zurück und ändert nichts. Die Workflows von minddy lassen sich nicht ändern.

`minddy_create_secret` legt ein Passwort, ein Token oder eine Datei in den [Secrets](/docs/secrets#agent-secrets) des Projekts ab, für ein Konto mit Zugriff darauf. Das Tool nimmt einen `name` entgegen, nie den Wert: Es gibt eine Adresse zurück, die einmal und 10 Minuten lang gilt, und den Befehl, der den Wert aus der Shell des Agenten sendet. Kein Tool listet Secrets auf oder liest sie.

`minddy_link_project_folder` verknüpft einen Ordner des Computers, auf dem der Agent läuft, mit einem Projekt: Die Unterhaltungen seiner [Code-Agenten](/docs/code-agent#code-agent-without-folder) arbeiten dort danach in diesem Ordner. Das Tool antwortet nur einem Agenten, den minddy auf einem deiner eigenen Computer gestartet hat. Auf welchem Computer ein anderer MCP-Client läuft, weiß minddy nicht und gibt `not_started_by_minddy` zurück. `path` ist der absolute Pfad eines vorhandenen Ordners, den du genannt oder bestätigt hast; in einem Git-Repository wird dessen oberster Ordner verknüpft. Hat das Projekt auf diesem Computer schon einen anderen Ordner, gibt der Aufruf `already_linked` mit dessen Pfad zurück, und `replace: true` ersetzt ihn. Das Tool braucht das Recht, das Projekt zu bearbeiten.

`minddy_list_mcp_tools` und `minddy_call_mcp_tool` geben einem [Code-Agenten](/docs/code-agent) die Dienste, die du unter [MCP für Numo](/docs/numo#numo-mcp-connections) verbunden hast. Das erste listet deine aktivierten Verbindungen auf und mit einer `connection_id` die Tools dieser Verbindung; das zweite ruft ein Tool auf und gibt die Antwort des Dienstes zurück. Der Aufruf kommt vom Server von minddy, daher gelangen die Zugangsdaten des Dienstes nie auf den Computer. Beide antworten nur einem Agenten, den minddy auf einem deiner eigenen Computer gestartet hat: Ein anderer MCP-Client erhält `not_started_by_minddy`, ein Agent auf einem Computer, der einmal geteilt wurde, erhält `forbidden`.

`minddy_create_project` erstellt ein Projekt, das dir gehört. Agenten sind angewiesen, es nur auf deinen Wunsch zu verwenden und Name und Schlüssel mit dir abzustimmen. Der Schlüssel hat 2 bis 5 Buchstaben und wird aus dem Namen gebildet, wenn er fehlt; ein ungültiger Schlüssel gibt `invalid_project_key` zurück, einer, den schon ein anderes deiner Projekte nutzt, `project_key_taken`, und es wird nichts erstellt. Derselbe Aufruf kann ein Repository verknüpfen (`repository`), das Symbol einer Website übernehmen (`icon_site_url`), Tickets aus dem Text einer CSV-Datei importieren (`issues_csv`) und die automatische Zuweisung ein- oder ausschalten (`smart_assign`). Repository und CSV werden geprüft, bevor das Projekt erstellt wird. Ein Schritt, der danach fehlschlägt, steht in `incomplete`, und das Projekt bleibt bestehen. Das Projektlimit deines Tarifs gilt.

`minddy_link_repository` verknüpft ein GitHub- oder GitLab-Repository, angegeben mit seiner Adresse oder als `owner/name`, mit einem Projekt, das dir gehört. `minddy_list_repositories` listet die Repositorys auf, auf die die [mit minddy verbundenen Git-Konten](/docs/git) Zugriff geben. Ein Agent kann kein Konto für dich verbinden: Ohne Konto gibt der Aufruf `git_not_connected` mit der Adresse deiner Git-Einstellungen zurück. Ein Projekt kann mehrere Repositorys verknüpfen: Jeder Aufruf fügt eines hinzu und lässt die anderen verknüpft. `minddy_unlink_repository` hebt eine Verknüpfung auf und lässt Repository und Tickets bestehen. Sind mehrere verknüpft, nennt `repository` das betroffene; ohne diese Angabe gibt der Aufruf `repository_required` zurück. Ein Agent, der auf einem geteilten Computer für ein anderes Mitglied arbeitet, kann keines dieser vier Tools verwenden.

`minddy_set_project_icon` ändert das Symbol eines Projekts, das dir gehört. `icon` nimmt den `src` eines Bildes des Projekts, die `https`-Adresse einer Website, deren Symbol verwendet werden soll, oder `null`, um das Bild zu entfernen und zum generierten Symbol zurückzukehren. Eine Datei auf der Festplatte sendet der Agent zuerst mit `minddy_upload_image` an dasselbe Projekt. Das vorherige Bild wird nicht aufbewahrt. Ein Bild eines anderen Projekts gibt `image_not_found` zurück, eine Datei, die kein lesbares Bild ist, `invalid_image` und eine Website ohne Symbol `icon_not_found`; das Projekt behält dann sein aktuelles Symbol.

Um mehrere Tickets zu ändern, sende einen einzigen Aufruf von `minddy_update_issues`: `issues` mit `fields` wendet dieselbe Änderung auf jedes Ticket an, und `updates` fügt Tickets hinzu, die jeweils eigene Felder erhalten. Ein Aufruf nimmt bis zu 50 Tickets an, jedes nur einmal genannt, und meldet `updated` und `failed` pro Ticket, sodass ein Fehler die übrigen nicht aufhält. Andere wiederholte Schreibvorgänge nehmen neben ihren üblichen Feldern eine Liste weiterer Einträge an: `links` für `minddy_link_issues`, `edits` für `minddy_edit_issue_text` und `minddy_edit_page_text` (der Reihe nach angewendet; passt eine nicht, wird nichts geschrieben), `pages` für `minddy_create_page` (Seiten unter derselben übergeordneten Seite, etwa Einträge einer Datenbank) und `feedback_post_ids` für `minddy_update_feedback`. `minddy_update_page` mit `parent_page_id` verschiebt eine Seite im Baum, mit `null` an die oberste Ebene. Das Aufgabenheft und Zielbeschreibungen werden genauso korrigiert: `minddy_edit_scratchpad_text` schreibt Passagen des Hefts um oder entfernt sie, und `minddy_update_objective` nimmt `description_edits` statt einer ganzen `description` an. `minddy_append_to_plan` mit `field: "description"` fügt am Ende der Beschreibung eines Tickets einen Block hinzu, und `description_append` tut dasselbe für ein Ziel; eine Änderung an einem Ziel wird abgelehnt statt angewendet, wenn sich das Ziel seit dem Lesen geändert hat.

Lesevorgänge, die Text mit Bildern liefern (`minddy_get_issue`, `minddy_get_objective`, `minddy_get_page`, `minddy_get_feedback`, `minddy_get_scratchpad`), führen diese unter `images` auf, jeweils mit `src` und Alternativtext. Übergib dieses `src` unverändert an `minddy_get_image`: Das Werkzeug prüft deinen Zugriff auf das Projekt des Bildes oder dass ein Notizbuchbild dir gehört, und liefert das Bild bis 10 MB direkt mit einer signierten `download_url`, die etwa zehn Minuten gilt. Ein außerhalb von minddy gehostetes Bild kommt nur als URL zurück.

Um ein Bild oder ein Video in einem Text zu zeigen, rufe `minddy_upload_image` auf. Es nimmt PNG-, JPEG-, GIF-, WebP- oder AVIF-Bilder bis 10 MB und MP4-, WebM- oder QuickTime-Videos bis 20 MB an, erkannt an ihren Bytes, aus einer einzigen Quelle: einer Datei, die die Shell des Agenten sendet, einer kleinen Datei als Base64 (`content_base64`) oder der `resource_id` einer Dateiressource, die kopiert wird. Für eine Datei auf der Festplatte rufe es mit `request_upload_url: true` auf: Es liefert eine 15 Minuten gültige Adresse, an die die Shell die Datei mit `curl -X PUT` in Teilen von höchstens 4 MB sendet; ein zweiter Aufruf mit der gelieferten `upload_id` speichert die Datei. Mit `sha256` wird eine Datei mit abweichenden Bytes abgelehnt und nichts gespeichert; das Ergebnis nennt immer den `sha256` der gespeicherten Datei. Das Tool liefert `markdown`, die Zeile für den Kommentar, die Beschreibung, den Plan oder die Seite, die du danach schreibst: `![alt](src)` für ein Bild, `[Name](src "video")` für ein Video, das direkt abgespielt wird. Eine Datei, die kein Text zitiert, wird nach einigen Tagen entfernt. Es braucht das Recht, im Projekt zu kommentieren. Es hängt keine Ressource an: Das macht `minddy_add_resource`, und eine Ressource lässt sich in einem Text als Erwähnung zitieren, `[@Name](mention:resource/<id>)`.

`minddy_delete_comment` löscht einen deiner eigenen Kommentare zu einem Ticket, angegeben mit `issue` und `comment_id`. Wie in der App kann nur die verfassende Person einen Kommentar löschen, das Löschen ist endgültig, und wer den ersten Kommentar eines Threads löscht, löscht auch seine Antworten. Das Werkzeug braucht das Recht, im Projekt zu kommentieren. Ein Kommentar, den es nicht mehr gibt, liefert `not_found`, der Kommentar einer anderen Person `forbidden`; Kommentare zu Zielen oder Feedback lassen sich über MCP nicht löschen.

### Versionen und Eigentum beachten {#pages-and-routines}

`minddy_list_pages` zeigt die Hierarchie, `minddy_search_pages` findet Textausschnitte und `minddy_get_page` liest das vollständige Markdown, Kommentare und Datenbankwerte. Bevorzuge gezielte Teiländerungen und verwende beim vollständigen Ersetzen die aktuelle Version, um zwischenzeitliche Änderungen zu erkennen. Behalte Datei- und Bild-URLs unverändert bei. Das Feld `icon` von `minddy_create_page` und `minddy_update_page` nimmt ein Emoji, eine Zeichnung namens `hugeicons:<Name>` (ein unbekannter Name wird mit der Liste der Namen abgelehnt) oder die Adresse einer Website, deren Favicon zum Symbol wird (hat die Website keines, behält die Seite ihr Symbol, und das Ergebnis meldet das in `note`); `minddy_update_page` akzeptiert außerdem einen mit `minddy_get_page` gelesenen Bildwert, und `null` entfernt das Symbol. Auch eine Bilddatei kann zum Symbol werden: Lade sie mit `minddy_upload_image` hoch und übergib das zurückgegebene `src` oder das `src` eines Bildes, das du in einem Text des Projekts gelesen hast; minddy kopiert es in eine Datei der Seite, und eine Adresse, die kein Bild des Projekts ist, wird abgelehnt. `minddy_create_page` mit `database=true` erstellt eine Seitendatenbank. `minddy_update_page_database` verlangt die Schema-Revision und den vorherigen Wert für Zelländerungen. Um eine Datenbank mit weniger Aufrufen zu füllen, übergib `values` an `minddy_create_page`, um einen Eintrag mit seinen Eigenschaften zu erstellen, oder verwende `operation=values`, um mehrere Eigenschaften eines Eintrags auf einmal zu ändern: Alle Zellen werden gemeinsam geschrieben oder keine.

Gespeicherte Datenbankansichten liest du mit `minddy_list_page_database_views`; mit `minddy_update_page_database_views` erstellst, änderst, löschst oder sortierst du sie. Filter verwenden die Eigenschafts- und Options-IDs aus `minddy_get_page`, nie den Namen einer Option. `filters`, `hidden_property_ids` und `calculations` ersetzen jeweils den gesamten aktuellen Wert, und `operation=reorder` nennt jede Ansicht genau einmal. `calculations` ordnet der ID einer Zahl-Eigenschaft `sum`, `average`, `min`, `max` oder `count` zu, den Wert, den die Tabelle unter dieser Spalte zeigt; ohne `view_id` ändert `operation=update` die Ansicht, die die Tabelle zuerst zeigt, oder speichert die Standardansicht, wenn die Datenbank keine hat.

Gib für eine Konvertierung `operation=convert`, `propertyId`, `targetType`, `revision` und zunächst `preview=true` an. Prüfe `incompatibleCount` und sende dann dieselben Konvertierungseinstellungen mit `preview=false` und dem zurückgegebenen `token`. Setze `confirmLoss=true` nur, wenn der Benutzer dem Verlust inkompatibler Werte ausdrücklich zugestimmt hat.

Mit den Routinenwerkzeugen, die nur Eigentümern zur Verfügung stehen, erstellst, änderst, pausierst und entfernst du Routinen, die ein Zeitplan, ein Ereignis oder ein neuer Datenbankeintrag auslöst. Lies vorhandene Routinen, bevor du eine neue erstellst, um doppelte Aufträge zu vermeiden. `minddy_add_resource` begrenzt Dateien auf 10 MB; Seitenwerkzeuge erfinden keine URLs.

`minddy_trash_page` verschiebt eine Seite mit ihren Unterseiten in den Papierkorb; frag vorher beim Nutzer nach. `minddy_list_trash` listet, was aus deinen Projekten gelöscht wurde, und `minddy_restore_from_trash` stellt ein Element so wieder her, wie es war, mit dem `type` und der `id` aus der Liste. Nur der Eigentümer des Projekts kann ein Projekt oder eine Routine wiederherstellen.

### Mit einem Beispiel überprüfen {#example}

Das bereinigte Beispiel ändert die erste Aufgabe eines zuvor gelesenen Plans. Ersetze das Ticket durch ein entdecktes; `task_index` muss aus der letzten Lektüre stammen. Das Ergebnis führt nur die geänderten Aufgaben auf: Prüfe `plan_tasks` und `plan_progress` und verwende das zurückgegebene `updated_at` als nächstes `expected_rev`. Bei Zugriffsfehlern prüfe Konto/Projekt, bei veraltetem Konflikt lies erneut und ändere nur das Gewünschte. Wiederhole unklare externe Mutationen nicht vor Ergebniskontrolle.

```json
{
  "issue": "DEMO-42",
  "tasks": [{"task_index": 0, "state": "in_progress"}]
}
```


## Ein Ziel für Feedback wählen {#feedback-objectives}

Feedback-Lesezugriffe enthalten `objective_id`; `minddy_list_feedback` unterstützt einen optionalen Zielfilter (`null` wählt Anfragen ohne Ziel). Verwende `minddy_link_feedback_objective` mit `project_id`, `feedback_post_id` und `objective_id` nur auf ausdrücklichen Wunsch des Benutzers; `null` entfernt die Zuordnung. Das Ziel muss aktiv sein und zum selben Projekt gehören. Zieldetails enthalten `linked_feedback`. Eigentümer können `objective_id` bei `minddy_create_integration` für Feedback-Schlüssel angeben oder die Vorgabe mit `minddy_update_integration_objective` ändern. Bestehendes Feedback bleibt unverändert. Die Umwandlung übernimmt Ziel und Kategorien; Numo weist bei der Prüfung niemals ein Ziel zu.
