import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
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
  assert.equal(result.data.payment.status, "UNPAID");
  assert.equal(result.data.payment.isRealPayment, false);
  const demoOrderId = result.data.order.id;
  result = await call("/api/payments/demo-confirm", { method: "POST", body: JSON.stringify({ orderId: demoOrderId }) }, token);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.paymentStatus, "DEMO_PAID");
  assert.equal(result.data.confirmed, true);
  result = await call("/api/orders", {}, token);
  assert.equal(result.response.status, 200);
  assert.equal(result.data.items.length, 1);
  assert.equal(result.data.items[0].paymentStatus, "DEMO_PAID");
  result = await call("/api/cart", {}, token);
  assert.equal(result.data.items.length, 0);

  result = await call("/api/admin/products", {}, token);
  assert.equal(result.response.status, 403, "Customer must not access admin endpoints");

  const prisma = new PrismaClient();
  await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
  await prisma.$disconnect();

  result = await call("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  assert.equal(result.response.status, 200);
  const adminToken = result.data.token;
  assert.ok(adminToken);

  result = await call("/api/admin/products", {}, adminToken);
  assert.equal(result.response.status, 200);
  result = await call("/api/admin/analytics", {}, adminToken);
  assert.equal(result.response.status, 200);
  assert.ok(Array.isArray(result.data.dailyOrders));
  assert.ok(Array.isArray(result.data.topProducts));

  result = await call("/api/admin/products", { method: "POST", body: JSON.stringify({
    name: "Smoke Test Tee", slug: "smoke-test-tee-" + Date.now(),
    description: "Integration test product", category: "T-shirts", subcategory: "Crew Neck",
    gender: "Unisex", fit: "Regular", price: 999, brand: "SizeSync Test",
    variants: [{ size: "S", stock: 5 }, { size: "M", stock: 5 }]
  }) }, adminToken);
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  const adminProduct = result.data.product;
  const medium = adminProduct.variants.find(item => item.size === "M");
  assert.ok(medium);

  result = await call("/api/admin/products/" + adminProduct.id + "/charts", { method: "POST", body: JSON.stringify({
    name: "Smoke BODY chart", chartType: "BODY", sourceNote: "Verified test fixture source",
    rows: [{ size: "S", chestMinCm: 84, chestMaxCm: 90 }, { size: "M", chestMinCm: 91, chestMaxCm: 100 }, { size: "L", chestMinCm: 101, chestMaxCm: 110 }]
  }) }, adminToken);
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  const chartId = result.data.chart.id;
  result = await call("/api/admin/charts/" + chartId + "/verify", { method: "POST" }, adminToken);
  assert.equal(result.response.status, 200);

  result = await call("/api/measurements", { method: "POST", body: JSON.stringify({ category: "T-shirts", heightCm: 165, chestCm: 92 }) }, adminToken);
  assert.equal(result.response.status, 201);
  result = await call("/api/sizing/recommend", { method: "POST", body: JSON.stringify({ productId: adminProduct.id, measurementId: result.data.measurement.id }) }, adminToken);
  assert.equal(result.response.status, 200, JSON.stringify(result.data));
  assert.equal(result.data.recommendation.size, "M");

  result = await call("/api/cart/items", { method: "POST", body: JSON.stringify({ variantId: medium.id, quantity: 1 }) }, adminToken);
  assert.equal(result.response.status, 201);
  result = await call("/api/checkout", { method: "POST", body: JSON.stringify({ shippingAddress: "Flat 2, Test Building, Mumbai 400001" }) }, adminToken);
  assert.equal(result.response.status, 201, JSON.stringify(result.data));
  const orderId = result.data.order.id;

  result = await call("/api/admin/orders/" + orderId + "/status", { method: "PATCH", body: JSON.stringify({ status: "CANCELLED" }) }, adminToken);
  assert.equal(result.response.status, 200);
  result = await call("/api/admin/products", {}, adminToken);
  const reloaded = result.data.items.find(item => item.id === adminProduct.id);
  assert.equal(reloaded.variants.find(item => item.id === medium.id).stock, 5, "Cancelling an order must restore reserved stock");

  result = await call("/api/admin/variants/" + medium.id, { method: "PATCH", body: JSON.stringify({ stock: 7 }) }, adminToken);
  assert.equal(result.response.status, 200);
  assert.equal(result.data.variant.stock, 7);

  result = await call("/api/auth/logout", { method: "POST" }, adminToken);
  assert.equal(result.response.status, 200);

  console.log("SizeSync API smoke tests passed: auth, profile, catalogue, measurements, verified sizing, wishlist, cart, demo QR checkout/payment, orders, admin product/chart/inventory and cancellation stock restoration.");
} catch (error) {
  console.error("SizeSync API smoke test failed:", error);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
}
