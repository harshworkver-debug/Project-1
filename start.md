Everything's already running right now via Docker Compose. Here's how to run it (or restart it later):

Option A — Docker Compose (what's already running)
From the project root:


cd /home/webmob/snap/projects/harsh/Project-1
docker compose up -d
That builds/starts 3 containers: mongo, backend (Node/Express on :8000), frontend (Nginx serving the React build on :3000).

App: http://localhost:3000
API: http://localhost:8000/api
Admin login: admin@carbonclarity.io / Admin@12345
Useful commands:


docker compose logs -f backend      # tail backend logs
docker compose ps                   # check container status
docker compose down                 # stop everything
docker compose up -d --build        # rebuild after code changes
Rebuild only one service after editing its code:


docker compose up -d --build backend    # after backend-node/ changes
docker compose up -d --build frontend   # after frontend/ changes
Option B — Run locally without Docker (faster iteration)
1. MongoDB — need one running locally, e.g.:


docker run -d --name local-mongo -p 27017:27017 mongo:7
2. Backend:


cd backend-node
cp .env.example .env      # edit MONGO_URL=mongodb://localhost:27017 if needed
npm install
npm run dev                # nodemon, http://localhost:8000
3. Frontend:


cd frontend
echo "REACT_APP_BACKEND_URL=http://localhost:8000" > .env.local
yarn install
yarn start                 # http://localhost:3000
Since Docker is currently running and using the local port 3000/8000, stop it first (docker compose down) if you switch to Option B, to avoid port conflicts.
