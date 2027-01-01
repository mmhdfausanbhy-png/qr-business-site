# QR BUSINESS — MVP Architecture

Status: implementation plan for the Development MVP. This document distinguishes implemented foundations from planned order functionality.

## Product scope

QR BUSINESS is a multi-tenant restaurant and small-business platform. A merchant self-registers, creates a store, manages its public menu, and shares a store-specific QR link. A customer can either browse and place an online order, or use the menu and request staff assistance. The same responsive web application supports mobile, tablet, and desktop.

## Architecture

- Frontend: existing static HTML, CSS, and browser ES modules in this repository. Keep the current stack for the MVP; do not migrate frameworks during the first delivery.
- Authentication: Supabase Auth email/password with email confirmation and recovery.
- Application data: Supabase PostgreSQL.
- Authorization: Row Level Security (RLS) on every exposed tenant table. Every merchant-owned record is scoped to a business/store ID and checked against business_memberships.
- Public storefront: read-only access to published store profiles and available products. Customers must not receive access to merchant dashboard data.
- Order submission: server-side validation and price snapshots. Never trust browser-submitted prices or totals.
- QR links: store-specific public URL using a non-secret store slug. QR codes contain only the public URL, never customer information or credentials.

## Existing implementation

The current development branch already includes:
- businesses, business_memberships, product_categories, products, and product_costs.
- RLS enabled for all five tables.
- Owner, manager, and staff membership roles.
- Store creation through the create_business RPC.
- Email signup, sign-in, email confirmation callback handling, password recovery, and sign-out UI.
- Merchant store listing and product create/read/update/delete flows.
- A static sample catalog and a local-browser-only demo order flow.

The public demo order is not a real order and does not reach a merchant. A separate public storefront page now loads only published stores and available products through the existing public RLS policies. It does not accept orders or staff-call requests yet. Hosted Auth email journeys and the public staging URL still require end-to-end verification.

## Planned MVP modules

1. Merchant account: signup, email verification, login, logout, password recovery.
2. Store profile: name, public slug, type, description, contact details, publication state.
3. Menu management: categories, products, prices, availability, and product images.
4. Public storefront: responsive menu loaded by store slug; show only published stores and available products. Initial implementation is in `store.html`, `storefront.js`, `storefront.css`, and `storefront-utils.mjs`.
5. QR management: generate/download a QR code for the public store URL.
6. Customer actions: (a) submit an online order, or (b) request staff assistance without creating a food order.
7. Merchant orders: view incoming orders and update their status.

## Planned order data model

- orders: store ID, public order reference, mode (online_order or call_staff), table label, customer contact fields only when necessary, status, server-calculated total, timestamps.
- order_items: order ID, store ID, product ID when retained, product-name snapshot, unit-price snapshot, quantity, line-total snapshot.

Order item snapshots preserve historical order details if a merchant later edits a product. A call-staff request has no order items and must be distinguishable from an online order.

## Security rules

- Never expose Supabase Secret or service_role keys in browser code, GitHub, screenshots, or chat.
- Never trust a business_id, price, total, or role supplied by the browser as proof of authorization.
- Keep tenant isolation in PostgreSQL RLS, not only in frontend filters.
- Do not grant anonymous users direct read access to private orders or order items.
- Public order submission must validate that the store is published, products belong to that store, products are available, and quantities are within limits. Calculate prices from database records and store snapshots.
- Apply abuse controls (rate limits / CAPTCHA where appropriate), privacy notice, data retention, and monitoring before production.

## Delivery gates

- Gate A — merchant foundation: Auth, store creation, and product CRUD tested in a Development environment.
- Gate B — public menu: published store lookup, product display, and QR route tested on mobile and desktop.
- Gate C — ordering: online order and call-staff request tested with server-side validation and tenant-isolation tests.
- Gate D — release: staging browser tests, email delivery, accessibility, abuse controls, backup and privacy review. Production remains blocked until these gates pass.