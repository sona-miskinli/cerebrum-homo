import { STRUCTURE_IDS, type StructureId } from '../state/structures.ts';
import { overviewFile, structureFiles } from './files.ts';
import { overviewSchema, structureSchema, type Overview, type Structure } from './schema.ts';

/**
 * The checked content the app shows: one entry per structure, plus the whole-brain overview.
 * `tests/content.test.ts` makes sure every file passes its checks, so parsing here never
 * fails in a tested build; if it ever did, the error names the broken file.
 */
export const STRUCTURES = Object.fromEntries(
  STRUCTURE_IDS.map((id) => {
    const data = structureFiles[`${id}.json`];
    if (data === undefined) throw new Error(`content/structures/${id}.json is missing`);
    return [id, structureSchema.parse(data)];
  }),
) as Record<StructureId, Structure>;

export const OVERVIEW: Overview = overviewSchema.parse(overviewFile);

/** English display name of a structure, e.g. "Frontal lobe" (used by hover labels and links). */
export function structureName(id: StructureId): string {
  return STRUCTURES[id].name;
}

/** Lower case, without accents and with single spaces, so "  Amygdala" and "amygdala" compare equal. */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * The fewest typing mistakes that turn `needle` into some part of `text`: a wrong, missing or
 * extra letter, or two neighbouring letters swapped, each count as one. 0 means `text`
 * contains `needle` exactly. (Edit distance to the best-matching substring.)
 */
export function typoDistance(needle: string, text: string): number {
  // rows[i][j]: mistakes to match the first i letters of needle, ending at letter j of text.
  // Row 0 is all zeros, because the match may start anywhere in text.
  const rows: number[][] = [Array.from({ length: text.length + 1 }, () => 0)];
  for (let i = 1; i <= needle.length; i++) {
    const row = [i];
    for (let j = 1; j <= text.length; j++) {
      const same = needle[i - 1] === text[j - 1] ? 0 : 1;
      let best = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + same);
      const swapped =
        i > 1 && j > 1 && needle[i - 1] === text[j - 2] && needle[i - 2] === text[j - 1];
      if (swapped) best = Math.min(best, rows[i - 2][j - 2] + 1);
      row.push(best);
    }
    rows.push(row);
  }
  return Math.min(...rows[needle.length]);
}

/** How many typing mistakes a search may contain: none for very short searches. */
function allowedMistakes(needle: string): number {
  if (needle.length < 5) return 0;
  return needle.length < 8 ? 1 : 2;
}

/**
 * A normalized text spelled "by sound", so spellings that sound alike become equal:
 * "th" → t, "ph" → f, h → g (Latin h is often written g when taken from Russian and some
 * other languages: "gippokamp"), k → c, y → i, and double letters become single.
 * "gipokampus" and "hippocampus" both become "gipocampus".
 */
export function soundAlike(text: string): string {
  return text
    .replace(/th/g, 't')
    .replace(/ph/g, 'f')
    .replace(/h/g, 'g')
    .replace(/k/g, 'c')
    .replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1');
}

/** The structures a search found, in the list's order. */
export interface SearchResult {
  ids: StructureId[];
  /** True when nothing matched exactly and these are close matches, allowing for typos. */
  close: boolean;
}

/**
 * Structures whose English name, Latin name or other names contain the search text (spec §6.5),
 * in the list's order. Case, accents and extra spaces don't matter; an empty search finds all.
 * When nothing contains it exactly, the search looks for close matches: it allows for a few
 * typing mistakes ("amigdala", "talamus") and for spellings that sound alike ("gipokampus"),
 * and returns the structures that need the fewest corrections.
 */
export function searchStructures(query: string): SearchResult {
  const needle = normalize(query);
  if (needle === '') return { ids: [...STRUCTURE_IDS], close: false };

  const names = (id: StructureId) => {
    const { name, latinName, altNames = [] } = STRUCTURES[id];
    return [name, latinName, ...altNames].map(normalize);
  };
  const exact = STRUCTURE_IDS.filter((id) => names(id).some((text) => text.includes(needle)));
  // Under 4 letters, a guess would be too wild.
  if (exact.length > 0 || needle.length < 4) return { ids: exact, close: false };

  // Mistakes needed to turn the search into the best-matching name, written normally or by
  // sound. A sound-alike match may need at most one more correction: with more, "cerebrum"
  // (a different part of the brain) would pass for "cerebellum".
  const soundNeedle = soundAlike(needle);
  const byMistakes = (text: string) => typoDistance(needle, text);
  const bySound = (text: string) => {
    const distance = typoDistance(soundNeedle, soundAlike(text));
    return distance <= 1 ? distance : Infinity;
  };
  const distances = STRUCTURE_IDS.map((id) => {
    const each = names(id).map((text) => Math.min(byMistakes(text), bySound(text)));
    return { id, distance: Math.min(...each) };
  });
  const best = Math.min(...distances.map((d) => d.distance));
  if (best > allowedMistakes(needle)) return { ids: [], close: false };
  return { ids: distances.filter((d) => d.distance === best).map((d) => d.id), close: true };
}

/** One group of the structure list, e.g. "Lobes" with the four lobes. */
export interface StructureGroup {
  name: string;
  ids: StructureId[];
}

/**
 * Structures grouped by the `group` field of their content files, for the structure list
 * (spec §6.5). Groups and the structures in them keep the order of spec §7.1: Lobes,
 * Hindbrain, Deep structures. Pass `ids` to group only some of them (e.g. search results).
 */
export function groupStructures(ids: readonly StructureId[] = STRUCTURE_IDS): StructureGroup[] {
  const groups: StructureGroup[] = [];
  for (const id of ids) {
    const name = STRUCTURES[id].group;
    const group = groups.find((g) => g.name === name);
    if (group) group.ids.push(id);
    else groups.push({ name, ids: [id] });
  }
  return groups;
}
