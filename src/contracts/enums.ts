/**
 * Shared enumerations owned by the contracts code.
 *
 * `SPEC.md` §0: forms — JSON schemas, error codes, event names, HTTP statuses,
 * file names, envelope — are owned by the contracts code, and duplicating them
 * in the specification is forbidden. This directory is that owner.
 *
 * Wire conventions (`REQ-NAME-09`):
 *
 * - error and event codes: `SCREAMING_SNAKE_CASE`
 * - JSON fields and config keys: `camelCase`
 * - files and paths: `kebab-case`
 *
 * `erasableSyntaxOnly` in `tsconfig.json` forbids TypeScript `enum`, so every
 * enumeration here is a frozen `as const` tuple plus the union inferred from
 * it. The tuple is the runtime value the server validates against; the union
 * is the type the UI consumes.
 */

/**
 * Browser session status served to the UI (`REQ-SES-10`, `REQ-API-12`).
 *
 * The enumeration is owned here, not in `server/ARCHITECTURE.md`: that
 * document states internal service contracts, and its `SessionStatus` is an
 * implementation type. The mapping onto this enumeration belongs to the
 * session service.
 *
 * | value       | meaning                                                      |
 * | ----------- | ------------------------------------------------------------ |
 * | `idle`      | no session; Launch is the only session action available      |
 * | `launching` | launch in progress, the path is re-checked before it starts   |
 * | `running`   | connected; capture and recording are available                |
 * | `stopping`  | stop in progress                                              |
 * | `lost`      | the managed browser is gone (`REQ-SES-07`)                    |
 * | `error`     | launch or an operation failed; the raw cause is in the error  |
 *
 * There is deliberately no `unavailable` value. The setup gate draws
 * `Session · unavailable` (`mockups/screens/setup.md`), but that label is
 * composed by the marker component from two server signals — the session
 * status and `config.valid` — because the status describes the browser
 * session while the gate is a config condition (`REQ-BR-08`, `REQ-BR-09`).
 * Folding the gate into the status would make the enumeration lie about the
 * session, and the marker registry stays closed.
 */
export const SESSION_STATUSES = [
  "idle",
  "launching",
  "running",
  "stopping",
  "lost",
  "error",
] as const;

export type SessionStatus = (typeof SESSION_STATUSES)[number];

/**
 * Capture type registry, iteration-1 rows only (`REQ-CAP-02`).
 *
 * `screenshot` is instantaneous (one action, one result); `har` is
 * long-running (explicit start and stop, `REQ-CAP-10`). `trace` and `console`
 * are `[BACKLOG]` and are deliberately absent — adding a row here is a new
 * requirement, not an edit.
 */
export const CAPTURE_KINDS = ["screenshot", "har"] as const;

export type CaptureKind = (typeof CAPTURE_KINDS)[number];

/**
 * Capture kinds that have an explicit start and stop, and therefore can be
 * "the active recording" (`REQ-CAP-10`).
 *
 * `screenshot` is instantaneous and never appears here; `har` is the only
 * recordable kind in iteration 1. `trace` and `console` would join this list
 * only when their `[BACKLOG]` rows become requirements.
 */
export const RECORDABLE_CAPTURE_KINDS = ["har"] as const satisfies readonly CaptureKind[];

export type RecordableCaptureKind = (typeof RECORDABLE_CAPTURE_KINDS)[number];

/**
 * Override action registry, iteration-1 rows only (`REQ-OVR-02`).
 *
 * The registry is the single extension point for network behaviour overrides;
 * `error` and `pending` are the two actions in effect. Response-body
 * substitution, other response statuses and response delay are `[BACKLOG]`.
 */
export const OVERRIDE_ACTIONS = ["error", "pending"] as const;

export type OverrideAction = (typeof OVERRIDE_ACTIONS)[number];

/**
 * HTTP methods the server accepts (`SEC-06` method check).
 *
 * A request with any other method is refused with the list of allowed methods
 * (`REQ-API-10`); the list travels in the error payload, not only in the
 * `Allow` header, so the UI can render it without parsing headers.
 */
export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

export type HttpMethod = (typeof HTTP_METHODS)[number];

/**
 * Guard refusal reason classes (`SEC-06`, `SEC-09`).
 *
 * The classes are the seven checks of the guard pipeline. Their mapping onto
 * error codes and HTTP statuses lives in `errors.ts` — `SEC-09` assigns that
 * mapping to the contracts code, so no other module invents one.
 *
 * `METHOD`, `CONTENT_TYPE` and `BODY_SIZE` are refused after the address,
 * host, origin and source-marker checks, in pipeline order.
 */
export const GUARD_REASON_CLASSES = [
  "ADDRESS",
  "HOST",
  "ORIGIN",
  "SOURCE_MARKER",
  "METHOD",
  "CONTENT_TYPE",
  "BODY_SIZE",
] as const;

export type GuardReasonClass = (typeof GUARD_REASON_CLASSES)[number];

/**
 * Config file integrity as seen by the UI (`REQ-CFG-07`).
 *
 * | value       | meaning                                                 |
 * | ----------- | ------------------------------------------------------- |
 * | `ok`        | the config on disk parsed and its version is known      |
 * | `recreated` | corrupt JSON: backup kept, file recreated with defaults |
 *
 * `recreated` is what the Session & config page banner renders; the banner
 * names the backup path verbatim.
 *
 * An unknown schema version is deliberately absent. `REQ-CFG-08` makes it a
 * fatal startup error: the process writes the error to the log and exits,
 * advising the user to delete the config so that it is recreated with
 * defaults. The UI never loads in that state, so no integrity value describes
 * it (owner decision, 2026-12-21).
 */
export const CONFIG_INTEGRITIES = ["ok", "recreated"] as const;

export type ConfigIntegrity = (typeof CONFIG_INTEGRITIES)[number];
