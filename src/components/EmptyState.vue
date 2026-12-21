<script setup lang="ts">
/**
 * Empty state — the `empty-state.html` fragment contract as an app pattern:
 * icon, title, explanation that teaches, single primary action. Teaching,
 * not "nothing here" (PRODUCT.md Copy Rules): the copy names what is missing
 * and what unlocks it.
 */
withDefaults(
  defineProps<{
    /** `aria-label` of the section. */
    label: string;
    title: string;
    copy: string;
    /** Optional Feather icon name of the icon circle; omitted draws no icon. */
    icon?: string;
    /** The single action button label; omitted draws no action. */
    actionText?: string;
  }>(),
  { icon: undefined, actionText: undefined },
);

const emit = defineEmits<{ action: [] }>();
</script>

<template>
  <section class="card-surface empty-state" :aria-label="label">
    <span v-if="icon" class="empty-icon" aria-hidden="true">
      <v-icon :icon="`feather:${icon}`" size="20" />
    </span>
    <h3 class="empty-title">{{ title }}</h3>
    <p class="empty-copy">{{ copy }}</p>
    <button v-if="actionText" type="button" class="btn btn-primary" @click="emit('action')">
      {{ actionText }}
    </button>
  </section>
</template>

<style>
@layer bct-app {
  .empty-state {
    justify-items: center;
    gap: var(--space-sm);
    border: 1px dashed var(--border-strong);
    text-align: center;
    max-width: 46rem;
  }

  .empty-state .empty-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 3rem;
    height: 3rem;
    border-radius: 9999px;
    background: var(--bg-subtle);
    color: var(--text-muted);
  }

  .empty-state .empty-title {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text-primary);
  }

  .empty-state .empty-copy {
    margin: 0;
    max-width: 42ch;
    font-size: 0.8125rem;
    color: var(--text-muted);
    line-height: 1.5;
  }
}
</style>
