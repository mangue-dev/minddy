---
{
  "id": "self-hosted-diagnostics",
  "locale": "fr",
  "title": "Diagnostic d’instance",
  "shareHighlights": [
    {
      "text": "Diagnostic",
      "tone": "peach",
      "icon": "tool"
    }
  ],
  "summary": "Diagnostiquez une instance minddy auto-hébergée : lancez le doctor en lecture seule depuis la version installée et associez chaque symptôme à une vérification sûre.",
  "topic": "Exploiter une instance",
  "type": "troubleshooting",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 14,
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
    "revision": 14,
    "fact": "agent:claude-code (MIN-1294: new #alerts section, checked against lib/instance-alerts.ts, lib/server/instance-ops/alerts.ts and lib/server/instance-ops/alert-messages.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1178 lot: translated from English revision 12; see the English fact for sources); agent:claude-code (MIN-1143: doctor Docker data root, instance overrides and scheduler log lines, checked against scripts/self-hosting-doctor.mjs and deploy/self-hosted/scheduler.mjs; no screenshot in scope; no operator rehearsal); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-885: email written e-mail as in the fr catalog; wording only, no figure recaptured); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the recovery section: the doctor reads only the environment file (scripts/self-hosting-doctor.mjs diagnose and disabledCapabilities) while Instance tab overrides win over it (lib/server/instance-variables.ts, MIN-847); no browser walkthrough or operator rehearsal; figures not reviewed in this pass); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: doctor two-factor and local owner admin findings, checked against scripts/self-hosting-doctor.mjs and lib/local-owner-admin.ts; doctor not run against a live installation; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (fr MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (fr MIN-1178 passages with catalog UI labels, in the locale's formal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-1143 passages; self-reviewed against the catalog labels; agent review, not human acceptance); agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-857 doctor passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "instance-configuration",
    "authentication-and-email",
    "storage-and-attachments"
  ],
  "aliases": [],
  "tags": [
    "Diagnostiquer une installation self-hosted"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Diagnostiquer une installation self-hosted {#self-hosted-diagnostics}

Lancez le doctor en lecture seule depuis la version et l’environnement réellement installés. Utilisez `--mode full` avec le chemin Compose amont, ou managed avec la connexion de base fournisseur. Il vérifie compatibilité, configuration, conteneurs, DNS/TLS, santé applicative, espace disque (dossier de déploiement et dossier de données de Docker) et planificateur ; migrations et Storage exigent la connexion appropriée. Son masquage est utile, mais inspectez le rapport avant partage. Le contrôle de santé ne prouve pas livraison des e-mails, lisibilité du contenu chiffré ni fichiers restaurés.

```bash
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --json
```

## Être prévenu d’un problème {#alerts}

minddy surveille son serveur et prévient tous les administrateurs quand quelque chose ne va plus, puis quand tout est revenu à la normale : une notification dans la boîte de réception, avec son alerte push, et un e-mail quand l’instance [envoie des e-mails](/fr/documentation/instance-configuration#optional-providers). Chaque problème envoie une seule alerte, quelle que soit sa durée.

| Alerte | Envoyée quand |
| --- | --- |
| Disque | Moins de 10 % du disque est libre. |
| Mémoire | Moins de 10 % de la mémoire est disponible pendant environ dix minutes. |
| Service | Aucun conteneur d’un service ne fonctionne depuis environ cinq minutes. Une mise à jour en cours ne compte pas. |
| Sauvegarde quotidienne | La dernière sauvegarde a échoué ou date de plus de 30 heures. |
| Changements depuis la sauvegarde | Avec les [sauvegardes continues](/fr/documentation/backups-and-restoration), un changement attend son envoi depuis plus de dix minutes. |
| Tâches planifiées | Aucune exécution n’a été signalée depuis 15 minutes. |
| Agent de l’hôte | L’agent n’a rien signalé depuis cinq minutes. |

minddy vérifie toutes les cinq minutes : une alerte, ou le retour à la normale, peut donc prendre jusqu’à dix minutes de plus. Sans l’agent de l’hôte, seules les tâches planifiées sont surveillées. Un service que vous avez arrêté volontairement envoie aussi une alerte.

Les alertes partent du serveur lui-même. Si le serveur entier, son réseau ou sa base de données est en panne, rien n’est envoyé : surveillez l’adresse de l’instance depuis une autre machine si vous voulez aussi le savoir.

Les alertes sont activées par défaut. Pour les désactiver pour tous les administrateurs, ouvrez l’onglet **Instance** de l’administration et désactivez **Alerter les administrateurs** sous **Alertes**. Les catégories des paramètres du compte n’ont pas d’effet sur elles.

## Relier le symptôme au contrôle {#symptoms}

| Symptôme | Contrôle |
| --- | --- |
| Réponses 401 généralisées après restauration | Vérifiez que JWT, clés anon et service-role appartiennent à la même pile. |
| Envois de fichiers échoués ou erreurs 404 | Comparez les politiques, les enregistrements d’objets, les octets et les clés Storage. |
| Relations absentes dans la base | Conservez la première erreur de migration et vérifiez le disque, les verrous et l’URL cible. Relancez le bootstrap de la version uniquement après correction ; ne marquez jamais une migration échouée comme appliquée à la main. |
| Échecs Realtime | Vérifiez la publication, JWT, le proxy WebSocket et les journaux des services. |
| Cron inactif ou tâches en erreur 401 | Vérifiez l’état du planificateur, l’origine canonique et `CRON_SECRET` en privé. `docker compose logs scheduler` affiche une ligne par appel avec la route, le code HTTP et la durée, et la raison d’un échec. |
| Échec de la compatibilité de version | Comparez `MINDDY_RELEASE` avec une ligne de `deploy/self-hosted/compatibility.json` et `MINDDY_IMAGE` avec cette ligne ou le digest immuable vérifié. L’installateur copie `MINDDY_RELEASE` depuis le modèle de déploiement. |

## Préserver la récupération {#recovery}

Corrigez prérequis Docker/CLI ou valeurs API incomplètes puis relancez l’installateur idempotent avec l’environnement conservé. Corrigez les URLs runtime et recréez l’application, sans reconstruire l’image OCI. N’effacez pas de bucket non vide, de données ou de racine pour supprimer un avertissement. Les capacités optionnelles désactivées peuvent être normales. Le doctor ne lit que le fichier d’environnement. Lorsque ce fichier définit `MINDDY_CONFIG_OVERRIDES=1`, une valeur enregistrée dans l’onglet **Variables** de l’administration le remplace. Le doctor le signale alors dans les résultats qu’une telle valeur peut modifier et indique un `ADMIN_EMAILS` absent comme un avertissement plutôt qu’un échec. Vérifiez cet onglet avant de modifier un service optionnel dans le fichier. Voir [modifier les variables de l’instance](/docs/instance-administration#instance-variables). Pour le support, partagez version, profil, heures, codes d’erreur contrôlés et diagnostic expurgé. Retirez mots de passe, tokens, `Authorization`, cookies, URLs privées et contenu utilisateur.

Le doctor contrôle aussi la double authentification, dont les administrateurs ont besoin avant d’ouvrir l’administration. Il échoue quand `GOTRUE_MFA_TOTP_ENROLL_ENABLED` ou `GOTRUE_MFA_TOTP_VERIFY_ENABLED` vaut `false` dans le fichier d’environnement ou un fichier Compose ; retirez ce réglage et redémarrez le service d’authentification. Il avertit quand le fichier définit `MINDDY_LOCAL_OWNER_ADMIN` sur une instance dont l’adresse de l’app n’est pas locale : cette valeur ne vaut que pour l’instance locale de l’app de bureau, et le serveur l’ignore partout ailleurs ; retirez-la.


Si un premier téléchargement s’arrête avec un long journal de progression sans erreur de registre, l’installateur v0.11.0 peut dépasser son tampon de sortie de sous-processus. Les installateurs suivants téléchargent en mode silencieux avec un tampon plus grand et, si la sortie le dépasse encore, s’arrêtent avec une consigne explicite. Dans les deux cas, lancez `compose pull --quiet` dans le contexte Compose exact de l’installation, puis relancez le même installateur avec `--skip-pull` pour utiliser ces images locales en conservant l’environnement. Ce contournement ne corrige ni une erreur de registre ni une signature invalide. Si la compilation hors ligne signale une version `jose` différente, arrêtez. L’outillage v0.11.0 exige 6.2.3 alors que sa dépendance directe figée résout 6.2.12 ; obtenez une combinaison release/outillage corrigée avant de valider cette installation. Dans les releases suivantes, l’épinglage correspond à la dépendance figée : un écart signifie que `pnpm install --frozen-lockfile` ne s’est pas terminé dans ce checkout. Ne relâchez pas silencieusement le contrôle d’identité de dépendance.


Le runner OCI v0.11.0 ne démarre pas non plus : `agent-runner-storage.mjs` manque dans son image runtime, si bien que l’application ne devient jamais saine. Les releases suivantes suppriment ce runner et ses sandboxes de code. Mettez à niveau vers une telle release au lieu de monter des fichiers du runner ou d’affaiblir l’isolation des conteneurs.
