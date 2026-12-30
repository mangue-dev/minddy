---
{
  "id": "update-an-instance",
  "locale": "de",
  "title": "Instanzaktualisierungen",
  "shareHighlights": [
    {
      "text": "Instanzaktualisierungen",
      "tone": "sage",
      "icon": "cycle"
    }
  ],
  "summary": "Aktualisiere eine selbst gehostete minddy-Instanz jeweils um eine veröffentlichte Version: sichern, Migrationen anwenden, Wiederherstellung prüfen, dann wieder öffnen.",
  "topic": "Instanz betreiben",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 24,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "docs/self-hosting-distribution.md",
      "deploy/self-hosted/install.sh",
      "deploy/self-hosted/minddyctl",
      "scripts/self-hosting-ops.mjs",
      "components/admin/admin-instance-status.tsx"
    ]
  },
  "review": {
    "revision": 24,
    "fact": "agent:claude-code (0.60.2 release review: translated from English revision 24; see the English fact for sources); agent:claude-code (0.60.1 release review: translated from English revision 23; see the English fact for sources); agent:claude-code (MIN-1242: translated from English revision 22; see the English fact for sources); agent:claude-code (MIN-1264: translated from English revision 21; see the English fact for sources); agent:claude-code (MIN-1247: translated from English revision 20; see the English fact for sources); agent:claude-code (MIN-654: the first official release with the Storage signed-URL fix and the last ones with PostgreSQL 17.6 read in the upstream self-hosted/v0.8.7 Compose file and changelog; that release run on the preview server; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-654: the full profile's ES256 session signing keys, the ensureSigningKeys step and their addition by minddyctl up and update checked against deploy/self-hosted/compose.full.yml, scripts/self-hosting-install.mjs and scripts/self-hosting-ops.mjs with their unit tests; a full-profile instance installed without keys on a disposable server, then given its keys through minddy-ops render-env: sessions opened before kept working, new ES256 sessions accepted by the application, PostgREST and Realtime, forged tokens refused; the renewal after a rollback read in lib/session-revocation.ts, not exercised; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1222: the full profile's on-demand services (Studio and postgres-meta in profile studio; Supavisor, imgproxy and Edge Functions in profile supabase-unused), the removed Edge Functions bundle step and the rm line checked against deploy/self-hosted/compose.full.yml and deploy/self-hosted/minddyctl with docker compose config and the minddyctl stub tests; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1191: GHSA-96wh-5j83-x95c and GHSA-3m3f-pjv4-x2fp ranges read on the GitHub advisories, storage-api v1.89.12 in self-hosted/v0.8.4 and v1.98.7 in self-hosted/v0.8.6 read in the upstream Compose files, the single-tenant JWT_JWKS fallback read in the storage-api v1.89.12 source, the JWT_JWKS merge checked with docker compose config against the overlay; check command not run on a self-hosted instance; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-853: #minddyctl rewritten for minddyctl update, minddyctl rollback, the Updates section of the Instance tab and install.sh --update, with a pointer from #update-an-instance; checked against deploy/self-hosted/minddyctl, deploy/self-hosted/install.sh, scripts/self-hosting-ops.mjs, components/admin/admin-instance-status.tsx and messages/*.json with their unit tests and stub commands; no update run on a real server; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1145: backups of a minddyctl server now point to minddyctl backup, checked against deploy/self-hosted/minddyctl; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1144: minddyctl adopt and the installer's refusal to change an installed release checked against deploy/self-hosted/minddyctl, install.sh and scripts/self-hosting-ops.mjs with their tests, stub commands only; no server adopted; figure carried forward unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (MIN-891: GHSA-2p28-q2vx-mw6w ranges read on the GitHub advisory, storage-api v1.81.0 read in the pinned self-hosted/v0.8.3 Compose file, S3_PROTOCOL_ENABLED merge checked with docker compose config against the overlay; no operator rehearsal; no screenshot in scope); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-936: GHSA-fgvp-cqg6-q8h2 range and fix read on the GitHub advisory, storage-api v1.81.0 in self-hosted/v0.8.3 and v1.89.12 in self-hosted/v0.8.4 read in the upstream Compose files, token issuers checked in the installer, the overlays and the code that writes auth users; check commands not run on a self-hosted instance; no operator rehearsal; no screenshot in scope); agent:claude-code (MIN-986: CVE-2026-6460 fixed minors read in the PostgreSQL announcement, supabase/postgres:17.6.1.136 read in the self-hosted/v0.8.3 and v0.8.4 Compose files, 17.12.0.000 index digest and amd64/arm64 manifests read on Docker Hub; a 17.6.1.136 data volume restarted on 17.12.0.000 on a local Docker host, data kept and supabase_vault updated with the documented command; full profile not reinstalled; no operator rehearsal; no screenshot in scope); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: v0.40.0 named as the release that pins self-hosted/v0.8.4 and PostgreSQL 17.12, checked against deploy/self-hosted/compatibility.json and compose.full.yml; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1264 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1247 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-654 changed sentences translated from en; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (de MIN-654 changed passages translated from en; self-reviewed against the locale glossary and the informal register; agent review, not human acceptance); agent:claude-code (de MIN-1222 changed passage; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (de MIN-1191 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1145 changed passage translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (de MIN-1144 passages translated from en revision 13, reviewed against docs/localization-and-copy.md; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-788 changed passages; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-891 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-936 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-986 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-970 changed passage; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Eine Instanz mit gesichertem Rückweg aktualisieren"
  ],
  "figures": [
    {
      "id": "update-an-instance-flow",
      "kind": "diagram",
      "src": "/documentation/de/update-an-instance-flow.svg",
      "alt": "Diagramm: Schreiben und Jobs stoppen. Vollständiges Vorupdate-Backup versiegeln. Zielmigrationen, danach Zielanwendung. Wiederherstellung prüfen und öffnen.",
      "caption": "Lies die Schritte in dieser Reihenfolge. Schreiben und Jobs stoppen. Vollständiges Vorupdate-Backup versiegeln. Zielmigrationen, danach Zielanwendung. Wiederherstellung prüfen und öffnen.",
      "revision": 24,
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
            "title": "Schreiben und Jobs stoppen"
          },
          {
            "title": "Vollständiges Vorupdate-Backup versiegeln"
          },
          {
            "title": "Zielmigrationen, danach Zielanwendung"
          },
          {
            "title": "Wiederherstellung prüfen und öffnen"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "update-an-instance-flow"
  ]
}
---

