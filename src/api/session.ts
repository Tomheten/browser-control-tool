import { appStateSchema, type AppState } from "../contracts/state.js";

import { requestJson } from "./client.js";

/**
 * The session lifecycle endpoints.
 *
 * A mutation returns the whole state rather than a patched fragment
 * (`endpoints.ts`): the projection can never go stale between the call and
 * the refetch. The client still refetches after a mutation
 * (`ui/ARCHITECTURE.md` §4 — no optimistic writes); the returned state is
 * what the store adopts.
 */

/**
 * `POST /api/session/launch` — launch the managed browser.
 *
 * A repeated launch returns the running one (`REQ-SES-01`, `REQ-SES-02`);
 * the path is re-checked before the browser starts (`REQ-BR-06`,
 * `REQ-BR-09`). A refusal without a valid path arrives as
 * `BROWSER_PATH_INVALID`.
 */
export function launchSession(): Promise<AppState> {
  return requestJson({ method: "POST", path: "/api/session/launch", response: appStateSchema });
}

/**
 * `POST /api/session/stop` — stop the managed browser and shut the session
 * down in order (`REQ-SES-06`, `REQ-SES-09`: the shutdown order and its
 * deadlines are server-side; the UI only waits for the state to settle).
 */
export function stopSession(): Promise<AppState> {
  return requestJson({ method: "POST", path: "/api/session/stop", response: appStateSchema });
}
