/**
 * The status-strip marker model — the closed marker registry of the IA of
 * 2026-12-05 (`mockups/screens/_gaps.md`), rendered as MarkerChips by
 * StatusStrip.
 *
 * A pure function of the polled state (`AppState`) plus a clock: markers are
 * projections, never a parallel model (`REQ-SES-10`). The gate composition is
 * here too — `Session · unavailable` is drawn from two server signals, the
 * session status and `config.valid` (`enums.ts` SESSION_STATUSES doc): the
 * status describes the browser session, the gate is a config condition.
 *
 * Registry order is canonical (Session, Target page, Recording, Rules,
 * Artifacts); the block the user works in promotes its own marker to the
 * second slot, the way the screen mockups draw it (prolonged promotes
 * Recording, behaviour promotes Rules).
 */

import type { AppState, SessionStatus } from "../contracts/index.js";
import type { MarkerId } from "../stores/ui.js";
import { formatElapsed } from "../utils/format.js";

/** The tone pair a marker chip renders in; `neutral` and `muted` carry no hue. */
export type MarkerTone = "neutral" | "muted" | "ok" | "warn" | "danger" | "info";

/** One chip of the strip — everything MarkerChip needs, nothing more. */
export interface MarkerDescriptor {
  id: MarkerId;
  label: string;
  value: string;
  tone: MarkerTone;
  /** CSS color of the state dot, or `null` for a dotless chip. */
  dot: string | null;
  /** The value is a copyable path/URL — mono, ellipsis. */
  mono: boolean;
  /** The value is a changing number — tabular numerals. */
  tabular: boolean;
}

/** The rail block whose marker the strip promotes; `null` keeps the canonical order. */
export type MarkerEmphasis = "prolonged" | "behaviour" | null;

const STATUS_TONE: Record<SessionStatus, { tone: MarkerTone; dot: string }> = {
  idle: { tone: "muted", dot: "var(--text-muted)" },
  launching: { tone: "warn", dot: "var(--status-warn)" },
  running: { tone: "ok", dot: "var(--status-ok)" },
  stopping: { tone: "warn", dot: "var(--status-warn)" },
  lost: { tone: "danger", dot: "var(--status-danger)" },
  error: { tone: "danger", dot: "var(--status-danger)" },
};

/**
 * Build the strip for one state snapshot.
 *
 * `nowMs` is passed in (not read inside) so the function stays pure and the
 * elapsed clock is testable: the caller owns the ticking.
 */
export function buildMarkers(
  state: AppState | null,
  nowMs: number,
  emphasis: MarkerEmphasis = null,
): MarkerDescriptor[] {
  if (state === null) {
    return [];
  }

  const { config, session, recording, overrides, artifacts } = state;

  // The gate condition collapses the registry to the Session marker: without
  // a valid path there is no target page, no recording, no rules and no
  // artifacts to report (`REQ-BR-08`, `REQ-BR-09`).
  const unavailable = config.browserPath === null || !config.valid;
  if (unavailable) {
    return [
      {
        id: "session",
        label: "Session",
        value: "unavailable",
        tone: "muted",
        dot: "var(--text-muted)",
        mono: false,
        tabular: false,
      },
    ];
  }

  const sessionStatus = STATUS_TONE[session.status];
  const sessionValue =
    session.status === "running" && session.pid !== null
      ? `running · PID ${session.pid}`
      : session.status;

  const markers: MarkerDescriptor[] = [
    {
      id: "session",
      label: "Session",
      value: sessionValue,
      tone: sessionStatus.tone,
      dot: sessionStatus.dot,
      mono: false,
      tabular: false,
    },
    {
      id: "target-page",
      label: "Target page",
      value: session.targetPage?.url ?? "—",
      tone: session.targetPage === null ? "muted" : "neutral",
      dot: null,
      mono: session.targetPage !== null,
      tabular: false,
    },
    {
      id: "recording",
      label: recording === null ? "Recording" : "REC",
      value: recording === null ? "off" : formatElapsed(recording.startedAt, nowMs),
      tone: recording === null ? "muted" : "danger",
      dot: recording === null ? null : "var(--status-danger)",
      mono: false,
      tabular: recording !== null,
    },
    {
      id: "rules",
      label: "Rules",
      value: overrides.activeCount > 0 ? `${overrides.activeCount} active` : "0",
      tone: overrides.activeCount > 0 ? "info" : "muted",
      dot: null,
      mono: false,
      tabular: overrides.activeCount > 0,
    },
    {
      id: "artifacts",
      label: "Artifacts",
      value: String(artifacts.count),
      tone: artifacts.count > 0 ? "neutral" : "muted",
      dot: null,
      mono: false,
      tabular: artifacts.count > 0,
    },
  ];

  // Promote the emphasized marker to the second slot (after Session), the
  // way prolonged-actions.md and behaviour.md draw their strips.
  if (emphasis === "prolonged" || emphasis === "behaviour") {
    const promotedId: MarkerId = emphasis === "prolonged" ? "recording" : "rules";
    const index = markers.findIndex((marker) => marker.id === promotedId);
    if (index > 1) {
      const [promoted] = markers.splice(index, 1);
      markers.splice(1, 0, promoted);
    }
  }

  return markers;
}
