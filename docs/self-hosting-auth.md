# Configure account security on your own instance

Use your own Supabase project or the pinned full-profile stack. A Minddy Cloud
project, management token, keychain entry or account is not an installation
input. The [Cloud configuration record](auth-supabase-config.md) is historical
maintainer evidence, not a self-hosting setup procedure.

## Full reference profile

The installer writes a protected environment and combines it with the versioned
`compose.full.yml`. That overlay sets an eight-character password minimum,
lowercase/uppercase/digit requirements, and fail-closed compromised-password
checks. Keep the overlay in every Compose command. These checks require Auth's
documented outbound access to `api.pwnedpasswords.com`.

The overlay also turns phone sign-up off, whatever `ENABLE_PHONE_SIGNUP` and
`ENABLE_PHONE_AUTOCONFIRM` say: the upstream example enables both, which would
create confirmed accounts for unverified numbers. It keeps manual account
linking off too: before 2.199.0, Auth hands over an account with one confirmed
and one unconfirmed identifier (GHSA-r7g6-jjgr-mh3q).

In the protected environment, configure `SITE_URL`, `API_EXTERNAL_URL`,
`SUPABASE_PUBLIC_URL` and `ADDITIONAL_REDIRECT_URLS` for your selected origins.
The installer supplies the initial values. To send Auth mail, set
`SMTP_ADMIN_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and
`SMTP_SENDER_NAME` from your own email provider; without them the instance
[runs without Auth mail](#run-without-auth-mail). Keep confirmation enabled. Do not use the upstream test SMTP values
for real accounts. With the [installed Compose context](self-hosting-operations.md#reference-compose-context):

```bash
compose up -d --wait auth
```

The overlay obtains the versioned confirmation and recovery templates from your
Minddy instance. Test both deliveries after changing SMTP or public URLs. For a
disposable full-profile rehearsal, use the
[local confirmation inbox](self-hosting-clean-room.md#local-confirmation-mailbox-disposable-full-profile-test-only).
It sends no external mail and is not a production email configuration.

## Managed Supabase

In **your project's** Authentication settings, configure the Site URL and the
exact `<app-origin>/auth/callback` redirect. To send Auth mail, configure your
SMTP provider, copy both templates from `supabase/email-templates/`, and set
`MINDDY_AUTH_EMAIL=1` in the minddy environment. Use at least the same
password requirements as the application: eight characters with lowercase,
uppercase and digits. Enable compromised-password protection where supported;
record any provider limitation instead of claiming equivalent protection.

Keep the phone provider and manual account linking disabled: minddy uses
neither. On an Auth service you run yourself, below 2.199.0, an account with one
confirmed and one unconfirmed identifier can be taken over
(GHSA-r7g6-jjgr-mh3q).

Enable TOTP enrollment and verification. Review and record the provider's
session lifetime, refresh-token rotation, revocation behavior and authentication
rate limits for your deployment. These are platform settings, not SQL migrations.

The full profile sets `GOTRUE_RATE_LIMIT_HEADER: X-Forwarded-For`, so Auth counts
its attempts per visitor address. Without that variable, an Auth service you run
yourself applies no per-address limit at all. The proxy in front of it must
replace the header rather than append to what the caller sent, as the reference
Caddyfile does: Auth reads its first value. When minddy calls Auth for a visitor
through `SUPABASE_INTERNAL_URL`, it forwards the visitor's address in the same
header.

Do not copy credentials or a project reference from the Cloud maintenance record.

## Run without Auth mail

minddy resolves an `authEmail` capability (`lib/capabilities.ts`). It is on for
the Cloud edition and for a full profile whose `SMTP_HOST` is a real provider
rather than the upstream `supabase-mail` placeholder; `MINDDY_AUTH_EMAIL=1` or
`0` overrides that inference, from the environment file or the admin
dashboard's Variables tab. The doctor reports the mode.

With Auth mail off:

- Sign-up goes through `POST /api/auth/signup`, which creates the account
  through the Auth admin API, already confirmed, then the screen signs in with
  the password. The route keeps Auth's `disable_signup`, the application
  password policy and per-client and per-address rate limits. An account an
  earlier sign-up left unconfirmed is completed rather than refused, unless its
  phone number is confirmed. Keep
  confirmation enabled in Auth itself: the route does not need it off, and a
  direct call to Auth's own sign-up then cannot produce a confirmed account.
- **Forgot your password?** sends the person to an administrator. In the admin
  dashboard's **Accounts** tab, the account sheet offers **Create link**, which
  calls `POST /api/admin/users/recovery-link`. Auth's `generateLink` sends
  nothing; the one-time link opens the usual `/reset-password` screen. Only an
  administrator with a verified second factor can create it, and the server
  logs which administrator did so for which account, never the link.
- Invitations are unchanged; without application email nobody is emailed, and
  the inviter is told to share the project invite link.

Accounts created through this route carry `app_metadata.address_unverified`,
which only the service role writes. While the instance has no mail at all
(neither Auth mail nor application email), nothing can verify an address:
`ADMIN_EMAILS` and invitations sent to an address match the typed address, so
whoever first creates an account with an address receives what was meant for
it. This is the accepted trust model of an instance without mail. Create the
administrator account right after installation, and prefer the project invite
link for new people.

As soon as the instance has either kind of mail, a marked account gets nothing
that is granted by address (`lib/server/address-trust.ts`): it is not an
administrator through `ADMIN_EMAILS`, and invitations sent to its address wait
on the address instead of attaching to it. Its profile offers to verify the
address. With application email, `POST /api/account/verify-address` sends a
signed link, valid 24 hours and bound to the current address, whose
`GET` lifts the mark and attaches the waiting invitations. With Auth mail only,
the profile sends the password reset email, and arriving through any link
Auth emailed lifts the mark. Accounts created with confirmation are not
affected.

## Verify before onboarding users

1. Use a disposable account with an address you control. Confirm that its email
   link opens your instance and requires the confirmation gesture. Without Auth
   mail, confirm instead that sign-up opens the app at once.
2. Open the account menu → **Account settings** → **Security** → **Turn on**.
   Enroll TOTP, verify a current code, and store recovery codes outside the browser.
3. Sign out, sign in with the password, and complete the TOTP challenge. For an
   address in `ADMIN_EMAILS`, verify administrator access after MFA; do not edit
   the database to grant yourself a role. An administrator without MFA who
   opens `/admin` gets a screen that sends them to the security settings; the
   desktop app's local instance is the only one that waives the second factor
   (`MINDDY_LOCAL_OWNER_ADMIN`), and it does not offer two-factor
   authentication at all. The doctor fails when a
   `GOTRUE_MFA_TOTP_*_ENABLED` switch is `false`.
4. Request a password reset and verify that its email opens the local password
   screen, or, without Auth mail, create a reset link from the account sheet.
   Check that old credentials no longer sign in after the change.
5. Record sanitized outcomes, versions and timestamps. Never include passwords,
   sessions, email links, enrollment secrets or recovery codes in the report.

Use the read-only doctor and the
[clean-room scenario](self-hosting-clean-room.md) for the remaining deployment
checks. A healthy container is not evidence that confirmation, MFA or recovery
works; those steps need the account-level checks above.
