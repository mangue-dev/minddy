---
{
  "id": "permissions-and-public-links",
  "locale": "de",
  "title": "Berechtigungen und öffentliche Links",
  "shareHighlights": [
    {
      "text": "Berechtigungen",
      "tone": "lavender",
      "icon": "team"
    },
    {
      "text": "öffentliche Links",
      "tone": "sky",
      "icon": "share"
    }
  ],
  "summary": "Wie minddy Projektrollen bei jedem Vorgang prüft, was ein öffentlicher Link oder eine geteilte Seite offenlegt und wie du einen Widerruf überprüfst.",
  "topic": "Technische Grundlagen",
  "type": "explanation",
  "audiences": [
    "owner",
    "integrator"
  ],
  "workflows": [
    "T02"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 18,
  "sourceRevision": 18,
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
      "desktop",
      "mobile",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/server/pages.ts",
      "lib/server/page-publication.ts",
      "lib/server/mcp/auth.ts",
      "proxy.ts",
      "content/knowledge/settings-and-data.md",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/pages/page-publish-dialog.tsx",
      "lib/server/page-actor.ts",
      "lib/server/share-guests.ts",
      "components/pages/share-shell.tsx",
      "lib/server/share-stats.ts",
      "lib/server/view-shares.ts",
      "components/project-share-panel.tsx",
      "components/project-share-button.tsx",
      "lib/use-public-reachability.ts",
      "components/settings/project-shares-section.tsx",
      "lib/server/workflow-shares.ts"
    ]
  },
  "review": {
    "revision": 18,
    "fact": "agent:claude-code (MIN-1277: the access list of project secrets, checked against lib/server/project-secrets.ts; figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1379: page, database and project view links stay open when a member is removed or becomes a Reader, and a personal view's link closes; checked against lib/server/view-shares.ts and lib/server/page-actor.ts; no figure affected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1284: what a workflow link shows, checked against lib/server/workflow-shares.ts; existing figures unaffected, kept, not recaptured; agent review, not human acceptance); agent:claude-code (MIN-1297: a local instance offers no new shared link, checked against lib/use-public-reachability.ts and components/settings/project-shares-section.tsx; no figure affected); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1079: a link's guest also exports a database as a CSV table, limited to the entries of the link, checked against lib/server/pages-export.ts and its guest test and components/pages/page-document-actions.tsx; exercised in a browser on a local candidate against the preview database; the diagram is unaffected and kept; no screenshot recaptured); agent:claude-code (MIN-1089: paragraph added on inviting into the project (account, role, whole project; the Share panel or Project settings, Members) versus sharing by link (no account, the shared item only; the panel's tab named after the item), and on link guests not seeing the Share button; written from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; labels checked against messages/de.json and the second tab's button against components/project-share-panel.tsx and components/pages/page-view.tsx; not exercised by this reviewer; the diagram is unaffected and kept; no screenshot in scope); agent:claude-code (MIN-1065 second follow-up: corrects the earlier statement that a guest only reads a database's table; a guest on a Can edit link editing a shared database, rewritten from the implementing agent's change description, which reports the behavior as exercised in a browser on the preview environment; not exercised by this reviewer; labels checked against messages/de.json; no figure affected); agent:claude-code (MIN-1065 follow-up: prose aligned with the Share page dialog labels of messages/de.json; what a guest sees of members, activity, versions and databases written from the ticket's change description; not exercised in a browser for this review; the diagram and its SVG fallback still say publication and were left unchanged); agent:claude-code (MIN-1065: access levels, share guests, per-day link statistics and the effect of changing or revoking a link on guest sessions, checked against docs/security/project-roles.md section 8, lib/server/page-actor.ts, lib/server/share-guests.ts, lib/server/share-stats.ts and lib/server/view-shares.ts; labels checked against messages/de.json; the behavior was reported as verified in a browser by the implementer and was not exercised again for this review; the diagram is unaffected and kept; no screenshot recaptured); agent:claude-code (published-page mention sentence checked against components/public-page-body.tsx and app/p/[token]/published-page.tsx: a mention of a page in the published set shows its title and opens under the same link, any other page shows the Sub-page not published label, inert; rest of the article unchanged since the previous review; no figure recaptured, existing figures do not show the changed behavior); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: a link that only reads now opens the page surface of the application like the other links, so a database shows its table; a mention of a page outside the shared set reads as the Common mentionUnavailable label instead of the retired Sub-page not published one, checked against app/p/[token]/published-page.tsx, components/pages/share-shell.tsx, lib/server/share-mentions.ts and messages/*.json; a public page, a public database and an entry panel were opened signed out on a local candidate against the preview database; the mention label was not exercised in a browser; no figure shows these pages, existing figures kept); agent:claude-code (MIN-1060 follow-up: the guest of a link keeps Export in Page options, a Markdown file or the print view for a page and an archive for a database, limited to the pages of the link, checked against components/pages/page-document-actions.tsx, app/api/projects/[id]/pages/[pageId]/export/route.ts, lib/server/pages-export.ts and its tests, app/p/[token]/print/[pageId]/page.tsx and messages/*.json; a link that only reads shows no comments button; exercised signed out on a local candidate against the preview database: both downloads, the print view and the absence of a member's comment; no figure shows this menu, existing figures kept); agent:claude-code (MIN-1060 collaboration board: Sharing tab label and the sentence on links listed on the board checked against lib/server/feedback/public-nav.ts and messages/*.json; a protected link's named tab and password prompt were opened anonymously in a browser on a local candidate; rest of the article unchanged; no figure affected); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de MIN-1277 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1379 passage written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1284 passage written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1105 passages translated from en with catalog UI labels from messages/de.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (de MIN-1079 CSV export passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1089 share panel passages, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1065 second follow-up passages on guests editing a database and the mention menu, translated from the English revision, in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1065 follow-up passages on the sharing labels and guests, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1065 access-level, guest, statistics and session-revocation paragraphs, translated from the English revision with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de changed sentence with catalog UI labels; equivalent meaning to en revision 8; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: de label of a mention outside the shared set replaced by the catalog value; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: de sentence on what a guest reaches rewritten for the export, with catalog labels; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: de changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "pages",
    "views",
    "encryption-and-data-boundaries"
  ],
  "aliases": [],
  "tags": [
    "Berechtigungen und öffentliche Links verstehen"
  ],
  "figures": [
    {
      "id": "permissions-and-public-links-flow",
      "kind": "diagram",
      "src": "/documentation/de/permissions-and-public-links-flow.svg",
      "alt": "Diagramm: Konto- und Projektberechtigungen. Privates Objekt oder bewusste Veröffentlichung. Nur veröffentlichter Satz; signierte Dateien. Link widerrufen; Dateilinks laufen später ab.",
      "caption": "Eine Freigabe betrifft nur ausgewählte Inhalte; bereits ausgestellte Dateilinks können nach dem Widerruf der Freigabe noch gültig bleiben.",
      "revision": 18,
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
            "title": "Konto- und Projektberechtigungen"
          },
          {
            "title": "Privates Objekt oder bewusste Veröffentlichung"
          },
          {
            "title": "Nur veröffentlichter Satz; signierte Dateien"
          },
          {
            "title": "Link widerrufen; Dateilinks laufen später ab"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "permissions-and-public-links-flow"
  ]
}
---

