---
{
  "id": "accounts",
  "locale": "de",
  "title": "Konten",
  "shareHighlights": [
    {
      "text": "Konten",
      "tone": "lavender",
      "icon": "user"
    }
  ],
  "summary": "Erstelle dein minddy-Konto, schütze es mit Zwei-Faktor-Authentifizierung, stelle den Zugriff wieder her, ändere deine Einstellungen und prüfe die Folgen einer Löschung.",
  "topic": "Erste Schritte",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S02",
    "A02",
    "S03",
    "A01",
    "A09"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 36,
  "sourceRevision": 35,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop",
      "components/home/home-newcomer.tsx",
      "lib/onboarding.ts"
    ],
    "evidence": [
      "app/(auth)/signup/page.tsx",
      "components/auth/auth-entry.tsx",
      "components/auth/auth-chrome.tsx",
      "components/auth/server-badge.tsx",
      "lib/auth-entry.ts",
      "app/api/auth/lookup/route.ts",
      "components/first-run/first-run-gate.tsx",
      "components/first-run/profile-setup-screen.tsx",
      "components/first-run/onboarding-screen.tsx",
      "lib/first-run.ts",
      "lib/acquisition-survey.ts",
      "lib/password-policy.ts",
      "app/(auth)/login/page.tsx",
      "app/auth/confirm/page.tsx",
      "components/settings/account-security-section.tsx",
      "app/api/account/mfa/route.ts",
      "app/api/account/mfa/recovery-codes/route.ts",
      "app/api/account/mfa/recover/route.ts",
      "lib/server/mfa.ts",
      "app/(auth)/reset-password/page.tsx",
      "docs/self-hosting-auth.md",
      "content/knowledge/settings-and-data.md",
      "components/settings/account-profile-section.tsx",
      "components/settings/account-preferences-section.tsx",
      "app/api/me/avatar/route.ts",
      "lib/server/avatar-seeds.ts",
      "components/settings/account-analytics-section.tsx",
      "components/settings/account-data-section.tsx",
      "app/api/account/deletion-preview/route.ts",
      "app/api/account/route.ts",
      "lib/server/apple-sign-in.ts",
      "supabase/migrations/20270109200046_list_auth_sessions.sql",
      "supabase/migrations/20270109200047_revoke_auth_session.sql",
      "lib/theme-presets.ts",
      "components/theme-account-sync.tsx",
      "app/theme-presets.css",
      "components/settings/account-settings-page.tsx",
      "components/settings/account-desktop-section.tsx",
      "components/settings/account-issues-section.tsx",
      "components/settings/account-hidden-projects-section.tsx",
      "lib/settings-sections.ts",
      "components/app-sidebar.tsx",
      "components/mobile-account.tsx",
      "lib/keyboard/shortcuts.ts",
      "desktop/src/local-installer.ts",
      "desktop/src/local-account.ts",
      "lib/week-start.ts",
      "components/settings/account-numo-section.tsx",
      "lib/use-onboarding.ts",
      "lib/onboarding.ts",
      "components/settings/account-mobile-section.tsx",
      "lib/feature-tutorials.ts",
      "components/tutorials/feature-tutorial.tsx",
      "lib/use-ai-availability.ts",
      "lib/runtime-config.ts"
    ]
  },
  "review": {
    "revision": 36,
    "fact": "agent:claude-code (MIN-1282: after a reset, minddy offers to disconnect the computers, connected apps and API keys that keep their access, and a row of the Sessions group does the same; checked against components/auth/reset-password-form.tsx, components/settings/account-access-row.tsx, lib/server/account-access.ts and their tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: the message-send shortcut is no longer a setting and its passage is gone; checked against components/settings/account-preferences-section.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: Home offers the first steps after the tour is skipped; checked against components/home/home-newcomer.tsx; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/tutorials/registry.tsx and messages/de.json); agent:claude-code (relative date filters: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1102 accent palettes now also recolor the accent-tinted highlights, and no lavender remains under another accent: `--brand` follows `--primary`, checked against app/tokens.css, app/theme-presets.css and lib/theme-presets.test.ts; not walked through in a browser per palette; no figure shows an accent palette, existing figures kept); agent:claude-code (MIN-1093 the acquisition answer is also kept with the account whatever the cookie choice, checked against components/first-run/profile-setup-screen.tsx, lib/acquisition-survey.ts and its tests; not exercised in a signed-in browser session; no figure shows the question, existing figures kept); agent:claude-code (MIN-1077 the theme, palettes and transparency now follow the account when an open app or tab comes back to the foreground, checked against components/theme-account-sync.tsx, lib/account-appearance-sync.ts, lib/use-account-theme.ts and their tests: the session is refreshed at most once a minute on return, and a change made on another device is applied unless this device has its own appearance write in flight; not exercised on a device; no figure affected, existing figures kept); agent:claude-code (MIN-1056 acquisition question on the first-run profile page, checked against components/first-run/profile-setup-screen.tsx, lib/acquisition-survey.ts and its tests: shown once, only on minddy.app, www.minddy.app and preview.minddy.app, answer sent as PostHog person properties after analytics consent; label checked against messages/de.json; not exercised in a signed-in browser session; no figure shows the question, existing figures kept); agent:claude-code (MIN-1034 feature tutorials: the Tutorials card of Preferences and its Show again button, checked against components/settings/account-preferences-section.tsx, components/tutorials/feature-tutorial.tsx, lib/feature-tutorials.ts and messages/*.json; the tutorials and the button were exercised in a browser on a local candidate against the preview database; no figure shows the card, existing figures kept); agent:claude-code (MIN-1020: Add to password manager next to the enrollment QR code, shown on Apple and Android devices; checked against components/settings/account-security-section.tsx, lib/mfa.ts and messages/*.json; not walked through on a device; no figure recaptured, the figure shows the card before enrollment); agent:claude-code (MIN-973: Self-host minddy in the iOS app and the Mobile app card of Preferences; checked against components/auth/auth-chrome.tsx and components/settings/account-mobile-section.tsx; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 4 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:/root (MIN-765 desktop preview channel removal: source review of components/settings/account-desktop-section.tsx and desktop/src/menu.ts; the Desktop app card no longer lists a preview channel; unchanged evidence retained; no browser walkthrough, no new captures); agent:claude-code (MIN-762 UI label and terminology correction: de labels aligned on the corrected catalog and the Ticket term; no behavior change, no new captures); agent:claude-code (MIN-762 recapture of account-security-workflow, profile-and-preferences-workflow, profile-and-preferences-preferences-workflow, privacy-and-account-deletion-workflow on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the account-access section now states that a local instance installed by the desktop app has no signup; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (MIN-881 first day of the week: source review of lib/week-start.ts, components/settings/account-preferences-section.tsx, components/calendar.tsx, lib/routine-schedule.ts, lib/routine-week-order.ts, components/stats/activity-heatmap.tsx and lib/mention-date.ts; new preferences paragraph; localized mention example checked against the parser; no browser walkthrough, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 4 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-954 settings split: account settings paths moved from the former AI & Numo tab to the Numo, AI and MCP tabs, checked against components/settings/account-settings-page.tsx, components/settings/account-numo-section.tsx and messages/*.json; no browser walkthrough; existing figures kept, not recaptured); agent:claude-code (MIN-907 single sign-in and sign-up screen, first-run profile page and phone getting-started tour: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx, lib/auth-entry.ts, app/api/auth/lookup/route.ts, components/first-run/first-run-gate.tsx, components/first-run/profile-setup-screen.tsx, components/first-run/onboarding-screen.tsx, lib/first-run.ts and messages/*.json; no browser walkthrough; existing figures do not show these screens and were kept); agent:claude-code (MIN-907 tour follow-up: skip confirmation, final screen with confetti, Home after the tour and the issue step completed on creation, checked against components/first-run/onboarding-screen.tsx, lib/use-onboarding.ts and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-907 four-step tour: the cycles step left the getting-started steps (lib/onboarding.ts ONBOARDING_STEPS, components/sidebar-onboarding.tsx); the phone tour's Back and Skip row, Back from the first step returning to the profile page, and the skip confirmation checked against components/first-run/onboarding-screen.tsx and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-964 tour on every platform: the full-screen getting-started steps now also run on a computer, their actions open dialogs, the issue step offers the CSV import to a project owner on a computer, and the sidebar checklist is gone; checked against components/first-run/first-run-gate.tsx, components/first-run/onboarding-screen.tsx, components/app-sidebar.tsx and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-851: the Discover Numo step is left out for an account without AI, checked against lib/onboarding.ts and lib/use-onboarding.ts; not checked in the running app; no figure recaptured); agent:claude-code (MIN-849: an instance other than minddy Cloud names its server on the address and password steps of the sign-in screen, checked against components/auth/server-badge.tsx, components/auth/auth-entry.tsx, lib/runtime-config.ts and messages/*.json; not walked through in a browser; no figure shows a self-hosted sign-in screen, existing figures kept); agent:claude-code (MIN-1164: two-factor authentication is not offered on the desktop app's local instance, and an earlier enrollment of its managed account is turned off at the app's next sign-in; checked against components/settings/account-security-section.tsx, app/api/account/mfa/route.ts, lib/runtime-config.ts, desktop/src/local-account.ts and their tests; not walked through on a local instance; no figure affected, existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1188: a project created from the getting-started tour opens the issue creation dialog on it, except when a CSV file was chosen for import, checked against components/first-run/onboarding-screen.tsx, components/create-project-wizard.tsx, lib/onboarding.ts and lib/project-created.ts; not walked through in a browser; no figure shows the tour, existing figures kept; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1282 passages written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1333 removal edit; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de relative date filter passage, translated from the English revision in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1105 passages translated from en with catalog UI labels from messages/de.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (de MIN-1102 accent palette sentence, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1093 sentence on keeping the acquisition answer with the account, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1077 sentence on applying the appearance on return to the foreground, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1056 sentence on the acquisition question, translated from the English revision with the catalog label, the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1034 feature tutorials sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1020 Add to password manager sentence, with the catalog UI label, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-973 iOS app sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:/root (de MIN-765 removal edit; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (de MIN-762 terminology edit; self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-881 first-day-of-week paragraph with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-954 settings paths with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 account-access section rewritten for the single sign-in and sign-up screen and the first-run screens, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 tour follow-up tour passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 four-step tour passage with Back and Skip, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-964 changed passages on the tour on every platform, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-851 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-849 sentence translated from the English revision with the catalog UI label, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1164 two-factor passage for the local instance translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1188 sentence on the issue dialog opening after the tour's project, with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "choose-an-instance",
    "projects",
    "authentication-and-email",
    "applications",
    "automation-settings",
    "transfer-between-instances"
  ],
  "aliases": [
    "account-access",
    "account-security",
    "account-recovery",
    "profile-and-preferences",
    "settings-and-data",
    "privacy-and-account-deletion"
  ],
  "tags": [
    "Ein Konto erstellen und anmelden",
    "Das Konto mit einem zweiten Faktor schützen",
    "Den Kontozugriff wiederherstellen",
    "Profil und Oberflächenpräferenzen ändern",
    "Analyse steuern und Konto sorgfältig löschen"
  ],
  "figures": [
    {
      "id": "account-security-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/account-security-workflow.webp",
      "alt": "Karte zur Zwei-Faktor-Authentifizierung mit Aktivieren-Schaltfläche.",
      "caption": "Beginne hier, bestätige anschließend den Authenticator und bewahre die Wiederherstellungscodes sicher auf.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        225
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "profile-and-preferences-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/profile-and-preferences-workflow.webp",
      "alt": "Profilkopf mit Avatar und Bearbeitungssymbol, Name und schreibgeschützter E-Mail-Adresse.",
      "caption": "Wähle den Avatar, um einen zu erzeugen oder hochzuladen, oder den Namen, um ihn zu ändern; die E-Mail-Adresse bleibt schreibgeschützt.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        256
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "profile-and-preferences-preferences-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/profile-and-preferences-preferences-workflow.webp",
      "alt": "Sprachauswahl, die Design-Karten Hell, Dunkel und System, Palettenauswahl für hellen und dunklen Modus und Transparenzschalter.",
      "caption": "Die Kontosprache und die Sprache der öffentlichen Website werden getrennt eingestellt.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        627
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "privacy-and-account-deletion-workflow",
      "kind": "screenshot",
      "src": "/documentation/de/privacy-and-account-deletion-workflow.webp",
      "alt": "Löschvorschau mit eigenen Projekten, Tickets und Mitgliedern, die Zugriff verlieren.",
      "caption": "Lies die Vorschau und exportiere gewünschte Daten, bevor du die Löschbestätigung öffnest.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        249
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "account-security-workflow",
    "profile-and-preferences-workflow",
    "profile-and-preferences-preferences-workflow",
    "privacy-and-account-deletion-workflow"
  ]
}
---

