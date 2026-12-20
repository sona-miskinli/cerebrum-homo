import { Group, Mesh, MeshStandardMaterial, Raycaster, SphereGeometry, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import mapping from '../models/mapping.json';
import {
  applyLayer,
  FADE_SECONDS,
  fadeOpacity,
  findOuterLayer,
  isOuterLayer,
  LAYER_STEPS,
  layerLook,
} from '../src/scene/layers.ts';
import { STRUCTURE_IDS } from '../src/state/structures.ts';

const mapped = mapping as Record<string, string[]>;

/** A small scene: one ball per given mesh name, all at the origin, each with its own material. */
function sceneWith(names: string[]) {
  const scene = new Group();
  for (const name of names) {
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

describe('the outer layer (spec §6.4)', () => {
  it('keeps the deep structures, cerebellum and brainstem solid', () => {
    for (const id of ['thalamus', 'hippocampus', 'amygdala', 'cerebellum', 'brainstem'] as const) {
      expect(isOuterLayer(id)).toBe(false);
    }
  });

  it('fades the four lobes and every unmapped mesh', () => {
    for (const id of [
      'frontal-lobe',
      'parietal-lobe',
      'temporal-lobe',
      'occipital-lobe',
    ] as const) {
      expect(isOuterLayer(id)).toBe(true);
    }
    expect(isOuterLayer(null)).toBe(true);
  });

  it('puts each of the 9 structures on one side or the other', () => {
    expect(STRUCTURE_IDS.filter((id) => isOuterLayer(id))).toHaveLength(4);
  });

  it('starts solid and has a step that hides the layer', () => {
    expect(LAYER_STEPS[0].opacity).toBe(1);
    expect(LAYER_STEPS.some((step) => step.opacity === 0)).toBe(true);
  });

  it('only catches the mouse while solid', () => {
    expect(layerLook(1)).toEqual({
      visible: true,
      transparent: false,
      depthWrite: true,
      pickable: true,
    });
    expect(layerLook(0.15)).toEqual({
      visible: true,
      transparent: true,
      depthWrite: false,
      pickable: false,
    });
    expect(layerLook(0)).toEqual({
      visible: false,
      transparent: true,
      depthWrite: false,
      pickable: false,
    });
  });

  it('keeps hiding its own back surfaces during the first half of a fade', () => {
    expect(layerLook(0.9)).toMatchObject({ transparent: true, depthWrite: true, pickable: false });
    expect(layerLook(0.4)).toMatchObject({ depthWrite: false });
  });
});

describe('applyLayer', () => {
  const lobe = mapped['frontal-lobe'][0];
  const white = 'Allen_white_matter_of_forebrain_L';
  const thalamus = mapped.thalamus[0];

  it('finds the lobe and unmapped meshes, not the thalamus', () => {
    const layer = findOuterLayer(sceneWith([lobe, white, thalamus]));
    expect(layer.meshes.map((mesh) => mesh.name).sort()).toEqual([lobe, white].sort());
    expect(layer.materials.size).toBe(2);
  });

  it('lets clicks reach the thalamus once the outer layer is hidden or see-through', () => {
    const scene = sceneWith([lobe, white, thalamus]);
    const layer = findOuterLayer(scene);
    expect(hits(scene)).toContain(lobe);

    for (const opacity of [0, 0.15]) {
      applyLayer(layer, opacity);
      expect(new Set(hits(scene))).toEqual(new Set([thalamus]));
    }

    applyLayer(layer, 1);
    expect(hits(scene)).toContain(lobe);
  });

  it('fades the materials without letting them hide what is behind', () => {
    const scene = sceneWith([lobe, thalamus]);
    const layer = findOuterLayer(scene);
    const [material] = layer.materials;

    applyLayer(layer, 0.15);
    expect(material).toMatchObject({
      transparent: true,
      depthWrite: false,
      opacity: 0.15,
      visible: true,
    });
    applyLayer(layer, 0);
    expect(material.visible).toBe(false);
    applyLayer(layer, 1);
    expect(material).toMatchObject({
      transparent: false,
      depthWrite: true,
      opacity: 1,
      visible: true,
    });
  });
});

describe('fadeOpacity', () => {
  it('starts at `from` and ends exactly at `to` after FADE_SECONDS', () => {
    expect(fadeOpacity(1, 0.15, 0)).toBe(1);
    expect(fadeOpacity(1, 0.15, FADE_SECONDS)).toBe(0.15);
    expect(fadeOpacity(1, 0.15, FADE_SECONDS * 2)).toBe(0.15);
  });

  it('is halfway at half time, and moves slowly at the start and end', () => {
    expect(fadeOpacity(0, 1, FADE_SECONDS / 2)).toBeCloseTo(0.5);
    const tenth = FADE_SECONDS / 10;
    const firstStep = fadeOpacity(0, 1, tenth);
    const middleStep = fadeOpacity(0, 1, FADE_SECONDS / 2 + tenth) - 0.5;
    expect(firstStep).toBeLessThan(middleStep / 2);
  });

  it('works in both directions', () => {
    expect(fadeOpacity(0.15, 1, FADE_SECONDS / 2)).toBeCloseTo(0.575);
  });
});
