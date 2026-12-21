import { appStateSchema, type AppState } from "../contracts/state.js";

import { requestJson } from "./client.js";

/**
 * The long-running recording endpoints (`REQ-CAP-10`).
 *
 * Recording begins on start; the HAR file is created on stop, not here. The
 * UI shows whether a recording is active and when it started — the start time
 * is server state (`state.recording.startedAt`), so it survives a UI reload.
 */

/**
 * `POST /api/recording/start` — begin a HAR recording.
 *
 * Starting a second recording while one is active is refused by the server
 * and blocked by the UI (`REQ-CAP-12`).
 */
export function startRecording(): Promise<AppState> {
  return requestJson({ method: "POST", path: "/api/recording/start", response: appStateSchema });
}

/** `POST /api/recording/stop` — finalize the HAR recording and write its file. */
export function stopRecording(): Promise<AppState> {
  return requestJson({ method: "POST", path: "/api/recording/stop", response: appStateSchema });
}
