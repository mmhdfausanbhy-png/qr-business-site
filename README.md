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

Open `http://127.0.0.1:5500/index.html` to try the static catalog demo. To test merchant accounts locally, start Supabase, create the ignored `supabase-config.js` from the example, and follow [Merchant Authentication Setup](docs/AUTH-SETUP.md).

## Merchant accounts and workspace

- `merchant-auth.html` — email sign-up, sign-in, email confirmation callback, forgot password, and password recovery.
- `merchant-dashboard.html` — protected merchant workspace, membership-based store list, store creation, and tenant-scoped product CRUD for owners/managers.
- `supabase-client.js` — shared Supabase client; browser config is read from a local, ignored `supabase-config.js`.
- `merchant.css` — responsive account and workspace styling.

See [Merchant Authentication Setup](docs/AUTH-SETUP.md) before connecting a Supabase project. The account UI is implemented, but no hosted project is configured and no real account flow has been tested against a hosted service.

## Merchant database foundation

The `supabase/migrations` folder contains the tenant-scoped merchant schema, with Row Level Security and roles for owners, managers, and staff. The pgTAP test file is `supabase/tests/merchant_foundation.test.sql`. GitHub Actions has verified the migration on a fresh local database and all 29 database tests passed.

This remains a development foundation only. No hosted or production database has been changed. See [Merchant Platform Foundation](docs/MERCHANT-PLATFORM-FOUNDATION.md) for the data model and security boundaries.

## Important demo limitations

This is a static front-end demonstration, not a live ordering service. Demo orders are stored only in the visitor's browser Local Storage. They are not sent to a store and do not synchronize across devices.

On the `menu.html` demo, use sample information only; do not enter customer details, passwords, or payment information there. The separate merchant account pages are designed for Supabase Auth credentials after a project has been configured. No payment processing is connected.

The sample catalog illustrates both restaurant products and general retail items. The merchant account screens and store-creation flow are implemented but require a Supabase project and local configuration before use. Product CRUD is implemented for merchant owners/managers and protected by RLS. Category management, product image uploads, staff invitations, production order delivery, and production analytics are not connected.

Product photos currently load from third-party Unsplash image URLs. Their licensing, commercial-use suitability, and long-term availability must be reviewed and cleared before commercial use.

## Production readiness

Do not use this demo to accept real customer orders. A production release requires a deployed backend, tenant-isolation and authorization tests, secure authentication, server-side validation, abuse/rate-limit controls, operational monitoring, backups, privacy review, and end-to-end testing.
