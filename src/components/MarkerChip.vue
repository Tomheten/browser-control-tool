<script setup lang="ts">
/**
 * Status-strip marker chip — gap 1 of `mockups/screens/_gaps.md`, built as an
 * app component per `ui/ARCHITECTURE.md` §7 (the kit has no fragment).
 *
 * Contract: `button` + `aria-expanded` + optional state dot + label + value;
 * the tinted status pair when the marker is active (Pair Rule: a hue never
 * appears without its `-bg` partner, and meaning is doubled by the text).
 * The chip carries *state*, never the raw value — full values live in the
 * drawer (IA of 2026-12-05). `aria-expanded` is true exactly while the
 * drawer shows this marker's details: markers never expand inside the strip.
 */
import { computed } from "vue";

import type { MarkerTone } from "../shell/markers.js";

const props = withDefaults(
  defineProps<{
    markerId: string;
    label: string;
    value: string;
    tone?: MarkerTone;
    dot?: string | null;
    mono?: boolean;
    tabular?: boolean;
    expanded: boolean;
  }>(),
  { tone: "neutral", dot: null, mono: false, tabular: false },
);

const emit = defineEmits<{ open: [markerId: string] }>();

const chipClass = computed(() => [
  "strip-marker",
  `is-${props.tone}`,
  { "is-tabular": props.tabular, "is-mono": props.mono },
]);

const ariaLabel = computed(() => `${props.label} marker: ${props.value}. Open details.`);
</script>

<template>
  <button
    type="button"
    :class="chipClass"
    :aria-expanded="expanded"
    :aria-label="ariaLabel"
    @click="emit('open', markerId)"
  >
    <span v-if="dot" class="marker-dot" aria-hidden="true" :style="{ background: dot }" />
    <span class="marker-text">{{ label }} · {{ value }}</span>
  </button>
</template>

<style>
@layer bct-app {
  .strip-marker {
    display: inline-flex;
    align-items: center;
    gap: var(--space-xs);
    padding: var(--space-xs) var(--space-sm);
    background: var(--bg-subtle);
    border: 1px solid var(--border-subtle);
    border-radius: 0.25rem;
    font-size: 0.75rem;
    color: var(--text-primary);
    cursor: pointer;
    max-width: 20rem;
    flex: none;
  }

  .strip-marker .marker-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .strip-marker .marker-dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 9999px;
    flex: none;
  }

  .strip-marker.is-mono .marker-text {
    font-family: var(--font-mono);
    font-size: 0.75rem;
  }

  .strip-marker.is-tabular .marker-text {
    font-variant-numeric: tabular-nums;
  }

  .strip-marker.is-muted {
    color: var(--text-muted);
  }

  .strip-marker.is-ok {
    background: var(--status-ok-bg);
    border-color: var(--status-ok);
    color: var(--status-ok);
    font-weight: 600;
  }

  .strip-marker.is-warn {
    background: var(--status-warn-bg);
    border-color: var(--status-warn);
    color: var(--status-warn);
    font-weight: 600;
  }

  .strip-marker.is-danger {
    background: var(--status-danger-bg);
    border-color: var(--status-danger);
    color: var(--status-danger);
    font-weight: 600;
  }

  .strip-marker.is-info {
    background: var(--status-info-bg);
    border-color: var(--status-info);
    color: var(--status-info);
    font-weight: 600;
  }
}
</style>
