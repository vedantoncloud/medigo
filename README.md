# MediGo

**Care, closer.** A pharmacy-led healthcare commerce platform prototype, built with React, TypeScript, Vite and Supabase.

## Repository structure

- `frontend/` — React storefront, account flows and responsive UI
- `backend/` — backend service workspace
- `database/` — Supabase/Postgres schema, hardening and smoke checks
- `docs/` — architecture and release-readiness notes

## Frontend development

From the repository root:

```bash
cd frontend
npm install
npm run dev
```

The production build runs all three checks:

```bash
npm run typecheck
npm run lint
npm run build
```

The build script runs TypeScript project checks and Oxlint before Vite builds the app.

### Environment

Set these Vite variables in the local environment or Vercel Preview environment:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (Supabase publishable/legacy anon key only)

Never put a Supabase service-role or secret key in frontend variables.

## Database migrations

Apply in this order to a fresh Supabase project:

1. `database/production_bootstrap.sql`
2. `database/production_hardening.sql`
3. `database/production_performance.sql`
4. `database/pharmacy_inventory_pricing.sql`
5. `database/pharmacy_price_audit_fix.sql`
6. `database/pharmacy_onboarding.sql`
7. `database/pharmacy_open_status.sql`
8. `database/create_order_with_prescription.sql`

Run `database/production_smoke_checks.sql` as the database owner after applying migrations. It checks RLS enablement, least-privilege grants, role-column protection, RPC execution grants and private storage. Run `database/order_flow_transactional_test.sql`, `database/pharmacy_onboarding_transactional_test.sql` and `database/rls_isolation_transactional_test.sql` for rollback-only tests of stock reservation/release, idempotency, prescription rejection, admin licence approval and customer/pharmacy cross-tenant isolation. These create synthetic records inside a transaction and roll them back; they do not replace two-account owner/non-owner authorization tests.

## Current release status

MediGo is a **development preview**, not an operating pharmacy or live ordering service.

- The storefront currently uses a small demo catalogue. Product images link to external reference assets and require commercial-use permission or approved replacements before public launch.
- Prices, live stock, delivery fees and pharmacy availability are not verified or represented as live.
- Cart and saved-item state are browser-local.
- Live order placement remains disabled until verified pharmacies, their inventory, prescription review, payment and fulfilment workflows are connected and tested.
- The order RPC now requires pharmacy-specific prices with a recent verification timestamp and source URL; rejected/cancelled orders release reserved stock.
- Prescription-required orders must include a private customer-owned upload; the prescription review row is created atomically with the order.
- Pharmacy applications accept private licence uploads; only an administrator can approve an application and provision a verified pharmacy role/profile.
- No real customers, medicines, pharmacies, inventory, orders or prescriptions are currently seeded in the connected database.
- Pharmacy/admin roles must be assigned through a controlled verification process; users cannot self-assign privileged roles.

## Release gates

Before public launch: secure pharmacy onboarding and licence verification, verified product/price data, owner/non-owner RLS tests with separate accounts, end-to-end prescription and order tests, payment/delivery partner integration, privacy and regulatory review, accessibility and browser QA, monitoring, backups and incident procedures.


## Medicine packaging and label gallery

- Apply `database/medicine_label_gallery.sql` after the production bootstrap and hardening scripts.
- Product details support separate front-pack and back-label images, active ingredient composition, excipients, manufacturer, and authoritative label source links.
- Each image must match the exact medicine, strength, dosage form and pack size; record its source and confirm reuse rights before publishing.
- Composition must be transcribed from the matching manufacturer label or another authoritative source. Do not infer ingredients from a brand name or a similar formulation.
- Existing single-image records are retained as front-image references. Missing back labels and unverified compositions are explicitly shown as pending rather than fabricated.
