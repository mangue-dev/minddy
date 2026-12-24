---
{
  "id": "authentication-and-email",
  "locale": "es",
  "title": "Autenticación y correo electrónico",
  "shareHighlights": [
    {
      "text": "Autenticación",
      "tone": "sage",
      "icon": "lock"
    },
    {
      "text": "correo electrónico",
      "tone": "sky",
      "icon": "mail"
    }
  ],
  "summary": "Configura los orígenes de Auth de una instancia autoalojada de minddy, añade SMTP para los correos de confirmación y recuperación o funciona sin correos de Auth, y prueba el registro y el acceso.",
  "topic": "Administrar una instancia",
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
    "language": "agent:/root/min747 (es translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (es manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-855 #without-mail translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "self-hosted-diagnostics"
  ],
  "aliases": [],
  "tags": [
    "Configurar correo de cuentas, MFA y recuperación"
  ],
  "figures": [
    {
      "id": "authentication-and-email-flow",
      "kind": "diagram",
      "src": "/documentation/es/authentication-and-email-flow.svg",
      "alt": "Diagrama: Origen Auth y redirecciones configurados. SMTP propio y plantillas versionadas. Confirmación e inicio de sesión. Pruebas TOTP, recuperación y contraseña antigua.",
      "caption": "Sigue las etapas en este orden. Origen Auth y redirecciones configurados. SMTP propio y plantillas versionadas. Confirmación e inicio de sesión. Pruebas TOTP, recuperación y contraseña antigua.",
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
            "title": "Origen Auth y redirecciones configurados"
          },
          {
            "title": "SMTP propio y plantillas versionadas"
          },
          {
            "title": "Confirmación e inicio de sesión"
          },
          {
            "title": "Pruebas TOTP, recuperación y contraseña antigua"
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

## Configurar correo de cuentas, MFA y recuperación {#authentication-and-email}

Los emails de cuenta dependen de Supabase y GoTrue. Las notificaciones de la aplicación mediante Resend no configuran la confirmación ni la recuperación de contraseña. En full, conserva el overlay minddy en cada comando Compose. Define `SITE_URL`, `API_EXTERNAL_URL`, `SUPABASE_PUBLIC_URL` y `ADDITIONAL_REDIRECT_URLS` con las URL de origen de tu instancia. Configura `SMTP_ADMIN_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_SENDER_NAME` con tu proveedor. El overlay también fija los límites de sesión: `GOTRUE_SESSIONS_TIMEBOX` vale `8760h` (un año) y `GOTRUE_SESSIONS_INACTIVITY_TIMEOUT` vale `720h` (30 días). Mantén activa la confirmación y reinicia Auth en el contexto instalado.

Antes de ejecutar `compose`, define la función del perfil full instalado siguiendo [el contexto Compose de referencia](/es/documentacion/backups-and-restoration#context).

```bash
compose up -d --wait auth
```

![Diagrama: Origen Auth y redirecciones configurados. SMTP propio y plantillas versionadas. Confirmación e inicio de sesión. Pruebas TOTP, recuperación y contraseña antigua.](/documentation/es/authentication-and-email-flow.svg)

## Funcionar sin correos de Auth {#without-mail}

El SMTP es opcional. Sin él, minddy funciona sin correos de Auth: el registro crea la cuenta al instante, sin correo de confirmación, y **¿Has olvidado tu contraseña?** indica que se pida ayuda a un administrador. El administrador abre la cuenta en la pestaña **Cuentas** del panel de administración, elige **Crear enlace** junto a **Enlace para restablecer la contraseña** y envía a la persona ese enlace de un solo uso. Las invitaciones siguen funcionando: quien tiene cuenta las encuentra en su **Bandeja de entrada**, y el **Enlace de invitación** del proyecto deja entrar a los demás. Los códigos del tablero público de sugerencias necesitan los correos de la aplicación; un tablero con inicio de sesión único funciona sin ellos.

minddy activa los correos de Auth en minddy Cloud y en un perfil full cuyo `SMTP_HOST` indica un proveedor real en lugar del marcador `supabase-mail` de upstream. Pon `MINDDY_AUTH_EMAIL=1` cuando Supabase Auth envíe correos en otra configuración, como Supabase gestionado con SMTP propio, o `MINDDY_AUTH_EMAIL=0` para mantenerlos desactivados. El doctor informa del modo resultante. Mientras la instancia no envíe ningún correo, nada comprueba que una dirección pertenezca a quien la escribió: `ADMIN_EMAILS` y las invitaciones enviadas a una dirección van a quien cree esa cuenta primero. Crea la cuenta de administrador justo después de la instalación y usa preferentemente el enlace de invitación para las personas nuevas. En cuanto la instancia tenga correos de Auth o correos de la aplicación, una cuenta creada sin confirmación no obtiene ninguna de las dos cosas hasta que su titular verifique la dirección con **Enviar correo**, bajo la dirección de su perfil.

## Configurar Supabase gestionado {#managed}

En Authentication del proyecto gestionado, configura Site URL y la redirección exacta `<app-origin>/auth/callback`. Configura tu SMTP y las dos plantillas versionadas de confirmación y recuperación. La plantilla de confirmación utiliza `token_hash` y `type=signup`. Exige contraseñas de al menos ocho caracteres con minúsculas, mayúsculas y números y habilita el registro y la verificación TOTP. Activa la comprobación de contraseñas comprometidas cuando esté disponible y registra las limitaciones del proveedor. El overlay full deniega el acceso si esa comprobación falla y necesita acceso saliente a `api.pwnedpasswords.com`. Fija la duración máxima de las sesiones en 8760 horas (un año) y el tiempo de inactividad en 720 horas (30 días). La base de datos rechaza las sesiones que superan esos mismos límites, de modo que un límite de Auth desactivado o más largo sigue renovando sesiones que luego todas las API rechazan. Registra la duración de las sesiones, la rotación de refresh tokens, la revocación y los límites de Auth: el bootstrap SQL no configura esos controles de plataforma.

## Verificar el resultado {#verify}

Utiliza una dirección temporal bajo tu control. Comprueba que el email de registro llega, abre esta instancia y requiere una confirmación explícita. Activa TOTP en la seguridad de la cuenta y guarda los códigos de recuperación fuera del navegador. Cierra sesión y prueba un nuevo inicio con contraseña y TOTP. Solicita un restablecimiento, sigue el email de recuperación y comprueba que la contraseña anterior deja de funcionar. Para una dirección incluida en `ADMIN_EMAILS`, verifica el acceso de administrador solo después de MFA. Registra versiones, fechas y resultados sin datos sensibles. La salud de los contenedores no demuestra la entrega del correo ni la seguridad de la cuenta. No incluyas tokens de email, contraseñas, sesiones, secretos TOTP ni códigos de recuperación en las pruebas.
