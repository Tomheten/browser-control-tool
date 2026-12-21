<script setup lang="ts">
/**
 * Detail drawer — the `drawer.html` contract as an app component: a read-only
 * right panel for marker details and the Artifacts ledger
 * (`ui/ARCHITECTURE.md` §6). `role="dialog"`, closed by `Esc`, no modal trap:
 * the fragment draws `aria-modal="true"`, but the architecture's no-modal-trap
 * rule wins — the drawer annotates, it does not enclose. The scrim consumes
 * `--overlay-scrim` and nothing else.
 *
 * Focus: opening moves focus to the close button (a dialog opened by a
 * deliberate click should own the keyboard); Tab still reaches the page
 * behind, because the trap is forbidden.
 */
import { computed, nextTick, onBeforeUnmount, shallowRef, useTemplateRef, watch } from "vue";

import ArtifactsLedger from "../components/ArtifactsLedger.vue";
import type { SessionStatus } from "../contracts/enums.js";
import { useSessionStore } from "../stores/session.js";
import { useUiStore, type MarkerId } from "../stores/ui.js";
import { formatClock, formatElapsed } from "../utils/format.js";

const session = useSessionStore();
const ui = useUiStore();

const closeButtonRef = useTemplateRef<HTMLButtonElement>("closeButton");

const open = computed(() => ui.isDrawerOpen);
const marker = computed(() => ui.drawerMarker);
const state = computed(() => session.state);

const TITLE_BY_MARKER: Record<MarkerId, string> = {
  session: "Session",
  "target-page": "Target page",
  recording: "Recording",
  rules: "Override rules",
  artifacts: "Artifacts",
};

const DESC_BY_MARKER: Record<MarkerId, string> = {
  session: "Lifecycle, process id and the raw cause of the last failure.",
  "target-page": "The page every action runs against — the first page of the first context.",
  recording: "The active HAR recording; the start time is server state, not tab memory.",
  rules: "The rules of this session — they die with the session and never reach the config.",
  artifacts: "The session ledger: absolute paths, attachment-only downloads.",
};

const title = computed(() => (marker.value === null ? "" : TITLE_BY_MARKER[marker.value]));
const description = computed(() => (marker.value === null ? "" : DESC_BY_MARKER[marker.value]));

const sessionDetails = computed(() => state.value?.session ?? null);
const orphan = computed(() => state.value?.session.orphanDetected ?? null);
const lastError = computed(() => state.value?.session.lastError ?? null);
const recording = computed(() => state.value?.recording ?? null);
const rules = computed(() => state.value?.overrides.rules ?? []);

function badgeClassFor(status: SessionStatus): string {
  switch (status) {
    case "running":
      return "badge-ok";
    case "launching":
    case "stopping":
      return "badge-warn";
    case "lost":
    case "error":
      return "badge-danger";
    default:
      return "";
  }
}

// The recording elapsed ticks while the drawer is open only: the interval is
// owned by the open state and dies with it (composables.md cleanup rule).
const now = shallowRef(Date.now());
let tick: ReturnType<typeof setInterval> | undefined;

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    ui.closeDrawer();
  }
}

watch(open, (isOpen) => {
  if (isOpen) {
    window.addEventListener("keydown", onKeydown);
    now.value = Date.now();
    tick = setInterval(() => {
      now.value = Date.now();
    }, 1000);
    void nextTick(() => closeButtonRef.value?.focus());
  } else {
    window.removeEventListener("keydown", onKeydown);
    if (tick !== undefined) {
      clearInterval(tick);
      tick = undefined;
    }
  }
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  if (tick !== undefined) {
    clearInterval(tick);
  }
});
</script>

