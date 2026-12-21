import { defineStore } from "pinia";
import { computed, ref } from "vue";

import type { AppState } from "../contracts/index.js";

/**
 * Session store — the projection of the server-side state.
 *
 * `REQ-SES-10`: server-side session state is the single source of truth for the
 * UI. This store mirrors it and derives from it; it never holds a parallel
 * model and never mutates session state on its own. All mutations go through
 * the API, and after a mutation the state is refetched rather than guessed
 * (`ui/ARCHITECTURE.md` §4 — no optimistic writes).
 *
 * The state type comes from the contracts code, not from a local interface:
 * `src/contracts/state.ts` owns `AppState`, the payload of `GET /api/state`
 * (`REQ-API-12`). The provisional `SessionState` interface that used to live
 * here is gone, and with it the literal status strings that were never
 * normative.
 *
 * Polling itself is not implemented here yet — no API client exists. The store
 * only owns the shape and the cadence signal.
 */
export const useSessionStore = defineStore("session", () => {
  /**
   * Raw state as served by the API, or `null` before the first successful
   * poll. `null` is the startup condition, not an error.
   */
  const state = ref<AppState | null>(null);

  /**
   * Polling cadence signal: fast while the app is starting or a recording is
   * active, slow when idle (`REQ-API-05`).
   *
   * Both conditions are read off the server state — an absent state means the
   * app has not polled yet, a non-null `recording` means a recording runs —
   * so the signal can never disagree with what the server reports.
   */
  const isPollingFast = computed(() => {
    if (!state.value) return true;
    return state.value.recording !== null;
  });

  return { state, isPollingFast };
});
