/**
 * Event names owned by the contracts code (`REQ-NAME-09`, SPEC §0.3).
 *
 * `SPEC.md` §0.3 states that the error-code and event enumerations are owned by
 * the contracts code. Iteration 1 has no realtime channel (`D-0008`,
 * `REQ-SC-06` is `[BACKLOG]`), so the events here are **log** events, not a
 * pub/sub topic list: the ones the specification mandates for logging, plus
 * the fatal startup event `REQ-CFG-08` produces.
 *
 * Every name is `SCREAMING_SNAKE_CASE` (`REQ-NAME-09`).
 *
 * What an event carries is fixed by the logging rules, not by this file:
 * `REQ-LOG-06` forbids request bodies, page data and profile contents in the
 * logs, and `REQ-LOG-10` allows a rule mask but not the contents of the
 * intercepted request or response. An event therefore names the object and the
 * outcome, never the payload.
 */

/**
 * A guard refusal, logged as one event with its reason class (`REQ-LOG-08`).
 *
 * The reason class comes from `GUARD_REASON_CLASSES`; the request body is
 * never part of the event.
 */
export const LOG_EVENT_GUARD_REFUSAL = "GUARD_REFUSAL";

/** A HAR recording started (`REQ-LOG-10`). */
export const LOG_EVENT_RECORDING_STARTED = "RECORDING_STARTED";

/** A HAR recording stopped and its file written (`REQ-LOG-10`). */
export const LOG_EVENT_RECORDING_STOPPED = "RECORDING_STOPPED";

/** An artifact saved to a numbered file (`REQ-LOG-10`). */
export const LOG_EVENT_ARTIFACT_SAVED = "ARTIFACT_SAVED";

/** An override rule enabled (`REQ-LOG-10`). The mask is logged, not the traffic. */
export const LOG_EVENT_OVERRIDE_RULE_ENABLED = "OVERRIDE_RULE_ENABLED";

/** An override rule disabled (`REQ-LOG-10`). The mask is logged, not the traffic. */
export const LOG_EVENT_OVERRIDE_RULE_DISABLED = "OVERRIDE_RULE_DISABLED";

/**
 * The config schema version is unknown and the process refuses to start
 * (`REQ-CFG-08`).
 *
 * The message names the version found and advises the user to delete the
 * config file so that it is recreated with defaults. It goes to the log and to
 * the terminal; the UI never loads in this state, so no API surface describes
 * it and no error code carries it.
 */
export const LOG_EVENT_CONFIG_SCHEMA_UNKNOWN = "CONFIG_SCHEMA_UNKNOWN";

/** Every log event name, for a server-side exhaustive check. */
export const LOG_EVENTS = [
  LOG_EVENT_GUARD_REFUSAL,
  LOG_EVENT_RECORDING_STARTED,
  LOG_EVENT_RECORDING_STOPPED,
  LOG_EVENT_ARTIFACT_SAVED,
  LOG_EVENT_OVERRIDE_RULE_ENABLED,
  LOG_EVENT_OVERRIDE_RULE_DISABLED,
  LOG_EVENT_CONFIG_SCHEMA_UNKNOWN,
] as const;

export type LogEvent = (typeof LOG_EVENTS)[number];
