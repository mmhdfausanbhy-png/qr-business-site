# QR BUSINESS

A mobile-first, static website concept for QR menus and digital product catalogs.

## Demo pages

- `index.html` — QR BUSINESS overview for restaurants and general retailers.
- `menu.html` — interactive sample catalog covering food, drinks, and general retail products.

## Run locally

Open `index.html` in a modern web browser, then select **ดูเมนูตัวอย่าง** to try the catalog. No build tools or package installation are required.

## Merchant database foundation

The `supabase/migrations` folder contains the first tenant-scoped merchant schema, with Row Level Security and role-based access for owners, managers, and staff. The pgTAP test file is in `supabase/tests/merchant_foundation.test.sql`.

This is a development foundation only. It has not been connected to a hosted Supabase project or applied to a live database. See [Merchant Platform Foundation](docs/MERCHANT-PLATFORM-FOUNDATION.md) for the data model, security boundaries, and local validation steps.

## Important demo limitations

This is a static front-end demonstration, not a live ordering service. Demo orders are stored only in the visitor's browser Local Storage. They are not sent to a store and do not synchronize across devices.

Please use sample information only. Do not enter personal information, passwords, or payment details. No payment processing is connected.

The sample catalog illustrates both restaurant products and general retail items. Product management, store accounts, role permissions, a live database, production order delivery, and an authenticated store dashboard are not connected.

Product photos currently load from third-party Unsplash image URLs. Their licensing, commercial-use suitability, and long-term availability must be reviewed and cleared before commercial use.

## Production readiness

Do not use this demo to accept real customer orders. A production release requires a deployed backend, tenant-isolation and authorization tests, secure authentication, server-side validation, abuse/rate-limit controls, operational monitoring, backups, privacy review, and end-to-end testing.
