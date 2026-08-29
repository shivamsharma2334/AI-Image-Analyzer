import mongoose from "mongoose";

const modelResultSchema = new mongoose.Schema({
  model: String,
  provider: { type: String, default: "groq" },
  // LangGraph returns structured JSON; Mixed preserves arrays/objects.
  analysis: { type: mongoose.Schema.Types.Mixed, default: null },
  error: String,
  durationMs: Number,
  selectedTypes: { type: [String], default: [] }
}, { _id: false });

const analysisSchema = new mongoose.Schema({
  imageDataBase64: { type: String, required: true },
  imageMimeType: { type: String, required: true },
  results: { type: [modelResultSchema], default: [] },
  combinedSummary: { type: String, default: "" },
  tags: { type: [String], default: [] },
  selectedTypes: { type: [String], default: [] },
  modelsUsed: { type: String, default: "groq" },
  prompt: { type: String, default: "" },
  workflow: { type: String, default: "langgraph-image-analysis" }
}, { timestamps: true, collection: "analyses" });

export default mongoose.model("Analysis", analysisSchema);
