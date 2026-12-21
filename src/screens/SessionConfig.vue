<script setup lang="ts">
/**
 * Session & config page (owner decision, 2026-12-05): session and config
 * share one page — launching/stopping the managed browser is not a capture
 * action, so it lives next to the config it depends on. The setup gate is
 * this page's first-run host; the page is named "config", never "settings"
 * (`REQ-NAME-10`).
 *
 * Every value here is server session state, never a local model
 * (`REQ-SES-10`). One session at a time; a repeated launch returns the
 * running one (`REQ-SES-02`), so Launch disables while a session runs. The
 * config part is exactly the iteration-1 surface — path + server parameters
 * (`REQ-CFG-10`); the listen address is the fixed literal (`REQ-CFG-03`),
 * rendered read-only. An invalid path is not saved (`REQ-CFG-06`,
 * `REQ-BR-05`): the error renders under the field and the chrome keeps the
 * last-saved values.
 */
import { computed, onBeforeUnmount, reactive, shallowRef, watch } from "vue";

import ConfigRecreatedBanner from "../components/ConfigRecreatedBanner.vue";
import { DEFAULT_PORT, LISTEN_ADDRESS } from "../contracts/config.js";
import type { SessionStatus } from "../contracts/enums.js";
import { useSessionStore } from "../stores/session.js";
import { useUiStore } from "../stores/ui.js";
import { formatElapsed } from "../utils/format.js";

const session = useSessionStore();
const ui = useUiStore();

const state = computed(() => session.state);
const sessionBlock = computed(() => state.value?.session ?? null);
const config = computed(() => state.value?.config ?? null);

const status = computed(() => sessionBlock.value?.status ?? null);
const pid = computed(() => sessionBlock.value?.pid ?? null);
const startedAt = computed(() => sessionBlock.value?.startedAt ?? null);
const targetPage = computed(() => sessionBlock.value?.targetPage ?? null);
const profilePath = computed(() => sessionBlock.value?.profilePath ?? null);
const lastError = computed(() => sessionBlock.value?.lastError ?? null);
const orphan = computed(() => sessionBlock.value?.orphanDetected ?? null);

const isRunning = computed(() => status.value === "running");
const lost = computed(() => status.value === "lost");

const statusBadge = computed<{ text: string; className: string }>(() => {
  switch (status.value) {
    case "running":
      return {
        text: pid.value !== null ? `Running · PID ${pid.value}` : "Running",
        className: "badge-ok",
      };
    case "launching":
      return { text: "Starting…", className: "badge-warn" };
    case "stopping":
      return { text: "Stopping…", className: "badge-warn" };
    case "lost":
      return { text: "Lost", className: "badge-danger" };
    case "error":
      return { text: "Error", className: "badge-danger" };
    default:
      return { text: "No session", className: "" };
  }
});

// The uptime ticks with a 1s clock while a session runs; the interval is
// owned by the running state and dies with it (and with the component).
const now = shallowRef(Date.now());
let tick: ReturnType<typeof setInterval> | undefined;

