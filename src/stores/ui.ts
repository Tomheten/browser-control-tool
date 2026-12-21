import { defineStore } from "pinia";
import { computed, shallowRef } from "vue";

/**
 * UI store — view and overlay state (`UI-D-0006`: no vue-router).
 *
 * The shell keeps the current view here; the rail reflects it with
 * `aria-current`. The setup gate is deliberately not a stored view: it is
 * derived from the config state (`REQ-BR-08`, `REQ-BR-09`) and replaces the
 * main area — a stored gate would desync the moment the config becomes
 * valid again.
 */

/** The views the rail navigates between. */
export type NavView = "instant" | "prolonged" | "behaviour" | "session-config";

/** The closed marker registry of the status strip (IA of 2026-12-05). */
export type MarkerId = "session" | "target-page" | "recording" | "rules" | "artifacts";

/** The tone pair a toast renders in (the inline-alerts vocabulary). */
export type ToastTone = "ok" | "warn" | "danger" | "info";

/** A transient notification for the ToastStack (Copy Rules: no apologies). */
export interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

export const useUiStore = defineStore("ui", () => {
  /** The view the rail currently marks as current. */
  const navigation = shallowRef<NavView>("instant");

  /** The marker whose details the drawer shows; `null` keeps it closed. */
  const drawerMarker = shallowRef<MarkerId | null>(null);

  /** The toast queue; the ToastStack component owns the display timeout. */
  const toasts = shallowRef<readonly Toast[]>([]);

  let nextToastId = 1;

  /** The drawer is open exactly when a marker asked for its details. */
  const isDrawerOpen = computed(() => drawerMarker.value !== null);

  function navigate(view: NavView): void {
    navigation.value = view;
  }

  function openDrawer(marker: MarkerId): void {
    drawerMarker.value = marker;
  }

  function closeDrawer(): void {
    drawerMarker.value = null;
  }

  /**
   * Queue a toast. No timer lives in the store: the ToastStack renders the
   * queue and calls `dismissToast` when its own timeout fires, so the side
   * effect stays with its owning UI.
   */
  function pushToast(message: string, tone: ToastTone = "ok"): void {
    toasts.value = [...toasts.value, { id: nextToastId, message, tone }];
    nextToastId += 1;
  }

  function dismissToast(id: number): void {
    toasts.value = toasts.value.filter((toast) => toast.id !== id);
  }

  return {
    navigation,
    drawerMarker,
    isDrawerOpen,
    toasts,
    navigate,
    openDrawer,
    closeDrawer,
    pushToast,
    dismissToast,
  };
});
