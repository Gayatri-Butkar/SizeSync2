import "dotenv/config";
import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

const app = express();
const prisma = new PrismaClient();
const port = Number(process.env.PORT ?? 4000);
const JWT_SECRET = process.env.JWT_SECRET ?? (process.env.NODE_ENV === "production" ? "" : "local-development-secret-change-before-deploy");
if (!JWT_SECRET) throw new Error("JWT_SECRET must be set to a strong random value in production.");
type AuthedRequest = Request & { userId?: string };
const asyncRoute = (fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction): void => { void Promise.resolve(fn(req as AuthedRequest, res, next)).catch(next); };

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10mb", verify: (req, _res, buffer) => { (req as Request & { rawBody?: Buffer }).rawBody = Buffer.from(buffer); } }));
const uploadDirectory = process.env.UPLOAD_DIR ?? join(process.cwd(), "uploads");
app.use("/uploads", express.static(uploadDirectory));

function authenticate(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Authentication required" });
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as { sub: string };
    req.userId = payload.sub;
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}
const requireAuth = authenticate;

app.get("/api/health", asyncRoute(async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  return res.json({ status: "ok", database: "connected", service: "sizesync-api", timestamp: new Date().toISOString() });
}));

// 1. Registration, login and stateless logout
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(72),
  phone: z.string().trim().max(20).optional()
});
app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Check the registration details", details: parsed.error.flatten() });
  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: "An account with this email already exists" });
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: { name: parsed.data.name, email, passwordHash, phone: parsed.data.phone },
    select: { id: true, name: true, email: true, phone: true, role: true }
  });
  const token = jwt.sign({}, JWT_SECRET, { subject: user.id, expiresIn: "7d" });
  return res.status(201).json({ user, token, tokenType: "Bearer", expiresIn: "7d" });
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Enter a valid email and password" });
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ error: "Email or password is incorrect" });
  }
  const token = jwt.sign({}, JWT_SECRET, { subject: user.id, expiresIn: "7d" });
  return res.json({ user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role }, token, tokenType: "Bearer", expiresIn: "7d" });
}));
app.post("/api/auth/logout", requireAuth, (_req, res) => res.json({ message: "Logged out. Discard the bearer token on the device." }));
app.get("/api/auth/me", requireAuth, asyncRoute(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId! }, select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true } });
  if (!user) return res.status(404).json({ error: "Account not found" });
  return res.json({ user });
}));

// 2. Customer profile
app.patch("/api/profile", requireAuth, asyncRoute(async (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    phone: z.string().trim().max(20).nullable().optional()
  }).strict().safeParse(req.body);
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return res.status(400).json({ error: "Provide a valid name or phone number" });
  const user = await prisma.user.update({
    where: { id: req.userId! },
    data: parsed.data,
    select: { id: true, name: true, email: true, phone: true, role: true }
  });
  return res.json({ user });
}));

// 3. Saved body measurements. These are not garment measurements.
const measurementSchema = z.object({
  name: z.string().trim().min(1).max(40).optional().default("My Fit"),
  heightCm: z.number().positive().max(250),
  weightKg: z.number().positive().max(400).optional(),
  chestCm: z.number().positive().max(200).optional(),
  waistCm: z.number().positive().max(200).optional(),
  hipCm: z.number().positive().max(220).optional(),
  category: z.enum(["T-shirts", "Jeans"])
});
app.post("/api/measurements", requireAuth, asyncRoute(async (req, res) => {
  const parsed = measurementSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid measurements", details: parsed.error.flatten() });
  const measurement = await prisma.measurement.create({ data: { ...parsed.data, userId: req.userId! } });
  return res.status(201).json({ measurement, note: "Stored as user-entered body measurements. They do not establish a product size without a compatible verified chart." });
}));
app.get("/api/measurements", requireAuth, asyncRoute(async (req, res) => {
  const items = await prisma.measurement.findMany({ where: { userId: req.userId! }, orderBy: { createdAt: "desc" } });
  return res.json({ items });
}));

