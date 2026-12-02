# DEPLOYMENT.md — KazOilTrans Digital Platform

Production deployment guide for a single VPS (Ubuntu 22.04/24.04 LTS) or compatible
hosting. The stack is Docker Compose: PostgreSQL, FastAPI backend, Nginx-served React
frontend, and an Nginx reverse proxy in front of everything.

> This guide does not assume access to a real domain, server or credentials. Steps that
> require external access are marked **[requires external access]** and list exactly what
> you must supply.

---

## 1. Server requirements

| Resource | Minimum | Recommended |
|---|---|---|
| CPU | 2 vCPU | 2–4 vCPU |
| RAM | 2 GB | 4 GB |
| Disk | 20 GB SSD | 40 GB SSD (media + DB growth) |
| OS | Ubuntu 22.04 / 24.04 LTS | same |
| Docker Engine | 24.0+ | latest stable |
| Docker Compose plugin | v2.20+ | latest v2 |
| Ports | 22 (SSH), 80, 443 | — |

Domain and DNS: A records `kazoiltrans.kz` (and `www.`) → server public IP.

---

## 2. Docker installation

```bash
# Ubuntu 22.04/24.04
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg git
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | \
  sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

sudo systemctl enable --now docker
sudo usermod -aG docker "$USER" && newgrp docker   # re-login afterwards
docker compose version
```

---

## 3. Environment setup

```bash
sudo mkdir -p /opt/kazoiltrans && sudo chown "$USER" /opt/kazoiltrans
cd /opt/kazoiltrans
git clone <YOUR_REPOSITORY_URL> .
cp .env.example .env
```

Generate strong secrets and put them into `.env`:

```bash
python3 - <<'PY'
import secrets
print("SECRET_KEY=" + secrets.token_urlsafe(64))
print("POSTGRES_PASSWORD=" + secrets.token_urlsafe(24))
PY
```

Edit `.env` and set at minimum:

```dotenv
APP_ENV=production
DEBUG=false
SECRET_KEY=<64+ char random string>
POSTGRES_USER=kazoiltrans
POSTGRES_PASSWORD=<random password>
POSTGRES_DB=kazoiltrans
CORS_ORIGINS=https://kazoiltrans.kz,https://www.kazoiltrans.kz
PUBLIC_API_BASE_URL=/api/v1
VITE_DEMO_MODE=false
```

Never commit `.env`; it is already in `.gitignore`.

---

## 4. Domain configuration **[requires external access]**

Point the domain at the server and wait for DNS propagation:

```bash
dig +short kazoiltrans.kz      # must return the server IP
```

---

## 5. HTTPS with Let's Encrypt **[requires external access]**

Use Certbot's standalone/webroot flow on port 80 before the app is started, or nginx
after it is running.

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d kazoiltrans.kz -d www.kazoiltrans.kz \
  --agree-tos -m admin@kazoiltrans.kz --redirect
sudo certbot renew --dry-run
```

---

## 6. Build and startup

```bash
cd /opt/kazoiltrans
docker compose up -d --build
docker compose ps
docker compose logs -f backend
```

Stack layout:

| Service | Role | Exposed |
|---|---|---|
| `db` | PostgreSQL 16 | internal only |
| `backend` | FastAPI + Uvicorn | internal `8000` |
| `frontend` | Nginx serving the React build | internal `80` |
| `proxy` | Nginx reverse proxy | host `8080` → map to 80/443 in front |

On a single server, point the host web server (or a host-level nginx) at
`127.0.0.1:8080`, or simply publish port 80 directly by changing
`ports: - "${HTTP_PORT:-8080}:80"` to `- "80:80"` in `docker-compose.yml`.

Health check endpoint (from inside the network):

```bash
docker compose exec backend python -c \
  "import urllib.request;print(urllib.request.urlopen('http://127.0.0.1:8000/health').read().decode())"
