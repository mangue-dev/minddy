---
{
  "id": "recommended-models",
  "locale": "pt-BR",
  "title": "Configuração de modelos recomendada",
  "shareHighlights": [
    {
      "text": "modelos",
      "tone": "peach",
      "icon": "model"
    }
  ],
  "summary": "Baixe a configuração de modelos de IA usada pelo minddy Cloud, importe-a na sua instância auto-hospedada ou publique a configuração da sua própria instância.",
  "topic": "Operar uma instância",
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
    "language": "agent:claude-code (pt-BR MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-954 model-role passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1097 Auto router passages with catalog UI labels, translated from en with the locale register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-852 tab label from the catalog; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "instance-administration",
    "instance-configuration"
  ],
  "aliases": [],
  "tags": [
    "Importar a configuração de modelos recomendada"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Começar pela configuração do minddy Cloud {#recommended-models}

O minddy Cloud publica a configuração de modelos de IA que usa, sempre atualizada: [baixe a configuração recomendada](https://www.minddy.app/api/recommended-models?download=1). O arquivo usa o formato versionado de **Exportar** na aba **IA** da administração (`minddy.instance-models`): o modelo de cada tipo, incluindo um modelo de linguagem por dificuldade de tarefa, o nível de raciocínio de cada modelo de linguagem e os modelos padrão das chaves pessoais, com três modelos de linguagem por provedor e seus níveis de raciocínio. Ele não contém chaves, contas nem uso.

Uma instância auto-hospedada segue este arquivo sem importá-lo: cada modelo que você nunca escolheu usa o recomendado, marcado como **Recomendado pelo minddy** na aba **IA** ([escolher os modelos](/docs/instance-administration#models)). A instância lê o arquivo no máximo a cada seis horas, com uma solicitação anônima. `MINDDY_RECOMMENDED_MODELS_URL=off` interrompe a leitura, e o endereço de outra instância faz a instância seguir essa outra.

## Importá-la na sua instância {#import}

Baixe o arquivo, abra **IA** na administração da sua instância, escolha **Importar** e selecione-o. Cada mudança é listada antes de qualquer gravação; **Aplicar** grava todas, ou nenhuma quando um valor é recusado, por exemplo um modelo de decisão que seu provedor não oferece. As configurações que o arquivo não inclui voltam ao padrão. Um arquivo de uma versão mais recente do minddy é recusado até sua instância ser atualizada. Você também pode anexar o arquivo em uma conversa do Numo iniciada a partir de uma sessão de administrador e pedir que o Numo o importe: o Numo mostra a mesma lista de mudanças e pede sua confirmação. Veja [a administração da instância](/docs/instance-administration#models-file).

## Publicar sua própria configuração {#publish}

Uma instância auto-hospedada não publica nada por padrão. Defina `MINDDY_PUBLISH_MODEL_CONFIG=1` para servir a configuração em `/api/recommended-models`, por exemplo para configurar várias instâncias da mesma forma: aponte a `MINDDY_RECOMMENDED_MODELS_URL` delas para esse endereço. O arquivo é público: ele só nomeia modelos e como são servidos.
