# Minddy's mobile shell

A native app around the minddy web app, built with [Capacitor](https://capacitorjs.com).
One WebView loads the product from minddy Cloud or from a self-hosted server the
person selects, like the desktop app. The product interface always comes from
that server, so shipping a minddy feature does not require a new binary.

iOS comes first. The Android project will be added to this folder once the iOS
app is accepted (MIN-907).

## What lives here, and what does not

This folder holds the native project and its configuration. The web side of the
shell lives with the rest of the web app:

| | |
| --- | --- |
| `capacitor.config.ts` | app id, name, and the folder of bundled pages |
| `ios/App/App/MinddyViewController.swift` | the WebView on the selected server, the navigation guard, the launch cover and its handshake with the page, the keyboard without its form bar, its reports of the keyboard's movements, and page drawing at the display's rate (120 Hz on ProMotion) |
| `ios/App/App/LoadRecovery.swift` | what a failed load leads to: another attempt, the return to the foreground, or the offline screen |
| `ios/App/App/NavigationBar.swift` | the bottom bar, drawn natively in Liquid Glass |
| `ios/App/App/MinddyShellPlugin.swift` | the shell's own plugin, `MinddyShell` in JavaScript |
| `ios/App/App/ServerStore.swift` | the selected server and the rules for a server address |
| `ios/App/App/AppNavigator.swift`, `UniversalLink.swift` | the pages a notification or a universal link opens, and which links stay in the browser |
| `ios/App/App/App.entitlements` | the capabilities: Sign in with Apple, push, and the associated domains of universal links and of password AutoFill (`webcredentials`) |
| `ios/Tests/` | the runner of `test:ios` |
| `ios/App/App/Info.plist` | minddy Cloud's origin, the camera, photo and microphone usage texts, and the opt-in to frame rates above 60 Hz on iPhone |
| `ios/App/CapApp-SPM/` | the Swift package Capacitor generates; committed, never edited by hand |
| `lib/mobile/bridge.ts` (outside) | the contract of `MinddyShell` and the detection the web app uses |
| `lib/mobile/native-navigation.ts` (outside) | tells the shell where the web bar is, what it holds and whether it is covered |
| `components/mobile/` (outside) | the pages bundled in the app: server choice and offline screen |
| `scripts/build-mobile.mjs` (outside) | bundles those pages into `www/` |

`www/` and `ios/App/App/public/` are generated and ignored by Git.

## How the app picks its server

The app starts on minddy Cloud, whose origin is `MinddyCloudOrigin` in
`Info.plist`. **Self-host minddy**, under the sign-in forms, opens the bundled
server-choice page. The address entered there is stored in the app's user
defaults and loaded from the next launch on.

The rules are the desktop app's: an origin only, HTTPS for remote servers, HTTP
for `localhost` and loopback addresses alone. minddy Cloud's address, with or
without `www`, selects Cloud and is never stored as a server; one stored by an
earlier version reads as Cloud.

Four properties protect that choice:

- Only the pages bundled in the app may change the server. `connect` and
  `useCloud` reject a call from a page served by any server, minddy Cloud
  included. The check reads the document the WebView has committed as well
  as the one it is loading: a page that starts loading the bundled page is
  still the page that asks.
- Native sign-in answers go to the selected server only. `authenticate`
  answers a page of that server, and refuses a callback whose `origin` names
  another server (`/auth/callback` adds it). `signInWithApple` answers
  minddy Cloud's pages only: its token is issued for this app, which Cloud
  accepts.
- Only the main frame reaches the native plugins. WebKit offers Capacitor's
  `bridge` message handler to every frame, so `MainFrameMessageGate` drops a
  message from an embedded frame before Capacitor reads it.
- The WebView stays on the selected origin, compared by scheme, host and port.
  A main-frame navigation to another site opens in the browser.
- A page that fails to load is tried again, then shows the bundled offline
  screen (see "When a page fails to load").

Detection on the web side reads the object Capacitor injects
(`isNativeMobile()` in `lib/mobile/bridge.ts`). The `minddy-mobile/<version>`
user-agent suffix is for server logs and device labels only.

## When a page fails to load

A phone that returns to the app has often just lost its connections, and iOS
may have ended the WebView's page process to free memory. The shell shows
neither (`NavigationGuard` in `MinddyViewController.swift`, with the decisions
in `LoadRecovery.swift`):

- Nothing loads again while the app is in the background, where iOS cuts the
  connection. The reload of a page whose process has ended, which Capacitor
  would start at once, waits for the app to return. So does a page that
  failed in the background.
- In the foreground, a failure that can pass (a lost connection, a timeout, a
  host that does not answer) is tried again after 0.3, 1, then 2 seconds. The
  offline screen appears after the last attempt, or at once for a failure that
  another attempt cannot change, such as a refused certificate.
- While a page whose process has ended comes back, the launch screen covers
  the empty WebView.
- The offline screen tries again by itself when the network comes back and
  when the app returns to the foreground.

To see it in the simulator, load a local server that closes its connections,
put the app in the background, end its `com.apple.WebKit.WebContent` process
with `kill -9`, then reopen the app.

## The launch screen

The shell keeps the launch screen over the WebView while the first page loads.
A page of the signed-in app is not finished at that point: the session, the
first reads, then Home's greeting and its cards still arrive. Lifted at the
load, the launch screen showed the page building itself in several steps.

The signed-in app declares `<meta name="minddy-launch-cover" content="hold">`.
When the first load ends on such a page, the shell keeps the launch screen,
its logo crossed by a slow shimmer, until the page calls
`MinddyShell.contentShown`, then crossfades into the page. Only a
load that brings a document counts: Capacitor's own first navigation, replaced
before it answers, and an attempt that failed are ignored. The page calls `contentShown` once its first content is painted
(`lib/mobile/launch-cover.ts`, on top of `lib/first-content.ts`); Home counts
as loading until its greeting and its cards are revealed together, and
releases the launch screen as soon as they are, without waiting for the
shell's other startup reads. When Home shows itself before one of them has
arrived (its own 1.5 second cap), it still counts as loading, so the launch
screen stays until the startup reads settle. The launch screen also waits,
for at most a second, until the shell has drawn the bottom bar, so the page
does not appear without it. The `/home` document carries the issues and pages
Home shows, so Home does not wait for that request. The
shell stops waiting 4 seconds after the load, so a slow read never keeps
the app on its launch screen. Sign-in pages, the bundled pages and a server
older than this handshake carry no meta, and the launch screen lifts at the
load as before.

## The native bottom bar

The web app keeps its bottom bar in the page, invisible, and stays the owner of
what each button does. `lib/mobile/native-navigation.ts` reports the bar's
place, its buttons and their badges to the shell, which draws a Liquid Glass
capsule exactly over it (`NavigationBar.swift`). A tap on the native bar clicks
the web button of the same slot. The web bar is hidden before the first paint
(`data-native-navigation`, set by the pre-paint script of
`lib/theme-script.ts`), so the server's HTML never shows it in the shell.

A native view sits above the whole page, so the shell must know when a sheet or
a dialog hides the bar. The page asks the browser what is on top at the bar's
centre: when it is not the bar, the native one hides. No overlay has to
register itself. The keyboard is the exception: it lives in a window above the
app, so the bar stays at the foot of the screen under it, and the keyboard
uncovers it as it leaves, as it does a native tab bar.

The icons are the web bar's own. iOS cannot render SVG markup at run time, so
the page draws each icon into a small PNG once and sends it with the buttons;
the shell tints it. A slot whose icon could not be drawn falls back to an SF
Symbol listed in `NavigationBar.swift`. Before iOS 26 the capsule uses a blur
material.

When the page slides aside for the sidebar, the bar slides with it and leaves
by the edge of the screen. The page reports the bar's place on every frame of
the gesture, and a tap on the bar then closes the sidebar, as a tap on the
page does.

The shell also reports the radius of the screen's corners (`cornerRadius` in
`state()`), published to the page as `--device-corner-radius`. The page set
aside for the sidebar takes that radius, for the whole slide when the screen's
left corners are round (`data-round-screen`), and the bottom sheets about six
tenths of it, as native sheets do. `MinddyViewController.screenCornerRadius`
takes the largest corner `effectiveRadius(corner:)` reads on a
container-concentric view, from iOS 26 on. Before iOS 26 UIKit has no public
reading of the value: the shell answers 0 and the page keeps its own defaults.

