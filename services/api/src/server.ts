import "dotenv/config";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

const app = express();
const prisma = new PrismaClient();
const port = Number(process.env.PORT ?? 4000);

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({ status: "ok", database: "connected", service: "sizesync-api", timestamp: new Date().toISOString() });
  } catch {
    return res.status(503).json({ status: "error", database: "unavailable", service: "sizesync-api" });
  }
});

app.get("/api/products", async (req, res, next) => {
  try {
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
    return res.json({
      items: items.map(({ pricePaise, sizeCharts, ...item }) => ({
        ...item,
        price: pricePaise / 100,
        currency: "INR",
        sizeChartStatus: sizeCharts.length ? "verified" : "unverified",
        verifiedChartCount: sizeCharts.length
      })),
      total: items.length
    });
  } catch (error) { return next(error); }
});

app.get("/api/products/:id", async (req, res, next) => {
  try {
    const product = await prisma.product.findFirst({
      where: { OR: [{ id: req.params.id }, { slug: req.params.id }], isActive: true },
      include: {
        brand: { select: { name: true } },
        variants: { where: { isActive: true }, select: { id: true, size: true, stock: true } },
        sizeCharts: {
          where: { status: "VERIFIED" },
          include: { rows: true },
          orderBy: { productId: "desc" }
        }
      }
    });
    if (!product) return res.status(404).json({ error: "Product not found" });
    const { pricePaise, ...rest } = product;
    return res.json({ ...rest, price: pricePaise / 100, currency: "INR" });
  } catch (error) { return next(error); }
});

const measurementSchema = z.object({
  heightCm: z.number().positive().max(250),
  weightKg: z.number().positive().max(400).optional(),
  chestCm: z.number().positive().max(200).optional(),
  waistCm: z.number().positive().max(200).optional(),
  hipCm: z.number().positive().max(220).optional(),
  category: z.enum(["T-shirts", "Jeans"])
});
app.post("/api/sizing/measurements/validate", (req, res) => {
  const parsed = measurementSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid measurements", details: parsed.error.flatten() });
  return res.json({
    valid: true,
    measurements: parsed.data,
    note: "A size recommendation requires a verified chart for the exact product, category, subcategory, gender and fit."
  });
});

app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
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
