/**
 * `src/api/` — the typed API client, one module per endpoint group
 * (`ui/ARCHITECTURE.md` §3).
 *
 * The client is the only module that talks HTTP and the only one that
 * validates responses against the contract schemas: every endpoint of
 * `endpoints.ts` has exactly one function here, named after its inventory
 * id, so coverage of the inventory is checkable by reading this barrel.
 *
 * | inventory id         | function            | module         |
 * | -------------------- | ------------------- | -------------- |
 * | `getState`           | `getState`          | `state.ts`     |
 * | `listArtifacts`      | `listArtifacts`     | `artifacts.ts` |
 * | `downloadArtifact`   | `downloadArtifact`  | `artifacts.ts` |
 * | `captureScreenshot`  | `captureScreenshot` | `artifacts.ts` |
 * | `launchSession`      | `launchSession`     | `session.ts`   |
 * | `stopSession`        | `stopSession`       | `session.ts`   |
 * | `startRecording`     | `startRecording`    | `recording.ts` |
 * | `stopRecording`      | `stopRecording`     | `recording.ts` |
 * | `updateConfig`       | `updateConfig`      | `config.ts`    |
 * | `upsertOverrideRule` | `upsertOverrideRule`| `overrides.ts` |
 */

export * from "./artifacts.js";
export * from "./client.js";
export * from "./config.js";
export * from "./overrides.js";
export * from "./recording.js";
export * from "./session.js";
export * from "./state.js";
