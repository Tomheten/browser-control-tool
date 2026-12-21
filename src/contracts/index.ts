/**
 * `src/contracts/` — the normative code home for API and form shapes
 * (`REQ-NAME-07`, SPEC §0).
 *
 * This directory is shared by the server and the web application inside the one
 * package: the server validates its requests and responses against these
 * schemas, and the API client validates every response it receives. A server
 * drift therefore breaks at the boundary instead of inside a component.
 *
 * Naming (`REQ-NAME-09`): JSON fields and config keys are `camelCase`, files
 * and paths are `kebab-case`, error and event codes are `SCREAMING_SNAKE_CASE`.
 *
 * Read order for a new reader: `enums.ts` (what exists) → `errors.ts` and
 * `envelope.ts` (how a failure travels) → `state.ts` (what the UI polls) →
 * `endpoints.ts` (the whole inventory).
 */

export * from "./artifacts.js";
export * from "./config.js";
export * from "./endpoints.js";
export * from "./enums.js";
export * from "./envelope.js";
export * from "./errors.js";
export * from "./events.js";
export * from "./overrides.js";
export * from "./primitives.js";
export * from "./state.js";
