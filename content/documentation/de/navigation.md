---
{
  "id": "navigation",
  "locale": "de",
  "title": "Navigation und Suche",
  "shareHighlights": [
    {
      "text": "Navigation",
      "tone": "sky",
      "icon": "compass"
    }
  ],
  "summary": "Navigiere durch persönliche Arbeit und Projekte, nutze Tabs und Panels und finde zugängliche Inhalte mit Suche und Tastenkürzeln.",
  "topic": "Erste Schritte",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S04",
    "W15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 44,
  "sourceRevision": 43,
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
      "app/(app)/home/page.tsx",
      "lib/home-work.ts",
      "lib/home-places.ts",
      "components/home/home-newcomer.tsx",
      "components/home/home-assignment-rules-notice.tsx",
      "components/changelog/whats-new-band.tsx",
      "lib/whats-new-announcement.ts",
      "components/app-sidebar.tsx",
      "lib/use-documentation-href.ts",
      "components/secondary-sidebar.tsx",
      "content/knowledge/agents-and-mcp.md",
      "content/knowledge/productivity.md",
      "components/command-palette.tsx",
      "components/keyboard-cheatsheet.tsx",
      "components/issue-field-shortcuts.tsx",
      "lib/keyboard/shortcuts.ts",
      "lib/keyboard/keyboard-context.tsx",
      "components/project-context-actions.tsx",
      "lib/sidebar-context-actions.ts",
      "components/routines/routines-panel.tsx",
      "components/pull-requests/pr-context-actions.tsx",
      "lib/use-hidden-projects.ts",
      "lib/project-order.ts",
      "lib/issue-semantic-query.ts",
      "lib/use-semantic-issue-search.ts",
      "lib/server/issue-semantic-search.ts",
      "app/api/issues/semantic-search/route.ts",
      "lib/use-semantic-mentions.ts",
      "lib/issue-search-order.ts",
      "lib/command-palette/search/engine.ts",
      "lib/command-palette/search/usage.ts",
      "lib/command-palette/views/SearchView.tsx",
      "components/app-tab-strip.tsx",
      "lib/app-tab-indicators.ts",
      "lib/settings-sections.ts",
      "lib/settings-section-focus.ts",
      "components/settings-shell.tsx",
      "components/settings/account-smart-fill-section.tsx",
      "components/objective-relations-section.tsx",
      "components/create-issue-dialog.tsx",
      "components/app-shell-chrome.tsx",
      "components/editor/find-bar.tsx",
      "lib/keyboard/find-shortcut.ts",
      "lib/palette-visits.ts",
      "lib/palette-workspace-groups.ts",
      "components/inbox-content.tsx",
      "lib/inbox-launcher.ts",
      "lib/palette-picker.ts",
      "components/palette-picker-rows.tsx",
      "components/mobile-navigation.tsx",
      "components/mobile-sidebar-reveal.tsx",
      "components/mobile-nav-actions.tsx",
      "lib/keyboard/typeahead.ts",
      "components/app-shell.tsx",
      "lib/keyboard-modality.ts",
      "lib/keyboard/hover-keys.ts",
      "components/usage-indicator.tsx",
      "components/project-nav-model.tsx",
      "components/app-rail.tsx",
      "components/secondary-sidebar-dock.tsx",
      "components/app-shell-palette-commands.tsx",
      "lib/assistant-panel-context.tsx",
      "components/issue-card.tsx",
      "components/agent/build-actions.tsx",
      "components/global-pull-request-panel.tsx",
      "lib/pull-request-panel-context.tsx",
      "components/rail-context-actions.tsx",
      "lib/visited-places.ts",
      "lib/use-bulk-selection-actions.ts"
    ]
  },
  "review": {
    "revision": 44,
    "fact": "agent:claude-code (Home quick access: #home rewritten for Quick access and Needs your attention; checked against app/(app)/home/page.tsx, lib/home-places.ts, lib/visited-places.ts, lib/home-work.ts and components/home/home-panel.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (Home cards: #home says that the cards form a list on a phone; checked against app/(app)/home/page.tsx and components/home/home-resume-card.tsx in the running app; no figure shows Home; agent review, not human acceptance); agent:claude-code (MIN-1417: how the command palette ranks results, what its Recent rows list, and issue order split between the palette and the other searches; checked against lib/command-palette/search/engine.ts, lib/command-palette/search/usage.ts, lib/palette-visits.ts, lib/command-palette/views/SearchView.tsx, components/command-palette.tsx and lib/issue-search-order.ts; run against the preview demo account; search figure recaptured; agent review, not human acceptance); agent:claude-code (MIN-1412: the phone's bottom bar and its sidebar on the left; checked against components/mobile-navigation.tsx, components/mobile-sidebar-reveal.tsx and components/app-sidebar.tsx; run on a phone viewport against the preview demo account; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1370: the line on Home about missing assignment rules; checked against components/home/home-assignment-rules-notice.tsx and lib/server/smart-assign.ts; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (notebook refinements: Home's cards and board card, the rail's right-click menu, shortcuts on a selection and from text fields; checked against lib/home-resume.ts, lib/last-board.ts, components/app-rail.tsx, lib/use-bulk-selection-actions.ts and lib/keyboard/keyboard-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1358: a pull request opens in a side panel with Expand, like a page; checked against components/global-pull-request-panel.tsx and lib/pull-request-panel-context.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: new section #home on Home, its first steps and the release band; checked against app/(app)/home/page.tsx, lib/home-resume.ts, components/home/home-newcomer.tsx and lib/whats-new-announcement.ts; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (December UI & UX refinements: opening Code review or Agents returns to the tab that shows it; checked against lib/app-tabs-session.ts); agent:claude-code (MIN-1300: the shimmer and dot of the Agents icon in the rail and the dot of its tab; checked against components/app-rail.tsx, lib/app-tab-indicators.ts and lib/code-agent/code-activity.ts and the locale's catalog; no figure shows it); agent:claude-code (UI & UX refinements: #tabs says which tab a pull request or a conversation opens in; the shortcuts gain Shift+@, the two keys of the pull request page and typing on the Agents page; checked against lib/app-tabs-session.ts, lib/ask-numo-context.tsx, components/agent/use-build-shortcuts.ts and components/code-agent/agents-page.tsx and the locale's catalog; no figure shows it); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/app-rail.tsx and components/app-shell-chrome.tsx and messages/de.json); agent:claude-code (MIN-1234: #tabs says an Agents tab takes the open conversation's title; checked against components/app-tab-strip.tsx and lib/use-app-tab-metadata.ts); agent:claude-code (MIN-1234: the rail passage lists **Agents** after **Code review**, and #search-and-shortcuts adds G then C; checked against components/app-rail.tsx, lib/keyboard/shortcuts.ts and messages/de.json; the figure shows the project sidebar and is unchanged); agent:claude-code (UI refinements branch: de text updated from the English revision 30, same changed passages and sources; labels checked against messages/de.json; facts as reviewed in en); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1154 My issues board: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-866 on a self-hosted instance the Documentation command, the Help menu and the manual links in settings open the official manual on www.minddy.app in a new tab, relative on Cloud; checked against lib/documentation-core.mjs documentationHref, lib/use-documentation-href.ts, components/app-sidebar.tsx, components/app-shell-palette-commands.tsx and components/git/git-availability.tsx; no figure shows these links, none recaptured); agent:claude-code (MIN-1100 routines moved from the Home level into each project's sidebar, with New routine on that row for the owner; checked against components/project-nav-model.tsx, components/app-shell-chrome.tsx and components/project-context-actions.tsx; not walked through in a browser; no figure shows the Routines row, existing figures kept); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-907 phone bottom bar (menu, search, inbox, Numo, New) and navigation sheet: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-907 phone menu sheet: the account, the AI usage percentage and What's new head the sheet on the close button's row, followed by the New issue button and the destinations; checked against components/app-sidebar.tsx SidebarFrame and SidebarFooter, components/mobile-navigation.tsx, components/usage-indicator.tsx and messages/*.json; no browser walkthrough; existing figures show the desktop layout and were kept); agent:claude-code (MIN-959 flat phone navigation sheet: one level, a project picker over that project's sections as tiles, no project list, the page's own list in a second tab that the sheet opens on, checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx and in a phone viewport; no figure shows the sheet, none recaptured); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; 1 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-1022 phone navigation sheet: a Go to destination with its own list keeps the sheet open and turns it to that list, any other destination closes it, and Show pages on the empty Pages screen opens the sheet on the list of pages; checked against components/mobile-navigation.tsx, components/pages/pages-home.tsx and messages/*.json; no browser walkthrough; no figure shows the sheet, none recaptured); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (de Home quick access passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (de Home cards sentence self-written in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (de MIN-1417 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (de MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (de MIN-1370 sentence self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de notebook refinements sentences self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1358 passages self-written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de December UI & UX refinements sentences, written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1300 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de UI & UX refinements passages self-written in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1234 passages written from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de UI refinements passages translated from the English revision 30 in the informal register and glossary, labels taken from messages/de.json; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1207 rail and sidebar passages, translated from the English source with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1154 My issues passages, translated from the English revision in the locale's register and glossary with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-866 sentence on the official manual for self-hosted instances, translated from the English revision with the locale glossary and register, catalog labels checked; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1100 sentences on routines living in each project, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (de changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 phone bottom bar passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-907 phone menu sheet sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-959 phone menu passage, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (de MIN-1022 phone menu sentences, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "views",
    "applications"
  ],
  "aliases": [
    "productivity",
    "search-and-shortcuts"
  ],
  "tags": [
    "Persönliche Arbeit finden und Projekte wechseln",
    "Arbeit finden und Tastaturaktionen verwenden"
  ],
  "figures": [
    {
      "id": "navigation-steps",
      "kind": "screenshot",
      "src": "/documentation/de/work-navigation.webp",
      "alt": "Projektnavigation neben dem Demo-Ticketboard.",
      "caption": "Über die Projektseitenleiste erreichst du Tickets, Ziele, Seiten und Triage.",
      "revision": 44,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1440,
        1080
      ],
      "theme": "light",
      "padding": 0,
      "deviceScaleFactor": 2
    },
    {
      "id": "search-and-shortcuts-steps",
      "kind": "screenshot",
      "src": "/documentation/de/work-search.webp",
      "alt": "Suchergebnisse für die Kennung eines Demo-Tickets.",
      "caption": "Die Palette findet das Ticket über seine Kennung neben Projektseiten; beim Öffnen bleiben die Zugriffsregeln bestehen.",
      "revision": 44,
      "reviewed": true,
      "capturedAt": "2026-12-30",
      "viewport": [
        788,
        264
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "navigation-steps",
    "search-and-shortcuts-steps"
  ]
}
---

