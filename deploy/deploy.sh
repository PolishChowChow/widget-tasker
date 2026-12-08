#!/usr/bin/env bash
# Runs ON THE SERVER, from the deploy directory (compose.prod.yml + .env.production).
#
#   ./deploy.sh api ghcr.io/owner/widget-tasker-api:<sha>
#   ./deploy.sh web ghcr.io/owner/widget-tasker-web:<sha>
#
# 0. checks that the service's host port is free (or held by this same service, i.e. a
#    redeploy) and stops HERE, before touching anything, if another program or container has it,
# 1. backs up the database (api only), 2. pulls the image, 3. switches .env.production to it,
# 4. starts it and waits until healthy, 5. on failure switches back to the previous image.
#
#   CHECK_ONLY=1 ./deploy.sh api <image>   runs only step 0 (GitHub Actions does this first).
# Registry login is done by the caller (GitHub Actions) before running this script.
set -euo pipefail

SERVICE="${1:?usage: deploy.sh <api|web> <image>}"
IMAGE="${2:?usage: deploy.sh <api|web> <image>}"
ENV_FILE="${ENV_FILE:-.env.production}"
COMPOSE_FILE="${COMPOSE_FILE:-compose.prod.yml}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-120}"
KEEP_BACKUPS="${KEEP_BACKUPS:-14}"

case "$SERVICE" in
  api) VAR=API_IMAGE PORT_VAR=API_PORT DEFAULT_PORT=8685 ;;
  web) VAR=WEB_IMAGE PORT_VAR=WEB_PORT DEFAULT_PORT=8686 ;;
  *) echo "unknown service: $SERVICE (api|web)" >&2; exit 2 ;;
esac

[[ -f "$ENV_FILE" ]] || { echo "$ENV_FILE not found in $(pwd)" >&2; exit 1; }
[[ -f "$COMPOSE_FILE" ]] || { echo "$COMPOSE_FILE not found in $(pwd)" >&2; exit 1; }

# The web service sits behind a profile: once it was deployed, keep it in every command,
# otherwise compose treats it as an orphan.
PROFILE_ARGS=()
if [[ "$SERVICE" == web ]] || grep -qE '^WEB_ENABLED=true' "$ENV_FILE"; then
  PROFILE_ARGS=(--profile web)
fi
compose() { docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" "${PROFILE_ARGS[@]}" "$@"; }

set_image() {
  if grep -qE "^$VAR=" "$ENV_FILE"; then
    sed -i.bak "s#^$VAR=.*#$VAR=$1#" "$ENV_FILE" && rm -f "$ENV_FILE.bak"
  else
    echo "$VAR=$1" >> "$ENV_FILE"
  fi
}

wait_healthy() {
  local id status deadline=$((SECONDS + HEALTH_TIMEOUT))
  while (( SECONDS < deadline )); do
    id="$(compose ps -q "$SERVICE")"
    if [[ -n "$id" ]]; then
      # Images without a HEALTHCHECK report no health: "running" is the best we get.
      status="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id")"
      case "$status" in
        healthy) return 0 ;;
        running) [[ "$SERVICE" == web ]] && return 0 ;;
        unhealthy|exited|dead|restarting) return 1 ;;
      esac
    fi
    sleep 3
  done
  return 1
}

# A value as compose sees it: the shell environment wins over the env file.
env_value() {
  local value="${!1:-}"
  if [[ -z "$value" ]]; then
    value="$(grep -E "^$1=" "$ENV_FILE" | tail -n 1 | cut -d= -f2- || true)"
    value="${value%%[[:space:]]#*}"      # inline comment
    value="${value//[[:space:]\"\']/}"   # quotes and spaces
  fi
  printf '%s' "$value"
}

# ::error:: lines become annotations in the GitHub Actions run, also when printed over SSH.
port_busy() {
  echo "::error title=Port $PORT is busy::$1" >&2
  echo "!! deployment stopped before any change: free port $PORT, or move $PORT_VAR in $ENV_FILE (and the reverse proxy) to another port" >&2
  exit 3
}

