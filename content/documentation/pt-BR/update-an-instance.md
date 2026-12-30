---
{
  "id": "update-an-instance",
  "locale": "pt-BR",
  "title": "Atualizações da instância",
  "shareHighlights": [
    {
      "text": "Atualizações",
      "tone": "sage",
      "icon": "cycle"
    }
  ],
  "summary": "Atualize uma instância auto-hospedada do minddy uma versão publicada por vez: faça o backup, aplique as migrações e verifique a recuperação antes de reabrir o serviço.",
  "topic": "Operar uma instância",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H13"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 24,
  "sourceRevision": 24,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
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
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "docs/self-hosting-distribution.md",
      "deploy/self-hosted/install.sh",
      "deploy/self-hosted/minddyctl",
      "scripts/self-hosting-ops.mjs",
      "components/admin/admin-instance-status.tsx"
    ]
  },
  "review": {
    "revision": 24,
    "fact": "agent:claude-code (0.60.2 release review: translated from English revision 24; see the English fact for sources); agent:claude-code (0.60.1 release review: translated from English revision 23; see the English fact for sources); agent:claude-code (MIN-1242: translated from English revision 22; see the English fact for sources); agent:claude-code (MIN-1264: translated from English revision 21; see the English fact for sources); agent:claude-code (MIN-1247: translated from English revision 20; see the English fact for sources); agent:claude-code (MIN-654: the first official release with the Storage signed-URL fix and the last ones with PostgreSQL 17.6 read in the upstream self-hosted/v0.8.7 Compose file and changelog; that release run on the preview server; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-654: the full profile's ES256 session signing keys, the ensureSigningKeys step and their addition by minddyctl up and update checked against deploy/self-hosted/compose.full.yml, scripts/self-hosting-install.mjs and scripts/self-hosting-ops.mjs with their unit tests; a full-profile instance installed without keys on a disposable server, then given its keys through minddy-ops render-env: sessions opened before kept working, new ES256 sessions accepted by the application, PostgREST and Realtime, forged tokens refused; the renewal after a rollback read in lib/session-revocation.ts, not exercised; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1222: the full profile's on-demand services (Studio and postgres-meta in profile studio; Supavisor, imgproxy and Edge Functions in profile supabase-unused), the removed Edge Functions bundle step and the rm line checked against deploy/self-hosted/compose.full.yml and deploy/self-hosted/minddyctl with docker compose config and the minddyctl stub tests; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1191: GHSA-96wh-5j83-x95c and GHSA-3m3f-pjv4-x2fp ranges read on the GitHub advisories, storage-api v1.89.12 in self-hosted/v0.8.4 and v1.98.7 in self-hosted/v0.8.6 read in the upstream Compose files, the single-tenant JWT_JWKS fallback read in the storage-api v1.89.12 source, the JWT_JWKS merge checked with docker compose config against the overlay; check command not run on a self-hosted instance; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-853: #minddyctl rewritten for minddyctl update, minddyctl rollback, the Updates section of the Instance tab and install.sh --update, with a pointer from #update-an-instance; checked against deploy/self-hosted/minddyctl, deploy/self-hosted/install.sh, scripts/self-hosting-ops.mjs, components/admin/admin-instance-status.tsx and messages/*.json with their unit tests and stub commands; no update run on a real server; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1145: backups of a minddyctl server now point to minddyctl backup, checked against deploy/self-hosted/minddyctl; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1144: minddyctl adopt and the installer's refusal to change an installed release checked against deploy/self-hosted/minddyctl, install.sh and scripts/self-hosting-ops.mjs with their tests, stub commands only; no server adopted; figure carried forward unchanged); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (MIN-891: GHSA-2p28-q2vx-mw6w ranges read on the GitHub advisory, storage-api v1.81.0 read in the pinned self-hosted/v0.8.3 Compose file, S3_PROTOCOL_ENABLED merge checked with docker compose config against the overlay; no operator rehearsal; no screenshot in scope); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-936: GHSA-fgvp-cqg6-q8h2 range and fix read on the GitHub advisory, storage-api v1.81.0 in self-hosted/v0.8.3 and v1.89.12 in self-hosted/v0.8.4 read in the upstream Compose files, token issuers checked in the installer, the overlays and the code that writes auth users; check commands not run on a self-hosted instance; no operator rehearsal; no screenshot in scope); agent:claude-code (MIN-986: CVE-2026-6460 fixed minors read in the PostgreSQL announcement, supabase/postgres:17.6.1.136 read in the self-hosted/v0.8.3 and v0.8.4 Compose files, 17.12.0.000 index digest and amd64/arm64 manifests read on Docker Hub; a 17.6.1.136 data volume restarted on 17.12.0.000 on a local Docker host, data kept and supabase_vault updated with the documented command; full profile not reinstalled; no operator rehearsal; no screenshot in scope); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta; correction applied: v0.40.0 named as the release that pins self-hosted/v0.8.4 and PostgreSQL 17.12, checked against deploy/self-hosted/compatibility.json and compose.full.yml; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); corrections applied, listed under MIN-1242; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR 0.60.2 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR 0.60.1 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1242 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1264 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1247 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-654 changed sentences translated from en; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (pt-BR MIN-654 changed passages translated from en; self-reviewed against the locale glossary and the informal register; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1222 changed passage; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1191 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-853 passages with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1145 changed passage translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1144 section translated from en revision 13, reviewed against docs/localization-and-copy.md; agent review, not human acceptance); agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-788 changed passages; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-891 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-936 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-986 changed passage; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-970 changed passage; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "backups-and-restoration"
  ],
  "aliases": [],
  "tags": [
    "Atualizar preservando a recuperação"
  ],
  "figures": [
    {
      "id": "update-an-instance-flow",
      "kind": "diagram",
      "src": "/documentation/pt-BR/update-an-instance-flow.svg",
      "alt": "Diagrama: Parar escritas e tarefas. Selar backup completo anterior. Migrações alvo, depois aplicação. Verificar recuperação e reabrir.",
      "caption": "Siga as etapas nesta ordem. Parar escritas e tarefas. Selar backup completo anterior. Migrações alvo, depois aplicação. Verificar recuperação e reabrir.",
      "revision": 24,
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
            "title": "Parar escritas e tarefas"
          },
          {
            "title": "Selar backup completo anterior"
          },
          {
            "title": "Migrações alvo, depois aplicação"
          },
          {
            "title": "Verificar recuperação e reabrir"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "update-an-instance-flow"
  ]
}
---

