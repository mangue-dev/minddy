---
{
  "id": "instance-administration",
  "locale": "en",
  "title": "Instance administration",
  "summary": "Administer a minddy instance: get administrator access with MFA, support accounts, track costs, choose AI models and check the instance's health, back it up, restart it and edit its variables.",
  "topic": "Operate an instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H16"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 42,
  "sourceRevision": 42,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-18",
  "compatibility": {
    "version": "0.50.0 (MIN-1096 release review)",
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
      "app/(app)/admin/page.tsx",
      "app/(app)/admin/layout.tsx",
      "components/admin/admin-dashboard.tsx",
      "lib/admin-tabs.ts",
      "lib/server/admin.ts",
      "docs/self-hosting-auth.md",
      "lib/ai-model-config.ts",
      "app/api/admin/app-config/route.ts",
      "lib/server/decisions/model-validation.ts",
      "lib/server/issue-relation-inference.ts",
      "lib/server/model-capability-validation.ts",
      "app/api/cron/issue-index/route.ts",
      "lib/server/issue-semantic-search.ts",
      "components/admin/admin-accounts-dashboard.tsx",
      "components/admin/admin-costs-dashboard.tsx",
      "lib/admin-costs.ts",
      "components/admin/admin-models-dashboard.tsx",
      "lib/ai-model-config-file.ts",
      "lib/server/admin-model-config.ts",
      "lib/server/model-config.ts",
      "lib/server/assistant/admin-tools.ts",
      "lib/instance-variables.ts",
      "lib/server/instance-variables.ts",
      "app/api/admin/instance-variables/route.ts",
      "components/admin/admin-instance-dashboard.tsx",
      "components/admin/admin-variables-dashboard.tsx",
      "lib/server/recommended-models-remote.ts",
      "components/agent/model-combobox.tsx",
      "lib/server/assistant/conversation-config.ts",
      "lib/decision-engine.ts",
      "lib/server/decisions/engine.ts",
      "lib/local-owner-admin.ts",
      "components/admin/admin-two-factor-required.tsx",
      "app/api/admin/users/role/route.ts",
      "components/admin/admin-instance-status.tsx",
      "lib/instance-ops.ts",
      "lib/server/instance-ops/view.ts",
      "lib/server/instance-ops/operations.ts",
      "app/api/admin/instance/status/route.ts",
      "app/api/admin/instance/operations/route.ts",
      "deploy/self-hosted/minddyctl",
      "lib/server/scheduled-job-runs.ts",
      "deploy/self-hosted/install.sh",
      "lib/use-admin-capabilities.ts",
      "lib/managed-services.ts",
      "lib/server/agent/models-catalog.ts",
      "components/admin/admin-git-section.tsx",
      "app/api/admin/git/route.ts",
      "components/git/git-availability.tsx",
      "components/admin/admin-models-rows.tsx",
      "components/admin/admin-models-shared.tsx",
      "lib/server/decisions/decision-model.ts",
      "components/admin/admin-usage-plans.tsx",
      "lib/server/instance-usage-plans.ts",
      "app/api/admin/usage-plans/route.ts",
      "app/api/admin/usage-plans/assignments/route.ts",
      "lib/server/usage.ts",
      "supabase/migrations/20270109200234_instance_usage_plans.sql",
      "components/admin/admin-push-section.tsx",
      "app/api/admin/push/route.ts",
      "lib/server/push/instance-vapid.ts",
      "components/first-run/instance-setup-step.tsx",
      "lib/onboarding.ts",
      "lib/server/instance-setup.ts",
      "app/api/me/instance-setup/route.ts",
      "components/usage-indicator.tsx"
    ]
  },
  "review": {
    "revision": 42,
    "fact": "agent:claude-code (MIN-1207: the desktop navigation split into a rail of icons (sidebar toggle, Home, Inbox, Code review, Search; Help, usage ring and account at its foot) and a sidebar inside the page (Home, My issues, the Projects list) that the rail recalls over the page while hidden; Inbox opens beside the rail; New tab (+) after the tabs, More tabs before it; checked against components/app-rail.tsx, components/secondary-sidebar-dock.tsx, components/app-shell-chrome.tsx, components/app-tab-strip.tsx and components/usage-indicator.tsx; exercised in a browser on a local candidate against the preview database); agent:claude-code (MIN-1193: #models, a chosen OpenRouter model that OpenRouter stops offering runs minddy's built-in default and its picker says so, and minddy Cloud leaves it out of the recommended configuration, checked against lib/server/ai-chat-fetch.ts, lib/server/ai-runtime.ts, lib/server/model-availability.ts, app/api/recommended-models/route.ts, components/admin/admin-models-rows.tsx and messages/*.json; covered by unit and route tests, no browser walkthrough; no figure shows this message; existing figures kept, not recaptured); agent:claude-code (MIN-1192: #decision-model, the refusal of a decision model names the failed step of the test decision, checked against lib/server/decisions/decision-model.ts, lib/server/admin-model-config.ts, components/admin/admin-models-shared.tsx and messages/*.json; covered by unit tests, no browser walkthrough; no figure shows this toast; existing figures kept, not recaptured); agent:claude-code (MIN-1178 lot: #panels Variables tab and the redirect of former links, #instance-health Features summary, #instance-variables rewritten for the Variables tab with feature groups and the editing-off view (MIN-1185), #models recommended models (MIN-1184), #decision-model engine locked on a language model without a decision provider (MIN-1183), checked against lib/admin-tabs.ts, components/admin/admin-dashboard.tsx, components/admin/admin-instance-status.tsx, components/admin/admin-variables-dashboard.tsx, components/admin/admin-models-rows.tsx, lib/server/recommended-models-remote.ts, lib/decision-engine.ts and messages/*.json; covered by component and unit tests; the tabs checked in a local dev server with stubbed self-hosted admin responses, not on a real server); agent:claude-code (MIN-1160: #instance-health, the Server image row of the local instance's Updates section, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/view.ts, desktop/src/local-backend.ts and messages/*.json; covered by unit tests, no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-1159: instance-administration-instance recaptured on 2026-12-13 in the six locales from a disposable local self-hosted instance (pnpm self-host:local --instance, MINDDY_CONFIG_OVERRIDES=1, an administrator with two-factor authentication, a sample Resend key saved in the tab), framed on the Instance variables section; en, fr and de inspected; alt rewritten without the OpenRouter key, which moved to AI > Providers; article text unchanged); agent:claude-code (MIN-856: #push added for the Push notifications section of the Instance tab, written from components/admin/admin-push-section.tsx, app/api/admin/push/route.ts, lib/server/push/instance-vapid.ts and lib/web-push-config.ts, quoted labels checked against messages/*.json; covered by route and unit tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #usage-plans added for the usage plans of a self-hosted instance, #accounts usage plan row, #costs usage plan filter and the per-account limit sentence, #numo usage plan tools, checked against components/admin/admin-usage-plans.tsx, components/admin/admin-costs-dashboard.tsx, components/admin/admin-accounts-dashboard.tsx, lib/server/instance-usage-plans.ts, lib/server/usage.ts, lib/server/assistant/admin-tools.ts and messages/*.json; covered by unit and route tests; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-852: #panels tab renamed AI; new #ai-providers section (providers of account AI settings, key check, unconfirmed keys, second factor, notification, encrypted storage, file key); #costs provider filter, Top providers ranking, computed and unknown-cost notes and CSV columns; #models Provider row per kind of model, kinds no provider offers, removed provider and decision model on OpenRouter only; #models-file provider fields; #instance-variables without the AI keys; #decision-model and #smart-fill-relations under AI; checked against components/admin/admin-ai-providers.tsx, components/settings/provider-credentials-panel.tsx, app/api/admin/ai-providers/route.ts, components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts, components/admin/admin-models-rows.tsx, components/admin/admin-models-shared.tsx, lib/ai-model-config-file.ts, lib/admin-tabs.ts and messages/*.json; not checked in a browser on a self-hosted instance; instance-administration-flow and instance-administration-models recaptured on 2026-12-13 in the six locales from a local candidate against the preview capture admin (Cloud edition, so no Providers card), en and fr inspected; instance-administration-instance not recaptured and still shows the former OpenRouter key row); agent:claude-code (MIN-854: #git added for the Git section of the Instance tab, written from components/admin/admin-git-section.tsx, app/api/admin/git/route.ts and components/git/git-availability.tsx, quoted labels checked against messages/*.json; covered by component tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-853: #instance-health moves the version to the new Updates section with Update available, the Update operation and the local instance's update check, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/ and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-865: Scheduled jobs paragraph, checked against components/admin/admin-instance-status.tsx, lib/server/scheduled-job-runs.ts and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-1076: added the CSV export sentence to Costs, checked against components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts and messages/*.json; not checked in the running app; figures show other tabs and were not recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-928: event screening added to the Assistant category of Models, checked against lib/ai-model-config.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-929: Background turns per day added to the Assistant card of Models, checked against lib/ai-model-config.ts and lib/ai-model-config-file.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-930: home summary added to the Assistant category of Models, checked against lib/ai-model-config.ts); agent:claude-code (MIN-954: sentence on Numo's model on minddy Cloud in #models, source audit against lib/server/assistant/conversation-config.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954 model roles: #models, #models-file, #decision-model and #smart-fill-relations rewritten for one model per role, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot still shows the former category cards and needs a recapture); agent:claude-code (MIN-954: recommended models and routing shortcuts removed from #models and #models-file, checked against components/admin/admin-models-dashboard.tsx and lib/ai-model-config-file.ts); agent:claude-code (MIN-980: decision engine switch in #decision-model, per-member decision model and the models file's decision engine in #models-file, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot does not show the new switch and was not recaptured); agent:claude-code (MIN-1001: Smart Fill leaves the decision model out of #decision-model, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: Models figure text rewritten for one card per kind of model, checked against components/admin/admin-models-dashboard.tsx; 2 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (Accounts tab reworded: account count shown as a sentence, shorter support lookup; article text checked against components/admin/admin-accounts-dashboard.tsx and messages/en.json, no correction needed; instance-administration-flow recaptured with the capture admin on a local candidate reading the preview database and reviewed; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: #models, #costs and #models-file rewritten for one language model per task difficulty, Numo request sorting and the Model routing card, source audit against lib/ai-router.ts, lib/server/ai-router.ts, lib/ai-model-config.ts, lib/ai-model-config-file.ts and components/admin/admin-costs-dashboard.tsx; instance-administration-models recaptured in six locales on 2026-12-08 from a local candidate against the preview database and inspected; figure alt updated; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 tiers: #models reasoning level per language model, personal-key default models and reasoning levels per task difficulty, earlier-version values, the models file and the language-model decisions toggle, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and lib/server/decisions/engine.ts); agent:claude-code (MIN-1131 Auto router calibration: #costs Model routing counts requests next to calls, and #models describes how a hesitant decision model and the fixed rules pick a difficulty, source audit against lib/ai-router.ts, lib/server/ai-router.ts, components/admin/admin-costs-dashboard.tsx and supabase/migrations/20270109200231_ai_router_calibration.sql; no figure shows these passages; existing figures kept, not recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: two-factor prompt screen, desktop local owner access without a second factor, local re-sign-in for instance variables, and the Admin role controls of Accounts, source audit against lib/server/admin.ts, lib/local-owner-admin.ts, app/(app)/admin/layout.tsx, lib/server/admin-users.ts, app/api/admin/users/role/route.ts and components/admin/admin-accounts-dashboard.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1148: the Admin role controls of #accounts ask for a recent two-factor code, source audit against app/api/admin/users/role/route.ts, lib/server/admin.ts and components/admin/admin-guarded-write.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1146: #instance-health added for the Instance tab's health, features, backups, scheduled jobs, maintenance and recent operations, #panels and #instance-variables updated, source audit against components/admin/admin-instance-status.tsx, components/admin/admin-instance-dashboard.tsx, lib/server/instance-ops/ and deploy/self-hosted/minddyctl; the tab was checked in a local dev server with a fake agent state, not on a real server; the instance-administration-instance figure still shows the variables alone and was not recaptured); agent:claude-code (MIN-860: Costs shown whenever the instance shares AI, the instance AI in #costs and #models, the Instance AI (optional) label in #instance-variables, and the platform catalog available with an instance AI in #decision-model and #smart-fill-relations, source audit against lib/admin-tabs.ts, lib/use-admin-capabilities.ts, lib/server/agent/models-catalog.ts, lib/instance-variables.ts and messages/*.json; no browser walkthrough; the instance-administration-instance screenshot still shows the former OpenRouter key label and was not recaptured, its alt text stays accurate); agent:claude-code (MIN-1167: the Set up your instance step of an administrator's getting-started steps, its AI, Git and Email items, the dialogs it opens, the local list, the two-factor note and Later closing it for the whole instance, checked against components/first-run/instance-setup-step.tsx, components/first-run/onboarding-screen.tsx, lib/onboarding.ts, lib/server/instance-setup.ts, app/api/me/instance-setup/route.ts, messages/*.json and their tests; not walked through on a fresh instance; no figure affected; agent review, not human acceptance)",
    "language": "agent:claude-code (en MIN-1207 rail and sidebar passages, self-written in English with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1193 #models sentence, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1192 #decision-model sentence with catalog UI wording, in the locale's register; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1178 passages with catalog UI labels, in the locale's register; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1159 figure alt with catalog UI labels, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-856 #push section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-854 #git section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1076 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-928 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-929 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1001 Smart Fill decision passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (en text unchanged; figure alt and caption reread against the new capture; agent review, not human acceptance); agent:claude-code (en MIN-1097 Auto router passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1131 routing passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-857 admin access and role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1148 role passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1146 Instance health passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1167 instance setup section with catalog UI labels; self-written; agent review, not human acceptance)",
    "date": "2026-12-18"
  },
  "related": [
    "authentication-and-email",
    "instance-configuration",
    "recommended-models"
  ],
  "aliases": [],
  "tags": [
    "Use the instance administrator console"
  ],
  "figures": [
    {
      "id": "instance-administration-flow",
      "kind": "screenshot",
      "src": "/documentation/en/instance-administration-overview.webp",
      "alt": "Accounts tab with the number of accounts and the exact-email account lookup.",
      "caption": "Accounts shows the number of accounts and the support lookup; this capture comes from a demonstration instance.",
      "revision": 42,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "instance-administration-models",
      "kind": "screenshot",
      "src": "/documentation/en/instance-administration-models.webp",
      "alt": "AI tab with one card per kind of model: language models for simple, standard and complex tasks, embeddings, voice and decisions.",
      "caption": "AI shows the models of each kind for the whole instance, with one language model and reasoning level per task difficulty. No model or provider setting was changed for this capture.",
      "revision": 42,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "instance-administration-instance",
      "kind": "screenshot",
      "src": "/documentation/en/instance-administration-instance.webp",
      "alt": "Variables tab with the variables grouped by feature, the incomplete notification emails and the variables they miss, and each variable's source.",
      "caption": "Variables groups the variables by feature and shows where each value comes from; secrets keep only their last characters. This capture shows sample values.",
      "revision": 42,
      "reviewed": true,
      "capturedAt": "2026-12-15",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "instance-administration-flow"
  ]
}
---

