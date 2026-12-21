import { z } from "zod";

import { apiErrorSchema, type ApiError } from "./errors.js";

/**
 * The single JSON envelope (`REQ-API-09`).
 *
 * Every JSON response uses one of the two shapes below. Binary responses —
 * artifact downloads only (`REQ-CAP-06`) — are the documented exception and
 * carry no envelope.
 *
 * The discriminating field is `ok`, so a client narrows on a literal instead of
 * inferring from the HTTP status, and the API client can validate a response
 * with one schema per endpoint.
 *
 * Responses are never cached (`REQ-API-04`); the envelope carries no cache
 * hints and the server emits no caching headers for the API (`SEC-10`).
 */

/** Failed envelope: `ok: false` plus the error payload. */
export const apiErrorEnvelopeSchema = z.object({
  ok: z.literal(false),
  error: apiErrorSchema,
});

export type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelopeSchema>;

/**
 * Success envelope for one payload schema.
 *
 * A factory rather than one schema per payload, because every endpoint binds
 * its own payload type; `endpoints.ts` is where the instances are created.
 *
 * The return type is intentionally inferred: Zod 4 builds the object output as
 * a mapped type over the field schemas, so an explicit
 * `z.ZodType<{ ok: true; data: … }>` annotation is not provably equal to what
 * `z.object()` returns and the call fails to compile. Consumers read the shape
 * with `z.infer<typeof schema>`, which is the same contract.
 */
export function apiSuccessSchema<T extends z.ZodType>(data: T) {
  return z.object({ ok: z.literal(true), data });
}

/** Inferred success payload of an endpoint. */
export type ApiSuccess<T> = {
  ok: true;
  data: T;
};

/** Either shape of the envelope for a given payload type. */
export type ApiEnvelope<T> = ApiSuccess<T> | ApiErrorEnvelope;

export type { ApiError };
