# Running Carbon Clarity on a t2.micro (no Docker)

Target: AWS t2.micro (1 vCPU, 1GB RAM). Docker is skipped — the frontend is
built to static files and served by nginx, which also reverse-proxies `/api`
to the Node backend. MongoDB is offloaded to Atlas so it doesn't compete for
RAM with Node/nginx.

## 1. Swap space (optional, but cheap insurance)

The frontend build now happens on your own machine (step 6), not on the
server, so the main memory-hungry step is gone. The backend's
`npm install --omit=dev` only pulls ~20MB across 7 lean packages and
shouldn't need it. Still, a small swapfile is cheap insurance against
Node/nginx memory spikes — skip this if disk space is already tight:

```bash
sudo fallocate -l 1G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 2. MongoDB — Atlas free tier

Running `mongod` locally alongside Node + nginx on 1GB RAM is unreliable.

1. Create a free M0 cluster at mongodb.com
2. Add the server's IP (or `0.0.0.0/0` for simplicity) to the Atlas IP allowlist
3. Copy the connection string — used as `MONGO_URL` below

## 3. Install Node.js + nginx + git

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs nginx git
```

## 4. Get the code onto the server

```bash
mkdir -p /home/ubuntu/harsh
cd /home/ubuntu/harsh
git clone <your-repo-url> Project-1
cd Project-1
```

## 5. Backend — configure and run with pm2

```bash
cd ~/harsh/Project-1/backend-node
npm install --omit=dev
cp .env.example .env
nano .env
```

Set in `.env`:
```
PORT=8000
MONGO_URL=<your Atlas connection string>
DB_NAME=carbon_clarity
JWT_SECRET=<generate a real random secret>
ADMIN_EMAIL=admin@carbonclarity.io
ADMIN_PASSWORD=<change this>
CORS_ORIGINS=http://<your-server-ip>
```

Run under pm2 so it restarts on crash/reboot:
```bash
sudo npm install -g pm2
pm2 start src/server.js --name carbon-clarity-api
pm2 save
pm2 startup   # run the command it prints, to enable on-boot start
```

## 6. Frontend — build locally with yarn, ship only the output

Don't build on the t2.micro. `node_modules` for this frontend runs ~400MB+
(CRA/webpack toolchain + 27 Radix packages + recharts etc.) and building
there wastes disk/RAM the server doesn't have. It's also yarn-managed —
this repo's `package.json` has a `resolutions` field, which is yarn-only
syntax (npm ignores it), so npm can hoist mismatched transitive versions
(`react-refresh`, `ajv`, etc.) that yarn resolves correctly. Building with
yarn sidesteps all of that.

**Requires Node ≥20** (`react-router@7.15.0` and others in this stack
require it — check with `node --version`; use `nvm install 20 && nvm use 20`
if you're on an older system Node).

**On your own machine:**

```bash
cd frontend
rm -f .env.local                                  # see warning below
rm -rf build                                       # never trust a leftover build/
echo "REACT_APP_BACKEND_URL=" > .env.production   # empty = relative /api, same-origin
yarn install
NODE_ENV=production yarn build
```

> **Always delete `.env.local` and `build/` before rebuilding.** CRA loads
> env files in this priority order: `.env.production.local` > `.env.local`
> > `.env.production` > `.env` — and `dotenv` never overrides a variable
> that's already set. So if a stale `.env.local` sets `REACT_APP_BACKEND_URL`
> (e.g. to a local dev port like `http://localhost:9000`), it silently wins
> over `.env.production` even though `.env.production` looks more specific
> to this build. The bundle will bake in the wrong URL with no error or
> warning — the build succeeds, it just calls the wrong backend at runtime.
> Deleting `build/` first also avoids ever shipping a stale bundle from an
> earlier, differently-configured build.
>
> To verify a build baked in the right thing before shipping it:
> ```bash
> grep -o 'localhost:[0-9]*' build/static/js/main.*.js && echo "STALE - rebuild" || echo "clean"
> ```

> **Why `NODE_ENV=production` explicitly:** `craco.config.js` decides
> whether to enable a dev-only visual-editing plugin based on
> `process.env.NODE_ENV !== "production"`. If your shell has `NODE_ENV`
> exported to anything else (e.g. `local`, `development` — check with
> `echo $NODE_ENV` / `grep NODE_ENV ~/.bashrc`), craco's own fallback
> (`NODE_ENV = NODE_ENV || 'production'`) won't override it, the dev
> plugin gets wrongly enabled, and the build fails with:
> `React Refresh Babel transform should only be enabled in development
> environment`. Passing it explicitly on the command line always wins
> regardless of what's exported in your shell.

This produces `frontend/build/` — a few MB of static HTML/JS/CSS. That's
the only thing the server needs; it never needs `node_modules` for the
frontend at all.

**Copy just that folder to the server:**

```bash
scp -r build ubuntu@<server-ip>:~/harsh/Project-1/frontend/build
```

(Or `rsync -avz build/ ubuntu@<server-ip>:~/harsh/Project-1/frontend/build/` if
you're re-syncing after a rebuild.)

## 7. nginx — serve the build, proxy /api

```bash
sudo nano /etc/nginx/sites-available/carbon-clarity
```

```nginx
server {
    listen 80;
    server_name _;
    root /home/ubuntu/harsh/Project-1/frontend/build;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/carbon-clarity /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

## 8. EC2 security group

Open inbound port **80** (HTTP) to `0.0.0.0/0`. Port 8000 stays private —
nginx reaches it over `127.0.0.1`.

## 9. Verify

- `http://<your-server-ip>/` loads the app
- Log in as admin: `admin@carbonclarity.io` / whatever you set `ADMIN_PASSWORD` to
- `/api/` requests succeed with no CORS errors (same-origin via the nginx proxy)

## Redeploying after code changes

```bash
# backend — on the server
cd ~/harsh/Project-1/backend-node && git pull && npm install --omit=dev && pm2 restart carbon-clarity-api

# frontend — on your local machine
cd frontend && git pull && rm -f .env.local && rm -rf build && yarn install && NODE_ENV=production yarn build
scp -r build ubuntu@<server-ip>:~/harsh/Project-1/frontend/build
# nginx serves the new build/ automatically, no restart/reload needed
```

## Useful commands

```bash
pm2 logs carbon-clarity-api      # tail backend logs
pm2 status                       # check process state
sudo systemctl status nginx      # check nginx state
sudo tail -f /var/log/nginx/error.log
```
