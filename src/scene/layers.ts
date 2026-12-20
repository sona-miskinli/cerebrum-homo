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
 * Below this opacity the outer layer stops hiding its own back surfaces. Above it, during
 * the first half of a fade, the front of the brain still covers the far side; otherwise the
 * far side would suddenly show through the moment the fade starts.
 */
export const SEE_OWN_BACK_BELOW = 0.5;

/**
 * How the outer layer is drawn at a given opacity. It only catches the mouse while solid:
 * once you can see through it, hover and clicks go to the structures behind it.
 * `depthWrite` decides whether its front surfaces hide its back surfaces.
 */
export function layerLook(opacity: number) {
  return {
    visible: opacity > 0,
    transparent: opacity < 1,
    depthWrite: opacity >= SEE_OWN_BACK_BELOW,
    pickable: opacity >= 1,
  };
}

/**
 * How long the outer brain takes to fade when a structure is selected, in seconds. About as
 * long as the camera's glide to the structure, so both move together.
 */
export const FADE_SECONDS = 0.5;

/**
 * The outer brain's opacity `elapsed` seconds into a fade from `from` to `to`. It starts
 * slowly, speeds up and slows down again at the end (an "ease in-out" curve), so it never
 * starts or stops with a jolt.
 */
export function fadeOpacity(from: number, to: number, elapsed: number): number {
  const t = Math.min(1, Math.max(0, elapsed / FADE_SECONDS));
  const eased = t * t * (3 - 2 * t);
  return t === 1 ? to : from + (to - from) * eased;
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
 * Fades or hides the outer layer. Once mostly faded, the materials stop writing depth, so the
 * faded meshes never hide each other or the structures behind them; they only tint them.
 * Hidden or see-through meshes are also left out of picking: three.js picking ignores
 * `visible`, so without this a hidden cortex would still catch hover and clicks.
 */
export function applyLayer({ meshes, materials }: OuterLayer, opacity: number) {
  const look = layerLook(opacity);
  for (const material of materials) {
    if (material.transparent !== look.transparent) material.needsUpdate = true;
    material.transparent = look.transparent;
    material.depthWrite = look.depthWrite;
    material.opacity = opacity;
    material.visible = look.visible;
  }
  for (const mesh of meshes) mesh.raycast = look.pickable ? pick : pickNothing;
}
