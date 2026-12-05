#!/usr/bin/env bash
# One-time server preparation (Ubuntu/Debian). Run as root:
#   curl -fsSL https://raw.githubusercontent.com/<owner>/<repo>/main/deploy/setup-server.sh | sudo bash
# or copy the file over and `sudo bash setup-server.sh`.
#
# Installs Docker + Caddy (automatic HTTPS), creates the `deploy` user that GitHub Actions
# logs in as, and the /opt/widget-tasker directory. Safe to run again.
set -euo pipefail

DEPLOY_USER="${DEPLOY_USER:-deploy}"
DEPLOY_PATH="${DEPLOY_PATH:-/opt/widget-tasker}"

[[ $EUID -eq 0 ]] || { echo "run as root (sudo)" >&2; exit 1; }

echo "==> Docker"
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker

echo "==> Caddy (reverse proxy with automatic Let's Encrypt certificates)"
if ! command -v caddy >/dev/null; then
  apt-get update
  apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl gnupg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update && apt-get install -y caddy
fi

echo "==> user $DEPLOY_USER"
if ! id "$DEPLOY_USER" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash "$DEPLOY_USER"
fi
usermod -aG docker "$DEPLOY_USER"
install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh"
touch "/home/$DEPLOY_USER/.ssh/authorized_keys"
chown "$DEPLOY_USER:$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh/authorized_keys"
chmod 600 "/home/$DEPLOY_USER/.ssh/authorized_keys"

echo "==> $DEPLOY_PATH"
install -d -m 750 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$DEPLOY_PATH" "$DEPLOY_PATH/backups"

cat <<NEXT

Done. Next steps (deploy/README.md has the details):
  1. Add the GitHub Actions public key to /home/$DEPLOY_USER/.ssh/authorized_keys
  2. Create $DEPLOY_PATH/.env.production from server/.env.production.example (chmod 600, owner $DEPLOY_USER)
  3. Put your domains in /etc/caddy/Caddyfile (example: deploy/Caddyfile) and run: systemctl reload caddy
  4. Set the repository secrets/variables and push to main.
NEXT
