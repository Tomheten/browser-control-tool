import { z } from "zod";

import { artifactDownloadParamsSchema, artifactListSchema } from "./artifacts.js";
import { configUpdateRequestSchema } from "./config.js";
import { OVERRIDE_ACTIONS } from "./enums.js";
import { overrideUpsertRequestSchema } from "./overrides.js";
import { appStateSchema } from "./state.js";

/**
 * The endpoint inventory — the `D-0009` detailing.
 *
 * `server/ARCHITECTURE.md` deferred the detailed endpoint set to the mockups
 * branch; the mockups are complete, so the set is derived here from the data
 * the screens need (`ui/ARCHITECTURE.md` §6, §7) plus `SPEC.md` §4, §8, §9,
 * §11, §12 and §14.
 *
 * Shape of the inventory:
 *
 * - REST + JSON, no streaming (`D-0008`). Paths are `kebab-case`
 *   (`REQ-NAME-09`); path parameters are wrapped in `{braces}`.
 * - Every response is the single envelope (`REQ-API-09`) except the artifact
 *   download, which is the documented binary exception (`REQ-CAP-06`) and the
 *   only entry whose `response` is `null`.
 * - Mutations return the whole state rather than a patched fragment. The UI
 *   still refetches after a mutation (`ui/ARCHITECTURE.md` §4: no optimistic
 *   writes), but a mutation that returns the state cannot leave the projection
 *   stale between the call and the refetch.
 * - `GET` never has side effects (`REQ-API-03`), which is what makes
 *   `getState` safe to poll at any cadence (`REQ-API-05`).
 * - A method refusal carries the allowed methods (`REQ-API-10`) in the error
 *   payload, so no endpoint declares it separately.
 *
 * The array is intentionally not annotated with a descriptor type: every
 * schema in it is already validated by Zod, and a hand-written descriptor
 * would only restate the shape while dragging a permissive schema type into
 * the public API. `Endpoint` below is the precise element type.
 */

/** One entry of `endpointInventory`. */
export type Endpoint = (typeof endpointInventory)[number];

/** Identifiers of the inventory entries. */
export type EndpointId = Endpoint["id"];

/** HTTP methods used by the inventory. */
export type EndpointMethod = Endpoint["method"];

/**
 * The complete inventory for iteration 1.
 *
 * Order is the order a reader meets the product: read the state, then the
 * ledger, then the mutations that change it.
 */
export const endpointInventory = [
  {
    id: "getState",
    method: "GET",
    path: "/api/state",
    summary: "The whole UI projection of server state; the only polled endpoint.",
    req: ["REQ-API-12", "REQ-API-03", "REQ-API-05", "REQ-SES-10"],
    request: null,
    params: null,
    response: appStateSchema,
    binary: false,
  },
  {
    id: "listArtifacts",
    method: "GET",
    path: "/api/artifacts",
    summary: "The session artifact ledger behind the Artifacts marker drawer.",
    req: ["REQ-CAP-01", "REQ-CAP-05"],
    request: null,
    params: null,
    response: artifactListSchema,
    binary: false,
  },
  {
    id: "downloadArtifact",
    method: "GET",
    path: "/api/artifacts/{name}",
    summary: "One artifact as an attachment download; never rendered, never sniffed.",
    req: ["REQ-CAP-06", "REQ-CAP-07", "SEC-13", "REQ-API-09"],
    request: null,
    params: artifactDownloadParamsSchema,
    response: null,
    binary: true,
  },
  {
    id: "launchSession",
    method: "POST",
    path: "/api/session/launch",
    summary: "Launch the managed browser; a repeated launch returns the running one.",
    req: ["REQ-SES-01", "REQ-SES-02", "REQ-BR-06", "REQ-BR-09"],
    request: null,
    params: null,
    response: appStateSchema,
    binary: false,
  },
  {
    id: "stopSession",
    method: "POST",
    path: "/api/session/stop",
    summary: "Stop the managed browser and shut the session down in order.",
    req: ["REQ-SES-06", "REQ-SES-09"],
    request: null,
    params: null,
    response: appStateSchema,
    binary: false,
  },
  {
    id: "captureScreenshot",
    method: "POST",
    path: "/api/artifacts/screenshot",
    summary: "One screenshot of the target page; repeatable, never overwriting.",
    req: ["REQ-CAP-02", "REQ-CAP-03", "REQ-CAP-11", "REQ-SES-12"],
    request: null,
    params: null,
    response: appStateSchema,
    binary: false,
  },
  {
    id: "startRecording",
    method: "POST",
    path: "/api/recording/start",
    summary: "Begin a HAR recording; the file is created on stop, not here.",
    req: ["REQ-CAP-10", "REQ-SES-12"],
    request: null,
    params: null,
    response: appStateSchema,
    binary: false,
  },
  {
    id: "stopRecording",
    method: "POST",
    path: "/api/recording/stop",
    summary: "Finalize the HAR recording and write its file.",
    req: ["REQ-CAP-10"],
    request: null,
    params: null,
    response: appStateSchema,
    binary: false,
  },
  {
    id: "updateConfig",
    method: "PUT",
    path: "/api/config",
    summary: "Save the browser path and the port; an invalid path is not saved.",
    req: ["REQ-CFG-02", "REQ-CFG-06", "REQ-BR-05", "REQ-BR-06"],
    request: configUpdateRequestSchema,
    params: null,
    response: appStateSchema,
    binary: false,
  },
  {
    id: "upsertOverrideRule",
    method: "PUT",
    path: "/api/overrides/{action}",
    summary: "Create or replace the rule for one action; at most one rule per action.",
    req: ["REQ-OVR-01", "REQ-OVR-02", "REQ-OVR-04", "REQ-OVR-05", "REQ-OVR-09"],
    request: overrideUpsertRequestSchema,
    params: z.object({ action: z.enum(OVERRIDE_ACTIONS) }),
    response: appStateSchema,
    binary: false,
  },
] as const;