// Catalogue and product details
app.get("/api/products", asyncRoute(async (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category : undefined;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const items = await prisma.product.findMany({
    where: { isActive: true, ...(category ? { category } : {}), ...(search ? { OR: [{ name: { contains: search } }, { description: { contains: search } }, { subcategory: { contains: search } }] } : {}) },
    include: {
      brand: { select: { name: true } },
      variants: { where: { isActive: true, stock: { gt: 0 } }, select: { id: true, size: true, stock: true } },
      sizeCharts: { where: { chartType: "BODY", status: "VERIFIED" }, select: { id: true, chartType: true } }
    },
    orderBy: { createdAt: "desc" }
  });
  return res.json({ items: items.map(({ pricePaise, sizeCharts, ...item }) => ({
    ...item, price: pricePaise / 100, currency: "INR",
    sizeChartStatus: sizeCharts.length ? "verified" : "unverified",
    verifiedChartCount: sizeCharts.length
  })), total: items.length });
}));
app.get("/api/products/:id", asyncRoute(async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { OR: [{ id: String(req.params.id) }, { slug: String(req.params.id) }], isActive: true },
    include: {
      brand: { select: { name: true } },
      variants: { where: { isActive: true }, select: { id: true, size: true, stock: true } },
      sizeCharts: { where: { chartType: "BODY" }, select: { id: true, name: true, status: true, chartType: true, rows: { select: { size: true, chestMinCm: true, chestMaxCm: true, waistMinCm: true, waistMaxCm: true, hipMinCm: true, hipMaxCm: true, lengthCm: true, shoulderCm: true }, orderBy: { size: "asc" } } } }
    }
  });
  if (!product) return res.status(404).json({ error: "Product not found" });
  // Older admin-created charts may be stored at brand level instead of being
  // linked through Product.sizeCharts. Reuse one only when all fit fields match.
  let sizeCharts = product.sizeCharts;
  if (!sizeCharts.some(chart => chart.chartType === "BODY" && chart.status === "VERIFIED")) {
    const normalize = (value: string) => value.trim().toLocaleLowerCase();
    const brandCharts = await prisma.sizeChart.findMany({
      where: { productId: null, brandId: product.brandId, category: product.category, chartType: "BODY", status: "VERIFIED" },
      select: {
        id: true, name: true, status: true, chartType: true,
        rows: {
          select: {
            size: true, chestMinCm: true, chestMaxCm: true,
            waistMinCm: true, waistMaxCm: true, hipMinCm: true,
            hipMaxCm: true, lengthCm: true, shoulderCm: true
          },
          orderBy: { size: "asc" }
        },
        subcategory: true, gender: true, fit: true
      },
      orderBy: { createdAt: "desc" }
    });
    const matchingChart = brandCharts.find(chart =>
      normalize(chart.subcategory) === normalize(product.subcategory) &&
      normalize(chart.gender) === normalize(product.gender) &&
      normalize(chart.fit) === normalize(product.fit)
    );
    if (matchingChart) {
      const { subcategory: _subcategory, gender: _gender, fit: _fit, ...customerChart } = matchingChart;
      sizeCharts = [customerChart];
    }
  }
  const { pricePaise, ...rest } = product;
  return res.json({ ...rest, sizeCharts, price: pricePaise / 100, currency: "INR" });
}));


app.get("/api/wishlist", requireAuth, asyncRoute(async (req, res) => {
  const items = await prisma.wishlistItem.findMany({ where: { userId: req.userId! }, include: { product: { include: { brand: { select: { name: true } }, variants: { where: { isActive: true, stock: { gt: 0 } }, select: { id: true, size: true, stock: true } } } } }, orderBy: { createdAt: "desc" } });
  return res.json({ items: items.map(item => ({ id: item.id, product: { ...item.product, price: item.product.pricePaise / 100 } })) });
}));
app.post("/api/wishlist/:productId", requireAuth, asyncRoute(async (req, res) => {
  const product = await prisma.product.findFirst({ where: { id: String(req.params.productId), isActive: true } });
  if (!product) return res.status(404).json({ error: "Product not found" });
  const item = await prisma.wishlistItem.upsert({ where: { userId_productId: { userId: req.userId!, productId: product.id } }, update: {}, create: { userId: req.userId!, productId: product.id } });
  return res.status(201).json({ item });
}));
app.delete("/api/wishlist/:productId", requireAuth, asyncRoute(async (req, res) => {
  await prisma.wishlistItem.deleteMany({ where: { userId: req.userId!, productId: String(req.params.productId) } });
  return res.json({ message: "Removed from wishlist" });
}));

