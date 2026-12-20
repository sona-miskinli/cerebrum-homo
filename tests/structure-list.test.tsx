import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  groupStructures,
  searchStructures,
  soundAlike,
  STRUCTURES,
  typoDistance,
} from '../src/content/content.ts';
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

/** The ids a search finds. */
function found(query: string): StructureId[] {
  return searchStructures(query).ids;
}

describe('searchStructures (T4.4)', () => {
  it('finds the amygdala by its Latin name or the start of its English name', () => {
    expect(searchStructures('amygdaloideum')).toEqual({ ids: ['amygdala'], close: false });
    expect(searchStructures('amyg')).toEqual({ ids: ['amygdala'], close: false });
  });

  it('matches English, Latin and other names, ignoring case, accents and extra spaces', () => {
    expect(found('LOBUS')).toEqual([
      'frontal-lobe',
      'parietal-lobe',
      'temporal-lobe',
      'occipital-lobe',
    ]);
    expect(found('  Brain   stem ')).toEqual(['brainstem']);
    expect(found('Thálamus')).toEqual(['thalamus']);
    expect(found('lobe')).toHaveLength(4);
  });

  it('finds every structure by its own names', () => {
    for (const id of STRUCTURE_IDS) {
      const { name, latinName, altNames = [] } = STRUCTURES[id];
      for (const text of [name, latinName, ...altNames]) expect(found(text)).toContain(id);
    }
  });

  it('finds everything for an empty search and nothing for an unknown word', () => {
    expect(found('')).toEqual([...STRUCTURE_IDS]);
    expect(found('   ')).toEqual([...STRUCTURE_IDS]);
    expect(found('pineal')).toEqual([]);
    expect(found('xyz')).toEqual([]);
  });

  it('allows for common misspellings, and says the matches are close ones', () => {
    const misspellings: [string, StructureId][] = [
      ['amigdala', 'amygdala'],
      ['amgydala', 'amygdala'], // swapped letters
      ['amigd', 'amygdala'], // still typing
      ['talamus', 'thalamus'],
      ['thalamos', 'thalamus'],
      ['hipocampus', 'hippocampus'],
      ['hippocamp', 'hippocampus'],
      ['serebellum', 'cerebellum'],
      ['brianstem', 'brainstem'],
      ['ocipital', 'occipital-lobe'],
      ['parietel', 'parietal-lobe'],
      ['temporl', 'temporal-lobe'],
      ['frontl', 'frontal-lobe'],
      // Spelled by sound: 3 typing mistakes, but sound-alike letters count as equal.
      ['gipokampus', 'hippocampus'],
      ['gippokamp', 'hippocampus'],
      ['hipokamp', 'hippocampus'],
      ['okcipital', 'occipital-lobe'],
      ['amigdal', 'amygdala'],
    ];
    for (const [query, id] of misspellings) {
      expect(searchStructures(query), query).toEqual({
        ids: [id],
        close: !query.startsWith('hippocamp'),
      });
    }
  });

  it('prefers exact matches, and allows no mistakes in very short searches', () => {
    // "thal" is in "thalamus"; with one mistake it would also match "frontalis".
    expect(found('thal')).toEqual(['thalamus']);
    expect(found('amy')).toEqual(['amygdala']);
    expect(found('ami')).toEqual([]);
    expect(found('cort')).toEqual([]); // not "corp" in "Corpus amygdaloideum"
    expect(found('kor')).toEqual([]);
  });

  it('does not offer a different structure whose name only looks alike', () => {
    expect(found('cerebrum')).toEqual([]); // the big brain, not the cerebellum
    expect(found('hypothalamus')).toEqual([]); // a different structure from the thalamus
    expect(found('gipotalamus')).toEqual([]);
  });
});

describe('soundAlike', () => {
  it('writes sound-alike spellings the same way', () => {
    expect(soundAlike('gipokampus')).toBe('gipocampus');
    expect(soundAlike('hippocampus')).toBe('gipocampus');
    expect(soundAlike('thalamus')).toBe(soundAlike('talamus'));
    expect(soundAlike('amygdala')).toBe(soundAlike('amigdala'));
  });
});

describe('typoDistance', () => {
  it('counts the mistakes against the best-matching part of the text', () => {
    expect(typoDistance('amyg', 'corpus amygdaloideum')).toBe(0);
    expect(typoDistance('amigdala', 'amygdala')).toBe(1); // wrong letter
    expect(typoDistance('talamus', 'thalamus')).toBe(1); // missing letter
    expect(typoDistance('thallamus', 'thalamus')).toBe(1); // extra letter
    expect(typoDistance('amgydala', 'amygdala')).toBe(1); // swapped letters
    expect(typoDistance('tlaamus', 'thalamus')).toBe(2);
  });
});

describe('StructureListView search (T4.4)', () => {
  it('shows only the structures that match, with their group', () => {
    const html = renderToStaticMarkup(
      <StructureListView {...listWith({ query: 'amygdaloideum' }).props} />,
    );
    expect(html).toContain('Amygdala');
    expect(html).toContain('<h3>Deep structures</h3>');
    expect(html).not.toContain('Hippocampus');
    expect(html).not.toContain('<h3>Lobes</h3>');
    expect(html).toContain('1 match found');
    expect(html).not.toContain('Did you mean');
  });

  it('says so when nothing matches', () => {
    const html = renderToStaticMarkup(<StructureListView {...listWith({ query: 'xyz' }).props} />);
    expect(html).toContain('No structure matches “xyz”.');
    expect(html).not.toContain('<h3>');
  });

  it('shows close matches for a misspelling, with a hint', () => {
    const html = renderToStaticMarkup(
      <StructureListView {...listWith({ query: 'amigdala' }).props} />,
    );
    expect(html).toContain('Nothing is spelled “amigdala”. Did you mean:');
    expect(html).toContain('Amygdala');
    expect(html).not.toContain('Hippocampus');
    expect(html).toContain('1 close match found');
  });

  it('passes typed text on, and clears it with Escape', () => {
    const queries: string[] = [];
    const tree = StructureListView({ ...listWith().props, onQueryChange: (q) => queries.push(q) });
    const input = findInput(tree);
    input?.onChange({ target: { value: 'amyg' } });
    input?.onKeyDown({ key: 'Escape' });
    input?.onKeyDown({ key: 'a' });
    expect(queries).toEqual(['amyg', '']);
  });
});

interface FoundInput {
  onChange: (event: { target: { value: string } }) => void;
  onKeyDown: (event: { key: string }) => void;
}

/** The first `<input>` in a React element tree, with its handlers. */
function findInput(node: ReactNode): FoundInput | undefined {
  if (Array.isArray(node)) return node.map(findInput).find(Boolean);
  if (!isValidElement<{ children?: ReactNode }>(node)) return undefined;
  if (node.type === 'input') return node.props as unknown as FoundInput;
  return findInput(node.props.children);
}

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
