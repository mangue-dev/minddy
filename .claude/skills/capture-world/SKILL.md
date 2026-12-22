---
name: capture-world
description: Creates and maintains Minddy's demo account and its data on the preview database, under strict guardrails. Use when a capture needs data that does not exist yet (a filled board, several members, issues of varied priorities), when the demo world must be inspected or cleaned, or when the test accounts must be recreated on preview. Do not use it to take a capture — that is capture-shot.
---

# capture-world

The demo world is a real Minddy account on the **preview** database, whose
data is created deliberately to be photographed. This skill creates it, grows
it and keeps its register.

## The database is the shared preview one. Read this first.

The scripts write to the database named by `MINDDY_PUBLIC_SUPABASE_URL` in the
local `.env`: the preview database that `preview.minddy.app` serves
([database environments](../../../docs/database-environments.md)). It is
shared with other test accounts, so the rules below are not suggestions.
Never point `.env` to production to seed it; the production copy of the world
is no longer extended.

To recreate the test accounts on a fresh or reset preview database, replay the
seeds in order (`captures/world/seed/001-comptes.mjs` first, each with the
user's approval for its `--apply`), then create the capture admin with
`node captures/world/admin-account.mjs --apply`. That script is preview-only and
writes its credentials to `.env` without printing them.

**L'invariant, et il tient en une phrase :** aucune écriture ne peut atteindre
une ligne qui n'appartient pas au monde de démo.

Ce n'est pas « on n'écrit que des INSERT ». Corriger le titre d'un ticket de
démo, changer son statut pour équilibrer un board, retirer trois tickets en
trop : tout ça est normal et prévu (`plan.update()`, `plan.remove()`). Les
lignes visées sont relues et vérifiées avant qu'on y touche. Tu n'as pas besoin
de tout détruire et de tout recréer pour une correction.

**Interdits absolus, sans exception ni demande possible :**

- Aucune réinitialisation de base. Jamais. Aucun `db reset`, aucun `truncate`,
  aucune migration rejouée, aucun script de reseed global.
- Aucun SQL arbitraire, aucun accès psql, aucune RPC hors liste blanche.
- Aucun appel à l'API HTTP de l'app pour créer de la donnée. Passer par
  `/api/...` déclencherait l'attribution automatique de Smart Fill (un appel IA facturé), les
  notifications, les events PostHog et les emails Resend. On écrit en base.
- Aucune écriture qui rattacherait quoi que ce soit à un utilisateur réel ou à
  un projet réel.

**Passage obligé :** toute écriture passe par `captures/lib/guards.mjs`. Tu
n'importes jamais `@supabase/supabase-js` directement dans un script de seed —
`createDemoUser()` couvre même la création de compte. Le module valide, mesure
ce qui bouge hors périmètre, et refuse d'écrire sans confirmation.

## Demander avant de créer

Avant toute insertion, tu présentes à l'utilisateur **en français et sans
jargon technique** :

1. **quelles données** tu vas créer, listées et lisibles ;
2. **pourquoi**, c'est-à-dire quelle capture en a besoin et ce qu'elle doit
   montrer ;
3. **ce que ça change** pour lui : rien n'est visible par d'autres comptes,
   rien n'est envoyé, rien n'est facturé.

Tu ne parles ni de tables, ni de colonnes, ni de clés étrangères. Tu dis
« 12 tickets dans un projet de démo, dont 3 urgents et 2 assignés à Alice »,
pas « INSERT INTO issues ».

Puis tu attends une réponse claire. Un silence, un « ok vas-y » sur autre
chose, ou une approbation d'un plan différent ne valent pas accord.

## Procédure

### 1. Lire l'état avant d'agir

Toujours interroger l'environnement de démonstration avant d'agir. Si la donnée
requise existe déjà, il n'y a rien à créer : tu le dis et tu t'arrêtes.

### 2. Créer le compte, si c'est la première fois

```js
import { createDemoUser } from "../../lib/guards.mjs";
const user = await createDemoUser({ password, fullName: "Camille Roy", confirmed: true });
```

`createDemoUser` est idempotent : relancé, il renvoie le compte existant. Il
refuse tout email hors motif de démo.

Le mot de passe est généré, puis **tu demandes à l'utilisateur de le coller
lui-même** dans `.env` sous `CAPTURES_DEMO_PASSWORD`. Tu ne l'écris nulle part
ailleurs, ni dans un fichier versionné, ni dans le registre.

Des membres secondaires (pour les écrans à plusieurs personnes) suivent le même
motif : `captures-demo+alice@minddy.app`. Ils sont couverts par les mêmes
garde-fous parce que le motif les reconnaît.

### 3. Écrire un script de seed

Un fichier par ajout, numéroté, dans `captures/world/seed/` :
`001-projet-mdy.mjs`, `002-tickets-board.mjs`…

Le script est **idempotent** : relancé, il ne duplique rien. Il lit l'état
existant, ne crée que ce qui manque.

Le squelette est toujours le même :

```js
import { openDemoWorld, createPlan, callRpc } from "../../lib/guards.mjs";

const world = await openDemoWorld();
const plan = createPlan(world);

plan.insert("issues", rows, "ticket");
plan.update("issues", { id }, { status: "in_review" }, "ticket à passer en revue");
plan.remove("issues", { id }, "ticket en trop");

console.log(plan.describe());   // à montrer à l'utilisateur
await plan.apply({ confirmed: true });  // seulement après son accord
```

`confirmed: true` n'est écrit qu'après l'accord réel de l'utilisateur. Ce n'est
pas une formalité de code, c'est la trace de son consentement.

### 4. Respecter le schéma réel

Valeurs autorisées, définies dans `captures/lib/config.mjs` et vérifiées par
des contraintes CHECK en base :

| Champ | Valeurs |
|---|---|
| `issues.status` | `backlog` `todo` `in_progress` `in_review` `done` `canceled` |
| `issues.priority` | `none` `urgent` `high` `medium` `low` |
| `issues.effort` | `xs` `s` `m` `l` `xl` |

Les numéros de tickets (`issues.number`) viennent de la RPC
`next_issue_number(p_project_id)`, jamais d'un compteur local : elle est atomique
et alimente l'identifiant affiché `CLÉ-42`. Elle est sur liste blanche et vérifie
que le projet visé est bien un projet de démo.

Un projet a besoin de `owner_id`, `name`, `key`. La clé doit être unique parmi
les projets vivants du même propriétaire.

### 5. Documenter le seed sans données de production

Dans le **même commit** que le script de seed, expliquer son objectif et les
données de démonstration qu'il crée dans le README du dossier de seeds. Ne
consigner ni identifiant de compte vivant, ni adresse e-mail, ni état de la base
de production dans le dépôt.

### 6. Vérifier

Après application, `guards.mjs` a déjà comparé les compteurs hors périmètre.

- **« des lignes hors démo ont DISPARU »** : arrête tout immédiatement et
  préviens l'utilisateur avec le détail. Ne tente aucune correction, aucun
  rollback, aucune suppression : le diagnostic passe avant le geste.
- **« activité concurrente »** : simple information. Un vrai utilisateur a créé
  quelque chose pendant le run. Ça n'a aucun rapport avec nous, continue.

## Corriger et nettoyer

Une correction ponctuelle ne demande pas de tout refaire : `plan.update()` et
`plan.remove()` visent des lignes de démo précises, après relecture et
vérification. C'est la voie normale pour rééquilibrer un board ou retirer un
ticket qui ne rend pas bien à l'image.

`deleteDemoWorld()` est l'option lourde : elle supprime le compte de démo, et
les clés étrangères nettoient projets et tickets en cascade. Elle refuse tout
compte dont l'email ne correspond pas au motif. Elle demande une confirmation
explicite de l'utilisateur, formulée par lui, dans le message courant.

## Ce que ce skill ne fait pas

- Il ne prend aucune capture. C'est `capture-shot`.
- Il ne touche à aucun code de l'application.
- Il ne crée pas de clips ni de vidéos : hors périmètre, définitivement.
