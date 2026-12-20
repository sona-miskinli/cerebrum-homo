import type { ReactNode } from 'react';

/** A small hint on top of the 3D view, with a × button that closes it. */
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
  return (
    <aside className={`viewer-hint ${className}`} aria-label={label}>
      <p>{children}</p>
      <button
        type="button"
        className="viewer-hint-close"
        aria-label="Close hint"
        onClick={onDismiss}
      >
        ×
      </button>
    </aside>
  );
}
