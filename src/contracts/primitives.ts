import { z } from "zod";

/**
 * Primitives shared by the contract schemas.
 *
 * Kept in one place so every timestamp, path and identifier in the API is
 * validated the same way on both sides of the boundary.
 */

/**
 * An ISO-8601 UTC timestamp, second or millisecond precision, `Z` suffix.
 *
 * This is the wire form of every time value in the product: the session start
 * (`REQ-SES-10`), the recording start (`REQ-CAP-10`) and an artifact's save
 * time (`REQ-CAP-05`). A plain string would let the UI format whatever the
 * server happened to send; the pattern makes a format drift a contract break
 * caught at the API boundary instead of a `Invalid Date` in a component.
 */
export const isoTimestampSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/);

export type IsoTimestamp = z.infer<typeof isoTimestampSchema>;

/**
 * A UTC session directory name (`REQ-FS-11`).
 *
 * `YYYY-MM-DD_HH-mm-ss`, with a numeric suffix appended on collision.
 *
 * No response schema carries this value, so it looks unused from the web
 * side: it is the server's containment check that consumes it (`REQ-CAP-07`
 * resolves an artifact name inside the session directory and rejects anything
 * else). `SPEC.md` §17 assigns artifact and log file names to the contracts
 * code, so the pattern belongs here rather than being re-derived inside the
 * server.
 */
export const sessionDirectoryNameSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}(?:-\d+)?$/);

export type SessionDirectoryName = z.infer<typeof sessionDirectoryNameSchema>;

/**
 * An absolute filesystem path as shown to the user.
 *
 * Absolute because `REQ-CAP-05` requires the UI to show the absolute path to a
 * saved artifact; the path is displayed in mono and is copyable, never turned
 * into a link target that the browser would navigate to.
 */
export const absolutePathSchema = z
  .string()
  .startsWith("/")
  .or(z.string().regex(/^[A-Za-z]:[\\/]/));

export type AbsolutePath = z.infer<typeof absolutePathSchema>;

/** A non-empty identifier or label. */
export const nonEmptyStringSchema = z.string().min(1);

export type NonEmptyString = z.infer<typeof nonEmptyStringSchema>;
