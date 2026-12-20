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
 * Structures whose English name, Latin name or other names contain the search text (spec §6.5),
 * in the list's order. Case, accents and extra spaces don't matter; an empty search finds all.
 */
export function searchStructures(query: string): StructureId[] {
  const needle = normalize(query);
  if (needle === '') return [...STRUCTURE_IDS];
  return STRUCTURE_IDS.filter((id) => {
    const { name, latinName, altNames = [] } = STRUCTURES[id];
    return [name, latinName, ...altNames].some((text) => normalize(text).includes(needle));
  });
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
