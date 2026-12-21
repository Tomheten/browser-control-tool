import { defineStore } from "pinia";
import { shallowRef } from "vue";

import type { BinaryDownload } from "../api/index.js";
import { downloadArtifact, listArtifacts } from "../api/index.js";
import type { Artifact } from "../contracts/artifacts.js";

/**
 * Artifacts store — the session ledger behind the Artifacts drawer.
 *
 * The marker summary (count + last) is part of the polled state and lives in
 * the session store; this store owns only the growing ledger
 * (`GET /api/artifacts`), loaded when the drawer needs it (`REQ-CAP-01`,
 * `REQ-CAP-05`).
 *
 * The download passthrough exists so screens never import the API client
 * directly (`ui/ARCHITECTURE.md` §3 layering). The component owns the DOM
 * side of the download (object URL, anchor, revoke): the bytes travel only
 * to a download trigger, never into the document — `REQ-CAP-06` forbids
 * rendering the content (`SEC-13`).
 */
export const useArtifactsStore = defineStore("artifacts", () => {
  /** The ledger, oldest first, as served by the API. */
  const items = shallowRef<readonly Artifact[]>([]);

  /** True while a `load()` is in flight; a second call is dropped. */
  const isLoading = shallowRef(false);

  /** The message of the last failed `load()`, or `null`. */
  const loadError = shallowRef<string | null>(null);

  async function load(): Promise<void> {
    if (isLoading.value) return;
    isLoading.value = true;
    loadError.value = null;
    try {
      const ledger = await listArtifacts();
      items.value = ledger.items;
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : String(error);
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * `GET /api/artifacts/{name}` — the attachment bytes of one artifact.
   *
   * Throws `api.ApiClientError` (`ARTIFACT_NOT_FOUND` and friends) for the
   * caller to surface; the name is allow-list validated inside the client
   * (`REQ-CAP-07`).
   */
  function download(name: string): Promise<BinaryDownload> {
    return downloadArtifact(name);
  }

  return { items, isLoading, loadError, load, download };
});
