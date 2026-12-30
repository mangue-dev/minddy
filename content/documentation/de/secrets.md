---
{
  "id": "secrets",
  "locale": "de",
  "title": "Secrets",
  "summary": "Bewahre Passwörter, Tokens und Dateien eines Projekts auf, lege fest, wer sie öffnen kann, und lass sie von einem Agenten ablegen.",
  "topic": "Projekte und Tickets",
  "type": "guide",
  "audiences": [
    "owner",
    "member"
  ],
  "workflows": [
    "W20"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 1,
  "sourceRevision": 1,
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
      "components/settings/project-secrets-section.tsx",
      "components/settings/secret-dialogs.tsx",
      "lib/project-secrets.ts",
      "lib/server/project-secrets.ts",
      "lib/server/project-secret-content.ts",
      "lib/server/secret-uploads.ts",
      "lib/server/mcp/secret-tools.ts",
      "lib/server/mention-access.ts",
      "lib/server/code-sessions/secret-redaction.ts"
    ]
  },
  "review": {
    "revision": 1,
    "fact": "agent:claude-code (MIN-1277: new article, checked against the listed evidence and walked through on a local build against the preview database: adding, showing, copying and downloading a secret, history, access given and removed, a mention with and without access, creation by an agent through minddy_create_secret; replacing, deleting, the ownership transfer and what other members read of an agent conversation covered by tests; figure captured from that build with example data; agent review, not human acceptance)",
    "language": "agent:claude-code (de MIN-1277 article translated from the English source with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "minddy-mcp",
    "workspace-encryption"
  ],
  "aliases": [],
  "tags": [
    "Passwörter und .env-Dateien teilen"
  ],
  "figures": [
    {
      "id": "project-secrets",
      "kind": "screenshot",
      "src": "/documentation/de/project-secrets.webp",
      "alt": "Tab „Secrets“ des Projekts Aurora: eine Datei, ein Schlüssel und ein Token noch ohne Wert, darunter die Liste der Personen mit dem Eigentümer und je einem Schalter für die beiden anderen.",
      "caption": "Der Tab „Secrets“ aus Sicht des Eigentümers, mit Beispieldaten.",
      "revision": 1,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        948,
        496
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "project-secrets"
  ]
}
---

Die Secrets eines Projekts sind die Passwörter, Tokens und kleinen Dateien wie `.env`, die es für die Arbeit braucht. minddy bewahrt sie verschlüsselt in den Projekteinstellungen auf, für den Eigentümer und die von ihm ausgewählten Personen. minddy trägt sie nicht auf Websites ein und schreibt sie nicht auf deine Computer: Du kopierst sie oder lädst sie herunter, wenn du sie brauchst.

## Ein Secret hinzufügen {#secrets}

Öffne das Projekt, dann seine Einstellungen und dort **Secrets**. Wähle **Neues Secret**, gib ihm einen Namen und füge seinen Wert ein oder wähle **Datei auswählen**. Die Notiz ist optional: Halte darin fest, wo das Secret verwendet wird oder wie man es erneuert. Alle mit Zugriff lesen Namen und Notiz, schreibe den Wert also nie hinein.

Ein Secret fasst höchstens 256 KB, ein Projekt höchstens 100 Secrets.

Steht im Tab, dass die Instanz keine Secrets aufbewahren kann, muss ihr Administrator zuerst `MINDDY_DATA_ROOT_KEY` setzen. Siehe [Arbeitsbereichsverschlüsselung](/docs/workspace-encryption).

## Ein Secret öffnen {#open-secret}

Die Schaltfläche in der Zeile eines Secrets kopiert seinen Wert oder lädt ihn herunter, wenn es eine Datei ist. Das Menü daneben bietet **Anzeigen** für einen Text, **Bearbeiten** für Namen und Notiz sowie **Verlauf**.

Der **Verlauf** zeigt mit Datum, wer das Secret hinzugefügt, seinen Wert ersetzt und ihn geöffnet hat. Anzeigen, Kopieren und Herunterladen zählen alle als Öffnen.

## Festlegen, wer Zugriff hat {#secret-access}

Unter **Wer Zugriff hat** schaltet der Eigentümer den Zugriff für jede Person im Projekt ein oder aus. Er gilt für alle Secrets des Projekts, auch für später oder von anderen hinzugefügte. Ein einzelnes Secret lässt sich nicht teilen.

![Tab „Secrets“ des Projekts Aurora: eine Datei, ein Schlüssel und ein Token noch ohne Wert, darunter die Liste der Personen mit dem Eigentümer und je einem Schalter für die beiden anderen.](/documentation/de/project-secrets.webp)

