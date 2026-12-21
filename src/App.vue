<script setup lang="ts">
/**
 * App root — the Vuetify theme wrapper around the bct shell. The former
 * profile-select placeholder is gone: the shell owns the IA (strip / rail /
 * main / footer), the stores own the state projections, the screens own the
 * content (`ui/ARCHITECTURE.md` §3).
 */
import AppShell from "./shell/AppShell.vue";
</script>

<template>
  <v-app>
    <AppShell />
  </v-app>
</template>
