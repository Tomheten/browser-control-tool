import { z } from "zod";

import { CAPTURE_KINDS, type CaptureKind } from "./enums.js";
import { absolutePathSchema, isoTimestampSchema } from "./primitives.js";

/**
 * Artifacts — the capture type registry and the file-name contract
 * (`REQ-CAP-02`, `REQ-CAP-05`, `REQ-CAP-06`, `REQ-CAP-07`, `REQ-CAP-11`).
 *
 * `REQ-CAP-07` restricts file access to "the list of allowed names defined by
 * the type registry and the instance number, plus a containment check into the
 * session directory; arbitrary paths are not accepted". That list is the
 * patterns below: one pattern per registry row, the instance number supplied
 * by `REQ-CAP-11`, and nothing else. A name that matches no pattern is
 * `ARTIFACT_NOT_FOUND`, never a path the server resolves.
 *
 * Names are `kebab-case` with a numeric instance suffix (`REQ-NAME-09`,
 * `REQ-CAP-11`); an instantaneous action may be repeated without limit and
 * never overwrites, so the instance number only ever grows.
 */

/** File-name pattern per capture kind — the `REQ-CAP-07` allow-list. */
export const ARTIFACT_FILE_NAME_PATTERNS: Record<CaptureKind, RegExp> = {
  screenshot: /^screenshot-\d+\.png$/,
  har: /^har-\d+\.har$/,
};

/**
 * An artifact file name.
 *
 * A union of the registry patterns rather than one loose pattern, so an
 * unknown extension or a missing instance number fails the schema instead of
 * reaching the filesystem layer.
 */
export const artifactFileNameSchema = z.union([
  z.string().regex(ARTIFACT_FILE_NAME_PATTERNS.screenshot),
  z.string().regex(ARTIFACT_FILE_NAME_PATTERNS.har),
]);

export type ArtifactFileName = z.infer<typeof artifactFileNameSchema>;

/**
 * One saved artifact.
 *
 * `path` is absolute and mono-rendered in the UI (`REQ-CAP-05`); it is
 * displayed and copied, never used as a navigation target. `name` is the
 * allow-listed file name the download endpoint accepts (`REQ-CAP-07`).
 */
export const artifactSchema = z.object({
  kind: z.enum(CAPTURE_KINDS),
  name: artifactFileNameSchema,
  path: absolutePathSchema,
  savedAt: isoTimestampSchema,
});

export type Artifact = z.infer<typeof artifactSchema>;

/**
 * The session artifact ledger.
 *
 * `items` is an array rather than a bare list so a future pagination or
 * filtering parameter (`REQ-SC-10` is `[BACKLOG]`) lands without breaking the
 * shape. Ordering is oldest first, matching the ledger table in the Artifacts
 * drawer.
 */
export const artifactListSchema = z.object({
  items: z.array(artifactSchema),
});

export type ArtifactList = z.infer<typeof artifactListSchema>;

/**
 * The download parameter of `GET /api/artifacts/{name}`.
 *
 * The response is the file itself, served as an attachment and never rendered
 * (`REQ-CAP-06`, `SEC-13`); it is the one response that carries no envelope
 * (`REQ-API-09`).
 */
export const artifactDownloadParamsSchema = z.object({
  name: artifactFileNameSchema,
});

export type ArtifactDownloadParams = z.infer<typeof artifactDownloadParamsSchema>;

/**
 * The capture kinds that produce a file directly from one action.
 *
 * `screenshot` is the instantaneous row of the registry (`REQ-CAP-02`); `har`
 * is produced by the recording endpoints instead, because its file is created
 * on stop and not on start (`REQ-CAP-10`).
 */
export const INSTANT_CAPTURE_KINDS = ["screenshot"] as const satisfies readonly CaptureKind[];

export type InstantCaptureKind = (typeof INSTANT_CAPTURE_KINDS)[number];