// 4. Shopping cart
async function getOrCreateCart(userId: string) {
  return prisma.cart.upsert({ where: { userId }, update: {}, create: { userId } });
}
app.get("/api/cart", requireAuth, asyncRoute(async (req, res) => {
  const cart = await getOrCreateCart(req.userId!);
  const full = await prisma.cart.findUnique({
    where: { id: cart.id },
    include: { items: { include: { product: { select: { id: true, name: true, pricePaise: true, imageUrl: true } }, variant: { select: { id: true, size: true, stock: true } } } } }
  });
  const items = (full?.items ?? []).map(({ product, variant, quantity, id }) => ({
    id, product, variant, quantity, unitPrice: product.pricePaise / 100,
    lineTotal: product.pricePaise * quantity / 100
  }));
  return res.json({ items, total: items.reduce((sum, item) => sum + item.lineTotal, 0) });
}));
app.post("/api/cart/items", requireAuth, asyncRoute(async (req, res) => {
  const parsed = z.object({ variantId: z.string().min(1), quantity: z.number().int().min(1).max(10).default(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Choose a valid size and quantity (1–10)" });
  const variant = await prisma.productVariant.findFirst({ where: { id: parsed.data.variantId, isActive: true, product: { isActive: true } } });
  if (!variant) return res.status(404).json({ error: "This size is unavailable" });
  const cart = await getOrCreateCart(req.userId!);
  const existing = await prisma.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } } });
  const nextQuantity = (existing?.quantity ?? 0) + parsed.data.quantity;
  if (nextQuantity > 10 || nextQuantity > variant.stock) return res.status(409).json({ error: "Requested quantity exceeds available stock or cart limit", available: variant.stock });
  const item = await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
    update: { quantity: nextQuantity },
    create: { cartId: cart.id, productId: variant.productId, variantId: variant.id, quantity: parsed.data.quantity }
  });
  return res.status(201).json({ item });
}));
app.patch("/api/cart/items/:itemId", requireAuth, asyncRoute(async (req, res) => {
  const parsed = z.object({ quantity: z.number().int().min(1).max(10) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Quantity must be between 1 and 10" });
  const cart = await prisma.cart.findUnique({ where: { userId: req.userId! } });
  const item = cart ? await prisma.cartItem.findFirst({ where: { id: String(req.params.itemId), cartId: cart.id } }) : null;
  if (!item) return res.status(404).json({ error: "Cart item not found" });
  const variant = await prisma.productVariant.findUnique({ where: { id: item.variantId } });
  if (!variant) return res.status(404).json({ error: "Product size no longer exists" });
  if (parsed.data.quantity > variant.stock) return res.status(409).json({ error: "Not enough stock", available: variant.stock });
  const updated = await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: parsed.data.quantity } });
  return res.json({ item: updated });
}));
app.delete("/api/cart/items/:itemId", requireAuth, asyncRoute(async (req, res) => {
  const cart = await prisma.cart.findUnique({ where: { userId: req.userId! } });
  const item = cart ? await prisma.cartItem.findFirst({ where: { id: String(req.params.itemId), cartId: cart.id } }) : null;
  if (!item) return res.status(404).json({ error: "Cart item not found" });
  await prisma.cartItem.delete({ where: { id: item.id } });
  return res.json({ message: "Item removed from cart" });
}));

