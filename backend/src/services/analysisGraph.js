import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { ChatGroq } from "@langchain/groq";
import { HumanMessage } from "@langchain/core/messages";
import { getApiConfig } from "./settings.js";

const AnalysisState = Annotation.Root({ imageDataUrl: Annotation(), types: Annotation(), prompt: Annotation(), result: Annotation(), error: Annotation() });

const TYPE_DEFS = {
  description: "A concise factual description of the image.",
  ocr: "All clearly visible text, preserving line breaks where practical. If no text is visible, say no readable text.",
  tags: "8-12 short, relevant tags.",
  objects: "Important visible objects/items and notable attributes.",
  people: "Visible people and recipient/name information only when clearly readable or inferable from visible text. Do not guess identities.",
  document: "Document type and important document fields, if the image is a document. Do not invent missing fields.",
  colors: "Main colors, visual composition and layout.",
  summary: "A short overall summary in 1-3 sentences."
};

function buildPrompt(types, customPrompt = "") {
  const selected = (types?.length ? types : ["description", "summary"]);
  const fields = selected.map(t => `"${t}": ${TYPE_DEFS[t] || "Relevant visual analysis."}`).join("\n");
  return `You are an image analysis API. Analyze only the supplied image. Do not guess. Return ONLY valid JSON, with no Markdown, no commentary, no XML, and no <think> or reasoning text. Use exactly these top-level keys and no others:
{\n${fields}\n}
Rules: For tags return an array of strings. For all other fields return strings, except document may be an object. If a selected field is not applicable, return a concise value such as "Not applicable". Never expose chain-of-thought or hidden reasoning. ${customPrompt ? `User focus: ${customPrompt}` : ""}`;
}

function cleanModelText(text) {
  let s = String(text || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fenced = s.match(/```(?:json)?\\s*([\\s\\S]*?)```/i); if (fenced) s = fenced[1].trim();
  const start = s.indexOf("{"); const end = s.lastIndexOf("}");
  if (start >= 0 && end > start) s = s.slice(start, end + 1);
  return s;
}

function parseResult(text, types) {
  const clean = cleanModelText(text);
  try {
    const parsed = JSON.parse(clean);
    const out = {};
    for (const t of types) if (parsed[t] !== undefined) out[t] = parsed[t];
    if (out.tags && !Array.isArray(out.tags)) out.tags = String(out.tags).split(/[,\n•]/).map(x => x.trim()).filter(Boolean);
    return out;
  } catch {
    return { summary: clean || "The model returned no usable analysis." };
  }
}

const analyzeNode = async (state) => {
  const started = Date.now();
  const config = await getApiConfig();
  if (!config.enabled) return { error: "Groq API is disabled by the administrator." };
  if (!config.apiKey) return { error: "Groq API key is not configured. Ask an administrator to configure it." };
  try {
    const model = process.env.GROQ_VISION_MODEL || "qwen/qwen3.6-27b";
    const llm = new ChatGroq({ apiKey: config.apiKey, model, temperature: 0.1, maxTokens: 4096 });
    const response = await llm.invoke([new HumanMessage({ content: [
      { type: "text", text: buildPrompt(state.types, state.prompt) },
      { type: "image_url", image_url: { url: state.imageDataUrl } }
    ] })]);
    const analysis = parseResult(response.content, state.types);
    return { result: { model, provider: "groq", analysis, selectedTypes: state.types, durationMs: Date.now() - started } };
  } catch (error) {
    return { result: { model: process.env.GROQ_VISION_MODEL || "groq-vision", provider: "groq", error: error.message, selectedTypes: state.types, durationMs: Date.now() - started } };
  }
};

const graph = new StateGraph(AnalysisState).addNode("analyzeImage", analyzeNode).addEdge(START, "analyzeImage").addEdge("analyzeImage", END).compile();

export async function analyzeImage({ imageBase64, mimeType, prompt, types }) {
  const selected = [...new Set((types || []).filter(t => TYPE_DEFS[t]))];
  const state = await graph.invoke({ imageDataUrl: `data:${mimeType};base64,${imageBase64}`, prompt: prompt || "", types: selected.length ? selected : ["description", "summary"] });
  return state.result ? [state.result] : [{ model: "groq", provider: "groq", error: state.error || "Analysis failed", durationMs: 0 }];
}
