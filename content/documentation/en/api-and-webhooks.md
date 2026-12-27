---
{
  "id": "api-and-webhooks",
  "locale": "en",
  "title": "API, webhooks and feedback SSO",
  "shareHighlights": [
    {
      "text": "API",
      "tone": "sky",
      "icon": "api"
    },
    {
      "text": "feedback",
      "tone": "lavender",
      "icon": "chat"
    }
  ],
  "summary": "Create issues or feedback through the integration API, verify signed webhooks and authenticate feedback visitors with SSO.",
  "topic": "Technical concepts",
  "type": "guide",
  "audiences": [
    "integrator"
  ],
  "workflows": [
    "T07",
    "F06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 12,
  "sourceRevision": 12,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "desktop",
      "mobile",
      "full",
      "managed"
    ],
    "evidence": [
      "lib/feedback/integration-contract.ts",
      "lib/server/integration-auth.ts",
      "lib/server/integrations.ts",
      "app/api/v1/issues/route.ts",
      "app/api/v1/feedback/route.ts",
      "app/api/v1/feedback/[id]/vote/route.ts",
      "lib/feedback/sso-jwt.ts",
      "app/f/[token]/sso/route.ts",
      "lib/server/feedback/posts.ts",
      "docs/security/project-roles.md",
      "lib/project-roles.ts",
      "components/project-integrations.tsx",
      "lib/capabilities.ts",
      "components/integrations/create-integration-wizard.tsx"
    ]
  },
  "review": {
    "revision": 12,
    "fact": "agent:claude-code (MIN-1238: regenerating an integration key, in #integration-api-and-webhooks; checked against lib/server/integrations.ts, lib/server/webhooks.ts, lib/server/mcp/tools.ts and components/project-integrations.tsx; covered by unit tests; no figure affected; agent review, not human acceptance); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-867: integrations on an instance only this computer or a private network reaches, checked against lib/capabilities.ts, lib/feedback/integration-contract.ts (usage.reachability), lib/server/integration-prompt.ts, lib/server/mcp/tools.ts and components/integrations/create-integration-wizard.tsx; covered by lib/feedback/integration-contract.test.ts and lib/server/integration-prompt.test.ts; no figure affected; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1238 passage written with catalog UI labels in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-867 passage written from the code with catalog UI labels; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "integration-troubleshooting",
    "minddy-mcp"
  ],
  "aliases": [
    "integration-api-and-webhooks",
    "feedback-ingestion-and-sso"
  ],
  "tags": [
    "Create issues or feedback and receive signed webhooks",
    "Connect feedback ingestion and visitor SSO"
  ],
  "figures": [
    {
      "id": "integration-api-and-webhooks-flow",
      "kind": "diagram",
      "src": "/documentation/en/integration-api-and-webhooks-flow.svg",
      "alt": "Diagram: Server keeps the project integration key. POST issues or feedback with correct key kind. Owner selects an issues webhook destination. Receiver verifies raw-body HMAC and delivery UUID.",
      "caption": "Read the stages in order. Server keeps the project integration key. `POST` issues or feedback with correct key kind. Owner selects an issues webhook destination. Receiver verifies raw-body HMAC and delivery UUID.",
      "revision": 12,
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
            "title": "Server keeps the project integration key"
          },
          {
            "title": "`POST` issues or feedback with correct key kind"
          },
          {
            "title": "Owner selects an issues webhook destination"
          },
          {
            "title": "Receiver verifies raw-body HMAC and delivery UUID"
          }
        ]
      }
    },
    {
      "id": "feedback-ingestion-and-sso-workflow",
      "kind": "diagram",
      "src": "/documentation/en/feedback-ingestion-and-sso-workflow.svg",
      "alt": "Separate backend-ingestion and browser-SSO sequences with distinct secrets.",
      "caption": "The ingestion key authenticates server requests. The board SSO secret signs a short-lived, single-use visitor token.",
      "revision": 12,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        1100,
        760
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "columns",
        "title": "Two separate feedback flows",
        "columns": [
          {
            "title": "Server-side ingestion",
            "items": [
              "Backend keeps the feedback key",
              "`POST /api/v1/feedback` with Bearer key and stable user identity",
              "HTTP 201: saved post in team inbox; board may be disabled"
            ]
          },
          {
            "title": "Browser visitor SSO",
            "items": [
              "Backend keeps the separate board SSO secret",
              "Sign `HS256` JWT with `sub`, `exp` and unique `jti`; lifetime ≤ 600 s",
              "Redirect browser to `/f/<board-token>?sso=<jwt>`",
              "One-time token creates visitor session; open My feedback"
            ]
          }
        ],
        "note": "Never send the ingestion key or SSO secret to browser code. Clock skew tolerance: 60 s."
      }
    }
  ],
  "requiredFigures": [
    "integration-api-and-webhooks-flow",
    "feedback-ingestion-and-sso-workflow"
  ]
}
---

