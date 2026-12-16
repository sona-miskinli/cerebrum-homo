import overview from '../../content/overview.json';

/**
 * Every file in `content/structures/`, keyed by file name (e.g. `hippocampus.json`).
 * Vite bundles them at build time, so adding a structure needs no code change (spec §7.3).
 * The data is not checked here: `tests/content.test.ts` checks it with `checkStructureFile`,
 * and the app parses it with `structureSchema` when it uses it.
 */
const modules = import.meta.glob<unknown>('../../content/structures/*.json', {
  eager: true,
  import: 'default',
});

export const structureFiles: Record<string, unknown> = Object.fromEntries(
  Object.entries(modules).map(([path, data]) => [path.split('/').pop()!, data]),
);

/** The whole-brain overview, unchecked like the files above (`checkOverviewFile` checks it). */
export const overviewFile: unknown = overview;
