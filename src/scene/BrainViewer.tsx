import { CameraControls, useProgress } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { MathUtils, type Vector3 } from 'three';
import { appStore, useAppStore } from '../state/store.ts';
import { cameraKeyMove } from './cameraKeys.ts';
import { LayerControl } from '../ui/LayerControl.tsx';
import { LayerHint } from '../ui/LayerHint.tsx';
import { StartingHint } from '../ui/StartingHint.tsx';
import { BrainModel } from './BrainModel.tsx';
import { structureFocus } from './focus.ts';
import { limitFrameTime } from './frameTime.ts';
import { HoverLabel } from './HoverLabel.tsx';

/**
 * Where the camera starts: in front of the brain, a little to its left and above.
 * Units are meters (the brain is about 0.17 m long). +x = the brain's right, +y = up, +z = front.
 */
const START_POSITION = [-0.19, 0.08, 0.24] as const;
const START_TARGET = [0, 0, 0] as const;

/**
 * How gently the camera glides to a selected structure: camera-controls' `smoothTime`, the
 * rough time in seconds to get there (its default, used for zooming, is 0.25).
 */
const FOCUS_SMOOTH_TIME = 0.4;

/** camera-controls' default `smoothTime`, for zooming, dragging to a stop and resetting. */
const NORMAL_SMOOTH_TIME = 0.25;

/** Auto-rotate speed in radians per second: one full turn takes about 40 seconds. */
const AUTO_ROTATE_SPEED = 0.15;

/** Keeps the first frame after a pause from skipping animations ahead (see `limitFrameTime`). */
function SteadyFrameTime() {
  const clock = useThree((state) => state.clock);
  useEffect(() => limitFrameTime(clock), [clock]);
  return null;
}

/** Turns the camera slowly around the brain, as long as `enabled` is true. */
function AutoRotate({
  controls,
  enabled,
}: {
  controls: RefObject<CameraControls | null>;
  enabled: boolean;
}) {
  // The canvas only draws when asked (frameloop="demand"), so keep asking while rotating.
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (enabled) invalidate();
  }, [enabled, invalidate]);
  useFrame((_, delta) => {
    if (!enabled) return;
    controls.current?.rotate(AUTO_ROTATE_SPEED * delta, 0, false);
    invalidate();
  });
  return null;
}

/**
 * Hover is normally checked when the mouse moves. But the brain can also move under a still
 * mouse (auto-rotate, or the camera gliding to a stop after a drag), so we check again every
 * time the camera moves. Only while the mouse is over the viewer: R3F would otherwise reuse
 * the mouse's last position inside it and show a label for a mouse that has left.
 */
function HoverFollowsCamera({
  controls,
  pointerInside,
}: {
  controls: RefObject<CameraControls | null>;
  pointerInside: RefObject<boolean>;
}) {
  const events = useThree((state) => state.events);
  useEffect(() => {
    const cameraControls = controls.current;
    if (!cameraControls) return;
    const recheck = () => {
      if (pointerInside.current) events.update?.();
    };
    cameraControls.addEventListener('update', recheck);
    return () => cameraControls.removeEventListener('update', recheck);
  }, [controls, pointerInside, events]);
  return null;
}

/**
 * When a structure is selected (from anywhere: the 3D view now, the list and links later),
 * the camera glides to it: it looks at the structure's middle, from outside the half on the
 * camera's side, close enough that the whole structure fits in view (see `structureFocus`).
 * Placed inside <Suspense> after the model, so it only runs once the model has loaded.
 */
function FocusOnSelect({
  controls,
  onFocus,
}: {
  controls: RefObject<CameraControls | null>;
  onFocus: () => void;
}) {
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const selectedId = useAppStore((s) => s.selectedId);

  useEffect(() => {
    const cameraControls = controls.current;
    if (!selectedId || !cameraControls) return;
    const focus = structureFocus(scene, selectedId, camera.position);
    if (!focus) return;
    onFocus();
    const distance = MathUtils.clamp(
      cameraControls.getDistanceToFitSphere(focus.radius),
      cameraControls.minDistance,
      cameraControls.maxDistance,
    );
    const position = focus.direction.multiplyScalar(distance).add(focus.target);
    glideTo(cameraControls, position, focus.target);
  }, [selectedId, controls, scene, camera, onFocus]);

  return null;
}

/**
 * Moves the camera to `position`, looking at `target`, in a slow, gentle glide that takes
 * roughly as long as the outer brain's fade (FADE_SECONDS), so both happen together.
 * Afterwards zooming and resetting get their normal speed back.
 */
function glideTo(cameraControls: CameraControls, position: Vector3, target: Vector3) {
  cameraControls.smoothTime = FOCUS_SMOOTH_TIME;
  void cameraControls
    .setLookAt(...position.toArray(), ...target.toArray(), true)
    .then(() => (cameraControls.smoothTime = NORMAL_SMOOTH_TIME));
}

