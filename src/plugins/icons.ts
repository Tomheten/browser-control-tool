import { icons } from "feather-icons";
import { h } from "vue";
import type { IconSet } from "vuetify";
import { mdiAliases } from "./aliases";

/**
 * Feather icon set for Vuetify (`defaultSet: "feather"`).
 *
 * Offline-only by construction (REQ-SC-15 / DESIGN.md §1): the whole set is
 * bundled from `feather-icons`, no CDN, no webfont, no remote request. Icons
 * render as inline SVG with `fill="none" stroke="currentColor"`, matching the
 * `stroke-width: 2` geometry drawn in `mockups/library/*.html`.
 *
 * Name resolution (in order):
 *  1. `$<alias>` -> resolved by Vuetify's `useIcon` from `icons.aliases`
 *     before the value reaches this component (system aliases like `$close`
 *     default to `mdi-*` strings, which step 2 then maps to Feather);
 *  2. `mdi-*` name -> Feather name from `mdiAliases` (`aliases.ts`). Vuetify
 *     only auto-resolves `$`-prefixed aliases, so bare `mdi-*` names from the
 *     mockups are resolved here, inside the set;
 *  3. `feather:<name>` -> strip the set prefix (defensive; `useIcon` already
 *     strips it for the active default set);
 *  4. bare Feather name -> look it up directly.
 *
 * An unknown name renders an empty `<i>` instead of throwing, so a missing
 * icon never takes the screen down.
 */

/** Raw Feather body markup: `<path>`, `<circle>`, `<line>`, `<polyline>`, ... */
type FeatherBody = string;

const featherIcons = icons as unknown as Record<string, FeatherBody>;

/**
 * Own-property lookup: guards against prototype keys (`toString`,
 * `constructor`, ...) being handed to the set component and leaking a
 * function's source into the SVG.
 */
const hasIcon = (name: string): name is keyof typeof featherIcons =>
  Object.hasOwn(featherIcons, name);

/** Feather geometry is authored on a 24x24 grid. */
const FEATHER_VIEWBOX = "0 0 24 24";

/**
 * Stroke width: Feather's authored default is 2, overridable per context via
 * `--icon-stroke-width` (e.g. `.dense-table { --icon-stroke-width: 1.5 }`).
 */
const STROKE_WIDTH = "var(--icon-stroke-width, 2)";

/** `feather:home` -> `home`; anything else passes through untouched. */
const stripSetPrefix = (name: string): string => name.replace(/^feather:/, "");

/** `mdi-close` -> `x`; bare Feather names pass through untouched. */
const resolveAlias = (name: string): string => mdiAliases[name] ?? name;

/**
 * Names already reported in dev. Vuetify's `useIcon` only warns for *falsy*
 * icon values, so a typo'd bare name (`chevorn-down`) reaches the set
 * silently; we warn once per name instead of on every render.
 */
const warnedNames = new Set<string>();

export const featherIconSet: IconSet = {
  component: (props) => {
    const raw = typeof props.icon === "string" ? props.icon : "";
    const name = resolveAlias(stripSetPrefix(raw));
    const body = hasIcon(name) ? featherIcons[name] : undefined;

    if (!body && raw && import.meta.env.DEV && !warnedNames.has(raw)) {
      warnedNames.add(raw);
      console.warn(`[bct-icons] Unknown Feather icon name: "${raw}"`);
    }

    return h(
      props.tag ?? "i",
      { class: "v-icon__svg" },
      body
        ? [
            h("svg", {
              xmlns: "http://www.w3.org/2000/svg",
              viewBox: FEATHER_VIEWBOX,
              fill: "none",
              stroke: "currentColor",
              "stroke-width": STROKE_WIDTH,
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              "aria-hidden": "true",
              // innerHTML is safe here: the string comes from the bundled
              // `feather-icons` package, never from user input.
              innerHTML: body,
            }),
          ]
        : [],
    );
  },
};

/** Vuetify icon set registry for the plugin. */
export const iconSets = {
  feather: featherIconSet,
};