// 5. Checkout creates a Razorpay order. The browser never decides the amount.
app.post("/api/checkout", requireAuth, asyncRoute(async (req, res) => {
  const parsed = z.object({ shippingAddress: z.string().trim().min(10).max(500) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Enter a complete shipping address" });
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return res.status(503).json({ error: "Online payments are not configured yet. Add Razorpay test keys to the API environment." });
  const cart = await prisma.cart.findUnique({
    where: { userId: req.userId! },
    include: { items: { include: { product: true, variant: true } } }
  });
  if (!cart?.items.length) return res.status(400).json({ error: "Your cart is empty" });
  let totalPaise = 0;
  for (const item of cart.items) {
    if (!item.product.isActive || !item.variant.isActive || item.variant.stock < item.quantity) {
      return res.status(409).json({ error: "Stock changed before checkout", item: item.product.name + " (" + item.variant.size + ")" });
    }
    totalPaise += item.product.pricePaise * item.quantity;
  }
  const receipt = "ss_" + randomUUID().replace(/-/g, "").slice(0, 32);
  const razorpayResponse = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64"),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ amount: totalPaise, currency: "INR", receipt, notes: { sizesyncUserId: req.userId! } })
  });
  if (!razorpayResponse.ok) {
    const detail = await razorpayResponse.text();
    console.error("Razorpay order creation failed:", detail);
    return res.status(502).json({ error: "Razorpay could not start checkout. Please try again." });
  }
  const razorpayOrder = await razorpayResponse.json() as { id: string; amount: number; currency: string };
  try {
    const order = await prisma.$transaction(async tx => {
      const freshCart = await tx.cart.findUnique({
        where: { id: cart.id },
        include: { items: { include: { product: true, variant: true } } }
      });
      if (!freshCart?.items.length) throw new Error("CART_CHANGED");
      let verifiedTotal = 0;
      for (const item of freshCart.items) {
        if (!item.product.isActive || !item.variant.isActive || item.variant.stock < item.quantity) throw new Error("STOCK_CHANGED");
        verifiedTotal += item.product.pricePaise * item.quantity;
      }
      if (verifiedTotal !== totalPaise) throw new Error("CART_CHANGED");
      const created = await tx.order.create({
        data: {
          userId: req.userId!,
          totalPaise,
          shippingAddress: parsed.data.shippingAddress,
          razorpayOrderId: razorpayOrder.id,
          items: { create: freshCart.items.map(item => ({
            productId: item.productId, variantId: item.variantId,
            productName: item.product.name, size: item.variant.size,
            unitPricePaise: item.product.pricePaise, quantity: item.quantity
          })) }
        },
        include: { items: true }
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    });
    return res.status(201).json({
      order: { ...order, total: order.totalPaise / 100, currency: "INR" },
      razorpay: { keyId, orderId: razorpayOrder.id, amount: razorpayOrder.amount, currency: razorpayOrder.currency },
      paymentStatus: "UNPAID"
    });
  } catch (error) {
    if (error instanceof Error && error.message === "STOCK_CHANGED") return res.status(409).json({ error: "Stock changed while checkout was starting. Please refresh your bag." });
    if (error instanceof Error && error.message === "CART_CHANGED") return res.status(409).json({ error: "Your bag changed while checkout was starting. Please try again." });
    throw error;
  }
}));

async function markOrderPaid(orderId: string, razorpayOrderId: string, paymentId: string) {
  return prisma.$transaction(async tx => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new Error("ORDER_NOT_FOUND");
    if (order.paymentStatus === "PAID") return order;
    if (order.razorpayOrderId !== razorpayOrderId) throw new Error("PAYMENT_ORDER_MISMATCH");
    const claimed = await tx.order.updateMany({
      where: { id: order.id, paymentStatus: { in: ["UNPAID", "FAILED"] } },
      data: { paymentStatus: "PROCESSING" }
    });
    if (claimed.count !== 1) {
      const latest = await tx.order.findUnique({ where: { id: order.id }, include: { items: true } });
      if (latest?.paymentStatus === "PAID") return latest;
      throw new Error("PAYMENT_PROCESSING");
    }
    for (const item of order.items) {
      const changed = await tx.productVariant.updateMany({
        where: { id: item.variantId, isActive: true, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } }
      });
      if (changed.count !== 1) throw new Error("STOCK_UNAVAILABLE");
    }
    return tx.order.update({
      where: { id: order.id },
      data: { paymentStatus: "PAID", paymentRef: paymentId, razorpayPaymentId: paymentId, status: "CONFIRMED" },
      include: { items: true }
    });
  });
}

app.post("/api/payments/verify", requireAuth, asyncRoute(async (req, res) => {
  const parsed = z.object({
    orderId: z.string().min(1),
    razorpay_order_id: z.string().min(1),
    razorpay_payment_id: z.string().min(1),
    razorpay_signature: z.string().min(1)
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Payment verification details are incomplete" });
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return res.status(503).json({ error: "Payment verification is not configured" });
  const order = await prisma.order.findFirst({ where: { id: parsed.data.orderId, userId: req.userId! } });
  if (!order) return res.status(404).json({ error: "Order not found" });
  if (order.paymentStatus === "PAID") return res.json({ verified: true, paymentStatus: "PAID", orderId: order.id });
  if (!order.razorpayOrderId || order.razorpayOrderId !== parsed.data.razorpay_order_id) return res.status(400).json({ error: "Payment does not match this SizeSync order" });
  const expected = createHmac("sha256", secret).update(order.razorpayOrderId + "|" + parsed.data.razorpay_payment_id).digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(parsed.data.razorpay_signature, "hex");
  if (expectedBuffer.length !== receivedBuffer.length || !timingSafeEqual(expectedBuffer, receivedBuffer)) return res.status(400).json({ error: "Payment signature verification failed" });
  try {
    const updated = await markOrderPaid(order.id, order.razorpayOrderId, parsed.data.razorpay_payment_id);
    return res.json({ verified: true, paymentStatus: updated.paymentStatus, orderId: updated.id });
  } catch (error) {
    if (error instanceof Error && error.message === "STOCK_UNAVAILABLE") return res.status(409).json({ error: "Payment was received, but stock needs store review. Please contact SizeSync support before placing another order." });
    throw error;
  }
}));

app.post("/api/payments/webhook", asyncRoute(async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers["x-razorpay-signature"];
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
  if (!webhookSecret || typeof signature !== "string" || !rawBody) return res.status(400).json({ error: "Webhook verification is not configured" });
  const expected = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(signature, "hex");
  if (expectedBuffer.length !== receivedBuffer.length || !timingSafeEqual(expectedBuffer, receivedBuffer)) return res.status(400).json({ error: "Invalid webhook signature" });
  const event = req.body as { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string } } } };
  const payment = event.payload?.payment?.entity;
  if (event.event === "payment.captured" && payment?.id && payment.order_id) {
    const order = await prisma.order.findFirst({ where: { razorpayOrderId: payment.order_id } });
    if (order && order.paymentStatus !== "PAID") {
      try { await markOrderPaid(order.id, payment.order_id, payment.id); }
      catch (error) { console.error("Could not reconcile captured Razorpay payment:", error); return res.status(500).json({ error: "Payment reconciliation needs retry" }); }
    }
  } else if (event.event === "payment.failed" && payment?.order_id) {
    await prisma.order.updateMany({ where: { razorpayOrderId: payment.order_id, paymentStatus: "UNPAID" }, data: { paymentStatus: "FAILED" } });
  }
  return res.json({ received: true });
}));

