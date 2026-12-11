import "dotenv/config";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { z } from "zod";

const app = express();
const port = Number(process.env.PORT ?? 4000);
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "5mb" }));

const products = [
  { id: "tee-001", name: "Everyday Classic T-Shirt", category: "T-shirts", description: "A versatile everyday cotton tee.", price: 799, currency: "INR", sizes: ["XS", "S", "M", "L", "XL"], imageUrl: null, sizeChartStatus: "unverified" },
  { id: "jean-001", name: "Straight Fit Jeans", category: "Jeans", description: "A clean straight-fit denim essential.", price: 1799, currency: "INR", sizes: ["28", "30", "32", "34", "36"], imageUrl: null, sizeChartStatus: "unverified" }
];

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "sizesync-api", timestamp: new Date().toISOString() }));
app.get("/api/products", (_req, res) => res.json({ items: products, total: products.length }));
app.get("/api/products/:id", (req, res) => {
  const product = products.find((item) => item.id === req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found" });
  return res.json(product);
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
  return res.json({ valid: true, measurements: parsed.data, note: "A size recommendation requires a verified chart for the exact product and fit." });
});
app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
app.listen(port, () => console.log("SizeSync API listening on http://localhost:" + port));
