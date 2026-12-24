---
{
  "id": "authentication-and-email",
  "locale": "en",
  "title": "Authentication and email",
  "shareHighlights": [
    {
      "text": "Authentication",
      "tone": "sage",
      "icon": "lock"
    },
    {
      "text": "email",
      "tone": "sky",
      "icon": "mail"
    }
  ],
  "summary": "Set the Auth origins of a self-hosted minddy instance, add SMTP for confirmation and recovery emails or run without Auth mail, then test sign-up and sign-in.",
  "topic": "Operate an instance",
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
    "language": "agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "self-hosted-diagnostics"
  ],
  "aliases": [],
  "tags": [
    "Configure account email, MFA and recovery"
  ],
  "figures": [
    {
      "id": "authentication-and-email-flow",
      "kind": "diagram",
      "src": "/documentation/en/authentication-and-email-flow.svg",
      "alt": "Diagram: Configured Auth origin and redirects. Operator SMTP and versioned templates. Confirmation gesture and password login. TOTP, recovery and revoked-password tests.",
      "caption": "Read the stages in order. Configured Auth origin and redirects. Operator SMTP and versioned templates. Confirmation gesture and password login. TOTP, recovery and revoked-password tests.",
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
            "title": "Configured Auth origin and redirects"
          },
          {
            "title": "Operator SMTP and versioned templates"
          },
          {
            "title": "Confirmation gesture and password login"
          },
          {
            "title": "TOTP, recovery and revoked-password tests"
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

## Set the correct Auth origin {#authentication-and-email}

Auth email belongs to Supabase/GoTrue. Application notifications through Resend do not configure confirmation or password recovery. In the full profile, retain the minddy overlay in every Compose command. Set `SITE_URL`, `API_EXTERNAL_URL`, `SUPABASE_PUBLIC_URL` and `ADDITIONAL_REDIRECT_URLS` to your selected origins. Configure `SMTP_ADMIN_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `SMTP_SENDER_NAME` with your own provider. The overlay also sets the session limits: `GOTRUE_SESSIONS_TIMEBOX` is `8760h` (one year) and `GOTRUE_SESSIONS_INACTIVITY_TIMEOUT` is `720h` (30 days). Keep confirmation enabled and restart Auth in the installed Compose context.


Before using `compose` below, set the installed full-profile function from [the reference Compose context](/docs/backups-and-restoration#context).

```bash
compose up -d --wait auth
```


![Diagram: Configured Auth origin and redirects. Operator SMTP and versioned templates. Confirmation gesture and password login. TOTP, recovery and revoked-password tests.](/documentation/en/authentication-and-email-flow.svg)

## Run without Auth mail {#without-mail}

SMTP is optional. Without it, minddy runs without Auth mail: sign-up creates the account at once, with no confirmation email, and **Forgot your password?** tells people to ask an administrator. The administrator opens the account in the **Accounts** tab of the admin dashboard, selects **Create link** next to **Password reset link** and sends that one-time link to the person. Invitations still work: people who have an account find them in their **Inbox**, and the project's **Invite link** brings in everyone else. Codes for the public feedback board need application email; a board with single sign-on works without it.

minddy turns Auth mail on for minddy Cloud and for a full profile whose `SMTP_HOST` names a real provider rather than the upstream `supabase-mail` placeholder. Set `MINDDY_AUTH_EMAIL=1` once Supabase Auth sends mail in another setup, such as managed Supabase with custom SMTP, or `MINDDY_AUTH_EMAIL=0` to keep it off. The doctor reports the resulting mode. While the instance sends no email at all, nothing checks that an address belongs to the person who typed it: `ADMIN_EMAILS` and invitations sent to an address go to whoever creates that account first. Create the administrator account right after installation, and prefer the invite link for new people. Once the instance has Auth mail or application email, an account created without confirmation gets neither until its owner verifies the address with **Send email** under the address on their profile.

## Configure managed Supabase {#managed}

In your own project Authentication settings, set Site URL and the exact `<app-origin>/auth/callback` redirect. Configure custom SMTP and both versioned confirmation/recovery templates. The confirmation template uses `token_hash` and `type=signup`. Set at least eight characters with lowercase, uppercase and digits and enable TOTP enrollment and verification. Enable compromised-password checks where supported, recording provider limitations. The full overlay uses fail-closed checks requiring outbound `api.pwnedpasswords.com` access. Set the session time-box to 8760 hours (one year) and the inactivity timeout to 720 hours (30 days). The database refuses sessions beyond these same limits, so a disabled or longer Auth limit keeps refreshing sessions that every API then rejects. Record session lifetime, refresh-token rotation, revocation and Auth rate limits; SQL bootstrap does not set these platform controls.

## Test account-level results {#verify}

Use a disposable address you control. Confirm that signup email reaches it, opens this instance and requires the confirmation gesture. Enroll TOTP in account security settings and save recovery codes outside the browser. Sign out and verify a fresh password-plus-TOTP login. Request reset, follow the recovery email and verify the previous password fails. For an `ADMIN_EMAILS` address, check administrator access only after MFA. Record versions, dates and sanitized outcomes. Container health cannot prove delivery or account security. Never include email tokens, passwords, sessions, TOTP secrets or recovery codes in evidence.
