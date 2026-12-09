import "dotenv/config";
import cors from "cors";
import express from "express";
import mysql from "mysql2/promise";
import { validateProduct } from "./validation.js";

const app = express();
const port = Number(process.env.PORT) || 4000;
const allowedOrigins = new Set(
  (process.env.CLIENT_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);
if (process.env.NODE_ENV !== "production") {
  allowedOrigins.add("http://localhost:5174");
}
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
});

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS."));
  },
}));
app.use(express.json({ limit: "20kb" }));

function mapProduct(row) {
  return {
    productId: String(row.product_id),
    productName: row.product_name,
    category: row.category,
    unitPrice: Number(row.unit_price),
    quantity: Number(row.quantity),
  };
}

function sendValidationError(res, errors) {
  return res.status(400).json({ message: "Please correct the highlighted fields.", errors });
}

app.get("/api/health", async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok" });
});

app.get("/api/products", async (req, res) => {
  const category = String(req.query.category ?? "").trim();
  const [rows] = category
    ? await pool.execute(
        "SELECT product_id, product_name, category, unit_price, quantity FROM products WHERE category = ? ORDER BY product_name",
        [category],
      )
    : await pool.query(
        "SELECT product_id, product_name, category, unit_price, quantity FROM products ORDER BY product_name",
      );
  res.json(rows.map(mapProduct));
});

app.post("/api/products", async (req, res) => {
  const { value, errors } = validateProduct(req.body ?? {});
  if (errors) return sendValidationError(res, errors);

  try {
    await pool.execute(
      "INSERT INTO products (product_id, product_name, category, unit_price, quantity) VALUES (?, ?, ?, ?, ?)",
      [value.productId, value.productName, value.category, value.unitPrice, value.quantity],
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "A product with this ID already exists.",
        errors: { productId: "This product ID is already in use." },
      });
    }
    throw error;
  }

  res.status(201).json(value);
});

app.put("/api/products/:id", async (req, res) => {
  const product = { ...(req.body ?? {}), productId: req.params.id };
  const { value, errors } = validateProduct(product);
  if (errors) return sendValidationError(res, errors);

  const [result] = await pool.execute(
    "UPDATE products SET product_name = ?, category = ?, unit_price = ?, quantity = ? WHERE product_id = ?",
    [value.productName, value.category, value.unitPrice, value.quantity, value.productId],
  );
  if (result.affectedRows === 0) {
    const [rows] = await pool.execute("SELECT 1 FROM products WHERE product_id = ?", [
      value.productId,
    ]);
    if (rows.length === 0) return res.status(404).json({ message: "Product not found." });
  }
  res.json(value);
});

app.delete("/api/products/:id", async (req, res) => {
  const [result] = await pool.execute("DELETE FROM products WHERE product_id = ?", [
    req.params.id,
  ]);
  if (result.affectedRows === 0) return res.status(404).json({ message: "Product not found." });
  res.status(204).end();
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (res.headersSent) return;
  if (error.code === "ER_NO_SUCH_TABLE") {
    return res.status(503).json({
      message: "The products table was not found in the configured database.",
    });
  }
  if (
    error.code === "ER_TRUNCATED_WRONG_VALUE_FOR_FIELD" ||
    error.code === "ER_TRUNCATED_WRONG_VALUE"
  ) {
    return res.status(400).json({
      message: "A value does not match its MySQL column type. Use a numeric product ID for an INT column, or VARCHAR for IDs containing letters.",
    });
  }
  res.status(500).json({ message: "An unexpected server error occurred." });
});

const server = app.listen(port, () => {
  console.log(`Inventory API listening on http://localhost:${port}`);
});

function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