```

---

## 7. Database migrations

Migrations are the authoritative schema mechanism (Alembic). The backend container runs
`alembic upgrade head` on every start; to run it manually:

```bash
docker compose exec backend alembic upgrade head
docker compose exec backend alembic current
docker compose exec backend alembic history
```

Check the migrated schema against the models (drift detection):

```bash
docker compose exec backend python scripts/check_schema.py
```

Create a new migration during development:

```bash
cd backend
.venv\Scripts\alembic.exe revision --autogenerate -m "add x"   # Windows
alembic revision --autogenerate -m "add x"                      # Linux/macOS
```

---

## 8. Initial administrator creation

There is **no default administrator password**. Bootstrap the first admin explicitly:

```bash
docker compose exec backend python -m app.cli.create_admin \
  --email admin@kazoiltrans.kz \
  --password "Choose-A-Strong-Password!1" \
  --full-name "MAХATOV ASLAN" \
  --role ADMIN
```

Optional: let the CLI generate a strong password and print it once:

```bash
docker compose exec backend python -m app.cli.create_admin \
  --email admin@kazoiltrans.kz --generate-password --full-name "Admin"
```

Optional demonstration content (clearly labelled as demo data):

```bash
docker compose exec backend python -m app.cli.seed --demo
```

Additional editors can be created from the admin panel (`/admin/users`, ADMIN role only)
or with the same CLI using `--role EDITOR`.

---

## 9. Health checks

| Check | Command | Expected |
|---|---|---|
| Backend health | `curl -s http://127.0.0.1:8080/health` | `{"status":"ok"}` |
| OpenAPI | `curl -s http://127.0.0.1:8080/openapi.json \| head -c 200` | JSON document |
| Swagger UI | browser → `http://127.0.0.1:8080/docs` | renders |
| DB connectivity | `docker compose exec db pg_isready -U kazoiltrans` | "accepting connections" |
| Containers | `docker compose ps` | all `healthy`/`running` |
| Disk usage | `docker system df` | review periodically |

---

## 10. Backup and restore

```bash
# --- Backup ---
mkdir -p ~/backups
docker compose exec -T db pg_dump -U kazoiltrans -d kazoiltrans | \
  gzip > ~/backups/kazoiltrans_$(date +%F_%H%M).sql.gz
tar czf ~/backups/media_$(date +%F_%H%M).tar.gz media/ 2>/dev/null || true

# --- Restore ---
gunzip -c ~/backups/kazoiltrans_2026-01-01_1200.sql.gz | \
  docker compose exec -T db psql -U kazoiltrans -d kazoiltrans
tar xzf ~/backups/media_2026-01-01_1200.tar.gz
```

Recommended cron (daily 03:15, keep 14 days):

```cron
15 3 * * * cd /opt/kazoiltrans && docker compose exec -T db pg_dump -U kazoiltrans kazoiltrans | gzip > ~/backups/db_$(date +\%F).sql.gz && find ~/backups -name 'db_*.sql.gz' -mtime +14 -delete
```

Restoring into a fresh volume: stop the stack, drop the volume, recreate it, then restore.

---

## 11. Update and redeployment

```bash
cd /opt/kazoiltrans
git pull --ff-only
docker compose build --pull
docker compose up -d
docker compose exec backend alembic upgrade head
docker image prune -f
```

Rollback: `git checkout <previous-tag>` then rebuild and `up -d` again. Database
migrations are forward-only — take a backup before deploying a schema change.

---

## 12. External requirements checklist

The following cannot be completed without access that is outside the repository:

- [ ] Domain registration and DNS A records → server IP **[requires external access]**
- [ ] TLS certificate issuance (Let's Encrypt) **[requires external access]**
- [ ] Server provisioning (VPS with the resources in §1) **[requires external access]**
- [ ] Production secrets (`SECRET_KEY`, `POSTGRES_PASSWORD`) generated and stored
- [ ] Verified company contact details (phone, email, address, working hours) entered
      in the admin panel — the platform intentionally ships with empty contact fields
      instead of invented values
- [ ] Verified fuel station list and coordinates entered in `/admin/stations`
      (existing entries are flagged `PENDING` verification)
- [ ] Confirmed office phone / e-mail domain (mailto + tel links) and legal pages
      required for advertising in Kazakhstan
- [ ] Backup target (off-site storage) for the daily database dump
- [ ] SMTP/transactional email provider if inquiry notifications are added later

---

## 13. Local production-mode verification

```bash
cd /opt/kazoiltrans
docker compose config          # validate the resolved configuration
docker compose build           # build both images
docker compose up -d
curl -s http://127.0.0.1:8080/health
```

The Docker daemon must be running for the commands above to work.
