import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "./models/Admin.js";

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required");
await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB_NAME || "image_analyzer" });
const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
await Admin.findOneAndUpdate({email}, {email, passwordHash}, {upsert:true, new:true, setDefaultsOnInsert:true});
console.log(`Admin seeded: ${email}`);
await mongoose.disconnect();
