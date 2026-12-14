---
{
  "id": "instance-administration",
  "locale": "de",
  "title": "Instanzverwaltung",
  "summary": "Verwalte eine minddy-Instanz: Erhalte Administratorzugriff mit MFA, unterstütze Konten, behalte die Kosten im Blick, wähle KI-Modelle und prüfe den Zustand der Instanz, sichere sie, starte sie neu und bearbeite ihre Variablen.",
  "topic": "Instanz betreiben",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H16"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 37,
  "sourceRevision": 37,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-13",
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
      "app/(app)/admin/page.tsx",
      "app/(app)/admin/layout.tsx",
      "components/admin/admin-dashboard.tsx",
      "lib/admin-tabs.ts",
      "lib/server/admin.ts",
      "docs/self-hosting-auth.md",
      "lib/ai-model-config.ts",
      "app/api/admin/app-config/route.ts",
      "lib/server/decisions/model-validation.ts",
      "lib/server/issue-relation-inference.ts",
      "lib/server/model-capability-validation.ts",
      "app/api/cron/issue-index/route.ts",
      "lib/server/issue-semantic-search.ts",
      "components/admin/admin-accounts-dashboard.tsx",
      "components/admin/admin-costs-dashboard.tsx",
      "lib/admin-costs.ts",
      "components/admin/admin-models-dashboard.tsx",
      "lib/ai-model-config-file.ts",
      "lib/server/admin-model-config.ts",
      "lib/server/model-config.ts",
      "lib/server/assistant/admin-tools.ts",
      "lib/instance-variables.ts",
      "lib/server/instance-variables.ts",
      "app/api/admin/instance-variables/route.ts",
      "components/admin/admin-instance-dashboard.tsx",
      "components/agent/model-combobox.tsx",
      "lib/server/assistant/conversation-config.ts",
      "lib/decision-engine.ts",
      "lib/server/decisions/engine.ts",
      "lib/local-owner-admin.ts",
      "components/admin/admin-two-factor-required.tsx",
      "app/api/admin/users/role/route.ts",
      "components/admin/admin-instance-status.tsx",
      "lib/instance-ops.ts",
      "lib/server/instance-ops/view.ts",
      "lib/server/instance-ops/operations.ts",
      "app/api/admin/instance/status/route.ts",
      "app/api/admin/instance/operations/route.ts",
      "deploy/self-hosted/minddyctl",
      "lib/server/scheduled-job-runs.ts",
      "deploy/self-hosted/install.sh",
      "lib/use-admin-capabilities.ts",
      "lib/managed-services.ts",
      "lib/server/agent/models-catalog.ts",
      "components/admin/admin-git-section.tsx",
      "app/api/admin/git/route.ts",
      "components/git/git-availability.tsx",
      "components/admin/admin-models-rows.tsx",
      "components/admin/admin-usage-plans.tsx",
      "lib/server/instance-usage-plans.ts",
      "app/api/admin/usage-plans/route.ts",
      "app/api/admin/usage-plans/assignments/route.ts",
      "lib/server/usage.ts",
      "supabase/migrations/20270109200234_instance_usage_plans.sql",
      "components/admin/admin-push-section.tsx",
      "app/api/admin/push/route.ts",
      "lib/server/push/instance-vapid.ts"
    ]
  },
  "review": {
    "revision": 37,
    "fact": "agent:claude-code (MIN-1160: #instance-health, the Server image row of the local instance's Updates section, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/view.ts, desktop/src/local-backend.ts and messages/*.json; covered by unit tests, no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-1159: instance-administration-instance recaptured on 2026-12-13 in the six locales from a disposable local self-hosted instance (pnpm self-host:local --instance, MINDDY_CONFIG_OVERRIDES=1, an administrator with two-factor authentication, a sample Resend key saved in the tab), framed on the Instance variables section; en, fr and de inspected; alt rewritten without the OpenRouter key, which moved to AI > Providers; article text unchanged); agent:claude-code (MIN-856: #push added for the Push notifications section of the Instance tab, written from components/admin/admin-push-section.tsx, app/api/admin/push/route.ts, lib/server/push/instance-vapid.ts and lib/web-push-config.ts, quoted labels checked against messages/*.json; covered by route and unit tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #usage-plans added for the usage plans of a self-hosted instance, #accounts usage plan row, #costs usage plan filter and the per-account limit sentence, #numo usage plan tools, checked against components/admin/admin-usage-plans.tsx, components/admin/admin-costs-dashboard.tsx, components/admin/admin-accounts-dashboard.tsx, lib/server/instance-usage-plans.ts, lib/server/usage.ts, lib/server/assistant/admin-tools.ts and messages/*.json; covered by unit and route tests; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-852: #panels tab renamed AI; new #ai-providers section (providers of account AI settings, key check, unconfirmed keys, second factor, notification, encrypted storage, file key); #costs provider filter, Top providers ranking, computed and unknown-cost notes and CSV columns; #models Provider row per kind of model, kinds no provider offers, removed provider and decision model on OpenRouter only; #models-file provider fields; #instance-variables without the AI keys; #decision-model and #smart-fill-relations under AI; checked against components/admin/admin-ai-providers.tsx, components/settings/provider-credentials-panel.tsx, app/api/admin/ai-providers/route.ts, components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts, components/admin/admin-models-rows.tsx, components/admin/admin-models-shared.tsx, lib/ai-model-config-file.ts, lib/admin-tabs.ts and messages/*.json; not checked in a browser on a self-hosted instance; instance-administration-flow and instance-administration-models recaptured on 2026-12-13 in the six locales from a local candidate against the preview capture admin (Cloud edition, so no Providers card), en and fr inspected; instance-administration-instance not recaptured and still shows the former OpenRouter key row); agent:claude-code (MIN-854: #git added for the Git section of the Instance tab, written from components/admin/admin-git-section.tsx, app/api/admin/git/route.ts and components/git/git-availability.tsx, quoted labels checked against messages/*.json; covered by component tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-853: #instance-health moves the version to the new Updates section with Update available, the Update operation and the local instance's update check, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/ and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-865: Scheduled jobs paragraph, checked against components/admin/admin-instance-status.tsx, lib/server/scheduled-job-runs.ts and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-1076: added the CSV export sentence to Costs, checked against components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts and messages/*.json; not checked in the running app; figures show other tabs and were not recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-928: event screening added to the Assistant category of Models, checked against lib/ai-model-config.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-929: Background turns per day added to the Assistant card of Models, checked against lib/ai-model-config.ts and lib/ai-model-config-file.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-930: home summary added to the Assistant category of Models, checked against lib/ai-model-config.ts); agent:claude-code (MIN-954: sentence on Numo's model on minddy Cloud in #models, source audit against lib/server/assistant/conversation-config.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954 model roles: #models, #models-file, #decision-model and #smart-fill-relations rewritten for one model per role, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot still shows the former category cards and needs a recapture); agent:claude-code (MIN-954: recommended models and routing shortcuts removed from #models and #models-file, checked against components/admin/admin-models-dashboard.tsx and lib/ai-model-config-file.ts); agent:claude-code (MIN-980: decision engine switch in #decision-model, per-member decision model and the models file's decision engine in #models-file, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot does not show the new switch and was not recaptured); agent:claude-code (MIN-1001: Smart Fill leaves the decision model out of #decision-model, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: Models figure text rewritten for one card per kind of model, checked against components/admin/admin-models-dashboard.tsx; 2 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (Accounts tab reworded, mirrored from en revision 23: article text unchanged, labels checked against messages/de.json; instance-administration-flow recaptured in de and reviewed; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: #models, #costs and #models-file rewritten for one language model per task difficulty, Numo request sorting and the Model routing card, source audit against lib/ai-router.ts, lib/server/ai-router.ts, lib/ai-model-config.ts, lib/ai-model-config-file.ts and components/admin/admin-costs-dashboard.tsx; instance-administration-models recaptured in six locales on 2026-12-08 from a local candidate against the preview database and inspected; figure alt updated; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 tiers: #models reasoning level per language model, personal-key default models and reasoning levels per task difficulty, earlier-version values, the models file and the language-model decisions toggle, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and lib/server/decisions/engine.ts); agent:claude-code (MIN-1131 Auto router calibration: #costs Model routing counts requests next to calls, and #models describes how a hesitant decision model and the fixed rules pick a difficulty, source audit against lib/ai-router.ts, lib/server/ai-router.ts, components/admin/admin-costs-dashboard.tsx and supabase/migrations/20270109200231_ai_router_calibration.sql; no figure shows these passages; existing figures kept, not recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: two-factor prompt screen, desktop local owner access without a second factor, local re-sign-in for instance variables, and the Admin role controls of Accounts, source audit against lib/server/admin.ts, lib/local-owner-admin.ts, app/(app)/admin/layout.tsx, lib/server/admin-users.ts, app/api/admin/users/role/route.ts and components/admin/admin-accounts-dashboard.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1148: the Admin role controls of #accounts ask for a recent two-factor code, source audit against app/api/admin/users/role/route.ts, lib/server/admin.ts and components/admin/admin-guarded-write.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1146: #instance-health added for the Instance tab's health, features, backups, scheduled jobs, maintenance and recent operations, #panels and #instance-variables updated, source audit against components/admin/admin-instance-status.tsx, components/admin/admin-instance-dashboard.tsx, lib/server/instance-ops/ and deploy/self-hosted/minddyctl; the tab was checked in a local dev server with a fake agent state, not on a real server; the instance-administration-instance figure still shows the variables alone and was not recaptured); agent:claude-code (MIN-860: Costs shown whenever the instance shares AI, the instance AI in #costs and #models, the Instance AI (optional) label in #instance-variables, and the platform catalog available with an instance AI in #decision-model and #smart-fill-relations, source audit against lib/admin-tabs.ts, lib/use-admin-capabilities.ts, lib/server/agent/models-catalog.ts, lib/instance-variables.ts and messages/*.json; no browser walkthrough; the instance-administration-instance screenshot still shows the former OpenRouter key label and was not recaptured, its alt text stays accurate)",
    "language": "agent:claude-code (de MIN-1159 figure alt with catalog UI labels, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-856 #push section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-854 #git section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1076 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-928 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-929 passage translated from en with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1001 Smart Fill decision passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (de text unchanged; figure alt and caption reread against the new capture; agent review, not human acceptance); agent:claude-code (de MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1131 routing passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-857 admin access and role passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1148 role passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1146 Abschnitte zum Zustand der Instanz mit Katalogbezeichnungen; vom Agenten gegengelesen; Agentenprüfung, keine menschliche Abnahme); agent:claude-code (de MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-13"
  },
  "related": [
    "authentication-and-email",
    "instance-configuration",
    "recommended-models"
  ],
  "aliases": [],
  "tags": [
    "Die Administrationskonsole einer Instanz verwenden"
  ],
  "figures": [
    {
      "id": "instance-administration-flow",
      "kind": "screenshot",
      "src": "/documentation/de/instance-administration-overview.webp",
      "alt": "Tab Konten mit der Anzahl der Konten und der Kontosuche über die exakte E-Mail-Adresse.",
      "caption": "Konten zeigt die Anzahl der Konten und die Support-Suche; die Aufnahme stammt von einer Demo-Instanz.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "instance-administration-models",
      "kind": "screenshot",
      "src": "/documentation/de/instance-administration-models.webp",
      "alt": "Tab KI mit einer Karte je Modellart: Sprachmodelle für einfache, Standard- und komplexe Aufgaben, Embeddings, Sprache und Entscheidungen.",
      "caption": "KI zeigt die Modelle jeder Art für die ganze Instanz, mit einem Sprachmodell und einer Reasoning-Stufe je Schwierigkeit einer Aufgabe. Für diese Aufnahme wurde keine Modell- oder Anbietereinstellung geändert.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "instance-administration-instance",
      "kind": "screenshot",
      "src": "/documentation/de/instance-administration-instance.webp",
      "alt": "Variablen der Instanz im Tab Instanz mit der Quelle jeder Variablen, einem hier gesetzten, maskierten Resend-Schlüssel und den Administratoradressen aus der Datei.",
      "caption": "Instanz zeigt, woher jeder Wert stammt; Geheimnisse zeigen nur ihre letzten Zeichen. Diese Aufnahme stammt von einer lokalen selbst gehosteten Wegwerf-Instanz.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "instance-administration-flow"
  ]
}
---