## Establish privileged access {#instance-administration}

Instance administration is separate from project ownership. Set `ADMIN_EMAILS` to authorized confirmed account addresses in the server environment. Server-signed `app_metadata.role=admin` is another accepted role source. A valid administrator session also requires `aal2`, enrolled verified MFA and current live account/session checks. The server fails closed when those checks fail. Sign in, complete TOTP and open `/admin`. Do not edit database roles to bypass enrollment. The administrator console and its private APIs remain `noindex`.

An administrator who has not turned on two-factor authentication and opens `/admin` sees **Turn on two-factor authentication to administer this instance** instead of the console; **Open security settings** leads to [the setting](/docs/accounts#account-security). The menu entry stays visible meanwhile. One exception: on the instance the desktop app installs on your computer, the app writes `MINDDY_LOCAL_OWNER_ADMIN=1` to `.env.local`, and its administrators open the console without a second factor. The server honors this value only on the self-hosted edition and when `MINDDY_PUBLIC_APP_URL` is a loopback address such as `http://localhost:6463`; anywhere else it ignores it and logs a warning. The **Variables** tab cannot change this value.


![Accounts tab with the number of accounts and the exact-email account lookup.](/documentation/en/instance-administration-overview.webp)

![AI tab with one card per kind of model: language models for simple, standard and complex tasks, embeddings, voice and decisions.](/documentation/en/instance-administration-models.webp)

## Set up the instance from the getting-started steps {#instance-setup}

On a self-hosted instance, an administrator's getting-started steps open on **Set up your instance**, after the profile page and before the first project. The step lists the AI, Git and Email, with a check mark next to those already working. **Set up**, or **Change** once the AI works, opens the instance AI's providers over the step ([add the providers](/docs/instance-administration#ai-providers)). On the Git row, the **minddy's relay** switch connects GitHub and GitLab through minddy; turned off, it shows the fields of the instance's own GitHub App and GitLab application ([choose how Git connects](/docs/instance-administration#git)). Turning it off asks first once the instance has registered with the relay. **Set up** next to Email shows the Resend key and the two senders; **Save** writes them and selects Resend. A field left empty keeps its value. An AI added here serves every account at once: the **Discover Numo** step then follows in the same tour. Git and Email change here only when the environment file sets `MINDDY_CONFIG_OVERRIDES=1` ([edit the instance variables](/docs/instance-administration#instance-variables)); otherwise their rows only say whether they work. On an instance only its own computer opens, such as the one the desktop app installs, the list holds the AI and Git only. An administrator who has not turned on two-factor authentication sees the list without any control, each missing item marked **Not set up**, with a note to turn it on first.

**Later** moves on to the next step; once every item is ready, the button reads **Continue**. Either way, the step closes for the whole instance and does not come back, for that administrator or any other. The same settings stay in the admin dashboard, under the **AI**, **Instance** and **Variables** tabs. Accounts that are not administrators, and every account on minddy Cloud, never see this step.

## Use only capabilities present on the instance {#panels}

The console has five tabs: **Accounts**, **Costs**, **AI**, **Instance** and **Variables**. **Variables** exists on a self-hosted instance only, and a link to the variables of the former **Instance** tab opens it. **Costs** is hidden when the instance shares no AI with its accounts: it appears on minddy Cloud and on a self-hosted instance with an [instance AI](/docs/instance-configuration#instance-ai). Links to the former Overview, Users, Finances and Models tabs open **Accounts**, **Costs** or **AI**. Plan gifting depends on configured billing or an existing override. A self-hosted instance without commercial providers does not acquire Cloud billing by opening the console. Administrative changes affect the instance rather than one project; use demonstration accounts for validation.

## Support an account {#accounts}

**Accounts** shows how many accounts the instance has. Below it, find an account only by its exact email address with **Find account**. Open it to see its email confirmation status, review or **Reset** its AI usage budget, or **Gift a plan** under the condition above. On a self-hosted instance with an instance AI, the account also shows its **Usage plan**, which you can change there, and what it spent this month against the plan's cap. The tab shows no activity, sign-ups, onboarding, project counts or personal content; open an account only for a support or billing task.

**Admin role**, in an open account, gives it the administrator role with **Make administrator** or takes it back with **Remove role**, after a confirmation. The instance always keeps one administrator: removing the role from the last one is refused. Changing a role asks for your two-factor code if you have not entered it in the last minutes; on the desktop app’s local instance, the app signs an account without two-factor authentication in again instead. An account whose address is in `ADMIN_EMAILS` administers the instance whatever its role; change that list in the file or in the **Variables** tab. A new administrator also needs two-factor authentication, except on the desktop app’s local instance.

## Track the instance’s costs {#costs}

**Costs** shows what the AI providers cost the instance, in dollars as they bill it, and refreshes itself while it stays open. Choose the period in the menu at the top right of the pane, and narrow everything with the **Filters** button beside it, by feature, model or provider, when the instance uses several, or by **Usage plan** when the instance has plans. Calls made with members’ personal keys are never recorded, so they do not appear here. On a self-hosted instance, this tab follows what the instance AI spends; [usage plans](#usage-plans) cap what each account spends, and a credit limit on each key, at its provider, caps the whole instance. Four figures follow, each with its trend and its change against the previous period: total spend, requests, tokens and cost per million tokens. OpenRouter returns the price of each call; the other providers do not, so minddy prices their calls from their tokens at the rates OpenRouter publishes for the same model. A model OpenRouter does not list, for example one of an OpenAI-compatible endpoint, has an unknown price. Under the figures, a note counts the calls priced this way and the calls whose price is unknown, which the spend leaves out. With several providers, **Top providers** ranks them next to the features and models. Below come the most expensive features and models, then the spend per day by model and by feature family, the requests per day by model, **Model routing**, and the recent runs, which open on their calls. **Model routing** gives, for simple, standard and complex tasks, their share of text calls, their requests, calls and spend, and the models each ran; then how the difficulty of each request was chosen (by the task type, the decision model or the fixed rules), how the sorted Numo requests split, and what sorting them cost, billed under the **Task sorting** feature. It always covers the whole period, whatever the filters. **Export costs as CSV**, the button beside **Filters**, downloads the spend per day, then per feature, per model and per provider, with requests, tokens, cost and the requests of unknown price, for the period and filters on screen. Revenue, subscriptions and margins are not shown: Stripe billing is managed in Stripe. Per-account OpenRouter keys that no account uses any more are deleted every night.

## Cap accounts with usage plans {#usage-plans}

On a self-hosted instance with an instance AI, **Usage plans**, at the bottom of **Costs**, caps what each account spends on the instance AI. By default there is none, and every account uses the instance AI without a cap. **New plan** asks for a name and a **Monthly cap (USD)**; turn off **Access to the instance AI** for a plan that gives none. Give an account a plan from its sheet in [Accounts](#accounts), under **Usage plan**; **Unlimited** takes it away. **Plan for new accounts** gives a plan to every account created from then on, and existing accounts keep theirs. Deleting a plan makes its accounts unlimited. minddy Cloud has no usage plans: its own plans cap its AI.

A plan counts what the account spent on the instance AI since the 1st of the month (UTC), or since you last reset its budget in **Accounts**. A plan changed during the month keeps that month's spending, so a lower cap can stop the account at once. Once the cap is reached, the instance AI refuses the account's calls until the next month, in conversations, routines and automations as well as for Numo in the background. A plan without access refuses all of them. Calls made with the account's own key still run: minddy never records them, so they never count. Calls whose price is unknown do not count either, so a plan cannot cap a provider that does not publish its prices.

A capped account sees what is left of its cap in the ring at the foot of the rail; its panel gives the percentage, the plan's name and **Use my own API key**, never the amount. An unlimited account sees no indicator. In **Costs**, the **Usage plan** filter narrows the figures to the accounts of one plan, or to the unlimited ones, by the plan each account has now; **Model routing** and the recent runs stay on the whole instance.

## Add the instance AI's providers {#ai-providers}

On a self-hosted instance, **AI** opens on **Providers**: the providers the [instance AI](/docs/instance-configuration#instance-ai) runs on, for every account that has no key of its own. **Add provider** offers the same providers as account AI settings: OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen and **Generic (OpenAI-compatible)**, which also asks for the endpoint's address. The provider checks the key before it is saved: a refused key is not saved, and a saved one reports how many language, embedding and speech-to-text models it gives access to. When the provider does not answer, the key is saved and the list says it is not confirmed yet. **Edit** replaces a key and **Remove** takes the provider away after a confirmation. Each change asks for your two-factor code if you have not entered it in the last minutes; on the desktop app’s local instance, the app signs an account without two-factor authentication in again instead. The other administrators are told of each change, like a change of [instance variable](#instance-variables).

Keys are stored encrypted, and the list shows only their first characters. An OpenRouter key set in the environment file (`OPENROUTER_API_KEY`) appears as **Set in the configuration file**: **Edit** replaces it with a key stored here, and it can be removed only from the file. Changes apply within a minute, without a restart. minddy Cloud has no **Providers** card.

## Choose the models {#models}

**AI** has one card per kind of model. **Language models** holds three models, one per task difficulty, and every text task runs one of them. **Simple tasks** runs conversation titles, Smart Fill and its titles, Smart Assign, relation decisions, event screening, the home summary, merge commit messages and dictation cleanup. **Standard tasks** runs web search, CSV import mapping, the feedback review and the FAQ question box. **Complex tasks** runs brief breakdown. Each request to Numo, in a conversation, a comment or a routine, is sorted before it runs: the [decision model](#decision-model) reads it and picks simple, standard or complex. When it is unsure, the harder of the two difficulties it finds most likely runs. Complex runs only when the decision model gives it at least a 35% chance and, for Numo in the background, only when it is sure. When the decision model gives no answer within 2.5 seconds or decisions run on a language model, fixed rules decide from the request's length, attachments, selected skills and wording, and always pick standard in the background; a request of a few words goes straight to these rules. Each of the three pickers also sets its model's reasoning level, among the levels that model offers; a Numo request runs at the level of its difficulty. The same card holds **Background turns per day**, which caps the turns [Numo in the background](/docs/numo#background) runs for one member in 24 hours: 20 when empty, 0 to switch background Numo off for everyone; the models file neither carries nor resets it. **Embeddings** sets the one embedding model for issues and feedback, **Voice** the speech-to-text model, and **Decisions** the [decision model](#decision-model). No task has a model of its own. An instance that had set one language model, or a category default, in an earlier version keeps running it for simple tasks: **Simple tasks** shows it, and saving that field replaces it. **Standard tasks** and **Complex tasks** start on their defaults. A reasoning level set in an earlier version applies to all three; saving one changes only that one. **Personal keys** is folded at the bottom: for each provider, it holds the models a member's own key runs when the member never picked one, with three language models, one per task difficulty. For OpenAI, Anthropic and Google, each of the three also has a reasoning level; **Instance level** follows this card's level for that difficulty. A provider's single language model from an earlier version fills all three; saving one changes only that one.

On minddy Cloud and on the instance AI of a self-hosted instance, every member runs the **Language models** card's models and reasoning levels, and members cannot change them. A personal key gives a member the choice of three language models, one per task difficulty, each with its reasoning level; they serve Numo and every text task of that member, sorted the same way. A difficulty left on the app's default runs the provider's model under **Personal keys**; on an OpenRouter key, it runs this card's model for that difficulty, as minddy Cloud does. Until the member chooses a level, the provider's level under **Personal keys** applies, then this card's level for that difficulty.

On a self-hosted instance, **Language models**, **Embeddings** and **Voice** start with **Provider**, as in account AI settings: one provider for the three language models, one for the embedding model and one for the speech-to-text model. It lists the [providers](#ai-providers) of the instance that offer that kind of model, and the pickers below list that provider's models. Choosing another provider puts the card's models back on that provider's defaults. When no provider of the instance offers that kind of model, for example embeddings with Anthropic alone, the card says so and shows no model to choose. When the chosen provider is removed, the card says so, and its models run on another provider with that provider's defaults until you choose again. The decision model always runs through OpenRouter: without OpenRouter, **Decisions** says so, decisions go to the **Simple tasks** language model and the fixed rules sort Numo requests ([choose the decision model](#decision-model)).

A model you never chose runs the one minddy recommends: a self-hosted instance reads the [recommended configuration](/docs/recommended-models) that minddy Cloud publishes, and each picker shows its model as **Recommended by minddy**. The models you chose always win. When the file cannot be read, or when `MINDDY_RECOMMENDED_MODELS_URL` is empty or `off`, the defaults built into minddy apply and the pickers show **Default model**. The instance reads the file at most every six hours, with an anonymous request that sends nothing about the instance. When OpenRouter stops offering a model you chose, as when it withdraws a free variant, that model's calls run the default built into minddy until you choose another, and its picker says so. minddy Cloud leaves such a model out of its recommended configuration.

## Export and import the model configuration {#models-file}

At the top right of the **AI** pane, **Export** downloads the model configuration as a versioned JSON file (format `minddy.instance-models`): the model of each kind, the reasoning level of each language model, the decision engine and personal-key provider defaults. It contains no API key and no account. **Import** reads such a file and lists every change before anything is written; **Apply** writes them all, or none when one value is refused, for example a model that is not a decision model. An import replaces the configuration: settings the file leaves out return to their default. A file from an earlier minddy version is updated to the current format: its single language model, or its assistant category default, fills **Simple tasks**, its reasoning level fills all three language models, each provider's personal-key language model fills that provider's three, its embeddings category default fills the embedding model, and its per-task models, routing shortcuts and recommended models are listed and skipped. A file from a newer version is refused until the instance is updated. The file records the provider of the language models, of the embedding model and of the speech-to-text model. Imported on an instance that lacks that provider, the choice is kept, and the models run on another provider with its defaults until the provider is added.

## Administer the instance with Numo {#numo}

In a Numo conversation started from an administrator session, Numo can read the instance’s AI costs, with the same figures and filters as **Costs**, read and change the model configuration, preview and apply an import, including a configuration file you attach to the conversation, find an account by its exact email address, read its plan and AI usage budget, gift or take back a plan and, on a self-hosted instance, read the [usage plans](#usage-plans) and give one to an account. The administrator session is checked again before each of these actions, and Numo confirms every change with you before making it. These tools return no activity, projects or content of another account. [Numo in the background](/docs/numo#background) receives them too while your account is an administrator with two-factor authentication on: it reads the model configuration, the costs and the usage plans on its own, and any other action needs one of your memories, which replaces your confirmation. @Numo mentions, routines and the public documentation help never receive them.

## Check the instance and run operations {#instance-health}

The **Instance** tab opens on the state of the instance. **Health** shows the services that are stopped or unhealthy and the free disk space, with a warning under 10%. **Updates** shows the installed version and, when a release is out, **Update available** with its release notes and the **Update** button, described in [Instance updates](/docs/update-an-instance#minddyctl). On the desktop app’s local instance, it shows the app’s version, **Server image**, the image the instance runs with its image id when it was built on this computer, and **Check for updates…**: the local instance updates with the app. **Features** names each incomplete feature with the variables it misses, and **Set up** opens where you set it up: its group in the **Variables** tab, the **AI** tab, or the manual. The features that work follow on one line, then the ones that are off, each a link to where you turn it on. **Backups** shows the last backup and the last restore test, **Scheduled jobs** the last run of each job, and **Recent operations** who asked for each operation from the tab and how it ended.

On a server installed with `minddyctl`, a host agent writes this state every minute and runs the operations the tab asks for: **Update** under **Updates**, **Back up now**, **Restart** under **Maintenance**, and **Run** next to **Diagnostic**, which runs the checks of `minddyctl doctor`. Each one asks for your two-factor code if you have not entered it in the last minutes, **Update** and **Restart** ask for a confirmation first, and only one operation runs at a time. The agent accepts these four operations and nothing else, and the app never gets access to Docker. On a server installed before this version, run `sudo minddyctl agent install`. Until then, or when the agent has not reported for five minutes, each section shows the command to run on the server instead of its button. To see whether a newer version is out, the agent asks GitHub at most every six hours; `MINDDY_UPDATE_CHECK=0` in `/etc/minddy/minddyctl.conf` turns this off.

On the desktop app's local instance, **Restart** restarts it through the app; backups and the diagnostic are not available there yet. minddy Cloud shows **Features** only.

**Scheduled jobs** lists each job with its last run, its next run and, after a later success, its last failure. The scheduler reports every run to the app, so the section works the same on a server and on the desktop app’s local instance. When no run has been reported for 15 minutes, it reads **No scheduler is running**; on a server, it shows the command that prints the scheduler’s log. Runs missed in the meantime catch up once when the scheduler starts again.

## Choose how Git connects {#git}

**Git**, in the **Instance** tab of a self-hosted instance, shows for GitHub and for GitLab whether new connections use your own app, minddy's relay or nothing. The **minddy's relay** row lists what goes through minddy and what stays on the instance. While the relay is used, **Registration with the relay** shows whether the instance is registered: **Register now** registers it before the first connection, and after a failure the row gives the cause, for example a relay that does not answer, with **Try again**. On an instance that cannot be reached from the internet, **Live events** warns that synced issues and Numo mentions made on the forge do not arrive. With `MINDDY_CONFIG_OVERRIDES=1`, the **minddy's relay** switch turns the relay off after a confirmation, or back on; without it, the row shows the line of the environment file that does it. The settings are described in [Connect Git and code execution](/docs/instance-configuration#git-and-code); minddy Cloud has no **Git** section.

When GitHub and GitLab cannot be connected, the connect screens send an administrator to this section and tell a member to ask the instance administrator.

## Check push notifications {#push}

**Push notifications**, in the **Instance** tab of a self-hosted instance, shows whether browsers can receive notifications from the instance. Browsers get them straight from the instance: without VAPID keys in the environment file, the instance creates its own when it first starts and keeps them in its database. **Browsers** says which keys sign the notifications, or why none can leave, for example an address that is not HTTPS. **Contact given to push services** shows what the push services of the browser vendors see: `VAPID_SUBJECT`, or else the instance's address. **Regenerate** replaces the instance's keys after a confirmation and a recent two-factor code: browsers stop receiving notifications until minddy is opened in them again, and the other administrators are told in their Inbox. Keys set in the environment file can only be changed there. **iOS, macOS and Windows apps** reminds you that these apps cannot receive notifications from a self-hosted instance. The settings are described in [Configure complete provider sets](/docs/instance-configuration#configure); minddy Cloud has no **Push notifications** section.

## Edit the instance variables {#instance-variables}

On a self-hosted instance whose environment file sets `MINDDY_CONFIG_OVERRIDES=1`, the **Variables** tab changes some of its variables without editing the file: the administrator addresses, the email provider and senders, your own GitHub and GitLab apps, where the [recommended models](#models) come from and the publication of the model configuration, analytics, and the instance name and contact address. The installation guide asks whether to allow it, and the desktop app turns it on for the instance it installs on your computer. Only the file turns it on or off; minddy Cloud has no **Variables** tab. The keys of the instance AI are not instance variables: add them in the **AI** tab ([add the providers](#ai-providers)), whether editing is on or not.

The variables are grouped by the feature they configure. A group's header names its features that are off or incomplete, and an incomplete feature lists the variables it misses first, each linked to its row. Without `MINDDY_CONFIG_OVERRIDES=1`, the tab says how to turn editing on, then lists, group by group, the features that are incomplete with the variables to set in the file, and those that are off with a link to how to turn them on.

![Variables tab with the variables grouped by feature, the incomplete notification emails and the variables they miss, and each variable's source.](/documentation/en/instance-administration-instance.webp)

The search field above the list finds a variable by its name, label or description. A value saved in the tab overrides the file, and **Remove** brings the file value back. Each variable shows where its value comes from; secrets show only their last characters. Most changes apply within a minute; the tab names those that apply after the instance restarts, and a notice above the list then offers **Restart**, or the command to run on the server. Database access, encryption keys, the app address and build-time values can only be set in the file, so a wrong value in the tab never locks you out: remove it, or set `MINDDY_CONFIG_OVERRIDES=0` in the file to go back to the file values.

Saving a secret or the administrator addresses asks for your two-factor code if you have not entered it in the last minutes, and you cannot remove your own address. On the desktop app’s local instance, the app signs an account without two-factor authentication in again instead. Every change appears in the inbox of the other administrators, including those named by role, and by email to every administrator, you included, when the instance sends email. Saving an unchanged value records nothing. Each variable keeps its last versions, with who changed it and when; **Restore** brings one back. Values are stored in the database, encrypted when workspace encryption is on.

## Choose the AI decision model {#decision-model}

Under **AI**, **Decisions**, **Decision model** sets the one decision model that answers every AI decision of the instance: Smart Assign, relation decisions, event screening and the feedback review. Smart Fill skips it and asks the language model directly: choosing categories left the decision model unsure on most issues, so asking it first mostly added a call and a wait. There is no per-project or per-feature choice; a member can choose another decision model for their own OpenRouter key in their AI settings. The picker lists only OpenRouter models that publish the decision capability; chat, embedding and transcription models never appear. Saving test-calls the candidate with a representative decision. A model that is not a decision model, refuses the request, returns an invalid answer or takes longer than 5 seconds is refused, and the current model stays in use. The error names the failed step: OpenRouter refused the key, the key is out of credits or rate-limited, OpenRouter refused the request for another reason (its own message appears under the error), the answer could not be read (the question it failed on appears under the error), the model was too slow, or OpenRouter could not be reached. When the catalog cannot be loaded, every change is refused. On a self-hosted instance whose instance AI has no OpenRouter provider, no provider runs a decision model: **Use a language model for decisions** stays on and cannot be turned off, the card says why, and **Decision model** is hidden until OpenRouter is added.

**Use a language model for decisions**, on the same card, sends every decision to the **Simple tasks** language model instead and hides **Decision model**. It is the default of every member, who can choose otherwise in their [AI settings](/docs/ai-settings-and-usage#ai-keys-and-models). Turn it on when your instance has no decision model available, for example a self-hosted instance without an instance AI whose members use their own keys.

New decisions use the saved model within about a minute on every server process. When the model fails or answers below the confidence threshold, the decision falls back to the language model. The threshold was calibrated on Jev and other decision models spread their confidence differently, so review agreement per model in the `ai_decision_evaluations_weekly` database view after a change. Usage rows record the model that answered.

## Configure Smart Fill relations {#smart-fill-relations}

After an issue is saved, Smart Fill can index it and link it to related issues. **Embedding model**, under **AI**, **Embeddings**, turns issue titles and descriptions, and feedback, into vectors. The default is `openai/text-embedding-3-small`. Changing it starts a new index version: old and new vectors are never compared. The hourly `/api/cron/issue-index` job then indexes existing issues, 100 per run, and bills each project's owner; it never creates relations. The same model turns each query of search by meaning into a vector, using the searching member's AI provider settings, and queries are compared only with vectors of the current index version. Until an issue is indexed again, related-issue search and search by meaning reach it by its words only. The same job converts vectors stored in clear into encrypted ones once their project encrypts. Relation decisions use the [decision model](#decision-model) and fall back to the language model when it fails or is unsure.

Embedding and transcription fields refuse a model of the wrong family on save, for example a chat model in an embeddings field, and the current model stays in use. This check needs the platform catalog: when it cannot be loaded, as on a self-hosted instance without an instance AI, the choice cannot be verified and is accepted. For members who run automations on their own key, the per-provider defaults include `issue_embedding_model`: `text-embedding-3-small` for OpenAI and `gemini-embedding-001` for Google.

## Keep operator duties outside the UI {#responsibilities}

You remain responsible for least-privilege administrator membership, MFA recovery, host secrets, backups, retention, incident handling and provider costs. The console does not replace a database-plus-Storage restore or SMTP test. If access is refused, check confirmed address, allowlist, verified MFA and live session before changing anything. Revoked or banned sessions do not retain privilege merely because a JWT has not expired. Do not include other users’ private data, security factors or financial details in documentation screenshots.