Über die Navigation erreichst du deine persönliche Arbeit oder ein Projekt. Mit der Befehlspalette findest du ein bestimmtes Ticket oder eine Aktion. Panels, mobile Navigation und Desktop-Tabs bieten unterschiedliche Zugänge. Prüfe vor Änderungen das ausgewählte Projekt und die Instanz.

## Persönliche Arbeit finden und Projekte wechseln {#navigation}

Die Hauptnavigation führt zu deiner persönlichen Arbeit und deinen Projekten. Wähle ein Projekt, um dessen Tickets und weitere Bereiche zu sehen, darunter Triage, Ziele, Seiten, Routinen und Projekteinstellungen. Die Zurück-Zeile führt eine Navigationsebene nach oben; dabei kann sich der Inhalt der Seitenleiste ändern, während die Hauptseite geöffnet bleibt. Am Computer steht auf den weiteren Bereichen eines Projekts sein Name neben der Zurück-Zeile: Wähle dort ein anderes Projekt, um denselben Bereich darin zu öffnen, etwa seine Ziele oder sein Feedback. Command/Strg+Umschalt+P öffnet diese Liste, in der du Projekte nach Namen filtern kannst; es ist dasselbe Kürzel wie bei **Erstellen in** beim Anlegen eines Tickets oder Ziels. Wähle ein Ziel, um dorthin zu navigieren. In einer Liste wie Triage, Ziele, Feedback, Code-Review oder Routinen durchsucht das Filterfeld oben in der Seitenleiste alle Einträge, unabhängig von den Filtern, die die Liste eingrenzen; sein Platzhalter nennt ihre Gesamtzahl.

