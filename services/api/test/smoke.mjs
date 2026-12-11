import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
const port = "4010";
const base = "http://127.0.0.1:" + port;
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const child = spawn(npm, ["run", "dev", "--workspace", "@sizesync/api"], {
  cwd: root,
  env: { ...process.env, PORT: port },
  stdio: "inherit",
  shell: process.platform === "win32"
});

async function call(route, options = {}, token) {
  const response = await fetch(base + route, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(options.headers ?? {})
    }
  });
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

try {
  let healthy = false;
  for (let i = 0; i < 40; i++) {
    try {
      const { response, data } = await call("/api/health");
      if (response.ok && data.database === "connected") { healthy = true; break; }
    } catch {}
    await delay(750);
  }
  assert.equal(healthy, true, "API did not become healthy");

  const email = "smoke-" + Date.now() + "@sizesync.test";
  const password = "SizeSync-Test-123";
  let result = await call("/api/auth/register", { method: "POST", body: JSON.stringify({ name: "Smoke Test", email, password }) });
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  const token = result.data.token;
  assert.ok(token);

  result = await call("/api/auth/me", {}, token);
  assert.equal(result.response.status, 200);
  assert.equal(result.data.user.email, email);

  result = await call("/api/profile", { method: "PATCH", body: JSON.stringify({ name: "Smoke Customer", phone: "9999999999" }) }, token);
  assert.equal(result.response.status, 200);
  assert.equal(result.data.user.name, "Smoke Customer");

  result = await call("/api/products");
  assert.equal(result.response.status, 200);
  assert.ok(result.data.items.length >= 1);
  const product = result.data.items[0];
  const variant = product.variants.find(item => item.stock > 0);
  assert.ok(variant, "Seed product needs an in-stock variant");

  result = await call("/api/measurements", { method: "POST", body: JSON.stringify({ category: product.category, heightCm: 165, chestCm: 92, waistCm: 78 }) }, token);
  assert.equal(result.response.status, 201);
  const measurementId = result.data.measurement.id;

  result = await call("/api/sizing/recommend", { method: "POST", body: JSON.stringify({ productId: product.id, measurementId }) }, token);
  assert.equal(result.response.status, 422, "Should not guess without a verified compatible chart");

  result = await call("/api/wishlist/" + product.id, { method: "POST" }, token);
  assert.equal(result.response.status, 201);
  result = await call("/api/wishlist", {}, token);
  assert.equal(result.response.status, 200);
  assert.equal(result.data.items.length, 1);

  result = await call("/api/cart/items", { method: "POST", body: JSON.stringify({ variantId: variant.id, quantity: 1 }) }, token);
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  result = await call("/api/cart", {}, token);
  assert.equal(result.response.status, 200);
  assert.equal(result.data.items.length, 1);

  result = await call("/api/checkout", { method: "POST", body: JSON.stringify({ shippingAddress: "Flat 1, Test Building, Mumbai 400001" }) }, token);
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  assert.equal(result.data.paymentStatus, "NOT_PAID");
  result = await call("/api/orders", {}, token);
  assert.equal(result.response.status, 200);
  assert.equal(result.data.items.length, 1);
  result = await call("/api/cart", {}, token);
  assert.equal(result.data.items.length, 0);

  result = await call("/api/admin/products", {}, token);
  assert.equal(result.response.status, 403, "Customer must not access admin endpoints");

  result = await call("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  assert.equal(result.response.status, 200);
  assert.ok(result.data.token);

  console.log("SizeSync API smoke tests passed: auth, profile, catalogue, measurements, no-guess sizing, wishlist, cart, checkout, orders and admin access control.");
} catch (error) {
  console.error("SizeSync API smoke test failed:", error);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
}
