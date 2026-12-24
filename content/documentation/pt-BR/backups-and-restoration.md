---
{
  "id": "backups-and-restoration",
  "locale": "pt-BR",
  "title": "Backups e restauração",
  "shareHighlights": [
    {
      "text": "Backups",
      "tone": "sage",
      "icon": "database"
    }
  ],
  "summary": "Fazer o backup de um servidor minddyctl sem pará-lo e restaurá-lo no mesmo servidor ou em um novo, ou preservar à mão banco, Storage, configuração e chaves e restaurá-los em um destino vazio.",
  "topic": "Operar uma instância",
  "type": "guide",
  "audiences": [
    "operator"
  ],
  "workflows": [
    "H11",
    "H12",
    "H14"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 13,
  "sourceRevision": 13,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-24",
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
      "docs/self-hosting-operations.md",
      "docs/self-hosting-logical-operations.md",
      "content/knowledge/self-hosting-operations.md"
    ]
  },
  "review": {
    "revision": 13,
    "fact": "agent:claude-code (MIN-654: #minddyctl-continuous and #minddyctl-restore-moment, checked against deploy/self-hosted/minddyctl, compose.continuous.yml and continuous-backup.mjs; turned on, restored to a chosen moment, restored to the last change and restored from an archive on a disposable server; no screenshot in scope); agent:claude-code (MIN-1222: the restore sequence compiles the offline main function only for a release up to 0.50 and no longer starts imgproxy, checked against deploy/self-hosted/compose.full.yml and deploy/self-hosted/minddyctl; no operator rehearsal; no screenshot in scope; figure carried forward unchanged); agent:claude-code (MIN-1145: new minddyctl section checked against deploy/self-hosted/minddyctl, install.sh, scripts/self-hosting-ops.mjs and scripts/self-hosting-backup.mjs, their unit tests with stub commands and the CI integration test that backs up, restores and verifies against the Supabase CLI stack; no backup or restore run on a real server; no screenshot in scope); agent:claude-code (MIN-1143: example MINDDY_ENV_FILE aligned on the installer default /etc/minddy/minddy.env from scripts/self-hosting-install.mjs; command change only; no screenshot in scope); agent:/root/min747 (0.20.0 release review: source audit against the v0.11.0..main delta, verified corrections applied; no screenshot in scope; no browser walkthrough of the procedures or operator rehearsal; earlier evidence retained in git history); agent:claude-code (MIN-762 UI label and terminology correction: pt-BR labels aligned on the corrected catalog and the ticket term; no behavior change, no new captures); agent:claude-code (manual figures rebuilt on the Aurora demo, catalog review labels and informal register; figures recaptured on 2026-10-22 from a local candidate against the preview demo account and inspected; no form submitted); agent:claude-code (MIN-788: Supabase self-hosted/v0.8.3 pin, api-gw gateway name and the upstream release change checked against the pinned upstream files and overlay; full profile installed on v0.8.3 and a v0.7.2 instance moved with the documented sequence on a local Docker host, then sign-in, realtime and attachment SHA-256 verified; no screenshot in scope); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 0 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-654 #minddyctl-continuous and #minddyctl-restore-moment, translated from en in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1222 changed passage; self-reviewed against the locale glossary and register; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1145 new minddyctl section translated from en, reviewed against the glossary and the locale register; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1143 command path only; no prose changed; agent review, not human acceptance); agent:/root/min747 (pt-BR translation of the release corrections with catalog UI labels; equivalent meaning self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-762 terminology edit; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR manual figures rebuilt on the Aurora demo, catalog review labels and informal register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-788 changed passages; self-reviewed; agent review, not human acceptance)",
    "date": "2026-12-24"
  },
  "related": [
    "update-an-instance"
  ],
  "aliases": [
    "back-up-the-reference-instance",
    "self-hosting-operations",
    "logical-and-provider-backups",
    "restore-and-roll-back"
  ],
  "tags": [
    "Backup e restauração de um servidor instalado com minddyctl",
    "Criar backup a frio do perfil full em arquivos",
    "Criar backups lógicos ou gerenciados pelo provedor",
    "Restaurar um conjunto completo em um destino vazio",
    "Restaurar um conjunto completo em alvo vazio"
  ],
  "figures": [
    {
      "id": "restore-and-roll-back-flow",
      "kind": "diagram",
      "src": "/documentation/pt-BR/restore-and-roll-back-flow.svg",
      "alt": "Diagrama: Backup externo completo verificado. Alvo vazio isolado com versões iguais. Restaurar banco, bytes e chaves juntos. Verificar conta, conteúdo e arquivos antes de abrir.",
      "caption": "Siga as etapas nesta ordem. Backup externo completo verificado. Alvo vazio isolado com versões iguais. Restaurar banco, bytes e chaves juntos. Verificar conta, conteúdo e arquivos antes de abrir.",
      "revision": 13,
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
            "title": "Backup externo completo verificado"
          },
          {
            "title": "Alvo vazio isolado com versões iguais"
          },
          {
            "title": "Restaurar banco, bytes e chaves juntos"
          },
          {
            "title": "Verificar conta, conteúdo e arquivos antes de abrir"
          }
        ]
      }
    }
  ],
  "requiredFigures": [
    "restore-and-roll-back-flow"
  ]
}
---

Um backup recuperável inclui banco de dados, bytes do Storage, configuração e as chaves correspondentes. Escolha o procedimento físico do perfil full ou o procedimento lógico ou do provedor conforme sua instalação. A restauração exige um destino vazio e substitui seus dados; teste o conjunto completo antes de confiar na cópia.

