import type { Clock } from 'three';

/**
 * The longest time step one frame may report, in seconds (two frames at 60 per second).
 */
export const MAX_FRAME_SECONDS = 1 / 30;

/**
 * Caps the time step the R3F clock reports for each frame, and returns a function that undoes it.
 *
 * The canvas only draws when something changes (frameloop="demand"), but its clock keeps
 * running in between. So the first frame after a pause reports the whole pause as its time
 * step, maybe several seconds. The camera glide and every other animation then think they are
 * already over and jump straight to the end. With the cap, every animation starts from the
 * beginning, however long the scene sat still.
 */
export function limitFrameTime(clock: Clock, max = MAX_FRAME_SECONDS): () => void {
  const getDelta = clock.getDelta;
  clock.getDelta = function () {
    return Math.min(getDelta.call(this), max);
  };
  return () => {
    clock.getDelta = getDelta;
  };
}
