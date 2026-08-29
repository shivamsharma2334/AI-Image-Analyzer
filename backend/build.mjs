import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(root, "backend/dist");
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({ entryPoints: [path.join(root, "backend/src/index.js")], bundle: true, platform: "node", format: "esm", outfile: path.join(out, "index.mjs"), packages: "external", sourcemap: true });
await cp(path.join(root, "frontend/dist"), path.join(out, "public"), { recursive: true });
console.log("Backend and frontend production assets built.");
