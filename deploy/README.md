# Deployment (GitHub Actions → your server)

```
push to main ──► test ──► build image ──► push to GHCR ──► SSH to server ──► deploy.sh
                 (PRs stop here)          ghcr.io/<owner>/widget-tasker-{api,web}:<commit sha>
```

| Workflow | Triggers on | Deploys |
|---|---|---|
| [.github/workflows/backend.yml](../.github/workflows/backend.yml) | `server/**` | `api` (NestJS + MySQL) |
| [.github/workflows/web.yml](../.github/workflows/web.yml) | `mobile/**` | `web` (Expo web export on nginx) |

On the server everything lives in one directory (`/opt/widget-tasker`):

```
compose.prod.yml   uploaded by every deployment
deploy.sh          uploaded by every deployment
.env.production    yours: passwords, domains, current image tags (never in git)
backups/           database dump taken before every API deployment (last 14 kept)
```

`deploy.sh <api|web> <image>`: checks the port → backs up MySQL (api) → pulls the image → writes it into
`.env.production` → `docker compose up -d` → waits for the container's health check →
**if it is not healthy, puts the previous image back**. Migrations run when the API starts.

**Port check.** The service's host port (`API_PORT`, default 8685, or `WEB_PORT`, default 8686,
from `.env.production`) must be free, or held by the same service being redeployed. If another
container publishes it or another program listens on it, the deployment **stops before changing
anything** (no backup, pull or restart). The step **Check ports on the server** fails, and the run
names who holds the port. To fix it, stop that program, or choose another port in
`.env.production` and in the proxy host in Nginx Proxy Manager. Run the same check by hand with:
`CHECK_ONLY=1 bash deploy.sh web <image>`. Exit codes: 3 = port busy, 2 = invalid value.

## One-time setup (~15 minutes)

### 1. Server (Ubuntu/Debian, 1 GB RAM is enough)

```bash
scp deploy/setup-server.sh root@SERVER:   # or copy-paste it
ssh root@SERVER 'bash setup-server.sh'
```

Installs Docker, creates the `deploy` user (member of `docker`) and `/opt/widget-tasker`. It installs no
reverse proxy: TLS is done by your Nginx Proxy Manager (step 4), the server only runs the containers.

### 2. SSH key for GitHub Actions (on your computer)

```bash
ssh-keygen -t ed25519 -N "" -C "github-actions" -f widget-tasker-deploy
ssh root@SERVER "cat >> /home/deploy/.ssh/authorized_keys" < widget-tasker-deploy.pub
ssh-keyscan -t ed25519 SERVER > known_hosts.txt     # pins the server's host key
```

### 3. Configuration on the server

```bash
ssh deploy@SERVER
cd /opt/widget-tasker
nano .env.production     # paste server/.env.production.example and fill it in
chmod 600 .env.production
```

- `DB_PASSWORD`, `DB_ROOT_PASSWORD`: `openssl rand -base64 32` (new, never reused from dev).
- `CORS_ORIGINS`: the exact web address, e.g. `https://tasker.example.com,mobile://`.
- `API_IMAGE` / `WEB_IMAGE` can stay as in the example: the first deployment overwrites them.
- `API_PORT` / `WEB_PORT` (8685 / 8686) and `BIND_ADDRESS`: where the containers listen, see below.

### 4. HTTPS: Nginx Proxy Manager

The stack publishes two plain-HTTP ports and nothing else (MySQL stays inside Docker):

| Port | Container | Check |
|---|---|---|
| `8685` (`API_PORT`) | `api` (NestJS) | `curl http://SERVER:8685/api/ready` |
| `8686` (`WEB_PORT`) | `web` (nginx with the web export) | `curl http://SERVER:8686/healthz` |

In Nginx Proxy Manager → **Hosts → Proxy Hosts → Add Proxy Host**, twice:

| | API | Web |
|---|---|---|
| Domain Names | `api.tasker.example.com` | `tasker.example.com` |
| Scheme / Forward Hostname / Port | `http` / the server / `8685` | `http` / the server / `8686` |
| Block Common Exploits | on | on |
| SSL tab | your certificate (**SSL Certificates → Add → Custom**), Force SSL, HTTP/2 | same |

