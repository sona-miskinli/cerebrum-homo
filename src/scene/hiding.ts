import { Mesh, type Object3D } from 'three';
import type { StructureId } from '../state/structures.ts';
import { findStructure } from './meshMapping.ts';

/** The three.js layer everything is drawn and picked on by default. */
const DEFAULT_LAYER = 0;

/**
 * Hides the meshes of the given structures in the 3D view and shows all others again
 * (the hide/show buttons of the structure list, spec §6.4–6.5).
 *
 * We take a hidden mesh off every three.js *layer* instead of setting `visible = false`:
 * the camera only draws objects on its layers, and picking (hover and click) only hits
 * objects on the raycaster's layers, so one change hides the mesh from both. With `visible`
 * alone a hidden structure would still catch the mouse, because three.js picking ignores it.
 */
export function applyHidden(scene: Object3D, hiddenIds: readonly StructureId[]) {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const id = findStructure(object);
    if (id === null) return;
    if (hiddenIds.includes(id)) object.layers.disableAll();
    else object.layers.set(DEFAULT_LAYER);
  });
}
