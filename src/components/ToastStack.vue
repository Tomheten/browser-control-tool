<script setup lang="ts">
/**
 * Toast stack — the `toast-stack.html` fragment contract: fixed top-right,
 * static (no animation), each toast with its tone pair, message and dismiss.
 *
 * The mapping table of `ui/ARCHITECTURE.md` §7 names `VSnackbarQueue` as the
 * Vuetify target; the fragment is the structural contract (position, tone
 * pairs, `role`/`aria-live`), and a static stack matches it exactly — the
 * queue would move the toasts to the snackbar corner and add motion the
 * mockup forbids. The store owns the queue; this component owns the DOM and
 * nothing else (no timers live here or in the store).
 */
import { computed } from "vue";

import { useUiStore, type ToastTone } from "../stores/ui.js";

const ui = useUiStore();

const MARK_BY_TONE: Record<ToastTone, string> = {
  ok: "✓",
  warn: "!",
  danger: "×",
  info: "i",
};

/** `role=status` for informational tones, `role=alert` for the urgent ones. */
function roleFor(tone: ToastTone): "status" | "alert" {
  return tone === "ok" || tone === "info" ? "status" : "alert";
}

const toasts = computed(() => ui.toasts);
const marks = computed(() => MARK_BY_TONE);
</script>

<template>
  <div class="toast-stack" role="region" aria-label="Notifications" aria-live="polite">
    <div
      v-for="toast in toasts"
      :key="toast.id"
      :class="['toast', `is-${toast.tone}`]"
      :role="roleFor(toast.tone)"
    >
      <span class="toast-mark" aria-hidden="true">{{ marks[toast.tone] }}</span>
      <span class="toast-text">{{ toast.message }}</span>
      <button
        type="button"
        class="toast-dismiss"
        aria-label="Dismiss notification"
        @click="ui.dismissToast(toast.id)"
      >
        ×
      </button>
    </div>
  </div>
</template>

<style>
@layer bct-app {
  .toast-stack {
    display: grid;
    gap: var(--space-sm);
    position: fixed;
    top: var(--space-md);
    right: var(--space-md);
    width: 20rem;
    z-index: 2500;
  }

  .toast {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: var(--space-sm);
    align-items: start;
    padding: var(--space-sm) var(--space-md);
    border-radius: 0.25rem;
    font-size: 0.8125rem;
    color: var(--text-primary);
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
  }

  .toast .toast-mark {
    font-weight: 600;
  }

  .toast .toast-dismiss {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.5rem;
    height: 1.5rem;
    padding: 0;
    background: none;
    border: none;
    border-radius: 0.25rem;
    color: var(--text-muted);
    font-size: 0.875rem;
    cursor: pointer;
  }

  .toast.is-ok {
    background: var(--status-ok-bg);
    border-color: var(--status-ok);
  }

  .toast.is-ok .toast-mark {
    color: var(--status-ok);
  }

  .toast.is-warn {
    background: var(--status-warn-bg);
    border-color: var(--status-warn);
  }

  .toast.is-warn .toast-mark {
    color: var(--status-warn);
  }

  .toast.is-danger {
    background: var(--status-danger-bg);
    border-color: var(--status-danger);
  }

  .toast.is-danger .toast-mark {
    color: var(--status-danger);
  }

  .toast.is-info {
    background: var(--status-info-bg);
    border-color: var(--status-info);
  }

  .toast.is-info .toast-mark {
    color: var(--status-info);
  }
}
</style>
