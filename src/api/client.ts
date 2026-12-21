import type { ZodType } from "zod";
import type { GuardReasonClass, HttpMethod } from "../contracts/enums.js";
import { apiErrorEnvelopeSchema, apiSuccessSchema } from "../contracts/envelope.js";
import type { ApiError, ApiErrorCode, ApiFieldError } from "../contracts/errors.js";

/**
 * `src/api/` — the only module that talks HTTP (`ui/ARCHITECTURE.md` §5, §11).
 *
 * Rules the client enforces at the boundary so that stores and screens never
 * have to:
 *
 * - Relative URLs only (`REQ-API-02`): an absolute or protocol-relative URL
 *   is rejected before the request leaves. The server emits no CORS headers,
 *   so a cross-origin call would fail anyway — the guard turns it into an
 *   immediate, explicit bug signal instead of an opaque fetch rejection.
 * - Single envelope (`REQ-API-09`): the client narrows on the `ok` literal,
 *   not on the HTTP status, and validates the payload against the endpoint's
 *   contract schema. A server drift breaks here, not inside a component.
 * - Typed refusals (`SEC-09`): a guard refusal reason class, the allowed
 *   methods (`REQ-API-10`) and the field errors (`REQ-BR-05`, `REQ-OVR-09`)
 *   travel on `ApiClientError`, so the UI can name the object and the raw
 *   cause (PRODUCT.md Copy Rules) without parsing anything itself.
 * - Never cached (`REQ-API-04`): every request carries `cache: "no-store"`.
 * - No Vue reactivity (`ui/ARCHITECTURE.md` §3): the client returns parsed
 *   contract types; the stores project them.
 */

/**
 * The server refused the request: a failed envelope (`REQ-API-09`).
 *
 * The contextual fields are `null` rather than absent, mirroring the error
 * payload, so the UI reads them without optional chaining.
 */
export class ApiClientError extends Error {
  /** The single error code of the envelope error (`REQ-API-09`). */
  readonly code: ApiErrorCode;
  /** The HTTP status that accompanied the envelope error. */
  readonly httpStatus: number;
  /** The guard refusal class that produced the code (`SEC-09`), or `null`. */
  readonly reasonClass: GuardReasonClass | null;
  /** The allowed methods of a `METHOD_NOT_ALLOWED` refusal (`REQ-API-10`). */
  readonly allowedMethods: HttpMethod[] | null;
  /** One entry per rejected field of a `VALIDATION_FAILED` refusal. */
  readonly fieldErrors: ApiFieldError[] | null;

  constructor(payload: ApiError, httpStatus: number) {
    super(payload.message);
    this.name = "ApiClientError";
    this.code = payload.code;
    this.httpStatus = httpStatus;
    this.reasonClass = payload.reasonClass;
    this.allowedMethods = payload.allowedMethods;
    this.fieldErrors = payload.fieldErrors;
  }
}

/**
 * The response broke the contract, or the transport failed.
 *
 * This is a developer-facing signal (a server drift, a caller bug, a network
 * error), never a user-facing refusal: the UI surfaces `ApiClientError`
 * payloads, and treats a contract error as a bug report, not a message.
 * A network failure of the fetch itself is wrapped here, so every failure
 * that leaves the client is one of these two classes.
 */
export class ApiContractError extends Error {
  /** The HTTP method of the request that produced the error. */
  readonly method: string;
  /** The relative request path that produced the error. */
  readonly path: string;

  constructor(message: string, method: string, path: string) {
    super(message);
    this.name = "ApiContractError";
    this.method = method;
    this.path = path;
  }
}

/** The body of a binary response — the artifact download (`REQ-CAP-06`). */
export interface BinaryDownload {
  /** The raw file bytes; never rendered by the UI, only downloaded. */
  bytes: Uint8Array;
  /** The `content-type` the server sent; empty when absent. */
  contentType: string;
}

interface RequestJsonOptions<T> {
  method: HttpMethod;
  /** The relative path from the endpoint inventory (`REQ-API-02`). */
  path: string;
  /** JSON-serialisable request body; omitted on requests without one. */
  body?: unknown;
  /** The payload schema of the success envelope — the endpoint's contract. */
  response: ZodType<T>;
}

/**
 * One JSON request: fetch, envelope unwrap, contract validation.
 *
 * Returns the parsed `data` of the success envelope, or throws:
 *
 * - `ApiClientError` for a failed envelope (the server refused on purpose);
 * - `ApiContractError` for a non-JSON response, a malformed envelope or a
 *   payload that fails its schema (the contract broke).
 */
export async function requestJson<T>(options: RequestJsonOptions<T>): Promise<T> {
  const { method, path, body, response } = options;
  assertRelativePath(method, path);

  const init: RequestInit = { method, cache: "no-store" };
  if (body !== undefined) {
    init.headers = { "content-type": "application/json" };
    init.body = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(path, init);
  } catch (cause) {
    throw new ApiContractError(`Network error: ${describeCause(cause)}`, method, path);
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw new ApiContractError(`Response is not JSON (HTTP ${res.status})`, method, path);
  }

  if (isFalseEnvelope(json)) {
    const parsed = apiErrorEnvelopeSchema.safeParse(json);
    if (parsed.success) {
      throw new ApiClientError(parsed.data.error, res.status);
    }
    throw new ApiContractError(
      `Error envelope failed contract validation (HTTP ${res.status})`,
      method,
      path,
    );
  }

  const success = apiSuccessSchema(response).safeParse(json);
  if (!success.success) {
    const first = success.error.issues[0]?.message ?? "unknown shape";
    throw new ApiContractError(
      `Response failed contract validation (HTTP ${res.status}): ${first}`,
      method,
      path,
    );
  }
  return success.data.data;
}

/**
 * One binary request: the artifact download is the documented exception to
 * the single envelope (`REQ-API-09`, `REQ-CAP-06`).
 *
 * A non-OK response still carries an envelope error, so refusals
 * (`ARTIFACT_NOT_FOUND` and friends) surface as `ApiClientError` like every
 * other refusal; only the success path skips envelope handling.
 */
export async function requestBinary(path: string): Promise<BinaryDownload> {
  assertRelativePath("GET", path);
  let res: Response;
  try {
    res = await fetch(path, { method: "GET", cache: "no-store" });
  } catch (cause) {
    throw new ApiContractError(`Network error: ${describeCause(cause)}`, "GET", path);
  }
  if (!res.ok) {
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new ApiContractError(`Refusal is not JSON (HTTP ${res.status})`, "GET", path);
    }
    const parsed = apiErrorEnvelopeSchema.safeParse(json);
    if (parsed.success) {
      throw new ApiClientError(parsed.data.error, res.status);
    }
    throw new ApiContractError(
      `Refusal failed contract validation (HTTP ${res.status})`,
      "GET",
      path,
    );
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  return { bytes, contentType: res.headers.get("content-type") ?? "" };
}

/**
 * `REQ-API-02`: relative URLs only. A leading `//` is protocol-relative and
 * therefore absolute — both forms are rejected before the network.
 */
function assertRelativePath(method: HttpMethod, path: string): void {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new ApiContractError(`Absolute URLs are forbidden (REQ-API-02): ${path}`, method, path);
  }
}

function isFalseEnvelope(value: unknown): boolean {
  return typeof value === "object" && value !== null && "ok" in value && value.ok === false;
}

function describeCause(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}
