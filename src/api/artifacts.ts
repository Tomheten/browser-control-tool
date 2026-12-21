import {
  artifactFileNameSchema,
  artifactListSchema,
  type ArtifactList,
} from "../contracts/artifacts.js";
import { appStateSchema, type AppState } from "../contracts/state.js";

import { requestBinary, requestJson, type BinaryDownload } from "./client.js";

/**
 * The artifact endpoints: the ledger, the instantaneous capture and the
 * attachment download.
 */

/**
 * `GET /api/artifacts` — the session artifact ledger behind the Artifacts
 * marker drawer (`REQ-CAP-01`, `REQ-CAP-05`). Oldest first; the ledger grows
 * without limit within a session, which is why it is a separate read from the
 * polled state (`state.ts`).
 */
export function listArtifacts(): Promise<ArtifactList> {
  return requestJson({ method: "GET", path: "/api/artifacts", response: artifactListSchema });
}

/**
 * `POST /api/artifacts/screenshot` — one screenshot of the target page.
 *
 * Instantaneous and repeatable without limit; every save creates a new file
 * with an instance number and never overwrites (`REQ-CAP-02`, `REQ-CAP-03`,
 * `REQ-CAP-11`). Capture without an active session or without a target page
 * is refused with no side effects (`NO_ACTIVE_SESSION`, `NO_TARGET_PAGE`).
 */
export function captureScreenshot(): Promise<AppState> {
  return requestJson({
    method: "POST",
    path: "/api/artifacts/screenshot",
    response: appStateSchema,
  });
}

/**
 * `GET /api/artifacts/{name}` — one artifact as an attachment download.
 *
 * The name is validated against the `REQ-CAP-07` allow-list before the
 * request leaves, so an arbitrary path is never sent. The response is the
 * file itself, served as an attachment and never rendered (`REQ-CAP-06`,
 * `SEC-13`): the UI presents the absolute path (mono, copyable) and a
 * download link, and never embeds the content.
 */
export async function downloadArtifact(name: string): Promise<BinaryDownload> {
  const parsed = artifactFileNameSchema.safeParse(name);
  if (!parsed.success) {
    throw new Error(`Artifact name is outside the allow-list (REQ-CAP-07): ${name}`);
  }
  return requestBinary(`/api/artifacts/${encodeURIComponent(parsed.data)}`);
}
