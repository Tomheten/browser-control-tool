<script setup lang="ts">
import { ref } from "vue";

// Scaffold placeholder until the first UI feature card lands.
const profiles = ref<string[]>(["Default", "CI headless"]);
const selectedProfile = ref<string | null>(profiles.value[0]);
</script>

<template>
  <v-app>
    <v-main>
      <v-container fluid>
        <h1 class="text-headline-large mb-2">
          <v-icon icon="feather:activity" class="mr-2" />
          browser control tool
        </h1>
        <p class="text-body-medium mb-6" style="color: var(--text-muted)">
          Local, offline UI for driving a Chromium browser and capturing page data.
        </p>

        <v-card elevation-0 variant="outlined" style="max-width: 24rem">
          <v-card-title class="text-title-medium">Session</v-card-title>
          <v-card-text>
            <v-select
              v-model="selectedProfile"
              :items="profiles"
              label="Profiles"
              variant="outlined"
              density="comfortable"
              hide-details
            />
          </v-card-text>
          <v-card-actions>
            <v-btn color="primary" variant="flat" size="small"> Create profile </v-btn>
            <v-btn color="secondary" variant="tonal" size="small"> Save </v-btn>
          </v-card-actions>
        </v-card>
      </v-container>
    </v-main>
  </v-app>
</template>
