<script setup lang="ts">
/**
 * Prolonged actions block (`REQ-CAP-02` long-running kind): HAR recording
 * with an explicit start and stop (`REQ-CAP-10`). Recording begins on start;
 * the file is created only on stop. The active state is server session state
 * — it survives a UI reload and restores from the polled state, not tab
 * memory.
 *
 * While a recording runs, the UI blocks a second recording and any
 * incompatible action in place (`REQ-CAP-12`): visible, `aria-disabled`, the
 * reason printed next to it. The block exists only in the UI in iteration 1
 * (`RISK-07`), so this screen is where it is verifiable; it lifts on stop or
 * session loss.
 *
 * Stop asks for confirmation (the `confirm-dialog.html` contract): the copy
 * names the object and the consequence. The finalized file path is not known
 * before the stop — the server creates it — so the copy names the outcome and
 * the Artifacts marker instead of inventing a path (Copy Rules).
 */
import { computed, shallowRef } from "vue";

import ActionCard from "../components/ActionCard.vue";
import EmptyState from "../components/EmptyState.vue";
import { useSessionStore } from "../stores/session.js";
import { useUiStore } from "../stores/ui.js";
import { formatClock } from "../utils/format.js";

const session = useSessionStore();
const ui = useUiStore();

const state = computed(() => session.state);
const hasSession = computed(() => state.value?.session.status === "running");
const recording = computed(() => state.value?.recording ?? null);
const isRecording = computed(() => recording.value !== null);

const confirmOpen = shallowRef(false);

const canStart = computed(() => hasSession.value && !isRecording.value && !session.isBusy);
const canStop = computed(() => hasSession.value && isRecording.value && !session.isBusy);

async function start(): Promise<void> {
  if (!canStart.value) return;
  await session.startRecording();
}

function askStop(): void {
  if (!canStop.value) return;
  confirmOpen.value = true;
}

async function confirmStop(): Promise<void> {
  confirmOpen.value = false;
  await session.stopRecording();
}
</script>

<template>
  <h1 class="screen-title">Prolonged actions</h1>

  <EmptyState
    v-if="!hasSession"
    label="No active session"
    title="No session yet"
    copy="Recording is controlled by an explicit start and stop, and both need an active session. Launch the browser on the Session & config page."
    action-text="Session & config"
    @action="ui.navigate('session-config')"
  />

  <ActionCard
    v-else
    label="HAR recording"
    title="HAR recording"
    badge="long-running"
    :tone="isRecording ? 'warn' : 'neutral'"
    description="Start on start, file written on stop. The recording survives a UI reload — its state is restored from the server, not this tab."
  >
    <v-progress-linear
      v-if="isRecording"
      indeterminate
      color="warning"
      class="recording-progress"
    />

    <div class="action-row">
      <button
        type="button"
        class="btn btn-secondary"
        :aria-disabled="!canStart || undefined"
        @click="start"
      >
        Start recording
      </button>
      <button
        type="button"
        :class="['btn', isRecording ? 'btn-danger' : 'btn-danger-tonal']"
        :aria-disabled="!canStop || undefined"
        :aria-busy="session.isBusy || undefined"
        @click="askStop"
      >
        Stop recording
      </button>
      <span v-if="isRecording && recording !== null" class="muted-text">
        Started
        <span class="font-mono tabular-nums">{{ formatClock(recording.startedAt) }}</span>
        — incompatible actions are blocked until stop or session loss.
      </span>
      <span v-else class="muted-text">Idle — the file is created on stop.</span>
    </div>

    <p v-if="session.actionError !== null" class="alert alert-danger" role="alert">
      <span class="alert-mark" aria-hidden="true">×</span>
      <span>{{ session.actionError.message }}</span>
    </p>
  </ActionCard>

  <v-dialog v-model="confirmOpen" width="auto">
    <v-card class="confirm-card" elevation-2>
      <v-card-title class="text-title-large">Stop recording?</v-card-title>
      <v-card-text class="text-body-medium">
        The HAR file is finalized on stop and appears under the Artifacts marker in the status
        strip.
      </v-card-text>
      <v-card-actions>
        <v-btn class="btn btn-ghost" @click="confirmOpen = false">Cancel</v-btn>
        <v-btn class="btn btn-danger" @click="confirmStop">Stop recording</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style>
@layer bct-app {
  .recording-progress {
    border-radius: 9999px;
  }

  .confirm-card {
    max-width: 26rem;
  }
}
</style>
