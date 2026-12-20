import { renderToStaticMarkup } from 'react-dom/server';
import type { StateStorage } from 'zustand/middleware';
import { describe, expect, it } from 'vitest';
import { createAppStore } from '../src/state/store.ts';
import { STRUCTURE_IDS } from '../src/state/structures.ts';
import { ProgressView } from '../src/ui/Progress.tsx';

/** A store saved in memory; sharing `items` between two stores acts like a page reload. */
function newStore(items = new Map<string, string>()) {
  const storage: StateStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
  return { store: createAppStore(() => storage), items };
}

/** The indicator's text for a store, as the header shows it. */
function progressText(store: ReturnType<typeof createAppStore>) {
  const html = renderToStaticMarkup(
    <ProgressView explored={store.getState().exploredIds.length} total={STRUCTURE_IDS.length} />,
  );
  return html.replace(/<[^>]+>/g, '');
}

describe('progress indicator (spec §6.7)', () => {
  it('starts at 0 of 9', () => {
    expect(STRUCTURE_IDS).toHaveLength(9);
    expect(progressText(newStore().store)).toBe('You’ve explored 0 of 9 structures');
  });

  it('counts each structure once, however often it is selected', () => {
    const { store } = newStore();
    store.getState().select('amygdala');
    store.getState().select('thalamus');
    store.getState().select('amygdala');
    store.getState().select(null);
    expect(progressText(store)).toBe('You’ve explored 2 of 9 structures');
  });

  it('survives a page reload', () => {
    const first = newStore();
    first.store.getState().select('hippocampus');
    first.store.getState().select('cerebellum');
    first.store.getState().select('frontal-lobe');
    expect(progressText(newStore(first.items).store)).toBe('You’ve explored 3 of 9 structures');
  });

  it('reaches 9 of 9 when every structure was opened', () => {
    const { store } = newStore();
    STRUCTURE_IDS.forEach((id) => store.getState().select(id));
    expect(progressText(store)).toBe('You’ve explored 9 of 9 structures');
  });
});
