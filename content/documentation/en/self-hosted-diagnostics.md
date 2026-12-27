---
{
  "id": "self-hosted-diagnostics",
  "locale": "en",
  "title": "Instance diagnostics",
  "shareHighlights": [
    {
      "text": "diagnostics",
      "tone": "peach",
      "icon": "tool"
    }
  ],
  "summary": "Diagnose a self-hosted minddy instance: run the read-only doctor from the installed release and map each symptom to a safe check.",
  "topic": "Operate an instance",
  "type": "troubleshooting",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-27",
  "compatibility": {
    "version": "0.60.2 (release review)",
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
      "scripts/self-hosting-doctor.mjs",
      "docs/self-hosting.md",
      "docs/self-hosting-clean-room.md",
      "deploy/self-hosted/scheduler.mjs",
      "lib/instance-alerts.ts",
      "lib/server/instance-ops/alerts.ts",
      "lib/server/instance-ops/alert-messages.ts"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-1294: new #alerts section, checked against lib/instance-alerts.ts, lib/server/instance-ops/alerts.ts and lib/server/instance-ops/alert-messages.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1185: the instance variables moved to the Variables tab, checked against lib/admin-tabs.ts and scripts/self-hosting-doctor.mjs); agent:claude-code (MIN-1143: doctor Docker data root, instance overrides and scheduler log lines, checked against scripts/self-hosting-doctor.mjs and deploy/self-hosted/scheduler.mjs; no screenshot in scope; no operator rehearsal); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the recovery section: the doctor reads only the environment file (scripts/self-hosting-doctor.mjs diagnose and disabledCapabilities) while Instance tab overrides win over it (lib/server/instance-variables.ts, MIN-847); no browser walkthrough or operator rehearsal; figures not reviewed in this pass); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: doctor two-factor and local owner admin findings, checked against scripts/self-hosting-doctor.mjs and lib/local-owner-admin.ts; doctor not run against a live installation; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1178 passages with catalog UI labels, in the locale's register; self-written; agent review, not human acceptance); agent:claude-code (en MIN-1143 passages; self-reviewed against the catalog labels; agent review, not human acceptance); agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-857 doctor passage; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "instance-configuration",
    "authentication-and-email",
    "storage-and-attachments"
  ],
  "aliases": [],
  "tags": [
    "Diagnose a self-hosted installation"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Start with the installed profile {#self-hosted-diagnostics}

Run the read-only doctor from the exact release checkout and installed environment. Use `--mode full` with the upstream Compose path or managed with the provider database connection. It checks compatibility, configuration, container state, DNS/TLS, app health, disk space (deployment folder and Docker data root) and scheduler; database/migration and Storage verification require the appropriate connection. Its redaction is useful, but inspect a report before sharing it. A passing liveness check does not prove account email, readable encrypted content or restored files.

```bash
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --json
```

## Get told about a problem {#alerts}

minddy watches its server and tells every administrator when something goes wrong, then again when it is back to normal: a notification in the inbox, with its push alert, and an email when the instance [sends email](/docs/instance-configuration#optional-providers). Each problem sends one alert, however long it lasts.

| Alert | Sent when |
| --- | --- |
| Disk | Less than 10% of the disk is free. |
| Memory | Less than 10% of the memory is available for about ten minutes. |
| Service | No container of a service has worked for about five minutes. A running update does not count. |
| Daily backup | The last backup failed, or it is more than 30 hours old. |
| Changes since the backup | With [continuous backups](/docs/backups-and-restoration), a change has waited more than ten minutes to be sent. |
| Scheduled jobs | No run has been reported for 15 minutes. |
| Host agent | The agent has not reported for five minutes. |

minddy checks every five minutes, so an alert, or the return to normal, can take up to ten minutes more. Without the host agent, only the scheduled jobs are watched. A service you stopped on purpose also sends an alert.

The alerts come from the server itself. If the whole server, its network or its database is down, nothing is sent: watch the instance's address from another machine if you need to know about that too.

The alerts are on by default. To turn them off for every administrator, open the **Instance** tab of the admin dashboard and turn off **Alert administrators** under **Alerts**. The categories of the account settings do not affect them.

## Map the symptom to a safe check {#symptoms}

| Symptom | Check |
| --- | --- |
| Broad 401 responses after restoration | Verify that JWT, anon and service-role keys belong to the same stack. |
| Failed uploads or 404 files | Compare Storage policies, object records, raw bytes and keys. |
| Missing database relations | Preserve the first migration error and check disk, locks and the target URL. Rerun release bootstrap only after resolving the cause; never mark failed migrations applied by hand. |
| Realtime failures | Check publication, JWT, the WebSocket proxy and service logs. |
| Idle cron or 401 jobs | Verify scheduler state, canonical origin and `CRON_SECRET` privately. `docker compose logs scheduler` shows one line per call with its endpoint, HTTP status and duration, and the reason when a call fails. |
| Version compatibility fails | Compare `MINDDY_RELEASE` with a row of `deploy/self-hosted/compatibility.json` and `MINDDY_IMAGE` with that row or the verified immutable digest. The installer copies `MINDDY_RELEASE` from the deployment template. |

## Retain evidence and retry deliberately {#recovery}

Fix missing Docker/CLI prerequisites or incomplete API values and repeat the idempotent installer using the preserved environment. Correct runtime public URLs and recreate the application; rebuilding the OCI image is unnecessary. Do not delete non-empty buckets, reset database data or rotate roots to clear warnings. Optional-disabled capability reports can be expected when those providers are intentionally absent. The doctor reads only the environment file. When that file sets `MINDDY_CONFIG_OVERRIDES=1`, a value saved in the **Variables** tab of the admin dashboard overrides it. The doctor then adds this note to the findings such a value can change and reports a missing `ADMIN_EMAILS` as a warning rather than a failure. Check that tab before changing an optional service in the file; see [edit the instance variables](/docs/instance-administration#instance-variables). Share release, profile, timestamps, controlled error codes and redacted diagnostics for support. Remove passwords, tokens, `Authorization` headers, cookies, private object URLs and user content.

The doctor also checks two-factor authentication, which administrators need before they open the admin dashboard. It fails when `GOTRUE_MFA_TOTP_ENROLL_ENABLED` or `GOTRUE_MFA_TOTP_VERIFY_ENABLED` is `false` in the environment file or a Compose file; remove the setting and restart the auth service. It warns when the file sets `MINDDY_LOCAL_OWNER_ADMIN` on an instance whose app address is not on loopback: that value applies only to the desktop app’s local instance, and the server ignores it anywhere else, so remove it.


If a fresh image download stops with a long progress log and no registry error, the v0.11.0 installer can exceed its subprocess output buffer. Later installers pull quietly with a larger buffer and, if the output still exceeds it, stop with an explicit instruction. In either case, run `compose pull --quiet` in the exact installed Compose context, then rerun the same installer with `--skip-pull` to use those loaded images, preserving the environment. This workaround does not repair a registry or signature failure. If offline function compilation reports a `jose` version mismatch, stop. The v0.11.0 tooling requests 6.2.3 while its direct frozen dependency resolves to 6.2.12; obtain a corrected release/tooling combination before treating that installation as accepted. In later releases, the pin matches the frozen dependency, so a mismatch means `pnpm install --frozen-lockfile` did not complete in that checkout. Do not silently relax the dependency identity check.


The v0.11.0 OCI runner also fails to start because `agent-runner-storage.mjs` is missing from its runtime image, so the application never becomes healthy. Later releases remove the runner and its code sandboxes. Upgrade to such a release instead of mounting runner files or weakening container isolation.
