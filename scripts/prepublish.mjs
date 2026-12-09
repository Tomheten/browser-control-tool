// Copy the built UI into dist/ so the packaged entry can serve it.
// Run by `prepublishOnly` after `vp run build` (build:lib + build:ui).
import { cpSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = dirname(fileURLToPath(import.meta.url));
const srcDist = join(currentDir, "..", "src", "dist");
const destDist = join(currentDir, "..", "dist", "src", "dist");

cpSync(srcDist, destDist, { recursive: true });
