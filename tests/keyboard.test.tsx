import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { OVERVIEW, STRUCTURES } from '../src/content/content.ts';
import { cameraKeyMove, KEY_ROTATE_STEP, KEY_ZOOM_STEP } from '../src/scene/cameraKeys.ts';
import { appStore } from '../src/state/store.ts';
import { InfoPanel, StructureInfo } from '../src/ui/InfoPanel.tsx';
import {
  escapeGoesBack,
  INFO_TITLE_ID,
  selectAndFocusInfo,
  takeFocusRequest,
} from '../src/ui/infoFocus.ts';

/** A stand-in for a DOM element that sits inside the elements matching `inside`. */
function target(inside: string[]) {
  return {
    closest: (selector: string) =>
      selector.split(',').some((part) => inside.includes(part.trim())) ? {} : null,
  };
}

afterEach(() => {
  appStore.getState().select(null);
  takeFocusRequest();
});

describe('cameraKeyMove (keyboard control of the 3D view)', () => {
  it('turns the brain with the arrow keys', () => {
    expect(cameraKeyMove('ArrowLeft')).toEqual({
      kind: 'rotate',
      azimuth: KEY_ROTATE_STEP,
      polar: 0,
    });
    expect(cameraKeyMove('ArrowRight')).toEqual({
      kind: 'rotate',
      azimuth: -KEY_ROTATE_STEP,
      polar: 0,
    });
    expect(cameraKeyMove('ArrowUp')).toEqual({
      kind: 'rotate',
      azimuth: 0,
      polar: KEY_ROTATE_STEP,
    });
    expect(cameraKeyMove('ArrowDown')).toEqual({
      kind: 'rotate',
      azimuth: 0,
      polar: -KEY_ROTATE_STEP,
    });
  });

  it('zooms with + and −, with or without Shift', () => {
    for (const key of ['+', '=']) {
      expect(cameraKeyMove(key)).toEqual({ kind: 'dolly', distance: KEY_ZOOM_STEP });
    }
    for (const key of ['-', '_']) {
      expect(cameraKeyMove(key)).toEqual({ kind: 'dolly', distance: -KEY_ZOOM_STEP });
    }
  });

  it('leaves Tab, Enter, Escape and letters alone', () => {
    for (const key of ['Tab', 'Enter', 'Escape', ' ', 'a']) {
      expect(cameraKeyMove(key)).toBeNull();
    }
  });
});

describe('escapeGoesBack (Escape closes the structure info)', () => {
  it('goes back to the whole brain from the list, the info panel or the 3D view', () => {
    expect(escapeGoesBack(target([]), 'thalamus')).toBe(true);
    expect(escapeGoesBack(null, 'thalamus')).toBe(true);
  });

  it('does nothing when the whole brain is already shown', () => {
    expect(escapeGoesBack(target([]), null)).toBe(false);
  });

  it('leaves Escape to the search box, the About page and the hints', () => {
    for (const place of ['input', 'dialog', '.viewer-hint']) {
      expect(escapeGoesBack(target([place]), 'thalamus')).toBe(false);
    }
  });
});

describe('selectAndFocusInfo (focus follows buttons that disappear)', () => {
  it('selects the structure and asks the info panel to focus its heading once', () => {
    selectAndFocusInfo('amygdala');
    expect(appStore.getState().selectedId).toBe('amygdala');
    expect(takeFocusRequest()).toBe(true);
    expect(takeFocusRequest()).toBe(false);
  });

  it('also works for going back to the whole brain', () => {
    appStore.getState().select('thalamus');
    selectAndFocusInfo(null);
    expect(appStore.getState().selectedId).toBeNull();
    expect(takeFocusRequest()).toBe(true);
  });

  it('a normal selection (list, 3D view) does not move focus', () => {
    appStore.getState().select('hippocampus');
    expect(takeFocusRequest()).toBe(false);
  });

  it('the info heading can take focus but is not a Tab stop', () => {
    const overview = renderToStaticMarkup(<InfoPanel />);
    expect(overview).toContain(`<h2 id="${INFO_TITLE_ID}" tabindex="-1">${OVERVIEW.name}</h2>`);
    const structure = renderToStaticMarkup(<StructureInfo structure={STRUCTURES.cerebellum} />);
    expect(structure).toContain(
      `<h2 id="${INFO_TITLE_ID}" tabindex="-1">${STRUCTURES.cerebellum.name}</h2>`,
    );
  });
});
