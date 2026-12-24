---
{
  "id": "authentication-and-email",
  "locale": "fr",
  "title": "Authentification et e-mails",
  "shareHighlights": [
    {
      "text": "Authentification",
      "tone": "sage",
      "icon": "lock"
    },
    {
      "text": "e-mails",
      "tone": "sky",
      "icon": "mail"
    }
  ],
  "summary": "Réglez les origines Auth d’une instance minddy auto-hébergée, ajoutez le SMTP pour les e-mails de confirmation et de récupération ou fonctionnez sans e-mails Auth, puis testez inscription et connexion.",
  "topic": "Exploiter une instance",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 8,
  "sourceRevision": 7,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-11",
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
      "docs/self-hosting-auth.md",
      "supabase/email-templates/confirm-signup.html",
      "supabase/email-templates/reset-password.html",
      "lib/self-hosting-email-templates.ts",
      "lib/capabilities.ts",
      "app/api/auth/signup/route.ts",
      "lib/server/address-trust.ts",
      "app/api/account/verify-address/route.ts",
      "app/api/admin/users/recovery-link/route.ts"
    ]
  },
  "review": {
    "revision": 8,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-885: email written e-mail as in the fr catalog; wording only, no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-855: #without-mail added for an instance without Auth mail, source audit against lib/capabilities.ts, app/api/auth/signup/route.ts, app/api/admin/users/recovery-link/route.ts, components/auth/forgot-password-form.tsx, components/admin/admin-accounts-dashboard.tsx, lib/server/address-trust.ts, components/settings/address-verification-notice.tsx, scripts/self-hosting-doctor.mjs and messages/*.json; quoted labels checked against the catalogs; no browser walkthrough of the procedures; no figure shows this flow, existing figures kept); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (fr translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (fr manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (fr MIN-855 #without-mail translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "self-hosted-diagnostics"
  ],
  "aliases": [],
  "tags": [
    "Configurer les e-mails de compte, MFA et la récupération"
  ],
  "figures": [
    {
      "id": "authentication-and-email-flow",
      "kind": "diagram",
      "src": "/documentation/fr/authentication-and-email-flow.svg",
      "alt": "Schéma: Origine Auth et redirections configurées. SMTP opérateur et modèles versionnés. Geste de confirmation et connexion. Tests TOTP, récupération et ancien mot de passe.",
      "caption": "Lisez les étapes dans cet ordre. Origine Auth et redirections configurées. SMTP opérateur et modèles versionnés. Geste de confirmation et connexion. Tests TOTP, récupération et ancien mot de passe.",
      "revision": 8,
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
            "title": "Origine Auth et redirections configurées"
          },
          {
            "title": "SMTP opérateur et modèles versionnés"
          },
          {
            "title": "Geste de confirmation et connexion"
          },
          {
            "title": "Tests TOTP, récupération et ancien mot de passe"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "authentication-and-email-flow"
  ]
}
---

## Configurer les e-mails de compte, MFA et la récupération {#authentication-and-email}

Les e-mails Auth dépendent de Supabase/GoTrue. Les notifications applicatives Resend ne configurent ni confirmation ni récupération du mot de passe. En full, conservez l’overlay minddy dans chaque commande Compose. Réglez `SITE_URL`, `API_EXTERNAL_URL`, `SUPABASE_PUBLIC_URL` et `ADDITIONAL_REDIRECT_URLS` sur vos origines. Renseignez `SMTP_ADMIN_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` et `SMTP_SENDER_NAME` avec votre fournisseur. L’overlay règle aussi les limites de session : `GOTRUE_SESSIONS_TIMEBOX` vaut `8760h` (un an) et `GOTRUE_SESSIONS_INACTIVITY_TIMEOUT` vaut `720h` (30 jours). Gardez la confirmation activée et redémarrez Auth dans le contexte Compose installé.


