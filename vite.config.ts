import { defineConfig } from "vite-plus";

// Root Vite+ toolchain config: formatting (oxfmt) and linting (oxlint).
// The UI app lives in src/ and has its own Vite configs
// (src/vite.build-ui.config.ts, src/vite.dev-ui.config.ts).
export default defineConfig({
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
});
