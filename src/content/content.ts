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
