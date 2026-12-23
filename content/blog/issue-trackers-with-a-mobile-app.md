Linear, Jira, GitHub, Plane and YouTrack all have apps on both the App Store and Google Play, OpenProject has one in beta on both, and minddy has an App Store app for iPhone and iPad. What sets them apart is what you can do from the phone and which kind of hosting each app accepts.

## What counts as a real mobile app?

Here, an app you install from the App Store or Google Play that signs in to your tracker, lets you create, comment on and update issues, and sends push notifications. A website you open in a phone's browser does not count, even a responsive one.

Most people use a tracker on their phone for a handful of things: reading a notification, answering a question in a comment, moving an issue to another status, or filing a bug they just found. Writing specifications and planning a release still happen on a computer.

## Which issue trackers have a mobile app?

| Tracker | iPhone | Android | Hosting the app works with | What the vendor documents | Source |
| --- | --- | --- | --- | --- | --- |
| Linear | Yes | Yes, Android 11 or later | Linear's cloud only | Create and update issues, projects and documents; notifications | [Linear](https://linear.app/mobile) |
| Jira | Yes | Yes | Jira Cloud; Jira Data Center has a separate app | Create and edit work items, boards and backlog; push notifications by type | [Atlassian](https://support.atlassian.com/jira-software-cloud/docs/use-jira-cloud-on-apple-and-android-devices/) |
| GitHub Issues | Yes, GitHub Mobile | Yes, GitHub Mobile | GitHub.com and GitHub Enterprise Server | Triage notifications; read and review issues and pull requests | [GitHub Docs](https://docs.github.com/en/get-started/using-github/github-mobile) |
| Plane | Yes | Yes | Plane Cloud and the self-hosted Commercial Edition, not the Community Edition | Create and edit work items; view cycles and modules and move work items between them | [Plane docs](https://docs.plane.so/devices/mobile) |
| YouTrack | Yes | Yes | YouTrack Cloud and self-hosted servers | Issues, agile boards and the knowledge base | [JetBrains](https://www.jetbrains.com/help/youtrack/cloud/youtrack-mobile.html) |
| OpenProject | Beta | Beta | OpenProject 17.0 or later over HTTPS | Work packages and time tracking | [OpenProject docs](https://www.openproject.org/docs/mobile-app-guide/) |
| minddy | Yes, iOS 16 or later | No store app; installable web app | minddy Cloud and self-hosted servers | The same interface as the web app; push notifications | [App Store](https://apps.apple.com/us/app/minddy/id6833584790) |

Checked on December 16, 2026, against each vendor's own documentation. Mobile apps change often, so open the source before you decide.

## Which apps work with a self-hosted server?

Fewer than the table suggests at first glance:

- **YouTrack** asks for your server's address and works with Cloud and self-hosted instances alike.
- **GitHub Mobile** connects to GitHub Enterprise Server. GitHub notes that push notifications from Enterprise Server can arrive late.
- **Plane** supports self-hosted servers only on the paid Commercial Edition. The free Community Edition has no app.
- **OpenProject**'s beta needs version 17.0 or later, HTTPS and the built-in OAuth provider.
- **Jira Data Center** uses its own mobile app, separate from the Jira Cloud app.
- **Linear** has no self-hosted version, so its app only signs in to Linear's cloud.
- **minddy** opens on minddy Cloud. **Self-host minddy**, under the sign-in form, points the app to your own server. See [Install the iOS app](/docs/applications#ios-app) and [self-hosting minddy](/self-hosting).

## What about Android?

Every tracker in the table except minddy has a Google Play app, with OpenProject's still in beta. On Android, minddy is a web app that you install from the browser: it gets a home screen icon and opens full screen, but it does not come from Google Play. The [installation guide](/download/mobile-pwa) shows the two steps. If most of your team uses Android and wants a store app, choose another tracker for now.

## How do you choose?

- **Your code and reviews are on GitHub.** GitHub Mobile covers notifications, issues and pull request review in one app, at no extra cost.
- **You host the tracker yourself.** YouTrack, GitHub Enterprise Server and minddy on iPhone take your server's address. Plane and OpenProject need a specific edition or version. Licenses and hosting terms are in the list of [self-hosted Jira alternatives](/best/self-hosted-jira-alternatives).
- **Your team is split between iPhone and Android.** Rule out minddy until it has an Android app, and check whether OpenProject's app has left beta.
- **You already use Linear or Jira Cloud.** Their apps sign in with the account you have, on both platforms. If you are thinking of leaving, compare minddy with [Linear](/alternatives/linear) or [Jira](/alternatives/jira).

Before you decide, try the three things you do most on a phone in each app you are considering: open a notification, reply to a comment and change an issue's status.
