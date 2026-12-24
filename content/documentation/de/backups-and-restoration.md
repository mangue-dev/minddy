---
{
  "id": "backups-and-restoration",
  "locale": "de",
  "title": "Sicherungen und Wiederherstellung",
  "shareHighlights": [
    {
      "text": "Sicherungen",
      "tone": "sage",
      "icon": "database"
    }
  ],
  "summary": "Einen minddyctl-Server im laufenden Betrieb sichern und auf demselben oder einem neuen Server wiederherstellen, oder Datenbank, Storage, Konfiguration und Schlüssel von Hand sichern und auf einem leeren Ziel wiederherstellen.",
  "topic": "Instanz betreiben",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H11",
    "H12",
    "H14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-24",
  "compatibility": {
    "version": "0.60.0 (MIN-1242 release review)",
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
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "content/knowledge/self-hosting-operations.md"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-654: #minddyctl-continuous and #minddyctl-restore-moment, checked against deploy/self-hosted/minddyctl, compose.continuous.yml and continuous-backup.mjs; turned on, restored to a chosen moment, restored to the last change and restored from an archive on a disposable server; no screenshot in scope); agent:claude-code (MIN-1222: the restore sequence compiles the offline main function only for a release up to 0.50 and no longer starts imgproxy, checked against deploy/self-hosted/compose.full.yml and deploy/self-hosted/minddyctl; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1145: new minddyctl section checked against deploy/self-hosted/minddyctl, install.sh, scripts/self-hosting-ops.mjs and scripts/self-hosting-backup.mjs, their unit tests with stub commands and the CI integration test that backs up, restores and verifies against the Supabase CLI stack; no backup or restore run on a real server; no screenshot in scope); agent:claude-code (MIN-1143: example MINDDY_ENV_FILE aligned on the installer default /etc/minddy/minddy.env from scripts/self-hosting-install.mjs; command change only; no screenshot in scope); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-654 #minddyctl-continuous and #minddyctl-restore-moment, translated from en in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1222 changed passage; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (de MIN-1145 new minddyctl section translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (de MIN-1143 command path only; no prose changed; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-788 changed passages; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "update-an-instance"
  ],
  "aliases": [
    "back-up-the-reference-instance",
    "self-hosting-operations",
    "logical-and-provider-backups",
    "restore-and-roll-back"
  ],
  "tags": [
    "Einen mit minddyctl installierten Server sichern und wiederherstellen",
    "Das full-Dateisystemprofil kalt sichern",
    "Ein logisches oder anbietergeführtes Backup erstellen",
    "Einen vollständigen Satz auf leerem Ziel wiederherstellen"
  ],
  "figures": [
    {
      "id": "restore-and-roll-back-flow",
      "kind": "diagram",
      "src": "/documentation/de/restore-and-roll-back-flow.svg",
      "alt": "Diagramm: Geprüftes vollständiges externes Backup. Leeres isoliertes Ziel mit passenden Versionen. Datenbank, Bytes und Schlüssel gemeinsam. Konto, Inhalte und Bytes vor Öffnung prüfen.",
      "caption": "Lies die Schritte in dieser Reihenfolge. Geprüftes vollständiges externes Backup. Leeres isoliertes Ziel mit passenden Versionen. Datenbank, Bytes und Schlüssel gemeinsam. Konto, Inhalte und Bytes vor Öffnung prüfen.",
      "revision": 13,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "sequence",
        "items": [
          {
            "title": "Geprüftes vollständiges externes Backup"
          },
          {
            "title": "Leeres isoliertes Ziel mit passenden Versionen"
          },
          {
            "title": "Datenbank, Bytes und Schlüssel gemeinsam"
          },
          {
            "title": "Konto, Inhalte und Bytes vor Öffnung prüfen"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "restore-and-roll-back-flow"
  ]
}
---

Eine wiederherstellbare Sicherung hält Datenbank, Storage-Dateidaten, Konfiguration, Verschlüsselungsschlüssel und Anwendungsversion zusammen. Wähle das Dateisystem-, logische oder Anbieterverfahren für dein installiertes Profil. Bewahre den zusammengehörigen Satz außerhalb des Hosts auf und erprobe die Wiederherstellung auf einem leeren Ziel. Dabei können Schreibvorgänge seit dem Sicherungszeitpunkt verloren gehen.

## Einen mit minddyctl installierten Server sichern und wiederherstellen {#minddyctl}

Ein mit [einem einzigen Befehl](/de/dokumentation/installation#one-command) installierter Server sichert sich jede Nacht, ohne anzuhalten. Jede Sicherung ist ein verschlüsseltes Archiv mit der Datenbank, den Storage-Dateien, der Konfiguration aus `/etc/minddy` und den Schlüsseln, die die Daten öffnen: `MINDDY_DATA_ROOT_KEY` und das JWT-Secret. Die Datenbank wird aus einem einzigen Snapshot gelesen: Dein Team arbeitet während der Sicherung weiter, und das Archiv entspricht einem einzigen Zeitpunkt. Die Verfahren in den folgenden Abschnitten gelten weiter für Instanzen, die aus den Quellen installiert wurden, und als letzter Ausweg.

### Jetzt sichern {#minddyctl-backup}

```bash
sudo minddyctl backup
```

Das Archiv landet in `/var/lib/minddy/backups`. Sein Name enthält das Datum und die Release, die es erstellt hat, zum Beispiel `minddy-20261212T033000Z-vX.Y.Z.minddy-backup`. Setze `MINDDY_BACKUP_DIR` in `/etc/minddy/backup.env`, um es woanders abzulegen. Vor dem Start prüft die Sicherung den freien Platz und bricht ab, wenn die Festplatte nicht etwa die doppelte Datenbank plus die Storage-Dateien aufnehmen kann. Eine fehlgeschlagene Sicherung endet mit einem Exit-Code ungleich null, zeigt den Grund an und hält ihn in `/var/lib/minddy/status/backup.json` fest. Geplante Sicherungen schreiben außerdem nach `journalctl -u minddy-backup`.

Beim managed-Profil enthält das Archiv nur die Konfiguration und die Schlüssel. Datenbank und Dateien bleiben in deinem Supabase-Projekt: Verlass dich für sie auf dessen Backups.

### Die Passphrase aufbewahren {#minddyctl-passphrase}

Archive werden mit einer Passphrase verschlüsselt (AES-256-GCM, mit einem per scrypt abgeleiteten Schlüssel). Der Installer fragt nach ihr oder erzeugt eine, wenn du Enter drückst, und speichert sie in `/etc/minddy/backup.passphrase` mit Modus `0600`. Bewahre eine Kopie außerhalb des Servers auf, zum Beispiel in einem Passwortmanager. Ohne sie kann niemand ein Archiv lesen, und eine Wiederherstellung auf einem neuen Server braucht sie. So änderst du sie:

```bash
sudo minddyctl backup passphrase
```

Neue Archive verwenden die neue Passphrase. Ältere Archive behalten die vorherige: Bewahre sie auf, bis diese Archive ablaufen.

### Zeitplan, Aufbewahrung und Kopie außerhalb des Servers {#minddyctl-schedule}

Die Installation aktiviert mit dem systemd-Timer `minddy-backup.timer` eine tägliche Sicherung um 03:30. Sie kann bis zu 10 Minuten später starten und läuft beim nächsten Start, falls der Server zu dieser Zeit aus war. So änderst du die Uhrzeit, schaltest sie ab oder siehst den nächsten Lauf:

```bash
sudo minddyctl backup schedule --at 02:00
sudo minddyctl backup schedule --off
sudo minddyctl backup schedule --status
```

Auf einem Host ohne systemd startest du `minddyctl backup` aus deinem eigenen Scheduler. Nach jeder Sicherung behält minddy das neueste Archiv jedes der letzten 7 Tage, an denen es eines gibt, und jeder der letzten 4 Wochen und löscht die übrigen. Setze `MINDDY_BACKUP_KEEP_DAILY` und `MINDDY_BACKUP_KEEP_WEEKLY` in `/etc/minddy/backup.env`, um mehr oder weniger zu behalten.

Diese Archive liegen auf der Festplatte des Servers und gehen mit ihm verloren. Um jedes Archiv in einen S3-kompatiblen Bucket zu kopieren, trage das Ziel in `/etc/minddy/backup.env` ein:

```bash
MINDDY_BACKUP_S3_ENDPOINT=https://s3.example.com
MINDDY_BACKUP_S3_BUCKET=minddy-backups
MINDDY_BACKUP_S3_REGION=us-east-1
MINDDY_BACKUP_S3_PREFIX=minddy/
MINDDY_BACKUP_S3_ACCESS_KEY_ID=YOUR_ACCESS_KEY_ID
MINDDY_BACKUP_S3_SECRET_ACCESS_KEY=YOUR_SECRET_ACCESS_KEY
```

Der Endpunkt muss `https://` verwenden. Scheitert die Kopie, scheitert die Sicherung. Die Aufbewahrung löscht nur die Archive auf dem Server: Lege für die Kopien eine Ablaufregel am Bucket fest.

### Jede Änderung in den Bucket senden {#minddyctl-continuous}

Mit dem vollständigen Profil kann minddy die Änderungen auch den ganzen Tag über in den Bucket senden. Geht der Server verloren, fehlen der Datenbank höchstens etwa 5 Minuten an Änderungen statt eines Tages, und du kannst sie auf einen gewählten Zeitpunkt zurücksetzen. Trage die `MINDDY_BACKUP_S3_`-Werte von oben ein und schalte es dann ein:

```bash
sudo minddyctl backup continuous --on
sudo minddyctl backup continuous --status
sudo minddyctl backup continuous --off
```

`--on` lädt WAL-G von GitHub herunter, prüft, ob der Bucket eine verschlüsselte Datei annimmt, und startet dann die Datenbank neu: minddy antwortet etwa 20 Sekunden lang nicht. Danach sendet der Server die Änderungen der Datenbank mindestens alle 5 Minuten, die neuen Storage-Dateien jede Stunde und jede Nacht eine Kopie der Datenbank. Alles wird verschlüsselt, bevor es den Server verlässt.

Führe direkt nach dem Einschalten `sudo minddyctl backup` aus und bewahre dieses Archiv und seine Passphrase außerhalb des Servers auf. Das Archiv enthält den Schlüssel, der den Inhalt des Buckets öffnet, und eine Wiederherstellung auf einem neuen Server beginnt mit einem Archiv. Behalte deshalb auch die tägliche Sicherung bei.

minddy behält mindestens die letzten 21 Tage und löscht Älteres. Um das zu ändern, setze `MINDDY_BACKUP_CONTINUOUS_DAYS` in `/etc/minddy/backup.env` auf einen Wert von 7 bis 365 und führe dann `sudo minddyctl up` aus. Hat der Bucket eine Ablaufregel, beschränke sie auf die Archive, deren Namen mit dem Präfix von oben mit `minddy/minddy-` beginnen. Eine Regel, die auch den Ordner `continuous/` erfasst, macht Wiederherstellungen unmöglich.

Solange der Bucket nicht antwortet, warten die Änderungen auf der Festplatte des Servers: bis zu 5 GB am Tag auf einem wenig genutzten Server, mehr auf einem stark genutzten. Der Tab **Instanz** in der Administration zeigt **Verspätet**, wenn eine davon länger als zehn Minuten wartet.

### Ein Archiv prüfen {#minddyctl-verify}

```bash
sudo minddyctl backup verify /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

Die Prüfung entschlüsselt das Archiv und prüft den SHA-256 jeder Datei. Sie stellt die Datenbank in einem Wegwerf-Container mit PostgreSQL ohne Netzwerkzugang wieder her, vergleicht die Tabellen und ihre Zeilenzahlen mit dem Archiv und prüft die letzte Migration. Danach öffnet sie eine Stichprobe der gespeicherten Datenschlüssel mit dem archivierten `MINDDY_DATA_ROOT_KEY`. Die laufende Instanz bleibt unberührt. Das Ergebnis steht in `/var/lib/minddy/status/verify.json`. Prüfe ein Archiv nach der ersten geplanten Sicherung und nach jedem Wechsel der Passphrase.

### Auf demselben Server wiederherstellen {#minddyctl-restore}

```bash
sudo minddyctl restore /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

Gib zur Bestätigung `RESTORE` ein oder füge in einem Skript `--yes` hinzu. minddy hält während der Wiederherstellung an, und Änderungen nach der Sicherung gehen verloren. Der Befehl prüft das Archiv, bevor er etwas ändert. Er verschiebt die aktuelle Datenbank und die Storage-Dateien nach `/var/lib/minddy/supabase/docker/volumes/*.before-restore-<date>` und behält die aktuelle Konfiguration als `/etc/minddy/minddy.env.before-restore-<date>`. Dann startet er eine neue Datenbank, wendet die Migrationen bis zur letzten des Archivs an, lädt alle Zeilen in einer einzigen Transaktion und vergleicht die Zeilenzahlen mit dem Archiv. Zuletzt wendet er die neueren Migrationen an, legt die Storage-Dateien zurück und startet minddy. Lösche die `before-restore`-Ordner, sobald du die Instanz geprüft hast.

Die Wiederherstellung lehnt ein Archiv ab, das eine neuere minddy-Release oder eine andere Supabase-Version erstellt hat. Stelle es mit der Release aus seinem Dateinamen wieder her und aktualisiere danach.

### Zu einem gewählten Zeitpunkt zurückkehren {#minddyctl-restore-moment}

Mit [fortlaufenden Sicherungen](#minddyctl-continuous) gibst du Datum und Uhrzeit mit Zeitzone an, `Z` für UTC oder einen Versatz wie `+01:00`, oder `latest` für die letzte Änderung:

```bash
sudo minddyctl restore --to 2026-12-24T14:30:00Z
sudo minddyctl restore --to latest
```

Alle Änderungen an der Datenbank nach diesem Zeitpunkt gehen verloren. minddy läuft während des Downloads weiter und hält an, während es die Änderungen erneut anwendet. Seitdem gelöschte Storage-Dateien werden zurückgelegt, seitdem hinzugefügte bleiben. Die ersetzte Datenbank liegt danach in `/var/lib/minddy/supabase/docker/volumes/db/data.before-restore-<date>`: Lösche diesen Ordner, sobald du die Instanz geprüft hast. Lassen sich die Änderungen nicht anwenden, kommt die aktuelle Datenbank zurück.

Auf einem neuen Server mit derselben Prozessorarchitektur stellst du zuerst ein Archiv wieder her, wie unten beschrieben. Am Ende zeigt der Befehl den Befehl `minddyctl restore --to latest --from` an, der die Änderungen nach diesem Archiv anwendet.

Nach einer Wiederherstellung laufen die Sicherungen in einem neuen Ordner unter `continuous/` im Bucket weiter. Lösche den vorherigen Ordner selbst, sobald du zu keinem Zeitpunkt daraus mehr zurückkehren musst.

### Auf einem neuen Server wiederherstellen {#minddyctl-new-server}

Nutze dieses Verfahren, wenn der Server verloren ist oder du minddy auf einen anderen Server umziehst. Kopiere das Archiv und die Passphrase-Datei auf den neuen Server, zum Beispiel nach `/root`. Installiere dann die Release aus dem Dateinamen des Archivs mit `--restore`, statt die Installationsfragen zu beantworten:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo MINDDY_VERSION=vX.Y.Z sh -s -- --restore /root/minddy-20261212T033000Z-vX.Y.Z.minddy-backup --passphrase-file /root/backup.passphrase
```

Der Installer prüft und platziert die Release wie bei einer Installation und stellt dann Konfiguration, Datenbank und Dateien wieder her. Die Passphrase wird die dieses Servers, und die tägliche Sicherung wird aktiviert. Die wiederhergestellte Konfiguration behält die Adresse der Instanz: Richte ihren DNS-Namen auf den neuen Server, und Caddy holt das Zertifikat, sobald der Name auflöst. Melde dich an und lade einen Anhang herunter, bevor du die Instanz für dein Team öffnest.

## Das full-Dateisystemprofil kalt sichern {#back-up-the-reference-instance}

Auf einem mit minddyctl installierten Server nutzt du stattdessen [`minddyctl backup`](#minddyctl-backup); diese Kaltsicherung bleibt dort der letzte Ausweg. Dieses Linux-Verfahren gilt nur für full mit dem festgelegten offiziellen Supabase-Dateisystem-Storage. Physische Wiederherstellung verlangt gleiche CPU-Architektur und exaktes PostgreSQL-Image. Managed Supabase, S3 und Quellcodebereitstellungen verwenden das logische/Anbieter-Verfahren. Kündige Schreibausfall an und stoppe externe Worker. Das Ziel muss verschlüsselt, groß genug und außerhalb aktiver Daten liegen. Verwende auf der Quelle nie `down --volumes`. Der Satz umfasst Datenbank, Auth, Storage-Metadaten und Bytes, Migrationen, Richtlinien, Vault-Schlüssel, Konfiguration und Release-Identitäten.

### Installierten Compose-Kontext setzen {#context}

Ersetze Beispielversion und Pfade durch die tatsächlich installierte Instanz und setze `MODE=full`. Behalte vorhandene Restore-Overrides in jedem Compose-Aufruf. Verwende niemals allein das Upstream-docker-`compose`, das minddy-Overlay und Umgebung auslässt. Führe die Umgebung nicht als Shell-Code aus und zeige sie nicht an. Die Sicherung stoppt alle Dienste vor Kopieren der PostgreSQL-Dateien.

```bash
set -euo pipefail
export MODE=full
export CURRENT_RELEASE_DIR=/srv/minddy/releases/vX.Y.Z
export SUPABASE_DIR=/srv/minddy/supabase
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
export BACKUP_ROOT=/mnt/backup/minddy
compose() {
  local files=()
  if [ "$MODE" = full ]; then
    files+=(-f "$SUPABASE_DIR/docker/docker-compose.yml")
  fi
  files+=(-f "$CURRENT_RELEASE_DIR/deploy/self-hosted/compose.$MODE.yml")
  if [ -n "${RESTORE_OVERRIDE:-}" ]; then
    files+=(-f "$RESTORE_OVERRIDE")
  fi
  docker compose --env-file "$MINDDY_ENV_FILE" "${files[@]}" "$@"
}
compose ps
```

### Zusammengehörigen Satz versiegeln {#backup}

Führe die folgende Kaltkopie bei gestoppten Schreibzugriffen aus. Sie erfasst Quellcode und Images, archiviert Upstream-Daten und `db-config`-Schlüsselvolume und erhält Bereitstellungsdateien und geschützte Umgebung. Fehlendes `db-config` ist ein Abbruchgrund. Bewahre Release-Dateien, OCI-Digests und Datenbankimage nach Digest zur Wiederherstellung auf. Enthält die Sicherung Wurzelschlüssel und Geheimtext, sind äußere Verschlüsselung und Zugriffsschutz ihre Vertraulichkeitsgrenze.

```bash
export BACKUP_DIR="$BACKUP_ROOT/$(date -u +%Y%m%dT%H%M%SZ)"
test ! -e "$BACKUP_DIR"
install -d -m 0700 "$BACKUP_DIR"
compose ps --format json > "$BACKUP_DIR/services.json"
compose images --format json > "$BACKUP_DIR/images.json"
git -C "$CURRENT_RELEASE_DIR" rev-parse HEAD > "$BACKUP_DIR/source-commit.txt"
git -C "$SUPABASE_DIR" rev-parse HEAD > "$BACKUP_DIR/supabase-commit.txt"
DB_CONTAINER="$(compose ps -q db)"
test -n "$DB_CONTAINER"
DB_CONFIG_VOLUME="$(docker inspect "$DB_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Name}}{{end}}{{end}}')"
test -n "$DB_CONFIG_VOLUME"
BACKUP_HELPER_IMAGE="$(docker inspect "$DB_CONTAINER" --format '{{.Image}}')"
printf '%s\n' "$BACKUP_HELPER_IMAGE" > "$BACKUP_DIR/postgres-image-id.txt"
STORAGE_CONTAINER="$(compose ps -q storage)"
test -n "$STORAGE_CONTAINER"
STORAGE_VOLUME="$(docker inspect "$STORAGE_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/var/lib/storage"}}{{.Name}}{{end}}{{end}}')"
compose stop
sudo tar --numeric-owner --acls --xattrs -C "$SUPABASE_DIR" \
  -czf "$BACKUP_DIR/supabase-docker.tar.gz" docker
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/instance.env"
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" -czf - -C /keys . > "$BACKUP_DIR/db-config.tar.gz"
if [ -n "$STORAGE_VOLUME" ]; then
  docker run --rm --network none --user 0:0 --entrypoint tar \
    --mount "type=volume,src=$STORAGE_VOLUME,dst=/objects,readonly" \
    "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -czf - -C /objects . \
    > "$BACKUP_DIR/storage-volume.tar.gz"
fi
tar -C "$CURRENT_RELEASE_DIR" -czf "$BACKUP_DIR/deployment.tar.gz" deploy/self-hosted
if [ -n "${RESTORE_OVERRIDE:-}" ]; then
  install -m 0600 "$RESTORE_OVERRIDE" "$BACKUP_DIR/source-volume-override.yml"
fi
sudo chown "$(id -u):$(id -g)" "$BACKUP_DIR/supabase-docker.tar.gz"
(
  cd "$BACKUP_DIR"
  find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
  sha256sum --check SHA256SUMS
)
```

### Ergebnis überprüfen {#verify}

Kopiere den versiegelten Satz auf unabhängige Platte oder Host und prüfe `SHA256SUMS` dort. Eine zweite Kopie auf demselben Host schützt nicht vor Hostverlust. Erhalte TLS-Zertifikatsspeicher separat, falls die Richtlinie es verlangt. Bei reiner Sicherung startest du nach Prüfung mit `compose up -d --wait` neu. Bevor das Backup als nutzbar gilt, stellst du es auf leerem isoliertem Ziel wieder her, meldest dich einschließlich MFA an, prüfst erhaltene Tickets und Anhänge mit gleichem SHA-256. Erhalte passende historische Schlüssel.

Der Befehl für die kalte Sicherung erkennt auch ein benanntes Dateisystem-Storage-Volume und archiviert dessen Bytes getrennt. Ein Bind-Mount ist weiterhin durch `supabase-docker.tar.gz` abgedeckt. Beide Fälle schließen ein S3- oder Anbieter-Backend aus.

## Ein logisches oder anbietergeführtes Backup erstellen {#logical-and-provider-backups}

Dieses Verfahren gilt für Quellcode, verwaltete Datenbanken und eigenen Storage. Ordne Datenbank-, Rohstorage- und Proxybefehle derselben installierten Instanz zu. `self-host:backup`, `self-host:update` und `self-host:restore` sind nur lesende Vorprüfungen, keine Sicherung, Bereitstellung oder Wiederherstellung. Ein vollständiges Backup umfasst PostgreSQL mit auth, storage-Metadaten und Migrationshistorie, Rohbytes, geschützte Konfiguration und Schlüssel und exakte Quellcode-/Supabase-Identitäten an einem schreibkonsistenten Zeitpunkt.

### Supabase bei einem verwalteten Anbieter {#provider}

Erfasse bei providerverwaltetem Supabase Projekt, Datenbankversion, Backup- oder Snapshot-ID und Wiederherstellungspunkt. Schließe minddy, Worker und geplante Schreibvorgänge. Nutze dann die unterstützten Konsistenz- oder Wartungskontrollen des Anbieters für direkte Schreibvorgänge über Auth, PostgREST und Storage. Sind diese nicht verfügbar, dokumentiere die Einschränkung: Die Anwendung allein anzuhalten genügt nicht. Führe die SQL-Exporte unten nur aus, wenn Datenbankrolle und Anbieter sie unterstützen, einschließlich Auth, Storage-Metadaten, Migrationshistorie und verwalteter Policies. Sichere rohe Objektbytes getrennt per unterstütztem Export oder unveränderlichem Backend-Snapshot. Bewahre die geschützte minddy-Umgebung, ihre Schlüssel und die von dir kontrollierten Auth-/SMTP-, URL-, Proxy- und Job-Einstellungen auf. Plattformrollen und `pgsodium`-Schlüssel können dem Anbieter gehören; stelle sie nicht als lokale Dateien dar. Die folgenden Blöcke mit `SUPABASE_COMPOSE_DIR`, `docker compose`, `supabase.env`, `pgsodium` und Dateisystem-tar gelten nur für ein vom Betreiber kontrolliertes Backend. Prüfe die vollständige Wiederherstellung in einem separaten leeren Anbieterprojekt, bevor du dem Backup vertraust. Für diese Dokumentationsrevision wurde kein Anbieter-Backup oder -Restore ausgeführt.

### Schreiben sperren und SQL exportieren {#outage}

Schließe Anwendung, Worker, Scheduler und öffentliche Supabase-API. Stoppen allein der Anwendung lässt direkte PostgREST-/Storage-Schreibzugriffe zu. Setze `SUPABASE_DB_URL` privat, `FROM_TAG` auf das Tag der aktuell installierten Release und `BACKUP_DIR` auf ein neues verschlüsseltes Ziel. Exportiere SQL mit Werkzeugen der gewählten Version. Alle SQL-Dateien müssen Inhalt haben; `data.sql` muss `COPY`-Abschnitte für `auth.users`, `storage.objects` und Anwendungstabellen enthalten. Der normale Schemaexport lässt Migrationshistorie aus, deshalb sind beide separaten Exporte zwingend. Erhalte verwaltete Storage-/Realtime-Richtlinien.

```bash
set -euo pipefail
export MINDDY_REPO=/srv/minddy/source
export MINDDY_CURRENT_DIR=/srv/minddy/current
export SUPABASE_COMPOSE_DIR=/srv/supabase/docker
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
export BACKUP_ROOT=/mnt/backup/minddy
export FROM_TAG=v0.11.0
```

```bash
export BACKUP_ID="$(date -u +%Y%m%dT%H%M%SZ)-${FROM_TAG}"
export BACKUP_DIR="$BACKUP_ROOT/$BACKUP_ID"
test ! -e "$BACKUP_DIR"
install -d -m 0700 "$BACKUP_DIR/database" "$BACKUP_DIR/config"
git -C "$MINDDY_CURRENT_DIR" rev-parse HEAD > "$BACKUP_DIR/minddy-commit.txt"
git -C "$MINDDY_CURRENT_DIR" describe --tags --always --dirty > "$BACKUP_DIR/minddy-version.txt"
cd "$SUPABASE_COMPOSE_DIR"
git -C "$SUPABASE_COMPOSE_DIR" rev-parse HEAD > "$BACKUP_DIR/supabase-commit.txt"
docker compose images > "$BACKUP_DIR/supabase-images.txt"
docker compose ps > "$BACKUP_DIR/supabase-services.txt"
```

```bash
cd "$MINDDY_REPO"
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/roles.sql" --role-only
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/schema.sql"
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/data.sql" --use-copy --data-only \
  -x 'storage.buckets_vectors' -x 'storage.vector_indexes'
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/history_schema.sql" --schema supabase_migrations
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/history_data.sql" --use-copy --data-only \
  --schema supabase_migrations
psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -At \
  -f scripts/export-managed-policies.sql \
  > "$BACKUP_DIR/database/managed_policies.sql"
psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -Atc "
  select jsonb_build_object(
    'auth.users', (select count(*) from auth.users),
    'public.projects', (select count(*) from public.projects),
    'public.issues', (select count(*) from public.issues),
    'public.attachments', (select count(*) from public.attachments),
    'storage.buckets', (select count(*) from storage.buckets),
    'storage.objects', (select count(*) from storage.objects)
  )::text
" > "$BACKUP_DIR/database/counts.json"
```

### Rohbytes und Konfiguration erhalten {#bytes}

Stoppe bei eigenem Dateisystem-Storage storage und `imgproxy` nach dem SQL-Export und archiviere das Backend mit numerischen Eigentümern, ACLs und erweiterten Attributen. S3 benötigt einen unveränderlichen Rohsnapshot beziehungsweise eine Version. Restauriere nie über `/storage/v1/s3`, das widersprüchliche Metadaten erzeugt. Managed-Anbieter kontrollieren Plattformrollen und Dateizugriff; nutze deren unterstütztes Verfahren und erfasse dessen Umfang. Kopiere Anwendung/Supabase, Proxy, Jobs, Auth-Vorlagen, SMTP und eventuellen `pgsodium`-Wurzelschlüssel privat. `MINDDY_DATA_ROOT_KEY` und erhaltene Geheimnisse gehören dazu. SQL allein enthält keine Anhangbytes.

Sichere beim festgelegten betreiberkontrollierten Backend das vollständige `db-config`-Volume statt nur `pgsodium_root.key`. Das folgende Hilfsprogramm erhält numerische Eigentümer, Berechtigungen, ACLs und erweiterte Attribute. Bewahre sein exaktes PostgreSQL-Image zur Wiederherstellung auf. Ein anderer Schlüssel-Mount erfordert ein geprüftes Verfahren für dieses Backend. Lass Schlüssel nicht aus und nimm nicht an, ein neu erzeugter Wurzelschlüssel könne wiederhergestellte Vault-Daten lesen.

```bash
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/config/minddy.env"
install -m 0600 "$SUPABASE_COMPOSE_DIR/.env" "$BACKUP_DIR/config/supabase.env"
tar --exclude='./volumes' --exclude='./.git' \
  -C "$SUPABASE_COMPOSE_DIR" \
  -czf "$BACKUP_DIR/config/supabase-compose.tar.gz" .
cd "$SUPABASE_COMPOSE_DIR"
DB_CONTAINER="$(docker compose ps -q db)"
test -n "$DB_CONTAINER"
DB_CONFIG_VOLUME="$(docker inspect "$DB_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Name}}{{end}}{{end}}')"
BACKUP_HELPER_IMAGE="$(docker inspect "$DB_CONTAINER" --format '{{.Image}}')"
printf '%s\n' "$BACKUP_HELPER_IMAGE" > "$BACKUP_DIR/config/postgres-image-id.txt"
if [ -z "$DB_CONFIG_VOLUME" ]; then
  echo "This key mount needs a verified backend-specific backup and restore procedure." >&2
  exit 1
fi
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -czf - -C /keys . \
  > "$BACKUP_DIR/config/db-config.tar.gz"
```

```bash
cd "$SUPABASE_COMPOSE_DIR"
docker compose stop storage imgproxy
test -d "$SUPABASE_COMPOSE_DIR/volumes/storage"
tar --numeric-owner --acls --xattrs \
  -C "$SUPABASE_COMPOSE_DIR/volumes" \
  -czf "$BACKUP_DIR/storage-files.tar.gz" storage
tar -tzf "$BACKUP_DIR/storage-files.tar.gz" > "$BACKUP_DIR/storage-files.list"
cd "$BACKUP_DIR"
find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
sha256sum --check SHA256SUMS
```

### Ergebnis überprüfen {#logical-and-provider-backups-verify}

Erzeuge und prüfe `SHA256SUMS` für den vollständigen Satz, verschlüssele ihn, kopiere ihn auf einen anderen Host und prüfe erneut. Erfasse Versionen, Images, Objektzahlen und Beispieldatei-Hashes. Ein erfolgreicher Export beweist keine Wiederherstellung. Erprobe diese auf leerem Ziel mit gesicherten Versionen und Konfiguration, bevor du dich darauf verlässt; dokumentiere Anbietergrenzen ausdrücklich.

## Einen vollständigen Satz auf leerem Ziel wiederherstellen {#restore-and-roll-back}

Ein mit `minddyctl backup` erstelltes Archiv stellst du mit [`minddyctl restore`](#minddyctl-restore) wieder her, auf demselben Server oder [auf einem neuen](#minddyctl-new-server). Wiederherstellung überschreibt ihr Ziel und führt keine Daten zusammen. Hole das versiegelte externe Backup, prüfe `SHA256SUMS` und lass Quelldaten unverändert. Zielzugang, Scheduler und externe Worker bleiben gestoppt. Physisches full-Restore verlangt gesicherte Architektur und exaktes PostgreSQL-Image. Hole Quelltag und festgelegtes Upstream in neue Verzeichnisse und installiere eingefrorene Werkzeuge. Prüfe fehlendes Ziel-Datenbankverzeichnis, keine Storage-Objekte und kein `db-config`-Volume. Führe auf dem leeren physischen Ziel keinen normalen Installer oder Bootstrap aus.


![Diagramm: Geprüftes vollständiges externes Backup. Leeres isoliertes Ziel mit passenden Versionen. Datenbank, Bytes und Schlüssel gemeinsam. Konto, Inhalte und Bytes vor Öffnung prüfen.](/documentation/de/restore-and-roll-back-flow.svg)

### full-Dateisystem wiederherstellen {#physical}

Nutze die vollständige physische Sequenz mit neuen Pfaden und Volumenamen. Sie entfernt gestoppte Quellcontainer ohne Volumenlöschung, stellt kaltes PostgreSQL und Storage zusammen wieder her, restauriert `db-config` mit gesichertem Image und vergleicht dieses vor Datenbankstart. Ändere in der geschützten Umgebung nur Zielpfade, öffentliche Origins und Auth-Weiterleitungen. Erhalte JWT, Passwörter, Vault-/Anwendungsschlüssel und Release-/Imageidentität. `RESTORE_OVERRIDE` muss bei jeder weiteren Operation bleiben; Weglassen kann Quellvolumes auswählen. Kompiliere bei einer Release bis 0.50 zuerst die Offline-Hauptfunktion; starte dann Abhängigkeiten und Anwendung und prüfe Wartungsbereitschaft vor Öffnung.


Definiere vor dem ersten `compose down` den [installierten Compose-Kontext der Quellinstanz](/de/dokumentation/backups-and-restoration#context) einschließlich ihres vorhandenen Overrides.

Falls `storage-volume.tar.gz` vorhanden ist, stelle das Archiv in einem neuen benannten Linux-Volume wieder her und verbinde genau dieses Volume über den dauerhaften Restore-Override, bevor du Storage startest. Die Prüfung auf ein leeres Ziel gilt auch für dieses Volume.

```bash
compose down
export CURRENT_RELEASE_DIR=/srv/minddy/releases/saved-source
export SUPABASE_DIR=/srv/minddy/supabase-restored
export MINDDY_ENV_FILE=/etc/minddy/restored.env
export RESTORE_OVERRIDE=/etc/minddy/restore-volumes.yml
export RESTORE_DB_CONFIG=minddy-restored-db-config
(cd "$BACKUP_DIR"; sha256sum --check SHA256SUMS)
test ! -d "$SUPABASE_DIR/docker/volumes/db/data"
test -z "$(find "$SUPABASE_DIR/docker/volumes/storage" -type f -print -quit 2>/dev/null)"
if docker volume inspect "$RESTORE_DB_CONFIG" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing restore volume." >&2
  exit 1
fi
sudo tar --numeric-owner --acls --xattrs -xzf "$BACKUP_DIR/supabase-docker.tar.gz" \
  -C "$SUPABASE_DIR"
install -m 0600 "$BACKUP_DIR/instance.env" "$MINDDY_ENV_FILE"
cat > "$RESTORE_OVERRIDE" <<EOF
volumes:
  db-config:
    name: $RESTORE_DB_CONFIG
  deno-cache:
    name: minddy-restored-deno-cache
  caddy_data:
    name: minddy-restored-caddy-data
  caddy_config:
    name: minddy-restored-caddy-config
EOF
compose() {
  local files=(
    -f "$SUPABASE_DIR/docker/docker-compose.yml"
    -f "$CURRENT_RELEASE_DIR/deploy/self-hosted/compose.full.yml"
    -f "$RESTORE_OVERRIDE"
  )
  docker compose --env-file "$MINDDY_ENV_FILE" "${files[@]}" "$@"
}
BACKUP_HELPER_IMAGE="$(cat "$BACKUP_DIR/postgres-image-id.txt")"
docker image inspect "$BACKUP_HELPER_IMAGE" >/dev/null
docker volume create "$RESTORE_DB_CONFIG"
docker run --rm -i --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$RESTORE_DB_CONFIG,dst=/keys" \
  "$BACKUP_HELPER_IMAGE" -xzf - -C /keys < "$BACKUP_DIR/db-config.tar.gz"
if [ -f "$BACKUP_DIR/storage-volume.tar.gz" ]; then
  export RESTORE_STORAGE_VOLUME=minddy-restored-filesystem-storage
  if docker volume inspect "$RESTORE_STORAGE_VOLUME" >/dev/null 2>&1; then
    echo "Refusing to overwrite an existing Storage restore volume." >&2
    exit 1
  fi
  docker volume create "$RESTORE_STORAGE_VOLUME"
  docker run --rm -i --network none --user 0:0 --entrypoint tar \
    --mount "type=volume,src=$RESTORE_STORAGE_VOLUME,dst=/objects" \
    "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -xzf - -C /objects \
    < "$BACKUP_DIR/storage-volume.tar.gz"
  cat >> "$RESTORE_OVERRIDE" <<EOF
  $RESTORE_STORAGE_VOLUME:
    external: true
services:
  storage:
    volumes:
      - $RESTORE_STORAGE_VOLUME:/var/lib/storage
EOF
fi
compose create db
test "$(docker inspect "$(compose ps --all -q db)" --format '{{.Image}}')" = \
  "$BACKUP_HELPER_IMAGE"
cd "$CURRENT_RELEASE_DIR"
pnpm install --frozen-lockfile
if [ -f scripts/prepare-self-hosted-functions.mjs ]; then
  node -- scripts/prepare-self-hosted-functions.mjs --supabase-dir "$SUPABASE_DIR" \
    --env-file "$MINDDY_ENV_FILE"
fi
compose up -d --wait db database-access api-gw auth rest storage
compose up -d --wait minddy
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --skip-network --maintenance
compose up -d --wait
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

### Logischen Satz wiederherstellen {#logical}

Provisioniere für logisches Restore einen leeren Stack mit aufgezeichneten PostgreSQL-/Supabase-Versionen und passenden Konfigurationen/Schlüsseln. Prüfe Zieldatenbank und Rohstorage vor SQL. Stelle Rollen, Schema und Daten in einer Transaktion wieder her, anschließend Migrationshistorie und verwaltete Richtlinien. Stoppe Ziel-Storage und restauriere Rohdateien oder S3-Snapshot in ein neues leeres Backend. Kein Upload über Storage-API. Managed-Anbieter verlangen ihr eigenes Restore-Verfahren statt Dateisystembefehlen. Verwende den gesicherten Anwendungskommit und seine Schlüssel mit isolierten Ziel-Origins.


Die folgenden Befehle für logische Extraktion, `run.sh` und Dateisystem-Storage gelten nur für ein vom Betreiber kontrolliertes Backend. Stelle bei verwaltetem Supabase Datenbank und rohe Objektbytes mit dem unterstützten Anbieterprozess in einem leeren Ziel wieder her. Konfiguriere und starte minddy anschließend nach [der Quellinstallation](/de/dokumentation/installation#source). Führe für ein Projekt auf supabase.com keine lokalen Compose-Befehle aus.

Vor dem ersten Datenbankstart stellt die folgende Sequenz das Schlüsselarchiv in einem neuen Volume wieder her und ergänzt die installierte Compose-Dateiliste um eine eindeutige Datei `docker-compose.restore-keys.*.yml`. Behalte diesen Override bei jedem späteren Aufruf bei. Ältere Backups mit nur `pgsodium_root.key` benötigen ein geprüftes Verfahren, das ursprüngliche Eigentümer, Berechtigungen und Mount vor dem Start wiederherstellt. Die Sequenz bricht ab, statt Ersatzschlüssel zu erzeugen.

Bereite zuerst den gesicherten Supabase-Upstream-Checkout mit seinen ursprünglichen statischen Dateien unter `volumes/` vor. Setze `RESTORE_SUPABASE_DIR` auf dessen Verzeichnis `docker`. Das Konfigurationsarchiv schließt `volumes/` bewusst aus und kann diesen Checkout nicht selbst bereitstellen. Die folgenden Prüfungen verlangen den gespeicherten Commit und die Initialisierungsdateien und lehnen vorhandene Datenbank- oder Storage-Daten ab. Halte den öffentlichen Zugang gesperrt und führe die Bash-Sequenz mit `set -euo pipefail` aus, damit eine gescheiterte Prüfung oder Extraktion vor dem Start abbricht.

```bash
set -euo pipefail
export RESTORE_DB_URL='postgresql://postgres:...@restore-db:5432/postgres'
export RESTORE_SUPABASE_URL='https://restore-supabase.example.test'
export RESTORE_APP_URL='https://restore-tickets.example.test'
export RESTORE_ANON_KEY='...'
export RESTORE_SERVICE_ROLE_KEY='...'
export RESTORE_SUPABASE_DIR=/srv/restore/supabase/docker
test "$(git -C "$RESTORE_SUPABASE_DIR" rev-parse HEAD)" = \
  "$(cat "$BACKUP_DIR/supabase-commit.txt")"
for file in volumes/db/realtime.sql volumes/db/webhooks.sql volumes/db/roles.sql \
  volumes/db/jwt.sql volumes/db/_supabase.sql volumes/db/logs.sql \
  volumes/db/pooler.sql volumes/api/envoy/envoy.yaml volumes/api/envoy/cds.yaml \
  volumes/api/envoy/lds.template.yaml volumes/api/envoy/docker-entrypoint.sh \
  volumes/pooler/pooler.exs; do
  test -f "$RESTORE_SUPABASE_DIR/$file"
done
test ! -d "$RESTORE_SUPABASE_DIR/volumes/db/data"
if [ -e "$RESTORE_SUPABASE_DIR/volumes/storage" ]; then
  STORAGE_FIRST_OBJECT="$(find "$RESTORE_SUPABASE_DIR/volumes/storage" -type f -print -quit)"
  test -z "$STORAGE_FIRST_OBJECT"
fi
tar -C "$RESTORE_SUPABASE_DIR" \
  -xzf "$BACKUP_DIR/config/supabase-compose.tar.gz"
install -m 0600 "$BACKUP_DIR/config/supabase.env" "$RESTORE_SUPABASE_DIR/.env"
cd "$RESTORE_SUPABASE_DIR"
if [ -f "$BACKUP_DIR/config/pgsodium_root.key" ] && \
   [ ! -f "$BACKUP_DIR/config/db-config.tar.gz" ]; then
  echo "Legacy standalone key backup: restore its original ownership and mount before startup." >&2
  exit 1
fi
test -f "$BACKUP_DIR/config/db-config.tar.gz"
test -f "$BACKUP_DIR/config/postgres-image-id.txt"
export RESTORE_DB_CONFIG=minddy-logical-restored-db-config
if docker volume inspect "$RESTORE_DB_CONFIG" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing key restore volume." >&2
  exit 1
fi
RESTORE_KEYS_OVERRIDE="$(mktemp docker-compose.restore-keys.XXXXXX.yml)"
BACKUP_HELPER_IMAGE="$(cat "$BACKUP_DIR/config/postgres-image-id.txt")"
docker image inspect "$BACKUP_HELPER_IMAGE" >/dev/null
docker volume create "$RESTORE_DB_CONFIG"
docker run --rm -i --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$RESTORE_DB_CONFIG,dst=/keys" \
  "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -xzf - -C /keys \
  < "$BACKUP_DIR/config/db-config.tar.gz"
cat > "$RESTORE_KEYS_OVERRIDE" <<EOF
volumes:
  db-config:
    name: $RESTORE_DB_CONFIG
EOF
sh run.sh config add "$RESTORE_KEYS_OVERRIDE"
sh run.sh start
psql "$RESTORE_DB_URL" -X -v ON_ERROR_STOP=1 -Atc \
  'select current_database(), inet_server_addr(), version()'
```

```bash
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/roles.sql" \
  --file "$BACKUP_DIR/database/schema.sql" \
  --command 'SET session_replication_role = replica' \
  --file "$BACKUP_DIR/database/data.sql" \
  --dbname "$RESTORE_DB_URL"
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/history_schema.sql" \
  --file "$BACKUP_DIR/database/history_data.sql" \
  --dbname "$RESTORE_DB_URL"
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/managed_policies.sql" \
  --dbname "$RESTORE_DB_URL"
```

```bash
cd "$RESTORE_SUPABASE_DIR"
docker compose stop storage imgproxy
test -d "$RESTORE_SUPABASE_DIR/volumes/storage"
tar --numeric-owner --acls --xattrs \
  -C "$RESTORE_SUPABASE_DIR/volumes" \
  -xzf "$BACKUP_DIR/storage-files.tar.gz"
docker compose up -d storage imgproxy
```

```bash
export RESTORE_RELEASE_DIR="/srv/restore/minddy/releases/$BACKUP_ID"
git -C "$MINDDY_REPO" worktree add --detach "$RESTORE_RELEASE_DIR" \
  "$(cat "$BACKUP_DIR/minddy-commit.txt")"
cd "$RESTORE_RELEASE_DIR"
install -m 0600 "$BACKUP_DIR/config/minddy.env" .env.local
export MINDDY_PUBLIC_SUPABASE_URL="$RESTORE_SUPABASE_URL"
export MINDDY_PUBLIC_SUPABASE_ANON_KEY="$RESTORE_ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$RESTORE_SERVICE_ROLE_KEY"
export MINDDY_PUBLIC_APP_URL="$RESTORE_APP_URL"
pnpm install --frozen-lockfile
pnpm build
pnpm verify:supabase --db-url "$RESTORE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
```


Starte die wiederhergestellte Anwendung nach Quellbuild und Prüfung mit `pnpm start` oder dem aufgezeichneten Prozessmanager aus [der Quellinstallation](/de/dokumentation/installation#source). Halte öffentlichen Zugang und Jobs bis zum Bestehen der folgenden Prüfungen geschlossen.

### Ergebnis überprüfen {#restore-and-roll-back-verify}

Vergleiche erfasste Datensatz- und Objektzahlen. Melde dich mit wiederhergestelltem Konto und MFA an, lies verschlüsselte Projekte/Tickets/Seiten und lade Objekte jedes Buckets mit gleichem SHA-256 herunter. Prüfe Integrationen, widerrufene Schlüssel, Realtime, Jobs, OAuth/MCP und Callback-Origins. Erfasse Zielpfade, Volumes, Versionen, Dauer und beobachtetes Datenverlustfenster. Verwende nach Migrationsfehler den passenden Vorupdatesatz. Nach Backup wieder geöffnete Schreibzugriffe können bei Rücksetzung verloren gehen. Erfinde keine Rückwärtsmigrationen und erkläre gesunde Container nicht zur Wiederherstellungsprüfung.
