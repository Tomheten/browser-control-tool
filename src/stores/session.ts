import { defineStore } from "pinia";
import { computed, ref } from "vue";

/**
 * Session state shape served to the UI.
 *
 * PROVISIONAL. `SPEC.md` `REQ-SES-10`: "The status enumeration is owned by the
 * contracts code." The contracts directory does not exist yet, so this
 * interface is a placeholder guess at the shape, not a contract. When
 * `src/contracts/` lands, delete this interface and import the real schema
 * from there instead. Do not treat the literal status strings below as
 * normative.
 */
export interface SessionState {
    readonly status: "stopped" | "starting" | "running" | "stopping" | "lost";
    readonly targetPage: { title: string; url: string; } | null;
    readonly recording: { active: boolean; startedAt: string | null; };
    readonly config: { browserPath: string | null; port: number; };
}

/**
 * Session store — mirrors the server-side session state.
 *
 * `SPEC.md` `REQ-SES-10`: server-side session state is the single source of
 * truth for the UI. This store is a projection of that state, refreshed by
 * polling (`REQ-API-05`); it never holds a parallel model and never mutates
 * session state on its own. All mutations go through the server API.
 *
 * Polling itself is not implemented here yet: no server or API client exists.
 * `isPollingFast` is the cadence signal a future poller will read.
 */
export const useSessionStore = defineStore("session", () => {
    /** Raw session state as served by the API (`REQ-API-12`). */
    const state = ref<SessionState | null>(null);

    /**
     * Polling cadence signal: fast during startup and while a recording is
     * active, slow when idle (`REQ-API-05`).
     */
    const isPollingFast = computed(() => {
        if (!state.value) return true; // startup
        return state.value.recording.active;
    });

    return { state, isPollingFast };
});