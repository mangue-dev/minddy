---
{
  "id": "authentication-and-email",
  "locale": "de",
  "title": "Authentifizierung und E-Mail",
  "shareHighlights": [
    {
      "text": "Authentifizierung",
      "tone": "sage",
      "icon": "lock"
    },
    {
      "text": "E-Mail",
      "tone": "sky",
      "icon": "mail"
    }
  ],
  "summary": "Richte die Auth-Origins einer selbst gehosteten minddy-Instanz ein, ergänze SMTP für Bestätigungs- und Wiederherstellungs-E-Mails oder betreib sie ohne Auth-E-Mails, und teste Registrierung und Anmeldung.",
  "topic": "Instanz betreiben",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 7,
  "sourceRevision": 7,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-11",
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
      "docs/self-hosting-auth.md",
      "supabase/email-templates/confirm-signup.html",
      "supabase/email-templates/reset-password.html",
      "lib/self-hosting-email-templates.ts",
      "lib/capabilities.ts",
      "app/api/auth/signup/route.ts",
      "lib/server/address-trust.ts",
      "app/api/account/verify-address/route.ts",
      "app/api/admin/users/recovery-link/route.ts"
    ]
  },
  "review": {
    "revision": 7,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-855: #without-mail added for an instance without Auth mail, source audit against lib/capabilities.ts, app/api/auth/signup/route.ts, app/api/admin/users/recovery-link/route.ts, components/auth/forgot-password-form.tsx, components/admin/admin-accounts-dashboard.tsx, lib/server/address-trust.ts, components/settings/address-verification-notice.tsx, scripts/self-hosting-doctor.mjs and messages/*.json; quoted labels checked against the catalogs; no browser walkthrough of the procedures; no figure shows this flow, existing figures kept); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-855 #without-mail translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "self-hosted-diagnostics"
  ],
  "aliases": [],
  "tags": [
    "Kontomails, MFA und Wiederherstellung konfigurieren"
  ],
  "figures": [
    {
      "id": "authentication-and-email-flow",
      "kind": "diagram",
      "src": "/documentation/de/authentication-and-email-flow.svg",
      "alt": "Diagramm: Auth-Origin und Weiterleitungen. Eigenes SMTP und versionierte Vorlagen. Bestätigung und Passwortanmeldung. TOTP, Wiederherstellung, alte Passwortprüfung.",
      "caption": "Lies die Schritte in dieser Reihenfolge. Auth-Origin und Weiterleitungen. Eigenes SMTP und versionierte Vorlagen. Bestätigung und Passwortanmeldung. TOTP, Wiederherstellung, alte Passwortprüfung.",
      "revision": 7,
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
            "title": "Auth-Origin und Weiterleitungen"
          },
          {
            "title": "Eigenes SMTP und versionierte Vorlagen"
          },
          {
            "title": "Bestätigung und Passwortanmeldung"
          },
          {
            "title": "TOTP, Wiederherstellung, alte Passwortprüfung"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "authentication-and-email-flow"
  ]
}
---

## Kontomails, MFA und Wiederherstellung konfigurieren {#authentication-and-email}

Auth-E-Mails gehören zu Supabase/GoTrue. Resend-Anwendungsbenachrichtigungen konfigurieren weder Bestätigung noch Passwortwiederherstellung. Behalte bei full das minddy-Overlay in jedem Compose-Aufruf. Setze `SITE_URL`, `API_EXTERNAL_URL`, `SUPABASE_PUBLIC_URL` und `ADDITIONAL_REDIRECT_URLS` auf deine Origins. Konfiguriere `SMTP_ADMIN_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` und `SMTP_SENDER_NAME` mit deinem Anbieter. Das Overlay setzt auch die Sitzungsgrenzen: `GOTRUE_SESSIONS_TIMEBOX` ist `8760h` (ein Jahr) und `GOTRUE_SESSIONS_INACTIVITY_TIMEOUT` ist `720h` (30 Tage). Lass Bestätigung eingeschaltet und starte Auth im installierten Compose-Kontext neu.


