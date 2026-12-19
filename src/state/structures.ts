/**
 * The 9 clickable structures of v1 (spec §7.1), in the order the spec lists them.
 * The ids are the keys of `models/mapping.json`; `tests/store.test.ts` checks that both match.
 */
export const STRUCTURE_IDS = [
  'frontal-lobe',
  'parietal-lobe',
  'temporal-lobe',
  'occipital-lobe',
  'cerebellum',
  'brainstem',
  'thalamus',
  'hippocampus',
  'amygdala',
] as const;

export type StructureId = (typeof STRUCTURE_IDS)[number];

export function isStructureId(value: unknown): value is StructureId {
  return typeof value === 'string' && (STRUCTURE_IDS as readonly string[]).includes(value);
}
