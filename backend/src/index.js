import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import analyzeRouter from "./routes/analyze.js";
import adminRouter from "./routes/admin.js";
import Admin from "./models/Admin.js";

const app = express();
const PORT = process.env.PORT || 5000;
const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) throw new Error("MONGODB_URI is required");
if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required");
if (!process.env.MASTER_ENCRYPTION_KEY) throw new Error("MASTER_ENCRYPTION_KEY is required");

try {
  await mongoose.connect(mongoUri, { dbName: process.env.MONGODB_DB_NAME || "image_analyzer", serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
} catch (error) {
  console.error("MongoDB connection failed:", error.message);
  process.exit(1);
}

const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
if (adminEmail && adminPassword) {
  const exists = await Admin.exists({ email: adminEmail });
  if (!exists) await Admin.create({ email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 12) });
}

app.use(cors({ origin: process.env.FRONTEND_ORIGIN ? process.env.FRONTEND_ORIGIN.split(",").map(x => x.trim()) : true, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.get("/api/healthz", (req, res) => res.json({ status: "ok", database: mongoose.connection.name, readyState: mongoose.connection.readyState }));
app.use("/api", analyzeRouter);
app.use("/api/admin", adminRouter);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
if (existsSync(publicDir)) {
  app.use(express.static(publicDir));
  app.use((req, res) => req.path.startsWith("/api") ? res.status(404).json({ message: "Not found" }) : res.sendFile(path.join(publicDir, "index.html")));
}
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ message: err.message || "Server error" }); });
app.listen(PORT, "0.0.0.0", () => console.log(`Image Analyzer API listening on :${PORT}`));