app.get("/api/orders", requireAuth, asyncRoute(async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.userId! },
    include: { items: true },
    orderBy: { createdAt: "desc" }
  });
  return res.json({ items: orders.map(order => ({ ...order, total: order.totalPaise / 100, currency: "INR" })) });
}));
app.get("/api/orders/:id", requireAuth, asyncRoute(async (req, res) => {
  const order = await prisma.order.findFirst({ where: { id: String(req.params.id), userId: req.userId! }, include: { items: true } });
  if (!order) return res.status(404).json({ error: "Order not found" });
  return res.json({ order: { ...order, total: order.totalPaise / 100, currency: "INR" } });
}));


function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  void prisma.user.findUnique({ where: { id: req.userId! }, select: { role: true } })
    .then(user => {
      if (!user || user.role !== "ADMIN") return res.status(403).json({ error: "Admin access required" });
      return next();
    }).catch(next);
}

// Admin product and verified-chart management. Admin role must be assigned privately in the database.
app.post("/api/admin/uploads", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const parsed = z.object({ base64: z.string().min(100).max(8_000_000), mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]), fileName: z.string().max(180).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Choose a JPG, PNG or WebP image smaller than 6 MB." });
  const extension = parsed.data.mimeType === "image/png" ? ".png" : parsed.data.mimeType === "image/webp" ? ".webp" : ".jpg";
  const bytes = Buffer.from(parsed.data.base64, "base64");
  if (!bytes.length || bytes.length > 6 * 1024 * 1024) return res.status(400).json({ error: "Image must be smaller than 6 MB." });
  await mkdir(uploadDirectory, { recursive: true });
  const fileName = randomUUID() + extension;
  await writeFile(join(uploadDirectory, fileName), bytes);
  return res.status(201).json({ imageUrl: req.protocol + "://" + req.get("host") + "/uploads/" + fileName, fileName });
}));
app.get("/api/admin/products", requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const items = await prisma.product.findMany({ include: { brand: true, variants: true, sizeCharts: { include: { rows: true } } }, orderBy: { createdAt: "desc" } });
  return res.json({ items });
}));
app.post("/api/admin/products", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(2).max(120), slug: z.string().trim().regex(/^[a-z0-9-]+$/),
    description: z.string().trim().max(2000).optional().default(""), category: z.enum(["T-shirts", "Jeans"]),
    subcategory: z.string().trim().min(2).max(80), gender: z.enum(["Women", "Men", "Unisex"]),
    fit: z.string().trim().min(2).max(80), price: z.number().positive().max(100000),
    brand: z.string().trim().min(2).max(80), imageUrl: z.string().url().optional(),
    variants: z.array(z.object({ size: z.string().trim().min(1).max(20), stock: z.number().int().min(0).max(10000) })).min(1).max(30),
    bodyChart: z.object({ name: z.string().trim().min(2).max(120), sourceNote: z.string().trim().max(500).optional(), rows: z.array(z.object({ size: z.string().trim().min(1), chestMinCm: z.number().positive().optional(), chestMaxCm: z.number().positive().optional(), waistMinCm: z.number().positive().optional(), waistMaxCm: z.number().positive().optional(), hipMinCm: z.number().positive().optional(), hipMaxCm: z.number().positive().optional() }).refine(r => (r.chestMinCm == null) === (r.chestMaxCm == null) && (r.waistMinCm == null) === (r.waistMaxCm == null) && (r.hipMinCm == null) === (r.hipMaxCm == null) && (r.chestMinCm == null || r.chestMinCm <= r.chestMaxCm!) && (r.waistMinCm == null || r.waistMinCm <= r.waistMaxCm!) && (r.hipMinCm == null || r.hipMinCm <= r.hipMaxCm!))).min(2).max(30) }).optional()
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid product details", details: parsed.error.flatten() });
  const d = parsed.data;
  const brand = await prisma.brand.upsert({ where: { name: d.brand }, update: {}, create: { name: d.brand } });
  const product = await prisma.product.create({
    data: {
      name: d.name, slug: d.slug, description: d.description, category: d.category,
      subcategory: d.subcategory, gender: d.gender, fit: d.fit, pricePaise: Math.round(d.price * 100),
      imageUrl: d.imageUrl, brandId: brand.id,
      variants: { create: d.variants.map(v => ({ size: v.size, stock: v.stock, sku: d.slug + "-" + v.size.toLowerCase().replace(/[^a-z0-9]+/g, "-") })) },
      ...(d.bodyChart ? { sizeCharts: { create: { name: d.bodyChart.name, chartType: "BODY", status: "VERIFIED", verifiedAt: new Date(), sourceNote: d.bodyChart.sourceNote, category: d.category, subcategory: d.subcategory, gender: d.gender, fit: d.fit, brandId: brand.id, rows: { create: d.bodyChart.rows } } } } : {})
    },
    include: { brand: true, variants: true, sizeCharts: { include: { rows: true } } }
  });
  return res.status(201).json({ product });
}));
app.delete("/api/admin/products/:id", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = String(req.params.id);
  const product = await prisma.product.findUnique({ where: { id }, select: { id: true, isActive: true } });
  if (!product) return res.status(404).json({ error: "Product not found" });
  if (!product.isActive) return res.json({ message: "Product is already removed from the store." });
  // Archive instead of hard-deleting: existing order history must remain intact.
  await prisma.$transaction([
    prisma.product.update({ where: { id }, data: { isActive: false } }),
    prisma.productVariant.updateMany({ where: { productId: id }, data: { isActive: false } }),
    prisma.cartItem.deleteMany({ where: { productId: id } }),
    prisma.wishlistItem.deleteMany({ where: { productId: id } })
  ]);
  return res.json({ message: "Product removed from the store. Past order records are preserved." });
}));
app.patch("/api/admin/products/:id", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(2).max(120).optional(), description: z.string().trim().min(5).max(2000).optional(), price: z.number().positive().max(100000).optional(), imageUrl: z.string().url().nullable().optional(), isActive: z.boolean().optional() }).strict().safeParse(req.body);
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return res.status(400).json({ error: "Provide valid product fields" });
  const { price, ...rest } = parsed.data;
  const product = await prisma.product.update({ where: { id: String(req.params.id) }, data: { ...rest, ...(price !== undefined ? { pricePaise: Math.round(price * 100) } : {}) } });
  return res.json({ product });
}));
app.post("/api/admin/products/:id/variants", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const parsed = z.object({ size: z.string().trim().min(1).max(20), stock: z.number().int().min(0).max(10000) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid size or stock" });
  const variant = await prisma.productVariant.create({ data: { productId: String(req.params.id), size: parsed.data.size, stock: parsed.data.stock, sku: String(req.params.id) + "-" + parsed.data.size.toLowerCase() } });
  return res.status(201).json({ variant });
}));

