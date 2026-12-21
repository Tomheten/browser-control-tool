import { z } from "zod";

import { OVERRIDE_ACTIONS } from "./enums.js";

/**
 * Override rules — the Behaviour settings block (`REQ-OVR-01` … `REQ-OVR-10`).
 *
 * A rule is an address glob mask plus an action plus the action's parameters.
 * The action registry in `enums.ts` is the single extension point
 * (`REQ-OVR-01`); iteration 1 carries `error` and `pending` only.
 *
 * Invariants encoded here:
 *
 * - `REQ-OVR-04` — at most one rule per action, so the action is the rule's
 *   identity. That is why the write endpoint is keyed by action and is an
 *   upsert rather than a create-with-server-id.
 * - `REQ-OVR-09` — a `pending` duration outside the bounded range is a
 *   validation error and the rule is not activated; the range is a schema
 *   constraint, so an out-of-range value fails at the boundary.
 * - `REQ-OVR-10` — the `error` action answers with the registry status, an
 *   empty body and a text content type.
 * - `REQ-OVR-08` — rules live in session memory; nothing here is persisted to
 *   the config, and the list starts empty on a new session.
 */

/** Response status the `error` action returns, fixed by the registry. */
export const OVERRIDE_ERROR_STATUS = 500;

/** Lower bound of the `pending` hold, milliseconds (`REQ-OVR-09`). */
export const OVERRIDE_PENDING_DURATION_MIN_MS = 0;

/** Upper bound of the `pending` hold, milliseconds (`REQ-OVR-09`). */
export const OVERRIDE_PENDING_DURATION_MAX_MS = 300000;

/** Default `pending` hold when the user does not choose one. */
export const OVERRIDE_PENDING_DURATION_DEFAULT_MS = 5000;

/**
 * Address mask — a glob pattern (`REQ-OVR-03`).
 *
 * Regular expressions are `[BACKLOG]`, so the contract accepts a non-empty
 * string and makes no attempt to validate glob syntax: an unmatchable mask is
 * a user choice, not a contract violation.
 */
export const overrideMaskSchema = z.string().min(1);

/**
 * A rule as served to the UI.
 *
 * Discriminated on `action` so the parameters of one action cannot be attached
 * to another: `error` carries the fixed status, `pending` carries the hold.
 * The UI reads `params` without a cast once it has narrowed on `action`.
 */
export const overrideRuleSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("error"),
    mask: overrideMaskSchema,
    params: z.object({
      status: z.literal(OVERRIDE_ERROR_STATUS),
    }),
    enabled: z.boolean(),
  }),
  z.object({
    action: z.literal("pending"),
    mask: overrideMaskSchema,
    params: z.object({
      durationMs: z
        .number()
        .int()
        .min(OVERRIDE_PENDING_DURATION_MIN_MS)
        .max(OVERRIDE_PENDING_DURATION_MAX_MS),
    }),
    enabled: z.boolean(),
  }),
]);

export type OverrideRule = z.infer<typeof overrideRuleSchema>;

/**
 * Body of `PUT /api/overrides/{action}`.
 *
 * An upsert: it creates the rule for the action or replaces the existing one,
 * which is what `REQ-OVR-04` requires. `durationMs` is accepted only for
 * `pending`; sending it with `error` is a contract break the API client
 * catches, not a value the server ignores.
 */
export const overrideUpsertRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("error"),
    mask: overrideMaskSchema,
    enabled: z.boolean(),
  }),
  z.object({
    action: z.literal("pending"),
    mask: overrideMaskSchema,
    enabled: z.boolean(),
    durationMs: z
      .number()
      .int()
      .min(OVERRIDE_PENDING_DURATION_MIN_MS)
      .max(OVERRIDE_PENDING_DURATION_MAX_MS),
  }),
]);

export type OverrideUpsertRequest = z.infer<typeof overrideUpsertRequestSchema>;

/**
 * Actions that may appear in the rule path segment.
 *
 * Kept next to the rule schemas so the route and the body cannot drift apart:
 * the server rejects a path action that differs from the body action.
 */
export const overrideActionPathSchema = z.enum(OVERRIDE_ACTIONS);

export type OverrideActionPath = z.infer<typeof overrideActionPathSchema>;