"The server" is what NPM can reach: its LAN IP or DNS name; `172.17.0.1` (the Docker bridge)
if NPM runs in Docker on the same host; `127.0.0.1` only if NPM runs with `network_mode: host`.

`BIND_ADDRESS` in `.env.production` decides where 8685/8686 listen (default `0.0.0.0`, all
interfaces). **Docker publishes ports past ufw/firewalld**, so on a public server either set it
to the narrowest address NPM can still reach (a LAN IP, or `127.0.0.1` for NPM on the host network)
or block 8685/8686 at the provider's firewall; otherwise the API is also reachable without TLS.

NPM sends `X-Forwarded-For`; the API trusts it from localhost and private networks
(`TRUST_PROXY`, default `loopback, uniquelocal`), which is where NPM is in all the cases above.
If NPM reaches the server from a public IP, set `TRUST_PROXY` to that IP, or the sign-in limits
will count every user as the proxy.

`CORS_ORIGINS` must hold the web domain exactly as the browser sees it, e.g.
`https://tasker.example.com,mobile://`; `API_PUBLIC_URL` (step 5) is the API domain.

### 5. GitHub: Settings → Secrets and variables → Actions

**Secrets**

| Name | Value |
|---|---|
| `DEPLOY_HOST` | server IP or DNS name |
| `DEPLOY_USER` | `deploy` |
| `DEPLOY_SSH_KEY` | contents of `widget-tasker-deploy` (the private key) |
| `DEPLOY_KNOWN_HOSTS` | contents of `known_hosts.txt` |
| `DEPLOY_PORT` | optional, default `22` |

**Variables**

| Name | Example | Used by |
|---|---|---|
| `DEPLOY_ENABLED` | `true` | both: without it workflows only test and build |
| `DEPLOY_PATH` | `/opt/widget-tasker` (default) | both |
| `API_PUBLIC_URL` | `https://api.tasker.example.com` | web build (baked in as `…/api`; the app adds `/v1`), API check |
| `WEB_PUBLIC_URL` | `https://tasker.example.com` | web check |
| `AUTH_MODE` | `mock` (default) / `oauth` | web build |
| `GOOGLE_CLIENT_ID`, `MICROSOFT_CLIENT_ID`, `GITHUB_CLIENT_ID` | | web build, only with `oauth` |
| `MFA` | empty (default) / `true` / `false` | web build: two-step verification; empty = on with `mock`, off with `oauth` |

Optionally, under **Settings → Environments → production** add required reviewers: every
deployment then waits for a click.

### 6. First deployment

Run **Actions → Backend (API) → Run workflow**, then **Web app → Run workflow**
(the web app needs the API to exist). After that every push to `main` deploys what changed.

The images are private packages in GHCR; the job's own `GITHUB_TOKEN` pulls them, and the
server is logged out again right after the pull, so no registry password stays on the server.

## Day to day

```bash
ssh deploy@SERVER && cd /opt/widget-tasker
docker compose -f compose.prod.yml --env-file .env.production --profile web ps
docker compose -f compose.prod.yml --env-file .env.production --profile web logs -f api
```

**Rollback**: re-run the workflow of an older commit (Actions → the run → Re-run all jobs), or
on the server `bash deploy.sh api ghcr.io/<owner>/widget-tasker-api:<older sha>` (log in to
ghcr.io first if the image is not cached). A rollback does not undo migrations; to restore data:

```bash
gunzip -c backups/<file>.sql.gz | docker compose -f compose.prod.yml --env-file .env.production \
  exec -T mysql sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
```

## Tested locally

The whole `deploy.sh` flow was run against Docker on a dev machine (`SKIP_PULL=1` uses local
images): first deployment with migrations, web deployment (SPA routes, cache headers, baked API
URL, CORS), a second deployment with a database backup, and a deliberately broken image, which
was rolled back automatically to the previous one. The port check was run in a Linux container
against the real Docker daemon. It passes on a free port and on a redeploy, and stops the
deployment when another container holds the port (the API on the web's port included), when a
plain process listens on it, or when the port value is invalid.
