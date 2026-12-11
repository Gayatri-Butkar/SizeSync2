# SizeSync

A clean rebuild of SizeSync: a clothing commerce app focused on size confidence.

## Planned architecture

- `apps/mobile` — Expo React Native customer application
- `services/api` — Node.js and Express API
- `docs` — architecture, setup, and project documentation

## Core capabilities

- Customer authentication and profiles
- Clothing catalogue, search, product details, cart, checkout, and order tracking
- Body-measurement-based size recommendations
- Camera-assisted garment measurement with calibration guidance
- Admin management for products, inventory, brands, size charts, and orders

## Sizing principles

- Keep body measurements separate from garment measurements.
- Prefer verified product-specific size charts.
- Do not reuse charts across unrelated categories, subcategories, or fits.
- Clearly distinguish measured, estimated, and unavailable values.

Payment integration will remain in sandbox mode until valid provider credentials and production requirements are in place.
