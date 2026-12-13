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

1. Copy `backend/.env.example` to `backend/.env`; set a strong `SECRET_KEY` and a PostgreSQL `DATABASE_URL`. For a quick local start, leave `DATABASE_URL` unset to use SQLite.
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

Deploy `frontend` as the Vercel project root and set `NEXT_PUBLIC_API_URL` to the deployed API's `/api/v1` URL. Deploy the FastAPI service separately to an ASGI-capable host, configure PostgreSQL and the backend environment variables, set `FRONTEND_ORIGIN` to the deployed site, use a unique `SECRET_KEY`, set `COOKIE_SECURE=true` and `AUTO_CREATE_TABLES=false`, then run `alembic upgrade head`. Add the production frontend origin to CORS before launch.

## Quality checks

```powershell
# From frontend
npm run lint
npm run build

# From backend
pytest
ruff check src tests migrations
```