## Eine Instanz mit gesichertem Rückweg aktualisieren {#update-an-instance}

Auf einem mit `minddyctl` installierten Server nutze [`minddyctl update`](#minddyctl) statt der folgenden Schritte. Aktualisiere eine veröffentlichte Version nach der anderen. Lies Hinweise, Migrationsunterschiede und Kompatibilitätseinträge. Kombiniere das minddy-Update nicht mit einem PostgreSQL-Hauptversionswechsel oder dem Austausch einzelner Supabase-Images. Wenn der Zieleintrag eine neue offizielle Supabase-Version festlegt, [verschiebe den Upstream-Checkout](#supabase-release) im selben Wartungsfenster. Prüfe Zielquellcode, Release-Prüfsummen und OCI-Digest und bereite ein separates Verzeichnis mit eingefrorenen Abhängigkeiten vor. Kündige Ausfall und Abbruchfrist an. Bestätige nutzbares externes Backup und kürzlich erfolgreiche Wiederherstellung. Halte die aktuelle Anwendung und geschützte Umgebung startfähig.

Einige Migrationen löschen Daten ausgemusterter Funktionen endgültig. Das Update von v0.11.0 auf v0.20.0 entfernt die Einträge benutzerdefinierter Domains, die Läufe und Unterhaltungen des Code-Agenten samt Verlauf und Verbindungen sowie die gespeicherten Ansichten der Befehlspalette (persönliche Lesezeichen; Board-Ansichten bleiben erhalten). Nach diesen Migrationen kann nur das vollständige Backup von vor dem Update sie zurückholen.


![Diagramm: Schreiben und Jobs stoppen. Vollständiges Vorupdate-Backup versiegeln. Zielmigrationen, danach Zielanwendung. Wiederherstellung prüfen und öffnen.](/documentation/de/update-an-instance-flow.svg)

## Das full-Profil aktualisieren {#full}

Verwende den full-Compose-Kontext des Kaltbackup-Artikels. Stoppe öffentliche Zugänge, Schreibzugriffe, Worker und Scheduler und erstelle den vollständigen versiegelten Satz. Kopiere die Umgebung mit Modus `0600` nach `TARGET_ENV_FILE` und ändere nur `MINDDY_RELEASE`, `MINDDY_IMAGE`, `MINDDY_DEPLOY_DIR` und `MINDDY_ENV_FILE` für das geprüfte Ziel. Behalte URLs, Zugangsdaten, Schlüssel und Funktionsauswahl. Lösche `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` sowie die Vercel-Sandbox-Variablen `VERCEL_TOKEN`, `VERCEL_TEAM_ID` und `VERCEL_PROJECT_ID`, falls eine frühere Release sie hinterlassen hat: Die Anwendung liest sie nicht mehr, und `--remove-orphans` entfernt den ausgemusterten Container `agent-runner`. Die folgende Sequenz im installierten Kontext startet nur Backendabhängigkeiten, migriert mit Zielcode und prüft die Anwendung bei gestopptem Caddy und Scheduler. Das full-Profil startet Studio, postgres-meta, Supavisor, imgproxy und Edge Functions nicht mehr, da minddy sie nicht aufruft; die `rm`-Zeile nach dem letzten `compose up` entfernt die Container, die eine frühere Release hinterlassen hat. Auf einem `minddyctl`-Server öffnet `sudo minddyctl studio` Studio, wenn du es brauchst.

Beim Update von v0.10.30 auf v0.11.0 führt die Zielversion `MINDDY_DATA_ROOT_KEY` ein. Ergänze den Schlüssel nur, wenn die vorhandene Konfiguration keinen Root-Schlüssel enthält, und behalte alle bisherigen Geheimnisse zur Verschlüsselung von Zugangsdaten. Der folgende Befehl schreibt einen neuen Root-Schlüssel mit 32 Bytes direkt in die geschützte Zieldatei, ohne ihn anzuzeigen, und ersetzt keinen ungültigen gespeicherten Wert. Ist die Quelle v0.11.0 oder neuer, existiert der Root-Schlüssel normalerweise bereits, und der Befehl prüft ihn nur. Der Root-Schlüssel allein aktiviert keine Inhaltsverschlüsselung: Ohne `MINDDY_CONTENT_ENCRYPTION_ENABLED=true` bleibt sie deaktiviert.

Releases nach v0.50.0 signieren die Sitzungen im full-Profil mit einem eigenen ES256-Schlüsselpaar der Instanz, sodass die Anwendung jede Sitzung selbst prüft, statt bei jeder Anfrage Auth zu fragen. Der private Schlüssel in `JWT_KEYS` erreicht nur Auth; der öffentliche Schlüssel in `JWT_JWKS` geht an PostgREST und Realtime. Der Schritt `ensureSigningKeys` unten fügt beide in die Zieldatei ein, wenn sie keine enthält, und ersetzt nie bereits gesetzte Schlüssel. Vor dem Update geöffnete Sitzungen bleiben gültig, und Storage prüft signierte URLs weiterhin allein mit dem JWT-Secret.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_ENV_FILE=/etc/minddy/target.env
install -m 0600 "$MINDDY_ENV_FILE" "$TARGET_ENV_FILE"
compose up -d --wait db database-access api-gw auth rest storage
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
node --input-type=module <<'NODE'
import {readFileSync, writeFileSync, chmodSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {parseEnvironment} from './scripts/self-hosting-install.mjs';
const file = process.env.TARGET_ENV_FILE;
const text = readFileSync(file, 'utf8');
const values = parseEnvironment(text);
if (Object.hasOwn(values, 'MINDDY_DATA_ROOT_KEY')) {
  if (!/^[a-f0-9]{64}$/i.test(values.MINDDY_DATA_ROOT_KEY)) {
    throw new Error('Recover the valid existing root key; do not replace it.');
  }
} else {
  writeFileSync(file, text + '\nMINDDY_DATA_ROOT_KEY=' + randomBytes(32).toString('hex') + '\n', {mode: 0o600});
  chmodSync(file, 0o600);
}
NODE
node --input-type=module -e '
  import {ensureSigningKeys} from "./scripts/self-hosting-install.mjs";
  ensureSigningKeys(process.env.TARGET_ENV_FILE);
'
SUPABASE_DB_URL="$(node --input-type=module -e '
  import {readFileSync} from "node:fs";
  import {parseEnvironment,fullBootstrapDatabaseUrl} from "./scripts/self-hosting-install.mjs";
  console.log(fullBootstrapDatabaseUrl(parseEnvironment(readFileSync(process.env.TARGET_ENV_FILE,"utf8"))));
')"
node -- scripts/bootstrap-supabase.mjs --db-url "$SUPABASE_DB_URL" \
  --env-file "$TARGET_ENV_FILE" --existing-env --supabase-url http://127.0.0.1:8001 --enable scheduler
unset SUPABASE_DB_URL
export CURRENT_RELEASE_DIR="$TARGET_RELEASE_DIR"
export MINDDY_ENV_FILE="$TARGET_ENV_FILE"
compose pull minddy
compose up -d --wait --remove-orphans minddy
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --skip-network --maintenance
compose up -d --wait
compose --profile studio --profile supabase-unused rm --stop --force \
  studio meta supavisor imgproxy functions
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

## Zu einer neuen festgelegten Supabase-Version wechseln {#supabase-release}

v0.20.1 legt das offizielle Supabase `self-hosted/v0.8.3` statt `self-hosted/v0.7.2` fest und behebt damit die Sicherheitshinweise zu Storage und Realtime vom Oktober 2026. v0.40.0 legt `self-hosted/v0.8.4` statt `self-hosted/v0.8.3` fest; führe dieselbe Sequenz aus, wenn du von v0.30.1 kommst. v0.60.0 legt `self-hosted/v0.8.7` statt `self-hosted/v0.8.4` fest und bringt damit die unten beschriebenen Korrekturen für Storage und Auth; führe dieselbe Sequenz aus, wenn du von v0.50.0 oder früher kommst. Wenn der Zieleintrag eine andere Supabase-Version festlegt, führe die folgenden Befehle im full-Profil nach dem versiegelten Backup und vor der obigen Update-Sequenz aus. Checke den neuen Commit nie im bestehenden Upstream-Verzeichnis aus: Es enthält die Datenbank- und Storage-Dateien. Hole ihn mit den Werkzeugen der Zielversion in ein neues Verzeichnis und verschiebe die Daten, während alle Dienste gestoppt sind. Ab `self-hosted/v0.8.3` ersetzt Envoy Kong, und der Gateway-Dienst heißt `api-gw`; die Sequenz entfernt daher den gestoppten Container `supabase-kong`. Die geschützte Umgebung braucht keine neue Variable.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_SUPABASE_DIR=/srv/minddy/supabase-vX.Y.NEXT
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
node scripts/fetch-official-supabase.mjs --destination "$TARGET_SUPABASE_DIR"
compose stop
SOURCE_VOLUMES="$SUPABASE_DIR/docker/volumes"
TARGET_VOLUMES="$TARGET_SUPABASE_DIR/docker/volumes"
test ! -e "$TARGET_VOLUMES/db/data"
sudo mv "$SOURCE_VOLUMES/db/data" "$TARGET_VOLUMES/db/data"
if [ -d "$SOURCE_VOLUMES/storage" ]; then
  sudo find "$SOURCE_VOLUMES/storage" -mindepth 1 -maxdepth 1 ! -name .gitkeep \
    -exec mv -t "$TARGET_VOLUMES/storage" {} +
fi
if [ -d "$SOURCE_VOLUMES/snippets" ]; then
  sudo mv "$SOURCE_VOLUMES/snippets" "$TARGET_VOLUMES/snippets"
fi
docker rm supabase-kong 2>/dev/null || true
export SUPABASE_DIR="$TARGET_SUPABASE_DIR"
export CURRENT_RELEASE_DIR="$TARGET_RELEASE_DIR"
```

Führe danach die Update-Sequenz des full-Profils aus. Behalte das alte Upstream-Verzeichnis, bis die wieder geöffnete Instanz ihre Prüfungen besteht. Für ein Zurückrollen stellst du das versiegelte Backup mit der vorherigen Version und ihrem gespeicherten Upstream-Commit wieder her.

Offizielle Supabase-Releases bis einschließlich `self-hosted/v0.8.3` liefern eine Storage-Version, die von GHSA-2p28-q2vx-mw6w betroffen ist: Eine abgefangene signierte S3-Anfrage lässt sich nach ihrem Ablauf erneut senden. minddy nutzt den S3-Endpunkt von Storage nicht; Releases nach v0.20.1 schalten ihn deshalb im full-Profil ab und weisen `/storage/v1/s3` in Caddy ab. Füge unter v0.20.1 oder älter diesen Block in die `compose.full.yml` deines aktuellen Release-Verzeichnisses ein und führe dann `compose up -d --wait storage` aus. Betreibst du für das Managed-Profil ein eigenes Supabase, aktualisiere Storage auf 1.84.14 oder neuer oder setze dort `S3_PROTOCOL_ENABLED=false`. Ein Supabase-Cloud-Projekt erhält die Korrektur von Supabase.

```yaml
services:
  storage:
    environment:
      S3_PROTOCOL_ENABLED: "false"
```

Die Storage-Version in `self-hosted/v0.8.3` ist außerdem von GHSA-fgvp-cqg6-q8h2 betroffen: Eine Anfrage mit einem gültig signierten Token mit `role: "none"` umgeht die Sicherheit auf Zeilenebene der Storage-Tabellen. Nur ein Token-Aussteller, dem die Instanz vertraut, kann ein solches Token signieren, und die Referenzprofile haben keinen: minddy signiert nur die Schlüssel `anon` und `service_role`, und Auth signiert die für jeden Nutzer gespeicherte Rolle, die minddy nie ändert. v0.40.0 stellt das full-Profil auf `self-hosted/v0.8.4` um, das die korrigierte Storage-Version liefert; aktualisiere das Storage-Image nicht einzeln. Prüfe auf v0.30.1 oder älter, dass der Dienst `auth` keine Variable `GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_*` setzt und jeder Nutzer die Rolle `authenticated` hat. Ist ein Hook aktiv, entferne ihn oder lass ihn eine bestehende Datenbankrolle ausgeben; bereits signierte Tokens bleiben gültig, bis `JWT_EXPIRY` abgelaufen ist. Betreibst du für das Managed-Profil ein eigenes Supabase, aktualisiere Storage auf 1.89.9 oder neuer. Ein Supabase-Cloud-Projekt erhält die Korrektur von Supabase.

```bash
compose exec auth env | grep GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN || echo "no access-token hook"
compose exec db psql -U postgres -Atc "select coalesce(role, '<null>'), count(*) from auth.users group by 1"
```

Storage vor 1.105.1 akzeptiert eine signierte URL, die mit einem beliebigen Schlüssel aus seinem vertrauenswürdigen Schlüsselsatz signiert ist (GHSA-96wh-5j83-x95c). Das erste offizielle Supabase-Release mit der Korrektur ist `self-hosted/v0.8.7`. Eine solche URL fälschen kann nur, wer den privaten Teil eines dieser Schlüssel besitzt. Die Referenzprofile geben Storage keinen Schlüsselsatz: Es prüft signierte URLs allein mit dem JWT-Secret, und wer dieses Secret besitzt, kontrolliert die Instanz ohnehin. Releases nach v0.50.0 setzen im full-Profil einen leeren Satz auf `storage`, damit ein später für einen anderen Dienst hinzugefügter Schlüssel Storage nicht erreicht. Unter v0.50.0 oder älter muss der folgende Befehl `no key set` oder `{"keys":[]}` ausgeben; andernfalls füge den folgenden Block in die `compose.full.yml` deines aktuellen Release-Verzeichnisses ein und führe dann `compose up -d --wait storage` aus. Storage bis einschließlich 1.89.9 erlaubt außerdem, mit einer vorsignierten S3-Upload-URL beliebige Objekte zu kopieren (GHSA-3m3f-pjv4-x2fp); `self-hosted/v0.8.4` liefert Storage 1.89.12, und das full-Profil schaltet das S3-Protokoll ab. Betreibst du für das Managed-Profil ein eigenes Supabase, aktualisiere Storage auf 1.105.1 oder neuer; das behebt beides. Ein Supabase-Cloud-Projekt erhält die Korrekturen von Supabase.

```bash
compose exec storage printenv JWT_JWKS || echo "no key set"
```

```yaml
services:
  storage:
    environment:
      JWT_JWKS: '{"keys":[]}'
```

Auth vor 2.200.0 akzeptiert die Tokens seines eigenen OAuth-2.1-Servers an Endpunkten, die nur für die Sitzung des Benutzers gedacht sind (GHSA-3vm6-7667-4q5h). Eine vom Benutzer autorisierte Anwendung konnte dadurch seine Kontodaten ändern, in manchen Konfigurationen auch sein Passwort. Das erste offizielle Supabase-Release mit der Korrektur ist `self-hosted/v0.8.7`. Betroffen ist eine Instanz nur, wenn dieser OAuth-Server eingeschaltet ist. Er ist standardmäßig ausgeschaltet, und minddy nutzt ihn nicht: Über MCP verbundene Agenten verwenden den OAuth-Server der Anwendung. Releases nach v0.50.0 lassen ihn im full-Profil und auf der lokalen Instanz ausgeschaltet. Unter v0.50.0 oder älter muss der folgende Befehl im full-Profil `false` oder `not set` ausgeben; andernfalls füge den folgenden Block in die `compose.full.yml` deines aktuellen Release-Verzeichnisses ein und führe dann `compose up -d --wait auth` aus. Bereits ausgestellte Tokens bleiben gültig, bis `JWT_EXPIRY` abgelaufen ist. Betreibst du für das Managed-Profil ein eigenes Supabase, aktualisiere Auth auf 2.200.0 oder neuer oder lass seinen OAuth-Server ausgeschaltet. Ein Supabase-Cloud-Projekt erhält die Korrektur von Supabase.

```bash
compose exec auth printenv GOTRUE_OAUTH_SERVER_ENABLED || echo "not set"
```

```yaml
services:
  auth:
    environment:
      GOTRUE_OAUTH_SERVER_ENABLED: "false"
```

Auth vor 2.199.0 kann ein Konto preisgeben, das eine E-Mail-Adresse und eine Telefonnummer hat, von denen nur eine bestätigt ist (GHSA-r7g6-jjgr-mh3q): Eine Registrierung mit der unbestätigten Angabe öffnet das Konto ohne sein Passwort. Das erste offizielle Supabase-Release mit der Korrektur ist `self-hosted/v0.8.6`. minddy legt nie ein solches Konto an. Die Admin-API von Auth, Studio, eine SQL-Abfrage oder die manuelle Kontoverknüpfung können es. Die manuelle Verknüpfung ist standardmäßig ausgeschaltet, und Releases nach v0.50.0 lassen sie im full-Profil und auf der lokalen Instanz ausgeschaltet. Führe im full-Profil die folgenden Befehle aus. Unter v0.50.0 oder älter muss der erste `false` oder `not set` ausgeben; andernfalls füge diese Variable mit dem Wert `"false"` in die `compose.full.yml` ein, neben `GOTRUE_OAUTH_SERVER_ENABLED` wie oben, und führe dann `compose up -d --wait auth` aus. Solange Auth älter als 2.199.0 ist, muss der zweite `0` ausgeben; andernfalls kläre die unbestätigte Adresse oder Nummer jedes Kontos mit seinem Inhaber und bestätige oder entferne dann diese Adresse oder Nummer. Betreibst du für das Managed-Profil ein eigenes Supabase, aktualisiere Auth auf 2.199.0 oder neuer. Ein Supabase-Cloud-Projekt hat die Korrektur bereits.

```bash
compose exec auth printenv GOTRUE_SECURITY_MANUAL_LINKING_ENABLED || echo "not set"
compose exec db psql -U postgres -Atc "select count(*) from auth.users where email <> '' and phone <> '' and (email_confirmed_at is null) <> (phone_confirmed_at is null)"
```

Offizielle Supabase-Releases bis einschließlich `self-hosted/v0.8.7` liefern PostgreSQL 17.6, das von CVE-2026-6460 betroffen ist: Eine Datenbankrolle, die Objekte anlegen kann, kann Code auf dem Datenbankserver ausführen. Ab v0.40.0 pinnen Releases im full-Profil das korrigierte Image `supabase/postgres:17.12.0.000` auf `db`. Es bleibt bei PostgreSQL 17, daher starten die vorhandenen Daten unverändert, ohne Konvertierung. Auf v0.30.1 oder älter erstellst du ein versiegeltes Backup, fügst die `image`-Zeile unten unter `db` in die `compose.full.yml` deines aktuellen Release-Verzeichnisses ein und führst dann `compose up -d --wait` aus.

```yaml
services:
  db:
    image: supabase/postgres:17.12.0.000@sha256:8630950b489ecc70563300180287a98c192a4a48f5ae00b4febdaeea1abe85de
```

```bash
compose exec db psql -U postgres -Atc "show server_version"
compose exec db psql -U postgres -Atc "select e.extname from pg_extension e join pg_available_extensions a on a.name = e.extname where a.default_version <> e.extversion"
compose exec db psql -U postgres -Atc "alter extension supabase_vault update"
```

Der erste Befehl muss 17.12 oder neuer ausgeben. Der zweite listet die zu aktualisierenden Erweiterungen; von 17.6 aus ist das `supabase_vault`, das der dritte Befehl aktualisiert. Wenn du für das managed-Profil dein eigenes Supabase betreibst, stelle PostgreSQL auf 17.12 oder neuer um (15.20 bei PostgreSQL 15). Ein Supabase-Cloud-Projekt wird über sein Dashboard aktualisiert, sobald Supabase 17.12 anbietet.

## Managed- und Quellcodebetrieb unterscheiden {#managed-source}

Managed OCI folgt demselben Zielumgebungs- und Imageablauf mit anbietergesteuertem Datenbank-/Storage-Backup und Migrationszugriff statt lokalen Backenddiensten. Bei Quellcode baust du den Zieltag, sperrst öffentliche API-Schreibzugriffe, sicherst logisch beziehungsweise beim Anbieter, bootstrappst mit Zielcode und startest Produktion hinter Wartung. Ersetze OCI zur Prüfung nicht durch einen Quellcodeprozess. Starte alten Code nicht auf geändertem Schema ohne ausdrückliche Kompatibilitätsgarantie.


Die lokalen Compose-Befehle im folgenden Quellverfahren gelten nur für ein vom Betreiber kontrolliertes Backend. Ersetze bei verwaltetem Supabase das Anhalten und Starten des Backends sowie den Migrationszugriff durch unterstützte Anbieteroperationen. Bewahre die geschützte minddy-Umgebung und ein vollständiges Anbieter-Backup auf und starte anschließend die geprüfte Zielanwendung.


Setze für das Quellverfahren `MINDDY_REPO` auf das versionierte Quellrepository, `SUPABASE_COMPOSE_DIR` auf das betreiberkontrollierte Backend aus [dem logischen Backup-Kontext](/de/dokumentation/backups-and-restoration#outage), `TO_TAG` auf den tatsächlich nächsten veröffentlichten und geprüften Tag und `TARGET_RELEASE_DIR` auf dessen separat erstellten Checkout. Stelle die passenden Datenbank- und öffentlichen API-Variablen privat bereit. Starte das Ziel nach Bootstrap und Prüfung mit `pnpm start` oder deinem vorhandenen Prozessmanager hinter der Wartung. Öffne den Zugang erst nach den folgenden Prüfungen.

```bash
test "$(git -C "$TARGET_RELEASE_DIR" rev-parse HEAD)" = \
  "$(git -C "$MINDDY_REPO" rev-parse "${TO_TAG}^{commit}")"
test -d "$TARGET_RELEASE_DIR/.next"
cd "$SUPABASE_COMPOSE_DIR"
docker compose up -d storage imgproxy
cd "$TARGET_RELEASE_DIR"
pnpm bootstrap:supabase -- --db-url "$SUPABASE_DB_URL" --env-file .env.local
pnpm verify:supabase --db-url "$SUPABASE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
curl --fail --silent --show-error "$MINDDY_PUBLIC_SUPABASE_URL/auth/v1/health"
```

## Mit minddyctl verwaltete Server {#minddyctl}

Ein mit [einem einzigen Befehl](/de/dokumentation/installation#one-command) installierter Server hält seine Konfiguration in `/etc/minddy` und seine Release unter `/opt/minddy/current`. Er wird mit einer Schaltfläche oder einem Befehl aktualisiert; die Abläufe oben gelten für Instanzen, die `minddyctl` nicht verwaltet.

In der [Verwaltungskonsole](/de/dokumentation/instance-administration#instance-health) hat der Tab **Instanz** einen Abschnitt **Updates**. Ist eine Release erschienen, zeigt er **Update verfügbar** mit einem Link zu den Versionshinweisen. **Aktualisieren** fragt nach einer Bestätigung und deinem Zwei-Faktor-Code, dann führt der Host-Agent das Update aus: Der Abschnitt zeigt jeden Schritt, und die Seite kommt zurück, sobald die neue Version antwortet. **Letztes Update** zeigt danach, wie es endete. Auf dem Server ist dasselbe Update ein Befehl; `--check` sagt nur, welche Release als Nächstes kommt:

```bash
sudo minddyctl update --check
sudo minddyctl update
```

`minddyctl update` lädt die Release herunter und prüft ihre Signatur wie der Installer, dann prüft es den Wechsel anhand der Kompatibilitätstabelle der Release. Es sichert den Server mit [`minddyctl backup`](/de/dokumentation/backups-and-restoration#minddyctl), schreibt die neuen Image-Pins in `/etc/minddy/minddy.env`, lädt die Images, wendet die Migrationen an und startet die neue Version. Zum Schluss prüft es, dass die Anwendung mit dieser Version antwortet.

Releases werden einzeln installiert: `update` wechselt zur Release nach der installierten, nie weiter. Führe es für jede Release erneut aus, bis zur neuesten. `--to` nennt die nächste Release ausdrücklich und lehnt jede andere ab. Verschiebt die nächste Release die offiziellen Supabase-Dateien des vollständigen Profils, hält `update` an, bevor es etwas ändert; die Hinweise dieser Release nennen die Schritte.

Schlägt ein Schritt fehl, bevor die neue Release an ihrem Platz ist, hat sich nichts geändert, und die installierte Version läuft weiter. Startet die neue Version nicht oder antwortet sie nicht, stellt `minddyctl` die Dateien und die Konfiguration der vorherigen Release wieder her und startet sie erneut, mit denselben Daten: Die Migrationen jeder Release bleiben mit der vorherigen Release kompatibel. Um nach einem gelungenen Update von Hand zurückzugehen, führe `sudo minddyctl rollback` aus. Funktioniert auch die vorherige Release nicht mit den Daten, stelle die vor dem Update erstellte Sicherung mit [`minddyctl restore`](/de/dokumentation/backups-and-restoration#minddyctl-restore) wieder her.

Im full-Profil fügen `minddyctl up` und `minddyctl update` außerdem die [Schlüssel zum Signieren der Sitzungen](#full) in `/etc/minddy/minddy.env` ein, wenn die Datei keine enthält. Ein Rollback stellt die vor dem Update gesicherte Konfiguration ohne diese Schlüssel wieder her: Jeder Browser erneuert dann seine Sitzung einmal, ohne erneute Anmeldung.

Auf einem Server, dessen `minddyctl` noch keinen Befehl `update` hat, führe den Installer mit `--update` aus. Er prüft und platziert die neueste Release oder die, die `MINDDY_VERSION` nennt, und führt dann das `minddyctl update` dieser Release aus:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- --update
```

Eine erneute Installation ohne `--update` ändert die Release eines installierten Servers nie. Derselbe Befehl schließt eine Installation von v0.60.0 ab, deren Installer vor der Backup-Passphrase, dem täglichen Backup und dem Host-Agent abbricht: Er bringt den Server auf die neueste Release und richtet sie ein.

Eine aus dem Quellcode installierte Instanz kann `minddyctl` ohne Neuinstallation übernehmen. Ihre geschützte Umgebung muss `/etc/minddy/minddy.env` sein (Modus `0600`); verschiebe sie zuerst dorthin, falls sie woanders liegt. Führe den Installer mit `--adopt` aus: Er prüft die Release-Dateien, legt sie ab und übernimmt dann die Instanz, statt die Installationsfragen zu stellen. Die Anwendung behält die Version, die `MINDDY_IMAGE` in der Umgebung festlegt. Für das Profil full gibt `--supabase-dir` das offizielle Supabase-Verzeichnis an, das `docker/volumes` enthält. Starte den Stack danach aus den Release-Dateien neu und prüfe ihn:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- \
  --adopt --mode full --supabase-dir /srv/minddy/supabase
sudo minddyctl up
sudo minddyctl doctor
```

Das Compose-Projekt behält seinen Namen, daher erstellt `up` dieselben Container neu und behält ihre Daten. `adopt` prüft die erforderlichen Variablen, schreibt `minddy.env.app` und `minddyctl.conf` und ändert sonst nichts. Ab dann liest Compose die Dateien dieser Release aus `/opt/minddy/current`.

Im full-Profil signiert Auth die Sitzungen mit einem eigenen Schlüssel der Instanz. Releases nach v0.60.2 können ihn ersetzen; mach das einmal im Jahr. Die API steht etwa eine Sekunde still, die Live-Aktualisierung ein paar Sekunden länger, und niemand wird abgemeldet:

```bash
sudo minddyctl signing-key rotate
# Eine Stunde später, wenn die Access Tokens des alten Schlüssels abgelaufen sind:
sudo minddyctl signing-key retire
```

`rotate` signiert neue Sitzungen mit einem neuen Schlüssel und akzeptiert die des alten weiterhin; `retire` beendet das. Keiner der beiden Befehle ersetzt `JWT_SECRET`: Wenn `/etc/minddy/minddy.env` oder ein entschlüsseltes Backup in fremde Hände geraten ist, reichen sie nicht aus.

## Ergebnis überprüfen {#verify}

Führe Wartungsdoctor vor Zugang/Jobs und normalen doctor nach Öffnung aus. Melde dich an, prüfe erhaltene Projekt-/Ticket-IDs, erstelle und ändere Demodaten, übertrage einen Anhang mit gleichem SHA-256 und prüfe Realtime und harmlosen Job. Ein widerrufener Integrationsschlüssel muss weiter scheitern. Erfasse Imagedigest und Migrationen. Bei Fehler bleibt der fehlerhafte Stack gestoppt; inkompatibler Rückweg stellt den vollständigen alten Satz auf leerem Ziel wieder her. Es gibt keine generierten Rückwärtsmigrationen.
