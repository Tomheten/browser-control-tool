/**
 * Icon name aliases for the `feather` icon set.
 *
 * Two groups live here:
 *
 *  1. `mdi-*` names from `mockups/library/*.html` mapped onto the closest
 *     Feather icon, so markup written against the mockups keeps working.
 *     Vuetify's `useIcon` only auto-resolves `$`-prefixed aliases, so bare
 *     `mdi-*` names are resolved by the set component itself
 *     (`resolveAlias` in `icons.ts`) — this map is the single source for both;
 *  2. the `mdi-*` values Vuetify's built-in system aliases (`$close`,
 *     `$dropdown`, `$checkboxOn`, `$sortAsc`, ...) default to. `$close`
 *     resolves to `mdi-close` inside `useIcon`, then group 1 maps that to
 *     Feather. Changing a group-1 target silently changes system icons.
 *
 * Vuetify deep-merges this map over its own defaults (`mergeDeep` in
 * `createIcons`), so system aliases we do not list keep their `mdi-*` values —
 * which resolve through group 1. That is deliberate: the table stays minimal
 * and only grows when the design needs a different glyph.
 */

/** `mdi-*` name -> Feather name. Keys are mockup-facing, values are Feather. */
export const mdiAliases: Record<string, string> = {
  "mdi-plus": "plus",
  "mdi-minus": "minus",
  "mdi-delete": "trash",
  "mdi-arrow-up": "arrow-up",
  "mdi-arrow-down": "arrow-down",
  "mdi-arrow-left": "arrow-left",
  "mdi-arrow-right": "arrow-right",
  "mdi-menu-down": "chevron-down",
  "mdi-menu-up": "chevron-up",
  "mdi-chevron-down": "chevron-down",
  "mdi-chevron-up": "chevron-up",
  "mdi-chevron-left": "chevron-left",
  "mdi-chevron-right": "chevron-right",
  "mdi-close": "x",
  "mdi-check": "check",
  "mdi-refresh": "refresh-cw",
  // Vuetify system aliases that default to `mdi-*` values (group 2 above).
  "mdi-close-circle": "x-circle",
  "mdi-check-circle": "check-circle",
  "mdi-checkbox-marked": "check-square",
  "mdi-checkbox-blank-outline": "square",
  "mdi-minus-box": "minus-square",
  "mdi-circle": "circle",
  "mdi-information": "info",
  "mdi-alert-circle": "alert-circle",
  "mdi-menu": "menu",
  "mdi-pencil": "edit-2",
  "mdi-star-outline": "star",
  "mdi-star": "star",
  "mdi-star-half-full": "star",
  "mdi-cached": "refresh-cw",
  "mdi-page-first": "chevrons-left",
  "mdi-page-last": "chevrons-right",
  "mdi-unfold-more-horizontal": "chevrons-up",
  "mdi-paperclip": "paperclip",
  "mdi-calendar": "calendar",
  "mdi-menu-right": "chevron-right",
  "mdi-cloud-upload": "upload",
  "mdi-palette": "droplet",
  "mdi-apple-keyboard-command": "command",
  "mdi-apple-keyboard-control": "command",
  "mdi-apple-keyboard-option": "command",
  "mdi-apple-keyboard-shift": "command",
  "mdi-keyboard-space": "minus",
  "mdi-keyboard-return": "corner-down-left",
  "mdi-radiobox-marked": "disc",
  "mdi-radiobox-blank": "circle",
};