Auf einem Computer verläuft eine schmale Symbolleiste am linken Fensterrand. Ihre oberste Schaltfläche blendet die Seitenleiste aus oder ein (Command+B unter macOS, Strg+B unter Windows/Linux); darunter folgen **Startseite**, **Posteingang**, **Code-Review**, **Agenten** und **Suchen**, und ganz unten sitzen **Hilfe**, ein Ring mit dem Rest deines KI-Budgets, wenn minddy deine KI bereitstellt, und dein Kontomenü. Die Seitenleiste daneben, innerhalb der Seite, listet **Startseite**, **Meine Tickets** und unter **Projekte** deine Projekte. Bei ausgeblendeter Seitenleiste nutzt die Seite die volle Breite; bewegst du den Zeiger auf die Symbolleiste, erscheint die Seitenleiste über der Seite, bis der Zeiger beide verlässt.

Am Computer ziehst du ein Projekt in der Hauptnavigation nach oben oder unten, um deine Projekte in die gewünschte Reihenfolge zu bringen, oder du fokussierst seine Zeile und drückst Alt+Umschalt+Pfeil nach oben oder unten. Die Reihenfolge gilt nur für dich und folgt deinem Konto auf jedes Gerät; auch die Projektliste neben der Zurück-Zeile verwendet sie. Ein Projekt, dem du später beitrittst, kommt ans Ende.

Zähler und Warnungen begleiten dich zwischen den Ebenen. **Startseite** in der Symbolleiste und das Element, das dorthin zurückführt, zeigen die Gesamtzahl der Elemente zur Triage in den Projekten, die die **Startseite** auflistet, einschließlich des aktuellen, sowie eine Warnung, wenn einem deiner Projekte Zuweisungsregeln fehlen. Eine Zurück-Zeile zeigt den Zähler der Ebene, zu der sie zurückführt, als Badge auf ihrem Pfeil, orange, solange diese Warnung gilt. Innerhalb eines Projekts behalten **Triage** und **Feedback** die Zähler dieses Projekts. In der Symbolleiste schimmert **Agenten**, solange einer deiner Code-Agenten arbeitet; danach bleibt dort ein Punkt, bis du die Unterhaltung öffnest: blau, wenn sie beendet ist, orange, wenn der Agent auf deine Antwort wartet. Die Tabs der Desktop-App tragen dasselbe Badge wie ihr Eintrag in der Symbolleiste oder der Seitenleiste: die Warnung auf der **Startseite**, den Punkt auf **Agenten** und die Zähler auf **Posteingang**, **Code-Review** sowie **Triage** und **Feedback** eines Projekts, auch wenn der Tab im Hintergrund ist.

Persönliche Zyklen und das Board **Meine Tickets** umfassen Projekte, auf die du zugreifen kannst. Ziele, Seiten und Feedback eines Projekts gehören zu einem einzelnen Projekt. Prüfe das aktive Projekt, bevor du Arbeit erstellst oder Einstellungen änderst.

![Projektnavigation neben dem Demo-Ticketboard.](/documentation/de/work-navigation.webp)

### Auf der Startseite weiterarbeiten {#home}

Die **Startseite** beginnt mit den Orten, an die du zurückkehrst. Unter der Begrüßung zeigt **Schnellzugriff** bis zu sechs davon: die Boards, Seiten, Datenbanken, Ziele und Projektbereiche, die du am häufigsten besuchst, etwa **Triage** oder **Feedback**. Ein Besuch zählt mit jeder Woche weniger, sodass die Liste dem folgt, woran du gerade arbeitest. Solange Platz ist, ergänzen sie die Seiten, die du zuletzt bearbeitet hast, und die Boards deiner Projekte. Das findest du auch auf einem neuen Gerät: Deine Besuche bleiben auf dem Gerät, auf dem du sie gemacht hast, und werden beim Abmelden gelöscht. **Code-Review** und **Agenten** stehen immer in der Symbolleiste und kommen deshalb erst zu den Kacheln, wenn du sie oft öffnest. Auf dem Smartphone stehen je zwei Kacheln nebeneinander. In einer App mit Tabs öffnet sich eine Kachel in dem Tab, der sie bereits zeigt, oder in einem neuen, sodass die **Startseite** offen bleibt. Wenn du Zyklen nutzt, zeigt die Zeile neben der Begrüßung, wie weit der aktuelle ist, und öffnet ihn.

