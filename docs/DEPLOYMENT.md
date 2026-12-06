# Deployment Guide (MongoDB Atlas + Render + Vercel)

Order matters: database → backend → frontend → connect them.

## 0. Before you push to GitHub
* `server/.env` and `client/.env` must **not** be committed (the root `.gitignore` already ignores them). Run `git status` and confirm no `.env` is listed.
* If a real `.env` was ever shared or committed, change the Atlas database password and generate a new `JWT_SECRET`.
* Generate a strong secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## 1. MongoDB Atlas
1. Cluster → **Database Access**: create a user with a strong password (letters and digits only avoids URL-encoding problems).
2. **Network Access** → Add IP address → `0.0.0.0/0` (Render has changing IPs).
3. **Connect → Drivers** → copy the connection string, put your user/password in, and keep the database name `stylehub` before the `?`.

## 2. Backend on Render
1. Push the project to GitHub.
2. Render → **New → Web Service** → pick the repo.
3. Settings: **Root Directory** `server` · **Build Command** `npm install` · **Start Command** `npm start`.
4. **Environment** variables:
   `MONGO_URI`, `JWT_SECRET` (new long value), `JWT_EXPIRES_IN=7d`, `NODE_ENV=production`,
   `CLIENT_URL` (fill in after step 3; first put `http://localhost:5173`).
5. Deploy. Open `https://<your-service>.onrender.com/api/health` – you should see `"database": "connected"`.
6. Create the live data (run once from your own computer, with `server/.env` temporarily pointing to the Atlas database; `seed:products` is blocked when `NODE_ENV=production`, so leave it as `development` locally):
   `npm run seed:admin` · `npm run seed:products` · `npm run seed:demo`
   Free Render services sleep after inactivity: the first request can take ~50 seconds. Open the health URL before your demo.

## 3. Frontend on Vercel (or Netlify)
1. Vercel → **Add New → Project** → same repo.
2. **Root Directory** `client` · Framework **Vite** (auto-detected) · Build `npm run build` · Output `dist`.
3. Environment variable: `VITE_API_URL` = `https://<your-service>.onrender.com/api`
4. Deploy. `client/vercel.json` already makes page refreshes work on routes like `/orders`.
   (Netlify: create `client/public/_redirects` containing `/*  /index.html  200`.)

## 4. Connect them
1. Copy the Vercel address (e.g. `https://stylehub.vercel.app`, no trailing slash).
2. Render → Environment → set `CLIENT_URL` to it (several addresses can be comma separated) → the service redeploys.
3. Test on the live site: register, add to cart, checkout, then log in as admin.
4. In Postman set `baseUrl` to the Render URL + `/api` and re-run the collection against production.

## Common problems
| Symptom | Fix |
|---|---|
| Browser console: CORS error | `CLIENT_URL` on Render must exactly match the Vercel address (https, no trailing `/`) |
| "Cannot reach the server" | Render is asleep (wait, retry) or `VITE_API_URL` is wrong – it must end with `/api`; redeploy Vercel after changing it |
| Health shows `disconnected` / crash on start | Wrong `MONGO_URI`, Atlas user/password, or Network Access not `0.0.0.0/0` |
| Login works locally but not live | Seeds were not run against the Atlas database |
| Page refresh gives 404 on Vercel | `vercel.json` missing from the `client` folder |