## Die Administrationskonsole einer Instanz verwenden {#instance-administration}

Instanzadministration ist von Projekteigentum getrennt. `ADMIN_EMAILS` im Server enthält bestätigte autorisierte Kontoadressen. Serverseitig signiertes `app_metadata.role=admin` ist eine weitere zulässige Rollenzuweisung. Sitzungen verlangen zusätzlich `aal2`, verifizierte MFA und aktuelle Liveprüfungen von Konto und Sitzung. Schlagen diese fehl, bleibt Zugriff gesperrt. Melde dich an, bestätige TOTP und öffne `/admin`. Ändere keine Datenbankrollen zur Umgehung der MFA-Einrichtung. Konsole und private APIs bleiben `noindex`.

Ein Administrator ohne aktivierte Zwei-Faktor-Authentifizierung sieht unter `/admin` statt der Konsole **Aktiviere die Zwei-Faktor-Authentifizierung, um diese Instanz zu verwalten**; **Sicherheitseinstellungen öffnen** führt zur [Einstellung](/docs/accounts#account-security). Der Menüeintrag bleibt so lange sichtbar. Eine Ausnahme: Auf der Instanz, die die Desktop-App auf deinem Computer installiert, schreibt die App `MINDDY_LOCAL_OWNER_ADMIN=1` in `.env.local`, und ihre Administratoren öffnen die Konsole ohne zweiten Faktor. Der Server beachtet diesen Wert nur in der selbst gehosteten Edition und wenn `MINDDY_PUBLIC_APP_URL` eine Loopback-Adresse wie `http://localhost:6463` ist; sonst ignoriert er ihn und protokolliert eine Warnung. Der Tab **Instanz** kann diesen Wert nicht ändern.


![Tab Konten mit der Anzahl der Konten und der Kontosuche über die exakte E-Mail-Adresse.](/documentation/de/instance-administration-overview.webp)

![Tab KI mit einer Karte je Modellart: Sprachmodelle für einfache, Standard- und komplexe Aufgaben, Embeddings, Sprache und Entscheidungen.](/documentation/de/instance-administration-models.webp)

## Vorhandene Funktionen verwenden {#panels}

Die Konsole hat vier Tabs: **Konten**, **Kosten**, **KI** und **Instanz**. **Kosten** bleibt ausgeblendet, wenn die Instanz keine KI mit ihren Konten teilt: Der Tab erscheint in minddy Cloud und auf einer selbst gehosteten Instanz mit [Instanz-KI](/docs/instance-configuration#instance-ai). Links auf die früheren Tabs Übersicht, Nutzer, Finanzen und Modelle öffnen **Konten**, **Kosten** oder **KI**. Das Verschenken eines Plans setzt eine konfigurierte Abrechnung oder eine bestehende Überschreibung voraus. Eine selbst gehostete Instanz ohne kommerzielle Anbieter erhält durch das Öffnen der Konsole keine Cloud-Abrechnung. Administrative Änderungen betreffen die ganze Instanz, nicht ein Projekt; prüfe sie mit Demo-Konten.

## Ein Konto betreuen {#accounts}

**Konten** zeigt, wie viele Konten die Instanz hat. Darunter findest du ein Konto nur über seine exakte E-Mail-Adresse mit **Konto suchen**. Öffne es, um den Bestätigungsstatus seiner E-Mail zu sehen, sein KI-Nutzungsbudget zu prüfen oder **Zurücksetzen**, oder unter der obigen Bedingung **Einen Plan verschenken**. Auf einer selbst gehosteten Instanz mit Instanz-KI zeigt das Konto außerdem seinen **Nutzungsplan**, den du dort ändern kannst, und was es diesen Monat im Verhältnis zur Obergrenze des Plans ausgegeben hat. Der Tab zeigt weder Aktivität noch Registrierungen, Onboarding, Projektanzahl oder persönliche Inhalte; öffne ein Konto nur für eine Support- oder Abrechnungsaufgabe.

**Administratorrolle** gibt einem geöffneten Konto mit **Zum Administrator machen** die Administratorrolle oder entzieht sie mit **Rolle entziehen**, jeweils nach einer Bestätigung. Die Instanz behält immer einen Administrator: Dem letzten die Rolle zu entziehen, wird abgelehnt. Beim Ändern einer Rolle wirst du nach deinem Zwei-Faktor-Code gefragt, wenn du ihn in den letzten Minuten nicht eingegeben hast; auf der lokalen Instanz der Desktop-App meldet die App ein Konto ohne Zwei-Faktor-Authentifizierung stattdessen selbst erneut an. Ein Konto, dessen Adresse in `ADMIN_EMAILS` steht, verwaltet die Instanz unabhängig von seiner Rolle; ändere diese Liste in der Datei oder im Tab **Instanz**. Auch ein neuer Administrator braucht die Zwei-Faktor-Authentifizierung, außer auf der lokalen Instanz der Desktop-App.

## Die Kosten der Instanz verfolgen {#costs}

**Kosten** zeigt, was die KI-Anbieter die Instanz kosten, in Dollar, wie sie abrechnen, und aktualisiert sich selbst, solange der Tab offen bleibt. Wähle den Zeitraum im Menü oben rechts im Bereich und grenze alles mit der Schaltfläche **Filter** daneben nach Funktion, Modell oder, wenn die Instanz mehrere nutzt, Anbieter ein, und nach **Nutzungsplan**, wenn die Instanz Pläne hat. Aufrufe mit persönlichen Schlüsseln der Mitglieder werden nie erfasst und erscheinen daher hier nicht. Auf einer selbst gehosteten Instanz zeigt dieser Tab, was die Instanz-KI ausgibt; [Nutzungspläne](#usage-plans) begrenzen, was jedes Konto ausgibt, und ein Kreditlimit für jeden Schlüssel bei seinem Anbieter begrenzt die ganze Instanz. Es folgen vier Kennzahlen, jede mit ihrem Verlauf und ihrer Veränderung gegenüber dem vorherigen Zeitraum: Gesamtausgaben, Anfragen, Tokens und Kosten pro Million Tokens. OpenRouter liefert den Preis jedes Aufrufs, die anderen Anbieter nicht: minddy berechnet ihre Aufrufe aus ihren Tokens, zu den Preisen, die OpenRouter für dasselbe Modell veröffentlicht. Ein Modell, das OpenRouter nicht führt, etwa das Modell eines OpenAI-kompatiblen Endpunkts, hat einen unbekannten Preis. Unter den Kennzahlen zählt ein Hinweis die so berechneten Aufrufe und die Aufrufe mit unbekanntem Preis, die die Ausgaben nicht enthalten. Bei mehreren Anbietern ordnet **Teuerste Anbieter** sie neben den Funktionen und Modellen. Darunter stehen die teuersten Funktionen und Modelle, dann die Ausgaben pro Tag nach Modell und nach Funktionsfamilie, die Anfragen pro Tag nach Modell, **Modellverteilung** und die letzten Ausführungen, die sich zu ihren Aufrufen öffnen. **Modellverteilung** zeigt für einfache, Standard- und komplexe Aufgaben ihren Anteil an den Textaufrufen, ihre Anfragen, Aufrufe und Ausgaben und die Modelle, die jede genutzt hat; dann, wie die Schwierigkeit jeder Anfrage gewählt wurde (durch die Aufgabenart, das Entscheidungsmodell oder die festen Regeln), wie sich die eingeordneten Anfragen an Numo verteilen und was ihre Einordnung gekostet hat, abgerechnet unter der Funktion **Einordnung von Aufgaben**. Sie umfasst immer den ganzen Zeitraum, unabhängig von den Filtern. **Kosten als CSV exportieren**, die Schaltfläche neben **Filter**, lädt die Ausgaben pro Tag, dann pro Funktion, pro Modell und pro Anbieter herunter, mit Anfragen, Tokens, Kosten und den Anfragen mit unbekanntem Preis, für den angezeigten Zeitraum und die gewählten Filter. Einnahmen, Abonnements und Margen werden nicht angezeigt: Die Stripe-Abrechnung wird in Stripe verwaltet. OpenRouter-Schlüssel pro Konto, die kein Konto mehr nutzt, werden jede Nacht gelöscht.

## Konten mit Nutzungsplänen begrenzen {#usage-plans}

Auf einer selbst gehosteten Instanz mit Instanz-KI begrenzt **Nutzungspläne**, unten in **Kosten**, was jedes Konto für die Instanz-KI ausgibt. Standardmäßig gibt es keinen, und jedes Konto nutzt die Instanz-KI ohne Obergrenze. **Neuer Plan** fragt nach einem Namen und der Obergrenze unter **Monatliche Obergrenze (USD)**; schalte **Zugriff auf die Instanz-KI** aus für einen Plan, der keinen gibt. Gib einem Konto einen Plan auf seinem Blatt unter [Konten](#accounts), bei **Nutzungsplan**; **Unbegrenzt** nimmt ihn wieder weg. **Plan für neue Konten** gibt jedem ab dann erstellten Konto einen Plan, und bestehende Konten behalten ihren. Wenn du einen Plan löschst, werden seine Konten unbegrenzt. minddy Cloud hat keine Nutzungspläne: Dort begrenzen die Cloud-Pläne die KI.

Ein Plan zählt, was das Konto seit dem 1. des Monats (UTC) für die Instanz-KI ausgegeben hat, oder seit du sein Budget unter **Konten** zuletzt zurückgesetzt hast. Ein im Lauf des Monats geänderter Plan behält die Ausgaben des Monats, eine niedrigere Obergrenze kann das Konto also sofort stoppen. Ist die Obergrenze erreicht, lehnt die Instanz-KI die Aufrufe des Kontos bis zum nächsten Monat ab, in Unterhaltungen, Routinen und Automatisierungen ebenso wie bei Numo im Hintergrund. Ein Plan ohne Zugriff lehnt sie alle ab. Aufrufe mit dem eigenen Schlüssel des Kontos laufen weiter: minddy erfasst sie nie, also zählen sie nie. Aufrufe ohne bekannten Preis zählen ebenfalls nicht, ein Plan kann also keinen Anbieter begrenzen, der seine Preise nicht veröffentlicht.

Ein begrenztes Konto sieht in der Seitenleiste in Prozent, wie viel seiner Obergrenze übrig ist, mit dem Namen des Plans und **Eigenen API-Schlüssel verwenden**, nie den Betrag. Ein unbegrenztes Konto sieht keine Anzeige. Unter **Kosten** grenzt der Filter **Nutzungsplan** die Zahlen auf die Konten eines Plans oder auf die unbegrenzten ein, nach dem Plan, den jedes Konto jetzt hat; **Modellverteilung** und die letzten Ausführungen bleiben bei der ganzen Instanz.

## Die Anbieter der Instanz-KI hinzufügen {#ai-providers}

Auf einer selbst gehosteten Instanz öffnet sich **KI** mit **Anbieter**: den Anbietern, über die die [Instanz-KI](/docs/instance-configuration#instance-ai) für jedes Konto ohne eigenen Schlüssel läuft. **Anbieter hinzufügen** bietet dieselben Anbieter wie die KI-Kontoeinstellungen: OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen und **Generisch (OpenAI-kompatibel)**, das zusätzlich nach der Adresse des Endpunkts fragt. Der Anbieter prüft den Schlüssel, bevor er gespeichert wird: Ein abgelehnter Schlüssel wird nicht gespeichert, und ein gespeicherter zeigt, wie viele Sprach-, Embedding- und Spracherkennungsmodelle er freigibt. Antwortet der Anbieter nicht, wird der Schlüssel trotzdem gespeichert, und die Liste zeigt an, dass er noch nicht bestätigt ist. **Bearbeiten** ersetzt einen Schlüssel, und **Entfernen** nimmt den Anbieter nach einer Bestätigung heraus. Bei jeder Änderung wirst du nach deinem Zwei-Faktor-Code gefragt, wenn du ihn in den letzten Minuten nicht eingegeben hast; auf der lokalen Instanz der Desktop-App meldet die App ein Konto ohne Zwei-Faktor-Authentifizierung stattdessen selbst erneut an. Die anderen Administratoren erfahren von jeder Änderung, wie bei einer geänderten [Variable der Instanz](#instance-variables).

Schlüssel werden verschlüsselt gespeichert, und die Liste zeigt nur ihre ersten Zeichen. Ein in der Umgebungsdatei gesetzter OpenRouter-Schlüssel (`OPENROUTER_API_KEY`) erscheint als **In der Konfigurationsdatei festgelegt**: **Bearbeiten** ersetzt ihn durch einen hier gespeicherten Schlüssel, entfernen lässt er sich nur aus der Datei. Änderungen gelten innerhalb einer Minute, ohne Neustart. minddy Cloud hat keine Karte **Anbieter**.

## Die Modelle wählen {#models}

**KI** hat eine Karte je Modellart. **Sprachmodelle** enthält drei Modelle, eines je Schwierigkeit einer Aufgabe, und jede Textaufgabe nutzt eines davon. **Einfache Aufgaben** dient Unterhaltungstiteln, Smart Fill und seinen Titeln, Smart Assign, Beziehungsentscheidungen, der Ereignisprüfung, der Zusammenfassung der Startseite, Merge-Commit-Nachrichten und der Bereinigung von Diktaten. **Standardaufgaben** dient der Websuche, der Zuordnung von CSV-Importen, der Prüfung von Feedback und dem FAQ-Fragefeld. **Komplexe Aufgaben** dient der Aufteilung von Briefings. Jede Anfrage an Numo, in einer Unterhaltung, einem Kommentar oder einer Routine, wird vor der Ausführung eingeordnet: Das [Entscheidungsmodell](#decision-model) liest sie und wählt einfach, standard oder komplex. Ist es unsicher, läuft die anspruchsvollere der beiden Schwierigkeiten, die es für am wahrscheinlichsten hält. Komplex läuft nur, wenn das Entscheidungsmodell dafür mindestens 35 % Wahrscheinlichkeit angibt, und für Numo im Hintergrund nur, wenn es sicher ist. Antwortet das Entscheidungsmodell nicht innerhalb von 2,5 Sekunden oder laufen Entscheidungen über ein Sprachmodell, entscheiden feste Regeln nach Länge der Anfrage, Anhängen, gewählten Skills und Wortlaut und wählen im Hintergrund immer Standard; eine Anfrage aus wenigen Wörtern geht direkt an diese Regeln. Jede der drei Auswahlen legt auch die Reasoning-Stufe ihres Modells fest, unter den Stufen, die dieses Modell bietet; eine Anfrage an Numo läuft mit der Stufe ihrer Schwierigkeit. Dieselbe Karte enthält **Hintergrund-Turns pro Tag**, das die Durchläufe begrenzt, die [Numo im Hintergrund](/docs/numo#background) für ein Mitglied in 24 Stunden macht: 20 bei leerem Feld, 0 schaltet Numo im Hintergrund für alle aus; die Modelldatei enthält den Wert nicht und setzt ihn nicht zurück. **Embeddings** legt das eine Embedding-Modell für Tickets und Feedback fest, **Spracheingabe** das Speech-to-Text-Modell und **Entscheidungen** das [Entscheidungsmodell](#decision-model). Keine Aufgabe hat ein eigenes Modell. Eine Instanz, die in einer früheren Version ein einziges Sprachmodell oder einen Kategorie-Standard gesetzt hatte, nutzt es für einfache Aufgaben weiter: **Einfache Aufgaben** zeigt es, und Speichern dieses Felds ersetzt es. **Standardaufgaben** und **Komplexe Aufgaben** beginnen mit ihrem Standard. Eine in einer früheren Version gesetzte Reasoning-Stufe gilt für alle drei; Speichern einer davon ändert nur diese. **Persönliche Schlüssel** ist unten eingeklappt: Für jeden Anbieter enthält es die Modelle, die der eigene Schlüssel eines Mitglieds nutzt, wenn das Mitglied keines gewählt hat, darunter drei Sprachmodelle, eines je Schwierigkeit einer Aufgabe. Für OpenAI, Anthropic und Google hat jedes dieser drei auch eine Reasoning-Stufe; **Stufe der Instanz** folgt der Stufe dieser Karte für diese Schwierigkeit. Das einzige Sprachmodell eines Anbieters aus einer früheren Version füllt alle drei; Speichern eines davon ändert nur dieses.

Auf minddy Cloud und mit der Instanz-KI einer selbst gehosteten Instanz nutzt jedes Mitglied die Modelle und Reasoning-Stufen der Karte **Sprachmodelle**; Mitglieder können sie nicht ändern. Ein persönlicher Schlüssel gibt einem Mitglied die Wahl von drei Sprachmodellen, eines je Schwierigkeit einer Aufgabe, jedes mit seiner Reasoning-Stufe; sie bedienen Numo und jede Textaufgabe dieses Mitglieds, genauso eingeordnet. Eine Schwierigkeit, die beim App-Standard bleibt, nutzt das Modell des Anbieters unter **Persönliche Schlüssel**; bei einem OpenRouter-Schlüssel nutzt sie das Modell dieser Karte für diese Schwierigkeit, wie minddy Cloud. Solange das Mitglied keine Stufe wählt, gilt die Stufe des Anbieters unter **Persönliche Schlüssel**, sonst die Stufe dieser Karte für diese Schwierigkeit.

Auf einer selbst gehosteten Instanz beginnen **Sprachmodelle**, **Embeddings** und **Spracheingabe** mit **Anbieter**, wie in den KI-Kontoeinstellungen: ein Anbieter für die drei Sprachmodelle, einer für das Embedding-Modell und einer für das Spracherkennungsmodell. Diese Zeile listet die [Anbieter](#ai-providers) der Instanz, die diese Modellart anbieten, und die Auswahlen darunter listen die Modelle dieses Anbieters. Wählst du einen anderen Anbieter, kehren die Modelle der Karte zu dessen Standard zurück. Bietet kein Anbieter der Instanz diese Modellart an, etwa Embeddings mit Anthropic allein, zeigt die Karte das an und bietet kein Modell zur Auswahl. Wird der gewählte Anbieter entfernt, zeigt die Karte das an, und ihre Modelle laufen über einen anderen Anbieter mit dessen Standardmodellen, bis du neu wählst. Das Entscheidungsmodell läuft immer über OpenRouter: Ohne OpenRouter gehen Entscheidungen an das Sprachmodell **Einfache Aufgaben**, und die festen Regeln ordnen Anfragen an Numo ein.

## Die Modellkonfiguration exportieren und importieren {#models-file}

Oben rechts im Bereich **KI** lädt **Exportieren** die Modellkonfiguration als versionierte JSON-Datei herunter (Format `minddy.instance-models`): das Modell jeder Art, die Reasoning-Stufe jedes Sprachmodells, die Entscheidungsart und Standardmodelle persönlicher Schlüssel je Anbieter. Sie enthält keinen API-Schlüssel und kein Konto. **Importieren** liest eine solche Datei und listet jede Änderung, bevor etwas geschrieben wird; **Anwenden** schreibt alle, oder keine, wenn ein Wert abgelehnt wird, etwa ein Modell, das kein Entscheidungsmodell ist. Ein Import ersetzt die Konfiguration: Einstellungen, die die Datei auslässt, kehren zu ihrem Standard zurück. Eine Datei einer früheren minddy-Version wird ins aktuelle Format überführt: Ihr einziges Sprachmodell oder ihr Standard der Kategorie Assistent füllt **Einfache Aufgaben**, ihre Reasoning-Stufe alle drei Sprachmodelle, das Sprachmodell jedes Anbieters unter den persönlichen Schlüsseln dessen drei, ihr Standard der Kategorie Embeddings das Embedding-Modell, und ihre Modelle je Aufgabe, Routing-Kürzel und empfohlenen Modelle werden aufgelistet und übersprungen. Eine Datei einer neueren Version wird abgelehnt, bis die Instanz aktualisiert ist. Die Datei hält den Anbieter der Sprachmodelle, des Embedding-Modells und des Spracherkennungsmodells fest. Wird sie auf einer Instanz ohne diesen Anbieter importiert, bleibt die Wahl erhalten, und die Modelle laufen über einen anderen Anbieter mit dessen Standardmodellen, bis der Anbieter hinzugefügt wird.

## Die Instanz mit Numo verwalten {#numo}

In einer Numo-Unterhaltung, die aus einer Administratorsitzung gestartet wurde, kann Numo die KI-Kosten der Instanz mit denselben Zahlen und Filtern wie unter **Kosten** lesen, die Modellkonfiguration lesen und ändern, einen Import prüfen und übernehmen, auch eine an die Unterhaltung angehängte Konfigurationsdatei, ein Konto über seine exakte E-Mail-Adresse finden, seinen Plan und sein KI-Nutzungsbudget lesen, einen Plan verschenken oder zurücknehmen und auf einer selbst gehosteten Instanz die [Nutzungspläne](#usage-plans) lesen und einem Konto einen davon geben. Die Administratorsitzung wird vor jeder dieser Aktionen erneut geprüft, und Numo lässt dich jede Änderung bestätigen, bevor es sie ausführt. Diese Werkzeuge liefern weder Aktivität noch Projekte oder Inhalte eines anderen Kontos. [Numo im Hintergrund](/docs/numo#background) erhält sie ebenfalls, solange dein Konto Administrator ist und die Zwei-Faktor-Authentifizierung eingeschaltet hat: Es liest die Modellkonfiguration, die Kosten und die Nutzungspläne von sich aus, und jede andere Aktion braucht eine deiner Erinnerungen, die deine Bestätigung ersetzt. @Numo-Erwähnungen, Routinen und die öffentliche Dokumentationshilfe erhalten sie nie.

## Die Instanz prüfen und Vorgänge starten {#instance-health}

Der Tab **Instanz** öffnet sich mit dem Zustand der Instanz. **Zustand** zeigt die gestoppten oder fehlerhaften Dienste und den freien Speicherplatz, mit einer Warnung unter 10 %. **Updates** zeigt die installierte Version und, wenn eine Release erschienen ist, **Update verfügbar** mit ihren Versionshinweisen und der Schaltfläche **Aktualisieren**, beschrieben unter [Instanzaktualisierungen](/de/dokumentation/update-an-instance#minddyctl). Auf der lokalen Instanz der Desktop-App zeigt der Abschnitt die Version der App, **Server-Image**, das Image, mit dem die Instanz läuft, samt seiner Image-ID, wenn es auf diesem Computer gebaut wurde, und **Nach Updates suchen…**: Die lokale Instanz wird mit der App aktualisiert. **Funktionen** listet, was die Konfiguration einschaltet; eine unvollständige Funktion nennt ihre fehlenden Variablen, jede mit ihrer Zeile unter **Variablen der Instanz** verlinkt, wenn dieser Abschnitt aktiviert ist. **Backups** zeigt das letzte Backup und den letzten Wiederherstellungstest, **Geplante Aufgaben** den letzten Lauf jeder Aufgabe und **Letzte Vorgänge**, wer welchen Vorgang im Tab angefordert hat und wie er endete.

Auf einem mit `minddyctl` installierten Server schreibt ein Host-Agent diesen Zustand jede Minute und führt die Vorgänge aus, die der Tab anfordert: **Aktualisieren** unter **Updates**, **Jetzt sichern**, **Neu starten** unter **Wartung** und **Starten** neben **Diagnose**, das die Prüfungen von `minddyctl doctor` ausführt. Jeder fragt nach deinem Zwei-Faktor-Code, wenn du ihn in den letzten Minuten nicht eingegeben hast, **Aktualisieren** und **Neu starten** fragen vorher nach einer Bestätigung, und es läuft immer nur ein Vorgang. Der Agent nimmt nur diese vier Vorgänge an, und die App bekommt nie Zugriff auf Docker. Auf einem Server, der vor dieser Version installiert wurde, führe `sudo minddyctl agent install` aus. Bis dahin, oder wenn sich der Agent seit fünf Minuten nicht gemeldet hat, zeigt jeder Abschnitt statt seiner Schaltfläche den Befehl für den Server. Um zu sehen, ob eine neuere Version erschienen ist, fragt der Agent höchstens alle sechs Stunden bei GitHub nach; `MINDDY_UPDATE_CHECK=0` in `/etc/minddy/minddyctl.conf` schaltet das ab.

Auf der lokalen Instanz der Desktop-App startet **Neu starten** sie über die App neu; Backups und die Diagnose gibt es dort noch nicht. minddy Cloud zeigt nur **Funktionen**.

**Geplante Aufgaben** listet jede Aufgabe mit ihrer letzten und nächsten Ausführung und, nach einem späteren Erfolg, ihrem letzten Fehlschlag. Der Scheduler meldet jede Ausführung an die App, daher funktioniert der Abschnitt auf einem Server und auf der lokalen Instanz der Desktop-App gleich. Wurde 15 Minuten lang keine Ausführung gemeldet, zeigt er **Kein Planer läuft**; auf einem Server nennt er den Befehl, der das Protokoll des Schedulers ausgibt. Was in der Zwischenzeit verpasst wurde, wird einmal nachgeholt, sobald der Scheduler wieder startet.

## Festlegen, wie sich Git verbindet {#git}

**Git** im Tab **Instanz** einer selbst gehosteten Instanz zeigt für GitHub und für GitLab, ob neue Verbindungen deine eigene App, das Relay von minddy oder nichts nutzen. Die Zeile **Relay von minddy** listet auf, was über minddy läuft und was auf der Instanz bleibt. Solange das Relay genutzt wird, zeigt **Registrierung beim Relay**, ob die Instanz registriert ist: **Jetzt registrieren** registriert sie vor der ersten Verbindung, und nach einem Fehlschlag nennt die Zeile die Ursache, etwa ein Relay, das nicht antwortet, mit **Erneut versuchen**. Auf einer Instanz, die aus dem Internet nicht erreichbar ist, warnt **Live-Ereignisse**, dass synchronisierte Tickets und Erwähnungen von Numo auf der Forge nicht ankommen. Mit `MINDDY_CONFIG_OVERRIDES=1` schaltet der Schalter **Relay von minddy** das Relay nach einer Bestätigung aus oder wieder ein; ohne diese Variable zeigt die Zeile die passende Zeile der Umgebungsdatei. Die Einstellungen sind unter [Git und Codeausführung verbinden](/docs/instance-configuration#git-and-code) beschrieben; minddy Cloud hat keinen Abschnitt **Git**.

Wenn sich GitHub und GitLab nicht verbinden lassen, schicken die Verbindungsbildschirme einen Administrator zu diesem Abschnitt und bitten ein Mitglied, sich an den Administrator der Instanz zu wenden.

## Push-Benachrichtigungen prüfen {#push}

**Push-Benachrichtigungen** im Tab **Instanz** einer selbst gehosteten Instanz zeigt, ob Browser Benachrichtigungen von der Instanz empfangen können. Browser erhalten sie direkt von der Instanz: Ohne VAPID-Schlüssel in der Umgebungsdatei erstellt die Instanz beim ersten Start eigene und speichert sie in ihrer Datenbank. **Browser** zeigt, welche Schlüssel die Benachrichtigungen signieren, oder warum keine versendet werden kann, zum Beispiel weil die Adresse kein HTTPS nutzt. **Kontakt für die Push-Dienste** zeigt, was die Push-Dienste der Browserhersteller sehen: `VAPID_SUBJECT` oder sonst die Adresse der Instanz. **Neu erstellen** ersetzt die Schlüssel der Instanz nach einer Bestätigung und einem aktuellen Zwei-Faktor-Code: Browser erhalten keine Benachrichtigungen mehr, bis minddy dort wieder geöffnet wird, und die anderen Administratoren erfahren es in ihrem Posteingang. Schlüssel aus der Umgebungsdatei lassen sich nur dort ändern. **Apps für iOS, macOS und Windows** erinnert daran, dass diese Apps keine Benachrichtigungen von einer selbst gehosteten Instanz empfangen können. Die Einstellungen stehen unter [Vollständige Anbieterwerte setzen](/docs/instance-configuration#configure); minddy Cloud hat keinen Abschnitt **Push-Benachrichtigungen**.

## Die Variablen der Instanz bearbeiten {#instance-variables}

Auf einer selbst gehosteten Instanz, deren Umgebungsdatei `MINDDY_CONFIG_OVERRIDES=1` setzt, ändert der Abschnitt **Variablen der Instanz** im Tab **Instanz** einige ihrer Variablen, ohne die Datei zu bearbeiten: die Administratoradressen, den E-Mail-Anbieter und die Absender, deine eigenen GitHub- und GitLab-Apps, die Analysen, den Namen und die Kontaktadresse der Instanz sowie die Veröffentlichung der Modellkonfiguration. Die Installationsanleitung fragt, ob das erlaubt sein soll, und die Desktop-App schaltet es für die Instanz ein, die sie auf deinem Computer installiert. Nur die Datei schaltet es ein oder aus; minddy Cloud bietet es nie an. Die Schlüssel der Instanz-KI sind keine Variablen der Instanz: Füge sie im Tab **KI** hinzu ([die Anbieter hinzufügen](#ai-providers)), ob dieser Abschnitt aktiv ist oder nicht.

![Variablen der Instanz im Tab Instanz mit der Quelle jeder Variablen, einem hier gesetzten, maskierten Resend-Schlüssel und den Administratoradressen aus der Datei.](/documentation/de/instance-administration-instance.webp)

Das Suchfeld über der Liste findet eine Variable über ihren Namen, ihre Bezeichnung oder ihre Beschreibung. Ein im Tab gespeicherter Wert ersetzt den der Datei, und **Entfernen** bringt den Wert der Datei zurück. Jede Variable zeigt, woher ihr Wert stammt; Geheimnisse zeigen nur ihre letzten Zeichen. Die meisten Änderungen gelten innerhalb einer Minute; der Tab nennt die, die erst nach einem Neustart der Instanz gelten, und ein Hinweis über der Liste bietet dann **Neu starten** an, oder den Befehl für den Server. Datenbankzugang, Verschlüsselungsschlüssel, die App-Adresse und beim Build festgelegte Werte lassen sich nur in der Datei setzen, ein falscher Wert im Tab sperrt dich also nie aus: Entferne ihn oder setze `MINDDY_CONFIG_OVERRIDES=0` in der Datei, um zu ihren Werten zurückzukehren.

Beim Speichern eines Geheimnisses oder der Administratoradressen wirst du nach deinem Zwei-Faktor-Code gefragt, wenn du ihn in den letzten Minuten nicht eingegeben hast, und du kannst deine eigene Adresse nicht entfernen. Auf der lokalen Instanz der Desktop-App meldet die App ein Konto ohne Zwei-Faktor-Authentifizierung stattdessen selbst erneut an. Jede Änderung erscheint im Posteingang der anderen Administratoren, auch derjenigen mit Administratorrolle, und per E-Mail bei allen Administratoren, dich eingeschlossen, wenn die Instanz E-Mails versendet. Ein unveränderter Wert wird nicht erneut gespeichert. Jede Variable behält ihre letzten Versionen mit Autor und Zeitpunkt; **Wiederherstellen** setzt eine davon wieder ein. Die Werte liegen in der Datenbank, verschlüsselt, wenn die Verschlüsselung des Arbeitsbereichs aktiv ist.

## KI-Entscheidungsmodell wählen {#decision-model}

Unter **KI**, **Entscheidungen** legt **Entscheidungsmodell** das eine Entscheidungsmodell fest, das jede KI-Entscheidung der Instanz beantwortet: Smart Assign, Beziehungsentscheidungen, Ereignisprüfung und die Prüfung von Feedback. Smart Fill überspringt es und fragt direkt das Sprachmodell: Bei der Wahl der Kategorien war das Entscheidungsmodell bei den meisten Tickets unsicher, sodass die vorherige Anfrage vor allem einen Aufruf und Wartezeit kostete. Es gibt keine Wahl je Projekt oder Funktion; ein Mitglied kann in seinen KI-Einstellungen ein anderes Entscheidungsmodell für seinen eigenen OpenRouter-Schlüssel wählen. Die Auswahl listet nur OpenRouter-Modelle, die die Entscheidungsfähigkeit veröffentlichen; Chat-, Embedding- und Transkriptionsmodelle erscheinen nie. Beim Speichern wird der Kandidat mit einer typischen Entscheidung testweise aufgerufen. Ein Modell, das kein Entscheidungsmodell ist, die Anfrage ablehnt, eine ungültige Antwort liefert oder länger als 5 Sekunden braucht, wird abgelehnt, und das aktuelle Modell bleibt in Betrieb. Lässt sich der Katalog nicht laden, wird jede Änderung abgelehnt. Selbst gehostete Instanzen, deren Instanz-KI keinen OpenRouter-Anbieter hat, haben keinen Entscheidungskatalog und behalten den Standard, Jev.

**Sprachmodell für Entscheidungen verwenden** auf derselben Karte schickt stattdessen jede Entscheidung an das Sprachmodell für **Einfache Aufgaben** und blendet **Entscheidungsmodell** aus. Das ist der Standard jedes Mitglieds, das in seinen [KI-Einstellungen](/docs/ai-settings-and-usage#ai-keys-and-models) etwas anderes wählen kann. Schalte es ein, wenn deiner Instanz kein Entscheidungsmodell zur Verfügung steht, etwa einer selbst gehosteten Instanz ohne Instanz-KI, deren Mitglieder eigene Schlüssel nutzen.

Neue Entscheidungen nutzen das gespeicherte Modell nach etwa einer Minute auf jedem Serverprozess. Scheitert das Modell oder antwortet es unter der Konfidenzschwelle, fällt die Entscheidung auf das Sprachmodell zurück. Die Schwelle wurde auf Jev kalibriert, und andere Entscheidungsmodelle verteilen ihre Konfidenz anders: Prüfe nach einem Wechsel die Übereinstimmung je Modell in der Datenbankansicht `ai_decision_evaluations_weekly`. Nutzungszeilen vermerken das Modell, das geantwortet hat.

## Beziehungen von Smart Fill konfigurieren {#smart-fill-relations}

Nachdem ein Ticket gespeichert ist, kann Smart Fill es indexieren und mit verwandten Tickets verknüpfen. **Embedding-Modell** unter **KI**, **Embeddings** wandelt Titel und Beschreibung von Tickets sowie Feedback in Vektoren um. Standard ist `openai/text-embedding-3-small`. Ein Wechsel startet eine neue Indexversion: Alte und neue Vektoren werden nie verglichen. Der stündliche Job `/api/cron/issue-index` indexiert dann vorhandene Tickets, 100 pro Lauf, und rechnet sie beim Eigentümer jedes Projekts ab; er erstellt nie Beziehungen. Dasselbe Modell wandelt jede Anfrage der Suche nach Bedeutung in einen Vektor um, mit den KI-Anbietereinstellungen des suchenden Mitglieds, und Anfragen werden nur mit Vektoren der aktuellen Indexversion verglichen. Bis ein Ticket neu indexiert ist, finden die Suche nach verwandten Tickets und die Suche nach Bedeutung es nur über seine Wörter. Derselbe Job verschlüsselt im Klartext gespeicherte Vektoren, sobald ihr Projekt verschlüsselt. Beziehungsentscheidungen nutzen das [Entscheidungsmodell](#decision-model) und fallen auf das Sprachmodell zurück, wenn es scheitert oder unsicher ist.

Embedding- und Transkriptionsfelder lehnen beim Speichern ein Modell der falschen Familie ab, etwa ein Chat-Modell in einem Embedding-Feld, und das aktuelle Modell bleibt in Gebrauch. Diese Prüfung braucht den Plattformkatalog: Lässt er sich nicht laden, etwa auf einer selbst gehosteten Instanz ohne Instanz-KI, kann die Auswahl nicht geprüft werden und wird angenommen. Für Mitglieder, die Automatisierungen mit ihrem eigenen Schlüssel ausführen, enthalten die Standardwerte pro Anbieter `issue_embedding_model`: `text-embedding-3-small` für OpenAI und `gemini-embedding-001` für Google.

## Betreiberpflichten erfüllen {#responsibilities}

Du verantwortest weiterhin minimale Administratorrechte, MFA-Wiederherstellung, Hostgeheimnisse, Sicherungen, Aufbewahrung, Vorfälle und Anbieterkosten. Die Konsole ersetzt weder Datenbank-/Storage-Restore noch SMTP-Test. Prüfe bei verweigertem Zugang bestätigte Adresse, Allowlist, MFA und aktive Sitzung vor Änderungen. Widerrufene oder gesperrte Sitzungen behalten Rechte nicht wegen noch gültigem JWT. Screenshots dürfen keine privaten Daten anderer Nutzer, Sicherheitsfaktoren oder Finanzdetails enthalten.
