import { Group, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import mapping from '../models/mapping.json';
import meshList from '../models/mesh-list.md?raw';
import { findStructure } from '../src/scene/meshMapping.ts';
import { STRUCTURE_IDS } from '../src/state/structures.ts';

const mapped = mapping as Record<string, string[]>;
const allMeshes = [...meshList.matchAll(/^\| \d+ \| `([^`]+)`/gm)].map((m) => m[1]);
const mappedMeshes = new Set(Object.values(mapped).flat());
const unmappedMeshes = allMeshes.filter((name) => !mappedMeshes.has(name));

function meshNamed(name: string) {
  const mesh = new Mesh();
  mesh.name = name;
  return mesh;
}

describe('findStructure (which structure a hovered mesh belongs to)', () => {
  it.each(STRUCTURE_IDS)('finds %s for each of its meshes', (id) => {
    expect(mapped[id].length).toBeGreaterThan(0);
    for (const name of mapped[id]) expect(findStructure(meshNamed(name))).toBe(id);
  });

  it('finds no structure for meshes left unmapped on purpose', () => {
    expect(unmappedMeshes.length).toBeGreaterThan(0);
    for (const name of unmappedMeshes) expect(findStructure(meshNamed(name))).toBeNull();
  });

  it('looks at the parent when three.js splits a mesh into parts', () => {
    const group = new Group();
    group.name = mapped.hippocampus[0];
    const part = new Mesh();
    group.add(part);
    expect(findStructure(part)).toBe('hippocampus');
  });

  it('finds nothing for no object', () => {
    expect(findStructure(null)).toBeNull();
  });
});
