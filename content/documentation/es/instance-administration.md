---
{
  "id": "instance-administration",
  "locale": "es",
  "title": "Administración de la instancia",
  "summary": "Administra una instancia de minddy: acceso de administrador con MFA, soporte a las cuentas, control de costes, modelos de IA y estado de la instancia, copias de seguridad, reinicio y variables de la instancia.",
  "topic": "Administrar una instancia",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H16"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 37,
  "sourceRevision": 37,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-13",
  "compatibility": {
    "version": "0.50.0 (MIN-1096 release review)",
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
      "app/(app)/admin/page.tsx",
      "app/(app)/admin/layout.tsx",
      "components/admin/admin-dashboard.tsx",
      "lib/admin-tabs.ts",
      "lib/server/admin.ts",
      "docs/self-hosting-auth.md",
      "lib/ai-model-config.ts",
      "app/api/admin/app-config/route.ts",
      "lib/server/decisions/model-validation.ts",
      "lib/server/issue-relation-inference.ts",
      "lib/server/model-capability-validation.ts",
      "app/api/cron/issue-index/route.ts",
      "lib/server/issue-semantic-search.ts",
      "components/admin/admin-accounts-dashboard.tsx",
      "components/admin/admin-costs-dashboard.tsx",
      "lib/admin-costs.ts",
      "components/admin/admin-models-dashboard.tsx",
      "lib/ai-model-config-file.ts",
      "lib/server/admin-model-config.ts",
      "lib/server/model-config.ts",
      "lib/server/assistant/admin-tools.ts",
      "lib/instance-variables.ts",
      "lib/server/instance-variables.ts",
      "app/api/admin/instance-variables/route.ts",
      "components/admin/admin-instance-dashboard.tsx",
      "components/agent/model-combobox.tsx",
      "lib/server/assistant/conversation-config.ts",
      "lib/decision-engine.ts",
      "lib/server/decisions/engine.ts",
      "lib/local-owner-admin.ts",
      "components/admin/admin-two-factor-required.tsx",
      "app/api/admin/users/role/route.ts",
      "components/admin/admin-instance-status.tsx",
      "lib/instance-ops.ts",
      "lib/server/instance-ops/view.ts",
      "lib/server/instance-ops/operations.ts",
      "app/api/admin/instance/status/route.ts",
      "app/api/admin/instance/operations/route.ts",
      "deploy/self-hosted/minddyctl",
      "lib/server/scheduled-job-runs.ts",
      "deploy/self-hosted/install.sh",
      "lib/use-admin-capabilities.ts",
      "lib/managed-services.ts",
      "lib/server/agent/models-catalog.ts",
      "components/admin/admin-git-section.tsx",
      "app/api/admin/git/route.ts",
      "components/git/git-availability.tsx",
      "components/admin/admin-models-rows.tsx",
      "components/admin/admin-usage-plans.tsx",
      "lib/server/instance-usage-plans.ts",
      "app/api/admin/usage-plans/route.ts",
      "app/api/admin/usage-plans/assignments/route.ts",
      "lib/server/usage.ts",
      "supabase/migrations/20270109200234_instance_usage_plans.sql",
      "components/admin/admin-push-section.tsx",
      "app/api/admin/push/route.ts",
      "lib/server/push/instance-vapid.ts"
    ]
  },
  "review": {
    "revision": 37,
    "fact": "agent:claude-code (MIN-1160: #instance-health, the Server image row of the local instance's Updates section, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/view.ts, desktop/src/local-backend.ts and messages/*.json; covered by unit tests, no browser walkthrough; no figure shows this row; existing figures kept, not recaptured); agent:claude-code (MIN-1159: instance-administration-instance recaptured on 2026-12-13 in the six locales from a disposable local self-hosted instance (pnpm self-host:local --instance, MINDDY_CONFIG_OVERRIDES=1, an administrator with two-factor authentication, a sample Resend key saved in the tab), framed on the Instance variables section; en, fr and de inspected; alt rewritten without the OpenRouter key, which moved to AI > Providers; article text unchanged); agent:claude-code (MIN-856: #push added for the Push notifications section of the Instance tab, written from components/admin/admin-push-section.tsx, app/api/admin/push/route.ts, lib/server/push/instance-vapid.ts and lib/web-push-config.ts, quoted labels checked against messages/*.json; covered by route and unit tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-864: #usage-plans added for the usage plans of a self-hosted instance, #accounts usage plan row, #costs usage plan filter and the per-account limit sentence, #numo usage plan tools, checked against components/admin/admin-usage-plans.tsx, components/admin/admin-costs-dashboard.tsx, components/admin/admin-accounts-dashboard.tsx, lib/server/instance-usage-plans.ts, lib/server/usage.ts, lib/server/assistant/admin-tools.ts and messages/*.json; covered by unit and route tests; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-852: #panels tab renamed AI; new #ai-providers section (providers of account AI settings, key check, unconfirmed keys, second factor, notification, encrypted storage, file key); #costs provider filter, Top providers ranking, computed and unknown-cost notes and CSV columns; #models Provider row per kind of model, kinds no provider offers, removed provider and decision model on OpenRouter only; #models-file provider fields; #instance-variables without the AI keys; #decision-model and #smart-fill-relations under AI; checked against components/admin/admin-ai-providers.tsx, components/settings/provider-credentials-panel.tsx, app/api/admin/ai-providers/route.ts, components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts, components/admin/admin-models-rows.tsx, components/admin/admin-models-shared.tsx, lib/ai-model-config-file.ts, lib/admin-tabs.ts and messages/*.json; not checked in a browser on a self-hosted instance; instance-administration-flow and instance-administration-models recaptured on 2026-12-13 in the six locales from a local candidate against the preview capture admin (Cloud edition, so no Providers card), en and fr inspected; instance-administration-instance not recaptured and still shows the former OpenRouter key row); agent:claude-code (MIN-854: #git added for the Git section of the Instance tab, written from components/admin/admin-git-section.tsx, app/api/admin/git/route.ts and components/git/git-availability.tsx, quoted labels checked against messages/*.json; covered by component tests, no browser walkthrough; no figure affected); agent:claude-code (MIN-853: #instance-health moves the version to the new Updates section with Update available, the Update operation and the local instance's update check, checked against components/admin/admin-instance-status.tsx, lib/server/instance-ops/ and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-865: Scheduled jobs paragraph, checked against components/admin/admin-instance-status.tsx, lib/server/scheduled-job-runs.ts and messages/*.json; checked by component test, not in a browser; figures show other tabs and were not recaptured); agent:claude-code (MIN-1076: added the CSV export sentence to Costs, checked against components/admin/admin-costs-dashboard.tsx, lib/admin-costs.ts and messages/*.json; not checked in the running app; figures show other tabs and were not recaptured); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 2 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected, 1 kept with their earlier capture; no browser walkthrough of the procedures); agent:claude-code (MIN-928: event screening added to the Assistant category of Models, checked against lib/ai-model-config.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-929: Background turns per day added to the Assistant card of Models, checked against lib/ai-model-config.ts and lib/ai-model-config-file.ts; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (MIN-930: home summary added to the Assistant category of Models, checked against lib/ai-model-config.ts); agent:claude-code (MIN-954: sentence on Numo's model on minddy Cloud in #models, source audit against lib/server/assistant/conversation-config.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-954 model roles: #models, #models-file, #decision-model and #smart-fill-relations rewritten for one model per role, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot still shows the former category cards and needs a recapture); agent:claude-code (MIN-954: recommended models and routing shortcuts removed from #models and #models-file, checked against components/admin/admin-models-dashboard.tsx and lib/ai-model-config-file.ts); agent:claude-code (MIN-980: decision engine switch in #decision-model, per-member decision model and the models file's decision engine in #models-file, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and components/admin/admin-models-dashboard.tsx; no browser walkthrough; the instance-administration-models screenshot does not show the new switch and was not recaptured); agent:claude-code (MIN-1001: Smart Fill leaves the decision model out of #decision-model, source audit against lib/server/decisions/runner.ts and lib/server/decisions/llm.ts; no browser walkthrough; no figure shows this flow; existing figures kept, not recaptured); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: Models figure text rewritten for one card per kind of model, checked against components/admin/admin-models-dashboard.tsx; 2 screenshot(s) recaptured on 2026-11-17 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (Accounts tab reworded, mirrored from en revision 23: article text unchanged, labels checked against messages/es.json; instance-administration-flow recaptured in es and reviewed; agent review, not human acceptance); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 Auto router: #models, #costs and #models-file rewritten for one language model per task difficulty, Numo request sorting and the Model routing card, source audit against lib/ai-router.ts, lib/server/ai-router.ts, lib/ai-model-config.ts, lib/ai-model-config-file.ts and components/admin/admin-costs-dashboard.tsx; instance-administration-models recaptured in six locales on 2026-12-08 from a local candidate against the preview database and inspected; figure alt updated; no browser walkthrough of the procedures); agent:claude-code (MIN-1097 tiers: #models reasoning level per language model, personal-key default models and reasoning levels per task difficulty, earlier-version values, the models file and the language-model decisions toggle, source audit against lib/ai-model-config.ts, lib/ai-model-config-file.ts, lib/server/admin-model-config.ts and lib/server/decisions/engine.ts); agent:claude-code (MIN-1131 Auto router calibration: #costs Model routing counts requests next to calls, and #models describes how a hesitant decision model and the fixed rules pick a difficulty, source audit against lib/ai-router.ts, lib/server/ai-router.ts, components/admin/admin-costs-dashboard.tsx and supabase/migrations/20270109200231_ai_router_calibration.sql; no figure shows these passages; existing figures kept, not recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: two-factor prompt screen, desktop local owner access without a second factor, local re-sign-in for instance variables, and the Admin role controls of Accounts, source audit against lib/server/admin.ts, lib/local-owner-admin.ts, app/(app)/admin/layout.tsx, lib/server/admin-users.ts, app/api/admin/users/role/route.ts and components/admin/admin-accounts-dashboard.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1148: the Admin role controls of #accounts ask for a recent two-factor code, source audit against app/api/admin/users/role/route.ts, lib/server/admin.ts and components/admin/admin-guarded-write.tsx; no browser walkthrough; no figure shows these controls; existing figures kept, not recaptured); agent:claude-code (MIN-1146: #instance-health added for the Instance tab's health, features, backups, scheduled jobs, maintenance and recent operations, #panels and #instance-variables updated, source audit against components/admin/admin-instance-status.tsx, components/admin/admin-instance-dashboard.tsx, lib/server/instance-ops/ and deploy/self-hosted/minddyctl; the tab was checked in a local dev server with a fake agent state, not on a real server; the instance-administration-instance figure still shows the variables alone and was not recaptured); agent:claude-code (MIN-860: Costs shown whenever the instance shares AI, the instance AI in #costs and #models, the Instance AI (optional) label in #instance-variables, and the platform catalog available with an instance AI in #decision-model and #smart-fill-relations, source audit against lib/admin-tabs.ts, lib/use-admin-capabilities.ts, lib/server/agent/models-catalog.ts, lib/instance-variables.ts and messages/*.json; no browser walkthrough; the instance-administration-instance screenshot still shows the former OpenRouter key label and was not recaptured, its alt text stays accurate)",
    "language": "agent:claude-code (es MIN-1159 figure alt with catalog UI labels, in the locale's register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-856 #push section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-864 usage plan passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-852 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-854 #git section with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-865 passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1076 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-928 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-929 passage translated from en with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-954 passage with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-980 decision passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1001 Smart Fill decision passage translated from en with catalog UI labels and the locale register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-970 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (es text unchanged; figure alt and caption reread against the new capture; agent review, not human acceptance); agent:claude-code (es MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1131 routing passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-857 admin access and role passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1148 role passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es pasajes MIN-1146 sobre el estado de la instancia con etiquetas del catálogo; revisado por el agente; revisión de agente, no aceptación humana); agent:claude-code (es MIN-860 passages with catalog UI labels, in the locale’s register; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-13"
  },
  "related": [
    "authentication-and-email",
    "instance-configuration",
    "recommended-models"
  ],
  "aliases": [],
  "tags": [
    "Usar la consola de administración de la instancia"
  ],
  "figures": [
    {
      "id": "instance-administration-flow",
      "kind": "screenshot",
      "src": "/documentation/es/instance-administration-overview.webp",
      "alt": "Pestaña Cuentas con el número de cuentas y la búsqueda de una cuenta por su correo exacto.",
      "caption": "Cuentas muestra el número de cuentas y la búsqueda de soporte; la captura procede de una instancia de demostración.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "instance-administration-models",
      "kind": "screenshot",
      "src": "/documentation/es/instance-administration-models.webp",
      "alt": "Pestaña IA con una tarjeta por tipo de modelo: modelos de lenguaje para tareas simples, estándar y complejas, embeddings, voz y decisiones.",
      "caption": "IA muestra los modelos de cada tipo para toda la instancia, con un modelo de lenguaje y un nivel de razonamiento por dificultad de tarea. No se cambió ningún ajuste de modelo ni de proveedor para esta captura.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "instance-administration-instance",
      "kind": "screenshot",
      "src": "/documentation/es/instance-administration-instance.webp",
      "alt": "Variables de la instancia en la pestaña Instancia, con el origen de cada variable, una clave de Resend enmascarada definida aquí y las direcciones de administradores del archivo.",
      "caption": "Instancia muestra de dónde viene cada valor; los secretos solo muestran sus últimos caracteres. Esta captura procede de una instancia autoalojada local desechable.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-13",
      "viewport": [
        1488,
        1148
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "instance-administration-flow"
  ]
}
---

## Usar la consola de administración de la instancia {#instance-administration}

Administrar la instancia es distinto de ser propietario de un proyecto. `ADMIN_EMAILS` contiene las direcciones de cuentas confirmadas autorizadas en el servidor; `app_metadata.role=admin` firmado por el servidor también es un origen de rol válido. La sesión de administrador exige `aal2`, MFA verificada y comprobaciones actuales de cuenta y sesión. Si fallan, se deniega el acceso. Inicia sesión, completa TOTP y abre `/admin`. No cambies roles en la base de datos para evitar el registro MFA. La consola y sus API privadas siguen siendo `noindex`.

Si una persona administradora sin autenticación de dos factores abre `/admin`, ve **Activa la autenticación de dos factores para administrar esta instancia** en lugar de la consola; **Abrir ajustes de seguridad** lleva al [ajuste](/docs/accounts#account-security). Mientras tanto, la entrada del menú sigue visible. Una excepción: en la instancia que la aplicación de escritorio instala en tu ordenador, la aplicación escribe `MINDDY_LOCAL_OWNER_ADMIN=1` en `.env.local`, y sus administradores abren la consola sin segundo factor. El servidor solo tiene en cuenta este valor en la edición autoalojada y cuando `MINDDY_PUBLIC_APP_URL` es una dirección local como `http://localhost:6463`; en otro caso lo ignora y deja un aviso en sus registros. La pestaña **Instancia** no puede cambiar este valor.




![Pestaña Cuentas con el número de cuentas y la búsqueda de una cuenta por su correo exacto.](/documentation/es/instance-administration-overview.webp)

![Pestaña IA con una tarjeta por tipo de modelo: modelos de lenguaje para tareas simples, estándar y complejas, embeddings, voz y decisiones.](/documentation/es/instance-administration-models.webp)

## Usar capacidades disponibles {#panels}

La consola tiene cuatro pestañas: **Cuentas**, **Costes**, **IA** e **Instancia**. **Costes** queda oculta cuando la instancia no comparte ninguna IA con sus cuentas: aparece en minddy Cloud y en una instancia autoalojada con una [IA de la instancia](/docs/instance-configuration#instance-ai). Los enlaces a las antiguas pestañas Resumen, Usuarios, Finanzas y Modelos abren **Cuentas**, **Costes** o **IA**. Regalar un plan depende de una facturación configurada o de una anulación existente. Una instancia autoalojada sin proveedores comerciales no obtiene la facturación Cloud por abrir la consola. Los cambios administrativos afectan a toda la instancia, no a un proyecto; compruébalos con cuentas de demostración.

## Atender una cuenta {#accounts}

**Cuentas** muestra cuántas cuentas tiene la instancia. Debajo, busca una cuenta solo por su dirección de correo exacta con **Buscar cuenta**. Ábrela para ver el estado de confirmación de su correo, revisar o **Restablecer** su presupuesto de uso de IA, o **Regalar un plan** con la condición anterior. En una instancia autoalojada con IA de la instancia, la cuenta muestra también su **Plan de uso**, que puedes cambiar ahí, y lo que ha gastado este mes frente al límite del plan. La pestaña no muestra actividad, registros, incorporación, número de proyectos ni contenido personal; abre una cuenta solo para una tarea de soporte o facturación.

**Rol de administrador**, en una cuenta abierta, le da el rol de administrador con **Hacer administrador** o se lo quita con **Quitar el rol**, tras una confirmación. La instancia conserva siempre una persona administradora: quitar el rol a la última se rechaza. Cambiar un rol pide tu código de dos pasos si no lo has introducido en los últimos minutos; en la instancia local de la aplicación de escritorio, la aplicación vuelve a iniciar sesión por sí sola con una cuenta sin autenticación de dos factores. Una cuenta cuya dirección está en `ADMIN_EMAILS` administra la instancia sea cual sea su rol; cambia esa lista en el archivo o en la pestaña **Instancia**. Una nueva persona administradora también necesita la autenticación de dos factores, salvo en la instancia local de la aplicación de escritorio.

## Seguir los costes de la instancia {#costs}

**Costes** muestra lo que los proveedores de IA cuestan a la instancia, en dólares, como lo facturan, y se actualiza solo mientras sigue abierta. Elige el periodo en el menú de la esquina superior derecha del panel y filtra todo con el botón **Filtros** que tiene al lado, por función, modelo o proveedor, cuando la instancia usa varios, o por **Plan de uso** cuando la instancia tiene planes. Las llamadas hechas con las claves personales de los miembros nunca se registran, así que no aparecen aquí. En una instancia autoalojada, esta pestaña sigue lo que gasta la IA de la instancia; los [planes de uso](#usage-plans) limitan lo que gasta cada cuenta, y un límite de crédito en cada clave, en su proveedor, limita la instancia entera. Siguen cuatro cifras, cada una con su tendencia y su cambio frente al periodo anterior: gasto total, solicitudes, tokens y coste por millón de tokens. OpenRouter devuelve el precio de cada llamada; los demás proveedores no, así que minddy calcula el precio de sus llamadas a partir de sus tokens, con las tarifas que OpenRouter publica para el mismo modelo. Un modelo que OpenRouter no lista, por ejemplo uno de un endpoint compatible con OpenAI, tiene un precio desconocido. Debajo de las cifras, una nota cuenta las llamadas calculadas así y las de precio desconocido, que el gasto deja fuera. Con varios proveedores, **Proveedores más caros** los ordena junto a las funciones y los modelos. Después vienen las funciones y los modelos más caros, luego el gasto por día por modelo y por familia de funciones, las solicitudes por día por modelo, **Reparto entre modelos** y las ejecuciones recientes, que se abren en sus llamadas. **Reparto entre modelos** da, para las tareas simples, estándar y complejas, su parte de las llamadas de texto, sus solicitudes, sus llamadas y su gasto, y los modelos que usó cada una; luego cómo se eligió la dificultad de cada solicitud (por el tipo de tarea, el modelo de decisión o las reglas fijas), cómo se reparten las solicitudes a Numo clasificadas y cuánto costó clasificarlas, facturado bajo la función **Clasificación de tareas**. Cubre siempre todo el periodo, sean cuales sean los filtros. **Exportar costes como CSV**, el botón junto a **Filtros**, descarga el gasto por día y luego por función, por modelo y por proveedor, con solicitudes, tokens, coste y las solicitudes de precio desconocido, para el periodo y los filtros en pantalla. No se muestran ingresos, suscripciones ni márgenes: la facturación de Stripe se gestiona en Stripe. Las claves de OpenRouter por cuenta que ninguna cuenta usa ya se eliminan cada noche.

## Limitar las cuentas con planes de uso {#usage-plans}

En una instancia autoalojada con IA de la instancia, **Planes de uso**, al final de **Costes**, limita lo que cada cuenta gasta en la IA de la instancia. Por defecto no hay ninguno, y todas las cuentas usan la IA de la instancia sin límite. **Nuevo plan** pide un nombre y un **Límite mensual (USD)**; desactiva **Acceso a la IA de la instancia** para un plan que no da ninguno. Da un plan a una cuenta desde su ficha en [Cuentas](#accounts), en **Plan de uso**; **Ilimitado** se lo quita. **Plan para cuentas nuevas** da un plan a cada cuenta creada a partir de entonces, y las cuentas existentes conservan el suyo. Eliminar un plan deja sus cuentas ilimitadas. minddy Cloud no tiene planes de uso: sus propios planes limitan su IA.

Un plan cuenta lo que la cuenta ha gastado en la IA de la instancia desde el día 1 del mes (UTC), o desde la última vez que restableciste su presupuesto en **Cuentas**. Un plan cambiado a mitad de mes conserva el gasto del mes, así que un límite más bajo puede detener la cuenta en el acto. Una vez alcanzado el límite, la IA de la instancia rechaza las llamadas de la cuenta hasta el mes siguiente, tanto en conversaciones, rutinas y automatizaciones como en Numo en segundo plano. Un plan sin acceso las rechaza todas. Las llamadas hechas con la propia clave de la cuenta siguen funcionando: minddy nunca las registra, así que nunca cuentan. Las llamadas de precio desconocido tampoco cuentan, así que un plan no puede limitar un proveedor que no publica sus precios.

Una cuenta limitada ve lo que le queda de su límite como porcentaje en la barra lateral, con el nombre del plan y **Usar mi propia clave de API**, nunca el importe. Una cuenta ilimitada no ve ningún indicador. En **Costes**, el filtro **Plan de uso** restringe las cifras a las cuentas de un plan, o a las ilimitadas, según el plan que tiene ahora cada cuenta; **Reparto entre modelos** y las ejecuciones recientes siguen cubriendo toda la instancia.

## Añadir los proveedores de la IA de la instancia {#ai-providers}

En una instancia autoalojada, **IA** se abre en **Proveedores**: los proveedores con los que funciona la [IA de la instancia](/docs/instance-configuration#instance-ai), para cada cuenta que no tiene clave propia. **Añadir proveedor** ofrece los mismos proveedores que los ajustes de IA de la cuenta: OpenRouter, OpenAI, Anthropic, Google (Gemini), OpenCode Go, OpenCode Zen y **Genérico (compatible con OpenAI)**, que además pide la dirección del endpoint. El proveedor comprueba la clave antes de guardarla: una clave rechazada no se guarda, y una guardada indica a cuántos modelos de lenguaje, de embeddings y de transcripción da acceso. Cuando el proveedor no responde, la clave se guarda y la lista indica que aún no está confirmada. **Editar** reemplaza una clave y **Eliminar** quita el proveedor tras una confirmación. Cada cambio pide tu código de dos pasos si no lo has introducido en los últimos minutos; en la instancia local de la aplicación de escritorio, la aplicación vuelve a iniciar sesión por sí sola con una cuenta sin autenticación de dos factores. Las demás personas administradoras reciben un aviso de cada cambio, como con un cambio de [variable de la instancia](#instance-variables).

Las claves se guardan cifradas, y la lista solo muestra sus primeros caracteres. Una clave de OpenRouter definida en el archivo de entorno (`OPENROUTER_API_KEY`) aparece como **Definido en el archivo de configuración**: **Editar** la reemplaza por una clave guardada aquí, y solo se puede quitar desde el archivo. Los cambios se aplican en menos de un minuto, sin reiniciar. minddy Cloud no tiene la tarjeta **Proveedores**.

## Elegir los modelos {#models}

**IA** tiene una tarjeta por tipo de modelo. **Modelos de lenguaje** contiene tres modelos, uno por dificultad de tarea, y cada tarea de texto usa uno de ellos. **Tareas simples** sirve para los títulos de conversación, Smart Fill y sus títulos, Smart Assign, las decisiones de relación, la revisión de eventos, el resumen de inicio, los mensajes de commit de fusión y la limpieza de dictados. **Tareas estándar** sirve para la búsqueda web, la correspondencia de importaciones CSV, la revisión de sugerencias y el cuadro de preguntas de la FAQ. **Tareas complejas** sirve para el desglose de briefs. Cada solicitud a Numo, en una conversación, un comentario o una rutina, se clasifica antes de ejecutarse: el [modelo de decisión](#decision-model) la lee y elige simple, estándar o compleja. Cuando no está seguro, se usa la más exigente de las dos dificultades que considera más probables. Una solicitud solo se clasifica como compleja si el modelo de decisión le da al menos un 35 % de probabilidad y, para Numo en segundo plano, solo si está seguro. Cuando el modelo de decisión no responde en 2,5 segundos o las decisiones pasan por un modelo de lenguaje, unas reglas fijas deciden según la longitud de la solicitud, sus adjuntos, las skills elegidas y su redacción, y en segundo plano siempre eligen estándar; una solicitud de pocas palabras va directamente a estas reglas. Cada uno de los tres selectores también fija el nivel de razonamiento de su modelo, entre los niveles que ofrece ese modelo; una solicitud a Numo se ejecuta con el nivel de su dificultad. La misma tarjeta contiene **Turnos en segundo plano por día**, que limita los turnos que [Numo en segundo plano](/docs/numo#background) hace para un miembro en 24 horas: 20 si está vacío, 0 para desactivar Numo en segundo plano para todos; el archivo de modelos no lo incluye ni lo restablece. **Embeddings** fija el único modelo de embeddings para incidencias y sugerencias, **Voz** el modelo de voz a texto y **Decisiones** el [modelo de decisión](#decision-model). Ninguna tarea tiene un modelo propio. Una instancia que había fijado un único modelo de lenguaje, o un modelo predeterminado de categoría, en una versión anterior lo sigue usando para las tareas simples: **Tareas simples** lo muestra, y guardar ese campo lo reemplaza. **Tareas estándar** y **Tareas complejas** empiezan con su modelo predeterminado. Un nivel de razonamiento fijado en una versión anterior se aplica a los tres; guardar uno solo cambia ese. **Claves personales** está plegado abajo: para cada proveedor, contiene los modelos que usa la clave de un miembro cuando el miembro no eligió ninguno, con tres modelos de lenguaje, uno por dificultad de tarea. Para OpenAI, Anthropic y Google, cada uno de estos tres tiene además un nivel de razonamiento; **Nivel de la instancia** sigue el nivel de esta tarjeta para esa dificultad. El único modelo de lenguaje de un proveedor fijado en una versión anterior llena los tres; guardar uno solo cambia ese.

En minddy Cloud y en la IA de la instancia de una instancia autoalojada, cada miembro usa los modelos y los niveles de razonamiento de la tarjeta **Modelos de lenguaje**, y los miembros no pueden cambiarlos. Una clave personal da a un miembro la elección de tres modelos de lenguaje, uno por dificultad de tarea, cada uno con su nivel de razonamiento; sirven a Numo y a todas las tareas de texto de ese miembro, clasificadas igual. Una dificultad que se deja en el predeterminado de la app usa el modelo del proveedor en **Claves personales**; con una clave de OpenRouter, usa el modelo de esta tarjeta para esa dificultad, como minddy Cloud. Mientras el miembro no elija un nivel, se aplica el del proveedor en **Claves personales** y, si no hay, el de esta tarjeta para esa dificultad.

En una instancia autoalojada, **Modelos de lenguaje**, **Embeddings** y **Voz** empiezan con **Proveedor**, como en los ajustes de IA de la cuenta: un proveedor para los tres modelos de lenguaje, uno para el modelo de embeddings y uno para el de transcripción. Lista los [proveedores](#ai-providers) de la instancia que ofrecen ese tipo de modelo, y los selectores de debajo muestran los modelos de ese proveedor. Elegir otro proveedor devuelve los modelos de la tarjeta a los predeterminados de ese proveedor. Cuando ningún proveedor de la instancia ofrece ese tipo de modelo, por ejemplo embeddings con Anthropic como único proveedor, la tarjeta lo indica y no muestra ningún modelo que elegir. Cuando se quita el proveedor elegido, la tarjeta lo indica, y sus modelos pasan por otro proveedor con los predeterminados de ese proveedor hasta que vuelvas a elegir. El modelo de decisión siempre pasa por OpenRouter: sin OpenRouter, las decisiones van al modelo de lenguaje de **Tareas simples** y las reglas fijas clasifican las solicitudes a Numo.

## Exportar e importar la configuración de modelos {#models-file}

Arriba a la derecha del panel **IA**, **Exportar** descarga la configuración de modelos como un archivo JSON versionado (formato `minddy.instance-models`): el modelo de cada tipo, el nivel de razonamiento de cada modelo de lenguaje, el motor de las decisiones y los modelos predeterminados de las claves personales. No contiene ninguna clave de API ni ninguna cuenta. **Importar** lee un archivo así y muestra cada cambio antes de escribir nada; **Aplicar** los escribe todos, o ninguno si se rechaza un valor, por ejemplo un modelo que no es de decisión. Una importación reemplaza la configuración: los ajustes que el archivo omite vuelven a su valor predeterminado. Un archivo de una versión anterior de minddy se actualiza al formato actual: su único modelo de lenguaje, o su modelo predeterminado de la categoría Asistente, llena **Tareas simples**, su nivel de razonamiento llena los tres modelos de lenguaje, el modelo de lenguaje de cada proveedor de las claves personales llena los tres de ese proveedor, su modelo predeterminado de la categoría Embeddings llena el de embeddings, y sus modelos por tarea, atajos de enrutamiento y modelos recomendados se listan y se omiten. Un archivo de una versión más reciente se rechaza hasta que la instancia se actualice. El archivo guarda el proveedor de los modelos de lenguaje, del modelo de embeddings y del de transcripción. Importado en una instancia que no tiene ese proveedor, la elección se conserva, y los modelos pasan por otro proveedor con sus predeterminados hasta que se añada el proveedor.

## Administrar la instancia con Numo {#numo}

En una conversación de Numo iniciada desde una sesión de administrador, Numo puede leer los costes de IA de la instancia, con las mismas cifras y filtros que **Costes**, leer y cambiar la configuración de modelos, previsualizar y aplicar una importación, incluido un archivo de configuración adjunto a la conversación, encontrar una cuenta por su dirección de correo exacta, leer su plan y su presupuesto de uso de IA, regalar o retirar un plan y, en una instancia autoalojada, leer los [planes de uso](#usage-plans) y dar uno a una cuenta. La sesión de administrador se comprueba de nuevo antes de cada una de estas acciones, y Numo te pide confirmar cada cambio antes de hacerlo. Estas herramientas no devuelven actividad, proyectos ni contenido de otra cuenta. [Numo en segundo plano](/docs/numo#background) también las recibe mientras tu cuenta sea de administrador con la autenticación de dos factores activada: lee por su cuenta la configuración de modelos, los costes y los planes de uso, y cualquier otra acción necesita uno de tus recuerdos, que sustituye a tu confirmación. Las menciones a @Numo, las rutinas y la ayuda pública de la documentación nunca las reciben.

## Revisar la instancia y lanzar operaciones {#instance-health}

La pestaña **Instancia** se abre con el estado de la instancia. **Estado** muestra los servicios detenidos o con errores y el espacio libre en disco, con un aviso por debajo del 10 %. **Actualizaciones** muestra la versión instalada y, cuando sale una versión, **Actualización disponible** con sus notas y el botón **Actualizar**, descritos en [Actualizaciones de la instancia](/es/documentacion/update-an-instance#minddyctl). En la instancia local de la app de escritorio, muestra la versión de la app, **Imagen del servidor**, la imagen con la que funciona la instancia y su identificador cuando se compiló en este ordenador, y **Buscar actualizaciones…**: la instancia local se actualiza con la app. **Funciones** enumera lo que activa la configuración; una función incompleta nombra sus variables que faltan, cada una enlazada con su fila en **Variables de la instancia** cuando esa sección está activada. **Copias de seguridad** muestra la última copia y la última prueba de restauración, **Tareas programadas** la última ejecución de cada tarea, y **Operaciones recientes** quién pidió cada operación desde la pestaña y cómo terminó.

En un servidor instalado con `minddyctl`, un agente del servidor escribe este estado cada minuto y ejecuta las operaciones que pide la pestaña: **Actualizar** en **Actualizaciones**, **Hacer copia ahora**, **Reiniciar** en **Mantenimiento** y **Ejecutar** junto a **Diagnóstico**, que ejecuta las comprobaciones de `minddyctl doctor`. Cada una te pide tu código de doble autenticación si no lo has introducido en los últimos minutos, **Actualizar** y **Reiniciar** piden antes una confirmación, y solo se ejecuta una operación a la vez. El agente solo acepta estas cuatro operaciones, y la app nunca tiene acceso a Docker. En un servidor instalado antes de esta versión, ejecuta `sudo minddyctl agent install`. Hasta entonces, o cuando el agente lleva cinco minutos sin informar, cada sección muestra el comando que hay que ejecutar en el servidor en lugar de su botón. Para saber si hay una versión más reciente, el agente consulta GitHub como mucho cada seis horas; `MINDDY_UPDATE_CHECK=0` en `/etc/minddy/minddyctl.conf` lo desactiva.

En la instancia local de la app de escritorio, **Reiniciar** la reinicia a través de la app; las copias de seguridad y el diagnóstico aún no están disponibles ahí. minddy Cloud solo muestra **Funciones**.

**Tareas programadas** lista cada tarea con su última ejecución, la próxima y, tras un éxito posterior, su último fallo. El planificador comunica cada ejecución a la aplicación, así que la sección funciona igual en un servidor y en la instancia local de la app de escritorio. Si no se ha comunicado ninguna ejecución en 15 minutos, muestra **No hay ningún programador en marcha**; en un servidor, da el comando que muestra el registro del planificador. Las ejecuciones perdidas mientras tanto se recuperan una vez cuando el planificador vuelve a arrancar.

## Elegir cómo se conecta Git {#git}

**Git**, en la pestaña **Instancia** de una instancia autoalojada, muestra para GitHub y para GitLab si las conexiones nuevas usan tu propia aplicación, el relay de minddy o nada. La fila **Relay de minddy** enumera lo que pasa por minddy y lo que se queda en la instancia. Mientras se usa el relay, **Registro en el relay** indica si la instancia está registrada: **Registrar ahora** la registra antes de la primera conexión y, tras un fallo, la fila da la causa, por ejemplo un relay que no responde, con **Reintentar**. En una instancia a la que no se puede acceder desde internet, **Eventos en directo** avisa de que las incidencias sincronizadas y las menciones a Numo hechas en la forja no llegan. Con `MINDDY_CONFIG_OVERRIDES=1`, el interruptor **Relay de minddy** desactiva el relay tras una confirmación, o lo vuelve a activar; sin esa variable, la fila muestra la línea del archivo de entorno que lo hace. Los ajustes se describen en [Conectar Git y ejecución de código](/docs/instance-configuration#git-and-code); minddy Cloud no tiene sección **Git**.

Cuando no se pueden conectar GitHub ni GitLab, las pantallas de conexión llevan a un administrador a esta sección y piden a un miembro que hable con el administrador de la instancia.

## Comprobar las notificaciones push {#push}

**Notificaciones push**, en la pestaña **Instancia** de una instancia autoalojada, muestra si los navegadores pueden recibir notificaciones de la instancia. Los navegadores las reciben directamente de la instancia: sin claves VAPID en el archivo de entorno, la instancia crea las suyas al arrancar por primera vez y las guarda en su base de datos. **Navegadores** indica qué claves firman las notificaciones, o por qué no puede salir ninguna, por ejemplo una dirección que no es HTTPS. **Contacto que reciben los servicios push** muestra lo que ven los servicios push de los fabricantes de navegadores: `VAPID_SUBJECT` o, si no, la dirección de la instancia. **Regenerar** sustituye las claves de la instancia tras una confirmación y un código reciente de verificación en dos pasos: los navegadores dejan de recibir notificaciones hasta que se vuelva a abrir minddy en ellos, y los demás administradores reciben un aviso en su bandeja de entrada. Las claves definidas en el archivo de entorno solo se cambian allí. **Aplicaciones de iOS, macOS y Windows** recuerda que estas aplicaciones no pueden recibir notificaciones de una instancia autoalojada. Los ajustes se describen en [Configurar proveedores completos](/docs/instance-configuration#configure); minddy Cloud no tiene la sección **Notificaciones push**.

## Editar las variables de la instancia {#instance-variables}

En una instancia autoalojada cuyo archivo de entorno define `MINDDY_CONFIG_OVERRIDES=1`, la sección **Variables de la instancia** de la pestaña **Instancia** cambia algunas de sus variables sin editar el archivo: las direcciones de administración, el proveedor y los remitentes de correo, tus propias apps de GitHub y GitLab, la analítica, el nombre y la dirección de contacto de la instancia y la publicación de la configuración de modelos. La guía de instalación pregunta si permitirlo, y la app de escritorio lo activa para la instancia que instala en tu ordenador. Solo el archivo lo activa o lo desactiva; minddy Cloud nunca lo ofrece. Las claves de la IA de la instancia no son variables de la instancia: añádelas en la pestaña **IA** ([añadir los proveedores](#ai-providers)), esté activada o no esta sección.

![Variables de la instancia en la pestaña Instancia, con el origen de cada variable, una clave de Resend enmascarada definida aquí y las direcciones de administradores del archivo.](/documentation/es/instance-administration-instance.webp)

El campo de búsqueda sobre la lista encuentra una variable por su nombre, su etiqueta o su descripción. Un valor guardado en la pestaña sustituye al del archivo, y **Eliminar** recupera el valor del archivo. Cada variable indica de dónde viene su valor; los secretos solo muestran sus últimos caracteres. La mayoría de los cambios se aplican en un minuto; la pestaña indica los que se aplican tras reiniciar la instancia, y un aviso sobre la lista ofrece entonces **Reiniciar**, o el comando que hay que ejecutar en el servidor. El acceso a la base de datos, las claves de cifrado, la dirección de la app y los valores fijados al compilar solo se definen en el archivo, así que un valor erróneo en la pestaña nunca te bloquea: elimínalo, o define `MINDDY_CONFIG_OVERRIDES=0` en el archivo para volver a sus valores.

Guardar un secreto o las direcciones de administración pide tu código de dos pasos si no lo has introducido en los últimos minutos, y no puedes eliminar tu propia dirección. En la instancia local de la aplicación de escritorio, la aplicación vuelve a iniciar sesión por sí sola con una cuenta sin autenticación de dos factores. Cada cambio aparece en la bandeja de entrada de las demás personas administradoras, incluidas las que lo son por rol, y por correo a todas, tú incluida, si la instancia envía correos. Guardar un valor sin cambios no registra nada. Cada variable conserva sus últimas versiones, con quién la cambió y cuándo; **Restaurar** recupera una. Los valores se guardan en la base de datos, cifrados cuando el cifrado del espacio de trabajo está activado.

## Elegir el modelo de decisión de IA {#decision-model}

En **IA**, **Decisiones**, **Modelo de decisión** fija el único modelo de decisión que responde a todas las decisiones de IA de la instancia: Smart Assign, decisiones de relación, revisión de eventos y revisión de sugerencias. Smart Fill se lo salta y pregunta directamente al modelo de lenguaje: al elegir categorías, el modelo de decisión dudaba en la mayoría de las incidencias, y consultarlo primero solo añadía una llamada y una espera. No hay elección por proyecto ni por función; un miembro puede elegir otro modelo de decisión para su propia clave de OpenRouter en sus ajustes de IA. El selector solo muestra modelos de OpenRouter que publican la capacidad de decisión; los modelos de chat, embeddings y transcripción nunca aparecen. Al guardar se prueba el candidato con una decisión representativa. Un modelo que no es de decisión, rechaza la solicitud, devuelve una respuesta inválida o tarda más de 5 segundos se rechaza, y el modelo actual sigue en uso. Cuando el catálogo no puede cargarse, se rechaza cualquier cambio. Las instancias autoalojadas cuya IA de la instancia no tiene ningún proveedor OpenRouter no tienen catálogo de decisiones y conservan el modelo predeterminado, Jev.

**Usar un modelo de lenguaje para las decisiones**, en la misma tarjeta, envía en su lugar cada decisión al modelo de lenguaje de **Tareas simples** y oculta **Modelo de decisión**. Es el valor predeterminado de cada miembro, que puede elegir otra cosa en sus [ajustes de IA](/docs/ai-settings-and-usage#ai-keys-and-models). Actívalo cuando tu instancia no tenga ningún modelo de decisión disponible, por ejemplo una instancia autoalojada sin IA de la instancia cuyos miembros usan sus propias claves.

Las decisiones nuevas usan el modelo guardado en aproximadamente un minuto en cada proceso del servidor. Cuando el modelo falla o responde por debajo del umbral de confianza, la decisión recurre al modelo de lenguaje. El umbral se calibró con Jev y otros modelos de decisión reparten su confianza de otra forma, así que revisa la concordancia por modelo en la vista `ai_decision_evaluations_weekly` de la base de datos tras un cambio. Las filas de uso registran el modelo que respondió.

## Configurar las relaciones de Smart Fill {#smart-fill-relations}

Después de guardar una incidencia, Smart Fill puede indexarla y enlazarla con incidencias relacionadas. **Modelo de embeddings**, en **IA**, **Embeddings**, convierte el título y la descripción de las incidencias, y las sugerencias, en vectores. El valor predeterminado es `openai/text-embedding-3-small`. Cambiarlo inicia una nueva versión del índice: los vectores antiguos y nuevos nunca se comparan. La tarea horaria `/api/cron/issue-index` indexa entonces las incidencias existentes, 100 por ejecución, y factura al propietario de cada proyecto; nunca crea relaciones. El mismo modelo convierte cada consulta de búsqueda por significado en un vector, con los ajustes de proveedor de IA del miembro que busca, y las consultas solo se comparan con vectores de la versión actual del índice. Hasta que una incidencia se vuelva a indexar, la búsqueda de incidencias relacionadas y la búsqueda por significado solo la encuentran por sus palabras. La misma tarea cifra los vectores guardados en claro en cuanto su proyecto se cifra. Las decisiones de relación usan el [modelo de decisión](#decision-model) y recurren al modelo de lenguaje cuando falla o duda.

Los campos de embedding y de transcripción rechazan al guardar un modelo de la familia equivocada, por ejemplo un modelo de chat en un campo de embeddings, y el modelo actual sigue en uso. Esta comprobación necesita el catálogo de la plataforma: si no puede cargarse, como en una instancia autoalojada sin IA de la instancia, la elección no puede verificarse y se acepta. Para los miembros que ejecutan automatizaciones con su propia clave, los valores predeterminados por proveedor incluyen `issue_embedding_model`: `text-embedding-3-small` para OpenAI y `gemini-embedding-001` para Google.

## Mantener responsabilidades operativas {#responsibilities}

Sigues siendo responsable de limitar los privilegios, recuperar MFA, proteger secretos del servidor, mantener copias, gestionar retención e incidentes y controlar costes. La consola no sustituye una restauración de base de datos y Storage ni una prueba SMTP. Si se deniega el acceso, comprueba dirección confirmada, lista autorizada, MFA y sesión actual antes de modificar la configuración. Una sesión revocada o una cuenta bloqueada no conserva privilegios por tener un JWT todavía válido. No incluyas datos privados ajenos, factores de seguridad o detalles financieros en las capturas documentales.