Avant d’utiliser `compose` ci-dessous, définissez la fonction du profil full installé depuis [le contexte Compose de référence](/fr/documentation/backups-and-restoration#context).

```bash
compose up -d --wait auth
```


![Schéma: Origine Auth et redirections configurées. SMTP opérateur et modèles versionnés. Geste de confirmation et connexion. Tests TOTP, récupération et ancien mot de passe.](/documentation/fr/authentication-and-email-flow.svg)

## Fonctionner sans e-mails Auth {#without-mail}

Le SMTP est facultatif. Sans lui, minddy fonctionne sans e-mails Auth : l’inscription crée le compte immédiatement, sans e-mail de confirmation, et **Mot de passe oublié ?** invite à s’adresser à un administrateur. L’administrateur ouvre le compte dans l’onglet **Comptes** du tableau d’administration, choisit **Créer le lien** à côté de **Lien de réinitialisation du mot de passe** et transmet ce lien à usage unique à la personne. Les invitations fonctionnent toujours : les personnes qui ont un compte les trouvent dans leur **Inbox**, et le **Lien d'invitation** du projet fait entrer toutes les autres. Les codes du tableau public de retours nécessitent les e-mails applicatifs ; un tableau avec authentification unique fonctionne sans eux.

minddy active les e-mails Auth pour minddy Cloud et pour un profil full dont `SMTP_HOST` désigne un vrai fournisseur plutôt que l’espace réservé amont `supabase-mail`. Réglez `MINDDY_AUTH_EMAIL=1` lorsque Supabase Auth envoie des e-mails dans une autre configuration, par exemple Supabase géré avec SMTP personnalisé, ou `MINDDY_AUTH_EMAIL=0` pour les laisser désactivés. Le doctor indique le mode obtenu. Tant que l’instance n’envoie aucun e-mail, rien ne vérifie qu’une adresse appartient à la personne qui l’a saisie : `ADMIN_EMAILS` et les invitations envoyées à une adresse reviennent à celui qui crée ce compte en premier. Créez le compte administrateur juste après l’installation et privilégiez le lien d’invitation pour les nouvelles personnes. Dès que l’instance dispose des e-mails Auth ou des e-mails de l’application, un compte créé sans confirmation n’obtient ni l’un ni l’autre tant que son titulaire n’a pas vérifié l’adresse avec **Envoyer l’e-mail**, sous l’adresse de son profil.

## Configurer Supabase géré {#managed}

Dans les paramètres Authentication de votre projet, réglez Site URL et la redirection exacte `<app-origin>/auth/callback`. Configurez SMTP personnalisé et les deux modèles versionnés de confirmation et récupération. La confirmation utilise `token_hash` et `type=signup`. Exigez au moins huit caractères, minuscules, majuscules et chiffres, et activez inscription et vérification TOTP. Activez le contrôle des mots de passe compromis quand disponible et consignez les limites du fournisseur. L’overlay full ferme l’accès si ce contrôle échoue et nécessite `api.pwnedpasswords.com` en sortie. Réglez la durée maximale des sessions sur 8760 heures (un an) et le délai d’inactivité sur 720 heures (30 jours). La base de données refuse les sessions qui dépassent ces mêmes limites : une limite Auth désactivée ou plus longue continue donc de rafraîchir des sessions que chaque API rejette ensuite. Relevez durée des sessions, rotation des refresh tokens, révocation et limites Auth : le bootstrap SQL ne règle pas ces paramètres de plateforme.

## Vérifier le résultat {#verify}

Utilisez une adresse jetable que vous contrôlez. Vérifiez la réception de l’e-mail d’inscription, son ouverture sur cette instance et le geste de confirmation. Activez TOTP dans les paramètres de sécurité et conservez les codes de récupération hors du navigateur. Déconnectez-vous puis vérifiez une nouvelle connexion avec mot de passe et TOTP. Demandez une réinitialisation et vérifiez que l’ancien mot de passe échoue après modification. Pour `ADMIN_EMAILS`, vérifiez l’administration après MFA. Consignez versions, dates et résultats expurgés. L’état des conteneurs ne prouve pas la livraison ni la sécurité du compte. N’incluez aucun token e-mail, mot de passe, session, secret TOTP ou code de récupération.
