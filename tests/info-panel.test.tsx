import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OVERVIEW, STRUCTURES, structureName } from '../src/content/content.ts';
import { EVIDENCE_TEXT } from '../src/content/evidence.ts';
import { InfoPanel, OverviewInfo, StructureInfo } from '../src/ui/InfoPanel.tsx';
import { Markdown } from '../src/ui/Markdown.tsx';
import { appStore } from '../src/state/store.ts';
import { isStructureId, STRUCTURE_IDS } from '../src/state/structures.ts';

/** The text a visitor reads: tags removed, HTML entities turned back into characters. */
function visibleText(html: string) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** A content text as it reads on screen, without its Markdown stars. */
function withoutMarkdown(text: string) {
  return text.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*\s][^*]*)\*/g, '$1');
}

describe('Markdown', () => {
  it('turns **bold** and *italic* into <strong> and <em>', () => {
    const html = renderToStaticMarkup(<Markdown text="A **bold** and *italic* word." />);
    expect(html).toBe('A <strong>bold</strong> and <em>italic</em> word.');
  });

  it('never lets HTML through', () => {
    const html = renderToStaticMarkup(<Markdown text="<b>not bold</b>" />);
    expect(html).toBe('&lt;b&gt;not bold&lt;/b&gt;');
  });

  it('leaves a lone star alone', () => {
    expect(renderToStaticMarkup(<Markdown text="5 * 3 = 15" />)).toBe('5 * 3 = 15');
  });
});

describe('StructureInfo (spec §6.3)', () => {
  it.each(STRUCTURE_IDS)('shows every field of %s', (id) => {
    const structure = STRUCTURES[id];
    const html = renderToStaticMarkup(<StructureInfo structure={structure} />);
    const text = visibleText(html);

    expect(text).toContain(structure.name);
    expect(text).toContain(structure.latinName);
    for (const altName of structure.altNames ?? []) expect(text).toContain(altName);
    expect(text).toContain(withoutMarkdown(structure.summary));
    expect(text).toContain(withoutMarkdown(structure.unknowns));

    for (const item of structure.involvedIn) {
      expect(text).toContain(withoutMarkdown(item.function));
    }
    // One evidence label per function, each with its level.
    const levels = [...html.matchAll(/data-evidence="([a-z]+)"/g)].map((m) => m[1]);
    expect(levels).toEqual(structure.involvedIn.map((item) => item.evidence));
    for (const item of structure.involvedIn)
      expect(text).toContain(EVIDENCE_TEXT[item.evidence].label);

    expect(structure.relatedStructures.every(isStructureId)).toBe(true);
    for (const related of structure.relatedStructures.filter(isStructureId)) {
      expect(text).toContain(structureName(related));
    }

    for (const source of structure.sources) {
      expect(text).toContain(source.citation);
      expect(html).toContain(`id="source-${id}-${source.id}"`);
      if (source.url) expect(html).toContain(`href="${source.url}"`);
    }
  });

  it('links each function to its sources by number', () => {
    const structure = STRUCTURES.hippocampus;
    const html = renderToStaticMarkup(<StructureInfo structure={structure} />);
    const first = structure.involvedIn[0];
    for (const sourceId of first.sourceIds) {
      const number = structure.sources.findIndex((s) => s.id === sourceId) + 1;
      expect(html).toContain(`<a href="#source-hippocampus-${sourceId}">${number}</a>`);
    }
  });
});

/** Every `<button>` in a React element tree (no DOM needed), with its text and click handler. */
function findButtons(node: ReactNode): { text: string; onClick: () => void }[] {
  if (Array.isArray(node)) return node.flatMap(findButtons);
  if (!isValidElement<{ children?: ReactNode; onClick?: () => void }>(node)) return [];
  const { children, onClick } = node.props;
  if (node.type === 'button' && onClick) return [{ text: String(children), onClick }];
  return findButtons(children);
}

describe('Related structures (spec §6.3, T4.2)', () => {
  it.each(STRUCTURE_IDS)('every related structure of %s is a button that selects it', (id) => {
    const structure = STRUCTURES[id];
    const selected: string[] = [];
    const buttons = findButtons(StructureInfo({ structure, onSelect: (r) => selected.push(r) }));
    const related = structure.relatedStructures.filter(isStructureId);

    expect(buttons.map((b) => b.text)).toEqual(related.map(structureName));
    for (const button of buttons) button.onClick();
    expect(selected).toEqual(related);
  });

  it('selects the structure in the app store by default', () => {
    const buttons = findButtons(StructureInfo({ structure: STRUCTURES.hippocampus }));
    const amygdala = buttons.find((b) => b.text === structureName('amygdala'));
    amygdala?.onClick();
    expect(appStore.getState().selectedId).toBe('amygdala');
    appStore.getState().select(null);
  });
});

describe('OverviewInfo', () => {
  it('shows the overview with every claim and its evidence label', () => {
    const html = renderToStaticMarkup(<OverviewInfo overview={OVERVIEW} />);
    const text = visibleText(html);

    expect(text).toContain(OVERVIEW.name);
    expect(text).toContain(OVERVIEW.latinName);
    expect(text).toContain(withoutMarkdown(OVERVIEW.summary));
    expect(text).toContain(withoutMarkdown(OVERVIEW.unknowns));
    for (const claim of OVERVIEW.claims) expect(text).toContain(withoutMarkdown(claim.claim));
    const levels = [...html.matchAll(/data-evidence="([a-z]+)"/g)].map((m) => m[1]);
    expect(levels).toEqual(OVERVIEW.claims.map((claim) => claim.evidence));
    for (const source of OVERVIEW.sources) expect(text).toContain(source.citation);
  });
});

describe('InfoPanel', () => {
  it('shows the overview when nothing is selected', () => {
    expect(renderToStaticMarkup(<InfoPanel />)).toContain(OVERVIEW.name);
  });
});
