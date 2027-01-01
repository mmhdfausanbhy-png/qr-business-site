# QR BUSINESS

A mobile-first, static website concept for QR menus and digital product catalogs.

## Demo pages

- `index.html` — QR BUSINESS overview for restaurants and general retailers.
- `menu.html` — interactive sample catalog covering food, drinks, and general retail products.

## Run locally

Serve the repository over HTTP so browser modules work, for example:

```bash
python -m http.server 5500
```

Open `http://127.0.0.1:5500/index.html` to try the static catalog demo. The merchant pages use the connected Supabase Development project by default. The optional ignored `supabase-config.js` file can override the public Development configuration for local testing.

## Merchant accounts and workspace

- `merchant-auth.html` / `merchant-auth.js` — email sign-up, sign-in, email confirmation callback, forgot password, and password recovery.
- `merchant-dashboard.html` / `merchant-dashboard.js` — protected merchant workspace, membership-based store list, store creation, and tenant-scoped product CRUD for owners/managers.
- `supabase-client.js` — shared Supabase client, config validation, and session persistence.
- `supabase-config.public.js` — Project URL and modern Publishable key for the Development project. A Publishable key is designed for browser exposure and relies on RLS/grants for authorization.
- `supabase-config.js` — optional local-only override; ignored by Git and must never contain a secret/service-role key.
- `merchant.css` — responsive account and workspace styling.

The Cloud Development project is connected at the client-configuration layer. Email confirmation, real inbox delivery, and browser-based Auth journeys still require end-to-end verification before public account registration is enabled. See [Merchant Authentication Setup](docs/AUTH-SETUP.md).

## Merchant database foundation

The `supabase/migrations` folder contains the tenant-scoped merchant schema, with Row Level Security and roles for owners, managers, and staff. The pgTAP test file is `supabase/tests/merchant_foundation.test.sql`. GitHub Actions verifies the migration and RLS behavior on a fresh local Supabase database.

The hosted project is a Development database, not Production. All five merchant tables have RLS enabled. The privileged store-creation implementation lives in the non-exposed `private` schema, while the browser-facing `public.create_business` RPC is a `SECURITY INVOKER` wrapper. The Development database currently contains no merchant records.

See [Merchant Platform Foundation](docs/MERCHANT-PLATFORM-FOUNDATION.md) for the data model and security boundaries.

## Important demo limitations

This is a static front-end demonstration, not a live ordering service. Demo orders are stored only in the visitor's browser Local Storage. They are not sent to a store and do not synchronize across devices.

On the `menu.html` demo, use sample information only; do not enter customer details, passwords, or payment information there. Merchant pages are connected to Supabase Auth and the Development database, but should not be used for real merchant data until email, Auth, multi-tenant, and CRUD end-to-end checks are complete. No payment processing or production order delivery is connected.

Category management, product image uploads, staff invitations, production order delivery, and production analytics are not connected.

Product photos currently load from third-party Unsplash image URLs. Their licensing, commercial-use suitability, and long-term availability must be reviewed and cleared before commercial use.

## MVP architecture

See [MVP Architecture](docs/MVP-ARCHITECTURE.md) for the planned multi-tenant system, feature sequence, order model, and security gates.

## Production readiness

Do not use this demo to accept real customer orders. A production release requires a separate production environment, reviewed tenant-isolation and authorization tests, secure authentication and email delivery, server-side validation, abuse/rate-limit controls, operational monitoring, backups, privacy review, and browser end-to-end testing.