The history swipe of the WebView is off: the swipe from the left edge belongs
to the product, which opens its sidebar with it.

The product's theme may differ from the system's. `setAppearance` passes it to
the shell so the status bar and the glass follow the product.

## Haptics

The page asks the shell for a vibration with `haptic({ kind })`
(`lib/mobile/haptics.ts`), in two intensities:

- `selection`, the light tick of `UISelectionFeedbackGenerator`: a switch
  flips; a value is picked in a select, a segmented control, the date picker,
  a dropdown menu, a command list (`CommandItem`, which the pickers and
  comboboxes use), the ⌘K palette or an editor suggestion (slash menu,
  mention, link menu); something is copied. Copies are caught once, by
  wrapping `navigator.clipboard` in the app (`installClipboardHaptics`), so
  every copy button ticks without knowing it. A message sent to Numo ticks
  too, as it leaves the composer. The native bottom bar plays the
  same tick itself on each tap.
- `success` and `error`, the stronger patterns of
  `UINotificationFeedbackGenerator`. Creating an issue or an objective plays
  `success` at once, without waiting for the server or Smart Fill, and
  `error` if it fails (`hapticOptimistic`). Marking an issue done or sending
  a comment plays the outcome on the server's answer (`hapticOutcome`). These
  are wired at the client API functions every surface calls
  (`lib/issues-api.ts`, `lib/objectives-api.ts`, `lib/comments-api.ts`).
  A dictation plays `success` with its checkmark (`dictation-pill.tsx`).

