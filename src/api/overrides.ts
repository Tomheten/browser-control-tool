import { overrideUpsertRequestSchema, type OverrideUpsertRequest } from "../contracts/overrides.js";
import { appStateSchema, type AppState } from "../contracts/state.js";

import { requestJson } from "./client.js";

/**
 * The override rules endpoint — the Behaviour settings block.
 */

/**
 * `PUT /api/overrides/{action}` — create or replace the rule for one action.
 *
 * At most one rule per action (`REQ-OVR-04`), so the action is the rule's
 * identity and the write is an upsert keyed by it. The path action is derived
 * from the body action and must match it — the server rejects a mismatch, and
 * the client never produces one (`REQ-OVR-01`, `REQ-OVR-02`).
 *
 * A `pending` duration outside 0…300000 ms fails the schema at the boundary
 * (`REQ-OVR-09`), so an out-of-range value never reaches the server as a
 * valid rule. Rules live in session memory only (`REQ-OVR-08`); nothing here
 * is persisted to the config.
 *
 * The request is validated against the contract before it leaves: sending
 * `durationMs` with `error` is a contract break the client catches, not a
 * value the server ignores.
 */
export async function upsertOverrideRule(request: OverrideUpsertRequest): Promise<AppState> {
  const body = overrideUpsertRequestSchema.parse(request);
  return requestJson({
    method: "PUT",
    path: `/api/overrides/${encodeURIComponent(body.action)}`,
    body,
    response: appStateSchema,
  });
}
