import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite-plus";

// Dev server for the bct UI (src/). Run via `vp run dev` / `npm run dev`.
// This is NOT the canonical product invocation (`npx @tomheten/bct start`).
export default defineConfig({
  plugins: [vue()],
  root: import.meta.dirname,
  server: {
    open: "/index.html",
  },
});