app.patch("/api/admin/variants/:id", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const parsed = z.object({ stock: z.number().int().min(0).max(10000), isActive: z.boolean().optional() }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid stock update" });
  const variant = await prisma.productVariant.update({ where: { id: String(req.params.id) }, data: parsed.data });
  return res.json({ variant });
}));
app.get("/api/admin/orders", requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const orders = await prisma.order.findMany({ include: { user: { select: { name: true, email: true, phone: true } }, items: true }, orderBy: { createdAt: "desc" } });
  return res.json({ items: orders.map(order => ({ ...order, total: order.totalPaise / 100, currency: "INR" })) });
}));

app.get("/api/admin/customers", requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const items = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, phone: true, role: true, createdAt: true,
      _count: { select: { orders: true, wishlistItems: true } }
    },
    orderBy: { createdAt: "desc" }
  });
  return res.json({ items: items.map(({ _count, ...user }) => ({ ...user, orderCount: _count.orders, savedItems: _count.wishlistItems })) });
}));

app.get("/api/admin/analytics", requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const [orders, products, variants] = await Promise.all([
    prisma.order.findMany({
      select: { id: true, status: true, totalPaise: true, createdAt: true, items: { select: { productName: true, quantity: true } } },
      orderBy: { createdAt: "desc" }
    }),
    prisma.product.findMany({ where: { isActive: true }, select: { id: true } }),
    prisma.productVariant.findMany({ where: { isActive: true }, select: { size: true, stock: true, product: { select: { name: true } } } })
  ]);
  const today = new Date();
  const dayKeys = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (6 - index)));
    return date.toISOString().slice(0, 10);
  });
  const dailyCounts = new Map(dayKeys.map(key => [key, 0]));
  const statuses = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"];
  const statusCounts = new Map(statuses.map(status => [status, 0]));
  const productUnits = new Map<string, number>();
  let orderValuePaise = 0;
  for (const order of orders) {
    const key = order.createdAt.toISOString().slice(0, 10);
    if (dailyCounts.has(key)) dailyCounts.set(key, (dailyCounts.get(key) ?? 0) + 1);
    statusCounts.set(order.status, (statusCounts.get(order.status) ?? 0) + 1);
    if (order.status !== "CANCELLED") orderValuePaise += order.totalPaise;
    if (order.status !== "CANCELLED") {
      for (const item of order.items) productUnits.set(item.productName, (productUnits.get(item.productName) ?? 0) + item.quantity);
    }
  }
  const lowStock = variants.filter(variant => variant.stock <= 5);
  return res.json({
    summary: {
      totalOrders: orders.length,
      orderValuePaise,
      activeProducts: products.length,
      lowStockVariants: lowStock.length,
      unpaidOrders: orders.length
    },
    dailyOrders: dayKeys.map(date => ({ date, label: date.slice(5), orders: dailyCounts.get(date) ?? 0 })),
    orderStatuses: statuses.map(status => ({ status, count: statusCounts.get(status) ?? 0 })),
    topProducts: [...productUnits.entries()].map(([name, quantity]) => ({ name, quantity })).sort((a, b) => b.quantity - a.quantity).slice(0, 5),
    lowStockItems: lowStock.slice(0, 8).map(variant => ({ product: variant.product.name, size: variant.size, stock: variant.stock }))
  });
}));
app.patch("/api/admin/orders/:id/status", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const parsed = z.object({ status: z.enum(["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid order status" });
  const existing = await prisma.order.findUnique({ where: { id: String(req.params.id) }, include: { items: true } });
  if (!existing) return res.status(404).json({ error: "Order not found" });
  if (existing.status === "CANCELLED" && parsed.data.status !== "CANCELLED") {
    return res.status(409).json({ error: "A cancelled order cannot be reopened" });
  }
  const order = await prisma.$transaction(async tx => {
    const updated = await tx.order.update({ where: { id: existing.id }, data: { status: parsed.data.status } });
    if (parsed.data.status === "CANCELLED" && existing.status !== "CANCELLED") {
      for (const item of existing.items) {
        await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
      }
    }
    return updated;
  });
  return res.json({ order });
}));
app.post("/api/admin/products/:id/charts", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(2).max(120), chartType: z.enum(["BODY", "GARMENT"]),
    sourceNote: z.string().trim().max(500).optional(),
    rows: z.array(z.object({ size: z.string().trim().min(1), chestMinCm: z.number().positive().optional(), chestMaxCm: z.number().positive().optional(), waistMinCm: z.number().positive().optional(), waistMaxCm: z.number().positive().optional(), hipMinCm: z.number().positive().optional(), hipMaxCm: z.number().positive().optional(), lengthCm: z.number().positive().optional(), shoulderCm: z.number().positive().optional() }).refine(r => (r.chestMinCm == null) === (r.chestMaxCm == null) && (r.waistMinCm == null) === (r.waistMaxCm == null) && (r.hipMinCm == null) === (r.hipMaxCm == null) && (r.chestMinCm == null || r.chestMinCm <= r.chestMaxCm!) && (r.waistMinCm == null || r.waistMinCm <= r.waistMaxCm!) && (r.hipMinCm == null || r.hipMinCm <= r.hipMaxCm!))).min(2).max(30)
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Enter at least two valid size rows and a source note", details: parsed.error.flatten() });
  const product = await prisma.product.findUnique({ where: { id: String(req.params.id) } });
  if (!product) return res.status(404).json({ error: "Product not found" });
  const chart = await prisma.sizeChart.create({
    data: {
      name: parsed.data.name, chartType: parsed.data.chartType, sourceNote: parsed.data.sourceNote,
      category: product.category, subcategory: product.subcategory, gender: product.gender,
      fit: product.fit, brandId: product.brandId, productId: product.id, status: "VERIFIED", verifiedAt: new Date(),
      rows: { create: parsed.data.rows }
    }, include: { rows: true }
  });
  return res.status(201).json({ chart, message: "Product size chart saved and activated for size recommendations." });
}));
app.post("/api/admin/charts/activate-valid-drafts", requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const drafts = await prisma.sizeChart.findMany({ where: { status: "DRAFT", chartType: "BODY" }, include: { rows: true } });
  let activated = 0;
  for (const chart of drafts) {
    const primaryField = chart.category === "Jeans" ? "waistMinCm" : "chestMinCm";
    const validRows = chart.rows.filter(row => row.size.trim().length > 0 && Number(row[primaryField as keyof typeof row]) > 0);
    if (chart.rows.length >= 2 && validRows.length >= 2) {
      await prisma.sizeChart.update({ where: { id: chart.id }, data: { status: "VERIFIED", verifiedAt: new Date() } });
      activated++;
    }
  }
  return res.json({ activated, message: activated ? "Existing valid size charts are now active." : "No existing valid draft charts needed activation." });
}));