Ein Konto gehört zu der Instanz, auf der du dich registriert hast. Hier verwaltest du Anmeldung, Zwei-Faktor-Authentifizierung, Wiederherstellung und persönliche Einstellungen. Prüfe vor einer Kontolöschung den Datenexport und die Folgen für deine Projekte.

## Ein Konto erstellen und anmelden {#account-access}

Öffne den Anmeldebildschirm der Instanz, die du nutzen möchtest. **Anmelden oder registrieren** ist ein einziger Bildschirm für beides, unter `/login` wie unter `/signup`. Cloud und eine andere selbst gehostete Instanz haben getrennte Konten. Verfügbare Anmeldedienste und die Möglichkeit zur Registrierung hängen von der Authentifizierungskonfiguration der Instanz ab. Eine lokale Instanz, die die Desktop-App installiert hat, hat keine Registrierung: Die App erstellt dein Konto und meldet dich an. Siehe [Lokale Instanzen](/de/dokumentation/install-locally#install-locally).

Der Bildschirm beginnt mit deiner E-Mail-Adresse und **Weiter**. Unter **oder** stehen die Anmeldedienste, die die Instanz anbietet, in dieser Reihenfolge: Apple, Google und GitHub. In der Desktop-App und der [iOS-App](/de/dokumentation/applications#ios-app) folgt **minddy selbst hosten**. Auf einer anderen Instanz als minddy Cloud nennen dieser Schritt und die Passwortschritte auch ihren Server, zum Beispiel **Verbunden mit minddy.example.com**. Nach **Weiter** prüft minddy, was zu der Adresse gehört, und zeigt einen dieser Schritte an. **Ändern** neben der Adresse führt zu ihr zurück.

- **Gib dein Passwort ein**: Zur Adresse gehört ein Konto mit Passwort. Gib es ein und wähle **Anmelden**. **Passwort vergessen?** startet die [Passwortwiederherstellung](#account-recovery).
- **Wähle ein Passwort**: Zur Adresse gehört noch kein Konto. Gib mindestens acht Zeichen mit einem Kleinbuchstaben (a–z), einem Großbuchstaben (A–Z) und einer Ziffer ein; die Anforderungen werden beim Tippen geprüft. Wähle **Mein Konto erstellen**. Dieser Schritt fragt weder nach Namen noch nach Bild oder Passwortbestätigung.
- **Dieses Konto hat kein Passwort**: Das Konto wurde über einen Anmeldedienst erstellt. Melde dich mit demselben Dienst an oder wähle **Passwort festlegen**, das die Passwortwiederherstellung für diese Adresse öffnet.
- **Registrierungen sind hier geschlossen**: Die Vorschauinstanz von minddy erstellt keine Konten. Ihre Schaltfläche führt zur Registrierung auf minddy.app.

Ist eine E-Mail-Bestätigung erforderlich, folgt auf die Kontoerstellung **Sieh in deinem Posteingang nach**. Öffne die Nachricht dieser Instanz. Folge ihrem Link und betätige die Bestätigungsschaltfläche auf der Seite. Das Öffnen des Links allein bestätigt das Konto nicht und verbraucht das E-Mail-Token nicht. Kehre danach zur vorgesehenen Anwendung zurück und melde dich an. Zu viele Adressprüfungen in kurzer Zeit werden eine Weile abgelehnt: Warte, bevor du es erneut versuchst.

Nach der ersten Anmeldung öffnet sich ein neues Konto vor der App auf **Wie sollen wir dich nennen?**. Wähle **Bild hochladen** oder **Neuer Lorelei-Avatar** für dein Bild und gib deinen Benutzernamen ein; ein Name, den ein Anmeldedienst geliefert hat, ist bereits eingetragen. Wähle **Weiter**. Diese Seite erscheint einmal, auf allen Plattformen; Konten, die vor ihr erstellt wurden, sehen sie nie. Beides kannst du später in deinem [Profil](#profile-and-preferences) ändern. Auf minddy Cloud fragt die Seite außerdem **Wie hast du von minddy erfahren? (optional)**; wähle eine Antwort oder lass das Feld leer. Selbst gehostete Instanzen stellen diese Frage nie. Deine Antwort wird mit deinem Konto gespeichert; an die Nutzungsmessung von minddy geht sie nur, wenn du Analyse-Cookies akzeptierst.

Ein neues Konto durchläuft danach die ersten Schritte, auf dem Smartphone wie am Computer, einen pro Seite, mit Fortschrittspunkten: **Projekt erstellen oder beitreten**, **Erstes Ticket hinzufügen**, **Jemanden einladen**, **Numo entdecken** und **Coding-Agent verbinden**. Die Schaltfläche jedes Schritts öffnet über der Seite denselben Dialog wie in der App: Projekt- oder Ticketerstellung, die Mitgliederverwaltung des Projekts, Numo oder die Agent-Verbindung. Erstellst du in den ersten Schritten ein Projekt, öffnet sich sofort der Dialog zur Ticketerstellung in diesem Projekt, außer du hast eine CSV-Datei zum Importieren gewählt; schließt du ihn, bleibst du bei **Erstes Ticket hinzufügen**. Warten Einladungen auf dich, listet der erste Schritt jedes Projekt mit einer eigenen Schaltfläche auf, die den Projektnamen und **beitreten** trägt, und **Projekt erstellen** folgt danach. Am Computer bietet der Ticket-Schritt dem Eigentümer eines Projekts außerdem **Tickets importieren** an. Der Ticket-Schritt ist erledigt, sobald du selbst ein Ticket erstellst, auch wenn Smart Fill es noch ausfüllt; die Tickets, die schon in einem Projekt stehen, dem du beigetreten bist, zählen nicht. **Jemanden einladen** öffnet die Mitglieder des Projekts, das du erstellt hast oder dem du beigetreten bist: Der Schritt ist erledigt, sobald du eine Einladung sendest oder den Einladungslink kopierst oder wenn du **Vorerst niemanden** wählst. Wer in jedem seiner Projekte Leser ist, überspringt die Schritte für Ticket, Einladung und Agent, denn sie verlangen die Rolle eines Mitglieds. Ein Konto ohne [KI](/docs/ai-settings-and-usage#without-ai) überspringt **Numo entdecken**. Unter den Schaltflächen des Schritts zeigt **Zurück** den vorherigen Schritt wieder an; im ersten Schritt führt es zurück zu **Wie sollen wir dich nennen?**, wo **Weiter** dich wieder zu den Schritten bringt. **Überspringen** geht zum nächsten Schritt. **Onboarding überspringen** fragt zuerst nach einer Bestätigung, weil diese Einführung nicht wiederkommt; die **Startseite** bietet dir deine [ersten Schritte](/docs/navigation#home) weiterhin an. Bestätige mit **Onboarding überspringen**. Nach dem letzten Schritt erscheint **Alles bereit.** mit einer kurzen Konfetti-Animation, und **Weiter** öffnet das Projekt, dem du während der Tour beigetreten bist oder das du erstellt hast, sonst dein neuestes Projekt; ohne Projekt führt es zur Startseite. Das Überspringen der Tour führt an dieselbe Stelle. Ein Konto, das die bisherigen Schritte schon abgeschlossen hatte, bekommt den neuen Schritt **Jemanden einladen** nicht gezeigt.

Ein neu angemeldetes Konto kann ein eigenes Projekt erstellen oder eine Projekteinladung annehmen. Die Kenntnis einer Projekt-URL verleiht keine Mitgliedschaft.


### Abmelden und fehlende E-Mails prüfen {#session-and-mail}

Öffne das Kontomenü, wähle die Abmeldung und bestätige sie. In der Desktop-App ist das Schließen eines Tabs oder Fensters nicht mit einer Abmeldung gleichzusetzen. Verwende das Kontomenü, wenn du die Sitzung beenden möchtest.

Eine Sitzung bleibt angemeldet, solange du minddy nutzt, höchstens ein Jahr, und endet nach 30 Tagen ohne Nutzung. Endet sie oder wird sie auf einem anderen Gerät beendet, kehrt minddy mit dem Hinweis, dass deine Sitzung abgelaufen ist, zur Anmeldung zurück. Melde dich erneut an, um dort weiterzumachen, wo du warst.

Die Gruppe **Sitzungen** im Tab **Sicherheit** der Kontoeinstellungen listet die Browser und Desktop-Apps auf, die bei deinem Konto angemeldet sind, markiert das Gerät, das du gerade nutzt, und zeigt, wann jedes andere zuletzt aktiv war. Um alle anderen Sitzungen zu beenden, etwa auf einem verlorenen Laptop oder einem gemeinsam genutzten Computer, wähle in der Zeile **Andere Geräte abmelden** die Option **Alle abmelden** und bestätige: Jeder andere Browser und jede Desktop-App, die bei deinem Konto angemeldet sind, kehren zur Anmeldung zurück. Um nur eine Sitzung zu beenden, wähle in ihrer Zeile **Abmelden** und bestätige; nur dieses Gerät kehrt zur Anmeldung zurück. In beiden Fällen bleibt das Gerät, das du gerade nutzt, angemeldet. Die Computer, die du hinzugefügt hast, deine verbundenen Apps und die API-Schlüssel der Projekte, die dir gehören, hängen nicht von einer Sitzung ab und behalten ihren Zugriff. Die Zeile **Computer, Apps und API-Schlüssel** zeigt, wie viele verbunden sind; wähle **Alles trennen** und bestätige, um alle auf einmal zu trennen. Um nur einen Zugriff zu trennen, entferne ihn dort, wo du ihn verwaltest: **Code** → **Computer**, **MCP** → **Verbundene Apps** oder die Integrationen des Projekts.

Kommt keine E-Mail an, prüfe Adresse, Spamordner und die Identität der Instanz. Bei Selbsthosting muss der Betreiber einen funktionierenden E-Mail-Versand für Auth eingerichtet haben; optionale Benachrichtigungs-E-Mails der Anwendung und die Auth-Bestätigung sind getrennte Funktionen. Eine abgelaufene Bestätigungsseite führt zurück zur Anmeldung, um einen neuen Link anzufordern. Leite Bestätigungs- oder Wiederherstellungslinks nicht zur Fehlerdiagnose weiter: Sie ermöglichen den Kontozugriff.


## Das Konto mit einem zweiten Faktor schützen {#account-security}

Öffne den Bereich Sicherheit in den Kontoeinstellungen und aktiviere die Zwei-Faktor-Authentifizierung. Der zweite Faktor gilt auch bei der Anmeldung über Google, GitHub oder Apple; die Anmeldung beim Anbieter ersetzt ihn nicht.

Die Instanz, die die Desktop-App auf deinem Computer installiert, bietet sie nicht an: Die App meldet dich dort selbst an, und die Administration verlangt keinen zweiten Faktor. Hast du sie mit einer früheren Version aktiviert, schaltet die App sie bei der nächsten Anmeldung ab.

1. Scanne den QR-Code mit einer TOTP-Authentifizierungsapp oder trage den angezeigten Einrichtungsschlüssel manuell ein. Nimm weder den QR-Code noch den Schlüssel in einen Screenshot auf. Auf einem Smartphone, Tablet oder Mac fügt **Zum Passwort-Manager hinzufügen** den Code ohne Scan zu Passwörter oder zu einer Authentifizierungsapp auf diesem Gerät hinzu.
2. Gib den aktuellen sechsstelligen Code ein und bestätige ihn. Ist er abgelaufen, versuche den nächsten. Warte nach zu vielen Versuchen, bevor du es erneut versuchst.
3. Bewahre die Wiederherstellungscodes geschützt und ohne dein Telefon erreichbar auf. Jeder Code funktioniert einmal, und die Liste wird nur einmal angezeigt. Bestätige vor dem Abschluss, dass du die Codes gespeichert hast.

Die Aktivierung aktualisiert die aktuelle Sitzung und versucht, andere Sitzungen abzumelden. Wird nach der Annahme des Codes eine erneute Anmeldung verlangt, melde dich wieder an und befolge die angezeigten Hinweise.

![Karte zur Zwei-Faktor-Authentifizierung mit Aktivieren-Schaltfläche.](/documentation/de/account-security-workflow.webp)

### Wiederherstellen und ändern {#recovery}

Verwende bei der Anmeldung einen gespeicherten Wiederherstellungscode, wenn dein Telefon nicht verfügbar ist. Dadurch wird die Zwei-Faktor-Authentifizierung deaktiviert, und alle übrigen Codes werden ungültig. Richte nach der Anmeldung deine Authentifizierungsapp erneut ein und speichere die neuen Wiederherstellungscodes. Dieser Ablauf verspricht keine Kontowiederherstellung durch menschlichen Support.

Wenn du die Wiederherstellungscodes ersetzt, wird die vorherige Liste ungültig. Sowohl das Ersetzen als auch das absichtliche Deaktivieren erfordert die serverseitigen Prüfungen einer kürzlich erfolgten Anmeldung. Lies die Bestätigung: Nach dem Deaktivieren wird der zusätzliche Faktor nicht mehr verlangt, auch nicht bei einer Anmeldung über Google, GitHub oder Apple.


## Den Kontozugriff wiederherstellen {#account-recovery}

Verwende auf der Anmeldeseite der richtigen Instanz die Passwortwiederherstellung und gib die E-Mail-Adresse deines Kontos ein. Öffne die Nachricht zum Zurücksetzen, folge ihrem Link und bestätige die Zurücksetzung. Gib auf der Rücksetzseite dein neues Passwort ein und sende es ab. Prüfe anschließend, ob du dich auf derselben Instanz anmelden kannst.

Das neue Passwort meldet alle anderen Browser und Desktop-Apps ab. Die unter **Code** → **Computer** hinzugefügten Computer, deine verbundenen Apps und die API-Schlüssel der Projekte, die dir gehören, behalten ihren Zugriff. Falls es welche gibt, nennt minddy ihre Anzahl und bietet an, sie zu trennen. Wähle **Alles trennen**, falls jemand anderes dein Konto benutzt haben könnte: Runner verschwinden aus der Liste der Computer, verbundene Apps verlieren den Zugriff, und die Integrationen deiner Projekte werden widerrufen. Was du noch nutzt, musst du danach neu hinzufügen, autorisieren oder erstellen. **Verbunden lassen** ändert nichts; du kannst sie später im Tab **Sicherheit** unter **Sitzungen** trennen.

Ein Rücksetzlink kann ablaufen oder keine aktive Sitzung mehr haben. Die Rücksetzseite zeigt diesen Zustand an und ermöglicht, einen weiteren Link anzufordern. Beginne mit einer neuen Nachricht, statt ein altes Lesezeichen erneut zu verwenden. Sende weder Link noch Cookies oder Passwort an den Support.


### MFA und weiterhin fehlender Zugriff {#mfa-recovery}

Ist die Zwei-Faktor-Authentifizierung aktiviert, hebt ein zurückgesetztes Passwort diese Anforderung nicht auf. Verwende deine Authentifizierungs-App. Ein bei der MFA-Einrichtung gespeicherter Wiederherstellungscode ist eine weitere Möglichkeit; seine Verwendung deaktiviert MFA. Behandle Wiederherstellungscodes als Geheimnisse und richte MFA nach dem wiederhergestellten Zugriff in den Sicherheitseinstellungen erneut ein.

Sind weder der zweite Faktor noch ein Wiederherstellungscode verfügbar, kontaktiere den Instanzbetreiber über dessen Supportkanal. Nenne die Instanzadresse und den angezeigten Fehler, ohne Authentifizierungstoken oder private Projektinhalte mitzuschicken. Bei fehlender Wiederherstellungs-E-Mail bitte den Betreiber, Auth-Weiterleitungs-URLs und SMTP-Versand zu prüfen. Erstelle kein zweites Konto in der Annahme, es würde Projekte oder Verbindungen des ursprünglichen Kontos übernehmen.

## Profil und Oberflächenpräferenzen ändern {#profile-and-preferences}

Wähle **Kontoeinstellungen** im Kontomenü, im mobilen Menü oder in der Befehlspalette, oder drücke Command+Komma unter macOS (Strg+Komma unter Windows/Linux): Die Kontoeinstellungen öffnen sich im Tab **Einstellungen**. Um direkt den Tab **Profil** zu öffnen, wähle deinen Namen oben im Kontomenü; du kannst **Profil** auch unter den Tabs der Kontoeinstellungen auswählen. Er zeigt deinen Avatar, deinen Namen und deine E-Mail-Adresse, gefolgt von deiner [persönlichen Statistik](/docs/personal-statistics). Wähle deinen Avatar und dann **Neuer Lorelei-Avatar** oder **Bild hochladen**; die Änderung gilt, sobald sie gelungen ist. Wähle deinen Namen, um ihn zu ändern: Am Computer wird er zu einem Feld, das Enter oder ein Klick daneben speichert und Escape verwirft; auf dem Telefon öffnet sich ein Bereich mit **Benutzername** und **Speichern**. Der Name darf nicht leer sein. Die E-Mail-Adresse ist schreibgeschützt. Warte auf das Ergebnis und prüfe den Avatar in einem Kommentar oder in der Mitgliederliste; derselbe Avatar gilt für alle Projekte und Gespräche. Folge bei abgewiesenen Dateien der Validierungsmeldung, statt sie wiederholt hochzuladen.

Das Quellbild darf höchstens 10 MiB groß sein. Der Server prüft lesbare Bilddaten, berücksichtigt die Orientierung und schneidet mittig auf einen WebP-Avatar mit 256 × 256 Pixeln zu.

![Profilkopf mit Avatar und Bearbeitungssymbol, Name und schreibgeschützter E-Mail-Adresse.](/documentation/de/profile-and-preferences-workflow.webp)

### Die Oberfläche einstellen {#preferences}

Wähle in den Präferenzen Sprache und Design und prüfe eine andere Seite. Die Kontosprache betrifft das angemeldete Produkt; die öffentliche Website besitzt eine eigene Sprachauswahl. Das Design wird im Konto geräteübergreifend gespeichert.

Das Design wählt den hellen, dunklen oder System-Modus. **Palette für hellen Modus** und **Palette für dunklen Modus** legen jeweils die Farben eines Modus fest. **Akzentfarben** behalten die Flächen von minddy und färben seinen Akzent um, die Schaltflächen, den Fokusring und die davon getönten Hervorhebungen, ohne verbleibendes Lavendel: minddy (Lavendel), Schwarz im hellen Modus oder Weiß im dunklen Modus, Blau, Grün, Orange und Rosé; **Vollständige Paletten** (Solarized, Catppuccin, Nord) färben alle Flächen um; **Hoher Kontrast** steht unter Barrierefreiheit. Die Palette des angezeigten Modus gilt sofort; die andere wird gespeichert und erscheint, sobald ihr Modus aktiv wird, auch wenn System einem Wechsel des Betriebssystems folgt. Hoher Kontrast verstärkt den Kontrast von Text und Rahmen, umrandet Felder, Menüs, Dialoge und Tabs, markiert die aktuelle Seite und das ausgewählte Element, zeigt den Tastaturfokus immer an und hält Menüs deckend. Schalte **Transparenz** aus, damit Menüs, Popover und die Befehlspalette deckend und ohne Unschärfe erscheinen. Paletten und Transparenz werden im Konto gespeichert; ein anderes Gerät übernimmt sie, zusammen mit dem Design, beim nächsten Laden einer Seite oder wenn es wieder in den Vordergrund kommt. In der Desktop-App unter macOS und Windows 11 lässt **Transparenz der Desktop-App** deinen Desktop verschwommen hinter Seitenleiste, Tabs und Fensterrändern durchscheinen, während der Inhalt deckend bleibt. Die Einstellung gilt nur für dieses Gerät und wirkt sofort. Mit einer Palette mit hohem Kontrast oder wenn die Systemeinstellung „Transparenz reduzieren“ oder hoher Kontrast aktiv ist, bleibt das Fenster deckend; der Schalter ist dann deaktiviert. Windows 10 und Linux behalten ein deckendes Fenster und zeigen den Schalter nicht.

**Erster Tag der Woche** legt fest, an welchem Tag deine Wochen beginnen. Der Kalender der Datumsauswahl, die Wochentage einer Routine und ihre Reihenfolge in Routinen, die Zeilen des Aktivitätsrasters in deinen Statistiken, Diese Woche in einem Datenbankfilter und eine Datumserwähnung wie `@Donnerstag in 2 Wochen` richten sich danach. **Standard der Sprache** übernimmt die Gewohnheit der Oberflächensprache: Sonntag auf Englisch und brasilianischem Portugiesisch, Montag in den anderen Sprachen. Wähle Montag, Sonntag oder Samstag, um ihn selbst festzulegen. Die Auswahl wird im Konto gespeichert. [Persönliche Zyklen](/docs/personal-cycle) behalten ihren eigenen Starttag.

Projekte, die du ausgeblendet hast, stehen in einem eigenen Tab **Ausgeblendete Projekte**, wo du sie wieder einblenden kannst. Der Tab **Einstellungen** enthält außerdem die Karte **Desktop-App**: Im Web führt sie zum Download der Desktop-App, in der Desktop-App zeigt sie den verbundenen Server und die App-Version. In der iOS-App tritt die Karte **Mobile App** an ihre Stelle, mit den Schaltern **Vibration** und **KI-Funktionen**; siehe [die iOS-App](/de/dokumentation/applications#ios-app-operation). Ticketpräferenzen gehören ebenfalls zum Konto und ändern keine Einstellungen anderer Mitglieder: Die automatische Zuweisung liegt im Tab **Tickets**, der Status von Tickets, die Numo erstellt, unter **Numo** → **Status für Tickets, die Numo erstellt**.

**Tutorials** enthält **Funktions-Tutorials**. Ein Tutorial öffnet sich, wenn du einer Funktion wie Smart Fill, der automatischen Zuweisung, dem Plan eines Tickets, der Verbindung zwischen Tickets und Branches, dem Einladen deines Teams über **Teilen** oder dem Erwähnen einer Person in einem Kommentar zum ersten Mal begegnest: eine kurze Animation, was die Funktion tut, und, wenn es etwas zu tun gibt, ein Button, der es erledigt. Jedes Tutorial öffnet sich einmal pro Konto, unabhängig vom Gerät. Wähle **Erneut anzeigen**, damit sich jedes noch einmal öffnet.

![Sprachauswahl, die Design-Karten Hell, Dunkel und System, Palettenauswahl für hellen und dunklen Modus und Transparenzschalter.](/documentation/de/profile-and-preferences-preferences-workflow.webp)

## Analyse steuern und Konto sorgfältig löschen {#privacy-and-account-deletion}

Wenn Analytics konfiguriert ist, zeigt der Tab **Datenschutz & Daten** der Kontoeinstellungen einen Zustimmungsschalter und einen Link zur Cookie-Richtlinie. Das Abschalten ändert die Zustimmung zur Messung auf diesem Gerät sofort und speichert die Auswahl im Konto. Eine bereits vorhandene lokale Entscheidung auf einem anderen Gerät kann dort weiterhin gelten. Ist kein Analytics-Dienst konfiguriert, fehlt der Bereich.

Die Zustimmung ist von den für den Kontobetrieb erforderlichen Daten getrennt. Lies die Datenschutzrichtlinie der Instanz und prüfe aktivierte externe Anbieter. Beim selbst betriebenen minddy bestimmen Konfiguration und Richtlinien des Betreibers die Dienstziele. Analytics abzuschalten entfernt keine KI- oder Git-Integrationen.

![Löschvorschau mit eigenen Projekten, Tickets und Mitgliedern, die Zugriff verlieren.](/documentation/de/privacy-and-account-deletion-workflow.webp)

### Löschvorschau prüfen {#deletion}

Exportiere vor der Kontolöschung benötigte Daten im Tab **Datenschutz & Daten**. Lies die Vorschau deiner eigenen Projekte, betroffenen Mitglieder, Tickets, Kommentare und des aktiven Abonnements. Kläre vor der Bestätigung die Folgen für andere Menschen, die an deinen Projekten beteiligt sind.

Öffne die Löschbestätigung erst, wenn du bereit bist. Gib **Mein Konto löschen** und bei Passwortkonten das Passwort ein. Konten ohne Passwort benötigen eine kürzlich erfolgte Anmeldung. Folge den Hinweisen, wenn die erneute Authentifizierung abgelehnt wird, statt die Anfrage wiederholt zu senden. Eine erfolgreiche Löschung meldet das Konto ab und führt zur öffentlichen Website zurück. Meldest du dich mit Apple an, bittet die Löschung Apple außerdem, minddy den Zugriff auf deinen Apple Account zu entziehen. Dies ist kein wiederherstellbarer Papierkorb. Halte Exporte privat und bearbeite verbleibende Abonnement- oder Anbieterfragen über die jeweiligen Abrechnungs- und Anbieterfunktionen.


## Routinen konfigurieren {#routines}

Automatische Projektarbeit wird in [Routinen](/docs/scheduled-routines) konfiguriert. Der Eigentümer wählt Zeitplan, Produktereignis oder Datenbankeingang. Automatisierungsvoreinstellungen des Kontos und ihre Projektschalter sind entfernt. Lies vor der Aktivierung eines archivierten Vorschlags den [Übergangsleitfaden](/docs/automation-settings).
