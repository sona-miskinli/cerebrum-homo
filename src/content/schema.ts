import { z } from 'zod';

/**
 * The shape of a structure content file (spec §7.3, plan §4). Zod checks that a file has
 * every field with the right type; `check.ts` adds the checks that need more than one field.
 * Which 3D meshes belong to a structure is not stored here but in `models/mapping.json`.
 */

/** Evidence levels (spec §7.2). */
export const EVIDENCE_LEVELS = ['established', 'debated', 'weak', 'myth'] as const;

export const evidenceSchema = z.enum(EVIDENCE_LEVELS);

/** Lowercase words joined by hyphens, e.g. `frontal-lobe` or `purves-2018`. */
const idSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be lowercase words joined by hyphens, e.g. "ding-2016"');

const text = z.string().trim().min(1, 'must not be empty');

export const sourceSchema = z.strictObject({
  id: idSchema,
  /** The full reference: authors, year, title, journal or publisher. */
  citation: text,
  /** Optional: only a real, checkable link (DOI, free online edition, publisher page). */
  url: z.url({ protocol: /^https?$/, error: 'must be a full http(s) link' }).optional(),
});

export const involvedInSchema = z.strictObject({
  function: text,
  evidence: evidenceSchema,
  sourceIds: z.array(idSchema).min(1, 'must list at least one source'),
});

export const structureSchema = z.strictObject({
  id: idSchema,
  name: text,
  latinName: text,
  altNames: z.array(text).optional(),
  group: text,
  summary: text,
  involvedIn: z.array(involvedInSchema).min(1, 'must list at least one function'),
  relatedStructures: z.array(idSchema),
  unknowns: text,
  sources: z.array(sourceSchema).min(1, 'must list at least one source'),
});

/** A statement about the brain as a whole, e.g. a well-known fact or a popular myth. */
export const claimSchema = z.strictObject({
  claim: text,
  evidence: evidenceSchema,
  sourceIds: z.array(idSchema).min(1, 'must list at least one source'),
});

/**
 * The whole-brain overview (`content/overview.json`), shown when nothing is selected
 * (spec §7.1). Like a structure, but without `id`, `group` and `relatedStructures`, and
 * with `claims` instead of `involvedIn`, since the whole brain is involved in everything.
 */
export const overviewSchema = z.strictObject({
  name: text,
  latinName: text,
  summary: text,
  claims: z.array(claimSchema).min(1, 'must list at least one claim'),
  unknowns: text,
  sources: z.array(sourceSchema).min(1, 'must list at least one source'),
});

export type Evidence = z.infer<typeof evidenceSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type InvolvedIn = z.infer<typeof involvedInSchema>;
export type Structure = z.infer<typeof structureSchema>;
export type Claim = z.infer<typeof claimSchema>;
export type Overview = z.infer<typeof overviewSchema>;
