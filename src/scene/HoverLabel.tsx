import { useEffect, useRef, type RefObject } from 'react';
import { structureName } from '../content/content.ts';
import { useAppStore } from '../state/store.ts';

/** Gap between the mouse pointer and the label, in pixels. */
const OFFSET = 14;

/**
 * The name of the hovered structure, next to the mouse pointer (spec §6.2, plan §5.2).
 *
 * The label moves on every mouse movement. Doing that through React state would re-render
 * on every pixel, so we move the element directly instead. It is always in the page (just
 * empty when nothing is hovered), so its position is already right when a name appears.
 */
export function HoverLabel({ container }: { container: RefObject<HTMLElement | null> }) {
  const label = useRef<HTMLDivElement>(null);
  const hoveredId = useAppStore((s) => s.hoveredId);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    function onPointerMove(event: PointerEvent) {
      if (!element || !label.current) return;
      const box = element.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      // Near the right edge, put the label on the left of the pointer so it stays in view.
      const shift = x > box.width - 200 ? `calc(-100% - ${OFFSET}px)` : `${OFFSET}px`;
      label.current.style.transform = `translate(${x}px, ${y}px) translate(${shift}, ${OFFSET}px)`;
    }
    element.addEventListener('pointermove', onPointerMove);
    return () => element.removeEventListener('pointermove', onPointerMove);
  }, [container]);

  return (
    // Only for mouse users; the structure list (T4.3) is the way in for screen readers.
    <div ref={label} className="hover-label" hidden={!hoveredId} aria-hidden="true">
      {hoveredId && structureName(hoveredId)}
    </div>
  );
}
