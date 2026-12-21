import { z } from "zod";

import { GUARD_REASON_CLASSES, HTTP_METHODS, type GuardReasonClass } from "./enums.js";

/**
 * Error codes, guard refusal mapping and the error payload (`SEC-09`,
 * `REQ-API-09`, `REQ-API-10`).
 *
 * `SEC-09` fixes the seven guard refusal reason classes and assigns "the
 * mapping of classes to codes and HTTP statuses" to the contracts code. Both
 * mappings live in this file and nowhere else: the guard middleware reports a
 * class, the error handler turns it into a code and a status through the two
 * tables below.
 *
 * Codes are `SCREAMING_SNAKE_CASE` (`REQ-NAME-09`).
 */

/** Every error code the server can put in an envelope error (`REQ-API-09`). */
export const API_ERROR_CODES = [
  // Guard refusals — one code per reason class (`SEC-06`, `SEC-09`).
  "GUARD_ADDRESS_DENIED",
  "GUARD_HOST_DENIED",
  "GUARD_ORIGIN_DENIED",
  "GUARD_SOURCE_MARKER_DENIED",
  "METHOD_NOT_ALLOWED",
  "UNSUPPORTED_MEDIA_TYPE",
  "PAYLOAD_TOO_LARGE",
  // Request shape.
  "INVALID_JSON",
  "VALIDATION_FAILED",
  // Domain refusals.
  // Capture requested without a running session (`REQ-CAP-03`); the refusal
  // has no side effects.
  "NO_ACTIVE_SESSION",
  // Launch or a data action while no valid browser path is saved
  // (`REQ-BR-09`): the path is mandatory, and the UI gate is not the boundary
  // (`SEC-14`).
  "BROWSER_PATH_INVALID",
  // An action requested while the session has no target page — the first page
  // of the first context (`REQ-SES-12`).
  "NO_TARGET_PAGE",
  // A name that matches no artifact pattern, or one outside the session
  // directory (`REQ-CAP-07`).
  "ARTIFACT_NOT_FOUND",
  "INTERNAL_ERROR",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** HTTP statuses that may accompany an envelope error. */
export const API_ERROR_STATUSES = [400, 403, 404, 405, 409, 413, 415, 422, 500] as const;

export type ApiHttpErrorStatus = (typeof API_ERROR_STATUSES)[number];

/**
 * Guard reason class → error code (`SEC-09`).
 *
 * The four address-level classes are refused before the body is parsed
 * (`REQ-API-08`); `METHOD`, `CONTENT_TYPE` and `BODY_SIZE` are the checks that
 * follow. `METHOD` is the one case where the refusal also carries the list of
 * allowed methods (`REQ-API-10`).
 */
export const GUARD_REFUSAL_CODE_BY_REASON = {
  ADDRESS: "GUARD_ADDRESS_DENIED",
  HOST: "GUARD_HOST_DENIED",
  ORIGIN: "GUARD_ORIGIN_DENIED",
  SOURCE_MARKER: "GUARD_SOURCE_MARKER_DENIED",
  METHOD: "METHOD_NOT_ALLOWED",
  CONTENT_TYPE: "UNSUPPORTED_MEDIA_TYPE",
  BODY_SIZE: "PAYLOAD_TOO_LARGE",
} as const satisfies Record<GuardReasonClass, ApiErrorCode>;

/** Error code → HTTP status. The single source for both mappings. */
export const API_ERROR_HTTP_STATUS = {
  GUARD_ADDRESS_DENIED: 403,
  GUARD_HOST_DENIED: 403,
  GUARD_ORIGIN_DENIED: 403,
  GUARD_SOURCE_MARKER_DENIED: 403,
  METHOD_NOT_ALLOWED: 405,
  UNSUPPORTED_MEDIA_TYPE: 415,
  PAYLOAD_TOO_LARGE: 413,
  INVALID_JSON: 400,
  VALIDATION_FAILED: 422,
  NO_ACTIVE_SESSION: 409,
  BROWSER_PATH_INVALID: 409,
  NO_TARGET_PAGE: 409,
  ARTIFACT_NOT_FOUND: 404,
  INTERNAL_ERROR: 500,
} as const satisfies Record<ApiErrorCode, ApiHttpErrorStatus>;

/**
 * A single field-level validation failure.
 *
 * Rendered under the input it belongs to, never as a toast: the browser path
 * error and the `pending` duration error both use this shape (`REQ-BR-05`,
 * `REQ-OVR-09`).
 */
export const apiFieldErrorSchema = z.object({
  /** JSON field name, `camelCase` (`REQ-NAME-09`). */
  field: z.string().min(1),
  /** Human-readable cause; names the object and the raw reason. */
  message: z.string().min(1),
});

export type ApiFieldError = z.infer<typeof apiFieldErrorSchema>;

/**
 * The error payload inside a failed envelope (`REQ-API-09`).
 *
 * The three contextual fields are `null` rather than absent so the UI can read
 * them without optional chaining and so a missing field is a contract break
 * the API client catches at the boundary, not a silent `undefined` in a
 * component.
 */
export const apiErrorSchema = z.object({
  code: z.enum(API_ERROR_CODES),
  /**
   * Copy for the user. PRODUCT.md Copy Rules: name the object and the raw
   * cause, no apologies. The request body is never quoted here — it is not
   * logged server-side either (`REQ-LOG-06`).
   */
  message: z.string().min(1),
  /** Present for a guard refusal; the class that produced the code. */
  reasonClass: z.enum(GUARD_REASON_CLASSES).nullable(),
  /** Present for `METHOD_NOT_ALLOWED` (`REQ-API-10`). */
  allowedMethods: z.array(z.enum(HTTP_METHODS)).nullable(),
  /** Present for `VALIDATION_FAILED`; one entry per rejected field. */
  fieldErrors: z.array(apiFieldErrorSchema).nullable(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;

/**
 * Payload of a response that is not an envelope: an artifact download
 * (`REQ-CAP-06`). `REQ-API-09` makes binary responses the exception to the
 * single envelope, so this type exists only to name that exception.
 */
export type ApiBinaryResponse = Uint8Array;
