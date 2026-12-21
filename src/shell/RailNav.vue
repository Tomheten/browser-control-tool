<script setup lang="ts">
/**
 * Rail nav — the `app-nav.html` contract as an app component (gap 5: the
 * fragment's labels are baked to the shipping-demo domain and cannot express
 * the block list + the Extension seam).
 *
 * Rail = action blocks only (owner decision, 2026-12-05): Session is not an
 * action — launch/stop lives on the Session & config page. A future plugin
 * registers as another rail item; the Extension group shows the seam with a
 * disabled placeholder.
 *
 * While the setup gate is up (no valid path saved), every block is
 * `aria-disabled` — blocked, visible, with the reason in the gate
 * (`REQ-BR-09`); the server still rejects regardless (`SEC-14`: the
 * disabled UI is not the boundary).
 */
import { computed } from "vue";

import { useSessionStore } from "../stores/session.js";
import { useUiStore, type NavView } from "../stores/ui.js";

const BLOCKS: ReadonlyArray<{ id: NavView; label: string }> = [
  { id: "instant", label: "Instant actions" },
  { id: "prolonged", label: "Prolonged actions" },
  { id: "behaviour", label: "Behaviour settings" },
];

const session = useSessionStore();
const ui = useUiStore();

/** The gate condition, derived from the config state — never stored (REQ-BR-08). */
const gated = computed(() => {
  const state = session.state;
  return state !== null && (state.config.browserPath === null || !state.config.valid);
});

/** The Session & config page is the footer's page: no rail item is current there. */
const current = computed(() => (ui.navigation === "session-config" ? null : ui.navigation));

function select(view: NavView): void {
  if (gated.value) return;
  ui.navigate(view);
}
</script>

<template>
  <nav class="shell-nav rail-nav" aria-label="Functionality blocks">
    <h2 class="group-label">Blocks</h2>
    <ul class="rail-list">
      <li v-for="block in BLOCKS" :key="block.id">
        <button
          type="button"
          class="rail-item"
          :class="{ 'is-current': current === block.id }"
          :aria-current="current === block.id ? 'page' : undefined"
          :aria-disabled="gated || undefined"
          @click="select(block.id)"
        >
          {{ block.label }}
        </button>
      </li>
    </ul>

    <h2 class="group-label">Extension</h2>
    <ul class="rail-list">
      <li>
        <button type="button" class="rail-item is-extension" aria-disabled="true">
          Plugin blocks
        </button>
      </li>
    </ul>
  </nav>
</template>

<style>
@layer bct-app {
  .rail-nav {
    background: var(--bg-surface);
    border-right: 1px solid var(--border-subtle);
    padding: var(--space-sm) var(--space-xs);
    display: grid;
    align-content: start;
    gap: var(--space-md);
  }

  .rail-nav .rail-list {
    display: grid;
    gap: var(--space-xs);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .rail-nav .rail-item {
    display: block;
    width: 100%;
    text-align: left;
    padding: var(--space-xs) var(--space-sm);
    border-radius: 0.25rem;
    font-size: 0.8125rem;
    color: var(--text-muted);
    background: none;
    border: none;
    cursor: pointer;
  }

  .rail-nav .rail-item.is-current {
    background: var(--bg-selected);
    font-weight: 600;
    color: var(--text-primary);
  }

  .rail-nav .rail-item[aria-disabled="true"] {
    opacity: 0.45;
    cursor: default;
  }

  .rail-nav .rail-item.is-extension {
    border: 1px dashed var(--border-strong);
    opacity: 0.45;
    cursor: default;
  }
}
</style>
