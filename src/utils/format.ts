/**
 * Pure time formatting for the UI (composables.md: utilities stay utilities).
 *
 * Every result is rendered `tabular-nums` by the consuming component
 * (DESIGN.md §3 "Numerals"): a changing number never reflows its container.
 */

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Elapsed clock from an ISO-8601 start: `MM:SS` under an hour, `HH:MM:SS`
 * above. The recording marker and the session uptime both derive from it —
 * the start time is server state (`REQ-CAP-10`, `REQ-SES-10`), the elapsed
 * value is a pure derivation, never tab memory.
 */
export function formatElapsed(startedAtIso: string, nowMs: number): string {
  const startedMs = Date.parse(startedAtIso);
  const elapsedMs = Math.max(0, nowMs - startedMs);
  const totalSeconds = Math.floor(elapsedMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

/** Wall clock `HH:MM:SS` local — the ledger's Saved column and start times. */
export function formatClock(iso: string): string {
  const date = new Date(iso);
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}
