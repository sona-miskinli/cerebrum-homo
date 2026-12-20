import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { StateStorage } from 'zustand/middleware';
import { describe, expect, it } from 'vitest';
import { createAppStore, SEE_THROUGH_OPACITY } from '../src/state/store.ts';
import type { StructureId } from '../src/state/structures.ts';
import { LayerHintView } from '../src/ui/LayerHint.tsx';
import { HINT_STRUCTURE_ID, StartingHintView } from '../src/ui/StartingHint.tsx';

/** A stand-in click event: the button pressed, which here is not inside a 3D view. */
const CLICK = { currentTarget: { closest: () => null } };

/** Every `<button>` in a React element tree (no DOM needed), with its label and click handler. */
function findButtons(node: ReactNode): { label: string; onClick: () => void }[] {
  if (Array.isArray(node)) return node.flatMap(findButtons);
  if (!isValidElement(node)) return [];
  if (typeof node.type === 'function') {
    return findButtons((node.type as (props: unknown) => ReactNode)(node.props));
  }
  const props = node.props as {
    children?: ReactNode;
    onClick?: (event: typeof CLICK) => void;
    'aria-label'?: string;
  };
  const onClick = props.onClick;
  const found =
    node.type === 'button' && onClick
      ? [{ label: props['aria-label'] ?? String(props.children), onClick: () => onClick(CLICK) }]
      : [];
  return [...found, ...findButtons(props.children)];
}

/** The hint with recorded clicks. */
function hintWith(dismissed: boolean) {
  const selected: StructureId[] = [];
  let dismissCount = 0;
  const view = StartingHintView({
    dismissed,
    onSelect: (id) => selected.push(id),
    onDismiss: () => dismissCount++,
  });
  return { view, selected, dismissCount: () => dismissCount };
}

/** A store saved in memory; sharing `items` between two stores acts like a page reload. */
function newStore(items = new Map<string, string>()) {
  const storage: StateStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
  return { store: createAppStore(() => storage), items };
}

describe('StartingHintView (spec §6.6)', () => {
  it('shows the hint text with a link to the hippocampus', () => {
    const html = renderToStaticMarkup(hintWith(false).view);
    expect(html).toContain('Click any part of the brain to learn about it.');
    expect(html).toContain('Try the');
    expect(html).toContain('>hippocampus</button>');
    expect(HINT_STRUCTURE_ID).toBe('hippocampus');
  });

  it('selects the hippocampus from its link', () => {
    const hint = hintWith(false);
    findButtons(hint.view)
      .find((button) => button.label === 'hippocampus')!
      .onClick();
    expect(hint.selected).toEqual(['hippocampus']);
  });

  it('can be closed', () => {
    const hint = hintWith(false);
    findButtons(hint.view)
      .find((button) => button.label === 'Close hint')!
      .onClick();
    expect(hint.dismissCount()).toBe(1);
  });

  it('shows nothing once dismissed', () => {
    expect(hintWith(true).view).toBeNull();
  });
});

describe('the hint shows on the first visit only', () => {
  it('shows on a first visit', () => {
    expect(newStore().store.getState().hintDismissed).toBe(false);
  });

  it('stays hidden after a reload once it was closed', () => {
    const first = newStore();
    first.store.getState().dismissHint();
    expect(newStore(first.items).store.getState().hintDismissed).toBe(true);
  });

  it('stays hidden after a reload once any structure was selected', () => {
    const first = newStore();
    first.store.getState().select('amygdala');
    expect(first.store.getState().hintDismissed).toBe(true);
    expect(newStore(first.items).store.getState().hintDismissed).toBe(true);
  });

  it('is still there after going back to the overview without selecting anything', () => {
    const { store } = newStore();
    store.getState().select(null);
    expect(store.getState().hintDismissed).toBe(false);
  });
});

describe('LayerHintView (spec §6.6)', () => {
  function layerHintWith(cortexOpacity: number, dismissed = false) {
    let dismissCount = 0;
    const view = LayerHintView({ cortexOpacity, dismissed, onDismiss: () => dismissCount++ });
    return { view, dismissCount: () => dismissCount };
  }

  it('tells the visitor to choose Solid while the outer brain is see-through or hidden', () => {
    expect(renderToStaticMarkup(layerHintWith(SEE_THROUGH_OPACITY).view)).toContain(
      'be clicked while the outer brain is see-through. Choose <strong>Solid</strong> below',
    );
    expect(renderToStaticMarkup(layerHintWith(0).view)).toContain(
      'while the outer brain is hidden.',
    );
  });

  it('shows nothing while the outer brain is solid, or once dismissed', () => {
    expect(layerHintWith(1).view).toBeNull();
    expect(layerHintWith(0, true).view).toBeNull();
  });

  it('can be closed', () => {
    const hint = layerHintWith(0);
    findButtons(hint.view)
      .find((button) => button.label === 'Close hint')!
      .onClick();
    expect(hint.dismissCount()).toBe(1);
  });
});

describe('the layer hint stays away once the visitor knows about Solid', () => {
  it('shows after selecting a deep structure, which fades the outer brain', () => {
    const { store } = newStore();
    store.getState().select('hippocampus');
    expect(store.getState().cortexOpacity).toBe(SEE_THROUGH_OPACITY);
    expect(store.getState().layerHintDismissed).toBe(false);
  });

  it('is gone for good after choosing Solid in the layer control', () => {
    const first = newStore();
    first.store.getState().setCortexOpacity(0);
    expect(first.store.getState().layerHintDismissed).toBe(false);
    first.store.getState().setCortexOpacity(1);
    expect(first.store.getState().layerHintDismissed).toBe(true);
    expect(newStore(first.items).store.getState().layerHintDismissed).toBe(true);
  });

  it('is not closed when selecting a lobe brings the outer brain back to solid', () => {
    const { store } = newStore();
    store.getState().select('hippocampus');
    store.getState().select('frontal-lobe');
    expect(store.getState().cortexOpacity).toBe(1);
    expect(store.getState().layerHintDismissed).toBe(false);
  });

  it('stays closed after a reload once closed', () => {
    const first = newStore();
    first.store.getState().dismissLayerHint();
    expect(newStore(first.items).store.getState().layerHintDismissed).toBe(true);
  });
});
