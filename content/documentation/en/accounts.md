---
{
  "id": "accounts",
  "locale": "en",
  "title": "Accounts",
  "shareHighlights": [
    {
      "text": "Accounts",
      "tone": "lavender",
      "icon": "user"
    }
  ],
  "summary": "Create your minddy account, protect it with two-factor authentication, recover access, change your preferences and review what deleting it involves.",
  "topic": "Get started",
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
  "revision": 35,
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
    "revision": 35,
    "fact": "agent:claude-code (MIN-1282: after a reset, minddy offers to disconnect the computers, connected apps and API keys that keep their access, and a row of the Sessions group does the same; checked against components/auth/reset-password-form.tsx, components/settings/account-access-row.tsx, lib/server/account-access.ts and their tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: the message-send shortcut is no longer a setting and its passage is gone; checked against components/settings/account-preferences-section.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: Home offers the first steps after the tour is skipped; checked against components/home/home-newcomer.tsx; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/tutorials/registry.tsx and messages/en.json); agent:claude-code (First day of the week now also sets where This week starts in a database filter, checked against lib/page-database-filters.ts and components/pages/page-database-view.tsx; not walked through in a browser; no figure affected); agent:claude-code (MIN-1105: the Invite someone step, the per-invitation Join buttons, created issues only, reader accounts skip the contributor steps, the tour ends in the project, and the share and mentions tutorials; checked against lib/onboarding.ts, components/first-run/onboarding-screen.tsx, lib/feature-tutorials.ts and messages/*.json; not walked through in a browser; no figure affected); agent:claude-code (MIN-1102 accent palettes now also recolor the accent-tinted highlights, and no lavender remains under another accent: `--brand` follows `--primary`, checked against app/tokens.css, app/theme-presets.css and lib/theme-presets.test.ts; not walked through in a browser per palette; no figure shows an accent palette, existing figures kept); agent:claude-code (MIN-1093 the acquisition answer is also kept with the account whatever the cookie choice, checked against components/first-run/profile-setup-screen.tsx, lib/acquisition-survey.ts and its tests; not exercised in a signed-in browser session; no figure shows the question, existing figures kept); agent:claude-code (MIN-1077 the theme, palettes and transparency now follow the account when an open app or tab comes back to the foreground, checked against components/theme-account-sync.tsx, lib/account-appearance-sync.ts, lib/use-account-theme.ts and their tests: the session is refreshed at most once a minute on return, and a change made on another device is applied unless this device has its own appearance write in flight; not exercised on a device; no figure affected, existing figures kept); agent:claude-code (MIN-1056 acquisition question on the first-run profile page, checked against components/first-run/profile-setup-screen.tsx, lib/acquisition-survey.ts and its tests: shown once, only on minddy.app, www.minddy.app and preview.minddy.app, answer sent as PostHog person properties after analytics consent; label checked against messages/en.json; not exercised in a signed-in browser session; no figure shows the question, existing figures kept); agent:claude-code (MIN-1034 feature tutorials: the Tutorials card of Preferences and its Show again button, checked against components/settings/account-preferences-section.tsx, components/tutorials/feature-tutorial.tsx, lib/feature-tutorials.ts and messages/*.json; the tutorials and the button were exercised in a browser on a local candidate against the preview database; no figure shows the card, existing figures kept); agent:claude-code (MIN-1020: Add to password manager next to the enrollment QR code, shown on Apple and Android devices; checked against components/settings/account-security-section.tsx, lib/mfa.ts and messages/*.json; not walked through on a device; no figure recaptured, the figure shows the card before enrollment); agent:claude-code (MIN-973: Self-host minddy in the iOS app and the Mobile app card of Preferences; checked against components/auth/auth-chrome.tsx and components/settings/account-mobile-section.tsx; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 4 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:/root (MIN-765 desktop preview channel removal: source review of components/settings/account-desktop-section.tsx and desktop/src/menu.ts; the Desktop app card no longer lists a preview channel; unchanged evidence retained; no browser walkthrough, no new captures); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-781 self-hosting from the desktop app: source review of components/desktop/server-choice.tsx, desktop/src/local-installer.ts and desktop/src/local-account.ts; the account-access section now states that a local instance installed by the desktop app has no signup; no installation run, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (MIN-881 first day of the week: source review of lib/week-start.ts, components/settings/account-preferences-section.tsx, components/calendar.tsx, lib/routine-schedule.ts, lib/routine-week-order.ts, components/stats/activity-heatmap.tsx and lib/mention-date.ts; new preferences paragraph; localized mention example checked against the parser; no browser walkthrough, no screenshot recaptured, existing figures carried forward unchanged); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 4 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-954 settings split: account settings paths moved from the former AI & Numo tab to the Numo, AI and MCP tabs, checked against components/settings/account-settings-page.tsx, components/settings/account-numo-section.tsx and messages/*.json; no browser walkthrough; existing figures kept, not recaptured); agent:claude-code (MIN-907 single sign-in and sign-up screen, first-run profile page and phone getting-started tour: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx, lib/auth-entry.ts, app/api/auth/lookup/route.ts, components/first-run/first-run-gate.tsx, components/first-run/profile-setup-screen.tsx, components/first-run/onboarding-screen.tsx, lib/first-run.ts and messages/*.json; no browser walkthrough; existing figures do not show these screens and were kept); agent:claude-code (MIN-907 tour follow-up: skip confirmation, final screen with confetti, Home after the tour and the issue step completed on creation, checked against components/first-run/onboarding-screen.tsx, lib/use-onboarding.ts and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-907 four-step tour: the cycles step left the getting-started steps (lib/onboarding.ts ONBOARDING_STEPS, components/sidebar-onboarding.tsx); the phone tour's Back and Skip row, Back from the first step returning to the profile page, and the skip confirmation checked against components/first-run/onboarding-screen.tsx and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-964 tour on every platform: the full-screen getting-started steps now also run on a computer, their actions open dialogs, the issue step offers the CSV import to a project owner on a computer, and the sidebar checklist is gone; checked against components/first-run/first-run-gate.tsx, components/first-run/onboarding-screen.tsx, components/app-sidebar.tsx and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-851: the Discover Numo step is left out for an account without AI, checked against lib/onboarding.ts and lib/use-onboarding.ts; not checked in the running app; no figure recaptured); agent:claude-code (MIN-849: an instance other than minddy Cloud names its server on the address and password steps of the sign-in screen, checked against components/auth/server-badge.tsx, components/auth/auth-entry.tsx, lib/runtime-config.ts and messages/*.json; not walked through in a browser; no figure shows a self-hosted sign-in screen, existing figures kept); agent:claude-code (MIN-1164: two-factor authentication is not offered on the desktop app's local instance, and an earlier enrollment of its managed account is turned off at the app's next sign-in; checked against components/settings/account-security-section.tsx, app/api/account/mfa/route.ts, lib/runtime-config.ts, desktop/src/local-account.ts and their tests; not walked through on a local instance; no figure affected, existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1188: a project created from the getting-started tour opens the issue creation dialog on it, except when a CSV file was chosen for import, checked against components/first-run/onboarding-screen.tsx, components/create-project-wizard.tsx, lib/onboarding.ts and lib/project-created.ts; not walked through in a browser; no figure shows the tour, existing figures kept; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1282 passages written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1333 removal edit; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1354 passages written in English with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1251 passages written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en relative date filter passage, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1105 passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1102 accent palette sentence, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1093 sentence on keeping the acquisition answer with the account, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1077 sentence on applying the appearance on return to the foreground, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1056 sentence on the acquisition question, self-written in English; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1034 feature tutorials sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1020 Add to password manager sentence, with the catalog UI label, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-973 iOS app sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:/root (en MIN-765 removal edit; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-781 changed passages on local instances from the desktop app, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-881 first-day-of-week paragraph with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-954 settings paths with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-907 account-access section rewritten for the single sign-in and sign-up screen and the first-run screens, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-907 tour follow-up tour passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-907 four-step tour passage with Back and Skip, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-964 changed passages on the tour on every platform, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-851 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-849 sentence with the catalog UI label; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1164 two-factor passage for the local instance; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1188 sentence on the issue dialog opening after the tour's project, with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance)",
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
    "Create an account and sign in",
    "Protect your account with two-factor authentication",
    "Recover account access",
    "Change your profile and interface preferences",
    "Control analytics and delete an account carefully"
  ],
  "figures": [
    {
      "id": "account-security-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/account-security-workflow.webp",
      "alt": "Two-factor authentication card with the Turn on button.",
      "caption": "Start enrollment here, then verify the authenticator and store recovery codes privately.",
      "revision": 35,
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
      "src": "/documentation/en/profile-and-preferences-workflow.webp",
      "alt": "Profile header with the avatar and its edit badge, the name and the read-only email.",
      "caption": "Select the avatar to generate or upload one, or the name to rename yourself; the email address stays read-only.",
      "revision": 35,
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
      "src": "/documentation/en/profile-and-preferences-preferences-workflow.webp",
      "alt": "Language selector, the Light, Dark and System theme cards, the light and dark mode palette selectors and the transparency switch.",
      "caption": "Account appearance preferences are separate from the public website language.",
      "revision": 35,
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
      "src": "/documentation/en/privacy-and-account-deletion-workflow.webp",
      "alt": "Deletion preview listing owned projects, issues and members who lose access.",
      "caption": "Read the preview and export wanted data before opening the deletion confirmation.",
      "revision": 35,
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

Your account belongs to the instance where you signed up. Manage sign-in, two-factor authentication, recovery and personal preferences here; review the export and project consequences before deleting it.

## Create an account and sign in {#account-access}

Open the sign-in screen of the instance you intend to use. **Log in or sign up** is one screen for both, at `/login` and `/signup`. Cloud and another self-hosted instance have separate accounts. Available sign-in services and sign-up access depend on the instance's authentication configuration. A local instance installed by the desktop app has no sign-up: the app creates your account and signs you in. See [local instances](/docs/install-locally#install-locally).

The screen starts with your email address and **Continue**. Under **or**, it lists the sign-in services the instance offers, in this order: Apple, Google and GitHub. In the desktop app and the [iOS app](/docs/applications#ios-app), **Self-host minddy** follows them. On an instance other than minddy Cloud, this step and the password steps also name its server, for example **Connected to minddy.example.com**. After **Continue**, minddy checks what the address holds and shows one of these steps. **Change**, next to the address, returns to it.

- **Enter your password**: the address has an account with a password. Enter it and choose **Sign in**. **Forgot your password?** starts [password recovery](#account-recovery).
- **Choose a password**: the address has no account yet. Enter at least eight characters with a lowercase letter (a–z), an uppercase letter (A–Z) and a digit; the requirements are checked as you type. Choose **Create my account**. This step asks for no name, picture or password confirmation.
- **This account has no password**: the account was created through a sign-in service. Continue with the same service, or choose **Set a password**, which opens password recovery for this address.
- **Sign-ups are closed here**: minddy's preview instance creates no accounts. Its button leads to sign-up on minddy.app.

If email confirmation is required, **Check your inbox** follows account creation. Open the message sent by this instance. Follow its link and activate the confirmation button on the page. Opening the link alone does not confirm the account or consume the email token. Then return to the intended application and sign in. Too many address checks in a short time are refused for a while: wait before trying again.

After the first sign-in, a new account opens on **What should we call you?** before the app. Choose **Upload image** or **New Lorelei avatar** for your picture, then enter your username; a name given by a sign-in service is already filled in. Choose **Continue**. This page appears once, on every platform; accounts created before it existed never see it. You can change both later in your [profile](#profile-and-preferences). On minddy Cloud, the page also asks **How did you hear about minddy? (optional)**; choose an answer or leave it empty. Self-hosted instances never ask it. Your answer is kept with your account; it reaches minddy's usage measurement only if you accept analytics cookies.

A new account then goes through the getting-started steps, on a phone as on a computer, one per page, with progress dots: **Create or join a project**, **Add your first issue**, **Invite someone**, **Discover Numo** and **Connect a coding agent**. Each step's button opens the same dialog as in the app over the page: project or issue creation, the project's member management, Numo or the agent connection. A project created from the tour opens the issue creation dialog on it right away, unless you chose a CSV file to import; close the dialog to stay on **Add your first issue**. When invitations are waiting for you, the first step lists them, each with its own **Join** button followed by the project's name, and **Create a project** comes second. On a computer, the issue step also offers **Import issues** to the owner of a project. The issue step is complete as soon as you create an issue yourself, even while Smart Fill is still writing it; the issues already in a project you joined do not count. **Invite someone** opens the members of the project you created or joined: it is complete once you send an invitation or copy the invite link, or when you choose **No one for now**. Someone who is a reader in every project they belong to skips the issue, invitation and agent steps, which need a member's role. An account without [AI](/docs/ai-settings-and-usage#without-ai) skips **Discover Numo**. Under the step's buttons, **Back** shows the previous step again; from the first step, it returns to **What should we call you?**, whose **Continue** brings you back to the steps. **Skip** moves to the next step. **Skip onboarding** asks for confirmation first, because the tour doesn't come back; **Home** still offers your [first steps](/docs/navigation#home). Confirm with **Skip onboarding**. After the last step, **You're all set.** appears with a short confetti animation, and **Continue** opens the project you joined or created during the tour, or your newest project; without a project, it leads to Home. Skipping the tour leads to the same place. An account that had finished the earlier steps is not asked for the new **Invite someone** step.

A newly authenticated account can create its own project or accept a project invitation. Knowing a project URL does not grant membership.


### Sign out and handle missing mail {#session-and-mail}

Open the account menu, choose sign out and confirm. In the desktop app, closing a tab or window leaves your session active.

A session stays signed in while you use minddy, for up to one year, and ends after 30 days without use. When it ends, or is closed from another device, minddy returns to the sign-in screen with a message that your session has expired. Sign in again to continue where you were.

The **Sessions** group in account settings' **Security** tab lists the browsers and desktop apps signed in to your account, with the device you use marked and when each other one was last active. To end every other session, for example on a lost laptop or a shared computer, choose **Sign out all** in the **Sign out other devices** row and confirm: every other browser and desktop app signed in to your account returns to the sign-in screen. To end one session only, choose **Sign out** on its row and confirm; only that device returns to the sign-in screen. In both cases, the device you use stays signed in. The computers you added, your connected apps and the API keys of the projects you own do not depend on a session and keep their access. The **Computers, apps and API keys** row says how many are connected; choose **Disconnect all** and confirm to cut them all at once. To cut only one, remove it where you manage it: **Code** → **Computers**, **MCP** → **Connected apps**, or the project's integrations.

If mail does not arrive, check the address, spam folder and instance identity. A self-hosted operator must have configured working Auth email delivery; optional application notification email and Auth confirmation are separate concerns. An expired confirmation page provides a route back to login to request a new link. Do not forward confirmation or recovery links as diagnostic evidence: they authorize account access.


## Protect your account with two-factor authentication {#account-security}

Open account settings' Security section and turn on two-factor authentication. This second factor also applies when signing in through Google, GitHub or Apple; provider authentication does not replace it.

The instance the desktop app installs on your computer does not offer it: the app signs you in there, and the administration asks for no second factor. If you turned it on with an earlier release, the app turns it off the next time it signs you in.

1. Scan the QR code with a TOTP authenticator, or enter the displayed setup key manually. Never include either in a screenshot. On a phone, a tablet or a Mac, **Add to password manager** adds the code to Passwords or to an authenticator app on that device, with no scan.
2. Enter the current six-digit code and confirm. If it expired, try the next code; after too many attempts, wait before retrying.
3. Save the recovery codes somewhere protected and accessible without your phone. Each works once and the codes are shown only once. Confirm that you saved them before finishing.

Activation refreshes the current session and attempts to sign out other sessions. If activation asks for fresh authentication after accepting a code, sign in again and follow the displayed advice.

![Two-factor authentication card with the Turn on button.](/documentation/en/account-security-workflow.webp)

### Recovery and changes {#recovery}

Without the phone, use a saved recovery code during sign-in. Using a recovery code turns off two-factor authentication and invalidates the remaining codes. Once signed in, enroll your authenticator again and save the new recovery codes. This flow does not promise account restoration by human support. Replacing recovery codes invalidates the previous set; replacement and deliberate disablement require the server’s fresh authentication checks. Read the confirmation: disabling means the additional factor is no longer requested, including when signing in through Google, GitHub or Apple.


## Recover account access {#account-recovery}

On the login screen of the correct instance, use password recovery and enter the email associated with your account. Open the reset message, follow its link and confirm the reset action. Enter your new password on the reset screen and submit it. Check that you can sign in on the same instance afterward.

Setting the new password signs out every other browser and desktop app. The computers added under **Code** → **Computers**, your connected apps and the API keys of the projects you own keep their access. When there are any, minddy lists how many and offers to disconnect them. Choose **Disconnect all** if someone else may have used your account: runners leave the list of computers, connected apps lose access, and the integrations of your projects are revoked. Anything you still use then has to be added, authorized or created again. **Keep connected** changes nothing; you can still disconnect them later in the **Security** tab, under **Sessions**.

A reset link can expire or no longer have an active session. The reset screen identifies that condition and lets you request another link. Start from a fresh message instead of retrying an old bookmark. Do not send the link, cookies or password to support.


### MFA and unresolved access {#mfa-recovery}

If two-factor authentication is enabled, a password reset alone does not remove that requirement. Use your authenticator or a recovery code you stored when enabling MFA. Using a recovery code disables MFA on the account. Keep the code secret, and enable MFA again in the security settings after regaining access.

If neither factor nor a recovery code is available, contact the instance operator through its support channel. Include the instance address and the failure you see, without authentication tokens or private project content. For missing recovery email, ask the operator to verify Auth redirect URLs and SMTP delivery. Do not create a second account and assume it will inherit the original account's projects or connections.

## Change your profile and interface preferences {#profile-and-preferences}

Choose **Account settings** from your account menu, the mobile menu or the command palette, or press Command+comma on macOS (Ctrl+comma on Windows/Linux): account settings open on the **Preferences** tab. To open the **Profile** tab directly, choose your name at the top of the account menu; you can also select **Profile** among the settings tabs. It shows your avatar, name and email, followed by your [personal statistics](/docs/personal-statistics). Select your avatar and choose **New Lorelei avatar** or **Upload image**; the change applies as soon as it succeeds. Select your name to rename yourself: on a computer the name becomes a field, where Enter or leaving the field saves and Escape cancels; on a phone it opens a sheet with **Username** and **Save**. The name cannot be empty. Your email is read-only. Wait for the upload result and verify the avatar in a comment or member list; the same account avatar is used across projects and conversations. If a file is rejected, use the displayed validation message rather than repeatedly uploading it.

Uploaded source images must be no larger than 10 MiB. The server validates readable image bytes, applies orientation and center-crops to a 256 × 256 WebP avatar.

![Profile header with the avatar and its edit badge, the name and the read-only email.](/documentation/en/profile-and-preferences-workflow.webp)

### Choose how the interface behaves {#preferences}

In Preferences, select the interface language and theme, then check another page. The account language governs the signed-in product; the public site's language selector controls public navigation separately. The theme is saved to the account across devices.

Theme chooses light, dark or system mode. **Light mode palette** and **Dark mode palette** each set the colors of one mode. **Accent colors** keep minddy's surfaces and recolor its accent, the buttons, the focus ring and the highlights tinted from it, with no lavender left: minddy (lavender), Black in light mode or White in dark mode, Blue, Green, Orange and Rose; **Full palettes** (Solarized, Catppuccin, Nord) recolor every surface; **High contrast** sits under Accessibility. The palette of the mode on screen applies immediately; the other is saved and appears whenever its mode becomes active, including when System follows an operating-system switch. High contrast raises text and border contrast, outlines fields, menus, dialogs and tabs, marks the current page and selected item, always shows keyboard focus and keeps menus opaque. Turn off **Transparency** to paint menus, popovers and the command palette opaque, without blur. Palettes and transparency are saved to the account; another device applies them, along with the theme, the next time it loads a page or comes back to the foreground. In the desktop app on macOS and Windows 11, **Desktop app transparency** lets the sidebar, tabs and window edges show your desktop, blurred, while the content stays opaque. It applies to this device only and takes effect at once. The window stays opaque with a high-contrast palette, or when the system's “Reduce transparency” or high-contrast setting is on; the switch is then disabled. Windows 10 and Linux keep an opaque window and do not show the switch.

**First day of the week** sets the day your weeks start on. The date picker's calendar, the weekdays of a routine and their order in Routines, the rows of the activity grid in your statistics, This week in a database filter and a date mention such as `@thursday in 2 weeks` follow it. **Language default** keeps the convention of the interface language: Sunday in English and Brazilian Portuguese, Monday in the other languages. Choose Monday, Sunday or Saturday to set it yourself. The choice is saved to the account. [Personal cycles](/docs/personal-cycle) keep their own starting weekday.

Projects you hid are listed in their own **Hidden projects** tab, where you can show them again. **Preferences** also holds the **Desktop app** card: on the web it links to the desktop download, and in the desktop app it shows the connected server and the app version. In the iOS app, the **Mobile app** card takes its place, with the **Vibrations** and **AI features** switches; see [the iOS app](/docs/applications#ios-app-operation). Issue preferences also belong to the account and do not change another member's settings: automatic assignment is in the **Issues** tab, and the status for issues Numo creates is in **Numo** → **Status for issues Numo creates**.

**Tutorials** holds **Feature tutorials**. A tutorial opens the first time you meet a feature such as Smart Fill, automatic assignment, an issue's plan, the link between issues and branches, inviting your team from **Share** or mentioning someone in a comment: a short animation, what the feature does and, where there is something to do, a button that does it. Each tutorial opens once per account, whatever the device. Select **Show again** to have each one open once more.

![Language selector, the Light, Dark and System theme cards, the light and dark mode palette selectors and the transparency switch.](/documentation/en/profile-and-preferences-preferences-workflow.webp)

## Control analytics and delete an account carefully {#privacy-and-account-deletion}

When analytics is configured, the **Privacy & data** tab of account settings shows its consent switch and a cookie-policy link. Turning it off immediately changes measurement consent on this device and saves the choice to the account. Another device's existing local choice can still govern it. If no analytics service is configured, the section is absent.

Consent is distinct from data needed to operate the account. Review the instance's privacy policy and the external providers you enabled. On self-hosted minddy, the operator's configuration and policies determine service destinations; disabling analytics does not remove AI or Git integrations.

![Deletion preview listing owned projects, issues and members who lose access.](/documentation/en/privacy-and-account-deletion-workflow.webp)

### Preview deletion before confirming {#deletion}

Export data you need to retain from the **Privacy & data** tab before deletion. Read the preview of owned projects, affected members, issues, comments and active subscription. Owned-project consequences affect other people; resolve those before confirming.

Open the deletion confirmation only when ready. Type **Delete my account** and, for password accounts, the password. Accounts without a password need a recent sign-in. Follow any fresh-authentication refusal rather than retrying blindly. A successful deletion signs out and returns to the public site. If the account signs in with Apple, deletion also asks Apple to revoke minddy’s access to your Apple Account. This is not recoverable trash. Keep exports private and handle any remaining subscription or provider concerns through the relevant billing and provider controls.


## Routine controls {#routines}

Automatic project work is configured in [Routines](/docs/scheduled-routines), where the owner chooses a schedule, product event or database arrival. Account automation presets and their project switches are retired. Read the [transition guide](/docs/automation-settings) before activating an archived proposal.
