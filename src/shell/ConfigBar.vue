<script setup lang="ts">
/**
 * Config bar — gap 2 of `mockups/screens/_gaps.md`, built as an app component
 * per `ui/ARCHITECTURE.md` §7: base config values + the only config control.
 * Mono slots `path · :port · 127.0.0.1 · bct vX`; the path slot burns danger
 * when the path is unset or invalid (the footer mirrors the server, never
 * the unsaved form). The right-aligned control opens the Session & config
 * page — or renders as `aria-current` when that page is the current view.
 *
 * The listen address is the fixed literal from the contracts
 * (`REQ-CFG-03`, `REQ-API-01`): rendered read-only, never an input.
 */
import { computed } from "vue";

import { LISTEN_ADDRESS } from "../contracts/config.js";
import { useSessionStore } from "../stores/session.js";
import { useUiStore } from "../stores/ui.js";

const session = useSessionStore();
const ui = useUiStore();

const config = computed(() => session.state?.config ?? null);
const version = computed(() => session.state?.version ?? null);

const pathInvalid = computed(
  () => config.value === null || config.value.browserPath === null || !config.value.valid,
);

const pathText = computed(() =>
  pathInvalid.value
    ? "browser path not set"
    : (config.value?.browserPath ?? "browser path not set"),
);

const pathTitle = computed(() => (pathInvalid.value ? "not set" : pathText.value));

const onConfigPage = computed(() => ui.navigation === "session-config");
</script>

<template>
  <footer class="shell-foot config-bar" aria-label="Base configuration">
    <span class="cfg-path font-mono" :class="{ 'is-invalid': pathInvalid }" :title="pathTitle">
      {{ pathText }}
    </span>
    <span class="cfg-sep" aria-hidden="true">·</span>
    <span class="cfg-slot font-mono">:{{ config?.port ?? "—" }}</span>
    <span class="cfg-sep" aria-hidden="true">·</span>
    <span class="cfg-slot font-mono">{{ config?.listenAddress ?? LISTEN_ADDRESS }}</span>
    <span class="cfg-sep" aria-hidden="true">·</span>
    <span class="cfg-slot">bct v{{ version ?? "…" }}</span>

    <span class="cfg-spacer" aria-hidden="true" />

    <span v-if="onConfigPage" class="btn btn-sm cfg-current" aria-current="page"
      >Session & config · current</span
    >
    <button
      v-else
      type="button"
      class="btn btn-sm btn-secondary"
      @click="ui.navigate('session-config')"
    >
      Session & config
    </button>
  </footer>
</template>

<style>
@layer bct-app {
  .config-bar {
    background: var(--bg-subtle);
    border-top: 1px solid var(--border-subtle);
    padding: var(--space-xs) var(--space-md);
    display: flex;
    align-items: center;
    gap: var(--space-sm);
  }

  .config-bar .cfg-path {
    max-width: 22rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.75rem;
    color: var(--text-primary);
  }

  .config-bar .cfg-path.is-invalid {
    color: var(--status-danger);
  }

  .config-bar .cfg-sep {
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .config-bar .cfg-slot {
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .config-bar .cfg-spacer {
    margin-left: auto;
  }

  .config-bar .cfg-current {
    background: var(--bg-selected);
    border: 1px solid var(--border-strong);
    font-weight: 600;
    color: var(--text-primary);
    cursor: default;
  }
}
</style>
