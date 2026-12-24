---
{
  "id": "recommended-models",
  "locale": "de",
  "title": "Empfohlene Modellkonfiguration",
  "shareHighlights": [
    {
      "text": "Modellkonfiguration",
      "tone": "peach",
      "icon": "model"
    }
  ],
  "summary": "Lade die KI-Modellkonfiguration von minddy Cloud herunter, importiere sie in deine selbst gehostete Instanz oder veröffentliche die Konfiguration deiner eigenen Instanz.",
  "topic": "Instanz betreiben",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H17"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 7,
  "sourceRevision": 7,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-15",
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
      "app/api/recommended-models/route.ts",
      "lib/ai-model-config-file.ts",
      "lib/server/admin-model-config.ts",
      "components/admin/admin-models-dashboard.tsx",
      "lib/server/assistant/admin-tools.ts",
      "lib/server/recommended-models-remote.ts"
    ]
  },
  "review": {
    "revision": 7,
    "fact": "agent:claude-code (MIN-1178 lot: translated from English revision 7; see the English fact for sources); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-954 model roles: file contents sentence, source audit against lib/ai-model-config-file.ts; no browser walkthrough); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: file contents name one language model per task difficulty, source audit against lib/ai-model-config-file.ts; no figure in scope); agent:claude-code (MIN-1097 tiers: the file carries one reasoning level per language model and three personal-key language models per provider, source audit against lib/ai-model-config-file.ts; no figure shows this); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-852: the admin tab quoted as AI, renamed from Models, checked against messages/*.json and lib/admin-tabs.ts; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-852 tab label from the catalog; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Die empfohlene Modellkonfiguration importieren"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Mit der Konfiguration von minddy Cloud beginnen {#recommended-models}

minddy Cloud veröffentlicht die KI-Modellkonfiguration, die es verwendet, immer aktuell: [lade die empfohlene Konfiguration herunter](https://www.minddy.app/api/recommended-models?download=1). Die Datei nutzt das versionierte Format von **Exportieren** im Admin-Tab **KI** (`minddy.instance-models`): das Modell jeder Art, darunter ein Sprachmodell je Schwierigkeit einer Aufgabe, die Reasoning-Stufe jedes Sprachmodells und Standardmodelle persönlicher Schlüssel je Anbieter, darunter drei Sprachmodelle mit ihren Reasoning-Stufen. Sie enthält weder Schlüssel noch Konten noch Nutzung.

Eine selbst gehostete Instanz folgt dieser Datei, ohne sie zu importieren: Jedes Modell, das du nie gewählt hast, ist das empfohlene, im Tab **KI** als **Von minddy empfohlen** gekennzeichnet ([die Modelle wählen](/docs/instance-administration#models)). Die Instanz liest die Datei höchstens alle sechs Stunden, mit einer anonymen Anfrage. `MINDDY_RECOMMENDED_MODELS_URL=off` beendet das Lesen, und mit der Adresse einer anderen Instanz folgt die Instanz stattdessen dieser.

## Auf deiner Instanz importieren {#import}

Lade die Datei herunter, öffne **KI** im Admin-Dashboard deiner Instanz, wähle **Importieren** und wähle die Datei aus. Jede Änderung wird aufgelistet, bevor etwas geschrieben wird; **Übernehmen** schreibt alle oder keine, wenn ein Wert abgelehnt wird, zum Beispiel ein Entscheidungsmodell, das dein Anbieter nicht bereitstellt. Einstellungen, die die Datei nicht enthält, kehren zu ihrem Standard zurück. Eine Datei aus einer neueren minddy-Version wird abgelehnt, bis deine Instanz aktualisiert ist. Du kannst die Datei auch in einer Numo-Unterhaltung aus einer Administratorsitzung anhängen und Numo bitten, sie zu importieren: Numo zeigt dieselbe Liste der Änderungen und lässt dich bestätigen. Siehe [Instanzverwaltung](/docs/instance-administration#models-file).

## Deine eigene Konfiguration veröffentlichen {#publish}

Eine selbst gehostete Instanz veröffentlicht standardmäßig nichts. Setze `MINDDY_PUBLISH_MODEL_CONFIG=1`, um ihre Konfiguration unter `/api/recommended-models` bereitzustellen, etwa um mehrere Instanzen gleich einzurichten: Richte ihr `MINDDY_RECOMMENDED_MODELS_URL` auf diese Adresse. Die Datei ist öffentlich: Sie nennt nur Modelle und wie sie bereitgestellt werden.
