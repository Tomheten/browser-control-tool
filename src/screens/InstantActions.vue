<script setup lang="ts">
/**
 * Instant actions block (`REQ-CAP-02` instantaneous kind): one action → one
 * result. Capture exists only with an active session — otherwise the block
 * renders the teaching empty state and the request would be refused with no
 * side effects regardless (`REQ-CAP-03`, `SEC-14`: the disabled UI is not the
 * boundary). Repeats are unlimited and never overwrite (`REQ-CAP-11`);
 * results live under the Artifacts marker, not here (IA rule: block =
 * functionality only).
 *
 * While a recording runs, the capture is blocked in place (`REQ-CAP-12`):
 * visible, `aria-disabled`, the reason printed next to it. A capture
 * interrupted by browser loss produces no artifact and reports the loss in
 * the danger tone (`REQ-SES-07`); retry after relaunch.
 */
import { computed } from "vue";

import ActionCard from "../components/ActionCard.vue";
import EmptyState from "../components/EmptyState.vue";
import { useSessionStore } from "../stores/session.js";
import { useUiStore } from "../stores/ui.js";

const session = useSessionStore();
const ui = useUiStore();

const state = computed(() => session.state);
const status = computed(() => state.value?.session.status ?? null);
const hasSession = computed(() => status.value === "running");
const lost = computed(() => status.value === "lost");
const isRecording = computed(() => state.value !== null && state.value.recording !== null);

const lastArtifactPath = computed(() => state.value?.artifacts.last?.path ?? null);

const lostMessage = computed(
  () =>
    state.value?.session.lastError?.message ??
    "The managed browser is gone. Artifacts already saved are intact. Launch to start a new session.",
);

const canCapture = computed(() => hasSession.value && !isRecording.value && !session.isBusy);
const actionError = computed(() => session.actionError);

async function capture(): Promise<void> {
  if (!canCapture.value) return;
  await session.screenshot();
  // The mutation adopted the returned state: the new numbered file is the
  // last artifact, and its absolute path is what the toast names (REQ-CAP-05).
  if (session.actionError === null) {
    const path = state.value?.artifacts.last?.path;
    if (path != null) {
      ui.pushToast(`Screenshot saved to ${path}`);
    }
  }
}
</script>

<template>
  <h1 class="screen-title">Instant actions</h1>

  <div v-if="lost" class="alert alert-danger" role="alert">
    <span class="alert-mark" aria-hidden="true">×</span>
    <span>{{ lostMessage }}</span>
  </div>

  <EmptyState
    v-if="!hasSession && !lost"
    label="No active session"
    title="No session yet"
    copy="Capture is available only with an active session — without one, requests are refused with no side effects."
    action-text="Session & config"
    @action="ui.navigate('session-config')"
  />

  <ActionCard
    v-else
    label="Screenshot action"
    title="Screenshot"
    badge="instantaneous"
    description="Captures the target page viewport. Each save is a new numbered file; nothing is ever overwritten. Results appear under the Artifacts marker in the status strip."
  >
    <div class="action-row">
      <button
        type="button"
        class="btn btn-primary"
        :aria-disabled="!canCapture || undefined"
        :aria-busy="session.isBusy || undefined"
        @click="capture"
      >
        Capture screenshot
      </button>
      <span v-if="isRecording" class="muted-text">
        Recording is active — capture is blocked until stop or session loss.
      </span>
      <span
        v-else-if="lastArtifactPath !== null"
        class="font-mono muted-text action-path"
        :title="lastArtifactPath"
      >
        → {{ lastArtifactPath }}
      </span>
    </div>
    <p v-if="actionError !== null" class="alert alert-danger" role="alert">
      <span class="alert-mark" aria-hidden="true">×</span>
      <span>{{ actionError.message }}</span>
    </p>
  </ActionCard>
</template>

<style>
@layer bct-app {
  .action-path {
    font-size: 0.75rem;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