A menu's trigger, a sub-menu row and a plain button do not vibrate.

The same kind requested again within 120 ms plays once, so a bulk completion
vibrates once. **Account settings → Preferences → Mobile app → Vibrations**
turns everything off; the switch lives in `user_metadata.haptics` (on when
absent) and is shown only in a shell that can vibrate. The page passes it to
the shell with `setHaptics`, which the native bar obeys. In a browser, the
desktop app or an older shell, every call does nothing.

## The keyboard

A button pressed in a composer (Send, Dictate, Add, Attach) keeps the focus in
the composer's field (`lib/keep-field-focus.ts`). Otherwise the press hides
the keyboard first, the composer slides down with it, and the tap is spent
closing the keyboard instead of pressing the button. Numo's composer and the
comment composers use it.

WebKit tells the page about the keyboard only once it has stopped moving
(`visualViewport`). The shell reports each movement as it starts instead: the
height the keyboard will cover at the bottom of the WebView, 0 when it leaves,
and the movement's duration (the `keyboard` event of `MinddyShell`).
`lib/use-mobile-layout.ts` lays the page out for that height at once, and what
makes room for the keyboard (the page, the sheets, the editor's strip) moves
over the same duration on the keyboard's curve. A field that loses the focus
counts as the keyboard leaving, a few frames before the shell's report arrives.

WebKit's own handling of the keyboard is off, as in the `none` mode of
Capacitor's keyboard plugin: the WebView no longer shrinks its visual viewport
or scrolls to reveal a field, and while the keyboard is up the page's scroll
moves only under a finger. Each of those moves was a jump on top of the page's
own movement.

A field the page focuses by itself raises the keyboard, as in a native app:
WebKit asks its UI delegate before showing the keyboard for a focus that no tap
gave, and the shell answers yes (`letFocusRaiseKeyboard`). The page focuses a
field on its own only where a tap asked for one (Reply, opening Numo).

## iPhone Duo

iPhone Duo, Apple's foldable, shows the app on its outer display folded
(466 × 678 points in portrait) and on its inner display open (669 × 951). On
both, the status bar and the system controls stand on the right side of the
screen instead of at its top, so `env(safe-area-inset-right)` is 84px and the
left inset is 0. The app is built with the iOS 27.1 SDK or later to run full
screen there.

- The app shell clears each side by its own inset (`.app-shell`). A screen
  whose content is centred (sign-in, the welcome, the server choice, the
  getting-started tour) uses `--safe-inline-start` and `--safe-inline-end`
  (`app/tokens.css`). From 640px wide both take the larger inset, so the
  content stays in the middle of the screen. Below that, each side keeps its
  own inset and the content keeps its width. A column fixed above the keyboard
  (`keyboardFrameStyle`) passes the same insets. Without them it left its
  parent's padding and moved sideways when the keyboard opened.
- The page learns the side column before its first line runs. The WebView
  reports its safe areas to the page only after the first paint, so the
  page drew its bar at the bottom, then moved it. The shell adds a document
  start script (`updateSideChromeScript`) that sets `data-side-chrome` from
  its own safe areas, and the page leaves it alone while it reads no inset at
  all. With the status bar on the side the top inset is 0: the page's shell
  steps back from the top by a share of the top corner's radius (8px folded,
  22px open) and from the free side by 8px, so headers clear the edge.