watch(
  status,
  (value) => {
    if (value === "running" && tick === undefined) {
      now.value = Date.now();
      tick = setInterval(() => {
        now.value = Date.now();
      }, 1000);
    } else if (value !== "running" && tick !== undefined) {
      clearInterval(tick);
      tick = undefined;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (tick !== undefined) {
    clearInterval(tick);
  }
});

const uptime = computed(() =>
  startedAt.value !== null ? formatElapsed(startedAt.value, now.value) : null,
);

const canLaunch = computed(
  () =>
    (status.value === "idle" || lost.value || status.value === "error") &&
    (config.value?.browserPath ?? null) !== null &&
    (config.value?.valid ?? false) &&
    !session.isBusy,
);

const canStop = computed(
  () =>
    status.value !== null &&
    status.value !== "idle" &&
    status.value !== "launching" &&
    status.value !== "stopping" &&
    !session.isBusy,
);

/** The config form drafts — the chrome mirrors the server, the form does not. */
const form = reactive({ browserPath: "", portText: String(DEFAULT_PORT) });

const seeded = shallowRef(false);
watch(
  config,
  (cfg) => {
    if (cfg !== null && !seeded.value) {
      form.browserPath = cfg.browserPath ?? "";
      form.portText = String(cfg.port);
      seeded.value = true;
    }
  },
  { immediate: true },
);

const portNumber = computed(() => Number.parseInt(form.portText, 10));
const portValid = computed(
  () => Number.isInteger(portNumber.value) && portNumber.value >= 1 && portNumber.value <= 65535,
);
const canSave = computed(
  () => form.browserPath.trim() !== "" && portValid.value && !session.isBusy,
);

function fieldErrorFor(field: string): string | null {
  const error = session.actionError;
  if (error === null || !("fieldErrors" in error) || error.fieldErrors === null) {
    return null;
  }
  return error.fieldErrors.find((fieldError) => fieldError.field === field)?.message ?? null;
}

const pathError = computed(() => fieldErrorFor("browserPath"));
const portError = computed(() => fieldErrorFor("port"));

async function launch(): Promise<void> {
  if (!canLaunch.value) return;
  await session.launch();
}

async function stop(): Promise<void> {
  if (!canStop.value) return;
  await session.stop();
}

/** Both fields are sent together: the page saves the form as a unit (REQ-CFG-02). */
async function save(): Promise<void> {
  if (!canSave.value) return;
  await session.saveConfig({
    browserPath: form.browserPath.trim(),
    port: portNumber.value,
  });
  if (session.actionError === null) {
    ui.pushToast(`Config saved. Port applies on next start.`);
  }
}

function discard(): void {
  const cfg = config.value;
  if (cfg === null) return;
  form.browserPath = cfg.browserPath ?? "";
  form.portText = String(cfg.port);
}

const listenAddress = computed(() => config.value?.listenAddress ?? LISTEN_ADDRESS);
</script>

<template>
  <h1 class="screen-title">Session & config</h1>

  <ConfigRecreatedBanner />

  <section
    class="card-surface gap-md session-block"
    :class="{ 'is-running': isRunning }"
    aria-label="Browser session"
  >
    <div class="card-head">
      <h2 class="card-title">Browser session</h2>
      <span :class="['badge', statusBadge.className]">{{ statusBadge.text }}</span>
    </div>

    <div v-if="lost" class="alert alert-danger" role="alert">
      <span class="alert-mark" aria-hidden="true">×</span>
      <span>
        The managed browser<span v-if="pid !== null">
          (PID <span class="font-mono tabular-nums">{{ pid }}</span>)</span
        >
        is gone. Artifacts already saved are intact; an open recording was discarded. Launch to
        start a new session.
      </span>
    </div>

    <div v-else-if="orphan !== null" class="alert alert-info" role="status">
      <span class="alert-mark" aria-hidden="true">i</span>
      <span>
        A leftover bct browser (PID
        <span class="font-mono tabular-nums">{{ orphan.pid }}</span>) was detected and closed.
        Profile kept.
      </span>
    </div>

    <div v-if="lastError !== null && !lost" class="alert alert-danger" role="alert">
      <span class="alert-mark" aria-hidden="true">×</span>
      <span>
        <span class="font-mono">{{ lastError.code }}</span>:
        <span class="font-mono">{{ lastError.message }}</span>
      </span>
    </div>

    <dl class="props-dl">
      <dt>Uptime</dt>
      <dd class="font-mono tabular-nums">{{ uptime ?? "—" }}</dd>
      <dt>Profile</dt>
      <dd class="font-mono">
        {{ profilePath ?? "—" }} <span class="muted-text">(dedicated)</span>
      </dd>
      <dt>Target page</dt>
      <dd>
        <template v-if="targetPage !== null">
          <span class="block-text font-mono">{{ targetPage.url }}</span>
          <span class="muted-text">{{ targetPage.title }}</span>
        </template>
        <span v-else class="muted-text">— no pages; actions are rejected</span>
      </dd>
    </dl>

    <div class="action-row">
      <button
        type="button"
        class="btn btn-primary"
        :aria-disabled="!canLaunch || undefined"
        :aria-busy="status === 'launching' || undefined"
        @click="launch"
      >
        Launch browser
      </button>
      <button
        type="button"
        class="btn btn-secondary"
        :aria-disabled="!canStop || undefined"
        :aria-busy="status === 'stopping' || undefined"
        @click="stop"
      >
        Stop browser
      </button>
      <span class="muted-text">Headed, one session; repeat launch returns the running one.</span>
    </div>
  </section>

  <section class="card-surface gap-md config-block" aria-label="Config">
    <h2 class="card-title">Config</h2>

    <p class="page-lede">
      Stored in <span class="font-mono">~/.bct/config.json</span> and written atomically. A CLI flag
      always wins over a saved value.
    </p>

    <fieldset class="config-fieldset">
      <legend class="group-label legend-pad">Browser</legend>
      <label class="field-label" for="cfg-browser-path">Executable path</label>
      <v-text-field
        id="cfg-browser-path"
        v-model="form.browserPath"
        class="field-input"
        variant="outlined"
        density="comfortable"
        hide-details
        :error="pathError !== null"
        aria-describedby="cfg-path-helper"
      />
      <span id="cfg-path-helper" class="field-helper">
        Saved only after validation; re-validated before every launch.
      </span>
      <p v-if="pathError !== null" class="field-error" role="alert">
        {{ pathError }}
      </p>
    </fieldset>

    <fieldset class="config-fieldset">
      <legend class="group-label legend-pad">Server</legend>

      <label class="field-label" for="cfg-port">Port</label>
      <v-text-field
        id="cfg-port"
        v-model="form.portText"
        class="field-input cfg-port"
        variant="outlined"
        density="comfortable"
        hide-details
        :error="portError !== null"
        aria-describedby="cfg-port-helper"
      />
      <span id="cfg-port-helper" class="field-helper">
        Precedence: <span class="font-mono">--port</span> flag → config → {{ DEFAULT_PORT }}.
        Applied on next start.
      </span>
      <p v-if="portError !== null" class="field-error" role="alert">
        {{ portError }}
      </p>

      <label class="field-label" for="cfg-listen">Listen address</label>
      <v-text-field
        id="cfg-listen"
        :model-value="listenAddress"
        class="field-input field-readonly cfg-listen"
        variant="outlined"
        density="comfortable"
        hide-details
        readonly
        aria-label="Listen address, fixed"
      />
    </fieldset>

    <div class="action-row">
      <button
        type="button"
        class="btn btn-primary"
        :aria-disabled="!canSave || undefined"
        :aria-busy="session.isBusy || undefined"
        @click="save"
      >
        Save
      </button>
      <button type="button" class="btn btn-ghost" @click="discard">Discard</button>
      <span class="muted-text"
        >Changes are targeted; unrelated config keys are never rewritten.</span
      >
    </div>
  </section>
</template>

<style>
@layer bct-app {
  .session-block {
    max-width: 52rem;
  }

  .session-block.is-running {
    border-color: var(--status-ok);
  }

  .config-block {
    max-width: 52rem;
  }

  .config-fieldset {
    display: grid;
    gap: var(--space-sm);
    margin: 0;
    padding: 0;
    border: none;
  }

  .legend-pad {
    padding: 0;
  }

  .cfg-port {
    max-width: 8rem;
  }

  .cfg-listen {
    max-width: 12rem;
  }
}
</style>