## Berechtigungen und öffentliche Links verstehen {#permissions-and-public-links}

Der Server prüft Projektzugriff und deine Projektrolle bei jedem zugeordneten Vorgang. Jedes Projekt hat einen Eigentümer, der reservierte Einstellungen, Rollen und Integrationen verwaltet. Mitglieder arbeiten an den Projektinhalten und können Personen einladen. Leser können sie lesen und, wenn der Eigentümer **Darf kommentieren** für sie aktiviert, kommentieren; sie können weder Inhalte bearbeiten noch Freigabelinks erstellen und sehen weder Integrationen noch Freigabe- und Board-Tokens. Für die [Secrets](/docs/secrets#secret-access) eines Projekts gilt eine eigene Zugriffsliste, die der Eigentümer verwaltet. Die Tabelle der [Projektrollen](/docs/projects#member-permissions) zeigt den Zugriff jeder Rolle. Ein ausgeblendetes Steuerelement ist keine Autorisierung. Persönliche Einstellungen, Aufgabenheft und private Numo-Chats werden durch Projektkontext nicht geteilt. MCP handelt als autorisiertes Konto und folgt bei jedem Aufruf dessen aktueller Rolle im jeweiligen Projekt, ohne dem Agenten Instanzadministration zu geben. Projektintegrationen mit `mdy_`-Schlüsseln sind keine Personen: Sie behalten die festen Berechtigungen ihrer Art und erhalten keine Rolle.

Eine Rollenänderung oder Entfernung gilt ab der nächsten Anfrage. Bereits ausgelieferte Inhalte werden nicht zurückgeholt, und eine bereits ausgestellte signierte URL für eine private Datei bleibt bis zu ihrem Ablauf gültig, höchstens 10 Minuten lang.


![Diagramm: Konto- und Projektberechtigungen. Privates Objekt oder bewusste Veröffentlichung. Nur veröffentlichter Satz; signierte Dateien. Link widerrufen; Dateilinks laufen später ab.](/documentation/de/permissions-and-public-links-flow.svg)

## Veröffentlichungsumfang verstehen {#publication}

Geteilte Seiten, Datenbanken und Ansichten verwenden einen undurchsichtigen Zugriffslink, optional mit Passwort. Der Eigentümer und Mitglieder können diese Links erstellen und widerrufen, Leser nicht. Wer den Link und, sofern erforderlich, das Passwort besitzt, kann auf die geteilten Inhalte zugreifen. Widerrufe den Link, wenn er nicht mehr benötigt wird. Auf einer geteilten Seite zeigt eine Erwähnung einer Seite aus dem geteilten Satz ihren Titel und öffnet diese Seite unter demselben Link; eine Erwähnung jeder anderen Seite zeigt **Nicht verfügbar** und lässt sich nicht öffnen, sodass ausgeschlossene Titel verborgen bleiben. Dateien erhalten Signaturen nur für geteilte Seiten, private Buckets und authentifizierte Routen bleiben geschlossen. Erwähnungen können Text ohne private Profillinks bleiben. Eine geteilte Datenbank enthält immer ihre Einträge. Eine [lokale Instanz](/de/dokumentation/install-locally#inbound-reachability) öffnet sich nur auf einem Computer und bietet deshalb keine neuen Links an; bereits erstellte kannst du weiterhin öffnen oder ausschalten.

Eine geteilte Ansicht und ein für alle offener Link sind schreibgeschützt. Ein passwortgeschützter Link zu einer Seite oder Datenbank hat zusätzlich eine Zugriffsstufe: **Darf lesen**, **Darf kommentieren** oder **Darf bearbeiten**. Bei den letzten beiden gibt ein Besucher nach dem Passwort einen Namen ein und wird Gast dieses Links, ohne minddy-Konto; was er schreibt, wird mit diesem Namen und dem Zusatz „(Gast)“ gekennzeichnet. Ein Gast ist kein Projektmitglied und zählt nicht zum Limit des Plans für Gäste pro Projekt. Er erreicht die geteilte Seite und, wenn Unterseiten eingeschlossen sind, die Seiten darunter, sonst nichts im Projekt: keine Seitenleiste, keine Tickets, Ziele oder anderen Seiten, weder Numo noch Suche. **Seitenoptionen** › **Exportieren** gibt ihm trotzdem als Datei, was er liest: Markdown oder PDF für eine Seite, ein Archiv oder eine CSV-Tabelle für eine Datenbank, beschränkt auf die Seiten des Links. Von den Projektmitgliedern sieht ein Gast nur Namen und Avatare, nie E-Mail-Adressen oder Rollen. Unabhängig von der Zugriffsstufe sieht ein Gast nie die Aktivität oder den Versionsverlauf einer Seite. Ein Gast mit einem Link auf **Darf bearbeiten** bearbeitet eine geteilte Datenbank wie eine Seite; bei den anderen Stufen ist die Tabelle schreibgeschützt. Die [Anleitung zu Seiten](/docs/pages#page-guests) führt auf, was jede Stufe erlaubt.

Eine Einladung gibt einem Konto eine Rolle im ganzen Projekt: Der Eigentümer oder ein Mitglied verschickt sie im Seitenpanel **Teilen**, das sich über die Kopfzeile jedes Projektbildschirms öffnet, oder unter **Projekteinstellungen** → **Mitglieder**. Auch der [Einladungslink](/docs/projects#invite-link) des Projekts gibt eine Rolle im ganzen Projekt, aber nur jemandem, der sich anmeldet und den Beitritt wählt; setze ihn zurück, wenn er über die gemeinten Personen hinaus kursiert. Ein Link braucht kein Konto und öffnet nur das geteilte Element: Auf einer Seite, einer Datenbank oder einer gespeicherten Ansicht, die geteilt werden kann, erstellen ihn Eigentümer und Mitglieder in dem Tab dieses Panels, der den Namen des Elements trägt. Ein Gast, der über einen Link gekommen ist, sieht die Schaltfläche **Teilen** nicht.

Für den [Tab **Teilen**](/docs/projects#shared-items) des Eigentümers zählt minddy Besuche, Besucher, Kommentare, Bearbeitungen und Gäste pro Link und pro Tag. Mit diesen Zahlen speichert minddy weder IP-Adresse noch Browser oder Konto. Um einen Besucher nur einmal pro Tag zu zählen, bewahrt minddy höchstens zwei Tage lang einen mit einem Schlüssel gebildeten Hashwert seiner Adresse auf, der sich weder über Tage noch über Links hinweg zuordnen lässt.

Ein Link, der auf dem [Kollaborations-Board](/docs/feedback#feedback-pages-and-views) des Projekts liegt, wird dort mit seinem Namen aufgeführt, auch wenn er geschützt ist; zum Öffnen bleibt sein Passwort nötig.

Der Link eines [Workflows](/docs/workflows#share-workflow) ist für alle offen und nur zum Lesen. Er zeigt den vollständigen Text des Workflows und den Namen der Person, die ihn geteilt hat, nie das Projekt, seine Unterhaltungen oder Ergebnisse. Eigentümer und Mitglieder erstellen und deaktivieren ihn.

## Freigabe und Widerruf prüfen {#revocation}

Öffne das Ergebnis in einer eigenen abgemeldeten Sitzung und prüfe Inhalte, Dateien und unzugängliche ausgeschlossene Objekte. Widerrufe und teste erneut. Kopierte Daten lassen sich nicht zurückholen; bereits signierte Dateilinks können bis Ablauf gültig bleiben; für eine geteilte Seite ausgegebene Dateilinks gelten 24 Stunden. Geheime Nutzerlinks bleiben `noindex`, anders als indexierbare offizielle Dokumentation. `noindex` steuert Crawler, nicht Zugriff. Teile private Zugriffslinks nie in öffentlichen Berichten oder Beispielen.

Wenn du das Passwort oder den Zugriff eines Links änderst oder ihn zwischen Passwort und öffentlich umstellst, enden die unter den vorherigen Einstellungen geöffneten Sitzungen bei ihrer nächsten Anfrage: Besucher geben das Passwort erneut ein, Gäste auch ihren Namen. Einen Gast im Dialog **Seite teilen** zu entfernen, beendet nur dessen Sitzung, und er kann wieder beitreten, solange er das Passwort kennt. Das Widerrufen oder Deaktivieren des Links beendet alle Sitzungen.

Wenn du ein Mitglied entfernst oder zum Leser machst, schließt das keinen Link zu einer Seite, einer Datenbank oder einer Projektansicht, auch nicht die von ihm erstellten. Einen Link, den es kennt, kann es weiterhin wie jeder Besucher öffnen, mit dem Passwort, falls eines gesetzt ist, und darüber bearbeiten, wenn der Link **Darf bearbeiten** gewährt. Prüfe vor oder nach der Änderung die Links unter [**Geteilte Elemente**](/docs/projects#shared-items) und ändere das Passwort der Links, die bleiben sollen, oder wähle **Link deaktivieren**. Der Link einer persönlichen Ansicht schließt sich dagegen, wenn ihr Eigentümer das Projekt verlässt oder Leser wird.
