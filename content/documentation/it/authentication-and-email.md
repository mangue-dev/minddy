---
{
  "id": "authentication-and-email",
  "locale": "it",
  "title": "Autenticazione ed email",
  "shareHighlights": [
    {
      "text": "Autenticazione",
      "tone": "sage",
      "icon": "lock"
    },
    {
      "text": "email",
      "tone": "sky",
      "icon": "mail"
    }
  ],
  "summary": "Imposta le origini Auth di un’istanza minddy self-hosted, aggiungi l’SMTP per le email di conferma e di recupero o lavora senza email di Auth, poi verifica registrazione e accesso.",
  "topic": "Gestire un’istanza",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H06"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 7,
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
    "revision": 7,
    "fact": "agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-855: #without-mail added for an instance without Auth mail, source audit against lib/capabilities.ts, app/api/auth/signup/route.ts, app/api/admin/users/recovery-link/route.ts, components/auth/forgot-password-form.tsx, components/admin/admin-accounts-dashboard.tsx, lib/server/address-trust.ts, components/settings/address-verification-notice.tsx, scripts/self-hosting-doctor.mjs and messages/*.json; quoted labels checked against the catalogs; no browser walkthrough of the procedures; no figure shows this flow, existing figures kept); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:/root/min747 (it translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (it manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (it MIN-855 #without-mail translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "self-hosted-diagnostics"
  ],
  "aliases": [],
  "tags": [
    "Configurare le email degli account, MFA e recupero",
    "Configurare email account, MFA e recupero"
  ],
  "figures": [
    {
      "id": "authentication-and-email-flow",
      "kind": "diagram",
      "src": "/documentation/it/authentication-and-email-flow.svg",
      "alt": "Schema: Origine Auth e redirect configurati. SMTP proprio e modelli versionati. Conferma e accesso con password. Prove TOTP, recupero e vecchia password.",
      "caption": "Segui le fasi in questo ordine. Origine Auth e redirect configurati. SMTP proprio e modelli versionati. Conferma e accesso con password. Prove TOTP, recupero e vecchia password.",
      "revision": 7,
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
            "title": "Origine Auth e redirect configurati"
          },
          {
            "title": "SMTP proprio e modelli versionati"
          },
          {
            "title": "Conferma e accesso con password"
          },
          {
            "title": "Prove TOTP, recupero e vecchia password"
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

## Configurare le email degli account, MFA e recupero {#authentication-and-email}

Le email degli account dipendono da Supabase e GoTrue. Resend per le notifiche dell’applicazione non configura conferma o recupero password. Nel profilo full conserva l’overlay minddy in ogni comando Compose. Imposta `SITE_URL`, `API_EXTERNAL_URL`, `SUPABASE_PUBLIC_URL` e `ADDITIONAL_REDIRECT_URLS` sulle origini della tua istanza. Configura `SMTP_ADMIN_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `SMTP_SENDER_NAME` con i valori del tuo provider. L’overlay imposta anche i limiti di sessione: `GOTRUE_SESSIONS_TIMEBOX` vale `8760h` (un anno) e `GOTRUE_SESSIONS_INACTIVITY_TIMEOUT` vale `720h` (30 giorni). Mantieni la conferma email attiva e riavvia Auth nel contesto installato.


Prima di usare `compose` qui sotto, definisci la funzione del profilo full installato dal [contesto Compose di riferimento](/it/documentazione/backups-and-restoration#context).

```bash
compose up -d --wait auth
```


![Schema: Origine Auth e redirect configurati. SMTP proprio e modelli versionati. Conferma e accesso con password. Prove TOTP, recupero e vecchia password.](/documentation/it/authentication-and-email-flow.svg)

## Funzionare senza email di Auth {#without-mail}

L’SMTP è facoltativo. Senza, minddy funziona senza email di Auth: la registrazione crea subito l’account, senza email di conferma, e **Hai dimenticato la password?** invita a rivolgersi a un amministratore. L’amministratore apre l’account nella scheda **Account** della dashboard di amministrazione, sceglie **Crea link** accanto a **Link per reimpostare la password** e invia alla persona quel link monouso. Gli inviti continuano a funzionare: chi ha un account li trova nella **Posta in arrivo**, e il **Link di invito** del progetto fa entrare tutti gli altri. I codici della bacheca pubblica dei feedback richiedono le email dell’applicazione; una bacheca con single sign-on funziona senza.

minddy attiva le email di Auth su minddy Cloud e su un profilo full il cui `SMTP_HOST` indica un vero provider invece del segnaposto upstream `supabase-mail`. Imposta `MINDDY_AUTH_EMAIL=1` quando Supabase Auth invia email in un’altra configurazione, ad esempio Supabase gestito con SMTP personalizzato, oppure `MINDDY_AUTH_EMAIL=0` per lasciarle disattivate. Il doctor riporta la modalità risultante. Finché l’istanza non invia nessuna email, nulla verifica che un indirizzo appartenga a chi lo ha digitato: `ADMIN_EMAILS` e gli inviti inviati a un indirizzo vanno a chi crea per primo quell’account. Crea l’account amministratore subito dopo l’installazione e preferisci il link di invito per le persone nuove. Appena l’istanza ha le email di Auth o le email dell’app, un account creato senza conferma non ottiene né l’uno né l’altro finché chi lo usa non verifica l’indirizzo con **Invia email**, sotto l’indirizzo del suo profilo.

## Configurare Supabase gestito {#managed}

Nella sezione Authentication del progetto gestito imposta Site URL e il redirect esatto `<app-origin>/auth/callback`. Configura SMTP e i due template email versionati. La conferma usa `token_hash` e `type=signup`. Richiedi password di almeno otto caratteri con minuscole, maiuscole e cifre, e abilita registrazione e verifica TOTP. Se disponibile, attiva il controllo delle password compromesse e registra i limiti del provider. Il profilo full nega l’accesso se quel controllo fallisce e deve poter raggiungere `api.pwnedpasswords.com`. Imposta la durata massima delle sessioni a 8760 ore (un anno) e il timeout di inattività a 720 ore (30 giorni). Il database rifiuta le sessioni oltre questi stessi limiti, quindi un limite Auth disattivato o più lungo continua a rinnovare sessioni che poi ogni API respinge. Registra durata delle sessioni, rotazione refresh, revoca e limiti Auth: il bootstrap SQL non configura questi controlli.

## Verificare il risultato {#verify}

Usa un indirizzo temporaneo sotto il tuo controllo. Verifica ricezione, apertura del link sulla tua istanza e conferma esplicita. Attiva TOTP in sicurezza e conserva i codici di recupero fuori dal browser. Esci e prova un nuovo accesso con password e TOTP. Reimposta la password e verifica che la precedente non funzioni. Prova l’accesso amministratore di un account presente in `ADMIN_EMAILS` dopo MFA. Registra versioni, date e risultati depurati. Container sani non provano consegna o sicurezza. Non includere token email, password, sessioni, segreti TOTP o codici di recupero.
