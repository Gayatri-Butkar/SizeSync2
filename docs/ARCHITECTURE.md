# SizeSync architecture

## Applications
- apps/mobile: Expo Router / React Native customer application.
- services/api: TypeScript and Express REST API.
- Root npm workspaces coordinate local development.

## Initial API
- GET /api/health: service health.
- GET /api/products: product listing.
- GET /api/products/:id: product detail.
- POST /api/sizing/measurements/validate: validate submitted body measurements.

## Sizing data rules
1. Store body measurements separately from garment measurements.
2. Prefer a product-specific verified chart over a brand-level chart.
3. Never reuse a chart across unrelated categories, subcategories, genders, or fits.
4. Never recommend a size without a verified compatible chart and required measurements.
5. Label values as measured, estimated, or unavailable.
6. Photo measurement needs a known scale/reference calibration. Camera distance alone cannot establish physical scale.

## Local development
Install Node.js LTS, then run npm install at repository root.
API: npm run dev:api (http://localhost:4000)
Mobile: npm run dev:mobile
For a physical phone, set EXPO_PUBLIC_API_URL to your computer LAN IP, not localhost.

## Milestones
1. Clean app/API foundation.
2. Authentication, profiles, catalogue and product details.
3. Cart, checkout, order lifecycle and sandbox payment.
4. Verified size-chart library and recommendation engine.
5. Camera-assisted garment measurement and calibration.
6. Admin workflows, automated tests and deployment.


## Database (current milestone)
- Local development uses SQLite through Prisma so the app can run without installing a database server.
- The Prisma schema is in `services/api/prisma/schema.prisma`.
- Core tables: User, Brand, Product, ProductVariant, SizeChart, SizeChartRow, Measurement, Cart, CartItem, Order and OrderItem.
- Money is stored as integer paise to avoid floating-point currency errors.
- Product size charts are separate records. Only VERIFIED charts are exposed as verified sizing data.
- Initial demo catalogue is inserted by `services/api/prisma/seed.ts`.

From the repository root:
```cmd
copy .env.example .env
npm install
npm run db:generate
npm run db:migrate -- --name init
npm run db:seed
npm run dev:api
```

The SQLite database is local development data and should not be committed. Production deployment will use a managed database and secure environment variables.


## Customer API features (implemented)
All routes below except catalogue and health require `Authorization: Bearer <token>`.

### Authentication
- POST `/api/auth/register` — create account; password is hashed with bcrypt.
- POST `/api/auth/login` — verify credentials and issue a 7-day JWT.
- POST `/api/auth/logout` — stateless logout acknowledgement; the app must discard its token.
- GET `/api/auth/me` — current customer.

### Profile and measurements
- PATCH `/api/profile` — update name and/or phone.
- POST / GET `/api/measurements` — save and list body measurements per category.

### Cart
- GET `/api/cart` — retrieve cart and totals.
- POST `/api/cart/items` — add a product variant (size) and quantity.
- PATCH `/api/cart/items/:itemId` — change quantity.
- DELETE `/api/cart/items/:itemId` — remove an item.

### Orders
- POST `/api/checkout` with `shippingAddress` — validates stock, creates a PENDING order, decrements stock and clears the cart in a database transaction.
- GET `/api/orders` and GET `/api/orders/:id` — customer order history/details.
- Checkout does not collect payment. A payment provider and verified webhook flow are a separate milestone.

### Admin analytics
- GET `/api/admin/analytics` — seven-day order trend, order status totals, top ordered products, active product count and low-stock variants. Order value is unpaid order value, not collected revenue, until a payment gateway is integrated.

For production, set a long random `JWT_SECRET`, use HTTPS, add rate limiting and email verification, and review privacy/retention requirements before storing customer measurements.