Definiere vor den folgenden `compose`-Befehlen die Funktion für das installierte full-Profil aus [dem Referenzkontext für Compose](/de/dokumentation/backups-and-restoration#context).

```bash
compose up -d --wait auth
```


![Diagramm: Auth-Origin und Weiterleitungen. Eigenes SMTP und versionierte Vorlagen. Bestätigung und Passwortanmeldung. TOTP, Wiederherstellung, alte Passwortprüfung.](/documentation/de/authentication-and-email-flow.svg)

## Ohne Auth-E-Mails betreiben {#without-mail}

SMTP ist optional. Ohne SMTP läuft minddy ohne Auth-E-Mails: Die Registrierung legt das Konto sofort an, ohne Bestätigungs-E-Mail, und **Passwort vergessen?** verweist an einen Administrator. Der Administrator öffnet das Konto im Tab **Konten** des Admin-Dashboards, wählt **Link erstellen** neben **Link zum Zurücksetzen des Passworts** und schickt der Person diesen einmal gültigen Link. Einladungen funktionieren weiterhin: Wer ein Konto hat, findet sie im **Posteingang**, und der **Einladungslink** des Projekts holt alle anderen dazu. Codes für das öffentliche Feedback-Board brauchen Anwendungs-E-Mails; ein Board mit Single Sign-on funktioniert ohne sie.

minddy schaltet Auth-E-Mails für minddy Cloud ein und für ein Full-Profil, dessen `SMTP_HOST` einen echten Anbieter nennt statt des Upstream-Platzhalters `supabase-mail`. Setz `MINDDY_AUTH_EMAIL=1`, sobald Supabase Auth in einem anderen Aufbau E-Mails verschickt, etwa bei verwaltetem Supabase mit eigenem SMTP, oder `MINDDY_AUTH_EMAIL=0`, um sie ausgeschaltet zu lassen. Der Doctor meldet den sich ergebenden Modus. Solange die Instanz gar keine E-Mails verschickt, prüft niemand, ob eine Adresse der Person gehört, die sie eingegeben hat: `ADMIN_EMAILS` und Einladungen an eine Adresse gehen an die Person, die dieses Konto zuerst anlegt. Leg das Administratorkonto direkt nach der Installation an und nutze für neue Personen lieber den Einladungslink. Sobald die Instanz Auth-E-Mails oder App-E-Mails hat, bekommt ein ohne Bestätigung angelegtes Konto beides erst, wenn die Person die Adresse mit **E-Mail senden** unter der Adresse in ihrem Profil bestätigt.

## Managed Supabase konfigurieren {#managed}

Setze in Authentication deines eigenen Projekts Site URL und genau `<app-origin>/auth/callback` als Weiterleitung. Konfiguriere eigenes SMTP und beide versionierten Bestätigungs-/Wiederherstellungsvorlagen. Bestätigung verwendet `token_hash` und `type=signup`. Verlange mindestens acht Zeichen mit Kleinbuchstaben, Großbuchstaben und Ziffern und aktiviere TOTP-Einrichtung und -Prüfung. Aktiviere kompromittierte Passwortprüfung, soweit unterstützt, und dokumentiere Anbietergrenzen. Das full-Overlay verweigert bei Prüfungsfehlern den Zugriff und benötigt ausgehenden Zugang zu `api.pwnedpasswords.com`. Setze die maximale Sitzungsdauer auf 8760 Stunden (ein Jahr) und das Inaktivitäts-Timeout auf 720 Stunden (30 Tage). Die Datenbank weist Sitzungen jenseits genau dieser Grenzen ab; eine deaktivierte oder längere Auth-Grenze erneuert daher weiter Sitzungen, die anschließend jede API ablehnt. Erfasse Sitzungsdauer, Refresh-Token-Rotation, Widerruf und Auth-Ratenlimits; SQL-Bootstrap setzt diese Plattformwerte nicht.

## Ergebnis überprüfen {#verify}

Verwende eine kontrollierte Wegwerfadresse. Prüfe Zustellung, Öffnung auf dieser Instanz und erforderliche Bestätigungsgeste. Richte TOTP in der Kontosicherheit ein und verwahre Wiederherstellungscodes außerhalb des Browsers. Melde dich ab und mit Passwort plus TOTP erneut an. Fordere Passwortwiederherstellung an und prüfe, dass das alte Passwort danach scheitert. Prüfe Administratorzugriff für `ADMIN_EMAILS` erst nach MFA. Erfasse Versionen, Datum und bereinigte Ergebnisse. Containerzustand belegt weder Zustellung noch Kontosicherheit. Keine E-Mail-Tokens, Passwörter, Sitzungen, TOTP-Geheimnisse oder Wiederherstellungscodes gehören ins Protokoll.
