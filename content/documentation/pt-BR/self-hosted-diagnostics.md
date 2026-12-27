---
{
  "id": "self-hosted-diagnostics",
  "locale": "pt-BR",
  "title": "Diagnóstico da instância",
  "shareHighlights": [
    {
      "text": "Diagnóstico",
      "tone": "peach",
      "icon": "tool"
    }
  ],
  "summary": "Diagnostique uma instância auto-hospedada do minddy: execute o doctor, somente leitura, a partir da versão instalada e associe cada sintoma a uma verificação segura.",
  "topic": "Operar uma instância",
  "type": "troubleshooting",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H15"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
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
    "revision": 13,
    "fact": "agent:claude-code (MIN-1294: new #alerts section, checked against lib/instance-alerts.ts, lib/server/instance-ops/alerts.ts and lib/server/instance-ops/alert-messages.ts; covered by unit tests on a simulated clock; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1178 lot: translated from English revision 12; see the English fact for sources); agent:claude-code (MIN-1143: doctor Docker data root, instance overrides and scheduler log lines, checked against scripts/self-hosting-doctor.mjs and deploy/self-hosted/scheduler.mjs; no screenshot in scope; no operator rehearsal); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (0.30.0 release review MIN-794: source audit against v0.20.0..HEAD; corrected the recovery section: the doctor reads only the environment file (scripts/self-hosting-doctor.mjs diagnose and disabledCapabilities) while Instance tab overrides win over it (lib/server/instance-variables.ts, MIN-847); no browser walkthrough or operator rehearsal; figures not reviewed in this pass); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-857: doctor two-factor and local owner admin findings, checked against scripts/self-hosting-doctor.mjs and lib/local-owner-admin.ts; doctor not run against a live installation; no figure in scope); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1294 passages with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1178 passages with catalog UI labels, in the locale's informal register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1143 passages; self-reviewed against the catalog labels; agent review, not human acceptance); agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR corrected passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-857 doctor passage, in the locale's register and glossary; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-27"
  },
  "related": [
    "instance-configuration",
    "authentication-and-email",
    "storage-and-attachments"
  ],
  "aliases": [],
  "tags": [
    "Diagnosticar uma instalação self-hosted"
  ],
  "figures": [],
  "requiredFigures": []
}
---

## Diagnosticar uma instalação self-hosted {#self-hosted-diagnostics}

Execute o doctor em modo somente leitura a partir da versão instalada com seu ambiente protegido. Para `--mode full`, forneça o Compose upstream; para managed, forneça a conexão do provedor. O doctor verifica compatibilidade, configuração, containers, DNS, TLS, aplicação, disco (diretório de implantação e diretório de dados do Docker) e agendador. As verificações de banco, migrações e Storage exigem uma conexão. O relatório oculta segredos, mas você ainda precisa revisá-lo antes de compartilhar. A saúde dos serviços não comprova entrega de email, decifragem ou recuperação de arquivos.

```bash
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --json
```

## Receber um aviso quando há um problema {#alerts}

