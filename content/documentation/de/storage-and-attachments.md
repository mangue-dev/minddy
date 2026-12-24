---
{
  "id": "storage-and-attachments",
  "locale": "de",
  "title": "Speicher und Anhänge",
  "shareHighlights": [
    {
      "text": "Speicher",
      "tone": "sky",
      "icon": "database"
    },
    {
      "text": "Anhänge",
      "tone": "lavender",
      "icon": "upload"
    }
  ],
  "summary": "Wie eine selbst gehostete minddy-Instanz Anhänge speichert: Objektdatensätze in PostgreSQL, Dateibytes im Storage-Backend, Zugriffsprüfungen und Wiederherstellung von Dateien.",
  "topic": "Instanz betreiben",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 7,
  "sourceRevision": 7,
  "owner": "@mangue-dev",
  "updatedAt": "2026-11-17",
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
      "docs/self-hosting.md",
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "lib/server/page-files.ts",
      "lib/server/page-publication.ts"
    ]
  },
  "review": {
    "revision": 7,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Storage dauerhaft betreiben und Anhänge prüfen"
  ],
  "figures": [
    {
      "id": "storage-and-attachments-flow",
      "kind": "diagram",
      "src": "/documentation/de/storage-and-attachments-flow.svg",
      "alt": "Diagramm: Autorisierter Anwendungsdateizugriff. PostgreSQL-Objektmetadaten. Rohbytes im Dateisystem oder S3. Passende Konfiguration und Schlüssel.",
      "caption": "Eine Wiederherstellung braucht zusammengehörige Metadaten, Dateiinhalte und die passende geschützte Konfiguration.",
      "revision": 7,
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
            "title": "Autorisierter Anwendungsdateizugriff"
          },
          {
            "title": "PostgreSQL-Objektmetadaten"
          },
          {
            "title": "Rohbytes im Dateisystem oder S3"
          },
          {
            "title": "Passende Konfiguration und Schlüssel"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "storage-and-attachments-flow"
  ]
}
---

## Storage dauerhaft betreiben und Anhänge prüfen {#storage-and-attachments}

PostgreSQL speichert Storage-Objektmetadaten und Anwendungsreferenzen. Das Storage-Backend enthält die Dateibytes. Beide gehören zu derselben Instanz und demselben Sicherungspunkt. Das full-Dateisystemprofil speichert Bytes unter `docker/volumes/storage` im festgelegten Upstream; S3-kompatibler Storage benötigt einen getrennten Rohdaten-Snapshot. Vergängliche Containerdateien sind kein dauerhafter Storage. Überwache die Kapazität für Datenbank, Anhänge und Sicherungen und speichere Backups außerhalb der aktiven Storage-Platte.


![Diagramm: Autorisierter Anwendungsdateizugriff. PostgreSQL-Objektmetadaten. Rohbytes im Dateisystem oder S3. Passende Konfiguration und Schlüssel.](/documentation/de/storage-and-attachments-flow.svg)

## Autorisierten Zugriff prüfen {#access}

Private Seiten- und Ticketdateien durchlaufen Anwendungsautorisierung vor erlaubtem Download. Eine veröffentlichte Seite stellt nur Dateien ihres veröffentlichten Satzes über signierte URLs bereit. Sie öffnet weder den privaten Bucket noch die authentifizierte Route. Eine vorhandene Datei beweist nicht korrekte Metadaten, Richtlinien, Schlüssel oder Berechtigungen. Lade mit einem Demokonto eine Datei hoch und herunter und vergleiche SHA-256. Wiederhole dies nach Wiederherstellung für jeden verwendeten Bucket.

## Fehler beheben {#recover}

Führe die Supabase-Prüfung aus, prüfe richtigen Stack und Service-Role-Konfiguration und vergleiche Objektdatensätze, Rohbytes und erhaltene Schlüssel. Behebe Dienst-, Richtlinien- oder Konfigurationsfehler vor Wiederholung. Lösche niemals einen nicht leeren `avatars`-Bucket wegen einer Warnung. SQL-Datensätze allein stellen keine Bytes wieder her. Stelle bei S3 den Rohbackend-Snapshot wieder her, nicht über `/storage/v1/s3`, das widersprüchliche Metadaten erzeugen kann.

```bash
pnpm verify:supabase --db-url "$SUPABASE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
```

## Dateisystem-Storage unter Docker Desktop {#docker-desktop}

Im getesteten macOS-Profil mit Docker Desktop lieferte ein Host-Bind-Mount `ENOTSUP`, als Storage erweiterte Attribute schrieb. Ein neues benanntes Linux-Volume verhinderte diesen Fehler. Bei einer neuen Installation ohne Objektbytes ersetzt der folgende dauerhafte Override nur den Storage-Mount. Behalte `RESTORE_OVERRIDE` im installierten Compose-Kontext bei. Ersetze keinen bereits befüllten Mount durch ein leeres Volume und überschreibe keinen vorhandenen Restore-Override: Stoppe Schreibzugriffe und sichere zuerst die Bytes mit den Sicherungs- und Wiederherstellungsverfahren.

```bash
: "${RESTORE_OVERRIDE:=/etc/minddy/storage-volume.yml}"
export RESTORE_OVERRIDE
test ! -e "$RESTORE_OVERRIDE"
export STORAGE_VOLUME=minddy-filesystem-storage
if docker volume inspect "$STORAGE_VOLUME" >/dev/null 2>&1; then
  echo "Refusing to replace an existing Storage volume." >&2
  exit 1
fi
cat > "$RESTORE_OVERRIDE" <<EOF
services:
  storage:
    volumes:
      - $STORAGE_VOLUME:/var/lib/storage
volumes:
  $STORAGE_VOLUME:
EOF
# Apply this overlay with the installed Compose context before the first start.
```
