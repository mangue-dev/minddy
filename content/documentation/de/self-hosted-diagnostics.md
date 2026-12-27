---
{
  "id": "self-hosted-diagnostics",
  "locale": "de",
  "title": "Instanzdiagnose",
  "shareHighlights": [
    {
      "text": "Instanzdiagnose",
      "tone": "peach",
      "icon": "tool"
    }
  ],
  "summary": "Diagnostiziere eine selbst gehostete minddy-Instanz: Führe den nur lesenden doctor aus dem installierten Release aus und ordne jedem Symptom eine sichere Prüfung zu.",
  "topic": "Instanz betreiben",
  "type": "troubleshooting",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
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
      "scripts/self-hosting-doctor.mjs",
      "docs/self-hosting.md",
      "docs/self-hosting-clean-room.md",
      "deploy/self-hosted/scheduler.mjs",
      "lib/instance-alerts.ts",
      "lib/server/instance-ops/alerts.ts",
      "lib/server/instance-ops/alert-messages.ts"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-1294: new #alerts section, checked against lib/instance-alerts.ts, lib/server/instance-ops/alerts.ts and lib/server/instance-ops/alert-messages.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1178 lot: translated from English revision 12; see the English fact for sources); agent:claude-code (MIN-1143: doctor Docker data root, instance overrides and scheduler log lines, checked against scripts/self-hosting-doctor.mjs and deploy/self-hosted/scheduler.mjs; no screenshot in scope; no operator rehearsal); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the recovery section: the doctor reads only the environment file (scripts/self-hosting-doctor.mjs diagnose and disabledCapabilities) while Instance tab overrides win over it (lib/server/instance-variables.ts, MIN-847); no browser walkthrough or operator rehearsal; figures not reviewed in this pass); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: doctor two-factor and local owner admin findings, checked against scripts/self-hosting-doctor.mjs and lib/local-owner-admin.ts; doctor not run against a live installation; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1143 passages; self-reviewed against the catalog labels; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-857 doctor passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "instance-configuration",
    "authentication-and-email",
    "storage-and-attachments"
  ],
  "aliases": [],
  "tags": [
    "Fehler einer selbstgehosteten Installation eingrenzen"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Fehler einer selbstgehosteten Installation eingrenzen {#self-hosted-diagnostics}

Führe den nur lesenden doctor aus dem tatsächlich installierten Release-Checkout und der geschützten Umgebung aus. Verwende `--mode full` mit Upstream-Compose-Pfad oder managed mit Anbieter-Datenbankverbindung. Er prüft Kompatibilität, Konfiguration, Container, DNS/TLS, Anwendung, Speicherplatz (Bereitstellungsverzeichnis und Docker-Datenverzeichnis) und Scheduler. Migrationen und Storage brauchen die passende Verbindung. Schwärzung hilft, prüfe Berichte dennoch vor Weitergabe. Liveness beweist weder Kontomailzustellung noch lesbare verschlüsselte Inhalte oder restaurierte Dateien.

```bash
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --json
```

## Über ein Problem informiert werden {#alerts}

minddy überwacht seinen Server und benachrichtigt alle Administratoren, wenn etwas nicht stimmt, und noch einmal, wenn alles wieder normal ist: mit einer Benachrichtigung im Posteingang samt Push-Nachricht und mit einer E-Mail, wenn die Instanz [E-Mails versendet](/de/dokumentation/instance-configuration#optional-providers). Jedes Problem löst eine einzige Warnung aus, egal wie lange es dauert.

| Warnung | Wird gesendet, wenn |
| --- | --- |
| Speicherplatz | Weniger als 10 % des Speicherplatzes sind frei. |
| Arbeitsspeicher | Etwa zehn Minuten lang sind weniger als 10 % des Arbeitsspeichers verfügbar. |
| Dienst | Seit etwa fünf Minuten funktioniert kein Container eines Dienstes. Ein laufendes Update zählt nicht. |
| Tägliches Backup | Das letzte Backup ist fehlgeschlagen oder älter als 30 Stunden. |
| Änderungen seit dem Backup | Bei [kontinuierlichen Backups](/de/dokumentation/backups-and-restoration) wartet eine Änderung seit mehr als zehn Minuten auf den Versand. |
| Geplante Aufgaben | Seit 15 Minuten wurde keine Ausführung gemeldet. |
| Host-Agent | Der Agent hat sich seit fünf Minuten nicht gemeldet. |

minddy prüft alle fünf Minuten. Eine Warnung oder die Rückkehr zum Normalzustand kann deshalb bis zu zehn Minuten länger dauern. Ohne den Host-Agent werden nur die geplanten Aufgaben überwacht. Auch ein Dienst, den du absichtlich gestoppt hast, löst eine Warnung aus.

Die Warnungen kommen vom Server selbst. Wenn der ganze Server, sein Netzwerk oder seine Datenbank ausfällt, wird nichts gesendet: Überwache die Adresse der Instanz von einem anderen Rechner aus, wenn du auch das erfahren willst.

Die Warnungen sind standardmäßig eingeschaltet. Um sie für alle Administratoren auszuschalten, öffne im Admin-Dashboard den Tab **Instanz** und schalte unter **Warnungen** den Schalter **Administratoren warnen** aus. Die Kategorien in den Kontoeinstellungen wirken sich nicht auf sie aus.

## Symptome gezielt prüfen {#symptoms}

Prüfe bei allgemeinen 401 nach Restore, dass JWT, Anon- und Service-Role-Schlüssel zu demselben Stack gehören. Bei Uploadfehlern oder 404 vergleiche Storage-Richtlinien, Objekte, Bytes und Schlüssel. Bei fehlenden Relationen erhalte den ersten Migrationsfehler, prüfe Platte, Sperren und Ziel-URL und wiederhole Bootstrap erst nach Ursachenbehebung. Markiere gescheiterte Migrationen nie manuell als ausgeführt. Prüfe für Realtime Publikation, JWT, WebSocket-Proxy und Logs. Prüfe bei inaktiven Cronjobs oder 401 Scheduler, kanonischen Origin und `CRON_SECRET` privat. `docker compose logs scheduler` zeigt pro Aufruf eine Zeile mit Route, HTTP-Status und Dauer sowie den Grund eines Fehlschlags. Schlägt die Versionskompatibilität fehl, vergleiche `MINDDY_RELEASE` mit einem Eintrag in `deploy/self-hosted/compatibility.json` und `MINDDY_IMAGE` mit diesem Eintrag oder dem geprüften unveränderlichen Digest. Der Installer übernimmt `MINDDY_RELEASE` aus der Bereitstellungsvorlage.

## Wiederherstellbarkeit erhalten {#recovery}

Behebe fehlendes Docker/CLI oder unvollständige API-Werte und wiederhole den idempotenten Installer mit erhaltener Umgebung. Korrigiere öffentliche Laufzeit-URLs und erstelle die App neu, ohne OCI-Neubuild. Lösche keine gefüllten Buckets, Daten oder Wurzelschlüssel wegen Warnungen. Optionale deaktivierte Funktionen können beabsichtigt sein. Der Doctor liest nur die Umgebungsdatei. Setzt diese Datei `MINDDY_CONFIG_OVERRIDES=1`, ersetzt ein im Tab **Variablen** des Admin-Dashboards gespeicherter Wert den der Datei. Der Doctor vermerkt das dann in den Befunden, die ein solcher Wert ändern kann, und meldet ein fehlendes `ADMIN_EMAILS` als Warnung statt als Fehler. Prüfe deshalb diesen Tab, bevor du einen optionalen Dienst in der Datei änderst; siehe [die Variablen der Instanz bearbeiten](/docs/instance-administration#instance-variables). Gib Support Version, Profil, Zeiten, kontrollierte Fehlercodes und bereinigte Diagnosen. Entferne Passwörter, Tokens, `Authorization`-Header, Cookies, private Objekt-URLs und Benutzerinhalte.

Der Doctor prüft außerdem die Zwei-Faktor-Authentifizierung, die Administratoren brauchen, bevor sie das Admin-Dashboard öffnen. Er schlägt fehl, wenn `GOTRUE_MFA_TOTP_ENROLL_ENABLED` oder `GOTRUE_MFA_TOTP_VERIFY_ENABLED` in der Umgebungsdatei oder einer Compose-Datei `false` ist; entferne die Einstellung und starte den Auth-Dienst neu. Er warnt, wenn die Datei `MINDDY_LOCAL_OWNER_ADMIN` auf einer Instanz setzt, deren App-Adresse keine Loopback-Adresse ist: Dieser Wert gilt nur für die lokale Instanz der Desktop-App, überall sonst ignoriert ihn der Server; entferne ihn.


Bricht der erste Image-Download nach einem langen Fortschrittsprotokoll ohne Registry-Fehler ab, kann der Installer von v0.11.0 seinen Ausgabepuffer für Unterprozesse überschreiten. Spätere Installer laden leise mit einem größeren Puffer und brechen, falls die Ausgabe ihn dennoch überschreitet, mit einer ausdrücklichen Anweisung ab. Führe in beiden Fällen `compose pull --quiet` im exakten Compose-Kontext der Installation aus und wiederhole anschließend denselben Installer mit `--skip-pull`, um die geladenen Images zu verwenden und die Umgebung zu erhalten. Das behebt weder Registry- noch Signaturfehler. Meldet die Offline-Kompilierung eine abweichende `jose`-Version, halte an. Die Werkzeuge von v0.11.0 verlangen 6.2.3, ihre direkte eingefrorene Abhängigkeit ergibt jedoch 6.2.12; besorge eine korrigierte Kombination aus Release und Werkzeugen, bevor du diese Installation abnimmst. In späteren Releases entspricht die Bindung der eingefrorenen Abhängigkeit, eine Abweichung bedeutet also, dass `pnpm install --frozen-lockfile` in diesem Checkout nicht abgeschlossen wurde. Lockere die Identitätsprüfung nicht stillschweigend.


Auch der OCI-Runner von v0.11.0 startet nicht, weil `agent-runner-storage.mjs` im Runtime-Image fehlt; die Anwendung wird daher nie gesund. Spätere Releases entfernen diesen Runner und seine Code-Sandboxes. Aktualisiere auf eine solche Release, statt Runner-Dateien einzubinden oder die Container-Isolation zu lockern.
