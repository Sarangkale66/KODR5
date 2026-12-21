import cors from "cors";
import express from "express";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const PRODUCTS = [
  {
    id: 1,
    name: "Cloud Hoodie",
    category: "Apparel",
    price: 1499,
    badge: "Bestseller",
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: 2,
    name: "DevOps Mechanical Keyboard",
    category: "Hardware",
    price: 4999,
    badge: "New",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: 3,
    name: "Docker Mug",
    category: "Accessories",
    price: 499,
    badge: "Popular",
    image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: 4,
    name: "Linux Terminal Backpack",
    category: "Gear",
    price: 2499,
    badge: "Limited",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: 5,
    name: "AWS Architect Notebook",
    category: "Stationery",
    price: 399,
    badge: "Essential",
    image: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: 6,
    name: "Noise-Cancelling Headset",
    category: "Hardware",
    price: 5999,
    badge: "Top Rated",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
  },
];

// 1. Health check endpoint for Load Balancer (ALB Target Group)
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    host: os.hostname(),
    uptime: Math.floor(process.uptime()),
  });
});

// 2. E-commerce products API
app.get("/api/products", (_req, res) => {
  res.json({
    host: os.hostname(),
    products: PRODUCTS,
  });
});

// 3. Non-blocking CPU stress route using child_process.spawn
// Keeps the Express event loop free so /health still responds 200 OK while CPU hits 100%
app.get("/stress", (req, res) => {
  const seconds = Math.min(Math.max(parseInt(req.query.seconds || "120", 10) || 120, 5), 300);

  const child = spawn("stress", ["--cpu", "2", "--timeout", `${seconds}s`], {
    detached: true,
    stdio: "ignore",
  });

  child.on("error", () => {
    // Fallback if `stress` binary is not installed (e.g. local Windows test):
    // spawn a separate Node child process to burn CPU without blocking Express
    const fallback = spawn(
      process.execPath,
      ["-e", `const end = Date.now() + ${seconds * 1000}; while (Date.now() < end) { Math.sqrt(Math.random()); }`],
      { detached: true, stdio: "ignore" }
    );
    fallback.unref();
  });

  child.unref();

  res.status(200).json({
    message: `CPU stress started for ${seconds}s`,
    host: os.hostname(),
    seconds,
  });
});

app.listen(PORT, () => {
  console.log(`E-commerce server running on http://127.0.0.1:${PORT} (host: ${os.hostname()})`);
});
