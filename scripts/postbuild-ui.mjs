// Inline the built UI assets into a single self-contained index.html.
// REQ-SC-15: the product is fully offline — the shipped UI must make zero
// external asset requests, so CSS/JS are inlined and the CLI serves one file.
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = dirname(fileURLToPath(import.meta.url));
const distDir = join(currentDir, "..", "src", "dist");
const assetsDir = join(distDir, "assets");
const indexPath = join(distDir, "index.html");

let html = readFileSync(indexPath, "utf8");

// Inline every local <link rel="stylesheet"> and <script src>.
html = html.replace(
  /<link[^>]*rel="stylesheet"[^>]*href="\.\/assets\/([^"]+)"[^>]*>/g,
  (_match, file) => {
    const css = readFileSync(join(assetsDir, file), "utf8");
    return `<style>\n${css}\n</style>`;
  },
);

html = html.replace(/<script[^>]*src="\.\/assets\/([^"]+)"[^>]*><\/script>/g, (_match, file) => {
  const js = readFileSync(join(assetsDir, file), "utf8");
  return `<script type="module">\n${js}\n</script>`;
});

writeFileSync(indexPath, html);
rmSync(assetsDir, { recursive: true, force: true });

const leftovers = readdirSync(distDir);
if (leftovers.length !== 1 || leftovers[0] !== "index.html") {
  throw new Error(`Expected only index.html in src/dist, got: ${leftovers.join(", ")}`);
}
console.log("postbuild-ui: inlined assets into src/dist/index.html");
