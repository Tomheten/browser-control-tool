import { createVuetify } from "vuetify";
import * as components from "vuetify/components";
import * as directives from "vuetify/directives";

import "vuetify/styles";
import "../styles/app.css";
import "../styles/tokens.css";

import { mdiAliases } from "./aliases";
import { iconSets } from "./icons";

/**
 * Vuetify 4 instance for the bct UI.
 *
 * Icon policy: `feather` is the only icon set (DESIGN.md §1 — fully offline,
 * no CDN, no webfont, no remote icons). `mdi-*` names from the mockups and
 * Vuetify's own system aliases are aliased onto Feather equivalents in
 * `./aliases`, so existing markup keeps working without a second icon set.
 *
 * `defaultTheme` is intentionally NOT set: the Vuetify 4 default is 'system',
 * and DESIGN.md §1 keeps it (OS theme wins).
 */

export const vuetify = createVuetify({
  components,
  directives,
  icons: {
    defaultSet: "feather",
    aliases: mdiAliases,
    sets: iconSets,
  },
  theme: {
    themes: {
      light: {
        dark: false,
        colors: {
          background: "#f8fafc", // --bg-canvas
          surface: "#ffffff", // --bg-surface
          "on-surface": "#0f172a", // --text-primary
          primary: "#0f172a", // --text-primary (ink actions)
          "primary-darken-1": "#1e293b", // ink hover
          secondary: "#f1f5f9", // --bg-subtle
          accent: "#dbeafe", // --bg-selected
          success: "#15803d", // --status-ok
          "success-bg": "#dcfce7",
          warning: "#b45309", // --status-warn
          "warning-bg": "#fef3c7",
          error: "#b91c1c", // --status-danger
          "error-bg": "#fee2e2",
          info: "#0369a1", // --status-info
          "info-bg": "#e0f2fe",
          muted: "#64748b", // --text-muted
        },
      },
      dark: {
        dark: true,
        colors: {
          background: "#020617", // --bg-canvas
          surface: "#0f172a", // --bg-surface
          "on-surface": "#e2e8f0", // --text-primary
          primary: "#e2e8f0", // --text-primary (ink actions)
          "primary-darken-1": "#cbd5e1", // ink hover
          secondary: "#1e293b", // --bg-subtle
          accent: "#172554", // --bg-selected
          success: "#4ade80", // --status-ok
          "success-bg": "color-mix(in srgb, #4ade80 16%, #0f172a)",
          warning: "#fbbf24", // --status-warn
          "warning-bg": "color-mix(in srgb, #fbbf24 16%, #0f172a)",
          error: "#f87171", // --status-danger
          "error-bg": "color-mix(in srgb, #f87171 16%, #0f172a)",
          info: "#38bdf8", // --status-info
          "info-bg": "color-mix(in srgb, #38bdf8 16%, #0f172a)",
          muted: "#94a3b8", // --text-muted
        },
      },
    },
  },
});
