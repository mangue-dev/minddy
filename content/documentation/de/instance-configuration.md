---
{
  "id": "instance-configuration",
  "locale": "de",
  "title": "Instanzkonfiguration",
  "shareHighlights": [
    {
      "text": "Instanzkonfiguration",
      "tone": "sky",
      "icon": "settings"
    }
  ],
  "summary": "Konfiguriere Origins, Geheimnisse und optionale Anbieter, stelle die vorgesehenen Netzwerkendpunkte bereit und halte geplante Jobs in Betrieb.",
  "topic": "Instanz betreiben",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H05",
    "H09",
    "H08"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 29,
  "sourceRevision": 29,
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
      ".env.example",
      "docs/self-hosting.md",
      "lib/capabilities.ts",
      "docs/editions.md",
      "content/knowledge/self-hosting.md",
      "docs/self-hosting-distribution.md",
      "vercel.json",
      "deploy/self-hosted/Caddyfile.full",
      "deploy/self-hosted/compose.full.yml",
      "deploy/self-hosted/scheduler.mjs",
      "app/api/cron/issue-index/route.ts",
      "app/api/cron/smart-fill-reevaluation/route.ts",
      "app/api/cron/ai-instruction-proposals/route.ts",
      "app/api/cron/default-branch-commits/route.ts",
      "lib/scheduled-jobs.ts",
      "app/api/cron/schedule/route.ts",
      "lib/managed-services.ts",
      "lib/server/platform-api-key.ts",
      "lib/instance-variables.ts",
      "lib/forge-relay.ts",
      "lib/server/forge-relay/provisioning.ts",
      "lib/server/forge-relay/status.ts",
      "lib/instance-ai-providers.ts",
      "lib/server/instance-ai-key-check.ts",
      "lib/server/model-config.ts",
      "lib/capability-availability.ts",
      "components/capability-notice.tsx",
      "lib/server/capabilities.ts",
      "lib/web-push-config.ts",
      "lib/server/push/instance-vapid.ts",
      "lib/server/instance-storage-policy.ts",
      "lib/self-hosted-public-routes.ts",
      "lib/server/recommended-models-remote.ts",
      "lib/product-email-config.ts",
      "lib/server/product-email/config.ts",
      "app/api/cron/product-emails/route.ts",
      "deploy/self-hosted/Caddyfile",
      "deploy/self-hosted/compose.managed.yml",
      "app/api/cron/instance-alerts/route.ts"
    ]
  },
  "review": {
    "revision": 29,
    "fact": "agent:claude-code (MIN-1294: instance-alerts job in the job table, checked against lib/scheduled-jobs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-654: translated from English revision 28; see the English fact for sources); agent:claude-code (MIN-1217: PRODUCT_EMAIL_FROM sentence of #optional-providers and the /api/cron/product-emails row of the scheduled jobs table, checked against lib/product-email-config.ts, lib/server/product-email/config.ts, lib/instance-variables.ts, lib/scheduled-jobs.ts and vercel.json; covered by unit tests, not checked on a running server; no figure affected); agent:claude-code (MIN-1178 lot: translated from English revision 26; see the English fact for sources); agent:claude-code (MIN-1157 and MIN-1158: #capabilities sentences on the absent storage quota without billing and on the public site and sign-up terms an instance does not serve, checked against supabase/migrations/20270109200235_instance_storage_policy.sql, lib/server/instance-storage-policy.ts, a rolled-back probe of the quota functions on the preview database, lib/self-hosted-public-routes.ts, proxy.ts and components/auth/auth-chrome.tsx; covered by tests, not checked on a running self-hosted instance; no figure affected); agent:claude-code (MIN-856: #configure Web Push sentence rewritten for the instance's own VAPID pair, the subject defaulting to the HTTPS address, file priority, what the push services see and the apps a self-hosted instance cannot reach, checked against lib/web-push-config.ts, lib/server/push/instance-vapid.ts, lib/server/push/vapid.ts and lib/capabilities.ts; covered by unit tests, not checked on a real HTTPS server; no figure affected); agent:claude-code (MIN-852: #instance-ai rewritten for providers added in Administration → AI (the providers of account AI settings, keys checked and stored encrypted, OPENROUTER_API_KEY still read from the file), one provider per kind of model and the default choice, kinds a provider lacks, the decision model on OpenRouter only, removing a provider, calls priced from tokens; checked against lib/instance-ai-providers.ts, lib/server/instance-ai-credentials.ts, lib/server/model-config.ts, lib/model-catalog-capability.ts, app/api/admin/ai-providers/route.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (MIN-854: #git-and-code rewritten around the default relay, what passes through minddy, your own app, the opt-out and instances out of reach of the internet, checked against lib/forge-relay.ts, lib/server/forge-relay/provisioning.ts, lib/server/forge-relay/status.ts, lib/server/forge-relay/fanout.ts, app/api/cron/default-branch-commits/route.ts and lib/instance-variables.ts; covered by tests, not exercised against a running relay; no figure affected); agent:claude-code (MIN-1149: a failed scheduled run is retried after 15 minutes, then at growing intervals, checked against lib/scheduled-jobs.ts isJobDue and its tests; not checked on a running server); agent:claude-code (MIN-865: scheduler asks /api/cron/schedule what is due and catches a missed pass up once, checked against deploy/self-hosted/scheduler.mjs, lib/scheduled-jobs.ts, app/api/cron/schedule/route.ts and their tests; not checked on a running server; diagram kept); agent:claude-code (MIN-1072: full-profile proxy sentence of the network section, checked against deploy/self-hosted/Caddyfile.full, deploy/self-hosted/database-proxy.mjs and the upstream self-hosted/v0.8.4 Envoy routes; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-1067: /api/cron/default-branch-commits row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/default-branch-commits/route.ts; rest of the article unchanged; no figure recaptured); agent:claude-code (MIN-988: weekly /api/cron/ai-instruction-proposals row of the scheduled jobs table, checked against vercel.json, deploy/self-hosted/scheduler.mjs and app/api/cron/ai-instruction-proposals/route.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-860: new #instance-ai section (no shared AI by default, OPENROUTER_API_KEY shared with every account from the file or the Instance AI (optional) variable, no plan or per-account quota, Costs and Models tabs, credit limit at OpenRouter, anonymous calls excluded) and the #optional-providers paragraph, which also drops the stale local AI endpoint claim, source audit against lib/managed-services.ts, lib/capabilities.ts, lib/server/platform-api-key.ts, lib/instance-variables.ts, lib/admin-tabs.ts and messages/*.json; not checked on a running instance; no browser walkthrough; no figure recaptured); agent:claude-code (MIN-863: new #capability-absence section (what disappears without Git, a scheduler or application email, the notice on the Code review page, the capability_unavailable code), checked against lib/capability-availability.ts, lib/use-capability.ts, components/capability-notice.tsx, components/create-project-wizard.tsx, components/pull-requests/pull-requests-home.tsx, lib/server/routines.ts, lib/server/assistant/tools/reminders.ts, lib/server/mcp/tools.ts, lib/server/agent/pr-access.ts and messages/*.json; covered by tests, not walked through on a running instance; no figure affected); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de MIN-654 CDN paragraph, in the locale's informal register; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1217 PRODUCT_EMAIL_FROM sentence and scheduled job row, with catalog UI labels, in the locale's register and glossary; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1157 storage quota and MIN-1158 public site sentences, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-856 Web Push passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-854 #git-and-code passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1149 retry sentence, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1072 proxy sentence; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1067 table row, code only; agent review, not human acceptance); agent:claude-code (de changed passages written from the code and catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-863 passage translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "workspace-encryption",
    "authentication-and-email",
    "architecture-and-data-flows",
    "update-an-instance",
    "numo"
  ],
  "aliases": [
    "optional-providers",
    "proxy-network-and-jobs"
  ],
  "tags": [
    "Origins, Geheimnisse und Funktionen der Instanz konfigurieren",
    "Optionale Anbieter bewusst einschalten",
    "Öffentliche Origins und geplante Aufgaben betreiben"
  ],
  "figures": [
    {
      "id": "optional-providers-flow",
      "kind": "diagram",
      "src": "/documentation/de/optional-providers-flow.svg",
      "alt": "Diagramm: Betreiber wählt optionale Funktion. Vollständige Zugangsdaten und Bedingungen. Ausdrückliches externes Datenziel. Verhalten prüfen und Kosten beobachten.",
      "caption": "Prüfe vor der Aktivierung einer Integration, wohin sie Daten sendet und welche laufenden Kosten sie verursacht.",
      "revision": 29,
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
            "title": "Betreiber wählt optionale Funktion"
          },
          {
            "title": "Vollständige Zugangsdaten und Bedingungen"
          },
          {
            "title": "Ausdrückliches externes Datenziel"
          },
          {
            "title": "Verhalten prüfen und Kosten beobachten"
          }
        ]
      }
    },
    {
      "id": "proxy-network-and-jobs-flow",
      "kind": "diagram",
      "src": "/documentation/de/proxy-network-and-jobs-flow.svg",
      "alt": "Diagramm: Öffentlicher HTTPS-Proxy. App und öffentlicher Supabase-Origin. Private Datenbank- und interne Ports. Authentifizierte Jobs; Wartungsstopp.",
      "caption": "Öffentlicher Zugriff und interne Dienste bleiben getrennt; geplante Arbeit wird authentifiziert und während der Wartung gestoppt.",
      "revision": 29,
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
            "title": "Öffentlicher HTTPS-Proxy"
          },
          {
            "title": "App und öffentlicher Supabase-Origin"
          },
          {
            "title": "Private Datenbank- und interne Ports"
          },
          {
            "title": "Authentifizierte Jobs; Wartungsstopp"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "optional-providers-flow",
    "proxy-network-and-jobs-flow"
  ]
}
---

