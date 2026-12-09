import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite-plus";

// Production build of the bct UI. Output lands in src/dist/ as a single
// self-contained index.html (CSS + JS inlined) so the CLI can serve it from
// the packaged directory with zero external asset requests (REQ-SC-15).
// `base: "./"` keeps every reference relative for `file://` loading.
export default defineConfig({
  plugins: [vue()],
  root: import.meta.dirname,
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    cssCodeSplit: false,
    rolldownOptions: {
      output: {
        codeSplitting: false,
      },
    },
  },
});
