import { useStore } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { DEEP_STRUCTURE_IDS, isStructureId, LOBE_IDS, type StructureId } from './structures.ts';

/** `cortexOpacity` of the layer control's "See-through" step (spec §6.4). */
export const SEE_THROUGH_OPACITY = 0.15;

/** App state from plan §5.1. */
export interface AppState {
  /** Structure whose info panel is open; `null` means the whole-brain overview. */
  selectedId: StructureId | null;
  /** Structure under the mouse, if any. */
  hoveredId: StructureId | null;
  /** Structures the visitor has hidden from the 3D view (from the structure list). */
  hiddenIds: StructureId[];
  /** Cortex layer: 1 = solid, 0 = hidden. */
  cortexOpacity: number;
  /**
   * How the 3D view shows the latest change of `cortexOpacity`: `true` = fade gradually
   * while the camera glides (selecting a structure), `false` = switch at once (layer control).
   */
  cortexFade: boolean;
  /** Structures the visitor has opened at least once. Saved in the browser. */
  exploredIds: StructureId[];
  /** Whether the starting hint was closed. Saved in the browser. */
  hintDismissed: boolean;
  /**
   * Whether the layer hint ("choose Solid to click the lobes") was closed, or the visitor has
   * chosen Solid themselves. Saved in the browser.
   */
  layerHintDismissed: boolean;

  /**
   * The one way to select a structure, whether from the 3D view, the list, search,
   * a related-structure link or the hint. `null` clears the selection (back to the overview).
   * Selecting a structure marks it explored and shows it again if it was hidden. It also
   * makes sure it can be seen (spec §6.4): a deep structure makes a solid outer brain
   * see-through, and a lobe makes a see-through or hidden outer brain solid again. Both
   * fade gradually; the layer control (`setCortexOpacity`) switches at once. The first
   * selection also closes the starting hint for good (spec §6.6): the visitor has found
   * out how the site works.
   */
  select: (id: StructureId | null) => void;
  setHovered: (id: StructureId | null) => void;
  setHidden: (id: StructureId, hidden: boolean) => void;
  /** The layer control. Choosing Solid also closes the layer hint for good. */
  setCortexOpacity: (opacity: number) => void;
  dismissHint: () => void;
  dismissLayerHint: () => void;
}

/**
 * The outer brain's opacity that lets the selected structure be seen (spec §6.4). A deep
 * structure is hidden behind a solid outer brain, and a lobe is hard to see when the outer
 * brain is faded. The cerebellum and brainstem stay solid in every mode, so they change nothing.
 */
function visibleOpacity(id: StructureId, opacity: number): number {
  if (DEEP_STRUCTURE_IDS.includes(id) && opacity === 1) return SEE_THROUGH_OPACITY;
  if (LOBE_IDS.includes(id) && opacity < 1) return 1;
  return opacity;
}

/** The part of the state that is saved in the browser between visits. */
type SavedState = Pick<AppState, 'exploredIds' | 'hintDismissed' | 'layerHintDismissed'>;

const STORAGE_KEY = 'cerebrum-homo';

/** Saved data can be old or edited by hand, so keep only what still makes sense. */
function readSavedState(saved: unknown): Partial<SavedState> {
  if (typeof saved !== 'object' || saved === null) return {};
  const { exploredIds, hintDismissed, layerHintDismissed } = saved as Record<string, unknown>;
  return {
    ...(Array.isArray(exploredIds) && {
      exploredIds: [...new Set(exploredIds.filter(isStructureId))],
    }),
    ...(typeof hintDismissed === 'boolean' && { hintDismissed }),
    ...(typeof layerHintDismissed === 'boolean' && { layerHintDismissed }),
  };
}

function browserStorage(): StateStorage {
  return localStorage;
}

/**
 * Makes a new store. The app uses the single `appStore` below; tests make their own,
 * passing an in-memory `storage` in place of the browser's `localStorage`.
 */
export function createAppStore(storage: () => StateStorage = browserStorage) {
  return createStore<AppState>()(
    persist(
      (set) => ({
        selectedId: null,
        hoveredId: null,
        hiddenIds: [],
        cortexOpacity: 1,
        cortexFade: false,
        exploredIds: [],
        hintDismissed: false,
        layerHintDismissed: false,

        select: (id) =>
          set((state) => {
            if (id === null) return { selectedId: null };
            const cortexOpacity = visibleOpacity(id, state.cortexOpacity);
            return {
              selectedId: id,
              ...(cortexOpacity !== state.cortexOpacity && { cortexOpacity, cortexFade: true }),
              exploredIds: state.exploredIds.includes(id)
                ? state.exploredIds
                : [...state.exploredIds, id],
              hiddenIds: state.hiddenIds.filter((hiddenId) => hiddenId !== id),
              hintDismissed: true,
            };
          }),

        setHovered: (id) => set({ hoveredId: id }),

        setHidden: (id, hidden) =>
          set((state) => {
            const others = state.hiddenIds.filter((hiddenId) => hiddenId !== id);
            return {
              hiddenIds: hidden ? [...others, id] : others,
              // A hidden structure can't be under the mouse, so its hover label goes too.
              ...(hidden && state.hoveredId === id && { hoveredId: null }),
            };
          }),

        setCortexOpacity: (opacity) =>
          set(() => {
            const cortexOpacity = Math.min(1, Math.max(0, opacity));
            return {
              cortexOpacity,
              cortexFade: false,
              // Choosing Solid is what the layer hint suggests: the visitor knows it now.
              ...(cortexOpacity === 1 && { layerHintDismissed: true }),
            };
          }),

        dismissHint: () => set({ hintDismissed: true }),

        dismissLayerHint: () => set({ layerHintDismissed: true }),
      }),
      {
        name: STORAGE_KEY,
        version: 1,
        storage: createJSONStorage<SavedState>(storage),
        partialize: (state): SavedState => ({
          exploredIds: state.exploredIds,
          hintDismissed: state.hintDismissed,
          layerHintDismissed: state.layerHintDismissed,
        }),
        merge: (saved, current) => ({ ...current, ...readSavedState(saved) }),
      },
    ),
  );
}

export type AppStore = ReturnType<typeof createAppStore>;

/** The app's store. */
export const appStore = createAppStore();

/** React hook: `const selectedId = useAppStore((s) => s.selectedId)`. */
export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector);
}