## Atualizar preservando a recuperação {#update-an-instance}

Em um servidor instalado com `minddyctl`, use [`minddyctl update`](#minddyctl) no lugar das etapas abaixo. Atualize uma versão publicada por vez. Leia notas da versão, migrações e matriz de compatibilidade. Não combine a atualização do minddy com uma versão principal nova do PostgreSQL nem com a troca de imagens avulsas do Supabase. Quando a linha de destino fixa uma nova versão oficial do Supabase, [mova a cópia do Supabase](#supabase-release) na mesma interrupção. Verifique código, assets e digest do destino e prepare um diretório separado com dependências fixadas. Avise sobre a janela de manutenção e o prazo para cancelar a intervenção. Confirme um backup externo utilizável e um teste recente de restauração. Mantenha a aplicação e o ambiente atuais prontos para recuperação.

Algumas migrações excluem definitivamente dados de recursos desativados. A atualização de v0.11.0 para v0.20.0 remove os registros de domínios personalizados, as execuções e conversas do agente de código com histórico e conexões, e as visualizações salvas da paleta de comandos (favoritos pessoais; as visualizações de quadro permanecem). Depois dessas migrações, somente o backup completo anterior à atualização pode recuperá-los.

![Diagrama: Parar escritas e tarefas. Selar backup completo anterior. Migrações alvo, depois aplicação. Verificar recuperação e reabrir.](/documentation/pt-BR/update-an-instance-flow.svg)

## Atualizar o perfil full {#full}

Use o contexto Compose full do artigo sobre backup a frio. Pare entradas públicas, gravações, workers e agendador, depois crie uma cópia selada completa. Copie o ambiente com permissões `0600` para `TARGET_ENV_FILE` e altere apenas `MINDDY_RELEASE`, `MINDDY_IMAGE`, `MINDDY_DEPLOY_DIR` e `MINDDY_ENV_FILE` conforme as identidades verificadas do destino. Preserve URLs, credenciais, chaves e escolhas de recursos. Exclua `AGENT_EXECUTION_BACKEND`, `AGENT_RUNNER_URL`, `AGENT_RUNNER_SECRET`, `AGENT_CONTROL_ORIGIN` e as variáveis do Vercel Sandbox `VERCEL_TOKEN`, `VERCEL_TEAM_ID` e `VERCEL_PROJECT_ID` se uma release anterior os deixou: a aplicação não os lê mais, e `--remove-orphans` remove o container desativado `agent-runner`. A sequência inicia o backend, aplica migrações e verifica a aplicação enquanto Caddy e agendador continuam parados. O perfil full não inicia mais Studio, postgres-meta, Supavisor, imgproxy nem Edge Functions, que o minddy não usa; a linha `rm` após o último `compose up` remove os containers deixados por uma versão anterior. Em um servidor `minddyctl`, `sudo minddyctl studio` abre o Studio quando você precisar.

Na atualização de v0.10.30 para v0.11.0, a versão de destino introduz `MINDDY_DATA_ROOT_KEY`. Adicione a chave somente se a configuração existente não tiver uma raiz e preserve todos os segredos já usados para criptografar credenciais. O comando abaixo grava uma nova raiz de 32 bytes diretamente no arquivo de destino protegido, sem exibi-la, e recusa a substituição de um valor salvo inválido. Quando a origem é v0.11.0 ou posterior, a raiz normalmente já existe e o comando apenas a verifica. A raiz, por si só, não ativa a criptografia de conteúdo: um ambiente sem `MINDDY_CONTENT_ENCRYPTION_ENABLED=true` a mantém desativada.

As versões posteriores à v0.50.0 assinam as sessões do perfil full com um par de chaves ES256 próprio da instância, então a aplicação verifica cada sessão por conta própria em vez de consultar o Auth a cada requisição. A chave privada, em `JWT_KEYS`, chega só ao Auth; a chave pública, em `JWT_JWKS`, vai para o PostgREST e o Realtime. A etapa `ensureSigningKeys` abaixo adiciona as duas ao arquivo de destino quando ele não tem nenhuma e nunca substitui chaves já definidas. As sessões abertas antes da atualização continuam válidas, e o Storage continua verificando as URLs assinadas só com o segredo JWT.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_ENV_FILE=/etc/minddy/target.env
install -m 0600 "$MINDDY_ENV_FILE" "$TARGET_ENV_FILE"
compose up -d --wait db database-access api-gw auth rest storage
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
node --input-type=module <<'NODE'
import {readFileSync, writeFileSync, chmodSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {parseEnvironment} from './scripts/self-hosting-install.mjs';
const file = process.env.TARGET_ENV_FILE;
const text = readFileSync(file, 'utf8');
const values = parseEnvironment(text);
if (Object.hasOwn(values, 'MINDDY_DATA_ROOT_KEY')) {
  if (!/^[a-f0-9]{64}$/i.test(values.MINDDY_DATA_ROOT_KEY)) {
    throw new Error('Recover the valid existing root key; do not replace it.');
  }
} else {
  writeFileSync(file, text + '\nMINDDY_DATA_ROOT_KEY=' + randomBytes(32).toString('hex') + '\n', {mode: 0o600});
  chmodSync(file, 0o600);
}
NODE
node --input-type=module -e '
  import {ensureSigningKeys} from "./scripts/self-hosting-install.mjs";
  ensureSigningKeys(process.env.TARGET_ENV_FILE);
'
SUPABASE_DB_URL="$(node --input-type=module -e '
  import {readFileSync} from "node:fs";
  import {parseEnvironment,fullBootstrapDatabaseUrl} from "./scripts/self-hosting-install.mjs";
  console.log(fullBootstrapDatabaseUrl(parseEnvironment(readFileSync(process.env.TARGET_ENV_FILE,"utf8"))));
')"
node -- scripts/bootstrap-supabase.mjs --db-url "$SUPABASE_DB_URL" \
  --env-file "$TARGET_ENV_FILE" --existing-env --supabase-url http://127.0.0.1:8001 --enable scheduler
unset SUPABASE_DB_URL
export CURRENT_RELEASE_DIR="$TARGET_RELEASE_DIR"
export MINDDY_ENV_FILE="$TARGET_ENV_FILE"
compose pull minddy
compose up -d --wait --remove-orphans minddy
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --skip-network --maintenance
compose up -d --wait
compose --profile studio --profile supabase-unused rm --stop --force \
  studio meta supavisor imgproxy functions
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

## Passar para uma nova versão fixada do Supabase {#supabase-release}

A v0.20.1 fixa o Supabase oficial `self-hosted/v0.8.3` no lugar de `self-hosted/v0.7.2`, o que corrige os avisos de segurança do Storage e do Realtime de outubro de 2026. A v0.40.0 fixa `self-hosted/v0.8.4` no lugar de `self-hosted/v0.8.3`; execute a mesma sequência ao atualizar a partir da v0.30.1. A v0.60.0 fixa `self-hosted/v0.8.7` no lugar de `self-hosted/v0.8.4`, o que traz as correções do Storage e do Auth descritas abaixo; execute a mesma sequência ao atualizar a partir da v0.50.0 ou de uma versão anterior. Quando a linha de destino fixa outra versão do Supabase, execute os comandos abaixo no perfil full, depois do backup selado e antes da sequência de atualização acima. Nunca faça checkout do novo commit no diretório do Supabase existente, que contém os arquivos do banco de dados e do Storage. Baixe-o em um diretório novo com as ferramentas de destino e depois mova os dados com todos os serviços parados. A partir de `self-hosted/v0.8.3`, o Envoy substitui o Kong e o serviço de gateway se chama `api-gw`; por isso a sequência remove o contêiner parado `supabase-kong`. O ambiente protegido não precisa de nenhuma variável nova.

```bash
export TARGET_RELEASE_DIR=/srv/minddy/releases/vX.Y.NEXT
export TARGET_SUPABASE_DIR=/srv/minddy/supabase-vX.Y.NEXT
cd "$TARGET_RELEASE_DIR"
pnpm install --frozen-lockfile
node scripts/fetch-official-supabase.mjs --destination "$TARGET_SUPABASE_DIR"
compose stop
SOURCE_VOLUMES="$SUPABASE_DIR/docker/volumes"
TARGET_VOLUMES="$TARGET_SUPABASE_DIR/docker/volumes"
test ! -e "$TARGET_VOLUMES/db/data"
sudo mv "$SOURCE_VOLUMES/db/data" "$TARGET_VOLUMES/db/data"
if [ -d "$SOURCE_VOLUMES/storage" ]; then
  sudo find "$SOURCE_VOLUMES/storage" -mindepth 1 -maxdepth 1 ! -name .gitkeep \
    -exec mv -t "$TARGET_VOLUMES/storage" {} +
fi
if [ -d "$SOURCE_VOLUMES/snippets" ]; then
  sudo mv "$SOURCE_VOLUMES/snippets" "$TARGET_VOLUMES/snippets"
fi
docker rm supabase-kong 2>/dev/null || true
export SUPABASE_DIR="$TARGET_SUPABASE_DIR"
export CURRENT_RELEASE_DIR="$TARGET_RELEASE_DIR"
```

Em seguida, execute a sequência de atualização do perfil full. Mantenha o diretório anterior do Supabase até a instância reaberta passar nas verificações. Para reverter, restaure o backup selado com a versão anterior e o commit do Supabase salvo.

As versões oficiais do Supabase até `self-hosted/v0.8.3` inclusive trazem uma versão do Storage afetada pelo GHSA-2p28-q2vx-mw6w: uma requisição S3 assinada interceptada pode ser reenviada depois de expirar. O minddy não usa o endpoint S3 do Storage, então as versões posteriores à v0.20.1 o desativam no perfil full e recusam `/storage/v1/s3` no Caddy. Na v0.20.1 ou anterior, adicione este bloco ao `compose.full.yml` do diretório da release atual e execute `compose up -d --wait storage`. Se você usa seu próprio Supabase no perfil managed, atualize o Storage para a 1.84.14 ou posterior, ou defina nele `S3_PROTOCOL_ENABLED=false`. Um projeto do Supabase Cloud recebe a correção do Supabase.

```yaml
services:
  storage:
    environment:
      S3_PROTOCOL_ENABLED: "false"
```

A versão do Storage em `self-hosted/v0.8.3` também é afetada pelo GHSA-fgvp-cqg6-q8h2: uma requisição com um token assinado de forma válida com `role: "none"` contorna a segurança em nível de linha das tabelas do Storage. Só um emissor de tokens em que a instância confia pode assinar um token assim, e os perfis de referência não têm nenhum: o minddy assina apenas as chaves `anon` e `service_role`, e o Auth assina o papel salvo para cada usuário, que o minddy nunca altera. A v0.40.0 leva o perfil full para `self-hosted/v0.8.4`, que traz o Storage corrigido; não atualize a imagem do Storage sozinha. Na v0.30.1 ou anterior, confira se o serviço `auth` não define nenhuma variável `GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_*` e se todo usuário tem o papel `authenticated`. Se houver um hook ativo, remova-o ou faça-o emitir um papel de banco existente; os tokens que ele já assinou continuam válidos até `JWT_EXPIRY` passar. Se você usa seu próprio Supabase no perfil managed, atualize o Storage para a 1.89.9 ou posterior. Um projeto do Supabase Cloud recebe a correção do Supabase.

```bash
compose exec auth env | grep GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN || echo "no access-token hook"
compose exec db psql -U postgres -Atc "select coalesce(role, '<null>'), count(*) from auth.users group by 1"
```

O Storage anterior à 1.105.1 aceita uma URL assinada com qualquer chave do conjunto de chaves em que confia (GHSA-96wh-5j83-x95c). A primeira versão oficial do Supabase com a correção é a `self-hosted/v0.8.7`. Só quem tem a parte privada de uma dessas chaves pode forjar uma URL assim. Os perfis de referência não dão nenhum conjunto de chaves ao Storage: ele verifica as URLs assinadas só com o segredo JWT, e quem tem esse segredo já controla a instância. As versões posteriores à v0.50.0 fixam um conjunto vazio em `storage` no perfil full, para que uma chave adicionada depois para outro serviço não chegue ao Storage. Na v0.50.0 ou anterior, o comando abaixo deve mostrar `no key set` ou `{"keys":[]}`; caso contrário, adicione o bloco abaixo ao `compose.full.yml` do diretório da release atual e execute `compose up -d --wait storage`. O Storage até a 1.89.9 inclusive também permite que uma URL de upload S3 pré-assinada copie qualquer objeto (GHSA-3m3f-pjv4-x2fp); `self-hosted/v0.8.4` traz o Storage 1.89.12 e o perfil full desativa o protocolo S3. Se você usa seu próprio Supabase no perfil managed, atualize o Storage para a 1.105.1 ou posterior, que corrige os dois. Um projeto do Supabase Cloud recebe as correções do Supabase.

```bash
compose exec storage printenv JWT_JWKS || echo "no key set"
```

```yaml
services:
  storage:
    environment:
      JWT_JWKS: '{"keys":[]}'
```

O Auth anterior à 2.200.0 aceita os tokens do seu próprio servidor OAuth 2.1 em endpoints reservados à sessão do usuário (GHSA-3vm6-7667-4q5h). Um aplicativo autorizado pelo usuário podia, assim, alterar os dados da conta dele e, em algumas configurações, a senha. A primeira versão oficial do Supabase com a correção é a `self-hosted/v0.8.7`. Uma instância só fica exposta se esse servidor OAuth estiver ativado. Ele vem desativado por padrão, e o minddy não o usa: os agentes conectados por MCP passam pelo servidor OAuth do aplicativo. As versões posteriores à v0.50.0 o mantêm desativado no perfil full e na instância local. Na v0.50.0 ou anterior, no perfil full, o comando abaixo deve mostrar `false` ou `not set`; caso contrário, adicione o bloco abaixo ao `compose.full.yml` do diretório da release atual e execute `compose up -d --wait auth`. Os tokens já emitidos continuam válidos até que `JWT_EXPIRY` tenha decorrido. Se você usa seu próprio Supabase no perfil managed, atualize o Auth para a 2.200.0 ou posterior, ou mantenha o servidor OAuth dele desativado. Um projeto do Supabase Cloud recebe a correção do Supabase.

```bash
compose exec auth printenv GOTRUE_OAUTH_SERVER_ENABLED || echo "not set"
```

```yaml
services:
  auth:
    environment:
      GOTRUE_OAUTH_SERVER_ENABLED: "false"
```

O Auth anterior à 2.199.0 pode entregar uma conta que tem um endereço de e-mail e um número de telefone quando só um dos dois está confirmado (GHSA-r7g6-jjgr-mh3q): um cadastro com o que não está abre a conta sem a senha dela. A primeira versão oficial do Supabase com a correção é a `self-hosted/v0.8.6`. O minddy nunca cria uma conta assim. A API de administração do Auth, o Studio, uma consulta SQL ou a vinculação manual de contas podem criar. A vinculação manual vem desativada por padrão, e as versões posteriores à v0.50.0 a mantêm desativada no perfil full e na instância local. No perfil full, execute os comandos abaixo. Na v0.50.0 ou anterior, o primeiro deve mostrar `false` ou `not set`; caso contrário, adicione essa variável com o valor `"false"` ao `compose.full.yml`, ao lado de `GOTRUE_OAUTH_SERVER_ENABLED` como acima, e execute `compose up -d --wait auth`. Enquanto o Auth for anterior à 2.199.0, o segundo deve mostrar `0`; caso contrário, verifique com o titular de cada conta o endereço ou número não confirmado e depois confirme ou remova esse endereço ou número. Se você usa seu próprio Supabase no perfil managed, atualize o Auth para a 2.199.0 ou posterior. Um projeto do Supabase Cloud já tem a correção.

```bash
compose exec auth printenv GOTRUE_SECURITY_MANUAL_LINKING_ENABLED || echo "not set"
compose exec db psql -U postgres -Atc "select count(*) from auth.users where email <> '' and phone <> '' and (email_confirmed_at is null) <> (phone_confirmed_at is null)"
```

As versões oficiais do Supabase até `self-hosted/v0.8.7`, inclusive, trazem o PostgreSQL 17.6, afetado pelo CVE-2026-6460: um papel do banco de dados que pode criar objetos consegue executar código no servidor do banco. A partir da v0.40.0, as versões fixam a imagem corrigida `supabase/postgres:17.12.0.000` em `db` no perfil full. Ela continua no PostgreSQL 17, então os dados existentes iniciam como estão, sem conversão. Na v0.30.1 ou anterior, faça um backup selado, adicione a linha `image` abaixo sob `db` no `compose.full.yml` do seu diretório de release atual e rode `compose up -d --wait`.

```yaml
services:
  db:
    image: supabase/postgres:17.12.0.000@sha256:8630950b489ecc70563300180287a98c192a4a48f5ae00b4febdaeea1abe85de
```

```bash
compose exec db psql -U postgres -Atc "show server_version"
compose exec db psql -U postgres -Atc "select e.extname from pg_extension e join pg_available_extensions a on a.name = e.extname where a.default_version <> e.extversion"
compose exec db psql -U postgres -Atc "alter extension supabase_vault update"
```

O primeiro comando precisa mostrar 17.12 ou posterior. O segundo lista as extensões a atualizar; vindo da 17.6, ele lista `supabase_vault`, que o terceiro comando atualiza. Se você roda seu próprio Supabase para o perfil managed, leve o PostgreSQL para 17.12 ou posterior (15.20 no PostgreSQL 15). Um projeto do Supabase Cloud é atualizado pelo painel assim que o Supabase oferecer a 17.12.

## Distinguir managed e código-fonte {#managed-source}

Para managed OCI, siga a mesma sequência de ambiente e imagem usando backup e migrações do banco e Storage gerenciados pelo provedor, sem iniciar serviços locais de banco. A partir do código, compile a tag escolhida, bloqueie APIs, salve um backup lógico ou do provedor, aplique o bootstrap do destino e inicie o servidor atrás da manutenção. Não substitua OCI por um servidor de código para validar seu funcionamento. Só use código antigo sobre esquema novo quando a versão garantir explicitamente a compatibilidade.


Os comandos Compose locais do procedimento de código abaixo servem apenas para backend controlado pelo operador. Com Supabase gerenciado, substitua parada, início e acesso às migrações do backend por operações suportadas pelo provedor. Preserve o ambiente minddy protegido e o backup completo do provedor e depois inicie a aplicação de destino verificada.


Para o procedimento de código, defina `MINDDY_REPO` como o repositório versionado, `SUPABASE_COMPOSE_DIR` como o backend controlado descrito no [contexto de backup lógico](/pt-br/documentacao/backups-and-restoration#outage), `TO_TAG` como a próxima tag realmente publicada e verificada, e `TARGET_RELEASE_DIR` como seu checkout separado já compilado. Forneça as variáveis correspondentes de banco e API pública em privado. Após bootstrap e verificação, inicie o destino com `pnpm start` ou seu supervisor existente atrás da manutenção; reabra apenas após as verificações abaixo.

```bash
test "$(git -C "$TARGET_RELEASE_DIR" rev-parse HEAD)" = \
  "$(git -C "$MINDDY_REPO" rev-parse "${TO_TAG}^{commit}")"
test -d "$TARGET_RELEASE_DIR/.next"
cd "$SUPABASE_COMPOSE_DIR"
docker compose up -d storage imgproxy
cd "$TARGET_RELEASE_DIR"
pnpm bootstrap:supabase -- --db-url "$SUPABASE_DB_URL" --env-file .env.local
pnpm verify:supabase --db-url "$SUPABASE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
curl --fail --silent --show-error "$MINDDY_PUBLIC_SUPABASE_URL/auth/v1/health"
```

## Servidores gerenciados pelo minddyctl {#minddyctl}

Um servidor instalado com [um único comando](/pt-br/documentacao/installation#one-command) mantém a configuração em `/etc/minddy` e a release em `/opt/minddy/current`. Ele é atualizado com um botão ou um comando; os procedimentos acima valem para instâncias que o `minddyctl` não gerencia.

No [console de administração](/pt-br/documentacao/instance-administration#instance-health), a aba **Instância** tem uma seção **Atualizações**. Quando sai uma release, ela mostra **Atualização disponível** com um link para as notas da versão. **Atualizar** pede uma confirmação e seu código de autenticação em dois fatores; depois, o agente do servidor executa a atualização: a seção mostra cada etapa, e a página volta assim que a nova versão responde. **Última atualização** mostra em seguida como ela terminou. No servidor, a mesma atualização é um só comando; `--check` só diz qual release vem a seguir:

```bash
sudo minddyctl update --check
sudo minddyctl update
```

O `minddyctl update` baixa a release e verifica a assinatura como o instalador faz, depois confere a passagem na tabela de compatibilidade da release. Ele faz o backup do servidor com [`minddyctl backup`](/pt-br/documentacao/backups-and-restoration#minddyctl), grava as novas referências de imagem em `/etc/minddy/minddy.env`, baixa as imagens, aplica as migrações e inicia a nova versão. No fim, confere que a aplicação responde com essa versão.

As releases são instaladas uma por vez: o `update` passa para a release seguinte à instalada, nunca além dela. Execute-o de novo para cada release até a mais recente. `--to` nomeia explicitamente a release seguinte e recusa qualquer outra. Quando a release seguinte move os arquivos oficiais do Supabase do perfil completo, o `update` para antes de mudar qualquer coisa; as notas dessa release dão as etapas.

Se uma etapa falha antes de a nova release estar no lugar, nada mudou e a versão instalada continua rodando. Se a nova versão não inicia ou não responde, o `minddyctl` põe de volta os arquivos e a configuração da release anterior e a inicia de novo, com os mesmos dados: as migrações de cada release continuam compatíveis com a release anterior. Para voltar à mão depois de uma atualização que deu certo, execute `sudo minddyctl rollback`. Se a release anterior também não funcionar com os dados, restaure o backup feito antes da atualização com [`minddyctl restore`](/pt-br/documentacao/backups-and-restoration#minddyctl-restore).

No perfil full, `minddyctl up` e `minddyctl update` também adicionam as [chaves de assinatura das sessões](#full) a `/etc/minddy/minddy.env` quando ele não tem nenhuma. Um rollback restaura a configuração salva antes da atualização, sem essas chaves: cada navegador renova então sua sessão uma vez, sem novo login.

Em um servidor cujo `minddyctl` ainda não tem o comando `update`, execute o instalador com `--update`. Ele verifica e coloca a release mais recente, ou a que `MINDDY_VERSION` indica, e então executa o `minddyctl update` dessa release:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- --update
```

Instalar de novo sem `--update` nunca muda a release de um servidor instalado. O mesmo comando conclui uma instalação da v0.60.0, cujo instalador para antes da frase secreta dos backups, do backup diário e do agente do servidor: ele leva o servidor para a release mais recente e os configura.

Uma instância instalada a partir do código-fonte pode passar a ser gerenciada pelo `minddyctl` sem reinstalação. O ambiente protegido dela precisa ser `/etc/minddy/minddy.env` (permissões `0600`); se ele estiver em outro lugar, mova-o para lá antes. Execute o instalador com `--adopt`: ele verifica os arquivos da release, coloca-os no lugar e depois adota a instância em vez de fazer as perguntas de instalação. A aplicação mantém a versão que `MINDDY_IMAGE` fixa no ambiente. No perfil full, `--supabase-dir` indica o diretório oficial do Supabase que contém `docker/volumes`. Depois, reinicie a stack a partir dos arquivos da release e verifique-a:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo sh -s -- \
  --adopt --mode full --supabase-dir /srv/minddy/supabase
sudo minddyctl up
sudo minddyctl doctor
```

O projeto Compose mantém o nome, então `up` recria os mesmos containers e preserva os dados deles. `adopt` verifica as variáveis obrigatórias, grava `minddy.env.app` e `minddyctl.conf` e não altera mais nada. A partir daí, o Compose lê os arquivos desta release em `/opt/minddy/current`.

No perfil full, o Auth assina as sessões com uma chave própria da instância. As versões posteriores à v0.60.2 permitem substituí-la; faça isso uma vez por ano. A API para por cerca de um segundo, as atualizações ao vivo por alguns segundos a mais, e ninguém é desconectado:

```bash
sudo minddyctl signing-key rotate
# Uma hora depois, quando os tokens de acesso da chave anterior tiverem expirado:
sudo minddyctl signing-key retire
```

`rotate` assina as novas sessões com uma nova chave e ainda aceita as da anterior; `retire` encerra isso. Nenhum dos dois substitui `JWT_SECRET`: se `/etc/minddy/minddy.env` ou um backup descriptografado vazou, eles não bastam.

## Verificar o resultado {#verify}

Execute doctor em manutenção antes de reabrir entradas e jobs, e execute normalmente depois da reabertura. Entre, confira identificadores preservados, crie ou altere dados de demonstração e transfira um anexo conferindo seu SHA-256. Teste Realtime e um job inofensivo; uma chave revogada deve continuar falhando. Registre digest e histórico de migrações. Se a verificação falhar, mantenha a stack parada. Um rollback incompatível restaura o conjunto completo anterior em um destino vazio. Migrações inversas não são geradas.
