import "dotenv/config";
import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const app = express();
const prisma = new PrismaClient();
const port = Number(process.env.PORT ?? 4000);
const JWT_SECRET = process.env.JWT_SECRET ?? "local-development-secret-change-before-deploy";
type AuthedRequest = Request & { userId?: string };
const asyncRoute = (fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction): void => { void Promise.resolve(fn(req as AuthedRequest, res, next)).catch(next); };

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "5mb" }));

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
    where: { id: req.userId },
    data: parsed.data,
    select: { id: true, name: true, email: true, phone: true, role: true }
  });
  return res.json({ user });
}));

// 3. Saved body measurements. These are not garment measurements.
const measurementSchema = z.object({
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
  const items = await prisma.product.findMany({
    where: { isActive: true, ...(category ? { category } : {}) },
    include: {
      brand: { select: { name: true } },
      variants: { where: { isActive: true, stock: { gt: 0 } }, select: { id: true, size: true, stock: true } },
      sizeCharts: { where: { status: "VERIFIED" }, select: { id: true, chartType: true } }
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
    where: { OR: [{ id: req.params.id }, { slug: req.params.id }], isActive: true },
    include: {
      brand: { select: { name: true } },
      variants: { where: { isActive: true }, select: { id: true, size: true, stock: true } },
      sizeCharts: { where: { status: "VERIFIED" }, include: { rows: true } }
    }
  });
  if (!product) return res.status(404).json({ error: "Product not found" });
  const { pricePaise, ...rest } = product;
  return res.json({ ...rest, price: pricePaise / 100, currency: "INR" });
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
  const item = cart ? await prisma.cartItem.findFirst({ where: { id: req.params.itemId, cartId: cart.id }, include: { variant: true } }) : null;
  if (!item) return res.status(404).json({ error: "Cart item not found" });
  if (parsed.data.quantity > item.variant.stock) return res.status(409).json({ error: "Not enough stock", available: item.variant.stock });
  const updated = await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: parsed.data.quantity } });
  return res.json({ item: updated });
}));
app.delete("/api/cart/items/:itemId", requireAuth, asyncRoute(async (req, res) => {
  const cart = await prisma.cart.findUnique({ where: { userId: req.userId! } });
  const item = cart ? await prisma.cartItem.findFirst({ where: { id: req.params.itemId, cartId: cart.id } }) : null;
  if (!item) return res.status(404).json({ error: "Cart item not found" });
  await prisma.cartItem.delete({ where: { id: item.id } });
  return res.json({ message: "Item removed from cart" });
}));

// 5. Checkout creates a pending order; no payment is claimed or captured here.
app.post("/api/checkout", requireAuth, asyncRoute(async (req, res) => {
  const parsed = z.object({
    shippingAddress: z.string().trim().min(10).max(500)
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Enter a complete shipping address" });
  const cart = await prisma.cart.findUnique({
    where: { userId: req.userId! },
    include: { items: { include: { product: true, variant: true } } }
  });
  if (!cart?.items.length) return res.status(400).json({ error: "Your cart is empty" });
  try {
    const order = await prisma.$transaction(async (tx) => {
      let totalPaise = 0;
      for (const item of cart.items) {
        if (!item.product.isActive || !item.variant.isActive || item.variant.stock < item.quantity) {
          throw new Error("STOCK_CHANGED:" + item.product.name + " (" + item.variant.size + ")");
        }
        totalPaise += item.product.pricePaise * item.quantity;
      }
      const created = await tx.order.create({
        data: {
          userId: req.userId!,
          totalPaise,
          shippingAddress: parsed.data.shippingAddress,
          items: { create: cart.items.map(item => ({
            productId: item.productId,
            variantId: item.variantId,
            productName: item.product.name,
            size: item.variant.size,
            unitPricePaise: item.product.pricePaise,
            quantity: item.quantity
          })) },
        },
        include: { items: true }
      });
      for (const item of cart.items) {
        const changed = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } }
        });
        if (changed.count !== 1) throw new Error("STOCK_CHANGED:" + item.product.name + " (" + item.variant.size + ")");
      }
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    });
    return res.status(201).json({ order: { ...order, total: order.totalPaise / 100, currency: "INR" }, paymentStatus: "NOT_PAID", message: "Order created. Payment has not been collected." });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("STOCK_CHANGED:")) return res.status(409).json({ error: "Stock changed before checkout", item: error.message.slice(14) });
    throw error;
  }
}));
app.get("/api/orders", requireAuth, asyncRoute(async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.userId },
    include: { items: true },
    orderBy: { createdAt: "desc" }
  });
  return res.json({ items: orders.map(order => ({ ...order, total: order.totalPaise / 100, currency: "INR" })) });
}));
app.get("/api/orders/:id", requireAuth, asyncRoute(async (req, res) => {
  const order = await prisma.order.findFirst({ where: { id: req.params.id, userId: req.userId }, include: { items: true } });
  if (!order) return res.status(404).json({ error: "Order not found" });
  return res.json({ order: { ...order, total: order.totalPaise / 100, currency: "INR" } });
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
