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

/**
 * The structures that sit deep inside the forebrain, hidden behind the outer brain while it
 * is solid. Selecting one fades the outer brain to see-through (spec §6.4).
 */
export const DEEP_STRUCTURE_IDS: readonly StructureId[] = ['thalamus', 'hippocampus', 'amygdala'];

/**
 * The four lobes: the clickable part of the outer brain. Selecting one brings a see-through
 * or hidden outer brain back to solid, because a faded lobe is hard to see (spec §6.4).
 */
export const LOBE_IDS: readonly StructureId[] = [
  'frontal-lobe',
  'parietal-lobe',
  'temporal-lobe',
  'occipital-lobe',
];
