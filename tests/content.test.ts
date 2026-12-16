import { describe, expect, it } from 'vitest';
import mapping from '../models/mapping.json';
import { checkOverviewFile, checkStructureFile } from '../src/content/check.ts';
import { overviewFile, structureFiles } from '../src/content/files.ts';

const knownIds = Object.keys(mapping);

describe('content/overview.json', () => {
  it('follows the content rules', () => {
    expect(checkOverviewFile('overview.json', overviewFile)).toEqual([]);
  });
});

describe('checkOverviewFile', () => {
  const valid = () => ({
    name: 'The human brain',
    latinName: 'Encephalon',
    summary: 'Text.',
    claims: [{ claim: 'Text.', evidence: 'myth', sourceIds: ['book-2020'] }],
    unknowns: 'Text.',
    sources: [{ id: 'book-2020', citation: 'Author A (2020). Book. Publisher.' }],
  });

  it('accepts a valid file', () => {
    expect(checkOverviewFile('overview.json', valid())).toEqual([]);
  });

  it('reports structure-only fields, missing fields and unlisted sources', () => {
    expect(checkOverviewFile('overview.json', { ...valid(), group: 'Lobes' })).toEqual([
      'overview.json: file has unknown field(s) "group" (check the spelling, spec §7.3)',
    ]);
    const noUnknowns: Partial<ReturnType<typeof valid>> = valid();
    delete noUnknowns.unknowns;
    expect(checkOverviewFile('overview.json', noUnknowns)).toEqual([
      'overview.json: unknowns is missing',
    ]);
    const file = valid();
    file.claims[0].sourceIds = ['paper-2021'];
    expect(checkOverviewFile('overview.json', file)).toEqual([
      'overview.json: claims[0].sourceIds points to "paper-2021", which is not listed in sources',
    ]);
  });
});

describe('content/structures', () => {
  it('has at least one file', () => {
    expect(Object.keys(structureFiles).length).toBeGreaterThan(0);
  });

  // The real check: every content file must pass. On failure the list shows what is wrong.
  it.each(Object.entries(structureFiles))('%s follows the content rules', (fileName, data) => {
    expect(checkStructureFile(fileName, data, knownIds)).toEqual([]);
  });
});

/** A small file that passes every check, changed by each test below to break one rule. */
function validFile() {
  return {
    id: 'amygdala',
    name: 'Amygdala',
    latinName: 'Corpus amygdaloideum',
    group: 'Deep structures',
    summary: 'Text.',
    involvedIn: [{ function: 'Text.', evidence: 'debated', sourceIds: ['book-2020'] }],
    relatedStructures: ['hippocampus'],
    unknowns: 'Text.',
    sources: [{ id: 'book-2020', citation: 'Author A (2020). Book. Publisher.' }],
  } as Record<string, unknown> & { involvedIn: Record<string, unknown>[] } & {
    sources: Record<string, unknown>[];
  };
}

function problems(
  change: (file: ReturnType<typeof validFile>) => void,
  fileName = 'amygdala.json',
) {
  const file = validFile();
  change(file);
  return checkStructureFile(fileName, file, knownIds);
}

describe('checkStructureFile', () => {
  it('accepts a valid file, with or without optional fields', () => {
    expect(problems(() => {})).toEqual([]);
    expect(
      problems((f) => {
        f.altNames = ['Amygdaloid body'];
        f.sources[0].url = 'https://doi.org/10.1000/example';
      }),
    ).toEqual([]);
  });

  it('reports a missing field', () => {
    expect(problems((f) => delete f.unknowns)).toEqual(['amygdala.json: unknowns is missing']);
  });

  it('reports a wrong type', () => {
    expect(problems((f) => (f.relatedStructures = 'hippocampus'))).toEqual([
      'amygdala.json: relatedStructures must be an array',
    ]);
  });

  it('reports empty text', () => {
    expect(problems((f) => (f.summary = '  '))).toEqual([
      'amygdala.json: summary must not be empty',
    ]);
  });

  it('reports an evidence value that is not one of the four', () => {
    expect(problems((f) => (f.involvedIn[0].evidence = 'proven'))).toEqual([
      'amygdala.json: involvedIn[0].evidence is "proven", but must be one of "established", "debated", "weak", "myth"',
    ]);
  });

  it('reports a claim without sources', () => {
    expect(problems((f) => (f.involvedIn[0].sourceIds = []))).toEqual([
      'amygdala.json: involvedIn[0].sourceIds must list at least one source',
    ]);
    expect(problems((f) => delete f.involvedIn[0].sourceIds)).toEqual([
      'amygdala.json: involvedIn[0].sourceIds is missing',
    ]);
  });

  it('reports a claim that points to a source that is not listed', () => {
    expect(problems((f) => (f.involvedIn[0].sourceIds = ['book-2020', 'paper-2021']))).toEqual([
      'amygdala.json: involvedIn[0].sourceIds points to "paper-2021", which is not listed in sources',
    ]);
  });

  it('reports a source id used twice', () => {
    expect(problems((f) => f.sources.push({ id: 'book-2020', citation: 'Other.' }))).toEqual([
      'amygdala.json: sources use the id "book-2020" more than once',
    ]);
  });

  it('reports a source link that is not a web link', () => {
    expect(problems((f) => (f.sources[0].url = 'not a link'))).toEqual([
      'amygdala.json: sources[0].url must be a full http(s) link',
    ]);
  });

  it('reports related structures that do not exist, point to itself or repeat', () => {
    expect(problems((f) => (f.relatedStructures = ['hipocampus']))).toEqual([
      'amygdala.json: relatedStructures[0] points to "hipocampus", which is not a structure',
    ]);
    expect(problems((f) => (f.relatedStructures = ['amygdala']))).toEqual([
      'amygdala.json: relatedStructures[0] points to the structure itself',
    ]);
    expect(problems((f) => (f.relatedStructures = ['thalamus', 'thalamus']))).toEqual([
      'amygdala.json: relatedStructures list "thalamus" more than once',
    ]);
  });

  it('reports an id that does not match the file name or the mapping', () => {
    expect(problems(() => {}, 'thalamus.json')).toEqual([
      'thalamus.json: id is "amygdala", but the file name says "thalamus"',
    ]);
    expect(problems((f) => (f.id = 'pituitary-gland'), 'pituitary-gland.json')).toEqual([
      'pituitary-gland.json: id "pituitary-gland" is not a structure in models/mapping.json',
    ]);
  });

  it('reports unknown fields, such as a misspelled name or the old meshIds', () => {
    expect(problems((f) => (f.meshIds = ['Allen_amygdaloid_complex_L']))).toEqual([
      'amygdala.json: file has unknown field(s) "meshIds" (check the spelling, spec §7.3)',
    ]);
    // A misspelled field name: the real field is then missing, and the typo is unknown.
    const typo = problems((f) => {
      f.involvedIn[0].evidance = f.involvedIn[0].evidence;
      delete f.involvedIn[0].evidence;
    });
    expect(typo).toHaveLength(2);
    expect(typo).toContain('amygdala.json: involvedIn[0].evidence is missing');
    expect(typo).toContain(
      'amygdala.json: involvedIn[0] has unknown field(s) "evidance" (check the spelling, spec §7.3)',
    );
  });
});
