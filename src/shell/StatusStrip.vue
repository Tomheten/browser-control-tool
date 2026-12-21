<script setup lang="ts">
/**
 * Status strip — gap 2 of `mockups/screens/_gaps.md`, built as an app
 * component per `ui/ARCHITECTURE.md` §7 (the kit has no fragment for the
 * strip container). Fixed height, read-only: process markers only, they
 * never expand inside it (IA of 2026-12-05).
 *
 * Brand + the closed marker registry + the `+N` overflow: markers that do
 * not fit collapse into one `+N` marker that opens the drawer on the first
 * hidden marker. The fit is measured with every chip shown (real widths),
 * the result applies in the same tick, so no half-measured paint reaches
 * the screen.
 *
 * The ticking: the recording elapsed derives from the server `startedAt`
 * (`REQ-CAP-10`) plus a local clock — a pure derivation, never tab memory.
 * One interval for the component's lifetime, cleaned up with it.
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";

import MarkerChip from "../components/MarkerChip.vue";
import { useSessionStore } from "../stores/session.js";
import { useUiStore, type MarkerId } from "../stores/ui.js";
import { buildMarkers, type MarkerEmphasis } from "./markers.js";

/** Reserved width of the `+N` chip plus its gap, for the fit calculation. */
const PLUS_N_WIDTH_PX = 72;

const session = useSessionStore();
const ui = useUiStore();

const stripRef = useTemplateRef<HTMLElement>("stripRef");
const markersBoxRef = useTemplateRef<HTMLElement>("markersBoxRef");

const now = shallowRef(Date.now());
let tick: ReturnType<typeof setInterval> | undefined;

const emphasis = computed<MarkerEmphasis>(() => {
  if (ui.navigation === "prolonged") return "prolonged";
  if (ui.navigation === "behaviour") return "behaviour";
  return null;
});

const markers = computed(() => buildMarkers(session.state, now.value, emphasis.value));

const overflowCount = shallowRef(0);
/** Every chip shows during a measurement pass; the fit result hides the tail. */
const measuring = shallowRef(false);
const visibleCount = computed(() => markers.value.length - overflowCount.value);

function parseGap(box: HTMLElement): number {
  const gap = Number.parseFloat(window.getComputedStyle(box).columnGap);
  return Number.isFinite(gap) ? gap : 8;
}

async function measure(): Promise<void> {
  const box = markersBoxRef.value;
  if (box === null || measuring.value) return;
  measuring.value = true;
  await nextTick();
  const chips = [...box.querySelectorAll<HTMLElement>(".strip-marker:not(.strip-marker-plus)")];
  const widths = chips.map((chip) => chip.offsetWidth);
  const gap = parseGap(box);
  const available = box.clientWidth;

  let visible = widths.length;
  while (visible > 0) {
    const sum =
      widths.slice(0, visible).reduce((total, width) => total + width, 0) +
      gap * Math.max(0, visible - 1);
    const withPlus = visible < widths.length ? sum + gap + PLUS_N_WIDTH_PX : sum;
    if (withPlus <= available) break;
    visible -= 1;
  }
  overflowCount.value = widths.length - visible;
  measuring.value = false;
}

function onWindowResize(): void {
  void measure();
}

onMounted(() => {
  tick = setInterval(() => {
    now.value = Date.now();
  }, 1000);
  window.addEventListener("resize", onWindowResize);
  void measure();
});

onBeforeUnmount(() => {
  if (tick !== undefined) {
    clearInterval(tick);
    tick = undefined;
  }
  window.removeEventListener("resize", onWindowResize);
});

watch(markers, () => void measure());

function openFirstHidden(): void {
  const first = markers.value[visibleCount.value];
  if (first !== undefined) {
    ui.openDrawer(first.id);
  }
}
</script>

<template>
  <header ref="stripRef" class="shell-strip status-strip" aria-label="Process status">
    <span class="app-brand">
      <span class="brand-mark" aria-hidden="true">b</span>
      <span>bct</span>
    </span>
    <div ref="markersBoxRef" class="markers-box">
      <MarkerChip
        v-for="(marker, index) in markers"
        v-show="measuring || index < visibleCount"
        :key="marker.id"
        :marker-id="marker.id"
        :label="marker.label"
        :value="marker.value"
        :tone="marker.tone"
        :dot="marker.dot"
        :mono="marker.mono"
        :tabular="marker.tabular"
        :expanded="ui.drawerMarker === marker.id"
        @open="ui.openDrawer($event as MarkerId)"
      />
      <button
        v-if="overflowCount > 0"
        type="button"
        class="strip-marker strip-marker-plus is-muted"
        :aria-expanded="false"
        :aria-label="`${overflowCount} hidden markers. Open details.`"
        @click="openFirstHidden"
      >
        +{{ overflowCount }}
      </button>
    </div>
  </header>
</template>

<style>
@layer bct-app {
  .status-strip {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    padding: 0 var(--space-md);
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border-subtle);
    overflow: hidden;
  }

  .status-strip .app-brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-sm);
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text-primary);
    margin-right: var(--space-sm);
    flex: none;
  }

  .status-strip .brand-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 0.375rem;
    background: var(--bg-subtle);
    border: 1px solid var(--border-strong);
    font-size: 0.75rem;
    font-weight: 700;
  }

  .status-strip .markers-box {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    min-width: 0;
    flex: 1;
    overflow: hidden;
  }

  .status-strip .strip-marker-plus {
    font-variant-numeric: tabular-nums;
  }
}
</style>
