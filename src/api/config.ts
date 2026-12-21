import { configUpdateRequestSchema, type ConfigUpdateRequest } from "../contracts/config.js";
import { appStateSchema, type AppState } from "../contracts/state.js";

import { requestJson } from "./client.js";

/**
 * The config endpoint.
 */

/**
 * `PUT /api/config` — save the browser path and the port.
 *
 * Both fields are sent together: the config page saves the form as a unit,
 * and the server applies the two targeted writes without rewriting the rest
 * of the file (`REQ-CFG-02`). A `browserPath` that fails validation is
 * rejected with `VALIDATION_FAILED` and a field error rendered under the
 * input (`REQ-BR-05`); the previous valid value stays (`REQ-CFG-06`).
 *
 * The request is validated against the contract before it leaves: a body the
 * schema rejects is a caller bug, and the boundary catches it here rather
 * than on the server.
 */
export async function updateConfig(request: ConfigUpdateRequest): Promise<AppState> {
  const body = configUpdateRequestSchema.parse(request);
  return requestJson({ method: "PUT", path: "/api/config", body, response: appStateSchema });
}
