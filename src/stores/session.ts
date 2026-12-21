import { defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";

import * as api from "../api/index.js";
import type { ConfigUpdateRequest } from "../contracts/config.js";
import type { AppState } from "../contracts/index.js";
import type { OverrideUpsertRequest } from "../contracts/overrides.js";

/**
 * Session store — the projection of the server-side state.
 *
 * `REQ-SES-10`: server-side session state is the single source of truth for
 * the UI. This store mirrors it and derives from it; it never holds a
 * parallel model and never mutates session state on its own. All mutations
 * go through the API, and a mutation returns the whole state
 * (`endpoints.ts`), which the store adopts — there are no optimistic writes
 * and no stale window between the call and the refetch
 * (`ui/ARCHITECTURE.md` §4).
 *
 * The state type comes from the contracts code (`REQ-API-12`). Polling
 * (`REQ-API-05`) lives here too: the shell owns the lifecycle
 * (start on mount, stop on unmount), the store owns the loop and the
 * cadence signal `isPollingFast`.
 */

/** Fast cadence while the app is starting or a recording is active (`REQ-API-05`). */
const FAST_POLL_MS = 1000;

/**
 * Slow cadence when idle (`REQ-API-05`). The numbers are a local decision:
 * the requirement fixes the shape — fast during startup and an active
 * recording, slow when idle — not the values.
 */
const SLOW_POLL_MS = 5000;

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

  /**
   * True while a mutation is in flight. Buttons disable on it, and the
   * mutation guard below drops a concurrent attempt instead of racing it.
   */
  const isBusy = shallowRef(false);

  /**
   * The refusal of the last user action (`REQ-API-09`, `SEC-09`), for the
   * inline alerts and the field errors rendered under their inputs
   * (`REQ-BR-05`, `REQ-OVR-09`). Reset on every action; a successful action
   * leaves it `null`.
   */
  const actionError = shallowRef<api.ApiClientError | api.ApiContractError | null>(null);

  let timer: ReturnType<typeof setTimeout> | undefined;
  let polling = false;

  /**
   * Bumped on every adopted state. A poll that started before a mutation
   * adopted a newer state is stale and must not overwrite it.
   */
  let revision = 0;

  function adopt(next: AppState): void {
    revision += 1;
    state.value = next;
  }

  async function refresh(): Promise<void> {
    const at = revision;
    try {
      const next = await api.getState();
      if (at === revision) {
        state.value = next;
      }
    } catch {
      // A failed poll keeps the last known state; the next tick retries.
      // Poll failures are not user-action refusals, so actionError stays clean.
    }
  }

  function schedule(): void {
    if (!polling) return;
    // The cadence is re-read on every re-arm, so a recording start or the
    // end of startup takes effect on the next tick (ui/ARCHITECTURE.md §5).
    timer = setTimeout(
      () => {
        void refresh().finally(schedule);
      },
      isPollingFast.value ? FAST_POLL_MS : SLOW_POLL_MS,
    );
  }

  /** Start the poll loop. The shell owns the lifecycle: mount starts, unmount stops. */
  function startPolling(): void {
    if (polling) return;
    polling = true;
    void refresh();
    schedule();
  }

  /** Stop the poll loop and drop the pending timer with it. */
  function stopPolling(): void {
    polling = false;
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  }

  /**
   * One mutation: call it, adopt the state the server returned, surface the
   * refusal. Both error classes travel to `actionError`; anything else is a
   * bug and rethrows.
   */
  async function runMutation(mutation: () => Promise<AppState>): Promise<void> {
    if (isBusy.value) return;
    isBusy.value = true;
    actionError.value = null;
    try {
      adopt(await mutation());
    } catch (error) {
      if (error instanceof api.ApiClientError || error instanceof api.ApiContractError) {
        actionError.value = error;
      } else {
        throw error;
      }
    } finally {
      isBusy.value = false;
    }
  }

  /** `POST /api/session/launch` — `REQ-SES-01`, `REQ-SES-02`, `REQ-BR-06`, `REQ-BR-09`. */
  function launch(): Promise<void> {
    return runMutation(api.launchSession);
  }

  /** `POST /api/session/stop` — `REQ-SES-06`, `REQ-SES-09`. */
  function stop(): Promise<void> {
    return runMutation(api.stopSession);
  }

  /** `POST /api/artifacts/screenshot` — `REQ-CAP-02`, `REQ-CAP-03`, `REQ-CAP-11`, `REQ-SES-12`. */
  function screenshot(): Promise<void> {
    return runMutation(api.captureScreenshot);
  }

  /** `POST /api/recording/start` — `REQ-CAP-10`, `REQ-CAP-12`. */
  function startRecording(): Promise<void> {
    return runMutation(api.startRecording);
  }

  /** `POST /api/recording/stop` — `REQ-CAP-10`. */
  function stopRecording(): Promise<void> {
    return runMutation(api.stopRecording);
  }

  /** `PUT /api/config` — `REQ-CFG-02`, `REQ-CFG-06`, `REQ-BR-05`, `REQ-BR-06`. */
  function saveConfig(request: ConfigUpdateRequest): Promise<void> {
    return runMutation(() => api.updateConfig(request));
  }

  /** `PUT /api/overrides/{action}` — `REQ-OVR-01`, `REQ-OVR-02`, `REQ-OVR-04`, `REQ-OVR-05`, `REQ-OVR-09`. */
  function upsertOverrideRule(request: OverrideUpsertRequest): Promise<void> {
    return runMutation(() => api.upsertOverrideRule(request));
  }

  return {
    state,
    isPollingFast,
    isBusy,
    actionError,
    startPolling,
    stopPolling,
    launch,
    stop,
    screenshot,
    startRecording,
    stopRecording,
    saveConfig,
    upsertOverrideRule,
  };
});
