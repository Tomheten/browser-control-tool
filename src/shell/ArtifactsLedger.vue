<script setup lang="ts">
/**
 * Artifacts ledger — the Artifacts drawer content: instance-numbered files,
 * absolute paths (`REQ-CAP-05`), attachment-only downloads (`REQ-CAP-06`,
 * `SEC-13`). The table follows the Recipe 4 contract of the mockup: paths
 * truncate with ellipsis and stay copyable (the full path rides in `title`),
 * and nothing is ever embedded — the bytes travel only to a download trigger
 * (object URL + anchor + revoke, inside this component that owns the DOM).
 */
import { computed, onMounted } from "vue";

import { useArtifactsStore } from "../stores/artifacts.js";
import { useUiStore } from "../stores/ui.js";
import { formatClock } from "../utils/format.js";

const artifacts = useArtifactsStore();
const ui = useUiStore();

onMounted(() => {
  void artifacts.load();
});

const items = computed(() => artifacts.items);
const isLoading = computed(() => artifacts.isLoading);
const loadError = computed(() => artifacts.loadError);

async function download(name: string): Promise<void> {
  try {
    const { bytes, contentType } = await artifacts.download(name);
    const blob = new Blob([bytes], {
      type: contentType === "" ? "application/octet-stream" : contentType,
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    // The name is the allow-listed kebab-case file name (REQ-CAP-07).
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    ui.pushToast(error instanceof Error ? error.message : String(error), "danger");
  }
}
</script>

<template>
  <div class="ledger">
    <p v-if="isLoading" class="muted-text" role="status">Loading…</p>
    <p v-else-if="loadError !== null" class="alert alert-danger" role="alert">
      <span class="alert-mark" aria-hidden="true">×</span>
      <span>{{ loadError }}</span>
    </p>
    <p v-else-if="items.length === 0" class="muted-text">No artifacts in this session yet.</p>
    <div
      v-else
      class="table-scroll-region"
      role="region"
      aria-label="Artifacts ledger"
      tabindex="0"
    >
      <table class="ledger-table">
        <thead>
          <tr>
            <th>Saved</th>
            <th>Path</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.name">
            <td class="ledger-time tabular-nums">
              {{ formatClock(item.savedAt) }}
            </td>
            <td class="ledger-path-cell">
              <span class="ledger-path font-mono" :title="item.path">{{ item.path }}</span>
              <button type="button" class="btn btn-sm btn-secondary" @click="download(item.name)">
                Download
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style>
@layer bct-app {
  .ledger .table-scroll-region {
    overflow-x: auto;
  }

  .ledger-table {
    width: 100%;
    border-collapse: collapse;
    margin: 0;
    font-size: 0.8125rem;
    text-align: left;
    background: var(--bg-surface);
    color: var(--text-primary);
  }

  .ledger-table thead tr {
    border-bottom: 1px solid var(--border-strong);
    background: var(--bg-subtle);
  }

  .ledger-table th {
    padding: var(--space-xs) var(--space-sm);
    font-weight: 600;
    font-size: 0.6875rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
  }

  .ledger-table tbody tr {
    border-bottom: 1px solid var(--border-subtle);
  }

  .ledger-table td {
    padding: var(--space-xs) var(--space-sm);
    vertical-align: middle;
  }

  .ledger-time {
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .ledger-path-cell {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
  }

  .ledger-path {
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
