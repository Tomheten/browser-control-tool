/// <reference types="vite/client" />

// `feather-icons` ships untyped UMD builds; the only surface we use is the
// `icons` name -> raw SVG body markup map (see src/plugins/icons.ts).
declare module "feather-icons" {
  export const icons: Record<string, string>;
}

declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>;
  export default component;
}