O minddy monitora o próprio servidor e avisa todos os administradores quando algo dá errado, e de novo quando tudo volta ao normal: uma notificação na caixa de entrada, com o alerta push dela, e um e-mail quando a instância [envia e-mails](/pt-br/documentacao/instance-configuration#optional-providers). Cada problema envia um único alerta, não importa quanto dure.

| Alerta | Enviado quando |
| --- | --- |
| Disco | Menos de 10% do disco está livre. |
| Memória | Menos de 10% da memória está disponível por cerca de dez minutos. |
| Serviço | Nenhum contêiner de um serviço funciona há cerca de cinco minutos. Uma atualização em andamento não conta. |
| Backup diário | O último backup falhou ou tem mais de 30 horas. |
| Mudanças desde o backup | Com os [backups contínuos](/pt-br/documentacao/backups-and-restoration), uma mudança aguarda o envio há mais de dez minutos. |
| Tarefas agendadas | Nenhuma execução é informada há 15 minutos. |
| Agente do servidor | O agente não responde há cinco minutos. |

O minddy verifica a cada cinco minutos, então um alerta, ou a volta ao normal, pode levar até dez minutos a mais. Sem o agente do servidor, só as tarefas agendadas são monitoradas. Um serviço que você parou de propósito também envia um alerta.

Os alertas partem do próprio servidor. Se o servidor inteiro, a rede ou o banco de dados dele cair, nada é enviado: monitore o endereço da instância a partir de outra máquina se também quiser saber disso.

Os alertas vêm ativados. Para desativá-los para todos os administradores, abra a aba **Instância** do painel de administração e desative **Alertar os administradores** em **Alertas**. As categorias das configurações da conta não têm efeito sobre eles.

## Associar sintomas e verificações {#symptoms}

Se receber muitos 401 após restaurar, confira se JWT, chaves anon e service-role pertencem à mesma stack. Para uploads com falha ou 404, compare políticas, registros, bytes e chaves. Se faltarem relações, preserve o primeiro erro de migração e confira espaço, bloqueios e URL do banco; repita o bootstrap depois de corrigir a causa. Não marque manualmente como aplicadas as migrações que falharam. Para Realtime, confira publication, JWT, WebSocket e logs. Para cron inativo ou 401, verifique em privado agendador, origem e `CRON_SECRET`. `docker compose logs scheduler` mostra uma linha por chamada com a rota, o código HTTP e a duração, e o motivo quando uma chamada falha. Se a compatibilidade de versão falhar, compare `MINDDY_RELEASE` com uma linha de `deploy/self-hosted/compatibility.json` e `MINDDY_IMAGE` com essa linha ou com o digest imutável verificado. O instalador copia `MINDDY_RELEASE` do modelo de implantação.

## Preservar a recuperação {#recovery}

Corrija Docker, CLI ou valores API e repita o instalador idempotente preservando o ambiente existente. Depois de corrigir URLs de runtime, recrie a aplicação sem recompilar OCI. Não apague buckets preenchidos, dados ou chaves raiz para eliminar um aviso. Recursos opcionais desativados podem ser normais. O doctor lê só o arquivo de ambiente. Quando esse arquivo define `MINDDY_CONFIG_OVERRIDES=1`, um valor salvo na aba **Variáveis** do painel de administração substitui o do arquivo. O doctor então indica isso nos resultados que esse valor pode mudar e informa um `ADMIN_EMAILS` ausente como aviso, não como falha. Confira essa aba antes de mudar um serviço opcional no arquivo; veja [editar as variáveis da instância](/docs/instance-administration#instance-variables). Compartilhe versão, perfil, horários, códigos e logs sanitizados; exclua senhas, tokens, cabeçalhos `Authorization`, cookies, URLs privadas e conteúdo de usuários.

O doctor também verifica a autenticação de dois fatores, de que os administradores precisam antes de abrir o painel de administração. Ele falha quando `GOTRUE_MFA_TOTP_ENROLL_ENABLED` ou `GOTRUE_MFA_TOTP_VERIFY_ENABLED` vale `false` no arquivo de ambiente ou num arquivo Compose; remova essa configuração e reinicie o serviço de autenticação. Ele avisa quando o arquivo define `MINDDY_LOCAL_OWNER_ADMIN` numa instância cujo endereço do app não é local: esse valor só vale para a instância local do app para desktop, e o servidor o ignora em qualquer outro lugar; remova-o.



Se o primeiro download parar com um log longo de progresso e sem erro do registro de imagens, o instalador v0.11.0 pode ter excedido o buffer de saída do subprocesso. Os instaladores posteriores baixam em modo silencioso com um buffer maior e, se a saída ainda o exceder, param com uma instrução explícita. Em ambos os casos, execute `compose pull --quiet` no contexto Compose exato da instalação e depois repita o mesmo instalador com `--skip-pull` para usar as imagens locais, preservando o ambiente. Isso não corrige erros do registro nem assinaturas inválidas.

Se a compilação offline indicar uma versão `jose` diferente, pare. As ferramentas de v0.11.0 exigem 6.2.3, mas sua dependência direta fixada resolve 6.2.12; obtenha uma combinação corrigida de versão e ferramentas antes de aceitar essa instalação. Nas releases seguintes, a versão fixada corresponde à dependência fixada, então uma diferença indica que `pnpm install --frozen-lockfile` não terminou nesse checkout. Não afrouxe silenciosamente a verificação de identidade.


O runner OCI de v0.11.0 também não inicia: `agent-runner-storage.mjs` falta na imagem de execução, então a aplicação nunca fica saudável. As releases seguintes removem esse runner e suas sandboxes de código. Atualize para uma dessas releases em vez de montar arquivos do runner ou enfraquecer o isolamento dos containers.
