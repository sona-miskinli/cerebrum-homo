import { Mesh, type Material, type Object3D } from 'three';
import { SEE_THROUGH_OPACITY } from '../state/store.ts';
import { DEEP_STRUCTURE_IDS, type StructureId } from '../state/structures.ts';
import { findStructure } from './meshMapping.ts';

/**
 * Structures that stay solid when the outer layer fades (spec §6.4): the three deep
 * structures, plus the cerebellum and brainstem so the visitor keeps their bearings.
 * Everything else is the "outer layer": the four lobes and every unmapped forebrain mesh
 * (insula, limbic gyri, white matter, basal ganglia, ventricles…). Fading only the lobes is
 * not enough: the white matter and basal ganglia would still cover the deep structures.
 */
export const ALWAYS_SOLID: readonly StructureId[] = [
  'cerebellum',
  'brainstem',
  ...DEEP_STRUCTURE_IDS,
];

/** Whether a mesh of this structure (null = unmapped) belongs to the fading outer layer. */
export function isOuterLayer(id: StructureId | null): boolean {
  return id === null || !ALWAYS_SOLID.includes(id);
}

/** The steps of the layer control: the value of `cortexOpacity` for each. */
export const LAYER_STEPS = [
  { label: 'Solid', opacity: 1 },
  { label: 'See-through', opacity: SEE_THROUGH_OPACITY },
  { label: 'Hidden', opacity: 0 },
] as const;

/**
 * How the outer layer is drawn at a given opacity. It only catches the mouse while solid:
 * once you can see through it, hover and clicks go to the structures behind it.
 */
export function layerLook(opacity: number) {
  return {
    visible: opacity > 0,
    transparent: opacity < 1,
    pickable: opacity >= 1,
  };
}

/** How long the outer brain takes to fade all the way from solid to hidden, in seconds. */
export const FADE_SECONDS = 0.6;

/**
 * One animation frame of a fade: moves the shown opacity toward the target at an even speed,
 * landing exactly on the target. `delta` is the time since the last frame, in seconds.
 */
export function fadeStep(shown: number, target: number, delta: number): number {
  const step = delta / FADE_SECONDS;
  if (Math.abs(target - shown) <= step) return target;
  return shown + Math.sign(target - shown) * step;
}

/** Normal three.js picking, and a version that never hits anything. */
const pick = Mesh.prototype.raycast;
const pickNothing: Mesh['raycast'] = () => {};

/** The outer-layer meshes and their materials, found once per loaded model. */
export interface OuterLayer {
  meshes: Mesh[];
  materials: Set<Material>;
}

export function findOuterLayer(scene: Object3D): OuterLayer {
  const meshes: Mesh[] = [];
  const materials = new Set<Material>();
  scene.traverse((object) => {
    if (!(object instanceof Mesh) || !isOuterLayer(findStructure(object))) return;
    meshes.push(object);
    for (const material of [object.material].flat()) materials.add(material);
  });
  return { meshes, materials };
}

/**
 * Fades or hides the outer layer. Transparent materials don't write depth, so the faded
 * meshes never hide each other or the structures behind them; they only tint them.
 * Hidden or see-through meshes are also left out of picking: three.js picking ignores
 * `visible`, so without this a hidden cortex would still catch hover and clicks.
 */
export function applyLayer({ meshes, materials }: OuterLayer, opacity: number) {
  const look = layerLook(opacity);
  for (const material of materials) {
    if (material.transparent !== look.transparent) material.needsUpdate = true;
    material.transparent = look.transparent;
    material.depthWrite = !look.transparent;
    material.opacity = opacity;
    material.visible = look.visible;
  }
  for (const mesh of meshes) mesh.raycast = look.pickable ? pick : pickNothing;
}
