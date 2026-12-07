# Don Remolo backend

Independent Express/TypeScript modular monolith inside the frontend repository. No frontend changes.

## Local Docker CLI
From this directory: copy .env.example to .env; replace JWT_SECRET and ADMIN_PASSWORD with unique random secrets; set ADMIN_EMAIL. Run docker compose -f docker.yml up -d --build. Inspect docker compose -f docker.yml logs -f api. API binds to 127.0.0.1:4000; PostgreSQL is not published to host. Data persists in postgres_data. Schema and initial demo data are applied on startup; admin seed is insert-only, not password rotation.

## Endpoints
- GET /health, GET /ready
- POST /api/v1/auth/login {email,password}; GET /api/v1/auth/session with Bearer token
- GET /api/v1/inventory/catalog (public)
- GET /api/v1/inventory/stock (admin)
- POST /api/v1/inventory/categories, /products, /supplies; PUT /api/v1/inventory/business (admin)
- POST /api/v1/orders {id: UUID, phone: international format, items:[{productId,size,quantity}]} (public demo)
- GET /api/v1/orders?phone=... (admin, latest 200)
- PATCH /api/v1/orders/:id/status {status} (admin)
- /ws: notifications only; admin clients send {"type":"authenticate","token":"..."} after opening. Refetch REST on events/reconnection. Browser origin must match FRONTEND_ORIGIN.

## Render / Neon
Root directory donRemolo-backend. Build: npm install && npm run build. Start: npm run migrate && npm run seed-admin && npm start (seed needs credentials; insert only). Set DATABASE_URL to Neon connection string with TLS, FRONTEND_ORIGIN to exact frontend HTTPS origin, JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD. Render supplies PORT. Health /health.

## Limitations
Initial demonstration only. Public checkout directly creates a demo order and consumes stock, not verified WhatsApp delivery or acceptance. Do not expose for actual commercial orders before adding abuse controls, acceptance/cancellation workflow, authentication frontend, privacy handling, complete recipes, real prices and tests. No real WhatsApp API, upload service, frontend integration, lockfile or executed build yet. Recipes and initial stock are illustrative. Existing category/product seed inserts are idempotent but schema.sql is not a versioned migration system. Image references are filenames only. Client logout discards token; no server revocation before expiry. Model/service separation is partial: transactional SQL resides in services where needed. Controller files use singular controller.ts. Orders list capped at 200. Demo availability is for smallest size; final checkout checks exact size and stock. One backend instance only for WebSocket notifications.
