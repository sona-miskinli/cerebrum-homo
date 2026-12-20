import {
  Camera,
  Group,
  Mesh,
  MeshStandardMaterial,
  Raycaster,
  SphereGeometry,
  Vector3,
} from 'three';
import { describe, expect, it } from 'vitest';
import mapping from '../models/mapping.json';
import { applyHidden } from '../src/scene/hiding.ts';
import { STRUCTURE_IDS } from '../src/state/structures.ts';

const mapped = mapping as Record<string, string[]>;

/** One ball per structure (named after its first mapped mesh) plus an unmapped one, all at the origin. */
function brain() {
  const scene = new Group();
  for (const name of [...STRUCTURE_IDS.map((id) => mapped[id]![0]!), 'unmapped_mesh']) {
    const mesh = new Mesh(new SphereGeometry(1), new MeshStandardMaterial());
    mesh.name = name;
    scene.add(mesh);
  }
  scene.updateMatrixWorld();
  return scene;
}

/** Names of the meshes a ray through the origin hits. */
function hits(scene: Group) {
  const raycaster = new Raycaster(new Vector3(0, 0, 5), new Vector3(0, 0, -1));
  return raycaster.intersectObject(scene, true).map((hit) => hit.object.name);
}

/** Names of the meshes a camera would draw. */
function drawn(scene: Group) {
  const camera = new Camera();
  return scene.children.filter((mesh) => mesh.layers.test(camera.layers)).map((m) => m.name);
}

describe('hiding structures (spec §6.4–6.5)', () => {
  const amygdalaMesh = mapped.amygdala![0]!;

  it('neither draws nor picks a hidden structure', () => {
    const scene = brain();
    applyHidden(scene, ['amygdala']);
    expect(drawn(scene)).not.toContain(amygdalaMesh);
    expect(hits(scene)).not.toContain(amygdalaMesh);
    expect(drawn(scene)).toHaveLength(STRUCTURE_IDS.length);
    expect(new Set(hits(scene)).size).toBe(STRUCTURE_IDS.length);
  });

  it('draws and picks it again once shown', () => {
    const scene = brain();
    applyHidden(scene, ['amygdala']);
    applyHidden(scene, []);
    expect(drawn(scene)).toContain(amygdalaMesh);
    expect(hits(scene)).toContain(amygdalaMesh);
  });

  it('never hides unmapped meshes', () => {
    const scene = brain();
    applyHidden(scene, [...STRUCTURE_IDS]);
    expect(drawn(scene)).toEqual(['unmapped_mesh']);
  });
});
