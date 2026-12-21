import { appStateSchema, type AppState } from "../contracts/state.js";

import { requestJson } from "./client.js";

/**
 * The state endpoints.
 *
 * `GET /api/state` is the only polled endpoint (`REQ-API-05`): GET has no
 * side effects (`REQ-API-03`), which is what makes polling safe at any
 * cadence. The payload carries the five things `REQ-API-12` names plus the
 * version and the artifact summary, so no screen needs a second request for
 * the shell (`ui/ARCHITECTURE.md` §5).
 */

/** `GET /api/state` — the whole UI projection of server state. */
export function getState(): Promise<AppState> {
  return requestJson({ method: "GET", path: "/api/state", response: appStateSchema });
}
