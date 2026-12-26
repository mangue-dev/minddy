---
{
  "id": "feedback",
  "locale": "en",
  "title": "Feedback",
  "shareHighlights": [
    {
      "text": "Feedback",
      "tone": "lavender",
      "icon": "chat"
    }
  ],
  "summary": "Publish a feedback board, follow requests, moderate submissions and connect accepted feedback to project work.",
  "topic": "Feedback and requests",
  "type": "guide",
  "audiences": [
    "owner",
    "visitor",
    "member"
  ],
  "workflows": [
    "F01",
    "F02",
    "F03",
    "F04",
    "F05"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 19,
  "sourceRevision": 19,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-24",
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
      "content/knowledge/feedback.md",
      "components/project-feedback-settings.tsx",
      "app/api/projects/[id]/feedback/settings/route.ts",
      "lib/server/feedback/posts.ts",
      "app/f/[token]/feedback-auth.tsx",
      "app/f/[token]/actions.ts",
      "app/f/[token]/me/page.tsx",
      "lib/server/feedback/otp.ts",
      "lib/feedback/types.ts",
      "components/feedback/feedback-team-page.tsx",
      "lib/server/feedback/comment-guard.ts",
      "app/api/projects/[id]/feedback/[postId]/comments/route.ts",
      "app/api/projects/[id]/feedback/[postId]/promote/route.ts",
      "app/api/projects/[id]/feedback/[postId]/link/route.ts",
      "lib/server/feedback/merge.ts",
      "lib/server/feedback/status-sync.ts",
      "lib/server/feedback/notify.ts",
      "components/feedback/feedback-settings-shared.tsx",
      "lib/server/feedback/public-nav.ts",
      "app/f/[token]/voice/route.ts",
      "app/f/[token]/feedback-board-client.tsx",
      "lib/server/feedback/voice.ts",
      "lib/server/feedback/voice-limits.ts",
      "supabase/migrations/20270106320000_atomic_public_feedback_and_share_limits.sql",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-integrations.tsx",
      "app/f/[token]/public-comments.tsx",
      "lib/capabilities.ts",
      "components/reachability-note.tsx",
      "components/settings/collaboration-board-group.tsx",
      "components/feedback/feedback-setup-wizard.tsx"
    ]
  },
  "review": {
    "revision": 19,
    "fact": "agent:claude-code (MIN-1297: on a local instance the feedback setup offers the API alone, checked against components/feedback/feedback-setup-wizard.tsx and components/settings/collaboration-board-group.tsx; no figure affected); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; 2 screenshot(s) recaptured on 2026-10-20 from the local candidate and inspected; 2 screenshot(s) without a current capture script keep their earlier capture and evidence; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 3 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1060 follow-up: the settings checklist now greys out a password-protected share with its note and leaves out a disabled link, checked against app/api/projects/[id]/feedback/settings/route.ts, components/feedback/feedback-settings-shared.tsx, lib/server/feedback/public-nav.ts and messages/*.json; the privacy footer left the public pages (components/public-page-shell.tsx), so feedback-pages-and-views-workflow was recaptured on 2026-12-07 from a local candidate against the preview demo account and inspected; the settings checklist was not exercised in a browser); agent:claude-code (MIN-1060 collaboration board: board publication, tabs and visibility sections rewritten against components/settings/collaboration-board-group.tsx, components/settings/project-shares-section.tsx, components/share-board-switch.tsx, lib/server/share-board.ts, lib/server/feedback/public-nav.ts and messages/*.json; the Sharing tab, the row and dialog switches, the anonymous board tabs and a protected tab's password prompt were exercised in a browser on a local candidate against the preview database with disposable data; publish-a-feedback-board-workflow recaptured on 2026-12-07 from the Sharing tab with the demo account and inspected in en and fr; SSO and accent color not exercised); agent:claude-code (MIN-1060 optional Feedback tab: the Feedback tab switch, the Feedback on the board switch, visitor identity moved to the Feedback settings, the Copy link button and the single-tab rule, checked against components/settings/collaboration-board-group.tsx, components/project-feedback-settings.tsx, lib/server/feedback/public-nav.ts and messages/*.json, and exercised in a browser on a local candidate against the preview database with disposable data; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales and inspected in en and de); agent:claude-code (MIN-1060: the Feedback tab row of the board card now links to the Feedback settings instead of carrying a switch, checked against components/settings/collaboration-board-group.tsx and messages/*.json; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales and inspected in fr); agent:claude-code (MIN-1060 tab order: the Tab order row of the board card, checked against components/settings/board-tab-order.tsx and lib/server/feedback/public-nav.ts and exercised with mouse and keyboard on a local candidate against the preview database; publish-a-feedback-board-workflow recaptured on 2026-12-07 in the six locales); agent:claude-code (MIN-1060 board chrome: tabs carry an icon and the application's tab style, the content sits in a framed pane on desktop, a tab change shows the target's skeleton, and the email confirmation dialog verifies the code once typed, with Resend code and Change email, checked against components/public-board-tabs.tsx, components/public-page-shell.tsx, components/public-board-content.tsx, app/f/[token]/feedback-auth.tsx and messages/*.json; the email step was exercised in a browser on a local candidate and the code step only with its screen forced, since the candidate sends no email; publish-a-feedback-board-workflow, submit-and-follow-feedback-workflow and feedback-pages-and-views-workflow recaptured on 2026-12-07 in the six locales; no prose correction needed); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-867: the board on an instance only this computer or a private network reaches, checked against lib/capabilities.ts, components/reachability-note.tsx, components/settings/collaboration-board-group.tsx, components/feedback/feedback-setup-wizard.tsx and components/pages/share-choices.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-863: board sign-in without application email (no email-code sign-in, reading stays open, SSO still identifies), checked against app/f/[token]/feedback-auth.tsx, app/f/[token]/header-identity.tsx, app/f/[token]/me/me-client.tsx, lib/server/feedback/otp.ts and messages/*.json; not checked on a running instance; no figure recaptured); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1297 passages written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (MIN-1060 follow-up: en paragraph on protected shares in the tab checklist rewritten with the catalog note; agent review, not human acceptance); agent:claude-code (MIN-1060 collaboration board: en changed passages, alt text and captions written with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1060 optional Feedback tab passages with catalog UI labels; reviewed against the English source; agent review, not human acceptance); agent:claude-code (en MIN-867 passage written from the code with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-863 passage written from the code with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "api-and-webhooks"
  ],
  "aliases": [
    "publish-a-feedback-board",
    "submit-and-follow-feedback",
    "moderate-feedback",
    "feedback-to-issue",
    "feedback-pages-and-views"
  ],
  "tags": [
    "Publish a feedback board",
    "Submit, vote and follow feedback",
    "Review feedback privately and reply publicly",
    "Merge feedback and connect it to delivery",
    "Add public pages and views to a feedback board"
  ],
  "figures": [
    {
      "id": "publish-a-feedback-board-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/publish-a-feedback-board-workflow.webp",
      "alt": "Collaboration board card turned on, with the Public URL concealed and its Copy link button, the Feedback tab row with its Feedback settings button, the tab order and the accent color switch.",
      "caption": "In the Sharing tab, the owner turns on the collaboration board. The Feedback tab row leads to the Feedback settings. This demo board's URL is concealed.",
      "revision": 19,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        948,
        470
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "submit-and-follow-feedback-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/submit-and-follow-feedback-workflow.webp",
      "alt": "Visitor feedback form with a title, description and public visibility enabled.",
      "caption": "A signed-in visitor submits a need and chooses whether it appears publicly. The example was actually submitted with automatic review disabled.",
      "revision": 19,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        624,
        369
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "feedback-objective-selection",
      "kind": "screenshot",
      "src": "/documentation/en/feedback-objective-selection.webp",
      "alt": "Component preview of the feedback objective selector and a feedback integration default, both set to Docs.",
      "caption": "Objective selectors with demonstration data. New feedback inherits the integration default.",
      "revision": 19,
      "reviewed": true,
      "capturedAt": "2026-10-10",
      "viewport": [
        680,
        301
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "feedback-pages-and-views-workflow",
      "kind": "screenshot",
      "src": "/documentation/en/feedback-pages-and-views-workflow.webp",
      "alt": "Published feedback guide selected in the board navigation and readable without sign-in.",
      "caption": "Share a page, then turn on Include on the collaboration board for its link. This demonstration page was opened anonymously; the opaque URL keeps `noindex`.",
      "revision": 19,
      "reviewed": true,
      "capturedAt": "2026-12-07",
      "viewport": [
        1328,
        668
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "publish-a-feedback-board-workflow",
    "submit-and-follow-feedback-workflow",
    "feedback-objective-selection",
    "feedback-pages-and-views-workflow"
  ]
}
---

Feedback connects visitor requests to the project team’s review and delivery work. Owners configure the public board, visitors submit and follow requests, and members moderate or link them to issues. Keep public replies, internal notes and separately published pages or views distinct when managing access.

## Publish a feedback board {#publish-a-feedback-board}

As the owner, open **Feedback** in project settings and complete the setup if the project has none. It turns on the project's collaboration board with its **Feedback** tab, where visitors post and vote. The board itself is managed in the [**Sharing** tab](/docs/projects#shared-items): its switch, its **Public URL**, the **Feedback tab** row and the accent color. Choose **Copy link** beside the public URL and open it in a signed-out browser to check the visitor view. Only the owner can change publication, rotate tokens or manage the SSO secret.

Feedback is optional on the board. The switch of the **Feedback on the board** card, in **Feedback**, turns it on or off. In **Sharing**, the **Feedback tab** row shows the state, and **Feedback settings** opens that card. Turned off, the board keeps its other tabs, its address opens the first of them, and the feedback pages are unavailable. The **Feedback on the board** card also sets public comments, category display and whether visitors identify by email code or through configured SSO. Review visible data before distributing the URL. Visitors can read without identification; posting, voting and commenting need a board identity. Public representations do not expose visitor email or real name, but the team can handle identified feedback privately.

On a self-hosted instance that only this computer can reach, such as a [local instance](/docs/install-locally#inbound-reachability), visitors can't open the board. The feedback setup therefore offers no board there, only the feedback API for your own app, and says that code running on this computer alone can call it. A board turned on before stays in **Sharing**, where you can turn it off. On a private network or VPN address, only devices connected to it can open the board.

### Publication and ingestion are separate {#channels}

Turning off the board, or its **Feedback** tab, makes the feedback visitor pages unavailable. Server-to-server ingestion uses a separate feedback integration key and can continue without them. A post's public choice, review state and spam status also govern its visibility; “board enabled” alone does not publish every post.

The owner turns **Numo review** on or off in the project's Feedback settings; there is no separate instance switch. With review on, public-board and integration submissions wait for review before publication, while feedback created by the team is not held. Anything flagged sensitive, such as a vulnerability or personal data, turns private and waits under **To review**. Review runs on the instance's AI provider and the project owner's AI budget: when the budget runs out, feedback waits, visible to the team only, unless the owner turns on **Publish without review when the AI budget runs out**. With review off, feedback is published as submitted, without automatic categories, prank filtering or the privacy check. The same happens when the owner has no AI, neither the instance's nor a key of their own: review does not run. Check the review queue after a demo submission. Numo sends public replies only when explicitly requested.

![Collaboration board card turned on, with the Public URL concealed and its Copy link button, the Feedback tab row with its Feedback settings button, the tab order and the accent color switch.](/documentation/en/publish-a-feedback-board-workflow.webp)

## Submit, vote and follow feedback {#submit-and-follow-feedback}

Open the board's public URL. You can read public posts without a minddy account. To submit, vote or comment, identify through the board's email-code flow or the product's SSO link. Email codes need the instance's application email: without it, the board offers no email-code sign-in, visitors can still read it, and only the product's SSO link identifies them. A code lasts ten minutes and allows five attempts; wait at least sixty seconds before requesting another. Never share the code.

Search existing requests before posting. Write a specific title and describe the need and its context. Titles allow 200 characters and bodies 10,000. The public option is selected by default; clear it to send the request privately to the team. Review the text for secrets before submitting. Optional moderation can keep the request pending before it appears publicly.

Use the microphone in the submission form to dictate the title and description. Identify through the board first, allow microphone access, then stop recording and review the text before choosing Send. Dictation fills the draft; it does not submit the request. Availability depends on the instance’s working transcription and AI providers and on the project owner’s AI budget; there is no separate instance switch for voice. The microphone shows only when the project owner has transcription and AI available; the visitor's own setup plays no part. Usage is charged to that owner under their provider settings, rather than to the visitor’s account.

Public-board recordings are limited to 10 MiB. Transcription allows 20 requests per identified visitor and 40 per IP address per hour, per board; draft interpretation has a separate limit of 40 requests per visitor per hour. These are separate from account dictation limits. For a rate-limit message, wait before retrying; if voice is unavailable, type the request instead.

### Vote, comment and follow {#follow}

Vote on an existing request instead of duplicating it. Your identity has one vote per post, on a request you can still read: a public one, or your own. Comments require identification and enabled public comments; the public comment limit is 5,000 characters. A long thread opens on its latest comments; choose **Show earlier comments** to read the rest. You can remove your own comment after confirming, which deletes it permanently; the team can moderate public comments.

Open My feedback to find your submitted requests and votes, including what your current identity can see. Read the public status and team replies there or on the request. Team-only notes are not public replies. If SSO expired, return through a fresh product link; changing browser or identity can change the personal list.

![Visitor feedback form with a title, description and public visibility enabled.](/documentation/en/submit-and-follow-feedback-workflow.webp)

## Review feedback privately and reply publicly {#moderate-feedback}

Use the list filters to combine status, objective, categories, author, source and review state; visibility is available when the public board is enabled. Several choices within one property are alternatives, while different properties are combined. Clear the filters to return to the initial list. The list displays up to 500 requests matching these filters at a time. Open a property submenu to select its values; its count shows how many are selected. Type in the menu's search field to find a value in any property, such as an author, without opening its submenu. On mobile, the filters open in a sheet that lists each property with its values.

The project owner and Members open the project's Feedback surface and select a request from the review queue or list. Readers can read requests but not moderate them. Read the original submission, public/private choice, review state and any moderation or duplicate suggestion. Canonical title and body can be clarified while submitted originals remain preserved. Assign categories and a suitable public status; spam never appears on the public board. A private request remains separate from a merely pending public one.

Optional translation is shown beside the source for the team; the public board keeps the written feedback. Check any AI classification before relying on it. If a post is linked to an issue, its status is controlled by that issue and cannot be edited independently.

To act on several posts at once, hold Shift and click each post in the list; selected posts take a tinted background, and a click on the list's empty space clears the selection. Choose **Actions** in the floating bar, or press Command+K on macOS or Ctrl+K on Windows/Linux, to **Change status**, **Change objective**, **Add a category** or **Remove a category**, **Change visibility** when the board is published, publish pending AI reviews, or **Move to trash** after a confirmation. **Declined** and **Spam** ask for the same confirmation as on a single post, and a post whose status follows a linked issue keeps it. **Ask Numo** in the bar, or @, opens Numo with every selected post in its context.

### Notes and public responses {#responses}

Choose internal discussion for team notes. Public replies are visible to visitors; check visibility before sending. A reader with **Can comment** can take part in internal discussion threads but cannot reply publicly on the board. Replies inherit their thread's visibility, so an internal composer choice cannot make a reply inside a public thread private. Numo public answers need an explicit request; mentioning Numo in a public comment does not trigger an automatic reply.

Team members can delete public comments for moderation. Editing stays with the author, and visitor words are never rewritten by the team. Internal comments retain author-only rules. After a public reply or moderation action, inspect the signed-out board to confirm the intended visibility.

### Choose an objective for feedback {#feedback-objective}

The list shows the linked objective below the author and categories. In the objective properties, the feedback count includes its requests outside the trash that have not been merged, including private ones visible to the team. Select the count to open Feedback filtered to that objective, with all statuses included.

As the owner or a Member, choose **Objective** in the feedback properties, or when creating internal feedback. Choose **None** to remove the link. The objective must belong to this project. This association is internal and does not expose private objectives on the public board. It does not count as issue progress.

The project owner can choose an optional objective when creating a feedback integration in **Project settings** → **Integrations**, or change it later on the **Objective for new feedback** line under an existing feedback integration. That picker can also create a new objective. New API submissions inherit that objective, including with `analyze: false`; changing the default does not move existing feedback. If the objective is in the trash, choose an active objective or clear the default before submitting again. Numo never chooses an objective during feedback review. Ask Numo explicitly to link or unlink a request when you want its help.

Promotion starts the new issue with the feedback objective and categories. You can change them in the creation form. If no objective was chosen, promotion keeps it empty, even with Smart Fill enabled. Changing a feedback objective later does not move an already linked issue. Feedback can merge only when both requests have the same objective, including both having none; align their objectives first if the team decides they describe the same need.

A merged group shares one objective. Changing the main request’s objective also updates the absorbed requests, so the group can still be merged later.

![Component preview of the feedback objective selector and a feedback integration default, both set to Docs.](/documentation/en/feedback-objective-selection.webp)

## Merge feedback and connect it to delivery {#feedback-to-issue}

As the owner or a Member, open the feedback request, choose **Merge into…** and pick the canonical request from the same project in the command palette. The entry appears only when another request can take it. Read both needs first: similar wording is not proof of the same outcome. The current request becomes the duplicate, votes unite by identity and the duplicate redirects to the canonical request. If the canonical request is not public, its author still opens the duplicate they wrote, read-only, while others get no page. Review the merge activity; the undo action uses that merge event. Reject an incorrect AI merge suggestion rather than accepting it just to clear the queue.

### Create or link work {#work}

Promote a request to a new issue when work is not already tracked. Review the creation fields before confirming; without supplied fields the default promotion creates `backlog` work. If an issue already exists, use the link action instead. **Link to an existing issue** opens the command palette on the project's issues, except canceled and duplicate ones. Describing the need also lists issues found [by meaning](/docs/navigation#search-by-meaning) under **Related by meaning**, after the text matches, which helps when the request does not reuse the issue's words. A post already linked cannot be promoted again. Unlinking asks for confirmation first; it keeps the last public status and stops the issue relationship.

Linked status follows the issue: `triage`/`backlog`/`duplicate` → `open`; `todo` → `planned`; `in_progress`/`in_review` → `in_progress`; `done` → `shipped`; `canceled` → `declined`. Moving work back to `backlog` also reopens the feedback status. Inspect the linked issue and signed-out request after changing a state.

Team notifications on incoming feedback depend on its source and review transition. Do not promise a voter an automatic email for every merge or issue update; check public status and replies in My feedback. A link makes progress visible without exposing the private issue itself.


## Add pages, databases and views to the collaboration board {#feedback-pages-and-views}

The collaboration board gathers the share links you place on it and, when its **Feedback** tab is on, feedback, each as a tab. A link left off the board stays a direct link: it opens from its own address and shows no tabs.

Share the page, database or view first. Then turn on **Include on the collaboration board** on the last step of the share wizard or in the link's settings. The owner can also use the **On the board** switch on each row of the [**Sharing** tab](/docs/projects#shared-items). The switch appears only while the board is on. Tabs follow the **Tab order** row of that tab, and a link placed on the board later comes last.

A password-protected link can sit on the board: its tab shows its name with a lock, and opening it asks for the password. Leave a link off the board when even its name should stay private. A disabled link has no tab.

### Verify and remove access {#visibility}

Open the board signed out. Follow the tabs and confirm their titles and contents; a protected tab must ask for its password. The board and the links placed on it carry the same header and the same tabs. With a single tab, no navigation is displayed.

To remove a tab, turn off **Include on the collaboration board** for that link. That removes the tab, not the link: stop sharing to remove direct access. Turning the board off removes every tab and the feedback pages, and each link stays reachable from its own address. Check both the board and the link's own URL after a change.

![Published feedback guide selected in the board navigation and readable without sign-in.](/documentation/en/feedback-pages-and-views-workflow.webp)
