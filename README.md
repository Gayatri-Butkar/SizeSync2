# SizeSync

SizeSync is a mobile-first clothing commerce app focused on helping customers shop with better size confidence.

## Repository structure

- `apps/mobile` — Expo Router / React Native customer and admin application.
- `services/api` — TypeScript, Express and Prisma REST API.
- `services/api/prisma` — SQLite schema, seed data and local admin tooling.
- `docs` — architecture and local test instructions.

## Implemented flows

- Registration, login, token-based sessions and customer profile.
- Product catalogue, category filters, search, product detail and wishlist.
- Saved body measurements for T-shirts and jeans.
- Cart with size variants, stock checks and quantity management.
- Checkout creates a pending order; customer order history.
- Admin product and variant management, manually entered size charts with explicit verification, safe product archiving, customer directory, order fulfilment and analytics (orders, unpaid order value, product units and low-stock sizes).
- Admin Studio light/dark appearance preference, saved on the device.
- Customer order-progress timeline based on store fulfilment statuses; no live courier GPS tracking is claimed.
- Camera Fit Lab: capture a flat-lay garment photo, calibrate against a known physical reference and estimate one garment dimension using manually selected points.

## Sizing safety

- Body measurements and garment measurements are stored separately.
- Recommendations use only verified BODY charts compatible with the exact category, subcategory, gender and fit.
- Product-specific verified charts take priority over brand-level charts.
- The system refuses to guess when no compatible verified chart or required measurement exists.
- Camera Fit Lab does not claim to infer physical scale from camera distance alone. Its flat-lay estimate is not a body measurement and is not used as a size recommendation.

## Quick start

Use Node.js 20 LTS or newer. From the repository root:

```cmd
npm install
if not exist .env copy .env.example .env
```

Set a unique random `JWT_SECRET` in `.env`, then run:

```cmd
npm run db:generate
npm run db:push
npm run db:seed
npm run dev:api
```

In a second terminal:

```cmd
npm run dev:mobile -- --web --clear
```

See the [deployment guide](docs/DEPLOYMENT.md), [Local setup and end-to-end test guide](docs/LOCAL_TESTING.md) and [Architecture notes](docs/ARCHITECTURE.md).

## Current limitations

- No live payment gateway is connected. Checkout is explicitly unpaid until a payment provider and verified webhook flow are implemented.
- Product images are entered as image URLs; managed image uploads are not yet configured.
- Camera measurement is a calibrated flat-lay dimension helper, not automated body scanning.
- Email verification, password reset, token revocation/refresh rotation, rate limiting, production hosting and privacy retention controls remain deployment work.
- Demo seed products are placeholders. Add real products and source-verified size charts in Admin Studio before using recommendations with customers.
