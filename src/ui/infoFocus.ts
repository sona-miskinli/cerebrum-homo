import { appStore } from '../state/store.ts';
import type { StructureId } from '../state/structures.ts';

/** The id of the info panel's heading (the structure's or the whole brain's name). */
export const INFO_TITLE_ID = 'info-title';

/** Whether the info panel should move keyboard focus to its heading after the next change. */
let focusPending = false;

/** Moves keyboard focus to the info panel's heading, so the next Tab continues from there. */
export function focusInfoTitle() {
  document.getElementById(INFO_TITLE_ID)?.focus();
}

/**
 * Selects a structure (or, with `null`, goes back to the whole brain) and then moves keyboard
 * focus to the info panel's heading. Used by buttons that disappear when pressed (the "Works
 * closely with" pills, "← The whole brain", the starting hint's link): without this, focus
 * would fall back to the top of the page.
 */
export function selectAndFocusInfo(id: StructureId | null) {
  const state = appStore.getState();
  if (state.selectedId === id) {
    focusInfoTitle();
    return;
  }
  focusPending = true;
  state.select(id);
}

/** Called by the info panel once it shows the new selection: returns (and clears) the request. */
export function takeFocusRequest(): boolean {
  const pending = focusPending;
  focusPending = false;
  return pending;
}

/** Just enough of a DOM element for `escapeGoesBack`, so tests can pass a stand-in. */
interface ClosestTarget {
  closest(selector: string): unknown;
}

/**
 * Whether Escape, pressed with focus on `target`, should close the structure's info and go
 * back to the whole brain (plan §5.3: "Escape closes panels"). Not when something closer
 * handles Escape itself: the search box clears its text, the About page closes, a hint closes.
 */
export function escapeGoesBack(target: ClosestTarget | null, selectedId: StructureId | null) {
  if (selectedId === null) return false;
  return !target?.closest('input, textarea, dialog, .viewer-hint');
}
