# Roamly — Travel Buddy

Roamly helps travelers discover people heading to similar destinations, share itineraries, request to join trips, and build trust through post-trip reviews.

## Stack

- **Web:** Next.js App Router, React, TypeScript, Tailwind CSS 4, ShadCN UI
- **API:** FastAPI, Pydantic, SQLAlchemy 2.0, Alembic
- **Database:** PostgreSQL (SQLite is the default for local development)
- **Authentication:** Argon2 password hashing and signed JWTs in HttpOnly cookies
- **Payments/media/maps:** Stripe, Cloudinary, and Google Maps are configured through environment variables

## Run locally

Requirements: Node.js 20+, Python 3.12+, and PostgreSQL for a production-like database.

1. Copy `backend/.env.example` to `backend/.env`; set a strong `SECRET_KEY`. The example uses SQLite for local development.
2. Copy `frontend/.env.example` to `frontend/.env.local`.
3. Start the API from the `backend` directory:

   ```powershell
   python -m pip install -e ".[dev]"
   alembic upgrade head
   uvicorn app.main:app --app-dir src --reload
   ```

4. Start the web app from `frontend`:

   ```powershell
   npm install
   npm run dev
   ```

5. Open `http://localhost:3000`. Interactive API documentation is available at `http://localhost:8000/api/v1/docs`.

The local API creates tables automatically by default. Alembic migrations should be used for deployment; set `AUTO_CREATE_TABLES=false`.

## Neon PostgreSQL

The API uses SQLite only for local development. For production, create a Neon database through the Vercel Marketplace integration or Neon Console. Use Neon's pooled `DATABASE_URL` (the hostname includes `-pooler`) for the running API and its direct `DATABASE_URL_UNPOOLED` for Alembic migrations. The backend normalizes Neon's standard `postgresql://` URLs to the installed psycopg 3 driver and requires TLS for production database connections.

Vercel's Neon integration adds these values to the Vercel project where you install it. This project deploys the Next.js frontend separately from FastAPI, so the frontend's Vercel environment does not automatically configure the backend. Install the integration on the FastAPI Vercel project and enable its Production environment; never put database URLs in `NEXT_PUBLIC_*` variables or browser code.

The backend's `pyproject.toml` configures Vercel's FastAPI entrypoint. Set the Vercel project root to `backend` and configure production `ENVIRONMENT`, `SECRET_KEY`, `FRONTEND_ORIGIN`, `COOKIE_SECURE=true`, `AUTO_CREATE_TABLES=false`, and HTTPS Stripe return URLs. The Neon integration supplies pooled `DATABASE_URL` and direct `DATABASE_URL_UNPOOLED`. Run `alembic upgrade head` from a trusted environment configured with the production variables before serving traffic; Vercel CLI redacts sensitive values when pulling them, so do not use its placeholder values for migrations.

## Admin access

Register a regular account, then from `backend` run:

```powershell
python -m app.promote_admin your-email@example.com
```

Admin operations are protected server-side and are never granted through the public registration endpoint.

## API conventions

All application endpoints use the `/api/v1` prefix, resource-based names, standard HTTP methods, JSON request/response bodies, and explicit status codes. The main resources are `/auth`, `/users`, `/travel-plans`, `/reviews`, `/notifications`, `/trip-photos`, `/billing`, and `/admin`.

## External services

- **Stripe:** Set the secret key, webhook secret, monthly/yearly Price IDs, and one-time verified-badge Price ID. Configure Stripe to send subscription and checkout events to `/api/v1/billing/webhook`.
- **Cloudinary:** Set the three Cloudinary credentials. Signed uploads are issued by the API; the API secret is never returned to the browser.
- **Google Maps:** Set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` for interactive traveler markers. Members can add approximate city-center coordinates to their profile; public coordinates are rounded to one decimal place. The Explore page keeps a setup preview when no key is configured.

Do not commit `.env` files or share secrets in chat. The `.env.example` files contain placeholders only.

## Deploy

Deploy `frontend` as a separate Vercel project with `NEXT_PUBLIC_API_URL=/api/v1` and server-side `API_PROXY_ORIGIN` set to the API's HTTPS origin. The Next.js rewrite proxies browser API calls through the frontend origin, keeping `SameSite=Lax` session cookies first-party even when using Vercel's default domains. Deploy the FastAPI service as a Vercel Python Function from the `backend` project root. The API refuses production settings with HTTP public URLs, sends an HSTS header, and allows credentialed CORS only from the configured frontend origin. Unsafe browser requests must include the configured `Origin` (or a matching `Referer`); the signed Stripe webhook is exempt from this browser CSRF check.

The app cannot provision TLS certificates or force HTTPS at the hosting edge: enable HTTPS and HTTP-to-HTTPS redirects in the frontend/API hosting provider, and trust forwarded proxy headers only from that provider's known proxy addresses.

## Quality checks

```powershell
# From frontend
npm run lint
npm run build

# From backend
pytest
ruff check src tests migrations
```
