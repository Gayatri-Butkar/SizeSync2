# SizeSync deployment guide

This repository deploys as two services: the Expo web export on Vercel and the Express API on Railway.

## 1. Deploy the API on Railway

1. Create a Railway project and choose Deploy from GitHub repo.
2. Select `Gayatri-Butkar/SizeSync2`. Keep the service root directory at the repository root (`/`).
3. Railway reads `railway.json` for build, start and health-check commands.
4. Add a Railway Volume mounted at `/data`. Keep one API replica when using SQLite.
5. Add these service variables:
   - `NODE_ENV=production`
   - `PORT=4000` (Railway may inject its own PORT; the app uses the injected value)
   - `DATABASE_URL=file:/data/sizesync.db`
   - `UPLOAD_DIR=/data/uploads`
   - `JWT_SECRET` = a long, unique random secret (at least 32 random bytes; do not reuse a password)
6. Deploy. Wait for the health check at `/api/health` to pass.
7. Copy the public Railway domain, for example `https://your-api-domain.up.railway.app`.

The API startup command runs Prisma db push before starting the server. The volume preserves SQLite data and uploaded files across restarts/deployments. Do not run multiple replicas against the same SQLite file.

## 2. Deploy the web app on Vercel

1. Import the same GitHub repository into Vercel.
2. Keep the project root directory at the repository root. The checked-in `vercel.json` supplies the Expo web build command and output directory.
3. Add the environment variable `EXPO_PUBLIC_API_URL` with the Railway public API origin (no trailing slash), e.g. `https://your-api-domain.up.railway.app`.
4. Deploy and open the generated Vercel URL.

If the Railway URL changes, update `EXPO_PUBLIC_API_URL` in Vercel and redeploy the web app.

## 3. Promote the first administrator

Register your own account through the deployed web app first. Then, in the Railway service shell, run the workspace command from the repository root:

```sh
npm run admin:promote --workspace @sizesync/api -- your-email@example.com
```

Restart the API service, then sign out and sign back in on the website. Do not make public customers administrators.

## Important launch limitations

- Checkout currently creates unpaid orders. No payment provider or verified payment webhook is connected. Do not collect real payments or describe orders as paid.
- SQLite is appropriate for a small single-instance demonstration. For production traffic or multiple API replicas, migrate to managed PostgreSQL.
- Uploaded product images are stored on the Railway volume. This is suitable for a small prototype; object storage/CDN is preferable for a larger launch.
- Live courier GPS tracking, email verification, password reset, rate limiting, token revocation and formal privacy-retention controls are not implemented.
- Before accepting real customers, test registration, login, admin access, product image upload, size recommendations, checkout, stock restoration on cancellation, and order status updates against the deployed services.
