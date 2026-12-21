<script setup lang="ts">
/**
 * Setup gate (`REQ-BR-08`, `REQ-BR-09`): replaces the main area when the
 * browser path is unset or the saved path failed validation; the strip and
 * rail stay, rail blocks are `aria-disabled`. Mandatory hints with example
 * paths — no automatic discovery (`REQ-BR-08`). The same form surface as the
 * Session & config page: the gate is that page's first-run host (setup.md).
 *
 * An invalid path is not saved: the error renders under the input with
 * `aria-invalid` + `role=alert` (the `text-field.html` contract, `REQ-BR-05`),
 * the save stays disabled while the input is empty, and the chrome keeps
 * showing the server values — the gate never mirrors the unsaved form.
 */
import { computed, shallowRef, watch } from "vue";

import ConfigRecreatedBanner from "../components/ConfigRecreatedBanner.vue";
import { DEFAULT_PORT } from "../contracts/config.js";
import { useSessionStore } from "../stores/session.js";

const session = useSessionStore();

/** The local draft of the form — the chrome mirrors the server, this does not. */
const draftPath = shallowRef("");

const config = computed(() => session.state?.config ?? null);

/**
 * Seed the draft once from the first state that arrives. Seeding must not
 * re-run on later polls: a poll would fight the user's edits.
 */
const seeded = shallowRef(false);
watch(
  () => session.state,
  (state) => {
    if (state !== null && !seeded.value) {
      draftPath.value = state.config.browserPath ?? "";
      seeded.value = true;
    }
  },
  { immediate: true },
);

const canSave = computed(() => draftPath.value.trim() !== "" && !session.isBusy);

const pathFieldError = computed(() => {
  const error = session.actionError;
  if (error === null || !("fieldErrors" in error) || error.fieldErrors === null) {
    return null;
  }
  return error.fieldErrors.find((fieldError) => fieldError.field === "browserPath") ?? null;
});

/** The gate edits the path only; the port travels as the current server value. */
async function save(): Promise<void> {
  if (!canSave.value) return;
  await session.saveConfig({
    browserPath: draftPath.value.trim(),
    port: config.value?.port ?? DEFAULT_PORT,
  });
}
</script>

<template>
  <ConfigRecreatedBanner />

  <h1 class="screen-title">Set the browser path</h1>

  <p class="page-lede">
    bct drives one Chromium-based browser you already installed. Point it at the executable; the
    path is validated on save and re-checked before every launch.
  </p>

  <section class="card-surface gap-md setup-form" aria-label="Browser path setup">
    <label class="field-label" for="setup-browser-path">Browser executable path</label>
    <v-text-field
      id="setup-browser-path"
      v-model="draftPath"
      class="field-input"
      variant="outlined"
      density="comfortable"
      hide-details
      :error="pathFieldError !== null"
      aria-describedby="setup-path-helper"
    />
    <span id="setup-path-helper" class="field-helper">
      Examples: /usr/bin/chromium · /snap/bin/chromium · C:\Program
      Files\Google\Chrome\Application\chrome.exe
    </span>
    <p v-if="pathFieldError !== null" class="field-error" role="alert">
      {{ pathFieldError.message }}
    </p>

    <div class="action-row">
      <button
        type="button"
        class="btn btn-primary"
        :aria-disabled="!canSave || undefined"
        :aria-busy="session.isBusy || undefined"
        @click="save"
      >
        Save path
      </button>
      <span class="muted-text">Blocks unlock after a valid path is saved.</span>
    </div>
  </section>
</template>

<style>
@layer bct-app {
  .setup-form {
    max-width: 46rem;
  }
}
</style>
