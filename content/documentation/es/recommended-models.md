---
{
  "id": "recommended-models",
  "locale": "es",
  "title": "Configuración de modelos recomendada",
  "shareHighlights": [
    {
      "text": "modelos",
      "tone": "peach",
      "icon": "model"
    }
  ],
  "summary": "Descarga la configuración de modelos de IA que usa minddy Cloud, impórtala en tu instancia autoalojada o publica la configuración de tu propia instancia.",
  "topic": "Administrar una instancia",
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
    "language": "agent:claude-code (es MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (es MIN-852 tab label from the catalog; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Importar la configuración de modelos recomendada"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Partir de la configuración de minddy Cloud {#recommended-models}

minddy Cloud publica la configuración de modelos de IA que usa, siempre actualizada: [descarga la configuración recomendada](https://www.minddy.app/api/recommended-models?download=1). El archivo usa el formato versionado de **Exportar** en la pestaña **IA** de la administración (`minddy.instance-models`): el modelo de cada tipo, con un modelo de lenguaje por dificultad de tarea, el nivel de razonamiento de cada modelo de lenguaje y los modelos predeterminados de las claves personales, con tres modelos de lenguaje por proveedor y sus niveles de razonamiento. No contiene claves, cuentas ni uso.

Una instancia autoalojada sigue este archivo sin importarlo: cada modelo que nunca elegiste usa el recomendado, marcado como **Recomendado por minddy** en la pestaña **IA** ([elegir los modelos](/docs/instance-administration#models)). La instancia lee el archivo como mucho cada seis horas, con una solicitud anónima. `MINDDY_RECOMMENDED_MODELS_URL=off` detiene la lectura, y la dirección de otra instancia hace que la instancia siga a esa otra.

## Importarla en tu instancia {#import}

Descarga el archivo, abre **IA** en la administración de tu instancia, elige **Importar** y selecciónalo. Cada cambio se lista antes de escribir nada; **Aplicar** los escribe todos, o ninguno cuando se rechaza un valor, por ejemplo un modelo de decisión que tu proveedor no ofrece. Los ajustes que el archivo no incluye vuelven a su valor predeterminado. Un archivo de una versión más reciente de minddy se rechaza hasta que se actualiza tu instancia. También puedes adjuntar el archivo en una conversación de Numo iniciada desde una sesión de administrador y pedir a Numo que lo importe: Numo muestra la misma lista de cambios y te pide confirmar. Consulta [la administración de la instancia](/docs/instance-administration#models-file).

## Publicar tu propia configuración {#publish}

Una instancia autoalojada no publica nada por defecto. Define `MINDDY_PUBLISH_MODEL_CONFIG=1` para servir su configuración en `/api/recommended-models`, por ejemplo para configurar varias instancias igual: apunta su `MINDDY_RECOMMENDED_MODELS_URL` a esa dirección. El archivo es público: solo nombra modelos y cómo se sirven.
