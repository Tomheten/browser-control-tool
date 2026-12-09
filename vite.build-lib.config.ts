import path from "path";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [],
  build: {
    target: "esnext",
    rollupOptions: {
      external: (id: string) =>
        id === "playwright" ||
        id.startsWith("playwright/") ||
        id === "path" ||
        id === "url" ||
        id.startsWith("node:"),
      output: {
        exports: "named",
        // globals: {'@playwright/test': 'PlaywrightTest'} // только для UMD/IIFE
      },
    },
    lib: {
      formats: ["cjs", "es"],
      entry: path.resolve(__dirname, "playwright/run.util.ts"),
      name: "BrowserControlTool",
      fileName: (format) => `browser-control-tool.${format === "es" ? "esm" : "cjs"}.js`,
    },
  },
});
