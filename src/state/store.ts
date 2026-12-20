import { useStore } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { DEEP_STRUCTURE_IDS, isStructureId, type StructureId } from './structures.ts';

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
  /** Structures the visitor has opened at least once. Saved in the browser. */
  exploredIds: StructureId[];
  /** Whether the starting hint was closed. Saved in the browser. */
  hintDismissed: boolean;

  /**
   * The one way to select a structure, whether from the 3D view, the list, search,
   * a related-structure link or the hint. `null` clears the selection (back to the overview).
   * Selecting a structure marks it explored and shows it again if it was hidden. Selecting
   * a deep structure while the outer brain is solid makes the outer brain see-through.
   */
  select: (id: StructureId | null) => void;
  setHovered: (id: StructureId | null) => void;
  setHidden: (id: StructureId, hidden: boolean) => void;
  setCortexOpacity: (opacity: number) => void;
  dismissHint: () => void;
}

/** The part of the state that is saved in the browser between visits. */
type SavedState = Pick<AppState, 'exploredIds' | 'hintDismissed'>;

const STORAGE_KEY = 'cerebrum-homo';

/** Saved data can be old or edited by hand, so keep only what still makes sense. */
function readSavedState(saved: unknown): Partial<SavedState> {
  if (typeof saved !== 'object' || saved === null) return {};
  const { exploredIds, hintDismissed } = saved as Record<string, unknown>;
  return {
    ...(Array.isArray(exploredIds) && {
      exploredIds: [...new Set(exploredIds.filter(isStructureId))],
    }),
    ...(typeof hintDismissed === 'boolean' && { hintDismissed }),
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
        exploredIds: [],
        hintDismissed: false,

        select: (id) =>
          set((state) => {
            if (id === null) return { selectedId: null };
            // A deep structure can't be seen through a solid outer brain, so fade it.
            const revealDeep = DEEP_STRUCTURE_IDS.includes(id) && state.cortexOpacity === 1;
            return {
              selectedId: id,
              ...(revealDeep && { cortexOpacity: SEE_THROUGH_OPACITY }),
              exploredIds: state.exploredIds.includes(id)
                ? state.exploredIds
                : [...state.exploredIds, id],
              hiddenIds: state.hiddenIds.filter((hiddenId) => hiddenId !== id),
            };
          }),

        setHovered: (id) => set({ hoveredId: id }),

        setHidden: (id, hidden) =>
          set((state) => {
            const others = state.hiddenIds.filter((hiddenId) => hiddenId !== id);
            return { hiddenIds: hidden ? [...others, id] : others };
          }),

        setCortexOpacity: (opacity) => set({ cortexOpacity: Math.min(1, Math.max(0, opacity)) }),

        dismissHint: () => set({ hintDismissed: true }),
      }),
      {
        name: STORAGE_KEY,
        version: 1,
        storage: createJSONStorage<SavedState>(storage),
        partialize: (state): SavedState => ({
          exploredIds: state.exploredIds,
          hintDismissed: state.hintDismissed,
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
