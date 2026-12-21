import { z } from "zod";

import { artifactSchema } from "./artifacts.js";
import { configSchema, profilePathSchema } from "./config.js";
import { RECORDABLE_CAPTURE_KINDS, SESSION_STATUSES } from "./enums.js";
import { apiErrorSchema } from "./errors.js";
import { overrideRuleSchema } from "./overrides.js";
import { isoTimestampSchema, nonEmptyStringSchema } from "./primitives.js";

/**
 * The state served to the UI — the single polling payload (`REQ-API-12`).
 *
 * `REQ-SES-10` makes server-side session state the single source of truth for
 * the UI, and `REQ-API-05` makes polling the only refresh channel. This schema
 * is therefore the whole contract between the server and every screen: one
 * `GET` returns everything the shell, the rail blocks, the gate and the
 * drawer render, so no screen can drift into holding a parallel model.
 *
 * The payload covers, at minimum, the five things `REQ-API-12` names:
 *
 * | `REQ-API-12` element          | field                              |
 * | ----------------------------- | ---------------------------------- |
 * | browser configuration signals | `config`                           |
 * | the session status            | `session.status`                   |
 * | the target page               | `session.targetPage`               |
 * | the active recording state    | `recording`                        |
 * | the active override rules     | `overrides`                        |
 *
 * `version` and `artifacts` are additions: the footer prints the product
 * version on every screen, and the Artifacts marker in the strip is part of
 * the closed marker registry, so both must be present without a second
 * request. `REQ-API-12` states a minimum, not a maximum.
 *
 * GET has no side effects (`REQ-API-03`), which is what makes polling this
 * endpoint safe at any cadence.
 */

/**
 * The target page for every action (`REQ-SES-12`).
 *
 * The first page of the first context. Both fields are shown verbatim and
 * persistently so the user can see where the data comes from; `null` means
 * there are no pages and every action is rejected.
 */
export const targetPageSchema = z.object({
  url: z.string(),
  title: z.string(),
});

export type TargetPage = z.infer<typeof targetPageSchema>;

/**
 * A browser left behind by a crashed server, terminated on the next start
 * (`REQ-SES-08`).
 *
 * The profile is preserved, so the UI only needs the pid to name the process
 * it closed; the profile path is already on the session block.
 */
export const orphanBrowserSchema = z.object({
  pid: z.number().int(),
});

export type OrphanBrowser = z.infer<typeof orphanBrowserSchema>;

/**
 * The browser session block.
 *
 * `pid` and `startedAt` are `null` outside a running session. `lastError`
 * carries the raw cause of a failed launch or operation so the UI can quote it
 * in mono instead of inventing a message; it is cleared on the next successful
 * transition.
 *
 * `orphanDetected` is set for the start that cleaned up a browser left behind
 * by a crashed server (`REQ-SES-08`); the Session & config page renders it as
 * an informational notice, never a modal.
 */
export const sessionSchema = z.object({
  status: z.enum(SESSION_STATUSES),
  pid: z.number().int().nullable(),
  startedAt: isoTimestampSchema.nullable(),
  targetPage: targetPageSchema.nullable(),
  profilePath: profilePathSchema,
  lastError: apiErrorSchema.nullable(),
  orphanDetected: orphanBrowserSchema.nullable(),
});

export type SessionState = z.infer<typeof sessionSchema>;

/**
 * The active recording (`REQ-CAP-10`).
 *
 * `null` when no recording runs. The start time is server state, not tab
 * memory, so the recording survives a UI reload and the elapsed counter in
 * the strip is derived from `startedAt` rather than from a local timer.
 */
export const recordingSchema = z.object({
  kind: z.enum(RECORDABLE_CAPTURE_KINDS),
  startedAt: isoTimestampSchema,
});

export type RecordingState = z.infer<typeof recordingSchema>;

/**
 * Override rules as served to the UI (`REQ-OVR-04`, `REQ-OVR-08`).
 *
 * `activeCount` is the number the Rules marker prints; it counts rules whose
 * `enabled` is true. The list is empty on a new session because rules live in
 * session memory only.
 */
export const overridesStateSchema = z.object({
  rules: z.array(overrideRuleSchema),
  activeCount: z.number().int().min(0),
});

export type OverridesState = z.infer<typeof overridesStateSchema>;

/**
 * The artifact summary the Artifacts marker renders (`REQ-CAP-11`).
 *
 * Count plus the most recent artifact. The full ledger is a separate read
 * because it grows without limit within a session, while the marker only ever
 * needs these two values.
 */
export const artifactsStateSchema = z.object({
  count: z.number().int().min(0),
  last: artifactSchema.nullable(),
});

export type ArtifactsState = z.infer<typeof artifactsStateSchema>;

/** The whole UI projection of server state. */
export const appStateSchema = z.object({
  /** Product version printed by the footer (`bct vX`). */
  version: nonEmptyStringSchema,
  config: configSchema,
  session: sessionSchema,
  recording: recordingSchema.nullable(),
  overrides: overridesStateSchema,
  artifacts: artifactsStateSchema,
});

export type AppState = z.infer<typeof appStateSchema>;