- The bottom bar follows Apple's tab bars. Folded, or open in landscape, it
  stands as a vertical capsule at the foot of the status bar's column, and the
  content keeps no room under it. Open in portrait, the status bar is back at
  the top and so is the horizontal bar at the bottom. The page sets
  `data-side-chrome` from the safe areas (`lib/mobile/side-chrome.ts`): an
  inset on one side only and none at the top. `app/globals.css` lays its
  invisible bar out from that attribute, and the native bar stacks its buttons
  when the frame it receives is taller than wide. Folding resizes the window
  before the page has laid the bar out again, so the page follows the bar
  frame by frame after a resize or an orientation change (a half turn keeps
  the window's size), as it does through a transition.
- The page only knows the column's width; the shell finishes placing the
  vertical bar (`placeBar`). Apple keeps the side controls "aligned with the
  hardware" without giving numbers, so the bar follows Safari's side
  controls, measured on the outer display: 48pt across, about 52pt per
  button, centred on the camera's axis (47.8pt from the edge, read from the
  camera's reserved region), its foot above the home indicator. The inner
  display has no camera in the column; its clock and icons stand 6pt from
  the column's middle toward the screen's, the same axis, which the shell
  uses there.
- The outer display's camera stands in that column. Turned with the camera at
  the foot of the column, it covered the bar. The safe areas do not say where
  it is, so the shell moves its bar off the active occlusion regions
  (`reservedRegions(kind: .occlusion)`, iOS 27.1): above the camera, or below
  it when there is no room above.
- Bottom sheets. Folded, a sheet spans the screen but its content stops at
  the side column (`--mobile-sheet-column`), and its close button moves to
  the foot of the column instead of the top corner, under the clock. From
  640px wide (open, or landscape) a sheet keeps its reading width but runs on
  past the bottom edge instead of floating above it. Its bottom corners
  follow the screen's own: the shell reads each corner's radius with
  `effectiveRadius(corner:)` on a container-concentric view and publishes
  them as `--device-corner-bottom-left` and the like, since the outer display
  is a D, square on the hinge side. Device Hub's own capture shows the
  display's shape; `simctl io screenshot` does not. Every sheet reads the
  same tokens, including those built on `Dialog` (the help menu, the
  changelog, the project wizard), the confirmations and the documentation's
  Numo: a sheet that sets its own side padding adds `--mobile-sheet-column`
  to it.
- Half open (the hinge partially open, the fold running down the middle of
  the inner display), a sheet keeps to the left half, as Safari's bookmarks
  do. The shell watches the hinge (`UIHingeInteraction`) and sends the fold,
  the active division region, in the `display` event; the page publishes it
  as `data-fold` with `--fold-start` and `--fold-end`. A fold across the
  screen (`data-fold="horizontal"`) is published but not laid out yet.
- WebKit zooms a double-tapped block to the width of the screen. The insets
  make the sign-in column narrower than the screen, so two taps zoomed it.
  Fields and the sign-in screens therefore take `touch-action: manipulation`
  (`app/globals.css`, "Finger").
- The inner display does not honor supported orientations. An app that leaves
  one out is scaled there, so the iPhone list in `Info.plist` names all four.
- The shell reads the corner radius from its window's screen, never from
  `UIScreen.main`, which cannot say which display the app is on. It sends the
  new radius to the page (the `display` event of `MinddyShell`) after the app
  moves between displays.

In the simulator, Device Hub (Xcode 27.1) folds and unfolds the device with
its Closed, Partially Open and Open buttons.
`xcrun simctl io <udid> screenshot --display=1` captures the display in use
when the simulator tool only shows the other one.

## Signing in with Google and GitHub

Google refuses OAuth inside a WebView, so the provider's pages open in the
system's sign-in sheet (`ASWebAuthenticationSession`) through the plugin's
`authenticate` method. The round is the desktop app's: the page asks Supabase
for the provider URL with a `redirectTo` that carries the `desktop` flag and a
turn nonce, `/auth/callback` answers with `minddy://auth?code=…&turn=…` without
using the code, and the sheet catches that URL and gives it back to the page.
The page checks the nonce and exchanges the code itself, because the PKCE
verifier stays in the WebView's storage (`lib/mobile/auth-session.ts`).

The `minddy` scheme is not registered with iOS: only the open sheet can catch
it. `/auth/callback` adds its own `origin` to that URL, and the shell refuses
an answer that names another server than the one it is on, so a self-hosted
page cannot run minddy Cloud's sign-in and read its code. iOS names the app in the sheet's prompt from `CFBundleName`, so that key
holds `minddy` rather than the target name.

## Signing in with Apple

App Review asks for Sign in with Apple next to Google and GitHub (guideline
4.8). In the app it is native: the plugin's `signInWithApple` method shows
Apple's sheet (`App/AppleSignIn.swift`), with a random nonce whose SHA-256 goes
to Apple. The page gets the identity token and the raw nonce and opens its
session with `signInWithIdToken` (`lib/apple-sign-in.ts`); no browser round is
involved. Only minddy Cloud's pages may ask: a self-hosted server signs in with
Apple through its own web flow. Apple gives the person's name on the first
authorization only: it
becomes the account's display name when the account has none. The target's
`App.entitlements` carries the Sign in with Apple capability of
`app.minddy.ios`.

The web and the desktop app use the same provider through OAuth, with the
Services ID `app.minddy.web`. In Supabase's Apple provider, **Client IDs** lists
`app.minddy.web,app.minddy.ios` in that order, since the OAuth round uses the
first one. Its **Secret Key** is a JWT signed with the Sign in with Apple key
(Key ID `NAC8NXN6Q5`, not the APNs key) for `app.minddy.web`, valid six months
at most: the current one, set on preview and production on 11 November 2026,
expires on **10 May 2027**. Generate the next one from the same key before then.

Deleting an account revokes its Apple authorization (guideline 5.1.1(v)).
Supabase keeps no provider token, so the server keeps one in
`apple_sign_in_tokens`: it exchanges the app's one-time authorization code, or
checks the refresh token a web round returns, and seals it with the user's key
(`lib/server/apple-sign-in.ts`). This needs the optional `APPLE_SIGN_IN_*`
variables of `.env.example`; without them nothing is kept or revoked.

A person can hide their address from minddy: Apple then gives a
`@privaterelay.appleid.com` address that forwards to theirs, but only mail
from sources registered with Apple. Under **Certificates, Identifiers &
Profiles → Services → Sign in with Apple for Email Communication**, the team
registers `minddy.app` and `mail.minddy.app` (the From domains, which pass
DKIM) and `send.minddy.app` and `send.mail.minddy.app` (Resend's bounce
domains, which pass SPF). Apple shows `mail.minddy.app` failing SPF, which is
expected: it is never a bounce domain. Mail from any other sender, a new
Resend domain included, bounces until it is registered there.

## Push notifications

The app receives the same notifications as the web and the macOS app, through
APNs. The page asks for the permission from the switch in the notification
settings, never at launch: the plugin's `registerForPushNotifications`
(`App/PushNotifications.swift`) shows iOS's prompt only when called with
`activate`, and renews an allowed token otherwise. The token goes to the
server with its app (`ios`) and its gateway: `sandbox` when the signing
profile in the bundle says `aps-environment` is `development`, `production`
for TestFlight and App Store builds, which carry no profile. The server keeps
both in `push_subscriptions` and sends to the matching gateway with the iOS
app's topic (`lib/server/push/apns.ts`). The macOS app's APNs key is
team-scoped and serves both apps.

An APNs key is created for the Production environment, for Sandbox, or for
both, and a push to the other gateway is refused with a 403. minddy Cloud's
key covers Production only, so an app run from Xcode gets no push from
`www.minddy.app`: use a TestFlight build, or a server whose key covers
Sandbox. `[push/apns] delivery_failed` in the server log carries APNs's reason
(`BadEnvironmentKeyIdInToken` in this case), the app and the gateway.

A notification carries the path of what it is about. A tap opens it on the
selected server; when the tap launched the app, that path replaces the entry
page. While the app is in front, notifications still show as banners.

The server gives each push a `thread-id`, `inbox` or `agents`. When the inbox
opens, the page calls the plugin's `clearInboxNotifications`, which removes the
`inbox` thread from Notification Center (`lib/push/dismiss.ts`). An older app
does not have the method and keeps its notifications.

When the inbox opens on another device, the server sends the app a silent push
(`sendApnsInboxSeen` in `lib/server/push/apns.ts`), which the
`remote-notification` background mode lets it receive while suspended.
`AppDelegate` then removes the `inbox` notifications whose `sentAt` is not later
than that opening. iOS may deliver a silent push late, limits how many an app
gets, and sends none to an app the person swiped away: the page asks the server
again when it comes back on screen (`lib/push/inbox-seen.ts`).

## Files dropped from another app

A file dragged from Files or Photos into the WebView is backed by a temporary
copy that the page can read but WebKit's network process cannot: uploaded as
is, it reached the server without its file (400). Every upload of a file the
person drops or picks goes through `sendableUpload` (`lib/mobile/upload-body.ts`),
which reads the bytes in the page first inside the app. A new upload site
must use it too.

## Universal links

A link to minddy Cloud tapped in Mail, Messages or Notes opens the app on that
page rather than Safari, whether the app was running or not. iOS decides from
two lists:

- the domains in `App.entitlements` (`com.apple.developer.associated-domains`):
  `www.minddy.app`, and `preview.minddy.app` in developer mode;
- the paths each domain serves in `/.well-known/apple-app-site-association`
  (`app/.well-known/apple-app-site-association/route.ts`). They are written in
  `lib/apple-app-site-association.ts`: the product's screens, from
  `lib/protected-prefixes.ts`, and the e-mail links that sign someone in
  (sign-up confirmation and password reset on `/auth/callback?token_hash=…`,
  invitations on `/signup?invite=…`). Billing, OAuth consent, the desktop
  app's sign-in rounds, the public site, the manual, `/api` and the public
  share links stay in the browser; the module gives the reason for each.

The apex `minddy.app` is not declared: Cloudflare answers it with a 308 to `www`
for every path, and Apple does not follow a redirect for this file. Links the
product writes all use `www`.

`SceneDelegate` receives the link, at launch in its connection options and
later through `scene(_:continue:)`, and `AppNavigator` opens it the way it opens
a tapped notification: in the WebView when the app is running, in place of the
entry page when the link launched it. The domain list is compiled into the app,
so a self-hosted server's links never open it. A link whose origin is not the
selected server's, a minddy Cloud link while the app is on a self-hosted
server, opens in Safari (`UniversalLink.swift`): the WebView keeps to the
selected server.

An e-mail link opened in the app keeps the token in a cookie of the WebView,
and the session opens there after the tap on `/auth/confirm`, as in a browser
(`lib/auth-otp-pending.ts`).

To test a branch, serve it at a public HTTPS address and add
`applinks:<host>?mode=developer` to `App.entitlements` for the device build
only. A developer-mode domain is fetched by the device itself rather than
through Apple's CDN, and needs **Settings → Developer → Associated Domains
Development** on the iPhone. **Settings → Developer → Universal Links →
Diagnostics** tells whether a URL would open the app.

## Passwords and verification codes

The sign-in forms carry the standard `autocomplete` tokens (`username`,
`current-password`, `new-password`, and `one-time-code` on the two-factor
code). In a WebView those tokens are not enough: iOS offers the password saved
for a domain, a strong password at sign-up, and the verification code the
Passwords app keeps with it, only to an app paired with that domain. The pair
is `webcredentials:` in `App.entitlements` and the `webcredentials` section of
the same `apple-app-site-association` file (`lib/apple-app-site-association.ts`).
As with universal links, the domain list is compiled into the app, so a
self-hosted server gets no password AutoFill in the app.

Two-factor enrollment offers **Add to password manager** next to the QR code,
which the phone showing it cannot scan. The link is the factor's `otpauth://`
URI; `NavigationGuard` hands it to the system, which offers to add the code to
Passwords or to an authenticator app.

## Nothing is sold in the app

Subscriptions are bought on the web. Inside the app, `usePurchasesHidden()`
(`lib/native-app.ts`) removes every way to a purchase: the billing page, plan
cards, upgrade buttons and links to plans. A feature the plan lacks says so and
stops there. `components/billing/purchases-hidden.test.tsx` holds that rule;
extend it when a new surface links to billing.

The plan-limit errors the server writes (project, issue, guest, AI budget and
storage limits) end on a call to upgrade on the web. For a request from the app,
`i18n/request.ts` reads them from `InAppApiErrors`, the same messages without
that call (`i18n/in-app-messages.ts`), so every route is covered at once.

The public website stays out of the app as well. The WebView keeps every page
of its server, and the landing, pricing, the manual and the legal pages are
pages of it, whose header and footer lead to pricing. A tapped link to one of
them opens in Safari's sheet over the app instead
(`lib/mobile/public-links.ts`, `MinddyShell.openBrowser`):
`lib/public-routes.ts` says which paths are the public site.

## AI features ask first

Numo, Smart Fill, dictation and semantic search send what they work on to
the provider of the AI model in use, which the instance's administration
sets. The sheet names no provider for that reason; the privacy policy does.
Guideline 5.1.2(i) asks the app to say so and to get permission before the
first such request, so the app asks once on each device
(`components/mobile/ai-consent-gate.tsx`), after sign-in and the first-run
screens. The answer is a cookie of the WebView, `minddy-ai-consent`
(`lib/mobile/ai-consent.ts`), which the server reads on every request; signing
out clears it. It is also written to the account (`user_metadata.ai_consent`)
for the cron jobs. **Preferences → Mobile app → AI features** changes both.

Until the answer is "granted", a request from the app starts no AI work
(`lib/server/ai-consent.ts`):

- the routes that start AI work on request (Numo's messages and turns,
  transcription, the dictations, the home brief, the manual's answers, a
  routine run, automatic assignment's backfill) answer 403 with the
  `x-minddy-ai-consent: required` header, and the app shows the sheet again;
- underneath, `fetchAiProvider`, the web search and `beginNumoTurn` refuse, so
  the work a request starts on the side (Smart Fill on a new issue, semantic
  search) is skipped as when no provider is configured, and a Numo mention
  in a comment gets no answer.

A new route that starts AI work on request calls `aiConsentRefusal()` first.
The web and the desktop app never ask, and a request from them is never
refused.

Cron jobs have no app to ask, so they follow the account's last answer: an
account that declined gets no AI run on its behalf; one that allowed, or was
never asked, does. The crons that run AI wrap that work in
`runAsBackgroundAiWork()` (automatic assignment, Smart Fill's re-evaluation, the issue
index, the feedback review, the routines clock, Numo's wakes and reminders),
and the places that pick the paying account check it: `resolveAiRuntime`,
`forcedToolCall`, the decision model, `requestEmbeddings` and
`beginNumoTurn`. A scheduled routine of such an account skips its passage
without an error. Numo turns admitted from a request already passed the
request's check and run as admitted. A new cron that runs AI for an account
uses the same wrapper.

## Store metadata

- `App/PrivacyInfo.xcprivacy` is the shell's privacy manifest. The shell's
  own code reads `UserDefaults` only (the chosen server, the push
  installation identifier), declared with reason `CA92.1`; its data types
  match the App Store privacy labels. Capacitor ships its own manifest.
- `CFBundleLocalizations` in `App/Info.plist` lists the six locales of the
  web app, which is what the App Store shows as the app's languages.
  `App/InfoPlist.xcstrings` translates the permission prompts (camera,
  microphone, photos read and photos added); the English source stays in
  `Info.plist`. A long press on an image in the WebView offers to add it to
  Photos, and iOS ends an app that asks without
  `NSPhotoLibraryAddUsageDescription`: keep that key.
- The app's version follows the web's: `npm run release:prepare` (and
  `scripts/prepare-release.mjs`) writes it into `mobile/package.json` and the
  Xcode project's `MARKETING_VERSION`, numbers only (the App Store reads no
  pre-release suffix), and the release preflight refuses a mismatch. The
  build number (`CURRENT_PROJECT_VERSION`) goes up by hand for a second upload
  of the same version. The app's menu (What's new) lists this version beside
  the web's.

## App Store review

The shell was audited against the App Store Review Guidelines before its
first submission (MIN-1014). Each rule below names the place that holds it.

| Guideline | What it asks | Where minddy holds it |
| --- | --- | --- |
| 2.1 | no crash, no placeholder | the offline screen, the photo-add usage text |
| 2.5.1 | public APIs only | see the private calls below |
| 3.1.1 | nothing bought, nor any call to buy | "Nothing is sold in the app" |
| 4.2 | more than a website | the native bar, push, haptics, Sign in with Apple, universal links |
| 4.8 | Sign in with Apple next to Google and GitHub | "Signing in with Apple" |
| 5.1.1(v) | delete the account in the app, Apple authorization revoked | Account settings, `apple_sign_in_tokens` |
| 5.1.2(i) | consent before data goes to an AI provider | "AI features ask first" |

### Private calls the shell keeps

The shell makes three calls outside the public SDK. Each was weighed against
guideline 2.5.1 and kept for a reason that a public API cannot meet; each is
guarded, so a WebKit without it is left as it is.

- `WKContentView`'s `inputAccessoryView` is emptied, which removes the form
  bar above the keyboard (`hideFormAccessoryBar`). Capacitor's keyboard
  plugin does the same.
- `_webView:focusShouldStartInputSession:` answers yes, so a field the page
  focuses raises the keyboard (`letFocusRaiseKeyboard`). Cordova ships the
  same behind `KeyboardDisplayRequiresUserAction`.
- WebKit's `PreferPageRenderingUpdatesNear60FPSEnabled` flag is turned off, so
  the page animates at 120 Hz on ProMotion (`drawAtDisplayRate`). It is the
  only one kept for looks alone, so it is the first to go if App Review
  objects: set `MinddyPreferDisplayRate` to false in `Info.plist` and the
  build never makes the call. It runs only on a display above 60 Hz, and only
  when the private setter still has the shape the shell calls.

The screen's corner radius used to come from a private key as well; it now
comes from public UIKit (see "The native bottom bar").

### Before each submission

These live in App Store Connect, not in this folder:

- **App Review Information**: a demo account with a project that holds
  issues, pages and a conversation with Numo, so the reviewer can sign in
  without creating one. Say in the notes that subscriptions are bought on
  the web only and that nothing in the app links to them, and that the
  server choice under the sign-in form is for self-hosted servers.
- **App Privacy**: the labels match `NSPrivacyCollectedDataTypes` in
  `PrivacyInfo.xcprivacy`. Change both together.
- **Privacy policy and support URLs**: `https://www.minddy.app/privacy` and
  a support page that answers.
- **iPad screenshots**: the target supports iPad (`TARGETED_DEVICE_FAMILY`
  1,2), so the listing needs iPad screenshots and the reviewer may test on
  one.
- **Export compliance**: `ITSAppUsesNonExemptEncryption` is false; the app
  uses only the system's HTTPS.

## Develop

Requirements: macOS, Xcode 27 or later with an iOS simulator, Node.js 24.

```bash
npm --prefix mobile install     # once
npm --prefix mobile run sync    # bundle the pages and copy them into the iOS project
npm --prefix mobile run open:ios
```

Run the app from Xcode. To build without opening Xcode:

```bash
npm --prefix mobile run build:ios
```

A debug build loads the server named by `MINDDY_MOBILE_ORIGIN` in place of
minddy Cloud, which is how a local `npm run dev` is opened in the simulator:

```bash
SIMCTL_CHILD_MINDDY_MOBILE_ORIGIN=http://localhost:3000 xcrun simctl launch booted app.minddy.ios
```

Release builds ignore the variable.

## Checks

The root TypeScript configuration excludes this folder. CI installs its
lockfile, runs `npm --prefix mobile run typecheck`, bundles the pages and runs
`npx cap sync ios`, then fails if the committed Swift package manifest changed.
The iOS build itself needs macOS and does not run in CI yet. The one place
CI compiles the shell is code scanning: `.github/workflows/codeql-swift.yml`
builds it on a macOS runner when a file of `mobile/` other than Markdown
changes, so CodeQL can analyse the Swift. Other pull requests get an empty Swift result from a Linux runner
instead: the `main` ruleset blocks a merge when a code scanning configuration
of `main` is missing from the pull request. GitHub's images stop at Xcode 26.6, which lacks the iOS 27.1 APIs the
shell calls, so that build fails on those calls and the analysis is partial
until a runner ships Xcode 27.1.

The shell's decisions that need no UIKit (the server address rules, where a
universal link goes) have their own runner, which compiles them with `swiftc`
outside Xcode, on macOS only:

```bash
npm --prefix mobile run test:ios
```

The web side is covered by the root suite:

```bash
npx vitest run lib/mobile lib/apple-app-site-association.test.ts components/billing/purchases-hidden.test.tsx
```

After adding a Capacitor plugin or updating `@capacitor/ios`, run
`npm --prefix mobile run sync` and commit the updated
`ios/App/CapApp-SPM/Package.swift` with its `symlinks/` folder. Capacitor
points each Swift package dependency at a relative link there (for example
`symlinks/capacitor-ios` → `node_modules/@capacitor/ios`), so the package keeps
the identity `capacitor-ios` and the link resolves on every machine after
`npm --prefix mobile ci`.

## What is not done here yet

- Signing, TestFlight and the App Store release workflow.
- The Android project.
