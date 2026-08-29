import { Router } from "express";
import multer from "multer";
import Analysis from "../models/Analysis.js";
import { analyzeImage } from "../services/analysisGraph.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

function extractTags(results) {
  const set = new Set();
  for (const r of results) {
    const match = r.analysis?.match(/(?:\*\*Tags\*\*|Tags)[:\s]*([\s\S]*?)(?:\n\n|\n#|$)/i);
    if (match) match[1].split(/[\n,•]/).map(x => x.replace(/^[\d.\-\s]+/, "").trim().toLowerCase()).filter(x => x.length > 1 && x.length < 40).forEach(x => set.add(x));
  }
  return [...set].slice(0, 12);
}

function formatValue(value) {
  if (Array.isArray(value)) return value.join(", ");
  if (value && typeof value === "object") return Object.entries(value).map(([k,v]) => `${k}: ${formatValue(v)}`).join("\n");
  return String(value ?? "");
}

function buildCombinedSummary(results) {
  return results.flatMap(r => {
    if (r.error) return [];
    if (!r.analysis || typeof r.analysis !== "object") return [String(r.analysis || "")];
    return Object.entries(r.analysis).map(([key, value]) => `${key}: ${formatValue(value)}`);
  }).filter(Boolean).join("\n\n");
}

function serialize(doc) {
  const o = doc.toObject ? doc.toObject() : doc;
  return { id: String(o._id), imageUrl: `data:${o.imageMimeType};base64,${o.imageDataBase64}`, results: o.results || [], combinedSummary: o.combinedSummary || "", tags: o.tags || [], modelsUsed: o.modelsUsed, prompt: o.prompt, createdAt: o.createdAt, updatedAt: o.updatedAt, selectedTypes: o.selectedTypes || [] };
}

router.post("/analyze", upload.single("image"), async (req, res, next) => {
  try {
    if (!req.file?.mimetype?.startsWith("image/")) return res.status(400).json({ message: "Please upload a valid image." });
    const types = (() => { try { return JSON.parse(req.body.types || "[]"); } catch { return String(req.body.types || "").split(","); } })();
    const results = await analyzeImage({ imageBase64: req.file.buffer.toString("base64"), mimeType: req.file.mimetype, prompt: req.body.prompt || "", types });
    const successful = results.filter(r => r.analysis);
    const combinedSummary = buildCombinedSummary(successful);
    const tags = successful.flatMap(r => Array.isArray(r.analysis?.tags) ? r.analysis.tags : []).slice(0, 12);
    const record = await Analysis.create({ imageDataBase64: req.file.buffer.toString("base64"), imageMimeType: req.file.mimetype, results, combinedSummary, tags: tags.length ? tags : extractTags(results), selectedTypes: [...new Set(results.flatMap(r => r.selectedTypes || []))], modelsUsed: "groq", prompt: req.body.prompt || "" });
    res.json(serialize(record));
  } catch (error) { next(error); }
});

router.get("/analyze/history", async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const records = await Analysis.find().sort({ createdAt: -1 }).limit(limit);
    res.json(records.map(serialize));
  } catch (error) { next(error); }
});

router.get("/analyze/stats", async (req, res, next) => {
  try {
    const totalAnalyses = await Analysis.countDocuments();
    const recent = await Analysis.aggregate([{ $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } }, { $sort: { _id: -1 } }, { $limit: 7 }]);
    res.json({ totalAnalyses, modelBreakdown: { groq: totalAnalyses }, recentActivity: recent.map(x => ({ date: x._id, count: x.count })) });
  } catch (error) { next(error); }
});

router.delete("/analyze/:id", async (req, res, next) => { try { const r = await Analysis.findByIdAndDelete(req.params.id); if (!r) return res.status(404).json({ message: "Analysis not found" }); res.json({ ok: true }); } catch (error) { next(error); } });

router.get("/analyze/:id", async (req, res, next) => {
  try { const record = await Analysis.findById(req.params.id); if (!record) return res.status(404).json({ message: "Analysis not found" }); res.json(serialize(record)); } catch (error) { next(error); }
});

export default router;