<template>
  <div v-if="open" class="drawer-scrim" @click.self="ui.closeDrawer()">
    <aside class="drawer-panel" role="dialog" aria-labelledby="drawer-title">
      <header class="drawer-header">
        <div class="drawer-heading">
          <h2 id="drawer-title" class="drawer-title">{{ title }}</h2>
          <p class="drawer-desc">{{ description }}</p>
        </div>
        <button
          ref="closeButton"
          type="button"
          class="drawer-close"
          aria-label="Close panel"
          @click="ui.closeDrawer()"
        >
          ×
        </button>
      </header>

      <div class="drawer-body">
        <!-- Session marker -->
        <template v-if="marker === 'session' && sessionDetails !== null">
          <dl class="props-dl drawer-props">
            <dt>Status</dt>
            <dd>
              <span :class="['badge', badgeClassFor(sessionDetails.status)]">{{
                sessionDetails.status
              }}</span>
            </dd>
            <dt>PID</dt>
            <dd class="font-mono tabular-nums">
              {{ sessionDetails.pid ?? "—" }}
            </dd>
            <dt>Started</dt>
            <dd class="font-mono tabular-nums">
              {{ sessionDetails.startedAt === null ? "—" : formatClock(sessionDetails.startedAt) }}
            </dd>
            <dt>Profile</dt>
            <dd class="font-mono">{{ sessionDetails.profilePath }}</dd>
            <dt>Target page</dt>
            <dd>
              <template v-if="sessionDetails.targetPage !== null">
                <span class="block-text font-mono">{{ sessionDetails.targetPage.url }}</span>
                <span class="muted-text">{{ sessionDetails.targetPage.title }}</span>
              </template>
              <span v-else class="muted-text">— no pages; actions are rejected</span>
            </dd>
          </dl>
          <div v-if="orphan !== null" class="alert alert-info" role="status">
            <span class="alert-mark" aria-hidden="true">i</span>
            <span>
              A leftover bct browser (PID
              <span class="font-mono tabular-nums">{{ orphan.pid }}</span>) was detected and closed.
              Profile kept.
            </span>
          </div>
          <div v-if="lastError !== null" class="alert alert-danger" role="alert">
            <span class="alert-mark" aria-hidden="true">×</span>
            <span>
              <span class="font-mono">{{ lastError.code }}</span>:
              <span class="font-mono">{{ lastError.message }}</span>
            </span>
          </div>
        </template>

        <!-- Target page marker -->
        <template v-else-if="marker === 'target-page'">
          <template v-if="state?.session.targetPage != null">
            <p class="drawer-url font-mono">
              {{ state.session.targetPage.url }}
            </p>
            <p class="muted-text drawer-marginless">
              {{ state.session.targetPage.title }}
            </p>
          </template>
          <p v-else class="muted-text drawer-marginless">
            No pages — every action is rejected until the first page exists.
          </p>
        </template>

        <!-- Recording marker -->
        <template v-else-if="marker === 'recording'">
          <template v-if="recording !== null">
            <p class="drawer-marginless">HAR recording active.</p>
            <dl class="props-dl drawer-props">
              <dt>Started</dt>
              <dd class="font-mono tabular-nums">
                {{ formatClock(recording.startedAt) }}
              </dd>
              <dt>Elapsed</dt>
              <dd class="font-mono tabular-nums">
                {{ formatElapsed(recording.startedAt, now) }}
              </dd>
            </dl>
            <p class="muted-text drawer-marginless">The file is created on stop, not here.</p>
          </template>
          <p v-else class="muted-text drawer-marginless">No recording is active.</p>
        </template>

        <!-- Rules marker -->
        <template v-else-if="marker === 'rules'">
          <p v-if="rules.length === 0" class="muted-text drawer-marginless">
            No override rules in this session.
          </p>
          <ul v-else class="rule-list">
            <li v-for="rule in rules" :key="rule.action" class="rule-item">
              <span class="font-mono rule-mask">{{ rule.mask }}</span>
              <span class="rule-action">{{ rule.action }}</span>
              <span class="font-mono muted-text">
                {{
                  rule.action === "pending"
                    ? `hold=${rule.params.durationMs} ms`
                    : `status=${rule.params.status}`
                }}
              </span>
              <span :class="['badge', rule.enabled ? 'badge-ok' : '']">{{
                rule.enabled ? "active" : "off"
              }}</span>
            </li>
          </ul>
        </template>

        <!-- Artifacts marker -->
        <ArtifactsLedger v-else-if="marker === 'artifacts'" />
      </div>
    </aside>
  </div>
</template>

<style>
@layer bct-app {
  .drawer-scrim {
    position: fixed;
    inset: 0;
    display: flex;
    justify-content: flex-end;
    background: var(--overlay-scrim);
    z-index: 2400;
  }

  .drawer-panel {
    display: grid;
    grid-template-rows: auto 1fr;
    gap: var(--space-md);
    width: 22rem;
    max-width: 100%;
    box-sizing: border-box;
    padding: var(--space-md);
    background: var(--bg-surface);
    border-left: 1px solid var(--border-subtle);
  }

  .drawer-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-sm);
  }

  .drawer-heading {
    display: grid;
    gap: var(--space-xs);
  }

  .drawer-title {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    color: var(--text-primary);
  }

  .drawer-desc {
    margin: 0;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }

  .drawer-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    background: none;
    border: none;
    border-radius: 0.25rem;
    color: var(--text-muted);
    font-size: 1.25rem;
    cursor: pointer;
    flex: none;
  }

  .drawer-body {
    display: grid;
    align-content: start;
    gap: var(--space-sm);
    overflow-y: auto;
  }

  .drawer-props {
    grid-template-columns: 8rem 1fr;
  }

  .drawer-url {
    margin: 0;
    word-break: break-all;
  }

  .drawer-marginless {
    margin: 0;
  }

  .block-text {
    display: block;
  }

  .rule-list {
    display: grid;
    gap: var(--space-sm);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .rule-item {
    display: grid;
    gap: var(--space-xs);
    padding: var(--space-sm);
    border: 1px solid var(--border-subtle);
    border-radius: 0.25rem;
    font-size: 0.8125rem;
  }

  .rule-mask {
    word-break: break-all;
  }
}
</style>
