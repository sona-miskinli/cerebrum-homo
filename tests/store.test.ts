import { readFileSync } from 'node:fs';
import type { StateStorage } from 'zustand/middleware';
import { describe, expect, it } from 'vitest';
import { createAppStore, SEE_THROUGH_OPACITY } from '../src/state/store.ts';
import { DEEP_STRUCTURE_IDS, LOBE_IDS, STRUCTURE_IDS } from '../src/state/structures.ts';

/** A stand-in for the browser's localStorage. Sharing one between two stores acts like a page reload. */
function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const storage: StateStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
  return { items, storage: () => storage };
}

function newStore(initial?: Record<string, string>) {
  const memory = memoryStorage(initial);
  return { store: createAppStore(memory.storage), ...memory };
}

describe('structure ids', () => {
  it('match the structures in models/mapping.json', () => {
    const mapping = JSON.parse(readFileSync('models/mapping.json', 'utf8')) as Record<
      string,
      unknown
    >;
    expect([...STRUCTURE_IDS].sort()).toEqual(Object.keys(mapping).sort());
  });
});

describe('store', () => {
  it('starts on the overview with nothing selected, hidden or explored', () => {
    const state = newStore().store.getState();
    expect(state.selectedId).toBeNull();
    expect(state.hoveredId).toBeNull();
    expect(state.hiddenIds).toEqual([]);
    expect(state.cortexOpacity).toBe(1);
    expect(state.exploredIds).toEqual([]);
    expect(state.hintDismissed).toBe(false);
    expect(state.layerHintDismissed).toBe(false);
  });

  describe('select', () => {
    it('selects a structure, and null goes back to the overview', () => {
      const { store } = newStore();
      store.getState().select('hippocampus');
      expect(store.getState().selectedId).toBe('hippocampus');
      store.getState().select('amygdala');
      expect(store.getState().selectedId).toBe('amygdala');
      store.getState().select(null);
      expect(store.getState().selectedId).toBeNull();
    });

    it('marks each selected structure explored once', () => {
      const { store } = newStore();
      store.getState().select('hippocampus');
      store.getState().select('thalamus');
      store.getState().select('hippocampus');
      store.getState().select(null);
      expect(store.getState().exploredIds).toEqual(['hippocampus', 'thalamus']);
    });

    it('shows a hidden structure again when it is selected', () => {
      const { store } = newStore();
      store.getState().setHidden('thalamus', true);
      store.getState().setHidden('amygdala', true);
      store.getState().select('thalamus');
      expect(store.getState().hiddenIds).toEqual(['amygdala']);
    });

    it.each(['thalamus', 'hippocampus', 'amygdala'] as const)(
      'makes a solid outer brain see-through when %s is selected',
      (id) => {
        const { store } = newStore();
        store.getState().select(id);
        expect(store.getState()).toMatchObject({
          cortexOpacity: SEE_THROUGH_OPACITY,
          cortexFade: true,
        });
      },
    );

    it('leaves a hidden or see-through outer brain as it is for a deep structure', () => {
      const { store } = newStore();
      store.getState().setCortexOpacity(0);
      store.getState().select('hippocampus');
      expect(store.getState()).toMatchObject({ cortexOpacity: 0, cortexFade: false });
    });

    it.each(LOBE_IDS)('makes a faded or hidden outer brain solid again for %s', (id) => {
      for (const opacity of [SEE_THROUGH_OPACITY, 0]) {
        const { store } = newStore();
        store.getState().setCortexOpacity(opacity);
        store.getState().select(id);
        expect(store.getState()).toMatchObject({ cortexOpacity: 1, cortexFade: true });
      }
    });

    it('leaves the outer brain solid for the lobes, cerebellum and brainstem', () => {
      const { store } = newStore();
      for (const id of STRUCTURE_IDS.filter((s) => !DEEP_STRUCTURE_IDS.includes(s))) {
        store.getState().select(id);
        expect(store.getState().cortexOpacity).toBe(1);
      }
    });

    it.each(['cerebellum', 'brainstem'] as const)(
      'leaves a see-through outer brain as it is for the %s',
      (id) => {
        const { store } = newStore();
        store.getState().setCortexOpacity(SEE_THROUGH_OPACITY);
        store.getState().select(id);
        expect(store.getState().cortexOpacity).toBe(SEE_THROUGH_OPACITY);
      },
    );

    it('switches at once when the layer control changes the outer brain', () => {
      const { store } = newStore();
      store.getState().select('thalamus');
      store.getState().setCortexOpacity(1);
      expect(store.getState()).toMatchObject({ cortexOpacity: 1, cortexFade: false });
    });
  });

  describe('hide and show', () => {
    it('hides and shows structures', () => {
      const { store } = newStore();
      store.getState().setHidden('cerebellum', true);
      store.getState().setHidden('brainstem', true);
      expect(store.getState().hiddenIds).toEqual(['cerebellum', 'brainstem']);
      store.getState().setHidden('cerebellum', false);
      expect(store.getState().hiddenIds).toEqual(['brainstem']);
    });

    it('does not list a structure twice when hidden twice', () => {
      const { store } = newStore();
      store.getState().setHidden('cerebellum', true);
      store.getState().setHidden('cerebellum', true);
      expect(store.getState().hiddenIds).toEqual(['cerebellum']);
    });

    it('clears the hover when the hovered structure is hidden', () => {
      const { store } = newStore();
      store.getState().setHovered('cerebellum');
      store.getState().setHidden('brainstem', true);
      expect(store.getState().hoveredId).toBe('cerebellum');
      store.getState().setHidden('cerebellum', true);
      expect(store.getState().hoveredId).toBeNull();
    });
  });

  it('tracks the hovered structure', () => {
    const { store } = newStore();
    store.getState().setHovered('amygdala');
    expect(store.getState().hoveredId).toBe('amygdala');
    store.getState().setHovered(null);
    expect(store.getState().hoveredId).toBeNull();
  });

  it('keeps cortex opacity between 0 and 1', () => {
    const { store } = newStore();
    store.getState().setCortexOpacity(0.4);
    expect(store.getState().cortexOpacity).toBe(0.4);
    store.getState().setCortexOpacity(-1);
    expect(store.getState().cortexOpacity).toBe(0);
    store.getState().setCortexOpacity(2);
    expect(store.getState().cortexOpacity).toBe(1);
  });

  describe('saving in the browser', () => {
    it('remembers explored structures and the closed hint after a reload', () => {
      const { store, items } = newStore();
      store.getState().select('hippocampus');
      store.getState().dismissHint();

      const reloaded = newStore(Object.fromEntries(items)).store.getState();
      expect(reloaded.exploredIds).toEqual(['hippocampus']);
      expect(reloaded.hintDismissed).toBe(true);
    });

    it('does not save selection, hover, hidden structures or cortex opacity', () => {
      const { store, items } = newStore();
      store.getState().select('hippocampus');
      store.getState().setHovered('amygdala');
      store.getState().setHidden('thalamus', true);
      store.getState().setCortexOpacity(0);

      const reloaded = newStore(Object.fromEntries(items)).store.getState();
      expect(reloaded.selectedId).toBeNull();
      expect(reloaded.hoveredId).toBeNull();
      expect(reloaded.hiddenIds).toEqual([]);
      expect(reloaded.cortexOpacity).toBe(1);
    });

    it('ignores unknown or broken saved data', () => {
      const saved = JSON.stringify({
        state: {
          exploredIds: ['hippocampus', 'pineal-gland', 42, 'hippocampus'],
          hintDismissed: 'yes',
          layerHintDismissed: 1,
        },
        version: 1,
      });
      const state = newStore({ 'cerebrum-homo': saved }).store.getState();
      expect(state.exploredIds).toEqual(['hippocampus']);
      expect(state.hintDismissed).toBe(false);
      expect(state.layerHintDismissed).toBe(false);

      const garbage = newStore({ 'cerebrum-homo': 'not json' }).store.getState();
      expect(garbage.exploredIds).toEqual([]);
    });
  });
});
