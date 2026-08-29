import mongoose from "mongoose";

const adminSchema = new mongoose.Schema({
  email: { type: String, unique: true, lowercase: true, trim: true, required: true },
  passwordHash: { type: String, required: true }
}, { timestamps: true, collection: "admins" });

export default mongoose.model("Admin", adminSchema);
