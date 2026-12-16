import type { z } from 'zod';
import { overviewSchema, structureSchema, type Source } from './schema.ts';

/**
 * Checks one structure content file and returns a list of readable problems (empty = fine).
 * Used by `tests/content.test.ts`, so `npm test` fails with these messages (plan §4.3).
 *
 * @param fileName e.g. `hippocampus.json`
 * @param data the parsed JSON
 * @param knownIds the structures that exist: the keys of `models/mapping.json`
 */
export function checkStructureFile(
  fileName: string,
  data: unknown,
  knownIds: readonly string[],
): string[] {
  const parsed = structureSchema.safeParse(data);
  if (!parsed.success) {
    return parsed.error.issues.map((issue) => `${fileName}: ${describeIssue(issue, data)}`);
  }

  const structure = parsed.data;
  const problems: string[] = [];
  const add = (where: string, message: string) => problems.push(`${fileName}: ${where} ${message}`);

  const expectedId = fileName.replace(/\.json$/, '');
  if (structure.id !== expectedId) {
    add('id', `is "${structure.id}", but the file name says "${expectedId}"`);
  }
  if (!knownIds.includes(structure.id)) {
    add('id', `"${structure.id}" is not a structure in models/mapping.json`);
  }

  checkSources(structure.sources, structure.involvedIn, 'involvedIn', add);

  structure.relatedStructures.forEach((id, i) => {
    if (id === structure.id) {
      add(`relatedStructures[${i}]`, 'points to the structure itself');
    } else if (!knownIds.includes(id)) {
      add(`relatedStructures[${i}]`, `points to "${id}", which is not a structure`);
    }
  });
  for (const id of duplicates(structure.relatedStructures)) {
    add('relatedStructures', `list "${id}" more than once`);
  }

  return problems;
}

/**
 * Checks the whole-brain overview file (`content/overview.json`) the same way: its shape,
 * and that every claim points to a listed source.
 */
export function checkOverviewFile(fileName: string, data: unknown): string[] {
  const parsed = overviewSchema.safeParse(data);
  if (!parsed.success) {
    return parsed.error.issues.map((issue) => `${fileName}: ${describeIssue(issue, data)}`);
  }
  const problems: string[] = [];
  const add = (where: string, message: string) => problems.push(`${fileName}: ${where} ${message}`);
  checkSources(parsed.data.sources, parsed.data.claims, 'claims', add);
  return problems;
}

/** Source ids must be unique, and every item must point only to listed sources. */
function checkSources(
  sources: readonly Source[],
  items: readonly { sourceIds: readonly string[] }[],
  itemsField: string,
  add: (where: string, message: string) => void,
) {
  const sourceIds = sources.map((s) => s.id);
  for (const id of duplicates(sourceIds)) {
    add('sources', `use the id "${id}" more than once`);
  }
  items.forEach((item, i) => {
    for (const id of item.sourceIds) {
      if (!sourceIds.includes(id)) {
        add(`${itemsField}[${i}].sourceIds`, `points to "${id}", which is not listed in sources`);
      }
    }
  });
}

/** Turns a Zod issue into a sentence like `involvedIn[0].evidence must be one of …`. */
function describeIssue(issue: z.core.$ZodIssue, data: unknown): string {
  const where = formatPath(issue.path);
  if (issue.code === 'unrecognized_keys') {
    const keys = issue.keys.map((k) => `"${k}"`).join(', ');
    return `${where || 'file'} has unknown field(s) ${keys} (check the spelling, spec §7.3)`;
  }
  if (issue.path.length > 0 && valueAt(data, issue.path) === undefined) {
    return `${where} is missing`;
  }
  if (issue.code === 'invalid_value') {
    const allowed = issue.values.map((v) => `"${String(v)}"`).join(', ');
    return `${where} is "${String(valueAt(data, issue.path))}", but must be one of ${allowed}`;
  }
  if (issue.code === 'invalid_type') {
    const article = /^[aeiou]/.test(issue.expected) ? 'an' : 'a';
    return `${where || 'file'} must be ${article} ${issue.expected}`;
  }
  return `${where} ${issue.message}`;
}

/** `['involvedIn', 0, 'evidence']` → `involvedIn[0].evidence` */
function formatPath(path: readonly PropertyKey[]): string {
  return path
    .map((part, i) => (typeof part === 'number' ? `[${part}]` : `${i ? '.' : ''}${String(part)}`))
    .join('');
}

function valueAt(data: unknown, path: readonly PropertyKey[]): unknown {
  let value = data;
  for (const part of path) {
    if (value === null || typeof value !== 'object') return undefined;
    value = (value as Record<PropertyKey, unknown>)[part];
  }
  return value;
}

function duplicates(values: readonly string[]): string[] {
  return [...new Set(values.filter((v, i) => values.indexOf(v) !== i))];
}
