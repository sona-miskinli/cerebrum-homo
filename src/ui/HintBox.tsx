import type { ReactNode } from 'react';

/**
 * A small hint on top of the 3D view, with a × button that closes it. Escape closes it too
 * while keyboard focus is inside it; focus then moves to the 3D view under the hint, so it
 * isn't lost when the hint disappears.
 */
export function HintBox({
  className,
  label,
  onDismiss,
  children,
}: {
  /** Places the box (e.g. `starting-hint` at the top, `layer-hint` above the layer control). */
  className: string;
  /** Name of the hint for screen readers. */
  label: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  /** Closes the hint; `from` is the element that was used (the × button or the hint). */
  function dismiss(from: Element) {
    from.closest('.viewer')?.querySelector<HTMLElement>('.viewer-canvas')?.focus();
    onDismiss();
  }

  return (
    <aside
      className={`viewer-hint ${className}`}
      aria-label={label}
      onKeyDown={(event) => {
        if (event.key === 'Escape') dismiss(event.currentTarget);
      }}
    >
      <p>{children}</p>
      <button
        type="button"
        className="viewer-hint-close"
        aria-label="Close hint"
        onClick={(event) => dismiss(event.currentTarget)}
      >
        ×
      </button>
    </aside>
  );
}
