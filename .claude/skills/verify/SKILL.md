---
name: verify
description: End-to-end verification recipe for minddy — start the app, sign in with a throwaway user, drive the UI with Playwright.
---

# Verify minddy for real

## Start

```bash
npm run dev   # ready in under a second on http://localhost:3000, env in .env
```

The whole app sits behind a Supabase login (`/` redirects to `/login`).

## Sign in: throwaway user

Create a test user with the service key (in `.env`) through
`@supabase/supabase-js` (entry: `node_modules/@supabase/supabase-js/dist/index.mjs`):

```js
admin.auth.admin.createUser({ email, password, email_confirm: true,
  user_metadata: {
    display_name: "Verify Bot",
    full_name: "Verify Bot",
    profile_setup_done: true,
    onboarding_dismissed: true,
  } })
```

Name throwaway users "Verify Bot" ("Verify Bot 2", "Verify Bot 3" for more than
one) with a `verify-bot…@…` address, so they are easy to find and delete.
`email_confirm: true` creates the account already confirmed.
`profile_setup_done` and `onboarding_dismissed` skip the first-run screens
(`lib/first-run.ts`, `lib/onboarding.ts`); without them a new account lands on
the name and onboarding screens and the page behind them stays inert.

Then sign in through the UI. The login has two steps
(`components/auth/auth-entry.tsx`):

1. Fill `#email`, click "Continue".
2. Wait for `#password`, fill it, click "Sign in", then `waitForURL` away from
   `/login`.

Do not select the password field with `input[type=password]`: the email step
already holds a hidden password input for password managers, so that selector
matches the wrong field and filling it signs in from step 1 in a way a person
never does.

If analytics are configured, a cookie bar
(`section[aria-label="Cookies and analytics"]`) spans the bottom of the page and can cover
the login button. Click its "Decline" button first.

Signing in several times in a row hits the rate limit (429): sign in once, save
`context.storageState()` and reuse it.

**Clean up at the end, always**: delete the user's issues, then their projects
(`projects.owner_id`), then `admin.auth.admin.deleteUser(id)`. Delete your own
throwaway users by id, never by name prefix: other sessions may share the same
database.
The Supabase instance is the preview database the local `.env` points to,
never production. Never touch other users' data.

## Drive (Playwright in the scratchpad, not in the repo)

- `npm i playwright` + `npx playwright install chromium` (the browser cache is
  sometimes out of step).
- A fresh user has no project. The quickest way to get one is the API, once
  signed in:
  `page.evaluate(() => fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Verify", key: "VER" }) }))`.
  The key is 2 to 5 uppercase letters (`lib/project-key.ts`). New projects are
  seeded with 6 default categories.
- To test the wizard itself: "New" button, then "New project". It has five
  steps (`PROJECT_WIZARD_STEPS` in `lib/project-draft.ts`: project, icon, git,
  seed, finish). Each step submits with "Continue", an optional step left empty
  says "Skip", the last one "Finish". The step title changes before its body:
  wait for the field you need, not the heading.
- Default locale: EN (cookie `NEXT_LOCALE=fr` to test French).
- Project board: the `c` shortcut opens the issue creation dialog. The board
  shows its toolbar only once the project has an issue.
- Pickers open by aria-label (i18n namespace `IssueUI.change*Aria`, e.g. EN
  "Change status") and their options are `role=option` (cmdk).
- Toasts intercept clicks (`section[aria-label="Notifications alt+T"]`): wait
  about a second after an action that shows one.
- Mind the focus: clicking a Switch or a button takes the focus, so click the
  field again before `keyboard.type`.
- Success toast: `text=Issue created.` / `Ticket créé.`
- Always `await browser.close()` in a `finally`, or the script never returns.

## Voice dictation (microphone → Whisper → Numo)

- Chromium's fake microphone (`--use-file-for-fake-audio-capture` + a `say`
  wav) does NOT work with Playwright's headless shell: Whisper receives silence
  and returns `"..."`. **Stub `/api/transcribe`** with `page.route`
  (response `{ text: "<transcript>" }`) and keep everything downstream real; the
  microphone → Whisper layer is already exercised by comment dictation.
- Buttons: aria-labels `Dictate.start` ("Voice dictation") / `Dictate.stop`
  ("Stop"). While Numo processes, a sr-only `span[role=status]` is present in
  the creation dialog.
- The `/api/projects/[id]/dictate-issue` endpoint can be tested directly with
  `page.evaluate(fetch)` once signed in (cookies included).

## Flows worth verifying

- Full issue creation (every option), then check persistence by opening the
  card (side panel); board cards also show category and priority.
- "Create more" mode: the dialog stays open, title and description are
  cleared, options are kept, focus returns to the title.
- Escape and reopen: the form is reset.
