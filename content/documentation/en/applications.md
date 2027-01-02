---
{
  "id": "applications",
  "locale": "en",
  "title": "Web, mobile and desktop apps",
  "shareHighlights": [
    {
      "text": "apps",
      "tone": "sky",
      "icon": "computer"
    }
  ],
  "summary": "Use minddy in a browser, install the iOS app, the web app or the desktop app and configure device notifications.",
  "topic": "Account and apps",
  "type": "guide",
  "audiences": [
    "member",
    "operator"
  ],
  "workflows": [
    "A10",
    "A11",
    "A12",
    "A03",
    "A13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 36,
  "sourceRevision": 36,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-29",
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
      "components/mobile-navigation.tsx",
      "components/auth/auth-entry.tsx",
      "components/issue-side-panel.tsx",
      "components/assistant-panel.tsx",
      "public/sw.js",
      "components/marketing/android-install-steps.tsx",
      "app/(marketing)/download/[platform]/page.tsx",
      "content/knowledge/desktop-and-speed.md",
      "app/(marketing)/download/page.tsx",
      "components/settings/account-desktop-section.tsx",
      "docs/linux-desktop.md",
      "components/settings/account-push-devices-section.tsx",
      "lib/desktop/notification-capabilities.ts",
      "lib/query-snapshot-budget.ts",
      "lib/query-persistence.ts",
      "lib/desktop/renderer-recovery.ts",
      "desktop/src/main.ts",
      "lib/query-retention.ts",
      "lib/pull-request-tab-labels.ts",
      "lib/desktop/window-stall-recovery.ts",
      "lib/desktop/local-recovery-load.ts",
      "scripts/desktop-renderer-hang.integration.mjs",
      "lib/use-desktop-notifications.ts",
      "lib/use-desktop-notifications.test.ts",
      "lib/query-provider.tsx",
      "lib/navigation-working-set.ts",
      "lib/query-storage-writes.test.ts",
      "lib/local-snapshot-security.test.ts",
      "components/settings/account-settings-page.tsx",
      "components/desktop/server-choice.tsx",
      "components/desktop/server-choice-entry.tsx",
      "lib/desktop/server-choice.ts",
      "desktop/src/menu.ts",
      "components/auth/auth-chrome.tsx",
      "lib/desktop/window-material.ts",
      "components/ui/mobile-sheet.tsx",
      "lib/sheet-swipe-dismiss.ts",
      "mobile/README.md",
      "components/mobile/shell.tsx",
      "components/mobile/ai-consent-gate.tsx",
      "lib/mobile/ai-consent.ts",
      "lib/server/ai-consent.ts",
      "components/settings/account-mobile-section.tsx",
      "lib/mobile/haptics.ts",
      "lib/apple-app-site-association.ts",
      "lib/mobile/public-links.ts",
      "lib/native-app.ts",
      "lib/desktop/server-origin.ts",
      "lib/server/push/instance-vapid.ts",
      "app/globals.css",
      "lib/server/push/routing.ts",
      "components/device-presence.tsx",
      "desktop/src/updater.ts",
      "components/app-update-action.tsx"
    ]
  },
  "review": {
    "revision": 36,
    "fact": "agent:claude-code (MIN-1442: the iOS app retries its offline screen when it returns to the foreground; checked against mobile/ios/App/App/MinddyViewController.swift and in the iOS simulator with a local server that closes its connections; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1410: a desktop window stopped by another program reopens its last screen; checked against lib/desktop/renderer-recovery.ts and by sending SIGTERM to the window of a development build; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1412: opening the sidebar on a narrow viewport; checked against components/mobile-menu-button.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1368: Later and Skip this version for app updates, nothing installed when quitting, Later on the Microsoft Store reminder; checked against desktop/src/updater.ts, components/app-update-action.tsx and messages/*.json; covered by unit tests; no packaged update run; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1341: one device per notification, the desktop app, then the phone, then the browser among those in use, checked against lib/server/push/routing.ts and components/device-presence.tsx; covered by unit tests and a run against the preview database with a simulated desktop app and phone; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1297: minddy Cloud card above the choices of Self-host minddy, and the Use minddy Cloud and Delete the local instance rows of the desktop settings, checked against components/desktop/server-choice.tsx and components/settings/account-desktop-section.tsx; no figure affected); agent:claude-code (MIN-1246: the public Android guide now shows three steps, checked against components/marketing/android-install-steps.tsx; figure recaptured); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against lib/server/ai-consent.ts and messages/en.json); agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-856: #platforms sentence on a self-hosted server without APNs or WNS, checked against components/settings/account-push-devices-section.tsx and lib/server/push/instance-vapid.ts; no browser walkthrough; no figure affected); agent:claude-code (MIN-1143: desktop HTTP on a private IPv4 address after a warning, checked against lib/desktop/server-origin.ts and components/desktop/server-choice.tsx; no screenshot in scope; no operator rehearsal); agent:claude-code (MIN-1135: the iOS app section links its App Store listing, and the web-app figure now shows the Android steps, since the download pages send iPhone and iPad to the App Store instead of the Safari guide; checked against lib/desktop/install-prompt.ts, components/marketing/download-platform-cards.tsx, components/marketing/mobile-pwa-install-guide.tsx and app/(marketing)/download/[platform]/page.tsx; install-the-pwa-workflow recaptured on 2026-12-10 from the local candidate and inspected; other figures kept with their capture dates); agent:claude-code (Capacitor 9 update: the iOS app now needs iOS 16 or later, as Capacitor 9 raises its minimum deployment target; checked against mobile/ios/App/App.xcodeproj/project.pbxproj (IPHONEOS_DEPLOYMENT_TARGET = 16.0) and mobile/ios/App/CapApp-SPM/Package.swift; only the version number changed; no figure affected); agent:claude-code (MIN-1020: iOS fills in the saved password, offers a strong one at sign-up and fills in the Passwords app's two-factor code, on minddy Cloud only; checked against mobile/ios/App/App/App.entitlements and lib/apple-app-site-association.ts; not verified on a device, as AutoFill needs the signed build and the served association file; no figure affected); agent:claude-code (MIN-1025: a device leaves the push list when its session ends, by signing out on it or from another device, and registers again at the next sign-in; checked against supabase/migrations/20270109200132_push_subscription_session.sql, app/api/account/push-subscriptions/route.ts and components/push-service-worker.tsx; no browser walkthrough; no figure affected); agent:claude-code (MIN-973 iOS app: new ios-app section with sign-in, server choice, offline screen, universal links, push, vibrations, purchases hidden and AI consent, and the iOS app in the PWA and notification passages; checked against mobile/README.md, components/mobile/shell.tsx, components/auth/auth-chrome.tsx, components/mobile/ai-consent-gate.tsx, lib/mobile/ai-consent.ts, lib/server/ai-consent.ts, components/settings/account-mobile-section.tsx, lib/apple-app-site-association.ts and the catalogs; not walked through on a device or on the App Store listing; 3 figures captured on 2026-11-13 from the local candidate in a phone-sized page with the shell bridge stubbed, inspected in all six locales; earlier figures kept with their capture dates); agent:claude-code (MIN-896 bottom sheets closed by a downward swipe, after the list scrolls back to its top; checked against components/ui/mobile-sheet.tsx and lib/sheet-swipe-dismiss.ts and their tests; not checked on a physical phone; rest of the article unchanged since the previous review; no figure recaptured, existing figures do not show the gesture); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 4 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-907 phone menu opened from the bottom bar as a sheet, and the desktop app's first launch on the single sign-in and sign-up screen: checked against components/mobile-navigation.tsx, components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx and desktop/src/main.ts; no browser walkthrough; existing figures do not show the bottom bar or the sign-in screen and were kept); agent:claude-code (MIN-907 store submission prep: the browser-install passage no longer states that minddy has no App Store app, ahead of the iOS app; checked against messages/*.json DownloadMobile.noteBody; no figure affected); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1163: Use minddy Cloud now under the three choices of Self-host minddy, and Open local minddy above them when the app installed an instance; checked against components/desktop/server-choice.tsx, desktop/src/main.ts and messages/*.json; not walked through in the desktop app; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1165: the AI features sheet and switch no longer appear where no AI serves the account, as on a server without an AI provider; checked against components/mobile/ai-consent-gate.tsx, components/settings/account-mobile-section.tsx and lib/use-ai-availability.ts; not walked through on a device; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1442 sentence, self-written in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (en MIN-1410 sentence, self-written in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (en MIN-1412 passages self-written with catalog UI labels in the locale's register and glossary; agent review, not human acceptance); agent:claude-code (en MIN-1368 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1341 one-device passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1246 figure text reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1251 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1207 rail and sidebar passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-856 self-hosted sentence, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1143 passages; self-reviewed against the catalog labels; agent review, not human acceptance); agent:claude-code (en MIN-1135 App Store link, figure alt and caption with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1020 iOS AutoFill sentence in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1025 sentence on devices leaving the push list at sign-out, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-973 iOS app section and passages, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en changed passage on closing bottom sheets, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-907 phone menu and desktop first-launch passages, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-907 browser-install sentence, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1163 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1165 sentence on the AI features switch without AI, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-29"
  },
  "related": [
    "issues"
  ],
  "aliases": [
    "web-and-mobile",
    "install-the-pwa",
    "desktop-app",
    "desktop-and-speed",
    "devices-and-notifications",
    "ios-app"
  ],
  "tags": [
    "Work in a browser or on a small screen",
    "Install the iOS app",
    "Install the web app on a phone or tablet",
    "Install and manage the desktop app",
    "Enable notifications on a device"
  ],
  "figures": [
    {
      "id": "web-and-mobile-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/web-and-mobile-workflow.webp",
      "alt": "Mobile issue panel with localized title, description, properties and comment composer.",
      "caption": "On a narrow screen, issue details occupy a responsive panel. Use the close button to return to the project; Numo remains reachable through its floating button.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        438,
        1032
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "ios-app-sign-in",
      "kind": "screenshot",
      "src": "/documentation/en/ios-app-sign-in.webp",
      "alt": "The iOS app's Log in or sign up screen with the email field, the Apple, Google and GitHub buttons and Self-host minddy.",
      "caption": "In the iOS app, Self-host minddy follows the sign-in services. Apple's and the system's sign-in sheets are not part of this capture.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-11-13",
      "viewport": [
        386,
        502
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "ios-app-ai-consent",
      "kind": "screenshot",
      "src": "/documentation/en/ios-app-ai-consent.webp",
      "alt": "The Use AI features? sheet in the iOS app, with Not now and Allow.",
      "caption": "The question asked once on each device before any AI feature. Not now keeps the AI features off in the app.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-11-13",
      "viewport": [
        442,
        493
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "ios-app-mobile-preferences",
      "kind": "screenshot",
      "src": "/documentation/en/ios-app-mobile-preferences.webp",
      "alt": "The Mobile app group of the iOS app's preferences, with the Vibrations and AI features switches.",
      "caption": "This group appears in the iOS app only. AI features changes the answer given to the first-launch question.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-11-13",
      "viewport": [
        418,
        305
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "install-the-pwa-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/install-the-pwa-workflow.webp",
      "alt": "minddy’s illustrated Android guide: open minddy in Chrome, add it to the Home screen, then sign in.",
      "caption": "The public guide illustrates the three Android steps. These are instructional illustrations rendered by minddy, not screenshots of a browser.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-12-23",
      "viewport": [
        1288,
        554
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "devices-and-notifications-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/devices-and-notifications-workflow.webp",
      "alt": "Push settings showing browser permission blocked and no registered device.",
      "caption": "This browser blocks notifications. Restore site permission before trying to register this device.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        195
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "devices-and-notifications-registered-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/devices-and-notifications-registered.webp",
      "alt": "An active browser push device registered to the account, with its actual last-send date.",
      "caption": "The account has an active registered browser device. The list shows its registration and last-send dates. Browser permission and operating-system settings still determine whether a banner appears.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        208
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "desktop-renderer-recovery",
      "kind": "screenshot",
      "src": "/documentation/en/desktop-renderer-recovery.webp",
      "alt": "Local recovery page after a forced renderer crash, with Reload window and Check server settings controls.",
      "caption": "Recovery page in the macOS development app with an isolated profile and demonstration server. The native shell uses English labels in every language.",
      "revision": 36,
      "reviewed": true,
      "capturedAt": "2026-10-28",
      "viewport": [
        1280,
        860
      ],
      "theme": "light",
      "padding": 0,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "web-and-mobile-workflow",
    "ios-app-sign-in",
    "ios-app-ai-consent",
    "ios-app-mobile-preferences",
    "install-the-pwa-workflow",
    "devices-and-notifications-workflow",
    "devices-and-notifications-registered-workflow",
    "desktop-renderer-recovery"
  ]
}
---

Access the same instance from a browser, the iOS app, an installed web app or the desktop app. Choose the installation steps for your device, then check connectivity, updates and notification permissions for that platform.

## Work in a browser or on a small screen {#web-and-mobile}

Open your instance address and sign in to that instance. On a narrow viewport, open the sidebar with the menu button at the top left of the page to choose a project, then open an issue from its list or board. Read details in the responsive panel, change the intended field or add a comment, and wait for the save result before closing it. Close the detail panel to return to the list; its mobile presentation differs from a wide desktop layout.

On a phone, menus, pickers and dialogs open in a bottom sheet. Close one with its close button or by swiping it down; when its list is scrolled, the swipe first scrolls it back to the top.

Open Numo through its floating button or contextual issue action. Check the issue context in the composer. Close one panel before navigating when another overlays the content you need. Use explicit buttons and menus instead of assuming hover actions or desktop shortcuts are available on touch devices.

### Keyboard and connectivity {#access}

Keyboard users can focus controls and use the command palette for navigation and common actions. A visible send button remains an alternative to keyboard submission. Follow the shortcut shown by the app for your platform.

The installed web app and browser require network access for project data and writes. The service worker handles push and does not implement an offline data cache. After a connection failure, inspect whether the change persisted before repeating it. Installing the PWA does not create a separate account or bypass instance permissions.

![Mobile issue panel with localized title, description, properties and comment composer.](/documentation/en/web-and-mobile-workflow.webp)

## Install the iOS app {#ios-app}

On iPhone and iPad, install minddy from the [App Store](https://apps.apple.com/us/app/minddy/id6833584790). The app needs iOS 16 or later. It shows the interface of the server it is connected to, minddy Cloud or your own instance, so new minddy features reach it without an app update.

On the first launch, a few slides present minddy; **Get started** leads to **Log in or sign up**. Enter your email address and choose **Continue**, or use **Continue with Apple**, **Continue with Google** or **Continue with GitHub**. Apple opens its own sign-in sheet; Google and GitHub open the system's sign-in sheet over the app and return to it when you finish. The rest of the sign-in follows the same steps as on the web; see [Create an account and sign in](/docs/accounts#account-access). With minddy Cloud, iOS fills in the password saved for minddy, offers a strong password when you create your account, and fills in the two-factor code that the Passwords app keeps for minddy.

To use a self-hosted instance, tap **Self-host minddy** under the sign-in options. On **Connect to your server**, enter the instance address in **Server address** and tap **Connect**. Remote servers require HTTPS; an address typed without a scheme uses HTTPS. **Back** returns to the sign-in screen, and when the app is on a self-hosted server, **Use minddy Cloud** returns to Cloud. Accounts belong to their instance: sign in with the account of the server you chose. **Self-host minddy** appears on the sign-in screen only, so sign out first to change server.

If the server does not answer, the app shows **Can't connect to the server**, or **You're offline** when the device has no network. **Try again** reloads the page, and the app also retries on its own when the network comes back or when you return to the app. **Change server** opens **Connect to your server**.

![The iOS app's Log in or sign up screen with the email field, the Apple, Google and GitHub buttons and Self-host minddy.](/documentation/en/ios-app-sign-in.webp)

### Links, notifications, vibrations and billing {#ios-app-operation}

A link to `www.minddy.app` tapped in Mail, Messages or Notes opens the app on that page, whether it was running or not: an issue, a project, a page, or an email link that confirms your account, resets your password or accepts an invitation. Links to billing, the public website, this manual and public share links still open in the browser. Links to a self-hosted instance open in the browser, and while the app is connected to a self-hosted server, a minddy Cloud link opens in Safari. Inside the app, links to the public website, such as pricing, the manual or the legal pages, open in a Safari sheet over the app.

To receive push notifications, open **Account settings** → **Notifications** in the app and turn on **Notify this device**. iOS asks for permission the first time; notifications then arrive even when the app is closed. Tapping one opens the issue, page or other item it is about. If iOS blocks notifications, **Open Settings** opens minddy's notification settings in the Settings app. See [Enable notifications on a device](#devices-and-notifications).

The app vibrates lightly when you pick an option, flip a switch or copy something, and more strongly when you create an issue or objective, complete an issue or send a comment. To turn this off, open **Account settings** → **Preferences** → **Mobile app** and turn off **Vibrations**. The setting belongs to your account, so it follows you to your other phones.

The app sells nothing. It does not show the billing page, plans or upgrade buttons, and a feature your plan does not include says so without offering an upgrade. Manage your subscription in a browser, on minddy's website; the app recognizes your plan once you sign in.

### Allow or decline the AI features {#ios-app-ai}

Numo, Smart Fill, dictation and search send the content they work on (issue text, comments, pages, recordings) to the provider of the AI model the instance uses. Before the first such request, the app asks **Use AI features?** once on each device, after sign-in and the getting-started steps. The privacy policy, linked from the sheet, names the providers. Choose **Allow** to use the AI features, or **Not now** to keep them off in this app. Closing the sheet without choosing asks again at the next launch. Signing out clears the answer from the device. Signing back in to an account that already answered restores its answer without asking; an account that never answered is asked.

If you decline, the app starts no AI work: sending a message to Numo, dictating or asking another AI feature shows the sheet again so you can allow it from there. A new issue is created without Smart Fill, issue search finds issues by their words only, without [search by meaning](/docs/navigation#search-by-meaning), and a Numo mention in a comment gets no answer. The rest of minddy works as usual. The web and the desktop app never ask this question, and declining in the app does not limit what you do there. Your last answer does apply to the AI work minddy runs on your account in the background: after **Not now**, Smart Fill in the projects you own, your scheduled routines and Numo's reminders run no AI.

To change your answer, open **Account settings** → **Preferences** → **Mobile app** and turn **AI features** on or off. Where no AI serves your account, as on a server without an AI provider, the app asks nothing and this switch does not appear.

![The Use AI features? sheet in the iOS app, with Not now and Allow.](/documentation/en/ios-app-ai-consent.webp)

![The Mobile app group of the iOS app's preferences, with the Vibrations and AI features switches.](/documentation/en/ios-app-mobile-preferences.webp)

## Install the web app on a phone or tablet {#install-the-pwa}

On iPhone and iPad, the [iOS app](#ios-app) is the usual choice. The installed web app remains available on Android, and for anyone who prefers the browser.

Open the intended minddy instance in Safari on iPhone or iPad, or Chrome or a compatible Android browser. If a link opened inside another app, open it in the full browser first. Self-hosted users install their own server address.

On iOS, open Share, choose Add to Home Screen, keep Open as Web App enabled and tap Add. Depending on Safari layout, open More before Share; if the action is missing, inspect Edit Actions.

On Android, use an offered installation prompt or the browser menu's Install app or Add to Home screen, then confirm Install. Labels vary by browser. Open the new icon and sign in with the account belonging to that instance. This installs minddy as a web app from the browser.

### Updates, offline access and push {#operation}

Installation does not create an offline project copy. minddy's service worker handles push only and does not cache application requests. Use a network connection and reload to obtain current web content. Notifications additionally require browser support, permission and configured server push; on iOS the installed app is required when prompted. If an installation option is unavailable, use the supported full browser and check whether the instance is already installed.

![minddy’s illustrated Android guide: open minddy in Chrome, add it to the Home screen, then sign in.](/documentation/en/install-the-pwa-workflow.webp)

## Install and manage the desktop app {#desktop-app}

Use the public download page. Choose Apple silicon or Intel on macOS; install through Microsoft Store on Windows; choose an AppImage or signed `deb`/`rpm` matching x64 or ARM64 on Linux. Follow the platform guide and verification instructions for the package. Windows does not provide an `exe` installer. The macOS app requires macOS 13 (Ventura) or later; on an older version, an installed app keeps its current version and receives no further updates.

On the first launch, the app opens minddy Cloud's **Log in or sign up** screen, where you sign in or create your account. To use your own instance instead, click **Self-host minddy** at the bottom of that screen. It opens **Self-host minddy**, with three choices: **Install on this computer** sets up a [local instance](/docs/install-locally#install-locally), **Install on a server** opens the public server installation guide in your browser, and **Use an existing installation** opens a screen that groups the installations you already have. There, **On this computer** opens a minddy folder already on this computer and the app starts it; below it, **Server address** with **Connect** joins a server you run. Remote servers require HTTPS. HTTP works with `localhost` and with a private IPv4 address: for a private address, the app first warns that the connection is not encrypted, and **Connect anyway** connects.

To change server later, choose **Connect to a Server…** in the native minddy menu (press Alt on Windows and Linux to show the menu bar), **Change…** next to **Connected server** in **Account settings** → **Preferences** → **Desktop app**, or **Self-host minddy** at the bottom of the **Log in or sign up** screen. Each brings the app window to **Self-host minddy**; when a self-hosted server is connected, the **minddy Cloud** card above its three choices returns to Cloud. When the app installed minddy on this computer and the window shows another server, **Open local minddy** above those choices starts it again and signs you in. **Back to the app** above the three choices closes this screen, and **Back** on the screens they open returns to them. This screen is built into the desktop app and opens without an Internet connection. Check the destination before signing in: accounts belong to their instance. OAuth uses the system browser and returns to desktop. On a self-hosted server, **Desktop app** also has **Use minddy Cloud**, and **Delete the local instance** when the app installed minddy on this computer.

On macOS and Windows 11, the rail, tabs and window edges show your desktop, blurred, behind the opaque content and sidebar. A window in full screen stays opaque, and the transparency returns when it leaves full screen. To keep the window opaque on this device, turn off **Desktop app transparency** in **Account settings** → **Preferences** → [Appearance](/docs/accounts#preferences).

### Tabs, closing and updates {#desktop-app-operation}

Use the desktop tab controls and command palette to move between work. Follow the displayed platform shortcuts; macOS uses Command where Windows/Linux commonly use Control. Closing the window hides it and keeps the app running. Use Quit to end the application; macOS offers Cmd+Q. Background notification behavior depends on the package and platform capabilities.

The macOS app downloads updates in the background and installs one only when you agree. When an update is ready, **Update** in the sidebar restarts the app on the new version, **Later** asks you again the next day, and **Skip this version** waits for the next one. Quitting the app installs nothing. To get a version you put off or skipped, check for updates again. Windows updates through Microsoft Store; in the app, **Later** hides the reminder until the next day. On Linux, AppImage and `deb`/`rpm` alike, install the next verified release. In the desktop app, **Account settings** → **Preferences** → **Desktop app** shows the connected server and the app version, with an update check where the package supports it. On the web, the same card links to the download page. Check the displayed desktop version after updating and confirm that the intended instance still opens.

### Recover a stopped window {#desktop-renderer-recovery}

If a desktop window crashes, a local recovery page offers **Reload window**. Use it to reopen the last screen on the currently selected server. Unsaved changes may be lost. The app waits for your action instead of repeatedly reloading the failing page. If another program stops the window, such as a cleanup command run by a code agent, the last screen reopens by itself; if that happens again within a minute, the recovery page appears. If the recovery page also fails, the native message asks you to quit and reopen minddy. These native recovery controls currently use English labels.

If a page is still loading after 30 seconds, or a window remains unresponsive for five seconds after the desktop app detects it, a native dialog offers **Wait** and **Recover window**. **Wait** is the default and leaves your work and the current request in place. The dialog closes if loading finishes or the window responds again. If you chose **Wait** and the window still ignores your clicks, the dialog can come back after a minute. Recovering may lose unsaved changes: choose **Recover window** to open the local recovery page, then **Reload window** to return to the last screen.

The optional saved query cache holds up to 2 MiB of query data. If the full cache is too large, minddy keeps complete query results that can be saved, favoring current views and tabs in the tab bar when needed. If that selection still exceeds the limit, the previous local snapshot is removed. Data omitted from the saved cache stays in memory for the session and is fetched again when needed after a restart. Separately saved drafts are unaffected. This cache is not a backup of your work.

To reduce memory use during long sessions, inactive PR details, commit diffs and page bodies are released after one minute and reloaded when needed. Active queries are retained. Tab labels keep only lightweight PR information, so keeping a tab open does not retain its patches.

![Local recovery page after a forced renderer crash, with Reload window and Check server settings controls.](/documentation/en/desktop-renderer-recovery.webp)

## Enable notifications on a device {#devices-and-notifications}

Open notifications in account settings on the device you want to register. Enable notifications and accept the browser or OS permission request. A denied permission must be changed in browser or system settings; repeatedly switching the minddy control cannot override it. The [iOS app](#ios-app-operation) registers directly. In Safari on iPhone or iPad, install and open the web app first when the interface requires it.

Check that the device appears in the list and use its test control. Inspect the last-delivery information. You can disable or remove individual registrations without deleting the account. When you sign out on a device, or its session is ended from another device, it leaves the list and stops receiving this account's notifications. Signing in again on that device registers it again. The categories in **Account settings** → **Notifications** control which events notify you; the in-app Inbox remains available when push is unavailable. With several devices registered, [each notification goes to one of them](/docs/notifications-and-inbox#notification-preferences), the one you are most likely using.

![Push settings showing browser permission blocked and no registered device.](/documentation/en/devices-and-notifications-workflow.webp)

### Platform conditions {#platforms}

Web push requires a supported browser and configured instance push service. Native banners and background delivery differ. The iOS app receives notifications through APNs, even when it is closed. Signed packaged macOS supports APNs; packaged Windows needs its optional WNS helper for background transport. Linux uses the packaged app's background session rather than APNs or WNS.

If the selected server has no APNs or WNS configuration, the desktop app uses local native banners while it is running or hidden. This fallback does not deliver notifications after you quit the app. A self-hosted server does not have APNs or WNS: browsers and the installed web app receive its notifications directly, and the iOS app receives none.

Check OS notification permission, browser installation state and the displayed “not configured” or “unsupported” explanation. A successful test does not guarantee delivery while offline or under every OS background restriction. Keep the application or its configured background service available as required by the platform.

![An active browser push device registered to the account, with its actual last-send date.](/documentation/en/devices-and-notifications-registered.webp)