The integration API accepts server-side issue or feedback submissions with project-bound keys. Issues integrations can also send signed webhooks; feedback visitor SSO uses a separate board secret. Follow the relevant endpoint, identity and delivery checks: keys stay on the server, and SSO redirect tokens must stay out of shared logs.

## Create issues or feedback and receive signed webhooks {#integration-api-and-webhooks}

The project owner creates an integration with **New integration** on the title line of **Project settings** → **Integrations**. Choose `issues` for internal work entering triage or `feedback` for user requests with votes/public status. The plaintext `mdy_` key is shown once. Store it only on your server, conventionally as `MINDDY_API_KEY` or `MINDDY_FEEDBACK_KEY`, never in a browser, source control or shared logs. Each integration is listed with its name, key prefix, creation date, last use and an **Issues** or **Feedback** badge. To replace a key that leaked or was lost, the owner chooses **Regenerate key** in the integration's ⋯ menu and confirms. The new key is shown once, and the old one stops working immediately. The integration keeps its name, its issues, its default objective and its webhook, whose signatures are computed with the new key from then on: update your server for both. A revoked integration cannot get a new key. The owner can also ask an agent connected through MCP, which uses `minddy_regenerate_integration_key` and receives the new key. To revoke one, the owner chooses **Revoke** in its ⋯ menu and confirms; it then carries a **Revoked** badge and moves to the end of the list, dimmed. Revocation is permanent and unknown/revoked keys both return 401 `invalid_api_key`. Keys are project-bound and their kind cannot call the other endpoint family (403 `wrong_key_kind`). An integration is not a person: it has no project role and keeps the fixed permissions of its kind when members' roles change. Readers do not see integrations.

