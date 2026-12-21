import { defineStore } from "pinia";
import { computed } from "vue";

import type { OverrideAction } from "../contracts/enums.js";
import type { OverrideRule, OverrideUpsertRequest } from "../contracts/overrides.js";
import { useSessionStore } from "./session.js";

/**
 * Overrides store — the Behaviour settings projection (`REQ-OVR-*`).
 *
 * The rules are a projection of the polled state, never a parallel model
 * (`REQ-SES-10`): `rules` and `activeCount` are computed off the session
 * store, and every write goes through the session mutation that adopts the
 * state the server returned. The store is the Behaviour screen's facade:
 * rule lookup, the upsert contract and the enable/disable toggle
 * (`REQ-OVR-04` — at most one rule per action, so the action is the rule's
 * identity).
 */
export const useOverridesStore = defineStore("overrides", () => {
  const session = useSessionStore();

  /** The active rules as served; empty on a new session (`REQ-OVR-08`). */
  const rules = computed<readonly OverrideRule[]>(() => session.state?.overrides.rules ?? []);

  /** The number the Rules marker prints (`REQ-OVR-04`). */
  const activeCount = computed(() => session.state?.overrides.activeCount ?? 0);

  /** The rule of one action, or `undefined` when the action has none. */
  function ruleFor(action: OverrideAction): OverrideRule | undefined {
    return rules.value.find((rule) => rule.action === action);
  }

  /** Create or replace the rule of one action (`REQ-OVR-04`). */
  function upsert(request: OverrideUpsertRequest): Promise<void> {
    return session.upsertOverrideRule(request);
  }

  /**
   * Toggle an existing rule. The mask and the action params are taken from
   * the current rule, so a toggle never edits them by accident; a toggle of
   * a rule that does not exist is a no-op.
   */
  function setEnabled(action: OverrideAction, enabled: boolean): Promise<void> {
    const rule = ruleFor(action);
    if (!rule) {
      return Promise.resolve();
    }
    if (rule.action === "pending") {
      return session.upsertOverrideRule({
        action: "pending",
        mask: rule.mask,
        enabled,
        durationMs: rule.params.durationMs,
      });
    }
    return session.upsertOverrideRule({
      action: "error",
      mask: rule.mask,
      enabled,
    });
  }

  return { rules, activeCount, ruleFor, upsert, setEnabled };
});
