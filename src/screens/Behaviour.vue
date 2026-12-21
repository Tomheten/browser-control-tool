<script setup lang="ts">
/**
 * Behaviour settings block (`REQ-OVR-*`): rules that change the managed
 * browser's network behavior — address glob mask + action + parameters
 * (`REQ-OVR-01`). Iteration-1 registry: `error` (status fixed at 500, empty
 * body — `REQ-OVR-02`, `REQ-OVR-10`) and `pending` (hold N ms then continue;
 * disabling releases held requests immediately — `REQ-OVR-05`). At most one
 * active rule per action (`REQ-OVR-04`); rules live in session memory only —
 * they die with the session and never reach the config (`REQ-OVR-08`), so a
 * stopped session shows the empty state.
 *
 * The product fact banner (`REQ-OVR-07`) is informational, not a toggle.
 *
 * The `pending` duration is bounded 0…300000 ms with default 5000
 * (`REQ-OVR-09` `[DRAFT]`, the default applies per `SPEC.md` §16): an
 * out-of-range value is a validation error under the field and the rule is
 * **not** activated — the form validates against the contract constants
 * before the request leaves, so a bad value never becomes a rule.
 */
import { computed, shallowRef } from "vue";

import EmptyState from "../components/EmptyState.vue";
import { OVERRIDE_ACTIONS, type OverrideAction } from "../contracts/enums.js";
import { DEFAULT_PORT } from "../contracts/config.js";
import {
  OVERRIDE_PENDING_DURATION_DEFAULT_MS,
  OVERRIDE_PENDING_DURATION_MAX_MS,
  OVERRIDE_PENDING_DURATION_MIN_MS,
  type OverrideRule,
} from "../contracts/overrides.js";
import { useOverridesStore } from "../stores/overrides.js";
import { useSessionStore } from "../stores/session.js";

const session = useSessionStore();
const overrides = useOverridesStore();

const rules = computed(() => overrides.rules);
const config = computed(() => session.state?.config ?? null);

const toolAddress = computed(
  () => `${config.value?.listenAddress ?? "127.0.0.1"}:${config.value?.port ?? DEFAULT_PORT}`,
);

const formOpen = shallowRef(false);
const formAction = shallowRef<OverrideAction>("pending");
const formMask = shallowRef("");
const durationText = shallowRef(String(OVERRIDE_PENDING_DURATION_DEFAULT_MS));

const actionItems = [...OVERRIDE_ACTIONS];

const maskError = computed(() => (formMask.value.trim() === "" ? "The mask is required." : null));

const parsedDuration = computed(() => Number.parseInt(durationText.value, 10));

const durationError = computed(() => {
  if (formAction.value !== "pending") {
    return null;
  }
  const value = parsedDuration.value;
  if (
    !Number.isInteger(value) ||
    value < OVERRIDE_PENDING_DURATION_MIN_MS ||
    value > OVERRIDE_PENDING_DURATION_MAX_MS
  ) {
    return `${durationText.value} is outside the allowed range ${OVERRIDE_PENDING_DURATION_MIN_MS}…${OVERRIDE_PENDING_DURATION_MAX_MS} ms. Rule not activated.`;
  }
  return null;
});

const canSubmit = computed(
  () => maskError.value === null && durationError.value === null && !session.isBusy,
);

const formActionError = computed(() => session.actionError?.message ?? null);

function openForm(): void {
  formAction.value = "pending";
  formMask.value = "";
  durationText.value = String(OVERRIDE_PENDING_DURATION_DEFAULT_MS);
  formOpen.value = true;
}

async function submit(): Promise<void> {
  if (!canSubmit.value) return;
  const mask = formMask.value.trim();
  if (formAction.value === "pending") {
    await overrides.upsert({
      action: "pending",
      mask,
      enabled: true,
      durationMs: parsedDuration.value,
    });
  } else {
    await overrides.upsert({ action: "error", mask, enabled: true });
  }
  if (session.actionError === null) {
    formOpen.value = false;
  }
}

function toggle(rule: OverrideRule, enabled: boolean): void {
  void overrides.setEnabled(rule.action, enabled);
}
</script>

