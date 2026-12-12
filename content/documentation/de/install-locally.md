---
{
  "id": "install-locally",
  "locale": "de",
  "title": "Lokale Instanzen",
  "summary": "Installiere eine private lokale Instanz aus der Desktop-App oder öffne einen vorbereiteten Klon, mit Node.js 24.22.3 oder einer neueren 24.x-Version, pnpm 10.28.0, Git, Supabase CLI und laufendem Docker-Daemon.",
  "topic": "Instanz betreiben",
  "type": "tutorial",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 17,
  "sourceRevision": 17,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-12",
  "compatibility": {
    "version": "0.50.0 (MIN-1096 release review)",
    "editions": [
      "self-hosted"
    ],
    "profiles": [
      "full",
      "managed",
      "source",
      "local"
    ],
    "evidence": [
      "docs/self-hosting.md",
      "scripts/self-hosting-local.mjs",
      "content/knowledge/self-hosting.md",
      "app/api/mcp/route.ts",
      "lib/site.ts",
      "lib/server/app-origin.ts",
      "lib/server/oauth/issuer.ts",
      "app/api/oauth/register/route.ts",
      "lib/server/oauth/metadata.ts",
      "lib/desktop/local-installer.ts",
      "desktop/src/local-installer.ts",
      "lib/desktop/local-toolchain.ts",
      "desktop/src/local-toolchain.ts",
      "components/desktop/server-choice.tsx",
      "components/desktop/server-choice-entry.tsx",
      "lib/desktop/server-choice.ts",
      "desktop/src/main.ts",
      "desktop/src/menu.ts",
      "components/auth/auth-chrome.tsx",
      "lib/desktop/local-account.ts",
      "desktop/src/local-account.ts",
      "lib/desktop/local-encryption.ts",
      "desktop/src/local-encryption.ts",
      "components/auth/auth-entry.tsx",
      "lib/local-owner-admin.ts",
      "lib/desktop/local-reauth.ts",
      "components/settings/local-account-password.tsx",
      "scripts/bootstrap-supabase.mjs",
      "scripts/local-supabase-secrets.mjs",
      "desktop/src/local-stack-secrets.ts",
      "deploy/self-hosted/scheduler.mjs",
      "lib/scheduled-jobs.ts"
    ]
  },
  "review": {
    "revision": 17,
    "fact": "agent:claude-code (MIN-865: scheduled work on a local instance, checked against scripts/self-hosting-local.mjs, deploy/self-hosted/scheduler.mjs and their tests; not walked through in the desktop app; diagram kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 1 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 desktop app first launch on the single sign-in and sign-up screen: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx and desktop/src/main.ts; no installation run; existing figures kept); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1141 local instance encryption: checked against lib/desktop/local-encryption.ts, desktop/src/local-encryption.ts, desktop/src/local-installer.ts and scripts/self-hosting-encryption.mjs; no installation run; existing figures kept); agent:claude-code (MIN-857: local owner admin access without a second factor, Set my password and the TOTP restart at start, checked against lib/local-owner-admin.ts, desktop/src/local-runtime.ts, desktop/src/local-account.ts, components/settings/local-account-password.tsx and scripts/bootstrap-supabase.mjs; no installation run; existing figures kept); agent:claude-code (MIN-1142: per-installation Supabase keys, the loopback Docker network and the restart of existing instances, checked against scripts/local-supabase-secrets.mjs, scripts/bootstrap-supabase.mjs, desktop/src/local-stack-secrets.ts and the Supabase CLI 2.115.0 source; no installation run; existing figures kept)",
    "language": "agent:claude-code (de MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 desktop first-launch step, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1141 encryption passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-857 local admin and password passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1142 Supabase keys and loopback passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-12"
  },
  "related": [
    "workspace-encryption",
    "self-hosted-diagnostics"
  ],
  "aliases": [],
  "tags": [
    "Eine lokale Instanz aus der Desktop-App starten"
  ],
  "figures": [
    {
      "id": "install-locally-flow",
      "kind": "diagram",
      "src": "/documentation/de/install-locally-flow.svg",
      "alt": "Diagramm: Desktop-App wählt den Klon. Loopback-Anwendung: Port 6463. Minimales Supabase und dauerhafte Daten. Beenden stoppt App und Backend.",
      "caption": "Die Desktop-App steuert die lokalen Dienste des gewählten Klons, während ihre Daten dauerhaft gespeichert bleiben.",
      "revision": 17,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Desktop-App wählt den Klon"
          },
          {
            "title": "Loopback-Anwendung: Port 6463"
          },
          {
            "title": "Minimales Supabase und dauerhafte Daten"
          },
          {
            "title": "Beenden stoppt App und Backend"
          }
        ]
      }
    },
    {
      "id": "install-locally-wizard",
      "kind": "screenshot",
      "src": "/documentation/de/install-locally-wizard.webp",
      "alt": "Öffentlicher Installationsassistent mit ausgewähltem Profil für diesen Computer.",
      "caption": "Wähle die persönliche Installation, wenn die Desktop-App die lokalen Dienste verwalten soll.",
      "revision": 17,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        944,
        763
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "install-locally-flow"
  ]
}
---