Die Instanzkonfiguration legt öffentliche Origins, Geheimnisse und verfügbare Dienste fest. Sichere vorhandene Zugangsdaten, bevor du die geschützte Umgebung änderst. Konfiguriere jeden optionalen Anbieter vollständig und prüfe danach die Netzwerkfreigaben und authentifizierten geplanten Jobs.

## Origins, Geheimnisse und Funktionen der Instanz konfigurieren {#instance-configuration}

`MINDDY_PUBLIC_APP_URL` muss ein einzelner absoluter Origin ohne Pfad oder abschließenden Schrägstrich sein. Öffentliche Installationen verwenden HTTPS; `localhost` und vertrauenswürdige private IPv4 dürfen HTTP verwenden. `MINDDY_PUBLIC_SUPABASE_URL` und `MINDDY_PUBLIC_SUPABASE_ANON_KEY` müssen denselben Supabase-Stack bezeichnen. Diese Werte erreichen den Browser. `SUPABASE_SERVICE_ROLE_KEY` bleibt ausschließlich serverseitig und ist in Produktion erforderlich. Er darf nie in öffentliche Variablen oder Clientbundles gelangen. Eine Datenbank-URL dient Werkzeugen und ersetzt nicht die API-Konfiguration.

### Geheimnisse erhalten {#secrets}