# The host port this service publishes (compose.prod.yml: ${BIND_ADDRESS}:${API_PORT} / ${WEB_PORT}).
check_port() {
  if ! [[ "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
    echo "::error::$PORT_VAR=$PORT is not a port number" >&2
    exit 2
  fi
  local own id name image holders="" listeners
  own="$(compose ps -q "$SERVICE" 2>/dev/null || true)"

  # Containers publishing the port. Asked from Docker, because with the userland proxy
  # turned off a published port has no listening process and ss would not show it.
  while read -r id name image; do
    [[ -z "$id" ]] && continue
    if [[ -n "$own" && ( "$own" == "$id"* || "$id" == "$own"* ) ]]; then
      echo "==> port $PORT ($PORT_VAR): held by the running $SERVICE, a redeploy takes it over"
      return 0
    fi
    holders+="container $name ($image); "
  done < <(docker ps --no-trunc --filter "publish=$PORT" --format '{{.ID}} {{.Names}} {{.Image}}')
  [[ -z "$holders" ]] || port_busy "$PORT_VAR=$PORT is published by another container: ${holders%; }"

  # Any other program listening on it (a forgotten dev server, another nginx...).
  if command -v ss >/dev/null; then
    listeners="$(ss -Hltnp "sport = :$PORT" 2>/dev/null || true)"
    # Process names are shown only for the deploy user's own processes (or as root).
    [[ -z "$listeners" ]] ||
      port_busy "$PORT_VAR=$PORT is taken on the server: $(awk '{ $1 = $2 = $3 = ""; sub(/^ +/, ""); print }' <<<"$listeners" | paste -sd ';' -)"
  elif (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; then
    port_busy "$PORT_VAR=$PORT on 127.0.0.1 accepts connections: another program is using it"
  fi
  echo "==> port $PORT ($PORT_VAR): free"
}

PORT="$(env_value "$PORT_VAR")"
PORT="${PORT:-$DEFAULT_PORT}"
check_port
[[ "${CHECK_ONLY:-}" != 1 ]] || exit 0

PREVIOUS="$(grep -E "^$VAR=" "$ENV_FILE" | cut -d= -f2- || true)"
echo "==> $SERVICE: ${PREVIOUS:-<none>} -> $IMAGE"

if [[ "$SERVICE" == api ]] && [[ -n "$(compose ps -q mysql 2>/dev/null)" ]]; then
  mkdir -p backups
  BACKUP="backups/tasker-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
  echo "==> backing up the database to $BACKUP"
  compose exec -T mysql sh -c 'exec mysqldump --single-transaction --no-tablespaces -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' | gzip > "$BACKUP"
  ls -1t backups/*.sql.gz | tail -n +"$((KEEP_BACKUPS + 1))" | xargs -r rm --
fi

if [[ "${SKIP_PULL:-}" == 1 ]]; then
  echo "==> SKIP_PULL=1: using the local image $IMAGE"
else
  echo "==> pulling $IMAGE"
  docker pull "$IMAGE"
fi

set_image "$IMAGE"
if [[ "$SERVICE" == web ]] && ! grep -qE '^WEB_ENABLED=' "$ENV_FILE"; then
  echo "WEB_ENABLED=true" >> "$ENV_FILE"
fi

echo "==> starting $SERVICE"
compose up -d --remove-orphans "$SERVICE"

if wait_healthy; then
  echo "==> $SERVICE is healthy on $IMAGE"
  docker image prune -f >/dev/null || true
  exit 0
fi

echo "!! $SERVICE did not become healthy; last logs:" >&2
compose logs --tail=80 "$SERVICE" >&2 || true
if [[ -n "$PREVIOUS" && "$PREVIOUS" != "$IMAGE" ]]; then
  echo "!! rolling back to $PREVIOUS" >&2
  set_image "$PREVIOUS"
  compose up -d "$SERVICE"
  wait_healthy && echo "!! rollback ok (database migrations are NOT reverted; backups/ has the dump)" >&2
fi
exit 1