**Zu erledigen** listet danach bis zu fünf Dinge, die auf dich warten: die Frage eines Coding-Agenten, eine Unterhaltung, die beendet oder mit einem Fehler abgebrochen wurde, seit du sie zuletzt geöffnet hast, ein Review, das Änderungen an deinem Pull Request verlangt, und höchstens drei deiner Tickets, deren Fälligkeit nah oder überschritten ist. Jede Arbeit erscheint nur einmal: Die Unterhaltung eines Agenten steht für sein Ticket und seinen Pull Request. Wartet nichts auf dich, verschwindet der Bereich.

Darunter listet **Code-Review** die Reviews, um die du gebeten wurdest, und deine Pull Requests, die gemergt werden können, und **Posteingang** deine ungelesenen Benachrichtigungen, jeweils höchstens drei; **Alle anzeigen** öffnet die ganze Liste. Eine Projekteinladung steht über deiner Arbeit, mit **Beitreten** und **Ablehnen**. Wenn Smart Fill in einem deiner eigenen Projekte Tickets zuweist, obwohl ein Mitglied keine Zuweisungsregel hat, nennt eine Zeile über deiner Arbeit das Projekt; **Regeln hinzufügen** öffnet dessen **Smart Fill**-Einstellungen. Ausgeblendete Projekte fehlen. Kein KI-Modell schreibt diese Seite, sie funktioniert also ohne KI genauso.

Ein neues Konto findet auf der **Startseite** stattdessen seine ersten Schritte, auch wenn es das Onboarding übersprungen hat: ein Projekt erstellen oder einem beitreten, dann ein erstes Ticket erstellen oder Tickets importieren. Die Karten darunter stellen vor, was dein Konto noch nutzen kann, etwa Seiten, Coding-Agenten und Numo.

Sieben Tage lang nach dem Erscheinen einer minddy-Version mit bebilderten Neuerungen kündigt ein lavendelfarbenes Band unten auf der **Startseite** sie an. **Neuerungen ansehen** öffnet das Änderungsprotokoll. Sobald du es über das Band geöffnet oder das Band mit seinem Kreuz geschlossen hast, kommt es für diese Version auf keinem deiner Geräte wieder.

### Aus einer Zeile der Seitenleiste handeln {#sidebar-menus}

Klicke mit der rechten Maustaste auf eine Zeile der Seitenleiste, um auf das dargestellte Element zu wirken, ohne es zuerst zu öffnen. Linkzeilen bieten außerdem **In neuem Tab öffnen** und **Link kopieren**, ebenso **Startseite**, **Posteingang**, **Code-Review** und **Agenten** in der Symbolleiste. Eine Aktion, die etwas in den Papierkorb verschiebt, steht immer zuletzt, nach einem Trennstrich.

