import Setting from "../models/Setting.js";
import { decrypt, encrypt } from "./crypto.js";

export async function getApiConfig() {
  const row = await Setting.findOne({ key: "groq_api_key" }).lean();
  let apiKey = process.env.GROQ_API_KEY || "";
  if (row?.value) {
    try { apiKey = decrypt(row.value); } catch (e) {
      console.error("Unable to decrypt stored Groq API key:", e.message);
    }
  }
  return { enabled: row?.enabled ?? true, apiKey };
}

export async function setApiConfig({ enabled, apiKey }) {
  const existing = await Setting.findOne({ key: "groq_api_key" });
  const row = existing || new Setting({ key: "groq_api_key", enabled: true });
  if (typeof enabled === "boolean") row.enabled = enabled;
  if (apiKey !== undefined && String(apiKey).trim() !== "") row.value = encrypt(String(apiKey).trim());
  await row.save();
  return { enabled: row.enabled, configured: Boolean(row.value || process.env.GROQ_API_KEY) };
}
