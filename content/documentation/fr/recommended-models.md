---
{
  "id": "recommended-models",
  "locale": "fr",
  "title": "Configuration de modèles recommandée",
  "shareHighlights": [
    {
      "text": "modèles",
      "tone": "peach",
      "icon": "model"
    }
  ],
  "summary": "Téléchargez la configuration de modèles IA utilisée par minddy Cloud, importez-la sur votre instance auto-hébergée ou publiez la configuration de votre propre instance.",
  "topic": "Exploiter une instance",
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
    "fact": "agent:claude-code (MIN-1178 lot: translated from English revision 7; see the English fact for sources); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-954 model roles: file contents sentence, source audit against lib/ai-model-config-file.ts; no browser walkthrough); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: file contents name one language model per task difficulty, source audit against lib/ai-model-config-file.ts; no figure in scope); agent:claude-code (MIN-1097 tiers: the file carries one reasoning level per language model and three personal-key language models per provider, source audit against lib/ai-model-config-file.ts; no figure shows this); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-852: the admin tab quoted as AI, renamed from Models, checked against messages/*.json and lib/admin-tabs.ts; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1178 passages with catalog UI labels, in the locale's formal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-852 tab label from the catalog; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Importer la configuration de modèles recommandée"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Partir de la configuration de minddy Cloud {#recommended-models}

minddy Cloud publie la configuration de modèles IA qu’il utilise, toujours à jour : [téléchargez la configuration recommandée](https://www.minddy.app/api/recommended-models?download=1). Le fichier suit le format versionné d’**Exporter** dans l’onglet **IA** de l’administration (`minddy.instance-models`) : le modèle de chaque sorte, dont un modèle de langage par difficulté de tâche, le niveau de raisonnement de chaque modèle de langage et les modèles par défaut des clés personnelles, dont trois modèles de langage par fournisseur et leurs niveaux de raisonnement. Il ne contient ni clé, ni compte, ni usage.

Une instance auto-hébergée suit ce fichier sans l’importer : chaque modèle que vous n’avez jamais choisi est le modèle recommandé, signalé par **Recommandé par minddy** dans l’onglet **IA** ([choisir les modèles](/docs/instance-administration#models)). L’instance lit le fichier au plus toutes les six heures, par une requête anonyme. `MINDDY_RECOMMENDED_MODELS_URL=off` arrête cette lecture ; renseignée avec l’adresse d’une autre instance, cette variable fait suivre la configuration de celle-ci.

## L’importer sur votre instance {#import}

Téléchargez le fichier, ouvrez **IA** dans l’administration de votre instance, choisissez **Importer** et sélectionnez-le. Chaque changement est listé avant toute écriture ; **Appliquer** les écrit tous, ou aucun quand une valeur est refusée, par exemple un modèle de décision que votre fournisseur ne sert pas. Les réglages absents du fichier reviennent à leur valeur par défaut. Un fichier d’une version plus récente de minddy est refusé tant que votre instance n’est pas mise à jour. Vous pouvez aussi joindre le fichier dans une conversation Numo ouverte depuis une session administrateur et demander à Numo de l’importer : Numo affiche la même liste de changements et vous demande de confirmer. Voir [l’administration d’instance](/docs/instance-administration#models-file).

## Publier votre propre configuration {#publish}

Une instance auto-hébergée ne publie rien par défaut. Définissez `MINDDY_PUBLISH_MODEL_CONFIG=1` pour servir sa configuration à l’adresse `/api/recommended-models`, par exemple pour configurer plusieurs instances à l’identique : faites pointer leur `MINDDY_RECOMMENDED_MODELS_URL` vers cette adresse. Le fichier est public : il ne nomme que des modèles et la façon de les servir.