/** "Loading the brain… 42 %" while the model downloads. Disappears when loading is done. */
function LoadingMessage() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <p className="viewer-message" role="status">
      Loading the brain… {Math.round(progress)} %
    </p>
  );
}

/**
 * How far one touchpad pinch step moves the camera, in meters per unit of wheel delta.
 * A pinch sends many tiny steps, so the normal scroll zoom made it barely move.
 */
const PINCH_ZOOM_SPEED = 0.004;

/** Users who asked their system for less motion don't get the auto-rotation. */
function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The 3D view of the brain: rotate (drag), zoom (scroll / pinch), pan (right-drag), reset. */
export function BrainViewer() {
  const controls = useRef<CameraControls>(null);
  const viewer = useRef<HTMLDivElement>(null);
  // Whether the mouse is over the 3D canvas (not over a button on top of it).
  const pointerInside = useRef(false);
  const [autoRotate, setAutoRotate] = useState(() => !prefersReducedMotion());
  const stopAutoRotate = useCallback(() => setAutoRotate(false), []);
  // A pointer cursor over structures shows that they can be clicked.
  const hovering = useAppStore((s) => s.hoveredId !== null);

  // A touchpad pinch reaches the page as wheel events with ctrlKey set. We catch those
  // before the camera controls see them and zoom by a bigger step. Two-finger sliding and
  // a mouse wheel are left to the camera controls as before. preventDefault stops the
  // browser from zooming the whole page instead.
  useEffect(() => {
    const element = viewer.current;
    if (!element) return;
    function onWheel(event: WheelEvent) {
      if (!event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      setAutoRotate(false);
      controls.current?.dolly(-event.deltaY * PINCH_ZOOM_SPEED, true);
    }
    element.addEventListener('wheel', onWheel, { capture: true, passive: false });
    return () => element.removeEventListener('wheel', onWheel, { capture: true });
  }, []);

  function resetView() {
    setAutoRotate(false);
    controls.current?.setLookAt(...START_POSITION, ...START_TARGET, true);
  }

  /** Arrow keys turn the brain, + and − zoom, while the 3D view has keyboard focus. */
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const move = cameraKeyMove(event.key);
    const cameraControls = controls.current;
    if (!move || !cameraControls || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault(); // the page itself should not scroll
    setAutoRotate(false);
    if (move.kind === 'rotate') void cameraControls.rotate(move.azimuth, move.polar, true);
    else void cameraControls.dolly(move.distance, true);
  }

  return (
    <div className="viewer" ref={viewer} data-hovering={hovering || undefined}>
      <Canvas
        // Draw a new frame only when something changes (camera move, hover, fade), not 60
        // times a second while the brain sits still. Constant redrawing kept the graphics
        // chip busy and made scrolling the info panel stutter.
        frameloop="demand"
        camera={{ position: [...START_POSITION], fov: 40, near: 0.01, far: 10 }}
        aria-label="Interactive 3D model of the human brain"
        // A Tab stop, so the brain can be turned and zoomed with the keyboard too. The
        // structure list is the keyboard way to select structures.
        className="viewer-canvas"
        tabIndex={0}
        role="group"
        aria-describedby="viewer-keys"
        onKeyDown={onKeyDown}
        onPointerEnter={() => (pointerInside.current = true)}
        onPointerLeave={() => (pointerInside.current = false)}
        // A click that hits no mesh at all clears the selection. R3F only reports it when
        // the pointer barely moved, so ending a drag over empty space doesn't count.
        onPointerMissed={() => appStore.getState().select(null)}
      >
        <SteadyFrameTime />
        <hemisphereLight args={['#ffffff', '#555566', 1.2]} />
        <directionalLight position={[1, 2, 2]} intensity={1.6} />
        <directionalLight position={[-2, -1, -1]} intensity={0.5} />
        <Suspense fallback={null}>
          <BrainModel />
          <FocusOnSelect controls={controls} onFocus={stopAutoRotate} />
        </Suspense>
        <CameraControls
          ref={controls}
          minDistance={0.12}
          maxDistance={1}
          // The first drag, scroll or pinch stops the auto-rotation for good.
          onStart={() => setAutoRotate(false)}
        />
        <AutoRotate controls={controls} enabled={autoRotate} />
        <HoverFollowsCamera controls={controls} pointerInside={pointerInside} />
      </Canvas>
      <p className="viewer-keys" id="viewer-keys">
        Arrow keys turn the brain, + and − zoom. Choose structures in the list.
      </p>
      <LoadingMessage />
      <HoverLabel container={viewer} />
      <StartingHint />
      <LayerHint />
      <div className="viewer-controls">
        <LayerControl />
        <button type="button" onClick={resetView}>
          Reset view
        </button>
      </div>
    </div>
  );
}