<template>
  <h1 class="screen-title">Behaviour settings</h1>

  <div class="alert alert-info" role="status">
    <span class="alert-mark" aria-hidden="true">i</span>
    <span>
      The tool's own address <span class="font-mono">{{ toolAddress }}</span> is always excluded
      from interception, regardless of any mask.
    </span>
  </div>

  <div
    v-if="rules.length > 0"
    class="table-scroll-region"
    role="region"
    aria-label="Override rules"
  >
    <table class="overrides-table">
      <thead>
        <tr>
          <th>Mask (glob)</th>
          <th>Action</th>
          <th>Parameters</th>
          <th>Active</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="rule in rules" :key="rule.action">
          <td class="font-mono overrides-mask">{{ rule.mask }}</td>
          <td>{{ rule.action }}</td>
          <td class="font-mono muted-text">
            {{
              rule.action === "pending"
                ? `hold=${rule.params.durationMs} ms`
                : `status=${rule.params.status}`
            }}
          </td>
          <td>
            <v-switch
              :model-value="rule.enabled"
              density="compact"
              hide-details
              class="row-switch"
              :aria-label="`Activate ${rule.action} rule for ${rule.mask}`"
              @update:model-value="toggle(rule, $event)"
            />
          </td>
        </tr>
      </tbody>
    </table>
    <div class="action-row">
      <button type="button" class="btn btn-secondary" @click="openForm">Add rule</button>
      <span class="muted-text">One rule per action; rules live in this session only.</span>
    </div>
  </div>

  <EmptyState
    v-else-if="!formOpen"
    label="No override rules"
    title="No rules in this session"
    copy="Add a rule to force error or hold pending on matching requests. Rules live in this session only — they never reach the config."
    action-text="Add rule"
    @action="openForm"
  />

  <section v-if="formOpen" class="card-surface gap-md rule-form" aria-label="Add rule">
    <h2 class="card-title">Add rule</h2>

    <label class="field-label" for="rule-mask">Mask (glob)</label>
    <v-text-field
      id="rule-mask"
      v-model="formMask"
      class="field-input"
      variant="outlined"
      density="comfortable"
      hide-details
      :error="maskError !== null"
      placeholder="**/api/payments/**"
      aria-describedby="rule-mask-helper"
    />
    <span id="rule-mask-helper" class="field-helper"
      >Glob pattern matched against request addresses.</span
    >
    <p v-if="maskError !== null" class="field-error" role="alert">
      {{ maskError }}
    </p>

    <label class="field-label" for="rule-action">Action</label>
    <v-select
      id="rule-action"
      v-model="formAction"
      :items="actionItems"
      class="rule-action-select"
      variant="outlined"
      density="comfortable"
      hide-details
    />

    <template v-if="formAction === 'pending'">
      <label class="field-label" for="rule-duration">Hold (ms)</label>
      <v-text-field
        id="rule-duration"
        v-model="durationText"
        class="field-input rule-duration"
        variant="outlined"
        density="comfortable"
        hide-details
        :error="durationError !== null"
        aria-describedby="rule-duration-helper"
      />
      <span id="rule-duration-helper" class="field-helper">
        Range {{ OVERRIDE_PENDING_DURATION_MIN_MS }}…{{ OVERRIDE_PENDING_DURATION_MAX_MS }} ms,
        default {{ OVERRIDE_PENDING_DURATION_DEFAULT_MS }}.
      </span>
      <p v-if="durationError !== null" class="field-error" role="alert">
        {{ durationError }}
      </p>
    </template>

    <p v-if="formActionError !== null" class="alert alert-danger" role="alert">
      <span class="alert-mark" aria-hidden="true">×</span>
      <span>{{ formActionError }}</span>
    </p>

    <div class="action-row">
      <button
        type="button"
        class="btn btn-primary"
        :aria-disabled="!canSubmit || undefined"
        @click="submit"
      >
        Save rule
      </button>
      <button type="button" class="btn btn-ghost" @click="formOpen = false">Cancel</button>
    </div>
  </section>
</template>

<style>
@layer bct-app {
  .table-scroll-region {
    overflow-x: auto;
    max-width: 60rem;
  }

  .overrides-table {
    width: 100%;
    border-collapse: collapse;
    margin: 0;
    font-size: 0.875rem;
    text-align: left;
    background: var(--bg-surface);
    color: var(--text-primary);
  }

  .overrides-table thead tr {
    border-bottom: 1px solid var(--border-strong);
    background: var(--bg-subtle);
  }

  .overrides-table th {
    padding: var(--space-xs) var(--space-sm);
    font-weight: 600;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
  }

  .overrides-table tbody tr {
    border-bottom: 1px solid var(--border-subtle);
  }

  .overrides-table td {
    padding: var(--space-xs) var(--space-sm);
    font-size: 0.8125rem;
  }

  .overrides-mask {
    word-break: break-all;
  }

  .row-switch {
    margin: 0;
  }

  .rule-form {
    max-width: 46rem;
  }

  .rule-action-select {
    max-width: 16rem;
  }

  .rule-duration {
    max-width: 10rem;
  }
}
</style>
