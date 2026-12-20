import { Center, useGLTF } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { appStore, useAppStore } from '../state/store.ts';
import { STRUCTURE_IDS, type StructureId } from '../state/structures.ts';
import { applyHidden } from './hiding.ts';
import { highlight } from './highlight.ts';
import { applyLayer, fadeOpacity, findOuterLayer } from './layers.ts';
import { findStructure } from './meshMapping.ts';

/** Where the optimized model is served from. BASE_URL is "/" locally and "/cerebrum-homo/" on GitHub Pages. */
export const BRAIN_MODEL_URL = `${import.meta.env.BASE_URL}models/brain.glb`;

/** The color of the brain tissue. */
const BASE_COLOR = '#d9b8ad';

/**
 * How far the pointer may move (in pixels) between press and release and still count as a
 * click. Further than that, it was a drag to turn the brain, not a click on a structure.
 */
const CLICK_TOLERANCE = 4;

/**
 * Gives every mesh a material: the meshes of one structure share one material, so the whole
 * structure can be lit up by changing a single material. Unmapped meshes share a plain one.
 */
function assignMaterials(scene: Object3D) {
  // Done once per loaded model. React may run this more than once (Strict Mode does in
  // development) and keep only one result, so a second run must return the same materials.
  const done = materialsByScene.get(scene);
  if (done) return done;

  const plain = new MeshStandardMaterial({ color: BASE_COLOR, roughness: 0.7 });
  const byStructure = new Map<StructureId, MeshStandardMaterial>(
    STRUCTURE_IDS.map((id) => [id, plain.clone()]),
  );
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const id = findStructure(object);
    object.material = id ? byStructure.get(id) : plain;
  });
  materialsByScene.set(scene, byStructure);
  return byStructure;
}

const materialsByScene = new WeakMap<Object3D, Map<StructureId, MeshStandardMaterial>>();

/** Hover: the nearest mesh under the mouse decides which structure is hovered (spec §6.2). */
function onPointerMove(event: ThreeEvent<PointerEvent>) {
  // R3F hands the event to every mesh under the mouse, nearest first. We only want the
  // nearest one: an unmapped mesh in front must not light up a structure behind it.
  event.stopPropagation();
  // Touch screens have no hover; a tap selects instead (onClick).
  if (event.pointerType === 'touch') return;
  const id = findStructure(event.object);
  if (appStore.getState().hoveredId !== id) appStore.getState().setHovered(id);
}

/**
 * Click (or tap): select the structure under the pointer (spec §6.3). Clicks on unmapped
 * meshes do nothing, like hover. Clicks on empty space are handled by the canvas
 * (onPointerMissed in BrainViewer), which clears the selection.
 */
function onClick(event: ThreeEvent<MouseEvent>) {
  // As with hover, only the nearest mesh counts.
  event.stopPropagation();
  if (event.delta > CLICK_TOLERANCE) return;
  const id = findStructure(event.object);
  if (id) appStore.getState().select(id);
}

/** The mouse left a mesh. If it moved onto another one, onPointerMove sets that right after. */
function onPointerOut() {
  if (appStore.getState().hoveredId !== null) appStore.getState().setHovered(null);
}

/**
 * The brain model. The file is Meshopt-compressed, so useGLTF needs its Meshopt decoder
 * (on by default, bundled with the app). Draco is off: the file doesn't use it, and turning
 * it off stops the loader from ever fetching the Draco decoder from a CDN.
 */
export function BrainModel() {
  const { scene } = useGLTF(BRAIN_MODEL_URL, false);
  const materials = useMemo(() => assignMaterials(scene), [scene]);
  // Found after assignMaterials, so it collects the materials the meshes really use.
  const outerLayer = useMemo(() => (materials ? findOuterLayer(scene) : null), [materials, scene]);
  const hoveredId = useAppStore((s) => s.hoveredId);
  const selectedId = useAppStore((s) => s.selectedId);
  const cortexOpacity = useAppStore((s) => s.cortexOpacity);
  const hiddenIds = useAppStore((s) => s.hiddenIds);

  // The canvas only draws when asked (frameloop="demand" in BrainViewer), so every change
  // to the materials asks for a new frame with invalidate().
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    highlight(materials, hoveredId, selectedId);
    invalidate();
  }, [materials, hoveredId, selectedId, invalidate]);

  // Structures hidden from the structure list are neither drawn nor picked.
  useEffect(() => {
    applyHidden(scene, hiddenIds);
    invalidate();
  }, [scene, hiddenIds, invalidate]);

  // When `cortexOpacity` changes, the outer brain either switches at once (layer control) or
  // fades gradually while the camera glides (selecting a structure; `cortexFade` says which).
  // A fade runs frame by frame, asking for the next frame until it is done.
  const fade = useRef({ shown: NaN, from: NaN, to: NaN, elapsed: 0 });
  useEffect(() => invalidate(), [cortexOpacity, invalidate]);
  useFrame((_, delta) => {
    if (!outerLayer) return;
    const current = fade.current;
    if (current.to !== cortexOpacity) {
      // A new target. The first one (on load) and layer-control changes are shown at once.
      const smooth = appStore.getState().cortexFade && !Number.isNaN(current.shown);
      fade.current = smooth
        ? { shown: current.shown, from: current.shown, to: cortexOpacity, elapsed: 0 }
        : { shown: cortexOpacity, from: cortexOpacity, to: cortexOpacity, elapsed: 0 };
      if (!smooth) applyLayer(outerLayer, cortexOpacity);
    }
    const next = fade.current;
    if (next.shown === next.to) return;
    // A long pause between frames (e.g. a background tab) shouldn't skip the fade.
    next.elapsed += Math.min(delta, 0.1);
    next.shown = fadeOpacity(next.from, next.to, next.elapsed);
    applyLayer(outerLayer, next.shown);
    invalidate();
  });

  // The model sits where the brain is in the Visible Human body (about 0.82 m above the
  // origin). <Center> moves it so the middle of the brain is at the origin, where the camera looks.
  return (
    <Center>
      <primitive
        object={scene}
        onPointerMove={onPointerMove}
        onPointerOut={onPointerOut}
        onClick={onClick}
      />
    </Center>
  );
}

// Start downloading the model as soon as this file is imported, before the canvas is ready.
useGLTF.preload(BRAIN_MODEL_URL, false);
