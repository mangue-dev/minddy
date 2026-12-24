---
{
  "id": "authentication-and-email",
  "locale": "pt-BR",
  "title": "Autenticação e e-mail",
  "shareHighlights": [
    {
      "text": "Autenticação",
      "tone": "sage",
      "icon": "lock"
    },
    {
      "text": "e-mail",
      "tone": "sky",
      "icon": "mail"
    }
  ],
  "summary": "Configure as origens do Auth de uma instância auto-hospedada do minddy, adicione SMTP para os e-mails de confirmação e de recuperação ou funcione sem e-mails do Auth e teste o cadastro e o login.",
  "topic": "Operar uma instância",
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
    "language": "agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-855 #without-mail translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "self-hosted-diagnostics"
  ],
  "aliases": [],
  "tags": [
    "Configurar e-mails de conta, MFA e recuperação",
    "Configurar emails de conta, MFA e recuperação"
  ],
  "figures": [
    {
      "id": "authentication-and-email-flow",
      "kind": "diagram",
      "src": "/documentation/pt-BR/authentication-and-email-flow.svg",
      "alt": "Diagrama: Origem Auth e redirecionamentos. SMTP próprio e modelos versionados. Confirmação e login com senha. Testes TOTP, recuperação e senha antiga.",
      "caption": "Siga as etapas nesta ordem. Origem Auth e redirecionamentos. SMTP próprio e modelos versionados. Confirmação e login com senha. Testes TOTP, recuperação e senha antiga.",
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
            "title": "Origem Auth e redirecionamentos"
          },
          {
            "title": "SMTP próprio e modelos versionados"
          },
          {
            "title": "Confirmação e login com senha"
          },
          {
            "title": "Testes TOTP, recuperação e senha antiga"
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

## Configurar e-mails de conta, MFA e recuperação {#authentication-and-email}

Os emails de conta dependem do Supabase e do GoTrue. Resend para notificações da aplicação não configura confirmação nem recuperação de senha. No perfil full, mantenha o overlay minddy em cada comando Compose. Defina `SITE_URL`, `API_EXTERNAL_URL`, `SUPABASE_PUBLIC_URL` e `ADDITIONAL_REDIRECT_URLS` para as origens da sua instância. Configure `SMTP_ADMIN_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `SMTP_SENDER_NAME` com os valores do seu provedor. O overlay também define os limites de sessão: `GOTRUE_SESSIONS_TIMEBOX` é `8760h` (um ano) e `GOTRUE_SESSIONS_INACTIVITY_TIMEOUT` é `720h` (30 dias). Mantenha a confirmação de email ativa e reinicie Auth no contexto instalado.


Antes de usar `compose` abaixo, defina a função do perfil full instalado a partir do [contexto Compose de referência](/pt-br/documentacao/backups-and-restoration#context).

```bash
compose up -d --wait auth
```


![Diagrama: Origem Auth e redirecionamentos. SMTP próprio e modelos versionados. Confirmação e login com senha. Testes TOTP, recuperação e senha antiga.](/documentation/pt-BR/authentication-and-email-flow.svg)

## Funcionar sem e-mails do Auth {#without-mail}

O SMTP é opcional. Sem ele, o minddy funciona sem e-mails do Auth: o cadastro cria a conta na hora, sem e-mail de confirmação, e **Esqueceu sua senha?** orienta a pedir ajuda a um administrador. O administrador abre a conta na aba **Contas** do painel de administração, escolhe **Criar link** ao lado de **Link para redefinir a senha** e envia esse link de uso único para a pessoa. Os convites continuam funcionando: quem tem conta os encontra na **Caixa de entrada**, e o **Link de convite** do projeto traz todas as outras pessoas. Os códigos do quadro público de feedback precisam dos e-mails do aplicativo; um quadro com login único funciona sem eles.

O minddy liga os e-mails do Auth no minddy Cloud e em um perfil full cujo `SMTP_HOST` aponta um provedor real em vez do marcador upstream `supabase-mail`. Defina `MINDDY_AUTH_EMAIL=1` quando o Supabase Auth enviar e-mails em outra configuração, como Supabase gerenciado com SMTP próprio, ou `MINDDY_AUTH_EMAIL=0` para mantê-los desligados. O doctor informa o modo resultante. Enquanto a instância não envia nenhum e-mail, nada verifica se um endereço pertence a quem o digitou: `ADMIN_EMAILS` e os convites enviados a um endereço vão para quem criar essa conta primeiro. Crie a conta de administrador logo após a instalação e prefira o link de convite para pessoas novas. Assim que a instância tiver e-mails do Auth ou e-mails do aplicativo, uma conta criada sem confirmação não recebe nenhum dos dois até que a pessoa verifique o endereço com **Enviar e-mail**, abaixo do endereço no perfil.

## Configurar Supabase gerenciado {#managed}

Na seção Authentication do projeto gerenciado, defina Site URL e o redirect exato `<app-origin>/auth/callback`. Configure SMTP e os dois templates de email versionados. A confirmação usa `token_hash` e `type=signup`. Exija senhas com pelo menos oito caracteres, letras minúsculas, maiúsculas e números, e habilite cadastro e verificação TOTP. Ative o controle de senhas comprometidas quando disponível e registre os limites do provedor. O perfil full nega acesso se esse controle falha e precisa alcançar `api.pwnedpasswords.com`. Defina a duração máxima das sessões em 8760 horas (um ano) e o tempo limite de inatividade em 720 horas (30 dias). O banco de dados recusa sessões além desses mesmos limites, então um limite de Auth desativado ou mais longo continua renovando sessões que depois todas as APIs rejeitam. Registre duração das sessões, rotação de refresh, revogação e limites Auth: o bootstrap SQL não configura esses controles.

## Verificar o resultado {#verify}

Use um endereço temporário sob seu controle. Verifique recebimento, abertura do link na sua instância e confirmação explícita. Ative TOTP com segurança e guarde os códigos de recuperação fora do navegador. Saia e teste uma entrada nova com senha e TOTP. Redefina a senha e confirme que a anterior falha. Teste acesso administrador para uma conta em `ADMIN_EMAILS` após MFA. Registre versões, datas e resultados sanitizados. Containers saudáveis não comprovam entrega nem segurança. Não inclua tokens de email, senhas, sessões, segredos TOTP ou códigos de recuperação.