| Person | Was sie tun kann |
| --- | --- |
| Eigentümer | Secrets öffnen, hinzufügen, bearbeiten, ersetzen und löschen sowie festlegen, wer Zugriff hat |
| Mitglied mit Zugriff | Secrets öffnen, hinzufügen, bearbeiten, ersetzen und löschen |
| Leser mit Zugriff | Secrets öffnen und ihren Verlauf lesen |
| Alle anderen im Projekt | Sehen, wen sie um Zugriff bitten können, aber weder die Namen noch die Anzahl der Secrets |

Der Zugriff endet, wenn die Person das Projekt verlässt oder daraus entfernt wird, und kommt bei einem erneuten Beitritt nicht zurück. Nach einer [Übertragung des Eigentums](/docs/projects#transfer-ownership) hat der neue Eigentümer Zugriff und kann ihn dem bisherigen bei Bedarf wieder geben.

Den Zugriff zu entziehen holt nichts zurück, was die Person bereits kopiert oder heruntergeladen hat. Ändere wichtige Passwörter und Tokens bei dem Dienst, der sie ausgestellt hat, und ersetze danach ihren Wert in minddy.

## Ein Secret von einem Agenten ablegen lassen {#agent-secrets}

Ein mit dem [minddy MCP](/docs/minddy-mcp) verbundener Agent kann auf deine Bitte ein Secret ablegen, zum Beispiel „Lege die `.env` dieses Projekts in seinen minddy-Secrets ab“. Du brauchst Zugriff auf die Secrets und eine andere Rolle als Leser.

Der Agent ruft `minddy_create_secret` auf. Das Tool legt das Secret ohne Wert an und gibt eine Adresse zurück. Die Shell des Agenten sendet die Datei dann an diese Adresse, die einmal und 10 Minuten lang gilt. Der Wert steht also weder im Tool-Aufruf noch in dessen Antwort. Öffnet der Agent die Datei oder gibt er sie aus, erhält sein KI-Anbieter jedoch den Inhalt: Bitte ihn, die Datei zu senden, ohne sie zu lesen.

In einer Unterhaltung, die mit einem Ticket verknüpft ist, sehen die anderen Projektmitglieder in den Aufrufen des Agenten weder den Namen noch die Adresse. Sie lesen aber, was du und der Agent dort schreiben.

Bis der Wert ankommt, zeigt das Secret **Noch kein Wert**. Hat der Agent ihn nicht gesendet, wähle **Wert hinzufügen** oder bitte den Agenten um eine neue Adresse.

Ein Agent kann Secrets weder auflisten noch lesen, ersetzen oder löschen. Läuft er auf [einem mit einem Projekt geteilten Computer](/docs/code-agent#code-agent-share), kann er keine hinzufügen. Numo hat keinen Zugriff auf Secrets.

## Ein Secret erwähnen {#mention-secret}

Tippe in einem Ticket, einem Kommentar oder einer Seite des Projekts `@` und wähle das Secret. Die Erwähnung öffnet den Tab **Secrets**. Sie enthält den Wert nicht und gibt niemandem Zugriff.

Personen mit Zugriff sehen den Namen des Secrets. Die anderen sehen **Nicht verfügbar**. Agenten, Exporte und Benachrichtigungen lesen statt des Namens das Wort „Secret“.

## Ein Secret ersetzen oder löschen {#replace-secret}

**Wert ersetzen** löscht den aktuellen Wert und behält Namen, Verlauf und Erwähnungen des Secrets. **Löschen** entfernt das Secret, seinen Wert und seinen Verlauf. minddy bewahrt keine früheren Werte auf, und ein gelöschtes Secret kommt nicht in den Papierkorb: Beides lässt sich nicht rückgängig machen.

## Was die Verschlüsselung schützt {#secret-protection}

Name, Notiz, Dateiname und Wert werden mit dem Schlüssel des Projekts verschlüsselt, bevor sie die Datenbank erreichen, auch auf einer Instanz ohne aktive Inhaltsverschlüsselung. Eine Kopie der Datenbank allein verrät nichts davon. Die Größe eines Werts, die Zeitpunkte und wer Zugriff hat, bleiben lesbar.

Der Server entschlüsselt ein Secret für die Personen mit Zugriff. Die Verschlüsselung schützt nicht vor jemandem, der den Server und seinen Wurzelschlüssel kontrolliert oder eine von dir offen gelassene Sitzung benutzt.

Secrets sind weder im Kontoexport noch in einer [Übertragung zwischen Instanzen](/docs/transfer-between-instances) enthalten: Kopiere sie selbst, bevor du eine Instanz verlässt. Auf einer selbst gehosteten Instanz sind sie ohne den Wurzelschlüssel nicht lesbar: Bewahre ihn zusammen mit deinen Backups auf.
