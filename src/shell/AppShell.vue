<script setup lang="ts">
/**
 * App shell — the IA of 2026-12-05 (`mockups/screens/_gaps.md`): status strip
 * / rail / main / footer, plus the right drawer and the toast stack.
 *
 * Owns the polling lifecycle (`REQ-API-05`): start on mount, stop on unmount
 * — the timer dies with its owner. Owns the main-area switching
 * (`UI-D-0006`, no vue-router): startup loader → the setup gate when the
 * browser path is unset or invalid (`REQ-BR-08`, `REQ-BR-09`) → the view the
 * rail selects. The gate replaces the main area; the strip and rail stay.
 */
import { computed, onBeforeUnmount, onMounted } from "vue";

import ToastStack from "../components/ToastStack.vue";
import Behaviour from "../screens/Behaviour.vue";
import InstantActions from "../screens/InstantActions.vue";
import ProlongedActions from "../screens/ProlongedActions.vue";
import SessionConfig from "../screens/SessionConfig.vue";
import SetupGate from "../screens/SetupGate.vue";
import { useSessionStore } from "../stores/session.js";
import { useUiStore } from "../stores/ui.js";
import ConfigBar from "./ConfigBar.vue";
import DetailDrawer from "./DetailDrawer.vue";
import RailNav from "./RailNav.vue";
import StatusStrip from "./StatusStrip.vue";

const session = useSessionStore();
const ui = useUiStore();

onMounted(() => {
  session.startPolling();
});

onBeforeUnmount(() => {
  session.stopPolling();
});

/** Before the first successful poll the state is absent — startup, not an error. */
const isStarting = computed(() => session.state === null);

/** The gate condition, derived from the config state — never stored (REQ-BR-08). */
const isGate = computed(() => {
  const state = session.state;
  return state !== null && (state.config.browserPath === null || !state.config.valid);
});
</script>

<template>
  <div class="shell-grid">
    <StatusStrip />
    <RailNav />

    <main class="shell-main">
      <p v-if="isStarting" class="muted-text starting-note" role="status">Starting…</p>
      <SetupGate v-else-if="isGate" />
      <InstantActions v-else-if="ui.navigation === 'instant'" />
      <ProlongedActions v-else-if="ui.navigation === 'prolonged'" />
      <Behaviour v-else-if="ui.navigation === 'behaviour'" />
      <SessionConfig v-else-if="ui.navigation === 'session-config'" />
    </main>

    <ConfigBar />
    <DetailDrawer />
    <ToastStack />
  </div>
</template>

<style>
@layer bct-app {
  .starting-note {
    margin: 0;
    padding: var(--space-md) 0;
  }
}
</style>
