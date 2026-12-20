import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from '../src/App.tsx';
import { EVIDENCE_TEXT } from '../src/content/evidence.ts';
import { EVIDENCE_LEVELS } from '../src/content/schema.ts';
import { AboutContent } from '../src/ui/About.tsx';

/** The About page's text, without tags and with HTML entities as plain characters. */
function aboutText() {
  return renderToStaticMarkup(<AboutContent />)
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'");
}

describe('About page (spec §6.8)', () => {
  it('lists every evidence level with its meaning', () => {
    const text = aboutText();
    for (const level of EVIDENCE_LEVELS) {
      expect(text).toContain(EVIDENCE_TEXT[level].label);
      expect(text).toContain(EVIDENCE_TEXT[level].meaning);
    }
  });

  it('credits the 3D model with its license and says the halves are mirrored', () => {
    const html = renderToStaticMarkup(<AboutContent />);
    expect(html).toContain('Kristen Browne and Heidi Schlehlein');
    expect(html).toContain('https://doi.org/10.48539/HBM929.XKCL.339');
    expect(html).toContain('https://creativecommons.org/licenses/by/4.0/');
    expect(html).toContain('https://doi.org/10.1002/cne.24080');
    expect(html).toContain('Modified: simplified and compressed for the web');
    expect(aboutText()).toMatch(/mirror images/);
  });

  it('has the medical note and the licenses for code and content', () => {
    const text = aboutText();
    expect(text).toContain('Not medical advice');
    expect(text).toContain('Code: MIT License');
    expect(text).toMatch(/Written content.*CC BY 4\.0/);
  });

  it('opens from an About button in the header, next to a visible medical note', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toMatch(/<header class="app-header">.*>About<\/button>.*<\/header>/s);
    expect(html).toContain('For learning, not medical advice');
    // Closed until the button is pressed.
    expect(html).toMatch(/<dialog(?![^>]*\sopen)[^>]*class="about"/);
  });
});
