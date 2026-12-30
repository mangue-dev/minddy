---
{
  "id": "notifications-and-inbox",
  "locale": "de",
  "title": "Posteingang und Benachrichtigungen",
  "shareHighlights": [
    {
      "text": "Posteingang",
      "tone": "sky",
      "icon": "inbox"
    },
    {
      "text": "Benachrichtigungen",
      "tone": "peach",
      "icon": "notification"
    }
  ],
  "summary": "Lies ungelesene Aktivität, Erwähnungen und Einladungen in deinem minddy-Posteingang und lege fest, welche Benachrichtigungskategorien dich über welche Kanäle erreichen.",
  "topic": "Arbeit planen und finden",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "W16"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 23,
  "sourceRevision": 23,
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
      "lib/server/agent/pr-notify.ts",
      "content/knowledge/productivity.md",
      "components/inbox-popover.tsx",
      "components/inbox-content.tsx",
      "components/settings/account-notifications-section.tsx",
      "components/notification-badge.tsx",
      "components/settings/account-settings-page.tsx",
      "lib/server/notifications.ts",
      "lib/server/numo-notes.ts",
      "lib/notification-prefs.ts",
      "components/mobile-navigation.tsx",
      "components/inbox-row.tsx",
      "lib/notification-line.ts",
      "mobile/README.md",
      "components/app-rail.tsx",
      "lib/product-email-prefs.ts",
      "components/settings/account-email-section.tsx",
      "lib/server/product-email/onboarding.ts",
      "lib/server/product-email/alerts.ts",
      "app/email/unsubscribe/page.tsx",
      "app/api/email/unsubscribe/route.ts",
      "lib/instance-alerts.ts",
      "lib/server/push/routing.ts",
      "components/device-presence.tsx",
      "lib/push/dismiss.ts",
      "lib/server/push/inbox-seen.ts"
    ]
  },
  "review": {
    "revision": 23,
    "fact": "agent:claude-code (MIN-1424: opening Inbox clears its notifications from the device and from the others, checked against lib/push/dismiss.ts, lib/push/inbox-seen.ts and lib/server/push/inbox-seen.ts; covered by unit tests and a run with two browsers, not run on an iPhone or a Mac; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: one device per notification, the desktop app, then the phone, then the browser among those in use, checked against lib/server/push/routing.ts and components/device-presence.tsx; covered by unit tests and a run against the preview database with a simulated desktop app and phone; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: pull request notifications, the three groups of switches, one switch per pull request event, and Code agents, checked against lib/server/agent/pr-notify.ts, lib/notification-prefs.ts and components/settings/account-notifications-section.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1294: alerts about the server for administrators, checked against lib/notification-prefs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/notification-line.ts and messages/de.json; work-inbox recaptured on a local candidate reading the preview database and inspected); agent:claude-code (MIN-1217: new #product-emails section (Getting started, Usage alerts and Announcements switches under Email on the Notifications tab, one onboarding email about an hour after sign-up, usage alert at most once per period and never in the first week, confirmed address only, Unsubscribe page that changes nothing until confirmed, one-click unsubscribe, section hidden without product email), written from lib/product-email-prefs.ts, components/settings/account-email-section.tsx, lib/server/product-email/onboarding.ts, lib/server/product-email/alerts.ts, app/email/unsubscribe/page.tsx, app/api/email/unsubscribe/route.ts and messages/*.json; covered by unit tests, no email sent through a real provider; no figure affected); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-973: the iOS app among the push delivery channels; checked against components/settings/account-push-devices-section.tsx and mobile/README.md; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 1 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label and terminology correction: de labels aligned on the corrected catalog and the Ticket term; no behavior change, no new captures); agent:claude-code (MIN-762 recapture of notifications-and-inbox-steps on 2026-10-22 from a local candidate of this branch against the preview demo account; images inspected; no form submitted); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the Inbox entry points to include notification search in the command palette, and the preferences section to state that administrators of a self-hosted instance get an unmutable Instance variables notification; no browser walkthrough; figures not reviewed in this pass); agent:claude-code (MIN-914: Numo messages in Inbox, their link targets, recipient rule and Messages from Numo switch, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-924: which routine runs notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-907 inbox button in the phone bottom bar with its dot: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figure kept); agent:claude-code (MIN-975: inbox redesign — view picker and More actions menu, actor/sentence/context rows with mention pills, no date groups, invitation buttons with confirmation, swipe actions on phones; source audit against the change; no browser walkthrough; work-inbox.png recaptured on 2026-11-13 from the local candidate (light, six locales, response-only demo notifications, no writes) and inspected); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1424 paragraphs, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de MIN-1341 one-device passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de MIN-1341 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (de MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1217 #product-emails section, with catalog UI labels, in the locale's register and glossary; translated from the English source and self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1105 passages translated from en with catalog UI labels from messages/de.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (de MIN-973 iOS app sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (de translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-762 terminology edit; self-reviewed; agent review, not human acceptance); agent:claude-code (de manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (de corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-914 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-924 passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 phone inbox entry point, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-975 passages, figure alt and caption with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "applications",
    "accounts"
  ],
  "aliases": [],
  "tags": [
    "Benachrichtigungen und Einladungen im Posteingang verfolgen"
  ],
  "figures": [
    {
      "id": "notifications-and-inbox-steps",
      "kind": "screenshot",
      "src": "/documentation/de/work-inbox.webp",
      "alt": "Posteingang in der Ansicht Alle mit Demo-Erwähnungen, -Zuweisungen und -Kommentaren: Jede Zeile nennt, wer gehandelt hat, das Ticket als Pille und seinen Titel.",
      "caption": "Jede Zeile zeigt, wer gehandelt hat, was mit dem Ticket passiert ist, und seinen Titel. Gelesene Zeilen sind abgeblendet; Alle listet gelesene und ungelesene Benachrichtigungen.",
      "revision": 23,
      "reviewed": true,
      "capturedAt": "2026-12-22",
      "viewport": [
        528,
        648
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "notifications-and-inbox-steps"
  ]
}
---

## Den Posteingang lesen {#notifications-and-inbox}

Öffne den Posteingang über sein Symbol in der Symbolleiste am linken Fensterrand, auf dem Smartphone über seine Schaltfläche in der Leiste unten am Bildschirm oder mit G und dann I außerhalb eines Textfelds. Eine rote Zahl am Symbol zählt ungelesene Benachrichtigungen und ausstehende Einladungen zusammen, auf dem Smartphone markiert ein Punkt seine Schaltfläche; eine installierte PWA zeigt dieselbe Zahl auf ihrem App-Symbol. Der Posteingang öffnet sich als Popover, auf dem Smartphone als Sheet, und listet Benachrichtigungen von der neuesten an, jede mit ihrer Uhrzeit. Sobald du in der Befehlspalette tippst, findet sie auch Benachrichtigungen: Wählst du eine aus, öffnet sich der Posteingang in der Ansicht, die sie enthält, Ungelesen oder Alle, und hebt sie hervor, ohne sie als gelesen zu markieren.

Er öffnet sich mit der Ansicht Ungelesen. Die Tabs oben (auf dem Handy eine Auswahl) wechseln zu Alle, das auch gelesene Benachrichtigungen zeigt, oder zu Erwähnungen, das nur Erwähnungen in Kommentaren und Seiten behält. Jede Zeile nennt, wer gehandelt hat (ein Mitglied, Numo, Smart Fill, ein MCP-Agent, das Feedback-Board oder die Forge), sagt, was mit dem als Pille gezeigten Ticket, der Seite, dem Pull Request oder dem Projekt passiert ist, und ergänzt Kontext, wenn es welchen gibt, etwa den Kommentarauszug oder den Tickettitel. Wähle eine Zeile, um ihr Ticket, ihre Seite oder ihren Pull Request zu öffnen. Das Öffnen einer Benachrichtigung markiert sie als gelesen. Auf dem Smartphone wischst du eine Zeile nach rechts, um sie als gelesen oder ungelesen zu markieren, oder nach links, um sie zu löschen. Am Computer zeigt eine Zeile unter dem Mauszeiger Als gelesen markieren oder Als ungelesen markieren, und Alle als gelesen markieren im Menü Weitere Aktionen neben der Auswahl entfernt alle Ungelesen-Markierungen. Ungelesen stellt die Aktivitätsmarkierung wieder her, macht aber die zugrunde liegende Änderung am Ticket oder an der Seite nicht rückgängig. Eine Benachrichtigung verweist auf zugängliche Arbeit, ersetzt aber nicht deren aktuellen Inhalt.

Numo kann dir auch eine Nachricht hinterlassen: einen kurzen Titel, der das betroffene Element nennt, bei Bedarf mit ein, zwei Sätzen Kontext, zu etwas, das deine Aufmerksamkeit braucht, geschrieben von einer deiner Routinen oder in einer Unterhaltung, in der du darum gebeten hast, später Bescheid zu bekommen. Sie trägt das Numo-Symbol; wählst du sie aus, öffnet sich das Ticket, das Ziel, die Seite, der Pull Request oder die Routine, um die es geht, oder das Projekt, wenn sie nichts davon nennt. Numo schreibt diese Nachrichten nur an dich, nie an andere Mitglieder, und schickt dieselbe Nachricht zum selben Element höchstens einmal am Tag.

Eine Routine benachrichtigt dich von selbst, wenn eine Ausführung fehlschlägt, ihr Budget aufbraucht oder nicht starten kann. Eine normal beendete Ausführung erreicht dich nur als Nachricht von Numo. Siehe [Routinen](/docs/scheduled-routines#runs).

Der Posteingang verfolgt auch die Pull Requests der Repositorys, die mit deinen Projekten verknüpft sind. Wird einer geöffnet, erfahren es alle im Projekt außer der Person, die ihn geöffnet hat; ein von einem GitHub-Bot geöffneter Pull Request wird nicht gemeldet. Du erfährst auch, wenn jemand dein Review anfordert und wenn einer deiner Pull Requests genehmigt wird, auf GitHub eine Änderungsanforderung erhält, zusammengeführt wird oder in der CI scheitert. Ein Pull Request ist deiner, wenn er über das GitHub- oder GitLab-Konto geöffnet wurde, das [mit deinem minddy-Konto verbunden](/docs/git#git-accounts-and-repositories) ist, oder vom [Code-Agent](/docs/code-agent#code-agent-pull-requests) in einer deiner Unterhaltungen. Was du selbst tust, löst nie eine Benachrichtigung aus, ein von deinem Agenten geöffneter Pull Request und eine automatische Zusammenführung dagegen schon. Solange die **Automatische Korrektur** an einer fehlgeschlagenen CI arbeitet, erfährst du nichts, es sei denn, sie gibt auf. Jeder Pull Request behält eine einzige ungelesene Zeile mit der letzten Neuigkeit.

Wenn Numo auf eine `@Numo`-Erwähnung in einem Kommentar mit einer Frage antwortet, stellt es die Frage in den Thread, und du bekommst im Posteingang eine Benachrichtigung, dass es auf deine Antwort wartet, mit der Frage als Kontext. Antworte im selben Thread, dann macht Numo weiter.

Löschen, das am Computer unter dem Mauszeiger auf einer Zeile erscheint, entfernt diese Benachrichtigung nach einer Bestätigung, und Gelesene löschen im Menü Weitere Aktionen entfernt nach einer Bestätigung alle gelesenen Benachrichtigungen. Beide Löschungen sind endgültig; ungelesene Benachrichtigungen bleiben, und das Ticket, die Seite oder der Pull Request, auf die eine Benachrichtigung verweist, bleibt unberührt.

Ausstehende Projekteinladungen erscheinen oben in den Ansichten Ungelesen und Alle, mit den Schaltflächen Ablehnen und Beitreten. Beide fragen nach einer Bestätigung: Prüfe das Projekt und die einladende Person, bevor du antwortest; nach dem Beitritt öffnet sich das Projekt. Wenn jemand eine Einladung annimmt oder ablehnt, die du gesendet hast, sagt dir das der Posteingang; kein Kategorieschalter blendet diese Antworten aus. Alte Posteingangslinks öffnen den aktuellen Einstiegspunkt, keine gesonderte Seite.

![Posteingang in der Ansicht Alle mit Demo-Erwähnungen, -Zuweisungen und -Kommentaren: Jede Zeile nennt, wer gehandelt hat, das Ticket als Pille und seinen Titel.](/documentation/de/work-inbox.webp)

## Benachrichtigungskanäle wählen {#notification-preferences}

Wähle Posteingangseinstellungen im Menü Weitere Aktionen des Posteingangs oder öffne Kontoeinstellungen und dort den Tab Benachrichtigungen. Drei Gruppen von Schaltern legen fest, was dich benachrichtigt. Projektbenachrichtigungen umfasst Zuweisungen, Erwähnungen, Kommentare, Seiten und Feedback. Pull-Request-Benachrichtigungen hat einen Schalter pro Ereignis: Neue Pull Requests, Review-Anfragen, Genehmigungen, Änderungsanforderungen, Zusammenführungen und CI-Fehler. Agenten-Benachrichtigungen umfasst Code-Agents, Fragen von Numo, Nachrichten von Numo und Routinen. Das Ausschalten eines Schalters stoppt künftige Benachrichtigungen dieser Art im Posteingang und auf deinen Geräten; bereits erhaltene Benachrichtigungen bleiben erhalten. Code-Agents wirkt nur auf deinen Geräten: Der Schalter stoppt den Hinweis, den du bekommst, wenn [ein Agent fertig ist, mit einem Fehler angehalten hat oder auf dich wartet](/docs/code-agent#follow-code-turn). Dieser Hinweis erscheint nie im Posteingang. Auf einer self-hosted Instanz erhalten Administratoren außerdem eine Benachrichtigung Variablen der Instanz, wenn ein anderer Administrator eine Instanzvariable ändert; kein Schalter blendet sie aus. Sie erhalten außerdem die [Warnungen zum Server](/de/dokumentation/self-hosted-diagnostics#alerts), die im Admin-Dashboard einen eigenen Schalter haben. Siehe [Instanzvariablen bearbeiten](/docs/instance-administration#instance-variables).

Der Abschnitt Push-Benachrichtigungen im selben Tab listet die Geräte, die Hinweise erhalten. Zustellung über Browser, PWA, iOS-App oder Desktop benötigt außerdem eine Geräteregistrierung und die Erlaubnis des Betriebssystems. Ein Gerät abzuschalten oder zu entfernen stoppt Hinweise nur auf diesem Gerät; dein Posteingang und seine Kategorien bleiben unverändert.

Jede Benachrichtigung geht an ein einziges Gerät: das, das du am ehesten gerade benutzt. Unter den Geräten, die du in den letzten Minuten benutzt hast, kommt die Desktop-App zuerst, dann dein Smartphone oder Tablet, dann der Browser. Die Desktop-App gilt als benutzt, solange du am Computer arbeitest, egal in welcher App, bis du ihn sperrst oder in den Ruhezustand versetzt. Ein Browser zählt, solange du im minddy-Tab arbeitest. Benutzt du keines davon, geht die Benachrichtigung an dein Smartphone; hast du keines, an die Desktop-App, dann an den Browser. Ist ein Gerät nicht erreichbar, erhält das nächste die Benachrichtigung. Sie wird später nicht noch einmal an ein anderes Gerät gesendet, bleibt aber in deinem Posteingang. Eine Desktop-App, die nicht aktualisiert wurde, gilt als benutzt, solange sie geöffnet ist, auch auf einem gesperrten Computer.

Wenn du den Posteingang öffnest, verschwinden seine Benachrichtigungen aus der Mitteilungszentrale des Geräts, das du gerade benutzt; dort bewahrt das System frühere Hinweise auf. Im Posteingang bleiben sie ungelesen, bis du sie öffnest oder als gelesen markierst. Hinweise von Code-Agenten bleiben in der Mitteilungszentrale, weil der Posteingang sie nicht auflistet. In den Apps für iOS und macOS ist dafür die neueste Version der App nötig.

Deine anderen Geräte entfernen dieselben Benachrichtigungen, behalten aber die, die nach dem Öffnen des Posteingangs gesendet wurden. Ein Gerät, auf dem minddy geöffnet ist, tut das sofort. Auf einem iPhone oder iPad bestimmt iOS den Zeitpunkt, manchmal ein paar Minuten später. Ein Gerät, auf dem minddy geschlossen ist, tut es, wenn du minddy dort das nächste Mal öffnest; das gilt auch für ein iPhone, auf dem du die App weggewischt hast.

Führt eine Benachrichtigung zu nicht verfügbarem Inhalt, prüfe geänderte Projektmitgliedschaft oder eine Löschung des Objekts. Bei fehlenden Push-Nachrichten prüfe Geräteerlaubnis und Registrierung anhand der Gerätebenachrichtigungs-Anleitung; der Posteingang bleibt hilfreich zur Prüfung der Aktivität. Versende niemals Sitzungscookies oder private Benachrichtigungsinhalte als Diagnose-Bildschirmaufnahmen.

## Wählen, welche E-Mails du bekommst {#product-emails}

Neben Einladungen und Anmeldelinks kann minddy dir drei Arten von E-Mails schicken, jede mit ihrem Schalter unter E-Mail im Tab Benachrichtigungen der Kontoeinstellungen:

- Erste Schritte: eine einzige E-Mail etwa eine Stunde nach deiner Registrierung, mit dem nächsten Schritt, der zu deinem Konto passt: ein erstes Projekt anlegen, ein erstes Ticket hinzufügen oder einen Coding-Agenten verbinden und die Desktop- und iOS-App installieren.
- Nutzungshinweise: eine E-Mail, wenn dein Konto sein monatliches KI-Nutzungslimit erreicht, mit dem Datum, ab dem die KI-Funktionen wieder laufen. Du bekommst sie höchstens einmal pro Nutzungszeitraum und nie in deiner ersten Woche.
- Ankündigungen: große neue Funktionen und Betas.

Alle drei sind eingeschaltet, bis du sie abschaltest, und gehen nur an eine bestätigte Adresse. Jede dieser E-Mails endet mit dem Link Abmelden. Er öffnet eine Seite, auf der Abmelden nur diese Art von E-Mail abschaltet; das Öffnen des Links allein ändert nichts. Ein Mailprogramm mit eigenem Abmeldeknopf schaltet sie in einem Schritt ab. Einladungen, Anmeldelinks und dein Posteingang bleiben davon unberührt. Der Abschnitt E-Mail erscheint nur, wenn die Instanz diese E-Mails verschickt; siehe [Optionale Anbieter bewusst einschalten](/docs/instance-configuration#optional-providers).
