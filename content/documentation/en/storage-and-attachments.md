---
{
  "id": "storage-and-attachments",
  "locale": "en",
  "title": "Storage and attachments",
  "shareHighlights": [
    {
      "text": "Storage",
      "tone": "sky",
      "icon": "database"
    },
    {
      "text": "attachments",
      "tone": "lavender",
      "icon": "upload"
    }
  ],
  "summary": "How a self-hosted minddy instance stores attachments: object records in PostgreSQL, file bytes in the Storage backend, access checks and file recovery.",
  "topic": "Operate an instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H07"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 7,
  "sourceRevision": 7,
  "owner": "@mangue-dev",
  "updatedAt": "2026-11-17",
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
      "docs/self-hosting.md",
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "lib/server/page-files.ts",
      "lib/server/page-publication.ts"
    ]
  },
  "review": {
    "revision": 7,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, no correction needed; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: source audit of the article against the v0.20.0..0.30.0 delta of its evidence files, no correction needed; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (en changed passages with catalog UI labels; retained-meaning self-review; agent review, not human acceptance); agent:claude-code (en manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Keep Storage durable and diagnose attachments"
  ],
  "figures": [
    {
      "id": "storage-and-attachments-flow",
      "kind": "diagram",
      "src": "/documentation/en/storage-and-attachments-flow.svg",
      "alt": "Diagram: Authorized application file access. PostgreSQL object metadata. Raw filesystem or S3 backend bytes. Matching configuration and recovery keys.",
      "caption": "Restoring a file requires its database record, stored bytes and matching keys together.",
      "revision": 7,
      "reviewed": true,
      "capturedAt": "2026-10-08",
      "viewport": [
        720,
        640
      ],
      "theme": "neutral",
      "diagram": {
        "layout": "collection",
        "items": [
          {
            "title": "Authorized application file access"
          },
          {
            "title": "PostgreSQL object metadata"
          },
          {
            "title": "Raw filesystem or S3 backend bytes"
          },
          {
            "title": "Matching configuration and recovery keys"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "storage-and-attachments-flow"
  ]
}
---

## Separate object records from file bytes {#storage-and-attachments}

PostgreSQL stores Storage object metadata and application file references. The Storage backend holds the actual bytes. Both belong to the same instance and backup point. The full filesystem profile persists bytes in the pinned upstream `docker/volumes/storage` directory; a configured S3-compatible backend needs a separate raw backend snapshot. Ephemeral container files are not durable Storage. Watch capacity for database, attachments and backup copies and keep backups off the active Storage disk.


![Diagram: Authorized application file access. PostgreSQL object metadata. Raw filesystem or S3 backend bytes. Matching configuration and recovery keys.](/documentation/en/storage-and-attachments-flow.svg)

## Verify authorized access {#access}

Private page and issue files pass application authorization before the service generates an allowed download. Publishing a page exposes files only within its published set through signed URLs; it does not make the bucket public or open the private application route. A stored object existing on disk does not prove its metadata, policies, encryption key or application permissions are correct. With a demo account, upload and download a file and compare its SHA-256. Repeat after restoration for each bucket used by the instance.

## Recover a missing or inaccessible file {#recover}

Run the Supabase verifier, check the correct stack and service-role configuration, then compare object records with the raw backend bytes and preserved keys. Correct the Storage service, policy or configuration failure before retrying. Never delete a non-empty `avatars` bucket to clear a readiness warning. Restoring database records alone cannot restore bytes. For S3 restoration, restore the raw backend snapshot rather than reimporting through `/storage/v1/s3`, which can create conflicting metadata.

```bash
pnpm verify:supabase --db-url "$SUPABASE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
```

## Docker Desktop filesystem Storage {#docker-desktop}

On the tested macOS Docker Desktop profile, a host bind mount returned `ENOTSUP` when Storage wrote extended attributes. A new Linux named volume avoided that failure. For a new installation with no object bytes, the following persistent override replaces only the Storage mount. Keep `RESTORE_OVERRIDE` in the installed Compose context. Do not switch an existing populated mount to an empty volume or overwrite an existing restore override: stop writes and preserve its bytes using the backup and restoration procedures first.

```bash
: "${RESTORE_OVERRIDE:=/etc/minddy/storage-volume.yml}"
export RESTORE_OVERRIDE
test ! -e "$RESTORE_OVERRIDE"
export STORAGE_VOLUME=minddy-filesystem-storage
if docker volume inspect "$STORAGE_VOLUME" >/dev/null 2>&1; then
  echo "Refusing to replace an existing Storage volume." >&2
  exit 1
fi
cat > "$RESTORE_OVERRIDE" <<EOF
services:
  storage:
    volumes:
      - $STORAGE_VOLUME:/var/lib/storage
volumes:
  $STORAGE_VOLUME:
EOF
# Apply this overlay with the installed Compose context before the first start.
```
