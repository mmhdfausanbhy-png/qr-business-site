# QR BUSINESS Growth Platform — Product Blueprint

## Product direction
One merchant workspace combining QR Storefront, AI Content Studio, Sales Analytics and Growth Recommendations.

The core loop is: product data → content/campaign → trackable QR or link → customer visit → order → sales/profit analysis → next recommendation.

## Implementation status — 31 Dec 2026

- Phase 0: the static front-end prototype exists. Its metrics and campaign data remain demo-only.
- Phase 1: the first merchant database migration, tenant-scoped RLS policies, private product-cost table, local Supabase configuration, and pgTAP test suite have been added to the development branch.
- GitHub Actions has successfully validated the Supabase config, started a local Supabase stack, and applied the migration to a fresh local database.
- The latest successful database-quality run completed the pgTAP suite: **29 tests passed, 0 failures** (`Files=1, Tests=29, Result: PASS`).
- An earlier test run exposed a quoting error in three test statements; the statements were corrected, and the subsequent run passed.
- No hosted Supabase project is connected. No real merchant account, order, customer, or payment data is being stored.

The next implementation gate is to pass local database migrations and RLS tests, then build Supabase Auth and the owner-facing store setup/product-management screens. Do not merge or deploy the database foundation until those checks pass.

## Differentiators
- Closed-loop campaign attribution: campaign-specific QR/link codes connect each promotion to scans, product views, carts, orders and revenue.
- Gross-profit awareness: save product cost as well as selling price; report gross profit and gross margin, not revenue alone.
- Actionable growth suggestions: identify products with high views but low orders, popular basket combinations, weak channels and suitable bundle tests.
- Content tied to actual product, price, stock and merchant-approved offers.
- Consent-based customer retention: opt-in coupons/loyalty only; avoid collecting customer details without a clear purpose and permission.

## MVP roadmap
### Phase 0 — Front-end prototype
- Growth dashboard with clearly labelled sample metrics.
- Browser-only content template generator (not a live AI integration).
- Campaign attribution table with sample values.
- Demo-only profit and sales charts.
- No live accounts, customer data, payments or production orders.

### Phase 1 — Real merchant data
- Merchant registration and tenant-scoped user roles.
- Business profile, products, prices, cost and availability.
- QR campaign records and tracked redirect URLs.
- Orders and order items with server-side price snapshots.
- Event collection: scan, menu view, add-to-cart, checkout and paid/confirmed order.
- Dashboard: revenue, orders, average order value, gross profit, gross margin, product and channel performance.

### Phase 2 — AI Content Studio
- Connect a server-side AI provider; never expose API keys in browser code.
- Generate channel-specific captions, hooks, calls to action, calendars and image briefs.
- Use merchant-confirmed product, price, stock and offer data as constraints.
- Save versions, require merchant review before publishing, and record campaign IDs in links/QR codes.

### Phase 3 — Growth features
- Smart bundles and add-on recommendations based on basket combinations and margin.
- Campaign A/B comparison with sample-size caveats.
- Repeat-purchase coupons and loyalty with explicit customer opt-in.
- Weekly plain-language growth report with next actions.

## Suggested architecture
- Keep the current static HTML demo for the prototype; do not add a large framework only to improve this demo.
- Before live accounts/orders, migrate to a maintained app framework and PostgreSQL-backed service such as Supabase.
- Core entities: businesses, memberships, products, campaigns, tracking_events, orders, order_items, content_assets, promotions, consent_records.
- Every business-owned table must include business_id and enforce tenant isolation in the database (e.g. PostgreSQL Row Level Security). Never trust a business_id supplied only by the browser.
- Store order item name, unit price and cost snapshots at order time so historical reports do not change when products are edited.
- Use random, non-guessable campaign tokens for dynamic QR redirects. Never put personal or secret data inside QR URLs.
- Keep AI credentials server-side, apply rate limits, and require merchant approval before publishing content or activating discounts.
- Add privacy notice, data minimization, retention/deletion rules, backups, audit logs and security tests before production.

## KPI definitions
- Revenue = sum of confirmed/paid order totals; define treatment of refunds and discounts.
- Orders = count of confirmed/paid orders.
- Average order value (AOV) = revenue / orders.
- Gross profit = revenue excluding tax, minus cost of goods sold; define discounts, packaging, platform fees and delivery treatment explicitly.
- Gross margin = gross profit / net revenue.
- Campaign conversion = attributable confirmed orders / unique campaign visits. Keep scan counts and unique visits distinct.
- Only calculate ad ROAS when ad spend is recorded reliably.

## Monetization hypothesis
1. Free entry tier: basic storefront and limited active products/campaigns.
2. Monthly Growth plan: campaign tracking, more content generations and sales analytics.
3. Optional setup/content service: catalog setup and initial content pack.
4. Later add-ons: loyalty and advanced reporting.

Do not set subscription prices until 5–10 pilot merchants validate usage and willingness to pay. Never promise the platform guarantees more sales. Agreements and payment handling should be supported by an adult while the founder is under 18.

## Prototype limitations
The growth-studio.html page is a front-end demonstration. Metrics and the sample campaign table are fictional; content generation uses local templates only. It reads demo order records written by menu.html from Local Storage in the same browser and displays their campaign IDs, but does not use a shared database or provide production attribution. It does not connect to a live AI model or payment processing, and it does not generate production QR codes. Prove the workflow before paying for services or collecting customer information.
