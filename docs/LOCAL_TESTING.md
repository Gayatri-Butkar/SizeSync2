# SizeSync local setup and test guide

## 1. Install and migrate

Use Node.js 20 LTS or newer. From the repository root in Windows CMD:

```cmd
git pull
npm install
copy .env.example .env
```

Edit `.env` and set a long random `JWT_SECRET`. Generate one with:

```cmd
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then run:

```cmd
npm run db:generate
npm run db:migrate --workspace @sizesync/api -- --name init
npm run db:seed
npm run check
npm run test:api
npm run check
```

## 2. Start the app

Terminal 1:

```cmd
npm run dev:api
```

Terminal 2:

```cmd
npm run dev:mobile -- --web --clear
```

API health check: open `http://localhost:4000/api/health`.
Catalogue API: open `http://localhost:4000/api/products`.

## 3. Create an admin account

1. Open the app and register a normal customer account.
2. Stop the API with Ctrl+C.
3. From the repository root, run:

```cmd
npm run admin:promote --workspace @sizesync/api -- your-email@example.com
```

4. Restart the API and sign in again. Open Account > Admin studio.

This promotion utility is local developer tooling. Do not expose it as a public endpoint.

## 4. Suggested end-to-end test

1. Register a new account and confirm that Account displays the correct email.
2. Update the name and phone number.
3. Save a T-shirt measurement with height and chest; save a Jeans measurement with height and waist.
4. Open Shop, search, filter categories and open a product.
5. Save a product to Wishlist and remove it again.
6. Select an in-stock variant and add it to the bag.
7. Change quantity, remove an item, then add it again.
8. Enter a shipping address and place an order. Confirm that the order appears under My orders and the cart clears.
9. Promote an account to ADMIN. Add a product, create a manual BODY chart with a source note and at least two rows, then verify it only after checking the source.
10. Save the matching body measurement and test Find my size on the exact product. Without a verified exact-match chart, the app should refuse to guess.
11. As admin, update inventory and move an order through fulfilment statuses.

## Current limitations

- Checkout creates a PENDING order and reduces stock; no payment provider is connected yet.
- Camera Fit Lab captures a garment photo and estimates one flat-lay dimension using a known physical reference and four manually selected points. It is not automated body scanning and does not replace a verified body chart.
- Product image entry currently accepts an image URL. A managed image upload/storage service is a separate deployment task.
- Email verification, password reset, refresh-token rotation/revocation, rate limiting, privacy retention controls, production hosting and real payment webhooks are not yet implemented.
- The demo seed products are placeholders; replace them with products and source-verified charts before presenting real-world size recommendations.
