---
{
  "id": "notifications-and-inbox",
  "locale": "en",
  "title": "Inbox and notifications",
  "shareHighlights": [
    {
      "text": "Inbox",
      "tone": "sky",
      "icon": "inbox"
    },
    {
      "text": "notifications",
      "tone": "peach",
      "icon": "notification"
    }
  ],
  "summary": "Read unread activity, mentions and invitations in your minddy Inbox, then choose which notification categories reach you and through which channels.",
  "topic": "Plan and find work",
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
    "fact": "agent:claude-code (MIN-1424: opening Inbox clears its notifications from the device and from the others, checked against lib/push/dismiss.ts, lib/push/inbox-seen.ts and lib/server/push/inbox-seen.ts; covered by unit tests and a run with two browsers, not run on an iPhone or a Mac; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: one device per notification, the desktop app, then the phone, then the browser among those in use, checked against lib/server/push/routing.ts and components/device-presence.tsx; covered by unit tests and a run against the preview database with a simulated desktop app and phone; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: pull request notifications, the three groups of switches, one switch per pull request event, and Code agents, checked against lib/server/agent/pr-notify.ts, lib/notification-prefs.ts and components/settings/account-notifications-section.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1294: alerts about the server for administrators, checked against lib/notification-prefs.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/notification-line.ts and messages/en.json; work-inbox recaptured on a local candidate reading the preview database and inspected); agent:claude-code (MIN-1217: new #product-emails section (Getting started, Usage alerts and Announcements switches under Email on the Notifications tab, one onboarding email about an hour after sign-up, usage alert at most once per period and never in the first week, confirmed address only, Unsubscribe page that changes nothing until confirmed, one-click unsubscribe, section hidden without product email), written from lib/product-email-prefs.ts, components/settings/account-email-section.tsx, lib/server/product-email/onboarding.ts, lib/server/product-email/alerts.ts, app/email/unsubscribe/page.tsx, app/api/email/unsubscribe/route.ts and messages/*.json; covered by unit tests, no email sent through a real provider; no figure affected); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1105: Decline replaces Reject, Join opens the project, and invitation answers reach the inviter with no category switch; checked against components/inbox-row.tsx, lib/notification-prefs.ts and messages/*.json; no figure affected); agent:claude-code (MIN-973: the iOS app among the push delivery channels; checked against components/settings/account-push-devices-section.tsx and mobile/README.md; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 1 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the Inbox entry points to include notification search in the command palette, and the preferences section to state that administrators of a self-hosted instance get an unmutable Instance variables notification; no browser walkthrough; figures not reviewed in this pass); agent:claude-code (MIN-914: Numo messages in Inbox, their link targets, recipient rule and Messages from Numo switch, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-924: which routine runs notify the owner, source audit against the change; no browser walkthrough; existing figures checked against the change and kept, not recaptured); agent:claude-code (MIN-907 inbox button in the phone bottom bar with its dot: checked against components/mobile-navigation.tsx and components/app-shell-chrome.tsx; no browser walkthrough; existing figure kept); agent:claude-code (MIN-975: inbox redesign — view picker and More actions menu, actor/sentence/context rows with mention pills, no date groups, invitation buttons with confirmation, swipe actions on phones; source audit against the change; no browser walkthrough; work-inbox.png recaptured on 2026-11-13 from the local candidate (light, six locales, response-only demo notifications, no writes) and inspected); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1424 paragraphs, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1341 one-device passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1341 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1251 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1217 #product-emails section, with catalog UI labels, in the locale's register and glossary; self-written and self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1207 rail and sidebar passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1105 passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-973 iOS app sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-914 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-924 passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-907 phone inbox entry point, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-975 passages, figure alt and caption with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-30"
  },
  "related": [
    "projects",
    "applications",
    "accounts"
  ],
  "aliases": [],
  "tags": [
    "Follow notifications and invitations in Inbox"
  ],
  "figures": [
    {
      "id": "notifications-and-inbox-steps",
      "kind": "screenshot",
      "src": "/documentation/en/work-inbox.webp",
      "alt": "Inbox on the All view with demonstration mentions, assignments and comments: each row names who acted, the issue as a pill, and its title.",
      "caption": "Each row shows who acted, what happened with the issue, and its title. Read rows are dimmed; All lists read and unread notifications.",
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

## Read Inbox {#notifications-and-inbox}

Open Inbox from its icon in the rail along the left edge of the window, from the inbox button in the bar at the bottom of the screen on a phone, or by pressing G then I outside a text field. A red count on the icon adds unread notifications and pending invitations, and on a phone a dot marks the inbox button; an installed PWA shows the same count on its app icon. Inbox opens as a popover, or as a sheet on a phone, and lists notifications newest first, each with its time. Once you type in the command palette, it also finds notifications: choosing one opens Inbox on the view that lists it, Unread or All, and highlights it without marking it read.

Inbox opens on the Unread view. The tabs at the top (a picker on a phone) switch to All, which also lists read notifications, or to Mentions, which keeps only mentions in comments and pages. Each row names who acted (a member, Numo, Smart Fill, an MCP agent, the feedback board or the forge), says what happened with the issue, page, pull request or project shown as a pill, and adds context when there is some, such as the comment excerpt or the issue title. Select a row to open its issue, page or pull request. Opening a notification marks it read. On a phone, swipe a row to the right to mark it read or unread, or to the left to delete it. On a computer, pointing at a row shows Mark as read or Mark as unread, and Mark all as read in the More actions menu next to the picker clears every unread marker. Marking unread restores that activity marker; it does not undo the underlying issue or page change. A notification is a pointer to accessible work, not a replacement for its current content.

Numo can also leave you a message: a short title that names the item it is about, with a sentence or two of context when needed, about something that needs your attention, written by one of your routines or in a conversation where you asked to be told later. It shows the Numo icon, and selecting it opens the issue, objective, page, pull request or routine it is about, or the project when it names none. Numo writes these messages only to you, never to other members, and sends the same message about the same item at most once a day.

A routine notifies you on its own when an occurrence fails, runs out of budget or cannot start. An occurrence that ends normally reaches you only as a message from Numo. See [Routines](/docs/scheduled-routines#runs).

Inbox also follows the pull requests of the repositories linked to your projects. When one opens, everyone in the project is told, except the person who opened it; a pull request opened by a GitHub bot is not announced. You are also told when someone requests your review, and when a pull request of yours is approved, gets a request for changes on GitHub, is merged or fails its CI. A pull request is yours when it was opened from the GitHub or GitLab account [connected to your minddy account](/docs/git#git-accounts-and-repositories), or by the [code agent](/docs/code-agent#code-agent-pull-requests) in one of your conversations. What you do yourself never notifies you, but a pull request your agent opens and a merge done by auto-merge do. While **Auto-fix** works on a failed CI, you hear nothing, unless it gives up. Each pull request keeps a single unread row, the latest news.

When Numo answers an `@Numo` mention in a comment with a question, it posts the question in the thread and you get a notification in Inbox that it is waiting for your answer, with the question as context. Reply in the same thread and Numo carries on.

Delete, shown when you point at a row on a computer, removes that notification after a confirmation, and Delete read in the More actions menu removes every read notification after a confirmation. Both deletions are permanent; unread notifications stay, and the issue, page or pull request a notification points to is not affected.

Pending project invitations appear at the top of the Unread and All views, with Decline and Join buttons. Each asks for confirmation, so check the project and the inviter before you answer; joining then opens the project. When someone accepts or declines an invitation you sent, Inbox tells you; no category switch hides these answers. Legacy Inbox links open the current entry point rather than establishing a separate page.

![Inbox on the All view with demonstration mentions, assignments and comments: each row names who acted, the issue as a pill, and its title.](/documentation/en/work-inbox.webp)

## Choose notification channels {#notification-preferences}

Select Inbox settings in the More actions menu of Inbox, or open Account settings and choose the Notifications tab. Three groups of switches decide what notifies you. Project notifications covers Assignments, Mentions, Comments, Pages and Feedback. Pull request notifications has a switch for each event: New pull requests, Review requests, Approvals, Change requests, Merges and CI failures. Agent notifications covers Code agents, Questions from Numo, Messages from Numo and Routines. Turning a switch off stops future notifications of that kind, in Inbox and on your devices; it does not remove notifications you already received. Code agents acts only on your devices: it turns off the alert you get when [an agent finishes, stops on an error or waits for you](/docs/code-agent#follow-code-turn), which never appears in Inbox. On a self-hosted instance, administrators also get an Instance variables notification when another administrator changes an instance variable; no switch turns it off. They also get the [alerts about the server](/docs/self-hosted-diagnostics#alerts), which have their own switch in the admin dashboard. See [Edit the instance variables](/docs/instance-administration#instance-variables).

The Push notifications section on the same tab lists the devices that receive alerts. Browser, PWA, iOS app or desktop delivery also needs device registration and the operating system's permission. Turning a device off or removing it stops alerts on that device only; your Inbox and its categories are unchanged.

Each notification goes to one device, the one you are most likely using. Among the devices used in the last few minutes, the desktop app comes first, then your phone or tablet, then the browser. The desktop app counts as used while you use the computer, in any app, until you lock it or put it to sleep. A browser counts while you work in the minddy tab. When you aren't using any of them, the notification goes to your phone; if you have none, to the desktop app, then to the browser. When a device can't be reached, the next one gets the notification. It is not sent again later to another device, but it stays in your Inbox. A desktop app that hasn't been updated counts as used as long as it is open, even on a locked computer.

When you open Inbox, its notifications leave the notification center of the device you are on, where your system keeps past alerts. They stay unread in Inbox until you open them or mark them as read. Alerts from code agents stay in the notification center, because Inbox doesn't list them. In the iOS and macOS apps, this requires the latest version of the app.

Your other devices clear the same notifications, but keep those sent after you opened Inbox. A device where minddy is open does it at once. On an iPhone or iPad, iOS decides when, sometimes a few minutes later. A device where minddy is closed does it the next time you open minddy there; this includes an iPhone where you swiped the app away.

If a notification leads to unavailable content, verify whether project membership changed or the object was deleted. For missing push delivery, check device permission and registration using the [device-notification section](/docs/applications#devices-and-notifications); in-app Inbox remains a useful place to inspect activity. Never send session cookies or private notification contents as troubleshooting screenshots.

## Choose the emails you get {#product-emails}

Besides invitations and sign-in links, minddy can email you three kinds of messages, each with its switch under Email on the Notifications tab of Account settings:

- Getting started: one email about an hour after you sign up, with the next step that fits your account: create a first project, add a first issue, or connect a coding agent and install the desktop and iOS apps.
- Usage alerts: an email when your account reaches its monthly AI usage limit, with the date AI features resume. You get it at most once per usage period, and never during your first week.
- Announcements: major new features and betas.

The three are on until you turn them off, and they go only to a confirmed address. Each of these emails ends with an Unsubscribe link, which opens a page where Unsubscribe turns off that kind of email only; opening the link changes nothing by itself. A mail app that shows its own unsubscribe button turns it off in one step. Invitations, sign-in links and your Inbox are not affected. The Email section appears only when the instance sends these emails; see [Enable optional providers deliberately](/docs/instance-configuration#optional-providers).
