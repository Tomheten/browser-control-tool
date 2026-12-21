import { z } from "zod";

import { CONFIG_INTEGRITIES } from "./enums.js";
import { absolutePathSchema } from "./primitives.js";

/**
 * Config — the Session & config page and the footer's base values
 * (`REQ-CFG-01` … `REQ-CFG-10`, `REQ-BR-05` … `REQ-BR-09`).
 *
 * Iteration-1 surface is exactly the browser path plus the server parameters
 * (`REQ-CFG-10`); override rules are session memory and never appear here
 * (`REQ-OVR-08`). The page is called "config", never "settings"
 * (`REQ-NAME-10`).
 *
 * The listen address is the fixed literal `127.0.0.1` (`REQ-CFG-03`,
 * `REQ-API-01`): it is part of the contract so the UI renders it read-only
 * instead of offering an input that the server would ignore.
 */

/** The listen address, fixed for the whole product. */
export const LISTEN_ADDRESS = "127.0.0.1";

/** Default port when neither the CLI flag nor the config sets one. */
export const DEFAULT_PORT = 3007;

/**
 * Config as served to the UI.
 *
 * `browserPath` is `null` while unset and `valid` is false while the saved
 * path failed validation; together they are the gate condition
 * (`REQ-BR-08`, `REQ-BR-09`). `integrity` and `backupPath` drive the config
 * page banner for the corrupt-config recovery state (`REQ-CFG-07`).
 *
 * An unknown schema version never reaches this schema: `REQ-CFG-08` is a
 * fatal startup error, so the UI is not serving when it happens.
 */
export const configSchema = z.object({
  browserPath: z.string().nullable(),
  valid: z.boolean(),
  port: z.number().int().min(1).max(65535),
  listenAddress: z.literal(LISTEN_ADDRESS),
  schemaVersion: z.number().int(),
  integrity: z.enum(CONFIG_INTEGRITIES),
  backupPath: z.string().nullable(),
});

export type Config = z.infer<typeof configSchema>;

/**
 * Body of `PUT /api/config`.
 *
 * Both fields are required and sent together: the config page saves the form
 * as a unit, and `REQ-CFG-02` forbids rewriting unrelated keys wholesale —
 * the server applies these two targeted writes and leaves the rest of the file
 * untouched.
 *
 * A `browserPath` that fails validation is rejected with `VALIDATION_FAILED`
 * and a field error; the previous valid value stays in the config
 * (`REQ-BR-05`, `REQ-CFG-06`).
 */
export const configUpdateRequestSchema = z.object({
  browserPath: z.string().min(1),
  port: z.number().int().min(1).max(65535),
});

export type ConfigUpdateRequest = z.infer<typeof configUpdateRequestSchema>;

/**
 * The dedicated profile directory, shown on the session card (`REQ-SES-04`).
 *
 * A constant rather than a config value: the user's everyday profile is
 * forbidden, so there is nothing to configure here.
 */
export const profilePathSchema = absolutePathSchema;

export type ProfilePath = z.infer<typeof profilePathSchema>;
