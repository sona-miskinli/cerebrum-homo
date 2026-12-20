import { MathUtils } from 'three';

/** How far one arrow-key press turns the brain. */
export const KEY_ROTATE_STEP = MathUtils.degToRad(15);

/** How far one + or − press moves the camera, in meters (the brain is about 0.17 m long). */
export const KEY_ZOOM_STEP = 0.04;

/**
 * One keyboard move of the camera: `rotate` turns around the brain (radians, sideways and up
 * or down, as camera-controls' `rotate`), `dolly` moves closer (positive) or further away.
 */
export type CameraKeyMove =
  { kind: 'rotate'; azimuth: number; polar: number } | { kind: 'dolly'; distance: number };

/**
 * What a key pressed while the 3D view has keyboard focus does: arrow keys turn the brain,
 * + and − zoom (with or without Shift, and on the number pad). Other keys do nothing, so Tab,
 * Enter and Escape keep their usual jobs.
 */
export function cameraKeyMove(key: string): CameraKeyMove | null {
  switch (key) {
    case 'ArrowLeft':
      return { kind: 'rotate', azimuth: KEY_ROTATE_STEP, polar: 0 };
    case 'ArrowRight':
      return { kind: 'rotate', azimuth: -KEY_ROTATE_STEP, polar: 0 };
    case 'ArrowUp':
      return { kind: 'rotate', azimuth: 0, polar: KEY_ROTATE_STEP };
    case 'ArrowDown':
      return { kind: 'rotate', azimuth: 0, polar: -KEY_ROTATE_STEP };
    case '+':
    case '=':
      return { kind: 'dolly', distance: KEY_ZOOM_STEP };
    case '-':
    case '_':
      return { kind: 'dolly', distance: -KEY_ZOOM_STEP };
    default:
      return null;
  }
}