Integrations call the instance at its configured address. On a self-hosted instance that only this computer can reach, such as a [local instance](/docs/install-locally#inbound-reachability), only code running on the same computer can call the API; on a private network or VPN address, only devices connected to it can. The **New integration** wizard says so on its first step. A key created through MCP or Numo returns a `reachability` object in its `usage`, and the generated prompt tells your coding agent. Outgoing webhooks are not affected: minddy still delivers to an address your app exposes.

![Diagram: Server keeps the project integration key. POST issues or feedback with correct key kind. Owner selects an issues webhook destination. Receiver verifies raw-body HMAC and delivery UUID.](/documentation/en/integration-api-and-webhooks-flow.svg)

### Send input with the correct fields {#send}

Use `GET /api/v1/issues/options` for project category IDs and `priority`/`effort` values. Then `POST /api/v1/issues` with a non-empty `title` and optional Markdown `description`, `priority`, `effort` and `categories`.

| Field | Limit |
| --- | --- |
| Title | 500 characters |
| Description | 65,536 characters |
| Categories | 50 IDs |

Created work always enters triage; `status`, `assignee` and `parent` are not externally settable. A 201 response gives `id`, `number`, `identifier` and `status`. For feedback fields, identity checks and moderation, use the [feedback ingestion procedure](#feedback-ingestion-and-sso).

```bash
curl --fail-with-body --request POST "$MINDDY_ORIGIN/api/v1/issues" \
  --header "Authorization: Bearer $MINDDY_API_KEY" \
  --header 'Content-Type: application/json' \
  --data '{"title":"Demo report","description":"Reproduce with demonstration data","priority":"low","effort":"s"}'
```

### Verify and deduplicate outbound events {#receive}

An `issues` integration can send `issue.created`, `issue.status_changed` and `issue.updated`. The project owner must choose a new webhook destination with **Configure the webhook…** in the integration's ⋯ menu. Once a destination is set, the **Webhook** line under the integration shows the last delivery, accepted or refused with its date, or **No delivery yet**. Agents may tune existing events/scope or disable it, but cannot create a new outbound channel. Scope `integration` includes only this key’s issues; `all` includes every project issue. Verify `X-minddy-Signature` as `sha256=` plus HMAC-SHA256 of the raw received bytes using the lowercase SHA-256 hex digest of the API key as HMAC key. Compare in constant time before trusting the payload. Do not parse and reserialize before hashing. `X-minddy-Delivery` matches `delivery_id`; deduplicate by that UUID.

### Handle failed requests and delivery limits {#limits}

Delivery is best effort: a five-second timeout and one immediate retry on network errors or 5xx, then permanent drop. Duplicates and reordering are possible. Persist the verified payload, return 2xx promptly and process afterward. `issue.updated` batches changes; `description`/`plan` changes identify the field without values. Check the last delivery status in settings. HTTP 429 requires honoring `Retry-After`. Validation errors are 422; a reached issue quota is a definitive 403 `issue_limit_reached`. A timed-out creation can have succeeded, so inspect its outcome before retrying. Feedback voting has its [own endpoint and limits](#errors).

## Connect feedback ingestion and visitor SSO {#feedback-ingestion-and-sso}

The project owner creates a feedback integration key in project settings. Save the shown-once key as `MINDDY_FEEDBACK_KEY` in your backend's secret configuration. Never embed it in browser code. Use the origin of the target instance for `MINDDY_ORIGIN`, without a trailing slash.

```bash
curl -i "$MINDDY_ORIGIN/api/v1/feedback"   -H "Authorization: Bearer $MINDDY_FEEDBACK_KEY"   -H 'Content-Type: application/json'   --data '{"title":"Show the delivery date","body":"Our support team needs the planned date.","user":{"external_id":"demo-user-1","name":"Demo reader"}}'
```

Supply a non-empty `title` (200 characters maximum), optional `body` (10,000), and `user.external_id` and/or `user.email`. `user.name` is optional. Limits are 255 characters for external ID, 254 for email and 200 for name. Your backend vouches for identity; anonymous ingestion is rejected. Success is HTTP 201 with post `id`, `status`, `review_state`, `votes` and pseudonym. The board need not be enabled for ingestion. `analyze` is a boolean defaulting to `true`; the string `"false"` is rejected. Set it to `false` to bypass moderation, categorization and duplicate merging for that post and give it the review state `published` without waiting. That review state does not enable the board or bypass post visibility rules or spam status. The API creates public posts by default and does not accept a private-visibility parameter.

### Votes, failures and webhooks {#errors}

`POST` `{"user":{"external_id":"demo-user-1"}}` to `/api/v1/feedback/<id>/vote` with the same headers. One identity gets one vote; repeating the vote is idempotent. A merged post returns 409 `post_merged` naming its canonical target.

Creation allows 20 calls per minute per key, votes 60. Honor `Retry-After` on 429. Check 401 `invalid_api_key`, 403 `wrong_key_kind`, 400 `invalid_json` and 422 field errors before retrying. Creation is not an idempotent update: verify a lost response in the team's inbox before repeating. Feedback keys have no outbound issue webhook. A separately configured `issues` integration supports that channel, with its own signature and best-effort delivery contract.

### Identify browser visitors with SSO {#sso}

Enable the board and configure its separate SSO secret as owner. Your backend signs an `HS256` JWT with stable `sub`, required `exp`, and optional `email`/`name`. Use at most 600 seconds lifetime and a unique `jti`; the verifier tolerates 60 seconds clock skew. Redirect to `/f/<board-token>?sso=<jwt>` immediately. Tokens are consumed once per board; a replay needs a freshly signed token. Never reuse the ingestion key as SSO secret. Keep tokens out of logs and shared screenshots.

Verify that the visitor opens My feedback under the intended identity. An expired token needs a fresh redirect. Rotate the board SSO secret with its confirmation when compromised and update the backend together. The email-code flow remains the alternative when SSO is unavailable.

![Separate backend-ingestion and browser-SSO sequences with distinct secrets.](/documentation/en/feedback-ingestion-and-sso-workflow.svg)


## Choose an objective for feedback {#feedback-objective-default}

For a `feedback` integration, the owner may choose the objective at creation, or later on the **Objective for new feedback** line under the existing integration in **Project settings** → **Integrations**; that picker can also create a new objective. Only an active objective in the same project is accepted. Each new `POST /api/v1/feedback` submission inherits this default, including with `analyze: false`; do not send `objective_id` in the ingestion payload. The 201 response includes the assigned `objective_id` or `null`. Changing or clearing the default affects future submissions only. An unavailable default returns 422 `objective_not_found`: select an active objective or clear the default before retrying. Numo review does not infer objectives. Promotion inherits the feedback objective and categories.