- In der Symbolleiste bietet **Startseite** **Neues Ticket**, **Neues Projekt** und **Meine Tickets**; **Posteingang** bietet **Alle als gelesen markieren** und **Posteingangseinstellungen**; **Code-Review** bietet **Git-Einstellungen**; **Agenten** bietet **Neue Unterhaltung** und **Code-Agent-Einstellungen**.
- Die Zeile **Meine Tickets** bietet **Neues Ticket**, und die Zeile **Routinen** eines Projekts bietet **Neue Routine**, wenn du sein Eigentümer bist.
- Eine Projektzeile oder der Projektname oben im Panel des Projekts bietet **Neu** (ein Ticket, ein Ziel oder eine Seite in diesem Projekt) und **Projekteinstellungen**. Der Projekteigentümer sieht außerdem **In den Papierkorb verschieben**; dabei erscheint dieselbe Bestätigung wie in den Projekteinstellungen. Ein Mitglied oder Leser sieht stattdessen **Projekt verlassen**, das vor dem Entfernen deines Zugriffs um Bestätigung bittet ([ein Projekt verlassen](/docs/projects#project-removal)). Dasselbe Menü bietet außerdem **Projekt ausblenden** oder, für ein ausgeblendetes Projekt, **Projekt einblenden**; siehe [Ein Projekt für dich ausblenden](/docs/projects#hide-project).
- Ein Projekt-Tab bietet seinen eigenen Erstellungseintrag: **Neues Ticket** unter Tickets, **Neues Ziel** unter Ziele, **Neue Seite** unter Seiten und **Neues Feedback** unter Feedback, das das interne Feedback-Formular öffnet.
- Eine Triage-Zeile bietet **Akzeptieren**, **Ablehnen** und **Als Duplikat markieren…** mit derselben Bestätigung bzw. Auswahl wie im Triage-Bereich, danach **Priorität**, **Aufwand**, **Zuständig**, **Kategorien** und **Ziel**, das Kopieren ihrer Kennung und **In den Papierkorb verschieben**. Leser können nur die Kennung kopieren. Siehe [Eingehende Arbeit in der Triage prüfen](/docs/issues#triage-incoming-work).
- Eine Zielzeile bietet **Status**, **Lead** und **Farbe**, **Neues Ticket** in diesem Ziel, **tickets anzeigen** auf dem Projektboard und **In den Papierkorb verschieben**. Leser sehen nur **tickets anzeigen**.
- Eine Feedbackzeile bietet **Status**, sofern kein verknüpftes Ticket ihn bestimmt, **Ziel**, **Kategorien**, **Sichtbarkeit**, wenn das öffentliche Board aktiviert ist, **Veröffentlichen**, solange die KI-Überprüfung sie zurückhält, **Mit bestehendem Ticket verknüpfen**, **Zusammenführen in…**, wenn eine andere Anfrage sie aufnehmen kann, und **In den Papierkorb verschieben**. Eigenschaften änderst du direkt in der Zeile; die anderen Aktionen öffnen die Anfrage und fragen nach derselben Bestätigung wie ihr Bereich.
- Eine Routinezeile bietet **Letzte Ausführung öffnen** und dem Projekteigentümer zusätzlich **Jetzt ausführen**, **Pausieren** oder **Fortsetzen**, **Bearbeiten** und **In den Papierkorb verschieben**. Siehe [Ausführungen verwalten und prüfen](/de/dokumentation/scheduled-routines#runs).
- Eine Pull-Request-Zeile bietet die Statusänderungen, die ihr aktueller Status erlaubt, **Zusammenführen**, wenn sie bereit ist, und Korrekturaktionen, wenn etwas sie blockiert. Siehe [Review und Merge](/de/dokumentation/code-work#decision).

Die Aktion gilt für die Zeile, auf die du geklickt hast, auch wenn gerade ein anderes Projekt oder Element geöffnet ist.

### Panels und mobile Navigation {#panels}

Ein Ticket öffnet sich in einem Detailpanel, damit das darunterliegende Board verfügbar bleibt. Eine Seite oder ein [Pull Request](/de/dokumentation/code-work#review-pull-requests), über eine Erwähnung oder einen Link geöffnet, erscheint ebenso in einem Seitenpanel; **Vergrößern** führt zur ganzen Seite. Numo öffnet über seine schwebende Schaltfläche ein gemeinsames Gesprächspanel. Der Posteingang öffnet sich als Navigations-Popover mit Benachrichtigungen und Einladungen. Ältere eigene Posteingangs- und Numo-Links führen zu den aktuellen Einstiegspunkten; sie bezeichnen keine gesonderten aktuellen Bildschirme.

Auf dem Smartphone stehen in der Leiste unten am Bildschirm von links nach rechts die **Startseite**, die Suche, der Posteingang, Numo und **Neu** (+). Ein Punkt am Posteingang zeigt eine ungelesene Benachrichtigung oder eine wartende Einladung an; ein Punkt an der **Startseite** bedeutet, dass Zuweisungsregeln fehlen.

Die Seitenleiste liegt links neben der Seite. Öffne sie mit der Menü-Schaltfläche oben links auf jeder Seite oder wische die Seite nach rechts: Sie gleitet zur Seite und gibt die Seitenleiste frei. Wische zurück nach links oder tippe auf die Seite, um sie zu schließen. Ist ein Board oder eine breite Tabelle nach rechts gescrollt, scrollt das Wischen zuerst an den Anfang zurück; beginne am linken Bildschirmrand, um die Seitenleiste direkt zu öffnen.

Die Seitenleiste hat nur eine Ebene, ohne Zurück-Zeilen. Zuerst kommt eine Projektauswahl, eingestellt auf das Projekt der Seite oder auf das, in dem du zuletzt ein Ticket erstellt hast, mit den Bereichen dieses Projekts als Kacheln (**Tickets**, **Ziele**, **Triage**, **Feedback**, **Seiten**, **Routinen**) und einem Zahnrad neben seinem Namen, das seine Einstellungen öffnet. Wählst du ein anderes Projekt, ändern sich die Kacheln, nicht die Seite. Danach folgen deine übrigen Einträge, und ganz unten stehen dein Konto (Avatar und Name), der Prozentsatz deiner KI-Nutzung, wenn minddy deine KI bereitstellt, und **Hilfe**. Ein Projekt erstellst du mit **Neues Projekt** (+) neben dem Suchfeld der Projektauswahl oder über **Neu** (+) in der unteren Leiste. Hat die Seite eine eigene Liste, etwa Ziele oder Einstellungen, zeigt ein zweiter Tab oben in der Seitenleiste diese Liste, und die Seitenleiste öffnet sich auf diesem Tab; **Gehe zu** führt überallhin sonst. Ein Ziel mit eigener Liste, etwa **Seiten** oder **Triage**, lässt die Seitenleiste offen und wechselt zu dieser Liste, damit du wählst, was die Seite zeigt; jedes andere Ziel schließt sie. Ist in **Seiten** keine Seite geöffnet, öffnet **Seiten anzeigen** die Seitenleiste auf der Liste der Seiten.

Eine Ladeleiste am oberen Rand zeigt die laufende Navigation an, auch während ausstehende Seitenspeicherungen abgeschlossen werden. Panels nutzen die verfügbare Bildschirmbreite. Schließe das aktuelle Panel oder gehe zurück, um wieder die Liste zu sehen. Verwende sichtbare Schaltflächen, wenn ein Tastenkürzel nicht verfügbar ist.

### Desktop-Tabs {#tabs}

Die Desktop-App ergänzt die Anwendung um native Tabs und eine Serverauswahl. Ein Tab ist eine Navigationsfläche, keine andere Projektmitgliedschaft und kein anderes Konto. Auf der Seite „Agenten“ trägt der Tab den Titel der geöffneten Unterhaltung. Vergrößerst du einen Pull Request zur ganzen Seite oder öffnest du eine Code-Unterhaltung von anderswo, erscheint das Ziel im ersten vorhandenen Tab **Code-Review** oder **Agenten**, egal, was er gerade zeigt, und wer eine der beiden Seiten öffnet, kehrt zu diesem Tab zurück; **In neuem Tab öffnen** gibt ihm einen eigenen. **Neuer Tab** (+) direkt nach den Tabs öffnet einen neuen Tab. Tabs, die nicht mehr in die Leiste passen, wandern in das Menü **Weitere Tabs** direkt davor; dort schließt du einen mit dem Kreuz in seiner Zeile oder mit der Entf-Taste auf der gewählten Zeile. Prüfe die gewählte Instanz beim Serverwechsel. Die Desktop-Anleitung beschreibt Installation, native Tastenkürzel und Updates; die Berechtigungen für Seiten und Tickets gelten weiterhin.

## Arbeit finden und Tastaturaktionen verwenden {#search-and-shortcuts}

Öffne die Befehlspalette mit **Suchen** in der Symbolleiste oder auf dem Smartphone mit der Suchschaltfläche der Leiste unten am Bildschirm. Suche nach einem eindeutigen Titel oder einer Ticketkennung und wähle ein Ergebnis. Ergebnisse sind auf Arbeit beschränkt, auf die dein Konto zugreifen kann; eine bekannte Kennung gewährt keinen Zugriff auf ein anderes Projekt. Der Befehl Dokumentation öffnet das öffentliche Handbuch in deiner aktuellen Sprache. Auf einer selbst gehosteten Instanz öffnen dieser Befehl und das Menü Hilfe das offizielle Handbuch auf `www.minddy.app` in einem neuen Tab, ebenso die Links zum Handbuch in den Einstellungen.

Vor der Eingabe zeigt **Zuletzt geöffnet** die letzten fünf Tickets, Ziele, Seiten, Pull Requests und Routinen, die du geöffnet hast, die neuesten zuerst, egal ob über die Palette oder an einer anderen Stelle in minddy. Was schon auf dem Bildschirm ist, fehlt darin: `Enter` bringt dich also zum vorherigen Element zurück. Diese Liste bleibt in deinem Browser: Ein anderes Gerät hat seine eigene, und beim Abmelden wird sie gelöscht.

Deine Eingabe ergibt eine einzige Liste mit dem besten Treffer zuerst, unabhängig von der Art der Ergebnisse. Auf den Namen eines Projekts, einer Einstellung, einer Seite oder eines Ziels folgt rechts in der Zeile die Art. Ein Treffer im Titel zählt am meisten, dann andere Suchbegriffe wie Synonyme, dann der Text einer Seite. Bei gleich guten Treffern stehen Befehle vorn, und das Projekt, in dem du dich befindest, was du oft öffnest und was sich kürzlich geändert hat, rücken nach oben. Alle deine Wörter müssen passen, aber eines davon kann das Projekt oder die Art nennen: `aurora einstellungen` findet die Einstellungen des Projekts Aurora. Auch die Anfangsbuchstaben eines Befehls funktionieren, etwa `nt` für **Neues Ticket**, und kleine Tippfehler in Wörtern ab vier Buchstaben werden korrigiert.

Sobald du tippst, findet die Palette auch Routinen, Pull Requests, Ansichten und Benachrichtigungen aus dem **Posteingang**; in der Liste vor der Eingabe erscheinen sie nicht, außer Pull Requests und Routinen unter **Zuletzt geöffnet**. Routinen und Pull Requests erscheinen, wenn dein Plan sie enthält, und Pull Requests umfassen die 100 zuletzt aktualisierten deiner verknüpften Repositorys. Ansichten umfassen **Meine Tickets** und das Projekt, in dem du dich befindest. Wählst du eine Routine, einen Pull Request oder eine Ansicht, öffnet sie sich. Wählst du eine Benachrichtigung, öffnet sich der **Posteingang** auf dem Tab, der sie auflistet, **Ungelesen** oder **Alle**, scrollt zu ihr und hebt sie kurz hervor; sie bleibt ungelesen, bis du sie öffnest. Projekte, die du ausgeblendet hast, bleiben aus diesen Ergebnissen heraus.

Auch was du verknüpfst, wählst du in der Palette. Eine Beziehung hinzufügen, ein Ticket mit einem Pull Request oder einen Pull Request mit einem Ticket verknüpfen und eine Seite als Ressource anhängen öffnet sie nur mit den Elementen, die du wählen kannst, und ihr Suchfeld sagt, was du gerade auswählst. Bei einer Beziehung wählst du zuerst die Art im Menü; die Palette zeigt dann die Tickets und Ziele, die sie annehmen können. Ein gewähltes Element wird verknüpft; Escape schließt die Palette, ohne etwas zu verknüpfen.

Drücke Command+K unter macOS oder Strg+K unter Windows/Linux, um die Befehlspalette zu öffnen; Command/Strg+P ist ein alternatives Anwendungskürzel. Außerhalb bearbeitbarer Texte öffnet ? die Kürzelhilfe und C die Ticketerstellung. Auf einer Ticketkarte unter dem Mauszeiger oder an den unterstützten Detailfunktionen öffnet S den Status, P die Priorität, E den Aufwand, A die zuständige Person, L die Kategorien, D das Fälligkeitsdatum und O das Ziel. R fügt an denselben Stellen, auf der Seite eines Ziels und im Formular für ein neues Ticket eine Beziehung hinzu: Wähle die Beziehungsart und dann das andere Ticket oder Ziel. Gehört die Karte zu einer Auswahl, ändern diese Tasten alle ausgewählten Tickets; zuständige Person, Ziel, Kategorien und Beziehungen gelten nur für die ausgewählten Tickets aus dem Projekt dieser Karte. Auf einer Karte unter dem Mauszeiger übergibt Umschalt+P den Umsetzungs-Prompt des Tickets an die erste mit minddy MCP verbundene Agent-App oder kopiert ihn, wenn keine verbunden ist, und Umschalt+A startet sofort den [Code-Agenten](/docs/code-agent) von minddy für das Ticket: auf diesem Computer, wenn er den Agenten ausführen kann, sonst auf dem ersten deiner Computer, der online ist. Kann keiner deiner Computer ihn ausführen, sagt dir eine Meldung das. Auf der Seite eines Pull Requests übergeben dieselben beiden Kürzel seine Korrektur, wenn ihn etwas blockiert, sonst seine Prüfung. Auf einer Karte unter dem Mauszeiger öffnet Umschalt+@ den Assistenten im Modus **Code** für dieses Ticket, mit leerem Nachrichtenfeld, in das du sofort schreiben kannst; brauchst du für @ schon Umschalt oder Option, drücke Option+Umschalt+2 unter macOS oder Alt+Umschalt+2 unter Windows/Linux. Sind mehrere Tickets ausgewählt, gelten Umschalt+A und Umschalt+@ für alle. Umschalt+C führt zu einem Kommentarfeld, bereit zur Eingabe, mit dem Verlauf bis zur neuesten Nachricht gescrollt: dem einer Ticketkarte unter dem Mauszeiger oder einer Zeile unter dem Mauszeiger in der Liste der Ziele, des Feedbacks, der Pull Requests, der Seiten oder der Triage, oder, wenn nichts unter dem Mauszeiger liegt, dem des angezeigten Tickets, Ziels, Feedbacks, Pull Requests oder der angezeigten Seite. Eine Seite öffnet dafür ihr Panel **Aktivität**. Umschalt+C wirkt nur auf dieses eine Element, auch wenn die Karte zu einer Auswahl gehört. Auf der Seite eines Ziels und im Formular für ein neues Ziel öffnet S seinen Status, A die verantwortliche Person, D sein Zieldatum und C seine Farbe; dort erstellt C kein Ticket. Diese Einzelbuchstaben unterbrechen keine Eingabe in einem Eingabefeld, Textbereich oder Inhaltseditor. Command/Strg+Umschalt+K für das Aufgabennotizbuch funktioniert auch beim Tippen, ebenso Command/Strg+Umschalt mit einer Pfeiltaste, die den Tab oder die Option der Seitenleiste wechselt, außer in einer Seite, im Aufgabennotizbuch oder in einer Beschreibung: Dort markiert das Kürzel Text. Navigationsfolgen wie G, dann H (Startseite) und G, dann I (Posteingang) verwenden zwei nacheinander gedrückte Tasten. G, dann W führt nur innerhalb eines Projekts zu den Seiten. G, dann A öffnet das Panel von Numo, G, dann J öffnet den Code-Agenten, also den Assistenten im Modus **Code**, und G, dann C öffnet die [Seite „Agenten“](/docs/code-agent#agents-page); die Befehlspalette listet ihn als **Code-Agent**, in der Desktop-App oder sobald du ein Projekt hast, in das du schreiben darfst. Im vergrößerten Numo-Panel landet eine schnelle Tastenfolge stattdessen im Eingabefeld von Numo (auf der Seite „Agenten“ im Nachrichtenfeld der Unterhaltung), und eine einzelne Taste löst ihr Kürzel nach einer kurzen Pause aus ([an Numo schreiben](/docs/numo#work-with-numo)).

Um eine Einstellung zu erreichen, gib ihren Namen in der Befehlspalette oder im Filterfeld oben in der Seitenleiste der Einstellungen ein. Beide finden jede Einstellungskarte und einzelne Einstellungen wie Sprache, Design, jede Palette, Transparenz und die beiden Schalter von **Ticket starten**. Ein gewähltes Ergebnis öffnet den passenden Einstellungstab, scrollt zur Karte oder Zeile und hebt sie hervor. Command+T unter macOS oder Strg+T unter Windows/Linux öffnet die Palette für einen neuen Tab; eine dort gewählte Einstellung öffnet sich in einem neuen App-Tab. In einem Projekt bietet sie außerdem **Neue Seite** an: Damit erstellst du eine Seite in diesem Projekt und öffnest sie in einem neuen Tab. Englische und französische Suchbegriffe funktionieren unabhängig von der Sprache der Oberfläche.

Command+F unter macOS oder Strg+F unter Windows/Linux durchsucht die Seite oder das Aufgabennotizbuch auf dem Bildschirm mit der [Leiste zum Suchen und Ersetzen](/de/dokumentation/pages#find-and-replace) von minddy. Auf anderen Bildschirmen und wenn ein anderer Dialog über der Seite geöffnet ist, öffnet es die Suche des Browsers.

Lies in der Tastenkürzelhilfe die Befehle für deine Plattform. Öffne sie mit `?`, über die Befehlspalette oder mit **Tastaturkürzel** im Menü **Hilfe** unten in der Symbolleiste. minddy unterscheidet Anwendungskürzel, Aktionen für Ticketeigenschaften und native Desktop-Kürzel für Tabs oder Fenster. Prüfe vor einem Befehl den Fokus: Schreiben im Editor und Handeln am umgebenden Ticket sind verschiedene Kontexte.

![Suchergebnisse für die Kennung eines Demo-Tickets.](/documentation/de/work-search.webp)

### Reihenfolge der Tickets in der Suche {#issue-search-order}

In der Befehlspalette werden Tickets danach geordnet, wie gut sie zu deiner Eingabe passen, auch wenn sie sich öffnet, um ein Ticket für eine Beziehung, ein Duplikat, einen Pull Request oder ein Feedback auszuwählen. Bei ähnlich guten Treffern entscheidet der Status: **In Bearbeitung** und **In Prüfung** rücken ein Ticket leicht nach oben, **Triage**, **Erledigt**, **Abgebrochen** und **Duplikat** nach unten. Ein solches Ticket steht daher nur vor einem offenen, wenn es deutlich besser passt. Vor der Eingabe sind die Tickets nach Status geordnet, wie unten beschrieben.

`@`-Erwähnungen, das Menü **Kontext hinzufügen** → **Ticket** von Numo und die Suche, die Numo und MCP-Agenten nutzen, zeigen zuerst Tickets **In Bearbeitung** und **In Prüfung**, dann Tickets in **Backlog** und **Zu erledigen**. Tickets in **Triage**, **Erledigt**, **Abgebrochen** und **Duplikat** stehen immer am Ende und bleiben auswählbar. Innerhalb jeder Gruppe kommt der beste Texttreffer zuerst.

Überall stellt eine vollständig eingegebene Kennung wie `MIN-42` dieses Ticket an den Anfang, unabhängig von seinem Status.

### Tickets inhaltlich suchen {#search-by-meaning}

Beschreibt eine Suchanfrage die Arbeit, statt sie zu benennen, findet die Ticketsuche auch inhaltlich ähnliche Tickets, selbst wenn sie andere Wörter verwenden. So kann „Anmeldung scheitert nach dem Zurücksetzen des Passworts“ ein Ticket mit dem Titel „Sitzung geht bei Passwortänderung verloren“ finden. Das gilt für die Befehlspalette, `@`-Erwähnungen in Beschreibungen, Seiten, Kommentaren und im Eingabefeld von Numo, die Beziehungsauswahl, **Als Duplikat markieren…** in der Triage, **Ein Ticket verknüpfen** an einem Pull Request, das Menü **Kontext hinzufügen** → **Ticket** von Numo und **Mit bestehendem Ticket verknüpfen** bei Feedback.

Textübereinstimmungen und exakte Kennungen stehen immer zuerst und behalten ihre Reihenfolge. Kurz nachdem du aufgehört hast zu tippen, werden höchstens fünf inhaltlich gefundene Tickets unter **Inhaltlich verwandt** dahinter angefügt. Bis sie da sind, zeigt die Zeile **Inhaltliche Suche…**, dass die Suche noch läuft (in der Befehlspalette nur, wenn kein Textergebnis passt). Wird keines gefunden, steht dort **Kein inhaltlich verwandtes Ticket**; ein Menü `@` ohne Textübereinstimmung schließt sich stattdessen. Ein bereits angezeigtes Ticket wird nicht wiederholt, und die hervorgehobene Zeile verschiebt sich nicht. Jede Auswahl behält ihre eigenen Regeln, daher erscheinen nur Tickets, die sie ohnehin anbieten konnte: Die Beziehungsauswahl bietet zum Beispiel weiterhin nur noch nicht verknüpfte Tickets desselben Projekts an. Die Befehlspalette durchsucht die Projekte, die du lesen kannst, bis zu den 25 zuletzt aktualisierten; ihre Aktionen für Mehrfachauswahl nutzen die inhaltliche Suche nicht.

Für die inhaltliche Suche gelten diese Grenzen:

- Die Suchanfrage braucht mindestens zwei Wörter oder ein Wort mit mindestens sechs Buchstaben. Kennungen wie `MIN-42`, `#42` oder `42` sowie sehr kurze Anfragen nutzen nur die Textsuche.
- Sie stützt sich auf den Index, den Smart Fill aus Titel und Beschreibung der Tickets aufbaut. Ein noch nicht indexiertes Ticket oder eines, dessen Autor [**Tickets indexieren**](/docs/issues#smart-fill-preferences) ausgeschaltet hat, wird nur über seine Wörter gefunden. Tickets im Papierkorb erscheinen nie.
- Hast du **Tickets indexieren** unter **Kontoeinstellungen** → **Smart Fill** → **Ticketindexierung** ausgeschaltet, vergleichen deine Suchen nur Wörter. Dasselbe gilt, wenn dein KI-Budget erschöpft ist oder wenn der Anbieter nicht innerhalb weniger Sekunden antwortet. Die Textergebnisse bleiben, und es wird kein Fehler angezeigt.
- Eine `@`-Suche, deren Text bereits zu einer Person, einem Projekt oder einer Seite passt, wird nicht inhaltlich gesucht. In einem Projekt mit mehr als 3.000 indexierten Tickets werden nur die 3.000 zuletzt indexierten verglichen; die übrigen werden über ihre Wörter gefunden.

Jede neue Suchanfrage nutzt einen KI-Aufruf, der zu deinem Anteil **Automatisierungen** zählt und im Nutzungsverlauf als **Ticketsuche** erscheint. Eine innerhalb von etwa 15 Minuten wiederholte Anfrage wird normalerweise nicht erneut berechnet.

### Mit der Tastatur bewegen {#keyboard-navigation}

Beim ersten Drücken von Tab auf einer Seite erscheint **Zum Inhalt springen**: Drücke Enter, um die Seitenleiste zu überspringen und direkt zur Seite zu gelangen. Solange du dich mit Tab bewegst, ist das fokussierte Element in der Akzentfarbe umrandet; der Rahmen verschwindet, sobald du klickst. Auf einem Board erreicht Tab jede Ticketkarte: Enter öffnet das Ticket, und die oben beschriebenen Einzeltasten-Aktionen (S, P, E …) wirken auf die fokussierte Karte wie auf eine Karte unter dem Mauszeiger.

### Ein entsprechendes sichtbares Steuerelement verwenden {#shortcut-alternatives}

Ticketfelder bieten neben Tastaturaktionen sichtbare Eigenschaftsauswahlen. Verwende diese auf mobilen Geräten oder wenn Browser beziehungsweise Betriebssystem ein Kürzel abfangen. Schließe ein Overlay oder setze den Fokus auf die vorgesehene Fläche zurück, bevor du eine andere Aktion versuchst.

Die Suche kann ein Ticket finden, das in der aktuell gefilterten Ansicht fehlt. Fehlt ein Ergebnis, prüfe Projekt, Konto und Instanz und verwende eine eindeutigere Suchanfrage. Erstelle kein Duplikat, nur weil das aktuelle Board das Ticket ausblendet. Die öffentliche Dokumentation hat eine eigene lokalisierte Textsuche, unabhängig von Numo und der Anbieterkonfiguration.