## minddy auf diesem Computer installieren {#install-locally}

Eine lokale Instanz betreibt minddy mit einem minimalen Supabase in Docker auf einem einzigen Computer, zur Erprobung oder für die persönliche Nutzung. Ihre Daten bleiben auf diesem Computer, und die Desktop-App startet und beendet ihre Dienste. Sie verwendet Git, Node.js 24.22.3 oder eine neuere 24.x-Version, `pnpm` 10.28.0, Supabase CLI und einen laufenden Docker-Daemon. Die Desktop-App installiert, was davon fehlt; ein selbst vorbereiteter Klon braucht diese Werkzeuge vorab. Plane mindestens 4 GB freien RAM, zwei CPU-Kerne und 10 GB freien SSD-Speicher ein; empfohlen sind 8 GB, vier Kerne und 20 GB. Installiere zuerst die signierte Desktop-App von der Downloadseite. Windows verwendet den Microsoft Store; macOS und Linux haben eigene Downloads.

Die Desktop-App enthält ein Installationsprogramm, das den gesamten Ablauf für dich ausführt:

1. Öffne die Desktop-App. Sie startet mit minddy Cloud: Beim ersten Start öffnet sich dessen Bildschirm **Anmelden oder registrieren**. Klicke unten auf diesem Bildschirm auf **minddy selbst hosten**. Bist du angemeldet, öffnest du denselben Bildschirm mit **Connect to a Server…** im nativen Menü minddy (das native Menü ist englisch; unter Windows und Linux blendet Alt die Menüleiste ein) oder über **Kontoeinstellungen** → **Einstellungen** → **Desktop-App** → **Verbundener Server** → **Ändern…**.
2. Wähle in **minddy selbst hosten** die Option **Auf diesem Computer installieren**.
3. Unter **Voraussetzungen** prüft die App Git, Node.js 24, pnpm, Supabase CLI und Docker. Ein fehlendes Werkzeug zeigt **Nicht gefunden, wird installiert**, ein älteres Node.js **Version … gefunden; Node.js 24 wird für minddy installiert**. Ein installiertes, aber gestopptes Docker zeigt **Installiert, läuft aber nicht, wird gestartet**. Du musst vorher nichts installieren: **Installieren** übernimmt das. **Erneut prüfen** wiederholt die Prüfung.
4. Prüfe den **Installationsordner**. Standardmäßig ist es ein Ordner `minddy` in deinem Benutzerordner; mit **Auswählen…** wählst du einen anderen. Enthält der gewählte Ordner bereits andere Dateien, installiert die App in einen Ordner `minddy` darin.
5. Klicke auf **Installieren**. Die App fragt nach keiner E-Mail: Ein Hinweis erklärt, dass minddy dein Konto auf diesem Computer erstellt und dich selbst anmeldet.
6. Lass das Fenster geöffnet, während die Schritte laufen. Fehlende Werkzeuge kommen zuerst, jedes als eigener Schritt: **Git installieren**, **Node.js 24 installieren**, **pnpm installieren**, **Supabase CLI installieren**, dann **Docker installieren** oder **Docker starten**. Der Schritt **minddy … herunterladen** (mit der Versionsnummer) erstellt einen flachen `git clone` derselben Version, die auch die öffentliche Installationsanleitung verwendet. **Abhängigkeiten installieren** führt `pnpm install --frozen-lockfile` aus, **Instanz konfigurieren** macht dein lokales Konto zum Administrator der Instanz, **Supabase vorbereiten und die App bauen** führt `pnpm self-host:local -- --no-open --prepare-only` aus, **minddy starten** startet die lokale Laufzeit, und **Dein lokales Konto erstellen** legt dein Konto auf der Instanz an. Die erste Installation kann einige Minuten dauern, während Docker die Supabase-Images lädt und die App gebaut wird.
7. Sobald minddy läuft, öffnet die App es, und du bist bereits mit deinem lokalen Konto angemeldet.