// Recommendation is limited to exact-match VERIFIED BODY charts.
app.post("/api/sizing/recommend", requireAuth, asyncRoute(async (req, res) => {
  const parsed = z.object({ productId: z.string().min(1), measurementId: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Product and saved measurement are required" });
  const [product, measurement] = await Promise.all([
    prisma.product.findUnique({ where: { id: parsed.data.productId } }),
    prisma.measurement.findFirst({ where: { id: parsed.data.measurementId, userId: req.userId! } })
  ]);
  if (!product || !measurement) return res.status(404).json({ error: "Product or measurement not found" });
  if (measurement.category !== product.category) return res.status(400).json({ error: "Measurement category does not match this product" });
  // A chart attached directly to this product is authoritative for this exact product.
  // Do not reject it because copied compatibility metadata became stale.
  const productChart = await prisma.sizeChart.findFirst({
    where: { productId: product.id, chartType: "BODY", status: "VERIFIED" },
    include: { rows: true },
    orderBy: { createdAt: "desc" }
  });
  // Brand-level charts are reusable only when every compatibility field matches.
  const brandCharts = productChart ? [] : await prisma.sizeChart.findMany({
    where: {
      productId: null, brandId: product.brandId, chartType: "BODY", status: "VERIFIED",
      category: product.category
    },
    include: { rows: true },
    orderBy: { createdAt: "desc" }
  });
  const normalize = (value: string) => value.trim().toLocaleLowerCase();
  const brandChart = brandCharts.find(candidate =>
    normalize(candidate.subcategory) === normalize(product.subcategory) &&
    normalize(candidate.gender) === normalize(product.gender) &&
    normalize(candidate.fit) === normalize(product.fit)
  ) ?? null;
  const chart = productChart ?? brandChart;
  if (!chart) return res.status(422).json({ recommendation: null, reason: "No compatible product size chart exists for this exact product and fit. Add a verified BODY chart to this product in Admin Studio." });
  const keys = product.category === "T-shirts" ? ["chestCm", "waistCm", "hipCm"] as const : ["waistCm", "hipCm"] as const;
  const supplied = keys.filter(key => measurement[key] != null);
  const primary: "chestCm" | "waistCm" = product.category === "T-shirts" ? "chestCm" : "waistCm";
  if (measurement[primary] == null) return res.status(422).json({ recommendation: null, reason: product.category === "T-shirts" ? "Save your chest measurement first." : "Save your waist measurement first." });
  const rangeFor = (row: any, key: "chestCm" | "waistCm" | "hipCm") => {
    const prefix = key.replace("Cm", "");
    const min = row[prefix + "MinCm"] ?? row[key];
    const max = row[prefix + "MaxCm"] ?? row[key];
    return min == null || max == null ? null : { min, max };
  };
  const candidates = chart.rows.filter(row => supplied.every(key => {
    const range = rangeFor(row, key);
    return range != null && measurement[key]! >= range.min && measurement[key]! <= range.max;
  })).sort((a,b) => {
    const ar = rangeFor(a, primary); const br = rangeFor(b, primary);
    return (ar?.max ?? Number.POSITIVE_INFINITY) - (br?.max ?? Number.POSITIVE_INFINITY);
  });
  if (!candidates.length) return res.status(422).json({ recommendation: null, reason: "Your saved measurements do not fit within any size range in this product chart. Check the measurements and the brand chart." });
  const row = candidates[0];
  return res.json({ recommendation: { size: row.size, chartId: chart.id, chartName: chart.name }, basis: { measurements: supplied.map(key => ({ type: key, value: measurement[key], unit: "cm" })) }, explanation: "Selected the smallest product size that accommodates your available body measurements. Check the brand's fit guidance before ordering." });
}));

app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  return res.status(500).json({ error: "Internal server error" });
});

const server = app.listen(port, () => console.log(`SizeSync API listening on http://localhost:${port}`));
async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
