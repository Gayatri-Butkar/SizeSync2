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
