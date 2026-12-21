<script setup lang="ts">
/**
 * Corrupt-config recovery banner (`REQ-CFG-07`): when the config was
 * unreadable and was recreated with defaults, the page banner states it with
 * the backup path verbatim (the `page-banner.html` contract). Rendered by
 * the setup gate and the Session & config page; invisible in every other
 * state. An unknown schema version is deliberately absent: `REQ-CFG-08` is
 * a fatal startup error, so the UI never loads in that state.
 */
import { computed } from "vue";

import { useSessionStore } from "../stores/session.js";

const session = useSessionStore();

const visible = computed(() => session.state?.config.integrity === "recreated");
const backupPath = computed(() => session.state?.config.backupPath ?? "");
</script>

<template>
  <div v-if="visible" class="alert alert-warn" role="status">
    <span class="alert-mark" aria-hidden="true">!</span>
    <span>
      Config was unreadable and was recreated with defaults. Backup:
      <span class="font-mono">{{ backupPath }}</span>.
    </span>
  </div>
</template>
