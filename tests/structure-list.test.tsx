import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { groupStructures, STRUCTURES } from '../src/content/content.ts';
import { appStore } from '../src/state/store.ts';
import { STRUCTURE_IDS, type StructureId } from '../src/state/structures.ts';
import {
  StructureList,
  StructureListView,
  type StructureListViewProps,
} from '../src/ui/StructureList.tsx';

interface FoundButton {
  className: string;
  label: string | undefined;
  onClick: () => void;
}

/** Every `<button>` in a React element tree (no DOM needed), with its class, label and click handler. */
function findButtons(node: ReactNode): FoundButton[] {
  if (Array.isArray(node)) return node.flatMap(findButtons);
  if (!isValidElement<{ children?: ReactNode; onClick?: () => void }>(node)) return [];
  const props = node.props as {
    children?: ReactNode;
    onClick?: () => void;
    className?: string;
    'aria-label'?: string;
  };
  const found =
    node.type === 'button' && props.onClick
      ? [{ className: props.className ?? '', label: props['aria-label'], onClick: props.onClick }]
      : [];
  return [...found, ...findButtons(props.children)];
}

/** The list with the given state; selections and hide/show clicks are recorded. */
function listWith(state: Partial<StructureListViewProps> = {}) {
  const selected: StructureId[] = [];
  const hiding: [StructureId, boolean][] = [];
  const props: StructureListViewProps = {
    selectedId: null,
    exploredIds: [],
    hiddenIds: [],
    onSelect: (id) => selected.push(id),
    onSetHidden: (id, hidden) => hiding.push([id, hidden]),
    ...state,
  };
  return { props, selected, hiding, buttons: findButtons(StructureListView(props)) };
}

describe('groupStructures (spec §6.5)', () => {
  it('groups the structures as in spec §7.1, in its order', () => {
    expect(groupStructures()).toEqual([
      {
        name: 'Lobes',
        ids: ['frontal-lobe', 'parietal-lobe', 'temporal-lobe', 'occipital-lobe'],
      },
      { name: 'Hindbrain', ids: ['cerebellum', 'brainstem'] },
      { name: 'Deep structures', ids: ['thalamus', 'hippocampus', 'amygdala'] },
    ]);
  });

  it('lists every structure exactly once', () => {
    const ids = groupStructures().flatMap((group) => group.ids);
    expect([...ids].sort()).toEqual([...STRUCTURE_IDS].sort());
  });
});

describe('StructureListView (T4.3)', () => {
  it('shows every structure with its English and Latin name, under its group', () => {
    const html = renderToStaticMarkup(<StructureListView {...listWith().props} />);
    for (const group of groupStructures()) expect(html).toContain(`<h3>${group.name}</h3>`);
    for (const id of STRUCTURE_IDS) {
      expect(html).toContain(STRUCTURES[id].name);
      expect(html).toContain(`<span class="structure-list-latin" lang="la">`);
      expect(html).toContain(STRUCTURES[id].latinName);
    }
  });

  it('selects every structure when its name is clicked', () => {
    const { buttons, selected } = listWith();
    const names = buttons.filter((b) => b.className === 'structure-list-name');
    for (const button of names) button.onClick();
    expect(selected).toEqual(groupStructures().flatMap((group) => group.ids));
  });

  it('marks the selected structure', () => {
    const html = renderToStaticMarkup(
      <StructureListView {...listWith({ selectedId: 'thalamus' }).props} />,
    );
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="true"[^>]*><span>Thalamus<\/span>/);
  });

  it('marks explored structures, and only those', () => {
    const explored: StructureId[] = ['cerebellum', 'amygdala'];
    const html = renderToStaticMarkup(
      <StructureListView {...listWith({ exploredIds: explored }).props} />,
    );
    expect(html.match(/class="structure-list-explored"/g)).toHaveLength(2);
    expect(html.match(/>explored</g)).toHaveLength(2);
  });

  it('hides a shown structure and shows a hidden one', () => {
    const { buttons, hiding } = listWith({ hiddenIds: ['brainstem'] });
    const toggles = buttons.filter((b) => b.className === 'structure-list-toggle');
    expect(toggles).toHaveLength(STRUCTURE_IDS.length);
    expect(toggles.find((b) => b.label === 'Show Brainstem in the 3D view')).toBeDefined();
    expect(toggles.find((b) => b.label === 'Hide Cerebellum in the 3D view')).toBeDefined();

    for (const toggle of toggles) toggle.onClick();
    expect(hiding).toContainEqual(['brainstem', false]);
    expect(hiding).toContainEqual(['cerebellum', true]);
    expect(hiding.filter(([, hidden]) => !hidden)).toHaveLength(1);
  });
});

describe('StructureList', () => {
  it('renders in the page', () => {
    expect(renderToStaticMarkup(<StructureList />)).toContain('Structures');
  });

  it('selects and hides through the app store by default', () => {
    const buttons = findButtons(
      StructureListView({ selectedId: null, exploredIds: [], hiddenIds: [] }),
    );
    const amygdala = buttons.find((b) => b.label === 'Hide Amygdala in the 3D view');
    amygdala?.onClick();
    expect(appStore.getState().hiddenIds).toEqual(['amygdala']);

    const name = buttons.filter((b) => b.className === 'structure-list-name').at(-1);
    name?.onClick();
    expect(appStore.getState().selectedId).toBe('amygdala');
    // Selecting a hidden structure shows it again (spec §6.4).
    expect(appStore.getState().hiddenIds).toEqual([]);
    appStore.getState().select(null);
  });
});