## Backup e restauração de um servidor instalado com minddyctl {#minddyctl}

Um servidor instalado com [um único comando](/pt-br/documentacao/installation#one-command) faz o próprio backup toda noite, sem parar. Cada backup é um arquivo criptografado com o banco de dados, os arquivos do Storage, a configuração de `/etc/minddy` e as chaves que abrem os dados: `MINDDY_DATA_ROOT_KEY` e o segredo JWT. O banco é lido a partir de um único snapshot: sua equipe continua trabalhando durante o backup, e o arquivo corresponde a um único momento. Os procedimentos das seções seguintes continuam valendo para instâncias instaladas a partir do código-fonte, e como último recurso.

### Fazer um backup agora {#minddyctl-backup}

```bash
sudo minddyctl backup
```

O arquivo vai para `/var/lib/minddy/backups`. O nome traz a data e a release que o criou, por exemplo `minddy-20261212T033000Z-vX.Y.Z.minddy-backup`. Defina `MINDDY_BACKUP_DIR` em `/etc/minddy/backup.env` para gravá-lo em outro lugar. Antes de começar, o backup verifica o espaço livre e para se o disco não comportar cerca do dobro do banco mais os arquivos do Storage. Um backup que falha termina com código diferente de zero, mostra o motivo e o registra em `/var/lib/minddy/status/backup.json`. Os backups agendados também escrevem em `journalctl -u minddy-backup`.

No perfil managed, o arquivo contém só a configuração e as chaves. O banco de dados e os arquivos ficam no seu projeto Supabase: conte com os backups dele para isso.

### Guardar a frase secreta {#minddyctl-passphrase}

Os arquivos são criptografados com uma frase secreta (AES-256-GCM, com uma chave derivada por scrypt). O instalador pede uma, ou gera uma quando você aperta Enter, e a salva em `/etc/minddy/backup.passphrase` com modo `0600`. Guarde uma cópia fora do servidor, por exemplo em um gerenciador de senhas. Ninguém consegue ler um arquivo sem ela, e uma restauração em um servidor novo precisa dela. Para trocá-la:

```bash
sudo minddyctl backup passphrase
```

Os arquivos novos usam a nova frase secreta. Os anteriores mantêm a antiga: guarde-a até que eles expirem.

### Agendamento, retenção e cópia fora do servidor {#minddyctl-schedule}

A instalação ativa um backup diário às 03:30 com o timer do systemd `minddy-backup.timer`. Ele pode começar até 10 minutos depois e roda na inicialização seguinte se o servidor estava desligado nesse horário. Para mudar o horário, desativá-lo ou ver a próxima execução:

```bash
sudo minddyctl backup schedule --at 02:00
sudo minddyctl backup schedule --off
sudo minddyctl backup schedule --status
```

Em um host sem systemd, rode `minddyctl backup` pelo seu próprio agendador. Depois de cada backup, o minddy mantém o arquivo mais recente de cada um dos últimos 7 dias que têm um e de cada uma das últimas 4 semanas, e apaga os demais. Defina `MINDDY_BACKUP_KEEP_DAILY` e `MINDDY_BACKUP_KEEP_WEEKLY` em `/etc/minddy/backup.env` para manter mais ou menos.

Esses arquivos ficam no disco do servidor e se perdem com ele. Para copiar cada arquivo para um bucket compatível com S3, adicione o destino em `/etc/minddy/backup.env`:

```bash
MINDDY_BACKUP_S3_ENDPOINT=https://s3.example.com
MINDDY_BACKUP_S3_BUCKET=minddy-backups
MINDDY_BACKUP_S3_REGION=us-east-1
MINDDY_BACKUP_S3_PREFIX=minddy/
MINDDY_BACKUP_S3_ACCESS_KEY_ID=YOUR_ACCESS_KEY_ID
MINDDY_BACKUP_S3_SECRET_ACCESS_KEY=YOUR_SECRET_ACCESS_KEY
```

O endereço precisa usar `https://`. Se a cópia falhar, o backup falha. A retenção apaga só os arquivos do servidor: defina uma regra de expiração no bucket para as cópias.

### Enviar cada alteração para o bucket {#minddyctl-continuous}

No perfil completo, o minddy também pode enviar as alterações para o bucket ao longo do dia. Se o servidor for perdido, faltam ao banco no máximo cerca de 5 minutos de alterações em vez de um dia, e você pode levá-lo de volta a um momento escolhido. Defina os valores `MINDDY_BACKUP_S3_` acima e ative o envio:

```bash
sudo minddyctl backup continuous --on
sudo minddyctl backup continuous --status
sudo minddyctl backup continuous --off
```

`--on` baixa o WAL-G do GitHub, verifica se o bucket aceita um arquivo criptografado e reinicia o banco: o minddy não responde por cerca de 20 segundos. Depois, o servidor envia as alterações do banco pelo menos a cada 5 minutos, os arquivos novos do Storage a cada hora e uma cópia do banco toda noite. Tudo é criptografado antes de sair do servidor.

Rode `sudo minddyctl backup` logo depois de ativar e guarde esse arquivo e a frase secreta dele fora do servidor. O arquivo contém a chave que abre o conteúdo do bucket, e uma restauração em um servidor novo parte de um arquivo, então mantenha também o backup diário.

O minddy mantém pelo menos os últimos 21 dias e apaga o que é mais antigo. Para mudar isso, defina `MINDDY_BACKUP_CONTINUOUS_DAYS` em `/etc/minddy/backup.env`, de 7 a 365, e rode `sudo minddyctl up`. Se o bucket tiver uma regra de expiração, limite-a aos arquivos de backup, cujos nomes começam com `minddy/minddy-` com o prefixo acima. Uma regra que também cubra a pasta `continuous/` torna as restaurações impossíveis.

Enquanto o bucket não responde, as alterações esperam no disco do servidor: até 5 GB por dia em um servidor pouco ativo, mais em um muito usado. A aba **Instância** da Administração mostra **Atrasado** quando uma delas espera há mais de dez minutos.

### Verificar um arquivo {#minddyctl-verify}

```bash
sudo minddyctl backup verify /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

A verificação descriptografa o arquivo e confere o SHA-256 de cada item. Ela restaura o banco em um contêiner PostgreSQL descartável sem acesso à rede, compara as tabelas e o número de linhas com o arquivo e confere a última migração. Depois, abre uma amostra das chaves de dados armazenadas com a `MINDDY_DATA_ROOT_KEY` arquivada. A instância em execução não é tocada. O resultado vai para `/var/lib/minddy/status/verify.json`. Verifique um arquivo depois do primeiro backup agendado e depois de cada troca de frase secreta.

### Restaurar no mesmo servidor {#minddyctl-restore}

```bash
sudo minddyctl restore /var/lib/minddy/backups/minddy-20261212T033000Z-vX.Y.Z.minddy-backup
```

Digite `RESTORE` para confirmar, ou adicione `--yes` em um script. O minddy para durante a restauração, e as alterações feitas depois do backup se perdem. O comando verifica o arquivo antes de mudar qualquer coisa. Ele move o banco e os arquivos do Storage atuais para `/var/lib/minddy/supabase/docker/volumes/*.before-restore-<date>` e mantém a configuração atual como `/etc/minddy/minddy.env.before-restore-<date>`. Em seguida, inicia um banco novo, aplica as migrações até a última do arquivo, carrega todas as linhas em uma única transação e compara o número de linhas com o arquivo. Por fim, aplica as migrações mais recentes, devolve os arquivos do Storage e inicia o minddy. Apague as pastas `before-restore` depois de conferir a instância.

A restauração recusa um arquivo criado por uma release mais recente do minddy ou com outra versão do Supabase. Restaure-o com a release indicada no nome do arquivo e depois atualize.

### Voltar a um momento escolhido {#minddyctl-restore-moment}

Com os [backups contínuos](#minddyctl-continuous), informe uma data e uma hora com o fuso horário, `Z` para UTC ou um deslocamento como `+01:00`, ou `latest` para a última alteração:

```bash
sudo minddyctl restore --to 2026-12-24T14:30:00Z
sudo minddyctl restore --to latest
```

Todas as alterações feitas no banco depois desse momento se perdem. O minddy continua funcionando durante o download e para enquanto reaplica as alterações. Os arquivos do Storage apagados desde então voltam, e os adicionados desde então permanecem. O banco substituído fica separado em `/var/lib/minddy/supabase/docker/volumes/db/data.before-restore-<date>`: apague essa pasta depois de conferir a instância. Se as alterações não puderem ser reaplicadas, o banco atual volta.

Em um servidor novo com a mesma arquitetura de processador, restaure primeiro um arquivo, como descrito abaixo. No fim, o comando mostra o comando `minddyctl restore --to latest --from` que reaplica as alterações feitas depois desse arquivo.

Depois de uma restauração, os backups continuam em uma pasta nova dentro de `continuous/` no bucket. Apague você mesmo a pasta anterior quando não precisar mais voltar a um momento que ela cobre.

### Restaurar em um servidor novo {#minddyctl-new-server}

Use este procedimento quando o servidor for perdido ou para levar o minddy para outro servidor. Copie o arquivo de backup e o arquivo da frase secreta para o servidor novo, por exemplo em `/root`. Depois instale a release indicada no nome do backup com `--restore`, em vez de responder às perguntas da instalação:

```bash
curl -fsSL https://www.minddy.app/install.sh | sudo MINDDY_VERSION=vX.Y.Z sh -s -- --restore /root/minddy-20261212T033000Z-vX.Y.Z.minddy-backup --passphrase-file /root/backup.passphrase
```

O instalador verifica e posiciona a release como em uma instalação e depois restaura a configuração, o banco e os arquivos. A frase secreta passa a ser a deste servidor, e o backup diário é ativado. A configuração restaurada mantém o endereço da instância: aponte o nome DNS dela para o servidor novo, e o Caddy obtém o certificado assim que o nome resolver. Entre e baixe um anexo antes de abrir a instância para sua equipe.

## Criar backup a frio do perfil full em arquivos {#back-up-the-reference-instance}

Em um servidor instalado com minddyctl, use [`minddyctl backup`](#minddyctl-backup) no lugar deste; ali, o backup a frio fica como último recurso. Este procedimento Linux se aplica apenas ao perfil full com Storage em filesystem da distribuição oficial do Supabase fixada pela matriz. A restauração física exige a mesma arquitetura e a imagem exata do PostgreSQL. Para managed, S3 e instalações a partir do código, use o caminho lógico ou do provedor. Avise sobre a interrupção das gravações e pare também os workers externos. Escolha um destino cifrado, com espaço suficiente e fora dos dados ativos. Nunca execute `down --volumes` na origem. A cópia inclui banco, Auth, metadados e bytes do Storage, migrações, políticas, chaves Vault, configuração e identidades das versões.

### Definir o contexto Compose instalado {#context}

Substitua os caminhos e a versão do exemplo pelos da instância instalada. Defina `MODE=full` e inclua qualquer override de restauração em todos os comandos Compose. Usar apenas o Compose upstream omite o overlay e o ambiente do minddy. Não execute o arquivo de ambiente como código shell e não o imprima. A sequência abaixo para todos os serviços antes de copiar os arquivos do PostgreSQL.

```bash
set -euo pipefail
export MODE=full
export CURRENT_RELEASE_DIR=/srv/minddy/releases/vX.Y.Z
export SUPABASE_DIR=/srv/minddy/supabase
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
export BACKUP_ROOT=/mnt/backup/minddy
compose() {
  local files=()
  if [ "$MODE" = full ]; then
    files+=(-f "$SUPABASE_DIR/docker/docker-compose.yml")
  fi
  files+=(-f "$CURRENT_RELEASE_DIR/deploy/self-hosted/compose.$MODE.yml")
  if [ -n "${RESTORE_OVERRIDE:-}" ]; then
    files+=(-f "$RESTORE_OVERRIDE")
  fi
  docker compose --env-file "$MINDDY_ENV_FILE" "${files[@]}" "$@"
}
compose ps
```

### Concluir e verificar o backup {#backup}

Execute a cópia abaixo com as gravações interrompidas. Registre código e imagens, arquive os dados e o volume `db-config` e preserve os arquivos de implantação e o ambiente protegido. Se não encontrar `db-config`, interrompa. Conserve os assets verificados, os digests OCI e a imagem do banco pelo digest. Como o backup contém a chave raiz e os dados cifrados, sua confidencialidade depende da criptografia externa e dos controles de acesso.

```bash
export BACKUP_DIR="$BACKUP_ROOT/$(date -u +%Y%m%dT%H%M%SZ)"
test ! -e "$BACKUP_DIR"
install -d -m 0700 "$BACKUP_DIR"
compose ps --format json > "$BACKUP_DIR/services.json"
compose images --format json > "$BACKUP_DIR/images.json"
git -C "$CURRENT_RELEASE_DIR" rev-parse HEAD > "$BACKUP_DIR/source-commit.txt"
git -C "$SUPABASE_DIR" rev-parse HEAD > "$BACKUP_DIR/supabase-commit.txt"
DB_CONTAINER="$(compose ps -q db)"
test -n "$DB_CONTAINER"
DB_CONFIG_VOLUME="$(docker inspect "$DB_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Name}}{{end}}{{end}}')"
test -n "$DB_CONFIG_VOLUME"
BACKUP_HELPER_IMAGE="$(docker inspect "$DB_CONTAINER" --format '{{.Image}}')"
printf '%s\n' "$BACKUP_HELPER_IMAGE" > "$BACKUP_DIR/postgres-image-id.txt"
STORAGE_CONTAINER="$(compose ps -q storage)"
test -n "$STORAGE_CONTAINER"
STORAGE_VOLUME="$(docker inspect "$STORAGE_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/var/lib/storage"}}{{.Name}}{{end}}{{end}}')"
compose stop
sudo tar --numeric-owner --acls --xattrs -C "$SUPABASE_DIR" \
  -czf "$BACKUP_DIR/supabase-docker.tar.gz" docker
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/instance.env"
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" -czf - -C /keys . > "$BACKUP_DIR/db-config.tar.gz"
if [ -n "$STORAGE_VOLUME" ]; then
  docker run --rm --network none --user 0:0 --entrypoint tar \
    --mount "type=volume,src=$STORAGE_VOLUME,dst=/objects,readonly" \
    "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -czf - -C /objects . \
    > "$BACKUP_DIR/storage-volume.tar.gz"
fi
tar -C "$CURRENT_RELEASE_DIR" -czf "$BACKUP_DIR/deployment.tar.gz" deploy/self-hosted
if [ -n "${RESTORE_OVERRIDE:-}" ]; then
  install -m 0600 "$RESTORE_OVERRIDE" "$BACKUP_DIR/source-volume-override.yml"
fi
sudo chown "$(id -u):$(id -g)" "$BACKUP_DIR/supabase-docker.tar.gz"
(
  cd "$BACKUP_DIR"
  find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
  sha256sum --check SHA256SUMS
)
```

### Verificar o resultado {#verify}

Copie o conjunto selado para um disco ou host independente e verifique `SHA256SUMS` no destino. Uma segunda cópia no mesmo host não protege contra a perda desse host. Conserve certificados TLS separadamente se sua política exigir. Se a operação for apenas backup, retome com `compose up -d --wait` depois de verificar. Antes de confiar na cópia, restaure-a em um destino vazio e isolado, entre com MFA e confira tickets e anexos com os mesmos SHA-256. Preserve também as chaves históricas.


O comando de backup a frio também detecta um volume nomeado do Storage em sistema de arquivos e arquiva seus bytes separadamente. Uma montagem por bind continua coberta por `supabase-docker.tar.gz`. Nenhum dos casos cobre um backend S3 ou de um provedor.

## Criar backups lógicos ou gerenciados pelo provedor {#logical-and-provider-backups}

Para instalações a partir do código, bancos gerenciados e Storage personalizado, associe os comandos de banco, bytes e proxy à mesma instância. `self-host:backup`, `self-host:update` e `self-host:restore` são verificações preliminares de leitura: não executam essas operações. Um backup completo conserva PostgreSQL com auth, storage e histórico de migrações, bytes brutos dos arquivos, configuração, chaves e identidades exatas do minddy e do Supabase no mesmo ponto, sem gravações concorrentes.

### Supabase gerenciado por um provedor {#provider}

Para Supabase gerenciado, registre projeto, versão do banco, identificador do backup ou snapshot e ponto de recuperação. Feche minddy, workers e gravações agendadas; depois use os controles de consistência ou manutenção suportados pelo provedor para gravações diretas de Auth, PostgREST e Storage. Se não estiverem disponíveis, registre a limitação: parar apenas a aplicação não basta. Use os exports SQL abaixo somente se o papel do banco e o provedor os suportarem, incluindo Auth, metadados Storage, histórico de migrações e políticas gerenciadas. Preserve os bytes brutos dos objetos separadamente por export suportado ou snapshot imutável do backend. Guarde ambiente protegido e chaves minddy, além das definições Auth/SMTP, URL, proxy e jobs sob seu controle. Papéis da plataforma e chaves `pgsodium` podem pertencer ao provedor; não os apresente como arquivos locais. Os blocos abaixo com `SUPABASE_COMPOSE_DIR`, `docker compose`, `supabase.env`, `pgsodium` e tar filesystem servem apenas para backend controlado pelo operador. Valide a restauração completa em um projeto vazio separado antes de confiar na cópia. Nenhum backup ou restore de provedor foi executado para esta revisão.

### Bloquear escritas e exportar SQL {#outage}

Feche aplicação, workers, agendador e API pública. Parar apenas o servidor web deixa as gravações do PostgREST e do Storage abertas. Defina `SUPABASE_DB_URL` em privado, `FROM_TAG` com a tag da release instalada atualmente e escolha uma `BACKUP_DIR` nova e cifrada. Exporte SQL com as ferramentas da versão instalada. Cada arquivo SQL precisa ser não vazio; `data.sql` deve conter instruções `COPY` para `auth.users`, `storage.objects` e tabelas da aplicação. A exportação comum omite o histórico de migrações, por isso são necessárias as duas exportações separadas mostradas. Preserve também as políticas gerenciadas do Storage e do Realtime.

```bash
set -euo pipefail
export MINDDY_REPO=/srv/minddy/source
export MINDDY_CURRENT_DIR=/srv/minddy/current
export SUPABASE_COMPOSE_DIR=/srv/supabase/docker
export MINDDY_ENV_FILE=/etc/minddy/minddy.env
export BACKUP_ROOT=/mnt/backup/minddy
export FROM_TAG=v0.11.0
```

```bash
export BACKUP_ID="$(date -u +%Y%m%dT%H%M%SZ)-${FROM_TAG}"
export BACKUP_DIR="$BACKUP_ROOT/$BACKUP_ID"
test ! -e "$BACKUP_DIR"
install -d -m 0700 "$BACKUP_DIR/database" "$BACKUP_DIR/config"
git -C "$MINDDY_CURRENT_DIR" rev-parse HEAD > "$BACKUP_DIR/minddy-commit.txt"
git -C "$MINDDY_CURRENT_DIR" describe --tags --always --dirty > "$BACKUP_DIR/minddy-version.txt"
cd "$SUPABASE_COMPOSE_DIR"
git -C "$SUPABASE_COMPOSE_DIR" rev-parse HEAD > "$BACKUP_DIR/supabase-commit.txt"
docker compose images > "$BACKUP_DIR/supabase-images.txt"
docker compose ps > "$BACKUP_DIR/supabase-services.txt"
```

```bash
cd "$MINDDY_REPO"
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/roles.sql" --role-only
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/schema.sql"
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/data.sql" --use-copy --data-only \
  -x 'storage.buckets_vectors' -x 'storage.vector_indexes'
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/history_schema.sql" --schema supabase_migrations
supabase db dump --db-url "$SUPABASE_DB_URL" \
  -f "$BACKUP_DIR/database/history_data.sql" --use-copy --data-only \
  --schema supabase_migrations
psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -At \
  -f scripts/export-managed-policies.sql \
  > "$BACKUP_DIR/database/managed_policies.sql"
psql "$SUPABASE_DB_URL" -X -v ON_ERROR_STOP=1 -Atc "
  select jsonb_build_object(
    'auth.users', (select count(*) from auth.users),
    'public.projects', (select count(*) from public.projects),
    'public.issues', (select count(*) from public.issues),
    'public.attachments', (select count(*) from public.attachments),
    'storage.buckets', (select count(*) from storage.buckets),
    'storage.objects', (select count(*) from storage.objects)
  )::text
" > "$BACKUP_DIR/database/counts.json"
```

### Preservar bytes e configuração {#bytes}

Se você administra um Storage em filesystem, pare storage e `imgproxy` após exportar SQL e arquive o diretório preservando proprietários numéricos, ACLs e atributos estendidos. Em S3, crie um snapshot ou uma versão imutável dos bytes brutos. Não restaure por `/storage/v1/s3`, pois isso cria metadados que conflitam com os restaurados. O provedor controla papéis e arquivos da plataforma: use seu procedimento suportado e registre o alcance. Copie em privado configurações do minddy e do Supabase, proxy, jobs, templates Auth, SMTP e eventual chave raiz `pgsodium`. Inclua `MINDDY_DATA_ROOT_KEY` e os demais segredos preservados. O SQL não contém os bytes dos anexos.

Para o backend fixado sob controle do operador, preserve todo o volume `db-config` em vez de copiar apenas `pgsodium_root.key`. O helper abaixo mantém proprietários numéricos, permissões, ACLs e atributos estendidos; guarde sua imagem PostgreSQL exata para recuperação. Outro volume ou montagem de chaves exige um procedimento verificado específico do backend. Não omita as chaves nem suponha que uma nova raiz pode ler os dados Vault restaurados.

```bash
install -m 0600 "$MINDDY_ENV_FILE" "$BACKUP_DIR/config/minddy.env"
install -m 0600 "$SUPABASE_COMPOSE_DIR/.env" "$BACKUP_DIR/config/supabase.env"
tar --exclude='./volumes' --exclude='./.git' \
  -C "$SUPABASE_COMPOSE_DIR" \
  -czf "$BACKUP_DIR/config/supabase-compose.tar.gz" .
cd "$SUPABASE_COMPOSE_DIR"
DB_CONTAINER="$(docker compose ps -q db)"
test -n "$DB_CONTAINER"
DB_CONFIG_VOLUME="$(docker inspect "$DB_CONTAINER" --format '{{range .Mounts}}{{if eq .Destination "/etc/postgresql-custom"}}{{.Name}}{{end}}{{end}}')"
BACKUP_HELPER_IMAGE="$(docker inspect "$DB_CONTAINER" --format '{{.Image}}')"
printf '%s\n' "$BACKUP_HELPER_IMAGE" > "$BACKUP_DIR/config/postgres-image-id.txt"
if [ -z "$DB_CONFIG_VOLUME" ]; then
  echo "This key mount needs a verified backend-specific backup and restore procedure." >&2
  exit 1
fi
docker run --rm --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$DB_CONFIG_VOLUME,dst=/keys,readonly" \
  "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -czf - -C /keys . \
  > "$BACKUP_DIR/config/db-config.tar.gz"
```

```bash
cd "$SUPABASE_COMPOSE_DIR"
docker compose stop storage imgproxy
test -d "$SUPABASE_COMPOSE_DIR/volumes/storage"
tar --numeric-owner --acls --xattrs \
  -C "$SUPABASE_COMPOSE_DIR/volumes" \
  -czf "$BACKUP_DIR/storage-files.tar.gz" storage
tar -tzf "$BACKUP_DIR/storage-files.tar.gz" > "$BACKUP_DIR/storage-files.list"
cd "$BACKUP_DIR"
find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
sha256sum --check SHA256SUMS
```

### Verificar o resultado {#logical-and-provider-backups-verify}

Gere e verifique `SHA256SUMS` no conjunto completo, cifre-o, copie para fora do host e verifique novamente. Registre versões, imagens, contagens e hashes das amostras. Uma exportação bem-sucedida não comprova restauração. Teste em um destino vazio com as versões e a configuração salvas antes de confiar no backup; documente os limites do provedor.

## Restaurar um conjunto completo em um destino vazio {#restore-and-roll-back}

Restaure um arquivo criado pelo `minddyctl backup` com [`minddyctl restore`](#minddyctl-restore), no mesmo servidor ou [em um novo](#minddyctl-new-server). A restauração substitui os dados do destino e não mescla duas instâncias. Recupere a cópia externa selada, verifique `SHA256SUMS` e preserve a origem. Pare entradas, agendador e workers do destino. A restauração física full exige a arquitetura e a imagem do banco salvas. Prepare a tag e o upstream fixado em diretórios novos, com dependências fixadas. Confirme que não existem diretórios de banco, objetos Storage ou volume `db-config` no destino. Não inicie o instalador ou bootstrap normal antes de extrair o backup físico.

![Diagrama: Backup externo completo verificado. Alvo vazio isolado com versões iguais. Restaurar banco, bytes e chaves juntos. Verificar conta, conteúdo e arquivos antes de abrir.](/documentation/pt-BR/restore-and-roll-back-flow.svg)

### Restaurar arquivos do perfil full {#physical}

Antes da sequência física, defina o contexto Compose da origem como no artigo de backup a frio. Use então caminhos e volumes de destino novos. A sequência remove os containers já parados da origem sem remover seus volumes, restaura PostgreSQL a frio e Storage juntos, recupera `db-config` com a imagem salva e compara a imagem antes de iniciar. No arquivo protegido, altere somente caminhos, origens e redirects Auth. Preserve JWT, senhas, chaves Vault e da aplicação e identidades de versão e imagem. Inclua sempre `RESTORE_OVERRIDE`: omiti-lo pode selecionar volumes da origem. Com uma versão até a 0.50, recompile antes a função offline; depois inicie dependências e aplicação e verifique em manutenção antes de abrir as entradas.


Antes do primeiro `compose down`, defina [o contexto Compose instalado da instância de origem](/pt-br/documentacao/backups-and-restoration#context), incluindo seu override existente.

Se `storage-volume.tar.gz` existir, restaure o arquivo em um novo volume Linux nomeado e conecte esse volume exato pelo override persistente antes de iniciar Storage. A verificação de destino vazio também se aplica a esse volume.

```bash
compose down
export CURRENT_RELEASE_DIR=/srv/minddy/releases/saved-source
export SUPABASE_DIR=/srv/minddy/supabase-restored
export MINDDY_ENV_FILE=/etc/minddy/restored.env
export RESTORE_OVERRIDE=/etc/minddy/restore-volumes.yml
export RESTORE_DB_CONFIG=minddy-restored-db-config
(cd "$BACKUP_DIR"; sha256sum --check SHA256SUMS)
test ! -d "$SUPABASE_DIR/docker/volumes/db/data"
test -z "$(find "$SUPABASE_DIR/docker/volumes/storage" -type f -print -quit 2>/dev/null)"
if docker volume inspect "$RESTORE_DB_CONFIG" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing restore volume." >&2
  exit 1
fi
sudo tar --numeric-owner --acls --xattrs -xzf "$BACKUP_DIR/supabase-docker.tar.gz" \
  -C "$SUPABASE_DIR"
install -m 0600 "$BACKUP_DIR/instance.env" "$MINDDY_ENV_FILE"
cat > "$RESTORE_OVERRIDE" <<EOF
volumes:
  db-config:
    name: $RESTORE_DB_CONFIG
  deno-cache:
    name: minddy-restored-deno-cache
  caddy_data:
    name: minddy-restored-caddy-data
  caddy_config:
    name: minddy-restored-caddy-config
EOF
compose() {
  local files=(
    -f "$SUPABASE_DIR/docker/docker-compose.yml"
    -f "$CURRENT_RELEASE_DIR/deploy/self-hosted/compose.full.yml"
    -f "$RESTORE_OVERRIDE"
  )
  docker compose --env-file "$MINDDY_ENV_FILE" "${files[@]}" "$@"
}
BACKUP_HELPER_IMAGE="$(cat "$BACKUP_DIR/postgres-image-id.txt")"
docker image inspect "$BACKUP_HELPER_IMAGE" >/dev/null
docker volume create "$RESTORE_DB_CONFIG"
docker run --rm -i --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$RESTORE_DB_CONFIG,dst=/keys" \
  "$BACKUP_HELPER_IMAGE" -xzf - -C /keys < "$BACKUP_DIR/db-config.tar.gz"
if [ -f "$BACKUP_DIR/storage-volume.tar.gz" ]; then
  export RESTORE_STORAGE_VOLUME=minddy-restored-filesystem-storage
  if docker volume inspect "$RESTORE_STORAGE_VOLUME" >/dev/null 2>&1; then
    echo "Refusing to overwrite an existing Storage restore volume." >&2
    exit 1
  fi
  docker volume create "$RESTORE_STORAGE_VOLUME"
  docker run --rm -i --network none --user 0:0 --entrypoint tar \
    --mount "type=volume,src=$RESTORE_STORAGE_VOLUME,dst=/objects" \
    "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -xzf - -C /objects \
    < "$BACKUP_DIR/storage-volume.tar.gz"
  cat >> "$RESTORE_OVERRIDE" <<EOF
  $RESTORE_STORAGE_VOLUME:
    external: true
services:
  storage:
    volumes:
      - $RESTORE_STORAGE_VOLUME:/var/lib/storage
EOF
fi
compose create db
test "$(docker inspect "$(compose ps --all -q db)" --format '{{.Image}}')" = \
  "$BACKUP_HELPER_IMAGE"
cd "$CURRENT_RELEASE_DIR"
pnpm install --frozen-lockfile
if [ -f scripts/prepare-self-hosted-functions.mjs ]; then
  node -- scripts/prepare-self-hosted-functions.mjs --supabase-dir "$SUPABASE_DIR" \
    --env-file "$MINDDY_ENV_FILE"
fi
compose up -d --wait db database-access api-gw auth rest storage
compose up -d --wait minddy
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml" --skip-network --maintenance
compose up -d --wait
pnpm self-host:doctor -- --mode full --env-file "$MINDDY_ENV_FILE" \
  --supabase-compose "$SUPABASE_DIR/docker/docker-compose.yml"
```

### Restaurar um conjunto lógico {#logical}

Para uma restauração lógica, prepare uma stack vazia com versões, configurações e chaves registradas. Antes de importar SQL, confira a identidade do banco e do backend Storage bruto de destino. Restaure papéis, esquema e dados em transação, depois histórico de migrações e políticas. Pare Storage e recupere arquivos ou snapshot S3 em um backend novo e vazio; não envie por API. Managed exige o processo suportado pelo provedor, e não a extração filesystem do exemplo. Use o commit salvo do minddy e configure chaves e origens do destino isolado.


Os comandos abaixo de extração lógica, `run.sh` e Storage filesystem servem apenas para backend controlado pelo operador. Com Supabase gerenciado, restaure banco e bytes brutos em um destino vazio do provedor usando seu processo suportado; depois configure e inicie minddy pelo [procedimento de código](/pt-br/documentacao/installation#source). Não execute Compose local para um projeto supabase.com.

Antes da primeira inicialização do banco, a sequência abaixo restaura o arquivo de chaves em um novo volume e adiciona um arquivo exclusivo `docker-compose.restore-keys.*.yml` à lista Compose instalada. Mantenha esse override em todas as operações posteriores. Backups antigos contendo apenas `pgsodium_root.key` exigem um procedimento verificado que restaure proprietários, permissões e montagem originais antes da inicialização; a sequência para em vez de gerar chaves substitutas.

Prepare primeiro o checkout Supabase original salvo, com seus arquivos estáticos em `volumes/`, e defina `RESTORE_SUPABASE_DIR` como seu diretório `docker`. O arquivo de configuração exclui deliberadamente `volumes/` e não consegue preparar esse checkout sozinho. As verificações abaixo exigem o commit salvo e os arquivos de inicialização e recusam dados já existentes no banco ou Storage. Mantenha fechado o acesso público e execute a sequência Bash com `set -euo pipefail` para parar antes da inicialização se uma verificação ou extração falhar.

```bash
set -euo pipefail
export RESTORE_DB_URL='postgresql://postgres:...@restore-db:5432/postgres'
export RESTORE_SUPABASE_URL='https://restore-supabase.example.test'
export RESTORE_APP_URL='https://restore-tickets.example.test'
export RESTORE_ANON_KEY='...'
export RESTORE_SERVICE_ROLE_KEY='...'
export RESTORE_SUPABASE_DIR=/srv/restore/supabase/docker
test "$(git -C "$RESTORE_SUPABASE_DIR" rev-parse HEAD)" = \
  "$(cat "$BACKUP_DIR/supabase-commit.txt")"
for file in volumes/db/realtime.sql volumes/db/webhooks.sql volumes/db/roles.sql \
  volumes/db/jwt.sql volumes/db/_supabase.sql volumes/db/logs.sql \
  volumes/db/pooler.sql volumes/api/envoy/envoy.yaml volumes/api/envoy/cds.yaml \
  volumes/api/envoy/lds.template.yaml volumes/api/envoy/docker-entrypoint.sh \
  volumes/pooler/pooler.exs; do
  test -f "$RESTORE_SUPABASE_DIR/$file"
done
test ! -d "$RESTORE_SUPABASE_DIR/volumes/db/data"
if [ -e "$RESTORE_SUPABASE_DIR/volumes/storage" ]; then
  STORAGE_FIRST_OBJECT="$(find "$RESTORE_SUPABASE_DIR/volumes/storage" -type f -print -quit)"
  test -z "$STORAGE_FIRST_OBJECT"
fi
tar -C "$RESTORE_SUPABASE_DIR" \
  -xzf "$BACKUP_DIR/config/supabase-compose.tar.gz"
install -m 0600 "$BACKUP_DIR/config/supabase.env" "$RESTORE_SUPABASE_DIR/.env"
cd "$RESTORE_SUPABASE_DIR"
if [ -f "$BACKUP_DIR/config/pgsodium_root.key" ] && \
   [ ! -f "$BACKUP_DIR/config/db-config.tar.gz" ]; then
  echo "Legacy standalone key backup: restore its original ownership and mount before startup." >&2
  exit 1
fi
test -f "$BACKUP_DIR/config/db-config.tar.gz"
test -f "$BACKUP_DIR/config/postgres-image-id.txt"
export RESTORE_DB_CONFIG=minddy-logical-restored-db-config
if docker volume inspect "$RESTORE_DB_CONFIG" >/dev/null 2>&1; then
  echo "Refusing to overwrite an existing key restore volume." >&2
  exit 1
fi
RESTORE_KEYS_OVERRIDE="$(mktemp docker-compose.restore-keys.XXXXXX.yml)"
BACKUP_HELPER_IMAGE="$(cat "$BACKUP_DIR/config/postgres-image-id.txt")"
docker image inspect "$BACKUP_HELPER_IMAGE" >/dev/null
docker volume create "$RESTORE_DB_CONFIG"
docker run --rm -i --network none --user 0:0 --entrypoint tar \
  --mount "type=volume,src=$RESTORE_DB_CONFIG,dst=/keys" \
  "$BACKUP_HELPER_IMAGE" --numeric-owner --acls --xattrs -xzf - -C /keys \
  < "$BACKUP_DIR/config/db-config.tar.gz"
cat > "$RESTORE_KEYS_OVERRIDE" <<EOF
volumes:
  db-config:
    name: $RESTORE_DB_CONFIG
EOF
sh run.sh config add "$RESTORE_KEYS_OVERRIDE"
sh run.sh start
psql "$RESTORE_DB_URL" -X -v ON_ERROR_STOP=1 -Atc \
  'select current_database(), inet_server_addr(), version()'
```

```bash
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/roles.sql" \
  --file "$BACKUP_DIR/database/schema.sql" \
  --command 'SET session_replication_role = replica' \
  --file "$BACKUP_DIR/database/data.sql" \
  --dbname "$RESTORE_DB_URL"
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/history_schema.sql" \
  --file "$BACKUP_DIR/database/history_data.sql" \
  --dbname "$RESTORE_DB_URL"
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/managed_policies.sql" \
  --dbname "$RESTORE_DB_URL"
```

```bash
cd "$RESTORE_SUPABASE_DIR"
docker compose stop storage imgproxy
test -d "$RESTORE_SUPABASE_DIR/volumes/storage"
tar --numeric-owner --acls --xattrs \
  -C "$RESTORE_SUPABASE_DIR/volumes" \
  -xzf "$BACKUP_DIR/storage-files.tar.gz"
docker compose up -d storage imgproxy
```

```bash
export RESTORE_RELEASE_DIR="/srv/restore/minddy/releases/$BACKUP_ID"
git -C "$MINDDY_REPO" worktree add --detach "$RESTORE_RELEASE_DIR" \
  "$(cat "$BACKUP_DIR/minddy-commit.txt")"
cd "$RESTORE_RELEASE_DIR"
install -m 0600 "$BACKUP_DIR/config/minddy.env" .env.local
export MINDDY_PUBLIC_SUPABASE_URL="$RESTORE_SUPABASE_URL"
export MINDDY_PUBLIC_SUPABASE_ANON_KEY="$RESTORE_ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$RESTORE_SERVICE_ROLE_KEY"
export MINDDY_PUBLIC_APP_URL="$RESTORE_APP_URL"
pnpm install --frozen-lockfile
pnpm build
pnpm verify:supabase --db-url "$RESTORE_DB_URL" \
  --supabase-url "$MINDDY_PUBLIC_SUPABASE_URL" \
  --service-role-key "$SUPABASE_SERVICE_ROLE_KEY"
```


Após o build de código e a verificação acima, inicie a aplicação recuperada com `pnpm start` ou o supervisor registrado no [procedimento de código](/pt-br/documentacao/installation#source). Mantenha entradas públicas e jobs fechados até passar nas verificações abaixo.

### Verificar o resultado {#restore-and-roll-back-verify}

Compare contagens, entre com contas e MFA restauradas, leia projeto, ticket e página cifrados e baixe uma amostra de cada bucket conferindo o SHA-256. Teste integrações, revogações, Realtime, jobs, OAuth, MCP e callbacks. Registre caminhos, volumes, versões, duração e janela observada de perda de dados. Após erro de migração, use o conjunto anterior. Gravações posteriores à cópia podem se perder no rollback. Não invente SQL inverso nem considere containers saudáveis uma prova de restauração.