Der Installer ergänzt fehlende `GIT_STATE_SECRET`, `GIT_TOKEN_ENCRYPTION_SECRET`, `AI_KEY_ENCRYPTION_SECRET`, `FEEDBACK_SSO_ENCRYPTION_SECRET`, `MINDDY_DATA_ROOT_KEY` und `CRON_SECRET`. Der Inhaltswurzelschlüssel besteht aus genau 64 Hexadezimalzeichen. Bewahre ihn außerhalb PostgreSQL mit geschützter Wiederherstellungskopie auf. Die gesamte Umgebung benötigt Modus `0600` und darf nicht in Git gelangen. Führe sie nicht als Shell-Code aus und gib sie nicht aus. Ein Installationswiederholungsversuch rotiert keine Geheimnisse. Schlüsselverlust kann vorhandene Daten unlesbar machen; absichtliche Rotation benötigt das passende Wiederherstellungsverfahren.

### Änderungen anwenden und prüfen {#capabilities}

`MINDDY_PUBLIC_SITE_NAME` und `MINDDY_PUBLIC_CONTACT_EMAIL` kennzeichnen deine Instanz. `ADMIN_EMAILS` enthält kommagetrennte Administratoradressen; privilegierter Zugriff verlangt zusätzlich MFA. `MINDDY_PUBLISH_MODEL_CONFIG=1` veröffentlicht die KI-Modellkonfiguration der Instanz unter `/api/recommended-models` (siehe [empfohlene Modellkonfiguration](/docs/recommended-models)); lass die Variable leer, außer andere Instanzen importieren sie oder folgen ihr. `MINDDY_CONFIG_OVERRIDES=1` erlaubt Administratoren, einige Variablen im Admin-Dashboard zu bearbeiten, deren Werte dann diese Datei ersetzen ([die Variablen der Instanz bearbeiten](/docs/instance-administration#instance-variables)); nur die Datei kann sie setzen. `OAUTH_ISSUER` bleibt normalerweise leer, außer OAuth soll bewusst über einen anderen stabilen Origin angeboten werden. Lass verwaltete KI und Abrechnung beim Selbsthosting aus. Ohne Abrechnung haben Konten kein Speicherkontingent: Uploads begrenzen nur die Grenzen pro Datei und der Datenträger des Servers. Die Instanz stellt keine Seite der Website von minddy Cloud bereit: Ihre Adresse öffnet die Anmeldung, Links zu Preisen, Nutzungsbedingungen oder Änderungsprotokoll öffnen www.minddy.app, und bei der Registrierung muss niemand die Nutzungsbedingungen von minddy akzeptieren. Informiere die Personen, die sich registrieren, also selbst. Optionale Dienste benötigen ihre vollständige Konfiguration. Starte oder erstelle die Anwendung nach Änderungen öffentlicher Laufzeitwerte neu; ein OCI-Neubuild ist unnötig. doctor unterscheidet unvollständige Funktionen von Kernfehlern. Teste danach Kontolinks und Callbacks am vorgesehenen Origin.

### Was man sieht, wenn eine Funktion ausgeschaltet ist {#capability-absence}

Ist eine optionale Funktion ausgeschaltet oder unvollständig eingerichtet, entfernt minddy, was von ihr abhängt, statt ein Bedienelement anzubieten, das fehlschlägt. Ohne GitHub oder GitLab überspringt der Assistent zum Anlegen eines Projekts seinen Git-Schritt, und es lässt sich kein neues Repository verknüpfen; früher verknüpfte Repositories behalten ihre Verbindung. Ohne Scheduler lassen sich weder Routinen noch Erinnerungen von Numo anlegen, und eine pausierte Routine lässt sich nicht fortsetzen. Ohne Anwendungs-E-Mail erreichen Einladungen bestehende Konten über den **Posteingang** und alle anderen über den Einladungslink, und Besucher eines Feedback-Boards können sich nicht mit einem E-Mail-Code anmelden.

Der Bildschirm, auf dem die Funktion wäre, sagt, warum. Auf der Seite **Code-Review** ohne GitHub oder GitLab liest ein Mitglied, dass die Funktion auf dieser Instanz nicht verfügbar ist und ein Administrator sie aktivieren kann; ein Administrator bekommt außerdem Links zu **Admin-Dashboard** → **Instanz**, dessen Gruppe **Funktionen** nennt, was fehlt, und zu diesem Artikel. Die API antwortet mit `503` und dem Code `capability_unavailable`, und die Tools von Numo und MCP geben denselben Code zurück. So meldet ein Client oder Agent die Funktion als nicht verfügbar, statt es erneut zu versuchen.

### Feedback und Dokumentationsmeldungen konfigurieren {#product-feedback}

Setze `MINDDY_FEEDBACK_KEY` auf einen Feedback-Integrationsschlüssel, um die Feedback-Funktion in der App zu aktivieren. Erstelle für Dokumentationsmeldungen eine eigene Feedback-Integration im empfangenden Projekt, wähle Documentation als Standardziel und speichere den Schlüssel als `MINDDY_DOCUMENTATION_FEEDBACK_KEY`. Beide Schlüssel bleiben auf dem Server. Meldungen werden an `/api/v1/feedback` unter dem mit `MINDDY_PUBLIC_APP_URL` festgelegten Ursprung gesendet. Starte die Anwendung nach Änderungen dieser Werte neu.

Um über einen Artikel einen Fehler zu melden, ist ein angemeldetes Konto erforderlich. Nach der Anmeldung kehrt der Leser zum selben Artikel zurück; der Feedback-Dialog ist geöffnet. Titel und Beschreibung sind zunächst leer. Nach dem Absenden ergänzt der Server die Artikel-ID, Sprache, Revision und öffentliche URL. Diese Angaben sind keine bearbeitbaren Formularfelder. Die Dokumentationsintegration verknüpft das Feedback automatisch mit dem ausgewählten Ziel. Ohne `MINDDY_DOCUMENTATION_FEEDBACK_KEY` ist die Schaltfläche zum Melden von Fehlern deaktiviert und zeigt eine Erklärung an.

## Optionale Anbieter bewusst einschalten {#optional-providers}

Der Kern benötigt weder Stripe, PostHog, Cloud-Konto noch einen von minddy verwalteten KI-Schlüssel. Externe Dienste bringen eigene Kosten, Rechte und Datenziele. Prüfe Bedingungen vor Aktivierung. Diagnosen melden fehlende Werte statt eines Ersatzanbieters. Lass `MINDDY_MANAGED_AI` und `MINDDY_MANAGED_BILLING` aus: Sie dienen den Plänen von minddy Cloud. Zur KI siehe [eine Instanz-KI teilen](#instance-ai).


![Diagramm: Betreiber wählt optionale Funktion. Vollständige Zugangsdaten und Bedingungen. Ausdrückliches externes Datenziel. Verhalten prüfen und Kosten beobachten.](/documentation/de/optional-providers-flow.svg)

### Vollständige Anbieterwerte setzen {#configure}

Anwendungsmail braucht `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `FEEDBACK_EMAIL_FROM` und `INVITATION_EMAIL_FROM`. Die E-Mails zu den ersten Schritten, die Nutzungshinweise und die Ankündigungen aus [Wählen, welche E-Mails du bekommst](/docs/notifications-and-inbox#product-emails) brauchen zusätzlich `PRODUCT_EMAIL_FROM`; ohne sie verschickt die Instanz keine davon, und die Kontoeinstellungen blenden ihre Schalter aus. `console` ist in Produktion unzulässig; Auth-SMTP bleibt getrennt. Web Push braucht auf einer selbst gehosteten Instanz mit HTTPS keine Variable: Ohne `MINDDY_PUBLIC_VAPID_PUBLIC_KEY` und `VAPID_PRIVATE_KEY` erstellt die Instanz beim ersten Start ein eigenes Paar und speichert es in ihrer Datenbank, und `VAPID_SUBJECT` ist standardmäßig die Adresse der Instanz. Ein Paar aus der Datei hat Vorrang; setze beide Hälften oder keine. Bestehende Abonnements hängen vom verwendeten Paar ab. Browser erhalten Benachrichtigungen dann direkt von der Instanz, über den Push-Dienst ihres Herstellers, der die Adresse der Instanz und die Größe jeder Nachricht sieht, nie ihren Inhalt; Geräte brauchen einen Internetzugang, um diesen Dienst zu erreichen. Die Apps für iOS, macOS und Windows können keine Push-Benachrichtigungen von einer selbst gehosteten Instanz empfangen. Siehe [Push-Benachrichtigungen prüfen](/docs/instance-administration#push). Analytics braucht ein vollständiges PostHog-Schlüssel/Host-Paar; Fehlertracking zusätzlich `MINDDY_PUBLIC_ERROR_TRACKING=1`. Der Installer bietet `application-email` und `web-push`, externe Zugangsdaten lieferst du. Nutze keine minddy-Absenderidentitäten oder nativen Release-Zugangsdaten auf fremden Instanzen.

### Eine Instanz-KI teilen {#instance-ai}

Eine selbst gehostete Instanz hat standardmäßig keine gemeinsame KI. Jede Person fügt ihren eigenen Anbieterschlüssel unter **Kontoeinstellungen** → **KI** hinzu, und ein Konto ohne Schlüssel hat keine KI-Funktionen. Die Installation braucht keinen KI-Schlüssel.

Um allen Konten KI zu geben, füge im Tab **KI** des Admin-Dashboards unter **Anbieter** einen oder mehrere Anbieter hinzu ([die Anbieter hinzufügen](/docs/instance-administration#ai-providers)). Dort stehen dieselben Anbieter zur Wahl wie in den KI-Kontoeinstellungen: OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen und jeder OpenAI-kompatible Endpunkt. Der Anbieter prüft jeden Schlüssel, bevor er gespeichert wird; der Schlüssel wird verschlüsselt gespeichert und gilt innerhalb einer Minute, ohne Neustart. Einen OpenRouter-Schlüssel kannst du auch in der Umgebungsdatei in `OPENROUTER_API_KEY` setzen; nach einer Änderung der Datei startest du die Anwendung neu. Jedes Konto findet dann **Instanz-KI** in seinen [KI-Einstellungen](/docs/ai-settings-and-usage#ai-keys-and-models) und kann weiterhin eigene Schlüssel hinzufügen und für jede Nutzung einen Anbieter wählen.

Aufrufe gehen an jeden Anbieter genauso wie mit dem eigenen Schlüssel eines Mitglieds für diesen Anbieter. Im selben Tab wählst du einen Anbieter für die Sprachmodelle, einen für Embeddings und einen für die Spracherkennung, dann ihre Modelle ([die Modelle wählen](/docs/instance-administration#models)). Bis du wählst, läuft jede Modellart über OpenRouter, wenn die Instanz es hat, sonst über den ersten Anbieter, der diese Modellart anbietet. Manchen Anbietern fehlt eine Modellart: Anthropic hat zum Beispiel kein Embedding- und kein Spracherkennungsmodell. Mit Anthropic allein sind das Diktat, die Suche nach Bedeutung und **Tickets indexieren** für Konten ohne eigenen Schlüssel für diese Modellart ausgeblendet. Das Entscheidungsmodell läuft nur über OpenRouter: Ohne OpenRouter gehen Entscheidungen an das Sprachmodell **Einfache Aufgaben**.

Ein Modell, das du nicht wählst, folgt der [empfohlenen Konfiguration](/docs/recommended-models) von minddy, die die Instanz höchstens alle sechs Stunden von minddy Cloud liest, mit einer anonymen Anfrage, die nichts über die Instanz sendet. Das ist die einzige Anfrage, die eine selbst gehostete Instanz von sich aus an minddy stellt. Setze `MINDDY_RECOMMENDED_MODELS_URL=off`, um sie zu beenden: Dann gelten die in minddy eingebauten Modelle. Richte die Variable auf `/api/recommended-models` einer anderen Instanz, um stattdessen dieser zu folgen. Wird ein Anbieter entfernt, wechseln die Modellarten, die über ihn liefen, zu einem anderen Anbieter und dessen Standardmodellen, und der Tab **KI** zeigt das auf jeder Karte an.

Du bezahlst jeden Anbieter für das, was alle Konten verbrauchen. Standardmäßig hat kein Konto ein Limit: Um eines festzulegen, gib Konten einen Plan unter **Nutzungspläne** im Tab **Kosten** ([Konten begrenzen](/docs/instance-administration#usage-plans)). Verfolge die Ausgaben im selben Tab und begrenze die Summe mit einem Kreditlimit für jeden Schlüssel bei seinem Anbieter. Nur OpenRouter liefert den Preis jedes Aufrufs, deshalb berechnet der Tab **Kosten** die Aufrufe der anderen Anbieter aus ihren Tokens, und ein Modell, das OpenRouter nicht führt, hat einen unbekannten Preis. Anonyme Aufrufe (die Diktat-Demo der Startseite und die Antworten der FAQ) nutzen diese Schlüssel nie. Entfernst du alle Anbieter, ist die Instanz-KI aus; Konten ohne eigenen Schlüssel verlieren dann ihre KI-Funktionen.

### Git und Codeausführung verbinden {#git-and-code}

Unterstützt werden GitHub.com und GitLab.com, nicht Enterprise Server oder selbstverwaltetes GitLab.

Ohne eigene App verbinden sich GitHub und GitLab über das Relay von minddy, das die GitHub-App und die GitLab-Anwendung von minddy nutzt; keine Variable ist nötig. Die Instanz registriert sich beim ersten Verbinden beim Relay oder wenn du unter **Git** im Tab **Instanz** des [Admin-Dashboards](/docs/instance-administration#git) auf **Jetzt registrieren** klickst; dort steht auch, warum eine Registrierung fehlgeschlagen ist. Über das Relay erhält minddy die ID und den Hostnamen der Instanz, stellt kurzlebige Zugriffstoken aus, wickelt die Anmeldungen bei GitHub und GitLab ab (das Refresh-Token von GitLab läuft darüber), leitet die Ereignisse verknüpfter Repositorys weiter und führt die Liste der verknüpften Repositorys. Tickets, Seiten, Kommentare und der übrige Inhalt der Projekte bleiben auf der Instanz.

Für eine eigene App legst du eine GitHub-App oder eine GitLab-OAuth-Anwendung an und setzt ihre Variablen (`GITHUB_APP_*`, `GITLAB_OAUTH_*`): Neue Verbindungen zu dieser Forge umgehen dann das Relay. Zum Ausschalten des Relays startest du das Installationsprogramm mit `--no-forge-relay` oder setzt `MINDDY_FORGE_RELAY=0`; mit `MINDDY_CONFIG_OVERRIDES=1` macht der Schalter **Relay von minddy** unter **Git** dasselbe. Über das Relay hergestellte Verbindungen nutzen es weiter, bis sie neu verbunden werden, auch wenn deine eigene App eingerichtet ist. Schaltest du das Relay aus, funktionieren sie nicht mehr, bis du sie über deine eigene App neu verbindest. Das Relay leitet Ereignisse nur an eine aus dem Internet erreichbare Adresse weiter: Auf einer lokalen Instanz oder unter einer privaten Netzwerkadresse werden Pull Requests beim Öffnen aktualisiert und Commits im Standardbranch alle 15 Minuten, synchronisierte Tickets und Erwähnungen von Numo auf der Forge kommen aber nicht an.

Numo führt keinen Code aus. Der Referenzserver benötigt daher weder Code-Runner noch Sandbox, und kein Dienst erhält den Docker-Socket. Einstellungen aus einer früheren Release, etwa `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` und die Zugangsdaten für Vercel Sandbox, werden ignoriert; entferne sie aus der geschützten Umgebung.

## Öffentliche Origins und geplante Aufgaben betreiben {#proxy-network-and-jobs}

Öffentliche Installationen benötigen TLS-Proxy und HTTP-zu-HTTPS-Weiterleitung. Anwendungs- und Supabase-Origin, Auth-Weiterleitungen, OAuth-Callbacks und weitergereichte Header müssen übereinstimmen. PostgreSQL, Studio und interne Ports bleiben vom Internet getrennt. Im full-Profil leitet der Proxy nur die Supabase-APIs weiter (`/auth/v1`, `/rest/v1`, `/realtime/v1`, `/storage/v1`, `/functions/v1`, `/graphql/v1`) und antwortet sonst mit 404; öffne Studio über einen SSH-Tunnel zu `127.0.0.1:8001` auf dem Server. Im full-Profil verwendet die Anwendung intern `http://api-gw:8000`, Browser und erzeugte Links behalten den öffentlichen Supabase-Origin. Privates HTTP verlangt `localhost` oder vertrauenswürdige private IPv4 ohne Router-Portweiterleitungen.

Hinter einem CDN oder einem anderen Reverse Proxy muss Caddy im Referenzprofil wissen, welche Verbindungen von ihm kommen: Setze `MINDDY_TRUSTED_PROXIES` auf seine Adressbereiche, durch Leerzeichen getrennt, und `MINDDY_CLIENT_IP_HEADER` auf den Header mit der Adresse des Besuchers. Für Cloudflare sind das die von Cloudflare veröffentlichten Bereiche und `CF-Connecting-IP`. Caddy gibt dann die Adresse des Besuchers an minddy weiter, das seine Ratenlimits pro Adresse zählt, und an Supabase; bei jeder anderen Verbindung ignoriert Caddy diesen Header. Ohne diese Variablen teilen sich alle Besucher hinter dem Proxy dessen Adresse und damit dieselben Limits.


![Diagramm: Öffentlicher HTTPS-Proxy. App und öffentlicher Supabase-Origin. Private Datenbank- und interne Ports. Authentifizierte Jobs; Wartungsstopp.](/documentation/de/proxy-network-and-jobs-flow.svg)

### Authentifizierte Zeitpläne bereitstellen {#schedules}

Referenz-Compose startet den Scheduler und erzeugt `CRON_SECRET`. Eigene Quellcodebereitstellungen brauchen einen gleichwertigen HTTP-Scheduler. Jede Anfrage sendet `Authorization: Bearer <CRON_SECRET>`; ein leeres oder falsches Geheimnis ergibt 401. Protokolliere den Header nicht. Die folgenden Zeitpläne verwenden UTC und gehören zu dieser Version. Verwende den Satz der installierten Version, denn Pfade können sich ändern.

Der Referenz-Scheduler hat keine eigene Liste. Jede Minute fragt er `/api/cron/schedule`, welche Aufgaben fällig sind, ruft jede auf und meldet die Ausführung an die App zurück. Eine Aufgabe ist fällig, wenn ihr letzter geplanter Zeitpunkt später liegt als ihre letzte erfasste Ausführung. Ein Durchlauf, der verpasst wurde, während Server oder Scheduler gestoppt waren, läuft deshalb beim nächsten Start einmal, nie einmal pro verpasstem Termin. Eine fehlgeschlagene Ausführung wird 15 Minuten später erneut versucht, danach in wachsenden Abständen, bis sie gelingt oder der nächste geplante Zeitpunkt kommt. Ein eigener Scheduler, der die Tabelle unten jede Minute aufruft, funktioniert weiter, holt aber nichts nach und lässt **Geplante Aufgaben** in der Admin-Konsole leer. Für beides starte `deploy/self-hosted/scheduler.mjs` aus dem Release mit `CRON_SECRET` und `MINDDY_SCHEDULER_URL`.


Gegenüber dem Scheduler von v0.11.0 fügt diese Version `numo-turns`, `forge-relay-maintenance`, `page-materialization`, `issue-index` und `smart-fill-reevaluation` hinzu und ruft `/api/cron/agent-drain` und `/api/cron/automations` nicht mehr auf; beide wurden mit Numos Codearbeit und den Projektautomatisierungen entfernt. Ein aus v0.11.0 kopierter eigener Scheduler muss an diese Tabelle angepasst werden.

| Endpunkt | Zeitplan (UTC) |
| --- | --- |
| `/api/cron/feedback-analysis` | `0 * * * *` |
| `/api/cron/numo-turns` | `* * * * *` |
| `/api/cron/forge-relay-deliveries` | `* * * * *` |
| `/api/cron/forge-relay-maintenance` | `35 * * * *` |
| `/api/cron/page-materialization` | `* * * * *` |
| `/api/cron/smart-assign` | `*/5 * * * *` |
| `/api/cron/smart-fill-reevaluation` | `* * * * *` |
| `/api/cron/issue-index` | `25 * * * *` |
| `/api/cron/default-branch-commits` | `*/15 * * * *` |
| `/api/cron/routines` | `*/5 * * * *` |
| `/api/cron/instance-alerts` | `*/5 * * * *` |
| `/api/cron/billing-sync` | `15 * * * *` |
| `/api/cron/fx-rate` | `30 15 * * *` |
| `/api/cron/encryption-maintenance` | `47 * * * *` |
| `/api/cron/data-retention` | `45 3 * * *` |
| `/api/cron/ai-instruction-proposals` | `20 4 * * 1` |
| `/api/cron/product-emails` | `7,22,37,52 * * * *` |

### Jobs während Wartung stoppen {#maintenance}

Stoppe vor Backup oder Migration Scheduler, Anwendung, Worker und öffentlichen Supabase-Zugang. Das Stoppen allein der Webanwendung erlaubt weiterhin direkte API-Schreibzugriffe. Prüfe Wartung bei geschlossenen Jobs und Zugängen und öffne erst nach Datenbank-, Auth-, Storage- und Anwendungstests. Prüfe bei inaktiven Jobs Scheduler, kanonischen Origin und Geheimnis privat. Routinen und Numos Wiedervorlagen benötigen den Serverscheduler, keine dauerhaft geöffnete Desktop-App.
