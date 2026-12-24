---
{
  "id": "recommended-models",
  "locale": "en",
  "title": "Recommended model configuration",
  "shareHighlights": [
    {
      "text": "model",
      "tone": "peach",
      "icon": "model"
    }
  ],
  "summary": "Download the AI model configuration that minddy Cloud runs, import it on your self-hosted instance, or publish the configuration of your own instance.",
  "topic": "Operate an instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H17"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 7,
  "sourceRevision": 7,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-15",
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
      "app/api/recommended-models/route.ts",
      "lib/ai-model-config-file.ts",
      "lib/server/admin-model-config.ts",
      "components/admin/admin-models-dashboard.tsx",
      "lib/server/assistant/admin-tools.ts",
      "lib/server/recommended-models-remote.ts"
    ]
  },
  "review": {
    "revision": 7,
    "fact": "agent:claude-code (MIN-1184: a self-hosted instance follows the file by default, MINDDY_RECOMMENDED_MODELS_URL and following another instance, checked against lib/server/recommended-models-remote.ts and lib/server/model-config.ts; covered by unit tests); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-954 model roles: file contents sentence, source audit against lib/ai-model-config-file.ts; no browser walkthrough); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: file contents name one language model per task difficulty, source audit against lib/ai-model-config-file.ts; no figure in scope); agent:claude-code (MIN-1097 tiers: the file carries one reasoning level per language model and three personal-key language models per provider, source audit against lib/ai-model-config-file.ts; no figure shows this); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-852: the admin tab quoted as AI, renamed from Models, checked against messages/*.json and lib/admin-tabs.ts; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (en MIN-1178 passages with catalog UI labels, in the locale's register; self-written; agent review, not human acceptance); agent:claude-code (en changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-673 summary; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-1097 Auto router passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (en MIN-852 tab label from the catalog; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Import the recommended model configuration"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Start from the minddy Cloud configuration {#recommended-models}

minddy Cloud publishes the AI model configuration it runs, always current: [download the recommended configuration](https://www.minddy.app/api/recommended-models?download=1). The file uses the versioned format of **Export** in the admin **AI** tab (`minddy.instance-models`): the model of each kind, including one language model per task difficulty, the reasoning level of each language model and personal-key provider defaults, with three language models per provider and their reasoning levels. It contains no key, no account and no usage.

A self-hosted instance follows this file without importing it: each model you never chose runs the recommended one, labeled **Recommended by minddy** in the **AI** tab ([choose the models](/docs/instance-administration#models)). The instance reads the file at most every six hours, with an anonymous request. `MINDDY_RECOMMENDED_MODELS_URL=off` stops the read, and another instance's address makes the instance follow that one.

## Import it on your instance {#import}

Download the file, open **AI** in your instance’s admin dashboard, choose **Import** and select it. Every change is listed before anything is written; **Apply** writes them all, or none when one value is refused, for example a decision model your provider does not serve. Settings the file leaves out return to their default. A file from a newer minddy version is refused until your instance is updated. You can also attach the file in a Numo conversation opened from an administrator session and ask Numo to import it: Numo shows the same list of changes and asks you to confirm. See [instance administration](/docs/instance-administration#models-file).

## Publish your own configuration {#publish}

A self-hosted instance publishes nothing by default. Set `MINDDY_PUBLISH_MODEL_CONFIG=1` to serve its configuration at `/api/recommended-models`, for example to set up several instances alike: point their `MINDDY_RECOMMENDED_MODELS_URL` to that address. The file is public: it only names models and how they are served.
