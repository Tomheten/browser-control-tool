<script setup lang="ts">
/**
 * Action card — gap 3 of `mockups/screens/_gaps.md`, built as an app
 * component per `ui/ARCHITECTURE.md` §7: title + kind badge + description +
 * action row. `sensor-card.html` and `kpi-strip.html` are metric-shaped, not
 * action-shaped, so the kit has no fragment for this shape.
 *
 * The `warn` tone is the recording-active variant of the prolonged-actions
 * block: the card border burns in the warn pair while a recording runs
 * (`REQ-CAP-12`).
 */
withDefaults(
  defineProps<{
    /** `aria-label` of the section — names the action, not the file. */
    label: string;
    title: string;
    /** The kind badge: `instantaneous` or `long-running` (REQ-CAP-02 registry). */
    badge: string;
    description: string;
    width?: "46" | "52";
    tone?: "neutral" | "warn";
  }>(),
  { width: "46", tone: "neutral" },
);
</script>

<template>
  <section
    :class="['card-surface', 'action-card', `is-${width}`, { 'is-warn': tone === 'warn' }]"
    :aria-label="label"
  >
    <div class="card-head">
      <h2 class="card-title">{{ title }}</h2>
      <span class="badge">{{ badge }}</span>
    </div>
    <p class="card-description">{{ description }}</p>
    <slot />
  </section>
</template>

<style>
@layer bct-app {
  .action-card {
    max-width: 46rem;
  }

  .action-card.is-52 {
    max-width: 52rem;
  }

  .action-card.is-warn {
    border-color: var(--status-warn);
  }

  .action-card .card-description {
    margin: 0;
    font-size: 0.8125rem;
    color: var(--text-muted);
    max-width: 60ch;
  }
}
</style>