Das lokale Konto ist ein gewöhnliches Konto, benannt nach deinem Benutzerkonto auf dem Computer, mit der Adresse `owner@local.minddy.app`. Es verwaltet die Instanz, und Einstellungen sowie Projekteigentum funktionieren wie gewohnt. Die App erzeugt sein Passwort und bewahrt es verschlüsselt im Schlüsselbund des Systems auf: Du gibst es nie ein, und die Seite erhält nur eine Sitzung. Immer wenn das Fenster diese Instanz zeigt, meldet die App das Konto selbst an, hinter einem kurzen Bildschirm **Dein minddy wird geöffnet…**. Installierst du erneut in einen Ordner, dessen Supabase-Daten erhalten geblieben sind, findet die App dasselbe Konto wieder und gibt ihm ein neues Passwort; deine Daten bleiben erhalten. Das gilt nur für eine Instanz, die die App installiert hat: Ein Ordner, den du mit **Bestehende Installation verwenden** › **Auf diesem Computer** öffnest, behält seine eigenen Konten und die gewohnte Anmeldung, und entfernte Server verwenden immer die gewohnte Anmeldung. Die App schreibt außerdem `MINDDY_CONFIG_OVERRIDES=1` in die Datei `.env.local` des Ordners, sodass der Tab **Instanz** des Admin-Dashboards die Variablen der Instanz bearbeitet; siehe [die Variablen der Instanz bearbeiten](/docs/instance-administration#instance-variables).

Die App schreibt dort außerdem `MINDDY_LOCAL_OWNER_ADMIN=1`, sodass das lokale Konto das Admin-Dashboard ohne Zwei-Faktor-Authentifizierung öffnet; eine Instanz, die eine frühere Version der App installiert hat, erhält diesen Wert beim nächsten Start. Siehe [die Administrationskonsole](/docs/instance-administration#instance-administration). Um dich von einem Browser auf demselben Computer an dieser Instanz anzumelden, gib dem Konto mit **Mein Passwort festlegen** in deinen Sicherheitseinstellungen ein Passwort; die App meldet sich danach mit diesem Passwort an.

Node.js, pnpm und Supabase CLI werden ohne Administratorrechte in einen Ordner `toolchain` im Benutzerdatenordner der App installiert. Node.js stammt aus dem offiziellen Archiv von nodejs.org und wird gegen die veröffentlichten SHA-256-Prüfsummen geprüft; pnpm 10.28.0 und Supabase CLI 2.115.0 werden mit npm installiert. Dieses Node.js ersetzt kein bereits vorhandenes: Die App stellt es nur für ihr Installationsprogramm und ihre lokale Laufzeit an den Anfang von `PATH`.

Git und Docker laufen über die Bestätigung deines Systems. Unter macOS bestätigst du die Befehlszeilen-Entwicklerwerkzeuge im Dialog von Apple, um Git zu erhalten. Unter Windows legt die App das portable MinGit aus Git for Windows nach Prüfung seines Digests im selben App-Ordner ab. Unter macOS und Windows lädt die App Docker Desktop herunter, prüft die Signatur von Docker Inc, installiert es und öffnet es. macOS fragt eventuell nach einem Administratorpasswort; Windows fragt über die Benutzerkontensteuerung und zeigt das Installationsprogramm von Docker. Akzeptiere danach die Lizenz und die Berechtigungsabfragen von Docker Desktop. Unter Linux installiert eine einzige Passwortabfrage des Systems Git mit dem Paketmanager deiner Distribution und Docker Engine mit dem offiziellen Skript `get.docker.com` von Docker, startet den Docker-Dienst und fügt dich der Gruppe `docker` hinzu. Melde dich ab und wieder an, damit dein Konto Docker nutzen kann, und klicke dann auf **Erneut versuchen**.

Danach merkt sich die App den Ordner und steuert Start und Beenden der lokalen Dienste, wie unter [Einen vorbereiteten Klon verwenden](#launch) beschrieben. Wie bei einer manuellen Installation verschlüsselt die neue Instanz Inhalte des Arbeitsbereichs standardmäßig. Die App bewahrt eine Kopie des Root-Schlüssels der Instanz im Schlüsselbund des Systems auf und verwendet sie wieder, wenn du über behaltene Supabase-Daten neu installierst. So bleiben früher verschlüsselte Inhalte lesbar. Eine Instanz, die mit einer früheren Version der App installiert wurde, ist möglicherweise ohne Verschlüsselung gestartet: Die App schaltet sie beim nächsten Start ein, verschlüsselt die vorhandenen Inhalte im Hintergrund, während du weiterarbeitest, und zeigt eine Benachrichtigung, sobald sie fertig ist. Siehe [Arbeitsbereichsverschlüsselung](/de/dokumentation/workspace-encryption#workspace-encryption).

![Diagramm: Desktop-App wählt den Klon. Loopback-Anwendung: Port 6463. Minimales Supabase und dauerhafte Daten. Beenden stoppt App und Backend.](/documentation/de/install-locally-flow.svg)

## Einen vorbereiteten Klon verwenden {#launch}

Bereite den Klon selbst vor, wenn du die Version wählen oder den Checkout vor dem Start prüfen möchtest. Nutze einen eigenen Klon und wähle darin die zu erprobende Version, bevor du Abhängigkeiten installierst.

```bash
git clone https://github.com/mangue-dev/minddy.git
cd minddy
git checkout v0.20.0
corepack enable
corepack prepare pnpm@10.28.0 --activate
pnpm install --frozen-lockfile
```

Neue lokale Installationen verschlüsseln Inhalte des Arbeitsbereichs standardmäßig. Um eine ausdrückliche Wahl festzuhalten, führe im Klon `pnpm bootstrap:supabase -- --minimal --app-url http://localhost:6463 --encryption enabled` (oder `--encryption disabled`) aus, bevor du ihn in der App öffnest; spätere Starts behalten die gespeicherte Wahl bei.

Öffne den Schritt **minddy selbst hosten** wie im ersten Schritt oben, wähle **Bestehende Installation verwenden**, dann **Auf diesem Computer**, und wähle den Stammordner des Klons. Die App startet `self-host:local --no-open`, bereitet minimales Supabase vor, führt Migrationen und Storage-Konfiguration aus, erstellt bei Bedarf den Build und wartet auf `/api/health`, bevor sie die Registrierung öffnet. Sie lauscht ausschließlich auf Loopback-Port 6463, merkt sich den Ordner und steuert Start und Beenden beider Dienste. Die öffentliche Installationsanleitung beschreibt dieselbe persönliche Installation.

Läuft das lokale Supabase bei einem Start noch mit ausgeschalteter Zwei-Faktor-Authentifizierung, obwohl die Konfiguration des Klons sie einschaltet, etwa nach einem Update von einer älteren Version, startet minddy Supabase einmal neu, damit die Einstellung greift. Deine Daten bleiben erhalten.

Jede Installation hat ihre eigenen Supabase-Schlüssel. Der erste Start erzeugt ein JWT-Secret, die damit signierten Schlüssel `anon` und `service_role` sowie die Schlüssel `sb_publishable_` und `sb_secret_` und schreibt sie in die `.env.local` des Klons, aus der die Supabase CLI sie liest. Supabase läuft im Docker-Netzwerk `minddy_local`, das seine Ports nur auf `127.0.0.1` veröffentlicht: Die API auf Port 54321 und PostgreSQL auf Port 54322 antworten diesem Computer, nicht deinem Netzwerk. Die Datenbank behält das Passwort der Supabase CLI, `postgres`, das die CLI nicht ändern lässt; Programme auf diesem Computer erreichen sie also weiterhin. Eine Instanz, die eine frühere Version gestartet hat, lief mit den öffentlichen Schlüsseln der Supabase CLI auf allen Netzwerkschnittstellen. Der erste Start mit dieser Version gibt ihr eigene Schlüssel und startet Supabase einmal neu; deine Daten bleiben erhalten. Bei einer Instanz, die sie installiert hat, erledigt die Desktop-App das beim nächsten Start, auch wenn der Klon älter ist, und zeigt eine Benachrichtigung. An der Instanz angemeldete Konten müssen sich neu anmelden, außer dem eigenen Konto der App, das sich selbst anmeldet.

![Öffentlicher Installationsassistent mit ausgewähltem Profil für diesen Computer.](/documentation/de/install-locally-wizard.webp)

## Geplante Aufgaben einer lokalen Instanz {#scheduled-work}

Eine lokale Instanz führt ihre geplanten Aufgaben nur aus, solange minddy auf diesem Computer läuft: Routinen, Numos Hintergrundarbeit, das Neuschreiben von Seiten, Smart Fill, Smart Assign, den Suchindex und das Aufräumen verwaister Dateien. Schläft der Computer, ist er aus oder beendest du die Desktop-App, läuft nichts. Startet minddy wieder, läuft jede Aufgabe, die ihren Zeitpunkt verpasst hat, einmal: Das nächtliche Aufräumen, verpasst bei ausgeschaltetem Computer, läuft beim Start, und eine um 9:00 verpasste Routine läuft sofort und ist in ihren Ausführungen als verspätet markiert. Verpasste Termine werden nie einzeln nachgespielt. `pnpm self-host:local` startet den Scheduler mit der App und stoppt ihn mit ihr; es erzeugt in `.env.local` das `CRON_SECRET`, das der Scheduler nutzt. **Geplante Aufgaben** im Tab **Instanz** der Admin-Konsole zeigt die letzte und nächste Ausführung jeder Aufgabe. Für Routinen, die zu einer festen Zeit laufen müssen, nutze eine Instanz auf einem Server, der eingeschaltet bleibt.

## MCP-Verfügbarkeit und Netzwerkzugriff {#mcp-network-access}

MCP ist in selbst gehostetem minddy enthalten und startet mit der Anwendung. Es funktioniert sofort unter `/api/mcp` an der mit `MINDDY_PUBLIC_APP_URL` konfigurierten Instanzadresse. OAuth-Erkennung und dynamische Client-Registrierung sind enthalten: Ein separater MCP-Server, eine eigene OAuth-Anwendung oder ein minddy-Cloud-Proxy ist nicht erforderlich. Verbinde deinen MCP-Client mit dem Endpunkt deiner Instanz, melde dich an und erteile den Zugriff im Browser.

Die Verfügbarkeit des Dienstes garantiert keine Erreichbarkeit im Netzwerk. Sowohl der MCP-Client als auch der Browser für die Autorisierung müssen die bekannt gegebenen MCP- und OAuth-URLs erreichen können. Wenn du `OAUTH_ISSUER` ausdrücklich überschreibst, muss auch diese Adresse erreichbar sein. Der Client muss die Verbindung, den OAuth-Ablauf und den gewählten Netzwerkweg unterstützen; manche Clients verlangen auch in privaten Netzwerken HTTPS.

Dieses von der Desktop-App verwaltete Profil bindet nur an die Loopback-Schnittstelle. Ein kompatibler MCP-Client auf demselben Computer kann `http://localhost:6463/api/mcp` verwenden; `localhost` und `127.0.0.1` bezeichnen den Computer, der die Verbindung aufbaut. Ein anderer Computer oder ein gehosteter Cloud-Agent kann dieses Profil nicht direkt erreichen. Nutze für LAN/VPN-Zugriff eine Serverinstallation mit erreichbarer konfigurierter Adresse, etwa `http://192.168.1.50`, und erlaube den Anwendungsport über Bindungsadresse, Firewall und Routing. Außerhalb dieses Netzwerks benötigt der Client eine erreichbare HTTPS-Adresse wie `https://tickets.example.com` oder einen anderen unterstützten Netzwerkweg. Eine lokale Installation ermöglicht nicht automatisch den Zugriff aus dem Internet.

[Lies die Hinweise zum MCP-Netzwerkzugriff, bevor du einen entfernten Client verbindest](/docs/minddy-mcp#network-access).

## Fehler beheben {#recover}

Der Bildschirm zur Serverwahl ist in die Desktop-App eingebaut: Er öffnet sich ohne Internetverbindung, sodass du eine lokale Instanz auch offline wählen oder wechseln kannst.

Schlägt ein Installationsschritt fehl, markiert der Installationsbildschirm ihn und zeigt die letzte Zeile, die sein Befehl ausgegeben hat. Ein fehlgeschlagener Werkzeugschritt bietet außerdem **Manuell installieren** an, das die Downloadseite des Werkzeugs öffnet. Behebe die Ursache, akzeptiere etwa die Abfragen von Docker Desktop, installiere das Werkzeug selbst oder schaffe freien Speicherplatz, und klicke dann auf **Erneut versuchen**. Die Installation wird im selben Ordner fortgesetzt; bereits installierte Werkzeuge und eine bereits heruntergeladene Version werden nicht erneut geladen. **Zurück** führt zum Feld für den Ordner. **Abbrechen** unter den Schritten stoppt eine laufende Installation, ebenso das Verlassen dieses Bildschirms; das Schließen des Fensters blendet es nur aus. Um die vollständige Ausgabe des Vorbereitungsschritts zu lesen, führe `pnpm self-host:local -- --no-open --prepare-only` im Installationsordner aus: Der Befehl bereitet Supabase vor, baut die App und endet dann, während Supabase weiterläuft.

Wenn du ein Fenster schließt, läuft die Desktop-App weiter; verwende den Befehl zum Beenden der Anwendung, um auch die lokalen Dienste zu stoppen. Prüfe Docker, CLI, freien Speicher und andere Prozesse auf Port 6463. `pnpm self-host:local` ist eine Diagnosealternative im Terminal. Beende sie mit Strg+C, bevor die App übernimmt; sie beansprucht keinen fremden Prozess. Beim Beenden der App stoppt normalerweise auch Supabase. `--keep-backend` ändert dies ausdrücklich. Verwende `supabase db reset --local` niemals zur Wiederherstellung: Es löscht Erprobungsdaten. Prüfe neues Konto, Projekt, Ticket und Anhang, bevor du dich auf die Instanz verlässt.
