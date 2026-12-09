#!/usr/bin/env node

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { runWidgets } from "../dist/browser-control-tool.esm.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
// Built UI lives in src/dist/ (REQ-SC-15: served locally, no CDN requests).
// Resolved relative to the package root; prepublish copies it into dist/.
export const widgetsHtml = join(currentDir, "..", "src", "dist", "index.html");

console.log("Starting browser-control-tool...");

runWidgets("").catch((error) => {
  console.error("Error:", error.message);
  process.exit(1);
});
